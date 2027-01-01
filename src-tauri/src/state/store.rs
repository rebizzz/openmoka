use serde_json::json;
use std::collections::HashMap;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::OnceLock;
use std::sync::mpsc::{self, Sender};
use std::time::Duration;
use tauri::{AppHandle, Manager};

use super::config::DesktopConfig;
use crate::util::atomic_write::save_atomic;

pub const MAX_STORE_VALUE_BYTES: usize = 512 * 1024;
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

#[cfg(test)]
pub fn is_valid_store_entry(key: &str, value: &str) -> bool {
    STORE_ALLOWED_KEYS.contains(&key) && value.len() <= MAX_STORE_VALUE_BYTES
}

/// Validates a store save and trims append-only arrays before they exceed the limit.
/// Returns an error only when the key is unknown or cannot be reduced under the cap.
pub fn prepare_store_value(key: &str, value: String) -> Result<String, String> {
    if !STORE_ALLOWED_KEYS.contains(&key) {
        return Err(format!("unknown store key: {key}"));
    }
    if value.len() <= MAX_STORE_VALUE_BYTES {
        return Ok(value);
    }
    if matches!(key, "pc-log" | "pc-todos") {
        let mut arr: Vec<serde_json::Value> =
            serde_json::from_str(&value).map_err(|e| format!("invalid array JSON: {e}"))?;
        while !arr.is_empty() {
            let encoded = serde_json::to_string(&arr).map_err(|e| e.to_string())?;
            if encoded.len() <= MAX_STORE_VALUE_BYTES {
                return Ok(encoded);
            }
            let remove_count = (arr.len() / 4).max(1).min(arr.len());
            arr.drain(0..remove_count);
        }
        return Ok("[]".to_string());
    }
    Err(format!(
        "store value for {key} exceeds {} bytes",
        MAX_STORE_VALUE_BYTES
    ))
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
                            if let Some((path, bytes)) = pending.take()
                                && let Err(err) = save_atomic(&path, &bytes)
                            {
                                eprintln!("[store] atomic write failed: {err}");
                            }
                            let _ = ack.send(());
                        }
                        Err(mpsc::RecvTimeoutError::Timeout) => {
                            if let Some((path, bytes)) = pending.take()
                                && let Err(err) = save_atomic(&path, &bytes)
                            {
                                eprintln!("[store] atomic write failed: {err}");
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

pub fn enqueue_store_write(path: PathBuf, bytes: Vec<u8>) {
    let _ = store_writer_tx().send(StoreWriteMsg::Write { path, bytes });
}

pub fn flush_store_on_exit(app: &AppHandle) {
    if let Some(shared) = app.try_state::<crate::app::SharedState>() {
        let payload = {
            let mut s = shared.0.lock().unwrap_or_else(|e| e.into_inner());
            s.sync_desktop_to_store();
            serde_json::to_string_pretty(&s.store)
                .ok()
                .map(|data| (s.config_path.clone(), data.into_bytes()))
        };
        if let Some((path, bytes)) = payload {
            enqueue_store_write(path, bytes);
        }
    }
    let (ack_tx, ack_rx) = mpsc::sync_channel(1);
    if store_writer_tx().send(StoreWriteMsg::Flush(ack_tx)).is_ok() {
        let _ = ack_rx.recv_timeout(Duration::from_secs(2));
    }
}

pub fn load_store_map(config_path: &Path) -> (HashMap<String, String>, DesktopConfig) {
    let load_json = |p: &Path| -> Option<HashMap<String, String>> {
        let text = fs::read_to_string(p).ok()?;
        serde_json::from_str::<HashMap<String, String>>(&text).ok()
    };

    let store_opt = load_json(config_path).or_else(|| {
        let mut bak_name = config_path.as_os_str().to_os_string();
        bak_name.push(".bak");
        let bak = PathBuf::from(bak_name);
        if bak.exists() {
            eprintln!(
                "[store] {} corrupt/unreadable; checking backup {}",
                config_path.display(),
                bak.display()
            );
            let recovered = load_json(&bak)?;
            if let Err(err) = fs::copy(&bak, config_path) {
                eprintln!(
                    "[store] recovered backup but could not restore {}: {err}",
                    config_path.display()
                );
            }
            Some(recovered)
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
    (store, desktop)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::state::AppState;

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

        fs::write(&store_path, "{broken json").expect("corrupt primary");
        let recovered = AppState::load_from_path(store_path);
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

    #[test]
    fn load_store_map_inserts_defaults_and_parses_desktop_config() {
        let dir =
            std::env::temp_dir().join(format!("openmoka-store-load-test-{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).expect("create test dir");
        let path = dir.join("store.json");

        // Missing file still yields valid default settings.
        let (store, desktop) = load_store_map(&path);
        assert!(store.contains_key("pc-settings"));
        assert_eq!(desktop.daily_goal, 4);
        assert_eq!(desktop.guard_style, "warn");

        let desktop_cfg = DesktopConfig {
            daily_goal: 8,
            guard_style: "strict".into(),
            guard_sites: vec!["youtube.com".into()],
            ..DesktopConfig::default()
        };
        let payload = json!({
            "pc-settings": "{\"focus\":50}",
            "pc-task": "\"Ship it\"",
            "pc-desktop": serde_json::to_string(&desktop_cfg).expect("serialize desktop"),
        });
        fs::write(
            &path,
            serde_json::to_vec(&payload).expect("serialize store"),
        )
        .expect("write store");
        let (store, desktop) = load_store_map(&path);
        assert_eq!(
            store.get("pc-task").map(String::as_str),
            Some("\"Ship it\"")
        );
        assert_eq!(
            store.get("pc-settings").map(String::as_str),
            Some("{\"focus\":50}")
        );
        assert_eq!(desktop.daily_goal, 8);
        assert_eq!(desktop.guard_style, "strict");
        assert_eq!(desktop.guard_sites, vec!["youtube.com".to_string()]);
        let _ = fs::remove_dir_all(&dir);
    }
}
