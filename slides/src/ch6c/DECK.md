# Ch. 6c deck: Optimization in Wireless Networks

| Item | Value |
| --- | --- |
| Artifact title | EE 512 · Ch. 6c · Optimization in Wireless Networks |
| Slug | `25f40f18-eaa4-4766-bb82-9927ac460377` |
| Version | `1797374719-8b8c` |
| URL | https://claude.ai/artifact/5gps7reQGMpktE8Ap9mAy4 |
| Slides | 44 |
| Cover logo asset | `/_blob/706c82589e381610fef8ab11720788d4` (left 1632 px, top 72 px, 160 × 160) |

## Scope

The deck follows the pages of the notes. Extra examples and material the notes do not have were removed: the fractional optimum on the three-node spoke, the model size, the worked energy examples of Section 2, the minimum-cost flow form, the list of tied routings, the lifetime-equals-battery-over-min-max result, the bandwidth-and-budget analysis, the side-by-side comparison of the five objectives, the spoke examples, and the solved models for fairness, energy–delay, QoS, multi-sink and robust routing. Notes p. 109 is covered by one table. `check_ch6c.py` still verifies some of the removed results; those checks pass but no slide shows their numbers.

## How the deck is made

The slide parts `part1.body.html` to `part4.body.html` are generated; do not edit them by hand.

- `kit.py` holds the slide markup helpers (a copy of the Ch. 6a kit with this chapter's header).
- `data.py` builds the 19-node network of site module M8 from its definition: node positions, the 60 arcs within range 1.5, distances, send energies and the three bandwidth tables decoded from the site strings.
- `site_dump.js` loads `build/src/77_labs_m8.js` and dumps its routings, optima, tables and the spoke laboratory to `site.json`: run `node slides/src/ch6c/site_dump.js > slides/src/ch6c/site.json` from the repository root.
- `solve.py` solves the five routing models (total energy, min-max, lifetime, throughput, hop count) and the extension examples with SciPy HiGHS, computes the ranges over each optimal face, checks every value against `site.json`, and writes `results.json`. Every number on a slide comes from `results.json` or from `data.py`.
- `figs.py` draws the network, the bar charts and the spoke as static SVG and asserts that every drawing stays inside its frame.
- Edge labels on straight arcs are placed by `kit.Graph` when the drawing is finished: on the arc if the label fits between the circle and the arrowhead, otherwise beside it, at the first spot clear of nodes, arrowheads, other lines and other labels. `side` picks the preferred side of an arc and `lat` fixes a label by hand (used on the route 14, 8, 2, 1). Subscripts in the bar charts are shifted with `dy`, not `baseline-shift`.
- `s12.py` writes the cover, the contents and Sections 1–2; `s3.py` Section 3 (the five objectives and their comparison); `s4.py` Section 4 and the chapter summary.
- `build_ch6c.py` writes the four parts: `cd slides/src/ch6c && python3 build_ch6c.py` (with a Python that has scipy).

Then build the deck as in `slides/README.md`.

## Checks

- `solve.py` prints `ALL PASSED 0` when every optimum, routing and spoke case matches the site.
- `check_ch6c.py` re-solves the models with `verify/wirelesscheck.py`, checks each hand derivation on the slides (bounds, linearizations, the throughput bound, the QoS rate 3/7) and looks up the key numbers in the built parts. Run it from the repository root; it prints `ALL PASSED`.

Both pass for the published version.

## Republishing

Convert with `conv/build_slides.py` (command in `slides/README.md`), copy `svg/*.svg` to `project/ds/figs/assets/`, then run `python3 src/ch6c/post.py <output folder>` from `slides/`: it puts the logo image above back on the converted cover (top right, 160 px) and swaps each illustration placeholder for its PNG. Publish only the changed files in patch mode to the slug above. Tables use the class `tbl`, which puts a block in the first header cell so that each table converts to a bordered grid.

## Illustrations

Slides 6 and 23 carry raster illustrations in `img/` (`budget`, `hotspot`; `mobile` is no longer used), drawn by an image model in the flat navy-and-red style of the other chapters. The slide source draws a white placeholder (`kit.illus`) labelled `ILLUS name|alt text`; `post.py` swaps it and copies the PNG into the asset folder. For the PDF, copy the PNGs into the preview folder's `project/ds/figs/assets/` as well.

## Republish note

The converted deck has 124 files (deck record, stylesheet, 44 slides, drawings and 2 illustrations), so one publish call (at most 256 files) holds it all. The cover slide carries the logo as an absolutely placed image; add it again after each conversion.

## PDF

`slides/pdf/EE512_Ch6c_Optimization_in_Wireless_Networks.pdf` is printed from the converted deck, not from `out/c6c.html`. Join it with `conv/preview.py DECKDIR OUTDIR`, point the cover logo at `src/tedu-logo.png`, add `@page { size: 1920px 1080px; margin: 0 }`, remove the gap between sections and break the page after each one, then print with headless Chrome (`--print-to-pdf --no-pdf-header-footer --virtual-time-budget=20000`). The page count must equal the slide count.

## Flow animation

The routing figures on slides 13, 14, 22, 26, 31, 35 and 37 move: thin white dashes run along each flow arc from tail to head. The converter turns every drawing into a static SVG, so the animation is added after conversion. For each of these slides, run `anim_flow.py` on the drawing in the flow colour, put the new file in `project/ds/figs/assets/` and point the slide's `<img src>` at the new name. The animation stops for readers who ask for reduced motion. The PDF stays static.
