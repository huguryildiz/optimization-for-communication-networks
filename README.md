<!-- markdownlint-disable MD033 MD041 -->

<p align="center">
  <img src="assets/icon.svg" alt="Optimization for Communication Networks logo" width="120" height="120">
</p>

<h1 align="center">Optimization for Communication Networks</h1>

<p align="center">
  <strong>Interactive Lecture Artifact</strong><br>
  <sub>An interactive deck for the graduate optimization course I teach to electrical and electronics engineering students.</sub>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/HTML_%C2%B7_JavaScript-0b1220?style=for-the-badge&logo=javascript&logoColor=F7DF1E" alt="HTML and JavaScript">
  <img src="https://img.shields.io/badge/KaTeX-0b1220?style=for-the-badge&logo=latex&logoColor=4FBECE" alt="KaTeX">
  <img src="https://img.shields.io/badge/Pyodide-0b1220?style=for-the-badge&logo=python&logoColor=3776AB" alt="Pyodide">
  <img src="https://img.shields.io/badge/PuLP_%C2%B7_HiGHS-0b1220?style=for-the-badge&logo=python&logoColor=3776AB" alt="PuLP and HiGHS">
  <img src="https://img.shields.io/badge/Playwright-0b1220?style=for-the-badge&logo=playwright&logoColor=45BA4B" alt="Playwright">
  <a href="https://optimization-for-communication-networks.huguryildiz.com/"><img src="https://img.shields.io/badge/optimization--for--communication--networks.huguryildiz.com-0b1220?style=for-the-badge&logo=vercel&logoColor=white" alt="Live site"></a>
  <a href="https://github.com/huguryildiz/optimization-for-communication-networks/actions/workflows/checks.yml"><img src="https://img.shields.io/github/actions/workflow/status/huguryildiz/optimization-for-communication-networks/checks.yml?branch=main&style=for-the-badge&label=checks" alt="Checks"></a>
</p>

<h3 align="center">
  <a href="#what-this-is">Overview</a>
  &nbsp;·&nbsp;
  <a href="#topics">Topics</a>
  &nbsp;·&nbsp;
  <a href="#repository-layout">Architecture</a>
  &nbsp;·&nbsp;
  <a href="#building">Building</a>
  &nbsp;·&nbsp;
  <a href="#checks">Checks</a>
</h3>

---

## What this is

The course is taught from a single HTML document that works as both a lecture deck and a study
guide. Each scene reveals one idea at a time, so a derivation or an algorithm run can be followed step
by step, whether it is projected in the lecture room or read alone before an examination.

The course teaches how to turn a network design question into a mathematical model and how to solve
it. It starts from linear programming and the graphical method, then covers the simplex method and its
extensions, integer and mixed-integer programming with branch and bound, graph algorithms and network
flow programming, and ends with the modeling of wireless networks. The mathematics is discrete and
algorithmic, so a figure is a feasible region, a tableau, a search tree or a graph.

Alongside the scenes, the artifact contains:

- **Laboratories.** Each runs the algorithm of its section one step at a time on a small example the reader can change: drag a constraint, pick the entering variable, grow a branch-and-bound tree, send flow through a graph. The numbers are computed live by a small solver written for the course.
- **Practice questions.** Open-ended questions for each module, each with a worked solution that checks its own answer a second way.
- **Code pages.** Short Python programs that state a model from the lecture in PuLP and solve it with HiGHS. A reader can run them in the browser from the course site, and the same code runs on a laptop.
- **Laser pointer and whiteboard.** The Laser button steps the pointer through three states: off, a red dot, and a dot that leaves ink behind it. Pressing `W` opens a whiteboard over the page. Both take a mouse, a finger or a pen.

The same content also produces a set of printable PDF editions: the lecture notes, a student workbook
with the questions only, and a formula reference.

## Topics

