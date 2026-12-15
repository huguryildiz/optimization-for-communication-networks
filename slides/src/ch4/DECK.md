# Ch. 4 deck: Solving General Linear Programs

| Item | Value |
| --- | --- |
| Artifact title | EE 512 · Ch. 4 · Solving General Linear Programs |
| Slug | faa3e39f-6168-444a-976e-03bb4616ba90 |
| Version | 1797359260-1c91 |
| URL | https://claude.ai/artifact/Xx7ChtVsSUWMxXA46YnMwm |
| Slides | 93 |
| Cover logo asset | /_blob/1e9b9e53cad3222e58fc9bb7ec9f9778 |

## How the deck is made

The slide parts `part1.body.html` to `part5.body.html` are generated; do not edit them by hand.

- `kit.py` holds the shared helpers: exact-fraction tableaux, the general tableau class `GT` (Phase I row −W, Big-M row 0 with symbolic M), pivots, slide markup and the plot class.
- `common.py` holds the section names, the models and the slide patterns (choose, result, pair, summary).
- `figs.py` draws the figures.
- `s1.py` writes the cover, the contents and Section 1; `s2.py` writes Sections 2–3; `s3.py` writes Sections 4–6 and the chapter summary.
- `build_ch4.py` writes the five parts: `cd src/ch4 && python3 build_ch4.py`.

Then build the deck as in `slides/README.md`.

## Checks

- `check_ch4.py` reads every tableau on the slides and rebuilds it from its basis with `verify/phasecheck.py` (exact fractions), checks each ratio column and pivot, compares the tableaux tagged with a site array against `build/src/85_scenes_m4.js`, and re-solves every stated optimum, price, range and numeric-M case with HiGHS (through scipy). It needs a Python with scipy for the HiGHS part.
- `check_ch4.js` re-solves the same models with the course solver `build/src/41_lp.js`: run `node slides/src/ch4/check_ch4.js` from the repository root.

Both print `ALL PASSED` for the published version.

## Republishing

Convert with `conv/build_slides.py` (command in `slides/README.md`), copy `svg/*.svg` to `project/ds/figs/assets/`, put the logo image above back on the converted cover (top right, 160 px), and publish only the changed files in patch mode to the slug above. Remove SVG files that the new conversion no longer uses.

Two slides, 49 and 76, hold tableaux of more than 200 elements after conversion, above the Slides limit. After each conversion, replace every one-cell `<div style="display:flex;…"><p style="…">text</p></div>` on those slides by one `<p style="margin:0;…">` that carries both styles; the slides look the same and drop to about 140 elements. Do not publish the converted `deck.json` when the live one has changed in the editor.

## PDF

`slides/pdf/EE512_Ch4_Solving_General_Linear_Programs.pdf` is printed from the converted deck, not from `out/c4.html`. Join it with `python3 conv/preview.py /tmp/deckc4 /tmp/deckc4prev`. In a copy of its `index.html`, point the cover logo at a local copy of `src/tedu-logo.png`, and add `<style>@page{size:1920px 1080px;margin:0} body{background:none} body>section{margin:0 !important;break-after:page}</style>` before `</head>`. Print it with headless Chrome (`--no-pdf-header-footer --virtual-time-budget=20000 --print-to-pdf=...`). The page count must equal the slide count (93).

## Figures

`kit.Plot` draws every LP figure. Tick labels sit 36 px below the x-axis and 22 px left of the y-axis, so a point marker on an axis never covers a tick. Sub- and superscripts in figure labels move with `dy` and return to the baseline, because the converted SVG does not keep `baseline-shift`. Each point label in `figs.py` is placed on the side of its point that no constraint line crosses. A figure inside an example panel is drawn at 540 px wide (`free`: 230 px high; `red_path`: 280 px), with y ticks every 2 units on the free-variable figure.

A short formula that must stay on one line, such as `2 + 3 = 5`, uses non-breaking spaces in the source; the converter keeps them.

## Clean-text review

A third check gave both reviewers the slide text taken straight from the slide sources, with every formula intact. The text used in the second round had lost `$$` and `<` in some formulas. Every slide was checked.

- GPT: 25 rows. Fixed: slide 63 (an optimum, not feasibility, makes both methods agree; W > 0 means infeasible), slide 89 (dense columns; dual simplex after a new row: the two halves of the p. 21 error row), slide 9 (an equality with right-hand side 0 keeps the origin: the p. 4 row), slide 21 (artificials at 0 give a true solution), slides 5, 16, 44, 65, 85, 90, and the aside of slide 77. Not taken: the artificial-per-row rule is the method as taught; the reduced-cost sign follows the deck's own maximization tableau; points of wording with no effect on the result.
- Gemini: 4 rows (W before its definition on slide 16, crash basis before its definition on slide 65, c_B and x_B on slide 85, the doubled phrase in Ch. 2). All fixed.
