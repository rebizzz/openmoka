use serde::Serialize;
use serde_json::Value;
use tauri::{AppHandle, Emitter};

/// Typed commands sent from Rust to the cat webview. The frontend dispatches these
/// directly instead of evaluating generated JavaScript strings.
#[derive(Debug, Clone, Serialize)]
#[serde(tag = "type", rename_all = "camelCase")]
pub enum CatCommand {
    ToggleTimer,
    ResetTimer,
    SkipTimer,
    SetMode { mode: String },
    QuickAdd,
    Done,
    Set { key: String, value: Value },
    Coat { coat: String },
    Accessory { slot: String, value: String },
    Preset { focus: u32, short: u32, long: u32 },
    SetTask { task: String },
    AnswerTask { done: bool },
    Todo { todo: Value },
    Swat { stage: String },
    SwatAim { dx: f64, dy: f64 },
    Ambient { levels: Value, play: bool },
    Catnip,
}

/// High-frequency input feedback batched into one event per frame.
#[derive(Debug, Clone, Serialize)]
#[serde(tag = "type", rename_all = "camelCase")]
pub enum CatInput {
    Key {
        code: String,
    },
    Click {
        btn: u8,
    },
    Scroll {
        dir: i32,
    },
    Look {
        x: f64,
        y: f64,
        inside: bool,
        nx: f64,
        ny: f64,
    },
}

#[derive(Debug, Clone, Serialize)]
#[serde(tag = "type", rename_all = "camelCase")]
pub enum PanelCommand {
    Render {
        model: Value,
        stats: Value,
        about: Value,
        diary: Value,
    },
    FocusTask,
    FocusTodo,
    OpenSitesEditor,
    ShowPermHelp {
        kind: String,
    },
}

#[derive(Debug, Clone, Serialize)]
pub struct WalkPoint {
    pub x: f64,
    pub y: f64,
}

#[derive(Debug, Clone, Serialize)]
#[serde(tag = "type", rename_all = "camelCase")]
pub enum WalkCommand {
    Go {
        from: WalkPoint,
        target: WalkPoint,
        kit: Value,
        gentle: bool,
        #[serde(default)]
        fast: bool,
        win: WalkPoint,
    },
    Cancel,
}

pub fn emit_cat(app: &AppHandle, command: CatCommand) {
    if let Err(err) = app.emit_to("cat", "cat-command", command) {
        eprintln!("[events/cat] emit failed: {err}");
    }
}

pub fn emit_cat_input(app: &AppHandle, batch: Vec<CatInput>) {
    if batch.is_empty() {
        return;
    }
    if let Err(err) = app.emit_to("cat", "cat-input", batch) {
        eprintln!("[events/cat-input] emit failed: {err}");
    }
}

pub fn emit_panel(app: &AppHandle, command: PanelCommand) {
    if let Err(err) = app.emit_to("panel", "panel-command", command) {
        eprintln!("[events/panel] emit failed: {err}");
    }
}

pub fn emit_walk(app: &AppHandle, command: WalkCommand) {
    if let Err(err) = app.emit_to("walk", "walk-command", command) {
        eprintln!("[events/walk] emit failed: {err}");
    }
}
