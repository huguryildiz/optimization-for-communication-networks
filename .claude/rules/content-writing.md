---
paths:
  - "build/src/7*.js"
  - "build/src/8*.js"
  - "build/src/9*.js"
  - "notes/src/**/*.js"
---

# Student-facing content and fixed mathematics

These rules apply to the artifact, notes, PDFs, practice questions, and instructor solutions. Run the relevant gates in `build-pipeline.md` before delivery.

## Who this is for

Graduate (MS) students in electrical and electronics engineering, English medium, many reading in a
second language. They know calculus and linear algebra; they have not met the algorithms. This
constraint decides every writing question, and it outranks completeness, elegance and rigour for its
own sake.

- **Plain first, formal second.** Every scene says what is going on in ordinary words before it says
  it in symbols, and again afterwards if the symbols were heavy. A reader who stops at the prose
  should still have learnt something true.
- **A worked example beats a general theorem.** Where the two compete, the example wins and the
  theorem goes in a note beside it.
- **No material the course does not need.** Where a gap has to be filled, private reference material
  is the authority for the fact, but the passage is written in the course's own words and at the
  level the rest of the course is written at. The reference book (`PO`) is linked, never copied: no
  figure, wording or story is taken from it (`source-audit.md` says how a slide example from the book
  keeps its numbers).
- **Name the mistake.** Every worked example carries the error a student actually makes, said
  plainly. That is worth more than another example.
- **One idea a scene.** A scene that needs a scale factor below 0.90 to fit is a scene carrying two
  ideas. `qa.js` prints those under `dense`; split them.
- **Teach, do not summarise.** A scene reads like the lecture, not like a summary slide. Every result
  is derived step by step, each step on its own line with the reason for it. Every worked example is
  solved from the given data to the final number, with no step skipped. When an example does not fit
  one scene, split it over two or three scenes titled "(1/3)", "(2/3)", "(3/3)"; each part ends at a
  natural break (set-up, working, check).

## Editorial rules R1–R10

**R1 — Teach the subject, not the production process.** Student-facing text is self-contained lecture material. It must not reveal conversion, auditing, redrawing, or verification work.

**R2 — Banned student-facing language.** Do not write "in the PDF", "on page X", "in this file", "in this document", "the document shows", "as shown in the attached", "in the source notes", "the source says", "the original notes", "the lecture notes state", "the uploaded document", "the provided material", "redrawn from", "reconstructed from", "based on the original figure", "verified against", "cross-checked", "the audit found", or "editorial enhancement". Never write the course code, and never name the course this engine came from, or any source document, page, audit or process. Rewrite such sentences so the mathematics carries the meaning.

**R3 — Keep provenance hidden.** It belongs in the instructor edition, instructor solutions, and internal records, never in the student view.

**R4 — Write for a graduate student reading in a second language.** Use short sentences, one idea each, with subject and verb close together. Prefer everyday words: "use" over "utilise", "so" over "consequently", "shows" over "demonstrates". Avoid idioms, figures of speech, hype, praise, decorative rhetorical questions, em-dash chains, nested parentheses, and sentences with three clauses where two sentences work. Define technical terms on first use. Keep one idea per paragraph and put derivation steps in order.

Every derivation and every algorithm run is explicit. Start from the model or the definition, substitute the given numbers, and show each step of the procedure before stating the result. In a simplex run that means the entering variable and why it is chosen, the ratio of every row with a positive entry, the leaving variable, the pivot element, and the row operations that give the next tableau. In a branch-and-bound run it means the relaxation solved at each node, its bound, the branching variable and the reason a node is pruned. In a graph algorithm it means the label or the residual capacity updated at each step. Explain every non-obvious equality or inequality. Do not hide a step in prose or require the student to reconstruct it. A definition or directly stated identity needs no false derivation.

A derivation shows its intermediate steps, set large, one step to a line, never jumped over because it is routine to whoever wrote it. Each step is its own display `eq` block, never a formula buried in a `body` or `small` line. Where a step is a chain of more than one equality, write it `\begin{aligned}` with each equality on its own line and aligned at the `=`; a chain run across the page overflows its block on any window narrower than the stage, and `qa.js` measures the wide layout at 1920 px, so an overflowing chain can pass there and still break on a narrower window or a phone. A tableau is a table, one per iteration, with the pivot marked; it is never an image of text.

