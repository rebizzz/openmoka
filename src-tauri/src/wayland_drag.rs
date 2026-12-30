use std::cell::RefCell;
use std::collections::HashMap;
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{Arc, Mutex, OnceLock};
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
    zwlr_foreign_toplevel_handle_v1::{self, State as ForeignState, ZwlrForeignToplevelHandleV1},
    zwlr_foreign_toplevel_manager_v1::{self, ZwlrForeignToplevelManagerV1},
};

use crate::platform_linux;
use crate::AppState;

static NATIVE_DRAG_ACTIVE: AtomicBool = AtomicBool::new(false);
static DRAG_GEN: AtomicU64 = AtomicU64::new(0);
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

/// Returns `(app_id, title, fullscreen)` for the currently focused Wayland toplevel
/// when the compositor supports `zwlr_foreign_toplevel_manager_v1`.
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
struct ToplevelTracker {
    pending: HashMap<u32, ToplevelSnapshot>,
    committed: HashMap<u32, ToplevelSnapshot>,
}

impl ToplevelTracker {
    fn entry_pending(&mut self, key: u32) -> &mut ToplevelSnapshot {
        self.pending
            .entry(key)
            .or_insert_with(|| self.committed.get(&key).cloned().unwrap_or_default())
    }

    fn set_title(&mut self, key: u32, title: &str) {
        self.entry_pending(key).title = title.to_lowercase();
    }

    fn set_app_id(&mut self, key: u32, app_id: &str) {
        self.entry_pending(key).app_id = app_id.to_lowercase();
    }

    fn set_state(&mut self, key: u32, raw: &[u8]) {
        let (activated, fullscreen) = parse_toplevel_state(raw);
        let entry = self.entry_pending(key);
        entry.activated = activated;
        entry.fullscreen = fullscreen;
    }

    fn commit(&mut self, key: u32) -> Option<ToplevelSnapshot> {
        if let Some(snap) = self.pending.remove(&key) {
            self.committed.insert(key, snap);
        }
        self.active()
    }

    fn close(&mut self, key: u32) -> Option<ToplevelSnapshot> {
        self.pending.remove(&key);
        self.committed.remove(&key);
        self.active()
    }

    fn active(&self) -> Option<ToplevelSnapshot> {
        self.committed.values().find(|t| t.activated).cloned()
    }
}

#[derive(Default)]
struct DragQueueState {
    rel_mgr: Option<ZwpRelativePointerManagerV1>,
    toplevel_mgr: Option<ZwlrForeignToplevelManagerV1>,
    tracker: ToplevelTracker,
    pending_dx: f64,
    pending_dy: f64,
}

