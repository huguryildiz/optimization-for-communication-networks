---
paths:
  - "build/**/*"
  - "notes/**/*"
  - "verify/**/*"
  - "tools/**/*"
  - "web/**/*"
  - "dist/**/*"
---

# Build and verification

`build/` and `notes/` must remain siblings at the repository root. `dist/` is generated; never
hand-edit it. `build/build.js` finds `build/src/[78][1-9]_*.js` and `9[1-9]_*.js`, but
`build/src/99_tail.html` assembles scene order. Add any new `SCENES_M*`, `LABS_M*`, or `DRILL_M*`
array there. Version bumps change `CONTENT.META` in `80_content_core.js`.

Python is the arm64 venv at `.venv/` (Homebrew Python 3.12). Never the x86_64 anaconda `python3`. The
packages are pinned in `requirements.txt`: numpy, scipy, highspy, `pulp==3.3.0` and networkx.
`source/` is gitignored and must be present locally before anything that reads it can be built or
checked.

## Build commands

```bash
cd build  && node build.js          # the artifact -> dist/Optimization_for_Communication_Networks.html
cd notes  && node build.js          # the lecture notes HTML
cd build  && node pw.js ../notes/topdf.js   # every edition to PDF
```

Run `git status` before any generated write. The tree is shared; preserve unrelated changes and stage
by explicit path. Verify a generated diff before committing. The artifact build is byte-reproducible:
building twice from unchanged sources leaves `git status` clean, so a diff nobody authored means
something is wrong.

## The gate chain

Routine edits (styling, wording, a single figure) need only a rebuild and a screenshot. Run the full
chain before a release, after a change to mathematics or laboratory logic, or when the owner asks.
Start with the syntax check; a parse error can make later gate failures misleading. Report the numbers
a run actually printed; do not substitute an old baseline.

```bash
node --check build/src/7*.js build/src/8*.js build/src/9*.js   # not a gate; runs first
cd build && node pw.js qa.js                 # 0 errors, 0 overflow, nothing under `dense`
cd build && node pw.js labtest.js            # ERRORS: none, options=0
cd build && node pw.js textclash.js          # TOTAL COLLISIONS: 0
cd build && node pw.js mathscan.js           # SCENES WITH MATH DAMAGE: 0 / N
cd build && node pw.js ../notes/mathscan.js  # LITERAL MATH IN NOTES: 0, KATEX ERRORS: 0
cd build && node pw.js labwalk.js            # PROBLEMS: none
cd build && node pw.js seccheck.js           # PROBLEMS: none
cd verify && ../.venv/bin/python verify_lp.py       # N passed, 0 failed: the teaching solver
cd verify && for m in 1 2 3 4 5 6 7 8; do ../.venv/bin/python verify_m$m.py; \
  ../.venv/bin/python drills_m$m.py; done          # each: N passed, 0 failed
cd verify && ../.venv/bin/python code_check.py      # N passed, 0 failed: code pages, native
cd verify && ../.venv/bin/python verify_cover.py    # N passed, 0 failed: Figure 1 of the cover
node web/pyodide.js <dir>/pyodide && \
  node verify/code_pyodide.js <dir>/pyodide/v0.29.3 # N passed, 0 failed: code pages in Pyodide
.venv/bin/python tools/rule_check.py "build/src/8[1-9]_scenes*.js" \
  "build/src/9[2-8]_drill_m*.js" "build/src/91_*.js" "build/src/70_labs.js" \
  "build/src/7[1-9]_labs*.js" "notes/src/*.js"       # TOTAL VIOLATIONS: 0
```

For the local edit loop, use `cd build && node pw.js labwalk.js --smoke` to check every laboratory in
both themes with a representative control state, skipping the full pager and endpoint sweep. Use
`cd build && node pw.js labwalk.js --labs=A,B` when a change is limited to selected laboratories. The
unqualified `labwalk.js` command remains the release gate.

`verify_lp.py` tests `build/src/41_lp.js`, the teaching solver the laboratories call, against
SciPy and HiGHS: random small linear programs and named hard cases (degenerate, a known cycling
example, redundant equality, infeasible, unbounded). For branch and bound it checks every node, not
only the final objective: the relaxation bound, the branching split, the incumbent and the reason each
node is pruned. Small binary problems are also checked by full enumeration. The script drives the
solver through `verify/lp_trace.js`. A check is written independently of the code it checks; porting
the solver into the gate makes the gate verify itself. Every new numerical result a scene, a
laboratory or a practice question states needs a PASS/FAIL line in `verify/`. Scenes and
laboratories are checked by `verify_m<N>.py`, practice questions by `drills_m<N>.py`, and code
pages twice: `code_check.py` runs every program with the venv's packages, and `code_pyodide.js`
runs it in the Pyodide runtime the site ships, with its package versions and the repacked PuLP wheel.

**Models next to prose.** A scene, practice question or laboratory case that solves a model carries
it in machine-readable form beside its text: `checks:[{label, model:{sense, c, cons:[{a, rel, b}],
free, int}, ans:{status, x | xs, z, corners, range:{j, lo, hi}}, text:{model, obj, cons, x, z,
corners}}]` (a laboratory: `ans` on each case, exposed as `LABS.<id>.cases`). `verify/extract.js`
loads the content files with stubs and prints every item's `checks` and the plain text of its
blocks. `verify/modelcheck.py` re-solves each model (exact corners for two variables, HiGHS
otherwise), compares the result with `ans`, and checks that the model and every stated number
appear in the item's own text; `text:{…:false}` skips a field the prose does not state. A module's
`verify_m<N>.py` and `drills_m<N>.py` call `modelcheck.load('M<N>')` and `run_all`, then check only
the derived numbers a model cannot give. Generate a number in prose from the data where practical
(the M2 corner table is built from its corner list). Test the guard by running a script with
`--swap <file>=<changed copy>`: a changed coefficient must make it fail.

