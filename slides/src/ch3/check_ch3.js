// Re-solves every model of the Ch. 3 slides with the course solver (build/src/41_lp.js).
// Run from the repo root: node slides/src/ch3/check_ch3.js
const LP = require('../../../build/src/41_lp.js');
const M = (c, A, b) => ({sense: 'max', c, A, rel: A.map(() => '<='), b});
const cases = [
  ['traffic mix', M([15,10], [[1,0],[0,1],[1,1]], [2,3,4]), 50],
  ['z = 10x1 + 15x2', M([10,15], [[1,0],[0,1],[1,1]], [2,3,4]), 55],
  ['capacity 5', M([15,10], [[1,0],[0,1],[1,1]], [2,3,5]), 60],
  ['video demand 3', M([15,10], [[1,0],[0,1],[1,1]], [3,3,4]), 55],
  ['complete run', M([3,2], [[1,1],[1,3],[1,0]], [4,9,3]), 11],
  ['three variables', M([20,30,40], [[1,2,3],[1,1,2],[2,1,1]], [240,160,200]), 11600/3],
  ['three variables, b1 = 241', M([20,30,40], [[1,2,3],[1,1,2],[2,1,1]], [241,160,200]), 3880],
  ['tie', M([10,10], [[1,0],[0,1],[1,1]], [2,3,4]), 40],
  ['degenerate', M([15,10], [[1,0],[0,1],[3,1]], [2,3,6]), 45],
  ['unbounded', M([1,1], [[-1,1],[1,-2]], [1,2]), 'unbounded'],
  ['unbounded extra', M([1,2], [[1,-1],[1,0]], [2,4]), 'unbounded'],
];
let bad = 0;
for (const [k, m, want] of cases) {
  const r = LP.solve(m);
  const ok = want === 'unbounded' ? r.status === 'unbounded' : (r.status === 'optimal' && Math.abs(r.obj - want) < 1e-9);
  if (!ok) bad++;
  console.log((ok ? 'PASS ' : 'FAIL ') + k.padEnd(26), r.status, r.x ? JSON.stringify(r.x.map(v => +v.toFixed(6))) : '', r.obj == null ? '' : +(+r.obj).toFixed(6));
}
console.log(bad ? `FAILED: ${bad}` : 'ALL PASSED'); process.exit(bad ? 1 : 0);
