# Contributing

Bug reports, fixes, packaging improvements, and feature PRs are welcome.

## Setup

Install **Bun**, **Rust** (`clippy`, `rustfmt`), and Tauri v2 system libraries (or just enter `nix-shell` on NixOS/Nix).

```bash
bun install
bun run build
cd src-tauri && cargo run -- --panel
```

## Before Opening a PR

Make sure all CI checks pass locally:

```bash
bun run typecheck
bun run build
cd src-tauri
cargo fmt --check
cargo clippy --all-targets -- -D warnings
cargo test
```

## Conventions

- All code is licensed under **AGPL-3.0-only** and runs completely offline/locally.
- Guard OS-specific code cleanly with `#[cfg(target_os = "...")]` so Linux, macOS, and Windows stay warning-free.
- Keep commits small and focused.
