# Composition: making each frame look designed

The first skill test produced a correct film that looked like a moving diagram: small text, a third of the frame used, unreadable recaps. These rules fix that. Apply them while building and check them in QA.

## Fill the frame
- **One subject per moment, big.** The hero object (the thing the narration is about) is ≥ 30% of frame height; 40–55% when it's alone. The active group spans ≥ 60% of the width.
- **Use the frame's thirds.** Subject on a third line or centred; supporting label/card on the opposite third. Never everything huddled in one corner.
- **Empty space is a choice, not leftover.** If more than half the frame is empty ground for more than 1 s, move the camera closer or enlarge the subject.
- **Keep the lower 15% for captions**; nothing important there.
- **Action-safe 90%, title-safe 80%** for any text.

## Text through a camera
In a camera world, what matters is the size *on screen*:
`on-screen px = world px × camera scale`. Author world text at `world_font_px(28, s_min)` (`hf_helpers.py`), where `s_min` is the smallest camera scale used while the viewer must read it.
- **Reading framings ≥ 0.85×.** Pull back below that only for recap or transition shots, and never put new information in them.
- **Recap / overview shots:** show at most 3–5 big labels (≥ 28 px on screen); dim or hide small detail. If a recap needs everything readable, build it as its own layout, not as a pull-back.
- Numbers the viewer must catch: ≥ 48 px on screen.

## Key phrases: one short phrase, one big word
At the hook, the turn and the takeaway (3–6 times in a 60–90 s film), put the words that matter *in the picture*. Labels and data stay as they are.
- **1–4 words, one phrase at a time**, on the spoken word. A second line may join below when it finishes the sentence ("every / **twelve months**").
- **One emphasised word per phrase**, the one that carries the meaning: same font, heavier (800 against 600), **1.5–2.6× the plain size** (plain 56–72 px, key word 88–190 px), in the focus colour. Yellow only on dark; on bright gray use the dark teal `#1B8E95`. Two emphasised words = none.
- **Placement:** on the empty side, right next to the thing it names, left edges aligned. About 28 px of clear space between the plain line and the tall letters below it (`d`, `f`, `h`, `l` reach high: look at a frame).
- **Never a box or strip behind it.** Over footage use a dark gradient from the empty side (93% → 78% at 20% → 42% at 40% → 0 at 60% of the width). Exception: the tape and black-box labels of mixed media and Vox.
- It stays until its thought is over, then leaves in 0.12 s before the next one.
- The bottom caption rests while the same words stand in the picture (`voice-and-captions.md` §4).
- A giant numeral (400–600 px) may stand *behind* the subject when one number is the story.

## Code, protocols, technical strings
Narrate the idea; show the exact strings on a card.
- A **code card**: ≤ 4 lines, ≤ 40 characters a line, mono ≥ 30 px on screen, the changing part highlighted (accent background), everything else ink at 70%.
- Endpoints, headers, topic names: one per line, kicker above ("request", "header", "topic").
- Never show a whole file or JSON blob; crop to the 2–4 lines that matter, with "…" for the rest.
- Real values (device IDs, keys, hostnames) only if the facts sheet allows; otherwise clearly fake examples labelled "example".

## Diagrams that move
- A system diagram is a **world**, not a slide: lay out components ~600–900 px apart in world units so each one can be framed big on its own; the camera travels the connections.
- Show only the part being talked about at full strength; the rest at 25–35% opacity or out of frame.
- Connectors: dashed 2.5 px with a travelling dot (0.6–1.2 s per hop) when data moves; solid when it's a static relationship.
- Draw components per `drawing.md` (2D flat: `glyph()` from `scripts/glyphs.py`) at 120–220 px; a component the narration is on gets 1.15× and its gradient, others white fill.

## Clean frames (pilot users saw every one of these)
A frame where the camera rests is judged like a designed slide. Each of these was in a shipped test film:
- **Nothing cut by the frame edge.** Neighbouring stations peeking in ("OCK-", "oject I" down the left side), a panel running off the bottom, the previous dialog's buttons hanging from the top. Space world stations at least one frame width ÷ the smallest scale apart, or fade what is not in the shot; moving shots may cut things, holds may not.
- **A zoom shows a whole thing.** Zooming 2× into a UI panel crops the list beside it into fragments. Frame the whole part (card, panel, dialog) inside the safe area, and fade the parent's other parts; or lift the part out of the screen as its own enlarged card and frame that. Never frame "the middle of a screen".
- **Fit the shot to the safe area minus the caption band and the logo corner:** screen box x 96–1824, y 54–890, and nothing in x > 1560, y < 150. A dialog whose buttons sit under the captions does not fit: scale down, or frame the top and then move to the buttons when they matter.
- **Children stay inside their parents** with padding: a slide-in panel ends at its window's border, a sticker label fits its box (measure with `text_w()`, then shrink the font or widen the carrier), a focus ring stays inside its card (grow the card or use a smaller ring).
- **UI redraws stay readable at the framing they are shown in.** A whole-app framing at 0.9× turns 16 px rows into 14 px: show fewer rows bigger, or don't let the viewer need to read them there.
- Check them: TSVG with `Layout` in the generator (every box with its parent, every camera hold with `show=`), both engines with `scripts/frame_lint.py` on the hold frames (`qa.md`).

## Balance
- Nothing important leaves the frame during a move: check the lid of an opening card and the end of a camera push.
- Faces centred in their frame, no head cut off. Icons centred by eye; logos of equal importance equally large.
- Two near-identical shots in a row are one shot whose text changes.
- For a crowded frame, show the user a still and get a yes before animating it.

## Camera landings
- **Arrive at something.** When the camera lands on a station, something is already there or starts appearing within 0.3 s; never land on empty ground and wait for the word.
- Keep tall prints and big objects above the caption band (lower 15%).

## Rhythm of the picture
- A new visual event every 1.5–3 s; a new framing every 6–10 s.
- Alternate scales: close (one object) → medium (two or three connected) → close again. Avoid long medium shots of a whole diagram.
- End on a **composed final frame**: the takeaway line big (≥ 64 px), one hero object, the source line small. Not a zoomed-out map of everything.