Practice-question solutions (`sol:` in the drill files) show every step, with no exceptions, in the Given, Find, Method, Solution, Check form. Write each tableau, name the entering and leaving variables, and show the ratio test. Solve inequalities one at a time and say where a negative divisor reverses one. A Check step substitutes the result back into the original constraints, or solves the same model a second way, instead of quoting a value.

Say what an idea is for before developing it. Name each move (for example, "pick the entering variable"). Explain steps students commonly get wrong and the reason for a definition that otherwise looks arbitrary. A slide card holds one or two sentences; the notes carry the full explanation.

**R5 — Simple language must preserve correctness.** Define every symbol on first use. Preserve signs, coefficients, limits, and scale factors. State required assumptions and convergence conditions. State the canonical-form and sign conventions below at every use where the scene depends on them. A model that is not in canonical form says how it is converted.

**R6 — Use the fixed conventions below without local variation.**

**R7 — Figures and worked examples.** Given, Find, Method, Solution, Check, with a stated reason why the method fits the question. See `figures-and-math.md` for the drawing rules.

**R8 — Typeset mathematics in every student-facing field.** Route eyebrows, equation labels, callout titles, card tabs, worked-example keys, table heads, contents entries, and captions through `md()`. A new block type in `build/src/90_app.js` or `notes/src/render.js` must route every text field through `md()` in the same commit.

**R9 — Check these rules mechanically.** Run the relevant gates in `build-pipeline.md`. Inspect screenshots after visual changes; gates cannot see every flaw.

**R10 — the slide and the missing step.** The model for every student-facing string is a lecture slide with the step it leaves out written back in. A slide is short because a lecturer speaks beside it; these pages stand alone, so they add the missing step and keep the slide's plainness while doing it. `rule_check.py` measures the first three points below.

- **A heading names its topic and nothing else.** "Minimum-ratio test", "Phase I", "Common error". Never "What this really means", "Why this matters", "The rule worth remembering" — a heading that opens with an interrogative or a narrator's phrase tells the reader how to feel about the material instead of naming it. *Measured.*
- **A plain sentence comes before the equation or the figure, never after it alone.** The reader is told in words what the next object is, then shown it, and the words name the move the object makes.
- **One idea a paragraph, and at most 25 words a sentence.** Mathematics inside `$…$` counts as one word, because a formula is read as one object. A semicolon joining two independent clauses is a sentence boundary written with the wrong mark. *Both measured.*
- **A technical term is defined where it first appears, in one short sentence, and then keeps that name.** One item, one name: not "levels" here and "representation values" there.
- **A student's mistake is kept, and written short and technical.** The form is `Common error: take the ratio only over rows with a positive pivot-column entry.` The error comes first and the explanation second, never the reverse.
- **No narration.** The material does not tell the reader that a result is important, interesting, or worth carrying away. It states the result.

## Mathematical conventions

These are the conventions in `CONTENT.META.conventions` in `build/src/80_content_core.js`. That object
is the source; this list restates it. A change goes in both, and in every scene that depends on it.

- Canonical form: maximize `cᵀx` subject to `Ax ≤ b`, `x ≥ 0`. A minimization, an equality or a `≥`
  constraint is converted to it, and the scene says how.
- Decision variables are non-negative unless a bound says otherwise.
- In a simplex tableau the objective row holds the reduced costs. For a maximization the solution is
  optimal when no entry of that row is negative.
- A graph is written `G = (V, E)`. An arc `(i, j)` is directed from `i` to `j`; an edge `{i, j}` has
  no direction. Never call an arc an edge or an edge an arc.
- Big-M is symbolic: `M` is a penalty larger than any other number in the problem, compared
  lexicographically, never replaced by a large number in a worked example.
- Total unimodularity gives integral solutions only for integral data. Say so where it is used, and
  say that a side constraint can remove the guarantee.
- One spelling variety throughout, matching the module titles ("optimize").

## Colour roles

The figure colours name what a drawn object is: feasible region, constraint, objective and its
iso-lines, current iterate, flow, cut. They are defined, with the rule that state is never colour
alone, in `DESIGN.md`, "Optimization colour roles". `figures-and-math.md` says where they live in code.

## Standing content decisions

