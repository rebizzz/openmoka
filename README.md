# OpenMoka

A free, open-source (**AGPL-3.0**), cross-platform desktop focus cat companion built with **Tauri v2**, **Rust**, **TypeScript**, **Vite**, and **Bun**.

Works seamlessly across **Linux** (Wayland compositors with `wlr-layer-shell` like Hyprland, Sway, Niri, River, Wayfire, Labwc, plus GNOME, KDE, and X11/XWayland), **Windows**, and **macOS**.

## Features

- **Desktop Cat Companion:** Transparent, click-through, always-on-top cat sitting at an interactive miniature keyboard, mouse, and LCD clock.
- **Reacts to Everything:** Taps the matching keys as you type, mirrors mouse clicks & scrolling, follows your pointer with its eyes, purrs when patted, naps when idle, and hides a full `catnip` easter egg (type `catnip` anywhere!).
- **Pomodoro Timer & Break Takeover:** Scroll or drag the desk clock to wind minutes, switch between Focus / Short break / Long break, save presets, and take full-screen nap breaks.
- **Sticky Task Note & To-dos:** Floats beside the cat in 5 styles (`Classic`, `Handwritten`, `Pushpin`, `Progress`, `Stack`) and 5 colors with live session check-ins and a full to-do list.
- **Stats & Insights:** Daily goal ring, streak tracker, 7-day chart, monthly focus heatmap, 30-day time-of-day breakdown, and weekly task log.
- **Wardrobe & Desk Themes:** 10 cat coats, 24 accessories (headwear, eyewear, neckwear), 8 keyboard styles, 8 mouse styles, and 8 clock styles.
- **Keyboard & Ambient Sounds:** 4 CC0 mechanical keyboard sound packs (`Classic`, `Deep`, `Crisp`, `Soft`) + custom WAV/MP3 support, alongside a 10-channel procedural WebAudio ambient mixer with 6 curated mixes.
- **Focus Guard (Distraction Swatter):** Detects distracting browser tabs when you doom-scroll during focus sessions (`Warn first`, `Strict`, or `Gentle` mode) and swats them away with a live paw overlay.
- **Global Shortcuts:** `Ctrl + Alt + P/N/D/S/R/C/O` to toggle/reset/skip the timer, add/finish tasks, hide/show the cat, or open the dashboard from any app.
- **100% Local & Private:** Zero accounts, zero telemetry, zero network requests. Everything lives locally on your machine.

## Download & Install

Pre-built installers for **Linux** (`.deb`, `.rpm`, `.pkg.tar.zst`, `.tar.zst`, `.AppImage`), **macOS** (Apple Silicon & Intel `.dmg` / `.app.tar.gz`), and **Windows** (`.msi` / `.exe`) are published on the [Releases page](https://github.com/rebizzz/openmoka/releases).

### Arch Linux (from source via `PKGBUILD`)

```bash
makepkg -si -p packaging/PKGBUILD
```

Or download `openmoka-<version>-1-x86_64.pkg.tar.zst` from Releases and install with `sudo pacman -U ...`.

## Building from Source

### NixOS / Nix

```bash
nix-shell
bun install
bun run build
cd src-tauri && cargo build --release
```

Or launch directly with the helper script:

```bash
./run.sh --panel
```

> **Wayland global keystrokes tip:** Wayland isolates keyboard events per window. To let the cat react to keystrokes globally across native Wayland apps, add your user to the `input` group (`sudo usermod -aG input $USER` or `"input"` in `extraGroups` on NixOS) and log back in. X11 and XWayland work out of the box.

### Linux / macOS / Windows

1. Install **Bun**, **Rust** (stable), and (on Linux) Tauri v2 system libraries (`webkit2gtk-4.1`, `gtk3`, `libayatana-appindicator3`, `gtk-layer-shell`, `alsa-lib`, `libx11`, `libxtst`, `libxi`, `openssl`).
2. Build & run:

```bash
bun install
bun run build
cd src-tauri && cargo build --release
```

## Documentation

- [`AGENTS.md`](AGENTS.md) — Guide for human contributors and AI coding agents
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — Multi-window architecture, IPC bridge, and Wayland/X11 internals
- [`CONTRIBUTING.md`](CONTRIBUTING.md) — Development setup and PR checklist
- [`CHANGELOG.md`](CHANGELOG.md) — Release history

## License

- Code: **GNU Affero General Public License v3.0 (`AGPL-3.0-only`)** — see [`LICENSE`](LICENSE)
- Keyboard sound packs in `public/sounds/`: **CC0 1.0 Public Domain** — see [`public/sounds/LICENSE.txt`](public/sounds/LICENSE.txt)
