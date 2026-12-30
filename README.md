<p align="center">
  <img src="src-tauri/icons/openmoka.svg" alt="OpenMoka Logo" width="144" />
</p>

<h1 align="center">OpenMoka</h1>

<p align="center">
  A free, AGPL-3.0 desktop focus cat companion and distraction guard for Linux, macOS, and Windows.
</p>

<p align="center">
  <a href="https://github.com/rebizzz/openmoka/releases">
    <img src="https://img.shields.io/github/v/release/rebizzz/openmoka?style=for-the-badge&color=ff8a3d&labelColor=2b2320" alt="Release" />
  </a>
  <a href="https://github.com/rebizzz/openmoka/actions/workflows/ci.yml">
    <img src="https://img.shields.io/github/actions/workflow/status/rebizzz/openmoka/ci.yml?style=for-the-badge&label=CI&labelColor=2b2320" alt="CI" />
  </a>
  <a href="https://github.com/rebizzz/openmoka/commits/main">
    <img src="https://img.shields.io/github/last-commit/rebizzz/openmoka?style=for-the-badge&color=3aa76d&labelColor=2b2320" alt="Last Commit" />
  </a>
  <a href="LICENSE">
    <img src="https://img.shields.io/badge/License-AGPL--3.0-4f86c6?style=for-the-badge&labelColor=2b2320" alt="AGPL-3.0 License" />
  </a>
</p>

<br />

OpenMoka puts an interactive cat on your desktop with a miniature mechanical keyboard, mouse, sticky note, and desk clock. It taps along as you type, mirrors your clicks and scrolling, hides during fullscreen apps, tracks focus stats, plays mechanical key clicks and procedural ambient soundscapes, and swats distracting browser tabs when you lose focus.

Everything runs locally with no accounts, no telemetry, and no paid features locked away.

## Screenshots

<table>
  <tr>
    <td align="center">
      <img src="docs/assets/panel-timer.png" alt="Timer dashboard and desktop cat" width="100%" /><br />
      <sub><b>Timer &amp; Desktop Cat</b> — desk clock, tasks, to-dos, and presets</sub>
    </td>
    <td align="center">
      <img src="docs/assets/panel-cat.png" alt="Wardrobe and desk customization" width="100%" /><br />
      <sub><b>Wardrobe &amp; Desk</b> — 10 coats, 24 accessories, 24 desk themes</sub>
    </td>
    <td align="center">
      <img src="docs/assets/panel-sounds.png" alt="Sounds and ambient mixer" width="100%" /><br />
      <sub><b>Sounds &amp; Mixer</b> — keystroke packs and 10 ambient channels</sub>
    </td>
  </tr>
</table>

## What It Includes

- **Desktop overlay cat:** Click-through transparent window with GPU-split SVG layers, 5-row keyboard paw mapping, left-paw mouse mirror, blinking/yawning/sleeping states, pat-to-purr, smooth dragging, and a `catnip` easter egg (type `catnip` anywhere).
- **Pomodoro & tasks:** Drag or scroll the desk clock to wind minutes, toggle focus/break modes, track current tasks and queued to-dos with 5 sticky-note themes, or use the fullscreen nap basket during breaks.
- **Focus stats:** Daily goal progress ring, streak counter, 7-day bar chart, minute-shaded calendar heatmap, time-of-day focus breakdown, and weekly done log.
- **Sounds:** 4 CC0 mechanical keyboard packs (`Classic`, `Deep`, `Crisp`, `Soft`) + custom WAV/MP3 files via `rodio`, plus a 10-channel WebAudio ambient mixer (`Rain`, `Thunder`, `Ocean waves`, `Birdsong`, `Grassland`, `Paddy field`, `Stream`, `Fireplace`, `White noise`, `Brown noise`).
- **Focus guard:** Watches active browser titles during focus sessions and swats distracting sites (`YouTube`, `Instagram`, `TikTok`, `Reddit`, `X`, etc.) in `Gentle`, `Warn first`, or `Strict` mode.
- **Global hotkeys:** `Ctrl + Alt + P` (start/pause), `N` (add to-do), `D` (finish task), `S` (skip), `R` (reset), `C` (show/hide cat), `O` (open panel). On macOS, `Control + Option` maps to the same shortcuts.

## Installation

Pre-built binaries for Linux, macOS, and Windows are published on the [Releases](https://github.com/rebizzz/openmoka/releases) page:

- **Debian / Ubuntu:** download `.deb` and install with `sudo apt install ./openmoka_*.deb`
- **Fedora / openSUSE / RHEL:** download `.rpm` and install with `sudo dnf install ./openmoka-*.rpm`
- **Arch Linux:** download `.pkg.tar.zst` and install with `sudo pacman -U openmoka-*.pkg.tar.zst`, or build from source using [`packaging/PKGBUILD`](packaging/PKGBUILD):
  ```bash
  makepkg -si -p packaging/PKGBUILD
  ```
- **Portable Linux:** `.AppImage` or `.tar.zst` archive
- **macOS:** `.dmg` or `.app.tar.gz` (`arm64` Apple Silicon & `x64` Intel)
- **Windows:** `.msi` or `.exe` installer

## Linux Wayland & X11 Notes

OpenMoka uses standard protocols rather than tying itself to one desktop or window manager:

- **Overlay & dragging:** Uses `gtk-layer-shell` (`LAYER_OVERLAY`) when your Wayland compositor supports `wlr-layer-shell`, paired with `zwp_relative_pointer_v1` + `GdkFrameClock` frames for smooth dragging.
- **Active window & fullscreen detection:** Uses `zwlr_foreign_toplevel_manager_v1` across compliant Wayland compositors, with Hyprland (`hyprctl`), Sway (`swaymsg`), Niri (`niri`), KDE (`kdotool`), and X11 EWMH fallbacks.
- **Global keystrokes on Wayland:** Wayland isolates input events between windows. Add your user to the `input` group so `evdev` can mirror global typing cleanly:
  ```bash
  sudo usermod -aG input "$USER"
  ```
  Then log out and back in. On NixOS, add `"input"` to `users.users.<name>.extraGroups`. X11/XWayland sessions use `XRecord` and work without group changes.

## Building from Source

You need **Bun**, **Rust** (stable), and platform GUI libraries (WebKitGTK 4.1, GTK3, AppIndicator, ALSA, X11/XTest/Xi, OpenSSL on Linux).

### Nix / NixOS

```bash
nix-shell
bun install
bun run build
cd src-tauri && cargo build --release
```

Or use the convenience runner:

```bash
./run.sh --panel
```

### Standard Linux / macOS / Windows

```bash
bun install
bun run build
bun x tauri build
```

## Documentation

- [`AGENTS.md`](AGENTS.md) — Repo layout, IPC contracts, and checks for contributors and agents
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — Window topology, Wayland protocols, and backend modules
- [`CONTRIBUTING.md`](CONTRIBUTING.md) — Local dev workflow and PR expectations
- [`CHANGELOG.md`](CHANGELOG.md) — Release history

## License

- Source code: **GNU Affero General Public License v3.0 (`AGPL-3.0-only`)** — see [`LICENSE`](LICENSE)
- Keyboard sound packs in [`public/sounds/`](public/sounds/): **CC0 1.0 Public Domain** — see [`public/sounds/LICENSE.txt`](public/sounds/LICENSE.txt)
