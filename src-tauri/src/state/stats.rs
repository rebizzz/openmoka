use serde_json::{Value, json};
#[cfg(target_os = "linux")]
use std::fs;

use super::AppState;

pub fn build_stats(state: &AppState) -> Value {
    state
        .store
        .get("pc-history")
        .and_then(|s| serde_json::from_str(s).ok())
        .unwrap_or_else(|| json!({}))
}

pub fn build_diary(state: &AppState) -> Value {
    let log: Value = state
        .store
        .get("pc-log")
        .and_then(|s| serde_json::from_str(s).ok())
        .unwrap_or_else(|| json!([]));
    let task: String = state
        .store
        .get("pc-task")
        .and_then(|s| serde_json::from_str(s).ok())
        .unwrap_or_default();
    let ask: Value = state
        .store
        .get("pc-ask")
        .and_then(|s| serde_json::from_str(s).ok())
        .unwrap_or(Value::Null);
    let todos: Value = state
        .store
        .get("pc-todos")
        .and_then(|s| serde_json::from_str(s).ok())
        .unwrap_or_else(|| json!([]));
    let settings = state.pc_settings();
    json!({
        "log": log,
        "task": task,
        "ask": ask,
        "todos": todos,
        "settings": settings,
        "guardSites": state.desktop.guard_sites
    })
}

pub fn build_about(state: &AppState) -> Value {
    let placement = {
        #[cfg(target_os = "linux")]
        {
            match crate::platform::linux::placement_capability() {
                crate::platform::linux::PlacementCapability::LayerShell => {
                    "Wayland (wlr-layer-shell)"
                }
                crate::platform::linux::PlacementCapability::LimitedWayland => {
                    "Wayland (limited: no layer-shell)"
                }
                crate::platform::linux::PlacementCapability::X11 => "X11",
            }
        }
        #[cfg(not(target_os = "linux"))]
        {
            "Native desktop overlay"
        }
    };
    let guard_backend = {
        #[cfg(target_os = "linux")]
        {
            match crate::platform::linux::wayland_drag::toplevel_support() {
                crate::platform::linux::wayland_drag::ToplevelSupport::Active { .. }
                | crate::platform::linux::wayland_drag::ToplevelSupport::ManagerReady => {
                    "wlr-foreign-toplevel"
                }
                crate::platform::linux::wayland_drag::ToplevelSupport::Unsupported => {
                    "Compositor CLI / X11 fallback"
                }
            }
        }
        #[cfg(target_os = "windows")]
        {
            "Win32 GetForegroundWindow"
        }
        #[cfg(target_os = "macos")]
        {
            "AppleScript / System Events"
        }
    };
    json!({
        "version": env!("CARGO_PKG_VERSION"),
        "build": "oss",
        "platform": std::env::consts::OS,
        "doctor": {
            "placement": placement,
            "inputOk": state.accessibility_ok,
            "guard": guard_backend,
            "audioOk": crate::audio::is_audio_available(),
            "configPath": state.config_path.to_string_lossy()
        }
    })
}

pub fn check_input_access() -> bool {
    #[cfg(target_os = "linux")]
    {
        if let Ok(entries) = fs::read_dir("/dev/input") {
            for entry in entries.flatten() {
                let p = entry.path();
                if p.file_name()
                    .and_then(|n| n.to_str())
                    .map(|n| n.starts_with("event"))
                    .unwrap_or(false)
                    && fs::OpenOptions::new().read(true).open(&p).is_ok()
                {
                    return true;
                }
            }
        }
        let wayland = std::env::var("WAYLAND_DISPLAY")
            .map(|d| !d.is_empty())
            .unwrap_or(false);
        !wayland
            && std::env::var("DISPLAY")
                .map(|d| !d.is_empty())
                .unwrap_or(false)
    }
    #[cfg(target_os = "macos")]
    {
        crate::platform::macos::is_accessibility_trusted()
    }
    #[cfg(target_os = "windows")]
    {
        true
    }
}
