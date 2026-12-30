use std::collections::HashMap;
use std::io::Read;
use std::process::{Command, Output, Stdio};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Condvar, Mutex, OnceLock};
use std::time::{Duration, Instant};
use tauri::{AppHandle, Manager};

use crate::input::{recent_scroll_burst, reset_scroll_burst};
use crate::state::AppState;

static SWATTING: AtomicBool = AtomicBool::new(false);
static SWAT_SIGNAL: OnceLock<(Mutex<bool>, Condvar)> = OnceLock::new();

fn swat_signal() -> &'static (Mutex<bool>, Condvar) {
    SWAT_SIGNAL.get_or_init(|| (Mutex::new(false), Condvar::new()))
}

pub fn finish_swat() {
    SWATTING.store(false, Ordering::Release);
    let (lock, cvar) = swat_signal();
    let mut done = lock.lock().unwrap_or_else(|e| e.into_inner());
    *done = true;
    cvar.notify_all();
}

struct SwatGuard;

impl SwatGuard {
    fn try_acquire() -> Option<Self> {
        if SWATTING.swap(true, Ordering::AcqRel) {
            return None;
        }
        let (lock, _) = swat_signal();
        *lock.lock().unwrap_or_else(|e| e.into_inner()) = false;
        Some(Self)
    }
}

impl Drop for SwatGuard {
    fn drop(&mut self) {
        finish_swat();
    }
}

static NEGATIVE_BIN_CACHE: OnceLock<Mutex<HashMap<String, Instant>>> = OnceLock::new();
const MISSING_BIN_TTL: Duration = Duration::from_secs(60);
const CMD_TIMEOUT: Duration = Duration::from_millis(350);

/// Run an external CLI command with a hard wall-clock timeout and bounded backoff
/// if the executable is not installed (avoiding 700 ms failing `fork+exec` loops).
pub(crate) fn run_cmd_timeout(program: &str, args: &[&str], timeout: Duration) -> Option<Output> {
    let cache = NEGATIVE_BIN_CACHE.get_or_init(|| Mutex::new(HashMap::new()));
    {
        let mut guard = cache.lock().unwrap_or_else(|e| e.into_inner());
        if let Some(until) = guard.get(program) {
            if Instant::now() < *until {
                return None;
            }
            guard.remove(program);
        }
    }

    let mut child = match Command::new(program)
        .args(args)
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
    {
        Ok(c) => c,
        Err(err) => {
            if err.kind() == std::io::ErrorKind::NotFound {
                cache
                    .lock()
                    .unwrap_or_else(|e| e.into_inner())
                    .insert(program.to_string(), Instant::now() + MISSING_BIN_TTL);
            }
            return None;
        }
    };

    let stdout_pipe = child.stdout.take();
    let stderr_pipe = child.stderr.take();
    let out_handle = std::thread::spawn(move || {
        let mut buf = Vec::new();
        if let Some(mut r) = stdout_pipe {
            let _ = r.read_to_end(&mut buf);
        }
        buf
    });
    let err_handle = std::thread::spawn(move || {
        let mut buf = Vec::new();
        if let Some(mut r) = stderr_pipe {
            let _ = r.read_to_end(&mut buf);
        }
        buf
    });

    let deadline = Instant::now() + timeout;
    let status = loop {
        match child.try_wait() {
            Ok(Some(st)) => break Some(st),
            Ok(None) => {
                if Instant::now() >= deadline {
                    let _ = child.kill();
                    let _ = child.wait();
                    eprintln!("[guard] command `{program}` timed out after {timeout:?}");
                    cache
                        .lock()
                        .unwrap_or_else(|e| e.into_inner())
                        .insert(program.to_string(), Instant::now() + Duration::from_secs(5));
                    break None;
                }
                std::thread::sleep(Duration::from_millis(8));
            }
            Err(_) => {
                let _ = child.kill();
                let _ = child.wait();
                break None;
            }
        }
    };

    let stdout = out_handle.join().unwrap_or_default();
    let stderr = err_handle.join().unwrap_or_default();
    status.map(|st| Output {
        status: st,
        stdout,
        stderr,
    })
}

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
                // Reconnect once if the X server restarted.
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
pub(crate) fn x11_is_fullscreen() -> bool {
    x11_query::is_active_window_fullscreen()
}

