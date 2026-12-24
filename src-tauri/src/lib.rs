pub mod db;
pub mod modules;

use db::{ChecklistItem, DbState, HistoryEntry};
use serde::Serialize;
use std::collections::HashMap;
use std::sync::Mutex;
use tauri::{Manager, State};

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppInfo {
    pub name: String,
    pub version: String,
    pub identifier: String,
    pub local_first: bool,
}

#[tauri::command]
fn get_app_info() -> AppInfo {
    AppInfo {
        name: "PocketGuard".to_string(),
        version: env!("CARGO_PKG_VERSION").to_string(),
        identifier: "com.nadzz677.pocketguard".to_string(),
        local_first: true,
    }
}

#[tauri::command]
fn get_settings(state: State<'_, DbState>) -> Result<HashMap<String, String>, String> {
    let conn = state.0.lock().map_err(|_| "Database lock error".to_string())?;
    db::get_all_settings(&conn).map_err(|e| e.to_string())
}

#[tauri::command]
fn set_setting(state: State<'_, DbState>, key: String, value: String) -> Result<(), String> {
    let conn = state.0.lock().map_err(|_| "Database lock error".to_string())?;
    db::set_setting(&conn, &key, &value).map_err(|e| e.to_string())
}

#[tauri::command]
fn get_history(state: State<'_, DbState>, limit: Option<u32>) -> Result<Vec<HistoryEntry>, String> {
    let conn = state.0.lock().map_err(|_| "Database lock error".to_string())?;
    db::list_history(&conn, limit.unwrap_or(50)).map_err(|e| e.to_string())
}

#[tauri::command]
fn clear_history(state: State<'_, DbState>) -> Result<(), String> {
    let conn = state.0.lock().map_err(|_| "Database lock error".to_string())?;
    db::clear_history(&conn).map_err(|e| e.to_string())
}

#[tauri::command]
fn get_checklist(state: State<'_, DbState>) -> Result<Vec<ChecklistItem>, String> {
    let conn = state.0.lock().map_err(|_| "Database lock error".to_string())?;
    db::list_checklist(&conn).map_err(|e| e.to_string())
}

#[tauri::command]
fn toggle_checklist_item(
    state: State<'_, DbState>,
    id: String,
    completed: bool,
) -> Result<(), String> {
    let conn = state.0.lock().map_err(|_| "Database lock error".to_string())?;
    db::set_checklist_item(&conn, &id, completed).map_err(|e| e.to_string())
}

#[tauri::command]
fn exit_app(app: tauri::AppHandle) {
    app.exit(0);
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_clipboard_manager::init())
        .setup(|app| {
            #[cfg(mobile)]
            app.handle().plugin(tauri_plugin_barcode_scanner::init())?;

            let data_dir = app.path().app_data_dir()?;
            let db_path = data_dir.join("pocketguard.db");
            let conn = db::open_db(&db_path)?;
            app.manage(DbState(Mutex::new(conn)));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_app_info,
            get_settings,
            set_setting,
            get_history,
            clear_history,
            get_checklist,
            toggle_checklist_item,
            exit_app
        ])
        .run(tauri::generate_context!())
        .expect("error while running PocketGuard");
}
