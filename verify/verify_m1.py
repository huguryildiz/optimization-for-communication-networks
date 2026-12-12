#!/usr/bin/env python3
"""Recompute every number stated on the Module 1 slides (82_scenes_m1.js).

Every scene that solves a model carries it in `checks` beside its prose.
Those models are re-solved by modelcheck.py (exact corners for two
variables, HiGHS otherwise), compared with the stated answer, and the model
and the answer are looked up in the scene's own text (verify/extract.js).
The rest of this script recomputes the numbers a model cannot give (the
power curve, the counts, the backward recursion, the cut capacities) with
Fractions and SciPy, and looks each one up in its scene's text.

Run with the project venv:   cd verify && ../.venv/bin/python verify_m1.py
Test the checks on a changed copy: verify_m1.py --swap 82_scenes_m1.js=/tmp/x.js"""
import itertools, sys
from fractions import Fraction as Fr
import numpy as np
from scipy.optimize import linprog
import modelcheck

P, F = [], []
def chk(name, ok, msg=''):
    """Record and print one PASS/FAIL line."""
    (P if ok else F).append(name)
    print(("PASS  " if ok else "FAIL  ") + name + ("" if ok else "\n      " + str(msg)))

def eq(name, got, want):
    """Exact comparison of a computed value with the stated one."""
    chk(f"{name} = {want}", got == want, f"got {got}")

# ---- the scenes' own models and text --------------------------------------
SWAP = dict(a.split('=', 1) for a in sys.argv[sys.argv.index('--swap') + 1:sys.argv.index('--swap') + 2]) if '--swap' in sys.argv else {}
DATA = modelcheck.load('M1', SWAP)
TXT = {s['id']: modelcheck.norm(s['text']) for s in DATA['scenes']}
nm = modelcheck.run_all(DATA['scenes'], chk)
chk(f"scene models checked ({nm})", nm >= 17, nm)

def said(sid, *tex):
    """Each stated TeX fragment appears in the scene's text."""
    for t in tex:
        chk(f"{sid} · text states {t}", modelcheck.norm(t) in TXT.get(sid, ''))

# ---- exact two-variable geometry ------------------------------------------
def norm(cons):
    """Constraints as Fractions, plus x1, x2 >= 0."""
    out = [([Fr(v) for v in a], r, Fr(b)) for a, r, b in cons]
    out += [([Fr(1), Fr(0)], '>=', Fr(0)), ([Fr(0), Fr(1)], '>=', Fr(0))]
    return out

def ok(C, x):
    """Does x satisfy every constraint exactly?"""
    for a, r, b in C:
        v = a[0] * x[0] + a[1] * x[1]
        if (r == '<=' and v > b) or (r == '>=' and v < b) or (r == '=' and v != b):
            return False
    return True

def cross(a1, b1, a2, b2):
    """Crossing of two lines a.x = b; None when parallel."""
    d = a1[0] * a2[1] - a1[1] * a2[0]
    if d == 0:
        return None
    return ((b1 * a2[1] - a1[1] * b2) / d, (a1[0] * b2 - b1 * a2[0]) / d)

def corners(cons):
    """Feasible corners of a two-variable region, exactly."""
    C = norm(cons)
    pts = set()
    for (a1, _, b1), (a2, _, b2) in itertools.combinations(C, 2):
        p = cross(a1, b1, a2, b2)
        if p is not None and ok(C, p):
            pts.add(p)
    return sorted(pts)

def z(c, p):
    """Objective value at a point."""
    return Fr(c[0]) * p[0] + Fr(c[1]) * p[1]

def best(c, cons, sense='max'):
    """Optimal value and optimal corners by enumeration."""
    vals = {p: z(c, p) for p in corners(cons)}
    zs = max(vals.values()) if sense == 'max' else min(vals.values())
    return zs, sorted(p for p in vals if vals[p] == zs)

def highs(c, cons, sense='max'):
    """Optimal value and plan from HiGHS (scipy linprog)."""
    Au, bu = [], []
    for a, r, b in cons:
        if r == '<=': Au.append(a); bu.append(b)
        else: Au.append([-v for v in a]); bu.append(-b)
    s = -1 if sense == 'max' else 1
    res = linprog([s * v for v in c], A_ub=Au, b_ub=bu, bounds=[(0, None)] * 2, method='highs')
    return s * res.fun, list(res.x)

def agree(name, c, cons, want, sense='max'):
    """HiGHS gives the stated optimal value."""
    v, _ = highs(c, cons, sense)
    chk(f"{name} · HiGHS optimal {want}", abs(v - float(want)) < 1e-9, v)

