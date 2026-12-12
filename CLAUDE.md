# Optimization for Communication Networks — operating instructions

This file is authoritative for routine work. `AGENTS.md` links to it so Codex and Claude share one
root contract. This file, `DESIGN.md`, `PRODUCT.md`, and selected `.claude/` instruction files are
tracked. Working plans, reports, source material, and other local records remain outside git and must
be backed up with the working copy.

## Communication and authority

- Be exact about what was verified. Do not invent source content, references, results, or gate
  outcomes.
- The build pipeline, content schema, and sections of `DESIGN.md` marked LOCKED are locked. If a
  requested change needs one of them to change, report the issue before modifying it.
- Use `TODO.md` for current work and release state. `PLAN.md` holds the course plan and is the
  authority on scope. Both are local and untracked.
- Read `DESIGN.md` before editing a scene, figure, or style; read `PRODUCT.md` before design work.
- When a design question is not settled by `DESIGN.md` or `.claude/rules/`, take the answer from the
  sibling repositories `~/Documents/GitHub/digital-communications` and
  `~/Documents/GitHub/signals-and-systems` (their `DESIGN.md`, source and built output) rather than
  inventing one. Read them only; never edit those repositories from here, except for a shared-engine
  fix (see "Repository and working loop").

## Facts

- The artifact is `dist/Optimization_for_Communication_Networks.html`, built by `node build/build.js`
  from `build/src/*`.
- Nine modules, M0–M8, as declared in `build/src/80_content_core.js` (`CONTENT.MODULES`); addresses,
  sections and book anchors are declared once in `build/src/89_sections.js`.
- This is a graduate (MS) course in English. Many students read English as a second language.
- Module 2 is the design reference. A design question is answered from Module 2, `DESIGN.md` and
  `.claude/rules/`, and only then from the sibling courses. `TODO.md` carries the state of each module.
- The reference book is Chinneck, *Practical Optimization: A Gentle Introduction*
  (optimization101.org). It is linked, never copied: its reuse licence is not confirmed, so no figure,
  wording or story is taken from it. A slide example that comes from the book keeps its data and
  numbers on the site, told in the course's own words. The book mark in the artifact is `PO`.
- Code pages run Python only: PuLP 3.3.0 driving HiGHS through `highspy`
  (`pulp.HiGHS(msg=False, threads=1)`), in the browser through Pyodide. The laboratories do not use
  Python; they call this course's own teaching solver, `build/src/41_lp.js`, live in JavaScript.

## Task-specific rules

Claude Code loads path-scoped `.claude/rules/` files automatically when it reads matching files.
Codex must read the relevant rule files before making the corresponding change:

| Task | Read |
| --- | --- |
| Student-facing content, examples, questions, mathematics | `.claude/rules/content-writing.md` |
| Scenes, figures, plotting, styles, KaTeX | `.claude/rules/figures-and-math.md` and `DESIGN.md` |
| Notes or PDF production | `.claude/rules/notes-and-pdf.md` |
| Source-based authoring or correction | `.claude/rules/source-audit.md` |
| Build, verification, site, or generated output | `.claude/rules/build-pipeline.md` |

Read all applicable rows. These files hold the detailed editorial rules R1–R10, fixed mathematical
and content decisions, commands, and known implementation traps. Keep them as the single source of
those details; do not duplicate their full text here.

## Repository and working loop

- `build/src/` holds the interactive artifact; `notes/src/` holds lecture notes; `web/` builds the
  public page; `verify/` holds numerical checks; `dist/` is generated output. `source/` contains
  reference material (lecture slides, syllabus, exam plan, the book). The site reproduces every worked
  example of the lecture slides with the same data and numbers; the book and the exam material follow
  their own rules below.
- Exam questions, exam solutions, the exam plan and any instructor-only material never enter a
  published source. Hiding content in static HTML is not access control, so such material is kept out
  of `build/`, `notes/` and `web/` altogether. Practice questions are written for the site, and their
  worked solutions are public.
- The one place for chapter, section, address, and book anchors is `build/src/89_sections.js`. Scene
  order is assembled in `build/src/99_tail.html`.
- Run `git status` before writing generated output. Preserve unrelated changes in this shared tree.
  Stage only task-owned paths and state what a commit contains beyond your own work.
- Never hand-edit `dist/`, run `npm install`, or fetch dependencies from the network. Do not run
  blanket search-and-replace across `build/src/*.js`.
- `.claude/settings.json` and `.codex/hooks.json` call one repository guard: `agent_guard.py` blocks
  common `npm install` calls and direct agent edits to `dist/` before a tool runs. `stop_guard.py` is
  not wired to a hook and can be run by hand. Codex requires review and trust of new hook definitions
  before it runs them. These agent hooks are not CI gates.
- For routine source changes (styling, wording, a single figure), rebuild and inspect a screenshot;
  that is the whole loop. Run the full gate chain only before a release, after a change to
  mathematics or laboratory logic, or when the owner asks. Report actual gate numbers; do not
  substitute old baseline counts.
- Commit only when the owner asks, directly to `main`. Commit rebuilt tracked `dist/` files with the
  sources that produced them. No pull requests and no AI attribution in commits.
- Six course repositories under `~/Documents/GitHub` are siblings and share one engine:
  `signals-and-systems`, `probability-and-random-variables`, `communication-systems`,
  `digital-communications`, `quantum-computing` and `optimization-for-communication-networks`.
  `build/src/40_core.js` is kept byte-identical in all six; `60_plot.js`, `90_app.js`,
  `10_style.css`, `notes/src/notes.css`, `notes/src/render.js`, `notes/topdf.js`, and `web/` share
  their machinery but carry course-specific parts (here: the optimization figure primitives, the
  teaching solver `41_lp.js`, and Python code pages on PuLP). A fix to shared machinery (a browser bug,
  a layout or print fix, touch handling, a guard) goes into every sibling in the same working
  session, each rebuilt and checked, and each commit message names the sync. Course-specific additions
  stay in their own repository. Do not align files wholesale.
- If work spans hours or is interrupted, update `TODO.md` before ending.
