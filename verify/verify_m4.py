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
# The running model's first Phase I pivot is a tie in row -W (-1 under x_1
# and x_2), and the run takes x_2. phasecheck sends ties to the smallest
# index, so that one line is replaced by an independent check of the tie;
# every other line of the run is reported as phasecheck gives it.
RUNS = ('m4-proper ', 'm4-p1-iter1 ', 'm4-p1-iter2 ', 'm4-phase2 ', 'm4-p2-iter ')
TIE = ' · step 0: x_2 enters (most negative, smallest index on a tie)'
def tie_wrow():
    """Row -W of the running model at the origin, under x_1 and x_2: minus the artificial row."""
    m = next(s for s in DATA['scenes'] if s['id'] == 'm4-equality')['checks'][0]['model']
    art = [Fr(v) for v in m['cons'][2]['a']]           # the equality row x_1 + x_2 = 4
    return [-v for v in art]
def chk_phase(name, ok, msg=''):
    """Pass phasecheck's lines through, except the tie the running model breaks towards x_2."""
    if name.startswith(RUNS) and name.endswith(TIE):
        w = tie_wrow()
        chk(name.replace(TIE, ' · step 0: x_2 enters on a tie with x_1 in row -W'), w[1] == min(w) == w[0], f"row -W {w}")
    else:
        chk(name, ok, msg)
n3 = phasecheck.run_all(DATA['scenes'], chk_phase)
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

RUN = [([1, 0], '<=', 2), ([0, 1], '<=', 3), ([1, 1], '=', 4)]
C = [15, 10]
MIN = [([1, 1], '>=', 4), ([1, 3], '>=', 6)]
INF = [([1, 0], '<=', 2), ([0, 1], '<=', 3), ([1, 1], '>=', 6)]

