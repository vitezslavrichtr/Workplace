#!/usr/bin/env bash
# Build dist/AppVolumeMixer-Windows.zip — everything a user needs, in one
# download: extract the folder, double-click START-HERE.bat, done.

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
STAGE="$ROOT/dist/.stage/AppVolumeMixer"
OUT="$ROOT/dist/AppVolumeMixer-Windows.zip"

echo "==> Building the widget package"
"$ROOT/tools/package.sh" >/dev/null
echo "    dist/app-volume-mixer.icuewidget"

echo "==> Building the single-file bridge"
rm -rf "$ROOT/dist/.pyz"
mkdir -p "$ROOT/dist/.pyz"
cp "$ROOT"/bridge/*.py "$ROOT/dist/.pyz/"
python3 -m zipapp "$ROOT/dist/.pyz" -m "mixer_bridge:cli" -o "$ROOT/dist/mixer-bridge.pyz"
rm -rf "$ROOT/dist/.pyz"
echo "    dist/mixer-bridge.pyz"

echo "==> Staging the release folder"
rm -rf "$ROOT/dist/.stage"
mkdir -p "$STAGE"

cp "$ROOT/installer/START-HERE.bat"                 "$STAGE/"
cp "$ROOT/installer/ZKONTROLUJ-CO-je-spatne.bat"    "$STAGE/"
cp "$ROOT/installer/ODINSTALOVAT.bat"                "$STAGE/"
cp "$ROOT/installer/NAVOD.txt"                      "$STAGE/"
cp "$ROOT/dist/mixer-bridge.pyz"                    "$STAGE/"
cp "$ROOT/dist/app-volume-mixer.icuewidget"         "$STAGE/"
cp -r "$ROOT/extension"                             "$STAGE/extension"

echo "==> Zipping"
rm -f "$OUT"
cd "$ROOT/dist/.stage"
zip -q -r -X "$OUT" AppVolumeMixer
cd "$ROOT"
rm -rf "$ROOT/dist/.stage"

echo
echo "==> Built dist/$(basename "$OUT") ($(stat -c%s "$OUT") bytes)"
unzip -l "$OUT"
