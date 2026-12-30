# Contributing

Bug reports, fixes, packaging improvements, and feature PRs are welcome.

## Setup

Install **Bun**, **Rust** (`clippy`, `rustfmt`), and Tauri v2 system libraries (or use `nix-shell` on NixOS/Nix). Note that the Rust binary embeds `../dist`, so the frontend must be built before running or packaging Rust directly.

```bash
bun install --frozen-lockfile
bun run build
bun x tauri dev -- --panel
```

For quick browser cat preview without Tauri, run `bun run dev` and open `http://localhost:1420/`. The panel and walk overlay need the Tauri runtime for live data (`bun x tauri dev`).

```bash
bun run dev
```

For production bundles (`.deb`, `.rpm`, `.AppImage`, `.dmg`, `.msi`, `.exe`):

```bash
bun run build
bun x tauri build
```

## Before Opening a PR

Make sure all checks pass locally:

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

## Conventions

- All code is licensed under **AGPL-3.0-only** and runs completely offline/locally.
- TypeScript is `strict` with `noUnusedLocals`/`noUnusedParameters`; use typed IPC/events in `src/shared/bridge.ts` (`@tauri-apps/api`) rather than string eval or `__TAURI_INTERNALS__`.
- Guard OS-specific code cleanly with `#[cfg(target_os = "...")]` so Linux, macOS, and Windows stay warning-free.
- Prefer fresh, simple modules over legacy bloat; breaking internal APIs is fine when checks stay green.
- Keep commits small and focused.
