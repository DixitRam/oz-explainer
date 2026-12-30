#!/usr/bin/env bash
# One-time setup for oz-video. Safe to re-run. Prints what is missing and fixes what it can.
set -u
ok(){ printf "  ok   %s\n" "$1"; }; miss(){ printf "  MISS %s\n" "$1"; MISSING=1; }
MISSING=0
echo "oz-video setup"
command -v node >/dev/null && ok "node $(node -v)" || miss "node (install Node 20+)"
command -v ffmpeg >/dev/null && ok "ffmpeg" || miss "ffmpeg (dnf/apt/brew install ffmpeg)"
command -v python3 >/dev/null && ok "python3" || miss "python3"
npx --yes hyperframes --version >/dev/null 2>&1 && ok "hyperframes $(npx hyperframes --version 2>/dev/null | tail -1)" || miss "hyperframes (npx hyperframes failed)"
[ -d "$HOME/.claude/skills/hyperframes" ] && ok "hyperframes skill" || echo "  note hyperframes skill not installed (optional; npx hyperframes skills add)"
HERE="$(cd "$(dirname "$0")" && pwd)"
bash "$HERE/tsvg" lib >/dev/null 2>&1 && ok "TSVG 0.15.0 (bundled)" || miss "bundled TSVG CLI did not start (needs Node 20+)"
CH="${TSVG_CHROME:-}"
for c in /opt/google/chrome/chrome /usr/bin/google-chrome /usr/bin/chromium /usr/bin/chromium-browser /opt/google/chrome-canary/google-chrome-canary "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"; do
  [ -z "$CH" ] && [ -x "$c" ] && CH="$c"; done
[ -n "$CH" ] && ok "Chrome ($CH)" || miss "Chrome or Chromium (or set TSVG_CHROME to its path)"
V="${KOKORO_VENV:-$HOME/.venvs/kokoro}"
if [ ! -x "$V/bin/python" ] || ! "$V/bin/python" -c "import kokoro_onnx, soundfile" 2>/dev/null; then
  echo "  ...  creating Kokoro venv at $V"
  python3 -m venv "$V" && "$V/bin/pip" install -q kokoro-onnx soundfile && ok "kokoro venv" || miss "kokoro venv"
else ok "kokoro venv ($V)"; fi
echo
[ $MISSING = 0 ] && echo "All set." || { echo "Fix the MISS lines above."; exit 1; }
