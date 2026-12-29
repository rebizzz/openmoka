use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use tauri::{AppHandle, Manager};

use crate::input::{is_evdev_active, recent_scroll_burst, reset_scroll_burst};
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
        if std::env::var("XDG_CURRENT_DESKTOP")
            .map(|d| d.to_lowercase().contains("umbriel"))
            .unwrap_or(false)
        {
            if let Ok(out) = std::process::Command::new("umbriel")
                .arg("focused-window")
                .output()
            {
                let line = String::from_utf8_lossy(&out.stdout);
                let parts: Vec<&str> = line.split('\t').collect();
                if parts.len() >= 2 {
                    let app_id = parts[0].trim_start_matches('*').trim().to_lowercase();
                    let title = parts[1].trim().to_lowercase();
                    return Some((app_id, title));
                }
            }
        }
        if std::env::var("HYPRLAND_INSTANCE_SIGNATURE").is_ok() {
            if let Ok(out) = std::process::Command::new("hyprctl")
                .args(["activewindow", "-j"])
                .output()
            {
                if let Ok(v) = serde_json::from_slice::<serde_json::Value>(&out.stdout) {
                    let cls = v.get("class").and_then(|x| x.as_str()).unwrap_or("").to_lowercase();
                    let title = v.get("title").and_then(|x| x.as_str()).unwrap_or("").to_lowercase();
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
        use windows::Win32::UI::WindowsAndMessaging::{GetForegroundWindow, GetWindowTextW};
        unsafe {
            let hwnd = GetForegroundWindow();
            if hwnd.0.is_null() {
                return None;
            }
            let mut buf = [0u16; 512];
            let len = GetWindowTextW(hwnd, &mut buf);
            if len > 0 {
                let title = String::from_utf16_lossy(&buf[..len as usize]).to_lowercase();
                return Some((title.clone(), title));
            }
        }
        None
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
    if node.get("focused").and_then(|v| v.as_bool()).unwrap_or(false) {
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
        let name = node.get("name").and_then(|v| v.as_str()).unwrap_or("").to_string();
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
            && (title_l.contains(" / x")
                || title_l.contains("on x:")
                || title_l.starts_with("x "))
        {
            return true;
        }
    }
    false
}

pub fn close_active_tab() {
    #[cfg(target_os = "linux")]
    {
        if std::env::var("WAYLAND_DISPLAY")
            .map(|v| !v.is_empty())
            .unwrap_or(false)
            && std::process::Command::new("wtype")
                .args(["-M", "ctrl", "w", "-m", "ctrl"])
                .status()
                .map(|s| s.success())
                .unwrap_or(false)
        {
            return;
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

fn coat_vars(coat: &str) -> &'static str {
    match coat {
        "tuxedo" => "--c-leg:#141318;--c-paw:#F7F5F0;--c-sheen:rgba(255,255,255,.14)",
        "ginger" => "--c-leg:#E58A3A;--c-paw:#E58A3A;--c-sheen:rgba(255,236,210,.5)",
        "tabby" | "longhair" => "--c-leg:#8C939E;--c-paw:#8C939E;--c-sheen:rgba(255,255,255,.4)",
        "white" | "calico" => "--c-leg:#F6F3EE;--c-paw:#F6F3EE;--c-sheen:rgba(140,125,110,.3)",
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
                let s = state.lock().unwrap();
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
                        let mut s = state.lock().unwrap();
                        s.cat_hidden_by_fullscreen = fs;
                    }
                    crate::state::apply_cat_visibility(&app, &state, show_cat);
                }
            } else if prev_hidden {
                {
                    let mut s = state.lock().unwrap();
                    s.cat_hidden_by_fullscreen = false;
                }
                crate::state::apply_cat_visibility(&app, &state, show_cat);
            }

            let (running_focus, guard_on, style, sites, coat) = {
                let s = state.lock().unwrap();
                (
                    s.live.mode == "focus" && s.live.running,
                    s.desktop.guard_enabled,
                    s.desktop.guard_style.clone(),
                    s.desktop.guard_sites.clone(),
                    s.setting_str("coat", "black"),
                )
            };

            if !running_focus || !guard_on || SWATTING.load(Ordering::Relaxed) {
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

            let scrolling = recent_scroll_burst() >= 4;
            if !scrolling {
                // When native Wayland prevents /dev/input scroll tracking, fall back to active-tab dwell.
                let wayland_no_evdev = !is_evdev_active()
                    && std::env::var("WAYLAND_DISPLAY")
                        .map(|v| !v.is_empty())
                        .unwrap_or(false);
                if !wayland_no_evdev {
                    dwell_ticks = 0;
                    warned_at = None;
                    continue;
                }
                dwell_ticks = dwell_ticks.saturating_add(1);
                let needed = if style == "strict" { 3 } else { 6 };
                if dwell_ticks < needed {
                    continue;
                }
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
    let vars = coat_vars(coat).to_string();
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
            let _ = walk_win.show();
            #[cfg(not(target_os = "linux"))]
            let _ = walk_win.set_ignore_cursor_events(true);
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

            let target_x = (wx - 380).max(160);
            let target_y = 64;
            let from_x = wx + ww / 2;
            let from_y = wy + wh / 2;
            let dx = target_x - from_x;
            let dy = target_y - from_y;

            crate::eval_cat(&app_c, &format!("window.PC && PC.swatAim({}, {});", dx, dy));
            let walk_js = format!(
                "window.WALK && WALK.go({{ from: {{ x: {}, y: {} }}, target: {{ x: {}, y: {} }}, kit: {{ vars: {:?} }}, gentle: false, win: {{ x: {}, y: {} }} }});",
                from_x, from_y, target_x, target_y, vars, wx, wy
            );
            let _ = walk_win.eval(&walk_js);
        }

        // Safety fallback in case walk.html doesn't report 'done'
        std::thread::sleep(std::time::Duration::from_millis(4500));
        SWATTING.store(false, Ordering::Relaxed);
    });
}

#[cfg(test)]
mod tests {
    use super::matches_distraction;

    #[test]
    fn guard_does_not_false_positive_x_on_firefox() {
        let sites = vec!["youtube.com".into(), "x.com".into(), "reddit.com".into()];
        assert!(!matches_distraction("firefox", "Rust Documentation - Mozilla Firefox", &sites));
        assert!(matches_distraction("firefox", "Home / X - Mozilla Firefox", &sites));
        assert!(matches_distraction("brave-origin", "Funny Cats - YouTube - Brave", &sites));
        assert!(!matches_distraction("kitty", "youtube.com - vim", &sites));
    }
}
