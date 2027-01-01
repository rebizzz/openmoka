use serde_json::{Value, json};
use std::sync::{Arc, Mutex};
use tauri::{AppHandle, Manager};

use super::AppState;
#[cfg(not(target_os = "linux"))]
use super::config::cat_window_dims;
use crate::ipc::events::{CatCommand, PanelCommand, emit_cat, emit_panel};

fn should_emit_ambient(last: &mut Option<(String, bool)>, levels_json: &str, play: bool) -> bool {
    if let Some((last_levels, last_play)) = last
        && last_levels == levels_json
        && *last_play == play
    {
        return false;
    }
    *last = Some((levels_json.to_string(), play));
    true
}

pub fn sync_ambient_to_cat(app: &AppHandle, state: &Arc<Mutex<AppState>>) {
    let (levels_json, play, changed) = {
        let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
        let mut map = serde_json::Map::new();
        for (k, v) in &s.desktop.ambient_levels {
            map.insert(k.clone(), json!((*v as f64) / 100.0));
        }
        let play = if s.desktop.ambient_focus_only {
            s.live.mode == "focus" && s.live.running
        } else {
            true
        };
        let levels_json = Value::Object(map).to_string();
        let changed = should_emit_ambient(&mut s.last_ambient, &levels_json, play);
        (levels_json, play, changed)
    };
    if !changed {
        return;
    }
    let levels: Value = serde_json::from_str(&levels_json).unwrap_or_else(|_| json!({}));
    emit_cat(app, CatCommand::Ambient { levels, play });
}

pub fn push_panel_render(app: &AppHandle, state: &Arc<Mutex<AppState>>) {
    let Some(win) = app.get_webview_window("panel") else {
        return;
    };
    if !win.is_visible().unwrap_or(true) {
        return;
    }
    let (model, stats, about, diary) = {
        let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
        (
            s.build_panel_model(),
            s.build_stats(),
            s.build_about(),
            s.build_diary(),
        )
    };
    emit_panel(
        app,
        PanelCommand::Render {
            model,
            stats,
            about,
            diary,
        },
    );
}

pub fn apply_cat_size(app: &AppHandle, state: &Arc<Mutex<AppState>>, sz: &str) {
    if let Some(win) = app.get_webview_window("cat") {
        #[cfg(target_os = "linux")]
        {
            let _ = sz;
            crate::platform::linux::resize_cat_window(&win, state);
        }
        #[cfg(not(target_os = "linux"))]
        {
            let (w, h) = cat_window_dims(sz);
            let _ = win.set_size(tauri::LogicalSize::new(w, h));
            crate::platform::move_cat_corner(&win, state);
        }
    }
}

pub fn apply_cat_visibility(app: &AppHandle, state: &Arc<Mutex<AppState>>) {
    let show = {
        let s = state.lock().unwrap_or_else(|e| e.into_inner());
        s.desktop.show_cat && !s.cat_hidden_by_fullscreen
    };
    if let Some(win) = app.get_webview_window("cat") {
        crate::platform::set_cat_visible(&win, show);
    }
}

fn is_allowed_external_url(url: &str) -> bool {
    const PREFIX: &str = "https://github.com/rebizzz/openmoka";
    let Some(rest) = url.strip_prefix(PREFIX) else {
        return false;
    };
    if !(rest.is_empty() || rest.starts_with('/') || rest.starts_with('?') || rest.starts_with('#'))
    {
        return false;
    }
    if url.bytes().any(|b| {
        b.is_ascii_control() || b == b' ' || b == b'\\' || b == b'@' || b == b'"' || b == b'\''
    }) {
        return false;
    }
    !rest
        .split(['/', '?', '#'])
        .any(|segment| segment == "." || segment == "..")
}

#[cfg(any(target_os = "linux", target_os = "macos"))]
fn spawn_and_reap(mut cmd: std::process::Command, label: &str) {
    match cmd.spawn() {
        Ok(mut child) => {
            std::thread::spawn(move || {
                let _ = child.wait();
            });
        }
        Err(err) => eprintln!("[open_url] {label} failed: {err}"),
    }
}

pub fn open_url(url: &str) {
    if !is_allowed_external_url(url) {
        eprintln!("[open_url] blocked non-allowlisted URL: {url}");
        return;
    }
    #[cfg(target_os = "linux")]
    {
        let mut cmd = std::process::Command::new("xdg-open");
        cmd.arg(url);
        spawn_and_reap(cmd, "xdg-open");
    }
    #[cfg(target_os = "windows")]
    if let Err(err) = crate::platform::windows::open_external_url(url) {
        eprintln!("[open_url] {err}");
    }
    #[cfg(target_os = "macos")]
    {
        let mut cmd = std::process::Command::new("open");
        cmd.arg(url);
        spawn_and_reap(cmd, "open");
    }
}

#[cfg(test)]
mod tests {
    use super::should_emit_ambient;

    #[test]
    fn ambient_cache_only_emits_when_levels_or_play_change() {
        let mut last = None;
        assert!(should_emit_ambient(&mut last, "{}", true));
        assert!(!should_emit_ambient(&mut last, "{}", true));
        assert!(should_emit_ambient(&mut last, "{}", false));
        assert!(should_emit_ambient(&mut last, "{\"rain\":0.5}", false));
        assert!(!should_emit_ambient(&mut last, "{\"rain\":0.5}", false));
    }
}
