// What the desktop around Parked can do. Windows always has a tray and global
// shortcuts; on Linux both depend on the desktop and session type.

#[cfg(target_os = "linux")]
const STATUS_NOTIFIER_WATCHER: &str = "org.kde.StatusNotifierWatcher";

// Shown instead of a shortcut that would never fire.
pub const SHORTCUTS_UNSUPPORTED: &str = "Wayland does not let apps listen for shortcuts while \
     another app is in front. To open Parked with a key, add a custom shortcut in your \
     system's keyboard settings that runs Parked.";

fn is_wayland() -> bool {
    #[cfg(target_os = "linux")]
    {
        std::env::var("XDG_SESSION_TYPE").is_ok_and(|kind| kind == "wayland")
            || std::env::var_os("WAYLAND_DISPLAY").is_some()
    }
    #[cfg(not(target_os = "linux"))]
    {
        false
    }
}

// The global shortcut plugin listens through X11. On a Wayland session X11
// apps get no keys while a Wayland window has focus, so the shortcut would
// register without error and then never fire.
pub fn shortcuts_supported() -> bool {
    !is_wayland()
}

// Wayland has no minimized state that apps can read, so a minimized window
// looks unchanged to Parked and hiding it on minimize can never happen.
pub fn minimize_reported() -> bool {
    !is_wayland()
}

// Linux tray icons are shown by a StatusNotifier host in the desktop's panel.
// GNOME has none unless the AppIndicator extension is installed, and hiding
// the window there would leave nothing to click to get it back.
pub fn tray_available() -> bool {
    #[cfg(target_os = "linux")]
    {
        // zbus's blocking API can start its own async runtime, which panics
        // inside a running one, so the check gets a thread of its own.
        std::thread::scope(|scope| {
            scope
                .spawn(has_status_notifier_host)
                .join()
                .unwrap_or(false)
        })
    }
    #[cfg(not(target_os = "linux"))]
    {
        true
    }
}

#[cfg(target_os = "linux")]
fn has_status_notifier_host() -> bool {
    let check = || -> zbus::Result<bool> {
        let connection = zbus::blocking::Connection::session()?;
        let proxy = zbus::blocking::fdo::DBusProxy::new(&connection)?;
        let name = zbus::names::BusName::try_from(STATUS_NOTIFIER_WATCHER)?;
        Ok(proxy.name_has_owner(name)?)
    };
    check().unwrap_or_else(|error| {
        eprintln!("Parked could not check for a tray: {error}");
        false
    })
}
