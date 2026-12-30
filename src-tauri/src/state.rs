use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::collections::HashMap;
use std::fs;
use std::io::Write;
use std::path::{Path, PathBuf};
use std::sync::mpsc::{self, Sender};
use std::sync::{Arc, Mutex, OnceLock};
use std::time::Duration;
use tauri::{AppHandle, Manager};

use crate::audio::AudioCmd;

const MAX_STORE_VALUE_BYTES: usize = 512 * 1024;
const STORE_ALLOWED_KEYS: &[&str] = &[
    "pc-settings",
    "pc-today",
    "pc-history",
    "pc-log",
    "pc-task",
    "pc-ask",
    "pc-todos",
    "pc-cycle",
    "pc-desktop",
];

fn is_valid_store_entry(key: &str, value: &str) -> bool {
    STORE_ALLOWED_KEYS.contains(&key) && value.len() <= MAX_STORE_VALUE_BYTES
}

enum StoreWriteMsg {
    Write { path: PathBuf, bytes: Vec<u8> },
    Flush(mpsc::SyncSender<()>),
}

fn store_writer_tx() -> &'static Sender<StoreWriteMsg> {
    static WRITER: OnceLock<Sender<StoreWriteMsg>> = OnceLock::new();
    WRITER.get_or_init(|| {
        let (tx, rx) = mpsc::channel::<StoreWriteMsg>();
        std::thread::Builder::new()
            .name("openmoka-store-io".into())
            .spawn(move || {
                let mut pending: Option<(PathBuf, Vec<u8>)> = None;
                loop {
                    let timeout = if pending.is_some() {
                        Duration::from_millis(180)
                    } else {
                        Duration::from_secs(3600)
                    };
                    match rx.recv_timeout(timeout) {
                        Ok(StoreWriteMsg::Write { path, bytes }) => {
                            pending = Some((path, bytes));
                        }
                        Ok(StoreWriteMsg::Flush(ack)) => {
                            if let Some((path, bytes)) = pending.take() {
                                if let Err(err) = save_atomic(&path, &bytes) {
                                    eprintln!("[store] atomic write failed: {err}");
                                }
                            }
                            let _ = ack.send(());
                        }
                        Err(mpsc::RecvTimeoutError::Timeout) => {
                            if let Some((path, bytes)) = pending.take() {
                                if let Err(err) = save_atomic(&path, &bytes) {
                                    eprintln!("[store] atomic write failed: {err}");
                                }
                            }
                        }
                        Err(mpsc::RecvTimeoutError::Disconnected) => {
                            if let Some((path, bytes)) = pending.take() {
                                let _ = save_atomic(&path, &bytes);
                            }
                            break;
                        }
                    }
                }
            })
            .expect("spawn store writer thread");
        tx
    })
}

pub fn save_atomic(path: &Path, bytes: &[u8]) -> std::io::Result<()> {
    let dir = path
        .parent()
        .ok_or_else(|| std::io::Error::other("store path missing parent dir"))?;
    fs::create_dir_all(dir)?;
    let tmp = dir.join(format!(
        ".store.json.tmp.{}.{}",
        std::process::id(),
        std::thread::current().name().unwrap_or("w")
    ));
    {
        let mut f = fs::File::create(&tmp)?;
        f.write_all(bytes)?;
        f.sync_all()?;
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            let _ = f.set_permissions(fs::Permissions::from_mode(0o600));
        }
    }
    if path.exists() {
        let backup = path.with_extension("json.bak");
        if let Err(err) = fs::copy(path, &backup) {
            eprintln!("[store] backup copy failed: {err}");
        }
    }
    fs::rename(&tmp, path).inspect_err(|_| {
        let _ = fs::remove_file(&tmp);
    })
}

fn resolve_app_config_dir() -> PathBuf {
    if let Some(dir) = dirs::config_dir() {
        return dir.join("openmoka");
    }
    if let Some(xdg) = std::env::var_os("XDG_CONFIG_HOME") {
        if !xdg.is_empty() {
            return PathBuf::from(xdg).join("openmoka");
        }
    }
    if let Some(home) = std::env::var_os("HOME") {
        if !home.is_empty() {
            return PathBuf::from(home).join(".config").join("openmoka");
        }
    }
    eprintln!("[store] config dir unavailable; falling back to temp dir");
    std::env::temp_dir().join("openmoka")
}

pub fn flush_store_on_exit(app: &AppHandle) {
    if let Some(shared) = app.try_state::<crate::SharedState>() {
        shared
            .0
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .sync_desktop_to_store();
    }
    let (ack_tx, ack_rx) = mpsc::sync_channel(1);
    if store_writer_tx().send(StoreWriteMsg::Flush(ack_tx)).is_ok() {
        let _ = ack_rx.recv_timeout(Duration::from_secs(2));
    }
}

pub const COATS: &[(&str, &str)] = &[
    ("black", "Black"),
    ("tuxedo", "Tuxedo"),
    ("ginger", "Ginger"),
    ("tabby", "Grey tabby"),
    ("white", "White"),
    ("siamese", "Siamese"),
    ("blue", "Russian Blue"),
    ("calico", "Calico"),
    ("tortoiseshell", "Tortoiseshell"),
    ("longhair", "Fluffy longhair"),
];

pub const HEADWEAR: &[(&str, &str)] = &[
    ("", "None"),
    ("beret", "Berry beret"),
    ("flower", "Daisy clip"),
    ("crown", "Honey crown"),
    ("tophat", "Tiny top hat"),
    ("beanie", "Cable-knit beanie"),
    ("bucket", "Bucket hat"),
    ("chef", "Chef hat"),
    ("sunhat", "Straw sunhat"),
];

pub const EYEWEAR: &[(&str, &str)] = &[
    ("", "None"),
    ("glasses", "Round glasses"),
    ("square", "Tortoiseshell frames"),
    ("shades", "Ink sunglasses"),
    ("catseye", "Cherry cat-eyes"),
    ("hexframes", "Lilac hex frames"),
    ("monocle", "Brass monocle"),
    ("goggles", "Aviator goggles"),
    ("eyepatch", "Pirate eyepatch"),
];

pub const NECKWEAR: &[(&str, &str)] = &[
    ("", "None"),
    ("bow", "Rose bow"),
    ("bandana", "Denim bandana"),
    ("scarf", "Striped scarf"),
    ("bell", "Bell collar"),
    ("tie", "Pinstripe tie"),
    ("pearls", "Pearl necklace"),
    ("moon", "Crescent pendant"),
    ("sailor", "Sailor collar"),
];

pub const KB_STYLES: &[(&str, &str)] = &[
    ("classic", "Classic"),
    ("snow", "Snow"),
    ("sakura", "Sakura"),
    ("matcha", "Matcha"),
    ("ocean", "Ocean"),
    ("retro", "Retro"),
    ("carbon", "Carbon"),
    ("lavender", "Lavender"),
];

pub const MOUSE_STYLES: &[(&str, &str)] = &[
    ("classic", "Classic"),
    ("black", "Black"),
    ("pink", "Pink"),
    ("mint", "Mint"),
    ("blue", "Blue"),
    ("lilac", "Lilac"),
    ("navy", "Navy"),
    ("peach", "Peach"),
];

