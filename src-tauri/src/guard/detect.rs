#[cfg(target_os = "linux")]
use std::time::Duration;

#[cfg(target_os = "linux")]
use crate::util::process::run_cmd_timeout;

#[cfg(target_os = "linux")]
const CMD_TIMEOUT: Duration = Duration::from_millis(350);

#[cfg(target_os = "linux")]
mod x11_query {
    use std::sync::{Mutex, OnceLock};
    use x11rb::connection::Connection;
    use x11rb::protocol::xproto::{AtomEnum, ConnectionExt};
    use x11rb::rust_connection::RustConnection;

    struct PersistentX11 {
        conn: RustConnection,
        root: u32,
        act_atom: u32,
        utf8_atom: u32,
        net_name_atom: u32,
        net_state_atom: u32,
        fs_atom: u32,
    }

    impl PersistentX11 {
        fn connect() -> Option<Self> {
            let (conn, screen_num) = x11rb::connect(None).ok()?;
            let root = conn.setup().roots[screen_num].root;
            let act_atom = conn
                .intern_atom(false, b"_NET_ACTIVE_WINDOW")
                .ok()?
                .reply()
                .ok()?
                .atom;
            let utf8_atom = conn
                .intern_atom(false, b"UTF8_STRING")
                .ok()?
                .reply()
                .ok()?
                .atom;
            let net_name_atom = conn
                .intern_atom(false, b"_NET_WM_NAME")
                .ok()?
                .reply()
                .ok()?
                .atom;
            let net_state_atom = conn
                .intern_atom(false, b"_NET_WM_STATE")
                .ok()?
                .reply()
                .ok()?
                .atom;
            let fs_atom = conn
                .intern_atom(false, b"_NET_WM_STATE_FULLSCREEN")
                .ok()?
                .reply()
                .ok()?
                .atom;
            Some(Self {
                conn,
                root,
                act_atom,
                utf8_atom,
                net_name_atom,
                net_state_atom,
                fs_atom,
            })
        }

        fn active_window_id(&self) -> Result<Option<u32>, x11rb::errors::ConnectionError> {
            let rep = self
                .conn
                .get_property(false, self.root, self.act_atom, AtomEnum::WINDOW, 0, 1)?
                .reply()
                .map_err(|_| x11rb::errors::ConnectionError::UnknownError)?;
            Ok(rep
                .value32()
                .and_then(|mut it| it.next())
                .filter(|&id| id != 0))
        }
    }

    fn with_x11<R>(f: impl FnOnce(&PersistentX11) -> Option<R>) -> Option<R> {
        static SLOT: OnceLock<Mutex<Option<PersistentX11>>> = OnceLock::new();
        let m = SLOT.get_or_init(|| Mutex::new(None));
        let mut guard = m.lock().unwrap_or_else(|e| e.into_inner());
        if guard.is_none() {
            *guard = PersistentX11::connect();
        }
        let client = guard.as_ref()?;
        match client.active_window_id() {
            Ok(Some(_)) => f(client),
            Ok(None) => None,
            Err(_) => {
                *guard = PersistentX11::connect();
                guard.as_ref().and_then(f)
            }
        }
    }

    pub fn active_window_info() -> Option<(String, String)> {
        with_x11(|x| {
            let win_id = x.active_window_id().ok().flatten()?;
            let title = x
                .conn
                .get_property(false, win_id, x.net_name_atom, x.utf8_atom, 0, 256)
                .ok()
                .and_then(|c| c.reply().ok())
                .filter(|r| !r.value.is_empty())
                .or_else(|| {
                    x.conn
                        .get_property(false, win_id, AtomEnum::WM_NAME, AtomEnum::STRING, 0, 256)
                        .ok()
                        .and_then(|c| c.reply().ok())
                })
                .map(|r| String::from_utf8_lossy(&r.value).to_lowercase())
                .unwrap_or_default();

            let cls = x
                .conn
                .get_property(false, win_id, AtomEnum::WM_CLASS, AtomEnum::STRING, 0, 128)
                .ok()
                .and_then(|c| c.reply().ok())
                .map(|r| {
                    String::from_utf8_lossy(&r.value)
                        .replace('\0', " ")
                        .to_lowercase()
                })
                .unwrap_or_default();

            if title.is_empty() && cls.is_empty() {
                None
            } else {
                Some((cls, title))
            }
        })
    }

