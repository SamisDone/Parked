use std::fmt;
use std::path::Path;
use std::sync::{Mutex, MutexGuard, PoisonError};

use rusqlite::Connection;

use crate::error::AppError;

pub struct Database(Result<Mutex<Connection>, String>);

impl Database {
    pub fn new(connection: Connection) -> Self {
        Database(Ok(Mutex::new(connection)))
    }

    // Keeps the app running when the database cannot be opened, so the
    // window can say why. A Windows GUI app has no console to print to, and
    // exiting would leave the user with nothing at all.
    pub fn failed(message: String) -> Self {
        Database(Err(message))
    }

    // A panic while the lock was held cannot leave SQLite half-written: an
    // unfinished rusqlite transaction rolls back when dropped. Recovering the
    // guard keeps the app usable instead of failing every later command.
    pub fn connection(&self) -> Result<MutexGuard<'_, Connection>, AppError> {
        match &self.0 {
            Ok(connection) => Ok(connection.lock().unwrap_or_else(PoisonError::into_inner)),
            Err(message) => Err(AppError::Unopened(message.clone())),
        }
    }
}

// Append only. The position in this list is the schema version stored in
// `PRAGMA user_version`, so editing or reordering a shipped migration would
// leave existing databases out of sync with the code.
const MIGRATIONS: &[&str] = &[
    include_str!("../migrations/0001_initial.sql"),
    include_str!("../migrations/0002_onboarding.sql"),
    include_str!("../migrations/0003_keep_old_shortcut.sql"),
];

#[derive(Debug)]
pub enum DbError {
    Sqlite(rusqlite::Error),
    NewerSchema { found: i64, supported: i64 },
}

impl fmt::Display for DbError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            DbError::Sqlite(error) => write!(f, "database error: {error}"),
            DbError::NewerSchema { found, supported } => write!(
                f,
                "the database was created by a newer version of Parked \
                 (schema {found}, this version supports up to {supported})"
            ),
        }
    }
}

impl std::error::Error for DbError {}

impl From<rusqlite::Error> for DbError {
    fn from(error: rusqlite::Error) -> Self {
        DbError::Sqlite(error)
    }
}

pub fn failure_message(error: &DbError, path: &Path) -> String {
    match error {
        DbError::NewerSchema { .. } => "Your tasks were saved by a newer version of Parked. \
            Install the latest version to open them. This version has not changed them."
            .to_string(),
        DbError::Sqlite(_) => format!(
            "Parked could not open its data file at {}. Check that the file is not read-only \
             or open in another program, then restart Parked.",
            path.display()
        ),
    }
}

pub fn open(path: &Path) -> Result<Connection, DbError> {
    let mut connection = Connection::open(path)?;
    configure(&connection)?;
    migrate(&mut connection)?;
    Ok(connection)
}

// SQLite leaves foreign keys off per connection by default, which would
// silently skip the cascade from tasks to resources.
fn configure(connection: &Connection) -> rusqlite::Result<()> {
    connection.pragma_update(None, "foreign_keys", true)
}

fn migrate(connection: &mut Connection) -> Result<(), DbError> {
    let current: i64 = connection.pragma_query_value(None, "user_version", |row| row.get(0))?;
    let supported = MIGRATIONS.len() as i64;

    // Running against a newer schema could corrupt data the newer version
    // relies on, so refuse instead of guessing.
    if current > supported {
        return Err(DbError::NewerSchema {
            found: current,
            supported,
        });
    }

    for (version, sql) in (1..).zip(MIGRATIONS).skip(current as usize) {
        let transaction = connection.transaction()?;
        transaction.execute_batch(sql)?;
        transaction.pragma_update(None, "user_version", version)?;
        transaction.commit()?;
    }
    Ok(())
}

#[cfg(test)]
pub fn open_in_memory() -> Connection {
    let mut connection = Connection::open_in_memory().unwrap();
    configure(&connection).unwrap();
    migrate(&mut connection).unwrap();
    connection
}

#[cfg(test)]
mod tests {
    use super::*;

    const NOW: &str = "2026-11-28T12:00:00Z";

    fn schema_version(connection: &Connection) -> i64 {
        connection
            .pragma_query_value(None, "user_version", |row| row.get(0))
            .unwrap()
    }

    fn insert_task(
        connection: &Connection,
        id: &str,
        title: &str,
        status: &str,
        completed_at: Option<&str>,
    ) -> rusqlite::Result<usize> {
        connection.execute(
            "INSERT INTO tasks (id, title, status, created_at, updated_at, completed_at)
             VALUES (?1, ?2, ?3, ?4, ?4, ?5)",
            (id, title, status, NOW, completed_at),
        )
    }

    fn insert_resource(
        connection: &Connection,
        task_id: &str,
        resource_type: &str,
        path: Option<&str>,
        url: Option<&str>,
    ) -> rusqlite::Result<usize> {
        connection.execute(
            "INSERT INTO resources (id, task_id, resource_type, name, path, url, created_at)
             VALUES (lower(hex(randomblob(16))), ?1, ?2, 'resource', ?3, ?4, ?5)",
            (task_id, resource_type, path, url, NOW),
        )
    }

