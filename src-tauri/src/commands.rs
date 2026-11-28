use rusqlite::Connection;
use serde::Serialize;
use tauri::{AppHandle, Manager, Window};
use tauri_plugin_autostart::ManagerExt;
use tauri_plugin_dialog::{DialogExt, FilePath};
use tauri_plugin_opener::OpenerExt;

use crate::db::Database;
use crate::desktop::{self, DesktopState};
use crate::error::AppError;
use crate::platform;
use crate::resources::{self, NewResource, OpenTarget, PathInfo, Resource};
use crate::settings::{self, Theme};
use crate::tasks::{self, ResourceChanges, StatusAction, Task, TaskInput, TaskQuery};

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

// Picks the wording for the system Parked is running on, so a Linux user is
// never told that Windows refused something.
const fn by_os(windows: &'static str, other: &'static str) -> &'static str {
    if cfg!(windows) { windows } else { other }
}

impl From<AppError> for CommandError {
    fn from(error: AppError) -> Self {
        let kind = match &error {
            AppError::Validation(_) => "validation",
            AppError::NotFound(_) => "notFound",
            AppError::InvalidTransition { .. } => "invalidTransition",
            AppError::Unavailable(_) => "unavailable",
            AppError::Unopened(_) => "unopened",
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
        let connection = database.connection()?;
        operation(&connection).map_err(CommandError::from)
    })
    .await
}

#[tauri::command]
pub async fn list_tasks(app: AppHandle, query: TaskQuery) -> Result<Vec<Task>, CommandError> {
    with_connection(app, move |connection| tasks::list(connection, &query)).await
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
                CommandError::system(
                    by_os(
                        "Windows could not open this item. Please try again.",
                        "Your system could not open this item. Check that an app is set to \
                         open this type of file, then try again.",
                    ),
                    error,
                )
            }),
            OpenTarget::Url(url) => opener.open_url(url, None::<&str>).map_err(|error| {
                CommandError::system(
                    by_os(
                        "Windows could not open this link in your browser.",
                        "Your system could not open this link. Check that a default browser \
                         is set, then try again.",
                    ),
                    error,
                )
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
            CommandError::system(
                by_os(
                    "Windows could not show this item in File Explorer.",
                    "Your file manager could not show this item.",
                ),
                error,
            )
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

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum ShortcutStatus {
    Active,
    // The system or another app refused the saved shortcut at startup.
    InUse,
    // The session cannot deliver global shortcuts at all, as on Wayland.
    Unsupported,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SettingsView {
    theme: Theme,
    close_to_tray: bool,
    minimize_to_tray: bool,
    shortcut: String,
    // Lets the settings screen say why a shortcut is not working.
    shortcut_status: ShortcutStatus,
    // False when the desktop shows no tray icons, so the tray options
    // cannot work and the settings screen says so.
    tray_available: bool,
    // False on Wayland, which never tells apps their window was minimized,
    // so hiding in the tray on minimize cannot work.
    minimize_reported: bool,
    launch_at_startup: bool,
    data_dir: String,
    onboarded: bool,
}

fn data_dir(app: &AppHandle) -> Result<std::path::PathBuf, CommandError> {
    app.path().app_data_dir().map_err(CommandError::internal)
}

#[tauri::command]
pub async fn get_settings(app: AppHandle) -> Result<SettingsView, CommandError> {
    let preferences = with_connection(app.clone(), settings::load).await?;
    blocking(move || {
        let active = app.state::<DesktopState>().active_shortcut();
        let shortcut_status = if !platform::shortcuts_supported() {
            ShortcutStatus::Unsupported
        } else if active.as_deref() == Some(preferences.shortcut.as_str()) {
            ShortcutStatus::Active
        } else {
            ShortcutStatus::InUse
        };
        // The system keeps the startup entry, so it is read from there
        // rather than from a saved copy that could disagree with it.
        let launch_at_startup = app.autolaunch().is_enabled().map_err(|error| {
            CommandError::system("Parked could not read the startup setting.", error)
        })?;
        Ok(SettingsView {
            theme: preferences.theme,
            close_to_tray: preferences.close_to_tray,
            minimize_to_tray: preferences.minimize_to_tray,
            shortcut: preferences.shortcut,
            shortcut_status,
            tray_available: platform::tray_available(),
            minimize_reported: platform::minimize_reported(),
            launch_at_startup,
            data_dir: data_dir(&app)?.to_string_lossy().into_owned(),
            onboarded: preferences.onboarded,
        })
    })
    .await
}

#[tauri::command]
pub async fn set_theme(app: AppHandle, theme: Theme) -> Result<(), CommandError> {
    with_connection(app.clone(), move |connection| {
        settings::set_theme(connection, theme)
    })
    .await?;
    desktop::apply_theme(&app, theme);
    Ok(())
}

#[tauri::command]
pub async fn set_close_to_tray(app: AppHandle, enabled: bool) -> Result<(), CommandError> {
    with_connection(app.clone(), move |connection| {
        settings::set_close_to_tray(connection, enabled)
    })
    .await?;
    app.state::<DesktopState>().set_close_to_tray(enabled);
    Ok(())
}

#[tauri::command]
pub async fn set_minimize_to_tray(app: AppHandle, enabled: bool) -> Result<(), CommandError> {
    with_connection(app.clone(), move |connection| {
        settings::set_minimize_to_tray(connection, enabled)
    })
    .await?;
    app.state::<DesktopState>().set_minimize_to_tray(enabled);
    Ok(())
}

#[tauri::command]
pub async fn set_launch_at_startup(app: AppHandle, enabled: bool) -> Result<(), CommandError> {
    blocking(move || {
        let autolaunch = app.autolaunch();
        let result = if enabled {
            autolaunch.enable()
        } else {
            autolaunch.disable()
        };
        result.map_err(|error| {
            CommandError::system(
                by_os(
                    "Windows did not accept the startup setting. Please try again.",
                    "Parked could not change its entry in your autostart folder. \
                     Please try again.",
                ),
                error,
            )
        })
    })
    .await
}

// Saved only after the system accepts the new shortcut, so a refused one never
// replaces the working shortcut.
#[tauri::command]
pub async fn set_shortcut(app: AppHandle, shortcut: String) -> Result<(), CommandError> {
    let handle = app.clone();
    let text = shortcut.clone();
    blocking(move || desktop::change_shortcut(&handle, &text).map_err(CommandError::from)).await?;
    with_connection(app, move |connection| {
        settings::set_shortcut(connection, &shortcut)
    })
    .await
}

#[tauri::command]
pub async fn complete_onboarding(app: AppHandle) -> Result<(), CommandError> {
    with_connection(app, settings::complete_onboarding).await
}

#[tauri::command]
pub async fn open_data_folder(app: AppHandle) -> Result<(), CommandError> {
    blocking(move || {
        let dir = data_dir(&app)?;
        app.opener()
            .open_path(dir.to_string_lossy(), None::<&str>)
            .map_err(|error| {
                CommandError::system(
                    by_os(
                        "Windows could not open the data folder.",
                        "Your file manager could not open the data folder.",
                    ),
                    error,
                )
            })
    })
    .await
}

#[tauri::command]
pub async fn delete_all_tasks(app: AppHandle) -> Result<(), CommandError> {
    with_connection(app, settings::delete_all_tasks).await
}
