# Ch. 6a deck: Graphs and Network Algorithms

| Item | Value |
| --- | --- |
| Artifact title | EE 512 · Ch. 6a · Graphs and Network Algorithms |
| Slug | b5e3f83a-7089-4882-81cc-2afc06889694 |
| Version | 1797374032-6b16 |
| URL | https://claude.ai/artifact/PTiWYm4axrqjtCtVxEDCR9 |
| Slides | 91 |
| Cover logo asset | /_blob/b38b479833d7b67fd67258a0f006362e |

The deck covers notes pages 1–55 (graphs, shortest routes, minimum spanning trees, maximum flow, minimum cut) and uses the graphs and numbers of site module M6.

## Scope

The deck follows the pages of the notes. The extra worked examples were removed.

## How the deck is made

The slide parts `part1.body.html` to `part5.body.html` are generated; do not edit them by hand.

- `data.py` holds the site graphs (node positions, edges, arcs, augmenting-path lists).
- `algo.py` runs Dijkstra, Prim, Kruskal and Ford–Fulkerson step by step and returns every intermediate state.
- `kit.py` holds the slide markup helpers and the `Graph` SVG class, which fails when a drawing leaves its frame or a cut line passes within 6 px of an edge label, a node label or a node.
- `figs.py` draws the figures.
- `osm_ankara.json` holds the main roads (motorway and trunk) and the Mogan and Eymir lakes from OpenStreetMap, drawn faintly behind the city tree on slides 13 and 14. `osm.py RAW.json` makes it from an Overpass answer to the query stored in the file. The site coordinates of the nine sites stay as they are; they agree with OpenStreetMap place points to within about 1–2 km. The figure credits © OpenStreetMap contributors (ODbL).
- `s12.py` writes the cover, the contents and Sections 1–2; `s345.py` writes Sections 3–5 and the chapter summary.
- `build_ch6a.py` writes the five parts: `cd src/ch6a && python3 build_ch6a.py`.

Then build the deck as in `slides/README.md`.

## Checks

- `site_dump.js` loads the site's network lab module and dumps its graphs and algorithm runs as JSON: `node slides/src/ch6a/site_dump.js` from the repository root.
- `check_ch6a.py`, run from the repository root, compares the data and every Dijkstra, Prim, Kruskal and Ford–Fulkerson step with the site run. It re-solves the answers with NetworkX and the flows and routes with HiGHS. It also checks the cut capacities, the uniqueness of the minimum tree and the city distances, recomputes the arithmetic of each label update, and confirms that the slide text holds the expected numbers. It prints `ALL PASSED` for the published version.

## Republishing

Convert with `conv/build_slides.py` (command in `slides/README.md`) and copy `svg/*.svg` to `project/ds/figs/assets/`. Then run `python3 src/ch6a/post.py <output folder>` from `slides/`: it puts the logo image above back on the converted cover (top right, 160 px) and swaps each illustration placeholder for its PNG. Publish only the changed files in patch mode to the slug above, and remove asset files that no slide references any more.

## Illustrations

Slides 6, 21, 43 and 65 carry raster illustrations in `img/` (`systems`, `routes`, `cabling`, `flow`), drawn by an image model in the flat navy-and-red style of the other chapters. The slide source draws a white placeholder (`kit.illus`) labelled `ILLUS name|alt text`; `post.py` swaps it and copies the PNG into the asset folder. For the PDF, copy the PNGs into the preview folder's `project/ds/figs/assets/` as well.

## PDF

`slides/pdf/EE512_Ch6a_Graphs_and_Network_Algorithms.pdf` is printed from the converted deck, not from `out/c6a.html`. Join it with `conv/preview.py DECKDIR OUTDIR`, point the cover logo at `src/tedu-logo.png`, add `@page { size: 1920px 1080px; margin: 0 }`, remove the 40 px gap between sections and break the page after each one, then print with headless Chrome (`--print-to-pdf --no-pdf-header-footer --virtual-time-budget=20000`). The page count must equal the slide count.
