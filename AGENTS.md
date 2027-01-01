# AGENTS.md

Practical notes for coding agents working in this repo.

## Repo layout

- **Backend (`src-tauri/src/`):** Rust + Tauri v2 (`openmoka`). Windows (`cat`, `panel`, `walk`), `store.json` persistence, global input, Focus Guard, tray menu, audio (`rodio`), and platform code.
- **Frontend (`src/`):** Strict TypeScript bundled with Bun (`scripts/build.ts`) and served in dev by `scripts/dev.ts` on port 1420 at `/`. Multi-page app with `src/index.html`, `src/panel.html`, and `src/walk.html`. IPC goes through typed Tauri events and commands in `src/shared/bridge.ts`.
- **Cat window (`src/cat/`):**
  - Entry: `cat.ts`, plus `ambient.ts` for procedural and looped ambient audio.
  - Models: `models/{defs,rig,nap,index}.ts` hold the cat rig, basket/nap model, shared defs, and SVG models with `models/LICENSE.txt`.
  - Data: `data/{coats,lines,keyboard,types,index}.ts`.
  - Helpers: `lib/{audio,geometry,keyboard,layers}.ts`.
  - Features: `pat.ts` (hold/pat, purr, drag/carry), `catnip.ts` + `nipArt.ts` + `nipMath.ts`, `desk.ts`, `overlay.ts` (break takeover), `task.ts`, `note.ts`, `todo.ts`.
  - Styles: `styles/*.css`, imported in order by `styles/cat.css`.
- **Panel window (`src/panel/`):**
  - Entry and controller modules: `panel.ts`, `runtime.ts`, `actions.ts`, `inputs.ts`, `modal.ts`, `dom.ts`, `onboarding.ts`, `catnip.ts`.
  - Data: `data/{assets,parse,types,index}.ts`.
  - View: `view/{render,context,morph}.ts` and `view/pages/{timer,stats,cat,sound,guard,settings}.ts`.
  - Demo mode: `demo/{fixture,controller}.ts` for the browser build when Tauri is absent.
  - Styles: split files in `styles/*.css`, linked from `panel.html`.
- **Walk overlay (`src/walk/walk.ts`):** Fullscreen transparent reach-out paw overlay for Focus Guard swats, driven by typed `walk-command` events.
- **Shared (`src/shared/`):** `bridge.ts` (typed IPC, `invoke`, `listen`, `@tauri-apps/api`) and `sprites.ts` (shared SVG defs and cat-stage builders). No `__TAURI_INTERNALS__` access and no `window.webkit` shim.
- **Native modules:**
  - `src-tauri/src/platform/{linux,windows,macos}/`: layer shell, drag, toplevel/window queries, fullscreen detection, autostart.
  - `src-tauri/src/guard/`: Focus Guard detection, matching, verified tab close, swat timeline.
  - `src-tauri/src/input/`: evdev/XRecord/CGEventTap/Win32 hooks feeding batched input events.
  - `src-tauri/src/ipc/`: typed `PcMessage`, `PanelMessage`, `WalkMessage` contracts and outbound `CatCommand`, `CatInput`, `PanelCommand`, `WalkCommand` events.
- **Packaging and installers:** `src-tauri/installer/` (DMG, NSIS, WiX art and hooks), `packaging/` (desktop entry, AppStream metadata, Arch packaging script), `aur/` (`openmoka` prebuilt and `openmoka-git` VCS packages).
- **Website (`website/`):** Astro static site with its own assets, live app demo, help/download pages, and no trackers. It deploys to GitHub Pages at `https://rebizzz.github.io/openmoka/` with Astro `base: '/openmoka'`; links and assets in site code must include that base. The workflow runs when `website/**`, `src/**`, `public/**`, `scripts/**`, lockfiles, `package.json`, `tsconfig.json`, or the workflow itself change. Do not copy competitor text, user comments, or download counts.

## Frontend file naming and cleanup

- No hyphenated frontend filenames. Use short role-based names (`catnip.ts`, `nipArt.ts`, `nipMath.ts`, `onboarding.ts`), not `cat-something.ts` or `panel-something.ts` inside a feature folder.
- Keep window entrypoints at the feature root, models/data in `models/` or `data/`, view/template/DOM code in `view/`, and behavior helpers in `lib/` or root feature modules.
- When moving or renaming frontend files, update all imports and the `<link>`/`<script>` tags in `src/*.html` and `scripts/build.ts` if needed.
- Delete dead helpers, messages, and shim layers instead of keeping legacy wrappers. Breaking internal APIs is fine when user behavior and checks stay green.

