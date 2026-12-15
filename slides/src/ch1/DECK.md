# Ch. 1 deck

| Field | Value |
| --- | --- |
| Title | EE 512 · Ch. 1 · Introduction to Optimization |
| Slug | `48b8683d-cd0e-4e58-a89d-9db7a839e6d9` |
| URL | https://claude.ai/artifact/9yq7BryTndii5LawiqfRyz |
| Version | `1797372805-5580` |
| Slides | 37 |
| Type | Slides (`3e9dc3d6-8a10-4143-ac0b-5af4f2b03a61`), the type of the EE 304 Ch. 1–2 deck |
| Cover logo | `/_blob/0f6a4279eda7a68b5d5fb94d15f777e1` (add to the converted cover on every republish) |

Notes pages: CH1 1–25. Site module: M1.

Build: see `slides/README.md`, with chapter `1`, title `EE 512 · Ch. 1 · Introduction to Optimization`, prefix `c1`.

Every number on the slides was recomputed with SciPy's HiGHS interface and checked against the teaching solver `build/src/41_lp.js`; PuLP is not installed on this machine.

PDF: `slides/pdf/EE512_Ch1_Introduction_to_Optimization.pdf` is printed from the converted deck: `conv/preview.py` joins it, the cover logo's upload address is pointed at `src/tedu-logo.png`, and headless Chrome prints one 1920×1080 page per slide with zero margins and no gap between slides.

Illustrations: slides 5, 7, 12 and 13 carry flat illustrations made with an image model (no text, no real people, course palette). The JPEGs are in `img/`. In the source deck each one is a background picture with an `IMGSLOT name width height` line; the converter keeps only that line, and the publish step swaps it for an `<img>` that points at the uploaded copy (`img/blobs.json` maps names to upload addresses). The PDF step points the same addresses at the local JPEGs.

## Scope

The deck follows the pages of the notes. Worked examples that the notes do not contain were removed. Slide 28 restates the production model of p. 19 with the site's satellite-bandwidth data and writes the linear program only.