def P2(*v):
    """A point with Fraction coordinates."""
    return tuple(Fr(x) for x in v)

# ---- 1.1 What optimization is: the transmit-power example ----------------
# C(p) = p + 4/p; the minimum is where C'(p) = 1 - 4/p^2 = 0, so p = 2
C = lambda p: p + Fr(4) / p
eq("m1-what · C'(2) = 1 - 4/4", 1 - Fr(4) / 4, 0)
eq("m1-what · C(2)", C(Fr(2)), 4)
grid = [Fr(k, 100) for k in range(50, 601)]
eq("m1-what · grid minimum on [0.5, 6] at p", min(grid, key=C), 2)
eq("m1-what · limit p <= 1.5: best p", min([p for p in grid if p <= Fr(3, 2)], key=C), Fr(3, 2))
eq("m1-what · C(1.5) = 1.5 + 8/3", C(Fr(3, 2)), Fr(25, 6))
chk("m1-what · C(1.5) prints 4.17", f"{float(C(Fr(3, 2))):.2f}" == "4.17")

# ---- 1.1 The running model: one satellite pass ----------------------------
# x1 GB of images (2 min/GB), x2 GB of telemetry (1 min/GB); 10 min pass, 6 GB disk
RUN = [([2, 1], '<=', 10), ([1, 1], '<=', 6)]
CRUN = [5, 3]
eq("running · corners", corners(RUN), sorted([P2(0, 0), P2(5, 0), P2(4, 2), P2(0, 6)]))
eq("running · corner z", [z(CRUN, p) for p in [P2(0, 0), P2(5, 0), P2(4, 2), P2(0, 6)]], [0, 25, 26, 18])
eq("running · optimum", best(CRUN, RUN), (26, [P2(4, 2)]))
agree("running", CRUN, RUN, 26)
eq("running · time at (4,2)", 2 * 4 + 2, 10)
eq("running · disk at (4,2)", 4 + 2, 6)
eq("running · images first: x1 = 10/2", Fr(10, 2), 5)
chk("running · (5,0) feasible", ok(norm(RUN), P2(5, 0)))
eq("running · (5,0) value", z(CRUN, P2(5, 0)), 25)
eq("running · disk unused at (5,0)", 6 - 5, 1)
eq("running · gain of the model plan", 26 - 25, 1)

# ---- 1.2 Real data: the disk estimate -------------------------------------
# with both rows binding: x1 = 10 - s, x2 = 2s - 10, for 5 <= s <= 10
for s, plan, val in [(Fr(11, 2), P2(Fr(9, 2), 1), Fr(51, 2)), (6, P2(4, 2), 26), (Fr(13, 2), P2(Fr(7, 2), 3), Fr(53, 2))]:
    cons = [([2, 1], '<=', 10), ([1, 1], '<=', s)]
    eq(f"m1-data · s = {s}: plan", best(CRUN, cons), (val, [plan]))
    agree(f"m1-data · s = {s}", CRUN, cons, val)
    eq(f"m1-data · s = {s}: x = (10 - s, 2s - 10)", plan, (10 - Fr(s), 2 * Fr(s) - 10))

# ---- 1.2 Numerical implementation: two nearly parallel lines --------------
L1 = ([Fr(1), Fr(1)], Fr(4))
eq("m1-numerics · x1 + x2 = 4, x1 + 1.1x2 = 4.2", cross(L1[0], L1[1], [Fr(1), Fr(11, 10)], Fr(21, 5)), P2(2, 2))
eq("m1-numerics · x1 + x2 = 4, x1 + 1.1x2 = 4.3", cross(L1[0], L1[1], [Fr(1), Fr(11, 10)], Fr(43, 10)), P2(1, 3))
eq("m1-numerics · 0.1 x2 = 0.2", Fr(2, 10) / Fr(1, 10), 2)
eq("m1-numerics · 0.1 x2 = 0.3", Fr(3, 10) / Fr(1, 10), 3)
eq("m1-numerics · slopes -1 and -1/1.1", (Fr(-1), Fr(-1) / Fr(11, 10)), (Fr(-1), Fr(-10, 11)))
eq("m1-numerics · data change 0.1 over 4.2, as % (rounded)", round(float(Fr(1, 10) / Fr(21, 5) * 100), 1), 2.4)
x = np.linalg.solve([[1, 1], [1, 1.1]], [4, 4.3])
chk("m1-numerics · float solve gives (1, 3)", np.allclose(x, [1, 3]), x)

