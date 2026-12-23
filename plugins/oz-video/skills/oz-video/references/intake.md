# Stage 1 — Intake: facts before film

The film can only be as true as the fact sheet. Most bad explainers fail here, not in animation.

## Read everything first
Read all material the user gives (docs, PDFs, slides, code, spreadsheets, screenshots, photos, reports). For code, read the actual files involved. For slides, the speaker notes too. Note what each fact came from (file + page/line).

**No material given, or the primary document can't be fetched** (a "search the web" brief, a dead government link): use, in this order, the primary document → an official reproduction or press release from the same body (cite it as such: "CPCB 2014, as reproduced by …") → a reputable secondary source that cites the primary. Say in `FACTS.md` and the delivery note which level each fact rests on and what you could not open. Never fill a gap from memory; values you can't source (e.g. exact official hex colours) are listed as unverified, not invented.

## Write `FACTS.md`

```markdown
# FACTS — <topic>
Audience: <who watches, what they already know>
Purpose: <what they should understand / do after watching>
Takeaway (one sentence): <the line the film ends on>

## Facts (each with its source)
| # | Fact | Source |
|---|---|---|
| F1 | AQI uses 8 pollutants: PM10, PM2.5, NO2, SO2, CO, O3, NH3, Pb | CPCB NAQI 2014, p.3 |
| F2 | ... | ... |

## Numbers that will appear on screen
| Value | Meaning | Source / derivation | Real or illustrative |

## Real assets available
Photos, screenshots, device renders, logos, footage, brand colours, fonts (path each).

## Gaps (questions for the user)
1. ...
```

## Find the gaps
Ask about anything the film needs that the material doesn't settle:
- **Audience and purpose**: who, what they know, what they must do after.
- **The one takeaway** if the material has several.
- **Missing mechanism steps**: "the doc says the device calibrates daily; what triggers it, and what happens to readings meanwhile?"
- **Numbers**: real values or illustrative? Units, ranges, dates.
- **Assets**: "Do you have photos of the device installed? Screens of the app? The brand colours? Any phone video of the site, the work or the team, or a colleague who could record a short piece to camera?" Real assets change which styles are possible (documentary needs footage).
- **Sensitivities**: anything confidential, customer names allowed or not. **Security details** (secrets, key handling, hostnames, ports, known weaknesses or caveats such as "dev firmware still carries the master key"): ask; default = show the mechanism with clearly fake example values, leave out real hostnames and known weaknesses.
- **UI wording is a fact.** What the screen literally says ("Camera offline", "No recording for this time") goes in FACTS with its source; field staff will see those words.
- **HTML sources:** read the text (`python3 -c "import html,re,sys;print(re.sub('<[^>]+>',' ',open(sys.argv[1]).read()))" doc.html`), not the markup.
- **Samples and templates:** if the material is a sample (placeholder names, ₹0 prices), the film explains the structure and labels every value as sample; never present placeholders as a real customer or deal.
- **Procedures keep the source's order.** For steps, checklists and SOPs, write the steps in `FACTS.md` numbered exactly as the source orders them (with page refs) and keep that order in the script; condense steps, never reorder them. Safety "never" rules are facts too: list each one.
- **Outdated screens in the source:** if the document says a screenshot or UI is old, from an earlier version, or "may differ", redraw it simplified from the text (don't show the stale image as current) and label it "simplified, may differ from your screen".
- **Plan vs as-built**: if the material is a plan or proposal ("recommended", "we will", "phase 2"), check whether the code or newer docs show what was actually built; prefer the as-built fact, note both in `FACTS.md`, and ask when they conflict.
- **Length** if not given (default 60–90 s; one idea per 6–10 s of narration). Short requests (30–45 s) work the same way: 2.6 words/s gives ~80–115 words, 3–5 beats.

Ask in **one batch**, numbered, short, with your proposed default for each ("I'll use 60 s unless you want longer"). Never ask what the material already answers. If nobody can answer, proceed with defaults and list the assumptions in the storyboard.

## Derived numbers
If the film shows a calculation, compute it yourself in code from the cited rule and write the working into `FACTS.md` (e.g. sub-index = (75−61)/(90−61) × (200−101) + 101 = 148.8 → 149). Never round silently; say how it was rounded.
