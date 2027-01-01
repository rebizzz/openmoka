use std::cell::RefCell;
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{Arc, Mutex};
use tauri::WebviewWindow;

use gtk::glib;
use gtk::prelude::WidgetExtManual;
use wayland_client::protocol::wl_registry;
use wayland_client::{Connection, Dispatch, EventQueue, Proxy, QueueHandle};
use wayland_protocols::wp::relative_pointer::zv1::client::{
    zwp_relative_pointer_manager_v1::ZwpRelativePointerManagerV1,
    zwp_relative_pointer_v1::{self, ZwpRelativePointerV1},
};
use wayland_protocols_wlr::foreign_toplevel::v1::client::{
    zwlr_foreign_toplevel_handle_v1::{self, ZwlrForeignToplevelHandleV1},
    zwlr_foreign_toplevel_manager_v1::{self, ZwlrForeignToplevelManagerV1},
};

use super::wayland_ffi;
use super::wayland_toplevel::{self, ToplevelTracker};
pub use super::wayland_toplevel::{ToplevelSupport, active_toplevel, toplevel_support};
use crate::state::AppState;

static NATIVE_DRAG_ACTIVE: AtomicBool = AtomicBool::new(false);
static DRAG_GEN: AtomicU64 = AtomicU64::new(0);

#[derive(Default)]
struct DragQueueState {
    rel_mgr: Option<ZwpRelativePointerManagerV1>,
    toplevel_mgr: Option<ZwlrForeignToplevelManagerV1>,
    tracker: ToplevelTracker,
    pending_dx: f64,
    pending_dy: f64,
}

impl Dispatch<wl_registry::WlRegistry, ()> for DragQueueState {
    fn event(
        state: &mut Self,
        reg: &wl_registry::WlRegistry,
        event: wl_registry::Event,
        _: &(),
        _: &Connection,
        qh: &QueueHandle<Self>,
    ) {
        if let wl_registry::Event::Global {
            name,
            interface,
            version,
        } = event
        {
            if interface == ZwpRelativePointerManagerV1::interface().name {
                let mgr =
                    reg.bind::<ZwpRelativePointerManagerV1, _, _>(name, version.min(1), qh, ());
                state.rel_mgr = Some(mgr);
            } else if interface == ZwlrForeignToplevelManagerV1::interface().name {
                let mgr =
                    reg.bind::<ZwlrForeignToplevelManagerV1, _, _>(name, version.min(3), qh, ());
                state.toplevel_mgr = Some(mgr);
                wayland_toplevel::set_manager_ready(true);
            }
        }
    }
}

impl Dispatch<ZwpRelativePointerManagerV1, ()> for DragQueueState {
    fn event(
        _: &mut Self,
        _: &ZwpRelativePointerManagerV1,
        _: <ZwpRelativePointerManagerV1 as Proxy>::Event,
        _: &(),
        _: &Connection,
        _: &QueueHandle<Self>,
    ) {
    }
}

impl Dispatch<ZwpRelativePointerV1, ()> for DragQueueState {
    fn event(
        state: &mut Self,
        _: &ZwpRelativePointerV1,
        event: zwp_relative_pointer_v1::Event,
        _: &(),
        _: &Connection,
        _: &QueueHandle<Self>,
    ) {
        if let zwp_relative_pointer_v1::Event::RelativeMotion { dx, dy, .. } = event {
            state.pending_dx += dx;
            state.pending_dy += dy;
        }
    }
}

impl Dispatch<ZwlrForeignToplevelManagerV1, ()> for DragQueueState {
    fn event(
        state: &mut Self,
        _: &ZwlrForeignToplevelManagerV1,
        event: zwlr_foreign_toplevel_manager_v1::Event,
        _: &(),
        _: &Connection,
        _: &QueueHandle<Self>,
    ) {
        if let zwlr_foreign_toplevel_manager_v1::Event::Finished = event {
            wayland_toplevel::set_manager_ready(false);
            state.tracker = ToplevelTracker::default();
            wayland_toplevel::store_active_toplevel(None);
        }
    }

    wayland_client::event_created_child!(DragQueueState, ZwlrForeignToplevelManagerV1, [
        zwlr_foreign_toplevel_manager_v1::EVT_TOPLEVEL_OPCODE => (ZwlrForeignToplevelHandleV1, ())
    ]);
}

