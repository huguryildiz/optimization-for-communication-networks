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

# ---- 1.4 Network model: maximum flow from s to t --------------------------
ARCS = {('s', 'a'): 4, ('s', 'b'): 3, ('a', 'b'): 2, ('a', 't'): 3, ('b', 't'): 4}
names = list(ARCS)
# max f_ta-free: maximize flow out of s with conservation at a and b
A_eq = [[(1 if j == n else 0) - (1 if i == n else 0) for (i, j) in names] for n in ('a', 'b')]
res = linprog([-1 if i == 's' else 0 for (i, j) in names], A_eq=A_eq, b_eq=[0, 0],
              bounds=[(0, ARCS[e]) for e in names], method='highs')
chk("m1-network · HiGHS maximum flow 7", abs(-res.fun - 7) < 1e-9, -res.fun)
FLOW = {('s', 'a'): 4, ('s', 'b'): 3, ('a', 'b'): 1, ('a', 't'): 3, ('b', 't'): 4}
chk("m1-network · stated flow within capacity", all(0 <= FLOW[e] <= ARCS[e] for e in names))
eq("m1-network · conservation at a (in - out)", FLOW[('s', 'a')] - FLOW[('a', 'b')] - FLOW[('a', 't')], 0)
eq("m1-network · conservation at b (in - out)", FLOW[('s', 'b')] + FLOW[('a', 'b')] - FLOW[('b', 't')], 0)
eq("m1-network · flow value", FLOW[('s', 'a')] + FLOW[('s', 'b')], 7)
eq("m1-network · cut {s}", ARCS[('s', 'a')] + ARCS[('s', 'b')], 7)
eq("m1-network · cut {s,a,b}", ARCS[('a', 't')] + ARCS[('b', 't')], 7)
# every s-t cut, so no cut is below 7
cuts = []
for S in itertools.product([0, 1], repeat=2):
    side = {'s': 1, 't': 0, 'a': S[0], 'b': S[1]}
    cuts.append(sum(u for (i, j), u in ARCS.items() if side[i] == 1 and side[j] == 0))
eq("m1-network · smallest cut", min(cuts), 7)

# ---- 1.4 Integer programs: the count of yes/no plans ----------------------
eq("m1-ip · 2^10", 2 ** 10, 1024)
eq("m1-ip · 2^12", 2 ** 12, 4096)
eq("m1-ip · 2^20", 2 ** 20, 1048576)
chk("m1-ip · 2^50 about 1.1 x 10^15", f"{2**50:.1e}" == "1.1e+15", f"{2**50:.1e}")
days = 2 ** 50 / 1e9 / 86400
chk("m1-ip · 2^50 plans at 10^9 per second about 13 days", round(days) == 13, days)
chk("m1-ip · log10(2) = 0.301 (slope of the figure)", f"{np.log10(2):.3f}" == "0.301")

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
# the power cost is nonlinear: an affine function meets its chord at the midpoint, C does not
chk("m1-what · C(p)=p+4/p is nonlinear (midpoint of [1,3])", (C(Fr(1)) + C(Fr(3))) / 2 != C(Fr(2)))
# C''(p) = 8/p^3 changes with p, so the slope is not constant
d2 = lambda p: Fr(8) / p ** 3
chk("m1-what · C''(p)=8/p^3 not constant", d2(Fr(1)) != d2(Fr(2)) and d2(Fr(1)) > 0)

# ---- stated numbers, looked up in the scene text ----------------------------
said("m1-what", "C(p)=p+\\frac{4}{p}", "p\\le 3", "p=2", "C=4", "p\\le1.5", "C(1.5)\\approx4.17")
said("m1-history", "1947", "1984")
said("m1-ex-model-b", "x_1&=10/2=5", "z=25", "z&=5(4)+3(2)=26", "$1$ GB of disk unused", "$2$ GB of telemetry, worth $6$ instead of $5$")
said("m1-data", "x_1=10-s", "x_2&=2s-10", "z^{*}=20+s", "5\\le s\\le10", "x_1=10-6.5=3.5", "x_2=2(6.5)-10=3")
said("m1-numerics", "0.1\\,x_2=0.2", "x_2&=2,\\ x_1=2", "0.1x_2=0.3", "(1,3)", "$10$", "$16$ significant digits")
said("m1-verify", "2(6)+0=12>10")
said("m1-ex-verify", "2(6)+0&=12>10", "6+0&=6\\le 6", "2(4)+2=10\\le10", "4+2=6\\le6")
said("m1-ex-validate", "z^{*}=5(3)+3(3)=24", "26-24=2", "2(3)+3=9\\le10", "3+3=6\\le6", "3\\ge3")
said("m1-sens", "3\\le c_1\\le 6", "z^{*}=4c_1+6", "z^{*}=4(5.5)+6=28")
said("m1-ex-sens", "4c_1+6\\ge 18", "c_1\\ge 3", "4c_1+6\\ge 5c_1", "c_1\\le 6", "z(5,0)=35", "z(4,2)=4(7)+6=34")
said("m1-network", "f_{sa}=f_{ab}+f_{at}", "4=1+3", "4+3=7")
said("m1-ip", "2^{n}", "10^{9}", "2^{50}", "$13$ days", "2^{10}=1024")
said("m1-dp", "\\min\\{7+4,\\,3+6\\}=9", "\\min\\{1+4,\\,5+6\\}=5", "\\min\\{2+9,\\,4+5\\}=9", "2+3+6=11")
said("m1-ex-classify", "2^{8}=256")
said("m1-what", "nonlinear program")
said("m1-families", "linearity test", "nonlinear program", "also a linear program")
said("m1-ex-classify", "four questions", "also a linear program")
said("m1-quick", "2^{12}=4096", "z(5,0)=32.5", "z(4,2)=32")
eq("m1-quick · c1 = 6.5 plan", best([Fr(13, 2), 3], RUN), (Fr(65, 2), [P2(5, 0)]))
eq("m1-quick · value of (4,2) at c1 = 6.5", z([Fr(13, 2), 3], P2(4, 2)), 32)
eq("m1-ex-sens · value of (4,2) at c1 = 7", z([7, 3], P2(4, 2)), 34)
eq("m1-data · z* = 20 + s", [best([5, 3], [([2, 1], '<=', 10), ([1, 1], '<=', s)])[0] - s for s in (Fr(11, 2), 6, Fr(13, 2), 8)], [20, 20, 20, 20])
eq("m1-ex-model-b · 2 GB telemetry vs 1 GB images", (3 * 2, 5 * 1), (6, 5))
eq("m1-ex-validate · telemetry at its minimum", best(CRUN, VAL)[1][0][1], 3)

print(f"\n{len(P)} passed, {len(F)} failed")
sys.exit(1 if F else 0)
