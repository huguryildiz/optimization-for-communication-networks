// Re-solves the integer models of the Ch. 5 slides with the course solver (build/src/41_lp.js).
// Run from the repo root: node slides/src/ch5/check_ch5.js
const LP = require('../../../build/src/41_lp.js');
const M = (sense, c, A, rel, b, extra) => Object.assign({sense, c, A, rel, b}, extra || {});
const I = n => ({int: Array(n).fill(true)});
const cases = [
  ['rounding model', 'bb', M('max', [1,5], [[1,10],[1,0]], ['<=','<='], [20,2], I(2)), 10],
  ['rounding extra', 'bb', M('max', [4,5], [[3,4],[1,0]], ['<=','<='], [16,3], I(2)), 20],
  ['Dakin link plan', 'bb', M('max', [8,5], [[1,1],[9,5]], ['<=','<='], [6,45], I(2)), 40],
  ['Dakin relaxation', 'lp', M('max', [8,5], [[1,1],[9,5]], ['<=','<='], [6,45]), 41.25],
  ['Balas six variables', 'balas', M('min', [3,5,6,9,10,10], [[-2,6,-3,4,1,-2],[-5,-3,1,3,-2,1],[5,-1,4,-2,2,-1]], ['>=','>=','>='], [2,-2,3]), 11],
  ['Balas four variables', 'balas', M('min', [1,3,4,7], [[-1,2,4,-1],[4,1,1,-2]], ['>=','>='], [2,3]), 5],
  ['Balas conversion (original form)', 'balas', M('max', [4,1,-3], [[2,1,3],[1,-1,2]], ['<=','>='], [3,1]), 4],
  ['fixed charge', 'bb', M('min', [3,2,20,32], [[1,1,0,0],[1,0,-10,0],[0,1,0,-10]], ['>=','<=','<='], [9,0,0], {int:[false,false,true,true], ub:[Infinity,Infinity,1,1]}), 47],
  ['fixed charge relaxation', 'lp', M('min', [3,2,20,32], [[1,1,0,0],[1,0,-10,0],[0,1,0,-10],[0,0,1,0],[0,0,0,1]], ['>=','<=','<=','<=','<='], [9,0,0,1,1]), 45],
  ['either-or extra', 'bb', M('max', [2,3,0], [[1,0,-3],[0,1,3],[1,0,0],[0,1,0],[0,0,1]], ['<=','<=','<=','<=','<='], [1,4,4,4,1], I(3)), 14],
  ['k-of-N extra', 'bb', M('max', [1,1,0,0,0], [[1,0,-2,0,0],[0,1,0,-3,0],[1,1,0,0,-6],[0,0,1,1,1],[1,0,0,0,0],[0,1,0,0,0],[0,0,1,0,0],[0,0,0,1,0],[0,0,0,0,1]],
      ['<=','<=','<=','=','<=','<=','<=','<=','<='], [3,2,4,1,5,5,1,1,1], I(5)), 5],
];
let bad = 0;
for (const [k, how, m, want] of cases) {
  const r = how === 'lp' ? LP.solve(m) : how === 'balas' ? LP.balas(m) : LP.branchAndBound(m, {nodeSelection: 'bfs'});
  const ok = r.status === 'optimal' && Math.abs(r.obj - want) < 1e-9;
  if (!ok) bad++;
  console.log((ok ? 'PASS ' : 'FAIL ') + k.padEnd(34), r.status, r.x ? JSON.stringify(r.x.map(v => +(+v).toFixed(6))) : '', r.obj == null ? '' : +(+r.obj).toFixed(6));
}
console.log(bad ? `FAILED: ${bad}` : 'ALL PASSED'); process.exit(bad ? 1 : 0);
