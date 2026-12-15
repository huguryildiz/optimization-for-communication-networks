// Re-solves the network models of the Ch. 6b slides with the course solver build/src/41_lp.js.
// Run from the repo root: node slides/src/ch6b/check_ch6b.js
const LP = require('../../../build/src/41_lp.js');
const I = Infinity;
// a min-cost flow model: arcs [tail, head, lower, upper, cost], balance out - in = b
function mcf(nodes, arcs, b) {
  return {sense: 'min', c: arcs.map(a => a[4]), A: nodes.map(v => arcs.map(a => (a[0] === v ? 1 : 0) - (a[1] === v ? 1 : 0))),
          rel: nodes.map(() => '='), b: nodes.map(v => b[v] || 0), lb: arcs.map(a => a[2]), ub: arcs.map(a => a[3] == null ? I : a[3])};
}
const F4 = [['A','B',0,null,0],['A','C',0,6,0],['A','D',0,3,2.5],['B','D',4,null,3.7],['C','D',0,null,0.5]];
const f4 = (sell, dem, lbd) => mcf(['A','B','C','D','O'], F4.map(a => a[0]+a[1] === 'BD' ? ['B','D',lbd,null,3.7] : a)
  .concat([['O','A',0,12,5],['C','O',0,4,-sell],['D','O',dem,dem,0]]), {});
// transportation: rows <= s, = d
function tp(s, d, c, eq) {
  const v = []; c.forEach((r, i) => r.forEach((x, j) => { if (x != null) v.push([i, j]); }));
  const A = s.map((_, i) => v.map(p => +(p[0] === i))).concat(d.map((_, j) => v.map(p => +(p[1] === j))));
  return {sense: 'min', c: v.map(p => c[p[0]][p[1]]), A, rel: s.map(() => eq ? '=' : '<=').concat(d.map(() => '=')), b: s.concat(d)};
}
const TPc = [[3,1,null],[4,2,4],[null,3,3]];
const A44 = [[null,9,7,13],[16,13,8,null],[10,null,6,15],[11,null,13,17]];
function asg(c, ub) { const m = tp(c.map(() => 1), c[0].map(() => 1), c, true); if (ub) { m.rel = m.rel.map((r, k) => k < c.length ? '=' : '<='); } m.ub = m.c.map(() => 1); return m; }
const TS = [['A','B',5,1],['A','D',20,3],['A','F',25,6],['B','D',10,2],['B','E',15,3],['C','E',10,2],['C','H',25,5],['D','F',15,2],['D','G',20,3],['E','G',15,2],['E','H',20,3],['G','F',20,1]];
const B8 = {A:20,B:25,C:15,D:0,E:0,F:-10,G:-20,H:-30};
const ts = (arcs, b) => mcf(Object.keys(b), arcs.map(a => [a[0], a[1], 0, a[2], a[3]]), b);
const cases = [
  ['flow network', f4(6, 8, 4), 54.8], ['lower bound 4.5', f4(6, 8, 4.5), 55.9], ['sale price 4', f4(4, 8, 4), 56.8], ['delivery 10', f4(6, 10, 4), 67.8],
  ['side constraint', {sense:'min', c:[1,3], A:[[1,1],[4,1]], rel:['=','<='], b:[1,2]}, 7/3],
  ['triangle LP', {sense:'max', c:[1,1,1], A:[[1,0,1],[1,1,0],[0,1,1]], rel:['<=','<=','<='], b:[1,1,1], ub:[1,1,1]}, 1.5],
  ['transportation', tp([5,3,3], [3,3,3], TPc), 22], ['link AE at 4', tp([5,3,3], [3,3,3], [[3,4,null],[4,2,4],[null,3,3]]), 24],
  ['balanced with dummy cell', tp([5,3,3], [3,3,3,2], TPc.map(r => r.concat([0])), true), 22],
  ['assignment', asg(A44), 43], ['assignment, D1 banned', asg(A44.map((r, i) => i === 3 ? [null].concat(r.slice(1)) : r)), 44],
  ['three channels', asg([[6,4,null],[5,9,7],[8,5,6]]), 15], ['three transmitters, four channels', asg(A44.slice(0, 3), true), 27],
  ['transshipment', ts(TS, B8), 325], ['capacity AD 15', ts(TS.map(a => a[0]+a[1] === 'AD' ? ['A','D',15,3] : a), B8), 330],
  ['demand shift', ts(TS, Object.assign({}, B8, {F:-15, H:-25})), 315],
];
let bad = 0;
for (const [k, m, want] of cases) {
  const r = LP.solve(m);
  const ok = r.status === 'optimal' && Math.abs(r.obj - want) < 1e-7;
  if (!ok) bad++;
  console.log((ok ? 'PASS ' : 'FAIL ') + k + ' = ' + (+want.toFixed(6)), '(' + r.status + ', ' + (r.obj == null ? '' : +(+r.obj).toFixed(6)) + ')');
}
const inf = LP.solve({sense:'min', c:[0,0,0], A:[[1,0,0],[0,1,1],[1,1,0],[0,0,1]], rel:['<=','<=','=','='], b:[4,2,3,3]});
console.log((inf.status === 'infeasible' ? 'PASS ' : 'FAIL ') + 'misleading supply check is infeasible (' + inf.status + ')'); if (inf.status !== 'infeasible') bad++;
// the grid shortest route: 80 variables, past the stated limit of 30; tried once, reported either way
const W1 = [[2,5,3,6],[1,7,9,1],[9,3,6,3],[5,6,9,6],[9,9,7,4]], V1 = [[6,8,9,9],[4,9,7,8],[7,4,6,8],[8,6,8,5],[5,3,4,5]];
const arcs = [];
for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) { const u = 5*r+c+1; arcs.push([u, u+1, W1[r][c]], [u+1, u, W1[r][c]]); }
for (let c = 0; c < 5; c++) for (let r = 0; r < 4; r++) { const u = 5*r+c+1; arcs.push([u, u+5, V1[c][r]], [u+5, u, V1[c][r]]); }
const nodes = Array.from({length: 25}, (_, i) => i + 1);
const g = {sense:'min', c: arcs.map(a => a[2]), A: nodes.slice(0, 24).map(v => arcs.map(a => (a[0] === v ? 1 : 0) - (a[1] === v ? 1 : 0))), rel: nodes.slice(0, 24).map(() => '='), b: nodes.slice(0, 24).map(v => v === 1 ? 1 : 0)};
try { const r = LP.solve(g); console.log('INFO grid shortest route (80 variables, beyond the solver limits):', r.status, r.obj); }
catch (e) { console.log('INFO grid shortest route not solved by 41_lp.js:', e.message); }
console.log(bad ? `FAILED: ${bad}` : 'ALL PASSED'); process.exit(bad ? 1 : 0);
