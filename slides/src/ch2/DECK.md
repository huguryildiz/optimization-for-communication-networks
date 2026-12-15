# Ch. 2 deck

| Field | Value |
| --- | --- |
| Title | EE 512 · Ch. 2 · Introduction to Linear Programming |
| Slug | `af3853b3-19e3-4e7a-9b68-f43db5eaf9cf` |
| URL | https://claude.ai/artifact/NdwawsTkb1L5Xxw3dTZe9k |
| Version | `1797373199-4bb2` |
| Slides | 52 |
| Type | Slides (`3e9dc3d6-8a10-4143-ac0b-5af4f2b03a61`), the type of the EE 304 Ch. 1–2 deck |
| Cover logo | `/_blob/0c40e0c920747faa323c078e9a37ccc5` (add to the converted cover on every republish) |

Notes pages: CH2 1–33. Site module: M2.

Source: `s1.py`, `s2.py`, `s3.py` (slide content) and `lib.py` (helpers, inline SVG figures); `gen.py` writes `part1–3.body.html`.

Drawings: `lib.py` holds the figure helpers; `vis.py` holds the small diagrams (boxes and arrows, bars, icons). Illustrations are raster pictures in `img/` (`s10`, `s15`, `s71`, `s79`), shown on slides 10, 13, 45 and 50. The converter drops `<img>`, so a slide marks the place with `illus(name, alt, width)` and `post.py` puts the cover logo back, swaps the converted placeholder for the PNG after the build and copies the PNGs into the asset folder. Publish each PNG with its slide, next to the SVG drawings.

After the build run `python3 slides/src/ch2/post.py /tmp/deckc2/art` (from the repository root). The cover drawing `1713abeb0eada869.svg` stays in the artifact: do not remove it.

Build: see `slides/README.md`, with chapter `2`, title `EE 512 · Ch. 2 · Introduction to Linear Programming`, prefix `c2`.

Checks: `node slides/src/ch2/check_ch2.js` (from the repository root) re-solves every LP on the slides with the course solver; `check_ch2_highs.py` repeats them with HiGHS through SciPy.

## Scope

The deck follows the pages of the notes. Worked examples and derivations that the notes do not contain were removed. The home exercise (p. 33) is set up but not solved; as written in the notes its data admit no feasible plan.

## Clean-text review

Slide numbers below refer to the earlier 86-slide deck.

A third check gave both reviewers the slide text taken straight from the slide sources, with every formula intact. The text used in the second round had lost `$$` and `<` in some formulas. Every slide was checked; every error row of this chapter holds.

- GPT: 11 rows. Fixed: a doubled phrase on slide 61, "only z* may move" on slide 54. Not taken: `\R` is the deck's red-highlight macro, not the real-number set; the code indentation on slide 72 was lost only in the review copy; the corner-point slides state the optimum-exists condition; the traffic-mix retelling of the notes' example is intended.
- Gemini: 1 row, the doubled phrase on slide 61. Fixed.