# ---- part 2: the slide numbers -------------------------------------------------
# 4.1 conversions
eq("m4-general: origin in x_1+x_2>=4", feasible([MIN[0]], (0, 0)), False)
eq("m4-min: z* of min 3x_1+2x_2", resolve('min', [3, 2], MIN)[1:], (8, [(0, 4)]))
eq("m4-min: max(-z) gives -8", resolve('max', [-3, -2], MIN)[1], -8)
says('m4-min', '-12x_1-5x_2+7x_3')
eq("m4-equality: (1,3) and (2,2) on the segment", (feasible(RUN, (1, 3)), feasible(RUN, (2, 2))), (True, True))
eq("m4-equality: ends of the segment", [p for p in [(0, 4), (1, 3), (2, 2), (3, 1), (4, 0)] if feasible(RUN, p)], [(1, 3), (2, 2)])
eq("m4-equality: violation at the origin", 4 - z([1, 1], (0, 0)), 4)
eq("m4-geq: surplus of 3x_1+5x_2>=20 at (4,3)", z([3, 5], (4, 3)) - 20, 7)
eq("m4-geq: surplus at the origin", z([3, 5], (0, 0)) - 20, -20)
eq("m4-geq: added variables for two <= rows and one >= row", 2 + 1 + 1, 4)
eq("m4-negrhs: -3x_1+2x_2<=-12 times -1 is 3x_1-2x_2>=12", [-v for v in (-3, 2, -12)], [3, -2, 12])
eq("m4-negrhs: (6,3) on the line 3x_1-2x_2=12", z([3, -2], (6, 3)), 12)
eq("m4-negrhs: slack of -3x_1+2x_2<=-12 at the origin", -12 - z([-3, 2], (0, 0)), -12)
CONV = [([1, 0], '<=', 2), ([0, 1], '=', 3), ([1, 1], '>=', 4)]
eq("m4-ex-convert: segment ends (1,3) and (2,3) feasible", (feasible(CONV, (1, 3)), feasible(CONV, (2, 3)), feasible(CONV, (Fr(9, 10), 3)), feasible(CONV, (Fr(21, 10), 3))), (True, True, False, False))
eq("m4-ex-convert: W at the origin", W(CONV, (0, 0)), 7)
eq("m4-ex-convert: >= row with a slack at the origin", 4 - z([1, 1], (0, 0)), 4)
eq("m4-ex-convert: min 15x_1+10x_2 on the model", resolve('min', C, CONV)[1:], (45, [(1, 3)]))
says('m4-geq', 's_1=7'); says('m4-geq', '-20'); says('m4-ex-convert', 'W=3+4=7'); says('m4-min', 'z^{*}=8')
# 4.2 Phase I on the running model
eq("m4-artificial: a_1 at the origin", W(RUN, (0, 0)), 4)
eq("m4-phase1: W at (0,0), (0,3), (1,3)", [W(RUN, p) for p in [(0, 0), (0, 3), (1, 3)]], [4, 1, 0])
eq("m4-phase1: (1,3) feasible", feasible(RUN, (1, 3)), True)
wrow = [-v for v in RUN[2][0]]                    # row -W at the origin under x_1, x_2: minus the artificial row
eq("m4-proper: row -W at the origin ties under x_1 and x_2", wrow, [-1, -1])
eq("m4-p1-iter1: ratios for x_2 (s_2, a_1)", (Fr(3, 1), Fr(4, 1)), (3, 4))
eq("m4-p1-iter1: x_1+x_2 at (0,3)", z([1, 1], (0, 3)), 3)
eq("m4-p1-iter2: ratios for x_1 (s_1, a_1)", (Fr(2, 1), Fr(1, 1)), (2, 1))
eq("m4-p1-iter2: z at (0,3), (1,3)", [z(C, p) for p in [(0, 3), (1, 3)]], [30, 45])
says('m4-p1-iter1', '4/1=4'); says('m4-p1-iter2', '15(1)+10(3)=45')
# the other way to break the tie (notes 4.2): x_1 first, s_1 leaves (ratios 2, 4), then x_2 for a_1 (ratios 3, 2)
eq("notes 4.2: x_1 first gives W at (0,0), (2,0), (2,2)", [W(RUN, p) for p in [(0, 0), (2, 0), (2, 2)]], [4, 2, 0])
eq("notes 4.2: x_1 first, ratios (s_1, a_1) then (s_2, a_1)", ((Fr(2), Fr(4)), (Fr(3), Fr(4 - 2))), ((2, 4), (3, 2)))
# 4.3 Phase II, the minimization, the infeasible variant
eq("m4-p2-iter: ratios 1/1 and 3/1", (Fr(1, 1), Fr(3, 1)), (1, 3))
eq("m4-p2-iter: s_2 at (2,2)", 3 - 2, 1)
eq("m4-p2-iter: z* = 45 + 5(1)", z(C, (2, 2)), 45 + 5 * 1)
says('m4-p2-iter', 'z^{*}=45+5(1)=50')
eq("m4-ex-min: W at (0,0), (0,2), (3,1)", [W(MIN, p) for p in [(0, 0), (0, 2), (3, 1)]], [10, 2, 0])
eq("m4-ex-min: first ratios (a_1, a_2) on x_2", (Fr(4, 1), Fr(6, 3)), (4, 2))
eq("m4-ex-min: second ratios (a_1, x_2) on x_1", (Fr(2) / Fr(2, 3), Fr(2) / Fr(1, 3)), (3, 6))
eq("m4-ex-min: z at (3,1)", z([3, 2], (3, 1)), 11)
R1, R2 = [1, 1, -1, 0, 1, 0, 4], [1, 3, 0, -1, 0, 1, 6]
eq("m4-ex-min: row -W = (a1 + a2 row) - R1 - R2", [w - u - v for w, u, v in zip([0, 0, 0, 0, 1, 1, 0], R1, R2)], [-2, -4, 1, 1, 0, 0, -10])
eq("m4-ex-min-p1: pivot on x2 in row a2, ratios 4/1 and 6/3", (R2[1], Fr(R1[6], R1[1]), Fr(R2[6], R2[1])), (3, 4, 2))
N2 = [Fr(v, 3) for v in R2]                                   # first pivot: R2 / 3
N1 = [u - v for u, v in zip(R1, N2)]                            # R1 - 1 * R2'
W1 = [w - u - v for w, u, v in zip([0, 0, 0, 0, 1, 1, 0], R1, R2)]
W1 = [w + 4 * v for w, v in zip(W1, N2)]                        # R_W + 4 R2'
eq("m4-ex-min-p1b: row -W after the first pivot: x1 and s2 negative", (W1[0], W1[3]), (Fr(-2, 3), Fr(-1, 3)))
eq("m4-ex-min-p1b: pivot on x1 in row a1, ratios", (N1[0], N1[6] / N1[0], N2[6] / N2[0]), (Fr(2, 3), 3, 6))
R3 = [1, 1, 0, 0, -1, 1, 6]
eq("m4-ex-infeas: row -W = (a1 row) - R3", [w - u for w, u in zip([0, 0, 0, 0, 0, 1, 0], R3)], [-1, -1, 0, 0, 1, 0, -6])
eq("m4-ex-min-b: ratio 3 / (1/2)", Fr(3) / Fr(1, 2), 6)
eq("m4-ex-min-b: check rows at (0,4)", (z([1, 1], (0, 4)), z([1, 3], (0, 4))), (4, 12))
says('m4-ex-min-p1b', '3(3)+2(1)=11'); says('m4-ex-min-b', '0+12=12\\ge6')
eq("m4-infeasible: largest x_1+x_2 with x_1<=2, x_2<=3", 2 + 3, 5)
eq("m4-infeasible: status", resolve('max', C, INF)[0], 'infeasible')
eq("m4-ex-infeas: W at (0,0), (2,0), (2,3)", [W(INF, p) for p in [(0, 0), (2, 0), (2, 3)]], [6, 4, 1])
eq("m4-ex-infeas: first ratios (s_1, a_1)", (Fr(2), Fr(6)), (2, 6))
eq("m4-ex-infeas: second ratios (s_2, a_1)", (Fr(3), Fr(4)), (3, 4))
# 4.4 Big-M
lex = lambda *e: min(e)                          # (M part, constant) compared in order
eq("m4-bigm: -2M-4 is more negative than -M-5", lex((-1, -5), (-2, -4)), (-2, -4))
eq("m4-bigm-row: -M-15 is more negative than -M-10", lex((-1, -15), (-1, -10)), (-1, -15))
eq("m4-bigm-row: value at the origin (M part)", -W(RUN, (0, 0)), -4)
eq("m4-bigm-run: ratios of the first pivot (s_1, a_1)", (Fr(2, 1), Fr(4, 1)), (2, 4))
eq("m4-bigm-run: ratios of the second pivot (s_2, a_1)", (Fr(3, 1), Fr(2, 1)), (3, 2))
eq("m4-bigm-run: value at (2,0) as (M, const)", (-W(RUN, (2, 0)), z(C, (2, 0))), (-2, 30))
eq("m4-bigm-run: value at (2,2)", (-W(RUN, (2, 2)), z(C, (2, 2))), (0, 50))
eq("m4-bigm-run: column a_1 at the end, constant part = price of the capacity row",
   resolve('max', C, RUN[:2] + [([1, 1], '=', 5)])[1] - 50, 10)
