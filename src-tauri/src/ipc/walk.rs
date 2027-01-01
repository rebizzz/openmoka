use serde::Deserialize;
use serde_json::Value;
use std::sync::{Arc, Mutex};
use tauri::AppHandle;

use crate::ipc::events::{CatCommand, emit_cat};
use crate::state::AppState;

#[derive(Debug, Deserialize)]
#[serde(tag = "type", rename_all = "camelCase")]
pub enum WalkMessage {
    Left,
    Hit,
    Back,
    Done,
}

pub fn handle_walk_message(app: &AppHandle, state: &Arc<Mutex<AppState>>, raw: Value) {
    let parsed: WalkMessage = match serde_json::from_value(raw) {
        Ok(m) => m,
        Err(err) => {
            eprintln!("[ipc/walk] ignoring invalid walk_message: {err}");
            return;
        }
    };
    match parsed {
        WalkMessage::Left => emit_cat(
            app,
            CatCommand::Swat {
                stage: "leave".into(),
            },
        ),
        WalkMessage::Hit => {
            emit_cat(
                app,
                CatCommand::Swat {
                    stage: "hit".into(),
                },
            );
            let state_c = state.clone();
            if let Err(err) = std::thread::Builder::new()
                .name("openmoka-close-tab".into())
                .spawn(move || {
                    if let Err(err) = crate::guard::close_active_tab_verified(&state_c) {
                        eprintln!("[guard] tab close skipped/failed: {err}");
                    }
                })
            {
                eprintln!("[guard] failed spawning close-tab worker: {err}");
            }
        }
        WalkMessage::Back => emit_cat(
            app,
            CatCommand::Swat {
                stage: "back".into(),
            },
        ),
        WalkMessage::Done => {
            if crate::guard::finish_swat_from_walk(app) {
                emit_cat(
                    app,
                    CatCommand::Swat {
                        stage: "done".into(),
                    },
                );
            }
        }
    }
}
