use std::str::FromStr;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Mutex, PoisonError};

use tauri::menu::{Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{
    AppHandle, Emitter, Manager, PhysicalPosition, PhysicalSize, Runtime, Window, WindowEvent,
};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, Modifiers, Shortcut};

use crate::db::Database;
use crate::error::AppError;
use crate::platform;
use crate::settings::{self, Preferences, Theme, WindowState};

pub const MAIN_WINDOW: &str = "main";

// Passed by the startup entry so a launch at sign-in waits in the tray
// instead of opening a window.
pub const HIDDEN_ARG: &str = "--hidden";

// Sent to the page when a tray item needs a screen opened.
pub const TRAY_EVENT: &str = "tray-action";

pub struct DesktopState {
    close_to_tray: AtomicBool,
    minimize_to_tray: AtomicBool,
    // The shortcut the system accepted, or None when registration failed.
    shortcut: Mutex<Option<String>>,
}

impl DesktopState {
    pub fn new(preferences: &Preferences) -> Self {
        DesktopState {
            close_to_tray: AtomicBool::new(preferences.close_to_tray),
            minimize_to_tray: AtomicBool::new(preferences.minimize_to_tray),
            shortcut: Mutex::new(None),
        }
    }

    pub fn set_close_to_tray(&self, enabled: bool) {
        self.close_to_tray.store(enabled, Ordering::Relaxed);
    }

    pub fn set_minimize_to_tray(&self, enabled: bool) {
        self.minimize_to_tray.store(enabled, Ordering::Relaxed);
    }

    pub fn active_shortcut(&self) -> Option<String> {
        self.shortcut
            .lock()
            .unwrap_or_else(PoisonError::into_inner)
            .clone()
    }
}

fn log_failure<T, E: std::fmt::Display>(action: &str, result: Result<T, E>) {
    if let Err(error) = result {
        eprintln!("Parked could not {action}: {error}");
    }
}

pub fn parse_shortcut(text: &str) -> Result<Shortcut, AppError> {
    let shortcut = Shortcut::from_str(text).map_err(|_| {
        AppError::Validation("Parked does not recognize that key combination.".to_string())
    })?;
    // Shift on its own changes what a key types, so a shortcut without one
    // of these would fire while typing in any app.
    if !shortcut
        .mods
        .intersects(Modifiers::CONTROL | Modifiers::ALT | Modifiers::SUPER)
    {
        let keys = if cfg!(windows) {
            "Ctrl, Alt or the Windows key"
        } else {
            "Ctrl, Alt or Super"
        };
        return Err(AppError::Validation(format!(
            "Include {keys} so the shortcut does not fire while you type."
        )));
    }
    Ok(shortcut)
}

pub fn init_shortcut<R: Runtime>(app: &AppHandle<R>, text: &str) {
    log_failure(
        &format!("register the shortcut {text}"),
        change_shortcut(app, text),
    );
}

// Registers the new shortcut before releasing the old one, so a combination
// the system refuses leaves the previous shortcut working.
pub fn change_shortcut<R: Runtime>(app: &AppHandle<R>, text: &str) -> Result<(), AppError> {
    if !platform::shortcuts_supported() {
        return Err(AppError::Validation(
            platform::SHORTCUTS_UNSUPPORTED.to_string(),
        ));
    }
    let shortcut = parse_shortcut(text)?;
    let state = app.state::<DesktopState>();
    let mut current = state
        .shortcut
        .lock()
        .unwrap_or_else(PoisonError::into_inner);
    let previous = current
        .as_deref()
        .and_then(|old| Shortcut::from_str(old).ok());
    let global = app.global_shortcut();

    if previous != Some(shortcut) {
        global.register(shortcut).map_err(|error| {
            eprintln!("Parked could not register {text}: {error}");
            let owner = if cfg!(windows) {
                "Windows or another app"
            } else {
                "another app"
            };
            AppError::Validation(format!(
                "{text} is already used by {owner}. Choose another shortcut."
            ))
        })?;
        if let Some(previous) = previous {
            log_failure("release the previous shortcut", global.unregister(previous));
        }
    }
    *current = Some(text.to_string());
    Ok(())
}

pub fn show_main_window<R: Runtime>(app: &AppHandle<R>) {
    let Some(window) = app.get_webview_window(MAIN_WINDOW) else {
        return;
    };
    log_failure("show the window", window.show());
    log_failure("restore the window", window.unminimize());
    log_failure("focus the window", window.set_focus());
}

