/*
 * LP — a small teaching solver: dense-tableau simplex (two-phase and Big-M),
 * Dakin branch and bound, and Balas additive enumeration.
 * Built for small, controlled course examples, not for speed or large models.
 * Size limits: at most 30 variables, 30 constraints, 20 integer variables.
 *
 * Model: { sense:'max'|'min', c, A, rel:['<=','>=','='], b, lb?, ub?, names?, int? }.
 * Design choices:
 *  - Bounds: x = lb + y (finite lb), x = ub - y (lb = -inf, finite ub), x = y+ - y- (free).
 *    A finite upper bound with a finite lower bound becomes an extra '<=' row.
 *  - Rows with negative RHS are flipped; each row is then scaled so that its largest
 *    coefficient has magnitude 1 (row equilibration, option `scale`, default true).
 *    Scaling also rescales the slack columns, so a scaled tableau differs from the hand
 *    tableau and Dantzig may pivot differently; use scale:false to follow the textbook.
 *  - Pricing: rule 'dantzig' (default) picks the most negative reduced cost and switches to
 *    Bland's rule for the rest of the phase after `degenerateStreak` degenerate pivots in a
 *    row (default 10). Rule 'bland' uses Bland's rule from the start. Ratio-test ties always
 *    go to the basic variable with the smallest column index.
 *  - A departed artificial never re-enters the basis.
 *  - Big-M keeps M symbolic: each objective-row entry is a pair (a, b) meaning a*M + b,
 *    compared lexicographically (a first, then b).
 *  - Branch and bound prune order: infeasible, then bound (LP value not strictly better
 *    than the incumbent), then integral. An integral candidate is rounded, re-checked against
 *    every row and bound, and its objective recomputed; if the check fails, the integer
 *    variable with the largest part above feasTol is branched on (parts below feasTol are
 *    treated as round-off and the candidate is accepted).
 *  - An unbounded relaxation with no incumbent starts a feasibility search (same tree, zero
 *    objective): an integer point means 'unbounded' (rational data), none means 'infeasible',
 *    a search stopped by a limit gives 'unbounded_relaxation'.
 *  - Status 'numerical': the entering column has positive entries, all below pivotTol. The
 *    model is badly scaled and outside the teaching scope.
 */
