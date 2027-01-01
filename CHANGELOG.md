# Changelog

## 1.8.1 (2027-01-01)

- GitHub Releases now attach versioned installers for every platform alongside the stable `openmoka_latest.*` aliases, with `SHA256SUMS.txt` covering both sets.
- Fixed Linux AppImage packaging so the app image is selected instead of a nested `linuxdeploy` helper, and added release upload checks to catch missing or duplicate assets.
- Fixed the macOS `CGEventTap` build and Clippy warnings for the `core-graphics` 0.25 API.
- Normalized the bundle identifier to `org.openmoka.desktop` and updated AppStream metadata, LaunchAgent files and packaging paths.
- Added the 1.8.1 release post to the website and refreshed the README screenshot grid.
- Fixed Windows cat visibility when hovering or clicking through transparent areas, kept the cat above the taskbar without fighting other topmost windows, and restored fullscreen break takeover after skipping focus.
- Focus Guard now matches distracting site labels only as title segments, so documents mentioning site names are not closed.
- Fixed paused timer progress being wiped when changing another mode's length, preserved open to-dos when trimming completed items, remembered the cat's monitor on Windows, fixed Linux AppImage autostart and fallback drag accumulation, and pinned the AUR package to the tagged release checksum.

## 1.8.0 (2027-01-01)

- **Panel redesign and onboarding:** New panel layout across timer, stats, cat, sound, guard, and settings pages, with a theme picker in Settings and a three-step first-run guide for theme and timer setup. The guide stores its state in localStorage and the backend `onboarded` flag, and the panel auto-opens on first launch until it is completed or skipped. The guide can be reopened from Settings. Paper is now the default theme across app, cat and website, and Settings includes a manual GitHub Releases update check that links to the download when a newer version exists.
- **Cat interactions:** Hold and pat the cat to make it purr, then drag while holding to carry it around. Added the Catnip button on the cat page plus the dedicated catnip reaction and art. Softened the nap eye for a calmer sleeping pose and fixed interaction issues.
- **Branding and installers:** App icons, tray icon, and DMG/NSIS/MSI installer artwork now match the website mark: a peach rounded badge, black cat face, and lime eyes. Refreshed DMG, NSIS, and MSI art.
- **Website:** Deploy under `https://rebizzz.github.io/openmoka/` with Astro base `/openmoka`, OS-aware download links, refreshed screenshots, and contact info.
- **Release packaging:** Publish stable `openmoka_latest*` asset names with `SHA256SUMS.txt`. The AUR `openmoka` package now installs the prebuilt Linux tarball, while `openmoka-git` builds from source.
- **Fixes:** Rust input and Focus Guard fixes, X11 `RECORD` and cross-platform build repairs, updates for current `rodio`, `windows`, and `core-graphics` crate APIs, and bundle identifier normalized to `org.openmoka.desktop`.
- **Release metadata:** AppStream metadata and macOS LaunchAgent files now use the `org.openmoka.desktop` identifier. The optional Settings update check is the only outbound request.
- **Licensing and docs:** Added per-asset `LICENSE.txt` notices, the `LICENSES.md` index, and refreshed README, AGENTS, architecture, contributing, security, changelog, and release notes for the current modules and behavior.

## 1.7.0 (2026-12-30)

- Added the Astro website under `website/` with live cat and panel demos, interactive desktop preview, downloads, help, and policy pages.
- Restored original cat artwork; fixed Focus Guard walk overlay painting, coat colors, and outline rendering.
- Split the frontend into `src/cat/`, `src/panel/`, `src/walk/`, and `src/shared/`; replaced Vite with Bun bundler and dev server.
- Replaced JS string injection with typed Tauri events and commands through `src/shared/bridge.ts`.
- Fixed Windows input/Focus Guard behavior, overlay activation, fullscreen detection, and Linux/macOS key repeat handling.
- Added branded Windows, macOS, and Linux installer assets and packaging metadata.

## 1.6.2 (2026-12-30)

First public release of OpenMoka under `AGPL-3.0-only`.

- Rebranded package, binary (`openmoka`), icons, and desktop metadata, now using the `org.openmoka.desktop` bundle ID; removed proprietary links and license gates.
- Switched to Bun tooling and added GitHub Actions CI plus release builds for Linux, macOS, and Windows packages.
- Fixed cat SVG layers, idle eyelids, arms, paw mirroring, angry/swat states, catnip reaction, and the scaled Focus Guard swat overlay.
