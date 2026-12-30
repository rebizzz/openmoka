# AGENTS.md — Contributor & AI Agent Guide for OpenMoka

Welcome! This file gives engineers and coding agents the practical context needed to work safely and effectively on **OpenMoka**.

## 1. Project Snapshot

- **What it is:** A free, open-source (**AGPL-3.0-only**), cross-platform desktop focus cat companion and distraction guard.
- **Stack:** **Tauri v2** + **Rust** (`src-tauri/`) for native OS windows, global input, tray, audio, and Focus Guard; **TypeScript + Vite** bundled with **Bun** (`src/`) for the multi-window UI.
- **Target Platforms:**
  - **Linux:** Wayland compositors (`wlr-layer-shell` + `zwp_relative_pointer_v1` + `zwlr_foreign_toplevel_manager_v1` + Hyprland/Sway/Niri/KDE fallbacks) and X11/XWayland.
  - **Windows:** Win32 low-level keyboard/mouse hooks + foreground window inspection + registry autostart + `enigo`.
  - **macOS:** Cocoa/AppKit private transparent windows + LaunchAgent autostart + AppleScript/CG window checks + `enigo`.

## 2. Hard Invariants (Do Not Break These)

1. **Zero corporate lock-ins or telemetry:** Never re-introduce license keys, paywalls, analytics, external update checks to proprietary domains, or closed-source links. Everything runs locally.
2. **No WM-specific hacks:** Keep Linux features working across major desktops and Wayland compositors using standard protocols (`wlr-layer-shell`, `wlr-foreign-toplevel-manager`, `zwp-relative-pointer`, X11 EWMH). Never hardcode logic for niche window managers.
3. **Strict compiler gates:** [`src-tauri/Cargo.toml`](src-tauri/Cargo.toml) sets `dead_code = "deny"`, `unused_imports = "deny"`, `unused_variables = "deny"`, `unused_mut = "deny"`, and `unsafe_code = "deny"` (keep `#[allow(unsafe_code)]` tightly scoped to OS FFI/Wayland modules).
4. **Mutex poison safety:** Always lock shared `AppState` with `.lock().unwrap_or_else(|e| e.into_inner())` so a thread panic never cascades across timers/guards.
5. **Use Bun for JS/TS:** All frontend dependency management and bundling runs through `bun` (`bun install --frozen-lockfile`, `bun run typecheck`, `bun run build`). Do not commit `package-lock.json`.

## 3. Repository Map

- **Frontend Windows & Scripts:**
  - `index.html` + `src/cat.ts` — Main transparent desktop cat widget (`cat` window): SVG layering (`splitLayers()`), `handDrawn()` fur/whisker/basket generation, typing/mouse/clock animations, sticky notes, break nap takeover overlay, `catnip` easter egg.
  - `panel.html` + `src/panel.ts` + `src/styles/panel.css` — Control panel (`panel` window): `Timer`, `Stats`, `Your cat`, `Sounds`, `Focus guard`, `Settings` tabs using non-destructive `morph()` DOM diffing.
  - `walk.html` + `src/walk.ts` — Transparent fullscreen overlay (`walk` window) that draws the cat's reaching paw swatting distracting browser tabs.
  - `src/sprites.ts` — Shared SVG `<defs>`, cat geometry, wardrobe items, and break basket markup.
  - `src/bridge.ts` — Emulates `window.webkit.messageHandlers.{pc,panel,walk}` over Tauri `invoke` (`pc_message`, `panel_message`, `walk_message`) and hydrates `window.__PC_STORE`.
  - `src/ambient.ts` — WebAudio procedural ambient soundscapes & mixes (`sounds/ambient/`).
- **Rust Backend (`src-tauri/src/`):**
  - `lib.rs` — Window creation (`cat`, `panel`, `walk`), Tauri command handlers, eval helpers (`eval_cat`, `eval_panel`, `eval_walk`).
  - `state.rs` — Persistent `store.json` config (`dirs::config_dir()/openmoka/store.json`), panel model serialization, menu actions, timer state.
  - `input.rs` — Global keystroke/mouse/scroll monitoring (`evdev` + `XRecord` on Linux, `WH_KEYBOARD_LL`/`WH_MOUSE_LL` on Windows) & global shortcuts (`Ctrl+Alt+P/N/D/S/R/C/O`).
  - `guard.rs` — Distraction detection, active browser title matching (`active_browser_title()`), tab closing (`close_active_tab()`), and reach-swat triggering.
  - `platform_linux.rs` & `wayland_drag.rs` — `gtk-layer-shell` overlay anchoring, `GdkFrameClock`-paced `zwp_relative_pointer_v1` dragging, `zwlr_foreign_toplevel_manager_v1` active window & fullscreen tracking, and X11 fallback.
  - `platform_win.rs` & `platform_mac.rs` — Windows & macOS window positioning, fullscreen checks, and autostart.
  - `audio.rs` & `tray.rs` — Mechanical keyboard keystroke audio synth/WAV playback and tray menu.
- **Packaging & CI:**
  - `packaging/openmoka.desktop`, `packaging/PKGBUILD`, `packaging/make-arch-zst.sh`
  - `.github/workflows/ci.yml` & `.github/workflows/release.yml`

## 4. Verification Checklist (Run Before Every Commit)

On NixOS / Nix (with `shell.nix`):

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

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for IPC schemas and threading details.