    fn count(connection: &Connection, table: &str) -> i64 {
        connection
            .query_row(&format!("SELECT count(*) FROM {table}"), [], |row| {
                row.get(0)
            })
            .unwrap()
    }

    #[test]
    fn migrate_sets_schema_version() {
        let connection = open_in_memory();
        assert_eq!(schema_version(&connection), MIGRATIONS.len() as i64);
    }

    #[test]
    fn migrate_twice_keeps_data_and_version() {
        let mut connection = open_in_memory();
        insert_task(&connection, "t1", "Website redesign", "parked", None).unwrap();

        migrate(&mut connection).unwrap();

        assert_eq!(schema_version(&connection), MIGRATIONS.len() as i64);
        assert_eq!(count(&connection, "tasks"), 1);
    }

    fn onboarded_row(connection: &Connection) -> Option<String> {
        connection
            .query_row(
                "SELECT value FROM settings WHERE key = 'onboarded'",
                [],
                |row| row.get(0),
            )
            .ok()
    }

    // A database as the first release left it, before onboarding existed.
    fn open_at_first_version() -> Connection {
        let connection = Connection::open_in_memory().unwrap();
        configure(&connection).unwrap();
        connection.execute_batch(MIGRATIONS[0]).unwrap();
        connection.pragma_update(None, "user_version", 1).unwrap();
        connection
    }

    #[test]
    fn new_database_has_not_finished_onboarding() {
        let connection = open_in_memory();
        assert_eq!(onboarded_row(&connection), None);
    }

    #[test]
    fn upgrade_with_tasks_skips_onboarding() {
        let mut connection = open_at_first_version();
        insert_task(&connection, "t1", "Website redesign", "parked", None).unwrap();

        migrate(&mut connection).unwrap();

        assert_eq!(onboarded_row(&connection).as_deref(), Some("true"));
    }

    #[test]
    fn upgrade_with_only_settings_skips_onboarding() {
        let mut connection = open_at_first_version();
        connection
            .execute(
                "INSERT INTO settings (key, value) VALUES ('theme', 'light')",
                [],
            )
            .unwrap();

        migrate(&mut connection).unwrap();

        assert_eq!(onboarded_row(&connection).as_deref(), Some("true"));
    }

    #[test]
    fn upgrade_of_an_unused_database_keeps_onboarding() {
        let mut connection = open_at_first_version();

        migrate(&mut connection).unwrap();

        assert_eq!(onboarded_row(&connection), None);
    }

    fn shortcut_row(connection: &Connection) -> Option<String> {
        connection
            .query_row(
                "SELECT value FROM settings WHERE key = 'shortcut'",
                [],
                |row| row.get(0),
            )
            .ok()
    }

    // A database as release 0.2 left it.
    fn open_at_second_version() -> Connection {
        let connection = Connection::open_in_memory().unwrap();
        configure(&connection).unwrap();
        connection.execute_batch(MIGRATIONS[0]).unwrap();
        connection.execute_batch(MIGRATIONS[1]).unwrap();
        connection.pragma_update(None, "user_version", 2).unwrap();
        connection
    }

    fn set_row(connection: &Connection, key: &str, value: &str) {
        connection
            .execute(
                "INSERT INTO settings (key, value) VALUES (?1, ?2)",
                (key, value),
            )
            .unwrap();
    }

    #[test]
    fn new_database_uses_the_current_default_shortcut() {
        let connection = open_in_memory();
        assert_eq!(shortcut_row(&connection), None);
    }

    #[test]
    fn upgrade_keeps_the_old_default_for_onboarded_users() {
        let mut connection = open_at_second_version();
        set_row(&connection, "onboarded", "true");

        migrate(&mut connection).unwrap();

        assert_eq!(shortcut_row(&connection).as_deref(), Some("Ctrl+Shift+P"));
    }

    #[test]
    fn upgrade_keeps_a_recorded_shortcut() {
        let mut connection = open_at_second_version();
        set_row(&connection, "onboarded", "true");
        set_row(&connection, "shortcut", "Ctrl+Alt+K");

        migrate(&mut connection).unwrap();

        assert_eq!(shortcut_row(&connection).as_deref(), Some("Ctrl+Alt+K"));
    }

    #[test]
    fn upgrade_before_onboarding_uses_the_new_default() {
        let mut connection = open_at_second_version();
        set_row(&connection, "theme", "light");

        migrate(&mut connection).unwrap();

        assert_eq!(shortcut_row(&connection), None);
    }

    #[test]
    fn upgrade_from_the_first_release_keeps_the_old_default() {
        let mut connection = open_at_first_version();
        insert_task(&connection, "t1", "Website redesign", "parked", None).unwrap();

        migrate(&mut connection).unwrap();

        assert_eq!(shortcut_row(&connection).as_deref(), Some("Ctrl+Shift+P"));
    }

    #[test]
    fn migrate_refuses_newer_schema() {
        let mut connection = Connection::open_in_memory().unwrap();
        connection
            .pragma_update(None, "user_version", MIGRATIONS.len() as i64 + 1)
            .unwrap();

        let result = migrate(&mut connection);

        assert!(matches!(result, Err(DbError::NewerSchema { .. })));
    }

