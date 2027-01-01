# OpenMoka website

The landing site lives next to the app so downloads, screenshots and feature copy stay in sync.

## Stack

- [Astro](https://astro.build/) with plain HTML/CSS and a small vanilla TypeScript enhancement script.
- Static output in `website/dist`: deploy anywhere, no server runtime.
- No trackers, remote fonts or analytics.

## Development

```bash
cd website
bun install
bun run dev
```

The site uses `base: '/openmoka'` because it deploys to <https://rebizzz.github.io/openmoka/>:

- Local: <http://localhost:4321/openmoka/>
- Keep the `/openmoka` prefix on local links and public assets.

## Build

```bash
cd website
bun install --frozen-lockfile
bun run build
```

The output is static HTML, CSS, JS and assets under `website/dist/`.

## Structure

```
website/
├── public/
│   ├── assets/         # app mark, cat coat art and accessory icons
│   ├── cat-demo/       # generated app frontend (live cat + live panel demo)
│   ├── fonts/          # bundled Fredoka + Nunito variable fonts
│   ├── screenshots/    # social preview screenshot of the real app
│   ├── apple-touch-icon.png
│   └── robots.txt
├── src/
│   ├── components/     # header, footer
│   ├── data/           # site metadata, coats, wardrobe, accessories, favourites, FAQ, blog data
│   ├── layouts/        # HTML shell, meta tags, JSON-LD
│   ├── pages/          # home, feature pages, help, legal, blog routes, sitemap
│   ├── scripts/        # iframe sync, browser/panel previews, swat demo, sound mixer
│   └── styles/         # global design system
└── astro.config.mjs
```

## Interactive bits

The home page runs the real cat frontend and panel frontend in same-origin iframes instead of
static screenshots:

- Live desktop cat that follows the selected coat, wardrobe, keyboard/mouse/clock style, real
  key presses and Focus Guard expressions.
- Draggable macOS-style preview windows: live OpenMoka panel, interactive mini browser with
  favourite shortcuts/search, and a small notes window.
- Coat picker with ten coats, accessory tabs and live wardrobe controls.
- Focus Guard swat demo driven by the app's own `PC.swat` / `PC.armOut` / `PC.armIn` path.
- Ambient sound mixer that plays the bundled recordings plus local noise layers.

`bun run build` and `bun run dev` run `scripts/syncdemo.ts`, which rebuilds the root
frontend with `bun run build` and copies the fresh `dist/` into `website/public/cat-demo/`.

The panel supports a browser preview mode at `cat-demo/panel.html?demo=1` (optionally
`&page=stats`) so the website can embed the real interactive panel without Tauri.

## Deploying

`.github/workflows/website.yml` builds and deploys `website/dist` to GitHub Pages when
website, shared frontend source, or build-script files change. The desktop release workflow
does not rebuild the website.

## Content rules

- Write original copy; never copy competitor text, user comments or download numbers.
- Download buttons must always point to the official GitHub Releases page.
- Third-party product names are used only for descriptive comparison; OpenMoka is not
  affiliated with Bongo Cat, Forest or any other app mentioned on the comparison pages.