impl Dispatch<ZwlrForeignToplevelHandleV1, ()> for DragQueueState {
    fn event(
        state: &mut Self,
        handle: &ZwlrForeignToplevelHandleV1,
        event: zwlr_foreign_toplevel_handle_v1::Event,
        _: &(),
        _: &Connection,
        _: &QueueHandle<Self>,
    ) {
        let key = handle.id().protocol_id();
        match event {
            zwlr_foreign_toplevel_handle_v1::Event::Title { title } => {
                state.tracker.set_title(key, &title);
            }
            zwlr_foreign_toplevel_handle_v1::Event::AppId { app_id } => {
                state.tracker.set_app_id(key, &app_id);
            }
            zwlr_foreign_toplevel_handle_v1::Event::State { state: raw } => {
                state.tracker.set_state(key, &raw);
            }
            zwlr_foreign_toplevel_handle_v1::Event::Done => {
                let active = state.tracker.commit(key);
                wayland_toplevel::store_active_toplevel(active);
            }
            zwlr_foreign_toplevel_handle_v1::Event::Closed => {
                let active = state.tracker.close(key);
                wayland_toplevel::store_active_toplevel(active);
            }
            _ => {}
        }
    }
}

struct WaylandCtx {
    conn: Connection,
    evq: EventQueue<DragQueueState>,
    dq: DragQueueState,
    active_rel_ptr: Option<ZwpRelativePointerV1>,
}

thread_local! {
    static WAYLAND_CTX: RefCell<Option<WaylandCtx>> = const { RefCell::new(None) };
}

pub fn init() {
    if !gtk::is_initialized_main_thread() {
        return;
    }
    WAYLAND_CTX.with(|cell| {
        if cell.borrow().is_some() {
            return;
        }
        let Some(disp) = gdk::Display::default() else {
            return;
        };
        let Some(conn) = wayland_ffi::foreign_wayland_connection(&disp) else {
            return;
        };

        let mut evq = conn.new_event_queue::<DragQueueState>();
        let qh = evq.handle();
        let mut dq = DragQueueState::default();
        let _reg = conn.display().get_registry(&qh, ());
        let _ = evq.roundtrip(&mut dq);
        if dq.toplevel_mgr.is_some() {
            let _ = evq.roundtrip(&mut dq);
        }

        if dq.rel_mgr.is_none() {
            eprintln!("[wayland] zwp_relative_pointer_manager_v1 not advertised by compositor");
        }
        if dq.toplevel_mgr.is_none() {
            eprintln!(
                "[wayland] zwlr_foreign_toplevel_manager_v1 not advertised; falling back to compositor/X11 queries"
            );
        }

        if dq.rel_mgr.is_some() || dq.toplevel_mgr.is_some() {
            let has_tl = dq.toplevel_mgr.is_some();
            *cell.borrow_mut() = Some(WaylandCtx {
                conn,
                evq,
                dq,
                active_rel_ptr: None,
            });
            if has_tl {
                glib::timeout_add_local(std::time::Duration::from_millis(200), || {
                    WAYLAND_CTX.with(|c| {
                        if let Some(ctx) = c.borrow_mut().as_mut() {
                            let _ = ctx.evq.dispatch_pending(&mut ctx.dq);
                        }
                    });
                    glib::ControlFlow::Continue
                });
            }
        }
    });
}

pub fn is_dragging_natively() -> bool {
    NATIVE_DRAG_ACTIVE.load(Ordering::Acquire)
}

fn destroy_active_rel_ptr(ctx: &mut WaylandCtx) {
    if let Some(rp) = ctx.active_rel_ptr.take() {
        rp.destroy();
        let _ = ctx.conn.flush();
    }
    ctx.dq.pending_dx = 0.0;
    ctx.dq.pending_dy = 0.0;
}

struct DragSessionGuard {
    gen_id: u64,
}

impl Drop for DragSessionGuard {
    fn drop(&mut self) {
        if DRAG_GEN.load(Ordering::Acquire) == self.gen_id {
            NATIVE_DRAG_ACTIVE.store(false, Ordering::Release);
            if gtk::is_initialized_main_thread() {
                WAYLAND_CTX.with(|cell| {
                    if let Some(ctx) = cell.borrow_mut().as_mut() {
                        destroy_active_rel_ptr(ctx);
                    }
                });
            }
        }
    }
}