# ---- 1.3 Verification: the swapped coefficients ---------------------------
BAD = [([1, 2], '<=', 10), ([1, 1], '<=', 6)]
eq("m1-verify · coded model corners", corners(BAD), sorted([P2(0, 0), P2(6, 0), P2(2, 4), P2(0, 5)]))
eq("m1-verify · coded model optimum", best(CRUN, BAD), (30, [P2(6, 0)]))
agree("m1-verify · coded", CRUN, BAD, 30)
eq("m1-verify · true time row at (6,0)", 2 * 6 + 0, 12)
chk("m1-verify · (6,0) breaks the true model", not ok(norm(RUN), P2(6, 0)))
eq("m1-verify · coded row at (6,0)", 6 + 2 * 0, 6)
eq("m1-verify · after the fix", best(CRUN, RUN), (26, [P2(4, 2)]))

# ---- 1.3 Validation: telemetry of at least 3 GB ---------------------------
VAL = RUN + [([0, 1], '>=', 3)]
eq("m1-validate · corners", corners(VAL), sorted([P2(0, 3), P2(3, 3), P2(0, 6)]))
eq("m1-validate · corner z", [z(CRUN, p) for p in [P2(0, 3), P2(3, 3), P2(0, 6)]], [9, 24, 18])
eq("m1-validate · optimum", best(CRUN, VAL), (24, [P2(3, 3)]))
agree("m1-validate", CRUN, VAL, 24)
chk("m1-validate · (4,2) breaks x2 >= 3", not ok(norm(VAL), P2(4, 2)))
eq("m1-validate · x2 = 3 meets x1 + x2 = 6 at x1", 6 - 3, 3)
eq("m1-validate · time at (3,3)", 2 * 3 + 3, 9)
eq("m1-validate · (3.5,3) disk", Fr(7, 2) + 3, Fr(13, 2))
eq("m1-validate · value given up", 26 - 24, 2)

# ---- 1.3 Sensitivity: the image value c1 ----------------------------------
sweep = [Fr(k, 4) for k in range(0, 41)]
stay = [c for c in sweep if P2(4, 2) in best([c, 3], RUN)[1]]
eq("m1-sens · (4,2) optimal for c1 in", (min(stay), max(stay)), (3, 6))
eq("m1-sens · tie at c1 = 3", best([3, 3], RUN), (18, [P2(0, 6), P2(4, 2)]))
eq("m1-sens · tie at c1 = 6", best([6, 3], RUN), (30, [P2(4, 2), P2(5, 0)]))
for c1, plan, val in [(2, P2(0, 6), 18), (4, P2(4, 2), 22), (5, P2(4, 2), 26), (7, P2(5, 0), 35)]:
    eq(f"m1-ex-sens · c1 = {c1}", best([c1, 3], RUN), (val, [plan]))
    agree(f"m1-ex-sens · c1 = {c1}", [c1, 3], RUN, val)
# z*(c1) = max(18, 4c1 + 6, 5c1): the three plan values as lines in c1
chk("m1-ex-sens · z*(c1) = max(18, 4c1+6, 5c1)", all(best([c, 3], RUN)[0] == max(18, 4 * c + 6, 5 * c) for c in sweep))
eq("m1-ex-sens · value of (4,2) is 4c1 + 6", [z([c, 3], P2(4, 2)) - 4 * c for c in (1, 5, 9)], [6, 6, 6])
eq("m1-ex-sens · 4c1 + 6 >= 18  <=>  c1 >= 3", Fr(18 - 6, 4), 3)
eq("m1-ex-sens · 4c1 + 6 >= 5c1  <=>  c1 <= 6", Fr(6), 6)
# the estimate intervals of m1-data and the quick check
chk("m1-sens · 5 +- 1 inside [3, 6]", all(P2(4, 2) in best([c, 3], RUN)[1] for c in (4, 5, 6)))
chk("m1-sens · 6.5 +- 1 leaves [3, 6]", Fr(15, 2) > 6)
eq("m1-sens · c1 = 5.5 keeps (4,2)", best([Fr(11, 2), 3], RUN)[1], [P2(4, 2)])
eq("m1-sens · c1 = 5.5 value 4(5.5)+6", best([Fr(11, 2), 3], RUN)[0], 28)

