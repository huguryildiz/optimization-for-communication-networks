# Ch. 4 deck: Solving General Linear Programs

| Item | Value |
| --- | --- |
| Artifact title | EE 512 · Ch. 4 · Solving General Linear Programs |
| Slug | faa3e39f-6168-444a-976e-03bb4616ba90 |
| Version | 1797292836-c4dd |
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

## PDF

`slides/pdf/EE512_Ch4_Solving_General_Linear_Programs.pdf` is printed from the converted deck, not from `out/c4.html`. Join it with `python3 conv/preview.py /tmp/deckc4 /tmp/deckc4prev`. In a copy of its `index.html`, point the cover logo at a local copy of `src/tedu-logo.png`, and add `<style>@page{size:1920px 1080px;margin:0} body{background:none} body>section{margin:0 !important;break-after:page}</style>` before `</head>`. Print it with headless Chrome (`--no-pdf-header-footer --virtual-time-budget=20000 --print-to-pdf=...`). The page count must equal the slide count (93).

A short formula that must stay on one line, such as `2 + 3 = 5`, uses non-breaking spaces in the source; the converter keeps them.
