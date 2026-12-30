# OpenMoka Architecture

OpenMoka separates native desktop integration (Rust + Tauri v2) from reactive animations and controls (TypeScript + SVG + WebAudio across three lightweight WebViews). Everything runs locally and offline.

## Window Topology

1. **`cat` (`src/index.html` / `src/cat/cat.ts`)**
   - Frameless, transparent, always-on-top, skip-taskbar overlay anchored in the corner (or freely draggable).
   - **Click-through (`through`):** `cat.ts` checks `document.elementsFromPoint` / `onCat()` and sends `{ type: 'through', on }` so empty transparent pixels pass pointer events to applications underneath.
   - **Layer split:** `splitLayers()` breaks `#cat` into dedicated SVG layers (`layerTail`, `layerHead`, `layerEyes`, `layerDesk`, `layerKeys`, `layerMouse`, `layerArmL/R`, `layerPawL/R`, `layerNeckwear`, `layerTop`) so GPU transforms animate eyes/limbs without repainting fur textures.
   - **Modules:** `src/cat/cat.ts` wires rendering, input reactions, desk clock, sticky note, catnip, and break nap; `src/cat/data/` holds the model layer (coat palettes `coats.ts`, dialogue `lines.ts`, static keyboard tables `keyboard.ts`, shared types `types.ts`); `src/cat/lib/` holds behavior helpers (`geometry.ts` pure geometry/rough-ink, `layers.ts` SVG layer split/arms, `keyboard.ts` desk keyboard rendering, `audio.ts` sound effects); `src/cat/ambient.ts` drives procedural and streamed ambient sounds; `src/cat/styles/cat.css` holds cat styles; `src/shared/sprites.ts` holds shared SVG defs/stage builders.

2. **`panel` (`src/panel.html` / `src/panel/panel.ts`)**
   - Standard decorated settings/dashboard window, opened via tray icon click, global shortcut `Ctrl+Alt+O`, sticky-note edit button, or `--panel`.
   - Closing hides the window instead of quitting so timers and input hooks continue in the tray.
   - `src/panel/panel.ts` is the controller. The model layer lives in `src/panel/data/` (`assets.ts` static options/icons/colors, `types.ts` panel model types, `parse.ts` payload validation/parsing). The view layer lives in `src/panel/view/` (`render.ts` page shell, `context.ts` shared template helpers, `morph.ts` incremental DOM patching, `pages/*.ts` one template module per page). `src/panel/demo/` holds the browser-only fixture and controller used when Tauri is absent, and `src/panel/styles/panel.css` holds panel styles. `morph()` keeps hovering buttons, scrolling lists, dragging volume sliders, and typing tasks from being interrupted by timer ticks.

3. **`walk` (`src/walk.html` / `src/walk/walk.ts`)**
   - Full-screen transparent overlay shown briefly when Focus Guard swats a distracting tab. On Windows it is non-activating (`WS_EX_NOACTIVATE`/`WS_EX_TOOLWINDOW`) so it never steals focus from the browser; clicking still passes through while visible.
   - Receives typed `walk-command` events (`from`, `target`, `kit`, `gentle`, `win`) scaling the reaching paw from the cat's desk shoulder/paw coordinates.

## JS ↔ Native IPC Contract

All frontend IPC lives in `src/shared/bridge.ts`, which uses Tauri v2's `@tauri-apps/api` (`invoke`, `listen`, `isTauri`). There is no `window.webkit` shim, no `__TAURI_INTERNALS__` access, and no dynamic script interpolation (`eval`).

- **Commands (`invoke`):** `bootstrap` (returns the persisted store map), `pc_message`, `panel_message`, `walk_message` with tagged serde enum payloads (`{ type: ... }`) validated on the Rust side.
- **Outbound events (`listen`):** Rust emits typed events into each webview via `app.emit_to(...)` in `src-tauri/src/ipc/events.rs`:
  - `cat-command` (`CatCommand`): visual states, coat/accessory/desk settings, overlays, interactions.
  - `cat-input` (`CatInput`): high-frequency batched keyboard/mouse/gaze input (~12 ms batches) and mirrored key repeats.
  - `panel-command` (`PanelCommand`): store updates, menu/dialog focus, and panel refresh triggers.
  - `walk-command` (`WalkCommand`): swat animation lifecycle (`left`, `hit` → closes active tab, `done` → hides overlay).

