mod commands;
mod db;
mod desktop;
mod error;
mod platform;
mod resources;
mod settings;
mod tasks;

use std::path::PathBuf;

use tauri::Manager;
use tauri_plugin_autostart::MacosLauncher;
use tauri_plugin_global_shortcut::ShortcutState;

// Settings come from the database, so a database that cannot be opened
// falls back to the defaults and the reason is shown in the window.
fn open_database(
    data_dir: tauri::Result<PathBuf>,
) -> (
    db::Database,
    settings::Preferences,
    Option<settings::WindowState>,
) {
    let opened = data_dir
        .map_err(|error| format!("Parked could not find its data folder: {error}"))
        .and_then(|dir| {
            std::fs::create_dir_all(&dir).map_err(|error| {
                format!(
                    "Parked could not create its data folder at {}: {error}",
                    dir.display()
                )
            })?;
            let path = dir.join("parked.db");
            db::open(&path).map_err(|error| {
                eprintln!("Parked could not open the database: {error}");
                db::failure_message(&error, &path)
            })
        });

    match opened {
        Ok(connection) => {
            let preferences = settings::load(&connection).unwrap_or_else(|error| {
                eprintln!("Parked could not read its settings: {error}");
                settings::Preferences::default()
            });
            let window_state = settings::window_state(&connection).ok().flatten();
            (db::Database::new(connection), preferences, window_state)
        }
        Err(message) => (
            db::Database::failed(message),
            settings::Preferences::default(),
            None,
        ),
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let result = tauri::Builder::default()
        // Registered first so a second launch hands over before it opens
        // anything of its own, and the running copy comes to the front.
        .plugin(tauri_plugin_single_instance::init(|app, args, _cwd| {
            if !args.iter().any(|arg| arg == desktop::HIDDEN_ARG) {
                desktop::show_main_window(app);
            }
        }))
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_autostart::init(
            MacosLauncher::LaunchAgent,
            Some(vec![desktop::HIDDEN_ARG]),
        ))
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, _shortcut, event| {
                    if event.state == ShortcutState::Pressed {
                        desktop::show_main_window(app);
                    }
                })
                .build(),
        )
        .setup(|app| {
            let (database, preferences, window_state) = open_database(app.path().app_data_dir());
            app.manage(database);
            app.manage(desktop::DesktopState::new(&preferences));

            let handle = app.handle();
            desktop::create_tray(handle)?;
            desktop::init_shortcut(handle, &preferences.shortcut);
            desktop::apply_theme(handle, preferences.theme);
            let start_hidden = std::env::args().any(|arg| arg == desktop::HIDDEN_ARG);
            desktop::prepare_main_window(handle, window_state, start_hidden);
            Ok(())
        })
        .on_window_event(desktop::handle_window_event)
        .invoke_handler(tauri::generate_handler![
            commands::list_tasks,
            commands::get_task,
            commands::create_task,
            commands::update_task,
            commands::change_task_status,
            commands::delete_task,
            commands::list_resources,
            commands::add_resources,
            commands::update_link,
            commands::relink_resource,
            commands::remove_resource,
            commands::describe_paths,
            commands::check_url,
            commands::open_resource,
            commands::reveal_resource,
            commands::pick_files,
            commands::pick_folder,
            commands::get_settings,
            commands::set_theme,
            commands::set_close_to_tray,
            commands::set_minimize_to_tray,
            commands::set_launch_at_startup,
            commands::set_shortcut,
            commands::complete_onboarding,
            commands::open_data_folder,
            commands::delete_all_tasks,
        ])
        .run(tauri::generate_context!());

    if let Err(error) = result {
        eprintln!("Parked failed to start: {error}");
        std::process::exit(1);
    }
}
