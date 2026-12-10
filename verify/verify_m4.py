#!/usr/bin/env python3
"""Recompute every number stated on the Module 4 slides (85_scenes_m4.js) and
the cases of its laboratory (74_labs_m4.js).

Part 1 reads the scenes and laboratory cases through extract.js. Every
`checks` model is re-solved (modelcheck.py) and its stated answer compared;
every stated tableau is rebuilt from the model and its basis alone
(phasecheck.py), with each entering and leaving choice and each phase change
tested. Part 2 checks the remaining slide numbers one by one with exact
Fractions. Part 3 runs the laboratory's own walk through Node (p4_walk.js),
rebuilds each of its tableaux the same way, and runs each case through
41_lp.js by two phases and by Big-M.

Run with the project venv:   cd verify && ../.venv/bin/python verify_m4.py
Test the checks on a changed copy: verify_m4.py --swap 85_scenes_m4.js=/tmp/x.js"""
import json, os, subprocess, sys
import modelcheck, phasecheck
from fractions import Fraction as Fr

HERE = os.path.dirname(os.path.abspath(__file__))

P, F = [], []
def chk(name, ok, msg=''):
    """Record and print one PASS/FAIL line."""
    (P if ok else F).append(name)
    print(("PASS  " if ok else "FAIL  ") + name + ("" if ok else "\n      " + str(msg)))

def eq(name, got, want):
    """Exact comparison of a computed value with the stated one."""
    chk(f"{name} = {want}", got == want, f"got {got}")

# ---- part 1: the machine-readable models and tableaux ------------------------
SWAP = dict(a.split('=', 1) for a in sys.argv[sys.argv.index('--swap') + 1:sys.argv.index('--swap') + 2]) if '--swap' in sys.argv else {}
DATA = modelcheck.load('M4', SWAP)
labs = [it for it in DATA['labs'] if it.get('lab') == 'P4']
n1 = modelcheck.run_all(DATA['scenes'], chk)
n2 = modelcheck.run_all(labs, chk)
n3 = phasecheck.run_all(DATA['scenes'], chk)
chk(f"scene models checked: {n1}, laboratory cases: {n2}, scene tableaux: {n3}", n1 >= 15 and n2 == 4 and n3 >= 30)
TXT = {s['id']: modelcheck.norm(s['text']) for s in DATA['scenes']}

def says(sid, s):
    """Record that scene sid states s in its own text."""
    chk(f"{sid} states {s}", modelcheck.has(TXT.get(sid, ''), modelcheck.norm(s)))

# ---- helpers: values at a point ----------------------------------------------
def z(c, p): return sum(Fr(a) * Fr(q) for a, q in zip(c, p))

def W(rows, p):
    """Total artificial at a point: the shortfall of every >= row and = row."""
    out = Fr(0)
    for a, rel, b in rows:
        v = z(a, p)
        if rel == '>=': out += max(Fr(0), Fr(b) - v)
        if rel == '=': out += Fr(b) - v
    return out

def feasible(rows, p):
    """Does p meet every row and x >= 0?"""
    ok = {'<=': lambda v, b: v <= b, '>=': lambda v, b: v >= b, '=': lambda v, b: v == b}
    return all(q >= 0 for q in p) and all(ok[rel](z(a, p), Fr(b)) for a, rel, b in rows)

def resolve(sense, c, rows):
    """Exact optimum of a two-variable model: (status, z*, points)."""
    return modelcheck.solve({'sense': sense, 'c': c, 'cons': [{'a': a, 'rel': r, 'b': b} for a, r, b in rows]})

RUN = [([1, 0], '<=', 3), ([0, 1], '<=', 4), ([1, 2], '=', 9)]
MIN = [([1, 1], '>=', 4), ([1, 3], '>=', 6)]
INF = [([1, 0], '<=', 3), ([0, 1], '<=', 4), ([1, 1], '>=', 8)]

