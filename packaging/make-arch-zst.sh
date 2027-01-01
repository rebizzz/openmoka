#!/usr/bin/env bash
set -euo pipefail

# Packages the prebuilt Linux release binary into:
#   1) An Arch Linux pacman-installable .pkg.tar.zst package
#   2) A portable .tar.zst bundle

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
VERSION="${1:-$(bun -e "console.log((await Bun.file('$ROOT/package.json').json()).version)" 2>/dev/null || node -e "console.log(require('$ROOT/package.json').version)")}"
ARCH="${2:-x86_64}"
OUT_DIR="${3:-$ROOT/dist-packages}"
BIN="$ROOT/src-tauri/target/release/openmoka"

if [ ! -x "$BIN" ]; then
  echo "error: missing built binary at $BIN" >&2
  exit 1
fi

mkdir -p "$OUT_DIR"
OUT_DIR="$(cd "$OUT_DIR" && pwd)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

PKG_ROOT="$WORK/pkg"
mkdir -p \
  "$PKG_ROOT/usr/bin" \
  "$PKG_ROOT/usr/share/applications" \
  "$PKG_ROOT/usr/share/metainfo" \
  "$PKG_ROOT/usr/share/icons/hicolor/scalable/apps" \
  "$PKG_ROOT/usr/share/icons/hicolor/128x128/apps" \
  "$PKG_ROOT/usr/share/icons/hicolor/256x256/apps" \
  "$PKG_ROOT/usr/share/icons/hicolor/512x512/apps" \
  "$PKG_ROOT/usr/share/licenses/openmoka"

install -Dm755 "$BIN" "$PKG_ROOT/usr/bin/openmoka"
install -Dm644 "$ROOT/packaging/openmoka.desktop" "$PKG_ROOT/usr/share/applications/openmoka.desktop"
install -Dm644 "$ROOT/packaging/org.openmoka.desktop.metainfo.xml" "$PKG_ROOT/usr/share/metainfo/org.openmoka.desktop.metainfo.xml"
install -Dm644 "$ROOT/src-tauri/icons/openmoka.svg" "$PKG_ROOT/usr/share/icons/hicolor/scalable/apps/openmoka.svg"
install -Dm644 "$ROOT/src-tauri/icons/128x128.png" "$PKG_ROOT/usr/share/icons/hicolor/128x128/apps/openmoka.png"
install -Dm644 "$ROOT/src-tauri/icons/128x128@2x.png" "$PKG_ROOT/usr/share/icons/hicolor/256x256/apps/openmoka.png"
install -Dm644 "$ROOT/src-tauri/icons/icon.png" "$PKG_ROOT/usr/share/icons/hicolor/512x512/apps/openmoka.png"
install -Dm644 "$ROOT/LICENSE" "$PKG_ROOT/usr/share/licenses/openmoka/LICENSE"
install -Dm644 "$ROOT/NOTICE" "$PKG_ROOT/usr/share/licenses/openmoka/NOTICE"

INSTALLED_SIZE="$(du -sb "$PKG_ROOT/usr" | awk '{print $1}')"
BUILD_DATE="$(date +%s)"

cat > "$PKG_ROOT/.PKGINFO" <<EOF
pkgname = openmoka
pkgbase = openmoka
pkgver = ${VERSION}-1
pkgdesc = Open-source desktop focus cat companion and distraction guard
url = https://github.com/rebizzz/openmoka
builddate = ${BUILD_DATE}
packager = OpenMoka CI <noreply@users.noreply.github.com>
size = ${INSTALLED_SIZE}
arch = ${ARCH}
license = AGPL-3.0-only
depend = gtk3
depend = webkit2gtk-4.1
depend = libayatana-appindicator
depend = gtk-layer-shell
depend = alsa-lib
depend = libx11
depend = libxtst
depend = libxi
depend = librsvg
depend = glib-networking
depend = gstreamer
depend = gst-plugins-base-libs
depend = openssl
optdepend = xdotool: X11 active window tab closing fallback
optdepend = wtype: Wayland virtual keyboard tab closing
optdepend = ydotool: compositor-agnostic uinput tab closing
optdepend = kdotool: KDE Plasma Wayland active window detection
EOF

(
  cd "$PKG_ROOT"
  LANG=C bsdtar --no-xattrs -czf .MTREE --format=mtree \
    --options='!all,use-set,type,uid,gid,mode,time,size,md5,sha256,link' \
    .PKGINFO usr
  LANG=C bsdtar --no-xattrs -cf - .PKGINFO .MTREE usr \
    | zstd -T0 -19 -q -o "$OUT_DIR/openmoka-${VERSION}-1-${ARCH}.pkg.tar.zst"
)

PORT_ROOT="$WORK/openmoka-${VERSION}-linux-${ARCH}"
mkdir -p "$PORT_ROOT"
install -Dm755 "$BIN" "$PORT_ROOT/openmoka"
install -Dm644 "$ROOT/packaging/openmoka.desktop" "$PORT_ROOT/openmoka.desktop"
install -Dm644 "$ROOT/packaging/org.openmoka.desktop.metainfo.xml" "$PORT_ROOT/org.openmoka.desktop.metainfo.xml"
install -Dm644 "$ROOT/src-tauri/icons/openmoka.svg" "$PORT_ROOT/openmoka.svg"
install -Dm644 "$ROOT/src-tauri/icons/icon.png" "$PORT_ROOT/openmoka.png"
install -Dm644 "$ROOT/LICENSE" "$PORT_ROOT/LICENSE"
install -Dm644 "$ROOT/NOTICE" "$PORT_ROOT/NOTICE"
install -Dm644 "$ROOT/README.md" "$PORT_ROOT/README.md"

(
  cd "$WORK"
  tar -cf - "openmoka-${VERSION}-linux-${ARCH}" \
    | zstd -T0 -19 -q -o "$OUT_DIR/openmoka-${VERSION}-linux-${ARCH}.tar.zst"
)

ls -lh "$OUT_DIR"