# ---- 1.4 Linear program: the satellite capacity plan ------------------------
# typed here independently of the scene file: value per MHz, watts per MHz, caps
CV, CW, CAP, PW = [58, 43, 5], [50, 55, 40], [70, 80, 65], 10000
res = linprog([-v for v in CV], A_ub=[CW], b_ub=[PW], bounds=[(0, u) for u in CAP], method='highs')
chk("m1-lp · HiGHS optimum (70, 80, 52.5), z* 7762.5", np.allclose(res.x, [70, 80, 52.5]) and abs(-res.fun - 7762.5) < 1e-9, (res.x, -res.fun))
# by hand: one shared limit, so the watts go first to the largest value per watt
ratio = [Fr(v, w) for v, w in zip(CV, CW)]
eq("m1-lp · value per watt 58/50, 43/55, 5/40", ratio, [Fr(29, 25), Fr(43, 55), Fr(1, 8)])
eq("m1-lp · order by value per watt", sorted(range(3), key=lambda j: -ratio[j]), [0, 1, 2])
left, xs = Fr(PW), []
for j in sorted(range(3), key=lambda j: -ratio[j]):
    xs.append(min(Fr(CAP[j]), left / CW[j])); left -= xs[-1] * CW[j]
eq("m1-lp · greedy plan", xs, [70, 80, Fr(105, 2)])
eq("m1-lp · watts 3500 + 4400 = 7900, 2100 left", (50 * 70, 55 * 80, 10000 - 50 * 70 - 55 * 80), (3500, 4400, 2100))
eq("m1-lp · x3 = 2100/40", Fr(2100, 40), Fr(105, 2))
eq("m1-lp · z* = 4060 + 3440 + 262.5", (58 * 70, 43 * 80, 5 * Fr(105, 2), 58 * 70 + 43 * 80 + 5 * Fr(105, 2)), (4060, 3440, Fr(525, 2), Fr(15525, 2)))
eq("m1-lp · every cap: 50(70)+55(80)+40(65)", 50 * 70 + 55 * 80 + 40 * 65, 10500)
eq("m1-lp · cut corners (70,80,52.5), (70,780/11,65), (60,80,65)",
   [(10000 - 50 * 70 - 55 * 80) / Fr(40), (10000 - 50 * 70 - 40 * 65) / Fr(55), (10000 - 55 * 80 - 40 * 65) / Fr(50)], [Fr(105, 2), Fr(780, 11), 60])
lp = next(c for s_ in DATA['scenes'] if s_['id'] == 'm1-lp' for c in s_['checks'])
eq("m1-lp · scene data = typed data", (lp['model']['c'], [c['a'] for c in lp['model']['cons']], [c['b'] for c in lp['model']['cons']]),
   (CV, [CW, [1, 0, 0], [0, 1, 0], [0, 0, 1]], [PW] + CAP))

# ---- 1.4 Network model: the shipping network from ST to LA -------------------
SHIP = {('ST', 'RO'): 50, ('ST', 'BO'): 70, ('ST', 'LI'): 40, ('RO', 'NY'): 60, ('BO', 'NY'): 40,
        ('BO', 'NO'): 50, ('LI', 'NO'): 30, ('NY', 'LA'): 80, ('NO', 'LA'): 70}
net = next(c for s_ in DATA['scenes'] if s_['id'] == 'm1-network' for c in s_['checks'])
eq("m1-network · scene arcs = typed arcs", {(u, v): c for u, v, c in net['model']['arcs']}, SHIP)
FLOW = {(u, v): f for u, v, f in net['flow']}
names = list(SHIP)
inner = ['RO', 'BO', 'LI', 'NY', 'NO']
A_eq = [[(1 if j == n else 0) - (1 if i == n else 0) for (i, j) in names] for n in inner]
res = linprog([-1 if i == 'ST' else 0 for (i, j) in names], A_eq=A_eq, b_eq=[0] * 5,
              bounds=[(0, SHIP[e]) for e in names], method='highs')
chk("m1-network · HiGHS maximum flow 150", abs(-res.fun - 150) < 1e-9, -res.fun)
chk("m1-network · drawn flow within capacity", all(0 <= FLOW[e] <= SHIP[e] for e in names))
for n in inner:
    eq(f"m1-network · conservation at {n} (in - out)", sum(f for (i, j), f in FLOW.items() if j == n) - sum(f for (i, j), f in FLOW.items() if i == n), 0)