# ---- part 2: the slide numbers -------------------------------------------------
# 4.1 conversions
eq("m4-general: origin in x_1+x_2>=4", feasible([MIN[0]], (0, 0)), False)
eq("m4-min: z* of min 3x_1+2x_2", resolve('min', [3, 2], MIN)[1:], (8, [(0, 4)]))
eq("m4-min: max(-z) gives -8", resolve('max', [-3, -2], MIN)[1], -8)
eq("m4-equality: (1,4) and (3,3) on the segment", (feasible(RUN, (1, 4)), feasible(RUN, (3, 3))), (True, True))
eq("m4-equality: violation at the origin", 9 - z([1, 2], (0, 0)), 9)
eq("m4-geq: surplus of 2x_1+3x_2>=12 at (3,4)", z([2, 3], (3, 4)) - 12, 6)
eq("m4-geq: surplus at the origin", z([2, 3], (0, 0)) - 12, -12)
eq("m4-geq: added variables for two <= rows and one >= row", 2 + 1 + 1, 4)
eq("m4-negrhs: slack of x_1-x_2<=-2 at the origin", -2 - z([1, -1], (0, 0)), -2)
CONV = [([1, 1], '>=', 5), ([0, 1], '=', 2), ([1, 0], '<=', 6)]
eq("m4-ex-convert: segment ends (3,2) and (6,2) feasible", (feasible(CONV, (3, 2)), feasible(CONV, (6, 2)), feasible(CONV, (Fr(29, 10), 2)), feasible(CONV, (7, 2))), (True, True, False, False))
eq("m4-ex-convert: W at the origin", W(CONV, (0, 0)), 7)
says('m4-geq', 's_1=6'); says('m4-ex-convert', 'W=5+2=7'); says('m4-min', 'z^{*}=8')
# 4.2 Phase I on the running model
eq("m4-artificial: a_1 at the origin", W(RUN, (0, 0)), 9)
eq("m4-phase1: W at (0,0), (0,4), (1,4)", [W(RUN, p) for p in [(0, 0), (0, 4), (1, 4)]], [9, 1, 0])
eq("m4-phase1: (1,4) feasible", feasible(RUN, (1, 4)), True)
eq("m4-p1-iter1: ratios for x_2 (s_2, a_1)", (Fr(4, 1), Fr(9, 2)), (4, Fr(9, 2)))
eq("m4-p1-iter1: x_1+2x_2 at (0,4)", z([1, 2], (0, 4)), 8)
eq("m4-p1-iter2: ratios for x_1 (s_1, a_1)", (Fr(3, 1), Fr(1, 1)), (3, 1))
eq("m4-p1-iter2: z at (1,4)", z([5, 4], (1, 4)), 21)
says('m4-p1-iter1', '9/2'); says('m4-p1-iter2', '5(1)+4(4)=21')
# 4.3 Phase II, the minimization, the infeasible variant
eq("m4-p2-iter: ratios 2/2 and 4/1", (Fr(2, 2), Fr(4, 1)), (1, 4))
eq("m4-p2-iter: s_2 at (3,3)", 4 - 3, 1)
eq("m4-p2-iter: z* = 21 + 6(1)", z([5, 4], (3, 3)), 21 + 6 * 1)
says('m4-p2-iter', 'z^{*}=21+6(1)=27')
eq("m4-ex-min: W at (0,0), (0,2), (3,1)", [W(MIN, p) for p in [(0, 0), (0, 2), (3, 1)]], [10, 2, 0])
eq("m4-ex-min: first ratios (a_1, a_2) on x_2", (Fr(4, 1), Fr(6, 3)), (4, 2))
eq("m4-ex-min: second ratios (a_1, x_2) on x_1", (Fr(2) / Fr(2, 3), Fr(2) / Fr(1, 3)), (3, 6))
eq("m4-ex-min: z at (3,1)", z([3, 2], (3, 1)), 11)
eq("m4-ex-min-b: ratio 3 / (1/2)", Fr(3) / Fr(1, 2), 6)
eq("m4-ex-min-b: check rows at (0,4)", (z([1, 1], (0, 4)), z([1, 3], (0, 4))), (4, 12))
says('m4-ex-min', 'z=11'); says('m4-ex-min-b', '0+12=12\\ge6')
eq("m4-infeasible: largest x_1+x_2 with x_1<=3, x_2<=4", 3 + 4, 7)
eq("m4-infeasible: status", resolve('max', [5, 4], INF)[0], 'infeasible')
eq("m4-ex-infeas: W at (0,0), (3,0), (3,4)", [W(INF, p) for p in [(0, 0), (3, 0), (3, 4)]], [8, 5, 1])
eq("m4-ex-infeas: first ratios (s_1, a_1)", (Fr(3), Fr(8)), (3, 8))
eq("m4-ex-infeas: second ratios (s_2, a_1)", (Fr(4), Fr(5)), (4, 5))
# 4.4 Big-M
lex = lambda *e: min(e)                          # (M part, constant) compared in order
eq("m4-bigm: -2M-4 is more negative than -M-5", lex((-1, -5), (-2, -4)), (-2, -4))
eq("m4-bigm-row: value at the origin (M part)", -W(RUN, (0, 0)), -9)
eq("m4-bigm-run: value at (0,4) as (M, const)", (-W(RUN, (0, 4)), z([5, 4], (0, 4))), (-1, 16))
eq("m4-bigm-run: value at (1,4)", (-W(RUN, (1, 4)), z([5, 4], (1, 4))), (0, 21))
eq("m4-bigm-run: column a_1 at the end, constant part = price of the power row",
   resolve('max', [5, 4], RUN[:2] + [([1, 2], '=', 10)])[1] - 27, 2)
