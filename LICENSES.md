# OpenMoka Asset & License Index

OpenMoka's source code and original artwork are licensed under **AGPL-3.0-only**.
The full license text is in [LICENSE](LICENSE). This file summarizes every asset
family in the repository and links to the full notices where they live.

## Source code

- Application source, build scripts, website source, and configuration files:
  **AGPL-3.0-only** ([LICENSE](LICENSE)).
- Rust crates and frontend build dependencies keep their own upstream licenses.
  Run `cargo tree` or inspect the package metadata for a build-time dependency
  manifest.

## Original OpenMoka artwork

All original OpenMoka artwork is **AGPL-3.0-only** and lives with its notice:

| Assets | Location | Notice |
| --- | --- | --- |
| Cat rig, desk, wardrobe, nap/basket SVG models | `src/cat/models/` | [src/cat/models/LICENSE.txt](src/cat/models/LICENSE.txt) |
| Catnip overlays and face art | `src/cat/nip-art.ts` | [LICENSE](LICENSE) |
| Inline UI, wardrobe and desk SVG art | `src/cat/desk.ts`, `src/panel/data/assets.ts`, `src/panel/view/` | [LICENSE](LICENSE) |
| Coat preview renders | `public/coats/`, `public/cat.webp` | [public/coats/LICENSE.txt](public/coats/LICENSE.txt) |
| Custom cursor SVGs | `public/cursors/` | [public/cursors/LICENSE.txt](public/cursors/LICENSE.txt) |
| App mark and favicon source art | `public/mark.svg`, `public/mark.webp` | [public/LICENSE.txt](public/LICENSE.txt) |
| App icons (SVG, PNG, ICO, ICNS) | `src-tauri/icons/` | [src-tauri/icons/LICENSE.txt](src-tauri/icons/LICENSE.txt) |
| Installer artwork (DMG, NSIS, MSI) | `src-tauri/installer/` | [src-tauri/installer/LICENSE.txt](src-tauri/installer/LICENSE.txt) |
| README and docs screenshots | `docs/assets/` | [docs/assets/LICENSE.txt](docs/assets/LICENSE.txt) |
| Website artwork and icons | `website/public/assets/`, `website/public/` | [website/public/assets/LICENSE.txt](website/public/assets/LICENSE.txt), [website/public/LICENSE.txt](website/public/LICENSE.txt) |

The website demo copy in `website/public/cat-demo/` is generated from `public/`
and the app build and carries the same notices.

## Audio

| Assets | License | Attribution |
| --- | --- | --- |
| Keyboard packs (`classic`, `deep`, `crisp`, `soft`) | **CC0 1.0 Universal** (public domain) | Derived from "Keyboard Soundpack #1 [Typing and Single Keystrokes]" by inconsequentialist (Unicae Games), <https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes> |
| Ambient loops (`rain`, `thunder`, `ocean`, `birds`, `grass`, `paddy`, `stream`) | **CC0 1.0 Universal** (public domain) | Edited loops from recordings by Joseph Sardin, BigSoundBank.com; per-track links are in [public/sounds/LICENSE.txt](public/sounds/LICENSE.txt) |
| Focus Guard one-shot `public/nono.mp3` | Unknown provenance | Its original source was not recorded. See [public/LICENSE.txt](public/LICENSE.txt) before redistributing or replacing it. |

Full sound credits and edit notes: [public/sounds/LICENSE.txt](public/sounds/LICENSE.txt).

## Fonts

| Font | License | Notice |
| --- | --- | --- |
| Fredoka | **SIL Open Font License 1.1** | [website/public/fonts/LICENSE.txt](website/public/fonts/LICENSE.txt) |
| Nunito | **SIL Open Font License 1.1** | [website/public/fonts/LICENSE.txt](website/public/fonts/LICENSE.txt) |

## Third-party icons

- Favourite tile icons in `website/src/data/favs.ts` are from Simple Icons,
  released under **CC0 1.0**: <https://simpleicons.org/>.

## Full repository notice

See [NOTICE](NOTICE) for the top-level licensing and attribution summary.