    pub fn active_window_rect() -> Option<(i32, i32, i32, i32)> {
        with_x11(|x| {
            let win_id = x.active_window_id().ok().flatten()?;
            let geom = x.conn.get_geometry(win_id).ok()?.reply().ok()?;
            let trans = x
                .conn
                .translate_coordinates(win_id, x.root, 0, 0)
                .ok()?
                .reply()
                .ok()?;
            Some((
                trans.dst_x as i32,
                trans.dst_y as i32,
                geom.width as i32,
                geom.height as i32,
            ))
        })
    }

    pub fn is_active_window_fullscreen() -> bool {
        with_x11(|x| {
            let win_id = x.active_window_id().ok().flatten()?;
            let wp = x
                .conn
                .get_property(false, win_id, x.net_state_atom, AtomEnum::ATOM, 0, 16)
                .ok()?
                .reply()
                .ok()?;
            let found = wp.value32()?.any(|a| a == x.fs_atom);
            Some(found)
        })
        .unwrap_or(false)
    }
}

#[cfg(target_os = "linux")]
pub(crate) fn x11_window_rect() -> Option<(i32, i32, i32, i32)> {
    x11_query::active_window_rect()
}

#[cfg(target_os = "linux")]
pub(crate) fn x11_active_window_info() -> Option<(String, String)> {
    x11_query::active_window_info()
}

#[cfg(target_os = "linux")]
pub(crate) fn x11_is_fullscreen() -> bool {
    x11_query::is_active_window_fullscreen()
}

#[cfg(target_os = "linux")]
fn wayland_session_active() -> bool {
    std::env::var("WAYLAND_DISPLAY")
        .map(|v| !v.is_empty())
        .unwrap_or(false)
}

#[cfg(target_os = "linux")]
fn native_wayland_window_backend() -> bool {
    std::env::var("HYPRLAND_INSTANCE_SIGNATURE").is_ok()
        || std::env::var("SWAYSOCK").is_ok()
        || std::env::var("NIRI_SOCKET").is_ok()
        || std::env::var("KDE_FULL_SESSION").is_ok()
        || std::env::var("XDG_CURRENT_DESKTOP")
            .map(|v| v.to_ascii_lowercase().contains("kde"))
            .unwrap_or(false)
        || crate::platform::linux::wayland_drag::toplevel_support()
            != crate::platform::linux::wayland_drag::ToplevelSupport::Unsupported
}

#[cfg(target_os = "linux")]
pub(crate) fn allow_x11_window_fallback(wayland: bool, native_backend: bool) -> bool {
    !wayland || !native_backend
}

#[cfg(target_os = "linux")]
pub(crate) fn should_use_x11_window_fallback() -> bool {
    allow_x11_window_fallback(wayland_session_active(), native_wayland_window_backend())
}

#[cfg(target_os = "linux")]
fn sway_focused_info(node: &serde_json::Value) -> Option<(String, String)> {
    for key in ["nodes", "floating_nodes"] {
        if let Some(arr) = node.get(key).and_then(|v| v.as_array()) {
            for child in arr {
                if let Some(res) = sway_focused_info(child) {
                    return Some(res);
                }
            }
        }
    }
    if node
        .get("focused")
        .and_then(|v| v.as_bool())
        .unwrap_or(false)
    {
        let app = node
            .get("app_id")
            .and_then(|v| v.as_str())
            .or_else(|| {
                node.get("window_properties")
                    .and_then(|p| p.get("class"))
                    .and_then(|v| v.as_str())
            })
            .unwrap_or("")
            .to_string();
        let name = node
            .get("name")
            .and_then(|v| v.as_str())
            .unwrap_or("")
            .to_string();
        return Some((app, name));
    }
    None
}

