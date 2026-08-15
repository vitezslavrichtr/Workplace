#!/usr/bin/env bash
# Build dist/app-volume-mixer.icuewidget
#
# An .icuewidget file is a plain ZIP archive with the widget's files at the
# archive root (no wrapping folder) — verified by unpacking released packages
# from the community and by CORSAIR's own packaging script, which finishes by
# rewriting the CLI's output with a stock System.IO.Compression archive.
#
# On Windows, prefer the official CLI when you have it installed:
#   icuewidget validate widget
#   icuewidget package  widget --output dist/app-volume-mixer.icuewidget

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC="$ROOT/widget"
OUT_DIR="$ROOT/dist"
OUT="$OUT_DIR/app-volume-mixer.icuewidget"

echo "==> Validating widget"
python3 "$ROOT/tools/validate_widget.py" "$SRC"

echo
echo "==> Packaging"
mkdir -p "$OUT_DIR"
rm -f "$OUT"

cd "$SRC"

# Mirror the ordering CORSAIR's packaging script uses: manifest and entry point
# first, then everything else.
PRIORITY=(index.html manifest.json translation.json resources/icon.svg)
for f in "${PRIORITY[@]}"; do
    [ -f "$f" ] && zip -q -X "$OUT" "$f"
done

find . -type f ! -name '.*' -print0 \
    | sed -z 's|^\./||' \
    | while IFS= read -r -d '' f; do
        skip=""
        for p in "${PRIORITY[@]}"; do
            [ "$f" = "$p" ] && skip=1
        done
        [ -n "$skip" ] || printf '%s\0' "$f"
    done \
    | xargs -0 -r zip -q -X "$OUT"

cd "$ROOT"
echo
echo "==> Built $(realpath --relative-to="$ROOT" "$OUT") ($(stat -c%s "$OUT") bytes)"
unzip -l "$OUT"
