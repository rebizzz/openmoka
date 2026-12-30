# Contributing

Bug reports, fixes, packaging improvements, and feature PRs are welcome.

## Setup

Install **Bun**, **Rust** (`clippy`, `rustfmt`), and Tauri v2 system libraries (or use `nix-shell` on NixOS/Nix). Note that the Rust binary embeds `../dist`, so the frontend must be built before running or packaging Rust directly.

```bash
bun install --frozen-lockfile
bun run build
bun x tauri dev -- --panel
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
- Guard OS-specific code cleanly with `#[cfg(target_os = "...")]` so Linux, macOS, and Windows stay warning-free.
- Keep commits small and focused.
