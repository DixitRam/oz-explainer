# Building a film with several agents at the same time

Splitting the writing pays off on long films only. Measured on one 90 s film, same topic: alone 8 min; lead + 2 builders 11 min and about twice the tokens, because briefing, reading and joining cost more than the split saved. What makes it slower: agents that wait for each other, or a lead that waits for them.

## When
| Film | Builders besides you |
|---|---|
| up to 2 min | none, unless the user asks for it |
| 2–5 min | 2–3 |
| longer | 4, never more (each runs its own Chrome); give each about 2 min of film, then the next stretch |

Only when the Agent tool exists. TSVG films only: a HyperFrames film shares one render, build it alone.

**Material:** three or more long documents → one reader agent per document, all started in one message, each returning facts with page numbers for `FACTS.md`. For one or two documents, read them yourself.

## Order
1. **You alone:** facts, script, storyboard. These need one head. In the SHOTS table add a `Part` column and write each **hand-off across parts** exactly: which object, its position, size and colour at that moment. Prefer a part border where the picture changes anyway.
2. Start the voice step in the background.
3. **Write `look.py`** (short, 60–120 lines): `TITLE`, palette, text sizes, grid positions (title line, label rule, main object's place), the drawings used by more than one part, helper functions such as `card()`. `LOGO_UNTIL`, `DARK`, `ASSETS`, `XML_DEFS` are optional (see `gen_parts.py`).
   Test it on one or two frames before anyone builds on it: a flaw here is copied into every part.
   Copy the assembler: `sed "s#@@SKILL@@#<skill>#" <skill>/scripts/gen_parts.py > gen.py`
4. **Start all builders in one message, in the background**, as soon as `look.py` is written and the voice files exist. Then **write your own part at once** (the opening and the end, which set the tone). Don't wait and don't poll.
5. Builders finish: run `bash <skill>/scripts/tsvg_build.sh <name>` for the whole film. Look at the contact sheet for one thing above all: does it read as **one** film (same sizes, same places, clean hand-offs)? Open the frames at the part borders (`tsvg_build.sh <name> 21.8,22.4,…`) and the complex frames you haven't seen. Fix across all parts yourself in one edit; don't send work back.
6. A builder that isn't done when you are: finish your own work first, then use its part as it stands in `parts/`. If it returned nothing usable, write that part yourself.

## The brief for a builder (fill in, keep it this short)
```
Build part <b> of a film: scenes <s4, s5, s6>. Other agents build the other parts at the same time.
Project: <path>. Skill: <path>.
Read, in one message: SPEC.md, look.py, assets/vo/script.tsv, assets/vo/starts.tsv, FACTS.md; from the skill
  references/build-tsvg.md, components.md, composition.md, styles/<style>.md, and the header of scripts/gen_parts.py.
Write only parts/<b>.py: SCENES and build(P). Use look.py for every colour, size and shared drawing. Need something
  that isn't there? Define it in your own file; never edit look.py, gen.py or another part.
Start of your part: <object, position, size, colour>. End of your part: <the same>.
Time from P.cue("word"). In a scene's XML, T starts at 0 with the scene; in the GSAP lines, times are video seconds.
  Ids start with the scene id.
Check with: PART=<b> bash <skill>/scripts/tsvg_build.sh <b>. Look at its contact sheet and complex frames, fix once
  or twice, stop. Don't start other agents.
Return in 5 lines: what each scene shows, anything you changed from the SPEC, what is still weak.
```