## Frontend Build & Layout

- `src/index.html`, `src/panel.html`, `src/walk.html` are the three entrypoints; `src/cat/`, `src/panel/`, `src/walk/`, and `src/shared/` group feature modules. Each feature keeps its entrypoint at the root, model/static data in `data/`, view/DOM code in `view/` (panel), behavior helpers in `lib/` (cat), and styles in `styles/`. New frontend files should follow the same short role-based names (no repeated feature prefix inside a folder).

```text
src/
  index.html / panel.html / walk.html   # WebView entrypoints
  cat/
    cat.ts                              # Cat window entry + interactions
    ambient.ts                          # Ambient audio entry
    data/                               # Model layer: palettes, dialogue, key tables, types
    lib/                                # Geometry/layers/keyboard/audio helpers
    styles/cat.css
  panel/
    panel.ts                            # Panel window controller
    data/                               # Model layer: assets, types, parsers
    view/
      render.ts                         # Page shell renderer
      context.ts                        # Shared view helpers
      morph.ts                          # Incremental DOM patching
      pages/                            # One template module per panel page
    demo/                               # Browser-only fixture + controller
    styles/panel.css
  walk/walk.ts                          # Reach-out paw overlay
  shared/                               # Typed IPC bridge + shared SVG sprites
```
- `scripts/build.ts` bundles HTML/TS/CSS with `Bun.build` (minified, split assets under `dist/assets/`) and copies `public/` runtime assets into `dist/`. `scripts/dev.ts` runs a lightweight Bun server on port 1420 and rebuilds on page requests.
- No Vite dependency or `vite.config.ts`; `bun run typecheck` calls the TypeScript compiler through Bun directly.

## Backend Module Layout

The Rust backend (`src-tauri/src/`) enforces `#![deny(unsafe_code, dead_code, unused_imports, unused_variables, unused_mut)]`, isolating all required `unsafe` FFI calls inside dedicated `*_ffi.rs` leaf modules with documented safety contracts:

- `app.rs`, `commands.rs`, `tray.rs`: Tauri app setup (including WebView2 anti-throttling args on Windows), single-instance focus, IPC commands, and tray menu sync.
- `ipc/{mod,events,pc,panel,walk}.rs`: Typed frontend bridge contracts, tagged panel enum, outbound event structs, and strict payload validation.
- `state/{mod,config,store,panel_model,actions,visibility,stats}.rs`: Persistent debounced atomic store (`settings.json` + `.bak`), cat/panel/walk window positioning, and timer/session stats.
- `audio/{mod,cache}.rs`: Embedded sound packs (`&'static [u8]`) and custom sound cache with lazy device recovery.
- `guard/{mod,detect,matching,close_tab,swat}.rs`: Distraction-site detection, word-boundary URL/title matching, process+window identity matching, verified active-tab closing, and swat state machine.
- `input/{mod,linux_evdev,linux_x11,windows,windows_ffi,macos,macos_ffi}.rs`: Global keyboard/mouse/gaze listeners across Linux, Windows, and macOS, batching input events and handling key repeat vs. hotkey presses and AltGr.
- `platform/{mod,linux/*,windows/*,macos/*}.rs`: OS-specific layer-shell/drag/toplevel queries, registry/LaunchAgent autostart, accessibility checks, fullscreen detection, and native overlay/break-window handling.
- `util/{mod,paths,atomic_write,process}.rs`: Shared filesystem, atomic write with cross-platform safe temp names, and bounded subprocess helpers (non-Windows).

## Windows Integration