eq("m1-network · flow value out of ST", sum(f for (i, j), f in FLOW.items() if i == 'ST'), 150)
eq("m1-network · conservation at BO: 70 = 30 + 40", (FLOW[('ST', 'BO')], FLOW[('BO', 'NY')], FLOW[('BO', 'NO')]), (70, 30, 40))
eq("m1-network · arcs into LA: 80 + 70", SHIP[('NY', 'LA')] + SHIP[('NO', 'LA')], 150)
cuts = {}
for bits in itertools.product([0, 1], repeat=5):
    S = {'ST'} | {n for n, b in zip(inner, bits) if b}
    cuts[frozenset(S)] = sum(u for (i, j), u in SHIP.items() if i in S and j not in S)
eq("m1-network · smallest cut", min(cuts.values()), 150)
eq("m1-network · minimum cuts: {ST,LI} and all but LA", sorted(sorted(S) for S, c in cuts.items() if c == 150),
   [['BO', 'LI', 'NO', 'NY', 'RO', 'ST'], ['LI', 'ST']])
# the drawn flow is the only maximum flow: every arc has one value over all of them
one = True
for k, e in enumerate(names):
    for sg in (1, -1):
        r = linprog([sg * (1 if q == k else 0) for q in range(len(names))], A_eq=A_eq + [[1 if i == 'ST' else 0 for (i, j) in names]],
                    b_eq=[0] * 5 + [150], bounds=[(0, SHIP[x]) for x in names], method='highs')
        one = one and abs(sg * r.fun - FLOW[e]) < 1e-9
chk("m1-network · the drawn flow is the only maximum flow", one)
eq("m1-network · full arcs (drawn thick)", sorted(e for e in names if FLOW[e] == SHIP[e]),
   sorted([('ST', 'RO'), ('ST', 'BO'), ('LI', 'NO'), ('NY', 'LA'), ('NO', 'LA')]))

# ---- 1.4 Integer program: the job schedule -----------------------------------
# typed here independently: each job's operations in machine order, [machine, start, end]
JOB = {1: [(1, 7, 23), (2, 23, 29), (3, 29, 46), (5, 46, 53), (4, 55, 64)],
       2: [(5, 15, 31), (4, 31, 41), (1, 53, 69), (3, 69, 74), (2, 74, 81)],
       3: [(4, 0, 18), (3, 18, 29), (5, 31, 42), (1, 42, 53), (2, 53, 61)],
       4: [(5, 0, 15), (1, 23, 41), (4, 41, 55), (3, 55, 61), (2, 61, 69)]}
js = next(c for s_ in DATA['scenes'] if s_['id'] == 'm1-ip' for c in s_['checks'])
eq("m1-ip · scene schedule = typed schedule", {int(j): [tuple(o) for o in ops] for j, ops in js['jobs'].items()}, JOB)
chk("m1-ip · every job visits each of the five machines once", all(sorted(m for m, _, _ in ops) == [1, 2, 3, 4, 5] for ops in JOB.values()))
chk("m1-ip · a job's operations do not overlap", all(a[2] <= b[1] for ops in JOB.values() for a, b in zip(ops, ops[1:])))
chk("m1-ip · a machine runs one job at a time", all(
    a[1] <= b[0] for m in range(1, 6)
    for a, b in itertools.pairwise(sorted((s_, e) for ops in JOB.values() for mm, s_, e in ops if mm == m))))
eq("m1-ip · the last job ends at", max(e for ops in JOB.values() for _, _, e in ops), 81)
# the shortest schedule of these operations in these orders, solved with PuLP and HiGHS
import pulp
pr = pulp.LpProblem("jobshop", pulp.LpMinimize)
st_ = {(j, m): pulp.LpVariable(f"s{j}_{m}", 0) for j in JOB for m, _, _ in JOB[j]}
du = {(j, m): e - s_ for j in JOB for m, s_, e in JOB[j]}
Cm = pulp.LpVariable("C", 0); pr += Cm
BIG = sum(du.values())
for j, ops in JOB.items():
    for a, b in zip(ops, ops[1:]):
        pr += st_[j, a[0]] + du[j, a[0]] <= st_[j, b[0]]
    pr += st_[j, ops[-1][0]] + du[j, ops[-1][0]] <= Cm
for m in range(1, 6):
    for i, k in itertools.combinations(JOB, 2):
        y = pulp.LpVariable(f"y{m}_{i}{k}", cat="Binary")
        pr += st_[i, m] + du[i, m] <= st_[k, m] + BIG * (1 - y)
        pr += st_[k, m] + du[k, m] <= st_[i, m] + BIG * y
