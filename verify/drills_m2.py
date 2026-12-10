#!/usr/bin/env python3
"""Recompute every number in the Module 2 practice questions (93_drill_m2.js).

Part 1 reads the questions through extract.js: each question's `checks`
(model + stated answer) are re-solved (modelcheck.py), and the model and
every stated number must appear in the question's own text. Part 2 checks
the derived numbers (slacks, ray, bounds) that a model alone does not give.

Run with the project venv:   cd verify && ../.venv/bin/python drills_m2.py
Test the checks on a changed copy: drills_m2.py --swap 93_drill_m2.js=/tmp/x.js"""
import itertools, json, os, re, subprocess, sys
import modelcheck
from fractions import Fraction as Fr
from scipy.optimize import linprog

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'build', 'src', '93_drill_m2.js')

P, F = [], []
def chk(name, ok, msg=''):
    """Record and print one PASS/FAIL line."""
    (P if ok else F).append(name)
    print(("PASS  " if ok else "FAIL  ") + name + ("" if ok else "\n      " + str(msg)))

def eq(name, got, want):
    """Exact comparison of a computed value with the stated one."""
    chk(f"{name} = {want}", got == want, f"got {got}")

# ---- exact geometry ------------------------------------------------------
def norm(cons):
    """Constraints as (a, rel, b) with Fractions, plus x >= 0."""
    out = [([Fr(v) for v in a], r, Fr(b)) for a, r, b in cons]
    n = len(out[0][0])
    for j in range(n):
        out.append(([Fr(int(i == j)) for i in range(n)], '>=', Fr(0)))
    return out

def ok(cons, x):
    """Does x satisfy every constraint exactly?"""
    for a, r, b in cons:
        v = sum(ai * xi for ai, xi in zip(a, x))
        if (r == '<=' and v > b) or (r == '>=' and v < b) or (r == '=' and v != b):
            return False
    return True

def solve2(A, b):
    """Solve a 2x2 system exactly; None when singular."""
    d = A[0][0] * A[1][1] - A[0][1] * A[1][0]
    if d == 0:
        return None
    return ((b[0] * A[1][1] - A[0][1] * b[1]) / d, (A[0][0] * b[1] - b[0] * A[1][0]) / d)

def corners(cons):
    """All feasible corners of a two-variable region, exactly."""
    C = norm(cons)
    pts = set()
    for (a1, _, b1), (a2, _, b2) in itertools.combinations(C, 2):
        p = solve2([a1, a2], [b1, b2])
        if p is not None and ok(C, p):
            pts.add(p)
    return sorted(pts)

def z(c, p):
    """Objective value at a point."""
    return sum(Fr(ci) * pi for ci, pi in zip(c, p))

def best(c, cons, sense='max'):
    """Optimal value and optimal corners by enumeration."""
    pts = corners(cons)
    vals = {p: z(c, p) for p in pts}
    zs = max(vals.values()) if sense == 'max' else min(vals.values())
    return zs, sorted(p for p in pts if vals[p] == zs)

def highs(c, cons, sense='max'):
    """Status and optimal value from HiGHS (scipy linprog)."""
    Au, bu, Ae, be = [], [], [], []
    for a, r, b in cons:
        if r == '<=': Au.append(a); bu.append(b)
        elif r == '>=': Au.append([-v for v in a]); bu.append(-b)
        else: Ae.append(a); be.append(b)
    s = -1 if sense == 'max' else 1
    res = linprog([s * v for v in c], A_ub=Au or None, b_ub=bu or None,
                  A_eq=Ae or None, b_eq=be or None, bounds=[(0, None)] * len(c), method='highs')
    st = {0: 'optimal', 2: 'infeasible', 3: 'unbounded'}.get(res.status, str(res.status))
    return st, (s * res.fun if res.status == 0 else None), (list(res.x) if res.status == 0 else None)

def agree(name, c, cons, want, sense='max'):
    """HiGHS gives the same optimal value as the exact enumeration."""
    st, v, _ = highs(c, cons, sense)
    chk(f"{name} · HiGHS optimal {want}", st == 'optimal' and abs(v - float(want)) < 1e-9, f"{st} {v}")

def P2(*v):
    """A point with Fraction coordinates."""
    return tuple(Fr(x) for x in v)

def slope(a):
    """Slope of the line a1 x1 + a2 x2 = const."""
    return Fr(-a[0], a[1])

