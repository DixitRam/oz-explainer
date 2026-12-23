# Stage 3 — Direction: which style, where

Pick the style from **what the beat must make the viewer understand** and **what real assets exist**, not from taste. Then check cost and feasibility.

## Decision steps
1. For each beat in the script, name its job: *ground it in reality* / *show a mechanism* / *prove a number* / *show people acting* / *show a place or device in space* / *land the takeaway*.
2. Map the job to a style:

| Beat job | First choice | Also good |
|---|---|---|
| Show a mechanism, process, data flow, calculation | **2D flat tech** | isometric (if it happens in space) |
| Prove a number or claim with its source | **2.5D Vox** (document + highlighter) | 2D flat with a source card |
| Ground it in the real world, stakes, customers | **Mixed media** (real photos) | Vox photo shots |
| People, behaviour, safety, habits, culture | **2D cartoon** | mixed media with real photos of the team |
| A device, a site, an installation, architecture | **Isometric** | 2D flat cutaway |
| A person's account: what we did, found or learned; a real place or deployment on film | **Documentary** (presenter or narrator over own footage) | mixed media (photos only) |
| The takeaway line | the film's main style, type-led | — |

3. Check assets. A style that needs photos the department doesn't have (Vox, mixed media) is downgraded to a drawn style or the gap is raised with the user. A style that needs characters (cartoon) uses simple geometric characters unless an illustrated set exists.
4. Choose **one main style** (≥60% of runtime). Add at most two guest styles for specific beats.
5. Write the style table into `SPEC.md`:

```
| Beat | Time | Job | Style | Why |
| hook | 0–8 s | ground it | mixed media | real smog photo + phone shows the number |
| how | 8–42 s | mechanism | 2D flat | slider pair shows interpolation clearly |
| proof | 42–49 s | prove | Vox | CPCB table with highlighter |
| takeaway | 49–61 s | land | 2D flat | type-led line over the gauge |
```

## Beyond the library
The six styles cover most needs, but they are not a cage. If a topic calls for a look none of them gives (a whiteboard sketch for a brainstorm, a terminal look for a CLI tool, a blueprint for hardware internals), propose it with a reason, keep the fixed rules (facts, readability, QA), and write its look in `SPEC.md` the way the style files do. Two styles mixed with intent is often more alive than one style done by the book.

## Department defaults (when the beat jobs don't decide)

| Department | Main | Guests | Typical topics |
|---|---|---|---|
| Software | 2D flat | isometric (architecture), Vox (incident proof) | feature flows, APIs, releases, incidents |
| Hardware | isometric | 2D flat (internals cutaway), mixed media (field photos) | device internals, assembly, installation |
| Environment | 2D flat | Vox (standards, receipts), mixed media (field) | standards, calculations, pollutants, monitoring |
| R&D | 2D flat | Vox (findings, charts) | experiments, results, new concepts |
| Sales | mixed media | isometric (solution overview), 2D flat (how it works) | use cases, ROI, deployments |

## Mixing rules (so a mixed film still reads as one)
- **One ground, one ink, one type family across the film.** Change the drawing language, not the palette. (A mixed-media hook on cream paper flows into 2D flat on cream; a black Vox frame inside a cream film is a hard jolt — use a document slide-in instead.)
- **Hand off through an object** that exists in both styles: the phone in the photo becomes the drawn phone; the drawn gauge becomes a sticker on the photo.
- **Never alternate styles more than once per 15 s.**

## Feasibility and cost (measured on a 61 s film, Opus 5.5)

| Style | Clarity | Look | Agent build ease | Tokens (approx) | Cost | Wall time |
|---|---|---|---|---|---|---|
| 2D flat | 5 | 4 | 4/5 | 3.5 M cached reads + 0.24 M written | $3.40 | 23 min |
| Isometric | 4 | 4 | 3/5 | 4.9 M + 0.24 M | $3.65 | 30 min |
| 2D cartoon | 3 | 3 | 3/5 | 4.9 M + 0.26 M | $3.95 | 28 min |
| Mixed media | 3 | 4 | 3/5 | 9.5 M + 0.50 M | $6.65 | ~40 min work |
| 2.5D Vox | 5 | 3 | 3/5 | 11.4 M + 0.46 M | $6.85 | ~40 min work |

Those builds carried a long conversation into every step; a clean skill run should come in ~30–40% lower. Photo styles cost ~2× because finding, licensing, checking and masking photos dominates — with the department's own photos supplied up front they approach the drawn styles.

## Styles studied and deliberately not offered (use only on request)
Editorial kinetic type (NYT) — clear and cheap but cold for people/devices; geometric (Slack, Asana, Zapier, Zendesk) — needs strong shape personality to avoid looking like a chart. Notes on them are in `styles/others.md`. Documentary is now offered (`styles/documentary.md`) but only when real footage or a presenter clip exists; without them, downgrade to mixed media.
