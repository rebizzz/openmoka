use serde::Deserialize;
use serde_json::Value;
use std::sync::{Arc, Mutex};
use tauri::{AppHandle, Manager};

use crate::audio::AudioCmd;
use crate::state::store::prepare_store_value;
use crate::state::{
    AppState, LiveCatState, apply_cat_size, push_panel_render, sync_ambient_to_cat,
};

#[derive(Debug, Deserialize)]
#[serde(tag = "type", rename_all = "camelCase")]
pub enum PcMessage {
    Log {
        #[serde(default)]
        level: Option<String>,
        #[serde(default)]
        msg: Option<Value>,
    },
    State {
        #[serde(default = "default_time")]
        time: String,
        #[serde(default = "default_mode")]
        mode: String,
        #[serde(default)]
        running: bool,
        #[serde(default = "default_true")]
        fresh: bool,
        #[serde(default = "default_total")]
        total: u32,
    },
    Save {
        key: String,
        value: String,
    },
    KeyboardSound,
    OpenPanel {
        #[serde(default)]
        focus: Option<String>,
    },
    Through {
        #[serde(default)]
        on: bool,
    },
    Drag {
        #[serde(default)]
        on: bool,
    },
    DragDelta {
        #[serde(default)]
        dx: i32,
        #[serde(default)]
        dy: i32,
    },
    Expand,
    Compact,
    WalkKit {
        kit: Value,
    },
    Typing {
        #[serde(default)]
        on: bool,
    },
    PointerLocal {
        #[serde(default)]
        x: f64,
        #[serde(default)]
        y: f64,
        #[serde(default)]
        over: bool,
    },
}

fn default_time() -> String {
    "25:00".into()
}
fn default_mode() -> String {
    "focus".into()
}
fn default_true() -> bool {
    true
}
fn default_total() -> u32 {
    25 * 60
}

pub fn handle_pc_message(app: &AppHandle, state: &Arc<Mutex<AppState>>, raw: Value) {
    let parsed: PcMessage = match serde_json::from_value(raw) {
        Ok(m) => m,
        Err(err) => {
            eprintln!("[ipc/pc] ignoring invalid pc_message: {err}");
            return;
        }
    };

    match parsed {
        PcMessage::Log { level, msg } => {
            eprintln!(
                "[js-log:{}] {}",
                level.as_deref().unwrap_or("info"),
                msg.unwrap_or(Value::Null)
            );
        }
        PcMessage::State {
            time,
            mode,
            running,
            fresh,
            total,
        } => {
            {
                let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                s.live = LiveCatState {
                    time,
                    mode,
                    running,
                    fresh,
                    total,
                };
            }
            sync_ambient_to_cat(app, state);
            push_panel_render(app, state);
            crate::tray::update_tray_title(app, state);
        }
        PcMessage::Save { key, value } => {
            let value = match prepare_store_value(&key, value) {
                Ok(v) => v,
                Err(err) => {
                    eprintln!("[store] rejected invalid save for {key}: {err}");
                    return;
                }
            };
            let size_changed = {
                let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                let prev_size = if key == "pc-settings" {
                    Some(s.setting_str("size", "medium"))
                } else {
                    None
                };
                s.store.insert(key.clone(), value);
                s.save_store();
                if let Some(old_sz) = prev_size {
                    let new_sz = s.setting_str("size", "medium");
                    if new_sz != old_sz { Some(new_sz) } else { None }
                } else {
                    None
                }
            };
            if let Some(new_sz) = size_changed {
                apply_cat_size(app, state, &new_sz);
            }
            if matches!(
                key.as_str(),
                "pc-history" | "pc-log" | "pc-task" | "pc-ask" | "pc-todos" | "pc-settings"
            ) {
                push_panel_render(app, state);
            }
        }
        PcMessage::KeyboardSound => {
            let (tx, preset, custom) = {
                let s = state.lock().unwrap_or_else(|e| e.into_inner());
                (
                    s.audio_tx.clone(),
                    s.desktop.kb_sound.clone(),
                    s.desktop.custom_sound_path.clone(),
                )
            };
            if let Some(tx) = tx {
                let _ = tx.send(AudioCmd::PlayKey { preset, custom });
            }
        }
        PcMessage::OpenPanel { focus } => {
            crate::app::open_panel(app, state, focus.as_deref());
        }
        PcMessage::Through { on } => {
            {
                let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                if s.is_through == on {
                    return;
                }
                s.is_through = on;
            }
            if let Some(win) = app.get_webview_window("cat") {
                #[cfg(target_os = "linux")]
                crate::platform::linux::set_through(&win, on);
                #[cfg(not(target_os = "linux"))]
                let _ = win.set_ignore_cursor_events(on);
            }
        }
        PcMessage::Drag { on } => {
            let was = {
                let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                let was = s.is_dragging;
                s.is_dragging = on;
                was
            };
            if let Some(win) = app.get_webview_window("cat") {
                if on {
                    #[cfg(target_os = "linux")]
                    crate::platform::linux::start_drag(&win, state);
                    #[cfg(not(target_os = "linux"))]
                    let _ = win.start_dragging();
                } else {
                    #[cfg(target_os = "linux")]
                    crate::platform::linux::stop_drag(&win);
                    if was {
                        crate::platform::persist_cat_position(&win, state);
                    }
                }
            }
            if was && !on {
                state.lock().unwrap_or_else(|e| e.into_inner()).save_store();
            }
        }
        PcMessage::DragDelta { dx, dy } => {
            if let Some(win) = app.get_webview_window("cat") {
                #[cfg(target_os = "linux")]
                crate::platform::linux::drag_delta(&win, state, dx, dy);
                #[cfg(not(target_os = "linux"))]
                let _ = (win, dx, dy);
            }
        }
        PcMessage::Expand => {
            if let Some(win) = app.get_webview_window("cat") {
                crate::platform::expand_cat_overlay(&win);
            }
        }
        PcMessage::Compact => {
            if let Some(win) = app.get_webview_window("cat") {
                crate::platform::compact_cat_overlay(&win, state);
            }
        }
        PcMessage::WalkKit { kit } => {
            state.lock().unwrap_or_else(|e| e.into_inner()).walk_kit = Some(kit);
        }
        PcMessage::Typing { on } => {
            if let Some(win) = app.get_webview_window("cat") {
                crate::platform::set_typing_focus(&win, on);
            }
        }
        PcMessage::PointerLocal { x, y, over } => {
            #[cfg(target_os = "linux")]
            crate::input::update_local_pointer(app, state, x, y, over);
            #[cfg(not(target_os = "linux"))]
            let _ = (x, y, over);
        }
    }
}
