// Node driver: runs the Module 5 laboratories (LABS.D5, LABS.B5) for every
// preset, node selection and branching rule, and prints JSON. verify_m5.py
// compares it with its own reference algorithms (m5_ref.py). The page code
// runs unchanged in a sandbox with stubs.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const SRC = path.join(__dirname, '..', 'build', 'src');
// a do-nothing object for browser globals the files touch at load time
const any = new Proxy(function(){}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : any, apply: () => any });
const ctx = { console, Math, JSON, Object, Array, String, Number, Symbol, Proxy, Map, Set, Infinity,
  window:any, document:any, navigator:any, matchMedia:() => ({matches:false}), katex:any, APP:any };
vm.createContext(ctx);
// the teaching solver, the plotting kit and the laboratory file
const load = f => vm.runInContext(fs.readFileSync(path.join(SRC, f), 'utf8'), ctx, {filename:f});
load('41_lp.js'); load('60_plot.js');
vm.runInContext('this.LP = LP; this.PLOT = PLOT; var LABS = {KIT:{T:null, M:null, GH:null}};', ctx);
load('75_labs_m5.js');
const { D5, B5, LP } = vm.runInContext('({D5:LABS.D5, B5:LABS.B5, LP})', ctx);
const out = { dakin:{}, balas:{} };
// every Dakin preset under every node selection and branching rule
for (const k of Object.keys(D5.presets))
  for (const sel of ['dfs', 'bfs', 'best'])
    for (const rule of ['first', 'most'])
      out.dakin[`${k}/${sel}/${rule}`] = { preset:D5.presets[k], tree:D5.trace(k, sel, rule) };
// every Balas preset: the taught tree and the teaching solver's optimum
for (const k of Object.keys(B5.presets)) {
  const p = B5.presets[k];
  const sol = LP.balas({sense:'min', c:p.c, A:p.A, rel:p.A.map(() => '>='), b:p.b});
  out.balas[k] = { preset:p, tree:B5.trace(k), solver:{status:sol.status, z:sol.obj, x:sol.x} };
}
process.stdout.write(JSON.stringify(out, (key, v) => v === Infinity ? 'inf' : v === -Infinity ? '-inf' : v));
