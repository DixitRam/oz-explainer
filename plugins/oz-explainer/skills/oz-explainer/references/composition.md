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

## Camera landings
- **Arrive at something.** When the camera lands on a station, something is already there or starts appearing within 0.3 s; never land on empty ground and wait for the word.
- Keep tall prints and big objects above the caption band (lower 15%).

## Rhythm of the picture
- A new visual event every 1.5–3 s; a new framing every 6–10 s.
- Alternate scales: close (one object) → medium (two or three connected) → close again. Avoid long medium shots of a whole diagram.
- End on a **composed final frame**: the takeaway line big (≥ 64 px), one hero object, the source line small. Not a zoomed-out map of everything.
