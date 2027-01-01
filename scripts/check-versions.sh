#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PKG_VER="$(sed -n 's/^[[:space:]]*"version":[[:space:]]*"\([^"]*\)".*/\1/p' "$ROOT/package.json" | head -n1)"
CARGO_VER="$(sed -n 's/^version[[:space:]]*=[[:space:]]*"\([^"]*\)".*/\1/p' "$ROOT/src-tauri/Cargo.toml" | head -n1)"
TAURI_VER="$(sed -n 's/^[[:space:]]*"version":[[:space:]]*"\([^"]*\)".*/\1/p' "$ROOT/src-tauri/tauri.conf.json" | head -n1)"
FLAKE_VER="$(sed -n 's/^[[:space:]]*version[[:space:]]*=[[:space:]]*"\([^"]*\)";.*/\1/p' "$ROOT/flake.nix" | head -n1)"
PKGBLD_VER="$(sed -n 's/^pkgver=\([^[:space:]]*\).*/\1/p' "$ROOT/aur/openmoka/PKGBUILD" | head -n1)"
SITE_VER="$(sed -n "s/^[[:space:]]*version:[[:space:]]*['\"]\([^'\"]*\)['\"].*/\1/p" "$ROOT/website/src/data/site.ts" | head -n1)"
WEB_PKG_VER="$(sed -n 's/^[[:space:]]*"version":[[:space:]]*"\([^"]*\)".*/\1/p' "$ROOT/website/package.json" | head -n1)"
META_VER="$(sed -n 's/.*<release version="\([^"]*\)".*/\1/p' "$ROOT/packaging/org.openmoka.app.metainfo.xml" | head -n1)"

echo "Versions: package.json=$PKG_VER Cargo.toml=$CARGO_VER tauri.conf.json=$TAURI_VER flake.nix=$FLAKE_VER PKGBUILD=$PKGBLD_VER website/site.ts=$SITE_VER website/package.json=$WEB_PKG_VER metainfo=$META_VER"

if [ "$PKG_VER" != "$CARGO_VER" ] || [ "$PKG_VER" != "$TAURI_VER" ] || [ "$PKG_VER" != "$FLAKE_VER" ] || [ "$PKG_VER" != "$PKGBLD_VER" ] || [ "$PKG_VER" != "$SITE_VER" ] || [ "$PKG_VER" != "$WEB_PKG_VER" ] || [ "$PKG_VER" != "$META_VER" ]; then
  echo "error: version mismatch detected across manifests" >&2
  exit 1
fi

if [ -n "${1:-}" ]; then
  TAG="${1#v}"
  if [ "$TAG" != "$PKG_VER" ]; then
    echo "error: release tag v$TAG does not match manifest version $PKG_VER" >&2
    exit 1
  fi
fi
