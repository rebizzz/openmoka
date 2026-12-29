#!/usr/bin/env bash
set -euo pipefail
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BIN="$DIR/src-tauri/target/release/mokataps"

if [ ! -x "$BIN" ]; then
  nix-shell "$DIR/shell.nix" --run "cd '$DIR' && npm install && npm run build && cd src-tauri && cargo build --release"
fi

exec nix-shell "$DIR/shell.nix" --run "exec '$BIN' $(printf '%q ' "$@")"
