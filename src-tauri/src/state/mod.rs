mod actions;
pub mod config;
pub mod panel_model;
mod stats;
pub mod store;
mod visibility;

use serde_json::{Value, json};
use std::collections::HashMap;
use std::fs;
use std::path::PathBuf;
use std::sync::mpsc::Sender;

use crate::audio::AudioCmd;
use crate::util::paths::resolve_app_config_dir;

pub use actions::execute_menu_action;
#[cfg(test)]
pub use config::COATS;
pub use config::{DEFAULT_GUARD_SITES, DesktopConfig, LiveCatState, cat_window_dims};
pub use panel_model::MenuAction;
pub use store::flush_store_on_exit;
pub use visibility::{
    apply_cat_size, apply_cat_visibility, open_url, push_panel_render, sync_ambient_to_cat,
};

pub struct AppState {
    pub store: HashMap<String, String>,
    pub desktop: DesktopConfig,
    pub live: LiveCatState,
    pub menu_actions: Vec<(Vec<usize>, MenuAction)>,
    pub audio_tx: Option<Sender<AudioCmd>>,
    pub cat_hidden_by_fullscreen: bool,
    pub is_dragging: bool,
    pub is_through: bool,
    pub accessibility_ok: bool,
    pub pending_panel_focus: Option<String>,
    pub walk_kit: Option<Value>,
    pub last_ambient: Option<(String, bool)>,
    pub config_path: PathBuf,
}

impl AppState {
    pub fn load() -> Self {
        let dir = resolve_app_config_dir();
        if let Err(err) = fs::create_dir_all(&dir) {
            eprintln!(
                "[store] failed creating config dir {}: {err}",
                dir.display()
            );
        }
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            let _ = fs::set_permissions(&dir, fs::Permissions::from_mode(0o700));
        }
        Self::load_from_path(dir.join("store.json"))
    }

    pub fn load_from_path(config_path: PathBuf) -> Self {
        let (store, desktop) = store::load_store_map(&config_path);
        let mut s = Self {
            store,
            desktop,
            live: LiveCatState::default(),
            menu_actions: Vec::new(),
            audio_tx: None,
            cat_hidden_by_fullscreen: false,
            is_dragging: false,
            is_through: false,
            walk_kit: None,
            accessibility_ok: stats::check_input_access(),
            pending_panel_focus: None,
            last_ambient: None,
            config_path,
        };
        s.sync_desktop_to_store();
        s
    }

    pub fn refresh_doctor(&mut self) {
        self.accessibility_ok = stats::check_input_access();
    }

    pub fn sync_desktop_to_store(&mut self) {
        if let Ok(j) = serde_json::to_string(&self.desktop) {
            self.store.insert("pc-desktop".into(), j);
        }
    }

    pub fn save_store(&mut self) {
        self.sync_desktop_to_store();
        if let Ok(data) = serde_json::to_string_pretty(&self.store) {
            store::enqueue_store_write(self.config_path.clone(), data.into_bytes());
        }
    }

    #[cfg(test)]
    pub fn save_store_sync(&mut self) -> std::io::Result<()> {
        self.sync_desktop_to_store();
        let data = serde_json::to_string_pretty(&self.store)
            .map_err(|e| std::io::Error::other(format!("serialize store: {e}")))?;
        crate::util::atomic_write::save_atomic(&self.config_path, data.as_bytes())
    }

    pub fn pc_settings(&self) -> Value {
        self.store
            .get("pc-settings")
            .and_then(|s| serde_json::from_str(s).ok())
            .unwrap_or_else(|| json!({}))
    }

    pub fn setting_str(&self, key: &str, def: &str) -> String {
        self.pc_settings()
            .get(key)
            .and_then(|v| v.as_str())
            .unwrap_or(def)
            .to_string()
    }

    pub fn setting_u32(&self, key: &str, def: u32) -> u32 {
        self.pc_settings()
            .get(key)
            .and_then(|v| v.as_u64())
            .map(|n| n as u32)
            .unwrap_or(def)
    }

    pub fn setting_bool(&self, key: &str, def: bool) -> bool {
        self.pc_settings()
            .get(key)
            .and_then(|v| v.as_bool())
            .unwrap_or(def)
    }

    pub fn set_guard_sites(&mut self, sites: Vec<String>) {
        let cleaned: Vec<String> = sites
            .into_iter()
            .map(|s| {
                let mut s = s.trim().to_lowercase();
                if let Some((_, rest)) = s.split_once("://") {
                    s = rest.to_string();
                }
                let host = s.split(['/', '?', '#']).next().unwrap_or("").to_string();
                host.strip_prefix("www.").unwrap_or(&host).to_string()
            })
            .filter(|s| !s.is_empty())
            .collect();
        self.desktop.guard_sites = if cleaned.is_empty() {
            DEFAULT_GUARD_SITES.iter().map(|s| s.to_string()).collect()
        } else {
            cleaned
        };
    }

    pub fn build_panel_model(&mut self) -> Value {
        panel_model::build_panel_model(self)
    }

    pub fn build_stats(&self) -> Value {
        stats::build_stats(self)
    }

    pub fn build_diary(&self) -> Value {
        stats::build_diary(self)
    }

    pub fn build_about(&self) -> Value {
        stats::build_about(self)
    }
}