fn hide<R: Runtime>(window: &Window<R>) {
    log_failure("hide the window", window.hide());
}

pub fn apply_theme<R: Runtime>(app: &AppHandle<R>, theme: Theme) {
    let Some(window) = app.get_webview_window(MAIN_WINDOW) else {
        return;
    };
    // The title bar is drawn by the system, so the page's theme does not reach it.
    let native = match theme {
        Theme::Light => Some(tauri::Theme::Light),
        Theme::Dark => Some(tauri::Theme::Dark),
        Theme::System => None,
    };
    log_failure("set the window theme", window.set_theme(native));
}

pub fn create_tray<R: Runtime>(app: &AppHandle<R>) -> tauri::Result<()> {
    let open = MenuItem::with_id(app, "open", "Open Parked", true, None::<&str>)?;
    let create = MenuItem::with_id(app, "create", "Park a task", true, None::<&str>)?;
    let parked = MenuItem::with_id(app, "parked", "Show parked tasks", true, None::<&str>)?;
    let separator = PredefinedMenuItem::separator(app)?;
    let quit = MenuItem::with_id(app, "quit", "Exit Parked", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&open, &create, &parked, &separator, &quit])?;

    let mut builder = TrayIconBuilder::with_id("main")
        .tooltip("Parked")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id().as_ref() {
            "open" => show_main_window(app),
            action @ ("create" | "parked") => {
                show_main_window(app);
                log_failure(
                    "open the requested screen",
                    app.emit_to(MAIN_WINDOW, TRAY_EVENT, action),
                );
            }
            "quit" => exit_app(app),
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                show_main_window(tray.app_handle());
            }
        });
    if let Some(icon) = app.default_window_icon() {
        builder = builder.icon(icon.clone());
    }
    builder.build(app)?;
    Ok(())
}

fn exit_app<R: Runtime>(app: &AppHandle<R>) {
    if let Some(window) = app.get_webview_window(MAIN_WINDOW) {
        save_window_state(&window.as_ref().window());
    }
    app.exit(0);
}

pub fn handle_window_event<R: Runtime>(window: &Window<R>, event: &WindowEvent) {
    if window.label() != MAIN_WINDOW {
        return;
    }
    let state = window.state::<DesktopState>();
    match event {
        WindowEvent::CloseRequested { api, .. } => {
            save_window_state(window);
            // Without a tray there would be no way back to a hidden window,
            // so closing exits instead.
            if state.close_to_tray.load(Ordering::Relaxed) && platform::tray_available() {
                api.prevent_close();
                hide(window);
            }
        }
        WindowEvent::Resized(_) => {
            // There is no separate minimize event; a resize to the
            // minimized state is how it shows up. The tray check comes last
            // because it asks D-Bus on Linux and resizes are frequent.
            if state.minimize_to_tray.load(Ordering::Relaxed)
                && window.is_minimized().unwrap_or(false)
                && platform::tray_available()
            {
                hide(window);
            }
        }
        _ => {}
    }
}

fn capture<R: Runtime>(window: &Window<R>, previous: Option<WindowState>) -> Option<WindowState> {
    // A hidden or minimized window reports placeholder coordinates far off
    // screen, which would reopen the window where nobody can see it.
    if !window.is_visible().ok()? || window.is_minimized().ok()? {
        return None;
    }
    let maximized = window.is_maximized().ok()?;
    // When maximized, Windows reports the maximized bounds; keeping the
    // earlier ones means un-maximizing after a restart returns to them.
    if let (true, Some(previous)) = (maximized, previous) {
        return Some(WindowState {
            maximized,
            ..previous
        });
    }
    let position = window.outer_position().ok()?;
    let size = window.inner_size().ok()?;
    Some(WindowState {
        x: position.x,
        y: position.y,
        width: size.width,
        height: size.height,
        maximized,
    })
}

fn save_window_state<R: Runtime>(window: &Window<R>) {
    let database = window.state::<Database>();
    let Ok(connection) = database.connection() else {
        return;
    };
    let previous = settings::window_state(&connection).ok().flatten();
    if let Some(state) = capture(window, previous) {
        log_failure(
            "remember the window position",
            settings::set_window_state(&connection, state),
        );
    }
}

type Rect = (i32, i32, u32, u32);

