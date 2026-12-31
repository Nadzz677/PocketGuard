use rusqlite::{params, Connection, Result};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::path::Path;
use std::sync::Mutex;

pub struct DbState(pub Mutex<Connection>);

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct HistoryEntry {
    pub id: i64,
    pub category: String,
    pub title: String,
    pub summary: String,
    pub verdict: String,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct ChecklistItem {
    pub id: String,
    pub title: String,
    pub subtitle: String,
    pub completed: bool,
}

pub const DEFAULT_SETTINGS: &[(&str, &str)] = &[
    ("online_url_lookup", "false"),
    ("online_hash_lookup", "false"),
    ("online_breach_check", "false"),
    ("clipboard_auto_clear", "false"),
    ("app_lock", "false"),
    ("haptics_enabled", "true"),
    ("screen_privacy", "false"),
    ("theme", "system"),
    ("onboarding_completed", "false"),
];

const DEFAULT_CHECKLIST: &[(&str, &str, &str)] = &[
    // Big essentials (6)
    ("email_2fa", "Turn on 2-step login on email", "Gmail or Outlook"),
    ("unique_bank_pw", "Use a unique bank password", "Different from every other app"),
    ("chat_pin", "Add chat PIN lock", "WhatsApp or Telegram 2-step PIN"),
    ("sim_lock_pin", "Lock your SIM or telco account", "Stops SIM-swap OTP theft"),
    ("recovery_codes", "Save recovery codes offline", "Print or store safely at home"),
    ("bank_alerts", "Turn on instant bank alerts", "Notify on every card or transfer"),
    // Small everyday habits (8)
    ("google_devices", "Review saved Google devices", "Sign out old phones or laptops"),
    ("social_privacy", "Limit phone lookup on social apps", "Instagram, TikTok & Facebook"),
    ("email_forwarding", "Check hidden email forwarding", "Confirm no unknown rules exist"),
    ("app_logins", "Remove old third-party app logins", "Clean up 'Sign in with Google'"),
    ("cloud_backup", "Check encrypted phone backup", "Keep photos & contacts safe if lost"),
    ("find_my_device", "Confirm Find My Device is on", "Lock or erase remotely if stolen"),
    ("browser_autofill", "Review saved cards in browsers", "Remove cards from unused browsers"),
    ("recovery_contact", "Update recovery phone & email", "Remove old numbers you no longer own"),
];

pub fn open_db(path: &Path) -> Result<Connection> {
    if let Some(parent) = path.parent() {
        std::fs::create_dir_all(parent).ok();
    }
    let conn = Connection::open(path)?;
    init_db(&conn)?;
    Ok(conn)
}

pub fn init_db(conn: &Connection) -> Result<()> {
    conn.execute_batch(
        "
        PRAGMA journal_mode = WAL;
        PRAGMA foreign_keys = ON;

        CREATE TABLE IF NOT EXISTS app_settings (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS check_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            category TEXT NOT NULL,
            title TEXT NOT NULL,
            summary TEXT NOT NULL,
            verdict TEXT NOT NULL,
            created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS account_checklist (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            subtitle TEXT NOT NULL,
            completed INTEGER NOT NULL DEFAULT 0
        );
        ",
    )?;

    for (key, value) in DEFAULT_SETTINGS {
        conn.execute(
            "INSERT OR IGNORE INTO app_settings (key, value) VALUES (?1, ?2)",
            params![key, value],
        )?;
    }

    for (id, title, subtitle) in DEFAULT_CHECKLIST {
        conn.execute(
            "INSERT OR IGNORE INTO account_checklist (id, title, subtitle, completed) VALUES (?1, ?2, ?3, 0)",
            params![id, title, subtitle],
        )?;
    }

    Ok(())
}

pub fn get_all_settings(conn: &Connection) -> Result<HashMap<String, String>> {
    let mut stmt = conn.prepare("SELECT key, value FROM app_settings")?;
    let rows = stmt.query_map([], |row| Ok((row.get::<_, String>(0)?, row.get::<_, String>(1)?)))?;
    let mut map = HashMap::new();
    for row in rows {
        let (k, v) = row?;
        map.insert(k, v);
    }
    Ok(map)
}

pub fn validate_setting(key: &str, value: &str) -> std::result::Result<(), String> {
    if !DEFAULT_SETTINGS.iter().any(|(allowed, _)| *allowed == key) {
        return Err("Unknown setting key.".to_string());
    }
    if value.len() > 64 {
        return Err("Setting value is too long.".to_string());
    }
    match key {
        "theme" => {
            if matches!(value, "system" | "light" | "dark") {
                Ok(())
            } else {
                Err("Invalid theme setting value.".to_string())
            }
        }
        _ => {
            if matches!(value, "true" | "false") {
                Ok(())
            } else {
                Err("Invalid boolean setting value.".to_string())
            }
        }
    }
}

pub fn set_setting(conn: &Connection, key: &str, value: &str) -> Result<()> {
    conn.execute(
        "INSERT INTO app_settings (key, value) VALUES (?1, ?2)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        params![key, value],
    )?;
    Ok(())
}

pub fn insert_history(
    conn: &Connection,
    category: &str,
    title: &str,
    summary: &str,
    verdict: &str,
) -> Result<i64> {
    conn.execute(
        "INSERT INTO check_history (category, title, summary, verdict) VALUES (?1, ?2, ?3, ?4)",
        params![category, title, summary, verdict],
    )?;
    Ok(conn.last_insert_rowid())
}

pub fn list_history(conn: &Connection, limit: u32) -> Result<Vec<HistoryEntry>> {
    let mut stmt = conn.prepare(
        "SELECT id, category, title, summary, verdict, created_at
         FROM check_history
         ORDER BY id DESC
         LIMIT ?1",
    )?;
    let rows = stmt.query_map(params![limit], |row| {
        Ok(HistoryEntry {
            id: row.get(0)?,
            category: row.get(1)?,
            title: row.get(2)?,
            summary: row.get(3)?,
            verdict: row.get(4)?,
            created_at: row.get(5)?,
        })
    })?;
    let mut items = Vec::new();
    for row in rows {
        items.push(row?);
    }
    Ok(items)
}

pub fn clear_history(conn: &Connection) -> Result<()> {
    conn.execute("DELETE FROM check_history", [])?;
    Ok(())
}

pub fn delete_history_item(conn: &Connection, id: i64) -> Result<()> {
    conn.execute("DELETE FROM check_history WHERE id = ?1", params![id])?;
    Ok(())
}

pub fn reset_all_data(conn: &Connection) -> Result<()> {
    conn.execute("DELETE FROM check_history", [])?;
    conn.execute("UPDATE account_checklist SET completed = 0", [])?;
    for (key, value) in DEFAULT_SETTINGS {
        let reset_val = if *key == "onboarding_completed" { "true" } else { *value };
        set_setting(conn, key, reset_val)?;
    }
    Ok(())
}

pub fn list_checklist(conn: &Connection) -> Result<Vec<ChecklistItem>> {
    let mut stmt = conn.prepare(
        "SELECT id, title, subtitle, completed FROM account_checklist ORDER BY rowid ASC",
    )?;
    let rows = stmt.query_map([], |row| {
        Ok(ChecklistItem {
            id: row.get(0)?,
            title: row.get(1)?,
            subtitle: row.get(2)?,
            completed: row.get::<_, i64>(3)? != 0,
        })
    })?;
    let mut items = Vec::new();
    for row in rows {
        items.push(row?);
    }
    Ok(items)
}

pub fn set_checklist_item(conn: &Connection, id: &str, completed: bool) -> Result<()> {
    conn.execute(
        "UPDATE account_checklist SET completed = ?1 WHERE id = ?2",
        params![if completed { 1 } else { 0 }, id],
    )?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn init_db_creates_tables_and_defaults_online_checks_off() {
        let conn = Connection::open_in_memory().expect("in-memory sqlite");
        init_db(&conn).expect("schema init");

        let settings = get_all_settings(&conn).expect("load settings");
        assert_eq!(settings.get("online_url_lookup").map(String::as_str), Some("false"));
        assert_eq!(settings.get("online_hash_lookup").map(String::as_str), Some("false"));
        assert_eq!(settings.get("online_breach_check").map(String::as_str), Some("false"));
        assert_eq!(settings.get("clipboard_auto_clear").map(String::as_str), Some("false"));
        assert_eq!(settings.get("app_lock").map(String::as_str), Some("false"));
        assert_eq!(settings.get("theme").map(String::as_str), Some("system"));

        let checklist = list_checklist(&conn).expect("load checklist");
        assert_eq!(checklist.len(), 14);
        assert!(checklist.iter().all(|item| !item.completed));
    }

    #[test]
    fn set_and_get_setting_roundtrip() {
        let conn = Connection::open_in_memory().expect("in-memory sqlite");
        init_db(&conn).expect("schema init");

        set_setting(&conn, "theme", "dark").expect("update theme");
        let settings = get_all_settings(&conn).expect("load settings");
        assert_eq!(settings.get("theme").map(String::as_str), Some("dark"));
    }

    #[test]
    fn history_insert_and_clear_roundtrip() {
        let conn = Connection::open_in_memory().expect("in-memory sqlite");
        init_db(&conn).expect("schema init");

        let id = insert_history(
            &conn,
            "links",
            "paypa1-verify.co/login",
            "Lookalike domain spotted",
            "careful",
        )
        .expect("insert history");
        assert!(id > 0);

        let rows = list_history(&conn, 20).expect("list history");
        assert_eq!(rows.len(), 1);
        assert_eq!(rows[0].title, "paypa1-verify.co/login");

        clear_history(&conn).expect("clear history");
        assert!(list_history(&conn, 20).expect("list after clear").is_empty());
    }

    #[test]
    fn delete_single_history_item_and_reset_all_data() {
        let conn = Connection::open_in_memory().expect("in-memory sqlite");
        init_db(&conn).expect("schema init");

        let id1 = insert_history(&conn, "links", "a.example", "ok", "safe").unwrap();
        let id2 = insert_history(&conn, "links", "b.example", "warn", "careful").unwrap();
        delete_history_item(&conn, id1).unwrap();

        let remaining = list_history(&conn, 10).unwrap();
        assert_eq!(remaining.len(), 1);
        assert_eq!(remaining[0].id, id2);

        set_checklist_item(&conn, "email_2fa", true).unwrap();
        set_setting(&conn, "online_breach_check", "true").unwrap();
        reset_all_data(&conn).unwrap();

        assert!(list_history(&conn, 10).unwrap().is_empty());
        assert!(list_checklist(&conn).unwrap().iter().all(|i| !i.completed));
        let settings = get_all_settings(&conn).unwrap();
        assert_eq!(settings.get("online_breach_check").map(String::as_str), Some("false"));
        assert_eq!(settings.get("onboarding_completed").map(String::as_str), Some("true"));
    }

    #[test]
    fn checklist_toggle_persists() {
        let conn = Connection::open_in_memory().expect("in-memory sqlite");
        init_db(&conn).expect("schema init");

        set_checklist_item(&conn, "email_2fa", true).expect("toggle item");
        let checklist = list_checklist(&conn).expect("list checklist");
        let email = checklist.iter().find(|i| i.id == "email_2fa").expect("email_2fa");
        assert!(email.completed);
    }

    #[test]
    fn validate_setting_enforces_allowlist_and_value_bounds() {
        assert!(validate_setting("theme", "system").is_ok());
        assert!(validate_setting("theme", "light").is_ok());
        assert!(validate_setting("theme", "dark").is_ok());
        assert!(validate_setting("app_lock", "true").is_ok());
        assert!(validate_setting("screen_privacy", "false").is_ok());

        // Reject unknown keys, SQLi attempts, invalid enum values, and oversized strings
        assert!(validate_setting("injected_key", "true").is_err());
        assert!(validate_setting("theme; DROP TABLE app_settings;--", "dark").is_err());
        assert!(validate_setting("theme", "neon").is_err());
        assert!(validate_setting("app_lock", "yes").is_err());
        assert!(validate_setting("theme", &"a".repeat(128)).is_err());
    }
}
