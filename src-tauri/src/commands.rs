use rusqlite::Connection;
use serde::Serialize;
use tauri::{AppHandle, Manager};

use crate::db::Database;
use crate::tasks::{self, StatusAction, Task, TaskError, TaskInput};

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CommandError {
    kind: &'static str,
    message: String,
}

impl CommandError {
    fn internal(detail: impl std::fmt::Display) -> Self {
        // The detail can contain file paths or SQL, so it goes to the log and
        // the user gets a plain explanation instead.
        eprintln!("Parked internal error: {detail}");
        CommandError {
            kind: "database",
            message: "Parked could not read or save your data. Please try again.".to_string(),
        }
    }
}

impl From<TaskError> for CommandError {
    fn from(error: TaskError) -> Self {
        let kind = match &error {
            TaskError::Validation(_) => "validation",
            TaskError::NotFound => "notFound",
            TaskError::InvalidTransition { .. } => "invalidTransition",
            TaskError::Database(_) => return CommandError::internal(error),
        };
        CommandError {
            kind,
            message: error.to_string(),
        }
    }
}

// Tauri runs plain `fn` commands on the main thread, which also drives the
// window, and blocking I/O inside an `async fn` would stall an async worker.
// Moving each query onto the blocking pool keeps both free.
async fn with_connection<T, F>(app: AppHandle, operation: F) -> Result<T, CommandError>
where
    T: Send + 'static,
    F: FnOnce(&Connection) -> Result<T, TaskError> + Send + 'static,
{
    tauri::async_runtime::spawn_blocking(move || {
        let database = app.state::<Database>();
        let connection = database.connection();
        operation(&connection).map_err(CommandError::from)
    })
    .await
    .map_err(CommandError::internal)?
}

#[tauri::command]
pub async fn list_unfinished_tasks(app: AppHandle) -> Result<Vec<Task>, CommandError> {
    with_connection(app, tasks::list_unfinished).await
}

#[tauri::command]
pub async fn list_completed_tasks(app: AppHandle) -> Result<Vec<Task>, CommandError> {
    with_connection(app, tasks::list_completed).await
}

#[tauri::command]
pub async fn get_task(app: AppHandle, id: String) -> Result<Task, CommandError> {
    with_connection(app, move |connection| tasks::get(connection, &id)).await
}

#[tauri::command]
pub async fn create_task(app: AppHandle, input: TaskInput) -> Result<Task, CommandError> {
    with_connection(app, move |connection| tasks::create(connection, input)).await
}

#[tauri::command]
pub async fn update_task(
    app: AppHandle,
    id: String,
    input: TaskInput,
) -> Result<Task, CommandError> {
    with_connection(app, move |connection| tasks::update(connection, &id, input)).await
}

#[tauri::command]
pub async fn change_task_status(
    app: AppHandle,
    id: String,
    action: StatusAction,
) -> Result<Task, CommandError> {
    with_connection(app, move |connection| {
        tasks::change_status(connection, &id, action)
    })
    .await
}

#[tauri::command]
pub async fn delete_task(app: AppHandle, id: String) -> Result<(), CommandError> {
    with_connection(app, move |connection| tasks::delete(connection, &id)).await
}
