use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Condvar, Mutex, OnceLock};
use std::time::{Duration, Instant};
use tauri::{AppHandle, Manager};

use crate::ipc::events::{CatCommand, WalkCommand, WalkPoint, emit_cat, emit_walk};
use crate::platform;
use crate::state::AppState;

static SWATTING: AtomicBool = AtomicBool::new(false);
static SWAT_SIGNAL: OnceLock<(Mutex<bool>, Condvar)> = OnceLock::new();

fn swat_signal() -> &'static (Mutex<bool>, Condvar) {
    SWAT_SIGNAL.get_or_init(|| (Mutex::new(false), Condvar::new()))
}

pub fn is_swatting() -> bool {
    SWATTING.load(Ordering::Acquire)
}

pub fn finish_swat() {
    SWATTING.store(false, Ordering::Release);
    let (lock, cvar) = swat_signal();
    let mut done = lock.lock().unwrap_or_else(|e| e.into_inner());
    *done = true;
    cvar.notify_all();
}

struct SwatGuard;

impl SwatGuard {
    fn try_acquire() -> Option<Self> {
        if SWATTING.swap(true, Ordering::AcqRel) {
            return None;
        }
        let (lock, _) = swat_signal();
        *lock.lock().unwrap_or_else(|e| e.into_inner()) = false;
        Some(Self)
    }
}

impl Drop for SwatGuard {
    fn drop(&mut self) {
        finish_swat();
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

pub fn trigger_swat(app: &AppHandle, state: &Arc<Mutex<AppState>>, coat: &str) {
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
            if let Some(walk_win) = app_c.get_webview_window("walk") {
                #[cfg(not(target_os = "linux"))]
                {
                    let mon_opt = app_c
                        .get_webview_window("cat")
                        .and_then(|c| c.current_monitor().ok().flatten())
                        .or_else(|| walk_win.current_monitor().ok().flatten())
                        .or_else(|| walk_win.primary_monitor().ok().flatten());
                    if let Some(mon) = mon_opt {
                        let sf = mon.scale_factor().max(0.1);
                        let _ = walk_win.set_position(tauri::LogicalPosition::new(
                            mon.position().x as f64 / sf,
                            mon.position().y as f64 / sf,
                        ));
                        let _ = walk_win.set_size(tauri::LogicalSize::new(
                            mon.size().width as f64 / sf,
                            mon.size().height as f64 / sf,
                        ));
                    }
                }
                let (wx, wy, ww, wh) = if let Some(cat_win) = app_c.get_webview_window("cat") {
                    platform::cat_screen_rect(&cat_win, &state_c)
                } else {
                    (1100, 500, 240, 236)
                };

                let (raw_tx, raw_ty) = {
                    #[cfg(target_os = "linux")]
                    {
                        if let Some((bx, by, bw, _bh)) = platform::linux::active_window_rect() {
                            (bx + (bw / 3).clamp(120, 420), by + 54)
                        } else {
                            ((wx - 360).max(160), 64)
                        }
                    }
                    #[cfg(not(target_os = "linux"))]
                    {
                        ((wx - 360).max(160), 64)
                    }
                };
                let (target_x, target_y) = {
                    #[cfg(target_os = "linux")]
                    {
                        if let Some(mon) = app_c
                            .get_webview_window("cat")
                            .and_then(|c| platform::linux::monitor_logical_rect(&c))
                        {
                            let min_x = mon.x.round() as i32 + 40;
                            let max_x = (mon.x + mon.w).round() as i32 - 40;
                            let min_y = mon.y.round() as i32 + 32;
                            let max_y = (mon.y + mon.h).round() as i32 - 40;
                            (
                                raw_tx.clamp(min_x.min(max_x), max_x),
                                raw_ty.clamp(min_y.min(max_y), max_y),
                            )
                        } else {
                            (raw_tx, raw_ty)
                        }
                    }
                    #[cfg(not(target_os = "linux"))]
                    {
                        (raw_tx, raw_ty)
                    }
                };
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
                platform::show_walk_overlay(&walk_win);
                #[cfg(not(target_os = "linux"))]
                let _ = walk_win.set_ignore_cursor_events(true);
                std::thread::sleep(Duration::from_millis(32));

                emit_walk(
                    &app_c,
                    WalkCommand::Go {
                        from: WalkPoint {
                            x: from_x as f64,
                            y: from_y as f64,
                        },
                        target: WalkPoint {
                            x: target_x as f64,
                            y: target_y as f64,
                        },
                        kit: kit_val,
                        gentle: false,
                        win: WalkPoint {
                            x: wx as f64,
                            y: wy as f64,
                        },
                    },
                );
            }

            let (lock, cvar) = swat_signal();
            let mut guard = lock.lock().unwrap_or_else(|e| e.into_inner());
            let deadline = Instant::now() + Duration::from_millis(4500);
            while !*guard {
                let rem = deadline.saturating_duration_since(Instant::now());
                if rem.is_zero() {
                    emit_walk(&app_c, WalkCommand::Cancel);
                    if let Some(w) = app_c.get_webview_window("walk") {
                        let _ = w.hide();
                    }
                    break;
                }
                let (next_g, timeout_res) = cvar
                    .wait_timeout(guard, rem)
                    .unwrap_or_else(|e| e.into_inner());
                guard = next_g;
                if timeout_res.timed_out() && !*guard {
                    emit_walk(&app_c, WalkCommand::Cancel);
                    if let Some(w) = app_c.get_webview_window("walk") {
                        let _ = w.hide();
                    }
                    break;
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
