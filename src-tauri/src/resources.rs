use std::collections::HashSet;
use std::path::Path;

use rusqlite::types::{FromSql, FromSqlError, FromSqlResult, ToSql, ToSqlOutput, ValueRef};
use rusqlite::{Connection, OptionalExtension, Row};
use serde::{Deserialize, Serialize};
use tauri::Url;

use crate::error::AppError;
use crate::tasks::NOW_SQL;

const URL_MAX_CHARS: usize = 2_048;
const LINK_NAME_MAX_CHARS: usize = 200;

const RESOURCE_COLUMNS: &str = "id, task_id, resource_type, name, path, url, created_at";

const RESOURCE_NOT_FOUND: &str = "This resource no longer exists.";

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum ResourceType {
    File,
    Folder,
    Url,
}

impl ResourceType {
    fn as_str(self) -> &'static str {
        match self {
            ResourceType::File => "file",
            ResourceType::Folder => "folder",
            ResourceType::Url => "url",
        }
    }
}

impl ToSql for ResourceType {
    fn to_sql(&self) -> rusqlite::Result<ToSqlOutput<'_>> {
        Ok(self.as_str().into())
    }
}

impl FromSql for ResourceType {
    fn column_result(value: ValueRef<'_>) -> FromSqlResult<Self> {
        match value.as_str()? {
            "file" => Ok(ResourceType::File),
            "folder" => Ok(ResourceType::Folder),
            "url" => Ok(ResourceType::Url),
            _ => Err(FromSqlError::InvalidType),
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Resource {
    pub id: String,
    pub task_id: String,
    pub resource_type: ResourceType,
    pub name: String,
    pub path: Option<String>,
    pub url: Option<String>,
    pub created_at: String,
    pub available: bool,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(tag = "kind", rename_all = "lowercase")]
pub enum NewResource {
    // Files and folders arrive as plain paths; which one it is gets read from
    // the filesystem rather than trusted from the caller.
    Path { path: String },
    Url { url: String, name: String },
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PathInfo {
    pub path: String,
    pub name: String,
    pub resource_type: ResourceType,
}

pub enum OpenTarget {
    Path(String),
    Url(String),
}

// A validated resource that is ready to insert. `key` is the normalized form
// used to spot the same path or link being attached twice.
#[derive(Debug)]
pub struct Prepared {
    resource_type: ResourceType,
    name: String,
    path: Option<String>,
    url: Option<String>,
    key: String,
}

fn missing_message(name: &str) -> String {
    format!(
        "Parked could not find “{name}”. It may have been moved, renamed or deleted, \
         or its drive may be disconnected."
    )
}

// Windows paths are case-insensitive and accept either slash, so these all
// name the same file: C:\Work\a.pdf, c:/work/A.PDF, C:\Work\a.pdf\
#[cfg(windows)]
fn path_key(path: &str) -> String {
    let mut key = path.replace('/', "\\").to_lowercase();
    // A drive root such as "c:\" needs its slash.
    while key.len() > 3 && key.ends_with('\\') {
        key.pop();
    }
    format!("path:{key}")
}

// Elsewhere case matters and a backslash is an ordinary file name character,
// so only a trailing slash is dropped: /home/me/work/ is /home/me/work.
#[cfg(not(windows))]
fn path_key(path: &str) -> String {
    let mut key = path;
    while key.len() > 1 && key.ends_with('/') {
        key = &key[..key.len() - 1];
    }
    format!("path:{key}")
}

fn url_key(url: &str) -> String {
    format!("url:{url}")
}

fn display_name(path: &str) -> String {
    Path::new(path)
        .file_name()
        .map(|name| name.to_string_lossy().into_owned())
        .unwrap_or_else(|| path.to_string())
}

fn is_available(resource_type: ResourceType, path: Option<&str>) -> bool {
    let Some(path) = path else {
        return resource_type == ResourceType::Url;
    };
    match std::fs::metadata(path) {
        Ok(metadata) => match resource_type {
            ResourceType::File => metadata.is_file(),
            ResourceType::Folder => metadata.is_dir(),
            ResourceType::Url => false,
        },
        Err(_) => false,
    }
}

fn is_web_url(url: &Url) -> bool {
    matches!(url.scheme(), "http" | "https") && url.host().is_some()
}

// Accepts what people usually paste, including a bare "example.com", and
// returns the canonical form that is stored and opened. Only http and https
// are allowed so a link can never launch a local program or script.
pub fn normalize_url(raw: &str) -> Result<String, AppError> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return Err(AppError::Validation("Enter a link.".to_string()));
    }
    if trimmed.chars().count() > URL_MAX_CHARS {
        return Err(AppError::Validation(
            "The link can be at most 2,048 characters.".to_string(),
        ));
    }

    // "localhost:3000" parses with "localhost" as its scheme and a path of
    // "3000", so a digit after the colon means a host and port, not a scheme.
    // Without that check "mailto:me@a.dev" would be retried and accepted as a
    // web address with a user name.
    let host_and_port = trimmed
        .split_once(':')
        .is_some_and(|(_, rest)| rest.starts_with(|c: char| c.is_ascii_digit()));
    let parsed = match Url::parse(trimmed) {
        Ok(url) if is_web_url(&url) => Some(url),
        Ok(_) if !host_and_port => None,
        _ if trimmed.contains("://") => None,
        _ => Url::parse(&format!("https://{trimmed}"))
            .ok()
            .filter(is_web_url),
    };

    parsed.map(String::from).ok_or_else(|| {
        AppError::Validation("Enter a full web address, such as https://example.com.".to_string())
    })
}

fn link_name(name: &str, url: &str) -> Result<String, AppError> {
    let name = name.trim();
    if name.chars().count() > LINK_NAME_MAX_CHARS {
        return Err(AppError::Validation(
            "The link name can be at most 200 characters.".to_string(),
        ));
    }
    Ok(if name.is_empty() { url } else { name }.to_string())
}

pub fn describe(path: &str) -> Result<PathInfo, AppError> {
    if !Path::new(path).is_absolute() {
        return Err(AppError::Validation(format!(
            "“{path}” is not a full path to a file or folder."
        )));
    }
    let name = display_name(path);
    let metadata =
        std::fs::metadata(path).map_err(|_| AppError::Unavailable(missing_message(&name)))?;
    let resource_type = if metadata.is_dir() {
        ResourceType::Folder
    } else {
        ResourceType::File
    };
    Ok(PathInfo {
        path: path.to_string(),
        name,
        resource_type,
    })
}

pub fn prepare(resource: NewResource) -> Result<Prepared, AppError> {
    match resource {
        NewResource::Path { path } => {
            let info = describe(&path)?;
            Ok(Prepared {
                resource_type: info.resource_type,
                key: path_key(&info.path),
                name: info.name,
                path: Some(info.path),
                url: None,
            })
        }
        NewResource::Url { url, name } => {
            let url = normalize_url(&url)?;
            Ok(Prepared {
                resource_type: ResourceType::Url,
                name: link_name(&name, &url)?,
                key: url_key(&url),
                path: None,
                url: Some(url),
            })
        }
    }
}

pub fn prepare_all(resources: Vec<NewResource>) -> Result<Vec<Prepared>, AppError> {
    resources.into_iter().map(prepare).collect()
}

fn resource_from_row(row: &Row<'_>) -> rusqlite::Result<Resource> {
    let resource_type: ResourceType = row.get(2)?;
    let path: Option<String> = row.get(4)?;
    Ok(Resource {
        id: row.get(0)?,
        task_id: row.get(1)?,
        available: is_available(resource_type, path.as_deref()),
        resource_type,
        name: row.get(3)?,
        path,
        url: row.get(5)?,
        created_at: row.get(6)?,
    })
}

fn key_of(resource: &Resource) -> String {
    match (&resource.path, &resource.url) {
        (Some(path), _) => path_key(path),
        (None, Some(url)) => url_key(url),
        (None, None) => String::new(),
    }
}

fn existing_keys(
    connection: &Connection,
    task_id: &str,
    except_id: &str,
) -> Result<HashSet<String>, AppError> {
    Ok(list(connection, task_id)?
        .iter()
        .filter(|resource| resource.id != except_id)
        .map(key_of)
        .collect())
}

fn touch_task(connection: &Connection, task_id: &str) -> Result<(), AppError> {
    connection.execute(
        &format!("UPDATE tasks SET updated_at = {NOW_SQL} WHERE id = ?1"),
        [task_id],
    )?;
    Ok(())
}

// Skips anything already attached to the task, or repeated within the batch,
// so dropping the same file twice is harmless. Returns what was inserted.
pub(crate) fn insert_all(
    connection: &Connection,
    task_id: &str,
    prepared: Vec<Prepared>,
) -> Result<Vec<Resource>, AppError> {
    let mut keys = existing_keys(connection, task_id, "")?;
    let sql = format!(
        "INSERT INTO resources (id, task_id, resource_type, name, path, url, created_at)
         VALUES (lower(hex(randomblob(16))), ?1, ?2, ?3, ?4, ?5, {NOW_SQL})
         RETURNING {RESOURCE_COLUMNS}"
    );
    let mut inserted = Vec::new();
    for resource in prepared {
        if !keys.insert(resource.key) {
            continue;
        }
        inserted.push(connection.query_row(
            &sql,
            (
                task_id,
                resource.resource_type,
                &resource.name,
                &resource.path,
                &resource.url,
            ),
            resource_from_row,
        )?);
    }
    Ok(inserted)
}

pub(crate) fn remove_from_task(
    connection: &Connection,
    task_id: &str,
    ids: &[String],
) -> Result<(), AppError> {
    let mut statement =
        connection.prepare("DELETE FROM resources WHERE id = ?1 AND task_id = ?2")?;
    for id in ids {
        statement.execute((id, task_id))?;
    }
    Ok(())
}

fn ensure_task_exists(connection: &Connection, task_id: &str) -> Result<(), AppError> {
    connection
        .query_row("SELECT 1 FROM tasks WHERE id = ?1", [task_id], |_| Ok(()))
        .optional()?
        .ok_or(AppError::NotFound("This task no longer exists."))
}

pub fn add(
    connection: &Connection,
    task_id: &str,
    resources: Vec<NewResource>,
) -> Result<Vec<Resource>, AppError> {
    let prepared = prepare_all(resources)?;
    let transaction = connection.unchecked_transaction()?;
    ensure_task_exists(&transaction, task_id)?;
    let inserted = insert_all(&transaction, task_id, prepared)?;
    if !inserted.is_empty() {
        touch_task(&transaction, task_id)?;
    }
    transaction.commit()?;
    Ok(inserted)
}

pub fn list(connection: &Connection, task_id: &str) -> Result<Vec<Resource>, AppError> {
    let sql = format!(
        "SELECT {RESOURCE_COLUMNS} FROM resources WHERE task_id = ?1 ORDER BY created_at, rowid"
    );
    let mut statement = connection.prepare(&sql)?;
    let resources = statement
        .query_map([task_id], resource_from_row)?
        .collect::<rusqlite::Result<Vec<_>>>()?;
    Ok(resources)
}

pub fn get(connection: &Connection, id: &str) -> Result<Resource, AppError> {
    let sql = format!("SELECT {RESOURCE_COLUMNS} FROM resources WHERE id = ?1");
    connection
        .query_row(&sql, [id], resource_from_row)
        .optional()?
        .ok_or(AppError::NotFound(RESOURCE_NOT_FOUND))
}

fn replace(
    connection: &Connection,
    current: &Resource,
    replacement: Prepared,
    duplicate_message: &str,
) -> Result<Resource, AppError> {
    let transaction = connection.unchecked_transaction()?;
    if existing_keys(&transaction, &current.task_id, &current.id)?.contains(&replacement.key) {
        return Err(AppError::Validation(duplicate_message.to_string()));
    }
    let sql = format!(
        "UPDATE resources SET name = ?2, path = ?3, url = ?4 WHERE id = ?1
         RETURNING {RESOURCE_COLUMNS}"
    );
    let updated = transaction.query_row(
        &sql,
        (
            &current.id,
            &replacement.name,
            &replacement.path,
            &replacement.url,
        ),
        resource_from_row,
    )?;
    touch_task(&transaction, &current.task_id)?;
    transaction.commit()?;
    Ok(updated)
}

pub fn update_link(
    connection: &Connection,
    id: &str,
    url: String,
    name: String,
) -> Result<Resource, AppError> {
    let current = get(connection, id)?;
    if current.resource_type != ResourceType::Url {
        return Err(AppError::Validation(
            "Only links can be edited.".to_string(),
        ));
    }
    let replacement = prepare(NewResource::Url { url, name })?;
    replace(
        connection,
        &current,
        replacement,
        "This link is already attached to the task.",
    )
}

// Points a file or folder reference at its new location after it was moved.
pub fn relink(connection: &Connection, id: &str, path: String) -> Result<Resource, AppError> {
    let current = get(connection, id)?;
    if current.resource_type == ResourceType::Url {
        return Err(AppError::Validation(
            "Links are edited, not located.".to_string(),
        ));
    }
    let replacement = prepare(NewResource::Path { path })?;
    if replacement.resource_type != current.resource_type {
        let expected = match current.resource_type {
            ResourceType::Folder => "Choose a folder to replace this folder.",
            _ => "Choose a file to replace this file.",
        };
        return Err(AppError::Validation(expected.to_string()));
    }
    replace(
        connection,
        &current,
        replacement,
        "That is already attached to the task.",
    )
}

pub fn remove(connection: &Connection, id: &str) -> Result<(), AppError> {
    let current = get(connection, id)?;
    let transaction = connection.unchecked_transaction()?;
    transaction.execute("DELETE FROM resources WHERE id = ?1", [id])?;
    touch_task(&transaction, &current.task_id)?;
    transaction.commit()?;
    Ok(())
}

pub fn open_target(connection: &Connection, id: &str) -> Result<OpenTarget, AppError> {
    let resource = get(connection, id)?;
    match (resource.path, resource.url) {
        (Some(path), _) if resource.available => Ok(OpenTarget::Path(path)),
        (Some(_), _) => Err(AppError::Unavailable(missing_message(&resource.name))),
        // Stored links were validated on the way in; checking again keeps a
        // hand-edited database from turning a link into a program launch.
        (None, Some(url)) => normalize_url(&url).map(OpenTarget::Url),
        (None, None) => Err(AppError::NotFound(RESOURCE_NOT_FOUND)),
    }
}

pub fn reveal_target(connection: &Connection, id: &str) -> Result<String, AppError> {
    match open_target(connection, id)? {
        OpenTarget::Path(path) => Ok(path),
        OpenTarget::Url(_) => Err(AppError::Validation(
            "Links cannot be shown in a folder.".to_string(),
        )),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db::open_in_memory;
    use crate::tasks::{self, TaskInput};
    use std::path::PathBuf;

    // Each test gets its own directory so tests can run in parallel and clean
    // up without touching each other's files.
    struct TempDir(PathBuf);

    impl TempDir {
        fn new(name: &str) -> Self {
            let dir = std::env::temp_dir()
                .join(format!("parked-resources-{}-{name}", std::process::id()));
            let _ = std::fs::remove_dir_all(&dir);
            std::fs::create_dir_all(&dir).unwrap();
            TempDir(dir)
        }

        fn file(&self, name: &str) -> String {
            let path = self.0.join(name);
            std::fs::write(&path, "content").unwrap();
            path.to_string_lossy().into_owned()
        }

        fn folder(&self, name: &str) -> String {
            let path = self.0.join(name);
            std::fs::create_dir_all(&path).unwrap();
            path.to_string_lossy().into_owned()
        }
    }

    impl Drop for TempDir {
        fn drop(&mut self) {
            let _ = std::fs::remove_dir_all(&self.0);
        }
    }

    fn task(connection: &Connection) -> String {
        tasks::create(
            connection,
            TaskInput {
                title: "Thesis".to_string(),
                progress_note: String::new(),
                next_action: String::new(),
            },
            Vec::new(),
        )
        .unwrap()
        .id
    }

    fn path(path: &str) -> NewResource {
        NewResource::Path {
            path: path.to_string(),
        }
    }

    fn link(url: &str, name: &str) -> NewResource {
        NewResource::Url {
            url: url.to_string(),
            name: name.to_string(),
        }
    }

    #[test]
    fn normalize_url_accepts_web_addresses() {
        assert_eq!(normalize_url(" https://a.dev ").unwrap(), "https://a.dev/");
        assert_eq!(
            normalize_url("http://localhost:3000/x?y=1").unwrap(),
            "http://localhost:3000/x?y=1"
        );
        assert_eq!(
            normalize_url("HTTPS://A.DEV/Path").unwrap(),
            "https://a.dev/Path"
        );
    }

    #[test]
    fn normalize_url_adds_https_when_the_scheme_is_missing() {
        assert_eq!(
            normalize_url("example.com/docs").unwrap(),
            "https://example.com/docs"
        );
        assert_eq!(
            normalize_url("localhost:3000").unwrap(),
            "https://localhost:3000/"
        );
    }

    #[test]
    fn normalize_url_rejects_non_web_and_malformed_links() {
        for raw in [
            "",
            "   ",
            "file:///C:/Windows/System32/cmd.exe",
            "javascript:alert(1)",
            "ftp://a.dev",
            "mailto:me@a.dev",
            "https://",
            "hello world",
        ] {
            assert!(
                matches!(normalize_url(raw), Err(AppError::Validation(_))),
                "{raw:?} should be rejected"
            );
        }
        let long = format!("https://a.dev/{}", "a".repeat(2_048));
        assert!(matches!(normalize_url(&long), Err(AppError::Validation(_))));
    }

    #[test]
    #[cfg(windows)]
    fn path_key_ignores_case_slashes_and_trailing_separator() {
        assert_eq!(path_key("C:\\Work\\a.pdf"), path_key("c:/work/A.PDF"));
        assert_eq!(path_key("C:\\Work\\"), path_key("C:\\Work"));
        assert_eq!(path_key("C:\\"), "path:c:\\");
    }

    #[test]
    #[cfg(not(windows))]
    fn path_key_keeps_case_and_drops_trailing_slash() {
        assert_eq!(path_key("/home/me/Work/"), path_key("/home/me/Work"));
        assert_ne!(path_key("/home/me/Work"), path_key("/home/me/work"));
        assert_ne!(path_key("/home/me/a\\b"), path_key("/home/me/a/b"));
        assert_eq!(path_key("/"), "path:/");
    }

    #[test]
    fn link_name_falls_back_to_the_url() {
        assert_eq!(link_name("  ", "https://a.dev/").unwrap(), "https://a.dev/");
        assert_eq!(link_name(" Docs ", "https://a.dev/").unwrap(), "Docs");
        assert!(link_name(&"a".repeat(201), "https://a.dev/").is_err());
    }

    #[test]
    fn describe_reads_the_type_from_the_filesystem() {
        let dir = TempDir::new("describe");
        let file = dir.file("brief.pdf");
        let folder = dir.folder("project");

        let info = describe(&file).unwrap();
        assert_eq!(info.name, "brief.pdf");
        assert_eq!(info.resource_type, ResourceType::File);
        assert_eq!(
            describe(&folder).unwrap().resource_type,
            ResourceType::Folder
        );
    }

    #[test]
    fn describe_rejects_missing_and_relative_paths() {
        let dir = TempDir::new("describe-missing");
        let missing = dir.0.join("gone.pdf").to_string_lossy().into_owned();

        assert!(matches!(describe(&missing), Err(AppError::Unavailable(_))));
        assert!(matches!(
            describe("notes.txt"),
            Err(AppError::Validation(_))
        ));
    }

    #[test]
    fn add_stores_references_without_touching_the_files() {
        let connection = open_in_memory();
        let task_id = task(&connection);
        let dir = TempDir::new("add");
        let file = dir.file("brief.pdf");
        let folder = dir.folder("project");

        let added = add(
            &connection,
            &task_id,
            vec![path(&file), path(&folder), link("a.dev", "Docs")],
        )
        .unwrap();

        assert_eq!(added.len(), 3);
        assert_eq!(added[0].resource_type, ResourceType::File);
        assert_eq!(added[0].path.as_deref(), Some(file.as_str()));
        assert_eq!(added[1].resource_type, ResourceType::Folder);
        assert_eq!(added[2].url.as_deref(), Some("https://a.dev/"));
        assert_eq!(added[2].name, "Docs");
        assert!(added.iter().all(|resource| resource.available));
        assert_eq!(std::fs::read_to_string(&file).unwrap(), "content");
        assert_eq!(list(&connection, &task_id).unwrap(), added);
    }

    #[test]
    fn add_skips_duplicates_within_a_task() {
        let connection = open_in_memory();
        let task_id = task(&connection);
        let dir = TempDir::new("duplicates");
        let file = dir.file("brief.pdf");

        add(
            &connection,
            &task_id,
            vec![path(&file), link("https://a.dev", "")],
        )
        .unwrap();
        // Windows also matches other spellings of the same path; elsewhere
        // those name different files that do not exist.
        let mut repeats = vec![path(&file), link("a.dev/", "")];
        if cfg!(windows) {
            repeats.push(path(&file.to_uppercase()));
            repeats.push(path(&file.replace('\\', "/")));
        }
        let again = add(&connection, &task_id, repeats).unwrap();

        assert!(again.is_empty());
        assert_eq!(list(&connection, &task_id).unwrap().len(), 2);
    }

    #[test]
    fn the_same_resource_can_belong_to_several_tasks() {
        let connection = open_in_memory();
        let first = task(&connection);
        let second = task(&connection);

        add(&connection, &first, vec![link("a.dev", "")]).unwrap();
        add(&connection, &second, vec![link("a.dev", "")]).unwrap();

        assert_eq!(list(&connection, &second).unwrap().len(), 1);
    }

    #[test]
    fn add_saves_nothing_when_any_resource_is_invalid() {
        let connection = open_in_memory();
        let task_id = task(&connection);

        let result = add(
            &connection,
            &task_id,
            vec![link("a.dev", ""), link("javascript:alert(1)", "")],
        );

        assert!(matches!(result, Err(AppError::Validation(_))));
        assert!(list(&connection, &task_id).unwrap().is_empty());
    }

    #[test]
    fn add_to_missing_task_is_not_found() {
        let connection = open_in_memory();
        assert!(matches!(
            add(&connection, "missing", vec![link("a.dev", "")]),
            Err(AppError::NotFound(_))
        ));
    }

    #[test]
    fn add_refreshes_the_task_timestamp() {
        let connection = open_in_memory();
        let task_id = task(&connection);
        connection
            .execute(
                "UPDATE tasks SET updated_at = '2000-01-01T00:00:00.000Z' WHERE id = ?1",
                [&task_id],
            )
            .unwrap();

        add(&connection, &task_id, vec![link("a.dev", "")]).unwrap();

        let task = tasks::get(&connection, &task_id).unwrap();
        assert_ne!(task.updated_at, "2000-01-01T00:00:00.000Z");
        assert_eq!(task.resource_count, 1);
    }

    #[test]
    fn moved_file_is_kept_but_marked_unavailable() {
        let connection = open_in_memory();
        let task_id = task(&connection);
        let dir = TempDir::new("missing");
        let file = dir.file("brief.pdf");
        let added = add(&connection, &task_id, vec![path(&file)]).unwrap();

        std::fs::remove_file(&file).unwrap();

        let resource = get(&connection, &added[0].id).unwrap();
        assert!(!resource.available);
        assert!(matches!(
            open_target(&connection, &resource.id),
            Err(AppError::Unavailable(_))
        ));
        assert_eq!(list(&connection, &task_id).unwrap().len(), 1);
    }

    #[test]
    fn relink_points_a_missing_file_at_its_new_location() {
        let connection = open_in_memory();
        let task_id = task(&connection);
        let dir = TempDir::new("relink");
        let old = dir.file("old.pdf");
        let added = add(&connection, &task_id, vec![path(&old)]).unwrap();
        std::fs::remove_file(&old).unwrap();
        let new = dir.file("new.pdf");

        let relinked = relink(&connection, &added[0].id, new.clone()).unwrap();

        assert_eq!(relinked.path.as_deref(), Some(new.as_str()));
        assert_eq!(relinked.name, "new.pdf");
        assert!(relinked.available);
    }

    #[test]
    fn relink_rejects_a_different_kind_or_a_duplicate() {
        let connection = open_in_memory();
        let task_id = task(&connection);
        let dir = TempDir::new("relink-reject");
        let file = dir.file("a.pdf");
        let other = dir.file("b.pdf");
        let folder = dir.folder("project");
        let added = add(&connection, &task_id, vec![path(&file), path(&other)]).unwrap();

        assert!(matches!(
            relink(&connection, &added[0].id, folder),
            Err(AppError::Validation(_))
        ));
        assert!(matches!(
            relink(&connection, &added[0].id, other),
            Err(AppError::Validation(_))
        ));
        assert_eq!(get(&connection, &added[0].id).unwrap().path, Some(file));
    }

    #[test]
    fn update_link_changes_url_and_name() {
        let connection = open_in_memory();
        let task_id = task(&connection);
        let added = add(&connection, &task_id, vec![link("a.dev", "Old")]).unwrap();

        let updated = update_link(
            &connection,
            &added[0].id,
            "b.dev/docs".to_string(),
            String::new(),
        )
        .unwrap();

        assert_eq!(updated.url.as_deref(), Some("https://b.dev/docs"));
        assert_eq!(updated.name, "https://b.dev/docs");
    }

    #[test]
    fn update_link_keeps_its_own_url_but_rejects_another_resources() {
        let connection = open_in_memory();
        let task_id = task(&connection);
        let added = add(
            &connection,
            &task_id,
            vec![link("a.dev", ""), link("b.dev", "")],
        )
        .unwrap();

        assert!(
            update_link(
                &connection,
                &added[0].id,
                "a.dev".to_string(),
                "A".to_string()
            )
            .is_ok()
        );
        assert!(matches!(
            update_link(
                &connection,
                &added[0].id,
                "b.dev".to_string(),
                String::new()
            ),
            Err(AppError::Validation(_))
        ));
    }

    #[test]
    fn update_link_rejects_files() {
        let connection = open_in_memory();
        let task_id = task(&connection);
        let dir = TempDir::new("update-link-file");
        let added = add(&connection, &task_id, vec![path(&dir.file("a.pdf"))]).unwrap();

        assert!(matches!(
            update_link(
                &connection,
                &added[0].id,
                "a.dev".to_string(),
                String::new()
            ),
            Err(AppError::Validation(_))
        ));
    }

    #[test]
    fn remove_deletes_the_reference_and_keeps_the_file() {
        let connection = open_in_memory();
        let task_id = task(&connection);
        let dir = TempDir::new("remove");
        let file = dir.file("brief.pdf");
        let added = add(&connection, &task_id, vec![path(&file)]).unwrap();

        remove(&connection, &added[0].id).unwrap();

        assert!(list(&connection, &task_id).unwrap().is_empty());
        assert!(Path::new(&file).exists());
        assert!(matches!(
            remove(&connection, &added[0].id),
            Err(AppError::NotFound(_))
        ));
    }

    #[test]
    fn remove_from_task_ignores_other_tasks_resources() {
        let connection = open_in_memory();
        let first = task(&connection);
        let second = task(&connection);
        let theirs = add(&connection, &second, vec![link("a.dev", "")]).unwrap();

        remove_from_task(&connection, &first, &[theirs[0].id.clone()]).unwrap();

        assert_eq!(list(&connection, &second).unwrap().len(), 1);
    }

    #[test]
    fn open_target_returns_links_and_reveal_rejects_them() {
        let connection = open_in_memory();
        let task_id = task(&connection);
        let added = add(&connection, &task_id, vec![link("a.dev", "")]).unwrap();

        assert!(matches!(
            open_target(&connection, &added[0].id),
            Ok(OpenTarget::Url(url)) if url == "https://a.dev/"
        ));
        assert!(matches!(
            reveal_target(&connection, &added[0].id),
            Err(AppError::Validation(_))
        ));
    }

    #[test]
    fn deleting_a_task_keeps_attached_files() {
        let connection = open_in_memory();
        let task_id = task(&connection);
        let dir = TempDir::new("delete-task");
        let file = dir.file("brief.pdf");
        add(&connection, &task_id, vec![path(&file)]).unwrap();

        tasks::delete(&connection, &task_id).unwrap();

        assert!(list(&connection, &task_id).unwrap().is_empty());
        assert!(Path::new(&file).exists());
    }
}
