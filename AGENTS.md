# AGENTS.md

Notes for humans and coding agents working in this repo.

## Stack & Layout

- **Backend (`src-tauri/src/`):** Rust + Tauri v2 (`openmoka`). Manages windows (`cat`, `panel`, `walk`), `store.json` persistence, global input, Focus Guard, tray menu, and audio (`rodio`).
- **Frontend (`src/`):** TypeScript + Vite bundled with Bun. Multi-page app (`index.html`, `panel.html`, `walk.html`) speaking to Rust through `src/bridge.ts`.

Key modules:
- `src/cat.ts` & `src/sprites.ts` — Cat SVG split-layer renderer, ribbon arms, keyboard/mouse/clock interaction, `catnip` sequence, break nap overlay, sticky note.
- `src/panel.ts` & `src/styles/panel.css` — Control panel with non-destructive `morph()` DOM patching so live timer updates don't drop clicks or disrupt inputs.
- `src/walk.ts` — Fullscreen transparent reach-out paw overlay (`walk.html`) scaled from `PC.walkKit()`.
- `src-tauri/src/platform_linux.rs` & `wayland_drag.rs` — Layer-shell anchoring, `zwp_relative_pointer_v1` dragging, `zwlr_foreign_toplevel_manager_v1` window/fullscreen tracking, X11 fallback.
- `src-tauri/src/platform_win.rs` & `platform_mac.rs` — OS window placement, fullscreen check, active window title, and autostart.
- `src-tauri/src/guard.rs` & `input.rs` — Global input monitoring and distraction tab matching/closing.

## Non-Negotiable Rules

1. Keep everything free, local-only, and **AGPL-3.0-only**. Never add license gates, telemetry, or external proprietary endpoints.
2. Prefer standard protocols (`wlr-layer-shell`, `wlr-foreign-toplevel-manager`, `zwp-relative-pointer`, X11 EWMH, native OS APIs) first. Compositor-specific CLI adapters (`hyprctl`, `swaymsg`, `niri`, `kdotool`, `wtype`, `ydotool`, `xdotool`) are allowed strictly as capability-detected fallbacks with timeouts, never as unconditional assumptions.
3. [`src-tauri/Cargo.toml`](src-tauri/Cargo.toml) enforces `dead_code = "deny"`, `unused_imports = "deny"`, `unused_variables = "deny"`, `unused_mut = "deny"`, and `unsafe_code = "deny"`. Isolate `unsafe` inside narrow OS FFI modules with documented `SAFETY` invariants.
4. Lock `AppState` with `.lock().unwrap_or_else(|e| e.into_inner())` — never silently discard a poisoned lock or hold the mutex across blocking I/O.
5. Use **Bun** (`bun install --frozen-lockfile`, `bun run typecheck`, `bun run build`, `bun x tauri ...`). Don't add `package-lock.json`.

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