    #[test]
    fn task_defaults_to_parked_with_empty_notes() {
        let connection = open_in_memory();
        connection
            .execute(
                "INSERT INTO tasks (id, title, created_at, updated_at) VALUES ('t1', 'Thesis', ?1, ?1)",
                [NOW],
            )
            .unwrap();

        let (status, progress_note, next_action): (String, String, String) = connection
            .query_row(
                "SELECT status, progress_note, next_action FROM tasks WHERE id = 't1'",
                [],
                |row| Ok((row.get(0)?, row.get(1)?, row.get(2)?)),
            )
            .unwrap();

        assert_eq!(status, "parked");
        assert_eq!(progress_note, "");
        assert_eq!(next_action, "");
    }

    #[test]
    fn task_rejects_blank_title() {
        let connection = open_in_memory();
        assert!(insert_task(&connection, "t1", "", "parked", None).is_err());
        assert!(insert_task(&connection, "t2", "   ", "parked", None).is_err());
    }

    #[test]
    fn task_rejects_unknown_status() {
        let connection = open_in_memory();
        assert!(insert_task(&connection, "t1", "Thesis", "archived", None).is_err());
    }

    #[test]
    fn task_requires_completed_at_exactly_when_completed() {
        let connection = open_in_memory();
        assert!(insert_task(&connection, "t1", "Thesis", "completed", None).is_err());
        assert!(insert_task(&connection, "t2", "Thesis", "parked", Some(NOW)).is_err());
        assert!(insert_task(&connection, "t3", "Thesis", "active", Some(NOW)).is_err());
        assert!(insert_task(&connection, "t4", "Thesis", "completed", Some(NOW)).is_ok());
    }

    #[test]
    fn resource_requires_matching_path_or_url() {
        let connection = open_in_memory();
        insert_task(&connection, "t1", "Thesis", "parked", None).unwrap();

        assert!(insert_resource(&connection, "t1", "file", Some("C:\\a.pdf"), None).is_ok());
        assert!(insert_resource(&connection, "t1", "folder", Some("C:\\work"), None).is_ok());
        assert!(insert_resource(&connection, "t1", "url", None, Some("https://a.dev")).is_ok());

        assert!(insert_resource(&connection, "t1", "file", None, None).is_err());
        assert!(insert_resource(&connection, "t1", "folder", None, Some("https://a.dev")).is_err());
        assert!(insert_resource(&connection, "t1", "url", Some("C:\\a.pdf"), None).is_err());
        assert!(
            insert_resource(
                &connection,
                "t1",
                "url",
                Some("C:\\a.pdf"),
                Some("https://a.dev")
            )
            .is_err()
        );
    }

    #[test]
    fn resource_rejects_unknown_type() {
        let connection = open_in_memory();
        insert_task(&connection, "t1", "Thesis", "parked", None).unwrap();
        assert!(insert_resource(&connection, "t1", "snippet", Some("text"), None).is_err());
    }

    #[test]
    fn resource_requires_existing_task() {
        let connection = open_in_memory();
        assert!(insert_resource(&connection, "missing", "file", Some("C:\\a.pdf"), None).is_err());
    }

    #[test]
    fn deleting_task_removes_its_resources() {
        let connection = open_in_memory();
        insert_task(&connection, "t1", "Thesis", "parked", None).unwrap();
        insert_task(&connection, "t2", "Website", "parked", None).unwrap();
        insert_resource(&connection, "t1", "file", Some("C:\\a.pdf"), None).unwrap();
        insert_resource(&connection, "t2", "file", Some("C:\\b.pdf"), None).unwrap();

        connection
            .execute("DELETE FROM tasks WHERE id = 't1'", [])
            .unwrap();

        assert_eq!(count(&connection, "resources"), 1);
    }

    #[test]
    fn failed_database_gives_every_caller_the_reason() {
        let database = Database::failed("reason".to_string());
        assert!(matches!(
            database.connection(),
            Err(AppError::Unopened(message)) if message == "reason"
        ));
    }

    #[test]
    fn newer_schema_gets_a_message_that_says_nothing_changed() {
        let error = DbError::NewerSchema {
            found: 9,
            supported: 1,
        };
        let message = failure_message(&error, Path::new(r"C:\data\parked.db"));
        assert!(message.contains("newer version"));
    }

    #[test]
    fn data_survives_reopening_the_file() {
        let path = std::env::temp_dir().join(format!(
            "parked-test-{}-{:?}.db",
            std::process::id(),
            std::thread::current().id()
        ));
        let _ = std::fs::remove_file(&path);

        {
            let connection = open(&path).unwrap();
            insert_task(&connection, "t1", "Thesis", "parked", None).unwrap();
        }
        let reopened = open(&path).unwrap();
        let title: String = reopened
            .query_row("SELECT title FROM tasks WHERE id = 't1'", [], |row| {
                row.get(0)
            })
            .unwrap();
        drop(reopened);
        std::fs::remove_file(&path).unwrap();

        assert_eq!(title, "Thesis");
    }
}
