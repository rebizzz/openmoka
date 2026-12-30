# Contributing to OpenMoka

Thanks for helping make **OpenMoka** better! Every contribution helps keep this focus companion fast, private, and free as in freedom.

## Ground Rules

- **License:** All code contributions are licensed under the **GNU Affero General Public License v3.0 (`AGPL-3.0-only`)**.
- **Privacy & Freedom:** OpenMoka must never include telemetry, analytics, ads, paid gates, or closed-source dependencies.
- **Cross-Platform Respect:** Test or audit OS-specific code (`#[cfg(target_os = "...")]`) cleanly across Linux, macOS, and Windows.

## Local Development Setup

### Prerequisites

- **Bun** (1.x+)
- **Rust toolchain** (stable, with `clippy` and `rustfmt`)
- On **Linux**, Tauri v2 system libraries: WebKitGTK (`4.1`), GTK3, AppIndicator (`libayatana-appindicator3`), `gtk-layer-shell`, ALSA, OpenSSL, X11/XTest/Xi dev headers.
- On **NixOS / Nix**, just run `nix-shell` (or `nix develop`) in the repo root — everything is pre-configured.

### Running in Dev / Release

```bash
bun install
bun run build
cd src-tauri && cargo run -- --panel
```

Or use `./run.sh --panel` on NixOS/Linux.

## Pull Request Checklist

Before opening a pull request, make sure every CI gate passes cleanly:

```bash
bun run typecheck
bun run build
cd src-tauri
cargo fmt --check
cargo clippy --all-targets -- -D warnings
cargo test
```

## Commit Style

Keep commits focused and readable in logical slices (`feat(...)`, `fix(...)`, `refactor(...)`, `docs(...)`, `ci(...)`, `chore(...)`).
