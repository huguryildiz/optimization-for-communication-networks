# Ch. 4 practice deck

The lecture deck for Ch. 4 follows the notes only. The worked examples and step-by-step solutions that were cut from it live here, as a separate deck for self-study.

| Item | Value |
| --- | --- |
| Artifact title | EE 512 · Ch. 4 · Practice |
| Slug | 066a0598-9290-4a76-bd88-180905ed544c |
| Version | 1797376589-c994 |
| URL | https://claude.ai/artifact/1nwSk5mEopSjjZpafT2EUK |
| Slides | 57 |
| Sharing | private to the owner |

## What it holds

The slides are taken unchanged from the 94-slide Ch. 4 deck before pruning (source at commit `f20ff1f`). Old slide numbers, by section:

| Section | Old slides |
| --- | --- |
| Conversions | 8, 14–19 |
| Phase I and Phase II | 35–44 |
| Infeasibility | 47–51, 54 |
| Big-M tableaux | 57–65 |
| The combined example solved | 69–79 |
| Sensitivity | 83–88 |

Slides 57, 69, 70 and 83 also appear in the lecture deck; they are repeated here so each worked example starts from its setup. A cover, a contents slide and six section openers frame the deck.

## How the deck is made

`build_ch4p.py` builds the full old slide list from `s1.py`, `s2.py` and `s3.py` and keeps the slides above. The rest follows the lecture deck (`../ch4/DECK.md`): assemble `out/c4p.html`, convert with prefix `c4p`, then run `post.py`, which places the raster illustration and copies the cover logo into the deck assets.

## Checks

`python3 check_ch4.py` (HiGHS) and `node check_ch4.js` (the course solver) both pass on this source.

## PDF

`python3 pdf.py /tmp/deckc4p ../../pdf/EE512_Ch4_Practice.pdf` prints 57 pages. The logo and the illustration are deck assets, so no upload address needs mapping.
