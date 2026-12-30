use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Condvar, Mutex, OnceLock};
use std::time::{Duration, Instant};
use tauri::{AppHandle, Manager};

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
                let kit_json = serde_json::to_string(&kit_val).unwrap_or_else(|_| "{}".into());

                crate::app::eval_cat(&app_c, &format!("window.PC && PC.swatAim({}, {});", dx, dy));
                crate::app::eval_cat(&app_c, "window.PC && PC.swat('warn');");
                std::thread::sleep(Duration::from_millis(24));

                let walk_js = format!(
                    "window.WALK && WALK.go({{ from: {{ x: {}, y: {} }}, target: {{ x: {}, y: {} }}, kit: {}, gentle: false, win: {{ x: {}, y: {} }} }});",
                    from_x, from_y, target_x, target_y, kit_json, wx, wy
                );
                if let Err(err) = walk_win.eval(&walk_js) {
                    eprintln!("[guard] walk eval failed: {err}");
                }
                std::thread::sleep(Duration::from_millis(16));
                let _ = walk_win.show();
                #[cfg(not(target_os = "linux"))]
                let _ = walk_win.set_ignore_cursor_events(true);
            }

            let (lock, cvar) = swat_signal();
            let mut guard = lock.lock().unwrap_or_else(|e| e.into_inner());
            let deadline = Instant::now() + Duration::from_millis(4500);
            while !*guard {
                let rem = deadline.saturating_duration_since(Instant::now());
                if rem.is_zero() {
                    crate::app::eval_walk(&app_c, "window.WALK && WALK.cancel && WALK.cancel();");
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
                    crate::app::eval_walk(&app_c, "window.WALK && WALK.cancel && WALK.cancel();");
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
