pub mod db;
pub mod modules;
#[cfg(test)]
mod stress_tests;

use base64::{engine::general_purpose::STANDARD as BASE64, Engine as _};
use db::{ChecklistItem, DbState, HistoryEntry};
use modules::files::{
    inspect_file_bytes, verify_hash_bytes, FileInspectionResult, HashVerifyResult,
};
use modules::headers::{analyze_headers, HeaderCheckResult};
use modules::links::{analyze_link, LinkCheckResult};
use modules::messages::{analyze_message, MessageCheckResult};
use modules::metadata::{
    inspect_photo_metadata, strip_photo_metadata_with_name, PhotoMetadataReport,
};
use modules::passwords::{
    check_password_breach_online, generate_password_local, BreachCheckResult, GeneratedPassword,
    PasswordOptions,
};
use modules::redactor::{redact_sensitive_text as run_redactor, RedactionOptions, RedactionResult};
use modules::terms::{scan_terms_text as run_terms_scan, TermsScanResult};
use serde::Serialize;
use std::collections::HashMap;
use std::sync::Mutex;
use tauri::{Manager, State};

const MAX_IPC_FILE_BYTES: usize = 25 * 1024 * 1024;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppInfo {
    pub name: String,
    pub version: String,
    pub identifier: String,
    pub local_first: bool,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CleanPhotoIpcResult {
    pub cleaned_base64: String,
    pub suggested_file_name: String,
    pub mime_type: String,
    pub removed_count: usize,
    pub randomized_gps_label: Option<String>,
    pub remaining_risky_count: usize,
    pub summary: String,
}

fn decode_ipc_base64(base64_data: &str) -> Result<Vec<u8>, String> {
    let trimmed = base64_data.trim();
    if trimmed.is_empty() {
        return Err("No file data provided.".to_string());
    }
    let payload = trimmed
        .split_once(',')
        .map(|(_, rest)| rest)
        .unwrap_or(trimmed);
    let bytes = BASE64
        .decode(payload)
        .map_err(|_| "Could not read file bytes.".to_string())?;
    if bytes.len() > MAX_IPC_FILE_BYTES {
        return Err("File is larger than 25 MB. Choose a smaller file for offline checks.".to_string());
    }
    Ok(bytes)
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
    db::validate_setting(&key, &value)?;
    let conn = state.0.lock().map_err(|_| "Database lock error".to_string())?;
    db::set_setting(&conn, &key, &value).map_err(|e| e.to_string())
}

#[tauri::command]
fn get_history(state: State<'_, DbState>, limit: Option<u32>) -> Result<Vec<HistoryEntry>, String> {
    let safe_limit = limit.unwrap_or(50).clamp(1, 200);
    let conn = state.0.lock().map_err(|_| "Database lock error".to_string())?;
    db::list_history(&conn, safe_limit).map_err(|e| e.to_string())
}

#[tauri::command]
fn clear_history(state: State<'_, DbState>) -> Result<(), String> {
    let conn = state.0.lock().map_err(|_| "Database lock error".to_string())?;
    db::clear_history(&conn).map_err(|e| e.to_string())
}

#[tauri::command]
fn delete_history_item(state: State<'_, DbState>, id: i64) -> Result<(), String> {
    let conn = state.0.lock().map_err(|_| "Database lock error".to_string())?;
    db::delete_history_item(&conn, id).map_err(|e| e.to_string())
}

#[tauri::command]
fn reset_all_data(state: State<'_, DbState>) -> Result<(), String> {
    let conn = state.0.lock().map_err(|_| "Database lock error".to_string())?;
    db::reset_all_data(&conn).map_err(|e| e.to_string())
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
fn check_link(
    state: State<'_, DbState>,
    raw_url: String,
    save_to_history: Option<bool>,
    category: Option<String>,
) -> Result<LinkCheckResult, String> {
    let result = analyze_link(&raw_url)?;
    if save_to_history.unwrap_or(true) {
        if let Ok(conn) = state.0.lock() {
            let cat = match category.as_deref() {
                Some("qr") => "qr",
                Some("files") => "files",
                Some("messages") => "messages",
                _ => "links",
            };
            let summary = result
                .reasons
                .first()
                .cloned()
                .unwrap_or_else(|| "Link checked offline.".to_string());
            let _ = db::insert_history(&conn, cat, &result.host, &summary, &result.verdict);
        }
    }
    Ok(result)
}

#[tauri::command]
fn check_email_headers(
    state: State<'_, DbState>,
    raw_headers: String,
    save_to_history: Option<bool>,
) -> Result<HeaderCheckResult, String> {
    let result = analyze_headers(&raw_headers)?;
    if save_to_history.unwrap_or(true) {
        if let Ok(conn) = state.0.lock() {
            let title = if result.from_domain.is_empty() {
                "Email header check".to_string()
            } else {
                format!("Email: {}", result.from_domain)
            };
            let _ = db::insert_history(&conn, "messages", &title, &result.summary, &result.verdict);
        }
    }
    Ok(result)
}

#[tauri::command]
fn check_message_scam(
    state: State<'_, DbState>,
    raw_text: String,
    save_to_history: Option<bool>,
) -> Result<MessageCheckResult, String> {
    let result = analyze_message(&raw_text)?;
    if save_to_history.unwrap_or(true) {
        if let Ok(conn) = state.0.lock() {
            let preview: String = raw_text.trim().chars().take(48).collect();
            let _ = db::insert_history(&conn, "messages", &preview, &result.summary, &result.verdict);
        }
    }
    Ok(result)
}

#[tauri::command]
fn inspect_file(
    state: State<'_, DbState>,
    file_name: String,
    base64_data: String,
    save_to_history: Option<bool>,
) -> Result<FileInspectionResult, String> {
    let bytes = decode_ipc_base64(&base64_data)?;
    let result = inspect_file_bytes(&file_name, &bytes)?;
    if save_to_history.unwrap_or(true) {
        if let Ok(conn) = state.0.lock() {
            let _ = db::insert_history(
                &conn,
                "files",
                &result.file_name,
                &result.summary,
                &result.verdict,
            );
        }
    }
    Ok(result)
}

#[tauri::command]
fn verify_file_hash(
    state: State<'_, DbState>,
    file_name: String,
    base64_data: String,
    expected_hash: String,
    save_to_history: Option<bool>,
) -> Result<HashVerifyResult, String> {
    let bytes = decode_ipc_base64(&base64_data)?;
    let result = verify_hash_bytes(&bytes, &expected_hash)?;
    if save_to_history.unwrap_or(true) && result.valid_expected {
        if let Ok(conn) = state.0.lock() {
            let title = format!("Hash: {}", file_name);
            let _ = db::insert_history(&conn, "files", &title, &result.summary, &result.verdict);
        }
    }
    Ok(result)
}

#[tauri::command]
fn inspect_photo_meta(
    file_name: String,
    base64_data: String,
) -> Result<PhotoMetadataReport, String> {
    let bytes = decode_ipc_base64(&base64_data)?;
    inspect_photo_metadata(&file_name, &bytes)
}

#[tauri::command]
fn clean_photo_meta(
    state: State<'_, DbState>,
    file_name: String,
    base64_data: String,
    randomize_filename: bool,
    randomize_gps: bool,
    preferred_file_name: Option<String>,
    save_to_history: Option<bool>,
) -> Result<CleanPhotoIpcResult, String> {
    let bytes = decode_ipc_base64(&base64_data)?;
    let output = strip_photo_metadata_with_name(
        &file_name,
        &bytes,
        randomize_filename,
        randomize_gps,
        preferred_file_name.as_deref(),
    )?;
    if save_to_history.unwrap_or(true) {
        if let Ok(conn) = state.0.lock() {
            let _ = db::insert_history(
                &conn,
                "files",
                &output.suggested_file_name,
                &output.summary,
                "safe",
            );
        }
    }
    Ok(CleanPhotoIpcResult {
        cleaned_base64: BASE64.encode(&output.cleaned_bytes),
        suggested_file_name: output.suggested_file_name,
        mime_type: output.mime_type,
        removed_count: output.removed_count,
        randomized_gps_label: output.randomized_gps_label,
        remaining_risky_count: output.remaining_risky_count,
        summary: output.summary,
    })
}

#[tauri::command]
fn redact_sensitive_text(
    raw_text: String,
    hide_ic: bool,
    hide_phone: bool,
    hide_bank_card: bool,
    hide_email: Option<bool>,
) -> RedactionResult {
    run_redactor(
        &raw_text,
        &RedactionOptions {
            hide_ic,
            hide_phone,
            hide_bank_card,
            hide_email: hide_email.unwrap_or(true),
        },
    )
}

#[tauri::command]
fn scan_terms_text(
    state: State<'_, DbState>,
    raw_text: String,
    save_to_history: Option<bool>,
) -> Result<TermsScanResult, String> {
    let result = run_terms_scan(&raw_text)?;
    if save_to_history.unwrap_or(true) {
        if let Ok(conn) = state.0.lock() {
            let _ = db::insert_history(
                &conn,
                "files",
                "Terms & privacy scan",
                &result.summary,
                &result.verdict,
            );
        }
    }
    Ok(result)
}

#[tauri::command]
fn generate_password(options: PasswordOptions) -> GeneratedPassword {
    generate_password_local(&options)
}

#[tauri::command]
async fn check_password_breach(
    state: State<'_, DbState>,
    password: String,
) -> Result<BreachCheckResult, String> {
    let opted_in = {
        let conn = state.0.lock().map_err(|_| "Database lock error".to_string())?;
        let settings = db::get_all_settings(&conn).map_err(|e| e.to_string())?;
        settings
            .get("online_breach_check")
            .map(|v| v == "true")
            .unwrap_or(false)
    };
    if !opted_in {
        return Err(
            "Online password breach check is turned off. Switch it on first to use k-anonymity lookup."
                .to_string(),
        );
    }
    check_password_breach_online(&password).await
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
            delete_history_item,
            reset_all_data,
            get_checklist,
            toggle_checklist_item,
            check_link,
            check_email_headers,
            check_message_scam,
            inspect_file,
            verify_file_hash,
            inspect_photo_meta,
            clean_photo_meta,
            redact_sensitive_text,
            scan_terms_text,
            generate_password,
            check_password_breach,
            exit_app
        ])
        .run(tauri::generate_context!())
        .expect("error while running PocketGuard");
}
