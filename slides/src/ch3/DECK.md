# Ch. 3 deck: The Simplex Method

| Item | Value |
| --- | --- |
| Artifact title | EE 512 · Ch. 3 · The Simplex Method |
| Slug | 6bd53267-dc44-4ffb-b82f-d8e15922c1d9 |
| Version | 1797373475-b20d |
| URL | https://claude.ai/artifact/EKJrsB6PxFLyGm5piKyZhA |
| Slides | 70 |
| Cover logo asset | /_blob/c3c7d90b2288d039a39d17272df42948 |

## Scope

The deck follows the pages of the notes. The extra worked examples were removed. Slide 25 lists every basic solution of the traffic mix, where the notes (p. 12) list three.

## How the deck is made

The slide parts `part1.body.html` to `part5.body.html` are generated; do not edit them by hand.

- `kit.py` holds the shared helpers: exact-fraction tableaux, pivots, slide markup and the plot class.
- `figs.py` draws the figures.
- `s14.py` writes the cover, the contents and Sections 1–4; `s57.py` writes Sections 5–7 and the chapter summary.
- `build_ch3.py` writes the five parts: `cd src/ch3 && python3 build_ch3.py`.

Then build the deck as in `slides/README.md`.

## Checks

- `check_ch3.py` reads every tableau on the slides and recomputes it from the model (exact fractions), checks each ratio column and pivot, re-solves the stated optima with HiGHS (through scipy) and checks the corner and basis counts. It needs a Python with scipy for the HiGHS part.
- `check_ch3.js` re-solves the same models with the course solver `build/src/41_lp.js`: run `node slides/src/ch3/check_ch3.js` from the repository root.

Both print `ALL PASSED` for the published version.

## Republishing

Convert with `conv/build_slides.py` (command in `slides/README.md`), copy `svg/*.svg` to `project/ds/figs/assets/`, run `python3 src/ch3/post.py <output folder>` (it puts the cover logo back and places the illustration), and publish only the changed files in patch mode to the slug above.

## PDF

`slides/pdf/EE512_Ch3_The_Simplex_Method.pdf` is printed from the converted deck, not from `out/c3.html`. Join it with `conv/preview.py DECKDIR OUTDIR`, point the cover logo at `src/tedu-logo.png`, add `@page { size: 1920px 1080px; margin: 0 }`, remove the 40 px gap between sections and break the page after each one, then print with headless Chrome (`--print-to-pdf --no-pdf-header-footer`). The page count must equal the slide count.

## Figure labels

Every figure label sits off the lines, markers and tick labels: point labels on the x axis go above it, line labels sit beside the line, and subscripts use an explicit `dy` shift rather than `baseline-shift`, so they stay attached in every renderer. To check, collect the deck's figure SVGs on one page and compare the rendered boxes (`getBBox`) of each text with the other texts, the non-grid lines and the markers.

## Inline math

`build_ch3.py` passes every part through `mathify.py`. It finds the math written in Unicode in the slide text (`x₁ + x₂ ≤ 4`, `z* = 50`, `(2, 2)`, `<i>n</i>`) and wraps it in a KaTeX span. Plain numbers, the speaker notes, the figures and the existing KaTeX blocks are left as they are. In the converted deck the paragraph stays editable, so the converter writes inline math back as Unicode math letters (𝑥₁); a line it cannot write that way becomes a drawing.

## Illustration

Slide 4 carries one raster illustration, `img/simplex.png`. The slide source draws a white placeholder with the label `ILLUS simplex|<alt text>`. After conversion, run `python3 src/ch3/post.py <output folder>` from `slides/`: it replaces the placeholder image with the PNG and copies the PNG into the asset folder. For the PDF, copy the PNG into the preview folder's `project/ds/figs/assets/` as well.
