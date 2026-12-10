#!/usr/bin/env node
/* Run every Python program on the code pages inside the Pyodide runtime the site
   ships (the package set and the repacked PuLP wheel that web/pyodide.js writes),
   and compare what each prints with its `out`. code_check.py runs the same
   programs natively; this checks the versions the reader's browser actually loads.

   Build the runtime first:   node web/pyodide.js <dir>/pyodide
   Then:                      node verify/code_pyodide.js <dir>/pyodide/v0.29.3 */
const fs = require('fs'), path = require('path');

const ROOT = path.dirname(__dirname);
const RT = path.resolve(process.argv[2] || '');                   /* the runtime directory */
if(!fs.existsSync(path.join(RT, 'pyodide.js'))){ console.error('usage: node verify/code_pyodide.js <runtime dir>'); process.exit(2); }

/* the CODE_M<N> objects of every code file, read the way code_check.py reads them */
const files = fs.readdirSync(path.join(ROOT, 'build', 'src')).filter(f => /^7\d_code_m\d+\.js$/.test(f)).sort();
const progs = [];
for(const f of files){
  const src = fs.readFileSync(path.join(ROOT, 'build', 'src', f), 'utf8');
  const n = src.match(/const (CODE_M\d+)/)[1];
  const lib = eval(src + ';' + n);                                 /* a data file of this repository */
  for(const [key, e] of Object.entries(lib)) progs.push({ key, py: e.py, out: e.out });
}

(async () => {
  const { loadPyodide } = require(path.join(RT, 'pyodide.js'));
  const py = await loadPyodide({ indexURL: RT + path.sep });
  /* the same package list and wheel install as the page's Run button */
  await py.loadPackage(['numpy', 'matplotlib', 'highspy', 'networkx', 'micropip'], { messageCallback(){} });
  await py.pyimport('micropip').install('emfs:' + path.join(RT, 'pulp-3.3.0-py3-none-any.whl'))
    .catch(async () => {                                           /* micropip cannot read the host disk: copy the wheel in */
      const w = 'pulp-3.3.0-py3-none-any.whl';
      py.FS.writeFile('/tmp/' + w, fs.readFileSync(path.join(RT, w)));
      await py.pyimport('micropip').install('emfs:/tmp/' + w);
    });
  py.runPython("import os; os.environ['MPLBACKEND']='Agg'");

  let pass = 0, fail = 0;
  for(const p of progs){
    let buf = '';
    py.setStdout({ batched: s => { buf += s + '\n'; } });
    py.setStderr({ batched: s => { buf += s + '\n'; } });
    try{
      /* each program runs in a fresh namespace, as a separate run would */
      await py.runPythonAsync(p.py, { globals: py.toPy({ __name__: '__main__' }) });
    }catch(err){ buf += String(err.message || err); }
    const ok = buf.trim() === p.out.trim();
    ok ? pass++ : fail++;
    console.log((ok ? 'PASS  ' : 'FAIL  ') + p.key + ' · output matches `out` in Pyodide'
      + (ok ? '' : '\n      want: ' + JSON.stringify(p.out.trim()) + '\n      got:  ' + JSON.stringify(buf.trim())));
  }
  const v = py.runPython("import numpy, networkx, pulp, highspy; f'numpy {numpy.__version__}, networkx {networkx.__version__}, pulp {pulp.__version__}'");
  console.log(`\n${v}\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