var LP = (function () {
  'use strict';

  // Default tolerances and limits
  var DEFAULTS = {
    rule: 'dantzig',          // 'dantzig' (with Bland fallback) or 'bland'
    degenerateStreak: 10,     // degenerate pivots in a row before switching to Bland
    pivotTol: 1e-9,           // smallest usable pivot element
    feasTol: 1e-9,            // feasibility tolerance (Phase I value, RHS)
    optTol: 1e-9,             // reduced-cost tolerance for optimality
    maxIter: 5000,            // iteration limit over both phases
    scale: true,              // row equilibration (false keeps the hand-computed tableau)
    trace: true               // record tableau snapshots
  };

  // Merge user options over defaults
  function options(opts, defaults) {
    var o = {}, k;
    for (k in defaults) o[k] = defaults[k];
    if (opts) for (k in opts) if (opts[k] !== undefined) o[k] = opts[k];
    return o;
  }

  // Fill a length-n array with value v
  function filled(n, v) {
    var a = [];
    for (var i = 0; i < n; i++) a.push(v);
    return a;
  }

  // Deep copy of a matrix
  function copyMatrix(M) {
    return M.map(function (row) { return row.slice(); });
  }

  // Original-sense objective c·x
  function objective(c, x) {
    var s = 0;
    for (var j = 0; j < c.length; j++) s += c[j] * x[j];
    return s;
  }

  // x satisfies every row and bound within tol scaled by the row size
  function pointFeasible(model, x, lb, ub, tol) {
    for (var i = 0; i < model.A.length; i++) {
      var lhs = 0, size = Math.abs(model.b[i]);
      for (var j = 0; j < x.length; j++) { lhs += model.A[i][j] * x[j]; size += Math.abs(model.A[i][j]); }
      var t = tol * Math.max(1, size), rel = model.rel[i];
      if ((rel === '<=' && lhs > model.b[i] + t) || (rel === '>=' && lhs < model.b[i] - t) ||
          (rel === '=' && Math.abs(lhs - model.b[i]) > t)) return false;
    }
    for (var k = 0; k < x.length; k++) {
      if (x[k] < lb[k] - tol * Math.max(1, Math.abs(lb[k])) || x[k] > ub[k] + tol * Math.max(1, Math.abs(ub[k]))) return false;
    }
    return true;
  }

  /*
   * Build the standard-form data shared by the two-phase and Big-M methods:
   * nonnegative columns y, rows with RHS >= 0, row scaling, slack/surplus/artificial layout.
   */
  function prepare(model, o) {
    var n = model.c.length;
    var lb = model.lb ? model.lb.slice() : filled(n, 0);
    var ub = model.ub ? model.ub.slice() : filled(n, Infinity);
    var names = model.names || model.c.map(function (_, j) { return 'x' + (j + 1); });
    var sgn = model.sense === 'max' ? -1 : 1;   // internal problem is always 'min'

    // Empty bound range: infeasible before any pivoting
    for (var j0 = 0; j0 < n; j0++) if (lb[j0] > ub[j0]) return { infeasible: true };

    // Map each x_j to y columns: x_j = shift_j + sum(sign * y_k)
    var map = [], shift = [], yNames = [], ubRows = [];
    for (var j = 0; j < n; j++) {
      if (isFinite(lb[j])) {
        // x = lb + y, y >= 0
        shift.push(lb[j]);
        map.push([{ k: yNames.length, s: 1 }]);
        yNames.push(lb[j] === 0 ? names[j] : names[j] + "'");
        if (isFinite(ub[j])) ubRows.push({ k: yNames.length - 1, cap: ub[j] - lb[j] });
      } else if (isFinite(ub[j])) {
        // x = ub - y, y >= 0
        shift.push(ub[j]);
        map.push([{ k: yNames.length, s: -1 }]);
        yNames.push(names[j] + "'");
      } else {
        // free variable: x = y+ - y-
        shift.push(0);
        map.push([{ k: yNames.length, s: 1 }, { k: yNames.length + 1, s: -1 }]);
        yNames.push(names[j] + '+', names[j] + '-');
      }
    }
    var ny = yNames.length;

    // Internal min costs on y
    var cost = filled(ny, 0);
    for (var j2 = 0; j2 < n; j2++) {
      map[j2].forEach(function (t) { cost[t.k] += sgn * model.c[j2] * t.s; });
    }

    // Constraint rows on y, shifted RHS
    var rows = [];
    for (var i = 0; i < model.A.length; i++) {
      var a = filled(ny, 0), rhs = model.b[i];
      for (var jj = 0; jj < n; jj++) {
        var v = model.A[i][jj];
        if (v === 0) continue;
        rhs -= v * shift[jj];
        map[jj].forEach(function (t) { a[t.k] += v * t.s; });
      }
      rows.push({ a: a, rel: model.rel[i], b: rhs });
    }
    // Upper-bound rows y_k <= ub - lb
    ubRows.forEach(function (u) {
      var a = filled(ny, 0);
      a[u.k] = 1;
      rows.push({ a: a, rel: '<=', b: u.cap });
    });

    // Flip negative RHS rows, then scale each row by its largest |coefficient|
    rows.forEach(function (r) {
      if (r.b < 0) {
        r.a = r.a.map(function (v) { return -v; });
        r.b = -r.b;
        r.rel = r.rel === '<=' ? '>=' : (r.rel === '>=' ? '<=' : '=');
      }
      if (!o.scale) return;
      var big = 0;
      r.a.forEach(function (v) { big = Math.max(big, Math.abs(v)); });
      if (big > 0) {
        r.a = r.a.map(function (v) { return v / big; });
        r.b /= big;
      }
    });

    // Column layout: y | slack or surplus | artificial
    var m = rows.length, nSlack = 0, nArt = 0;
    rows.forEach(function (r) {
      if (r.rel !== '=') nSlack++;
      if (r.rel !== '<=') nArt++;
    });
    var N = ny + nSlack + nArt;
    var T = [], basis = [], colNames = yNames.slice(), isArt = filled(N, false);
    var sCol = ny, aCol = ny + nSlack, artScale = filled(N, 1);
    for (var s = 0; s < nSlack; s++) colNames.push('s' + (s + 1));
    for (var t = 0; t < nArt; t++) colNames.push('a' + (t + 1));
    rows.forEach(function (r) {
      var row = filled(N + 1, 0);
      for (var k = 0; k < ny; k++) row[k] = r.a[k];
      row[N] = r.b;
      if (r.rel === '<=') {
        // slack is basic
        row[sCol] = 1; basis.push(sCol); sCol++;
      } else {
        // surplus (for '>='), artificial is basic
        if (r.rel === '>=') { row[sCol] = -1; sCol++; }
        row[aCol] = 1; isArt[aCol] = true; artScale[aCol] = Math.max(1, r.b); basis.push(aCol); aCol++;
      }
      T.push(row);
    });
    var fullCost = filled(N, 0);
    for (var q = 0; q < ny; q++) fullCost[q] = cost[q];

    return {
      n: n, ny: ny, m: m, N: N, T: T, basis: basis, colNames: colNames, isArt: isArt,
      cost: fullCost, map: map, shift: shift, nArt: nArt, artScale: artScale
    };
  }

  // Pivot the tableau (and objective rows) on element (r, q); zero out tiny entries
  function pivot(T, objRows, basis, r, q) {
    var W = T[r].length, p = T[r][q];
    for (var j = 0; j < W; j++) T[r][j] /= p;
    T[r][q] = 1;
    var all = T.concat(objRows);
    for (var i = 0; i < all.length; i++) {
      if (all[i] === T[r]) continue;
      var f = all[i][q];
      if (f === 0) continue;
      for (var k = 0; k < W; k++) {
        all[i][k] -= f * T[r][k];
        if (Math.abs(all[i][k]) < 1e-13) all[i][k] = 0;
      }
      all[i][q] = 0;
    }
    basis[r] = q;
  }

  // Reduced-cost row for costs `cost` and the current basis: d = c - c_B B^-1 A, last = -z
  function priceRow(T, basis, cost) {
    var W = T[0] ? T[0].length : cost.length + 1;
    var d = filled(W, 0);
    for (var j = 0; j < cost.length; j++) d[j] = cost[j];
    for (var i = 0; i < T.length; i++) {
      var cb = cost[basis[i]];
      if (cb === 0) continue;
      for (var k = 0; k < W; k++) d[k] -= cb * T[i][k];
    }
    return d;
  }

  // Ratio test on column q; ties go to the smallest basic column index. Returns row, -1 (no positive entry) or -2 (only tiny ones).
  function ratioTest(T, basis, q, o) {
    if (!T.length) return -1;
    var W = T[0].length, best = -1, bestRatio = Infinity, tiny = false, tinyRatio = Infinity;
    for (var i = 0; i < T.length; i++) {
      // positive but unusable pivot entries are remembered, with the step each would allow
      if (T[i][q] > 0 && T[i][q] <= o.pivotTol) {
        tiny = true;
        tinyRatio = Math.min(tinyRatio, Math.max(T[i][W - 1], 0) / T[i][q]);
      }
      if (T[i][q] <= o.pivotTol) continue;
      var ratio = Math.max(T[i][W - 1], 0) / T[i][q];
      if (best < 0) { best = i; bestRatio = ratio; continue; }
      var tie = Math.abs(ratio - bestRatio) <= 1e-12 * (1 + bestRatio);
      if (ratio < bestRatio && !tie) { best = i; bestRatio = ratio; }
      else if (tie && basis[i] < basis[best]) { best = i; bestRatio = Math.min(ratio, bestRatio); }
    }
    // -2: a skipped tiny entry would allow a shorter step than the chosen row (or no row is usable),
    // so neither unboundedness nor the chosen pivot can be trusted
    if (tiny && (best < 0 || tinyRatio < bestRatio)) return -2;
    return best;
  }

  // Snapshot for the stepper lab
  function snapshot(st, phase, enter, leaveRow, extra) {
    var s = {
      iteration: st.iterations, phase: phase,
      columns: st.colNames.slice(),
      basis: st.basis.map(function (k) { return st.colNames[k]; }),
      tableau: copyMatrix(st.T),
      entering: enter >= 0 ? st.colNames[enter] : null,
      leaving: leaveRow >= 0 ? st.colNames[st.basis[leaveRow]] : null,
      pivotRow: leaveRow, pivotCol: enter
    };
    if (extra) for (var k in extra) s[k] = extra[k];
    return s;
  }

  /*
   * Primal simplex loop on state st. `less(j)` says column j has a negative reduced cost,
   * `cmp(j, k)` < 0 if column j is more negative than k (Dantzig choice).
   * Returns 'optimal' | 'unbounded' | 'numerical' | 'iteration_limit' (| 'infeasible' via stopCheck).
   */
  function simplex(st, phase, o, less, cmp, snap, stopCheck) {
    var useBland = o.rule === 'bland', streak = 0;
    while (true) {
      // Early stop hook (Big-M infeasibility test)
      if (stopCheck && stopCheck()) return 'infeasible';
      // Choose the entering column
      var q = -1;
      for (var j = 0; j < st.N; j++) {
        if (!st.allowed[j] || !less(j)) continue;
        if (q < 0) { q = j; if (useBland) break; }
        else if (cmp(j, q) < 0) q = j;
      }
      if (q < 0) { if (o.trace) st.trace.push(snap(phase, -1, -1)); return 'optimal'; }
      // Choose the leaving row
      var r = ratioTest(st.T, st.basis, q, o);
      if (o.trace) st.trace.push(snap(phase, q, r));
      if (r === -2) return 'numerical';
      if (r < 0) return 'unbounded';
      if (st.iterations >= o.maxIter) return 'iteration_limit';
      // Track degenerate streaks for the Bland fallback
      var W = st.T[0].length;
      if (st.T[r][W - 1] / st.T[r][q] <= o.feasTol) streak++; else streak = 0;
      if (!useBland && streak >= o.degenerateStreak) useBland = true;
      // Departed artificials never come back
      if (st.isArt[st.basis[r]]) st.allowed[st.basis[r]] = false;
      pivot(st.T, st.objRows, st.basis, r, q);
      st.T[r][W - 1] = Math.max(st.T[r][W - 1], 0);
      st.iterations++;
    }
  }

  // Read x (original variables) from a final tableau
  function extract(P, st) {
    var W = st.T.length ? st.T[0].length : 1;
    var y = filled(P.N, 0);
    for (var i = 0; i < st.T.length; i++) y[st.basis[i]] = st.T[i][W - 1];
    return P.map.map(function (terms, j) {
      var v = P.shift[j];
      terms.forEach(function (t) { v += t.s * y[t.k]; });
      return v;
    });
  }

  // Package a result
  function result(status, model, x, iterations, trace) {
    return {
      status: status,
      x: x,
      obj: x ? objective(model.c, x) : null,
      iterations: iterations,
      trace: trace
    };
  }

  // Basic state object around a prepared model
  function makeState(P) {
    return {
      T: P.T, basis: P.basis, colNames: P.colNames, isArt: P.isArt, N: P.N,
      allowed: filled(P.N, true), objRows: [], iterations: 0, trace: []
    };
  }

  /*
   * Two-phase simplex. Phase I minimizes the sum of artificials; zero-level basic
   * artificials are pivoted out, rows where that fails are dropped as redundant.
   */
  function solve(model, opts) {
    var o = options(opts, DEFAULTS);
    var P = prepare(model, o);
    if (P.infeasible) return result('infeasible', model, null, 0, []);
    var st = makeState(P);
    var snap = function (phase, q, r, extra) { return snapshot(st, phase, q, r, extra); };
    var W = P.N + 1;

    // Phase I (only if artificials exist)
    if (P.nArt > 0) {
      var cost1 = P.isArt.map(function (a) { return a ? 1 : 0; });
      st.objRows = [priceRow(st.T, st.basis, cost1)];
      var less1 = function (j) { return st.objRows[0][j] < -o.optTol; };
      var cmp1 = function (j, k) { return st.objRows[0][j] - st.objRows[0][k]; };
      var snap1 = function (ph, q, r) { return snap(ph, q, r, { objective: st.objRows[0].slice() }); };
      var s1 = simplex(st, 1, o, less1, cmp1, snap1);
      if (s1 !== 'optimal') return result(s1, model, null, st.iterations, st.trace);
      // Infeasible if any artificial stays basic above tolerance, judged on its own row's scale
      for (var ia = 0; ia < st.T.length; ia++) {
        var ka = st.basis[ia];
        if (P.isArt[ka] && st.T[ia][W - 1] > o.feasTol * P.artScale[ka]) {
          return result('infeasible', model, null, st.iterations, st.trace);
        }
      }
      // Drive zero-level artificials out of the basis, or drop their rows
      for (var i = st.T.length - 1; i >= 0; i--) {
        if (!P.isArt[st.basis[i]]) continue;
        var q = -1, big = o.pivotTol;
        for (var j = 0; j < P.N; j++) {
          if (P.isArt[j]) continue;
          if (Math.abs(st.T[i][j]) > big) { big = Math.abs(st.T[i][j]); q = j; }
        }
        if (q >= 0) {
          // degenerate pivot (RHS is zero), negative pivot element is fine
          st.T[i][W - 1] = 0;
          if (o.trace) st.trace.push(snap(1, q, i, { objective: st.objRows[0].slice(), note: 'drive out artificial' }));
          pivot(st.T, st.objRows, st.basis, i, q);
        } else {
          // redundant row: no nonzero entry outside artificial columns
          if (o.trace) st.trace.push(snap(1, -1, i, { objective: st.objRows[0].slice(), note: 'drop redundant row' }));
          st.T.splice(i, 1);
          st.basis.splice(i, 1);
        }
      }
      // Remove all artificial columns from the tableau
      var keep = [];
      for (var c = 0; c < W; c++) if (c === W - 1 || !P.isArt[c]) keep.push(c);
      st.T = st.T.map(function (row) { return keep.map(function (c2) { return row[c2]; }); });
      var newIndex = filled(P.N, -1);
      keep.forEach(function (c2, idx) { if (c2 < P.N) newIndex[c2] = idx; });
      st.basis = st.basis.map(function (k) { return newIndex[k]; });
      st.colNames = keep.slice(0, -1).map(function (c2) { return P.colNames[c2]; });
      st.N = keep.length - 1;
      st.isArt = filled(st.N, false);
      st.allowed = filled(st.N, true);
      P.cost = keep.slice(0, -1).map(function (c2) { return P.cost[c2]; });
      // Remap y positions for extraction
      var oldMap = P.map;
      P.map = oldMap.map(function (terms) {
        return terms.map(function (t) { return { k: newIndex[t.k], s: t.s }; });
      });
      P.N = st.N;
    }

    // Phase II on the original costs
    st.objRows = [priceRow(st.T, st.basis, P.cost)];
    var less2 = function (j) { return st.objRows[0][j] < -o.optTol; };
    var cmp2 = function (j, k) { return st.objRows[0][j] - st.objRows[0][k]; };
    var snap2 = function (ph, q2, r2) { return snap(ph, q2, r2, { objective: st.objRows[0].slice() }); };
    var s2 = simplex(st, 2, o, less2, cmp2, snap2);
    if (s2 !== 'optimal') return result(s2, model, null, st.iterations, st.trace);
    return result('optimal', model, extract(P, st), st.iterations, st.trace);
  }

  /*
   * Big-M method with symbolic M. Objective row = pair of rows (M part, constant part);
   * a column prices out negative if its M part < 0, or its M part is 0 and its constant
   * part < 0. If no column has a negative M part while an artificial is still basic at a
   * positive level, the problem is infeasible.
   */
  function bigM(model, opts) {
    var o = options(opts, DEFAULTS);
    var P = prepare(model, o);
    if (P.infeasible) return result('infeasible', model, null, 0, []);
    var st = makeState(P);
    var W = P.N + 1;
    // Costs: artificial = 1*M + 0, others = 0*M + c
    var costM = P.isArt.map(function (a) { return a ? 1 : 0; });
    st.objRows = [priceRow(st.T, st.basis, costM), priceRow(st.T, st.basis, P.cost)];
    var tol = o.optTol;
    // Lexicographic sign test and comparison of (M, const) pairs
    var less = function (j) {
      var a = st.objRows[0][j], b = st.objRows[1][j];
      return a < -tol || (Math.abs(a) <= tol && b < -tol);
    };
    var cmp = function (j, k) {
      var da = st.objRows[0][j] - st.objRows[0][k];
      if (Math.abs(da) > tol) return da;
      return st.objRows[1][j] - st.objRows[1][k];
    };
    // Infeasible: M part optimal but an artificial still positive
    var stopCheck = function () {
      for (var j = 0; j < st.N; j++) if (st.allowed[j] && st.objRows[0][j] < -tol) return false;
      for (var i = 0; i < st.T.length; i++) {
        if (P.isArt[st.basis[i]] && st.T[i][W - 1] > o.feasTol) return true;
      }
      return false;
    };
    var snapB = function (ph, q, r) {
      return snapshot(st, ph, q, r, { objectiveM: st.objRows[0].slice(), objectiveC: st.objRows[1].slice() });
    };
    var s = simplex(st, 'bigM', o, less, cmp, snapB, stopCheck);
    if (s === 'infeasible' && o.trace) st.trace.push(snapB('bigM', -1, -1));
    if (s !== 'optimal') return result(s, model, null, st.iterations, st.trace);
    return result('optimal', model, extract(P, st), st.iterations, st.trace);
  }

  /*
   * Dakin branch and bound. Each processed node is recorded in processing order.
   * Children: x_j <= floor(v) is created before x_j >= ceil(v); DFS takes the '<=' child
   * first, BFS is FIFO, best-first takes the best parent bound (ties: creation order).
   */
  function branchAndBound(model, opts) {
    var o = options(opts, {
      nodeSelection: 'dfs', branchRule: 'first', intTol: 1e-6,
      nodeLimit: 10000, timeLimitMs: Infinity, lp: null
    });
    var lpOpts = options(o.lp, DEFAULTS);
    lpOpts.trace = false;
    var n = model.c.length;
    var isInt = model.int || filled(n, false);
    var sgn = model.sense === 'max' ? 1 : -1;   // sgn*(a-b) > 0 means a is better
    var lb0 = model.lb ? model.lb.slice() : filled(n, 0);
    var ub0 = model.ub ? model.ub.slice() : filled(n, Infinity);
    // Integer variables get integer bounds
    for (var j = 0; j < n; j++) {
      if (!isInt[j]) continue;
      if (isFinite(lb0[j])) lb0[j] = Math.ceil(lb0[j] - o.intTol);
      if (isFinite(ub0[j])) ub0[j] = Math.floor(ub0[j] + o.intTol);
    }
    var start = Date.now(), seq = 0;
    var pending = [{ parent: null, depth: 0, branch: null, lb: lb0, ub: ub0, key: null, seq: seq++ }];
    var nodes = [], incumbent = null, incX = null, status = null;

    // Pick the next pending node per the selection policy
    function pop() {
      if (o.nodeSelection === 'dfs') return pending.pop();
      if (o.nodeSelection === 'bfs') return pending.shift();
      var best = 0;
      for (var i = 1; i < pending.length; i++) {
        var a = pending[i], b = pending[best];
        if (sgn * (a.key - b.key) > 0 || (a.key === b.key && a.seq < b.seq)) best = i;
      }
      return pending.splice(best, 1)[0];
    }

    // Fractional part distance from the nearest integer
    function frac(v) { return Math.abs(v - Math.round(v)); }

    while (pending.length) {
      // Stop on node or time limit
      if (nodes.length >= o.nodeLimit) { status = 'node_limit'; break; }
      if (Date.now() - start > o.timeLimitMs) { status = 'time_limit'; break; }
      var nd = pop();
      var sub = {
        sense: model.sense, c: model.c, A: model.A, rel: model.rel, b: model.b,
        lb: nd.lb, ub: nd.ub, names: model.names
      };
      var lp = solve(sub, lpOpts);
      var node = {
        id: nodes.length, parent: nd.parent, depth: nd.depth, branch: nd.branch,
        bounds: { lb: nd.lb.slice(), ub: nd.ub.slice() },
        lpStatus: lp.status, lpObj: lp.obj, x: lp.x,
        prune: null, branchedOn: null, incumbentAfter: null
      };
      nodes.push(node);
      // LP trouble: unbounded relaxation, numerical trouble or iteration limit stops the search
      if (lp.status !== 'optimal' && lp.status !== 'infeasible') {
        node.incumbentAfter = incumbent;
        status = lp.status;
        break;
      }
      if (lp.status === 'infeasible') {
        // prune 1: infeasible
        node.prune = 'infeasible';
      } else if (incumbent !== null && !(sgn * (lp.obj - incumbent) > 1e-9 * Math.max(1, Math.abs(incumbent)))) {
        // prune 2: bound not strictly better than the incumbent
        node.prune = 'bound';
      } else {
        // rounded candidate: integer variables rounded, re-checked against rows and bounds
        var xr = lp.x.map(function (v, q) { return isInt[q] ? Math.round(v) : v; });
        var roundOk = pointFeasible(model, xr, nd.lb, nd.ub, lpOpts.feasTol);
        // find a fractional integer variable (part above intTol) by the branch rule
        var bj = -1, bestF = -1, k, f;
        for (k = 0; k < n; k++) {
          if (!isInt[k]) continue;
          f = frac(lp.x[k]);
          if (f <= o.intTol) continue;
          if (o.branchRule === 'first') { bj = k; break; }
          if (f > bestF + 1e-12) { bestF = f; bj = k; }
        }
        // rounding failed: branch on the largest part above feasTol (smaller parts are round-off)
        if (bj < 0 && !roundOk) {
          for (k = 0; k < n; k++) {
            if (!isInt[k]) continue;
            f = frac(lp.x[k]);
            if (f > lpOpts.feasTol && f > bestF + 1e-12) { bestF = f; bj = k; }
          }
        }
        if (bj < 0) {
          // prune 3: integral, new incumbent
          node.prune = 'integral';
          incX = xr;
          incumbent = objective(model.c, xr);
        } else {
          // branch: '<=' child then '>=' child
          node.branchedOn = bj;
          var v = lp.x[bj];
          var ubL = nd.ub.slice(); ubL[bj] = Math.floor(v);
          var lbR = nd.lb.slice(); lbR[bj] = Math.ceil(v);
          var down = { parent: node.id, depth: nd.depth + 1, branch: { 'var': bj, dir: '<=', value: v }, lb: nd.lb.slice(), ub: ubL, key: lp.obj, seq: seq++ };
          var up = { parent: node.id, depth: nd.depth + 1, branch: { 'var': bj, dir: '>=', value: v }, lb: lbR, ub: nd.ub.slice(), key: lp.obj, seq: seq++ };
          // DFS stack: push '>=' first so '<=' is explored first
          if (o.nodeSelection === 'dfs') pending.push(up, down);
          else pending.push(down, up);
        }
      }
      node.incumbentAfter = incumbent;
    }
    if (status === null) status = incumbent === null ? 'infeasible' : 'optimal';
    var out = { status: status, x: incX, obj: incumbent, nodes: nodes };
    if (status === 'unbounded') {
      out.obj = null;
      if (incumbent === null) {
        // settle integer feasibility with a zero-objective search
        var zero = {}, key;
        for (key in model) zero[key] = model[key];
        zero.c = filled(n, 0);
        var fs = branchAndBound(zero, opts);
        out.feasibility = { status: fs.status, obj: fs.obj, nodes: fs.nodes };
        out.x = fs.x;
        out.status = fs.status === 'optimal' ? 'unbounded'
          : (fs.status === 'infeasible' ? 'infeasible' : 'unbounded_relaxation');
      } else {
        out.x = null;
      }
    }
    return out;
  }

  /*
   * Balas additive algorithm for pure binary problems.
   * Transformation: max -> min by negating c; every x_j with c_j < 0 is complemented
   * (x_j = 1 - y_j), so all costs become >= 0 (constant and RHS adjusted); '>=' rows are
   * negated and '=' rows split into two '<=' rows. Then: depth-first, set a variable to 1
   * before 0; fathom a node when its partial solution is feasible (free variables = 0 is
   * the cheapest completion), when no completion can be feasible, or when its cost plus the
   * cheapest helpful free variable cannot beat the incumbent. Bounds lb/ub are honoured:
 * lb = ub fixes a variable at the root, an empty range makes the problem infeasible.
   */
  function balas(model, opts) {
    var o = options(opts, { nodeLimit: 100000 });
    var n = model.c.length, sgn = model.sense === 'max' ? -1 : 1;
    // Min costs; complement negative-cost variables
    var cost = model.c.map(function (v) { return sgn * v; });
    var comp = cost.map(function (v) { return v < 0; });
    var constant = 0;
    cost = cost.map(function (v, j) { if (comp[j]) { constant += v; return -v; } return v; });
    // Rows in '<=' form on y
    var rows = [];
    model.A.forEach(function (a, i) {
      var r = a.slice(), b = model.b[i];
      for (var j = 0; j < n; j++) if (comp[j]) { b -= r[j]; r[j] = -r[j]; }
      if (model.rel[i] !== '>=') rows.push({ a: r, b: b });
      if (model.rel[i] !== '<=') rows.push({ a: r.map(function (v) { return -v; }), b: -b });
    });
    // Variable order: cheapest first (ties: index)
    var order = cost.map(function (_, j) { return j; });
    order.sort(function (p, q) { return cost[p] - cost[q] || p - q; });

    var nodes = [], best = Infinity, bestY = null, status = null;
    // y_j fixed: 1, 0, or undefined (free); explicit stack for determinism
    // Bounds: lb/ub clipped to [0,1]; an empty range is infeasible, lb = ub fixes the variable
    var fix0 = {}, emptyRange = false;
    for (var jb = 0; jb < n; jb++) {
      var lo = Math.max(0, Math.ceil(model.lb ? model.lb[jb] : 0));
      var hi = Math.min(1, Math.floor(model.ub ? model.ub[jb] : 1));
      if (lo > hi) emptyRange = true;
      else if (lo === hi) fix0[jb] = comp[jb] ? 1 - lo : lo;   // fixed value in y
    }
    var stack = emptyRange ? [] : [{ parent: null, depth: 0, fix: fix0, branch: null }];
    while (stack.length) {
      if (nodes.length >= o.nodeLimit) { status = 'node_limit'; break; }
      var nd = stack.pop();
      var y = filled(n, 0), free = [];
      order.forEach(function (j) { if (nd.fix[j] === undefined) free.push(j); else y[j] = nd.fix[j]; });
      var z = objective(cost, y);
      // Slacks of each row with free variables at 0
      var slack = rows.map(function (r) { return r.b - objective(r.a, y); });
      var node = {
        id: nodes.length, parent: nd.parent, depth: nd.depth, branch: nd.branch,
        ones: order.filter(function (j) { return nd.fix[j] === 1; }),
        zeros: order.filter(function (j) { return nd.fix[j] === 0; }),
        cost: z, fathom: null, branchedOn: null, incumbentAfter: null
      };
      nodes.push(node);
      var violated = [];
      slack.forEach(function (s, i) { if (s < -1e-9) violated.push(i); });
      if (violated.length === 0) {
        // feasible completion: free variables at 0
        node.fathom = 'feasible';
        if (z < best - 1e-9) { best = z; bestY = y.slice(); }
      } else if (rows.some(function (r, i) {
        var reach = slack[i];
        free.forEach(function (j) { if (r.a[j] < 0) reach -= r.a[j]; });
        return reach < -1e-9;
      })) {
        // no completion can satisfy some row
        node.fathom = 'infeasible';
      } else {
        // helpful free variables reduce some violated row
        var helpful = free.filter(function (j) {
          return violated.some(function (i) { return rows[i].a[j] < 0; });
        });
        var minC = Infinity;
        helpful.forEach(function (j) { minC = Math.min(minC, cost[j]); });
        if (helpful.length === 0) node.fathom = 'infeasible';
        else if (z + minC >= best - 1e-9) node.fathom = 'bound';
        else {
          // branch on the first helpful free variable: '1' explored before '0'
          var bj = helpful[0];
          node.branchedOn = bj;
          var f0 = {}, f1 = {}, k;
          for (k in nd.fix) { f0[k] = nd.fix[k]; f1[k] = nd.fix[k]; }
          f0[bj] = 0; f1[bj] = 1;
          stack.push({ parent: node.id, depth: nd.depth + 1, fix: f0, branch: { 'var': bj, value: 0 } });
          stack.push({ parent: node.id, depth: nd.depth + 1, fix: f1, branch: { 'var': bj, value: 1 } });
        }
      }
      node.incumbentAfter = best === Infinity ? null : sgn * (best + constant);
    }
    if (status === null) status = bestY ? 'optimal' : 'infeasible';
    // Map back: x_j = 1 - y_j for complemented variables
    var x = bestY ? bestY.map(function (v, j) { return comp[j] ? 1 - v : v; }) : null;
    return {
      status: status, x: x, obj: x ? objective(model.c, x) : null, nodes: nodes,
      transform: { complemented: comp, constant: constant, costs: cost, rows: rows }
    };
  }

  return { solve: solve, bigM: bigM, branchAndBound: branchAndBound, balas: balas, DEFAULTS: DEFAULTS };
})();

// Node export
if (typeof module !== 'undefined' && module.exports) module.exports = LP;
