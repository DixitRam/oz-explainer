# Stage 7–8 — QA, render, deliver

The machine checks every scene. You look at the few frames where a machine can't judge.

## One round
**TSVG:** `bash <skill>/scripts/tsvg_build.sh <name>` (~10 s) builds the HTML and runs every check.
**HyperFrames:** `python3 build.py && npx hyperframes check --json`, then `npx hyperframes snapshot --at …` with the 3–8 complex moments you pick by the rule below.

1. **Fix what the checks report.** `check` errors, `tsvg_lint` findings, `Layout.check()` messages, freezes over 2.5 s (end card excepted), and `frame_lint` findings on frames where the camera rests. These cover text past its card, overlaps, content cut by the frame edge, clutter in the caption band or logo corner.
2. **Read the contact sheet once** (one settled frame per scene): right order, no empty or broken scene, one look throughout, the IDEA visible.
3. **Open the complex frames full size**: only those the check names. It picks the moments with the most text and drawing on screen, about one per 15 s, at most 10. Don't snapshot the rest of the film.
4. Fix everything in one edit of the generator, run the command again with **only the moments you changed** (`tsvg_build.sh <name> 12.4,31`), look, done.

One round of fixes is normal. A second is fine when the first left something broken. Then deliver and name what is left.

**What counts as complex** (when you choose yourself): several labels, a chart, a table or a code card on one frame; a drawing with many joined parts; a camera hold on a crowded world; a number that must match `FACTS.md`. A title, a single object, a quote, a photo or an end card is not complex: the contact sheet is enough.

**Full review** (every scene at full size, `every:2`, mid-animation frames, a reviewer agent): only when the user asks for it, or when the film leaves the organisation.

## What to ask of a complex frame
- Does it show what the narration says at that second?
- Are the numbers, units and names those in `FACTS.md`, with the source on screen? Is the chart still true where its animation ends?
- Is the key thing large and the only focus? Is all text that must be read ≥ 28 px on screen (sources 18–22)?
- Anything clipped, overlapping or touching? Do lines run edge to edge, not through text? Do parts of a drawing join (no gap, no fill past its outline)?
- Are siblings aligned: one edge or centre, one label rule (`components.md` §8)?
- Colour by role (`THEME.md` §Roles): one focus colour, green only for Oizom / OK / good.
- Key phrase: one emphasised word, clear space between its lines, not repeated in the bottom caption?
- Does the caption cover anything?
- When a change matters, look at one frame in its middle and one right after it: nothing broken, no empty ground.

If one of these looks doubtful at full size, crop that spot at 200% (`magick frame.png -crop 500x350+X+Y -resize 200% crop.png`). Don't crop frames that look right.

You may not deliver with a wrong fact, an edge cut, overflow, or clutter in the caption band or logo corner on a frame where the camera rests.

Note under `QA` in `SPEC.md`: what you fixed and what you accepted, a line each.

## Give the user the preview
TSVG: the HTML itself is the preview and the deliverable. HyperFrames: `npx hyperframes preview --background` → give the link. Render the final only after approval (or if they asked for no stops).

## Render and verify the MP4 (HyperFrames)
Render **once**, after approval; never render just to look.
```bash
npx hyperframes render -o renders/<name>.mp4
bash <skill>/scripts/verify_mp4.sh renders/<name>.mp4       # duration, resolution, audio level, hard cuts, contact sheet
python3 <skill>/scripts/motion_check.py renders/<name>.mp4  # freezes
```
- Read its contact sheet: no black frames, missing scenes or broken assets. (Sheets made with the fps filter can be ~1 s off: check the exact frame with `ffmpeg -ss <t> -i <mp4> -frames:v 1 out.png` before calling something a bug.)
- Audio: mean volume around −18 to −24 dB, max below −1 dB; nothing clipped at the end.
- Hard cuts should match the style (0–1 for 2D flat/isometric/mixed media; Vox and documentary ≈ one per shot).

## Delivery note
Path, length, style(s) and why, sources shown, what's illustrative or a stand-in, known weak spots, assets that would improve it (own photos, illustrated set, music, better voice).
