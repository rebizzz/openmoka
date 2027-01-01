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
        "onboarded": state.desktop.onboarded,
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
                if !p
                    .file_name()
                    .and_then(|n| n.to_str())
                    .map(|n| n.starts_with("event"))
                    .unwrap_or(false)
                {
                    continue;
                }
                if let Ok(dev) = evdev::Device::open(&p)
                    && dev.supported_events().contains(evdev::EventType::KEY)
                    && dev
                        .supported_keys()
                        .map(|keys| {
                            keys.contains(evdev::KeyCode::KEY_A)
                                || keys.contains(evdev::KeyCode::KEY_ENTER)
                                || keys.contains(evdev::KeyCode::KEY_SPACE)
                        })
                        .unwrap_or(false)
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
            && crate::platform::macos::is_input_monitoring_trusted()
    }
    #[cfg(target_os = "windows")]
    {
        true
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::state::config::DesktopConfig;
    use crate::state::{AppState, LiveCatState};
    use std::collections::HashMap;

    fn test_state() -> AppState {
        AppState {
            store: HashMap::new(),
            desktop: DesktopConfig::default(),
            live: LiveCatState::default(),
            menu_actions: Vec::new(),
            audio_tx: None,
            cat_hidden_by_fullscreen: false,
            is_dragging: false,
            is_through: false,
            walk_kit: None,
            accessibility_ok: true,
            pending_panel_focus: None,
            last_ambient: None,
            config_path: std::env::temp_dir().join("openmoka-stats-test.json"),
        }
    }

    #[test]
    fn stats_and_diary_parse_valid_data_and_default_invalid_data() {
        let mut state = test_state();
        state.store.insert(
            "pc-history".into(),
            r#"{"2026-12-30":{"count":3,"minutes":75}}"#.into(),
        );
        state.store.insert(
            "pc-log".into(),
            r#"[{"at":1,"d":"2026-12-30","h":9,"m":25,"t":"Write tests","ok":true}]"#.into(),
        );
        state.store.insert("pc-task".into(), "\"Finish PR\"".into());
        state.store.insert("pc-ask".into(), "1".into());
        state.store.insert(
            "pc-todos".into(),
            r#"[{"id":"a","t":"Review diff"}]"#.into(),
        );
        state
            .store
            .insert("pc-settings".into(), r#"{"focus":50,"sound":false}"#.into());
        state.desktop.guard_sites = vec!["youtube.com".into()];

        let stats = build_stats(&state);
        assert_eq!(stats["2026-12-30"]["count"], 3);
        assert_eq!(stats["2026-12-30"]["minutes"], 75);

        let diary = build_diary(&state);
        assert_eq!(diary["task"], "Finish PR");
        assert_eq!(diary["ask"], 1);
        assert_eq!(diary["todos"][0]["t"], "Review diff");
        assert_eq!(diary["settings"]["focus"], 50);
        assert_eq!(diary["guardSites"][0], "youtube.com");

        // Corrupt JSON in any store key must fall back safely instead of failing.
        state.store.insert("pc-history".into(), "{oops".into());
        state.store.insert("pc-log".into(), "not json".into());
        state.store.insert("pc-task".into(), "{".into());
        state.store.insert("pc-todos".into(), "[".into());
        let stats = build_stats(&state);
        assert_eq!(stats, json!({}));
        let diary = build_diary(&state);
        assert_eq!(diary["log"], json!([]));
        assert_eq!(diary["todos"], json!([]));
        assert_eq!(diary["task"], "");
    }
}
