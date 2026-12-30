#!/usr/bin/env bash
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BIN="$DIR/src-tauri/target/release/openmoka"

needs_build=0
if [ ! -x "$BIN" ]; then
  needs_build=1
elif [ -n "$(find \
  "$DIR/src" \
  "$DIR/src-tauri/src" \
  "$DIR/package.json" \
  "$DIR/bun.lock" \
  "$DIR/index.html" \
  "$DIR/panel.html" \
  "$DIR/walk.html" \
  "$DIR/src-tauri/Cargo.toml" \
  "$DIR/src-tauri/Cargo.lock" \
  "$DIR/src-tauri/tauri.conf.json" \
  -newer "$BIN" -print -quit 2>/dev/null)" ]; then
  needs_build=1
fi

if [ "$needs_build" -eq 1 ]; then
  nix-shell "$DIR/shell.nix" --run "cd '$DIR' && bun install --frozen-lockfile && bun run build && cd src-tauri && cargo build --release --locked"
fi

CMD="$(printf '%q ' "$BIN" "$@")"
exec nix-shell "$DIR/shell.nix" --run "exec $CMD"