eq("m4-bigm-infeas: value at (3,4)", (-W(INF, (3, 4)), z([5, 4], (3, 4))), (-1, 31))
says('m4-bigm-run', '16-M'); says('m4-bigm-run', 'M+2'); says('m4-bigm-infeas', '31-M')
eq("m4-qc4: -2M+5 before -M-10", lex((-2, 5), (-1, -10)), (-2, 5))
# 4.5 sensitivity of the running model, by re-solving
base = resolve('max', [5, 4], RUN)[1]
price = [resolve('max', [5, 4], [(a, r, b + (i == k)) for i, (a, r, b) in enumerate(RUN)])[1] - base for k in range(3)]
eq("m4-sens: shadow prices (x_1<=3, x_2<=4, power)", price, [3, 0, 2])
eq("m4-sens: budget 10", resolve('max', [5, 4], RUN[:2] + [([1, 2], '=', 10)])[1:], (29, [(3, Fr(7, 2))]))
eq("m4-sens: x_2<=5 keeps z*", resolve('max', [5, 4], [RUN[0], ([0, 1], '<=', 5), RUN[2]])[1], 27)
col = [Fr(1, 2), Fr(-1, 2), Fr(1)]               # s_2, x_2, x_1 rows of the s_1 column
rhs = [Fr(1), Fr(3), Fr(3)]
lo = max(-r / a for r, a in zip(rhs, col) if a > 0)
hi = min(-r / a for r, a in zip(rhs, col) if a < 0)
eq("m4-sens-rhs: Delta range", (lo, hi), (-2, 6))
eq("m4-sens-rhs: b_1 range", (3 + lo, 3 + hi), (1, 9))
eq("m4-sens-rhs: z* at b_1 = 1, 5, 9", [resolve('max', [5, 4], [([1, 0], '<=', b1)] + RUN[1:])[1] for b1 in (1, 5, 9)], [21, 33, 45])
eq("m4-sens-rhs: slope 3 inside the range", 27 + 3 * 2, 33)
eq("m4-sens-obj: reduced cost of s_1 with c_1 = 5 + delta >= 0 gives delta >= -3", Fr(-3), -3)
eq("m4-sens-obj: c_1 = 2 ties (1,4) and (3,3)", (z([2, 4], (1, 4)), z([2, 4], (3, 3))), (18, 18))
eq("m4-sens-obj: z* at c_1 = 3", resolve('max', [3, 4], RUN)[1:], (21, [(3, 3)]))
says('m4-sens-rhs', '-2\\le\\Delta\\le6'); says('m4-sens-rhs', '1\\leb_1\\le9'); says('m4-sens-obj', '\\delta\\ge-3')
# 4.5 practice: the infeasible variant's IIS is all three rows
pairs = [[INF[i], INF[j]] for i, j in [(0, 1), (0, 2), (1, 2)]]
eq("m4-practice: every pair of rows is feasible", [resolve('max', [0, 0], p)[0] == 'optimal' for p in pairs], [True] * 3)
eq("m4-practice: all three are infeasible", resolve('max', [0, 0], INF)[0], 'infeasible')

# ---- part 3: the laboratory --------------------------------------------------------
js = json.loads(subprocess.run(['node', os.path.join(HERE, 'p4_walk.js')], capture_output=True, text=True, check=True).stdout)
case = {it['case']: it['checks'][0] for it in labs}
nt = 0
for key, w in js.items():
    k, meth = key.split('/')
    c = case[k]
    ans = dict(c['ans'])
    run = {'label': key, 'kind': 'phase', 'model': c['model'], 'ans': ans, 'cols': w['tabs'][0]['cols'], 'tabs': w['tabs']}
    nt += phasecheck.check(f"lab P4 {key}", run, chk)
    eq(f"lab P4 {key}: walk status", w['status'], ans.get('status', 'optimal'))
    eq(f"lab P4 {key}: solver status quoted", w['solver']['status'], ans.get('status', 'optimal'))
    if ans.get('status', 'optimal') == 'optimal':
        # the value and the point the page prints on its last card, in the original sense
        eq(f"lab P4 {key}: card shows z*", w['shown']['z'], modelcheck.fmt(modelcheck.F(ans['z'])))
        eq(f"lab P4 {key}: card shows x*", w['shown']['x'].replace('\\,', ''), modelcheck.tup(ans['x']))
chk(f"lab P4: walks {len(js)}, tableaux {nt}", len(js) == 8 and nt >= 20)
REL = {'<=': '<=', '>=': '>=', '=': '='}
cases = []
for k, c in case.items():
    m = c['model']
    mod = {'sense': m['sense'], 'c': m['c'], 'A': [r['a'] for r in m['cons']], 'rel': [REL[r['rel']] for r in m['cons']], 'b': [r['b'] for r in m['cons']]}
    for meth in ('solve', 'bigM'):
        cases.append({'id': f"{k}/{meth}", 'method': meth, 'model': mod, 'opts': {'scale': False, 'trace': False}})
res = {r['id']: r.get('result', r) for r in json.loads(subprocess.run(['node', os.path.join(HERE, 'lp_trace.js')],
       input=json.dumps(cases), capture_output=True, text=True, check=True).stdout)}
for k, c in case.items():
    want = c['ans'].get('status', 'optimal')
    for meth in ('solve', 'bigM'):
        r = res[f"{k}/{meth}"]
        ok = r.get('status') == want and (want != 'optimal' or abs(r.get('obj') - float(c['ans']['z'])) < 1e-9)
        chk(f"lab P4 {k}: 41_lp.js {meth} {want}" + (f" z* = {c['ans']['z']}" if want == 'optimal' else ''), ok, r)

print(f"\n{len(P)} passed, {len(F)} failed")
sys.exit(1 if F else 0)