# ---- the question file: points and stated results ------------------------
SWAP = dict(a.split('=', 1) for a in sys.argv[sys.argv.index('--swap') + 1:sys.argv.index('--swap') + 2]) if '--swap' in sys.argv else {}
DATA = modelcheck.load('M2', SWAP)
Q = {q['id']: q for q in DATA['drills']}
n = modelcheck.run_all(DATA['drills'], chk)
chk(f"every question carries checks ({n} models)", all(q['checks'] for q in Q.values()))
chk("12 questions D2-01 … D2-12", sorted(Q) == [f"D2-{i:02d}" for i in range(1, 13)], sorted(Q))
for qid, q in sorted(Q.items()):
    pts = [int(re.match(r'\((\d+) points\)', p).group(1)) for p in q['parts']]
    chk(f"{qid} · {len(pts)} parts, points sum to 25 ({'+'.join(map(str, pts))})",
        sum(pts) == 25 and 3 <= len(pts) <= 4)
    for h in ['Given', 'Find', 'Method', 'Check']:
        chk(f"{qid} · solution has {h}", f"<b>{h}.</b>" in q['sol'])

def said(qid, *tex):
    """Each stated TeX fragment appears in the question's solution."""
    for t in tex:
        chk(f"{qid} · solution states {t}", t in Q[qid]['sol'])

# ---- D2-01 ---------------------------------------------------------------
c1 = [([2, 1], '<=', 10), ([1, 3], '<=', 15), ([1, 0], '<=', 4)]
eq("D2-01 corners", corners(c1), sorted([P2(0,0), P2(4,0), P2(4,2), P2(3,4), P2(0,5)]))
eq("D2-01 corner z", [z([4,3], p) for p in [P2(0,0),P2(4,0),P2(4,2),P2(3,4),P2(0,5)]], [0,16,22,24,15])
eq("D2-01 optimum", best([4,3], c1), (24, [P2(3,4)]))
agree("D2-01", [4,3], c1, 24)
eq("D2-01 edge slopes", (slope([2,1]), slope([1,3])), (Fr(-2), Fr(-1,3)))
# range of c1: (3,4) optimal exactly for c1 in [1,6]
rng = [k for k in [Fr(i, 4) for i in range(0, 41)] if P2(3,4) in best([k, 3], c1)[1]]
eq("D2-01 c1 range", (min(rng), max(rng)), (1, 6))
eq("D2-01 ties at c1=6", best([6,3], c1), (30, [P2(3,4), P2(4,2)]))
eq("D2-01 ties at c1=1", best([1,3], c1), (15, [P2(0,5), P2(3,4)]))
c1d = [([2, 1], '<=', 10), ([1, 3], '<=', 15), ([1, 0], '<=', 2)]
eq("D2-01(d) corners", corners(c1d), sorted([P2(0,0), P2(2,0), P2(2,Fr(13,3)), P2(0,5)]))
eq("D2-01(d) optimum", best([4,3], c1d), (21, [P2(2, Fr(13,3))]))
eq("D2-01(d) 2(2)+13/3", 4 + Fr(13,3), Fr(25,3))
agree("D2-01(d)", [4,3], c1d, 21)
said("D2-01", "z^{*}=4(3)+3(4)=24", "1\\le c_1\\le6", "z^{*}=8+13=21")

# ---- D2-02 ---------------------------------------------------------------
c2 = [([1,1], '>=', 6), ([2,1], '>=', 8), ([1,3], '>=', 9)]
eq("D2-02 corners", corners(c2), sorted([P2(0,8), P2(2,4), P2(Fr(9,2),Fr(3,2)), P2(9,0)]))
eq("D2-02 corner z", [z([5,4], p) for p in [P2(0,8),P2(2,4),P2(Fr(9,2),Fr(3,2)),P2(9,0)]], [32,26,Fr(57,2),45])
eq("D2-02 min", best([5,4], c2, 'min'), (26, [P2(2,4)]))
agree("D2-02", [5,4], c2, 26, 'min')
chk("D2-02(c) max is unbounded", highs([5,4], c2, 'max')[0] == 'unbounded')
chk("D2-02(c) ray (9+t,0) feasible, z=45+5t", all(ok(norm(c2), P2(9+t, 0)) and z([5,4], P2(9+t,0)) == 45+5*t for t in range(0, 50)))
eq("D2-02(d) corner z with c1=8", [z([8,4], p) for p in [P2(0,8),P2(2,4),P2(Fr(9,2),Fr(3,2)),P2(9,0)]], [32,32,42,72])
eq("D2-02(d) min", best([8,4], c2, 'min'), (32, [P2(0,8), P2(2,4)]))
eq("D2-02(d) (1,6) on edge, z", (ok(norm(c2), P2(1,6)), z([8,4], P2(1,6))), (True, 32))
said("D2-02", "z^{*}=5(2)+4(4)=26", "z=45+5t", "z^{*}=32")

