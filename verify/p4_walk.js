// Node driver: runs the Module 4 laboratory's walk by the most-negative rule
// (LABS.P4.walk) for every starting case and both methods, and prints JSON.
// verify_m4.py rebuilds every tableau of each walk from its basis
// (phasecheck.py). The page code runs unchanged in a sandbox with stubs.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const SRC = path.join(__dirname, '..', 'build', 'src');
// a do-nothing object for browser globals the files touch at load time
const any = new Proxy(function(){}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : any, apply: () => any });
const ctx = { console, Math, JSON, Object, Array, String, Number, Symbol, Proxy, Map, Set,
  window:any, document:any, navigator:any, matchMedia:() => ({matches:false}), katex:any, APP:any };
vm.createContext(ctx);
// the teaching solver, the plotting kit (for PLOT.TABP) and the laboratory file
const load = f => vm.runInContext(fs.readFileSync(path.join(SRC, f), 'utf8'), ctx, {filename:f});
load('41_lp.js'); load('60_plot.js');
vm.runInContext('this.LP = LP; this.PLOT = PLOT; var LABS = {KIT:{T:null, M:null, GH:null}};', ctx);
load('74_labs_m4.js');
const P4 = vm.runInContext('LABS.P4', ctx);
const out = {};
for (const k of Object.keys(P4.cases)) for (const m of ['two', 'bigm']) out[k + '/' + m] = P4.walk(k, m);
process.stdout.write(JSON.stringify(out));
