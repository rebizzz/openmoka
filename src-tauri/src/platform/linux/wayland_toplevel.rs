use std::collections::HashMap;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Mutex, OnceLock};
use wayland_protocols_wlr::foreign_toplevel::v1::client::zwlr_foreign_toplevel_handle_v1::State as ForeignState;

static HAS_TOPLEVEL_MGR: AtomicBool = AtomicBool::new(false);

#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct ToplevelSnapshot {
    pub app_id: String,
    pub title: String,
    pub activated: bool,
    pub fullscreen: bool,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub enum ToplevelSupport {
    Unsupported,
    ManagerReady,
    Active {
        app_id: String,
        title: String,
        fullscreen: bool,
    },
}

static ACTIVE_TOPLEVEL: OnceLock<Mutex<Option<ToplevelSnapshot>>> = OnceLock::new();

fn active_toplevel_slot() -> &'static Mutex<Option<ToplevelSnapshot>> {
    ACTIVE_TOPLEVEL.get_or_init(|| Mutex::new(None))
}

fn read_active_snapshot(slot: &Mutex<Option<ToplevelSnapshot>>) -> Option<ToplevelSnapshot> {
    slot.lock().unwrap_or_else(|e| e.into_inner()).clone()
}

pub(super) fn set_manager_ready(ready: bool) {
    HAS_TOPLEVEL_MGR.store(ready, Ordering::Release);
}

pub(super) fn store_active_toplevel(active: Option<ToplevelSnapshot>) {
    let mut slot = active_toplevel_slot()
        .lock()
        .unwrap_or_else(|e| e.into_inner());
    *slot = active;
}

pub fn toplevel_support() -> ToplevelSupport {
    if !HAS_TOPLEVEL_MGR.load(Ordering::Acquire) {
        return ToplevelSupport::Unsupported;
    }
    match read_active_snapshot(active_toplevel_slot()) {
        Some(s) => ToplevelSupport::Active {
            app_id: s.app_id,
            title: s.title,
            fullscreen: s.fullscreen,
        },
        None => ToplevelSupport::ManagerReady,
    }
}

pub fn active_toplevel() -> Option<(String, String, bool)> {
    match toplevel_support() {
        ToplevelSupport::Active {
            app_id,
            title,
            fullscreen,
        } => Some((app_id, title, fullscreen)),
        _ => None,
    }
}

fn parse_toplevel_state(raw: &[u8]) -> (bool, bool) {
    let mut activated = false;
    let mut fullscreen = false;
    for &chunk in raw.as_chunks::<4>().0 {
        let code = u32::from_ne_bytes(chunk);
        match ForeignState::try_from(code) {
            Ok(ForeignState::Activated) => activated = true,
            Ok(ForeignState::Fullscreen) => fullscreen = true,
            Ok(_) | Err(_) => {}
        }
    }
    (activated, fullscreen)
}

#[derive(Default)]
pub(super) struct ToplevelTracker {
    pending: HashMap<u32, ToplevelSnapshot>,
    committed: HashMap<u32, ToplevelSnapshot>,
}

impl ToplevelTracker {
    fn entry_pending(&mut self, key: u32) -> &mut ToplevelSnapshot {
        self.pending
            .entry(key)
            .or_insert_with(|| self.committed.get(&key).cloned().unwrap_or_default())
    }

    pub(super) fn set_title(&mut self, key: u32, title: &str) {
        self.entry_pending(key).title = title.to_lowercase();
    }

    pub(super) fn set_app_id(&mut self, key: u32, app_id: &str) {
        self.entry_pending(key).app_id = app_id.to_lowercase();
    }

    pub(super) fn set_state(&mut self, key: u32, raw: &[u8]) {
        let (activated, fullscreen) = parse_toplevel_state(raw);
        let entry = self.entry_pending(key);
        entry.activated = activated;
        entry.fullscreen = fullscreen;
    }

    pub(super) fn commit(&mut self, key: u32) -> Option<ToplevelSnapshot> {
        if let Some(snap) = self.pending.remove(&key) {
            self.committed.insert(key, snap);
        }
        self.active()
    }

    pub(super) fn close(&mut self, key: u32) -> Option<ToplevelSnapshot> {
        self.pending.remove(&key);
        self.committed.remove(&key);
        self.active()
    }

    fn active(&self) -> Option<ToplevelSnapshot> {
        self.committed
            .values()
            .filter(|t| t.activated)
            .max_by_key(|t| (!t.app_id.is_empty() || !t.title.is_empty()) as u8)
            .cloned()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn encode_states(vals: &[u32]) -> Vec<u8> {
        vals.iter().flat_map(|v| v.to_ne_bytes()).collect()
    }

    #[test]
    fn parse_toplevel_state_decodes_activated_fullscreen_and_ignores_unknown() {
        assert_eq!(
            parse_toplevel_state(&encode_states(&[2, 3, 99])),
            (true, true)
        );
        assert_eq!(
            parse_toplevel_state(&encode_states(&[0, 1])),
            (false, false)
        );
        assert_eq!(parse_toplevel_state(&encode_states(&[2])), (true, false));
        assert_eq!(parse_toplevel_state(&encode_states(&[3])), (false, true));
        assert_eq!(parse_toplevel_state(&[1, 2, 3]), (false, false));
    }

    #[test]
    fn toplevel_tracker_commits_atomically_on_done_and_clears_on_closed() {
        let mut tracker = ToplevelTracker::default();
        tracker.set_app_id(10, "Brave-browser");
        tracker.set_title(10, "Instagram");
        tracker.set_state(10, &encode_states(&[2]));
        assert_eq!(tracker.active(), None);

        let committed = tracker.commit(10).expect("should activate on Done");
        assert_eq!(committed.app_id, "brave-browser");
        assert_eq!(committed.title, "instagram");
        assert!(committed.activated);
        assert!(!committed.fullscreen);

        tracker.set_state(10, &encode_states(&[2, 3]));
        assert!(
            !tracker
                .active()
                .expect("committed remains active")
                .fullscreen
        );

        let after_second_done = tracker.commit(10).expect("should update on Done");
        assert!(after_second_done.fullscreen);

        assert_eq!(tracker.close(10), None);
    }

    #[test]
    fn active_toplevel_slot_recovers_after_poison() {
        let slot = Mutex::new(Some(ToplevelSnapshot {
            app_id: "firefox".into(),
            title: "youtube".into(),
            activated: true,
            fullscreen: true,
        }));
        let _ = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
            let _g = slot.lock().expect("acquire lock before poison panic");
            panic!("intentional poison test");
        }));
        let recovered = read_active_snapshot(&slot).expect("poisoned mutex recovers");
        assert_eq!(recovered.app_id, "firefox");
        assert!(recovered.fullscreen);
    }
}