pub const CLOCK_STYLES: &[(&str, &str)] = &[
    ("classic", "Classic"),
    ("ocean", "Ocean"),
    ("alarm", "Alarm clock"),
    ("wood", "Wooden"),
    ("night", "Night"),
    ("mint", "Mint"),
    ("lavender", "Lavender"),
    ("cat", "Cat ears"),
];

pub const AMBIENT_GROUPS: &[(&str, &[(&str, &str)])] = &[
    (
        "Nature",
        &[
            ("rain", "Rain"),
            ("thunder", "Thunder"),
            ("ocean", "Ocean waves"),
            ("birds", "Birdsong"),
            ("grass", "Grassland"),
            ("paddy", "Paddy field"),
            ("stream", "Stream"),
            ("fire", "Fireplace"),
        ],
    ),
    (
        "Noise",
        &[("white", "White noise"), ("brown", "Brown noise")],
    ),
];

pub const DEFAULT_GUARD_SITES: &[&str] = &[
    "youtube.com",
    "instagram.com",
    "tiktok.com",
    "reddit.com",
    "x.com",
    "twitter.com",
    "facebook.com",
    "twitch.tv",
];

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LiveCatState {
    pub time: String,
    pub mode: String,
    pub running: bool,
    pub fresh: bool,
}

