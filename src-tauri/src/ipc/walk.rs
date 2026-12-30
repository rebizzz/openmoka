use serde::Deserialize;
use serde_json::Value;
use std::sync::{Arc, Mutex};
use tauri::{AppHandle, Manager};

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
        WalkMessage::Left => crate::app::eval_cat(app, "window.PC && PC.swat('leave');"),
        WalkMessage::Hit => {
            crate::app::eval_cat(app, "window.PC && PC.swat('hit');");
            if let Err(err) = crate::guard::close_active_tab_verified(state) {
                eprintln!("[guard] tab close skipped/failed: {err}");
            }
        }
        WalkMessage::Back => crate::app::eval_cat(app, "window.PC && PC.swat('back');"),
        WalkMessage::Done => {
            crate::app::eval_cat(app, "window.PC && PC.swat('done');");
            crate::guard::finish_swat();
            if let Some(win) = app.get_webview_window("walk") {
                let _ = win.hide();
            }
        }
    }
}
