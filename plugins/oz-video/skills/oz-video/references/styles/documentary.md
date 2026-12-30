# Documentary / presenter-led: a real person, real footage, graphics that prove

**References** (studied frame by frame, Dec 2026): Cepheid "The Point of Care" (the presenter sits in his own clinic with the real analyser in shot; the process told through hands at work), Blue River PetCare (phone-grade B-roll of the real workplace under one person's account; fear → what changed → proof), Retool Agents (founder to camera only at the open and the close, his voice carries the middle over split-screen footage + diagrams; a timer chip racing the agent), iPostal1 (one presenter, graphics placed in the empty half of the frame on the spoken word; punch-ins on one take), Compa (interview cut between two framings of each speaker; word-reveal cards cover the jumps).
**Best for:** project updates, research findings, a finished deployment told by the team that did it, lessons learned, a new initiative, site visits. Scores: clarity 4 when graphics carry the numbers (3 without), look 4 with decent footage, build ease 3/5.
**Needs real material.** A presenter clip and/or the department's own footage and photos. Without them this style is not possible: say so and offer mixed media (photos only) or a drawn style. Never fake it with stock footage of strangers playing "our team".

> A grammar, not a template: the devices below are what worked in references and tests. Use them, bend them, or invent your own; the `IDEA` in SPEC must be yours.

## What every reference got wrong (our edge)
All five are ads or brand films: numbers spoken but never shown (Cepheid "12,000 people a year", "four tests an hour"), claims with no receipt, 46 s before the presenter is named, logo walls, 2 s shots that teach nothing (Compa). **Our documentary teaches:** every number the presenter says lands on screen as a data card with its source, the mechanism is shown (drawn or on the real object), and the first 5 s say who is speaking and what this is.

## Three forms (pick by what exists; mixing is fine)
| Form | Material | Shape |
|---|---|---|
| **Presenter sandwich** (Retool) | a colleague's phone clip to camera | on camera for the open (≤ 15 s) and the close (≤ 12 s); their voice continues as voice-over over footage, screens and graphics in the middle; 1–2 short returns to camera at turning points |
| **Account** (Blue River, Cepheid) | an interview/recorded talk + workplace footage | the person is seen doing the work in B-roll; order: who I am → what we faced → what we did → what changed (proof) → what I'd tell you |
| **Narrated footage** | own photos/clips, no presenter | Kokoro narrator (normal pipeline) over the department's footage; stills get slow moves; this is the closest to mixed media, keep it real-footage-led |

Two or three colleagues' short quotes can be testimony inside any form; name each once.

## Shooting brief (send this to the colleague in intake; they film, you edit)
- Phone **landscape**, at eye level on a stand or stack of books, 4K if the phone can (lets you cut a second framing from one take), 30 fps, HDR **off**.
- Look **into the lens** (a self-filmer has no interviewer to look at). Medium shot: head and chest, eyes on the upper third, some room either side.
- Sit or stand in front of **the real thing**: the device, the rack, the site, the lab bench (Cepheid kept the analyser in every interview shot). Window light from the side, never behind.
- Quiet room; phone within 1 m, or a second phone/clip-on mic recording audio near the mouth.
- Say the script in short paragraphs, pause 2 s between them, redo a paragraph instead of restarting. Two takes of the opening line.
- Extra B-roll, 5–10 s each, held still or moving slowly: hands doing the task, the device working, the screen in use, the place wide, the team. Portrait clips are usable (pillarboxed) but landscape is better.
Give them the script from stage 2 as a draft; their own words beat ours, but facts still come from `FACTS.md`.

## Editing grammar
- **Cuts are the grammar here** (hard rule 3 exception). For teaching, average shot **3–5 s**, presenter holds up to **15 s** (Cepheid held 15–20 s; past that, cut to material). Never Compa's 2 s.
- **Voice runs under the cuts** (J/L cuts): the voice starts 0.3–1 s before the face appears, or runs on over B-roll after it. Every reference does this; a cut on silence reads amateur.
- **Second framing from one take:** crop 1.0 ↔ 1.25 (centred on the face) to hide a jump cut between paragraphs. No motion-blur whips (ad trope).
- **Inside a shot:** slow push 1.00 → 1.05 over a presenter hold; stills move 1.00 → 1.06 and drift ≤ 30 px. Handheld phone footage stays as is; never add fake shake.
- Chapter card over footage (Cepheid 113 s) at the turn between sections: big type, footage keeps playing behind, ≤ 3 s.

## Graphics on footage
- Key phrases (`composition.md`) stand on the empty side of the shot, over a dark side gradient, never in a box. Between footage shots use clean cuts on the word; keep designed changes (`motion.md` §Scene changes) for going from footage into a drawn part and back.
- Someone who is talking is shown as moving footage, never as a still.
| Device | Use it for | Ref |
|---|---|---|
| **Lower third once per person**, left-aligned (x≈190, name ~56 px, role ~30 px, a 2 px teal rule drawn left → right on "my name is…"), on screen ~3 s, never again | who is speaking, in the first 5 s | Blue River 7.0 s |
| **Data card for every spoken number**: the number large (≥ 96 px), unit, one line of context, source line; lands on the spoken number in the empty side of the frame | the thing all references failed to do | (fix) |
| Graphics placed in the **negative space** opposite the presenter, drawn on (outline first, then fill), timed to the word | adding information while the face stays | iPostal1 18.75 s |
| **Split screen**: footage in a rounded panel (r≈32) beside a drawn diagram that builds step by step; panels re-share width as focus moves | footage + mechanism at once | Retool 27–32 s |
| **Callout pinned to the real object**: a ring/line from a part of the device in the footage to a label card | "this part does X" | Retool 64 s, iPostal1 45 s |
| Timer chip / before–after racing side by side | process improvements, time saved | Retool 62–77 s |
| Screenshot lifted out of the footage (the real screen, sharp, scaled up) | "this is what you see" | Retool 52 s |
| Word-reveal card, one keyword in the focus colour | covering a jump cut with the key phrase | Compa 29 s |
| Portrait clip pillarboxed on the ground colour (or a blurred, darkened copy of itself) | phone clips shot upright | Cepheid 241 s |

Cards: white `#FFFFFF` or deep blue `#293B4B` at 90%, Montserrat, deep blue ink (THEME.md §Documentary). Graphics never cover the presenter's face or the object being explained. Captions sit in their band as usual; on busy footage give them a deep blue pill at 80%.

## A drawn mechanism inside a documentary
When the real thing can't show how it works (inside a sensor, a data flow), cut or split to a 2D flat drawing for that beat, on a card or full frame, then hand back to footage through the object (the drawn device matches the device in shot). This is a normal guest, not a failure.

## Audio, captions and word times
- **Presenter's own voice** is the narration: clean it lightly (`ffmpeg -af "highpass=f=80,afftdn,loudnorm=I=-16"`), then `npx hyperframes transcribe assets/presenter.wav --json` → `transcript.json` → `captions.py` with a fix map. Cue graphics to those word times exactly as with Kokoro.
- **Narrated footage** form: Kokoro pipeline as normal.
- Don't mix a colleague's real voice and Kokoro in one film unless Kokoro is clearly a separate narrator (introduced as such).
- Keep the footage's own room sound low (−30 dB) under voice-over B-roll; it makes footage feel real.

## Truth, consent and privacy
- A presenter's claim is still a fact to check: numbers they say must match `FACTS.md`; if they misspeak, cut the line or correct it on screen.
- Everyone recognisable on screen agreed to be filmed; customer sites only with permission. Blur badges, screens with customer data, number plates and whiteboards before anything else.
- No AI avatar or cloned voice of a real colleague. An avatar presenter (e.g. HeyGen) only if the user asks, labelled as AI, and paid external services need the user's approval.

## Engines
- **TSVG:** `<video src x y w h start rate vol>`; one clip per shot via `start` into a single edited file is simplest. The single HTML embeds the footage: transcode every clip to 1280×720 H.264 ~1.5 Mbps (+ AAC) first, so 60 s ≈ 12 MB; say the size in the delivery note. Above ~25 MB prefer HyperFrames MP4.
- **HyperFrames:** `<video>` per shot, `data-has-audio="true"` only on the clip whose sound you keep; the presenter audio is a separate `<audio>`.
- Always `bash scripts/check_footage.sh` first (phone HDR).

## QA additions
- `motion_check` passes trivially on footage; check instead that **no still photo holds > 4 s without a move** and that graphics land on their words.
- Faces: never cut through a word; lower third and cards never over the face; eyes not cut by the frame top after a punch-in.
- Audio: voice ≈ −16 LUFS, no level jump at cuts, room tone continuous.
- Hard cuts ≈ one per shot is expected; check the average shot length is 3–5 s.

## Pitfalls seen
- Ad tropes (gags, logo walls, "trusted by…", whip pans, 20 s disclaimers): drop them.
- Slow intros (Cepheid: 46 s before the name, 113 s before the title; Blue River: 6.5 s of logo): name the speaker and the topic in 5 s.
- Graphics that only repeat the spoken words (iPostal1 chips): show what the words can't — the number, the part, the comparison.
- UI shown too small to read (Retool ~10 px): lift and enlarge the screen region (≥ 28 px text).
