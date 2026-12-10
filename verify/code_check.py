#!/usr/bin/env python3
"""Run every Python program on the code pages (build/src/7?_code_m*.js) with
the project's PuLP and HiGHS, and compare what each prints with its `out`.

Also checks the shape the code pages promise: every program solves with
pulp.HiGHS(msg=False, threads=1), runs 10 to 25 lines, and every bank lists
three to five programs that exist.

Run with the project venv:   cd verify && ../.venv/bin/python code_check.py
--print shows what each program prints instead of comparing it."""
import glob, json, os, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILES = sorted(glob.glob(os.path.join(ROOT, 'build', 'src', '7?_code_m*.js')))
SHOW = '--print' in sys.argv


def load(path):
    """The CODE_M<N> and CODE_BANKS_M<N> objects of one code file, read by node."""
    js = ("const fs=require('fs');const src=fs.readFileSync(process.argv[1],'utf8');"
          "const n=src.match(/const (CODE_M\\d+)/)[1];const b=src.match(/const (CODE_BANKS_M\\d+)/)[1];"
          "console.log(JSON.stringify(eval(src+';({lib:'+n+',banks:'+b+'})')));")
    return json.loads(subprocess.check_output(['node', '-e', js, path]))


P, F = [], []
def chk(name, ok, msg=''):
    (P if ok else F).append(name)
    print(("PASS  " if ok else "FAIL  ") + name + ("" if ok else "\n      " + msg))


for f in FILES:
    d = load(f)
    lib, banks = d['lib'], d['banks']
    # every bank holds 3 to 5 programs, each of which exists
    for bank, keys in banks.items():
        chk(f"{bank} · 3 to 5 programs ({len(keys)})", 3 <= len(keys) <= 5)
        for k in keys:
            chk(f"{bank} · {k} exists", k in lib)
    for key, e in lib.items():
        src = e['py']
        # the code-page contract: HiGHS through highspy, 10 to 25 lines
        n = len(src.strip().split('\n'))
        chk(f"{key} · 10 to 25 lines ({n})", 10 <= n <= 25)
        # a graph program may run its algorithm without PuLP; one that imports PuLP solves with HiGHS
        if 'import pulp' in src or not f.endswith('_m6.js'):
            chk(f"{key} · uses pulp.HiGHS(msg=False, threads=1)", 'pulp.HiGHS(msg=False, threads=1)' in src)
        r = subprocess.run([sys.executable, '-c', src], capture_output=True, text=True,
                           env=dict(os.environ, MPLBACKEND='Agg'))
        got = r.stdout if r.returncode == 0 else r.stdout + r.stderr
        if SHOW:
            print(f"----- {key}\n{got}")
            continue
        chk(f"{key} · output matches `out`", got.strip() == e['out'].strip(),
            f"want: {e['out']!r}\n      got:  {got!r}")

print(f"\n{len(P)} passed, {len(F)} failed")
sys.exit(1 if F else 0)
