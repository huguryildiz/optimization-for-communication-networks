// Node driver for the teaching LP solver: reads a JSON case list, runs each case, prints JSON.
// Usage: node lp_trace.js cases.json   (or pipe the JSON on stdin)
// Case: { id, method: 'solve'|'bigM'|'bb'|'balas', model, opts }.
// Infinity is encoded as the strings "inf" / "-inf" in both directions.
'use strict';
const fs = require('fs');
const path = require('path');
const LP = require(path.join(__dirname, '..', 'build', 'src', '41_lp.js'));

// Turn "inf"/"-inf" strings back into numbers
function decode(v) {
  if (v === 'inf') return Infinity;
  if (v === '-inf') return -Infinity;
  if (Array.isArray(v)) return v.map(decode);
  if (v && typeof v === 'object') {
    const o = {};
    for (const k of Object.keys(v)) o[k] = decode(v[k]);
    return o;
  }
  return v;
}

// Encode non-finite numbers as strings so JSON keeps them
function replacer(_key, v) {
  if (v === Infinity) return 'inf';
  if (v === -Infinity) return '-inf';
  if (typeof v === 'number' && isNaN(v)) return 'nan';
  return v;
}

// Run one case with the requested method
function run(c) {
  const model = decode(c.model);
  const opts = decode(c.opts || {});
  if (c.method === 'solve') return LP.solve(model, opts);
  if (c.method === 'bigM') return LP.bigM(model, opts);
  if (c.method === 'bb') return LP.branchAndBound(model, opts);
  if (c.method === 'balas') return LP.balas(model, opts);
  throw new Error('unknown method ' + c.method);
}

// Read input from file argument or stdin
const text = process.argv[2] ? fs.readFileSync(process.argv[2], 'utf8') : fs.readFileSync(0, 'utf8');
const cases = JSON.parse(text);
const out = cases.map(function (c) {
  try {
    const r = run(c);
    // Keep only the trace length unless the case asks for the full trace
    if (r.trace && !c.keepTrace) { r.traceLength = r.trace.length; delete r.trace; }
    return { id: c.id, result: r };
  } catch (e) {
    return { id: c.id, error: String(e && e.stack || e) };
  }
});
process.stdout.write(JSON.stringify(out, replacer));
