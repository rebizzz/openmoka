use serde_json::Value;
use tauri::AppHandle;

use crate::app::SharedState;
use crate::ipc;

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
