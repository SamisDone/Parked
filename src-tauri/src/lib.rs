mod commands;
mod db;
mod error;
mod resources;
mod tasks;

use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let result = tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let data_dir = app.path().app_data_dir()?;
            std::fs::create_dir_all(&data_dir)?;
            let connection = db::open(&data_dir.join("parked.db"))?;
            app.manage(db::Database::new(connection));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::list_unfinished_tasks,
            commands::list_completed_tasks,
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
        ])
        .run(tauri::generate_context!());

    if let Err(error) = result {
        eprintln!("Parked failed to start: {error}");
        std::process::exit(1);
    }
}
