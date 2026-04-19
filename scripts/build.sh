#!/usr/bin/env bash
#
# Build a Chrome Web Store / Firefox AMO submission zip.
# Output: dist/qlens-extension.zip
#
# Usage:
#   ./scripts/build.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DIST="$ROOT/dist"
ZIP="$DIST/qlens-extension.zip"

cd "$ROOT"

mkdir -p "$DIST"
rm -f "$ZIP"

# Files included in the published bundle. Keep this list explicit so we
# don't accidentally ship dev-only files (tests, configs, .git, etc).
FILES=(
  manifest.json
  content.js
  background.js
  popup.html
  popup.js
  icons/icon16.png
  icons/icon48.png
  icons/icon128.png
  LICENSE
  README.md
  CHANGELOG.md
)

# Verify everything exists before zipping.
for f in "${FILES[@]}"; do
  if [ ! -f "$f" ]; then
    echo "missing required file: $f" >&2
    exit 1
  fi
done

zip -q "$ZIP" "${FILES[@]}"
echo "wrote $ZIP ($(du -h "$ZIP" | cut -f1))"
