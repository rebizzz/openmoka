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
        #[cfg(target_os = "windows")]
        let tab_key = Key::W;
        #[cfg(target_os = "macos")]
        let tab_key = Key::Unicode('w');
        enigo
            .key(tab_key, Direction::Click)
            .map_err(|e| format!("Enigo w click failed: {e}"))?;
        enigo
            .key(mod_key, Direction::Release)
            .map_err(|e| format!("Enigo modifier release failed: {e}"))?;
        Ok(())
    }
}