# ---- D2-03 ---------------------------------------------------------------
c3 = [([1,2], '<=', 8), ([3,1], '<=', 9), ([0,1], '<=', Fr(7,2))]
eq("D2-03 corners", corners(c3), sorted([P2(0,0), P2(3,0), P2(2,3), P2(1,Fr(7,2)), P2(0,Fr(7,2))]))
eq("D2-03 corner z", [z([2,4], p) for p in [P2(0,0),P2(3,0),P2(2,3),P2(1,Fr(7,2)),P2(0,Fr(7,2))]], [0,6,16,16,14])
eq("D2-03 optimum", best([2,4], c3), (16, [P2(1,Fr(7,2)), P2(2,3)]))
agree("D2-03", [2,4], c3, 16)
mid = P2(Fr(3,2), Fr(13,4))
eq("D2-03(c) midpoint feasible, z", (ok(norm(c3), mid), z([2,4], mid)), (True, 16))
eq("D2-03(c) 3x1+x2 at midpoint", 3*mid[0] + mid[1], Fr(31,4))
eq("D2-03(d) corner z", [z([2,5], p) for p in [P2(2,3),P2(1,Fr(7,2)),P2(0,Fr(7,2)),P2(3,0)]], [19,Fr(39,2),Fr(35,2),6])
eq("D2-03(d) optimum", best([2,5], c3), (Fr(39,2), [P2(1,Fr(7,2))]))
eq("D2-03(d) slopes", (slope([2,5]), slope([1,2])), (Fr(-2,5), Fr(-1,2)))
said("D2-03", "z^{*}=16", "(1.5,3.25)", "z^{*}=19.5")

# ---- D2-04 ---------------------------------------------------------------
c4 = [([-1,1], '<=', 2), ([1,-2], '<=', 4)]
eq("D2-04 corners", corners(c4), sorted([P2(0,0), P2(4,0), P2(0,2)]))
chk("D2-04 max is unbounded (HiGHS)", highs([1,2], c4)[0] == 'unbounded')
d = (3, 2)
chk("D2-04 direction (3,2): d2<=d1<=2d2", d[1] <= d[0] <= 2*d[1])
chk("D2-04 ray (3t,2t) feasible, z=7t", all(ok(norm(c4), P2(3*t, 2*t)) and z([1,2], P2(3*t,2*t)) == 7*t for t in range(0, 100)))
eq("D2-04(c) min", best([1,2], c4, 'min'), (0, [P2(0,0)]))
agree("D2-04(c)", [1,2], c4, 0, 'min')
c4d = c4 + [([1,1], '<=', 10)]
eq("D2-04(d) corners", corners(c4d), sorted([P2(0,0), P2(4,0), P2(8,2), P2(4,6), P2(0,2)]))
eq("D2-04(d) corner z", [z([1,2], p) for p in [P2(0,0),P2(4,0),P2(8,2),P2(4,6),P2(0,2)]], [0,4,12,16,4])
eq("D2-04(d) optimum", best([1,2], c4d), (16, [P2(4,6)]))
agree("D2-04(d)", [1,2], c4d, 16)
said("D2-04", "z&=3t+4t=7t", "z^{*}=0", "z^{*}=16")

# ---- D2-05 ---------------------------------------------------------------
c5 = [([2,3], '>=', 12), ([1,1], '<=', 3)]
chk("D2-05 infeasible (HiGHS)", highs([3,1], c5)[0] == 'infeasible')
chk("D2-05 infeasible (no corner)", corners(c5) == [])
# max of 2x1+3x2 over x1+x2<=3 is 9 < 12
eq("D2-05 max 2x1+3x2 over x1+x2<=3", best([2,3], [([1,1], '<=', 3)])[0], 9)
bs = [b for b in [Fr(i, 10) for i in range(0, 101)] if highs([3,1], [([2,3], '>=', 12), ([1,1], '<=', b)])[0] == 'optimal']
eq("D2-05(c) smallest feasible b (step 0.1)", min(bs), 4)
eq("D2-05(c) max 2x1+3x2 over x1+x2<=b is 3b at b=4", best([2,3], [([1,1], '<=', 4)])[0], 12)
c5d = [([2,3], '>=', 12), ([1,1], '<=', 4)]
eq("D2-05(d) region is one point", corners(c5d), [P2(0,4)])
eq("D2-05(d) optimum", best([3,1], c5d), (4, [P2(0,4)]))
agree("D2-05(d)", [3,1], c5d, 4)
said("D2-05", "\\le3(3)=9", "b\\ge4", "z^{*}=3(0)+4=4")

