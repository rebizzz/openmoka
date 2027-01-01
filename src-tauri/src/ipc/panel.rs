use serde::Deserialize;
use serde_json::Value;
use std::collections::HashMap;
use std::sync::{Arc, Mutex};
use tauri::AppHandle;

use crate::ipc::events::{CatCommand, PanelCommand, emit_cat, emit_panel};
use crate::state::{
    AppState, execute_menu_action, open_url, push_panel_render, sync_ambient_to_cat,
};

#[derive(Debug, Deserialize)]
#[serde(tag = "type", rename_all = "camelCase")]
pub enum PanelMessage {
    Ready,
    Path {
        path: Vec<usize>,
    },
    Set {
        key: String,
        value: Value,
    },
    Task {
        task: String,
    },
    TaskDone {
        done: bool,
    },
    Todo {
        todo: Value,
    },
    Ambient {
        ambient: String,
        level: u32,
    },
    AmbientMix {
        #[serde(rename = "ambientMix")]
        ambient_mix: HashMap<String, Value>,
    },
    GuardSites {
        #[serde(rename = "guardSites")]
        guard_sites: Vec<String>,
    },
    RefreshDoctor,
    Open {
        target: String,
    },
    Catnip,
    Onboarded,
}

const MAX_PATH_LEN: usize = 6;

pub fn handle_panel_message(app: &AppHandle, state: &Arc<Mutex<AppState>>, raw: Value) {
    let msg: PanelMessage = match serde_json::from_value(raw) {
        Ok(m) => m,
        Err(err) => {
            eprintln!("[ipc/panel] ignoring invalid panel_message: {err}");
            return;
        }
    };
    match msg {
        PanelMessage::Ready => {
            push_panel_render(app, state);
            let focus = state
                .lock()
                .unwrap_or_else(|e| e.into_inner())
                .pending_panel_focus
                .take();
            match focus.as_deref() {
                Some("task") => emit_panel(app, PanelCommand::FocusTask),
                Some("todo") => emit_panel(app, PanelCommand::FocusTodo),
                _ => {}
            }
        }
        PanelMessage::Path { path } => {
            if path.is_empty() || path.len() > MAX_PATH_LEN {
                eprintln!("[ipc/panel] rejected path length: {}", path.len());
                return;
            }
            let action = {
                let s = state.lock().unwrap_or_else(|e| e.into_inner());
                s.menu_actions
                    .iter()
                    .find(|(p, _)| *p == path)
                    .map(|(_, a)| a.clone())
            };
            match action {
                Some(act) => execute_menu_action(app, state, act),
                None => eprintln!("[ipc/panel] unknown menu path: {path:?}"),
            }
        }
        PanelMessage::Set { key, value } => {
            emit_cat(app, CatCommand::Set { key, value });
        }
        PanelMessage::Task { task } => {
            emit_cat(app, CatCommand::SetTask { task });
        }
        PanelMessage::TaskDone { done } => {
            emit_cat(app, CatCommand::AnswerTask { done });
        }
        PanelMessage::Todo { todo } => {
            emit_cat(app, CatCommand::Todo { todo });
        }
        PanelMessage::Ambient { ambient, level } => {
            let lv = level.min(100);
            {
                let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                if lv == 0 {
                    s.desktop.ambient_levels.remove(&ambient);
                } else {
                    s.desktop.ambient_levels.insert(ambient, lv);
                }
                s.save_store();
            }
            sync_ambient_to_cat(app, state);
            push_panel_render(app, state);
        }
        PanelMessage::AmbientMix { ambient_mix } => {
            {
                let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                s.desktop.ambient_levels.clear();
                for (key, value) in ambient_mix {
                    let lv = value.as_u64().unwrap_or(0).min(100) as u32;
                    if lv > 0 {
                        s.desktop.ambient_levels.insert(key, lv);
                    }
                }
                s.save_store();
            }
            sync_ambient_to_cat(app, state);
            push_panel_render(app, state);
        }
        PanelMessage::GuardSites { guard_sites } => {
            {
                let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                s.set_guard_sites(guard_sites);
                s.save_store();
            }
            push_panel_render(app, state);
        }
        PanelMessage::RefreshDoctor => {
            state
                .lock()
                .unwrap_or_else(|e| e.into_inner())
                .refresh_doctor();
            push_panel_render(app, state);
        }
        PanelMessage::Catnip => {
            emit_cat(app, CatCommand::Catnip);
        }
        PanelMessage::Onboarded => {
            {
                let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                s.desktop.onboarded = true;
                s.save_store();
            }
            push_panel_render(app, state);
        }
        PanelMessage::Open { target } => {
            let url = match target.as_str() {
                "feature" => "https://github.com/rebizzz/openmoka/issues/new?labels=enhancement",
                "bug" => "https://github.com/rebizzz/openmoka/issues/new?labels=bug",
                "help" => "https://github.com/rebizzz/openmoka#readme",
                "site" => "https://github.com/rebizzz/openmoka",
                "releases" => "https://github.com/rebizzz/openmoka/releases",
                "license" => "https://github.com/rebizzz/openmoka/blob/main/LICENSE",
                _ => {
                    eprintln!("[ipc/panel] unknown external link id: {target}");
                    return;
                }
            };
            open_url(url);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::PanelMessage;
    use serde_json::json;

    #[test]
    fn panel_message_contract_deserializes_frontend_payloads() {
        for payload in [
            json!({"type": "ready"}),
            json!({"type": "path", "path": [1, 2]}),
            json!({"type": "set", "key": "note", "value": "classic"}),
            json!({"type": "task", "task": "Write tests"}),
            json!({"type": "taskDone", "done": true}),
            json!({"type": "todo", "todo": {"op": "add", "t": "Item"}}),
            json!({"type": "ambient", "ambient": "fire", "level": 50}),
            json!({"type": "ambientMix", "ambientMix": {"fire": 40}}),
            json!({"type": "guardSites", "guardSites": ["youtube.com"]}),
            json!({"type": "refreshDoctor"}),
            json!({"type": "open", "target": "site"}),
            json!({"type": "catnip"}),
            json!({"type": "onboarded"}),
        ] {
            serde_json::from_value::<PanelMessage>(payload).expect("valid panel_message contract");
        }
        assert!(serde_json::from_value::<PanelMessage>(json!({"ready": true})).is_err());
        assert!(serde_json::from_value::<PanelMessage>(json!({"type": "unknown"})).is_err());
    }
}
