# Chapter map

This file says which pages of the lecture notes each deck covers, how the deck is divided into sections, and which module of the interactive site teaches the same material. A chapter session reads its row here before it writes any slide.

The notes are the six chapter PDFs in `source/lecture-notes/` (not tracked). Page numbers below are PDF pages. The slide count includes the cover, contents, section openers and summaries; the rest follows the notes pages.

Chapter 6 is 109 pages and would pass 130 slides by a wide margin, so it is split into three decks along its own topic boundaries, which are also the site's M6/M7/M8 boundaries. Chapter 5 is close to the limit; its fallback split point is given in its row.

## Decks

| Deck | Title | Notes pages | Site module | Slides |
| --- | --- | --- | --- | --- |
| `ch1` | Introduction to Optimization | CH1 1–25 | M1 (M0 has no chapter in the notes) | 37 (follows the notes) |
| `ch2` | Introduction to Linear Programming | CH2 1–33 | M2 | 52 (follows the notes) |
| `ch3` | The Simplex Method | CH3 1–36 | M3 | 70 (follows the notes) |
| `ch4` | Solving General Linear Programs | CH4 1–23 | M4 | 50 (follows the notes) |
| `ch4p` | Ch. 4 practice (slides cut from `ch4`) | — | — | 57 |
| `ch5` | Integer, Binary and Mixed-Integer Programming | CH5 1–43 | M5 | 71 (follows the notes) |
| `ch6a` | Graphs and Network Algorithms | CH6 1–55 | M6 | 91 (follows the notes) |
| `ch6b` | Network Flow Programming | CH6 56–90 | M7 | 50 (follows the notes) |
| `ch6c` | Optimization in Wireless Networks | CH6 91–109 | M8 | 44 (follows the notes) |

Titles follow `EE 512 · Ch. N · <Title>`; the three Chapter 6 decks use `Ch. 6a`, `Ch. 6b` and `Ch. 6c`.

## Ch. 1 · Introduction to Optimization

- **Pages:** CH1 1–25.
- **Sections:**
  1. What optimization is and where it is used (pp. 2–3, 9).
  2. A short history: wartime logistics, the simplex method, computing, newer nature-inspired methods (pp. 4–8).
  3. The optimization process: problem, model, analysis, numerical implementation, verification, validation, sensitivity (pp. 10–17).
  4. Model families with one example each: LP with the production model (pp. 18–19), network flow with the shipping network (pp. 20–21), integer programming with the job-scheduling chart (pp. 22–23), dynamic programming (p. 24).
  5. Summary (p. 25).
- **Stated without proof:** none that need a derivation; the chapter is descriptive. The three model examples (pp. 19, 21, 23) show the model but no solution, so the slides solve them.
- **Prerequisites:** none.

## Ch. 2 · Introduction to Linear Programming

- **Pages:** CH2 1–33.
- **Sections:**
  1. Elements of an optimization problem: variables, objective, constraints; what makes a program linear (pp. 2–8).
  2. The Acme bicycle example: formulation and a common-sense solution (pp. 9–11).
  3. The graphical method: feasible region, iso-profit lines, sliding the line, the corner-point principle, multiple optima, why a corner search is finite (pp. 12–18).
  4. LP assumptions: additivity, proportionality, continuous variables, exact data, sensitivity (pp. 19–23).
  5. Standard form: structure, the origin as a starting corner, nonnegativity (pp. 24–27).
  6. Solvers, good practice and pitfalls, summary (pp. 28–30).
  7. Home exercise: the athlete's meal plan, formulation and solution (pp. 31–33).
- **Stated without proof:** the optimum lies at a corner point (p. 16); an LP has finitely many corners (p. 18); the origin is feasible in standard form (p. 26), which needs a nonnegative right-hand side.
- **Prerequisites:** Ch. 1; plotting a line in the plane.

## Ch. 3 · The Simplex Method

- **Pages:** CH3 1–36.
- **Sections:**
  1. Background and why simplex matters (pp. 2–3).
  2. Definitions and the three properties behind simplex: solutions, corner points, adjacent corners; optimum at a corner, local equals global at a corner, finitely many corners (pp. 4–9).
  3. From inequalities to equations: slack variables, augmented solutions, degrees of freedom, basic and nonbasic variables (pp. 10–15).
  4. One simplex step: entering variable, minimum-ratio test and its special cases (pp. 16–19).
  5. The tableau on Acme: initial tableau, two iterations, optimal tableau (pp. 20–28).
  6. A three-variable example solved in tableau form, with the feasible polyhedron (pp. 29–32).
  7. Special cases: ties, degeneracy and cycling, unbounded LPs, multiple optima (pp. 33–36).
- **Stated without proof:** a corner no worse than all its neighbours is optimal (p. 6); the number of corners is finite and simplex terminates (p. 6); degeneracy can cause cycling and an anti-cycling rule prevents it (p. 34); a zero reduced cost at the optimum signals another optimum (p. 36).
- **Prerequisites:** Ch. 2; solving a linear system by row operations.

## Ch. 4 · Solving General Linear Programs

- **Pages:** CH4 1–23.
- **Sections:**
  1. What makes an LP general: minimization, equality constraints, ≥ constraints, negative right-hand sides (pp. 2–5, 15–16).
  2. The two-phase method: artificial variables, phase-one tableau set-up, phase-one pivots, phase two (pp. 6–12).
  3. Detecting infeasibility (p. 13).
  4. The Big-M method (p. 14).
  5. A worked example that combines the conversions (p. 17).
  6. Solvers in practice: automatic conversions, sensitivity analysis, revised simplex and other algorithms, warm starts, modelling languages (pp. 18–23).
