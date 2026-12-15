# Lecture slides for a new course

- **Course:** EE 512 · Optimization for Communication Networks
- **Repo:** ~/Documents/GitHub/optimization-for-communication-networks
- **Notes:** source/lecture-notes/EE512-CH1 … CH6 (six PDFs, one per chapter)
- **Slide inventory:** source/slide-inventory/inventory_ch1-3.md, inventory_ch4-5.md, inventory_ch6.md (use them to check that nothing in the notes is missed)
- **Notion page:** <id, optional — skip the Notion step if empty>

## Task

Turn my lecture notes into one Claude Slides deck per chapter, plus an index deck that links them. The decks teach a student who sees the material for the first time. Many students read English as a second language. Copy the EE 304 decks exactly: same pipeline, look and slide kinds.

## Reference

`~/Documents/GitHub/probability-and-random-variables/slides/` (read only). Start with its `README.md`. The model chapter is `src/ch12/`. Create each new deck from the same artifact type as the EE 304 Ch. 1–2 deck (`1a76cac8-c74a-4b89-996e-1f151232aae6`).

## Steps

1. Copy the pipeline into `slides/`: scripts, `conv/`, CSS, logo, templates. Do not copy chapter files, `out/` or `pdf/`. Write its README for EE 512. Add `out/`, `src/c*.body.html` and `NOTE_ERRORS.md` to `.gitignore`. KaTeX is already in `build/src/`.
2. Read all sources and write `slides/CHAPTER_MAP.md`: title, pages in each source, sections, results stated without proof, prerequisites, and which site module (M1–M8 in `build/src/80_content_core.js`) covers the same material. Split a chapter that would pass about 130 slides. Show me the map and wait for my OK.
3. Run each chapter in its own session. In each one:
   1. Write the slides: cover, contents, section openers, every page of the sources, summaries. Split a page over several slides only when it does not fit on one. For LP, simplex and branch-and-bound examples, show every tableau or tree step that the notes show.
   2. Build it and check every contact sheet: overflow below y ≈ 950, overlapping boxes, KaTeX errors, raw LaTeX in plain-text captions (`x_1`, `\cmd`). Open each converted plot SVG on its own and check that no curve, feasible region or network edge leaves the frame. Stay under 512 files.
   3. Review, two rounds. Codex `gpt-6.3-astra` medium and Gemini `gemini-4-neon-medium` run in parallel, read only, and check every slide one by one, one row per slide:
      `codex exec -s read-only -m gpt-6.3-astra -c model_reasoning_effort=medium "$(cat review.md)" </dev/null`
      `agy --model gemini-4-neon-medium --mode plan -p "$(cat review.md)" </dev/null`
      Verify each finding yourself, fix what holds, rebuild.
   4. Run the final technical audit below on the whole deck. Every numerical answer (optimal point, objective value, tableau, B&B bound, flow value) is recomputed by a solver run (PuLP + HiGHS, or `build/src/41_lp.js`) and must match the slide. Re-audit any slide you add or change after it.
   5. Write `slides/src/chN/NOTE_ERRORS.md` in the EE 304 format and `slides/src/chN/DECK.md` (slug, version, URL, slide count). Publish.
   At most 3 parallel tracks in total, Codex and Gemini jobs included.
4. Publish the index deck. Print the PDFs into `slides/pdf/`. Merge the chapter error lists into `slides/NOTE_ERRORS.md`. If a Notion page is given, add the deck links to it.
5. Report in Turkish: link and slide count per deck, errors found in the sources, review findings fixed and rejected per reviewer.

## Rules

- Everything in the sources goes on the slides, in corrected form. Log each error in the chapter's `NOTE_ERRORS.md` (untracked) and in the report. The slide never shows or mentions the error.
- A worked example that also appears on the site keeps the same data and numbers as the site. If the notes and the site disagree, stop and tell me.
- Follow the source. Add no worked example, derivation, proof or topic that the notes do not contain; a result the notes state without proof stays without proof.
- Targets per chapter: at least 75 % of the content slides (all but cover, contents, section openers and summaries) have a direct counterpart on a notes page, and every notes page in the chapter's range has at least one slide. Measure both before publishing.
- Write every slide in your own words and redraw every figure. Copy no sentence, table or image from the sources.
- The Chinneck book (`source/book.pdf`) is linked, never copied: no figure, wording or story from it. No text from `source/` goes into the repo. The repo may be public.
- Exam questions, exam solutions and the exam plan never go on a slide.
- Titles follow `EE 512 · Ch. N · <Title>`. The footer is `EE 512 · Optimization for Communication Networks`. The logo goes on the cover only.
- No commit or push until I ask.
