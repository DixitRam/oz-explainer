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

## Scene changes with a reason
Something *in the story* causes the change: time passes, one item is picked, the answer is inside. If nothing does, let the camera travel or carry an object. These four were tested in a film and liked; in TSVG they are ready in `scripts/scene_moves.py`, in HyperFrames build them with the same numbers.

| Change | Use it when | How it moves | Code |
|---|---|---|---|
| **Page tear** | time passes or a chapter closes ("every twelve months") | the whole scene is a sheet: the bottom-right corner curls in 0.30 s (ease in-out), then it is torn off to the top left in 0.55 s, accelerating. The next scene lies complete underneath. Start ~0.3 s before the word; quiet paper sound 0.2 s in | `page_tear` |
| **Object becomes the next shot** | one item of a group is the next subject | mark it first (focus colour, a nudge to 110%), then it travels to the centre and grows 30% → 100% in 0.50 s, ease in-out, while the others fade in 0.2 s | `grow` |
| **Open / split** | the answer is inside the thing | a card opens along its middle in 0.44 s, ease-out: lid up and −4°, base down and +2°; the answer rises in the gap 0.06 s later, 85% → 100%. Never split a product photo | `split` |
| **Through the hole** | the last change, into the end card | the next ground grows out of a hole in the hero (a zero, a lens) and fills the frame in 0.60 s, accelerating | `flood` |

- Each kind once per film. In a 60–90 s film 3–5 designed changes are plenty; the rest is camera and carried objects.
- Leave 1–3 s of calm between two changes. New words come in after the change has cleared their place.
- The next scene's first frame already has its subject on it: never land on an empty ground.
- The corner logo belongs to its page: draw one in both scenes when the ground changes colour.
- Too fast? Slow the same move down; don't swap it for a new one.
- Draw order: next scene, then `flood`, then `page_tear` on top.

## A frame that is alive (AWS, studied frame by frame)
Measured on 13 films at 30 fps, caption band left out. The ones that feel alive (5 AWS, Visa, Mastercard, Google Cloud, Semtech, ServiceNow, Climeworks) are still for only **1–13% of the film** and never freeze longer than **2.5 s** mid-film. The ones that read as slideshows (Okta 36% still, Siemens 22%, and our own faded-label test at 37%) fail those numbers. The look alone doesn't decide it: Okta looked like a perfect match in stills. What the AWS frames show, 0.2 s apart:
- **Aurora 0:07–0:09:** a database cylinder is "held", yet the dashes inside its roads stream, the ring under it breathes and the light above it ripples. Then the roads *retract* into stubs and the light lifts off with a liquid edge: the exit is the entrance reversed, no fade.
- **Aurora 0:30–0:32:** cylinders *rise out of flat discs*, corner brackets open round each, multicolour data dashes pour into them non-stop, and the camera keeps creeping.
- **Aurora 0:39–0:41:** a slider's fill keeps rising and falling (a live value) while the previous scene leaves through an iris.
- **Security Hub 0:15–0:17:** the old picture slides off the bottom, dotted lines draw down, a cloud slides in and grows, a dot grows spokes into the hub icon, "AWS" then "Security Hub" write in, and tiny x/o/dot sparkles twinkle round the icon the whole time.
- **VPC Lattice 0:22–0:24:** three things at once: a cursor ticks checkboxes one by one, cubes slide out of a block, dashed lines extend and stream.

Rules that follow:
1. **Three layers at every moment:** the *action* (what the narration says), its *consequence* (lines flow, a counter runs, particles, the next part assembling) and *ambient* life (camera drift, breathing, flow). A hold stops the action layer, never all three.
2. **Entrances are built, not faded:** grow from a point or a flat disc, draw a line on, extend along a path, slide in from off-frame or out of the thing that makes it, write a word in. A plain fade-in is only for small secondary labels.
3. **Exits are the entrance reversed or a hand-off:** retract into the source, slide out, iris, shrink to a dot, get carried away. Fade-out is for dimming only.
4. **Overlap:** the next element starts while the last one settles (0.1–0.3 s stagger). Don't wait for a move to finish unless the narration pauses.
5. **Ambient motion means something:** data flowing on a live connection (`flow()`), a live value breathing (a fill or needle with `Live(...).osc`), a device that is on (LED pulse, ring breathing), sparkles round the active hero, the camera drifting 1–3% in scale or 10–30 px across a hold (`Live(...).drift`). Small amplitudes (2–6 px, 1–3°). Text itself never wobbles.
6. **Measure it:** the TSVG build check lists every freeze (HyperFrames: `scripts/motion_check.py` on the final MP4). The bar: ≥ 65% of the film moving, ≤ 12% still, no freeze over 2.5 s (the end card may hold 5 s). It lists every freeze with its time. A short deliberate beat (a key number landing, 1–2 s) is fine; a film made of them isn't.

## Timing numbers that worked
- Entrances: **expo.out 0.5–0.7 s** (objects), 0.3–0.4 s (labels). Stagger a row **0.07–0.25 s** per item (faster when narration is quick).
- Hero emphasis: **back.out(1.6–2)** pop, or scale 1 → 1.18 → 1 over 0.45 s.
- Needles, gauges, springs: **elastic.out(1, 0.5) 0.8 s**.
- Small pop for cards and tags (`pop`): 0.33 s, scale 80% → 105% → 100%, up to 3° of rotation settling to 0. Big cards overshoot less (103%). Siblings 0.06–0.11 s apart.
- A giant numeral *rises* into place: 0.44 s, quintic ease-out. No slam, no shake.
- Exits: 0.25–0.35 s, power2.in. Things leave faster than they arrive.
- Dim what isn't spoken about: opacity 0.25–0.35 over 0.3 s (don't remove it if it comes back).
- Holds: let a key number sit **≥ 1.2 s** after it lands before anything else moves *near it* (ambient life elsewhere and a slow camera drift keep going).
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
| Compa (interview documentary ad) | cut every 1.2–2 s (too fast for teaching) |
| Documentary for teaching (`styles/documentary.md`) | see that file |

For internal teaching: **a new visual event every 1.5–3 s, a new idea every 6–10 s.**

## Text on screen
- Labels, numbers and a final line — not sentences. The narration says the sentence.
- Label pattern that read cleanly (AWS): **small grey kicker over a larger regular-weight name**; numbers bold tabular.
- Text lands and stays still. Never animate text after it has landed (no wobble, no drift).
- A key phrase (`composition.md` §Key phrases) comes in on its spoken word: 0.28 s, up 26 px, blur 10 → 0, opacity 0 → 1, ease-out (`say`). Words of a takeaway line can land one by one the same way.

## Banned everywhere
Slideshow (title + bullets per screen), text-only cards changing on cuts, random decorative motion (ambient motion must mean something, see above), glows/lens flares, big looping wiggles, fade-in/hold/fade-out as the only kind of motion, typewriter effect on long text, transitions for their own sake, white flashes or flicker between shots, impact slams and screen shake, pulsing buttons, more than three flashes per second.
