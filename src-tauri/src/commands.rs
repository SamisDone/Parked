use rusqlite::Connection;
use serde::Serialize;
use tauri::{AppHandle, Manager, Window};
use tauri_plugin_dialog::{DialogExt, FilePath};
use tauri_plugin_opener::OpenerExt;

use crate::db::Database;
use crate::error::AppError;
use crate::resources::{self, NewResource, OpenTarget, PathInfo, Resource};
use crate::tasks::{self, ResourceChanges, StatusAction, Task, TaskInput};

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

    fn system(message: &str, detail: impl std::fmt::Display) -> Self {
        eprintln!("Parked system error: {detail}");
        CommandError {
            kind: "system",
            message: message.to_string(),
        }
    }
}

impl From<AppError> for CommandError {
    fn from(error: AppError) -> Self {
        let kind = match &error {
            AppError::Validation(_) => "validation",
            AppError::NotFound(_) => "notFound",
            AppError::InvalidTransition { .. } => "invalidTransition",
            AppError::Unavailable(_) => "unavailable",
            AppError::Database(_) => return CommandError::internal(error),
        };
        CommandError {
            kind,
            message: error.to_string(),
        }
    }
}

// Tauri runs plain `fn` commands on the main thread, which also drives the
// window, and blocking I/O inside an `async fn` would stall an async worker.
// Moving each blocking call onto the blocking pool keeps both free.
async fn blocking<T, F>(operation: F) -> Result<T, CommandError>
where
    T: Send + 'static,
    F: FnOnce() -> Result<T, CommandError> + Send + 'static,
{
    tauri::async_runtime::spawn_blocking(operation)
        .await
        .map_err(CommandError::internal)?
}

async fn with_connection<T, F>(app: AppHandle, operation: F) -> Result<T, CommandError>
where
    T: Send + 'static,
    F: FnOnce(&Connection) -> Result<T, AppError> + Send + 'static,
{
    blocking(move || {
        let database = app.state::<Database>();
        let connection = database.connection();
        operation(&connection).map_err(CommandError::from)
    })
    .await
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
pub async fn create_task(
    app: AppHandle,
    input: TaskInput,
    resources: Vec<NewResource>,
) -> Result<Task, CommandError> {
    with_connection(app, move |connection| {
        tasks::create(connection, input, resources)
    })
    .await
}

#[tauri::command]
pub async fn update_task(
    app: AppHandle,
    id: String,
    input: TaskInput,
    changes: ResourceChanges,
) -> Result<Task, CommandError> {
    with_connection(app, move |connection| {
        tasks::update(connection, &id, input, changes)
    })
    .await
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

#[tauri::command]
pub async fn list_resources(
    app: AppHandle,
    task_id: String,
) -> Result<Vec<Resource>, CommandError> {
    with_connection(app, move |connection| resources::list(connection, &task_id)).await
}

#[tauri::command]
pub async fn add_resources(
    app: AppHandle,
    task_id: String,
    resources: Vec<NewResource>,
) -> Result<Vec<Resource>, CommandError> {
    with_connection(app, move |connection| {
        resources::add(connection, &task_id, resources)
    })
    .await
}

#[tauri::command]
pub async fn update_link(
    app: AppHandle,
    id: String,
    url: String,
    name: String,
) -> Result<Resource, CommandError> {
    with_connection(app, move |connection| {
        resources::update_link(connection, &id, url, name)
    })
    .await
}

#[tauri::command]
pub async fn relink_resource(
    app: AppHandle,
    id: String,
    path: String,
) -> Result<Resource, CommandError> {
    with_connection(app, move |connection| {
        resources::relink(connection, &id, path)
    })
    .await
}

#[tauri::command]
pub async fn remove_resource(app: AppHandle, id: String) -> Result<(), CommandError> {
    with_connection(app, move |connection| resources::remove(connection, &id)).await
}

// Lets the forms show attachments as files or folders before the task exists.
#[tauri::command]
pub async fn describe_paths(paths: Vec<String>) -> Result<Vec<PathInfo>, CommandError> {
    blocking(move || {
        paths
            .iter()
            .map(|path| resources::describe(path).map_err(CommandError::from))
            .collect()
    })
    .await
}

#[tauri::command]
pub fn check_url(url: String) -> Result<String, CommandError> {
    resources::normalize_url(&url).map_err(CommandError::from)
}

#[tauri::command]
pub async fn open_resource(app: AppHandle, id: String) -> Result<(), CommandError> {
    let target = with_connection(app.clone(), move |connection| {
        resources::open_target(connection, &id)
    })
    .await?;
    blocking(move || {
        let opener = app.opener();
        match target {
            OpenTarget::Path(path) => opener.open_path(path, None::<&str>).map_err(|error| {
                CommandError::system("Windows could not open this item. Please try again.", error)
            }),
            OpenTarget::Url(url) => opener.open_url(url, None::<&str>).map_err(|error| {
                CommandError::system("Windows could not open this link in your browser.", error)
            }),
        }
    })
    .await
}

#[tauri::command]
pub async fn reveal_resource(app: AppHandle, id: String) -> Result<(), CommandError> {
    let path = with_connection(app.clone(), move |connection| {
        resources::reveal_target(connection, &id)
    })
    .await?;
    blocking(move || {
        app.opener().reveal_item_in_dir(path).map_err(|error| {
            CommandError::system("Windows could not show this item in File Explorer.", error)
        })
    })
    .await
}

fn into_path_string(path: FilePath) -> Result<String, CommandError> {
    const UNSUPPORTED: &str = "Parked cannot attach this item because its path contains \
                               characters it cannot store.";
    let path = path
        .into_path()
        .map_err(|error| CommandError::system(UNSUPPORTED, error))?;
    path.into_os_string()
        .into_string()
        .map_err(|path| CommandError::system(UNSUPPORTED, path.to_string_lossy()))
}

// The pickers run from Rust rather than the webview, so the webview needs no
// dialog permissions and only ever sees paths the user chose.
#[tauri::command]
pub async fn pick_files(window: Window, multiple: bool) -> Result<Vec<String>, CommandError> {
    blocking(move || {
        let dialog = window.dialog().file().set_parent(&window);
        let picked = if multiple {
            dialog.blocking_pick_files().unwrap_or_default()
        } else {
            dialog.blocking_pick_file().into_iter().collect()
        };
        picked.into_iter().map(into_path_string).collect()
    })
    .await
}

#[tauri::command]
pub async fn pick_folder(window: Window) -> Result<Option<String>, CommandError> {
    blocking(move || {
        window
            .dialog()
            .file()
            .set_parent(&window)
            .blocking_pick_folder()
            .map(into_path_string)
            .transpose()
    })
    .await
}