pub fn active_browser_title() -> Option<(String, String)> {
    #[cfg(target_os = "linux")]
    {
        if let Some((app_id, title, _)) = crate::platform::linux::wayland_drag::active_toplevel()
            && (!app_id.is_empty() || !title.is_empty())
        {
            return Some((app_id, title));
        }
        if std::env::var("HYPRLAND_INSTANCE_SIGNATURE").is_ok()
            && let Some(out) = run_cmd_timeout("hyprctl", &["activewindow", "-j"], CMD_TIMEOUT)
            && let Ok(v) = serde_json::from_slice::<serde_json::Value>(&out.stdout)
        {
            let cls = v
                .get("class")
                .and_then(|x| x.as_str())
                .unwrap_or("")
                .to_lowercase();
            let title = v
                .get("title")
                .and_then(|x| x.as_str())
                .unwrap_or("")
                .to_lowercase();
            return Some((cls, title));
        }
        if std::env::var("SWAYSOCK").is_ok()
            && let Some(out) = run_cmd_timeout("swaymsg", &["-t", "get_tree"], CMD_TIMEOUT)
            && let Ok(v) = serde_json::from_slice::<serde_json::Value>(&out.stdout)
            && let Some((app_id, title)) = sway_focused_info(&v)
        {
            return Some((app_id.to_lowercase(), title.to_lowercase()));
        }
        if std::env::var("NIRI_SOCKET").is_ok()
            && let Some(out) =
                run_cmd_timeout("niri", &["msg", "-j", "focused-window"], CMD_TIMEOUT)
            && let Ok(v) = serde_json::from_slice::<serde_json::Value>(&out.stdout)
        {
            let app = v
                .get("app_id")
                .and_then(|x| x.as_str())
                .unwrap_or("")
                .to_lowercase();
            let title = v
                .get("title")
                .and_then(|x| x.as_str())
                .unwrap_or("")
                .to_lowercase();
            return Some((app, title));
        }
        if let Some(out) = run_cmd_timeout(
            "kdotool",
            &["getactivewindow", "getwindowclassname"],
            CMD_TIMEOUT,
        ) && out.status.success()
        {
            let cls = String::from_utf8_lossy(&out.stdout).trim().to_lowercase();
            let title = run_cmd_timeout(
                "kdotool",
                &["getactivewindow", "getwindowname"],
                CMD_TIMEOUT,
            )
            .map(|o| String::from_utf8_lossy(&o.stdout).trim().to_lowercase())
            .unwrap_or_default();
            return Some((cls, title));
        }
        if crate::guard::should_use_x11_window_fallback() {
            if let Some((cls, title)) = x11_query::active_window_info() {
                return Some((cls, title));
            }
            if let Some(out) = run_cmd_timeout(
                "xdotool",
                &["getactivewindow", "getwindowname"],
                CMD_TIMEOUT,
            ) && out.status.success()
            {
                let title = String::from_utf8_lossy(&out.stdout).trim().to_lowercase();
                let cls = run_cmd_timeout(
                    "xdotool",
                    &["getactivewindow", "getwindowclassname"],
                    CMD_TIMEOUT,
                )
                .filter(|o| o.status.success())
                .map(|o| String::from_utf8_lossy(&o.stdout).trim().to_lowercase())
                .unwrap_or_default();
                return Some((cls, title));
            }
        }
        None
    }

    #[cfg(target_os = "windows")]
    {
        crate::platform::windows::active_window_info()
    }

    #[cfg(target_os = "macos")]
    {
        if let Some((app, title)) = crate::platform::macos::active_window_info()
            && !title.is_empty()
        {
            return Some((app, title));
        }
        if let Some(out) = crate::util::process::run_cmd_timeout(
            "osascript",
            &[
                "-e",
                "tell application \"System Events\" to get {name, title of front window} of first application process whose frontmost is true",
            ],
            std::time::Duration::from_millis(1200),
        ) && out.status.success()
        {
            let text = String::from_utf8_lossy(&out.stdout);
            let s = text.trim();
            if let Some((app, title)) = s.split_once(',') {
                return Some((app.trim().to_lowercase(), title.trim().to_lowercase()));
            }
            let t = s.to_lowercase();
            return Some((String::new(), t));
        }
        None
    }
}

#[cfg(all(test, target_os = "linux"))]
mod tests {
    use super::allow_x11_window_fallback;

    #[test]
    fn x11_window_fallback_is_gated_on_wayland_native_backends() {
        assert!(allow_x11_window_fallback(false, false));
        assert!(allow_x11_window_fallback(false, true));
        assert!(allow_x11_window_fallback(true, false));
        assert!(!allow_x11_window_fallback(true, true));
    }
}