pr.solve(pulp.HiGHS(msg=False, threads=1))
chk("m1-ip · shortest finish time of the job shop is 81", abs(pulp.value(Cm) - 81) < 1e-6, pulp.value(Cm))
eq("m1-ip · order binaries: 6 pairs on 5 machines", 6 * 5, 30)
eq("m1-ip · 4! orders on one machine", 4 * 3 * 2 * 1, 24)
chk("m1-ip · 24^5 = 7962624, about 8 x 10^6", 24 ** 5 == 7962624 and round(24 ** 5 / 1e6) == 8)
chk("m1-ip · 2^50 about 1.1 x 10^15", f"{2**50:.1e}" == "1.1e+15", f"{2**50:.1e}")
days = 2 ** 50 / 1e9 / 86400
chk("m1-ip · 2^50 plans at 10^9 per second about 13 days", round(days) == 13, days)

# ---- 1.4 Dynamic programming: the stage graph -----------------------------
DP = {('S', 'A1'): 2, ('S', 'A2'): 4, ('A1', 'B1'): 7, ('A1', 'B2'): 3,
      ('A2', 'B1'): 1, ('A2', 'B2'): 5, ('B1', 'T'): 4, ('B2', 'T'): 6}
f = {'T': 0}
for n in ['B1', 'B2', 'A1', 'A2', 'S']:
    f[n] = min(c + f[j] for (i, j), c in DP.items() if i == n)
eq("m1-dp · f(B1), f(B2)", (f['B1'], f['B2']), (4, 6))
eq("m1-dp · f(A1) = min(7+4, 3+6)", f['A1'], 9)
eq("m1-dp · f(A2) = min(1+4, 5+6)", f['A2'], 5)
eq("m1-dp · f(S) = min(2+9, 4+5)", f['S'], 9)
eq("m1-dp · path S-A2-B1-T", DP[('S', 'A2')] + DP[('A2', 'B1')] + DP[('B1', 'T')], 9)
# cheapest-next-arc rule: S->A1 (2), A1->B2 (3), B2->T (6)
eq("m1-dp · greedy path cost", 2 + 3 + 6, 11)
paths = [DP[('S', a)] + DP[(a, b)] + DP[(b, 'T')] for a in ('A1', 'A2') for b in ('B1', 'B2')]
eq("m1-dp · all four paths", sorted(paths), [9, 11, 13, 15])

# ---- 1.4 classification example and quick check ---------------------------
eq("m1-ex-classify · 8 links to build: 2^8 plans", 2 ** 8, 256)
eq("m1-quick · 5 years, keep or replace each year: 2^5 plans", 2 ** 5, 32)
eq("m1-quick · 12 yes-or-no decisions: 2^12 plans", 2 ** 12, 4096)
# the power cost is nonlinear: an affine function meets its chord at the midpoint, C does not
chk("m1-what · C(p)=p+4/p is nonlinear (midpoint of [1,3])", (C(Fr(1)) + C(Fr(3))) / 2 != C(Fr(2)))
# C''(p) = 8/p^3 changes with p, so the slope is not constant
d2 = lambda p: Fr(8) / p ** 3
chk("m1-what · C''(p)=8/p^3 not constant", d2(Fr(1)) != d2(Fr(2)) and d2(Fr(1)) > 0)

# ---- stated numbers, looked up in the scene text ----------------------------
eq("m1-what · C'(2) = 1 - 4/4 = 0 and C(2) = 2 + 2 = 4", (1 - 4 / 2 ** 2, 2 + 4 / 2), (0, 4))
said("m1-what", "C(p)=p+\\frac{4}{p}", "p\\le 3", "p=2", "C=2+2=4", "1-4/p^{2}=0", "p\\le1.5", "C(1.5)\\approx4.17")
said("m1-history", "1947", "1984")
said("m1-ex-model-b", "x_1&=10/2=5", "z=25", "z&=5(4)+3(2)=26", "$1$ GB of disk unused", "$2$ GB of telemetry, worth $6$ instead of $5$")
said("m1-data", "x_1=10-s", "x_2&=2s-10", "z^{*}=20+s", "5\\le s\\le10", "x_1=10-6.5=3.5", "x_2=2(6.5)-10=3")
said("m1-numerics", "0.1\\,x_2=0.2", "x_2&=2,\\ x_1=2", "0.1x_2=0.3", "(1,3)", "$10$", "$16$ significant digits")
said("m1-verify", "2(6)+0=12>10")
said("m1-ex-verify", "2(6)+0&=12>10", "6+0&=6\\le 6", "2(4)+2=10\\le10", "4+2=6\\le6")
said("m1-ex-validate", "z^{*}=5(3)+3(3)=24", "26-24=2", "2(3)+3=9\\le10", "3+3=6\\le6", "3\\ge3")
said("m1-sens", "3\\le c_1\\le 6", "z^{*}=4c_1+6", "z^{*}=4(5.5)+6=28")
said("m1-ex-sens", "4c_1+6\\ge 18", "c_1\\ge 3", "4c_1+6\\ge 5c_1", "c_1\\le 6", "z(5,0)=35", "z(4,2)=4(7)+6=34")
said("m1-lp", "(70,80,52.5)", "z^{*}=7762.5", "50(70)+55(80)+40(65)=10\\,500>10\\,000", "$58$, $43$, $5$ per MHz",
     "$50$, $55$, $40$ W of the $10\\,000$ W", "x_1\\le70", "x_2&\\le80", "x_3\\le65")
