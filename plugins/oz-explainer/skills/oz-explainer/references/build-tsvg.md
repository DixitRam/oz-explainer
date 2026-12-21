# Stage 6 — Build with TSVG (internal films)

TSVG is a vector video format: one XML file that a player draws live. Use it for films that stay inside the organisation; HyperFrames MP4 for anything going outside (`build-hyperframes.md`).

**The deliverable is ONE HTML file** (typically 2–5 MB) that a colleague double-clicks and it plays in the browser, like an MP4 in a video player but with chapters, captions, speed and sharp zoom. Inside it: the latest TSVG player from npm (`@dixitram/tsvg`), the film, and every asset (the Kokoro narration, fonts, images). No server, no install, no download and no voice generation when it is opened. `scripts/tsvg_single_html.py` builds it; `scripts/tsvg_html_check.cjs` checks it offline with the real player.

Everything before and after the build is the same as with HyperFrames: facts, story, storyboard, voice (`join_narration.py`, `check_pronunciation.py`), word cues from `assets/transcript.json`, captions, composition and QA rules. Only stage 6 (and the deliverable) differs.

## The CLI
```bash
TSVG="node $(ls -d ~/.claude/plugins/cache/tsvg/tsvg/*/cli/tsvg.mjs | tail -1)"   # or `tsvg` if on PATH
$TSVG check film.tsvg          # errors as file:line, off-frame and overlapping text
$TSVG make  film.tsvg --no-bake  # check → preview contact sheets → film.tsvg.zip (--no-bake: we bring our own narration)
$TSVG render film.tsvg -t 12 -o f.png   # one frame, to inspect a moment
$TSVG pack film.tsvg --html film.html   # one self-contained page that plays offline
$TSVG export film.tsvg -o renders/film.mp4   # MP4 only on request (or for verify_mp4.sh)
```
If the `tsvg` plugin skill is installed, read its `SKILL.md` for the full element list; its spec is `spec/index.html` in the plugin root. Chrome not at its standard path: set `TSVG_CHROME=/path/to/chrome` (`scripts/setup.sh` prints the right line). The first run installs `playwright-core` into `~/.cache/tsvg` by itself.

## The generator pattern (same as HyperFrames)
Write one `gen.py` that holds palette, geometry, cues (`hf_helpers.Project(".").cue("word")` works unchanged) and writes `film.tsvg`. Fix things there and re-run. A 60 s film is ~500–600 lines. Worked example: `examples/aqi-2d-flat-tsvg/gen.py` (the AQI film, ported 1:1 from HyperFrames).

**Start from `scripts/tsvg_helpers.py`**, not by copying the example: `Pr` (GSAP-style tweens → one TSVG expression, eases as `FNS`), `reveal()`, `el()`, `text()`, `lin()` gradients, `clip()`, `dash_phase()` (marching dashes), `captions_overlay()` (groups from `captions.py`), `glyph_tsvg()` (draws any `glyphs.py`-style drawing as TSVG, so drawings you make per `drawing.md` work in both engines), `document()` (the skeleton below, with the narration track) and `finalize()`. These are plumbing; layout, camera and look stay yours. **Register your layout in a `Layout`** as you place things (`L.add(name, x, y, w, h, parent=…, pad=…)` for every card, panel, label carrier and control; `L.hold(label, cx, cy, scale, show=[…], hidden=[…])` for every camera rest) and print `L.check()` at the end of the generator: it finds overflow, touching controls and holds that cut something at the edge or put it under the captions or the logo, before you render a frame.

Skeleton the generator writes:
```xml
<tsvg version="0.3" title="…" font="Inter">
  <layouts><layout id="landscape" w="1920" h="1080"/></layouts>
  <options><option id="lang" default="en"><choice id="en" label="English"/></option></options>
  <themes><theme id="paper" bg="#FBF7EA" fg="#232F3E" accent="#2FE39A"/></themes>
  <defs><!-- <fn> eases, <linear>/<radial> gradients, <clip>, <symbol> --></defs>
  <assets><font family="Inter" src="fonts/Inter.ttf"/><asset id="vo" src="assets/narration.m4a"/></assets>
  <music src="vo" bus="voice" loop="0" vol="1"/>        <!-- our joined narration, from t=0 -->
  <timeline in="none"> <scene id="s1" dur="8.3"> … </scene> … </timeline>
  <overlay> <!-- captions, timed in video time t --> </overlay>
</tsvg>
```
- **Narration: generated locally with Kokoro, then embedded.** Use the skill's own voice step (`join_narration.py`, `check_pronunciation.py`, transcribe) exactly as for HyperFrames, convert to m4a (`ffmpeg -i assets/narration.wav -c:a aac -b:a 96k assets/narration.m4a`) and reference it as one voice-bus track. Scene durations come from `starts.tsv`, so pictures and words stay in sync with word-level cues. Don't use `<say>` with in-browser voices or the player's voice generator: the voice must already be inside the file.
- **Captions:** the groups from `scripts/captions.py`, each a `<text>` in `<overlay>` with an opacity expression of `t` and `when="=t>=st&&t<en"`.
- **Fonts:** ship the font file (`assets/fonts/` or `fonts/`); canvas text can't use OpenType features, so digits are proportional and there is no real `<sub>`: use Unicode subscripts (NO₂).

