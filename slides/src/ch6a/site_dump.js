// Load the site's M6 graphs and algorithm runs (build/src/76_labs_m6.js) and print them as JSON.
// Run from the repository root: node slides/src/ch6a/site_dump.js
const fs = require('fs'), path = require('path');
global.window = {};
const src = fs.readFileSync(path.join(__dirname, '../../../build/src/76_labs_m6.js'), 'utf8');
const end = src.indexOf('})();', src.indexOf('window.NET6 = (function(){'));   // the NET6 module only
eval(src.slice(0, end + 5));
const N = window.NET6, D = N.DATA, ids = G => Object.keys(G.nodes);
const seq = s => s.split('');
const out = {data: {}, runs: {}};
for (const k of ['R8', 'R7', 'T8', 'F7', 'F9', 'U4', 'K5G', 'K5D', 'GRID', 'NEG']) out.data[k] = D[k].edges || D[k].arcs;
out.data.ANK = {edges: D.ANK.edges, road: D.ANK.road, alt: D.ANK.alt, geo: D.ANK.geo};
out.runs.DJ8 = N.dijkstra(ids(D.R8), D.R8.edges, 'A');
out.runs.DJ7 = N.dijkstra(ids(D.R7), D.R7.edges, 'A');
out.runs.PR8 = N.prim(ids(D.R8), D.R8.edges, 'E', {prefer: ['CD', 'BD']});
out.runs.PT8 = N.prim(ids(D.T8), D.T8.edges, 'A');
out.runs.KR8 = N.kruskal(ids(D.R8), D.R8.edges);
const ff7 = N.fordFulkerson(ids(D.F7), D.F7.arcs, 'A', 'G', {paths: ['ADEG', 'ABEG', 'ACFG', 'ADFG', 'ADFEG'].map(seq)});
const ff9 = N.fordFulkerson(ids(D.F9), D.F9.arcs, 'A', 'T', {paths: ['ABDGT', 'ABEGT', 'ABEHT', 'ACEHT', 'ACFHT'].map(seq)});
out.runs.FF7 = {steps: ff7.steps.map(s => ({path: s.path, delta: s.delta, f: s.f})), value: ff7.value, reach: ff7.reach, cap: ff7.cap};
out.runs.FF9 = {steps: ff9.steps.map(s => ({path: s.path, delta: s.delta, f: s.f})), value: ff9.value, reach: ff9.reach, cap: ff9.cap};
console.log(JSON.stringify(out));
