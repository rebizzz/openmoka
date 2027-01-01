# OpenMoka 1.7.0

OpenMoka is a free, local-only desktop focus cat under **AGPL-3.0-only** - a small companion built with Tauri v2, Rust, TypeScript and Bun.

## Highlights

### Focus Guard fixes

- The paw overlay window is shown and painted before the reach animation starts, so the tab closes only after the paw actually extends.
- The arm and paw use the selected cat coat colors instead of falling back to black.
- The reach arm has a dark ink outline so it stays visible over light and dark websites.
- Removed the walk message feedback loop that could hide the overlay during a swat.
- The cat stays angry through the warning countdown and swat, then calms down after the hit.

### Restored original cat art

- Cat rig, coat colors, cat CSS, mouse/keyboard/clock art and walk overlay styles now match the original release art.

### Frontend rebuild

- Code is grouped into feature folders: `src/cat/`, `src/panel/`, `src/walk/`, `src/shared/`.
- Frontend is built with Bun (`scripts/build.ts`) and a small Bun dev server (`scripts/dev.ts`); Vite is gone.
- Typed Tauri events and commands replace `eval` string injection.

### Website

- New Astro landing site in `website/` using the real cat frontend and real control panel in live iframes, plus a draggable desktop preview with an interactive mini browser, coat/wardrobe picker, Focus Guard swat demo, bundled ambient recordings, comparison pages, help, privacy/terms and release notes.
- Static site with bundled fonts and no trackers. GitHub Pages workflow runs only for `website/**` changes.

### Installer & packaging

- Windows NSIS sidebar/header artwork rebuilt as 2× high-DPI bitmaps.
- Linux `.deb`, `.rpm`, Arch package, AppImage and portable tarball metadata updated.
- `openmoka` and `openmoka-git` packages available on the AUR.

## Install

Download the installer or package for your platform from GitHub Releases:

- **Linux:** `.deb`, `.rpm`, `.pkg.tar.zst`, AppImage, `.tar.zst`
- **Windows:** NSIS `.exe` and MSI
- **macOS:** DMG and `.app.tar.gz`

## License

AGPL-3.0-only. Free forever, no account, no telemetry, no license key.
