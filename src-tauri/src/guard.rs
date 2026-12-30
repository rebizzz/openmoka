use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use tauri::{AppHandle, Manager};

use crate::input::{recent_scroll_burst, reset_scroll_burst};
use crate::state::AppState;

static SWATTING: AtomicBool = AtomicBool::new(false);

pub fn finish_swat() {
    SWATTING.store(false, Ordering::Relaxed);
}

const BROWSER_NAMES: &[&str] = &[
    "brave",
    "chrome",
    "chromium",
    "firefox",
    "zen",
    "librewolf",
    "vivaldi",
    "edge",
    "safari",
    "arc",
    "opera",
];

fn active_browser_title() -> Option<(String, String)> {
    #[cfg(target_os = "linux")]
    {
        if let Some((app_id, title, _)) = crate::wayland_drag::active_toplevel() {
            if !app_id.is_empty() || !title.is_empty() {
                return Some((app_id, title));
            }
        }
        if std::env::var("HYPRLAND_INSTANCE_SIGNATURE").is_ok() {
            if let Ok(out) = std::process::Command::new("hyprctl")
                .args(["activewindow", "-j"])
                .output()
            {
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
            if let Ok(out) = std::process::Command::new("swaymsg")
                .args(["-t", "get_tree"])
                .output()
            {
                if let Ok(v) = serde_json::from_slice::<serde_json::Value>(&out.stdout) {
                    if let Some((app_id, title)) = sway_focused_info(&v) {
                        return Some((app_id.to_lowercase(), title.to_lowercase()));
                    }
                }
            }
        }
        if std::env::var("NIRI_SOCKET").is_ok() {
            if let Ok(out) = std::process::Command::new("niri")
                .args(["msg", "-j", "focused-window"])
                .output()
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
        if let Ok(out) = std::process::Command::new("kdotool")
            .args(["getactivewindow", "getwindowclassname"])
            .output()
        {
            if out.status.success() {
                let cls = String::from_utf8_lossy(&out.stdout).trim().to_lowercase();
                let title = std::process::Command::new("kdotool")
                    .args(["getactivewindow", "getwindowname"])
                    .output()
                    .ok()
                    .map(|o| String::from_utf8_lossy(&o.stdout).trim().to_lowercase())
                    .unwrap_or_default();
                return Some((cls, title));
            }
        }
        if let Some((cls, title)) = x11_active_window_info() {
            return Some((cls, title));
        }
        if let Ok(out) = std::process::Command::new("xdotool")
            .args(["getactivewindow", "getwindowname"])
            .output()
        {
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
        if let Ok(out) = std::process::Command::new("osascript")
            .args([
                "-e",
                "tell application \"System Events\" to get {name, title of front window} of first application process whose frontmost is true",
            ])
            .output()
        {
            let s = String::from_utf8_lossy(&out.stdout).to_lowercase();
            return Some((s.clone(), s));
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

fn matches_distraction(app_id: &str, title: &str, sites: &[String]) -> bool {
    let app_l = app_id.to_lowercase();
    let title_l = title.to_lowercase();
    let is_browser = BROWSER_NAMES
        .iter()
        .any(|b| app_l.contains(b) || title_l.contains(b));
    if !is_browser {
        return false;
    }
    for site in sites {
        let s = site.trim().to_lowercase();
        if s.is_empty() {
            continue;
        }
        if title_l.contains(&s) {
            return true;
        }
        let stem = s.split('.').next().unwrap_or("");
        if stem.len() >= 3 && title_l.contains(stem) {
            return true;
        }
        if s == "x.com"
            && (title_l.contains(" / x") || title_l.contains("on x:") || title_l.starts_with("x "))
        {
            return true;
        }
    }
    false
}

#[cfg(target_os = "linux")]
fn x11_active_window_info() -> Option<(String, String)> {
    use x11rb::connection::Connection;
    use x11rb::protocol::xproto::{AtomEnum, ConnectionExt};
    let (conn, screen_num) = x11rb::connect(None).ok()?;
    let root = conn.setup().roots[screen_num].root;
    let act_atom = conn
        .intern_atom(false, b"_NET_ACTIVE_WINDOW")
        .ok()?
        .reply()
        .ok()?
        .atom;
    let prop = conn
        .get_property(false, root, act_atom, AtomEnum::WINDOW, 0, 1)
        .ok()?
        .reply()
        .ok()?;
    let win_id = prop.value32()?.next().filter(|&id| id != 0)?;

    let utf8_atom = conn
        .intern_atom(false, b"UTF8_STRING")
        .ok()?
        .reply()
        .ok()?
        .atom;
    let net_name = conn
        .intern_atom(false, b"_NET_WM_NAME")
        .ok()?
        .reply()
        .ok()?
        .atom;
    let title = conn
        .get_property(false, win_id, net_name, utf8_atom, 0, 256)
        .ok()
        .and_then(|c| c.reply().ok())
        .filter(|r| !r.value.is_empty())
        .or_else(|| {
            conn.get_property(false, win_id, AtomEnum::WM_NAME, AtomEnum::STRING, 0, 256)
                .ok()
                .and_then(|c| c.reply().ok())
        })
        .map(|r| String::from_utf8_lossy(&r.value).to_lowercase())
        .unwrap_or_default();

    let cls = conn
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
}

pub fn close_active_tab() {
    #[cfg(target_os = "linux")]
    {
        if std::env::var("WAYLAND_DISPLAY")
            .map(|v| !v.is_empty())
            .unwrap_or(false)
        {
            if std::process::Command::new("wtype")
                .args(["-M", "ctrl", "w", "-m", "ctrl"])
                .status()
                .map(|s| s.success())
                .unwrap_or(false)
            {
                return;
            }
            if std::env::var("HYPRLAND_INSTANCE_SIGNATURE").is_ok()
                && std::process::Command::new("hyprctl")
                    .args(["dispatch", "sendshortcut", "CTRL, W, activewindow"])
                    .status()
                    .map(|s| s.success())
                    .unwrap_or(false)
            {
                return;
            }
            if std::process::Command::new("ydotool")
                .args(["key", "29:1", "17:1", "17:0", "29:0"])
                .status()
                .map(|s| s.success())
                .unwrap_or(false)
            {
                return;
            }
        }
        if std::process::Command::new("xdotool")
            .args(["key", "--clearmodifiers", "ctrl+w"])
            .status()
            .map(|s| s.success())
            .unwrap_or(false)
        {
            return;
        }
        if let Ok((conn, _)) = x11rb::connect(None) {
            use x11rb::connection::Connection;
            use x11rb::protocol::xtest::ConnectionExt as XTestExt;
            let ctrl_kc = 37u8;
            let w_kc = 25u8;
            let _ = conn.xtest_fake_input(2, ctrl_kc, 0, x11rb::NONE, 0, 0, 0);
            let _ = conn.xtest_fake_input(2, w_kc, 0, x11rb::NONE, 0, 0, 0);
            let _ = conn.xtest_fake_input(3, w_kc, 0, x11rb::NONE, 0, 0, 0);
            let _ = conn.xtest_fake_input(3, ctrl_kc, 0, x11rb::NONE, 0, 0, 0);
            let _ = conn.flush();
        }
    }

    #[cfg(not(target_os = "linux"))]
    {
        use enigo::{Direction, Enigo, Key, Keyboard, Settings};
        if let Ok(mut enigo) = Enigo::new(&Settings::default()) {
            #[cfg(target_os = "macos")]
            let mod_key = Key::Meta;
            #[cfg(not(target_os = "macos"))]
            let mod_key = Key::Control;
            let _ = enigo.key(mod_key, Direction::Press);
            let _ = enigo.key(Key::Unicode('w'), Direction::Click);
            let _ = enigo.key(mod_key, Direction::Release);
        }
    }
}

fn should_trigger_guard_tick(
    style: &str,
    scroll_burst: u64,
    warned_elapsed_secs: Option<f32>,
    dwell_ticks: &mut u32,
) -> bool {
    let warn_ready = style == "warn" && warned_elapsed_secs.map(|s| s >= 3.0).unwrap_or(false);
    if warn_ready {
        return true;
    }
    if scroll_burst >= 4 {
        return true;
    }
    // Always allow active-tab dwell fallback when a distracting site remains focused:
    // laptop touchpads / idle reading don't emit REL_WHEEL, so relying solely on scroll bursts misses open distracting tabs.
    if warned_elapsed_secs.is_none() {
        *dwell_ticks = dwell_ticks.saturating_add(1);
        let needed = if style == "strict" { 2 } else { 4 };
        return *dwell_ticks >= needed;
    }
    false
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
        let mut warned_at: Option<std::time::Instant> = None;
        let mut dwell_ticks: u32 = 0;

        loop {
            std::thread::sleep(std::time::Duration::from_millis(700));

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
                dwell_ticks = 0;
                warned_at = None;
                continue;
            }
            if SWATTING.load(Ordering::Relaxed) {
                dwell_ticks = 0;
                continue;
            }

            let Some((app_id, title)) = active_browser_title() else {
                dwell_ticks = 0;
                warned_at = None;
                continue;
            };
            if !matches_distraction(&app_id, &title, &sites) {
                dwell_ticks = 0;
                warned_at = None;
                continue;
            }

            let elapsed = warned_at.map(|t| t.elapsed().as_secs_f32());
            if !should_trigger_guard_tick(&style, recent_scroll_burst(), elapsed, &mut dwell_ticks)
            {
                continue;
            }

            if style == "gentle" {
                dwell_ticks = 0;
                reset_scroll_burst();
                crate::eval_cat(&app, "window.PC && PC.swat('nono');");
                continue;
            }

            if style == "warn" {
                match warned_at {
                    None => {
                        warned_at = Some(std::time::Instant::now());
                        dwell_ticks = 0;
                        reset_scroll_burst();
                        crate::eval_cat(&app, "window.PC && PC.swat('nono');");
                        continue;
                    }
                    Some(t) if t.elapsed().as_secs_f32() < 3.0 => {
                        continue;
                    }
                    _ => {}
                }
            }

            dwell_ticks = 0;
            warned_at = None;
            reset_scroll_burst();
            trigger_swat(&app, &state, &coat);
        }
    });
}

fn trigger_swat(app: &AppHandle, state: &Arc<Mutex<AppState>>, coat: &str) {
    if SWATTING.swap(true, Ordering::Relaxed) {
        return;
    }

    let app_c = app.clone();
    let state_c = state.clone();
    let coat = coat.to_owned();
    let vars = coat_vars(&coat).to_string();
    std::thread::spawn(move || {
        if let Some(walk_win) = app_c.get_webview_window("walk") {
            #[cfg(not(target_os = "linux"))]
            {
                if let Ok(Some(mon)) = walk_win.primary_monitor() {
                    let sf = mon.scale_factor();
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

            let (target_x, target_y) = {
                #[cfg(target_os = "linux")]
                {
                    if let Some((bx, by, bw, _bh)) = crate::platform_linux::active_window_rect() {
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
            std::thread::sleep(std::time::Duration::from_millis(24));

            let walk_js = format!(
                "window.WALK && WALK.go({{ from: {{ x: {}, y: {} }}, target: {{ x: {}, y: {} }}, kit: {}, gentle: false, win: {{ x: {}, y: {} }} }});",
                from_x, from_y, target_x, target_y, kit_json, wx, wy
            );
            let _ = walk_win.eval(&walk_js);
            std::thread::sleep(std::time::Duration::from_millis(16));
            let _ = walk_win.show();
            #[cfg(not(target_os = "linux"))]
            let _ = walk_win.set_ignore_cursor_events(true);
        }

        // Safety fallback in case walk.html doesn't report 'done'
        std::thread::sleep(std::time::Duration::from_millis(4500));
        SWATTING.store(false, Ordering::Relaxed);
    });
}

#[cfg(test)]
mod tests {
    use super::{matches_distraction, should_trigger_guard_tick};

    #[test]
    fn guard_does_not_false_positive_x_on_firefox() {
        let sites = vec!["youtube.com".into(), "x.com".into(), "reddit.com".into()];
        assert!(!matches_distraction(
            "firefox",
            "Rust Documentation - Mozilla Firefox",
            &sites
        ));
        assert!(matches_distraction(
            "firefox",
            "Home / X - Mozilla Firefox",
            &sites
        ));
        assert!(matches_distraction(
            "brave-origin",
            "Funny Cats - YouTube - Brave",
            &sites
        ));
        assert!(!matches_distraction("kitty", "youtube.com - vim", &sites));
    }

    #[test]
    fn guard_triggers_on_dwell_without_wheel_burst() {
        let mut dwell = 0;
        for _ in 0..3 {
            assert!(!should_trigger_guard_tick("warn", 0, None, &mut dwell));
        }
        assert!(should_trigger_guard_tick("warn", 0, None, &mut dwell));
        assert!(!should_trigger_guard_tick("warn", 0, Some(1.5), &mut dwell));
        assert!(should_trigger_guard_tick("warn", 0, Some(3.1), &mut dwell));

        let mut strict_dwell = 0;
        assert!(!should_trigger_guard_tick(
            "strict",
            0,
            None,
            &mut strict_dwell
        ));
        assert!(should_trigger_guard_tick(
            "strict",
            0,
            None,
            &mut strict_dwell
        ));
    }
}
