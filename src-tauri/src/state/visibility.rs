use serde_json::{Value, json};
use std::sync::{Arc, Mutex};
use tauri::{AppHandle, Manager};

use super::AppState;
#[cfg(not(target_os = "linux"))]
use super::config::cat_window_dims;
use crate::ipc::events::{CatCommand, PanelCommand, emit_cat, emit_panel};

pub fn sync_ambient_to_cat(app: &AppHandle, state: &Arc<Mutex<AppState>>) {
    let (levels_json, play) = {
        let s = state.lock().unwrap_or_else(|e| e.into_inner());
        let mut map = serde_json::Map::new();
        for (k, v) in &s.desktop.ambient_levels {
            map.insert(k.clone(), json!((*v as f64) / 100.0));
        }
        let play = if s.desktop.ambient_focus_only {
            s.live.mode == "focus" && s.live.running
        } else {
            true
        };
        (Value::Object(map).to_string(), play)
    };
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

pub fn apply_cat_visibility(app: &AppHandle, state: &Arc<Mutex<AppState>>, show: bool) {
    let hidden_fs = state
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .cat_hidden_by_fullscreen;
    if let Some(win) = app.get_webview_window("cat") {
        if show && !hidden_fs {
            if let Err(err) = win.show() {
                eprintln!("[visibility] failed showing cat window: {err}");
            }
        } else if let Err(err) = win.hide() {
            eprintln!("[visibility] failed hiding cat window: {err}");
        }
    }
}

fn is_allowed_external_url(url: &str) -> bool {
    url.starts_with("https://github.com/rebizzz/openmoka")
        && !url.bytes().any(|b| b.is_ascii_control() || b == b' ')
}

pub fn open_url(url: &str) {
    if !is_allowed_external_url(url) {
        eprintln!("[open_url] blocked non-allowlisted URL: {url}");
        return;
    }
    #[cfg(target_os = "linux")]
    if let Err(err) = std::process::Command::new("xdg-open").arg(url).spawn() {
        eprintln!("[open_url] xdg-open failed: {err}");
    }
    #[cfg(target_os = "windows")]
    if let Err(err) = crate::platform::windows::open_external_url(url) {
        eprintln!("[open_url] {err}");
    }
    #[cfg(target_os = "macos")]
    if let Err(err) = std::process::Command::new("open").arg(url).spawn() {
        eprintln!("[open_url] open failed: {err}");
    }
}
