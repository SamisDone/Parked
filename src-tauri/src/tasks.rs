use rusqlite::types::{FromSql, FromSqlError, FromSqlResult, ToSql, ToSqlOutput, ValueRef};
use rusqlite::{Connection, OptionalExtension, Row};
use serde::{Deserialize, Serialize};

use crate::error::AppError;
use crate::resources::{self, NewResource};

const TITLE_MAX_CHARS: usize = 200;
const PROGRESS_NOTE_MAX_CHARS: usize = 10_000;
const NEXT_ACTION_MAX_CHARS: usize = 5_000;

const TASK_COLUMNS: &str = "id, title, progress_note, next_action, status, created_at,      updated_at, completed_at,      (SELECT count(*) FROM resources WHERE resources.task_id = tasks.id)";

const TASK_NOT_FOUND: &str = "This task no longer exists.";

// Millisecond precision keeps "recently updated" ordering stable when several
// edits land within the same second.
pub(crate) const NOW_SQL: &str = "strftime('%Y-%m-%dT%H:%M:%fZ', 'now')";

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum TaskStatus {
    Parked,
    Active,
    Completed,
}

impl TaskStatus {
    pub(crate) fn as_str(self) -> &'static str {
        match self {
            TaskStatus::Parked => "parked",
            TaskStatus::Active => "active",
            TaskStatus::Completed => "completed",
        }
    }
}

impl ToSql for TaskStatus {
    fn to_sql(&self) -> rusqlite::Result<ToSqlOutput<'_>> {
        Ok(self.as_str().into())
    }
}

