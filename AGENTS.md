# AGENTS.md

Notes for humans and coding agents working in this repo.

## Stack & Layout

- **Backend (`src-tauri/src/`):** Rust + Tauri v2 (`openmoka`). Manages windows (`cat`, `panel`, `walk`), `store.json` persistence, global input (`evdev`/`XRecord`/Win32 hooks), Focus Guard, tray menu, and audio (`rodio`).
- **Frontend (`src/`):** TypeScript + Vite bundled with Bun. Multi-page app (`index.html`, `panel.html`, `walk.html`) speaking to Rust through `src/bridge.ts`.

Key modules:
- `src/cat.ts` & `src/sprites.ts` — Cat SVG split-layer renderer, ribbon arms, keyboard/mouse/clock interaction, `catnip` sequence, break nap overlay, sticky note.
- `src/panel.ts` & `src/styles/panel.css` — Control panel with non-destructive `morph()` DOM patching so live timer updates don't drop clicks or disrupt inputs.
- `src/walk.ts` — Fullscreen transparent reach-out paw overlay (`walk.html`) scaled from `PC.walkKit()`.
- `src-tauri/src/platform_linux.rs` & `wayland_drag.rs` — Layer-shell anchoring, `zwp_relative_pointer_v1` dragging, `zwlr_foreign_toplevel_manager_v1` window/fullscreen tracking, X11 fallback.
- `src-tauri/src/platform_win.rs` & `platform_mac.rs` — OS window placement, fullscreen check, active window title (`platform_win::active_window_title`), and autostart.
- `src-tauri/src/guard.rs` & `input.rs` — Global input monitoring and distraction tab matching/closing.

## Non-Negotiable Rules

1. Keep everything free, local-only, and **AGPL-3.0-only**. Never add license gates, telemetry, or external proprietary endpoints.
2. Keep Linux behavior universal across desktops and Wayland compositors (`wlr-layer-shell`, `wlr-foreign-toplevel-manager`, `zwp-relative-pointer`, DE fallbacks, X11). Don't hardcode compositor-specific hacks.
3. [`src-tauri/Cargo.toml`](src-tauri/Cargo.toml) enforces `dead_code = "deny"`, `unused_imports = "deny"`, `unused_variables = "deny"`, `unused_mut = "deny"`, and `unsafe_code = "deny"`. Isolate `unsafe` inside OS FFI modules (`platform_*`, `wayland_drag`, `win` in `input.rs`).
4. Lock `AppState` with `.lock().unwrap_or_else(|e| e.into_inner())`.
5. Use **Bun** (`bun install`, `bun run typecheck`, `bun run build`, `bun x tauri ...`). Don't add `package-lock.json`.

## Verification Command

```bash
nix-shell --run '
  bun install --frozen-lockfile &&
  bun run typecheck &&
  bun run build &&
  cd src-tauri &&
  cargo fmt --check &&
  cargo clippy --all-targets -- -D warnings &&
  cargo test
'
```
