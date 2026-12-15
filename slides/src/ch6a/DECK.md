# Ch. 6a deck: Graphs and Network Algorithms

| Item | Value |
| --- | --- |
| Artifact title | EE 512 · Ch. 6a · Graphs and Network Algorithms |
| Slug | b5e3f83a-7089-4882-81cc-2afc06889694 |
| Version | 1797348311-2fe4 |
| URL | https://claude.ai/artifact/PTiWYm4axrqjtCtVxEDCR9 |
| Slides | 99 |
| Cover logo asset | /_blob/b38b479833d7b67fd67258a0f006362e |

The deck covers notes pages 1–55 (graphs, shortest routes, minimum spanning trees, maximum flow, minimum cut) and uses the graphs and numbers of site module M6.

## How the deck is made

The slide parts `part1.body.html` to `part5.body.html` are generated; do not edit them by hand.

- `data.py` holds the site graphs (node positions, edges, arcs, augmenting-path lists).
- `algo.py` runs Dijkstra, Prim, Kruskal and Ford–Fulkerson step by step and returns every intermediate state.
- `kit.py` holds the slide markup helpers and the `Graph` SVG class, which fails when a drawing leaves its frame or a cut line passes within 6 px of an edge label, a node label or a node.
- `figs.py` draws the figures.
- `s12.py` writes the cover, the contents and Sections 1–2; `s345.py` writes Sections 3–5 and the chapter summary.
- `build_ch6a.py` writes the five parts: `cd src/ch6a && python3 build_ch6a.py`.

Then build the deck as in `slides/README.md`.

## Checks

- `site_dump.js` loads the site's network lab module and dumps its graphs and algorithm runs as JSON: `node slides/src/ch6a/site_dump.js` from the repository root.
- `check_ch6a.py`, run from the repository root, compares the data and every Dijkstra, Prim, Kruskal and Ford–Fulkerson step with the site run. It re-solves the answers with NetworkX and the flows and routes with HiGHS. It also checks the cut capacities, the uniqueness of the minimum tree and the city distances, recomputes the arithmetic of each label update, and confirms that the slide text holds the expected numbers. It prints `ALL PASSED` for the published version.

## Republishing

Convert with `conv/build_slides.py` (command in `slides/README.md`), copy `svg/*.svg` to `project/ds/figs/assets/`, put the logo image above back on the converted cover (top right, 160 px), and publish only the changed files in patch mode to the slug above.

## PDF

`slides/pdf/EE512_Ch6a_Graphs_and_Network_Algorithms.pdf` is printed from the converted deck, not from `out/c6a.html`. Join it with `conv/preview.py DECKDIR OUTDIR`, point the cover logo at `src/tedu-logo.png`, add `@page { size: 1920px 1080px; margin: 0 }`, remove the 40 px gap between sections and break the page after each one, then print with headless Chrome (`--print-to-pdf --no-pdf-header-footer --virtual-time-budget=20000`). The page count must equal the slide count.
