#!/usr/bin/env bash
# Builds EGGRUNNER's web folder, from source: exactly what itch.io wants (index.html at the top, every path relative, nothing fetched from elsewhere).
#   scripts/build.sh dist/web            the folder
#   scripts/build.sh dist/web dist/eggrunner-itch.zip      ... and the zip to upload
# Needs a sibling ../PARENA checkout, LLVM 18 ($LLVM_TOOLCHAIN_ROOT, / on Ubuntu with llvm-18 and lld-18) and node 22.13 or later. docs/BUILDING.md
set -euo pipefail
cd "$(dirname "$0")/.."
OUT="${1:?usage: build.sh <folder> [zip]}"; ZIP="${2:-}"; rm -rf "$OUT"; mkdir -p "$OUT"
PARENA="${PARENA_BIN:-../PARENA/.parena-bootstrap}"
scripts/wasm.sh game/eggrunner.modules "$OUT/game.wasm"
scripts/wasm.sh game/music.modules "$OUT/music.wasm"
W="$(mktemp -d)"; trap 'rm -rf "$W"' EXIT
cat page/host/eg_host.prn page/host/eg_sound.prn > "$W/host.prn"
"$PARENA" build "$W/host.prn" -o "$W/host.ts" >/dev/null
node --no-warnings scripts/ts_strip.mjs "$W/host.ts" "$OUT/host.js"
cp -r page/web/. "$OUT/"
if [ -n "$ZIP" ]; then mkdir -p "$(dirname "$ZIP")"; rm -f "$ZIP"; Z="$(cd "$(dirname "$ZIP")" && pwd)/$(basename "$ZIP")"; (cd "$OUT" && find . -type f | LC_ALL=C sort | zip -q -X "$Z" -@); echo "zipped $ZIP ($(du -k "$ZIP" | cut -f1) KB)"; fi
echo "built $OUT ($(du -sk "$OUT" | cut -f1) KB, $(find "$OUT" -type f | wc -l) files)"
