# OpenMoka Architecture

OpenMoka keeps native desktop integration in Rust + Tauri v2 and the animations, panel, and audio in TypeScript + SVG + WebAudio across three lightweight WebViews. Everything runs locally and offline.

## Window topology

1. **`cat` (`src/index.html` / `src/cat/cat.ts`)**
   - Frameless, transparent, always-on-top, skip-taskbar overlay anchored in the corner or freely draggable.
   - **Click-through (`through`):** `cat.ts` checks `document.elementsFromPoint` / `onCat()` and sends `{ type: 'through', on }` so empty transparent pixels pass pointer events to applications underneath.
   - **Layer split:** `splitCatLayers()` breaks `#cat` into dedicated SVG layers (`layerTail`, `layerHead`, `layerEyes`, `layerDesk`, `layerKeys`, `layerMouse`, `layerArmL/R`, `layerPawL/R`, `layerNeckwear`, `layerTop`) so GPU transforms animate eyes and limbs without repainting fur textures.
   - **Modules:**
     - `models/{defs,rig,nap,index}.ts` hold the cat rig, nap/basket model, shared SVG defs, and model exports.
     - `data/` holds coat palettes, dialogue, keyboard tables, and shared types.
     - `lib/{geometry,layers,keyboard,audio}.ts` hold pure geometry/rough-ink helpers, SVG layer building, desk keyboard rendering, and sound effects including purr.
     - `pat.ts` handles pointer patting, purr start/stop, hearts, and drag/carry; `catnip.ts` with `nipArt.ts` and `nipMath.ts` plays the catnip reaction; `desk.ts` drives the desk clock and props; `overlay.ts` owns the break takeover and patting the lying cat; `task.ts`, `note.ts`, and `todo.ts` cover the sticky task note, to-dos, and session accounting; `ambient.ts` drives procedural noise and looped ambient audio.
     - `styles/cat.css` imports the split cat styles in cascade order. `src/shared/sprites.ts` holds shared SVG defs and stage builders.

2. **`panel` (`src/panel.html` / `src/panel/panel.ts`)**
   - Standard decorated settings and dashboard window, opened via tray icon click, global shortcut `Ctrl+Alt+O`, sticky-note edit button, `--panel`, or automatically on first launch when the persisted `onboarded` flag is false.
   - Closing hides the window instead of quitting so timers and input hooks continue in the tray.
   - `panel.ts` is the controller. `runtime.ts` holds shared panel state and render cycle; `actions.ts`, `inputs.ts`, `modal.ts`, `dom.ts`, `catnip.ts`, `onboarding.ts`, and `updates.ts` handle actions, pointer/keyboard input, modals, demo catnip feedback, the first-run guide, and the manual GitHub Releases update check.
   - **Default look:** Paper is the default theme across the panel, cat, website and demo fixtures. Midnight and Ocean are selected through the same `Theme` menu path.
   - **Onboarding:** `onboarding.ts` shows a short welcome guide with theme and timer preset choices, reopening from Settings if skipped. Completion stores `openmoka:onboarded` in localStorage and sends `onboarded` to Rust so `desktop.onboarded` is saved and the panel does not auto-open again.
   - **Model/data:** `data/{assets,types,parse,index}.ts` hold static options/icons/colors, panel model types, payload validation, and exports.
   - **View:** `view/{render,context,morph}.ts` build the page shell, shared template helpers, and incremental DOM patching; `view/pages/{timer,stats,cat,sound,guard,settings}.ts` hold one template per page. `morph()` keeps hovered buttons, scrolling lists, dragged sliders, and active inputs intact during timer ticks.
   - `demo/` holds the browser-only fixture and controller used when Tauri is absent. `styles/*.css` are linked from `panel.html`.

3. **`walk` (`src/walk.html` / `src/walk/walk.ts`)**
   - Full-screen transparent overlay shown briefly when Focus Guard swats a distracting tab. On Windows it is non-activating (`WS_EX_NOACTIVATE`/`WS_EX_TOOLWINDOW`) so it never steals focus from the browser; pointer events still pass through while visible.
   - Receives typed `walk-command` events (`from`, `target`, `kit`, `gentle`, `win`) scaling the reaching paw from the cat's shoulder and paw coordinates.

## JS to native IPC contract

All frontend IPC lives in `src/shared/bridge.ts`, which uses Tauri v2's `@tauri-apps/api` (`invoke`, `listen`, `isTauri`). There is no `window.webkit` shim, no `__TAURI_INTERNALS__` access, and no dynamic script interpolation (`eval`).

- **Commands (`invoke`):** `bootstrap` returns the persisted store map; `pc_message`, `panel_message`, and `walk_message` accept tagged serde enum payloads (`{ type: ... }`) validated on the Rust side.
- **Outbound events (`listen`):** Rust emits typed events into each WebView through `app.emit_to(...)` in `src-tauri/src/ipc/events.rs`:
  - `cat-command` (`CatCommand`): visual states, coat/accessory/desk settings, overlays, catnip, and interactions.
  - `cat-input` (`CatInput`): high-frequency batched keyboard/mouse/gaze input (~12 ms batches) and mirrored key repeats.
  - `panel-command` (`PanelCommand`): store updates, menu/dialog focus, and panel refresh triggers.
  - `walk-command` (`WalkCommand`): swat animation lifecycle (`left`, `hit` closes the active tab, `done` hides the overlay).