// The window counts as reachable when the top of its title bar is on some
// monitor, so a monitor that was unplugged since does not strand it.
fn is_reachable(state: &WindowState, monitors: &[Rect]) -> bool {
    let x = i64::from(state.x) + 60;
    let y = i64::from(state.y) + 10;
    monitors.iter().any(|&(left, top, width, height)| {
        let (left, top) = (i64::from(left), i64::from(top));
        x >= left && x < left + i64::from(width) && y >= top && y < top + i64::from(height)
    })
}

// The window is created hidden so it can be moved into place before it is
// first drawn.
pub fn prepare_main_window<R: Runtime>(
    app: &AppHandle<R>,
    saved: Option<WindowState>,
    start_hidden: bool,
) {
    let Some(window) = app.get_webview_window(MAIN_WINDOW) else {
        return;
    };
    if let Some(state) = saved {
        let monitors: Vec<Rect> = window
            .available_monitors()
            .unwrap_or_default()
            .iter()
            .map(|monitor| {
                let position = monitor.position();
                let size = monitor.size();
                (position.x, position.y, size.width, size.height)
            })
            .collect();
        if is_reachable(&state, &monitors) {
            log_failure(
                "restore the window size",
                window.set_size(PhysicalSize::new(state.width, state.height)),
            );
            log_failure(
                "restore the window position",
                window.set_position(PhysicalPosition::new(state.x, state.y)),
            );
        }
        // Maximizing also shows a window on Windows, which would undo
        // starting in the tray; it then opens at its normal size instead.
        if state.maximized && !start_hidden {
            log_failure("maximize the window", window.maximize());
        }
    }
    if !start_hidden {
        show_main_window(app);
    } else if !platform::tray_available() {
        show_without_tray(app.clone());
    }
}

// A launch at sign-in can start before the panel that shows tray icons, so
// Parked gives it a moment before deciding the window has to be shown, since
// otherwise nothing on screen would lead back to it.
fn show_without_tray<R: Runtime>(app: AppHandle<R>) {
    std::thread::spawn(move || {
        for _ in 0..20 {
            std::thread::sleep(std::time::Duration::from_millis(500));
            if platform::tray_available() {
                return;
            }
        }
        show_main_window(&app);
    });
}

#[cfg(test)]
mod tests {
    use super::*;

    fn state(x: i32, y: i32) -> WindowState {
        WindowState {
            x,
            y,
            width: 960,
            height: 680,
            maximized: false,
        }
    }

    #[test]
    fn parse_shortcut_accepts_common_combinations() {
        for text in [
            "Ctrl+Shift+P",
            "Ctrl+Alt+Shift+P",
            "Alt+Space",
            "Ctrl+Alt+1",
            "Super+F5",
            "Ctrl+Comma",
        ] {
            assert!(parse_shortcut(text).is_ok(), "{text} should be accepted");
        }
        assert_eq!(
            parse_shortcut("ctrl+shift+p").unwrap(),
            parse_shortcut("Ctrl+Shift+P").unwrap()
        );
    }

    #[test]
    fn parse_shortcut_rejects_keys_that_would_fire_while_typing() {
        for text in ["P", "Shift+P", "F5", "", "Ctrl+", "Ctrl+Nonsense"] {
            assert!(
                matches!(parse_shortcut(text), Err(AppError::Validation(_))),
                "{text:?} should be rejected"
            );
        }
    }

    #[test]
    fn default_shortcut_is_valid() {
        assert!(parse_shortcut(settings::DEFAULT_SHORTCUT).is_ok());
    }

    #[test]
    fn window_on_a_connected_monitor_is_reachable() {
        let monitors = [(0, 0, 1920, 1080), (1920, 0, 2560, 1440)];
        assert!(is_reachable(&state(100, 100), &monitors));
        assert!(is_reachable(&state(2500, 300), &monitors));
        // Windows places maximized windows a few pixels past the edge.
        assert!(is_reachable(&state(-8, -8), &monitors));
    }

    #[test]
    fn window_on_a_disconnected_monitor_is_not_reachable() {
        let monitors = [(0, 0, 1920, 1080)];
        assert!(!is_reachable(&state(2500, 300), &monitors));
        assert!(!is_reachable(&state(-32000, -32000), &monitors));
        assert!(!is_reachable(&state(100, 100), &[]));
    }
}