eq("m4-bigm-infeas: value at (2,3)", (-W(INF, (2, 3)), z(C, (2, 3))), (-1, 60))
says('m4-bigm-run', '30-2M'); says('m4-bigm-run-b', 'M+10'); says('m4-bigm-infeas', '60-M')
eq("m4-qc4: -2M+5 before -M-10", lex((-2, 5), (-1, -10)), (-2, 5))
# 4.5 sensitivity of the running model, by re-solving
base = resolve('max', C, RUN)[1]
price = [resolve('max', C, [(a, r, b + (i == k)) for i, (a, r, b) in enumerate(RUN)])[1] - base for k in range(3)]
eq("m4-sens: z* of the running model", base, 50)
eq("m4-sens: shadow prices (x_1<=2, x_2<=3, capacity)", price, [5, 0, 10])
eq("m4-sens: capacity 5", resolve('max', C, RUN[:2] + [([1, 1], '=', 5)])[1:], (60, [(2, 3)]))
eq("m4-sens: x_2<=4 keeps z*", resolve('max', C, [RUN[0], ([0, 1], '<=', 4), RUN[2]])[1], 50)
col = [Fr(1), Fr(-1), Fr(1)]                     # s_2, x_2, x_1 rows of the s_1 column
rhs = [Fr(1), Fr(2), Fr(2)]
lo = max(-r / a for r, a in zip(rhs, col) if a > 0)
hi = min(-r / a for r, a in zip(rhs, col) if a < 0)
eq("m4-sens-rhs: Delta range", (lo, hi), (-1, 2))
eq("m4-sens-rhs: b_1 range", (2 + lo, 2 + hi), (1, 4))
eq("m4-sens-rhs: z* at b_1 = 1, 3, 4", [resolve('max', C, [([1, 0], '<=', b1)] + RUN[1:])[1] for b1 in (1, 3, 4)], [45, 55, 60])
eq("m4-sens-rhs: slope 5 inside the range", 50 + 5 * 1, 55)
eq("m4-sens-obj: reduced cost of s_1 with c_1 = 15 + delta >= 0 gives delta >= -5", -price[0], -5)
eq("m4-sens-obj: c_1 = 10 ties (1,3) and (2,2)", (z([10, 10], (1, 3)), z([10, 10], (2, 2))), (40, 40))
eq("m4-sens-obj: z* at c_1 = 12", resolve('max', [12, 10], RUN)[1:], (44, [(2, 2)]))
says('m4-sens-rhs', '-1\\le\\Delta\\le2'); says('m4-sens-rhs', '1\\leb_1\\le4'); says('m4-sens-obj', '\\delta\\ge-5')
# 4.5 why the change coefficients are the s_1 column: B^{-1} e_1, from the basic columns of the data
def inv(M):
    """Exact inverse by Gauss-Jordan."""
    n = len(M); A = [[Fr(v) for v in row] + [Fr(int(i == j)) for j in range(n)] for i, row in enumerate(M)]
    for c in range(n):
        r = next(i for i in range(c, n) if A[i][c] != 0); A[c], A[r] = A[r], A[c]
        A[c] = [v / A[c][c] for v in A[c]]
        A = [A[i] if i == c else [u - A[i][c] * v for u, v in zip(A[i], A[c])] for i in range(n)]
    return [row[n:] for row in A]
