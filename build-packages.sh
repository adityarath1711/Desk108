#!/bin/sh
set -eu
cd "$(dirname "$0")"
OUT="$PWD/../packages"
B="$PWD/../build"
mkdir -p "$OUT" "$B"
# Build in a fresh subdirectory; never remove a previous user's installation.
WORK=$(mktemp -d "$B/package.XXXXXX")
export TMPDIR="$WORK"
trap 'rm -rf "$WORK"' EXIT HUP INT TERM
common() {
  mkdir -p "$1/common"
  cp common/Desk108.png common/SheetMind.png common/SheetMind.html common/SheetMind.sha256 common/desk108-core.sh "$1/common/"
  chmod 755 "$1/common/desk108-core.sh"
}
L="$WORK/Desk108-Linux"
mkdir -p "$L"
common "$L"
cp linux/manager.py linux/launch-desk108.sh "$L/"
cp README.md "$L/README.md"
chmod 755 "$L/launch-desk108.sh"
(cd "$WORK" && tar -czf "$OUT/Desk108-Linux-0.1.0-portable.tar.gz" Desk108-Linux)
P="$WORK/deb"
mkdir -p "$P/DEBIAN" "$P/usr/bin" "$P/usr/share/desk108" "$P/usr/share/applications" "$P/usr/share/icons/hicolor/256x256/apps" "$P/usr/share/doc/desk108"
common "$P/usr/share/desk108"
cp linux/manager.py linux/launch-desk108.sh "$P/usr/share/desk108/"
cp linux/desk108.desktop "$P/usr/share/applications/desk108.desktop"
cp common/Desk108.png "$P/usr/share/icons/hicolor/256x256/apps/desk108.png"
cp README.md "$P/usr/share/doc/desk108/README.md"
chmod 755 "$P/usr/share/desk108/launch-desk108.sh"
cat > "$P/usr/bin/desk108" <<'LAUNCHER'
#!/bin/sh
exec /usr/share/desk108/launch-desk108.sh "$@"
LAUNCHER
chmod 755 "$P/usr/bin/desk108"
cat > "$P/DEBIAN/control" <<'CONTROL'
Package: desk108
Version: 0.1.0
Section: office
Priority: optional
Architecture: all
Maintainer: MailMind AI <adityarath1711@gmail.com>
Depends: python3, python3-tk, xdg-utils, coreutils
Description: Desk 108 offline development preview
 Local manager for the bundled SheetMind AI spreadsheet application.
 Unsigned development preview; no online subscriptions or updates.
CONTROL
dpkg-deb --build --root-owner-group "$P" "$OUT/Desk108-Linux-0.1.0-all.deb"
# macOS architecture-neutral shell app bundle; no macOS compiler required.
M="$WORK/Desk 108.app/Contents"
mkdir -p "$M/MacOS" "$M/Resources"
common "$M/Resources"
cp macos/Info.plist "$M/Info.plist"
cp macos/Desk108 "$M/MacOS/Desk108"
chmod 755 "$M/MacOS/Desk108"
# ICNS contains existing 256 px PNG icon as ic08 chunk.
python3 - "$M/Resources/Desk108.icns" <<'PY'
import struct,sys
from pathlib import Path
payload=Path('common/Desk108.png').read_bytes()
chunk=b'ic08'+struct.pack('>I',8+len(payload))+payload
Path(sys.argv[1]).write_bytes(b'icns'+struct.pack('>I',8+len(chunk))+chunk)
PY
cp README.md "$WORK/README-macOS.md"
# Recreate the archive rather than update it with stale entries.
rm -f "$OUT/Desk108-macOS-0.1.0-universal.zip"
(cd "$WORK" && zip -q -r "$OUT/Desk108-macOS-0.1.0-universal.zip" "Desk 108.app" README-macOS.md)
