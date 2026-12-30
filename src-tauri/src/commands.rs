use serde_json::{Value, json};
use tauri::AppHandle;

use crate::app::SharedState;
use crate::ipc;

/// Returns the persisted key-value store so the webviews never need script injection.
#[tauri::command]
pub fn bootstrap(state: tauri::State<'_, SharedState>) -> Value {
    let s = state.0.lock().unwrap_or_else(|e| e.into_inner());
    json!({ "store": s.store })
}

#[tauri::command]
pub fn pc_message(app: AppHandle, state: tauri::State<'_, SharedState>, msg: Value) {
    ipc::handle_pc_message(&app, &state.0, msg);
}

#[tauri::command]
pub fn panel_message(app: AppHandle, state: tauri::State<'_, SharedState>, msg: Value) {
    ipc::handle_panel_message(&app, &state.0, msg);
}

#[tauri::command]
pub fn walk_message(app: AppHandle, state: tauri::State<'_, SharedState>, msg: Value) {
    ipc::handle_walk_message(&app, &state.0, msg);
}
