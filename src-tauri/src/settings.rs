use rusqlite::{Connection, OptionalExtension};
use serde::{Deserialize, Serialize};

use crate::error::AppError;

// A global shortcut takes the keys from every app, and Windows cannot tell
// Parked when an app only listens for them in its own window. Ctrl+Shift+P,
// the default until 0.2, is the command palette in VS Code, Sublime Text and
// browser developer tools. Migration 0003 keeps it for people who already
// use it.
pub const DEFAULT_SHORTCUT: &str = "Ctrl+Alt+Shift+P";

const THEME: &str = "theme";
const CLOSE_TO_TRAY: &str = "close_to_tray";
const MINIMIZE_TO_TRAY: &str = "minimize_to_tray";
const SHORTCUT: &str = "shortcut";
const WINDOW: &str = "window";
const ONBOARDED: &str = "onboarded";

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Theme {
    Light,
    Dark,
    System,
}

impl Theme {
    fn as_str(self) -> &'static str {
        match self {
            Theme::Light => "light",
            Theme::Dark => "dark",
            Theme::System => "system",
        }
    }

    fn parse(value: &str) -> Option<Self> {
        match value {
            "light" => Some(Theme::Light),
            "dark" => Some(Theme::Dark),
            "system" => Some(Theme::System),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Preferences {
    pub theme: Theme,
    pub close_to_tray: bool,
    pub minimize_to_tray: bool,
    pub shortcut: String,
    pub onboarded: bool,
}

impl Default for Preferences {
    fn default() -> Self {
        Preferences {
            theme: Theme::Dark,
            close_to_tray: true,
            minimize_to_tray: false,
            shortcut: DEFAULT_SHORTCUT.to_string(),
            onboarded: false,
        }
    }
}

// Outer position and inner size in physical pixels, as Windows reports them.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct WindowState {
    pub x: i32,
    pub y: i32,
    pub width: u32,
    pub height: u32,
    pub maximized: bool,
}

fn get(connection: &Connection, key: &str) -> Result<Option<String>, AppError> {
    Ok(connection
        .query_row("SELECT value FROM settings WHERE key = ?1", [key], |row| {
            row.get(0)
        })
        .optional()?)
}

fn set(connection: &Connection, key: &str, value: &str) -> Result<(), AppError> {
    connection.execute(
        "INSERT INTO settings (key, value) VALUES (?1, ?2)
         ON CONFLICT (key) DO UPDATE SET value = excluded.value",
        (key, value),
    )?;
    Ok(())
}

// A value this version does not understand, for example one written by a
// newer version, falls back to the default instead of failing startup.
fn get_bool(connection: &Connection, key: &str, default: bool) -> Result<bool, AppError> {
    Ok(match get(connection, key)?.as_deref() {
        Some("true") => true,
        Some("false") => false,
        _ => default,
    })
}

pub fn load(connection: &Connection) -> Result<Preferences, AppError> {
    let defaults = Preferences::default();
    Ok(Preferences {
        theme: get(connection, THEME)?
            .as_deref()
            .and_then(Theme::parse)
            .unwrap_or(defaults.theme),
        close_to_tray: get_bool(connection, CLOSE_TO_TRAY, defaults.close_to_tray)?,
        minimize_to_tray: get_bool(connection, MINIMIZE_TO_TRAY, defaults.minimize_to_tray)?,
        shortcut: get(connection, SHORTCUT)?.unwrap_or(defaults.shortcut),
        onboarded: get_bool(connection, ONBOARDED, defaults.onboarded)?,
    })
}

pub fn set_theme(connection: &Connection, theme: Theme) -> Result<(), AppError> {
    set(connection, THEME, theme.as_str())
}

pub fn set_close_to_tray(connection: &Connection, enabled: bool) -> Result<(), AppError> {
    set(
        connection,
        CLOSE_TO_TRAY,
        if enabled { "true" } else { "false" },
    )
}

pub fn set_minimize_to_tray(connection: &Connection, enabled: bool) -> Result<(), AppError> {
    set(
        connection,
        MINIMIZE_TO_TRAY,
        if enabled { "true" } else { "false" },
    )
}

pub fn set_shortcut(connection: &Connection, shortcut: &str) -> Result<(), AppError> {
    set(connection, SHORTCUT, shortcut)
}

// There is no way back: onboarding only ever runs once.
pub fn complete_onboarding(connection: &Connection) -> Result<(), AppError> {
    set(connection, ONBOARDED, "true")
}

pub fn window_state(connection: &Connection) -> Result<Option<WindowState>, AppError> {
    Ok(get(connection, WINDOW)?.and_then(|value| serde_json::from_str(&value).ok()))
}

pub fn set_window_state(connection: &Connection, state: WindowState) -> Result<(), AppError> {
    let value =
        serde_json::to_string(&state).map_err(|error| AppError::Validation(error.to_string()))?;
    set(connection, WINDOW, &value)
}

// Removes every task and, through the foreign key cascade, every resource
// reference. Settings stay, and no file on disk is touched.
pub fn delete_all_tasks(connection: &Connection) -> Result<(), AppError> {
    connection.execute("DELETE FROM tasks", [])?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db::open_in_memory;

    #[test]
    fn load_uses_defaults_on_a_new_database() {
        let connection = open_in_memory();
        assert_eq!(load(&connection).unwrap(), Preferences::default());
        assert_eq!(Preferences::default().theme, Theme::Dark);
        assert!(Preferences::default().close_to_tray);
        assert!(!Preferences::default().onboarded);
        assert_eq!(window_state(&connection).unwrap(), None);
    }

    #[test]
    fn saved_preferences_are_loaded_back() {
        let connection = open_in_memory();
        set_theme(&connection, Theme::System).unwrap();
        set_close_to_tray(&connection, false).unwrap();
        set_minimize_to_tray(&connection, true).unwrap();
        set_shortcut(&connection, "Ctrl+Alt+K").unwrap();
        // Saving twice must update the row, not fail on the primary key.
        set_theme(&connection, Theme::Light).unwrap();

        assert_eq!(
            load(&connection).unwrap(),
            Preferences {
                theme: Theme::Light,
                close_to_tray: false,
                minimize_to_tray: true,
                shortcut: "Ctrl+Alt+K".to_string(),
                onboarded: false,
            }
        );
    }

    #[test]
    fn unknown_values_fall_back_to_defaults() {
        let connection = open_in_memory();
        set(&connection, THEME, "sepia").unwrap();
        set(&connection, CLOSE_TO_TRAY, "maybe").unwrap();
        set(&connection, WINDOW, "{not json").unwrap();

        let preferences = load(&connection).unwrap();
        assert_eq!(preferences.theme, Theme::Dark);
        assert!(preferences.close_to_tray);
        assert_eq!(window_state(&connection).unwrap(), None);
    }

    #[test]
    fn completing_onboarding_is_remembered() {
        let connection = open_in_memory();
        assert!(!load(&connection).unwrap().onboarded);

        complete_onboarding(&connection).unwrap();
        assert!(load(&connection).unwrap().onboarded);

        // Finishing again, for example after a crash mid-way, must not fail.
        complete_onboarding(&connection).unwrap();
        assert!(load(&connection).unwrap().onboarded);
    }

    #[test]
    fn unreadable_onboarding_flag_shows_onboarding_again() {
        let connection = open_in_memory();
        set(&connection, ONBOARDED, "yes").unwrap();
        assert!(!load(&connection).unwrap().onboarded);
    }

    #[test]
    fn delete_all_tasks_keeps_onboarding_done() {
        let connection = open_in_memory();
        complete_onboarding(&connection).unwrap();
        delete_all_tasks(&connection).unwrap();
        assert!(load(&connection).unwrap().onboarded);
    }

    #[test]
    fn window_state_round_trips() {
        let connection = open_in_memory();
        let state = WindowState {
            x: -1200,
            y: 40,
            width: 1024,
            height: 700,
            maximized: true,
        };
        set_window_state(&connection, state).unwrap();
        assert_eq!(window_state(&connection).unwrap(), Some(state));
    }

    #[test]
    fn delete_all_tasks_keeps_settings() {
        let connection = open_in_memory();
        set_theme(&connection, Theme::Light).unwrap();
        connection
            .execute(
                "INSERT INTO tasks (id, title, created_at, updated_at) VALUES ('t1', 'Thesis', 'now', 'now')",
                [],
            )
            .unwrap();
        connection
            .execute(
                "INSERT INTO resources (id, task_id, resource_type, name, url, created_at)
                 VALUES ('r1', 't1', 'url', 'Docs', 'https://a.dev/', 'now')",
                [],
            )
            .unwrap();

        delete_all_tasks(&connection).unwrap();

        let count = |table: &str| -> i64 {
            connection
                .query_row(&format!("SELECT count(*) FROM {table}"), [], |row| {
                    row.get(0)
                })
                .unwrap()
        };
        assert_eq!(count("tasks"), 0);
        assert_eq!(count("resources"), 0);
        assert_eq!(load(&connection).unwrap().theme, Theme::Light);
    }
}
