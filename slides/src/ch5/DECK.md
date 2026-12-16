# Ch. 5 deck: Integer, Binary and Mixed-Integer Programming

| Item | Value |
| --- | --- |
| Artifact title | EE 512 · Ch. 5 · Integer, Binary and Mixed-Integer Programming |
| Slug | `1df3a38d-6943-41de-9a98-45685d1dfa72` |
| Version | `1797379891-f0ed` |
| URL | https://claude.ai/artifact/4hWyVLHedMbRHxbhLKJEXj |
| Slides | 71 |
| Cover logo asset | `/_blob/92b70c2e5faa5c50f441c3716e7f78ee` (left 1632 px, top 72 px, 160 × 160) |

## Scope

The deck follows the pages of the notes. The extra worked examples were removed. `check_ch5.py` and `check_ch5.js` still verify some of the removed examples; those checks pass but no slide shows their numbers.

## How the deck is made

The slide parts `part1.body.html` to `part6.body.html` are generated; do not edit them by hand.

- `kit.py` holds the slide markup helpers (a copy of the Ch. 3 kit with this chapter's header; `m()` and `M()` escape `<` and `>` for KaTeX).
- `trees.py` draws the search trees as static SVG; `common.py` holds tables, region plots with integer points and the tree views of the assignment, Balas and Dakin runs.
- `data.py` holds every example's data and its search tree. The site examples keep the numbers of `build/src/86_scenes_m5.js`.
- `s12.py` writes the cover, the contents and Sections 1–2; `s34.py` Sections 3–4; `s5.py` Section 5; `s6.py` Section 6; `s7.py` Section 7 and the chapter summary.
- `build_ch5.py` writes the six parts: `cd src/ch5 && python3 build_ch5.py`.

Then build the deck as in `slides/README.md`.

## Checks

- `check_ch5.py` rebuilds every tree in `data.py` with its own implementation of the rule the slides teach (best-first assignment bound, Balas proposals and tests in depth-first order, Dakin with exact two-variable LPs in breadth-first and depth-first order), checks every optimum by full enumeration and by HiGHS (`scipy.optimize.milp`), checks each modeling device by cases, and looks up the key numbers in the built parts. It needs a Python with scipy.
- `check_ch5.js` re-solves the same integer models with the course solver `build/src/41_lp.js` (branch and bound, Balas, LP): run `node slides/src/ch5/check_ch5.js` from the repository root.

Both print `ALL PASSED` for the published version.

## Republishing

Convert with `conv/build_slides.py` (command in `slides/README.md`), copy `svg/*.svg` to `project/ds/figs/assets/`, then run `python3 src/ch5/post.py <output folder>` from `slides/`. It puts the logo image above back on the converted cover (top right, 160 px) and swaps each illustration placeholder for its PNG. Publish only the changed files in patch mode to the slug above. Slides 4, 38 and 44 carry raster illustrations in `img/` (`counts`, `search`, `switches`), drawn by an image model in the flat navy-and-red style of the other chapters. The slide source draws a white placeholder (`kit.illus`) labelled `ILLUS name|alt text`; `post.py` swaps it and copies the PNG into the asset folder. For the PDF, copy the PNGs into the preview folder's asset folder as well. Models are stated with one constraint per line (`kit.lp`).

Plain HTML tables lose their borders in conversion; `common.tbl` puts a block in the first header cell so that each table converts to a bordered grid.

## Republish note

The converted deck has 375 files (index, stylesheet, 89 slides, 281 drawings, 3 illustrations). One publish call takes at most 256 files, so send the drawings in two calls: the first holds only drawings, the second the index, the stylesheet, every slide and the remaining drawings. The cover slide carries the logo as an absolutely placed image; add it again after each conversion.

## PDF

`slides/pdf/EE512_Ch5_Integer_Binary_and_Mixed-Integer_Programming.pdf` is printed from the converted deck, not from `out/c5.html`. Join it with `conv/preview.py /tmp/deckc5 OUTDIR`, point the cover logo at a local copy of `src/tedu-logo.png`, add `<style>@page{size:1920px 1080px;margin:0} body{background:none} body>section{margin:0 !important;break-after:page}</style>` before `</head>`, then print with headless Chrome (`--no-pdf-header-footer --virtual-time-budget=20000 --print-to-pdf=...`). The page count must equal the slide count.
