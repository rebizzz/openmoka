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
      <sub><b>Timer &amp; Desktop Cat</b> - desk clock, tasks, to-dos, and presets</sub>
    </td>
    <td align="center">
      <img src="docs/assets/panel-cat.png" alt="Wardrobe and desk customization" width="100%" /><br />
      <sub><b>Wardrobe &amp; Desk</b> - 10 coats, 24 accessories, 24 desk themes</sub>
    </td>
    <td align="center">
      <img src="docs/assets/panel-sounds.png" alt="Sounds and ambient mixer" width="100%" /><br />
      <sub><b>Sounds &amp; Mixer</b> - keystroke packs and 10 ambient channels</sub>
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
- **Arch Linux:** download `.pkg.tar.zst` and install with `sudo pacman -U openmoka-*.pkg.tar.zst`, or build from source using [`aur/openmoka/PKGBUILD`](aur/openmoka/PKGBUILD):
  ```bash
  makepkg -si -p aur/openmoka/PKGBUILD
  ```
- **Portable Linux:** `.AppImage` or `.tar.zst` archive
- **macOS:** branded `.dmg` or `.app.tar.gz` (`arm64` Apple Silicon & `x64` Intel)
- **Windows:** branded `.msi` or NSIS `.exe` installer with Start-menu entry and a standard `uninstall.exe` (also listed in Settings → Apps)

## Platform Support Matrix

| Feature | Linux (wlroots / X11) | Linux (GNOME / KDE Wayland) | Windows | macOS |
|---|---|---|---|---|
| **Desktop cat overlay & corner anchor** | Full (`gtk-layer-shell` / X11) | Partial on GNOME (`wlr-layer-shell` unsupported); KDE varies | Full | Full |
| **Global typing, mouse & cursor gaze** | Full via `evdev` (`input` group) or X11 `XRecord` | Native Wayland requires `input` group (`evdev`) | Full (low-level hooks, WebView2 kept awake) | Full (`CGEventTap` + Accessibility) |
| **Active browser guard & fullscreen hide** | Full (`wlr-foreign-toplevel`, `hyprctl`, `swaymsg`, `niri`, X11) | Requires compositor adapter (`kdotool` on KDE); limited on GNOME | Full (foreground process + class identity, Chromium-style fullscreen check) | Full (AppleScript title check + native fullscreen detection) |
| **Tab closing (`Ctrl+W` / `Cmd+W`)** | `wtype`, `ydotool`, `hyprctl`, `xdotool`, XTest | `ydotool` / compositor-dependent | Full (verified active browser re-check, non-activating paw overlay) | `Cmd+W` (requires Accessibility permission) |

> **Keyboard repeat & AltGr:** OpenMoka mirrors held-key repeat animations on Windows/macOS/Linux while global hotkeys trigger once per press. Windows AltGr (Ctrl+Right Alt) typing is mirrored normally and never triggers shortcuts; shortcuts use genuine Ctrl+Left Alt.
>
> **Wayland `input` group warning:** Native Wayland global keystroke mirroring needs read access to `/dev/input/event*`, which can observe sensitive input including passwords. It is opt-in and never required on X11 or Windows/macOS. See [`SECURITY.md`](SECURITY.md).
| **Open at login (autostart)** | `$XDG_CONFIG_HOME/autostart/openmoka.desktop` | Same | `HKCU\...\Run` | LaunchAgent plist |

## Linux Wayland & X11 Notes

OpenMoka uses standard protocols where available rather than tying itself to one desktop or window manager:

- **Overlay & dragging:** Uses `gtk-layer-shell` (`LAYER_OVERLAY`) when your Wayland compositor supports `wlr-layer-shell`, paired with `zwp_relative_pointer_v1` + `GdkFrameClock` frames for smooth dragging. GNOME Wayland does not expose `wlr-layer-shell`, so positioning falls back to standard window rules there.
- **Active window & fullscreen detection:** Uses `zwlr_foreign_toplevel_manager_v1` on compliant compositors, with cached `hyprctl`, `swaymsg`, `niri`, KDE (`kdotool`), and X11 EWMH fallbacks.
- **Global keystrokes & cursor gaze on Wayland:** Wayland isolates input events between windows. Adding your user to the `input` group lets `evdev` read `/dev/input/event*` across native Wayland apps (note that `input`-group membership grants read access to raw input devices for processes under your user; see [`SECURITY.md`](SECURITY.md)):
  ```bash
  sudo usermod -aG input "$USER"
  ```
  Then log out and back in. On NixOS, add `"input"` to `users.users.<name>.extraGroups`. X11/XWayland sessions use `XRecord` for X11 apps without needing `input`-group changes.