## Frontend build and layout

- `src/index.html`, `src/panel.html`, and `src/walk.html` are the entrypoints. Each feature keeps its entrypoint at the root, models in `models/` (cat), static data in `data/`, panel view code in `view/`, behavior helpers in `lib/` (cat), and styles in `styles/`.
- Frontend filenames are role-based and not hyphenated; no feature prefix is repeated inside its folder.

```text
src/
  index.html / panel.html / walk.html   # WebView entrypoints
  cat/
    cat.ts                              # Cat window entry and interactions
    ambient.ts                          # Ambient audio entry
    catnip.ts / nipArt.ts / nipMath.ts  # Catnip reaction, art, and timing
    pat.ts                              # Pat, purr, drag and carry
    desk.ts / overlay.ts                # Desk clock/props and break takeover
    task.ts / note.ts / todo.ts         # Sticky note, tasks and to-dos
    models/                             # Rig, nap/basket, defs + LICENSE.txt
    data/                               # Palettes, dialogue, key tables, types
    lib/                                # Geometry/layers/keyboard/audio helpers
    styles/cat.css + partials
  panel/
    panel.ts                            # Panel controller
    runtime.ts / actions.ts / inputs.ts # State, actions, DOM input
    modal.ts / dom.ts                   # Modal and DOM helpers
    onboarding.ts / catnip.ts           # First-run guide and demo catnip
    data/                               # Assets, types, parsers
    view/
      render.ts / context.ts / morph.ts
      pages/                            # One template module per page
    demo/                               # Browser-only fixture + controller
    styles/*.css                        # Panel styles linked from panel.html
  walk/walk.ts                          # Reach-out paw overlay
  shared/                               # Typed IPC bridge + shared SVG sprites
```

- `scripts/build.ts` bundles HTML/TS/CSS with `Bun.build` (minified, split assets under `dist/assets/`) and copies `public/` runtime assets into `dist/`. `scripts/dev.ts` runs a Bun server on port 1420 at `/` and rebuilds on page requests.
- There is no Vite dependency or `vite.config.ts`. `bun run typecheck` calls the TypeScript compiler through Bun directly.

## Backend module layout

The Rust backend (`src-tauri/src/`) enforces `#![deny(unsafe_code, dead_code, unused_imports, unused_variables, unused_mut)]`, isolating required `unsafe` FFI calls inside dedicated `*_ffi.rs` leaf modules with documented safety contracts:

- `app.rs`, `commands.rs`, `tray.rs`: Tauri app setup (including WebView2 anti-throttling args on Windows), single-instance focus, first-launch panel auto-open, IPC commands, and tray menu sync.
- `ipc/{mod,events,pc,panel,walk}.rs`: Typed frontend bridge contracts, tagged panel enum, outbound event structs, and strict payload validation.
- `state/{mod,config,store,panel_model,actions,visibility,stats}.rs`: Persistent debounced atomic store (`store.json` + `.bak`), panel model construction in `panel_model/`, cat/panel/walk window positioning, and timer/session stats.
- `audio/{mod,cache}.rs`: Embedded sound packs (`&'static [u8]`) and custom sound cache with lazy device recovery.
- `guard/{mod,detect,matching,close_tab,swat}.rs`: Distraction detection, browser title segment matching (a cross-platform heuristic since browsers do not expose active tab URLs uniformly), process and window identity checks, re-verified active-tab closing, and swat state machine.
- `input/{mod,linux_evdev,linux_x11,windows,windows_ffi,macos,macos_ffi}.rs`: Global keyboard/mouse/gaze listeners across Linux, Windows, and macOS, batching input events and handling key repeat vs. hotkey presses and AltGr.
- `platform/{mod,linux/,windows/,macos/}`: OS-specific layer-shell/drag/toplevel queries, registry/LaunchAgent autostart, accessibility checks, fullscreen detection, and native overlay/break-window handling.
- `util/{mod,paths,atomic_write,process}.rs`: Shared filesystem, atomic write with cross-platform safe temp names, and bounded subprocess helpers.

## Windows integration