impl DragQueueState {
    fn store_active_toplevel(active: Option<ToplevelSnapshot>) {
        let mut slot = active_toplevel_slot()
            .lock()
            .unwrap_or_else(|e| e.into_inner());
        *slot = active;
    }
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
                HAS_TOPLEVEL_MGR.store(true, Ordering::Release);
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
        _: &mut Self,
        _: &ZwlrForeignToplevelManagerV1,
        event: zwlr_foreign_toplevel_manager_v1::Event,
        _: &(),
        _: &Connection,
        _: &QueueHandle<Self>,
    ) {
        if let zwlr_foreign_toplevel_manager_v1::Event::Toplevel { .. } = event {
            // Child handle events are tracked in `Dispatch<ZwlrForeignToplevelHandleV1, ()>`.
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
                Self::store_active_toplevel(active);
            }
            zwlr_foreign_toplevel_handle_v1::Event::Closed => {
                let active = state.tracker.close(key);
                Self::store_active_toplevel(active);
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

mod gdk_ffi {
    #![allow(unsafe_code)]

    use gdk::prelude::SeatExt;
    use gtk::glib;
    use gtk::glib::translate::ToGlibPtr;
    use wayland_backend::client::ObjectId;
    use wayland_backend::sys::client::Backend;
    use wayland_client::protocol::wl_pointer::WlPointer;
    use wayland_client::{Connection, Proxy};

    pub(super) fn is_gdk_wayland_display(disp: &gdk::Display) -> bool {
        debug_assert!(gtk::is_initialized_main_thread());
        // SAFETY: `disp` is a live GTK-main-thread `GdkDisplay` wrapper.
        unsafe {
            let ptr: *mut gdk::ffi::GdkDisplay = disp.to_glib_none().0;
            let ty = gdk_wayland_sys::gdk_wayland_display_get_type();
            glib::gobject_ffi::g_type_check_instance_is_a(ptr as *mut _, ty) != 0
        }
    }

    pub(super) fn foreign_wayland_connection(disp: &gdk::Display) -> Option<Connection> {
        debug_assert!(gtk::is_initialized_main_thread());
        if !is_gdk_wayland_display(disp) {
            return None;
        }
        // SAFETY: `disp` was verified as a `GdkWaylandDisplay`; `wl_display` outlives
        // the GTK main loop for the process lifetime.
        unsafe {
            let gdk_disp: *mut gdk::ffi::GdkDisplay = disp.to_glib_none().0;
            let wl_disp = gdk_wayland_sys::gdk_wayland_display_get_wl_display(
                gdk_disp as *mut gdk_wayland_sys::GdkWaylandDisplay,
            );
            if wl_disp.is_null() {
                return None;
            }
            let backend = Backend::from_foreign_display(wl_disp as *mut _);
            Some(Connection::from_backend(backend))
        }
    }

    pub(super) fn acquire_wl_pointer(conn: &Connection) -> Option<WlPointer> {
        debug_assert!(gtk::is_initialized_main_thread());
        let disp = gdk::Display::default()?;
        if !is_gdk_wayland_display(&disp) {
            return None;
        }
        let seat = disp.default_seat()?;
        let ptr_dev = seat.pointer()?;
        // SAFETY: `ptr_dev` is the live pointer device on a verified `GdkWaylandDisplay`.
        unsafe {
            let dev_ptr: *mut gdk::ffi::GdkDevice = ptr_dev.to_glib_none().0;
            let wl_ptr = gdk_wayland_sys::gdk_wayland_device_get_wl_pointer(
                dev_ptr as *mut gdk_wayland_sys::GdkWaylandDevice,
            );
            if wl_ptr.is_null() {
                return None;
            }
            let id = ObjectId::from_ptr(WlPointer::interface(), wl_ptr as *mut _).ok()?;
            WlPointer::from_id(conn, id).ok()
        }
    }
}

/// Bind `zwp_relative_pointer_manager_v1` and `zwlr_foreign_toplevel_manager_v1` on GTK's
/// `wl_display` using a private event queue, plus a lightweight GLib timer for window focus/fullscreen.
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
        let Some(conn) = gdk_ffi::foreign_wayland_connection(&disp) else {
            return;
        };

        let mut evq = conn.new_event_queue::<DragQueueState>();
        let qh = evq.handle();
        let mut dq = DragQueueState::default();
        let _reg = conn.display().get_registry(&qh, ());
        let _ = evq.roundtrip(&mut dq);
        // Second roundtrip drains initial foreign-toplevel Done events.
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

/// Start vblank-synchronized Wayland relative-pointer dragging for the layer-shell cat window.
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
            let Some(wl_pointer) = gdk_ffi::acquire_wl_pointer(&ctx.conn) else {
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
            let _drag_guard = DragSessionGuard { gen_id: my_gen };

            gw.add_tick_callback(move |_widget, _clock| {
                let _keep_alive = &_drag_guard;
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
                    let (max_mr, max_mb) =
                        platform_linux::monitor_max_margins(&wc_tick, &state_tick);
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
                        platform_linux::apply_layer_margins_sync(&wc_tick, mr, mb);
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
        // Pending mutations must not publish before Done.
        assert_eq!(tracker.active(), None);

        let committed = tracker.commit(10).expect("should activate on Done");
        assert_eq!(committed.app_id, "brave-browser");
        assert_eq!(committed.title, "instagram");
        assert!(committed.activated);
        assert!(!committed.fullscreen);

        // Pending update without Done keeps previous committed snapshot intact.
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
            let _g = slot.lock().unwrap();
            panic!("intentional poison test");
        }));
        let recovered = read_active_snapshot(&slot).expect("poisoned mutex recovers");
        assert_eq!(recovered.app_id, "firefox");
        assert!(recovered.fullscreen);
    }
}
