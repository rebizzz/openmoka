# Changelog

All notable changes to **OpenMoka** are documented in this file.

## [1.6.2] - 2026-12-30

### Highlights
- **Rebranded & Open-Sourced as OpenMoka** under **GNU AGPL-3.0-only**, with zero proprietary lock-ins, paywalls, or telemetry.
- **Bun Toolchain Migration:** Switched frontend builds, typechecking, lockfile (`bun.lock`), Nix shells, and CI to **Bun**.
- **Cross-Platform Packaging & CI/CD:** Added GitHub Actions CI (`typecheck`, `vite build`, `cargo fmt`, `clippy`, `cargo test` across Linux, macOS, Windows) and Release workflows building:
  - Linux: `.deb`, `.rpm`, `.AppImage`, Arch `.pkg.tar.zst`, portable `.tar.zst`
  - macOS: Apple Silicon & Intel `.dmg` and `.app.tar.gz`
  - Windows: `.msi` and NSIS `.exe`
- **Cat & Arm Physics Parity:** Restored GPU-composited SVG layer splitting (`splitLayers`), tapered ribbon arms, left-paw mouse tracking, 5-row perspective keyboard, fur texture & tufts, full `catnip` easter-egg sequence, angry/nono/swat expressions, and properly scaled distraction-swat animations.
- **Universal Linux Compatibility:** Implemented Wayland `zwp_relative_pointer_v1` smooth dragging and `zwlr_foreign_toplevel_manager_v1` active window / fullscreen detection alongside Hyprland, Sway, Niri, KDE, and X11/XWayland fallbacks.