- **Tab closing on Wayland:** Install `wtype` (wlroots virtual-keyboard) or `ydotool`; on X11 `xdotool` or built-in XTest works out of the box.

## Building from Source

You need **Bun**, **Rust** (stable), and platform GUI libraries. Because `src-tauri` embeds `../dist`, always run `bun run build` before invoking Cargo or `tauri build`. The production frontend is compiled with Bun's bundler (`scripts/build.ts`); `bun run dev` starts a local Bun dev server on `http://localhost:1420/`.

### System Prerequisites (Linux)

- **Debian / Ubuntu:**
  ```bash
  sudo apt install libwebkit2gtk-4.1-dev libgtk-3-dev libgtk-layer-shell-dev \
    libayatana-appindicator3-dev librsvg2-dev libssl-dev libasound2-dev \
    libxtst-dev libxi-dev patchelf wtype xdotool
  ```
- **Fedora:**
  ```bash
  sudo dnf install webkit2gtk4.1-devel gtk3-devel gtk-layer-shell-devel \
    libappindicator-gtk3-devel librsvg2-devel openssl-devel alsa-lib-devel \
    libXtst-devel libXi-devel patchelf wtype xdotool
  ```
- **Arch Linux:**
  ```bash
  sudo pacman -S webkit2gtk-4.1 gtk3 gtk-layer-shell libappindicator-gtk3 \
    librsvg openssl alsa-lib libxtst libxi patchelf wtype xdotool
  ```

### Nix / NixOS

```bash
nix-shell --run 'bun install --frozen-lockfile && bun run build && bun x tauri build'
```

Or launch directly during local testing:

```bash
./run.sh --panel
```

### macOS / Windows / Standard Build

```bash
bun install --frozen-lockfile
bun run build
bun x tauri build
```

Installers and bundles land under `src-tauri/target/release/bundle/`. Use `cd src-tauri && cargo build --release` only if you want the bare binary without installers.

## Runtime Data & Resetting

- **Store (`store.json`):** `$XDG_CONFIG_HOME/openmoka/store.json` (or `~/.config/openmoka/store.json`) on Linux, `%APPDATA%\openmoka\store.json` on Windows, `~/Library/Application Support/openmoka/store.json` on macOS. Back up or delete this file to reset settings.
- **Autostart:** `~/.config/autostart/openmoka.desktop` (Linux), `HKCU\Software\Microsoft\Windows\CurrentVersion\Run\OpenMoka` (Windows), `~/Library/LaunchAgents/org.openmoka.app.plist` (macOS).

## Development

```bash
nix-shell --run '
  bun run typecheck &&
  bun run build &&
  cd src-tauri &&
  cargo fmt --check &&
  cargo clippy --all-targets -- -D warnings &&
  cargo test --locked
'
```

## Documentation & Policies

- [`AGENTS.md`](AGENTS.md) - Repo layout, IPC contracts, and checks for contributors and agents
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) - Window topology, Wayland protocols, and backend modules
- [`CONTRIBUTING.md`](CONTRIBUTING.md) - Local dev workflow and PR expectations
- [`SECURITY.md`](SECURITY.md) - Permission model and threat boundaries
- [`NOTICE`](NOTICE) - Licensing and third-party asset attribution
- [`CHANGELOG.md`](CHANGELOG.md) - Release history

## License

- Source code: **GNU Affero General Public License v3.0 (`AGPL-3.0-only`)** - see [`LICENSE`](LICENSE) and [`NOTICE`](NOTICE)
- Keyboard & ambient sound packs in [`public/sounds/`](public/sounds/): **CC0 1.0 Public Domain** - see [`public/sounds/LICENSE.txt`](public/sounds/LICENSE.txt)
