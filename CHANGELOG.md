# Changelog

## 1.6.2 (2026-12-30)

First public release of OpenMoka under `AGPL-3.0-only`.

- Rebranded package, bundle IDs (`org.openmoka.app`), binaries (`openmoka`), icons, and desktop metadata, removing all external/proprietary links and licensing gates.
- Switched JS/TS toolchain to Bun (`bun.lock`, `bun --bun x tsc`/`vite`, `@tauri-apps/cli`).
- Fixed SVG layer splitting (`splitLayers`), idle eyelid position, tapered ribbon arms, left-paw mouse mirroring, angry/nono/swat states, `catnip` easter egg, and scaled distraction-swat overlay (`walk.ts`).
- Replaced compositor-specific Linux branches with `zwlr_foreign_toplevel_manager_v1`, `zwp_relative_pointer_v1` + `GdkFrameClock` dragging, Hyprland/Sway/Niri/KDE helpers, and X11/XWayland support.
- Added GitHub Actions CI (`ubuntu-24.04`, `macos-latest`, `windows-latest`) and Release builds for `.deb`, `.rpm`, `.pkg.tar.zst`, `.tar.zst`, `.AppImage`, `.dmg`, `.app.tar.gz`, `.msi`, and `.exe`.