- **Global input (`input/windows.rs`, `windows_ffi.rs`):** Low-level `WH_KEYBOARD_LL`/`WH_MOUSE_LL` hooks feed an unbounded channel (no drops under bursts), batched into `cat-input` events. Injected events are ignored; native key repeats emit visual keys without re-triggering shortcuts; AltGr (`Ctrl+Right Alt`) is not treated as a genuine `Ctrl+Left Alt` hotkey.
- **Foreground identity (`platform/windows/ffi.rs`):** Active window identity combines executable basename, window class, and title via `GetWindowThreadProcessId`, `OpenProcess`, `QueryFullProcessImageNameW`, and `GetClassNameW`.
- **Fullscreen detection:** Mirrors Chromium's `IsFullScreenWindowMode` and `SHQueryUserNotificationState` (`QUNS_RUNNING_D3D_FULL_SCREEN`/`QUNS_PRESENTATION_MODE`) with shell/self exclusions and frameless checks.
- **Overlays:** Walk overlay is non-activating and topmost; showing goes through Tauri (`win.show()`) so WebView2 paints, then reasserts `WS_EX_NOACTIVATE`/`WS_EX_TOOLWINDOW` and topmost without activation. Break takeover expands natively to the monitor rect via `SetWindowPos(HWND_TOPMOST, SWP_NOACTIVATE|SWP_SHOWWINDOW)` instead of toggling `set_fullscreen`, restoring the normal window rect afterward.
- **WebView2:** All three WebViews pass anti-throttling flags (`--disable-background-timer-throttling`, `--disable-backgrounding-occluded-windows`, `--disable-renderer-backgrounding`, and `CalculateNativeWinOcclusion` disabled).

## Linux Wayland & X11 Integration

- **Layer shell (`platform/linux/layer_shell_ffi.rs`):** When running on a Wayland compositor exposing `wlr-layer-shell` (via `libgtk-layer-shell.so.0`), the `cat` window uses `LAYER_OVERLAY` anchored to bottom-right margins. On GNOME Wayland (which does not support `wlr-layer-shell`), OpenMoka falls back to a standard GTK top-level window where arbitrary compositor positioning is restricted.
- **Smooth dragging (`platform/linux/wayland_drag.rs`, `wayland_ffi.rs`):** On Wayland, `zwp_relative_pointer_manager_v1` paired with a private Wayland `EventQueue` driven by `GdkFrameClock` frames drives tear-free cursor dragging on layer surfaces.
- **Distraction & fullscreen detection (`platform/linux/window_query.rs`):** Capability-dependent across compositors: prefers `zwlr_foreign_toplevel_manager_v1` where exposed (wlroots/Smithay compositors), with cached compositor fallbacks (`hyprctl`, `swaymsg`, `niri msg`, `kdotool`) and X11 EWMH (`_NET_ACTIVE_WINDOW` / `_NET_WM_STATE_FULLSCREEN`).
- **Global input (`input/linux_evdev.rs`, `linux_x11.rs`):** Reads `/dev/input/event*` via `evdev` across native Wayland and X11 when the user belongs to the `input` group (handling keyboard, mouse/touchpad pointer deltas for cursor gaze, and scroll bursts). When `evdev` is unavailable, X11 `RECORD` handles **X11 and XWayland** apps only (Wayland isolates native clients from XRecord). Replug/removal is handled cleanly; evdev key repeat (value `2`) mirrors visual keys without re-firing shortcuts.

## macOS Integration

- **Global input (`input/macos.rs`, `macos_ffi.rs`):** `CGEventTap` monitors keyboard/scroll/pointer events with Accessibility permission checks, bridging events into the same batched input pipeline.
- **Fullscreen & windows (`platform/macos/ffi.rs`, `mod.rs`):** `CGWindowListCopyWindowInfo` checks fullscreen windows on the main display; Accessibility trust is checked via `AXIsProcessTrusted`.
- **Builds:** `.dmg` and `.app.tar.gz` bundles for Apple Silicon and Intel, with branded DMG background/window/icon layout.

## Packaging & Installers

- **Windows:** Branded NSIS installer (2× high-DPI sidebar/header bitmaps scaled by MUI, custom finish-page hook in `installer/installer.nsh`, Start Menu folder, uninstaller branding) and WiX MSI banner/dialog images.
- **macOS:** DMG background and icon/window layout in `tauri.conf.json`.
- **Linux:** `.deb`/`.rpm`/`.AppImage` metadata and icons, AppStream metainfo (`packaging/org.openmoka.app.metainfo.xml`), desktop entry, and Arch `PKGBUILD`/`make-arch-zst.sh`.