pub fn start_drag(win: &WebviewWindow, state: &Arc<Mutex<AppState>>) {
    let wc = win.clone();
    let state_c = state.clone();

    if let Err(err) = win.run_on_main_thread(move || {
        WAYLAND_CTX.with(|cell| {
            let mut borrow = cell.borrow_mut();
            let Some(ctx) = borrow.as_mut() else {
                eprintln!("[wayland] start_drag skipped: Wayland drag context unavailable");
                return;
            };
            let Some(mgr) = ctx.dq.rel_mgr.clone() else {
                eprintln!("[wayland] start_drag skipped: zwp_relative_pointer_manager_v1 missing");
                return;
            };
            let Some(wl_pointer) = wayland_ffi::acquire_wl_pointer(&ctx.conn) else {
                eprintln!("[wayland] start_drag skipped: unable to acquire wl_pointer");
                return;
            };
            let Ok(gw) = wc.gtk_window() else {
                eprintln!("[wayland] start_drag skipped: missing GtkApplicationWindow");
                return;
            };

            destroy_active_rel_ptr(ctx);
            let my_gen = DRAG_GEN.fetch_add(1, Ordering::AcqRel) + 1;
            let qh = ctx.evq.handle();
            let rel_ptr = mgr.get_relative_pointer(&wl_pointer, &qh, ());
            let _ = ctx.conn.flush();
            ctx.active_rel_ptr = Some(rel_ptr);
            NATIVE_DRAG_ACTIVE.store(true, Ordering::Release);

            let (init_mr, init_mb) = {
                let s = state_c.lock().unwrap_or_else(|e| e.into_inner());
                (s.desktop.cat_margin_right, s.desktop.cat_margin_bottom)
            };
            let acc_mr = RefCell::new(init_mr as f64);
            let acc_mb = RefCell::new(init_mb as f64);
            let last_applied = RefCell::new((init_mr, init_mb));
            let wc_tick = wc.clone();
            let state_tick = state_c.clone();
            let drag_guard = DragSessionGuard { gen_id: my_gen };

            gw.add_tick_callback(move |_widget, _clock| {
                let _keep_alive = &drag_guard;
                if DRAG_GEN.load(Ordering::Acquire) != my_gen
                    || !NATIVE_DRAG_ACTIVE.load(Ordering::Acquire)
                {
                    return glib::ControlFlow::Break;
                }

                let (dx, dy) = WAYLAND_CTX.with(|c| {
                    let mut b = c.borrow_mut();
                    let Some(ctx) = b.as_mut() else {
                        return (0.0, 0.0);
                    };
                    let _ = ctx.evq.dispatch_pending(&mut ctx.dq);
                    let d = (ctx.dq.pending_dx, ctx.dq.pending_dy);
                    ctx.dq.pending_dx = 0.0;
                    ctx.dq.pending_dy = 0.0;
                    d
                });

                if dx != 0.0 || dy != 0.0 {
                    let (max_mr, max_mb) = super::monitor_max_margins(&wc_tick, &state_tick);
                    let mut mr_f = acc_mr.borrow_mut();
                    let mut mb_f = acc_mb.borrow_mut();
                    *mr_f = (*mr_f - dx).clamp(0.0, max_mr as f64);
                    *mb_f = (*mb_f - dy).clamp(0.0, max_mb as f64);
                    let mr = mr_f.round() as i32;
                    let mb = mb_f.round() as i32;

                    let mut prev = last_applied.borrow_mut();
                    if (mr, mb) != *prev {
                        *prev = (mr, mb);
                        {
                            let mut s = state_tick.lock().unwrap_or_else(|e| e.into_inner());
                            s.desktop.cat_margin_right = mr;
                            s.desktop.cat_margin_bottom = mb;
                        }
                        super::apply_layer_margins_sync(&wc_tick, mr, mb);
                    }
                }

                glib::ControlFlow::Continue
            });
        });
    }) {
        eprintln!("[wayland] start_drag dispatch failed: {err}");
    }
}

pub fn stop_drag(win: &WebviewWindow) {
    NATIVE_DRAG_ACTIVE.store(false, Ordering::Release);
    DRAG_GEN.fetch_add(1, Ordering::AcqRel);
    let _ = win.run_on_main_thread(|| {
        WAYLAND_CTX.with(|cell| {
            if let Some(ctx) = cell.borrow_mut().as_mut() {
                destroy_active_rel_ptr(ctx);
            }
        });
    });
}