| Module | Title | Topics |
| --- | --- | --- |
| 0 | Why optimize a network? | What the subject asks · a network question as a model · the course map · how to use the artifact |
| 1 | Introduction to optimization | The optimization cycle · verification, validation and sensitivity · the model families: linear, network, integer and dynamic programming |
| 2 | Linear programming and the graphical method | Decision variables, objective and constraints · the feasible region and iso-profit lines · the corner-point principle · multiple optima · standard form |
| 3 | The simplex method | Slack variables · basic solutions · the entering variable and the minimum-ratio test · the tableau · ties, degeneracy and unboundedness |
| 4 | Solving general linear programs | Minimization, equality and `≥` constraints · Phase I and Phase II · the Big-M method · infeasibility · sensitivity |
| 5 | Integer, binary and mixed-integer programming | Why rounding fails · branch and bound · Balas enumeration and Dakin's method · modeling tricks: either-or, k-out-of-N, fixed charge |
| 6 | Graphs and network algorithms | Chains, paths, cycles and trees · Dijkstra · the minimum spanning tree · Ford–Fulkerson · max-flow and min-cut |
| 7 | Network flow programming | The network flow model · total unimodularity · transportation, assignment and transshipment problems · shortest path, spanning tree, max flow and min cut as programs |
| 8 | Optimization in wireless networks | The energy model of a multi-hop network · minimum energy, bottleneck energy, lifetime and throughput objectives · reading the model of a research paper |

## How students use it

Students open the course at its site address and work there; the artifact is not handed out as a
download. The PDF editions are available from the same site. Reading progress is kept in the reader's
own browser and is not sent anywhere. The site has no sign-in. Its cover page counts visits and
clicks on its links with GoatCounter, which sets no cookies and stores no personal data; the
artifact and the notes send nothing. Examination material and the instructor edition are not
published.

Press `?` inside the artifact for the keyboard shortcuts. Every drag control has a keyboard
alternative, every tableau and search tree is also given as a table or as text, and animation follows
the reader's reduced-motion setting.

## Repository layout

```text
build/     the artifact: sources in build/src/, the build script, and the browser checks
notes/     the lecture notes and the other PDF editions
verify/    Python scripts that recompute every numerical result independently
tools/     text checks on student-facing wording
web/       the public site and the script that assembles it
dist/      generated output; never edited by hand
assets/    the course icon
source/    private reference material; not tracked and never redistributed
```

`build/src/` is a set of numbered files concatenated in order. Content is data: scenes, laboratories
and questions are plain JavaScript objects, and one renderer and one plotting module draw them. Figures
are drawn at render time, so they always follow the current light or dark theme. The laboratories call
the course's own teaching solver, `build/src/41_lp.js`: a dense two-phase simplex with branch and
bound on top, meant for small examples.

## Building

Node.js is the only requirement for the artifact and the notes. KaTeX is vendored into the sources, so
nothing is installed and nothing is fetched from the network.

```bash
node build/build.js                                    # the artifact, in dist/
cd notes && node build.js                              # the lecture notes
node web/build-site.js                                 # the public site, in site/
```

The artifact build is byte-reproducible. If a rebuild from unchanged sources changes the output, that
difference needs to be explained before anything ships.

The numerical checks use a local Python environment:

```bash
/opt/homebrew/bin/python3.12 -m venv .venv && .venv/bin/pip install -r requirements.txt
```

## Python on the site

The site is hosted on Vercel as static files. Vercel runs no Python: the code pages run Python in the
reader's browser through [Pyodide](https://pyodide.org), a build of CPython compiled to WebAssembly.

1. On Vercel, the build command runs `web/build-site.js`, which calls `web/pyodide.js`. That script
   downloads Pyodide 0.29.3 from jsDelivr, together with NumPy, Matplotlib, HiGHS (`highspy`),
   NetworkX and their dependencies, and the pinned PuLP 3.3.0 wheel from PyPI. It checks every file
   against a pinned SHA-256. A mismatch stops the build. This is the one step that uses the network;
   the artifact and the notes still build offline.
2. The files are published under `pyodide/v0.29.3/` on the course site itself, so a reader's browser
   never contacts a third-party server. `vercel.json` serves them with a one-year immutable cache and
   the `application/wasm` content type.
3. Nothing is loaded when the page opens. The first press of **Run** loads the runtime and the
   packages, which takes a few seconds; later runs reuse it.
4. Each program runs in a fresh namespace. PuLP drives HiGHS through `highspy`. Printed output appears
   under the code, and Matplotlib figures are drawn to PNG and shown in place of a window.

