# Ch. 6b deck: Network Flow Programming

| Item | Value |
| --- | --- |
| Artifact title | EE 512 · Ch. 6b · Network Flow Programming |
| Slug | dc209a59-d5d1-4af1-a3bf-707329156a48 |
| Version | 1797367587-32e8 |
| URL | https://claude.ai/artifact/UBa8ww4RG97y1DwX7uszkw |
| Slides | 89 |
| Cover logo asset | /_blob/8b4fe5496b6b24743841908077b8f059 |

The deck covers notes pages 56–90 of Chapter 6: network flows as linear programs, total unimodularity and network simplex, transportation, assignment, transshipment, and the 25-node grid solved as programs (shortest route, MTZ spanning tree, maximum flow, minimum cut). Every network and number is the one of site module M7.

## How the deck is made

The slide parts `part1.body.html` to `part6.body.html` are generated; do not edit them by hand.

- `data.py` holds the site data: the four-node flow example, the transportation, assignment and transshipment networks, the two grid weight sets, and the routes, tree and flow.
- `kit.py` holds the slide markup helpers, the table helper and the `Graph` SVG class, which fails when a drawing leaves its frame. `Graph.edge` keeps a link label clear of both node circles and of the arrowhead; on a link too short for that, the label sits beside the link. The table helper writes a blank cell as a no-break space. `Graph.svg(fit=True)` trims a drawing to its content; the small transshipment drawings use it and sit centred in their panel.
- `figs.py` draws the figures. Arcs that carry flow get a thin marker stroke (`kit.FLOWMARK`); `anim_ch6b.py` turns it into moving dots after conversion.
- `s1.py` writes the cover, the contents and Sections 1–2; `s2.py` Sections 3–4; `s3.py` Sections 5–6 and the chapter summary.
- `build_ch6b.py` writes the six parts: `cd slides/src/ch6b && python3 build_ch6b.py`.

Then build the deck as in `slides/README.md`.

## Checks

- `check_ch6b.py`, run from the repository root, compares the data with the site module, re-solves every optimum with HiGHS (SciPy `linprog` and `milp`: flow programs, transportation, assignment, transshipment, grid shortest route, MTZ tree and its LP relaxation, maximum flow, minimum cut and its relaxation) and with NetworkX where a graph algorithm exists, brute-forces total unimodularity of the small matrices, checks prices, reduced costs, enumerations, the Kruskal table and the cut capacities, and confirms that the slide text holds the expected numbers. It also runs `check_ch6b.js`, which re-solves the same models with the course solver `build/src/41_lp.js`. It prints `ALL PASSED` for the published version.

## Republishing

Convert with `conv/build_slides.py` (command in `slides/README.md`, prefix `c6b`), keep a copy of `svg/` for the PDF, run `python3 src/ch6b/anim_ch6b.py OUTDIR/svg` (it adds the flow animation to the drawings), run `python3 src/ch6b/post.py OUTDIR` (it swaps each illustration placeholder for its PNG), run `python3 src/ch6b/blank_cells.py OUTDIR/project/slides` (the converter writes an empty table cell as an empty paragraph, which the editor shows as "Text"; this puts a zero-width space in it), copy `svg/*.svg` to `project/ds/figs/assets/`, put the logo image above back on the converted cover (an absolutely placed `<img>` at left 1632 px, top 72 px, 160 × 160, first child of the cover section), and publish only the changed files in patch mode to the slug above. The converted deck has 378 files (index, stylesheet, 89 slides, 284 drawings, 3 illustrations). One publish call takes at most 256 files, so send the drawings in two calls: the first holds only drawings, the second the index, the stylesheet, every slide and the remaining drawings.

## Illustrations

Slides 4, 21 and 71 carry raster illustrations in `img/` (`network`, `whole`, `route`), drawn by an image model in the flat navy-and-red style of the other chapters. The slide source draws a white placeholder (`kit.illus`) labelled `ILLUS name|alt text`; `post.py` swaps it and copies the PNG into the asset folder. For the PDF, copy the PNGs into the preview folder's `project/ds/figs/assets/` as well.

## PDF

`slides/pdf/EE512_Ch6b_Network_Flow_Programming.pdf` is printed from the converted deck, not from `out/c6b.html`. Join it with `conv/preview.py DECKDIR OUTDIR`, point the cover logo at `src/tedu-logo.png`, put the drawings from before `anim_ch6b.py` in place so the print shows no dots, add `@page { size: 1920px 1080px; margin: 0 }`, remove the gap between sections and break the page after each one, then print with headless Chrome (`--print-to-pdf --no-pdf-header-footer --virtual-time-budget=20000`). The page count must equal the slide count (89).
