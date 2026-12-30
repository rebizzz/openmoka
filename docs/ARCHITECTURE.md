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

- `pc_message` -> `state::handle_pc_message`:
  - `state`: live timer string, mode, running flag, fresh flag, settings snapshot -> updates tray title & panel view.
  - `save`: persists `pc-settings`, `pc-today`, `pc-history`, `pc-log`, `pc-task`, `pc-ask`, `pc-todos`, `pc-cycle` into `store.json`.
  - `through`, `drag`, `dragDelta`, `expand`, `compact`, `typing`, `cursor`: manages window click-through, Wayland/X11/OS dragging, break-overlay fullscreen resize, and keyboard focusability on Linux layer-shell.
  - `walkKit`: caches scaled cat geometry/colors for instant swat animation without cross-webview roundtrip latency.
  - `keyboardSound`: triggers `rodio` mechanical keystroke sound.
- `panel_message` -> `state::handle_panel_message`:
  - Dispatches menu action paths (`path: [idx, ...]`), task/to-do commands, ambient mixer updates, `guardSites` edits, `open` (GitHub URLs), and note style updates.
- `walk_message` -> `state::handle_walk_message`:
  - Coordinates swat lifecycle (`left`, `hit` -> triggers cat `hiss` & closes active tab, `done` -> hides overlay & triggers `PC.swat('back')`).

## Linux Wayland & X11 Integration

- **Layer shell (`platform_linux.rs`):** When running on a Wayland compositor supporting `wlr-layer-shell` (via dynamically loaded `libgtk-layer-shell.so.0`), the `cat` window uses `LAYER_OVERLAY` anchored to bottom-right margins.
- **Smooth dragging (`wayland_drag.rs`):** On Wayland, compositor pointer constraints fail across layer surfaces; `wayland_drag.rs` binds `zwp_relative_pointer_manager_v1` + a private Wayland `EventQueue` driven by `GdkFrameClock` frames for tear-free 1:1 cursor dragging.
- **Distraction & fullscreen detection:** Uses `zwlr_foreign_toplevel_manager_v1` universally across Wayland compositors, with Hyprland (`hyprctl`), Sway (`swaymsg`), Niri (`niri msg`), KDE (`kdotool`), and X11 EWMH (`_NET_ACTIVE_WINDOW` / `_NET_WM_STATE_FULLSCREEN`) fallbacks.
- **Global input:** Reads `/dev/input/event*` via `evdev` when the user belongs to the `input` group, or falls back to X11 `RECORD` extension on X11/XWayland.
