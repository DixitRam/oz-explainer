# Motion grammar (all styles)

Motion must **explain, connect or emphasise**. If a move does none of those, cut it.

## Hand-offs: how one idea becomes the next
Ranked by how often the studied films used them. Use these instead of cuts.

| Device | What happens | Seen in | Duration |
|---|---|---|---|
| **Zoom-through** | an object grows past the frame; its inside/colour becomes the next scene | AWS Security Hub shield, Headspace head | 0.6–0.9 s, power3.in then expo.out |
| **Camera move across one world** | one big canvas, the camera glides station to station | Verity (0 cuts in 120 s), Redpanda, mixed-media board | 0.8–1.4 s, power3.inOut |
| **Carry an object** | the thing being discussed flies/slides into the next layout and gets used there | AWS Aurora tiles, Redpanda layers | 0.5–0.8 s, power2.inOut |
| **Colour flood / iris** | a colour spreads from a point (often from the object) and becomes the next ground | Headspace night→day, Klarna, Google Cloud | flood 0.4 s power2.inOut, iris 0.6 s power3.in |
| **Morph / split** | one shape becomes several or another shape | Zendesk, Plaid, Redpanda exploded stack | 0.5–0.8 s |
| **Pull-out reveal** | open close on a detail, pull out to show context | AWS Aurora opening | 1.5–2 s, power2.out |
| **Diagonal wipe / slide-in paper** | Vox only: a hard but designed change of ground | Vox | 0.35–0.5 s |

## Timing numbers that worked
- Entrances: **expo.out 0.5–0.7 s** (objects), 0.3–0.4 s (labels). Stagger a row **0.07–0.25 s** per item (faster when narration is quick).
- Hero emphasis: **back.out(1.6–2)** pop, or scale 1 → 1.18 → 1 over 0.45 s.
- Needles, gauges, springs: **elastic.out(1, 0.5) 0.8 s**.
- Exits: 0.25–0.35 s, power2.in. Things leave faster than they arrive.
- Dim what isn't spoken about: opacity 0.25–0.35 over 0.3 s (don't remove it if it comes back).
- Holds: let a key number sit **≥ 1.2 s** after it lands before anything else moves near it.
- Line draw-on: stroke-dashoffset 0.6–1.2 s, power2.inOut.
- Count-ups / number rolls: ≤ 0.8 s; land the final value on the spoken number.
- A camera never moves while the viewer must read; read, then move.

## Pacing (measured average shot length)
| Film type | Hard cuts / avg shot |
|---|---|
| AWS (2D flat) | 0–1 cut per film: one continuous take |
| Verity, Redpanda (isometric) | 0–1 cut per film |
| Asana, Zapier (geometric) | a "shot" every 2–3 s, carried by morphs |
| Vox | cut every 3.5–6 s |
| Brex, Compa (documentary) | cut every 1.2–2 s (too fast for teaching) |

For internal teaching: **a new visual event every 1.5–3 s, a new idea every 6–10 s.**

## Text on screen
- Labels, numbers and a final line — not sentences. The narration says the sentence.
- Label pattern that read cleanly (AWS): **small grey kicker over a larger regular-weight name**; numbers bold tabular.
- Text lands and stays still. Never animate text after it has landed (no wobble, no drift).
- Key words in the takeaway can land word by word on their spoken times (0.15 s blur-in).

## Banned everywhere
Slideshow (title + bullets per screen), text-only cards changing on cuts, random decorative motion, glows/lens flares, looping wiggles, typewriter effect on long text, transitions for their own sake, more than three flashes per second.
