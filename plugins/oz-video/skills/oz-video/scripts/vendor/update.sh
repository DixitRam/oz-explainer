#!/usr/bin/env bash
# Refresh the bundled TSVG from a checkout of github.com/DixitRam/tsvg (clean, on the release you want).
#   bash update.sh ~/Projects/tsvg
# Then: put the new version in scripts/tsvg, tsvg_helpers.py (document) and the references, and run
# tsvg_build.sh on a film before you publish.
set -e
V="$(cd "$(dirname "$0")" && pwd)"; T="$(cd "${1:?usage: update.sh <tsvg checkout>}" && pwd)"
ver=$(node -p "require('$T/package.json').version")
(cd "$T" && node scripts/build-dist.mjs >/dev/null)
rm -rf "$V/tsvg" "$V"/tsvg-*.js
mkdir -p "$V/tsvg/libs/_shared/audio" "$V/tsvg/libs/_shared/fonts" "$V/tsvg/docs" "$V/tsvg/examples"
cp "$T/dist/tsvg.js" "$V/tsvg-$ver.js"
cd "$T"; cp -r cli web spec mod.ts deno.json package.json LICENSE CHANGELOG.md "$V/tsvg/"
cp docs/web-mode.md "$V/tsvg/docs/"; cp examples/web/gsap.tsvg "$V/tsvg/examples/"
cp -r libs/base libs/charts libs/fx libs/icons "$V/tsvg/libs/"
for f in $(grep -oh '_shared/[A-Za-z0-9_./-]*' libs/base/*.tsvgl | sort -u); do cp "libs/$f" "$V/tsvg/libs/$f"; done
echo "TSVG $ver bundled in $V"
