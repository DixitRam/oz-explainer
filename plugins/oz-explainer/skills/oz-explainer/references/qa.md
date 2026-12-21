# Stage 7–8 — QA, render, deliver

A successful render proves nothing. Look at the frames.

## Loop (expect 2–4 rounds)
1. `npx hyperframes check --json` → 0 errors (TSVG: `tsvg check` and `make`, see `build-tsvg.md` §QA; the questions below are the same).
2. Snapshot **every QA moment from `SPEC.md` and at least one mid-animation frame per scene** (not only resting states) (each hand-off, each number landing, start and end): `npx hyperframes snapshot --at t1,t2,...`. **Read the contact-sheet grids it writes first** (a few images instead of dozens); open single frames only where something looks wrong.
3. For each frame ask:
   - Does it show what the narration says at that second? (storyboard match)
   - Is the key thing large, centred enough, and the only focus? Does the subject fill the frame (`composition.md`: hero ≥ 30% height, group ≥ 60% width, no frame two-thirds empty)?
   - Is all text that must be read ≥ 28 px *on screen* at this camera scale? Is the recap readable?
   - Any text clipped, overlapping, off-frame, or under 28 px (except sources)?
   - Any label colliding with a line or another label?
   - Any empty frame or dead beat (nothing changed for > 3 s while the voice talks)?
   - Numbers equal `FACTS.md`? Units right? Typos? Source line visible where a number is shown?
   - **Is every chart still true where its animation ends?** (a bar that lands at the wrong height, a scale that changed, a label left from the previous step). Two labels at one position must agree ("2×" beside "2.1×" is an error).
   - In camera worlds `check` can't see what is off-frame: look for props parked just outside that drift in, and for tall prints running into the caption band.
   - Captions readable and not covering the subject? Nothing else in the caption band (bottom labels end ≥ 24 px above the first caption line)?
   - **Joint check (zoom):** for every drawn object and every text row with arrows or decorations, crop the frame at 200% (`magick frame.png -crop 500x350+X+Y -resize 200% crop.png`) and look for: fill poking past its outline, parts that should join but leave a gap or overlap, double lines, strike/underline not matching the text width, an arrow or line touching a word, a label touching its box border, unrelated objects touching. Fix every one; these are what viewers notice first (`drawing.md` §Clean joins).
4. Fix in the generator (`build.py` / `gen.py`), rebuild, re-check, re-snapshot only what changed.
4b. **Fresh eyes:** if helper agents are available, have a reviewer judge the round-2 frames (see SKILL.md); it finds what the builder no longer sees. Give it the SPEC IDEA section and ask it to confirm the idea is on screen at the listed moments.
4c. **Variety check:** does this look like the last film from this skill or the worked example? Name the device this film invented (`SPEC.md` IDEA) and point to the frames where it appears: snapshot every moment listed under IDEA "Where it is seen" and check each half of the idea is visible, not only said. If you can't, the film is a template: rethink one beat.
5. Write `REVIEW.md`: what you checked, what you fixed, what you accepted and why.

## Give the user the preview
`npx hyperframes preview --background` → give the link; they scrub and comment. Render the final only after approval (or if they asked for no stops).

## Render and verify the MP4
```bash
npx hyperframes render -o renders/<name>.mp4
bash scripts/verify_mp4.sh renders/<name>.mp4    # duration, resolution, audio level, hard cuts, contact sheet
```
Then:
- Read the contact sheet (24 frames over the film). Look for black frames, missing scenes, broken assets.
- Pull exact frames at 3 key moments with `ffmpeg -ss <t> -i <mp4> -frames:v 1 out.png` and compare with the snapshots. (Sheets made with the fps filter can be ~1 s off — check exact frames before calling something a bug.)
- Audio: mean volume around −20 to −24 dB, max below −1 dB; narration starts at the lead time; nothing clipped at the end.
- Hard cuts counted by the script should match the style (0–1 for 2D flat/isometric/mixed media; Vox ≈ one per shot).

## Delivery note
MP4 path, length, style(s) and why, sources shown, what's illustrative or a stand-in, known weak spots, assets that would improve it (own photos, illustrated set, music, better voice).
