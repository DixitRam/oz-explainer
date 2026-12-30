# 2D cartoon — people and behaviour, acted out

**References:** Headspace explainers (flat characters, no outlines, wall colour floods instead of cuts, push into a head → inside world), Klarna (one hue family per scene, hue dissolves, letters popping along an arc, iris from a point). Octopus Energy studied as what *not* to do (hard cut per caption line).
**Best for:** people, habits, safety, culture, onboarding, "what to do when". Scores: clarity 3, look 3, build ease 3/5 without an illustrated character set.

> A grammar, not a template: the devices below are what worked in references and tests. Use them, bend them, or invent your own; the `IDEA` in SPEC must be yours.

## Look
Drawing rules for this style (silhouettes, shapes, colour logic, the sheet check): `../drawing.md`.

- Flat vector, **no outlines on fills**, no gradients, no glow.
- **One hue family per scene**, e.g. coral (#F6D2C4 wall / #EDA592 floor) → lilac (#E8DAF3/#D3BEE8) → blue (#D6E4F7/#A9C3EC) → ochre (#F8E7BF/#EBCB83) → teal (#CDEDEA / hills #8FD0C6). Ink **#26203B** for limbs, eyes, type.
- Characters: simple silhouettes (bean body, dot eyes, stick limbs, round hands). A cast of things = **distinct primitive silhouettes with eyes**, one colour each, so they read without labels.
- Type: Inter 700/800 labels ≥ 28 px; Archivo Black for hero numbers; extruded title (6-step shadow) for the final line.

## Signature devices
| Device | Use it for | Ref |
|---|---|---|
| Wall colour floods to the next scene's hue (0.4 s) | scene change without a cut | Headspace 7.5–11 s |
| Push into a character's head/screen; the inside is the next world | going "inside" a system or a mind | Headspace 20.25–21 s |
| Cast reveal: tiles pop in one by one, each a distinct silhouette on its own block | introducing the parts | Headspace 11.5–15 s |
| **Act the maths**: characters step on a machine, a podium, get stamped | rules and comparisons without charts | (AQI film) |
| Letters/items pop along an arc; iris opens from a point | categories, transitions | Klarna 40.5–43.5 s |

## Acting
Anticipation (squash 0.1 s) → action → overshoot (back.out 1.6–2) → settle. Offset limbs 60–120 ms. Hops: up and down in 0.5 s with a squash on landing. Walking bob 0.25 s per step. Needles elastic.out(1, 0.5) 0.8 s. Camera push power3.in 0.75 s; iris power3.in 0.6 s.

## Scene changes
Let a character cause them: someone tears off the calendar page, opens the box, walks into the next scene. Timings in `motion.md` §Scene changes. Key phrases stay beside the character, never over a face.

## Ideas to steal or beat
A character who *is* the data (a droplet, a packet) travelling through the system; a before/after split screen of the same character; objects that argue with each other; a tiny world inside the device. Invent your own.

## Pitfalls seen
- Primitive rigs hop and blink but don't *act*; expressive faces, hands and walk cycles need an illustrated, rigged set (SVG/Lottie/Rive).
- Keep the human character present through the middle, or the story thins out.
- Cartoon timing needs SFX (pop, boing, stamp, whoosh); without them it feels mute.
- No dead beats: something must happen while the voice talks.
- Don't copy any studio's characters; original designs only.

## Assets that raise quality
Illustrator-made character set with separate parts and a mouth/expression library, SFX pack, light music, better voice.
