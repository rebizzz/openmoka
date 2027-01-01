use std::sync::{Arc, Mutex};
#[cfg(target_os = "linux")]
use std::time::Duration;

use super::detect::active_browser_title;
use super::matching::matches_distraction;
use crate::state::AppState;
#[cfg(target_os = "linux")]
use crate::util::process::run_cmd_timeout;

#[cfg(target_os = "linux")]
const CMD_TIMEOUT: Duration = Duration::from_millis(350);

pub fn close_active_tab_verified(state: &Arc<Mutex<AppState>>) -> Result<(), String> {
    let (sites, allowed) = {
        let s = state.lock().unwrap_or_else(|e| e.into_inner());
        (
            s.desktop.guard_sites.clone(),
            s.live.mode == "focus"
                && s.live.running
                && s.desktop.guard_enabled
                && s.desktop.guard_style != "gentle",
        )
    };
    if !allowed {
        return Err("Focus session or guard no longer active".to_string());
    }
    let (app_id, title) =
        active_browser_title().ok_or_else(|| "No active browser window".to_string())?;
    if !matches_distraction(&app_id, &title, &sites) {
        return Err(format!(
            "Focus shifted away from distracting site before close ({app_id})"
        ));
    }
    #[cfg(target_os = "linux")]
    let prefer_x11 = std::env::var("WAYLAND_DISPLAY")
        .map(|v| !v.is_empty())
        .unwrap_or(false)
        && super::detect::x11_active_window_info()
            .map(|(_, x11_title)| x11_title == title)
            .unwrap_or(false);
    #[cfg(not(target_os = "linux"))]
    let prefer_x11 = false;
    let (current_app, current_title) = active_browser_title()
        .ok_or_else(|| "No active browser window before close".to_string())?;
    if current_app != app_id || !matches_distraction(&current_app, &current_title, &sites) {
        return Err(format!(
            "Focus shifted away from distracting site before close ({current_app})"
        ));
    }
    close_active_tab_with_hint(prefer_x11)
}

#[cfg(target_os = "linux")]
fn x11_keycodes_for_ctrl_w(conn: &x11rb::rust_connection::RustConnection) -> Option<(u8, u8)> {
    use x11rb::connection::Connection;
    use x11rb::protocol::xproto::ConnectionExt as XprotoExt;
    let min_kc = conn.setup().min_keycode;
    let max_kc = conn.setup().max_keycode;
    let count = max_kc.saturating_sub(min_kc).saturating_add(1);
    let reply = conn
        .get_keyboard_mapping(min_kc, count)
        .ok()?
        .reply()
        .ok()?;
    let stride = reply.keysyms_per_keycode as usize;
    if stride == 0 {
        return None;
    }
    let mut ctrl = None;
    let mut w = None;
    for (idx, chunk) in reply.keysyms.chunks(stride).enumerate() {
        let keycode = min_kc.saturating_add(idx as u8);
        if chunk.contains(&0xffe3) {
            ctrl = Some(keycode);
        }
        if chunk.contains(&0x0077) {
            w = Some(keycode);
        }
    }
    Some((ctrl?, w?))
}

#[cfg(target_os = "linux")]
fn x11_try_close_tab() -> Result<(), String> {
    use x11rb::connection::Connection;
    use x11rb::protocol::xtest::ConnectionExt as XTestExt;
    let (conn, _) = x11rb::connect(None).map_err(|e| format!("X11 connect failed: {e}"))?;
    conn.xtest_get_version(2, 2)
        .map_err(|e| format!("XTest query failed: {e}"))?
        .reply()
        .map_err(|e| format!("XTest unavailable: {e}"))?;
    let (ctrl_kc, w_kc) = x11_keycodes_for_ctrl_w(&conn)
        .ok_or_else(|| "XTest: could not resolve Ctrl+W keycodes".to_string())?;
    let mut ctrl_pressed = false;
    let result = (|| -> Result<(), String> {
        conn.xtest_fake_input(2, ctrl_kc, 0, x11rb::NONE, 0, 0, 0)
            .map_err(|e| format!("XTest ctrl press failed: {e}"))?
            .check()
            .map_err(|e| format!("XTest ctrl press rejected: {e}"))?;
        ctrl_pressed = true;
        conn.xtest_fake_input(2, w_kc, 0, x11rb::NONE, 0, 0, 0)
            .map_err(|e| format!("XTest w press failed: {e}"))?
            .check()
            .map_err(|e| format!("XTest w press rejected: {e}"))?;
        conn.xtest_fake_input(3, w_kc, 0, x11rb::NONE, 0, 0, 0)
            .map_err(|e| format!("XTest w release failed: {e}"))?
            .check()
            .map_err(|e| format!("XTest w release rejected: {e}"))?;
        conn.xtest_fake_input(3, ctrl_kc, 0, x11rb::NONE, 0, 0, 0)
            .map_err(|e| format!("XTest ctrl release failed: {e}"))?
            .check()
            .map_err(|e| format!("XTest ctrl release rejected: {e}"))?;
        ctrl_pressed = false;
        conn.flush()
            .map_err(|e| format!("XTest flush failed: {e}"))?;
        Ok(())
    })();
    if result.is_err() && ctrl_pressed {
        if let Ok(cookie) = conn.xtest_fake_input(3, ctrl_kc, 0, x11rb::NONE, 0, 0, 0) {
            let _ = cookie.check();
        }
        let _ = conn.flush();
    }
    result
}

