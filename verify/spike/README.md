# Code-page solver spike

Checks that the Python stack of the code pages runs in the browser: PuLP driving HiGHS through
`highspy`, on the Pyodide release that `web/pyodide.js` pins. Rerun it whenever a pin changes.

`solver_spike.py` runs one LP, one MILP, one flow model, an infeasible and an unbounded case, a 1 s
time limit and 30 repeated solves, first through PuLP (option 1) and then through `scipy.optimize`
(option 2, needs `scipy` loaded). Natively:

```bash
.venv/bin/python verify/spike/solver_spike.py
```

In a browser: build the runtime with `node web/pyodide.js <dir>/pyodide`, copy
`browser_harness.html` (as `index.html`) and `solver_spike.py` (as `spike.py`) into `<dir>`, serve
`<dir>` on localhost, open the page and call `run()` from the console or from Playwright.

Under a time limit PuLP reports the status `Optimal` while `LpSolution[prob.sol_status]` is
`Solution Found`; the harness prints both.
