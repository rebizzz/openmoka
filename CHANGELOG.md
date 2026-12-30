# Changelog

## 1.7.0 (2026-12-30)

- **Website:** Added an Astro landing site under `website/` with the real cat frontend and the real control panel embedded live (no static app screenshots), a draggable mini desktop with an interactive browser preview, coat/wardrobe picker, Focus Guard swat demo, ambient sound mixer, comparison pages, help, privacy/terms and release notes. GitHub Pages deploys only when `website/**` changes.
- **Focus Guard overlay fixes:** The walk window is shown and painted before the paw timeline starts; the arm and paw take the selected cat coat colors instead of falling back to black; the reach arm renders with an ink outline so it stays visible on light and dark pages; removed the Done → Cancel message echo that could hide the overlay mid-swat.
- **Original cat art restored:** Cat rig, coat colors, CSS and walk artwork match the original release assets.
- **Version:** Bumped to 1.7.0.
- **Frontend layout & build:** Grouped frontend modules under `src/cat/`, `src/panel/`, `src/walk/`, and `src/shared/`; replaced Vite with Bun's bundler/compiler (`scripts/build.ts`) plus a small Bun dev server (`scripts/dev.ts`), removing the `vite` dependency while keeping bundle size small.
- **Focus Guard swat UX:** Walk overlay now shows through Tauri before the paw timeline starts, stays non-activating/topmost on Windows, and the cat stays angry through the warning countdown and swat while its arm reaches; the browser tab closes only after the hit frame.
- **Installer polish:** Rebuilt NSIS sidebar/header artwork as crisp 2× high-DPI bitmaps so Windows scaling no longer blurs the logo/text.
- **Typed IPC:** Outbound Rust→JS events (`cat-command`, `cat-input`, `panel-command`, `walk-command`) replace `win.eval` string injection; frontend uses `@tauri-apps/api` through a typed `src/shared/bridge.ts`, drops the `window.webkit` shim and `__TAURI_INTERNALS__` access, and fetches persisted state via a `bootstrap` command. `PanelMessage` is now a tagged serde enum.
- **Windows input & Focus Guard:** Unbounded low-level hook queue plus batched `cat-input` events; key repeat mirrors visuals without re-firing shortcuts; AltGr no longer triggers `Ctrl+Alt` hotkeys; foreground identity includes executable basename, window class, and title; Chromium-compatible fullscreen detection (`SHQueryUserNotificationState` + style checks); verified active-tab closing.
- **Windows windows/overlays:** Walk overlay is non-activating (`WS_EX_NOACTIVATE`, `WS_EX_TOOLWINDOW`, `SW_SHOWNOACTIVATE`); break takeover expands natively with `SetWindowPos` and restores the normal rect instead of toggling fullscreen; anti-throttling WebView2 flags on all three WebViews.
- **Linux & macOS input:** Linux evdev key repeat (value `2`) mirrors visuals without re-firing shortcuts; AltGr excluded from shortcut detection; macOS repeat mirroring added; all platforms feed the batched typed input pipeline.
- **Frontend cleanup & strict TS:** Split panel code into `src/panel/{panel,panel-view,panel-assets,panel-types}.ts` and cat code into `src/cat/{cat,cat-data,cat-geometry}.ts`; enabled `noUnusedLocals`/`noUnusedParameters`; removed dead helpers, empty render stubs, and legacy messages.
- **Installers & packaging:** Branded NSIS sidebar/header/icon images plus a custom finish-page hook, WiX MSI banner/dialog images, macOS DMG background/layout, Linux `.deb`/`.rpm`/`.AppImage` metadata, AppStream metainfo, and updated desktop entry/Arch packaging.
- **Tests & cross-platform fixes:** Added guard matching, Windows key-filter/fullscreen, panel contract/path, store parsing, and atomic-write tests; fixed Windows-invalid temp filenames in `save_atomic`; gated Unix-only process helpers.

## 1.6.2 (2026-12-30)

First public release of OpenMoka under `AGPL-3.0-only`.

- Rebranded package, bundle IDs (`org.openmoka.app`), binaries (`openmoka`), icons, and desktop metadata, removing all external/proprietary links and licensing gates.
- Switched JS/TS toolchain to Bun (`bun.lock`, Bun-built `scripts/build.ts`/`scripts/dev.ts`, TypeScript via `bun node_modules/typescript/bin/tsc`, `@tauri-apps/cli`); dropped Vite.
- Fixed SVG layer splitting (`splitLayers`), idle eyelid position, tapered ribbon arms, left-paw mouse mirroring, angry/nono/swat states, `catnip` easter egg, and scaled distraction-swat overlay (`walk.ts`).
- Replaced compositor-specific Linux branches with `zwlr_foreign_toplevel_manager_v1`, `zwp_relative_pointer_v1` + `GdkFrameClock` dragging, Hyprland/Sway/Niri/KDE helpers, and X11/XWayland support.
- Added GitHub Actions CI (`ubuntu-24.04`, `macos-latest`, `windows-latest`) and Release builds for `.deb`, `.rpm`, `.pkg.tar.zst`, `.tar.zst`, `.AppImage`, `.dmg`, `.app.tar.gz`, `.msi`, and `.exe`.