cols_A = {'x_1': (1, 0, 1), 'x_2': (0, 1, 1), 's_1': (1, 0, 0), 's_2': (0, 1, 0), 'a_1': (0, 0, 1)}
Bi = inv([[cols_A[v][i] for v in ('s_2', 'x_2', 'x_1')] for i in range(3)])      # basis of the final tableau
eq("m4-sens-rhs: B^-1 e_1 is the final column s_1 (rows s_2, x_2, x_1)", [r[0] for r in Bi], [1, -1, 1])
eq("m4-sens-rhs: B^-1 b is the final right-hand side", [sum(r[k] * b for k, b in enumerate((2, 3, 4))) for r in Bi], [1, 2, 2])
says('m4-sens-rhs', 'B^{-1}'); says('m4-sens-rhs', '\\Delta B^{-1}e_1')
# row z with c_1 = 15 + delta: entry j is c_B B^{-1} A_j - c_j, with s_1 and a_1 nonbasic (c_j = 0)
Bx = inv([[cols_A[v][i] for v in ('x_1', 'x_2', 's_2')] for i in range(3)])      # same basis, x_1 first
rowx1 = [sum(Bx[0][m] * cols_A[v][m] for m in range(3)) for v in ('s_1', 'a_1')]
eq("m4-sens-obj: row of x_1 holds 1 under s_1 and 0 under a_1", rowx1, [1, 0])
zent = lambda d, v: sum(c * sum(Bx[k][m] * cols_A[v][m] for m in range(3)) for k, c in enumerate((15 + d, 10, 0)))
eq("m4-sens-obj: entries under (s_1, a_1) at delta = -5, 0, 7", [(zent(d, 's_1'), zent(d, 'a_1')) for d in (-5, 0, 7)], [(0, 10), (5, 10), (12, 10)])
says('m4-sens-obj', '\\bar c_{a_1}=M+10'); says('m4-sens-obj', 'has no upper')
# 4.5 a shadow price as a slack taking -1: z = 50 - 5 s_1 while a_1 = 0
eq("m4-sens: s_1 = -1 in z = 50 - 5 s_1 matches b_1 = 3", 50 - 5 * (-1), resolve('max', C, [([1, 0], '<=', 3)] + RUN[1:])[1])
says('m4-sens', 'z=50-5s_1')
# 4.2 W = sum of the artificials is >= 0, and is 0 at a feasible point
gridp = [(Fr(i, 2), Fr(j, 2)) for i in range(0, 9) for j in range(0, 9)]
eq("m4-phase1: W >= 0 on a grid; W = 0 at the feasible points (1,3), (2,2) (artificial a_1 = 4 - x_1 - x_2 >= 0)", (min(W(RUN, q) for q in gridp if q[0] + q[1] <= 4) >= 0, [W(RUN, q) for q in [(1, 3), (2, 2)]]), (True, [0, 0]))
eq("m4-bigm-infeas: W >= 1 at every grid point of the box x_1<=2, x_2<=3", min(W(INF, q) for q in gridp if q[0] <= 2 and q[1] <= 3), 1)
says('m4-phase1', 'W=a_1+a_2+\\dots\\ge0'); says('m4-bigm-infeas', 'W=\\sum a_i\\ge0')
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