#[cfg(target_os = "linux")]
fn allows_x11_close_backend(wayland: bool, prefer_x11: bool) -> bool {
    !wayland || prefer_x11
}

#[cfg(target_os = "linux")]
fn close_active_tab_with_hint(prefer_x11: bool) -> Result<(), String> {
    let wayland = std::env::var("WAYLAND_DISPLAY")
        .map(|v| !v.is_empty())
        .unwrap_or(false);
    let hyprland = std::env::var("HYPRLAND_INSTANCE_SIGNATURE").is_ok();
    let run_ok = |program: &str, args: &[&str]| {
        run_cmd_timeout(program, args, CMD_TIMEOUT)
            .map(|o| o.status.success())
            .unwrap_or(false)
    };
    let wtype = || run_ok("wtype", &["-M", "ctrl", "w", "-m", "ctrl"]);
    let xdotool = || run_ok("xdotool", &["key", "--clearmodifiers", "ctrl+w"]);
    let ydotool = || run_ok("ydotool", &["key", "29:1", "17:1", "17:0", "29:0"]);
    if wayland
        && hyprland
        && run_ok(
            "hyprctl",
            &["dispatch", "sendshortcut", "CTRL, W, activewindow"],
        )
    {
        return Ok(());
    }
    if wayland && !prefer_x11 {
        if wtype() {
            return Ok(());
        }
        if ydotool() {
            return Ok(());
        }
        return Err(
            "No Wayland close-tab backend succeeded (tried hyprctl/wtype/ydotool)".to_string(),
        );
    }
    let allow_x11 = allows_x11_close_backend(wayland, prefer_x11);
    if allow_x11 && xdotool() {
        return Ok(());
    }
    if wayland && prefer_x11 && wtype() {
        return Ok(());
    }
    if wayland && ydotool() {
        return Ok(());
    }
    if allow_x11 {
        x11_try_close_tab().map_err(|err| {
            format!(
                "No close-tab backend succeeded (tried wtype/hyprctl/ydotool/xdotool/XTest): {err}"
            )
        })
    } else {
        Err("No close-tab backend succeeded without X11 fallback".to_string())
    }
}

#[cfg(not(target_os = "linux"))]
fn close_active_tab_with_hint(_prefer_x11: bool) -> Result<(), String> {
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
    #[cfg(target_os = "windows")]
    let tab_key = Key::W;
    #[cfg(target_os = "macos")]
    let tab_key = Key::Unicode('w');
    let result = enigo
        .key(tab_key, Direction::Click)
        .map_err(|e| format!("Enigo w click failed: {e}"));
    let release = enigo
        .key(mod_key, Direction::Release)
        .map_err(|e| format!("Enigo modifier release failed: {e}"));
    result?;
    release?;
    Ok(())
}

#[cfg(all(test, target_os = "linux"))]
mod tests {
    use super::allows_x11_close_backend;

    #[test]
    fn wayland_without_x11_preference_never_uses_x11_close_backends() {
        assert!(!allows_x11_close_backend(true, false));
        assert!(allows_x11_close_backend(true, true));
        assert!(allows_x11_close_backend(false, false));
    }
}