The code sent to Python never leaves the reader's browser. A copy of the artifact opened as a local
file (`file://`) makes no request and offers Copy only. For an offline local build, set
`SKIP_PYODIDE=1`; the site then has no runtime, and Run reports that Python could not be loaded.

## Checks

Before a release, the sources pass a chain of checks. Browser checks render every scene and look for
overflow, damaged mathematics and labels that collide with a drawn object, and they drive every
laboratory control in both themes. Python scripts recompute every number the course states. The
teaching solver is tested against SciPy and HiGHS on random small programs and on named hard cases:
degenerate, cycling, redundant, infeasible and unbounded. Text checks enforce the wording rules. The
browser checks run through `build/pw.js`, which locates the local Playwright install (set `PW_PATH`
if it is elsewhere). Report the result a run actually printed, not a remembered one.

## Reporting errors

If you find a mistake in a scene, a figure, a question or a PDF, please open an issue on
[GitHub Issues](https://github.com/huguryildiz/optimization-for-communication-networks/issues). Say
where it is (the scene title or the page number), what is wrong, and, if it is a display problem,
which browser and theme you used. A screenshot helps.

## Conventions

These are fixed for the whole course and stated in the artifact where a reader first meets them.

- Canonical form: maximize `cᵀx` subject to `Ax ≤ b`, `x ≥ 0`.
- Decision variables are non-negative unless a bound says otherwise.
- In a simplex tableau the objective row holds the reduced costs. For a maximization, the solution is
  optimal when no entry of that row is negative.
- A graph is written `G = (V, E)`. An arc `(i, j)` is directed from `i` to `j`; an edge `{i, j}` has
  no direction.

## Design

The visual language, the colour roles of the figures and the figure rules are in
[`DESIGN.md`](DESIGN.md). The audience, purpose and constraints are in [`PRODUCT.md`](PRODUCT.md). The
design is shared with the sibling courses
[Signals and Systems](https://github.com/huguryildiz/signals-and-systems) and
[Digital Communications](https://github.com/huguryildiz/digital-communications); the three read as one
publication.

## Sources

The content is written from the course's own lecture slides. The reference book is Chinneck,
*Practical Optimization: A Gentle Introduction* ([optimization101.org](https://www.optimization101.org)).
It is linked and never quoted, reproduced or redistributed; no figure, wording or worked example is
taken from it.

## Citing

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.25146755.svg)](https://doi.org/10.5281/zenodo.25146755)

Cite the [13 December 2026 snapshot](https://doi.org/10.5281/zenodo.25146756) to identify this exact archive. The [project DOI](https://doi.org/10.5281/zenodo.25146755) covers all versions.

If you use this material in teaching or research, please cite it. The citation metadata is in
[`CITATION.cff`](CITATION.cff), and GitHub's **Cite this repository** button in the repository sidebar
gives it in APA and BibTeX. In BibTeX:

```bibtex
@misc{yildiz_optimization_communication_networks,
  author       = {Y{\i}ld{\i}z, H{\"u}seyin U{\u{g}}ur},
  title        = {Optimization for Communication Networks: An Interactive Lecture Artifact},
  year         = {2026},
  version      = {0.1},
  howpublished = {\url{https://optimization-for-communication-networks.huguryildiz.com/}},
  note         = {Source: \url{https://github.com/huguryildiz/optimization-for-communication-networks}}
}
```

Please cite the version you used. When a new version is released, the version number in
`CITATION.cff` changes with it.

## License

The repository separates original course content from original software.

- **Course content** (scenes, laboratories, code pages, questions, worked solutions, lecture notes,
  figures and the authored material in the generated files) is licensed under
  [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). See `LICENSE-CONTENT`.
- **Software** (the build pipeline, renderer, plotting code, teaching solver, checks, notes pipeline
  and public page) is licensed under the MIT License. See `LICENSE`.
- **Generated HTML files** combine both, plus third-party components, and each part keeps its own
  license.

KaTeX, the backdrop shader on the public page and the Pyodide runtime with its packages keep their
upstream licenses; see `THIRD_PARTY_NOTICES.md`. Material in `source/` is third-party and is covered by
neither project license.

Suggested attribution:

> Hüseyin Uğur Yıldız, *Optimization for Communication Networks*, https://huguryildiz.com/
