// Print the course content as JSON for the verify scripts.
//
// Loads build/src/80_content_core.js and every scene, drill, laboratory and
// code file into one sandbox with minimal stubs (window, PLOT, LABS, ...),
// then prints, for each scene, practice question and laboratory case, its
// machine-readable `checks` (model + stated answer) and the plain text of
// what the page shows. A verify script re-solves every model on its own and
// checks that each stated number appears in that text.
//
// Usage: node extract.js [--swap 93_drill_m2.js=/tmp/copy.js] [--module M2]
// `--swap` loads a temp copy in place of a source file (to test the checks).
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SRC = path.join(__dirname, '..', 'build', 'src');
const args = process.argv.slice(2);
const swap = {};                                  // file name -> replacement path
let only = null;                                  // restrict output to one module
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--swap') { const [k, v] = args[++i].split('='); swap[k] = v; }
  else if (args[i] === '--module') only = args[++i];
}

// a stub that accepts any property read or call and returns itself
const any = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => '' : any), apply: () => any });
const ctx = {
  console, Math, JSON, Object, Array, String, Number, Symbol, Set, Map, Proxy, Error,
  PLOT: any, RENDER: any, APP: any, LP: any, katex: any, document: any,
  RECALL: { deck: (k, cards, o) => ({ t: 'recall', cards }) },
  CODEBANK: { page: (...a) => ({ t: 'code', a }) },
  LABS: { KIT: any },
};
ctx.window = ctx;                                  // window.X and bare X are the same
vm.createContext(ctx);

// the content files, in build order
const files = fs.readdirSync(SRC).filter(f =>
  f === '80_content_core.js' || /^7[1-9]_(labs|code)_m\d+\.js$/.test(f) ||
  /^8[1-8]_scenes_m\d+\.js$/.test(f) || /^9[1-9]_drill_m\d+\.js$/.test(f)).sort();
const labModule = {};                             // laboratory id -> the module whose file defines it
for (const f of files) {
  const p = swap[f] || path.join(SRC, f);
  const before = new Set(Object.keys(vm.runInContext('typeof LABS === "undefined" ? {} : LABS', ctx)));
  try { vm.runInContext(fs.readFileSync(p, 'utf8'), ctx, { filename: f }); }
  catch (e) { console.error(`extract: ${f} not loaded: ${e.message}`); }
  const m = /_m(\d+)\.js$/.exec(f);
  if (m) for (const k of Object.keys(vm.runInContext('typeof LABS === "undefined" ? {} : LABS', ctx)))
    if (!before.has(k)) labModule[k] = 'M' + m[1];
}

// plain text of any block tree: every string, functions and svg skipped
function text(o, out = []) {
  if (o == null) return out;
  if (typeof o === 'string') { out.push(o.replace(/<\/?[a-zA-Z][^>]*>/g, ' ')); return out; }
  if (typeof o !== 'object') return out;
  for (const k of Object.keys(o)) {
    if (k === 'svg' || k === 'checks' || typeof o[k] === 'function') continue;
    text(o[k], out);
  }
  return out;
}

const res = vm.runInContext('typeof CONTENT === "undefined" ? null : CONTENT', ctx);
const out = { scenes: [], drills: [], labs: [] };
// scenes: every window.SCENES_M<N> array
for (const k of Object.keys(ctx).filter(k => /^SCENES_M\d+$/.test(k))) {
  for (const s of ctx[k]) {
    if (only && s.module !== only) continue;
    out.scenes.push({ id: s.id, module: s.module, checks: s.checks || [], text: text(s.blocks).join(' ') });
  }
}
// practice questions
for (const q of (res && res.DRILL) || []) {
  if (only && q.module !== only) continue;
  out.drills.push({ id: q.id, module: q.module, checks: q.checks || [], parts: q.parts || [], sol: q.sol || '',
    text: text([q.stem, q.parts, q.sol, q.err]).join(' ') });
}
// laboratory cases: a laboratory that exposes `cases` with c, rows and ans
const LABS = vm.runInContext('LABS', ctx);
for (const [id, lab] of Object.entries(LABS)) {
  if (!lab || !lab.cases || (only && labModule[id] !== only)) continue;
  for (const [k, c] of Object.entries(lab.cases)) {
    out.labs.push({ lab: id, case: k, checks: [{ label: k,
      model: { sense: c.sense || 'max', c: c.c, cons: c.rows.map(r => ({ a: r.a, rel: r.rel, b: r.b })) },
      ans: c.ans, text: { model: false, x: false, z: false, corners: false } }] });  // its text is computed live
  }
}
// graph laboratory cases: a laboratory that exposes `gcases`, each with its own checks
for (const [id, lab] of Object.entries(LABS)) {
  if (!lab || !lab.gcases || (only && labModule[id] !== only)) continue;
  for (const [k, c] of Object.entries(lab.gcases)) {
    out.labs.push({ lab: id, case: k, checks: c.checks || [], text: '' });
  }
}
process.stdout.write(JSON.stringify(out));
