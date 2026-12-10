# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Graduate (MS) students in electrical and electronics engineering, many reading English as a second
language. They meet the material twice: projected in a lecture, with the instructor talking over it,
and alone, before a problem set or an examination. The instructor is the second user: he presents from
the artifact in a 16:9 room and needs each scene to work as a lecture slide.

## Product Purpose

A one-semester course on optimization for communication networks in one interactive artifact built
from one set of sources: `dist/Optimization_for_Communication_Networks.html` (modules, laboratories,
code pages, practice questions with worked solutions) plus lecture notes and their PDF. It is
published as a static site behind a cover page.

The artifact is the lecture deck. The lecture notes carry the long explanation. A student who wants
the full argument reads the notes; a student in the room reads the slide and listens.

The syllabus runs from the question of why a network needs optimization (M0) through the optimization
cycle and the model families (M1), linear programming and its graphical solution (M2), the simplex
method (M3), general linear programs with Phase I and Big-M (M4), integer, binary and mixed-integer
programming with branch and bound (M5), graphs and network algorithms (M6), network flow programming
(M7), and the modeling of wireless networks (M8). The last module prepares students to read and
reproduce the model of a research paper.

The mathematics is discrete and algorithmic. A figure is a feasible region, a polytope, a tableau, a
search tree or a graph. The laboratories run the algorithm the lecture teaches, step by step, on a
small example the reader can change.

## Operating Context

- Lecture room, 16:9 projector, read from the back row.
- Laptop, independent study, either theme, any window shape.
- Phone or tablet, independent study: the artifact drops to a fluid single-column layout below the
  16:9 stage's usable width; see `DESIGN.md`, "The two layouts".
- Online, from the course site. Students open the course at its address; the PDF editions are offered
  as downloads.
- Print: PDF editions made from the notes pipeline.

## Capabilities and Constraints

- One HTML file, served by the site. It makes no network request of its own; the Python runtime for a
  code page's **Run** button is the one exception, loaded from the course site on first press.
- Code pages are Python only. They use PuLP with the HiGHS solver, the same modeling code a student
  runs on a laptop. The laboratories use a small teaching solver written for this course; it is meant
  for small, controlled examples and is tested against an established solver.
- No analytics in the artifact or the notes; the site cover page alone counts visits with cookieless
  GoatCounter. Progress is stored on the device only.
- Fixed 1920×1080 stage, scaled to the window, with a fluid phone/tablet layout below that.
- Every number on a page is recomputed by a script in `verify/`; every label in every figure is swept
  for collisions (`textclash.js`). A design change that a gate cannot check is a change someone has to
  check by eye.
- The mathematics is fixed. A redesign never changes a formula, a number, a question setup, an
  address or a book anchor.
- Instructor material, examination questions and examination solutions never reach the published
  copy, and never enter the published sources.

## Brand Commitments

Calm, rigorous and editorial. The interface makes a demanding technical course feel navigable, and
never competes with the mathematics. The artifact carries the same design tokens as its sibling
courses, [Signals and Systems](https://github.com/huguryildiz/signals-and-systems) and
[Digital Communications](https://github.com/huguryildiz/digital-communications) — the three read as
one publication.

The public cover page is the exception to "calm". It is dark and cinematic, built the same way as the
sibling covers: one pinned frame in which Figure 1 builds as the reader scrolls, under a large serif
title that changes with each step, and a row of facts below it. `DESIGN.md`, "The public cover page",
has the details.

The language is plain academic English. No promotional tone, no slogans, no sentence written to sound
impressive. `.claude/rules/content-writing.md` R1–R10 is the standard.

## Evidence on Hand

- Reference material in `source/` (not in git). The lecture slides' worked examples appear on the site with the same numbers.
- No testimonials, usage figures or outcomes data exist. Do not invent any.

## Product Principles

1. A scene is a slide. It carries what the room needs to see while the instructor speaks: a figure,
   the equations, and short cards. The paragraph belongs in the lecture notes.
2. A worked example beats a general theorem; where the two compete, the example wins.
3. Show the whole learning path before explaining one point on it.
4. Use interaction to disclose relationships, not to hide required content.
5. Keep every figure sparse enough to read at lecture distance.
6. Difficulty belongs to the mathematics, never to the English or the layout carrying it.
7. Name the mistake. Every worked example carries the error a student actually makes, said plainly.
8. Show the algorithm run, not only its result. A tableau, a search tree or a residual graph is
   shown at each step, and the reader can read it as a table or as text.

## Engagement Rules

The mechanics are in `DESIGN.md`, "Interaction on a slide". Apply them in every module.

1. **Intuition before algebra.** A student first sees or guesses what a constraint, a vertex or a
   cut does. The calculation comes after that, not first.
2. **Predict first.** Where a card already asks a question, it offers two to four choices
   (`note.ask`). The student commits to an answer before the reveal step shows the working.
3. **Move it.** When a parameter changes what the figure shows (a coefficient, a capacity, a
   right-hand side), the figure gets a slider or a draggable control (`fig.live`), and the control has
   a keyboard alternative. The default value draws the figure the slide had before.
4. **Connect it to a network.** One sentence ties the model to a network the student already knows: a
   routing choice, a link capacity, a battery. The sentence goes in the caption of the section's
   gallery.
5. **Close with a quick check.** Before its summary, each module has one slide of six short
   predictions. None needs a calculation on paper, and each shows a one-sentence reason after the
   answer.
6. **Keep the rigour.** Interaction never replaces a derivation. Every derivation is still shown in
   full, and the practice questions stay open-ended. A slide must keep a fit of at least 0.90, or it
   loses the interaction.

## Accessibility & Inclusion

Acceptance criteria for every module:

- Every drag control has a keyboard alternative, and every focusable control shows its focus.
- Every tableau and every branch-and-bound tree is also available as a readable table or as text.
- State is marked by shape or label, never by colour alone: the current iterate, a pruned node, a
  saturated edge, a cut.
- Animation respects `prefers-reduced-motion` and gives a complete still frame, never a missing one.
  There is no motion control of the artifact's own.

Text contrast is at least 4.5:1 in both themes, tab labels included. Figure colours are chosen as
colour-blind-safe sets and are never the only carrier of meaning: a region, a line, a node or an arc
is also labelled or drawn in a distinct shape.
