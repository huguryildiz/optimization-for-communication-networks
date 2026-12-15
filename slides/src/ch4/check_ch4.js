// Re-solves every model of the Ch. 4 slides with the course solver (build/src/41_lp.js), by two phases and by Big-M.
// Run from the repo root: node slides/src/ch4/check_ch4.js
const LP = require('../../../build/src/41_lp.js');
const M = (sense, c, rows, extra) => Object.assign({sense, c, A: rows.map(r => r[0]), rel: rows.map(r => r[1]), b: rows.map(r => r[2])}, extra || {});
const RUN = [[[1,0],'<=',2],[[0,1],'<=',3],[[1,1],'=',4]];
const cases = [
  ['running model', M('max', [15,10], RUN), 50, [2,2]],
  ['combined example (min)', M('min', [15,10], [[[1,0],'<=',2],[[0,1],'=',3],[[1,1],'>=',4]]), 45, [1,3]],
];
let bad = 0;
for (const meth of ['twophase', 'bigm']) for (const [k, m, want, x] of cases) {
  let r;
  try { r = meth === 'bigm' ? LP.bigM(m) : LP.solve(m); } catch (e) { r = {status: 'error ' + e.message}; }
  const ok = want === 'infeasible' ? r.status === 'infeasible' :
    (r.status === 'optimal' && Math.abs(r.obj - want) < 1e-9 && (!x || x.every((v, i) => Math.abs(r.x[i] - v) < 1e-9)));
  if (!ok) bad++;
  console.log((ok ? 'PASS ' : 'FAIL ') + (meth + ': ' + k).padEnd(36), r.status, r.x ? JSON.stringify(r.x.map(v => +(+v).toFixed(6))) : '', r.obj == null ? '' : +(+r.obj).toFixed(6));
}
console.log(bad ? `FAILED: ${bad}` : 'ALL PASSED'); process.exit(bad ? 1 : 0);