impl FromSql for TaskStatus {
    fn column_result(value: ValueRef<'_>) -> FromSqlResult<Self> {
        match value.as_str()? {
            "parked" => Ok(TaskStatus::Parked),
            "active" => Ok(TaskStatus::Active),
            "completed" => Ok(TaskStatus::Completed),
            _ => Err(FromSqlError::InvalidType),
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum StatusAction {
    Resume,
    Park,
    Complete,
    Reopen,
}

impl StatusAction {
    pub(crate) fn past_tense(self) -> &'static str {
        match self {
            StatusAction::Resume => "resumed",
            StatusAction::Park => "parked",
            StatusAction::Complete => "completed",
            StatusAction::Reopen => "reopened",
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Task {
    pub id: String,
    pub title: String,
    pub progress_note: String,
    pub next_action: String,
    pub status: TaskStatus,
    pub created_at: String,
    pub updated_at: String,
    pub completed_at: Option<String>,
    pub resource_count: i64,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TaskInput {
    pub title: String,
    pub progress_note: String,
    pub next_action: String,
}

// Resources changed in the same save as the task's text, so Cancel on the
// edit form can discard both together.
#[derive(Debug, Clone, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ResourceChanges {
    pub add: Vec<NewResource>,
    pub remove: Vec<String>,
}

fn transition(from: TaskStatus, action: StatusAction) -> Option<TaskStatus> {
    use StatusAction::*;
    use TaskStatus::*;

    match (from, action) {
        (Parked, Resume) => Some(Active),
        (Active, Park) => Some(Parked),
        (Parked | Active, Complete) => Some(Completed),
        (Completed, Reopen) => Some(Parked),
        _ => None,
    }
}

// Limits are in characters (Unicode scalar values), not bytes, so non-Latin
// text gets the same room as English.
fn check_length(value: &str, max_chars: usize, message: &str) -> Result<(), AppError> {
    if value.chars().count() > max_chars {
        return Err(AppError::Validation(message.to_string()));
    }
    Ok(())
}

fn validate(input: TaskInput) -> Result<TaskInput, AppError> {
    let title = input.title.trim().to_string();
    if title.is_empty() {
        return Err(AppError::Validation("Give the task a title.".to_string()));
    }
    check_length(
        &title,
        TITLE_MAX_CHARS,
        "The title can be at most 200 characters.",
    )?;
    check_length(
        &input.progress_note,
        PROGRESS_NOTE_MAX_CHARS,
        "The progress note can be at most 10,000 characters.",
    )?;
    check_length(
        &input.next_action,
        NEXT_ACTION_MAX_CHARS,
        "The next action can be at most 5,000 characters.",
    )?;
    Ok(TaskInput { title, ..input })
}

fn task_from_row(row: &Row<'_>) -> rusqlite::Result<Task> {
    Ok(Task {
        id: row.get(0)?,
        title: row.get(1)?,
        progress_note: row.get(2)?,
        next_action: row.get(3)?,
        status: row.get(4)?,
        created_at: row.get(5)?,
        updated_at: row.get(6)?,
        completed_at: row.get(7)?,
        resource_count: row.get(8)?,
    })
}

fn list_where(connection: &Connection, clause: &str) -> Result<Vec<Task>, AppError> {
    let sql = format!("SELECT {TASK_COLUMNS} FROM tasks {clause}");
    let mut statement = connection.prepare(&sql)?;
    let tasks = statement
        .query_map([], task_from_row)?
        .collect::<rusqlite::Result<Vec<_>>>()?;
    Ok(tasks)
}

pub fn create(
    connection: &Connection,
    input: TaskInput,
    resources: Vec<NewResource>,
) -> Result<Task, AppError> {
    let input = validate(input)?;
    let resources = resources::prepare_all(resources)?;
    let transaction = connection.unchecked_transaction()?;
    let id: String = transaction.query_row(
        &format!(
            "INSERT INTO tasks (id, title, progress_note, next_action, created_at, updated_at)
             VALUES (lower(hex(randomblob(16))), ?1, ?2, ?3, {NOW_SQL}, {NOW_SQL})
             RETURNING id"
        ),
        (&input.title, &input.progress_note, &input.next_action),
        |row| row.get(0),
    )?;
    resources::insert_all(&transaction, &id, resources)?;
    let task = get(&transaction, &id)?;
    transaction.commit()?;
    Ok(task)
}

pub fn get(connection: &Connection, id: &str) -> Result<Task, AppError> {
    let sql = format!("SELECT {TASK_COLUMNS} FROM tasks WHERE id = ?1");
    connection
        .query_row(&sql, [id], task_from_row)
        .optional()?
        .ok_or(AppError::NotFound(TASK_NOT_FOUND))
}

// rowid breaks ties between rows saved in the same millisecond, newest first.
pub fn list_unfinished(connection: &Connection) -> Result<Vec<Task>, AppError> {
    list_where(
        connection,
        "WHERE status != 'completed' ORDER BY updated_at DESC, rowid DESC",
    )
}

pub fn list_completed(connection: &Connection) -> Result<Vec<Task>, AppError> {
    list_where(
        connection,
        "WHERE status = 'completed' ORDER BY completed_at DESC, rowid DESC",
    )
}

pub fn update(
    connection: &Connection,
    id: &str,
    input: TaskInput,
    changes: ResourceChanges,
) -> Result<Task, AppError> {
    let input = validate(input)?;
    let added = resources::prepare_all(changes.add)?;
    let transaction = connection.unchecked_transaction()?;
    get(&transaction, id)?;
    resources::remove_from_task(&transaction, id, &changes.remove)?;
    resources::insert_all(&transaction, id, added)?;
    let task = transaction.query_row(
        &format!(
            "UPDATE tasks
             SET title = ?2, progress_note = ?3, next_action = ?4, updated_at = {NOW_SQL}
             WHERE id = ?1
             RETURNING {TASK_COLUMNS}"
        ),
        (id, &input.title, &input.progress_note, &input.next_action),
        task_from_row,
    )?;
    transaction.commit()?;
    Ok(task)
}

pub fn change_status(
    connection: &Connection,
    id: &str,
    action: StatusAction,
) -> Result<Task, AppError> {
    let current = get(connection, id)?;
    let next = transition(current.status, action).ok_or(AppError::InvalidTransition {
        from: current.status,
        action,
    })?;
    let sql = format!(
        "UPDATE tasks
         SET status = ?2,
             updated_at = {NOW_SQL},
             completed_at = CASE WHEN ?2 = 'completed' THEN {NOW_SQL} ELSE NULL END
         WHERE id = ?1
         RETURNING {TASK_COLUMNS}"
    );
    connection
        .query_row(&sql, (id, next), task_from_row)
        .optional()?
        .ok_or(AppError::NotFound(TASK_NOT_FOUND))
}

pub fn delete(connection: &Connection, id: &str) -> Result<(), AppError> {
    let deleted = connection.execute("DELETE FROM tasks WHERE id = ?1", [id])?;
    if deleted == 0 {
        return Err(AppError::NotFound(TASK_NOT_FOUND));
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db::open_in_memory;
    use StatusAction::*;
    use TaskStatus::*;

    const OLD: &str = "2000-01-01T00:00:00.000Z";

    fn input(title: &str) -> TaskInput {
        TaskInput {
            title: title.to_string(),
            progress_note: String::new(),
            next_action: String::new(),
        }
    }

    fn input_with_notes(title: &str, note: &str, next: &str) -> TaskInput {
        TaskInput {
            title: title.to_string(),
            progress_note: note.to_string(),
            next_action: next.to_string(),
        }
    }

    fn set_updated_at(connection: &Connection, id: &str, value: &str) {
        connection
            .execute(
                "UPDATE tasks SET updated_at = ?2 WHERE id = ?1",
                (id, value),
            )
            .unwrap();
    }

    fn is_validation(result: Result<TaskInput, AppError>) -> bool {
        matches!(result, Err(AppError::Validation(_)))
    }

    #[test]
    fn validate_trims_title_but_keeps_notes_as_typed() {
        let valid = validate(input_with_notes("  Thesis  ", "  note\n", "\tnext ")).unwrap();
        assert_eq!(valid.title, "Thesis");
        assert_eq!(valid.progress_note, "  note\n");
        assert_eq!(valid.next_action, "\tnext ");
    }

    #[test]
    fn validate_rejects_empty_or_whitespace_title() {
        assert!(is_validation(validate(input(""))));
        assert!(is_validation(validate(input(" \t\n "))));
    }

    #[test]
    fn validate_title_limit_is_in_characters() {
        assert!(validate(input(&"a".repeat(200))).is_ok());
        assert!(is_validation(validate(input(&"a".repeat(201)))));
        // 200 characters but 600 bytes in UTF-8.
        assert!(validate(input(&"界".repeat(200))).is_ok());
        assert!(is_validation(validate(input(&"界".repeat(201)))));
    }

    #[test]
    fn validate_limit_counts_title_after_trimming() {
        let padded = format!("  {}  ", "a".repeat(200));
        assert!(validate(input(&padded)).is_ok());
    }

    #[test]
    fn validate_progress_note_limit_is_in_characters() {
        assert!(validate(input_with_notes("T", &"é".repeat(10_000), "")).is_ok());
        assert!(is_validation(validate(input_with_notes(
            "T",
            &"é".repeat(10_001),
            ""
        ))));
    }

    #[test]
    fn validate_next_action_limit_is_in_characters() {
        assert!(validate(input_with_notes("T", "", &"é".repeat(5_000))).is_ok());
        assert!(is_validation(validate(input_with_notes(
            "T",
            "",
            &"é".repeat(5_001)
        ))));
    }

    #[test]
    fn transition_allows_only_the_documented_moves() {
        let statuses = [Parked, Active, Completed];
        let actions = [Resume, Park, Complete, Reopen];
        let allowed = [
            (Parked, Resume, Active),
            (Active, Park, Parked),
            (Active, Complete, Completed),
            (Parked, Complete, Completed),
            (Completed, Reopen, Parked),
        ];

        for from in statuses {
            for action in actions {
                let expected = allowed
                    .iter()
                    .find(|(f, a, _)| *f == from && *a == action)
                    .map(|(_, _, to)| *to);
                assert_eq!(transition(from, action), expected, "{from:?} + {action:?}");
            }
        }
    }

    #[test]
    fn create_stores_a_parked_task() {
        let connection = open_in_memory();
        let task = create(
            &connection,
            input_with_notes(" Thesis ", "Read", "Write"),
            Vec::new(),
        )
        .unwrap();

        assert_eq!(task.title, "Thesis");
        assert_eq!(task.progress_note, "Read");
        assert_eq!(task.next_action, "Write");
        assert_eq!(task.status, Parked);
        assert_eq!(task.created_at, task.updated_at);
        assert_eq!(task.completed_at, None);
        assert_eq!(task.id.len(), 32);
        assert_eq!(get(&connection, &task.id).unwrap(), task);
    }

    #[test]
    fn create_rejects_invalid_input_without_saving() {
        let connection = open_in_memory();
        assert!(matches!(
            create(&connection, input("  "), Vec::new()),
            Err(AppError::Validation(_))
        ));
        assert!(list_unfinished(&connection).unwrap().is_empty());
    }

    #[test]
    fn get_missing_task_is_not_found() {
        let connection = open_in_memory();
        assert!(matches!(
            get(&connection, "missing"),
            Err(AppError::NotFound(_))
        ));
    }

    #[test]
    fn update_changes_fields_and_refreshes_updated_at() {
        let connection = open_in_memory();
        let task = create(&connection, input("Thesis"), Vec::new()).unwrap();
        set_updated_at(&connection, &task.id, OLD);

        let updated = update(
            &connection,
            &task.id,
            input_with_notes(" Thesis v2 ", "Drafted", "Edit"),
            ResourceChanges::default(),
        )
        .unwrap();

        assert_eq!(updated.title, "Thesis v2");
        assert_eq!(updated.progress_note, "Drafted");
        assert_eq!(updated.next_action, "Edit");
        assert_eq!(updated.created_at, task.created_at);
        assert_ne!(updated.updated_at, OLD);
    }

    #[test]
    fn update_rejects_invalid_input_and_keeps_the_task() {
        let connection = open_in_memory();
        let task = create(&connection, input("Thesis"), Vec::new()).unwrap();

        assert!(matches!(
            update(&connection, &task.id, input(""), ResourceChanges::default()),
            Err(AppError::Validation(_))
        ));
        assert_eq!(get(&connection, &task.id).unwrap().title, "Thesis");
    }

    #[test]
    fn update_missing_task_is_not_found() {
        let connection = open_in_memory();
        assert!(matches!(
            update(
                &connection,
                "missing",
                input("Thesis"),
                ResourceChanges::default()
            ),
            Err(AppError::NotFound(_))
        ));
    }

    #[test]
    fn list_unfinished_excludes_completed_and_sorts_by_last_update() {
        let connection = open_in_memory();
        let first = create(&connection, input("First"), Vec::new()).unwrap();
        let second = create(&connection, input("Second"), Vec::new()).unwrap();
        let done = create(&connection, input("Done"), Vec::new()).unwrap();
        change_status(&connection, &done.id, Complete).unwrap();
        set_updated_at(&connection, &first.id, "2026-01-02T00:00:00.000Z");
        set_updated_at(&connection, &second.id, "2026-01-01T00:00:00.000Z");

        let titles: Vec<String> = list_unfinished(&connection)
            .unwrap()
            .into_iter()
            .map(|task| task.title)
            .collect();

        assert_eq!(titles, ["First", "Second"]);
    }

    #[test]
    fn list_unfinished_includes_active_tasks() {
        let connection = open_in_memory();
        let task = create(&connection, input("Thesis"), Vec::new()).unwrap();
        change_status(&connection, &task.id, Resume).unwrap();

        assert_eq!(list_unfinished(&connection).unwrap().len(), 1);
    }

    #[test]
    fn list_completed_sorts_by_completion_date() {
        let connection = open_in_memory();
        let older = create(&connection, input("Older"), Vec::new()).unwrap();
        let newer = create(&connection, input("Newer"), Vec::new()).unwrap();
        create(&connection, input("Open"), Vec::new()).unwrap();
        change_status(&connection, &older.id, Complete).unwrap();
        change_status(&connection, &newer.id, Complete).unwrap();
        connection
            .execute(
                "UPDATE tasks SET completed_at = ?2 WHERE id = ?1",
                (&older.id, OLD),
            )
            .unwrap();

        let titles: Vec<String> = list_completed(&connection)
            .unwrap()
            .into_iter()
            .map(|task| task.title)
            .collect();

        assert_eq!(titles, ["Newer", "Older"]);
    }

    #[test]
    fn complete_sets_completed_at_and_reopen_clears_it() {
        let connection = open_in_memory();
        let task = create(&connection, input("Thesis"), Vec::new()).unwrap();
        set_updated_at(&connection, &task.id, OLD);

        let completed = change_status(&connection, &task.id, Complete).unwrap();
        assert_eq!(completed.status, Completed);
        assert!(completed.completed_at.is_some());
        assert_ne!(completed.updated_at, OLD);

        let reopened = change_status(&connection, &task.id, Reopen).unwrap();
        assert_eq!(reopened.status, Parked);
        assert_eq!(reopened.completed_at, None);
    }

    #[test]
    fn resume_and_park_move_between_active_and_parked() {
        let connection = open_in_memory();
        let task = create(&connection, input("Thesis"), Vec::new()).unwrap();

        assert_eq!(
            change_status(&connection, &task.id, Resume).unwrap().status,
            Active
        );
        assert_eq!(
            change_status(&connection, &task.id, Park).unwrap().status,
            Parked
        );
    }

    #[test]
    fn change_status_rejects_invalid_transition_and_keeps_the_task() {
        let connection = open_in_memory();
        let task = create(&connection, input("Thesis"), Vec::new()).unwrap();
        change_status(&connection, &task.id, Complete).unwrap();

        assert!(matches!(
            change_status(&connection, &task.id, Complete),
            Err(AppError::InvalidTransition {
                from: Completed,
                action: Complete
            })
        ));
        assert_eq!(get(&connection, &task.id).unwrap().status, Completed);
    }

    #[test]
    fn change_status_missing_task_is_not_found() {
        let connection = open_in_memory();
        assert!(matches!(
            change_status(&connection, "missing", Complete),
            Err(AppError::NotFound(_))
        ));
    }

    fn link(url: &str) -> NewResource {
        NewResource::Url {
            url: url.to_string(),
            name: String::new(),
        }
    }

    #[test]
    fn create_saves_resources_with_the_task() {
        let connection = open_in_memory();
        let task = create(
            &connection,
            input("Thesis"),
            vec![link("a.dev"), link("b.dev")],
        )
        .unwrap();

        assert_eq!(task.resource_count, 2);
        assert_eq!(resources::list(&connection, &task.id).unwrap().len(), 2);
    }

    #[test]
    fn create_saves_nothing_when_a_resource_is_invalid() {
        let connection = open_in_memory();
        let result = create(
            &connection,
            input("Thesis"),
            vec![link("a.dev"), link("not a link")],
        );

        assert!(matches!(result, Err(AppError::Validation(_))));
        assert!(list_unfinished(&connection).unwrap().is_empty());
    }

    #[test]
    fn update_applies_resource_changes_with_the_text() {
        let connection = open_in_memory();
        let task = create(&connection, input("Thesis"), vec![link("a.dev")]).unwrap();
        let old = resources::list(&connection, &task.id).unwrap();

        let updated = update(
            &connection,
            &task.id,
            input("Thesis v2"),
            ResourceChanges {
                add: vec![link("b.dev")],
                remove: vec![old[0].id.clone()],
            },
        )
        .unwrap();

        let urls: Vec<Option<String>> = resources::list(&connection, &task.id)
            .unwrap()
            .into_iter()
            .map(|resource| resource.url)
            .collect();
        assert_eq!(updated.title, "Thesis v2");
        assert_eq!(updated.resource_count, 1);
        assert_eq!(urls, [Some("https://b.dev/".to_string())]);
    }

    #[test]
    fn update_keeps_everything_when_an_added_resource_is_invalid() {
        let connection = open_in_memory();
        let task = create(&connection, input("Thesis"), vec![link("a.dev")]).unwrap();
        let old = resources::list(&connection, &task.id).unwrap();

        let result = update(
            &connection,
            &task.id,
            input("Thesis v2"),
            ResourceChanges {
                add: vec![link("not a link")],
                remove: vec![old[0].id.clone()],
            },
        );

        assert!(matches!(result, Err(AppError::Validation(_))));
        assert_eq!(get(&connection, &task.id).unwrap().title, "Thesis");
        assert_eq!(resources::list(&connection, &task.id).unwrap(), old);
    }

    #[test]
    fn list_unfinished_counts_resources_per_task() {
        let connection = open_in_memory();
        create(&connection, input("None"), Vec::new()).unwrap();
        create(
            &connection,
            input("Two"),
            vec![link("a.dev"), link("b.dev")],
        )
        .unwrap();

        let counts: Vec<(String, i64)> = list_unfinished(&connection)
            .unwrap()
            .into_iter()
            .map(|task| (task.title, task.resource_count))
            .collect();

        assert_eq!(counts, [("Two".to_string(), 2), ("None".to_string(), 0)]);
    }

    #[test]
    fn delete_removes_only_that_task() {
        let connection = open_in_memory();
        let keep = create(&connection, input("Keep"), Vec::new()).unwrap();
        let remove = create(&connection, input("Remove"), Vec::new()).unwrap();

        delete(&connection, &remove.id).unwrap();

        assert!(matches!(
            get(&connection, &remove.id),
            Err(AppError::NotFound(_))
        ));
        assert!(get(&connection, &keep.id).is_ok());
    }

    #[test]
    fn delete_missing_task_is_not_found() {
        let connection = open_in_memory();
        assert!(matches!(
            delete(&connection, "missing"),
            Err(AppError::NotFound(_))
        ));
    }
}
