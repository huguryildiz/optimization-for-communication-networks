# Ch. 1 deck

| Field | Value |
| --- | --- |
| Title | EE 512 · Ch. 1 · Introduction to Optimization |
| Slug | `48b8683d-cd0e-4e58-a89d-9db7a839e6d9` |
| URL | https://claude.ai/artifact/9yq7BryTndii5LawiqfRyz |
| Version | `1797359356-4ac1` |
| Slides | 67 |
| Type | Slides (`3e9dc3d6-8a10-4143-ac0b-5af4f2b03a61`), the type of the EE 304 Ch. 1–2 deck |
| Cover logo | `/_blob/0f6a4279eda7a68b5d5fb94d15f777e1` (add to the converted cover on every republish) |

Notes pages: CH1 1–25. Site module: M1.

Build: see `slides/README.md`, with chapter `1`, title `EE 512 · Ch. 1 · Introduction to Optimization`, prefix `c1`.

## Review

Two review rounds, each with a GPT model through Codex and a Gemini model through Antigravity, run read only on the slide sources, the notes and the site module.

- Round 1, GPT: 45 findings (12 ERROR, 33 MINOR). Fixed: all ERROR rows and most MINOR rows (wording of exact versus heuristic methods, the coding-error example now shows the coded row, the disk example proves optimality and states its range, flow conservation at intermediate nodes, job-shop operations versus waiting, candidate counts, defined terms). Not taken: a few style-only rewrites.
- Round 1, Gemini: 12 findings (1 ERROR, 11 MINOR). All fixed except one already covered by the GPT fixes.
- Round 2, GPT: 19 rows (3 ERROR). Fixed: machine index on the job-order variable, the corner statement in the chapter summary, the simplex optimality wording, and most MINOR rows. Not taken: a cycling remark on simplex (beyond Chapter 1), back-arrows from every check in the cycle figure, a common-error box on the nearly parallel example, and a solver definition.
- Round 2, Gemini: 3 MINOR rows (undefined "slack" and "binary", job-order index). All fixed.

Every number on the slides was recomputed with SciPy's HiGHS interface and checked against the teaching solver `build/src/41_lp.js`; PuLP is not installed on this machine.

The route table on the shipping-network solution slide lists each route and its flow in one cell, with no-break spaces, so a route never wraps inside its cell.

PDF: `slides/pdf/EE512_Ch1_Introduction_to_Optimization.pdf` is printed from the converted deck: `conv/preview.py` joins it, the cover logo's upload address is pointed at `src/tedu-logo.png`, and headless Chrome prints one 1920×1080 page per slide with zero margins and no gap between slides.

Illustrations: slides 5, 7, 16 and 17 carry flat illustrations made with an image model (no text, no real people, course palette). The JPEGs are in `img/`. In the source deck each one is a background picture with an `IMGSLOT name width height` line; the converter keeps only that line, and the publish step swaps it for an `<img>` that points at the uploaded copy (`img/blobs.json` maps names to upload addresses). The PDF step points the same addresses at the local JPEGs.
