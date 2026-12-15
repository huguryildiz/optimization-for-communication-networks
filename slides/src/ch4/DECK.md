# Ch. 4 deck: Solving General Linear Programs

| Item | Value |
| --- | --- |
| Artifact title | EE 512 · Ch. 4 · Solving General Linear Programs |
| Slug | faa3e39f-6168-444a-976e-03bb4616ba90 |
| Version | 1797375248-c42e |
| URL | https://claude.ai/artifact/Xx7ChtVsSUWMxXA46YnMwm |
| Slides | 50 |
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

- `check_ch4.py` reads every tableau on the slides and rebuilds it from its basis with `verify/phasecheck.py` (exact fractions), checks each ratio column and pivot, compares the tableaux tagged with a site array against `build/src/85_scenes_m4.js`, and re-solves every stated optimum with HiGHS (through scipy). It needs a Python with scipy for the HiGHS part.
- `check_ch4.js` re-solves the same models with the course solver `build/src/41_lp.js`: run `node slides/src/ch4/check_ch4.js` from the repository root.

Both print `ALL PASSED` for the published version.

## Republishing

Convert with `conv/build_slides.py` (command in `slides/README.md`) and copy `svg/*.svg` to `project/ds/figs/assets/`. Then run `python3 src/ch4/post.py <output folder>` from `slides/`. It puts the logo image above back on the converted cover (top right, 160 px), merges one-cell `<div style="display:flex;…"><p style="…">text</p></div>` pairs into one `<p style="margin:0;…">` on any slide over 200 elements (no slide of the current deck reaches that), and swaps each illustration placeholder for its PNG.

Publish only the changed files in patch mode to the slug above, and remove SVG files that no slide references any more. When the live `deck.json` has changed in the editor, keep it and replace only its `order` and `sections`. When the slide count changes, every later slide id shifts by one: before publishing, compare each live slide with its new counterpart after masking the asset names, the section id and the page counter, so that no edit made in the page is lost.

## Illustrations and code

Slides 5, 30 and 45 carry raster illustrations in `img/` (`start`, `infeasible`, `practice`), drawn by an image model in the flat navy-and-red style of the other chapters. The slide source draws a white placeholder (`kit.illus`) labelled `ILLUS name|alt text`; `post.py` swaps it and copies the PNG into the asset folder. For the PDF, copy the PNGs into the preview folder's asset folder as well. The PuLP program on slide 48 is drawn as a monospace image (`codesvg` in `s3.py`), because the converter joins the lines of a `<pre>` block.

## Constraints

Every model is stated with one constraint per line: `kit.lp(obj, rows, size, sense)` writes a KaTeX `aligned` block, left-aligned, with tightened row spacing; `lp(None, rows)` writes rows alone. An example panel takes it as its statement; `panel(..., side=True)` puts the model and the questions side by side where a figure also has to fit. Short derivations, checks and the pairs in the IIS test stay on one line.

## PDF

`slides/pdf/EE512_Ch4_Solving_General_Linear_Programs.pdf` is printed from the converted deck, not from `out/c4.html`. Join it with `python3 conv/preview.py /tmp/deckc4 /tmp/deckc4prev`. In a copy of its `index.html`, point the cover logo at a local copy of `src/tedu-logo.png`, and add `<style>@page{size:1920px 1080px;margin:0} body{background:none} body>section{margin:0 !important;break-after:page}</style>` before `</head>`. Print it with headless Chrome (`--no-pdf-header-footer --virtual-time-budget=20000 --print-to-pdf=...`). The page count must equal the slide count (50).

## Figures

`kit.Plot` draws every LP figure. Tick labels sit 36 px below the x-axis and 22 px left of the y-axis, so a point marker on an axis never covers a tick. Sub- and superscripts in figure labels move with `dy` and return to the baseline, because the converted SVG does not keep `baseline-shift`. Each point label in `figs.py` is placed on the side of its point that no constraint line crosses.

A short formula that must stay on one line, such as `2 + 3 = 5`, uses non-breaking spaces in the source; the converter keeps them.

## Scope

The deck follows the pages of the notes: added worked examples, extra examples and numeric walks were removed. Slide 30 states the result of page 13 without a proof, as the notes do. A few kept slides still go past their page, within the 25 % the content target allows: the three conflicting rows and the pairwise IIS test on slides 31–32, the proper-form tableau on slide 40 and the PuLP program on slide 48. Slide 4 lists unrestricted variables because page 2 does; no later slide converts one, since the notes do not.