said("m1-network", "f_{\\text{ST,BO}}=f_{\\text{BO,NY}}+f_{\\text{BO,NO}}", "70=30+40", "80+70=150", "$80$ and $70$", "flow of $150$")
said("m1-ip", "2^{n}", "10^{9}", "2^{50}", "$13$ days", "4!=4\\cdot3\\cdot2\\cdot1=24", "24^{5}\\approx8\\times10^{6}", "time $81$")
said("m1-dp", "\\min\\{7+4,\\,3+6\\}=9", "\\min\\{1+4,\\,5+6\\}=5", "\\min\\{2+9,\\,4+5\\}=9", "2+3+6=11")
said("m1-ex-classify", "2^{8}=256")
said("m1-what", "nonlinear program")
said("m1-families", "linearity test", "nonlinear program", "also a linear program")
said("m1-ex-classify", "four questions", "also a linear program")
said("m1-quick", "2^{12}=4096", "z(5,0)=32.5", "z(4,2)=32")
eq("m1-quick · c1 = 6.5 plan", best([Fr(13, 2), 3], RUN), (Fr(65, 2), [P2(5, 0)]))
eq("m1-quick · value of (4,2) at c1 = 6.5", z([Fr(13, 2), 3], P2(4, 2)), 32)
eq("m1-ex-sens · value of (4,2) at c1 = 7", z([7, 3], P2(4, 2)), 34)
eq("m1-ex-sens · corners of the pass model besides the origin", sorted(p for p in corners(RUN) if p != P2(0, 0)), sorted([P2(0, 6), P2(4, 2), P2(5, 0)]))
eq("m1-ex-sens-b · table rows z(0,6), z(4,2), z(5,0) at c1 = 2, 4, 5, 7",
   [[z([c, 3], p) for c in (2, 4, 5, 7)] for p in (P2(0, 6), P2(4, 2), P2(5, 0))], [[18] * 4, [14, 22, 26, 34], [10, 20, 25, 35]])
said("m1-ex-sens", "z(0,6)&=c_1(0)+3(6)=18", "z(4,2)&=c_1(4)+3(2)=4c_1+6", "z(5,0)&=c_1(5)+3(0)=5c_1")
said("m1-ex-sens-b", "4(5)+6=26", "5(5)=25")
eq("m1-data · z* = 20 + s", [best([5, 3], [([2, 1], '<=', 10), ([1, 1], '<=', s)])[0] - s for s in (Fr(11, 2), 6, Fr(13, 2), 8)], [20, 20, 20, 20])
eq("m1-ex-model-b · 2 GB telemetry vs 1 GB images", (3 * 2, 5 * 1), (6, 5))
eq("m1-ex-validate · telemetry at its minimum", best(CRUN, VAL)[1][0][1], 3)


# ---- notes chapter 1, section 1.4: the same examples ---------------------------
import os, re
NPATH = SWAP.get('c1.js', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'notes', 'src', 'c1.js'))
NRAW = open(NPATH).read()
NSRC = modelcheck.norm(NRAW.replace('\\\\', '\\'))
def nsaid(*tex):
    """Each TeX fragment appears in notes/src/c1.js."""
    for t in tex:
        chk(f"notes c1 · states {t}", modelcheck.norm(t) in NSRC)
