use std::sync::{Arc, Condvar, Mutex, OnceLock};
use std::time::{Duration, Instant};
use tauri::{AppHandle, Manager};

use crate::ipc::events::{CatCommand, WalkCommand, WalkPoint, emit_cat, emit_walk};
use crate::platform;
use crate::state::AppState;

const MIN_WALK_DONE_AGE: Duration = Duration::from_millis(600);
const SWAT_DEADLINE: Duration = Duration::from_millis(4500);

#[derive(Default)]
struct SwatState {
    active: bool,
    done: bool,
    generation: u64,
    started: Option<Instant>,
}

static SWAT_SIGNAL: OnceLock<(Mutex<SwatState>, Condvar)> = OnceLock::new();

fn swat_signal() -> &'static (Mutex<SwatState>, Condvar) {
    SWAT_SIGNAL.get_or_init(|| (Mutex::new(SwatState::default()), Condvar::new()))
}

pub fn is_swatting() -> bool {
    swat_signal()
        .0
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .active
}

fn finish_swat_generation(generation: u64) {
    let (lock, cvar) = swat_signal();
    let mut state = lock.lock().unwrap_or_else(|e| e.into_inner());
    if state.generation == generation && state.active {
        state.active = false;
        state.done = true;
        cvar.notify_all();
    }
}

pub fn finish_swat_from_walk(app: &AppHandle) -> bool {
    let finished = {
        let (lock, cvar) = swat_signal();
        let mut state = lock.lock().unwrap_or_else(|e| e.into_inner());
        let recent = state
            .started
            .map(|started| started.elapsed() < MIN_WALK_DONE_AGE)
            .unwrap_or(true);
        if !state.active || recent {
            false
        } else {
            state.active = false;
            state.done = true;
            state.generation = state.generation.wrapping_add(1);
            cvar.notify_all();
            true
        }
    };
    if finished && let Some(win) = app.get_webview_window("walk") {
        let _ = win.hide();
    }
    finished
}

pub fn cancel_swat(app: &AppHandle) {
    let cancelled = {
        let (lock, cvar) = swat_signal();
        let mut state = lock.lock().unwrap_or_else(|e| e.into_inner());
        if state.active {
            state.active = false;
            state.done = true;
            state.generation = state.generation.wrapping_add(1);
            cvar.notify_all();
            true
        } else {
            false
        }
    };
    if !cancelled {
        return;
    }
    emit_walk(app, WalkCommand::Cancel);
    emit_cat(
        app,
        CatCommand::Swat {
            stage: "done".into(),
        },
    );
    if let Some(win) = app.get_webview_window("walk") {
        let _ = win.hide();
    }
}

struct SwatGuard {
    generation: u64,
}

impl SwatGuard {
    fn try_acquire() -> Option<Self> {
        let (lock, _) = swat_signal();
        let mut state = lock.lock().unwrap_or_else(|e| e.into_inner());
        if state.active {
            return None;
        }
        state.active = true;
        state.done = false;
        state.generation = state.generation.wrapping_add(1);
        state.started = Some(Instant::now());
        Some(Self {
            generation: state.generation,
        })
    }
}

impl Drop for SwatGuard {
    fn drop(&mut self) {
        finish_swat_generation(self.generation);
    }
}

fn coat_vars(coat: &str) -> &'static str {
    match coat {
        "tuxedo" => "--c-leg:#141318;--c-paw:#F7F5F0;--c-sheen:rgba(255,255,255,.14)",
        "ginger" => "--c-leg:#E58A3A;--c-paw:#E58A3A;--c-sheen:rgba(255,236,210,.5)",
        "tabby" | "longhair" => "--c-leg:#8C939E;--c-paw:#8C939E;--c-sheen:rgba(255,255,255,.4)",
        "calico" => {
            "--c-leg:#F6F3EE;--c-paw:#F6F3EE;--c-sheen:rgba(140,125,110,.3);--patch-warm:#D18B4D;--patch-dark:#30282B"
        }
        "white" => "--c-leg:#F6F3EE;--c-paw:#F6F3EE;--c-sheen:rgba(140,125,110,.3)",
        "tortoiseshell" => {
            "--c-leg:#141318;--c-paw:#141318;--c-sheen:rgba(255,255,255,.14);--patch-warm:#B87545;--patch-dark:#885339"
        }
        "siamese" => "--c-leg:#4E3A2F;--c-paw:#4E3A2F;--c-sheen:rgba(255,255,255,.35)",
        "blue" => "--c-leg:#7D8B9E;--c-paw:#7D8B9E;--c-sheen:rgba(255,255,255,.32)",
        _ => "--c-leg:#141318;--c-paw:#141318;--c-sheen:rgba(255,255,255,.14)",
    }
}