## Animation in TSVG (what differs from GSAP)
- Built-in eases are only `linear in out io back elastic step` (cubic). For GSAP-like motion define your own in `<defs>`, then use them in expressions:
```xml
<fn id="p2o" args="k">1-pow(1-k,3)</fn>      <fn id="p3o" args="k">1-pow(1-k,4)</fn>
<fn id="p3io" args="k">k&lt;0.5?8*k*k*k*k:1-pow(2-2*k,4)/2</fn>
<fn id="eo" args="k">k&gt;=1?1:1-pow(2,-10*k)</fn>    <fn id="bo" args="k,s">1+(s+1)*pow(k-1,3)+s*pow(k-1,2)</fn>
```
- Simple moves: `<anim prop="x" from="0" to="400" at="2.1" dur="0.8" ease="out"/>` (times relative to the scene). Several moves on one property, or exact GSAP curves: write the value as one piecewise expression of scene time `T` (the example's tween model does this for you).
- Camera: one `<group>` holding the world; animate its `x`, `y`, `scale`.
- Line draw-on: `draw` 0→1 on `path`/`line`; a path fills only at draw = 1, so use a separate shape for the fill.
- No dash offset: marching dashes are a `dash` pattern driven by an expression; travelling dots use `fract()`.
- Wipes, floods, zoom-throughs: animated `<clip>` (rect with `r`, circle).
- Lines and paths always have round caps.
- Deterministic only: no clocks; `rand(seed)` for variation.

## QA with TSVG
Same loop as `qa.md`, with these commands: `check` → 0 errors and treat warnings as bugs; read the `*.preview*.png` contact sheets `make --no-bake` prints; inspect moments with the fast snapshot tool, not `render -t` (one Chrome per frame, minutes per round): build the single HTML (§Deliver, ~2 s) and run `node <skill>/scripts/tsvg_html_check.cjs renders/<name>.html qa/r1 every:2` (a frame every 2 s from the film's own canvas, no player UI, time-sorted names, `contact-sheet.png`; ~6 s for a whole film) or list exact moments `12.4,18,31.5`. Then `python3 <skill>/scripts/frame_lint.py qa/r1 --marks qa/r1/lint` and fix every finding on a hold frame. Before any snapshot, after every `gen.py` run: `python3 <skill>/scripts/tsvg_lint.py film.tsvg` → 0 findings (it measures every label against its card with the film's font). **Final check on the deliverable:** build the single HTML and run `tsvg_html_check.cjs` at the SPEC's QA moments; it must pass (player starts, zero network requests, no errors, playback advances, audio running) and its screenshots must match your snapshots. Optional: `export` an MP4 and run `verify_mp4.sh` for audio levels.

## Deliver
```bash
python3 <skill>/scripts/tsvg_single_html.py film.tsvg -o renders/<name>.html      # npm player @latest + film + assets, one file
node <skill>/scripts/tsvg_html_check.cjs renders/<name>.html renders/html-check 2,20,45   # network blocked: starts, no errors, seeks, plays with audio
```
- `renders/<name>.html` is what people get: open it in any browser and press play. Send it on chat or email, or drop it in a shared drive.
- The npm player can be older than the CLI you build with: the CLI's `check` may accept something the npm player doesn't. `tsvg_html_check.cjs` uses the real npm player, so read its screenshots at your QA moments before you deliver (and fix by simplifying the feature, or pin `--player-version`).
- Attribute values over 100 KB break the npm player's parser, which is why assets are embedded as blocks and swapped to `blob:` URLs at load (the script does this; don't inline data: URIs in the document).
- Don't use `tsvg pack --html`: it inlines the CLI's bundled player, not the npm release.
- Several languages later: TSVG can carry more narration languages in one file (`<choice id="gu" …>` + strings); that needs native `<say>` narration instead of one baked track. Mention it as an option, don't build it unasked.

## Known limits (vs HyperFrames)
Proportional digits only, no real sub/superscript, round caps on lines, no dash offset, a short list of built-in eases. Approximate these as above. HyperFrames-only features (its registry blocks, `media-treatment` grades, HDR footage) have no TSVG equivalent: if a film depends on them, use HyperFrames.
