# OpenMoka Architecture

OpenMoka separates native desktop integration (Rust + Tauri v2) from reactive animations and controls (TypeScript + SVG + WebAudio across three lightweight WebViews).

## Window Topology

1. **`cat` (`index.html` / `src/cat.ts`)**
   - Frameless, transparent, always-on-top, skip-taskbar overlay anchored in the corner (or freely draggable).
   - **Click-through (`through`):** `cat.ts` checks `document.elementsFromPoint` / `onCat()` and sends `{ type: 'through', on }` so empty transparent pixels pass pointer events to applications underneath.
   - **Layer split:** `splitLayers()` breaks `#cat` into dedicated SVG layers (`layerTail`, `layerHead`, `layerEyes`, `layerDesk`, `layerKeys`, `layerMouse`, `layerArmL/R`, `layerPawL/R`, `layerNeckwear`, `layerTop`) so GPU transforms animate eyes/limbs without repainting fur textures.

2. **`panel` (`panel.html` / `src/panel.ts`)**
   - Standard decorated settings/dashboard window, opened via tray icon click, global shortcut `Ctrl+Alt+O`, sticky-note edit button, or `--panel`.
   - Closing hides the window instead of quitting so timers and input hooks continue in the tray.
   - Uses `morph()` incremental DOM patching so hovering buttons, scrolling lists, dragging volume sliders, or typing tasks is never interrupted by 250ms/1s timer ticks.

3. **`walk` (`walk.html` / `src/walk.ts`)**
   - Full-screen transparent click-through overlay shown only briefly when Focus Guard swats a distracting tab.
   - Receives `{ from, target, kit, gentle, win }` serialized from `window.PC.walkKit()` cached in `AppState.walk_kit`, scaling the reaching paw accurately from the cat's desk shoulder/paw coordinates.

## JS ↔ Native IPC Contract

Frontend windows post JSON payloads through `src/bridge.ts` (`window.webkit.messageHandlers.{pc,panel,walk}.postMessage`) to Tauri commands:

- `pc_message`: live timer state updates, persistent `pc-*` store saves (`store.json`), window click-through/drag/expand/compact/typing/cursor state, cached `walkKit`, and keyboard sound triggers (`rodio`).
- `panel_message`: menu actions, task/to-do commands, ambient mixer updates, `guardSites` edits, external link opening, and sticky-note themes.
- `walk_message`: swat animation lifecycle (`left`, `hit` -> closes active tab, `done` -> hides overlay).

## Linux Wayland & X11 Integration

- **Layer shell:** When running on a Wayland compositor exposing `wlr-layer-shell` (via `libgtk-layer-shell.so.0`), the `cat` window uses `LAYER_OVERLAY` anchored to bottom-right margins. On GNOME Wayland (which does not support `wlr-layer-shell`), OpenMoka falls back to a standard GTK top-level window where arbitrary compositor positioning is restricted.
- **Smooth dragging:** On Wayland, `zwp_relative_pointer_manager_v1` paired with a private Wayland `EventQueue` driven by `GdkFrameClock` frames drives tear-free cursor dragging on layer surfaces.
- **Distraction & fullscreen detection:** Capability-dependent across compositors: prefers `zwlr_foreign_toplevel_manager_v1` where exposed (wlroots/Smithay compositors), with cached compositor fallbacks (`hyprctl`, `swaymsg`, `niri msg`, `kdotool`) and X11 EWMH (`_NET_ACTIVE_WINDOW` / `_NET_WM_STATE_FULLSCREEN`).
- **Global input:** Reads `/dev/input/event*` via `evdev` across native Wayland and X11 when the user belongs to the `input` group (handling keyboard, mouse/touchpad pointer deltas for cursor gaze, and scroll bursts). When `evdev` is unavailable, X11 `RECORD` handles **X11 and XWayland** apps only (Wayland isolates native clients from XRecord).
