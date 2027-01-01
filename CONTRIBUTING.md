# Contributing

Bug reports, fixes, packaging improvements, and feature PRs are welcome.

## Setup

Install **Bun**, **Rust** (`clippy`, `rustfmt`), and the Tauri v2 system libraries, or use `nix-shell` on NixOS. The Rust binary embeds `../dist`, so build the frontend before running or packaging Rust.

```bash
bun install --frozen-lockfile
bun run build
bun x tauri dev -- --panel
```

For a quick browser preview without Tauri, run `bun run dev` and open `http://localhost:1420/`. The panel and walk overlay need the Tauri runtime for live data.

```bash
bun run dev
```

The website lives in `website/` and is served under `/openmoka` because Astro uses `base: '/openmoka'`:

```bash
cd website
bun install --frozen-lockfile
bun run dev
# open http://localhost:4321/openmoka/
```

For production bundles (`.deb`, `.rpm`, `.AppImage`, `.dmg`, `.msi`, `.exe`, Arch packages):

```bash
bun run build
bun x tauri build
```

## Before opening a PR

Make sure all checks pass locally:

```bash
nix-shell --run '
  bun install --frozen-lockfile &&
  bash scripts/check-versions.sh &&
  bun run typecheck &&
  bun run build &&
  cd src-tauri &&
  cargo fmt --check &&
  cargo clippy --all-targets -- -D warnings &&
  cargo test --locked
'
```

Without Nix, run the same commands directly with Bun and Rust installed.

## Conventions

- All source code and original artwork are **AGPL-3.0-only** and the app runs locally. There is no telemetry or external service; the only network request is the opt-in Settings update check against GitHub Releases.
- TypeScript is strict with `noUnusedLocals` and `noUnusedParameters`. Use typed IPC and events in `src/shared/bridge.ts` (`@tauri-apps/api`) instead of eval, string injection, or `__TAURI_INTERNALS__`.
- Frontend files use short role-based names with no hyphens (`catnip.ts`, `nipArt.ts`, `onboarding.ts`). Keep the feature layout: `models/` or `data/` for data, `view/` for panel templates and DOM code, `lib/` for cat behavior helpers, and window entrypoints at the feature root. Update imports and `src/*.html` links when moving files.
- Guard OS-specific Rust code with `#[cfg(target_os = "...")]` so Linux, macOS, and Windows stay warning-free.
- Prefer fresh, simple modules over legacy bloat. Breaking internal APIs is fine when behavior improves and checks stay green.
- Add a `LICENSE.txt` for any new asset folder and update `LICENSES.md` and `NOTICE` when adding or moving artwork or audio.
- Keep commits small and focused, with short imperative subjects such as `fix(panel): ...` or `docs: ...`.
- Never print or commit secrets, tokens, or private keys.