- **Stated without proof:** a positive phase-one optimum means the LP is infeasible (p. 13); Big-M gives the same optimum as two phases when M is large enough (p. 14); a basis can stay optimal while variable values and objective change (p. 19).
- **Prerequisites:** Ch. 3.

## Ch. 5 · Integer, Binary and Mixed-Integer Programming

- **Pages:** CH5 1–43.
- **Sections:**
  1. Why integer models, why rounding fails, combinatorial growth (pp. 2–4).
  2. Branch and bound: tree terms, bounding functions, branching, node selection, pruning, fathoming, termination (pp. 5–15).
  3. Branch and bound on the four-person assignment example (pp. 16–20).
  4. Making branch and bound work: strong bounds, heuristics, suboptimality tolerances (pp. 21–22).
  5. Binary programs and the Balas additive algorithm, with its six-variable example (pp. 23–33).
  6. Mixed-integer modelling: either/or, k-out-of-N, discrete values, fixed charge, logical AND and OR (pp. 34–40).
  7. Dakin's method on an LP-relaxation example (pp. 41–43).
- **Stated without proof:** a bound must be optimistic to prune safely (p. 8); the Balas bounds and infeasibility tests used to cut branches (pp. 24–33); each modelling device enforces exactly the intended logic (pp. 35–40).
- **Prerequisites:** Ch. 3 (LP relaxations are solved by simplex); Ch. 4 for the Dakin relaxations.
- **Fallback split:** if the built deck passes 130 slides, split into `ch5a` (pp. 1–33, branch and bound and Balas) and `ch5b` (pp. 34–43, MIP modelling and Dakin).

## Ch. 6a · Graphs and Network Algorithms

- **Pages:** CH6 1–55.
- **Sections:**
  1. Graph vocabulary: nodes, arcs, chains, paths, cycles, connectivity, trees, spanning trees, capacities, sources and sinks (pp. 2–12).
  2. Shortest path and Dijkstra's algorithm: the eight-node example step by step, recovering the route, a second example, faster recent algorithms (pp. 13–27).
  3. Minimum spanning tree with the greedy algorithm: step by step, second example (pp. 28–38).
  4. Maximum flow with Ford–Fulkerson: paths, residual network, why backward capacities are needed, second example (pp. 39–51).
  5. Minimum cut and the max-flow/min-cut theorem, with examples (pp. 52–55).
- **Stated without proof:** Dijkstra's algorithm returns shortest distances when weights are nonnegative (p. 15); the greedy tree is a minimum spanning tree (p. 29); Ford–Fulkerson stops at a maximum flow (p. 41); max flow equals min cut (p. 52); the complexity of recent shortest-path algorithms (pp. 26–27), which must be checked against the original paper before it goes on a slide.
- **Prerequisites:** none beyond Ch. 1; Ch. 2–3 help with the LP view in Ch. 6b.

## Ch. 6b · Network Flow Programming

- **Pages:** CH6 56–90.
- **Sections:**
  1. Network flows as LPs: flow variables, conservation, bounds, costs; the worked network example (pp. 56–60).
  2. Network simplex and unimodularity (p. 61).
  3. Transportation problem: network, explicit and compact forms, solution (pp. 62–68).
  4. Assignment problem: network, compact form, solution (pp. 69–74).
  5. Transshipment problem with capacities (pp. 75–77).
  6. The 25-node grid solved as LPs: shortest route, minimum spanning tree, maximum flow, minimum cut (pp. 78–90).
- **Stated without proof:** network LPs with integer data have integer optimal vertices (p. 61); network simplex is much faster than general simplex (p. 61); the LP and graph-algorithm answers agree on the 25-node grid (pp. 78–90).
- **Prerequisites:** Ch. 6a; Ch. 2–4.

## Ch. 6c · Optimization in Wireless Networks

- **Pages:** CH6 91–109.
- **Sections:**
  1. Networks with side constraints (p. 91).
  2. The 18-node sensor network and its flow model (p. 92).
  3. Five routing objectives on the same network: minimum total energy, min-max (bottleneck) energy, maximum lifetime, maximum throughput, minimum hop count; each with model, solution and what it shows (pp. 93–108).
  4. Extensions such as fairness-aware routing (p. 109).
- **Stated without proof:** the qualitative comparisons between objectives (pp. 96, 99, 102, 105, 108), which the slides back with the solved numbers; the linearization of the min-max and max-lifetime objectives.
- **Prerequisites:** Ch. 6b.

## Notes for the chapter sessions

- The site already carries the slide examples with the same data (Acme, the three-variable LP, the meal plan, the assignment and Balas examples, the Chapter 6 networks). A chapter session takes the numbers from the site module named above and stops if the notes disagree.
- The status column in `source/slide-inventory/` (SAME, CHANGED, MISSING) is older than the site's current examples. Use those files only as a list of examples to cover, and take the status from the site.
- Items listed as stated without proof stay as the notes state them; the slides add no derivation.
- Items in the notes that look wrong at first reading, to be confirmed in the chapter session and logged in `NOTE_ERRORS.md`: the origin is called always feasible in standard form (CH2 p. 26) without the condition on the right-hand side; anti-cycling is described as perturbing ratios (CH3 p. 34), which fits the perturbation method but not Bland's rule.