- **Practice questions are written for the site.** Their worked solutions are public. The mix follows
  the types the course trains: LP modeling, graphical LP, simplex tableau, Phase I and Big-M, Balas and
  Dakin branch and bound, MIP modeling, and the network-flow modeling of a wireless network. Each
  question is open-ended: one statement, lettered parts that usually rest on the one before, and no
  answer options (`labtest.js` asserts `options=0`). Where the answer can be drawn or tabulated, its
  worked solution carries the figure or the table: the feasible region with the optimal vertex, the
  final tableau, the search tree, the residual graph.
- **Examination material stays out.** Examination questions, examination solutions, the examination
  plan and any instructor-only material never enter a published source. A practice question keeps the
  type of a question the course trains and nothing else: the statement is written for the site and
  every number is new. Hiding text in static HTML is not access control, so the material is kept out
  of the repository's built sources altogether.
- **Every number is recomputed.** Every number in a question or a solution has a PASS line in
  `verify/`, computed independently of the artifact, and the script fails when a value no longer
  matches. A question's data is chosen so that the answer is exact by hand.
- A slide may ask for a prediction with `note.ask` choices (one per teaching slide, in the card headed
  **Given**), and a module closes before its summary with one quick-check slide of six short
  predictions in a 3×2 grid. A prediction needs no paper calculation, gives its reason in one sentence,
  and has a PASS line in `verify/` for every number it states. It never replaces a worked derivation.
  It counts toward the card budget in `DESIGN.md`, "Figure and card budget".
- A module summary is a recall deck (`RECALL.deck`, `DESIGN.md`, "Interaction on a slide"): one card
  for each result the module carries forward, a short question on the front and a one- or two-sentence
  answer on the back that states the result exactly, with its conditions. A deck restates results
  already proved; it introduces no new result.
- A slide whose task is to draw a constraint, an iso-line or a feasible region makes the reader draw it
  first with `fig.sketch` (`DESIGN.md`, "Interaction on a slide"). The given data stays on the axes as
  a faint trace, the answer goes in the `.sk-key` group, and the caption says what to draw without
  stating the answer.
- A figure that is also a control follows the accessibility criteria in `PRODUCT.md`: a keyboard
  alternative for every drag, a readable table or text twin for every tableau and tree, state by shape
  or label, and still frames under reduced motion. A module is not delivered until each holds.
- Seven forms inside a card are part of the slide language (`DESIGN.md`, "Inside a card"): annotated
  equation, comparison panel, property chips, step strip, key result, margin note, value chip. Use the
  one that fits whenever a slide meets its case. Each counts as the card it sits in.
- A module from M2 on carries a laboratory that exercises its own material, placed in the section
  whose method it runs. List its id inside that section in `CONTENT.SECTIONS`, taking a laboratory
  letter (`.L`) rather than an ordinal. Register it so `labtest.js` and `labwalk.js` sweep it, and give
  every fixed number in its cards a PASS line in `verify/`. A laboratory computes live with
  `build/src/41_lp.js`, calls it with `scale:false` so a tableau matches hand computation, and stays
  inside the size limits the solver states.
- A code page (`DESIGN.md`, "Code pages") has the id shape `m<N>-code-<name>` and the address
  `<section>.C`. It holds three to five Python programs: `title`, one or two sentences of `what`, a
  `try` asking the reader to change one thing and predict the result, and `out`, what the program
  prints. A program states the section's own model in PuLP, solves it with HiGHS, prints the number the
  section computes, and is 10 to 25 lines. Every entry passes its check in `verify/` before delivery.
- A scene that is not a teaching slide shows a drawn icon at the left of its title: a flask for a
  laboratory, `</>` for a code page, a globe for a gallery, a pencil for the practice questions, a bolt
  for the quick check (`DESIGN.md`, "Title icons"). The icon comes from the scene id shape (`-lab-`,
  `-code-`, `-real-`, `-drill`, `-quick`); a new kind of non-teaching scene gets its icon in
  `TITLE_ICONS` in `build/src/90_app.js`.
- Never show a book anchor as a bare address; the book chip on screen carries it, with the mark `PO`.
  Declare addresses only in `build/src/89_sections.js`, never in scene files. Look an anchor up in the
  private copy of the book before writing it; where it cannot be verified, write none. The book's
  chapter numbers and this course's own numbering do not always agree; check both before writing an
  anchor.