- **Global input (`input/windows.rs`, `windows_ffi.rs`):** Low-level `WH_KEYBOARD_LL`/`WH_MOUSE_LL` hooks feed an unbounded channel (no drops under bursts), batched into `cat-input` events. Injected events are ignored; native key repeats emit visual keys without re-triggering shortcuts; AltGr (`Ctrl+Right Alt`) is not treated as a genuine `Ctrl+Left Alt` hotkey.
- **Foreground identity (`platform/windows/ffi.rs`):** Active window identity combines executable basename, window class, and title via `GetWindowThreadProcessId`, `OpenProcess`, `QueryFullProcessImageNameW`, and `GetClassNameW`.
- **Fullscreen detection:** Mirrors Chromium's `IsFullScreenWindowMode` and `SHQueryUserNotificationState` (`QUNS_RUNNING_D3D_FULL_SCREEN`/`QUNS_PRESENTATION_MODE`) with shell/self exclusions and frameless checks.
- **Overlays:** Walk overlay is non-activating and topmost; showing goes through Tauri (`win.show()`) so WebView2 paints, then reasserts `WS_EX_NOACTIVATE`/`WS_EX_TOOLWINDOW` and topmost without activation. Break takeover expands natively to the monitor rect via `SetWindowPos(HWND_TOPMOST, SWP_NOACTIVATE|SWP_SHOWWINDOW)` instead of toggling `set_fullscreen`, restoring the normal window rect afterward.
- **WebView2:** All three WebViews pass anti-throttling flags (`--disable-background-timer-throttling`, `--disable-backgrounding-occluded-windows`, `--disable-renderer-backgrounding`, and `CalculateNativeWinOcclusion` disabled).

## Linux Wayland and X11 integration

- **Layer shell (`platform/linux/layer_shell_ffi.rs`):** When a Wayland compositor exposes `wlr-layer-shell` (via `libgtk-layer-shell.so.0`), the `cat` window uses `LAYER_OVERLAY` anchored to bottom-right margins. On GNOME Wayland, which lacks `wlr-layer-shell`, OpenMoka falls back to a standard GTK top-level window where arbitrary compositor positioning is restricted.
- **Smooth dragging (`platform/linux/wayland_drag.rs`, `wayland_ffi.rs`):** On Wayland, `zwp_relative_pointer_manager_v1` paired with a private Wayland `EventQueue` driven by `GdkFrameClock` frames drives tear-free cursor dragging on layer surfaces.
- **Distraction and fullscreen detection (`platform/linux/window_query.rs`):** Capability-dependent across compositors: prefers `zwlr_foreign_toplevel_manager_v1` where exposed (wlroots/Smithay compositors), with cached compositor fallbacks (`hyprctl`, `swaymsg`, `niri msg`, `kdotool`) and X11 EWMH (`_NET_ACTIVE_WINDOW` / `_NET_WM_STATE_FULLSCREEN`).
- **Global input (`input/linux_evdev.rs`, `linux_x11.rs`):** Reads `/dev/input/event*` via `evdev` on native Wayland and X11 when the user belongs to the `input` group, handling keyboard, mouse/touchpad pointer deltas for gaze, and scroll bursts. When `evdev` is unavailable, X11 `RECORD` covers X11 and XWayland apps only because Wayland isolates native clients from XRecord. Replug/removal is handled cleanly; evdev key repeat (value `2`) mirrors visual keys without re-firing shortcuts.

## macOS integration

- **Global input (`input/macos.rs`, `macos_ffi.rs`):** `CGEventTap` monitors keyboard/scroll/pointer events with Accessibility permission checks, bridging events into the same batched input pipeline.
- **Fullscreen and windows (`platform/macos/ffi.rs`, `mod.rs`):** `CGWindowListCopyWindowInfo` checks fullscreen windows on the main display; Accessibility trust is checked via `AXIsProcessTrusted`.
- **Builds:** `.dmg` and `.app.tar.gz` bundles for Apple Silicon and Intel, with branded DMG background, window, and icon layout.

## Packaging and website

- **Windows:** Branded NSIS installer (2x high-DPI sidebar/header bitmaps, custom finish-page hook in `installer/installer.nsh`, Start Menu folder, uninstaller branding) and WiX MSI banner/dialog images, all using the website mark.
- **macOS:** DMG background and icon/window layout in `tauri.conf.json`, also using the website mark.
- **Linux:** `.deb`/`.rpm`/`.AppImage` metadata and icons, AppStream metainfo (`packaging/org.openmoka.desktop.metainfo.xml`), desktop entry, and Arch `PKGBUILD` plus `packaging/make-arch-zst.sh`. The release workflow packages versioned builds plus `openmoka_latest.pkg.tar.zst` and `openmoka_latest-linux.tar.zst`; `aur/openmoka` installs the prebuilt tarball and `aur/openmoka-git` builds from source.
- **Release assets:** The release workflow publishes versioned builds alongside stable `openmoka_latest*` filenames and `SHA256SUMS.txt`.
- **Website (`website/`):** Astro static site deployed to GitHub Pages at `https://rebizzz.github.io/openmoka/` with `base: '/openmoka'`. It embeds the live cat and panel frontend, synced demo assets, and download/help pages. The site build runs only when the website or shared frontend inputs change.
- **Network policy:** The app makes no background network requests. The Settings update check is opt-in and only fetches release metadata from `https://api.github.com/repos/rebizzz/openmoka/releases/latest`, allowed in the Tauri CSP; it opens the GitHub Releases page for downloads instead of replacing the app itself.
