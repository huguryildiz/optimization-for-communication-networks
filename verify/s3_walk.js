// Node driver: runs the Module 3 laboratory's most-negative walk (LABS.S3.walk)
// for every starting case and prints JSON. verify_m3.py compares it with its
// own exact simplex. The page code runs unchanged in a sandbox with stubs.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const SRC = path.join(__dirname, '..', 'build', 'src');
// a do-nothing object for browser globals the files touch at load time
const any = new Proxy(function(){}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : any, apply: () => any });
const ctx = { console, Math, JSON, Object, Array, String, Number, Symbol, Proxy, Map, Set,
  window:any, document:any, navigator:any, matchMedia:() => ({matches:false}), katex:any, APP:any };
vm.createContext(ctx);
// the teaching solver, the plotting kit (for PLOT.TAB) and the laboratory file
const load = f => vm.runInContext(fs.readFileSync(path.join(SRC, f), 'utf8'), ctx, {filename:f});
load('41_lp.js'); load('60_plot.js');
vm.runInContext('this.LP = LP; this.PLOT = PLOT; var LABS = {KIT:{T:null, M:null, GH:null}};', ctx);
load('73_labs_m3.js');
const S3 = vm.runInContext('LABS.S3', ctx);
const out = {};
for (const k of Object.keys(S3.cases)) out[k] = S3.walk(k);
process.stdout.write(JSON.stringify(out));
