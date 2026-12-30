use std::sync::{Arc, Mutex};
use tauri::AppHandle;

use crate::state::AppState;

pub fn start(_app: AppHandle, _state: Arc<Mutex<AppState>>) {
    // Full CGEventTap + NSEvent tracking will be added in Step 9.
    std::thread::spawn(|| loop {
        std::thread::sleep(std::time::Duration::from_millis(250));
    });
}
