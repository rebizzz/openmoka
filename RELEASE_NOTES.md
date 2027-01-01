# OpenMoka 1.8.1

A desktop focus companion for Linux, macOS and Windows, built with Tauri v2, Rust, TypeScript and Bun. Free and local-only under AGPL-3.0-only. This release includes everything from 1.8.0 plus the packaging and macOS build fixes below.

## What's new

### Redesigned panel and first-run guide

The control panel has a fresh layout across Timer, Stats, Your cat, Sounds, Focus guard and Settings. A new three-step welcome guide helps new users pick a theme and timer rhythm, and can be reopened later from Settings. On first launch the panel opens automatically until the guide is completed or skipped. The Catnip button sits on the cat page, and Settings has a visual theme picker.

### Paper by default

Paper is now the default theme across the app, cat and website, with Midnight and Ocean still one click away. The redesigned panel, onboarding guide and new screenshots all use it out of the box.

### Patting, carrying and catnip

Hold and pat the cat to make it purr, then drag while holding to carry it around. The catnip reaction now has its own button on the cat page in addition to typing `catnip`. The nap eye was softened for a calmer sleeping pose, and several interaction issues were fixed.

### Update check

Settings has a manual update check. Clicking it asks GitHub Releases for the newest version and shows a download link when a newer installer exists. It does not install or replace the app by itself.

### One mark everywhere

App icons, the tray icon, DMG background, NSIS sidebar/header, and MSI artwork now match the website mark: a peach rounded badge with the black cat face and lime eyes.

### Website and downloads

The website now lives at https://rebizzz.github.io/openmoka/ and deploys under the `/openmoka` path. Download buttons go through the OS-aware download page. Releases publish stable filenames and `SHA256SUMS.txt`:

- **Linux:** versioned builds plus `openmoka_latest.deb`, `openmoka_latest.rpm`, `openmoka_latest.AppImage`, `openmoka_latest-linux.tar.zst`, `openmoka_latest.pkg.tar.zst`
- **Arch Linux:** `openmoka` (prebuilt package, also on the AUR) and `openmoka-git` (AUR, built from source)
- **Windows:** `OpenMoka_1.8.1_x64-setup.exe` and `OpenMoka_1.8.1_x64_en-US.msi`, plus `openmoka_latest.exe` and `openmoka_latest.msi`
- **macOS:** `OpenMoka_1.8.1_arm64.dmg` and `OpenMoka_1.8.1_x64.dmg`, plus `openmoka_latest-arm64.dmg` and `openmoka_latest-x64.dmg`

### Fixes and maintenance

- Fixed Linux AppImage release packaging so the app image is not replaced by a nested `linuxdeploy` helper.
- Fixed the macOS `CGEventTap` build for the `core-graphics` 0.25 API and cleared CI Clippy warnings.
- Fixed the Windows cat disappearing on hover, kept it above the taskbar without covering other always-on-top windows, and fixed fullscreen break takeover after skipping focus.
- Focus Guard titles now match site labels only as title segments, paused timer progress survives changing another mode's length, open to-dos are preserved when trimming history, and the cat remembers its monitor on Windows.
- Fixed Linux AppImage autostart paths and fallback drag accumulation, and pinned the AUR `openmoka` package to the tagged release checksum.
- Rust input and Focus Guard fixes, X11 `RECORD` repairs, and cross-platform build fixes.
- Updated for current `rodio`, `windows`, and `core-graphics` crate APIs.
- Bundle identifier normalized to `org.openmoka.desktop` to avoid the macOS `.app` suffix warning.
- Added per-asset `LICENSE.txt` notices, the `LICENSES.md` asset index, and refreshed repository docs.

## License

AGPL-3.0-only. No account, telemetry or paid tier. See `LICENSE`, `NOTICE` and `LICENSES.md`.