## Non-negotiable rules

1. Keep everything free, local-only, and **AGPL-3.0-only**. No license gates, telemetry, analytics, or proprietary endpoints. The only permitted external request is the user-triggered GitHub Releases update check; keep CSP allowances narrow.
2. Prefer standard protocols and native APIs first (`wlr-layer-shell`, `wlr-foreign-toplevel-manager`, `zwp-relative-pointer`, X11 EWMH, native Win32/macOS APIs). Compositor CLI helpers (`hyprctl`, `swaymsg`, `niri`, `kdotool`, `wtype`, `ydotool`, `xdotool`) are capability-detected fallbacks with timeouts only.
3. `src-tauri/Cargo.toml` denies `dead_code`, `unused_imports`, `unused_variables`, `unused_mut`, and `unsafe_code`. Keep `unsafe` inside narrow FFI leaf modules with documented `SAFETY` comments.
4. Lock `AppState` with `.lock().unwrap_or_else(|e| e.into_inner())`; never silently drop a poisoned lock or hold the mutex across blocking I/O.
5. Use **Bun** (`bun install --frozen-lockfile`, `bun run typecheck`, `bun run build`, `bun x tauri ...`). Production frontend build is Bun's bundler, not Vite. Never add `package-lock.json`. TypeScript stays `strict` with `noUnusedLocals` and `noUnusedParameters`.
6. Avoid stringly-typed `eval` or JavaScript injection in WebViews. Use typed IPC and events.
7. Keep security/privacy docs honest when permissions, storage, or data flows change.
8. Never print, log, paste, or commit secrets, tokens, or private keys.

## Version and release notes

- Manifests are kept in sync by `scripts/check-versions.sh`: `package.json`, `src-tauri/Cargo.toml`, `src-tauri/tauri.conf.json`, `flake.nix`, `aur/openmoka/PKGBUILD`, `website/package.json`, and `packaging/org.openmoka.desktop.metainfo.xml`.
- Keep `CHANGELOG.md` and `RELEASE_NOTES.md` in plain, specific prose without em dashes.
- Release assets publish versioned builds (such as `OpenMoka_<version>_x64-setup.exe` and `OpenMoka_<version>_arm64.dmg`) alongside stable `openmoka_latest.*` aliases (`openmoka_latest.exe`, `openmoka_latest.msi`, `openmoka_latest-arm64.dmg`, `openmoka_latest-x64.dmg`, `openmoka_latest.deb`, `openmoka_latest.rpm`, `openmoka_latest.AppImage`, `openmoka_latest.pkg.tar.zst`, `openmoka_latest-linux.tar.zst`) plus `SHA256SUMS.txt`.

## Licensing and assets

- Source code and original artwork are AGPL-3.0-only (root `LICENSE`).
- Every asset folder has its own `LICENSE.txt`; new asset directories need one. `LICENSES.md` is the asset index and `NOTICE` is the top-level summary. Update both when adding or moving artwork.
- App icons, tray icon, and DMG/NSIS/MSI installer artwork use the website mark: peach rounded badge, black cat face, lime eyes. Keep new icon or installer art consistent with it.
- Keyboard sounds and ambient loops are CC0 1.0 (see `public/sounds/LICENSE.txt`). `public/nono.mp3` has unknown provenance and is documented in `public/LICENSE.txt`. Website fonts are OFL 1.1; favourite tile icons are Simple Icons (CC0).

## Checks

Run before handing off:

```bash
nix-shell --run '
  bun install --frozen-lockfile &&
  bash scripts/check-versions.sh &&
  bun run typecheck &&
  bun run build &&
  cd src-tauri &&
  cargo fmt --check &&
  cargo clippy --all-targets -- -D warnings &&
  cargo test --locked
'
```

Without Nix, run the same commands directly with Bun and Rust installed.

## Commit style

- Small, focused commits with short imperative subjects such as `feat(panel): ...`, `fix(app): ...`, `docs: ...`, `chore(deps): ...`.
- Keep docs-only changes separate from code changes when practical.
