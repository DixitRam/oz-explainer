# Stage 7–8 — QA, render, deliver

A successful render proves nothing. Look at the frames.

## Loop (expect 2–4 rounds)
1. `npx hyperframes check --json` → 0 errors (TSVG: `tsvg check` and `make`, see `build-tsvg.md` §QA; the questions below are the same).
2. Snapshot **every QA moment from `SPEC.md` and at least one mid-animation frame per scene** (not only resting states) (each hand-off, each number landing, start and end): `npx hyperframes snapshot --at t1,t2,...`. Use the contact sheet only to check the flow (order, pacing, empty beats). **Judge layout on full-size frames:** open every hold frame at full size (or at most 2 frames side by side). At contact-sheet size a label running 17 px out of its card, or a strike sticking out of its pill, is invisible: both shipped in a test film that passed a contact-sheet review.
3. For each frame ask:
   - Does it show what the narration says at that second? (storyboard match)
   - Is the key thing large, centred enough, and the only focus? Does the subject fill the frame (`composition.md`: hero ≥ 30% height, group ≥ 60% width, no frame two-thirds empty)?
   - Is all text that must be read ≥ 28 px *on screen* at this camera scale? Is the recap readable?
   - Any text clipped, overlapping, off-frame, or under 28 px (except sources)?
   - Any label colliding with a line or another label?
   - **Alignment (`components.md` §8):** things on the frame grid lines? Siblings sharing an edge or centre, a size and one label rule (same side, same gap)? Kicker/title where they were last scene? Lines edge to edge, not through text? Charts on a card with a finding title and source? Is the picture still a drawn world, not a diagram of boxes?
   - Any empty frame or dead beat (nothing changed for > 3 s while the voice talks)?
   - Numbers equal `FACTS.md`? Units right? Typos? Source line visible where a number is shown?
   - **Is every chart still true where its animation ends?** (a bar that lands at the wrong height, a scale that changed, a label left from the previous step). Two labels at one position must agree ("2×" beside "2.1×" is an error).
   - In camera worlds `check` can't see what is off-frame: look for props parked just outside that drift in, and for tall prints running into the caption band.
   - Captions readable and not covering the subject? Nothing else in the caption band (bottom labels end ≥ 24 px above the first caption line)?
   - **Edge, caption band, logo corner (lint first):** run `python3 <skill>/scripts/frame_lint.py qa/r1 --colour --marks qa/r1/lint` on the hold frames (camera at rest) and open the marked copies. Every finding on a hold is a MUST fix: move the neighbour fully out (or fade it), refit the framing, or lift the content above the caption band. Frames taken mid camera move may cut things at the edges or pass through the caption band for under ~0.5 s; nothing else is "accepted".
   - **Colour by role (`THEME.md` §Roles):** for each green thing, can you say whether it means "Oizom", "OK / allowed" or "good"? If not, make it neutral or the focus colour. One focus colour, ≤ 3 hues besides neutrals; `--colour` flags frames where green is over 40% of the coloured pixels *and* those cover over 1% of the frame (so an end card whose only colour is the logo passes). Official scales (AQI colours), screenshots and photos don't count toward the budget: pass their screen boxes with `--ignore x0,y0,x1,y1` and judge them by eye.
   - **Alive?** Render the film (TSVG: `tsvg export film.tsvg -o qa/film.mp4`, ~1 s per second of film) and run `python3 <skill>/scripts/motion_check.py qa/film.mp4`: ≥ 65% of frames moving, ≤ 12% of the film still, no freeze over 2.5 s (end card excepted). It can't tell meaning from decoration: a looping sparkle passes too, so judge by eye whether each moving thing means something (`motion.md` rule 5). For each frozen stretch it lists, add a consequence or ambient layer there (`motion.md` §A frame that is alive), not a decorative wiggle.
   - **Overflow:** TSVG: `python3 <skill>/scripts/tsvg_lint.py film.tsvg` must print 0 findings (text past its card or pill, strike lines past their box, overlapping labels). Then by eye: any child past its parent (panel past its window, label past its sticker, ring past its card), any two controls touching? TSVG: `Layout.check()` must print nothing.
   - **Icons:** is each icon the product's own glyph, centred in its ring, not covered by the cursor? Is an absent icon shown as empty space, not a stand-in glyph?
   - **Joint check (zoom):** for every drawn object and every text row with arrows or decorations, crop the frame at 200% (`magick frame.png -crop 500x350+X+Y -resize 200% crop.png`) and look for: fill poking past its outline, parts that should join but leave a gap or overlap, double lines, strike/underline not matching the text width, an arrow or line touching a word, a label touching its box border, unrelated objects touching. Fix every one; these are what viewers notice first (`drawing.md` §Clean joins).
4. Fix in the generator (`build.py` / `gen.py`), rebuild, re-check, re-snapshot only what changed.
4b. **Fresh eyes:** if helper agents are available, have a reviewer judge the round-2 frames (see SKILL.md); it finds what the builder no longer sees. Give it the SPEC IDEA section and ask it to confirm the idea is on screen at the listed moments.
4c. **Variety check:** does this look like the last film from this skill or the worked example? Name the device this film invented (`SPEC.md` IDEA) and point to the frames where it appears: snapshot every moment listed under IDEA "Where it is seen" and check each half of the idea is visible, not only said. If you can't, the film is a template: rethink one beat.
5. Write `REVIEW.md`: what you checked, what you fixed, what you accepted and why. You may not accept edge cuts, caption-band clutter, logo-corner clutter or overflow on a hold frame, and you may not skip the reviewer pass when helper agents exist (without them, do it yourself on fresh snapshots and say so).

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
- Hard cuts counted by the script should match the style (0–1 for 2D flat/isometric/mixed media; Vox and documentary ≈ one per shot).

## Delivery note
MP4 path, length, style(s) and why, sources shown, what's illustrative or a stand-in, known weak spots, assets that would improve it (own photos, illustrated set, music, better voice).