nsaid('z&=58x_1+43x_2+5x_3', '50x_1+55x_2+40x_3&\\le10\\,000', 'x_1\\le70,x_2\\le80,x_3&\\le65',
      '58/50=1.16', '43/55\\approx0.78', '5/40=0.125', '50(70)=3500', '55(80)=4400', '10\\,000-3500-4400=2100',
      'x_3=2100/40=52.5', '(70,80,52.5)', 'z^{*}=4060+3440+262.5=7762.5', '50(70)+55(80)+40(65)=10\\,500',
      '70=30+40', '50+70+30=150', '80+70=150', 'flow of $150$', '$6$ pairs', '$30$ binary variables', 'time $81$',
      '4!=24', '24^{5}\\approx8\\times10^{6}', '2^{50}\\approx1.1\\times10^{15}', '$13$ days', 'Figure 1.5')
chk("notes c1 · 43/55 = 0.78 (2 d.p.)", f"{43 / 55:.2f}" == "0.78")
eq("notes c1 · flow out of ST 50 + 70 + 30", 50 + 70 + 30, 150)
# the drawn network and schedule of the notes are the scene's data
nship = {(u, v): (int(c), int(fl)) for u, v, c, fl in re.findall(r"\['(\w\w)','(\w\w)',(\d+),(\d+),", NRAW)}
eq("notes c1 · network arcs and flows", nship, {e: (SHIP[e], FLOW[e]) for e in SHIP})
nj = re.search(r"const JOBS = (\{.*?\});", NRAW, re.S).group(1)
njobs = {int(j): [tuple(map(int, t)) for t in re.findall(r"\[(\d+),(\d+),(\d+)\]", body)] for j, body in re.findall(r"(\d):\[(.*?\])\]", nj)}
eq("notes c1 · schedule", njobs, JOB)
# the job table: machine and duration in visiting order
for j, ops in JOB.items():
    row = "['$%d$'," % j + ",".join("'M%d: $%d$'" % (m, e - s_) for m, s_, e in ops) + "]"
    nsaid(row)

# the scenario table of the notes: each plan value at each c_1, and the winner
NV = {c: {(0, 6): 18, (4, 2): 4 * c + 6, (5, 0): 5 * c} for c in (2, 4, 5, 7)}
for p_, lab in (((0, 6), 'z(0,6)'), ((4, 2), 'z(4,2)'), ((5, 0), 'z(5,0)')):
    nsaid("['$%s$'," % lab + ",".join("'$%d$'" % NV[c][p_] for c in (2, 4, 5, 7)) + "]")
nsaid("['plan'," + ",".join("'$(%d,%d)$'" % max(NV[c], key=NV[c].get) for c in (2, 4, 5, 7)) + "]")
nsaid("['$z^{*}$'," + ",".join("'$%d$'" % max(NV[c].values()) for c in (2, 4, 5, 7)) + "]")
nsaid('z(0,6)&=c_1(0)+3(6)=18', 'z(4,2)&=c_1(4)+3(2)=4c_1+6', 'z(5,0)&=c_1(5)+3(0)=5c_1', 'x_1&=10/2=5', 'z&=5(4)+3(2)=26',
      'f(A_1)&=\\min\\{7+4,\\,3+6\\}=9', 'f(A_2)&=\\min\\{1+4,\\,5+6\\}=5', 'f(S)&=\\min\\{2+9,\\,4+5\\}=9')

# the added reasons: slopes of the iso-line and of the two edges at (4,2); the value-per-watt check of the satellite model
eq("m1-sens · slopes of the edges 2x1+x2=10 and x1+x2=6, from the model rows", tuple(-Fr(r[0][0], r[0][1]) for r in RUN), (-2, -1))
eq("m1-sens · -2 <= -c1/3 <= -1 holds exactly for c1 in [3, 6] (sweep)", (min(c for c in sweep if -2 <= Fr(-c, 3) <= -1), max(c for c in sweep if -2 <= Fr(-c, 3) <= -1)), (3, 6))
said("m1-sens", "-c_1/3", "-2&\\le-\\frac{c_1}{3}\\le-1", "3&\\le c_1\\le6")
said("m1-lp", "1.16&>0.78>0.125", "x_3=2100/40&=52.5", "3500+4400", "7762.5")
eq("m1-lp · per-watt values 1.16, 0.78, 0.125 (2 d.p.) and 3500 + 4400 W", (round(58 / 50, 2), round(43 / 55, 2), 5 / 40, 50 * 70, 55 * 80), (1.16, 0.78, 0.125, 3500, 4400))
nsaid("-2\\le-\\frac{c_1}{3}\\le-1\\iff3\\le c_1\\le6", "slope $-c_1/3$")
print(f"\n{len(P)} passed, {len(F)} failed")
sys.exit(1 if F else 0)
