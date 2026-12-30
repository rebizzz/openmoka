# OpenMoka 1.6.2

Initial public release of OpenMoka under **AGPL-3.0-only** — a free, open-source desktop focus companion cat built with Tauri v2, Rust, TypeScript, Vite, and Bun.

## Features

### Desktop Cat & Interactions

- Transparent, click-through overlay window anchored to the screen corner (`wlr-layer-shell` on Wayland, floating borderless overlay on X11, Windows, and macOS)
- Real-time paw and gaze tracking: left paw mirrors pointer motion, left/right clicks, and scroll wheel over the mousepad while typing taps across a 5-row perspective keyboard
- Wind or scroll the desk clock directly to set minutes, click to start or pause, or double-click to reset
- Patting and carrying interactions (purring with floating hearts on press-and-hold; tearing away or dragging swaps into carry pose via `zwp_relative_pointer_v1` + `GdkFrameClock` pacing on Wayland)
- Break nap takeover overlay with animated tail in the wicker basket, two-stage break skip (`oneeye` peek), and built-in `catnip` keyboard easter egg

### Sticky Task Notes & Dashboard

- Sticky note beside the cat in 5 styles (`Classic`, `Handwritten`, `Pushpin`, `Progress`, `Stack`) and 5 colors with post-session finish prompts and a to-do queue
- Multi-tab panel (`Timer`, `Stats`, `Your cat`, `Sounds`, `Focus guard`, `Settings`) using incremental `morph()` DOM patching so timer ticks never interrupt scrolling, slider drags, or text editing
- 10 cat coats, 24 headwear/eyewear/neckwear accessories, 8 keyboard themes, 8 mouse themes, and 8 clock styles
- 4 mechanical keyboard sound packs (`Classic`, `Deep`, `Crisp`, `Soft`) + custom WAV/MP3 files, plus a 10-channel procedural WebAudio ambient mixer

### Focus Guard & Universal Desktop Support

- Distraction tab guard supporting `Gentle`, `Warn first`, and `Strict` modes with a reach-out paw overlay (`walk.html`) and customizable site list
- Universal Wayland active window and fullscreen detection via `zwlr_foreign_toplevel_manager_v1` alongside Hyprland, Sway, Niri, KDE (`kdotool`), and X11 EWMH fallbacks (`xdg-desktop-portal`/global shortcuts across platforms)
- Local-only storage (`store.json`) with zero accounts, telemetry, or external license checks

## Packages

Check `SHA256SUMS.txt` attached to this release to verify downloads:

- **Linux:** `.deb`, `.rpm`, `.pkg.tar.zst` (Arch Linux), `.AppImage`, and portable `.tar.zst`
- **macOS:** `.dmg` and `.app.tar.gz` for Apple Silicon (`arm64`) and Intel (`x64`)
- **Windows:** `.msi` and NSIS `.exe` installer
