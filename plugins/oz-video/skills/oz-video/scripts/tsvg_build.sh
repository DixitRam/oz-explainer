#!/usr/bin/env bash
# One command per build round of a TSVG film: generator -> single HTML -> every check, side by side (~10 s).
#   bash <skill>/scripts/tsvg_build.sh <name> [moments]
# Run it in the project folder: runs gen.py (writes film.tsvg), builds renders/<name>.html, then at the same time
#   tsvg check · tsvg_lint · tsvg_html_check (plays offline, contact sheet, full-size frames of the complex moments
#   only) · then frame_lint on those frames.
# moments: like tsvg_html_check.cjs ("auto" by default; "12.4,31" to look again only at what you fixed).
# PART=a bash tsvg_build.sh a : only parts/a.py of a film built in parallel (gen_parts.py), in its own files, so
#   several agents can run it at the same time.
set -u
D="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"; NAME="${1:?usage: tsvg_build.sh <name> [moments]}"; WHEN="${2:-auto}"
L=$(mktemp -d); trap 'rm -rf "$L"' EXIT; mkdir -p renders qa
P="${PART:-}"; FILM="film${P:+-$P}.tsvg"; FR="qa/frames${P:+-$P}"; HTML="renders/$NAME.html"; [ -n "$P" ] && HTML="qa/part-$P.html"; R=()
python3 gen.py || exit 1
[ -n "$P" ] && [ -f ".range-$P" ] && R=(--range "$(cat ".range-$P")")
python3 "$D/tsvg_single_html.py" "$FILM" -o "$HTML" > "$L/html" 2>&1; H=$?
bash "$D/tsvg" check "$FILM" > "$L/check" 2>&1 & A=$!
python3 "$D/tsvg_lint.py" "$FILM" > "$L/lint" 2>&1 & B=$!
if [ $H = 0 ]; then node "$D/tsvg_html_check.cjs" "$HTML" "$FR" "$WHEN" ${R[@]+"${R[@]}"} > "$L/play" 2>&1; C=$?; else C=1; echo "not built" > "$L/play"; fi
wait $A; A=$?; wait $B; B=$?
F=0; ls "$FR"/t*.png >/dev/null 2>&1 && [ $C = 0 ] && { python3 "$D/frame_lint.py" "$FR" --marks "$FR/lint" > "$L/frames" 2>&1; F=$?; }
for x in html check lint play frames; do [ -f "$L/$x" ] && { echo "== $x"; head -c 5000 "$L/$x"; echo; }; done
s(){ [ "$1" = 0 ] && echo ok || echo FIX; }
echo "RESULT  html $(s $H) · check $(s $A) · lint $(s $B) · plays $(s $C) · frame lint $([ $F = 0 ] && echo ok || echo "has findings: they count only where the camera rests")"
[ $H$A$B$C = 0000 ]
