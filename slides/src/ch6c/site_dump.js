// Load the site's wireless data (build/src/77_labs_m8.js) and print the 19-node network, its routings,
// bandwidth tables, stated optima and the three-node spoke as JSON.
// Run from the repository root: node slides/src/ch6c/site_dump.js
const fs = require('fs'), vm = require('vm'), path = require('path');
const any = new Proxy(function(){}, {get: (t, k) => k === Symbol.toPrimitive ? () => '' : any, apply: () => any});
const ctx = {console, Math, JSON, Object, Array, String, Number, Set, Map, PLOT: any, APP: any, LABS: {KIT: {M: x => x, GH: () => v => v}}};
ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../../../build/src/77_labs_m8.js'), 'utf8'), ctx);
const W = ctx.NET8.W19, S = ctx.NET8.SPOKE;
console.log(JSON.stringify({BAL: W.BAL, HOT: W.HOT, OPT: W.OPT, B1: W.B1, B2: W.B2, B3: W.B3, EM: W.EM,
  ARCS: W.ARCS.map(a => [a[0], a[1]]), SPOKE: {arcs: S.arcs, opt: S.opt}, EMS: ctx.NET8.EM}));
