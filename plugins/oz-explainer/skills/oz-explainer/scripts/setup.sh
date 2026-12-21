#!/usr/bin/env bash
# One-time setup for oz-explainer. Safe to re-run. Prints what is missing and fixes what it can.
set -u
ok(){ printf "  ok   %s\n" "$1"; }; miss(){ printf "  MISS %s\n" "$1"; MISSING=1; }
MISSING=0
echo "oz-explainer setup"
command -v node >/dev/null && ok "node $(node -v)" || miss "node (install Node 20+)"
command -v ffmpeg >/dev/null && ok "ffmpeg" || miss "ffmpeg (dnf/apt/brew install ffmpeg)"
command -v python3 >/dev/null && ok "python3" || miss "python3"
npx --yes hyperframes --version >/dev/null 2>&1 && ok "hyperframes $(npx hyperframes --version 2>/dev/null | tail -1)" || miss "hyperframes (npx hyperframes failed)"
[ -d "$HOME/.claude/skills/hyperframes" ] && ok "hyperframes skill" || echo "  note hyperframes skill not installed (optional; npx hyperframes skills add)"
T=$(ls -d "$HOME"/.claude/plugins/cache/tsvg/tsvg/*/cli/tsvg.mjs 2>/dev/null | tail -1)
if [ -n "$T" ]; then ok "tsvg CLI ($T)"; else echo "  note TSVG plugin not installed (needed only for internal TSVG films; install the tsvg plugin)"; fi
if [ -n "$T" ] && [ -z "${TSVG_CHROME:-}" ] && [ ! -x /opt/google/chrome/chrome ]; then
  for c in /opt/google/chrome-canary/google-chrome-canary /usr/bin/google-chrome /usr/bin/chromium /usr/bin/chromium-browser "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"; do
    [ -x "$c" ] && { CH="$c"; break; }; done
  [ -n "${CH:-}" ] && echo "  note for TSVG, in each shell: export TSVG_CHROME=\"$CH\"" || echo "  note TSVG needs Chrome/Chromium; set TSVG_CHROME to its path"
fi
V="${KOKORO_VENV:-$HOME/.venvs/kokoro}"
if [ ! -x "$V/bin/python" ] || ! "$V/bin/python" -c "import kokoro_onnx, soundfile" 2>/dev/null; then
  echo "  ...  creating Kokoro venv at $V"
  python3 -m venv "$V" && "$V/bin/pip" install -q kokoro-onnx soundfile && ok "kokoro venv" || miss "kokoro venv"
else ok "kokoro venv ($V)"; fi
echo
echo "Before voicing, in each shell:  export HYPERFRAMES_PYTHON=$V/bin/python"
[ $MISSING = 0 ] && echo "All set." || { echo "Fix the MISS lines above."; exit 1; }