After the PDFs are built, sweep them — no gate reads a rendering:

```bash
pdftotext -layout dist/Lecture_Notes.pdf - | grep -nE '\$[^$]+\$|\\\\[a-zA-Z]+'   # no output
cd build && node pw.js shot.js                                                    # then look
```

## The phone layout — a separate sweep

`body[data-layout]` chooses between the fixed 1920×1080 stage and a fluid phone/tablet column; see
`DESIGN.md` for the mechanism. Phones and tablets held upright get the column; a tablet on its side
gets the wide stage, the same as a desktop. None of the gates above reads the phone layout. When
anything in `10_style.css`, `40_core.js`, `90_app.js`, a scene or a laboratory is touched, also run:

```bash
cd build && node pw.js mcheck.js              # PAGE SCROLLS SIDEWAYS / SPILLED / TARGETS: none
cd build && node pw.js mcheck.js --w=320 --h=568
cd build && node pw.js mcheck.js --w=844 --h=390     # a phone on its side
cd build && node pw.js mcheck.js --w=820 --h=1180    # a tablet upright
cd build && node pw.js mcheck.js --w=768 --h=1024    # a small tablet upright
cd build && node pw.js mcheck.js --w=1180 --h=820    # a tablet on its side: LAYOUT wide, no sideways
                                                     # scroll or spill; TARGETS is a phone check, skip it
cd build && node pw.js mshot.js               # then look — scenes and the drawer, search, notation, map
```

## Advisory tools, not yet in the release chain

`build/slidebudget.js` counts figures and tabbed cards on every `slide:true` scene against the budget
in `DESIGN.md` and lists the slides outside it; run it after converting a module. `build/fitlist.js`
prints the fit factor of every slide scene and flags any under 0.90. Neither is one of the required
gates above; run them by hand when a module is written or restyled.

## Site

`web/` holds the public landing page and `web/build-site.js`, which assembles the published site in
`site/` (gitignored). The script runs the artifact and notes builds, then copies the artifact with
the instructor edition removed in memory: `{t:'instr'}` blocks, `src` and `teach` fields, and the
one line that fixes the artifact to the instructor copy. It must not modify `build/src` or overwrite
`dist/`, and each transform asserts its hit count, so a source edit that breaks a match stops the
build. `web/pyodide.js` fetches the pinned Pyodide runtime (v0.29.3) into `site/pyodide/`, with numpy,
matplotlib, highspy, networkx and their dependencies, and fetches the pinned PuLP wheel
(`pulp-3.3.0-py3-none-any.whl`); it checks every file against a pinned SHA-256 (`SKIP_PYODIDE=1`
skips it offline). After a site rebuild, run `cd
build && node pw.js ../web/sitecheck.js`; it walks the sanitised artifact, the cover links and the
four HTML editions. `vercel.json` and `.vercelignore` say what the host builds and serves;
`.vercelignore` replaces `.gitignore` for the upload rather than adding to it, so anything that must
stay off the host is named there even when git already ignores it.

## Code pages

Code pages are Python only. A program builds its model with PuLP and solves it with
`pulp.HiGHS(msg=False, threads=1)`, which drives HiGHS through `highspy` inside Pyodide. Use the API
solver, not `HiGHS_CMD`, which needs a binary the browser does not have. The default CBC solver cannot
run in the browser either.

Known trap: under a time limit PuLP reports `LpStatus` `'Optimal'` while the solution may only be
feasible. `pulp.LpSolution[prob.sol_status]` then reads `'Solution Found'`. A code page that sets a
time limit prints `sol_status` as well as the status, and says in its text which one it means.

A laboratory does not use Python. It calls `build/src/41_lp.js` (dense two-phase simplex, symbolic
Big-M, Dakin branch and bound, Balas enumeration), which is meant for small, controlled teaching
examples only. Each laboratory states its size limits in variables, constraints and binaries. The
solver uses explicit pivot, feasibility and integrality tolerances, an iteration limit and Bland's rule
against cycling. A size beyond those limits is not a case for raising them quietly: change the example,
or move the laboratory to a worker with a time and node limit, and re-run `verify_lp.py`.

## Shared engine

`build/src/40_core.js` is byte-identical across `signals-and-systems`, `digital-communications` and
this repository. Check it with `cmp` against the siblings before and after any edit, and after any
sync. A fix to shared machinery goes into all three in the same session (`CLAUDE.md`).
`quantum-computing` carries the same `40_core.js`; include it in the `cmp` check.

## Traps

- `node --check` takes one file at a time; `node --check build/src/*.js` checks only the first match
  and silently ignores the rest. Loop over the glob, or use the multi-glob form shown above.
- A `const` at the top level of a classic script is not a property of `window`. A probe reading
  `window.LABS` finds nothing and reports a laboratory missing that is actually present.
- Never run a blanket search-and-replace over `build/src/*.js`. A backslash means one thing in
  JavaScript and another inside a TeX string.
- Commit sources and any rebuilt `dist/` file together, never in separate commits, and only when the
  owner asks.