# ---- D2-06 ---------------------------------------------------------------
c6 = [([1,1], '<=', 7), ([2,1], '<=', 11), ([0,1], '<=', 5), ([1,0], '<=', 5)]
K6 = [P2(0,0), P2(5,0), P2(5,1), P2(4,3), P2(2,5), P2(0,5)]
eq("D2-06 six corners", corners(c6), sorted(K6))
eq("D2-06 corner z", [z([5,3], p) for p in K6], [0,25,28,29,25,15])
eq("D2-06 optimum", best([5,3], c6), (29, [P2(4,3)]))
agree("D2-06", [5,3], c6, 29)
lhs = [sum(Fr(ai)*xi for ai, xi in zip(a, P2(4,3))) for a, _, _ in c6]
eq("D2-06(c) slacks at (4,3)", [Fr(b) - v for v, (_, _, b) in zip(lhs, c6)], [0, 0, 2, 1])
eq("D2-06(d) corner z with c2=6", [z([5,6], p) for p in K6], [0,25,31,38,40,30])
eq("D2-06(d) optimum", best([5,6], c6), (40, [P2(2,5)]))
eq("D2-06(d) slopes", (slope([5,6]), slope([1,1])), (Fr(-5,6), Fr(-1)))
said("D2-06", "z^{*}=20+9=29", "z^{*}=10+30=40")

# ---- D2-07 ---------------------------------------------------------------
c7 = [([1,-1], '>=', -2), ([1,1], '<=', 6)]
c7s = [([-1,1], '<=', 2), ([1,1], '<=', 6)]
eq("D2-07 corners", corners(c7), sorted([P2(0,0), P2(6,0), P2(2,4), P2(0,2)]))
eq("D2-07 same region in standard form", corners(c7s), corners(c7))
eq("D2-07 corner z", [z([2,-3], p) for p in [P2(0,0),P2(6,0),P2(2,4),P2(0,2)]], [0,12,-8,-6])
eq("D2-07 min", best([2,-3], c7, 'min'), (-8, [P2(2,4)]))
agree("D2-07", [2,-3], c7, -8, 'min')
eq("D2-07 standard form max w", best([-2,3], c7s), (8, [P2(2,4)]))
agree("D2-07 standard", [-2,3], c7s, 8)
chk("D2-07(d) origin feasible in standard form", ok(norm(c7s), P2(0,0)) and all(b >= 0 for _, _, b in c7s))
said("D2-07", "z^{*}=2(2)-3(4)=-8", "w^{*}=8=-z^{*}")

# ---- D2-08 ---------------------------------------------------------------
c8 = [([1,4], '<=', 40), ([2,2], '<=', 32), ([0,1], '>=', 6)]
K8 = [P2(0,6), P2(10,6), P2(8,8), P2(0,10)]
eq("D2-08 corners", corners(c8), sorted(K8))
eq("D2-08 corner z", [z([3,8], p) for p in K8], [48,78,88,80])
eq("D2-08 optimum", best([3,8], c8), (88, [P2(8,8)]))
agree("D2-08", [3,8], c8, 88)
eq("D2-08(d) airtime, processing, spare streams at (8,8)", (8+4*8, 2*(8+8), 8-6), (40, 32, 2))
said("D2-08", "z^{*}=24+64=88")

# ---- D2-09 ---------------------------------------------------------------
c9 = [([1,1], '=', 10), ([1,0], '<=', 7), ([0,1], '<=', 8)]
eq("D2-09 ends of the segment", corners(c9), sorted([P2(2,8), P2(7,3)]))
eq("D2-09 cost at the ends", (z([3,5], P2(7,3)), z([3,5], P2(2,8))), (36, 46))
chk("D2-09 cost on the line = 50-2x1", all(z([3,5], P2(x, 10-x)) == 50-2*x for x in range(2, 8)))
eq("D2-09 min", best([3,5], c9, 'min'), (36, [P2(7,3)]))
agree("D2-09", [3,5], c9, 36, 'min')
c9d = [([1,1], '=', 10), ([1,0], '<=', 5), ([0,1], '<=', 8)]
eq("D2-09(d) min", best([3,5], c9d, 'min'), (40, [P2(5,5)]))
agree("D2-09(d)", [3,5], c9d, 40, 'min')
said("D2-09", "z^{*}=21+15=36", "z^{*}=50-2(5)=40")

