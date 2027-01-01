<h1 align="center">
  <a href="https://github.com/rebizzz/openmoka">
    <img src="website/public/assets/mark-badge.webp" alt="OpenMoka" width="120" />
    <br />
    OpenMoka
  </a>
</h1>

<p align="center">
  <a href="https://github.com/rebizzz/openmoka/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/rebizzz/openmoka"></a>
  <a href="https://github.com/rebizzz/openmoka/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/rebizzz/openmoka/ci.yml"></a>
  <a href="LICENSE"><img alt="License" src="https://img.shields.io/github/license/rebizzz/openmoka"></a>
</p>

<p align="center">
  A small desktop focus companion for Linux, macOS and Windows.
</p>

## Get started

Download the latest build from the [website](https://rebizzz.github.io/openmoka/download/) or [GitHub Releases](https://github.com/rebizzz/openmoka/releases/latest).

Installers use fixed names, so the download links keep working between releases:

- Windows: `latest.exe` or `latest.msi`
- macOS: `latest-arm64.dmg` or `latest-x64.dmg`
- Linux: `latest.deb`, `latest.rpm`, `latest.AppImage`, `latest-linux.tar.zst`, or the Arch package and AUR

![OpenMoka desktop preview](docs/assets/website.png)

<p align="center">
  <img src="docs/assets/panel-timer.png" alt="Timer panel" width="48%" />
  <img src="docs/assets/panel-cat.png" alt="Cat wardrobe" width="48%" />
</p>

## What it does

- A desktop cat that types along with you, mirrors mouse movement and scroll, takes nap breaks, and purrs when you hold and pat it.
- A focus timer with tasks, to-dos, a sticky note, daily goals and local progress stats.
- An optional Focus Guard that closes distracting tabs in Gentle, Warn first or Strict mode.
- Midnight, Paper and Ocean themes, 10 coats, accessories and matching desk styles.
- Keyboard sound packs, a local ambient mixer, and a catnip reaction from the panel.
- A first-run welcome guide, tray controls and keyboard shortcuts for quick access.

Everything runs locally. There is no account, telemetry or paid tier.

## Build from source

You need Bun, Rust and the Tauri system libraries for your platform. Build the frontend before Rust embeds `dist/`.

```bash
bun install --frozen-lockfile
bun run build
bun x tauri build
```

On NixOS, `nix-shell` provides the toolchain:

```bash
nix-shell --run 'bun install --frozen-lockfile && bun run build && bun x tauri build'
```

See the [help page](https://rebizzz.github.io/openmoka/help/) for distro packages and troubleshooting.

## Contributing

Bug reports and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for checks and workflow notes, and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for how the app is put together.

On Wayland, global typing mirroring needs `input` group access. See [SECURITY.md](SECURITY.md) for the permission model.

## Credits

Source code and original artwork are licensed under AGPL-3.0-only. See [LICENSE](LICENSE), [NOTICE](NOTICE), and [LICENSES.md](LICENSES.md) for the full asset and third-party license index. Bundled keyboard and ambient sounds are CC0 1.0.

Questions, complaints, or takedown requests: **guardiansofspartax@gmail.com**.
