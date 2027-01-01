mod close_tab;
mod detect;
mod matching;
mod swat;

use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};
use tauri::{AppHandle, Manager};

use crate::input::{recent_scroll_burst, reset_scroll_burst};
use crate::ipc::events::{CatCommand, emit_cat};
use crate::platform;
use crate::state::{AppState, apply_cat_visibility};

pub use close_tab::close_active_tab_verified;
#[cfg(target_os = "linux")]
pub(crate) use detect::{should_use_x11_window_fallback, x11_is_fullscreen, x11_window_rect};
pub use swat::{cancel_swat, finish_swat_from_walk};

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum GuardPhase {
    Idle,
    Watching { ticks: u32 },
    Warned { since: Instant },
    Cooldown { until: Instant },
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum GuardAction {
    None,
    WarnNono,
    Swat,
}

fn step_guard(phase: &mut GuardPhase, style: &str, scroll_burst: u64, now: Instant) -> GuardAction {
    if let GuardPhase::Cooldown { until } = *phase {
        if now < until {
            return GuardAction::None;
        }
        *phase = GuardPhase::Idle;
    }

    if let GuardPhase::Warned { since } = *phase {
        if style != "warn" {
            *phase = GuardPhase::Idle;
        } else if now.saturating_duration_since(since) >= Duration::from_secs(3) {
            *phase = GuardPhase::Cooldown {
                until: now + Duration::from_secs(3),
            };
            return GuardAction::Swat;
        } else {
            return GuardAction::None;
        }
    }

    let triggered = if scroll_burst >= 4 {
        true
    } else {
        let next_ticks = match *phase {
            GuardPhase::Watching { ticks } => ticks.saturating_add(1),
            _ => 1,
        };
        *phase = GuardPhase::Watching { ticks: next_ticks };
        let needed = if style == "strict" { 2 } else { 4 };
        next_ticks >= needed
    };

    if !triggered {
        return GuardAction::None;
    }

    if style == "gentle" {
        *phase = GuardPhase::Cooldown {
            until: now + Duration::from_secs(2),
        };
        return GuardAction::WarnNono;
    }

    if style == "warn" {
        *phase = GuardPhase::Warned { since: now };
        return GuardAction::WarnNono;
    }

    *phase = GuardPhase::Cooldown {
        until: now + Duration::from_secs(3),
    };
    GuardAction::Swat
}

pub fn start_guard_loop(app: AppHandle, state: Arc<Mutex<AppState>>) {
    std::thread::spawn(move || {
        let mut phase = GuardPhase::Idle;
        let mut misses: u32 = 0;
        let mut fs_pending = 0u32;

        loop {
            std::thread::sleep(Duration::from_millis(700));

            let (hide_fs, prev_hidden) = {
                let s = state.lock().unwrap_or_else(|e| e.into_inner());
                (s.desktop.hide_fullscreen, s.cat_hidden_by_fullscreen)
            };
            if hide_fs {
                let fs = app
                    .get_webview_window("cat")
                    .map(|win| platform::is_active_window_fullscreen(&win))
                    .unwrap_or(false);
                if fs != prev_hidden {
                    fs_pending = fs_pending.saturating_add(1);
                    let needed = if fs { 1 } else { 2 };
                    if fs_pending >= needed {
                        fs_pending = 0;
                        {
                            let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                            s.cat_hidden_by_fullscreen = fs;
                        }
                        apply_cat_visibility(&app, &state);
                    }
                } else {
                    fs_pending = 0;
                }
            } else if prev_hidden {
                fs_pending = 0;
                {
                    let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                    s.cat_hidden_by_fullscreen = false;
                }
                apply_cat_visibility(&app, &state);
            }

            let (running_focus, guard_on, style, sites, coat) = {
                let s = state.lock().unwrap_or_else(|e| e.into_inner());
                (
                    s.live.mode == "focus" && s.live.running,
                    s.desktop.guard_enabled,
                    s.desktop.guard_style.clone(),
                    s.desktop.guard_sites.clone(),
                    s.setting_str("coat", "black"),
                )
            };

            if !running_focus || !guard_on {
                phase = GuardPhase::Idle;
                misses = 0;
                reset_scroll_burst();
                if swat::is_swatting() {
                    swat::cancel_swat(&app);
                }
                continue;
            }
            if swat::is_swatting() {
                continue;
            }

            let detected = detect::active_browser_title();
            let matched = detected
                .as_ref()
                .map(|(app_id, title)| matching::matches_distraction(app_id, title, &sites))
                .unwrap_or(false);
            if !matched {
                if matches!(phase, GuardPhase::Cooldown { .. }) {
                    continue;
                }
                misses = misses.saturating_add(1);
                if misses >= 2 {
                    phase = GuardPhase::Idle;
                }
                continue;
            }
            misses = 0;

            match step_guard(&mut phase, &style, recent_scroll_burst(), Instant::now()) {
                GuardAction::None => {}
                GuardAction::WarnNono => {
                    reset_scroll_burst();
                    emit_cat(
                        &app,
                        CatCommand::Swat {
                            stage: "nono".into(),
                        },
                    );
                }
                GuardAction::Swat => {
                    reset_scroll_burst();
                    swat::trigger_swat(&app, &state, &coat, style == "strict");
                }
            }
        }
    });
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn guard_state_machine_handles_warn_strict_gentle_and_cooldown() {
        let t0 = Instant::now();
        let mut phase = GuardPhase::Idle;
        for i in 0..3 {
            assert_eq!(
                step_guard(&mut phase, "warn", 0, t0 + Duration::from_millis(i * 700)),
                GuardAction::None
            );
        }
        assert_eq!(
            step_guard(&mut phase, "warn", 0, t0 + Duration::from_secs(3)),
            GuardAction::WarnNono
        );
        assert_eq!(
            step_guard(&mut phase, "warn", 0, t0 + Duration::from_secs(4)),
            GuardAction::None
        );
        assert_eq!(
            step_guard(&mut phase, "warn", 0, t0 + Duration::from_secs(7)),
            GuardAction::Swat
        );
        assert_eq!(
            step_guard(&mut phase, "warn", 5, t0 + Duration::from_secs(8)),
            GuardAction::None
        );
        assert_eq!(
            step_guard(&mut phase, "strict", 0, t0 + Duration::from_secs(11)),
            GuardAction::None
        );
        assert_eq!(
            step_guard(&mut phase, "strict", 0, t0 + Duration::from_secs(12)),
            GuardAction::Swat
        );
    }
}