# ---- D2-10 ---------------------------------------------------------------
c10 = [([1,1], '>=', 30), ([1,0], '<=', 20), ([0,1], '>=', 5), ([1,2], '<=', 50)]
K10 = [P2(20,10), P2(20,15), P2(10,20)]
eq("D2-10 corners", corners(c10), sorted(K10))
eq("D2-10 energies", [z([2,3], p) for p in K10], [70,85,80])
eq("D2-10 min", best([2,3], c10, 'min'), (70, [P2(20,10)]))
agree("D2-10", [2,3], c10, 70, 'min')
chk("D2-10 x2>=5 not binding at the optimum", best([2,3], c10, 'min')[1][0][1] > 5)
c10d = [([1,1], '>=', 30), ([1,0], '<=', 24), ([0,1], '>=', 5), ([1,2], '<=', 50)]
eq("D2-10(d) min", best([2,3], c10d, 'min'), (66, [P2(24,6)]))
agree("D2-10(d)", [2,3], c10d, 66, 'min')
eq("D2-10(d) delay at (24,6), saving", (24+2*6, 70-66), (36, 4))
said("D2-10", "z^{*}=40+30=70", "70-66=4")

# ---- D2-11 (three variables, HiGHS only) ---------------------------------
c11 = [([1,1,1], '<=', 100), ([0,1,0], '<=', 40), ([1,0,0], '>=', 20)]
st, v, x = highs([4,6,3], c11)
chk("D2-11 HiGHS optimal 480 at (60,40,0)", st == 'optimal' and abs(v-480) < 1e-9
    and max(abs(a-b) for a, b in zip(x, [60,40,0])) < 1e-9, f"{st} {v} {x}")
eq("D2-11 z at (60,40,0)", 4*60 + 6*40 + 3*0, 480)
chk("D2-11(d) origin infeasible (x1>=20)", not ok(norm(c11), (Fr(0), Fr(0), Fr(0))))
st, v, x = highs([4,6,3], [([1,1,1], '<=', 80), ([0,1,0], '<=', 40)])
chk("D2-11(d) substitution x1=20+u gives the same optimum (u=40, z=80+400)",
    st == 'optimal' and abs(v + 80 - 480) < 1e-9 and abs(x[0] - 40) < 1e-9, f"{st} {v} {x}")
said("D2-11", "240+240=480", "-x_1\\le-20")

# ---- D2-12 ---------------------------------------------------------------
c12 = [([1,2], '<=', 10), ([3,2], '<=', 18)]
K12 = [P2(0,0), P2(6,0), P2(4,3), P2(0,5)]
eq("D2-12 corners", corners(c12), sorted(K12))
eq("D2-12(a) corner z, c1=3", [z([3,4], p) for p in K12], [0,18,24,20])
eq("D2-12(a) optimum", best([3,4], c12), (24, [P2(4,3)]))
agree("D2-12(a)", [3,4], c12, 24)
rng = [k for k in [Fr(i, 4) for i in range(0, 41)] if P2(4,3) in best([k, 4], c12)[1]]
eq("D2-12(b) c1 range", (min(rng), max(rng)), (2, 6))
eq("D2-12(b) edge slopes", (slope([1,2]), slope([3,2])), (Fr(-1,2), Fr(-3,2)))
eq("D2-12(c) corner z, c1=7", [z([7,4], p) for p in [P2(6,0), P2(4,3), P2(0,5)]], [42,40,20])
eq("D2-12(c) optimum", best([7,4], c12), (42, [P2(6,0)]))
agree("D2-12(c)", [7,4], c12, 42)
eq("D2-12(d) tie at c1=2", best([2,4], c12), (20, [P2(0,5), P2(4,3)]))
eq("D2-12 tie at c1=6", best([6,4], c12), (36, [P2(4,3), P2(6,0)]))
said("D2-12", "z^{*}=12+12=24", "2\\le c_1\\le6", "z^{*}=42")

print(f"\n{len(P)} passed, {len(F)} failed")
sys.exit(1 if F else 0)
