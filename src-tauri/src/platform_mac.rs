use std::fs;
use std::path::PathBuf;
use std::sync::{Arc, Mutex};
use tauri::{LogicalPosition, LogicalSize, WebviewWindow};

use crate::state::cat_window_dims;
use crate::AppState;

pub fn setup_cat_window(win: &WebviewWindow, state: &Arc<Mutex<AppState>>) {
    move_cat_corner(win, state);
}

pub fn move_cat_corner(win: &WebviewWindow, state: &Arc<Mutex<AppState>>) {
    let size_name = state
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .setting_str("size", "medium");
    let (cw, ch) = cat_window_dims(&size_name);
    let _ = win.set_size(LogicalSize::new(cw, ch));
    if let Ok(Some(mon)) = win.primary_monitor() {
        let sf = mon.scale_factor();
        let sw = mon.size().width as f64 / sf;
        let sh = mon.size().height as f64 / sf;
        let sx = mon.position().x as f64 / sf;
        let sy = mon.position().y as f64 / sf;
        let _ = win.set_position(LogicalPosition::new(
            sx + sw - cw - 24.0,
            sy + sh - ch - 24.0,
        ));
    }
}

pub fn cat_screen_rect(win: &WebviewWindow) -> (i32, i32, i32, i32) {
    let sf = win
        .primary_monitor()
        .ok()
        .flatten()
        .map(|m| m.scale_factor())
        .unwrap_or(1.0);
    if let (Ok(pos), Ok(sz)) = (win.outer_position(), win.outer_size()) {
        return (
            (pos.x as f64 / sf).round() as i32,
            (pos.y as f64 / sf).round() as i32,
            (sz.width as f64 / sf).round() as i32,
            (sz.height as f64 / sf).round() as i32,
        );
    }
    (1100, 500, 240, 236)
}

pub fn is_active_window_fullscreen() -> bool {
    false
}

fn escape_xml(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    for ch in s.chars() {
        match ch {
            '&' => out.push_str("&amp;"),
            '<' => out.push_str("&lt;"),
            '>' => out.push_str("&gt;"),
            '"' => out.push_str("&quot;"),
            '\'' => out.push_str("&apos;"),
            _ => out.push(ch),
        }
    }
    out
}

pub fn format_launch_agent_plist(exe: &str) -> Result<String, String> {
    if exe.is_empty() || exe.bytes().any(|b| b == 0 || b == b'\n' || b == b'\r') {
        return Err("Executable path contains invalid control characters".into());
    }
    let escaped = escape_xml(exe);
    Ok(format!(
        "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<!DOCTYPE plist PUBLIC \"-//Apple//DTD PLIST 1.0//EN\" \"http://www.apple.com/DTDs/PropertyList-1.0.dtd\">\n<plist version=\"1.0\">\n<dict>\n  <key>Label</key><string>org.openmoka.app</string>\n  <key>ProgramArguments</key><array><string>{escaped}</string></array>\n  <key>RunAtLoad</key><true/>\n</dict>\n</plist>\n"
    ))
}

fn current_uid_domain() -> Option<String> {
    let out = std::process::Command::new("id").arg("-u").output().ok()?;
    if !out.status.success() {
        return None;
    }
    let uid = String::from_utf8_lossy(&out.stdout).trim().to_string();
    if uid.is_empty() {
        None
    } else {
        Some(format!("gui/{uid}"))
    }
}

pub fn set_autostart(enable: bool) -> Result<(), String> {
    let home =
        dirs::home_dir().ok_or_else(|| "Unable to determine user home directory".to_string())?;
    let dir = home.join("Library/LaunchAgents");
    let plist = dir.join("org.openmoka.app.plist");
    if enable {
        fs::create_dir_all(&dir).map_err(|e| format!("Failed creating LaunchAgents dir: {e}"))?;
        let exe = std::env::current_exe()
            .map_err(|e| format!("Failed resolving executable path: {e}"))?;
        let body = format_launch_agent_plist(&exe.to_string_lossy())?;
        let tmp = dir.join(format!(
            ".org.openmoka.app.plist.tmp.{}",
            std::process::id()
        ));
        {
            use std::io::Write;
            let mut f = fs::File::create(&tmp)
                .map_err(|e| format!("Failed creating temp LaunchAgent plist: {e}"))?;
            f.write_all(body.as_bytes())
                .and_then(|_| f.sync_all())
                .map_err(|e| format!("Failed writing LaunchAgent plist: {e}"))?;
        }
        fs::rename(&tmp, &plist).map_err(|e| {
            let _ = fs::remove_file(&tmp);
            format!("Failed installing LaunchAgent plist: {e}")
        })?;
        if let Some(domain) = current_uid_domain() {
            let _ = std::process::Command::new("launchctl")
                .args(["bootout", &domain])
                .arg(&plist)
                .output();
            let out = std::process::Command::new("launchctl")
                .args(["bootstrap", &domain])
                .arg(&plist)
                .output()
                .map_err(|e| format!("Failed invoking launchctl bootstrap: {e}"))?;
            if !out.status.success() {
                eprintln!(
                    "[autostart] launchctl bootstrap returned {}: {}",
                    out.status,
                    String::from_utf8_lossy(&out.stderr).trim()
                );
            }
        }
        Ok(())
    } else {
        if let Some(domain) = current_uid_domain() {
            let _ = std::process::Command::new("launchctl")
                .args(["bootout", &domain])
                .arg(&plist)
                .output();
        }
        match fs::remove_file(&plist) {
            Ok(()) => Ok(()),
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(()),
            Err(e) => Err(format!("Failed removing LaunchAgent plist: {e}")),
        }
    }
}

#[cfg(test)]
mod autostart_tests {
    use super::*;

    #[test]
    fn plist_escapes_xml_special_chars() {
        let body = format_launch_agent_plist("/Apps/Moka & Cats/<v1>/openmoka").unwrap();
        assert!(body.contains("/Apps/Moka &amp; Cats/&lt;v1&gt;/openmoka"));
    }

    #[test]
    fn plist_rejects_control_chars() {
        assert!(format_launch_agent_plist("/Apps/openmoka\n<evil/>").is_err());
    }
}