const BROWSER_APP_TOKENS: &[&str] = &[
    "brave",
    "chrome",
    "chromium",
    "firefox",
    "zen",
    "librewolf",
    "vivaldi",
    "msedge",
    "edge",
    "safari",
    "arc",
    "opera",
    "thorium",
    "floorp",
    "waterfox",
    "helium",
];

const BROWSER_TITLE_SUFFIXES: &[&str] = &[
    " - brave",
    " - google chrome",
    " - chromium",
    " - mozilla firefox",
    " - firefox",
    " - zen browser",
    " - zen",
    " - librewolf",
    " - vivaldi",
    " - microsoft edge",
    " - edge",
    " - safari",
    " - arc",
    " - opera",
];

pub fn active_browser_title() -> Option<(String, String)> {
    #[cfg(target_os = "linux")]
    {
        if let Some((app_id, title, _)) = crate::wayland_drag::active_toplevel() {
            if !app_id.is_empty() || !title.is_empty() {
                return Some((app_id, title));
            }
        }
        if std::env::var("HYPRLAND_INSTANCE_SIGNATURE").is_ok() {
            if let Some(out) = run_cmd_timeout("hyprctl", &["activewindow", "-j"], CMD_TIMEOUT) {
                if let Ok(v) = serde_json::from_slice::<serde_json::Value>(&out.stdout) {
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
            }
        }
        if std::env::var("SWAYSOCK").is_ok() {
            if let Some(out) = run_cmd_timeout("swaymsg", &["-t", "get_tree"], CMD_TIMEOUT) {
                if let Ok(v) = serde_json::from_slice::<serde_json::Value>(&out.stdout) {
                    if let Some((app_id, title)) = sway_focused_info(&v) {
                        return Some((app_id.to_lowercase(), title.to_lowercase()));
                    }
                }
            }
        }
        if std::env::var("NIRI_SOCKET").is_ok() {
            if let Some(out) =
                run_cmd_timeout("niri", &["msg", "-j", "focused-window"], CMD_TIMEOUT)
            {
                if let Ok(v) = serde_json::from_slice::<serde_json::Value>(&out.stdout) {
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
            }
        }
        if let Some(out) = run_cmd_timeout(
            "kdotool",
            &["getactivewindow", "getwindowclassname"],
            CMD_TIMEOUT,
        ) {
            if out.status.success() {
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
        }
        if let Some((cls, title)) = x11_query::active_window_info() {
            return Some((cls, title));
        }
        if let Some(out) = run_cmd_timeout(
            "xdotool",
            &["getactivewindow", "getwindowname"],
            CMD_TIMEOUT,
        ) {
            if out.status.success() {
                let title = String::from_utf8_lossy(&out.stdout).trim().to_lowercase();
                return Some((title.clone(), title));
            }
        }
        None
    }

    #[cfg(target_os = "windows")]
    {
        crate::platform_win::active_window_title()
    }

    #[cfg(target_os = "macos")]
    {
        if let Some(out) = run_cmd_timeout(
            "osascript",
            &[
                "-e",
                "tell application \"System Events\" to get {name, title of front window} of first application process whose frontmost is true",
            ],
            CMD_TIMEOUT,
        ) {
            if out.status.success() {
                let s = String::from_utf8_lossy(&out.stdout).trim().to_lowercase();
                return Some((s.clone(), s));
            }
        }
        None
    }
}

#[cfg(target_os = "linux")]
fn sway_focused_info(node: &serde_json::Value) -> Option<(String, String)> {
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
    for key in ["nodes", "floating_nodes"] {
        if let Some(arr) = node.get(key).and_then(|v| v.as_array()) {
            for child in arr {
                if let Some(res) = sway_focused_info(child) {
                    return Some(res);
                }
            }
        }
    }
    None
}

fn is_browser_identity(app_l: &str, title_l: &str) -> bool {
    let app_has_token = app_l
        .split(|c: char| !c.is_ascii_alphanumeric())
        .filter(|t| !t.is_empty())
        .any(|tok| BROWSER_APP_TOKENS.contains(&tok));
    if app_has_token {
        return true;
    }
    if app_l.is_empty() || app_l == title_l {
        if BROWSER_TITLE_SUFFIXES.iter().any(|s| title_l.ends_with(s)) {
            return true;
        }
        return title_l
            .split(|c: char| !c.is_ascii_alphanumeric())
            .any(|tok| {
                matches!(
                    tok,
                    "firefox" | "brave" | "chrome" | "chromium" | "vivaldi" | "safari"
                )
            });
    }
    false
}

fn contains_token(haystack: &str, needle: &str) -> bool {
    if needle.is_empty() {
        return false;
    }
    for (idx, _) in haystack.match_indices(needle) {
        let before_ok = haystack[..idx]
            .chars()
            .next_back()
            .map(|c| !c.is_ascii_alphanumeric())
            .unwrap_or(true);
        let after_ok = haystack[idx + needle.len()..]
            .chars()
            .next()
            .map(|c| !c.is_ascii_alphanumeric())
            .unwrap_or(true);
        if before_ok && after_ok {
            return true;
        }
    }
    false
}

pub fn matches_distraction(app_id: &str, title: &str, sites: &[String]) -> bool {
    let app_l = app_id.to_lowercase();
    let title_l = title.to_lowercase();
    if !is_browser_identity(&app_l, &title_l) {
        return false;
    }
    for site in sites {
        let s = site.trim().to_lowercase();
        if s.is_empty() {
            continue;
        }
        if contains_token(&title_l, &s) {
            return true;
        }
        let stem = s.split('.').next().unwrap_or("");
        if stem.len() >= 3 && contains_token(&title_l, stem) {
            return true;
        }
        if s == "x.com"
            && (title_l.contains(" / x")
                || title_l.contains("on x:")
                || title_l.starts_with("x / "))
        {
            return true;
        }
    }
    false
}

pub fn close_active_tab_verified(state: &Arc<Mutex<AppState>>) -> Result<(), String> {
    let sites = state
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .desktop
        .guard_sites
        .clone();
    let (app_id, title) =
        active_browser_title().ok_or_else(|| "No active browser window".to_string())?;
    if !matches_distraction(&app_id, &title, &sites) {
        return Err(format!(
            "Focus shifted away from distracting site before close ({app_id})"
        ));
    }
    close_active_tab()
}

pub fn close_active_tab() -> Result<(), String> {
    #[cfg(target_os = "linux")]
    {
        if std::env::var("WAYLAND_DISPLAY")
            .map(|v| !v.is_empty())
            .unwrap_or(false)
        {
            if run_cmd_timeout("wtype", &["-M", "ctrl", "w", "-m", "ctrl"], CMD_TIMEOUT)
                .map(|o| o.status.success())
                .unwrap_or(false)
            {
                return Ok(());
            }
            if std::env::var("HYPRLAND_INSTANCE_SIGNATURE").is_ok()
                && run_cmd_timeout(
                    "hyprctl",
                    &["dispatch", "sendshortcut", "CTRL, W, activewindow"],
                    CMD_TIMEOUT,
                )
                .map(|o| o.status.success())
                .unwrap_or(false)
            {
                return Ok(());
            }
            if run_cmd_timeout(
                "ydotool",
                &["key", "29:1", "17:1", "17:0", "29:0"],
                CMD_TIMEOUT,
            )
            .map(|o| o.status.success())
            .unwrap_or(false)
            {
                return Ok(());
            }
        }
        if run_cmd_timeout(
            "xdotool",
            &["key", "--clearmodifiers", "ctrl+w"],
            CMD_TIMEOUT,
        )
        .map(|o| o.status.success())
        .unwrap_or(false)
        {
            return Ok(());
        }
        if let Ok((conn, _)) = x11rb::connect(None) {
            use x11rb::connection::Connection;
            use x11rb::protocol::xtest::ConnectionExt as XTestExt;
            let ctrl_kc = 37u8;
            let w_kc = 25u8;
            conn.xtest_fake_input(2, ctrl_kc, 0, x11rb::NONE, 0, 0, 0)
                .map_err(|e| format!("XTest ctrl press failed: {e}"))?;
            conn.xtest_fake_input(2, w_kc, 0, x11rb::NONE, 0, 0, 0)
                .map_err(|e| format!("XTest w press failed: {e}"))?;
            conn.xtest_fake_input(3, w_kc, 0, x11rb::NONE, 0, 0, 0)
                .map_err(|e| format!("XTest w release failed: {e}"))?;
            conn.xtest_fake_input(3, ctrl_kc, 0, x11rb::NONE, 0, 0, 0)
                .map_err(|e| format!("XTest ctrl release failed: {e}"))?;
            conn.flush()
                .map_err(|e| format!("XTest flush failed: {e}"))?;
            return Ok(());
        }
        Err("No close-tab backend succeeded (tried wtype/hyprctl/ydotool/xdotool/XTest)".into())
    }

    #[cfg(not(target_os = "linux"))]
    {
        use enigo::{Direction, Enigo, Key, Keyboard, Settings};
        let mut enigo =
            Enigo::new(&Settings::default()).map_err(|e| format!("Enigo init failed: {e}"))?;
        #[cfg(target_os = "macos")]
        let mod_key = Key::Meta;
        #[cfg(not(target_os = "macos"))]
        let mod_key = Key::Control;
        enigo
            .key(mod_key, Direction::Press)
            .map_err(|e| format!("Enigo modifier press failed: {e}"))?;
        enigo
            .key(Key::Unicode('w'), Direction::Click)
            .map_err(|e| format!("Enigo w click failed: {e}"))?;
        enigo
            .key(mod_key, Direction::Release)
            .map_err(|e| format!("Enigo modifier release failed: {e}"))?;
        Ok(())
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum GuardPhase {
    Idle,
    Watching { ticks: u32 },
    Warned { since: Instant },
    Cooldown { until: Instant },
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum GuardAction {
    None,
    WarnNono,
    Swat,
}

fn step_guard(phase: &mut GuardPhase, style: &str, scroll_burst: u64, now: Instant) -> GuardAction {
    if let GuardPhase::Cooldown { until } = *phase {
        if now < until {
            return GuardAction::None;
        }
        *phase = GuardPhase::Idle;
    }

    if let GuardPhase::Warned { since } = *phase {
        if style == "warn" && now.saturating_duration_since(since) >= Duration::from_secs(3) {
            *phase = GuardPhase::Cooldown {
                until: now + Duration::from_secs(3),
            };
            return GuardAction::Swat;
        }
        return GuardAction::None;
    }

    let triggered = if scroll_burst >= 4 {
        true
    } else {
        let next_ticks = match *phase {
            GuardPhase::Watching { ticks } => ticks.saturating_add(1),
            _ => 1,
        };
        *phase = GuardPhase::Watching { ticks: next_ticks };
        let needed = if style == "strict" { 2 } else { 4 };
        next_ticks >= needed
    };

    if !triggered {
        return GuardAction::None;
    }

    if style == "gentle" {
        *phase = GuardPhase::Cooldown {
            until: now + Duration::from_secs(2),
        };
        return GuardAction::WarnNono;
    }

    if style == "warn" {
        *phase = GuardPhase::Warned { since: now };
        return GuardAction::WarnNono;
    }

    *phase = GuardPhase::Cooldown {
        until: now + Duration::from_secs(3),
    };
    GuardAction::Swat
}

fn coat_vars(coat: &str) -> &'static str {
    match coat {
        "tuxedo" => "--c-leg:#141318;--c-paw:#F7F5F0;--c-sheen:rgba(255,255,255,.14)",
        "ginger" => "--c-leg:#E58A3A;--c-paw:#E58A3A;--c-sheen:rgba(255,236,210,.5)",
        "tabby" | "longhair" => "--c-leg:#8C939E;--c-paw:#8C939E;--c-sheen:rgba(255,255,255,.4)",
        "calico" => "--c-leg:#F6F3EE;--c-paw:#F6F3EE;--c-sheen:rgba(140,125,110,.3);--patch-warm:#D18B4D;--patch-dark:#30282B",
        "white" => "--c-leg:#F6F3EE;--c-paw:#F6F3EE;--c-sheen:rgba(140,125,110,.3)",
        "tortoiseshell" => "--c-leg:#141318;--c-paw:#141318;--c-sheen:rgba(255,255,255,.14);--patch-warm:#B87545;--patch-dark:#885339",
        "siamese" => "--c-leg:#4E3A2F;--c-paw:#4E3A2F;--c-sheen:rgba(255,255,255,.35)",
        "blue" => "--c-leg:#7D8B9E;--c-paw:#7D8B9E;--c-sheen:rgba(255,255,255,.32)",
        _ => "--c-leg:#141318;--c-paw:#141318;--c-sheen:rgba(255,255,255,.14)",
    }
}

pub fn start_guard_loop(app: AppHandle, state: Arc<Mutex<AppState>>) {
    std::thread::spawn(move || {
        let mut phase = GuardPhase::Idle;

        loop {
            std::thread::sleep(Duration::from_millis(700));

            let (show_cat, hide_fs, prev_hidden) = {
                let s = state.lock().unwrap_or_else(|e| e.into_inner());
                (
                    s.desktop.show_cat,
                    s.desktop.hide_fullscreen,
                    s.cat_hidden_by_fullscreen,
                )
            };
            if show_cat && hide_fs {
                #[cfg(target_os = "linux")]
                let fs = crate::platform_linux::is_active_window_fullscreen();
                #[cfg(target_os = "windows")]
                let fs = crate::platform_win::is_active_window_fullscreen();
                #[cfg(target_os = "macos")]
                let fs = crate::platform_mac::is_active_window_fullscreen();

                if fs != prev_hidden {
                    {
                        let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                        s.cat_hidden_by_fullscreen = fs;
                    }
                    crate::state::apply_cat_visibility(&app, &state, show_cat);
                }
            } else if prev_hidden {
                {
                    let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                    s.cat_hidden_by_fullscreen = false;
                }
                crate::state::apply_cat_visibility(&app, &state, show_cat);
            }

            let (running_focus, guard_on, style, sites, coat) = {
                let s = state.lock().unwrap_or_else(|e| e.into_inner());
                (
                    s.live.mode == "focus" && s.live.running,
                    s.desktop.guard_enabled,
                    s.desktop.guard_style.clone(),
                    s.desktop.guard_sites.clone(),
                    s.setting_str("coat", "black"),
                )
            };

            if !running_focus || !guard_on {
                phase = GuardPhase::Idle;
                continue;
            }
            if SWATTING.load(Ordering::Acquire) {
                continue;
            }

            let Some((app_id, title)) = active_browser_title() else {
                if !matches!(phase, GuardPhase::Cooldown { .. }) {
                    phase = GuardPhase::Idle;
                }
                continue;
            };
            if !matches_distraction(&app_id, &title, &sites) {
                if !matches!(phase, GuardPhase::Cooldown { .. }) {
                    phase = GuardPhase::Idle;
                }
                continue;
            }

            match step_guard(&mut phase, &style, recent_scroll_burst(), Instant::now()) {
                GuardAction::None => {}
                GuardAction::WarnNono => {
                    reset_scroll_burst();
                    crate::eval_cat(&app, "window.PC && PC.swat('nono');");
                }
                GuardAction::Swat => {
                    reset_scroll_burst();
                    trigger_swat(&app, &state, &coat);
                }
            }
        }
    });
}

fn trigger_swat(app: &AppHandle, state: &Arc<Mutex<AppState>>, coat: &str) {
    let Some(swat_guard) = SwatGuard::try_acquire() else {
        return;
    };

    let app_c = app.clone();
    let state_c = state.clone();
    let coat = coat.to_owned();
    let vars = coat_vars(&coat).to_string();
    if let Err(err) = std::thread::Builder::new()
        .name("openmoka-swat".into())
        .spawn(move || {
            let _swat_guard = swat_guard;
            if let Some(walk_win) = app_c.get_webview_window("walk") {
                #[cfg(not(target_os = "linux"))]
                {
                    let mon_opt = app_c
                        .get_webview_window("cat")
                        .and_then(|c| c.current_monitor().ok().flatten())
                        .or_else(|| walk_win.current_monitor().ok().flatten())
                        .or_else(|| walk_win.primary_monitor().ok().flatten());
                    if let Some(mon) = mon_opt {
                        let sf = mon.scale_factor().max(0.1);
                        let _ = walk_win.set_position(tauri::LogicalPosition::new(
                            mon.position().x as f64 / sf,
                            mon.position().y as f64 / sf,
                        ));
                        let _ = walk_win.set_size(tauri::LogicalSize::new(
                            mon.size().width as f64 / sf,
                            mon.size().height as f64 / sf,
                        ));
                    }
                }
                let (wx, wy, ww, wh) = if let Some(cat_win) = app_c.get_webview_window("cat") {
                    #[cfg(target_os = "linux")]
                    {
                        crate::platform_linux::cat_screen_rect(&cat_win, &state_c)
                    }
                    #[cfg(target_os = "windows")]
                    {
                        crate::platform_win::cat_screen_rect(&cat_win)
                    }
                    #[cfg(target_os = "macos")]
                    {
                        crate::platform_mac::cat_screen_rect(&cat_win)
                    }
                } else {
                    (1100, 500, 240, 236)
                };

                let (raw_tx, raw_ty) = {
                    #[cfg(target_os = "linux")]
                    {
                        if let Some((bx, by, bw, _bh)) =
                            crate::platform_linux::active_window_rect()
                        {
                            (bx + (bw / 3).clamp(120, 420), by + 54)
                        } else {
                            ((wx - 360).max(160), 64)
                        }
                    }
                    #[cfg(not(target_os = "linux"))]
                    {
                        ((wx - 360).max(160), 64)
                    }
                };
                let (target_x, target_y) = {
                    #[cfg(target_os = "linux")]
                    {
                        if let Some(mon) = app_c
                            .get_webview_window("cat")
                            .and_then(|c| crate::platform_linux::monitor_logical_rect(&c))
                        {
                            let min_x = mon.x.round() as i32 + 40;
                            let max_x = (mon.x + mon.w).round() as i32 - 40;
                            let min_y = mon.y.round() as i32 + 32;
                            let max_y = (mon.y + mon.h).round() as i32 - 40;
                            (
                                raw_tx.clamp(min_x.min(max_x), max_x),
                                raw_ty.clamp(min_y.min(max_y), max_y),
                            )
                        } else {
                            (raw_tx, raw_ty)
                        }
                    }
                    #[cfg(not(target_os = "linux"))]
                    {
                        (raw_tx, raw_ty)
                    }
                };
                let from_x = wx + ww / 2;
                let from_y = wy + wh / 2;
                let dx = target_x - from_x;
                let dy = target_y - from_y;

                let kit_val = {
                    let cached = state_c
                        .lock()
                        .unwrap_or_else(|e| e.into_inner())
                        .walk_kit
                        .clone();
                    if let Some(mut v) = cached {
                        if v.get("vars")
                            .and_then(|s| s.as_str())
                            .unwrap_or("")
                            .is_empty()
                        {
                            v["vars"] = serde_json::Value::String(vars.clone());
                        }
                        v
                    } else {
                        serde_json::json!({
                            "vars": vars,
                            "coat": coat,
                            "rect": { "x": 18.0, "y": 14.0, "w": (ww as f64) * 0.85, "h": (ww as f64) * 0.85 * 312.0 / 316.0 },
                            "paws": { "L": { "x": 134, "y": 265 }, "R": { "x": 184, "y": 265 } }
                        })
                    }
                };
                let kit_json = serde_json::to_string(&kit_val).unwrap_or_else(|_| "{}".into());

                crate::eval_cat(&app_c, &format!("window.PC && PC.swatAim({}, {});", dx, dy));
                crate::eval_cat(&app_c, "window.PC && PC.swat('warn');");
                std::thread::sleep(Duration::from_millis(24));

                let walk_js = format!(
                    "window.WALK && WALK.go({{ from: {{ x: {}, y: {} }}, target: {{ x: {}, y: {} }}, kit: {}, gentle: false, win: {{ x: {}, y: {} }} }});",
                    from_x, from_y, target_x, target_y, kit_json, wx, wy
                );
                if let Err(err) = walk_win.eval(&walk_js) {
                    eprintln!("[guard] walk eval failed: {err}");
                }
                std::thread::sleep(Duration::from_millis(16));
                let _ = walk_win.show();
                #[cfg(not(target_os = "linux"))]
                let _ = walk_win.set_ignore_cursor_events(true);
            }

            // Wake immediately when walk.html signals 'done', bounded by 4.5s timeout.
            let (lock, cvar) = swat_signal();
            let mut guard = lock.lock().unwrap_or_else(|e| e.into_inner());
            let deadline = Instant::now() + Duration::from_millis(4500);
            while !*guard {
                let rem = deadline.saturating_duration_since(Instant::now());
                if rem.is_zero() {
                    crate::eval_walk(&app_c, "window.WALK && WALK.cancel && WALK.cancel();");
                    if let Some(w) = app_c.get_webview_window("walk") {
                        let _ = w.hide();
                    }
                    break;
                }
                let (next_g, timeout_res) = cvar.wait_timeout(guard, rem).unwrap_or_else(|e| e.into_inner());
                guard = next_g;
                if timeout_res.timed_out() && !*guard {
                    crate::eval_walk(&app_c, "window.WALK && WALK.cancel && WALK.cancel();");
                    if let Some(w) = app_c.get_webview_window("walk") {
                        let _ = w.hide();
                    }
                    break;
                }
            }
        })
    {
        eprintln!("[guard] failed spawning swat thread: {err}");
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::state::COATS;

    #[test]
    fn guard_does_not_false_positive_on_substrings_or_non_browsers() {
        let sites = vec!["youtube.com".into(), "x.com".into(), "reddit.com".into()];
        assert!(!matches_distraction(
            "firefox",
            "Rust Documentation - Mozilla Firefox",
            &sites
        ));
        assert!(!matches_distraction(
            "code",
            "Knowledge Base (edge) - youtube-notes.md",
            &sites
        ));
        assert!(!matches_distraction(
            "nvim",
            "Binary Search - reddit parser",
            &sites
        ));
        assert!(!matches_distraction(
            "chrome",
            "Accredited Institutions - Google Chrome",
            &sites
        ));
        assert!(matches_distraction(
            "firefox",
            "Home / X - Mozilla Firefox",
            &sites
        ));
        assert!(matches_distraction(
            "brave-browser",
            "Funny Cats - YouTube - Brave",
            &sites
        ));
        assert!(!matches_distraction("kitty", "youtube.com - vim", &sites));
    }

    #[test]
    fn guard_state_machine_handles_warn_strict_gentle_and_cooldown() {
        let t0 = Instant::now();
        let mut phase = GuardPhase::Idle;
        for i in 0..3 {
            assert_eq!(
                step_guard(&mut phase, "warn", 0, t0 + Duration::from_millis(i * 700)),
                GuardAction::None
            );
        }
        assert_eq!(
            step_guard(&mut phase, "warn", 0, t0 + Duration::from_secs(3)),
            GuardAction::WarnNono
        );
        assert_eq!(
            step_guard(&mut phase, "warn", 0, t0 + Duration::from_secs(4)),
            GuardAction::None
        );
        assert_eq!(
            step_guard(&mut phase, "warn", 0, t0 + Duration::from_secs(7)),
            GuardAction::Swat
        );
        // Immediate re-trigger is blocked during 3s cooldown.
        assert_eq!(
            step_guard(&mut phase, "warn", 5, t0 + Duration::from_secs(8)),
            GuardAction::None
        );
        assert_eq!(
            step_guard(&mut phase, "strict", 0, t0 + Duration::from_secs(11)),
            GuardAction::None
        );
        assert_eq!(
            step_guard(&mut phase, "strict", 0, t0 + Duration::from_secs(12)),
            GuardAction::Swat
        );
    }

    #[test]
    fn guard_coat_vars_covers_all_defined_coats() {
        for (id, _) in COATS {
            let css = coat_vars(id);
            assert!(css.contains("--c-leg:"), "missing --c-leg for {id}");
        }
    }

    #[test]
    fn timed_command_runner_respects_timeout() {
        let start = Instant::now();
        let res = run_cmd_timeout("sleep", &["2"], Duration::from_millis(80));
        assert!(res.is_none());
        assert!(start.elapsed() < Duration::from_secs(1));
    }
}
