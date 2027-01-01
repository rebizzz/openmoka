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

## Download

Get the latest build from the [website](https://rebizzz.github.io/openmoka/) or [GitHub Releases](https://github.com/rebizzz/openmoka/releases/latest). Release files have fixed names so links keep working between versions:

- Windows: `latest.exe`, `latest.msi`
- macOS: `latest-arm64.dmg`, `latest-x64.dmg`
- Linux: `latest.deb`, `latest.rpm`, `latest.AppImage`, `latest-linux.tar.zst`
- Arch Linux: `latest.pkg.tar.zst` for the prebuilt package, or `openmoka` and `openmoka-git` on the AUR

Each release also ships `SHA256SUMS.txt`.

![OpenMoka desktop preview](docs/assets/website.png)

<p align="center">
  <img src="docs/assets/panel-timer.png" alt="Timer panel" height="500" />
  <img src="docs/assets/panel-cat.png" alt="Cat panel" height="500" />
</p>
<p align="center">
  <img src="docs/assets/panel-sounds.png" alt="Sounds panel" height="440" />
  <img src="docs/assets/onboarding-themes.png" alt="Welcome guide theme picker" height="440" />
</p>

## What it does

- A desktop cat that types along with you, follows your pointer and scroll, and takes nap breaks. Hold and pat it to hear it purr; drag while holding to carry it around.
- A focus timer with tasks, to-dos, a sticky note, daily goals and local progress stats.
- Focus Guard closes distracting tabs in Gentle, Warn first or Strict mode while a focus session is running.
- Paper, Midnight and Ocean themes, 10 coats, accessories and matching desk styles.
- Keyboard sound packs, an ambient mixer, and a Catnip button (or type `catnip`) for a playful reaction.
- A short first-run guide, plus tray controls and keyboard shortcuts.
- An optional update check in Settings that reads the latest GitHub release and points you to the installer.

Everything runs locally. There is no account, telemetry or paid tier.

## Build from source

You need Bun, Rust and the Tauri v2 system libraries for your platform. The Rust binary embeds `dist/`, so build the frontend first.

```bash
bun install --frozen-lockfile
bun run build
bun x tauri build
```

On NixOS, `nix-shell` provides the toolchain:

```bash
nix-shell --run 'bun install --frozen-lockfile && bun run build && bun x tauri build'
```

See the [help page](https://rebizzz.github.io/openmoka/help/) for packages and troubleshooting.

## Contributing

Bug reports and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for checks and workflow notes, and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for how the app is put together.

On Wayland, global typing mirroring needs `input` group access. See [SECURITY.md](SECURITY.md) for the permission model.

## Credits

Source code and original artwork are licensed under AGPL-3.0-only. See [LICENSE](LICENSE), [NOTICE](NOTICE) and [LICENSES.md](LICENSES.md) for the asset and third-party license index. Bundled keyboard and ambient sounds are CC0 1.0.

Questions, complaints, or takedown requests: **guardiansofspartax@gmail.com**.