pub fn trigger_swat(app: &AppHandle, state: &Arc<Mutex<AppState>>, coat: &str, fast: bool) {
    let Some(swat_guard) = SwatGuard::try_acquire() else {
        return;
    };

    let app_c = app.clone();
    let state_c = state.clone();
    let coat = coat.to_owned();
    let vars = coat_vars(&coat).to_string();
    if let Err(err) = std::thread::Builder::new()
        .name("openmoka-swat".into())
        .spawn(move || {
            let _swat_guard = swat_guard;
            let cat_win = app_c.get_webview_window("cat");
            let walk_win = app_c.get_webview_window("walk");
            let (ox, oy, ow, oh) = match (&walk_win, &cat_win) {
                (Some(walk), Some(cat)) => platform::prepare_walk_overlay(walk, cat),
                _ => (0.0, 0.0, 1920.0, 1080.0),
            };
            let (wx, wy, ww, wh) = cat_win
                .as_ref()
                .map(|cat| platform::cat_screen_rect(cat, &state_c))
                .unwrap_or((1100, 500, 240, 236));

            let active_rect = match cat_win.as_ref() {
                Some(cat) => platform::active_window_rect(cat),
                None => None,
            };
            let (raw_tx, raw_ty) = if let Some((bx, by, bw, bh)) = active_rect {
                (
                    bx + (bw / 3).clamp(120, 420),
                    by + (bh / 8).clamp(40, 90),
                )
            } else if wx > ox.round() as i32 + (ow / 2.0).round() as i32 {
                (wx - (ww / 3), oy.round() as i32 + (oh * 0.12) as i32)
            } else {
                (wx + ww + (ww / 3), oy.round() as i32 + (oh * 0.12) as i32)
            };
            let min_x = ox.round() as i32 + 40;
            let max_x = (ox + ow).round() as i32 - 40;
            let min_y = oy.round() as i32 + 32;
            let max_y = (oy + oh).round() as i32 - 40;
            let raw_tx = raw_tx.clamp(min_x.min(max_x), max_x);
            let raw_ty = raw_ty.clamp(min_y.min(max_y), max_y);
            let target_x = raw_tx;
            let target_y = raw_ty;

            let from_x = wx + ww / 2;
            let from_y = wy + wh / 2;
            let dx = target_x - from_x;
            let dy = target_y - from_y;

            let kit_val = {
                let cached = state_c
                    .lock()
                    .unwrap_or_else(|e| e.into_inner())
                    .walk_kit
                    .clone();
                if let Some(mut v) = cached {
                    if v.get("vars")
                        .and_then(|s| s.as_str())
                        .unwrap_or("")
                        .is_empty()
                    {
                        v["vars"] = serde_json::Value::String(vars.clone());
                    }
                    v
                } else {
                    serde_json::json!({
                        "vars": vars,
                        "coat": coat,
                        "rect": { "x": 18.0, "y": 14.0, "w": (ww as f64) * 0.85, "h": (ww as f64) * 0.85 * 312.0 / 316.0 },
                        "paws": { "L": { "x": 134, "y": 265 }, "R": { "x": 184, "y": 265 } }
                    })
                }
            };
            emit_cat(
                &app_c,
                CatCommand::SwatAim {
                    dx: dx as f64,
                    dy: dy as f64,
                },
            );
            emit_cat(
                &app_c,
                CatCommand::Swat {
                    stage: "warn".into(),
                },
            );
            if let Some(walk_win) = walk_win {
                platform::show_walk_overlay(&walk_win);
                #[cfg(not(target_os = "linux"))]
                let _ = walk_win.set_ignore_cursor_events(true);
                std::thread::sleep(Duration::from_millis(32));

                emit_walk(
                    &app_c,
                    WalkCommand::Go {
                        from: WalkPoint {
                            x: from_x as f64 - ox,
                            y: from_y as f64 - oy,
                        },
                        target: WalkPoint {
                            x: target_x as f64 - ox,
                            y: target_y as f64 - oy,
                        },
                        kit: kit_val,
                        gentle: false,
                        fast,
                        win: WalkPoint {
                            x: wx as f64 - ox,
                            y: wy as f64 - oy,
                        },
                    },
                );
            }

            let (lock, cvar) = swat_signal();
            let mut timed_out = false;
            {
                let mut guard = lock.lock().unwrap_or_else(|e| e.into_inner());
                let deadline = Instant::now() + SWAT_DEADLINE;
                while !guard.done {
                    let rem = deadline.saturating_duration_since(Instant::now());
                    if rem.is_zero() {
                        timed_out = true;
                        break;
                    }
                    let (next, timeout_res) = cvar
                        .wait_timeout(guard, rem)
                        .unwrap_or_else(|e| e.into_inner());
                    guard = next;
                    if timeout_res.timed_out() && !guard.done {
                        timed_out = true;
                        break;
                    }
                }
            }
            if timed_out {
                emit_walk(&app_c, WalkCommand::Cancel);
                emit_cat(
                    &app_c,
                    CatCommand::Swat {
                        stage: "done".into(),
                    },
                );
                if let Some(w) = app_c.get_webview_window("walk") {
                    let _ = w.hide();
                }
            }
        })
    {
        eprintln!("[guard] failed spawning swat thread: {err}");
    }
}

#[cfg(test)]
mod tests {
    use super::coat_vars;
    use crate::state::COATS;

    #[test]
    fn guard_coat_vars_covers_all_defined_coats() {
        for (id, _) in COATS {
            let css = coat_vars(id);
            assert!(css.contains("--c-leg:"), "missing --c-leg for {id}");
        }
    }
}
