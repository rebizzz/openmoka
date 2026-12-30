# AGENTS.md

Notes for humans and coding agents working in this repo.

## Stack & Layout

- **Backend (`src-tauri/src/`):** Rust + Tauri v2 (`openmoka`). Manages windows (`cat`, `panel`, `walk`), `store.json` persistence, global input, Focus Guard, tray menu, and audio (`rodio`).
- **Frontend (`src/`):** Strict TypeScript bundled with Bun's built-in bundler (`scripts/build.ts`) and served in dev by `scripts/dev.ts`. Multi-page app (`src/index.html`, `src/panel.html`, `src/walk.html`) speaking to Rust through typed Tauri events and commands in `src/shared/bridge.ts`.
- **Installers (`src-tauri/installer/`, `packaging/`):** Branded NSIS/WiX images and hooks, macOS DMG background, Linux AppStream metadata/desktop entry/packages.
- **Website (`website/`):** Astro landing site (plain HTML/CSS + small vanilla TS enhancement script), own screenshots/assets, no trackers. Deployed by `.github/workflows/website.yml` only when `website/**` changes. Uses `base: '/'` and GitHub Releases links; never copy competitor text, user comments or download numbers.

Key modules:
- `src/shared/bridge.ts`, `src/shared/sprites.ts` — Typed Tauri v2 IPC (`invoke`, `listen`, `@tauri-apps/api`) and shared SVG defs/cat-stage builders. No `__TAURI_INTERNALS__` access, no `window.webkit` shim.
- `src/cat/cat.ts`, `cat-data.ts`, `cat-geometry.ts`, `cat.css`, `ambient.ts` — Cat SVG split-layer renderer, coats/dialogue data, pure geometry helpers, ribbon arms, keyboard/mouse/clock interaction, `catnip` sequence, break nap overlay, sticky note, and ambient audio.
- `src/panel/panel.ts`, `panel-view.ts`, `panel-assets.ts`, `panel-types.ts`, `panel.css` — Control panel controller, DOM-morphing renderer, typed templates/assets, and non-destructive `morph()` patching so live updates don't drop clicks or disrupt inputs.
- `src/walk/walk.ts` — Fullscreen transparent reach-out paw overlay (`src/walk.html`) driven by typed `walk-command` events.
- `src-tauri/src/platform/{linux,windows,macos}/` — Layer-shell/drag/toplevel queries, Win32 FFI + fullscreen/overlay handling, macOS accessibility/fullscreen, autostart.
- `src-tauri/src/guard/` & `src-tauri/src/input/` — Global input monitoring, batched input events, Focus Guard detection/matching/swat/verified tab closing.
- `src-tauri/src/ipc/` — Typed message contracts (`PcMessage`, `PanelMessage`, `WalkMessage`) and typed outbound events (`CatCommand`, `CatInput`, `PanelCommand`, `WalkCommand`).

## Non-Negotiable Rules

1. Keep everything free, local-only, and **AGPL-3.0-only**. Never add license gates, telemetry, or external proprietary endpoints.
2. Prefer standard protocols (`wlr-layer-shell`, `wlr-foreign-toplevel-manager`, `zwp-relative-pointer`, X11 EWMH, native Win32/macOS APIs) first. Compositor-specific CLI adapters (`hyprctl`, `swaymsg`, `niri`, `kdotool`, `wtype`, `ydotool`, `xdotool`) are allowed strictly as capability-detected fallbacks with timeouts, never as unconditional assumptions.
3. [`src-tauri/Cargo.toml`](src-tauri/Cargo.toml) enforces `dead_code = "deny"`, `unused_imports = "deny"`, `unused_variables = "deny"`, `unused_mut = "deny"`, and `unsafe_code = "deny"`. Isolate `unsafe` inside narrow OS FFI modules with documented `SAFETY` invariants.
4. Lock `AppState` with `.lock().unwrap_or_else(|e| e.into_inner())` — never silently discard a poisoned lock or hold the mutex across blocking I/O.
5. Use **Bun** (`bun install --frozen-lockfile`, `bun run typecheck`, `bun run build`, `bun x tauri ...`). Production frontend build is Bun's bundler (`scripts/build.ts`), not Vite. Don't add `package-lock.json`. TypeScript must stay `strict: true`.
6. **Fresh, clean code over legacy bloat.** Delete dead helpers/messages/shim layers and rewrite or split modules when that produces simpler, safer code. Breaking old internals is fine if the user-facing behavior improves and the checks stay green — don't preserve workarounds just because they existed. Avoid stringly-typed `eval`/JavaScript injection; use typed IPC/events.
7. Use native platform APIs and check current official docs before adding platform workarounds. Never fake platform behavior or hide failures with catch-all retries.
8. Keep security/privacy docs honest when permissions or data flows change.

## Verification Command

```bash
nix-shell --run '
  bun install --frozen-lockfile &&
  bun run typecheck &&
  bun run build &&
  cd src-tauri &&
  cargo fmt --check &&
  cargo clippy --all-targets -- -D warnings &&
  cargo test --locked
'
```
