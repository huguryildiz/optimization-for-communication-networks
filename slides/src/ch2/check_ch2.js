// Re-solves every model on the Ch. 2 slides with the course solver (build/src/41_lp.js).
// Run from the repo root: node slides/src/ch2/check_ch2.js
const LP = require('../../../build/src/41_lp.js');
const M = (sense, c, rows, extra) => Object.assign({sense, c, A: rows.map(r => r[0]), rel: rows.map(r => r[1]), b: rows.map(r => r[2])}, extra || {});
const cases = {
  mix:        M('max', [15,10], [[[1,0],'<=',2],[[0,1],'<=',3],[[1,1],'<=',4]]),
  mix_cap5:   M('max', [15,10], [[[1,0],'<=',2],[[0,1],'<=',3],[[1,1],'<=',5]]),
  mix_c14:    M('max', [14,10], [[[1,0],'<=',2],[[0,1],'<=',3],[[1,1],'<=',4]]),
  mix_c8:     M('max', [8,10],  [[[1,0],'<=',2],[[0,1],'<=',3],[[1,1],'<=',4]]),
  mix_tie:    M('max', [10,10], [[[1,0],'<=',2],[[0,1],'<=',3],[[1,1],'<=',4]]),
  mix_units:  M('max', [15,10], [[[1,0],'<=',2],[[0,1],'<=',3],[[1,1],'<=',400]]),
  spectrum:   M('max', [3,2],   [[[1,1],'<=',10],[[1,0],'<=',6],[[2,1],'<=',14]]),
  minx:       M('min', [3,2],   [[[1,1],'>=',4],[[1,3],'>=',6]]),
  minx_free:  M('min', [3,2],   [[[1,1],'>=',4],[[1,3],'>=',6]], {lb:[-Infinity,-Infinity]}),
  unb_max:    M('max', [1,1],   [[[-1,1],'<=',1],[[1,-2],'<=',2]]),
  unb_min:    M('min', [1,1],   [[[-1,1],'<=',1],[[1,-2],'<=',2]]),
  infeas:     M('max', [1,1],   [[[1,1],'<=',2],[[1,2],'>=',6]]),
  round_lp:   M('max', [1,2],   [[[-2,2],'<=',1],[[2,2],'<=',7]]),
  round_int:  M('max', [1,2],   [[[-2,2],'<=',1],[[2,2],'<=',7]], {int:[0,1]}),
  conv_orig:  M('min', [4,-1],  [[[-1,2],'>=',-3],[[1,1],'<=',5]], {lb:[0,-Infinity]}),
  conv_std:   M('max', [-4,1,-1], [[[1,-2,2],'<=',3],[[1,1,-1],'<=',5]]),
  mix_min10:  M('min', [10,10], [[[1,0],'<=',2],[[0,1],'<=',3],[[1,1],'<=',4]]),
  mix_c9_9:   M('max', [9.9,10], [[[1,0],'<=',2],[[0,1],'<=',3],[[1,1],'<=',4]]),
  mix_c10_1:  M('max', [10.1,10], [[[1,0],'<=',2],[[0,1],'<=',3],[[1,1],'<=',4]]),
  diet180:    M('min', [4,3,2], [[[30,10,5],'>=',180],[[20,40,10],'=',200],[[5,2,8],'<=',30]]),
  diet175:    M('min', [4,3,2], [[[30,10,5],'>=',175],[[20,40,10],'=',200],[[5,2,8],'<=',30]]),
};
for (const [k, m] of Object.entries(cases)) {
  const r = m.int ? LP.branchAndBound(Object.assign({}, m, {int: m.c.map((_, j) => m.int.includes(j))})) : LP.solve(m);
  const x = r.x ? r.x.map(v => +v.toFixed(6)) : null;
  console.log(k.padEnd(11), r.status.padEnd(11), JSON.stringify(x), r.obj == null ? '' : +(+r.obj).toFixed(6));
}