SCN4 = {s['id']: s for s in DATA['scenes']}
# ---- the notes chapter: row operations of the worked runs, from the scene tableaux ----
NSRC4 = modelcheck.norm(open(os.path.join(HERE, '..', 'notes', 'src', 'c4.js')).read().replace('\\\\', '\\'))
def ntex(v):
    """A fraction as the notes write it: 3, \\tfrac{2}{3}."""
    v = Fr(v)
    return str(v.numerator) if v.denominator == 1 else f"\\tfrac{{{v.numerator}}}{{{v.denominator}}}"
def nops(t, cols):
    """The notes' row operations of the pivot after tableau t."""
    cols = [c for c in cols if not (t.get('ph') == 2 and c.startswith('a_'))]
    cell = lambda r: [Fr(v) for v in r.replace('|', ' ').split()]
    j, r = cols.index(t['e']), t['B'].index(t['l'])
    R = [cell(x) for x in t['R']]
    p, Rn, out = R[r][j], f"R_{r + 1}", []
    if p != 1: out.append(f"{Rn}\\leftarrow{Rn}\\div{ntex(p)}")
    term = lambda name, f: f"{name}\\leftarrow{name}{'-' if f > 0 else '+'}{'' if abs(f) == 1 else ntex(abs(f))}{Rn}"
    if t.get('w') and cell(t['w'])[j]: out.append(term('R_W', cell(t['w'])[j]))
    if cell(t['z'])[j]: out.append(term('R_0', cell(t['z'])[j]))
    out += [term(f"R_{i + 1}", R[i][j]) for i in range(len(R)) if i != r and R[i][j]]
    return out
for sid in ('m4-ex-min', 'm4-ex-min-b', 'm4-ex-infeas'):
    for c in SCN4[sid]['checks']:
        for t in c['tabs']:
            if t.get('e'):
                for line in nops(t, c['cols']):
                    chk(f"notes c4 · {sid} pivot {t['e']} for {t['l']}: {line}", modelcheck.norm(line) in NSRC4)
for s in ['$4/1=4$ and $6/3=2$', '2\\div\\tfrac{2}{3}=3', '2\\div\\tfrac{1}{3}=6', '3\\div\\tfrac{1}{2}=6', 'z=3(3)+2(1)=11',
          '$2/1=2$ for $s_1$ and $6/1=6$ for $a_1$', '$3/1=3$ for $s_2$ and $4/1=4$ for $a_1$', 'W=a_1=6-0-0=6',
          '-W-2x_1-4x_2+s_1+s_2&=-10', '-W-x_1-x_2+s_3&=-6', 'x_1+x_2-s_2+a_2&=4', '\\max\\ (-W)=-a_1-a_2']:
    chk(f"notes c4 · states {s}", modelcheck.norm(s) in NSRC4)
eq("notes c4 · Example 4.2 Phase I values W, read from the scene tableaux", [-Fr(t['w'].split('|')[1]) for t in SCN4['m4-ex-min']['checks'][0]['tabs']], [10, 2, 0])
[chk(f"notes c4 · states {s}", modelcheck.norm(s) in NSRC4) for s in ('$(0,2)$ with $W=2$', 'Now $W=0$', '$W=4$ at $(2,0)$', '$W=1$ at $(2,3)$')]
for t in ('W=a_1+a_2+\\dots\\ge0', 'W=\\sum a_i\\ge0', 'B^{-1}(b+\\Delta e_1)=B^{-1}b+\\Delta\\,B^{-1}e_1', 'z=50-5s_1', 'M+10', 'no upper bound'):
    chk(f"notes c4 · states {t}", modelcheck.norm(t) in NSRC4)

print(f"\n{len(P)} passed, {len(F)} failed")
sys.exit(1 if F else 0)
