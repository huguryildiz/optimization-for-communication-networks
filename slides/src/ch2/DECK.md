# Ch. 2 deck

| Field | Value |
| --- | --- |
| Title | EE 512 · Ch. 2 · Introduction to Linear Programming |
| Slug | `af3853b3-19e3-4e7a-9b68-f43db5eaf9cf` |
| URL | https://claude.ai/artifact/NdwawsTkb1L5Xxw3dTZe9k |
| Version | `1797293263-b5a4` |
| Slides | 86 |
| Type | Slides (`3e9dc3d6-8a10-4143-ac0b-5af4f2b03a61`), the type of the EE 304 Ch. 1–2 deck |
| Cover logo | `/_blob/0c40e0c920747faa323c078e9a37ccc5` (add to the converted cover on every republish) |

Notes pages: CH2 1–33. Site module: M2.

Source: `s1.py`, `s2.py`, `s3.py` (slide content) and `lib.py` (helpers, inline SVG figures); `gen.py` writes `part1–3.body.html`.

Build: see `slides/README.md`, with chapter `2`, title `EE 512 · Ch. 2 · Introduction to Linear Programming`, prefix `c2`.

Checks: `node slides/src/ch2/check_ch2.js` (from the repository root) re-solves every LP on the slides with the course solver; `check_ch2_highs.py` repeats them with HiGHS through SciPy.
