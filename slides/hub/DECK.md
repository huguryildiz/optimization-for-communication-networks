# Index deck (Ch. 0)

| Item | Value |
| --- | --- |
| Artifact title | EE 512 · Ch. 0 · Lecture Slides |
| Slug | `5c7ff4d5-4fa5-45fa-9a1c-ddafc9b9c437` |
| Version | `1797291115-1376` |
| URL | https://claude.ai/artifact/CRVXbCgUNQRJY4dBRaChrv |
| Slides | 1 |
| Type | Slides (`3e9dc3d6-8a10-4143-ac0b-5af4f2b03a61`), the type of the chapter decks |
| Cover logo asset | `/_blob/9f12a9da723354bd09ab37ad1e21142a` (left 1632 px, top 72 px, 160 × 160) |

The deck is one slide: the course title and one row per chapter deck, each row linking to that deck's URL in its `src/chN/DECK.md`.

## How the deck is made

The files in `project/` are written by hand, not converted: `deck.json`, `deck.css` and `slides/cover.html`. The cover names the logo by its asset URL above. To add a chapter, add a row to the `.toc` block of `cover.html`; eight rows fill the space above the footer band at the current type size (34 px).

## Republishing

Publish the changed files in patch mode to the slug above. The PDF `pdf/EE512_Ch0_Lecture_Slides.pdf` is printed from a local page that joins `deck.css` and `cover.html`, with the logo taken from `src/tedu-logo.png`.