impl Default for LiveCatState {
    fn default() -> Self {
        Self {
            time: "25:00".into(),
            mode: "focus".into(),
            running: false,
            fresh: true,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DesktopConfig {
    pub show_cat: bool,
    pub hide_fullscreen: bool,
    pub shortcuts: bool,
    pub open_at_login: bool,
    pub daily_goal: u32,
    pub kb_sound: String,
    pub custom_sound_path: Option<String>,
    pub ambient_levels: HashMap<String, u32>,
    pub ambient_focus_only: bool,
    pub guard_enabled: bool,
    pub guard_style: String, // "warn", "strict", "gentle"
    pub guard_sites: Vec<String>,
    pub custom_presets: Vec<(String, u32, u32, u32)>,
    pub cat_margin_right: i32,
    pub cat_margin_bottom: i32,
}

impl Default for DesktopConfig {
    fn default() -> Self {
        Self {
            show_cat: true,
            hide_fullscreen: true,
            shortcuts: true,
            open_at_login: false,
            daily_goal: 4,
            kb_sound: "classic".into(),
            custom_sound_path: None,
            ambient_levels: HashMap::new(),
            ambient_focus_only: false,
            guard_enabled: true,
            guard_style: "warn".into(),
            guard_sites: DEFAULT_GUARD_SITES.iter().map(|s| s.to_string()).collect(),
            custom_presets: Vec::new(),
            cat_margin_right: 24,
            cat_margin_bottom: 24,
        }
    }
}

#[derive(Debug, Clone)]
pub enum MenuAction {
    ToggleTimer,
    ResetTimer,
    SkipTimer,
    SetMode(&'static str),
    ToggleShowCat,
    ToggleHideFullscreen,
    SetSize(&'static str),
    MoveCatCorner,
    SetCoat(&'static str),
    SetAccessory(&'static str, &'static str),
    ClearAccessories,
    SetDesk(&'static str, &'static str),
    SetLength(&'static str, u32),
    ApplyPreset(u32, u32, u32),
    SavePreset,
    RemoveCustomPresets,
    ToggleSetting(&'static str),
    SetKbSound(&'static str),
    ChooseCustomKbSound,
    SetAmbientOff(&'static str),
    ToggleAmbientFocusOnly,
    AmbientAllOff,
    ToggleShortcuts,
    ToggleGuard,
    SetGuardStyle(&'static str),
    OpenEditSites,
    SetDailyGoal(u32),
    ToggleOpenAtLogin,
    OpenPermissionHelp(&'static str),
    Quit,
}

pub fn cat_window_dims(size: &str) -> (f64, f64) {
    match size {
        "small" => (192.0, 189.0),
        "large" => (300.0, 295.0),
        _ => (240.0, 236.0),
    }
}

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
        Self::load_from_path(dir.join("store.json"))
    }

    pub fn load_from_path(config_path: PathBuf) -> Self {
        let load_json = |p: &Path| -> Option<HashMap<String, String>> {
            let text = fs::read_to_string(p).ok()?;
            serde_json::from_str::<HashMap<String, String>>(&text).ok()
        };

        let store_opt = load_json(&config_path).or_else(|| {
            if config_path.exists() {
                let bak = config_path.with_extension("json.bak");
                eprintln!(
                    "[store] {} corrupt/unreadable; checking backup {}",
                    config_path.display(),
                    bak.display()
                );
                load_json(&bak)
            } else {
                None
            }
        });
        let mut store: HashMap<String, String> = store_opt.unwrap_or_default();

        let desktop: DesktopConfig = store
            .get("pc-desktop")
            .and_then(|s| serde_json::from_str(s).ok())
            .unwrap_or_default();

        if !store.contains_key("pc-settings") {
            let defaults = json!({
                "focus": 25,
                "short": 5,
                "long": 15,
                "every": 4,
                "size": "medium",
                "coat": "black",
                "kb": "classic",
                "mouse": "classic",
                "clock": "classic",
                "takeover": true,
                "sound": true,
                "auto": false,
                "keypop": false,
                "taskNote": "on",
                "note": "classic",
                "noteColor": "yellow"
            });
            store.insert("pc-settings".into(), defaults.to_string());
        }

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
            accessibility_ok: check_input_access(),
            pending_panel_focus: None,
            config_path,
        };
        s.sync_desktop_to_store();
        s
    }

    pub fn refresh_doctor(&mut self) {
        self.accessibility_ok = check_input_access();
    }

    pub fn sync_desktop_to_store(&mut self) {
        if let Ok(j) = serde_json::to_string(&self.desktop) {
            self.store.insert("pc-desktop".into(), j);
        }
    }

    pub fn save_store(&mut self) {
        self.sync_desktop_to_store();
        if let Ok(data) = serde_json::to_string_pretty(&self.store) {
            let _ = store_writer_tx().send(StoreWriteMsg::Write {
                path: self.config_path.clone(),
                bytes: data.into_bytes(),
            });
        }
    }

    #[cfg(test)]
    pub fn save_store_sync(&mut self) -> std::io::Result<()> {
        self.sync_desktop_to_store();
        let data = serde_json::to_string_pretty(&self.store)
            .map_err(|e| std::io::Error::other(format!("serialize store: {e}")))?;
        save_atomic(&self.config_path, data.as_bytes())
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

    pub fn guard_sites(&self) -> Vec<String> {
        self.desktop.guard_sites.clone()
    }

    pub fn set_guard_sites(&mut self, sites: Vec<String>) {
        let cleaned: Vec<String> = sites
            .into_iter()
            .map(|s| s.trim().to_lowercase())
            .filter(|s| !s.is_empty())
            .collect();
        self.desktop.guard_sites = if cleaned.is_empty() {
            DEFAULT_GUARD_SITES.iter().map(|s| s.to_string()).collect()
        } else {
            cleaned
        };
    }

    pub fn build_panel_model(&mut self) -> Value {
        self.menu_actions.clear();
        let mut items: Vec<Value> = Vec::new();

        let mode_label = match self.live.mode.as_str() {
            "short" => "Short break",
            "long" => "Long break",
            _ => "Focus",
        };
        let state_suffix = if self.live.running || self.live.fresh {
            ""
        } else {
            " · paused"
        };
        items.push(json!({ "t": format!("{} · {}{}", mode_label, self.live.time, state_suffix) }));

        let go_label = if self.live.running {
            "Pause"
        } else if self.live.fresh {
            "Start"
        } else {
            "Resume"
        };
        self.menu_actions
            .push((vec![items.len()], MenuAction::ToggleTimer));
        items.push(json!({ "t": go_label, "en": true }));

        self.menu_actions
            .push((vec![items.len()], MenuAction::ResetTimer));
        items.push(json!({ "t": "Reset", "en": !self.live.fresh || self.live.running }));

        let skip_label = if self.live.mode == "focus" {
            "Skip to break"
        } else {
            "Skip to focus"
        };
        self.menu_actions
            .push((vec![items.len()], MenuAction::SkipTimer));
        items.push(json!({ "t": skip_label, "en": true }));

        let switch_idx = items.len();
        self.menu_actions
            .push((vec![switch_idx, 0], MenuAction::SetMode("focus")));
        self.menu_actions
            .push((vec![switch_idx, 1], MenuAction::SetMode("short")));
        self.menu_actions
            .push((vec![switch_idx, 2], MenuAction::SetMode("long")));
        items.push(json!({
            "t": "Switch to",
            "sub": [
                { "t": "Focus", "on": self.live.mode == "focus", "en": true },
                { "t": "Short break", "on": self.live.mode == "short", "en": true },
                { "t": "Long break", "on": self.live.mode == "long", "en": true }
            ]
        }));

        items.push(json!({ "sep": true }));

        self.menu_actions
            .push((vec![items.len()], MenuAction::ToggleShowCat));
        items.push(json!({ "t": "Show cat on desktop", "toggle": true, "on": self.desktop.show_cat, "en": true }));

        self.menu_actions
            .push((vec![items.len()], MenuAction::ToggleHideFullscreen));
        items.push(json!({ "t": "Hide cat when an app is full screen", "toggle": true, "on": self.desktop.hide_fullscreen, "en": true }));

        let size_val = self.setting_str("size", "medium");
        let size_cap = match size_val.as_str() {
            "small" => "Small",
            "large" => "Large",
            _ => "Medium",
        };
        let sz_idx = items.len();
        self.menu_actions
            .push((vec![sz_idx, 0], MenuAction::SetSize("small")));
        self.menu_actions
            .push((vec![sz_idx, 1], MenuAction::SetSize("medium")));
        self.menu_actions
            .push((vec![sz_idx, 2], MenuAction::SetSize("large")));
        items.push(json!({
            "t": format!("Cat size: {}", size_cap),
            "sub": [
                { "t": "Small", "on": size_val == "small", "en": true },
                { "t": "Medium", "on": size_val == "medium", "en": true },
                { "t": "Large", "on": size_val == "large", "en": true }
            ]
        }));

        self.menu_actions
            .push((vec![items.len()], MenuAction::MoveCatCorner));
        items.push(json!({ "t": "Move cat to bottom-right corner", "en": true }));

        // Coat
        let cur_coat = self.setting_str("coat", "black");
        let coat_idx = items.len();
        let coat_sub: Vec<Value> = COATS
            .iter()
            .enumerate()
            .map(|(j, (id, name))| {
                self.menu_actions
                    .push((vec![coat_idx, j], MenuAction::SetCoat(id)));
                json!({ "t": name, "on": cur_coat == *id, "en": true })
            })
            .collect();
        items.push(json!({ "t": "Coat", "sub": coat_sub }));

        // Accessories
        for (slot, title, list) in [
            ("headwear", "Headwear", HEADWEAR),
            ("eyewear", "Eyewear", EYEWEAR),
            ("neckwear", "Neckwear", NECKWEAR),
        ] {
            let cur = self.setting_str(slot, "");
            let idx = items.len();
            let sub: Vec<Value> = list
                .iter()
                .enumerate()
                .map(|(j, (id, name))| {
                    self.menu_actions
                        .push((vec![idx, j], MenuAction::SetAccessory(slot, id)));
                    json!({ "t": name, "on": cur == *id, "en": true })
                })
                .collect();
            items.push(json!({ "t": title, "sub": sub }));
        }

        self.menu_actions
            .push((vec![items.len()], MenuAction::ClearAccessories));
        items.push(json!({ "t": "Remove all accessories", "en": true }));

        // Desk styles
        for (key, title, list) in [
            ("kb", "Keyboard style", KB_STYLES),
            ("mouse", "Mouse style", MOUSE_STYLES),
            ("clock", "Clock style", CLOCK_STYLES),
        ] {
            let cur = self.setting_str(key, "classic");
            let idx = items.len();
            let sub: Vec<Value> = list
                .iter()
                .enumerate()
                .map(|(j, (id, name))| {
                    self.menu_actions
                        .push((vec![idx, j], MenuAction::SetDesk(key, id)));
                    json!({ "t": name, "on": cur == *id, "en": true })
                })
                .collect();
            items.push(json!({ "t": title, "sub": sub }));
        }

        items.push(json!({ "sep": true }));

        // Session lengths
        let f_min = self.setting_u32("focus", 25);
        let s_min = self.setting_u32("short", 5);
        let l_min = self.setting_u32("long", 15);
        let ev_n = self.setting_u32("every", 4);

        let f_idx = items.len();
        let f_opts = [15u32, 20, 25, 30, 45, 50, 60, 90];
        items.push(json!({
            "t": format!("Focus: {} min", f_min),
            "sub": f_opts.iter().enumerate().map(|(j, &v)| {
                self.menu_actions.push((vec![f_idx, j], MenuAction::SetLength("focus", v)));
                json!({ "t": format!("{} minutes", v), "on": f_min == v, "en": true })
            }).collect::<Vec<_>>()
        }));

        let s_idx = items.len();
        let s_opts = [3u32, 5, 10, 15];
        items.push(json!({
            "t": format!("Short break: {} min", s_min),
            "sub": s_opts.iter().enumerate().map(|(j, &v)| {
                self.menu_actions.push((vec![s_idx, j], MenuAction::SetLength("short", v)));
                json!({ "t": format!("{} minutes", v), "on": s_min == v, "en": true })
            }).collect::<Vec<_>>()
        }));

        let l_idx = items.len();
        let l_opts = [10u32, 15, 20, 30];
        items.push(json!({
            "t": format!("Long break: {} min", l_min),
            "sub": l_opts.iter().enumerate().map(|(j, &v)| {
                self.menu_actions.push((vec![l_idx, j], MenuAction::SetLength("long", v)));
                json!({ "t": format!("{} minutes", v), "on": l_min == v, "en": true })
            }).collect::<Vec<_>>()
        }));

        // Timer presets
        let p_idx = items.len();
        let builtins = [
            ("Classic", 25u32, 5u32, 15u32),
            ("Deep work", 50, 10, 20),
            ("Flow", 90, 20, 30),
        ];
        let mut p_sub: Vec<Value> = Vec::new();
        for (name, pf, ps, pl) in builtins {
            let j = p_sub.len();
            self.menu_actions
                .push((vec![p_idx, j], MenuAction::ApplyPreset(pf, ps, pl)));
            p_sub.push(json!({
                "t": format!("{} · {} / {} min (long {})", name, pf, ps, pl),
                "on": f_min == pf && s_min == ps && l_min == pl,
                "en": true
            }));
        }
        for (name, pf, ps, pl) in self.desktop.custom_presets.clone() {
            let j = p_sub.len();
            self.menu_actions
                .push((vec![p_idx, j], MenuAction::ApplyPreset(pf, ps, pl)));
            p_sub.push(json!({
                "t": format!("{} · {} / {} min (long {})", name, pf, ps, pl),
                "on": f_min == pf && s_min == ps && l_min == pl,
                "en": true
            }));
        }
        p_sub.push(json!({ "sep": true }));
        let is_builtin = builtins
            .iter()
            .any(|(_, pf, ps, pl)| f_min == *pf && s_min == *ps && l_min == *pl)
            || self
                .desktop
                .custom_presets
                .iter()
                .any(|(_, pf, ps, pl)| f_min == *pf && s_min == *ps && l_min == *pl);
        self.menu_actions
            .push((vec![p_idx, p_sub.len()], MenuAction::SavePreset));
        p_sub.push(json!({ "t": "Save current lengths as preset", "en": !is_builtin }));
        if !self.desktop.custom_presets.is_empty() {
            self.menu_actions
                .push((vec![p_idx, p_sub.len()], MenuAction::RemoveCustomPresets));
            p_sub.push(json!({ "t": "Remove saved presets", "en": true }));
        }
        items.push(json!({ "t": "Timer preset", "sub": p_sub }));

        let ev_idx = items.len();
        let ev_opts = [2u32, 3, 4, 5, 6];
        items.push(json!({
            "t": format!("Long break every: {} sessions", ev_n),
            "sub": ev_opts.iter().enumerate().map(|(j, &v)| {
                self.menu_actions.push((vec![ev_idx, j], MenuAction::SetLength("every", v)));
                json!({ "t": format!("{} sessions", v), "on": ev_n == v, "en": true })
            }).collect::<Vec<_>>()
        }));

        self.menu_actions
            .push((vec![items.len()], MenuAction::ToggleSetting("takeover")));
        items.push(json!({ "t": "Cat lies across the screen on breaks", "toggle": true, "on": self.setting_bool("takeover", true), "en": true }));

        self.menu_actions
            .push((vec![items.len()], MenuAction::ToggleSetting("sound")));
        items.push(json!({ "t": "Sounds", "toggle": true, "on": self.setting_bool("sound", true), "en": true }));

        // Keyboard sound
        let kb_idx = items.len();
        let cur_kb = self.desktop.kb_sound.clone();
        let mut kb_sub = vec![
            {
                self.menu_actions
                    .push((vec![kb_idx, 0], MenuAction::SetKbSound("off")));
                json!({ "t": "Off", "on": cur_kb == "off", "en": true })
            },
            {
                self.menu_actions
                    .push((vec![kb_idx, 1], MenuAction::SetKbSound("classic")));
                json!({ "t": "Classic", "on": cur_kb == "classic", "en": true })
            },
            {
                self.menu_actions
                    .push((vec![kb_idx, 2], MenuAction::SetKbSound("deep")));
                json!({ "t": "Deep", "on": cur_kb == "deep", "en": true })
            },
            {
                self.menu_actions
                    .push((vec![kb_idx, 3], MenuAction::SetKbSound("crisp")));
                json!({ "t": "Crisp", "on": cur_kb == "crisp", "en": true })
            },
            {
                self.menu_actions
                    .push((vec![kb_idx, 4], MenuAction::SetKbSound("soft")));
                json!({ "t": "Soft", "on": cur_kb == "soft", "en": true })
            },
        ];
        if cur_kb == "custom" {
            if let Some(ref p) = self.desktop.custom_sound_path {
                let name = PathBuf::from(p)
                    .file_name()
                    .and_then(|n| n.to_str())
                    .unwrap_or("Custom")
                    .to_string();
                kb_sub.push(json!({ "t": name, "on": true, "en": false }));
            }
        }
        self.menu_actions
            .push((vec![kb_idx, kb_sub.len()], MenuAction::ChooseCustomKbSound));
        kb_sub.push(json!({ "t": "Choose Audio File…", "en": true }));
        items.push(json!({ "t": "Keyboard Sound", "sub": kb_sub }));

        // Background sounds
        let bg_idx = items.len();
        let mut bg_sub: Vec<Value> = Vec::new();
        for (gi, (gname, entries)) in AMBIENT_GROUPS.iter().enumerate() {
            let g_items: Vec<Value> = entries
                .iter()
                .enumerate()
                .map(|(ei, (id, label))| {
                    let lv = self.desktop.ambient_levels.get(*id).copied().unwrap_or(0);
                    let t = if lv > 0 {
                        format!("{}: {}%", label, lv)
                    } else {
                        format!("{}: off", label)
                    };
                    self.menu_actions
                        .push((vec![bg_idx, gi, ei, 0], MenuAction::SetAmbientOff(id)));
                    json!({ "t": t, "sub": [{ "t": "Off", "en": true }] })
                })
                .collect();
            bg_sub.push(json!({ "t": gname, "sub": g_items }));
        }
        bg_sub.push(json!({ "sep": true }));
        self.menu_actions.push((
            vec![bg_idx, bg_sub.len()],
            MenuAction::ToggleAmbientFocusOnly,
        ));
        bg_sub.push(json!({ "t": "Only during focus sessions", "on": self.desktop.ambient_focus_only, "toggle": true, "en": true }));
        self.menu_actions
            .push((vec![bg_idx, bg_sub.len()], MenuAction::AmbientAllOff));
        bg_sub.push(json!({ "t": "Turn all off", "en": true }));
        items.push(json!({ "t": "Background sounds", "sub": bg_sub }));

        self.menu_actions
            .push((vec![items.len()], MenuAction::ToggleSetting("auto")));
        items.push(json!({ "t": "Start next focus on its own", "toggle": true, "on": self.setting_bool("auto", false), "en": true }));

        self.menu_actions
            .push((vec![items.len()], MenuAction::ToggleSetting("keypop")));
        items.push(json!({ "t": "Show the key the cat presses", "toggle": true, "on": self.setting_bool("keypop", false), "en": true }));

        self.menu_actions
            .push((vec![items.len()], MenuAction::ToggleShortcuts));
        items.push(json!({ "t": "Keyboard shortcuts", "toggle": true, "on": self.desktop.shortcuts, "en": true }));

        // Doom-scroll guard
        let g_idx = items.len();
        self.menu_actions
            .push((vec![g_idx, 0], MenuAction::ToggleGuard));
        self.menu_actions
            .push((vec![g_idx, 2], MenuAction::SetGuardStyle("warn")));
        self.menu_actions
            .push((vec![g_idx, 3], MenuAction::SetGuardStyle("strict")));
        self.menu_actions
            .push((vec![g_idx, 4], MenuAction::SetGuardStyle("gentle")));
        self.menu_actions
            .push((vec![g_idx, 6], MenuAction::OpenEditSites));
        items.push(json!({
            "t": "Doom-scroll guard",
            "sub": [
                { "t": "Swat distracting tabs during focus", "toggle": true, "on": self.desktop.guard_enabled, "en": true },
                { "sep": true },
                { "t": "Warn first, then close the tab", "on": self.desktop.guard_style == "warn", "en": true },
                { "t": "Strict: close right away", "on": self.desktop.guard_style == "strict", "en": true },
                { "t": "Gentle: warn only, close nothing", "on": self.desktop.guard_style == "gentle", "en": true },
                { "sep": true },
                { "t": "Edit distracting sites…", "en": true }
            ]
        }));

        // Permissions
        self.accessibility_ok = check_input_access();
        let pm_idx = items.len();
        self.menu_actions
            .push((vec![pm_idx, 0], MenuAction::OpenPermissionHelp("input")));
        self.menu_actions
            .push((vec![pm_idx, 1], MenuAction::OpenPermissionHelp("browser")));
        let acc_title = if self.accessibility_ok {
            "Accessibility".to_string()
        } else {
            "Accessibility (input group or X11 needed for global keys)".to_string()
        };
        items.push(json!({
            "t": "Permissions",
            "sub": [
                { "t": acc_title, "on": self.accessibility_ok, "en": true },
                { "t": "Browser control", "on": true, "en": true }
            ]
        }));

        // Daily goal
        let dg_idx = items.len();
        let dg_opts = [2u32, 3, 4, 5, 6, 8, 10, 12];
        let dg = self.desktop.daily_goal;
        items.push(json!({
            "t": format!("Daily goal: {} sessions", dg),
            "sub": dg_opts.iter().enumerate().map(|(j, &v)| {
                self.menu_actions.push((vec![dg_idx, j], MenuAction::SetDailyGoal(v)));
                json!({ "t": format!("{} sessions", v), "on": dg == v, "en": true })
            }).collect::<Vec<_>>()
        }));

        self.menu_actions
            .push((vec![items.len()], MenuAction::ToggleOpenAtLogin));
        items.push(json!({ "t": "Open at login", "toggle": true, "on": self.desktop.open_at_login, "en": true }));

        items.push(json!({ "sep": true }));
        self.menu_actions
            .push((vec![items.len()], MenuAction::Quit));
        items.push(json!({ "t": "Quit OpenMoka", "en": true }));

        Value::Array(items)
    }

    pub fn build_stats(&self) -> Value {
        self.store
            .get("pc-history")
            .and_then(|s| serde_json::from_str(s).ok())
            .unwrap_or_else(|| json!({}))
    }

    pub fn build_diary(&self) -> Value {
        let log: Value = self
            .store
            .get("pc-log")
            .and_then(|s| serde_json::from_str(s).ok())
            .unwrap_or_else(|| json!([]));
        let task: String = self
            .store
            .get("pc-task")
            .and_then(|s| serde_json::from_str(s).ok())
            .unwrap_or_default();
        let ask: Value = self
            .store
            .get("pc-ask")
            .and_then(|s| serde_json::from_str(s).ok())
            .unwrap_or(Value::Null);
        let todos: Value = self
            .store
            .get("pc-todos")
            .and_then(|s| serde_json::from_str(s).ok())
            .unwrap_or_else(|| json!([]));
        let settings = self.pc_settings();
        json!({
            "log": log,
            "task": task,
            "ask": ask,
            "todos": todos,
            "settings": settings,
            "guardSites": self.desktop.guard_sites
        })
    }

    pub fn build_about(&self) -> Value {
        let placement = {
            #[cfg(target_os = "linux")]
            {
                match crate::platform_linux::placement_capability() {
                    crate::platform_linux::PlacementCapability::LayerShell => {
                        "Wayland (wlr-layer-shell)"
                    }
                    crate::platform_linux::PlacementCapability::LimitedWayland => {
                        "Wayland (limited: no layer-shell)"
                    }
                    crate::platform_linux::PlacementCapability::X11 => "X11",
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
                match crate::wayland_drag::toplevel_support() {
                    crate::wayland_drag::ToplevelSupport::Active { .. }
                    | crate::wayland_drag::ToplevelSupport::ManagerReady => "wlr-foreign-toplevel",
                    crate::wayland_drag::ToplevelSupport::Unsupported => {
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
            "doctor": {
                "placement": placement,
                "inputOk": self.accessibility_ok,
                "guard": guard_backend,
                "audioOk": crate::audio::is_audio_available(),
                "configPath": self.config_path.to_string_lossy()
            }
        })
    }
}

fn check_input_access() -> bool {
    #[cfg(target_os = "linux")]
    {
        if let Ok(entries) = fs::read_dir("/dev/input") {
            for entry in entries.flatten() {
                let p = entry.path();
                if p.file_name()
                    .and_then(|n| n.to_str())
                    .map(|n| n.starts_with("event"))
                    .unwrap_or(false)
                    && fs::OpenOptions::new().read(true).open(&p).is_ok()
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
    #[cfg(not(target_os = "linux"))]
    {
        true
    }
}

pub fn sync_ambient_to_cat(app: &AppHandle, state: &Arc<Mutex<AppState>>) {
    let (levels_json, play) = {
        let s = state.lock().unwrap_or_else(|e| e.into_inner());
        let mut map = serde_json::Map::new();
        for (k, v) in &s.desktop.ambient_levels {
            map.insert(k.clone(), json!((*v as f64) / 100.0));
        }
        let play = if s.desktop.ambient_focus_only {
            s.live.mode == "focus" && s.live.running
        } else {
            true
        };
        (Value::Object(map).to_string(), play)
    };
    let js = format!(
        "window.__amb && window.__amb.set({}, {});",
        levels_json, play
    );
    crate::eval_cat(app, &js);
}

pub fn push_panel_render(app: &AppHandle, state: &Arc<Mutex<AppState>>) {
    let (model, stats, about, diary) = {
        let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
        (
            s.build_panel_model(),
            s.build_stats(),
            s.build_about(),
            s.build_diary(),
        )
    };
    let js = format!(
        "window.PANEL && PANEL.render({}, {}, {}, {});",
        model, stats, about, diary
    );
    crate::eval_panel(app, &js);
}

pub fn handle_pc_message(app: &AppHandle, state: &Arc<Mutex<AppState>>, msg: Value) {
    let msg_type = msg.get("type").and_then(|v| v.as_str()).unwrap_or("");
    match msg_type {
        "log" => {
            eprintln!("[js-log] {}", msg);
        }
        "state" => {
            {
                let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                s.live = LiveCatState {
                    time: msg
                        .get("time")
                        .and_then(|v| v.as_str())
                        .unwrap_or("25:00")
                        .into(),
                    mode: msg
                        .get("mode")
                        .and_then(|v| v.as_str())
                        .unwrap_or("focus")
                        .into(),
                    running: msg
                        .get("running")
                        .and_then(|v| v.as_bool())
                        .unwrap_or(false),
                    fresh: msg.get("fresh").and_then(|v| v.as_bool()).unwrap_or(true),
                };
            }
            sync_ambient_to_cat(app, state);
            push_panel_render(app, state);
            crate::tray::update_tray_title(app, state);
        }
        "save" => {
            if let (Some(k), Some(v)) = (
                msg.get("key").and_then(|x| x.as_str()),
                msg.get("value").and_then(|x| x.as_str()),
            ) {
                if !is_valid_store_entry(k, v) {
                    eprintln!(
                        "[store] rejected invalid save key/size: {k} ({} bytes)",
                        v.len()
                    );
                    return;
                }
                let size_changed = {
                    let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                    let prev_size = if k == "pc-settings" {
                        Some(s.setting_str("size", "medium"))
                    } else {
                        None
                    };
                    s.store.insert(k.to_string(), v.to_string());
                    s.save_store();
                    if let Some(old_sz) = prev_size {
                        let new_sz = s.setting_str("size", "medium");
                        if new_sz != old_sz {
                            Some(new_sz)
                        } else {
                            None
                        }
                    } else {
                        None
                    }
                };
                if let Some(new_sz) = size_changed {
                    apply_cat_size(app, state, &new_sz);
                }
                if k == "pc-history"
                    || k == "pc-log"
                    || k == "pc-task"
                    || k == "pc-ask"
                    || k == "pc-todos"
                    || k == "pc-settings"
                {
                    push_panel_render(app, state);
                }
            }
        }
        "keyboardSound" => {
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
        "openPanel" => {
            let focus = msg.get("focus").and_then(|v| v.as_str());
            crate::open_panel(app, state, focus);
        }
        "through" => {
            let on = msg.get("on").and_then(|v| v.as_bool()).unwrap_or(false);
            {
                let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                if s.is_through == on {
                    return;
                }
                s.is_through = on;
            }
            if let Some(win) = app.get_webview_window("cat") {
                #[cfg(target_os = "linux")]
                crate::platform_linux::set_through(&win, on);
                #[cfg(not(target_os = "linux"))]
                let _ = win.set_ignore_cursor_events(on);
            }
        }
        "drag" => {
            let on = msg.get("on").and_then(|v| v.as_bool()).unwrap_or(false);
            {
                let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                let was = s.is_dragging;
                s.is_dragging = on;
                if was && !on {
                    s.save_store();
                }
            }
            if let Some(win) = app.get_webview_window("cat") {
                if on {
                    #[cfg(target_os = "linux")]
                    crate::platform_linux::start_drag(&win, state);
                    #[cfg(not(target_os = "linux"))]
                    let _ = win.start_dragging();
                } else {
                    #[cfg(target_os = "linux")]
                    crate::platform_linux::stop_drag(&win);
                }
            }
        }
        "dragDelta" => {
            let dx = msg.get("dx").and_then(|v| v.as_i64()).unwrap_or(0) as i32;
            let dy = msg.get("dy").and_then(|v| v.as_i64()).unwrap_or(0) as i32;
            if let Some(win) = app.get_webview_window("cat") {
                #[cfg(target_os = "linux")]
                crate::platform_linux::drag_delta(&win, state, dx, dy);
                #[cfg(not(target_os = "linux"))]
                let _ = (win, dx, dy);
            }
        }
        "expand" => {
            if let Some(win) = app.get_webview_window("cat") {
                #[cfg(target_os = "linux")]
                crate::platform_linux::expand_cat(&win);
                #[cfg(not(target_os = "linux"))]
                let _ = win.set_fullscreen(true);
            }
        }
        "compact" => {
            if let Some(win) = app.get_webview_window("cat") {
                #[cfg(target_os = "linux")]
                crate::platform_linux::compact_cat(&win, state);
                #[cfg(not(target_os = "linux"))]
                {
                    let size_name = state
                        .lock()
                        .unwrap_or_else(|e| e.into_inner())
                        .setting_str("size", "medium");
                    let (w, h) = cat_window_dims(&size_name);
                    let _ = win.set_fullscreen(false);
                    let _ = win.set_size(tauri::LogicalSize::new(w, h));
                }
            }
        }
        "walkKit" => {
            if let Some(kit) = msg.get("kit") {
                state.lock().unwrap_or_else(|e| e.into_inner()).walk_kit = Some(kit.clone());
            }
        }
        "typing" => {
            let on = msg.get("on").and_then(|v| v.as_bool()).unwrap_or(false);
            if let Some(win) = app.get_webview_window("cat") {
                #[cfg(target_os = "linux")]
                crate::platform_linux::set_keyboard_focusable(&win, on);
                #[cfg(not(target_os = "linux"))]
                if on {
                    let _ = win.set_focus();
                }
            }
        }
        "pointerLocal" => {
            #[cfg(target_os = "linux")]
            {
                let x = msg.get("x").and_then(|v| v.as_f64()).unwrap_or(0.0);
                let y = msg.get("y").and_then(|v| v.as_f64()).unwrap_or(0.0);
                let over = msg.get("over").and_then(|v| v.as_bool()).unwrap_or(false);
                crate::input::update_local_pointer(app, state, x, y, over);
            }
        }
        _ => {}
    }
}

pub fn apply_cat_size(app: &AppHandle, state: &Arc<Mutex<AppState>>, sz: &str) {
    if let Some(win) = app.get_webview_window("cat") {
        #[cfg(target_os = "linux")]
        {
            let _ = sz;
            crate::platform_linux::resize_cat_window(&win, state);
        }
        #[cfg(not(target_os = "linux"))]
        {
            let (w, h) = cat_window_dims(sz);
            let _ = win.set_size(tauri::LogicalSize::new(w, h));
            #[cfg(target_os = "windows")]
            crate::platform_win::move_cat_corner(&win, state);
            #[cfg(target_os = "macos")]
            crate::platform_mac::move_cat_corner(&win, state);
        }
    }
}

pub fn handle_panel_message(app: &AppHandle, state: &Arc<Mutex<AppState>>, msg: Value) {
    if msg.get("ready").and_then(|v| v.as_bool()).unwrap_or(false) {
        push_panel_render(app, state);
        let focus = state
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .pending_panel_focus
            .take();
        if let Some(f) = focus {
            match f.as_str() {
                "task" => {
                    crate::eval_panel(app, "window.PANEL && PANEL.focusTask && PANEL.focusTask();")
                }
                "todo" => {
                    crate::eval_panel(app, "window.PANEL && PANEL.focusTodo && PANEL.focusTodo();")
                }
                _ => {}
            }
        }
        return;
    }

    if let Some(path_arr) = msg.get("path").and_then(|v| v.as_array()) {
        let path: Vec<usize> = path_arr
            .iter()
            .filter_map(|v| v.as_u64().map(|n| n as usize))
            .collect();
        let action = {
            let s = state.lock().unwrap_or_else(|e| e.into_inner());
            s.menu_actions
                .iter()
                .find(|(p, _)| *p == path)
                .map(|(_, a)| a.clone())
        };
        if let Some(act) = action {
            execute_menu_action(app, state, act);
        }
        return;
    }

    if let (Some(k), Some(v)) = (msg.get("set").and_then(|x| x.as_str()), msg.get("value")) {
        let js = format!("window.PC && PC.set({}, {});", json!(k), v);
        crate::eval_cat(app, &js);
        return;
    }

    if let Some(task) = msg.get("task").and_then(|v| v.as_str()) {
        let js = format!("window.PC && PC.setTask({});", json!(task));
        crate::eval_cat(app, &js);
        return;
    }

    if let Some(done) = msg.get("taskDone").and_then(|v| v.as_bool()) {
        let js = format!("window.PC && PC.answerTask({});", done);
        crate::eval_cat(app, &js);
        return;
    }

    if let Some(todo) = msg.get("todo") {
        let js = format!("window.PC && PC.todo({});", todo);
        crate::eval_cat(app, &js);
        return;
    }

    if let Some(id) = msg.get("ambient").and_then(|v| v.as_str()) {
        let lv = msg
            .get("level")
            .and_then(|v| v.as_u64())
            .unwrap_or(0)
            .min(100) as u32;
        {
            let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
            if lv == 0 {
                s.desktop.ambient_levels.remove(id);
            } else {
                s.desktop.ambient_levels.insert(id.to_string(), lv);
            }
            s.save_store();
        }
        sync_ambient_to_cat(app, state);
        push_panel_render(app, state);
        return;
    }

    if let Some(mix) = msg.get("ambientMix").and_then(|v| v.as_object()) {
        {
            let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
            s.desktop.ambient_levels.clear();
            for (k, v) in mix {
                let lv = v.as_u64().unwrap_or(0).min(100) as u32;
                if lv > 0 {
                    s.desktop.ambient_levels.insert(k.clone(), lv);
                }
            }
            s.save_store();
        }
        sync_ambient_to_cat(app, state);
        push_panel_render(app, state);
        return;
    }

    if let Some(sites) = msg.get("guardSites").and_then(|v| v.as_array()) {
        let list: Vec<String> = sites
            .iter()
            .filter_map(|v| v.as_str().map(|s| s.to_string()))
            .collect();
        {
            let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
            s.set_guard_sites(list);
            s.save_store();
        }
        push_panel_render(app, state);
        return;
    }

    if msg
        .get("refreshDoctor")
        .and_then(|v| v.as_bool())
        .unwrap_or(false)
    {
        state
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .refresh_doctor();
        push_panel_render(app, state);
        return;
    }

    if let Some(open) = msg.get("open").and_then(|v| v.as_str()) {
        let url = match open {
            "feature" => "https://github.com/rebizzz/openmoka/issues/new?labels=enhancement",
            "bug" => "https://github.com/rebizzz/openmoka/issues/new?labels=bug",
            "help" => "https://github.com/rebizzz/openmoka#readme",
            "site" => "https://github.com/rebizzz/openmoka",
            "releases" => "https://github.com/rebizzz/openmoka/releases",
            "license" => "https://github.com/rebizzz/openmoka/blob/main/LICENSE",
            _ => return,
        };
        open_url(url);
    }
}

pub fn execute_menu_action(app: &AppHandle, state: &Arc<Mutex<AppState>>, act: MenuAction) {
    match act {
        MenuAction::ToggleTimer => crate::eval_cat(app, "window.PC && PC.toggle();"),
        MenuAction::ResetTimer => crate::eval_cat(app, "window.PC && PC.reset();"),
        MenuAction::SkipTimer => crate::eval_cat(app, "window.PC && PC.skip();"),
        MenuAction::SetMode(m) => crate::eval_cat(app, &format!("window.PC && PC.mode('{}');", m)),
        MenuAction::ToggleShowCat => {
            let show = {
                let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                s.desktop.show_cat = !s.desktop.show_cat;
                s.save_store();
                s.desktop.show_cat
            };
            apply_cat_visibility(app, state, show);
            push_panel_render(app, state);
        }
        MenuAction::ToggleHideFullscreen => {
            {
                let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                s.desktop.hide_fullscreen = !s.desktop.hide_fullscreen;
                s.save_store();
            }
            push_panel_render(app, state);
        }
        MenuAction::SetSize(sz) => {
            {
                let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                let mut settings = s.pc_settings();
                if let Some(map) = settings.as_object_mut() {
                    map.insert("size".into(), Value::String(sz.to_string()));
                    s.store.insert("pc-settings".into(), settings.to_string());
                    s.save_store();
                }
            }
            apply_cat_size(app, state, sz);
            crate::eval_cat(app, &format!("window.PC && PC.set('size', '{}');", sz));
            push_panel_render(app, state);
        }
        MenuAction::MoveCatCorner => {
            {
                let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                s.desktop.cat_margin_right = 24;
                s.desktop.cat_margin_bottom = 24;
                s.save_store();
            }
            if let Some(win) = app.get_webview_window("cat") {
                #[cfg(target_os = "linux")]
                crate::platform_linux::move_cat_corner(&win, state);
                #[cfg(target_os = "windows")]
                crate::platform_win::move_cat_corner(&win, state);
                #[cfg(target_os = "macos")]
                crate::platform_mac::move_cat_corner(&win, state);
            }
        }
        MenuAction::SetCoat(c) => crate::eval_cat(app, &format!("window.PC && PC.coat('{}');", c)),
        MenuAction::SetAccessory(slot, val) => {
            crate::eval_cat(
                app,
                &format!("window.PC && PC.accessory('{}', '{}');", slot, val),
            );
        }
        MenuAction::ClearAccessories => {
            crate::eval_cat(app, "window.PC && PC.accessory('clear');");
        }
        MenuAction::SetDesk(k, v) => {
            crate::eval_cat(app, &format!("window.PC && PC.set('{}', '{}');", k, v));
        }
        MenuAction::SetLength(k, v) => {
            crate::eval_cat(app, &format!("window.PC && PC.set('{}', {});", k, v));
        }
        MenuAction::ApplyPreset(f, s, l) => {
            crate::eval_cat(
                app,
                &format!(
                    "window.PC && (PC.set('focus', {}), PC.set('short', {}), PC.set('long', {}));",
                    f, s, l
                ),
            );
        }
        MenuAction::SavePreset => {
            {
                let mut st = state.lock().unwrap_or_else(|e| e.into_inner());
                let f = st.setting_u32("focus", 25);
                let s = st.setting_u32("short", 5);
                let l = st.setting_u32("long", 15);
                let name = format!("Custom {}", st.desktop.custom_presets.len() + 1);
                st.desktop.custom_presets.push((name, f, s, l));
                st.save_store();
            }
            push_panel_render(app, state);
        }
        MenuAction::RemoveCustomPresets => {
            {
                let mut st = state.lock().unwrap_or_else(|e| e.into_inner());
                st.desktop.custom_presets.clear();
                st.save_store();
            }
            push_panel_render(app, state);
        }
        MenuAction::ToggleSetting(k) => {
            let default_on = !matches!(k, "auto" | "keypop");
            let cur = {
                let s = state.lock().unwrap_or_else(|e| e.into_inner());
                s.setting_bool(k, default_on)
            };
            crate::eval_cat(app, &format!("window.PC && PC.set('{}', {});", k, !cur));
        }
        MenuAction::SetKbSound(id) => {
            {
                let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                s.desktop.kb_sound = id.to_string();
                s.save_store();
            }
            push_panel_render(app, state);
        }
        MenuAction::ChooseCustomKbSound => {
            let app_c = app.clone();
            let state_c = state.clone();
            std::thread::spawn(move || {
                let (tx, rx) = std::sync::mpsc::sync_channel(1);
                let dialog_app = app_c.clone();
                if let Err(err) = dialog_app.run_on_main_thread(move || {
                    let picked = rfd::FileDialog::new()
                        .add_filter("Audio", crate::audio::AUDIO_EXTENSIONS)
                        .pick_file();
                    let _ = tx.send(picked);
                }) {
                    eprintln!("[audio] failed scheduling file picker on main thread: {err}");
                    return;
                }
                if let Ok(Some(path)) = rx.recv() {
                    match crate::audio::validate_custom_audio(&path) {
                        Ok(()) => {
                            let p_str = path.to_string_lossy().to_string();
                            {
                                let mut s = state_c.lock().unwrap_or_else(|e| e.into_inner());
                                s.desktop.kb_sound = "custom".into();
                                s.desktop.custom_sound_path = Some(p_str);
                                s.save_store();
                            }
                            push_panel_render(&app_c, &state_c);
                        }
                        Err(err) => {
                            eprintln!("[audio] rejected custom sound {}: {err}", path.display());
                        }
                    }
                }
            });
        }
        MenuAction::SetAmbientOff(id) => {
            {
                let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                s.desktop.ambient_levels.remove(id);
                s.save_store();
            }
            sync_ambient_to_cat(app, state);
            push_panel_render(app, state);
        }
        MenuAction::ToggleAmbientFocusOnly => {
            {
                let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                s.desktop.ambient_focus_only = !s.desktop.ambient_focus_only;
                s.save_store();
            }
            sync_ambient_to_cat(app, state);
            push_panel_render(app, state);
        }
        MenuAction::AmbientAllOff => {
            {
                let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                s.desktop.ambient_levels.clear();
                s.save_store();
            }
            sync_ambient_to_cat(app, state);
            push_panel_render(app, state);
        }
        MenuAction::ToggleShortcuts => {
            {
                let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                s.desktop.shortcuts = !s.desktop.shortcuts;
                s.save_store();
            }
            push_panel_render(app, state);
        }
        MenuAction::ToggleGuard => {
            {
                let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                s.desktop.guard_enabled = !s.desktop.guard_enabled;
                s.save_store();
            }
            push_panel_render(app, state);
        }
        MenuAction::SetGuardStyle(st) => {
            {
                let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                s.desktop.guard_style = st.to_string();
                s.save_store();
            }
            push_panel_render(app, state);
        }
        MenuAction::OpenEditSites => {
            crate::eval_panel(
                app,
                "window.PANEL && PANEL.openSitesEditor && PANEL.openSitesEditor();",
            );
        }
        MenuAction::SetDailyGoal(n) => {
            {
                let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                s.desktop.daily_goal = n;
                s.save_store();
            }
            push_panel_render(app, state);
        }
        MenuAction::ToggleOpenAtLogin => {
            let target = !state
                .lock()
                .unwrap_or_else(|e| e.into_inner())
                .desktop
                .open_at_login;
            let res: Result<(), String> = {
                #[cfg(target_os = "linux")]
                {
                    crate::platform_linux::set_autostart(target)
                }
                #[cfg(target_os = "windows")]
                {
                    crate::platform_win::set_autostart(target)
                }
                #[cfg(target_os = "macos")]
                {
                    crate::platform_mac::set_autostart(target)
                }
            };
            match res {
                Ok(()) => {
                    let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                    s.desktop.open_at_login = target;
                    s.save_store();
                }
                Err(err) => {
                    eprintln!("[autostart] failed updating open_at_login={target}: {err}");
                }
            }
            push_panel_render(app, state);
        }
        MenuAction::OpenPermissionHelp(kind) => {
            crate::eval_panel(
                app,
                &format!(
                    "window.PANEL && PANEL.showPermHelp && PANEL.showPermHelp('{}');",
                    kind
                ),
            );
        }
        MenuAction::Quit => {
            app.exit(0);
        }
    }
}

pub fn apply_cat_visibility(app: &AppHandle, state: &Arc<Mutex<AppState>>, show: bool) {
    let hidden_fs = state
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .cat_hidden_by_fullscreen;
    if let Some(win) = app.get_webview_window("cat") {
        if show && !hidden_fs {
            let _ = win.show();
        } else {
            let _ = win.hide();
        }
    }
}

pub fn handle_walk_message(app: &AppHandle, state: &Arc<Mutex<AppState>>, msg: Value) {
    let msg_type = msg.get("type").and_then(|v| v.as_str()).unwrap_or("");
    match msg_type {
        "left" => {
            crate::eval_cat(app, "window.PC && PC.swat('leave');");
        }
        "hit" => {
            crate::eval_cat(app, "window.PC && PC.swat('hit');");
            if let Err(err) = crate::guard::close_active_tab_verified(state) {
                eprintln!("[guard] tab close skipped/failed: {err}");
            }
        }
        "back" => {
            crate::eval_cat(app, "window.PC && PC.swat('back');");
        }
        "done" => {
            crate::eval_cat(app, "window.PC && PC.swat('done');");
            crate::guard::finish_swat();
            if let Some(win) = app.get_webview_window("walk") {
                let _ = win.hide();
            }
        }
        _ => {}
    }
}

fn is_allowed_external_url(url: &str) -> bool {
    url.starts_with("https://github.com/rebizzz/openmoka")
        && !url.bytes().any(|b| b.is_ascii_control() || b == b' ')
}

fn open_url(url: &str) {
    if !is_allowed_external_url(url) {
        eprintln!("[open_url] blocked non-allowlisted URL: {url}");
        return;
    }
    #[cfg(target_os = "linux")]
    if let Err(err) = std::process::Command::new("xdg-open").arg(url).spawn() {
        eprintln!("[open_url] xdg-open failed: {err}");
    }
    #[cfg(target_os = "windows")]
    if let Err(err) = crate::platform_win::open_external_url(url) {
        eprintln!("[open_url] {err}");
    }
    #[cfg(target_os = "macos")]
    if let Err(err) = std::process::Command::new("open").arg(url).spawn() {
        eprintln!("[open_url] open failed: {err}");
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn window_dims_match_scales() {
        assert_eq!(cat_window_dims("small"), (192.0, 189.0));
        assert_eq!(cat_window_dims("medium"), (240.0, 236.0));
        assert_eq!(cat_window_dims("large"), (300.0, 295.0));
    }

    #[test]
    fn panel_model_contains_all_expected_sections() {
        let test_path =
            std::env::temp_dir().join(format!("openmoka-panel-model-{}.json", std::process::id()));
        let mut s = AppState {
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
            config_path: test_path,
        };
        let model = s.build_panel_model();
        let arr = model.as_array().expect("panel model should be array");
        let titles: Vec<&str> = arr
            .iter()
            .filter_map(|v| v.get("t").and_then(|t| t.as_str()))
            .collect();
        for required in [
            "Coat",
            "Headwear",
            "Eyewear",
            "Neckwear",
            "Keyboard style",
            "Mouse style",
            "Clock style",
            "Timer preset",
            "Background sounds",
            "Doom-scroll guard",
            "Quit OpenMoka",
        ] {
            assert!(
                titles.iter().any(|t| t.starts_with(required)),
                "missing menu section: {required}"
            );
        }
    }

    #[test]
    fn save_atomic_writes_backup_and_recovers_corrupt_json() {
        let dir = std::env::temp_dir().join(format!("openmoka-store-test-{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).expect("create test dir");
        let store_path = dir.join("store.json");

        let mut st = AppState::load_from_path(store_path.clone());
        st.desktop.daily_goal = 9;
        st.save_store_sync().expect("first atomic save");
        st.desktop.daily_goal = 10;
        st.save_store_sync()
            .expect("second atomic save writes .bak");

        // Corrupt the primary file; load_from_path should fall back cleanly to `.bak`.
        fs::write(&store_path, "{broken json").expect("corrupt primary");
        let recovered = AppState::load_from_path(store_path.clone());
        assert_eq!(recovered.desktop.daily_goal, 9);

        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn validate_store_save_rejects_unknown_or_oversized() {
        assert!(is_valid_store_entry("pc-settings", "{}"));
        assert!(!is_valid_store_entry("pc-arbitrary", "{}"));
        let huge = "a".repeat(MAX_STORE_VALUE_BYTES + 1);
        assert!(!is_valid_store_entry("pc-log", &huge));
    }
}
