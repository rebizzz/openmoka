# MokaTaps (Open Source)

A free, open-source, cross-platform desktop Pomodoro cat companion built with **Tauri v2**, **Rust**, **TypeScript**, and **Vite**.

Works on **Linux** (Wayland compositors with `wlr-layer-shell` like Umbriel, Hyprland, Sway, Niri, River, Wayfire, Labwc, plus GNOME/KDE/X11), **Windows**, and **macOS**.

## Features

- **Desktop Cat Companion**: Transparent, click-through, always-on-top cat sitting at a tiny keyboard, mouse, and LCD clock.
- **Reacts to Everything**: Types along on the matching keys as you type, clicks & scrolls the mouse, tracks your cursor with its eyes, purrs when patted, naps when idle, and has a secret `catnip` easter egg.
- **Pomodoro Timer & Break Takeover**: Windable desk clock, Focus / Short break / Long break modes, customizable presets, optional full-screen break nap basket, and auto-start next focus.
- **Sticky Task Note & To-dos**: Inline sticky note next to the cat with 5 styles (`Classic`, `Handwritten`, `Pushpin`, `Progress`, `Stack`) and 5 colors, plus session completion check-ins and a full to-do list.
- **Stats & Insights**: Daily goal ring, streak counter, 7-day bar chart, 30-day focus-time-of-day breakdown, and weekly task log.
- **Wardrobe & Desk Themes**: 10 coats, 24 accessories (hats, eyewear, neckwear), 8 keyboard themes, 8 mouse themes, and 8 clock themes.
- **Keyboard & Ambient Sounds**: 4 CC0 mechanical keyboard sound packs (`Classic`, `Deep`, `Crisp`, `Soft`) + custom audio file support, plus a live WebAudio ambient mixer (fireplace, white/brown noise, rain, thunder, ocean, birds, grassland, paddy field, stream) with 6 mixes.
- **Doom-Scroll Guard**: Detects distracting browser tabs while you scroll during Focus mode and swats them (`Warn first`, `Strict`, or `Gentle` mode) with an animated paw reach overlay.
- **Global Shortcuts**: `Ctrl + Alt + P/N/D/S/R/C/O` to control the timer, tasks, cat visibility, and dashboard from anywhere.

## Building

### NixOS / Nix

```bash
nix develop        # or: nix-shell
npm install
npm run build
cd src-tauri && cargo build --release
```

Or run directly in dev mode:

```bash
nix-shell --run "npm run dev"
```

### Linux (Debian / Ubuntu / Arch / Fedora)

Install Tauri v2 system prerequisites (`webkit2gtk-4.1`, `gtk3`, `libayatana-appindicator3`, `libx11`, `libxtst`, `libxi`, `alsa`, optional `gtk-layer-shell` for Wayland overlay), Node.js, and Rust:

```bash
npm install
npm run build
cd src-tauri && cargo build --release
```

> **Wayland global keystrokes tip:** On Wayland, add your user to the `input` group (`sudo usermod -aG input $USER` and log back in) to allow global `evdev` keystroke detection across native Wayland windows. X11 and XWayland work without extra setup.

### Windows & macOS

```bash
npm install
npm run build
cd src-tauri && cargo build --release
```

## Credits & License

- Code: **MIT License** (see `LICENSE`)
- Sound packs in `public/sounds/`: **CC0 1.0 Public Domain** (see `public/sounds/LICENSE.txt`)
