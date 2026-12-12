#!/usr/bin/env python3
"""Recompute every number stated on the Module 2 slides (83_scenes_m2.js) and
the fixed cases of its laboratory (72_labs_m2.js).

The models are solved independently of the artifact: exact corner enumeration
with Fractions, and HiGHS through SciPy's linprog. The laboratory presets are
also run through the teaching solver (41_lp.js, via lp_trace.js) and its answer
compared with HiGHS.

Part 1 reads the scenes and laboratory cases through extract.js: every
`checks` model is re-solved (modelcheck.py) and compared with its stated
answer, and the model and each stated number must appear in the scene text.
Part 2 checks the remaining slide numbers one by one.

Run with the project venv:   cd verify && ../.venv/bin/python verify_m2.py
Test the checks on a changed copy: verify_m2.py --swap 83_scenes_m2.js=/tmp/x.js"""
import itertools, json, os, subprocess, sys
import modelcheck
from fractions import Fraction as Fr
from scipy.optimize import linprog

HERE = os.path.dirname(os.path.abspath(__file__))

P, F = [], []
def chk(name, ok, msg=''):
    """Record and print one PASS/FAIL line."""
    (P if ok else F).append(name)
    print(("PASS  " if ok else "FAIL  ") + name + ("" if ok else "\n      " + str(msg)))

def eq(name, got, want):
    """Exact comparison of a computed value with the stated one."""
    chk(f"{name} = {want}", got == want, f"got {got}")

# ---- part 1: the machine-readable models of the scenes and laboratory ----
SWAP = dict(a.split('=', 1) for a in sys.argv[sys.argv.index('--swap') + 1:sys.argv.index('--swap') + 2]) if '--swap' in sys.argv else {}
DATA = modelcheck.load('M2', SWAP)
n1 = modelcheck.run_all(DATA['scenes'], chk)
n2 = modelcheck.run_all(DATA['labs'], chk)
chk(f"scene models checked: {n1}, laboratory cases: {n2}", n1 >= 15 and n2 == 4)

# ---- exact geometry ------------------------------------------------------
def norm(cons, signs=(0, 1)):
    """Constraints with Fractions, plus x_j >= 0 for the listed j."""
    out = [([Fr(v) for v in a], r, Fr(b)) for a, r, b in cons]
    n = len(out[0][0])
    for j in signs:
        out.append(([Fr(int(i == j)) for i in range(n)], '>=', Fr(0)))
    return out

def ok(C, x):
    """Does x satisfy every (already normalised) constraint exactly?"""
    for a, r, b in C:
        v = sum(ai * xi for ai, xi in zip(a, x))
        if (r == '<=' and v > b) or (r == '>=' and v < b) or (r == '=' and v != b):
            return False
    return True

def cross(a1, b1, a2, b2):
    """Crossing of two lines a.x = b, exactly; None when parallel."""
    d = a1[0] * a2[1] - a1[1] * a2[0]
    if d == 0:
        return None
    return ((b1 * a2[1] - a1[1] * b2) / d, (a1[0] * b2 - b1 * a2[0]) / d)

def crossings(cons, signs=(0, 1)):
    """Every crossing of two boundary lines, feasible or not."""
    C = norm(cons, signs)
    pts = set()
    for (a1, _, b1), (a2, _, b2) in itertools.combinations(C, 2):
        p = cross(a1, b1, a2, b2)
        if p is not None:
            pts.add(p)
    return C, sorted(pts)

def corners(cons, signs=(0, 1)):
    """Feasible corners of a two-variable region."""
    C, pts = crossings(cons, signs)
    return sorted(p for p in pts if ok(C, p))

def z(c, p):
    """Objective value at a point."""
    return sum(Fr(ci) * pi for ci, pi in zip(c, p))

def best(c, cons, sense='max', signs=(0, 1)):
    """Optimal value and optimal corners by enumeration."""
    pts = corners(cons, signs)
    vals = {p: z(c, p) for p in pts}
    zs = max(vals.values()) if sense == 'max' else min(vals.values())
    return zs, sorted(p for p in pts if vals[p] == zs)

def highs(c, cons, sense='max', bounds=None):
    """Status and optimal value from HiGHS (scipy linprog)."""
    Au, bu, Ae, be = [], [], [], []
    for a, r, b in cons:
        if r == '<=': Au.append(a); bu.append(b)
        elif r == '>=': Au.append([-v for v in a]); bu.append(-b)
        else: Ae.append(a); be.append(b)
    s = -1 if sense == 'max' else 1
    res = linprog([s * v for v in c], A_ub=Au or None, b_ub=bu or None, A_eq=Ae or None, b_eq=be or None,
                  bounds=bounds or [(0, None)] * len(c), method='highs')
    st = {0: 'optimal', 2: 'infeasible', 3: 'unbounded'}.get(res.status, str(res.status))
    return st, (s * res.fun if res.status == 0 else None), (list(res.x) if res.status == 0 else None)

def P2(*v):
    """A point with Fraction coordinates."""
    return tuple(Fr(x) for x in v)

# ---- 2.1 the traffic-mix model -------------------------------------------
MIX = [([1, 0], '<=', 2), ([0, 1], '<=', 3), ([1, 1], '<=', 4)]
CM5 = [15, 10]
CM = norm(MIX)
chk("m2-variables: (4,1) breaks x1<=2", not ok(norm(MIX[:2]), P2(4, 1)))
chk("m2-variables figure: (1,1), (2,3) inside the bounds", ok(norm(MIX[:2]), P2(1, 1)) and ok(norm(MIX[:2]), P2(2, 3)))
eq("m2-objective: z(2,0), z(0,3)", (z(CM5, P2(2, 0)), z(CM5, P2(0, 3))), (30, 30))
eq("m2-values figure: z(1,1), z(2,2)", (z(CM5, P2(1, 1)), z(CM5, P2(2, 2))), (25, 50))
chk("m2-constraints: (4,2) breaks x1<=2 and x1+x2<=4", not ok(norm([MIX[0]]), P2(4, 2)) and not ok(norm([MIX[2]]), P2(4, 2)))
chk("m2-constraints figure: (1,3) meets x1+x2<=4", ok(norm([MIX[2]]), P2(1, 3)))
eq("m2-ex-mix: constraints besides sign", len(MIX), 3)
eq("m2-ex-mix-b: data after x1=2", min(4 - 2, 3), 2)
eq("m2-ex-mix-b: z(2,2)", z(CM5, P2(2, 2)), 50)
chk("m2-ex-mix-b: (2,2) feasible", ok(CM, P2(2, 2)))

# ---- 2.2 graphical method -------------------------------------------------
_, XC = crossings([MIX[2]])
chk("m2-halfplane: x1+x2=4 meets the axes at (4,0) and (0,4)", P2(4, 0) in XC and P2(0, 4) in XC)
chk("m2-halfplane: origin breaks x1+3x2>=6", not ok(norm([([1, 3], '>=', 6)]), P2(0, 0)))
chk("m2-region: (1.5,2.5) feasible, on x1+x2=4", ok(CM, P2(1.5, 2.5)) and Fr(3, 2) + Fr(5, 2) == 4)
eq("m2-iso: slope -15/10", Fr(-15, 10), Fr(-3, 2))
eq("m2-iso: z=30 meets x2-axis at", Fr(30, 10), 3)
eq("m2-slide: optimum", best(CM5, MIX), (50, [P2(2, 2)]))
st, v, _ = highs(CM5, MIX)
chk("m2-slide: HiGHS optimal 50", st == 'optimal' and abs(v - 50) < 1e-9, f"{st} {v}")
for zz in [20, 40]:
    chk(f"m2-slide: z={zz} line meets the region", min(z(CM5, p) for p in corners(MIX)) <= zz <= 50)
chk("notes c2: z=30 line crosses the region", min(z(CM5, p) for p in corners(MIX)) < 30 < max(z(CM5, p) for p in corners(MIX)))
chk("m2-slide: z=60 line misses the region", max(z(CM5, p) for p in corners(MIX)) < 60)
MINX = [([1, 1], '>=', 4), ([1, 3], '>=', 6)]
eq("m2-ex-graph: corners", corners(MINX), sorted([P2(0, 4), P2(3, 1), P2(6, 0)]))
eq("m2-ex-graph: costs", [z([3, 2], p) for p in [P2(0, 4), P2(3, 1), P2(6, 0)]], [8, 11, 18])
eq("m2-ex-graph: min", best([3, 2], MINX, 'min'), (8, [P2(0, 4)]))
st, v, _ = highs([3, 2], MINX, 'min')
chk("m2-ex-graph: HiGHS optimal 8", st == 'optimal' and abs(v - 8) < 1e-9)
eq("m2-ex-graph-b: (0,4) LHS", (0 + 4, 0 + 3 * 4), (4, 12))
chk("m2-ex-graph-b: iso slope -3/2 steeper than edge -1", Fr(-3, 2) < -1)
eq("m2-ex-graph: intercepts of x1+x2=4 and x1+3x2=6", [(Fr(b, a[0]), Fr(b, a[1])) for a, _, b in MINX], [(4, 4), (6, 2)])
chk("m2-ex-graph: origin breaks both >= rows", not ok(norm([MINX[0]]), P2(0, 0)) and not ok(norm([MINX[1]]), P2(0, 0)))
chk("m2-ex-graph-corner: (0,2) and (4,0) infeasible, (0,4) and (6,0) feasible",
    not ok(norm(MINX), P2(0, 2)) and not ok(norm(MINX), P2(4, 0)) and ok(norm(MINX), P2(0, 4)) and ok(norm(MINX), P2(6, 0)))
eq("m2-ex-graph-corner: inner corner", (Fr(6 - 4, 2), 4 - Fr(6 - 4, 2)), (1, 3))
eq("m2-ex-diet: protein and vitamin rows after substitution",
   ((300, -60 + 10, -15 + 5), (50, -10 + 2, Fr(-5, 2) + 8)), ((300, -50, -10), (50, -8, Fr(11, 2))))
eq("m2-ex-diet-b: protein 175 check", (30 * 5 + 10 * Fr(5, 2), 20 * 5 + 40 * Fr(5, 2), 5 * 5 + 2 * Fr(5, 2)), (175, 200, 30))
eq("m2-ex-diet-rows: moved constants", ((300 - 180) / 10, -(30 - 50)), (12, 20))

# ---- 2.3 corner points ---------------------------------------------------
eq("m2-corner: corners of the mix region", corners(MIX), sorted([P2(0, 0), P2(2, 0), P2(2, 2), P2(1, 3), P2(0, 3)]))
eq("m2-corner-search: z at corners",
   [z(CM5, p) for p in [P2(0, 0), P2(2, 0), P2(2, 2), P2(1, 3), P2(0, 3)]], [0, 30, 50, 45, 30])
_, X = crossings(MIX)
eq("m2-corner-search: crossings, feasible", (len(X), len(corners(MIX))), (8, 5))
chk("m2-corner-search: (4,0) is a crossing that breaks x1<=2", P2(4, 0) in X and not ok(CM, P2(4, 0)))
chk("m2-corner-search figure: the infeasible crossings are (0,4), (4,0), (2,3)",
    sorted(p for p in X if not ok(CM, p)) == sorted([P2(0, 4), P2(4, 0), P2(2, 3)]))
# m2-corner: sliding from a non-corner optimum to a corner keeps z (tie c = (10, 10): (1.5,2.5) to (2,2))
eq("m2-corner: slide from a non-corner optimum to a corner keeps z", (z([10, 10], P2(1.5, 2.5)), z([10, 10], P2(2, 2))), (40, 40))
eq("m2-multiple: c1=10 optimum", best([10, 10], MIX), (40, [P2(1, 3), P2(2, 2)]))
eq("m2-multiple: (1.5,2.5) gives", z([10, 10], P2(1.5, 2.5)), 40)
chk("m2-multiple: only c1=10 of 5,10,15 ties the edge",
    [k for k in [5, 10, 15] if best([k, 10], MIX)[1] == [P2(1, 3), P2(2, 2)]] == [10])
UNB = [([-1, 1], '<=', 1), ([1, -2], '<=', 2)]
chk("m2-unbounded: HiGHS unbounded", highs([1, 1], UNB)[0] == 'unbounded')
chk("m2-unbounded: ray (2+2t,t) feasible, x1-2x2=2, z=2+3t",
    all(ok(norm(UNB), P2(2 + 2 * t, t)) and (2 + 2 * t) - 2 * t == 2 and z([1, 1], P2(2 + 2 * t, t)) == 2 + 3 * t
        for t in range(0, 100)))
eq("m2-unbounded: min", best([1, 1], UNB, 'min'), (0, [P2(0, 0)]))
INF = [([1, 1], '<=', 2), ([1, 2], '>=', 6)]
chk("m2-infeasible: HiGHS infeasible", highs([1, 1], INF)[0] == 'infeasible')
eq("m2-infeasible: max x1+2x2 over x1+x2<=2", best([1, 2], [INF[0]])[0], 4)
INF4 = [([1, 1], '<=', 2), ([1, 2], '>=', 4)]
chk("m2-infeasible: with >=4, (0,2) feasible", ok(norm(INF4), P2(0, 2)))

# the diet program: x1, x2, x3 >= 0, cost 4,3,2
def diet(protein):
    """Status of the three-variable diet model for a protein need."""
    cons = [([30, 10, 5], '>=', protein), ([20, 40, 10], '=', 200), ([5, 2, 8], '<=', 30)]
    return highs([4, 3, 2], cons, 'min')
chk("m2-ex-diet: infeasible at protein 180", diet(180)[0] == 'infeasible')
# substitution x1 = 10 - 2x2 - 0.5x3, checked at sample points
ok_sub = True
for x2, x3 in itertools.product([Fr(0), Fr(1), Fr(5, 2)], [Fr(0), Fr(2)]):
    x1 = 10 - 2 * x2 - x3 / 2
    ok_sub &= 20 * x1 + 40 * x2 + 10 * x3 == 200
    ok_sub &= 30 * x1 + 10 * x2 + 5 * x3 == 300 - 50 * x2 - 10 * x3
    ok_sub &= 5 * x1 + 2 * x2 + 8 * x3 == 50 - 8 * x2 + Fr(11, 2) * x3
chk("m2-ex-diet: substituted protein and vitamin rows", ok_sub)
eq("m2-ex-diet-b: bounds at x3=0", (Fr(12, 5), Fr(20, 8)), (Fr(12, 5), Fr(5, 2)))
eq("m2-ex-diet-b: slopes 0.2 and 0.6875", (Fr(1, 5), Fr(11, 2) / 8), (Fr(1, 5), Fr(11, 16)))
x = (Fr(5), Fr(5, 2), Fr(0))
chk("m2-ex-diet-b: protein 175 makes (5,2.5,0) feasible",
    30 * x[0] + 10 * x[1] + 5 * x[2] >= 175 and 20 * x[0] + 40 * x[1] + 10 * x[2] == 200
    and 5 * x[0] + 2 * x[1] + 8 * x[2] <= 30 and diet(175)[0] == 'optimal')

# ---- 2.4 assumptions -----------------------------------------------------
RND = [([-2, 2], '<=', 1), ([2, 2], '<=', 7)]
eq("m2-divisible: LP optimum", best([1, 2], RND), (Fr(11, 2), [P2(1.5, 2)]))
lat = [(i, j) for i in range(5) for j in range(5) if ok(norm(RND), P2(i, j))]
bi = max(lat, key=lambda p: (p[0] + 2 * p[1], p))
eq("m2-divisible: integer optimum", (bi, bi[0] + 2 * bi[1]), ((2, 1), 4))
chk("m2-divisible: (1,2) breaks -2x1+2x2<=1", -2 + 4 > 1)
chk("m2-divisible: (2,2) breaks 2x1+2x2<=7", 4 + 4 > 7)
rng = [k for k in [Fr(i, 4) for i in range(0, 241)] if P2(2, 2) in best([k, 10], MIX)[1]]
eq("m2-certainty: (2,2) optimal for c1 >= ", min(rng), 10)
chk("m2-certainty: and for every c1 up to 60", max(rng) == 60 and len(rng) == 241 - 40)
eq("m2-certainty: iso-line slope -c1/10 is at most the edge slope -1 at c1 = 15, 10, 9", [Fr(-c, 10) <= -1 for c in (15, 10, 9)], [True, True, False])
eq("m2-certainty: c1=14 optimum", best([14, 10], MIX), (48, [P2(2, 2)]))
eq("m2-prop figure: 15x1 and 15x1-10 at x1=1.6, 1.96", (15 * Fr(8, 5), 15 * Fr(49, 25) - 10), (24, Fr(97, 5)))

# ---- 2.5 standard form ---------------------------------------------------
eq("m2-standard-ex: A is m x n", (len(MIX), len(MIX[0][0])), (3, 2))
eq("m2-origin: z along (0,0),(2,0),(2,2)", [z(CM5, p) for p in [P2(0, 0), P2(2, 0), P2(2, 2)]], [0, 30, 50])
eq("m2-origin figure: z(0,3)", z(CM5, P2(0, 3)), 30)
CONV = [([-1, 2], '>=', -3), ([1, 1], '<=', 5)]
CK = corners(CONV, signs=(0,))
eq("m2-ex-convert: corners (x2 free)", CK, sorted([P2(0, 5), P2(Fr(13, 3), Fr(2, 3)), P2(0, Fr(-3, 2))]))
eq("m2-ex-convert: min", best([4, -1], CONV, 'min', signs=(0,)), (-5, [P2(0, 5)]))
st, v, x = highs([4, -1], CONV, 'min', bounds=[(0, None), (None, None)])
chk("m2-ex-convert: HiGHS min -5 at (0,5)", st == 'optimal' and abs(v + 5) < 1e-9 and abs(x[1] - 5) < 1e-9)
STD = [([1, -2, 2], '<=', 3), ([1, 1, -1], '<=', 5)]
st, v, x = highs([-4, 1, -1], STD)
chk("m2-ex-convert: standard form w*=5 with x2+=5, x2-=0",
    st == 'optimal' and abs(v - 5) < 1e-9 and abs(x[1] - x[2] - 5) < 1e-9, f"{st} {v} {x}")
eq("m2-ex-convert: variables in standard form", len(STD[0][0]), 3)
eq("m2-ex-convert: >= row times -1", ([-v for v in CONV[0][0]], -CONV[0][2]), ([1, -2], 3))
eq("m2-ex-convert-b: rows at x1=0, x2+=5, x2-=0", (0 - 2 * 5 + 0, 0 + 5 - 0), (-10, 5))
chk("m2-ex-convert-b: z >= 5x1-5 >= -5 on the region", all(4 * p[0] - p[1] >= -5 for p in CK))
eq("m2-ex-convert-b: w* and z*", (-4 * 0 + 5 - 0, -(-4 * 0 + 5 - 0)), (5, -5))

# ---- 2.6 quick check -----------------------------------------------------
eq("m2-quick: slope of 12x1+4x2", Fr(-12, 4), -3)
eq("m2-quick: min x1+x2 over an unbounded region with the origin", best([1, 1], UNB, 'min')[0], 0)

# ---- the laboratory presets ----------------------------------------------
LAB = {
    'mix': ([15, 10], [([1, 0], '<=', 2), ([0, 1], '<=', 3), ([1, 1], '<=', 4)], ('optimal', 50)),
    'tie': ([10, 10], [([1, 0], '<=', 2), ([0, 1], '<=', 3), ([1, 1], '<=', 4)], ('optimal', 40)),
    'unb': ([1, 1], [([-1, 1], '<=', 1), ([1, -2], '<=', 2), ([1, 1], '>=', 1)], ('unbounded', None)),
    'inf': ([1, 1], [([1, 1], '<=', 2), ([1, 2], '>=', 6), ([1, 0], '<=', 3)], ('infeasible', None)),
}
cases = [{'id': k, 'method': 'solve',
          'model': {'sense': 'max', 'c': c, 'A': [a for a, _, _ in R], 'rel': [r for _, r, _ in R], 'b': [b for _, _, b in R]},
          'opts': {'scale': False, 'trace': False}} for k, (c, R, _) in LAB.items()]
js = json.loads(subprocess.run(['node', os.path.join(HERE, 'lp_trace.js')], input=json.dumps(cases),
                               capture_output=True, text=True, check=True).stdout)
res = {r['id']: r for r in (js if isinstance(js, list) else js.get('results', js))}
for k, (c, R, (wst, wz)) in LAB.items():
    st, v, _ = highs(c, R)
    chk(f"lab {k}: HiGHS {wst}" + (f" {wz}" if wz is not None else ""),
        st == wst and (wz is None or abs(v - wz) < 1e-9), f"{st} {v}")
    r = res[k].get('result', res[k])
    chk(f"lab {k}: 41_lp.js agrees ({r.get('status')})",
        r.get('status') == wst and (wz is None or abs(r.get('obj') - wz) < 1e-9), r)
eq("lab mix: optimal corner", best(*LAB['mix'][:2]), (50, [P2(2, 2)]))
eq("lab tie: optimal edge", best(*LAB['tie'][:2]), (40, [P2(1, 3), P2(2, 2)]))

# ---- notes chapters 0 and 2: the worked examples state the same steps ----------
from fractions import Fraction as _Fr
def _nsrc(f):
    return modelcheck.norm(open(os.path.join(HERE, '..', 'notes', 'src', f)).read().replace('\\\\', '\\'))
N0, N2 = _nsrc('c0.js'), _nsrc('c2.js')
def nsaid(src, tag, *tex):
    """Each TeX fragment appears in the notes chapter."""
    for t in tex:
        chk(f"notes {tag} · states {t}", modelcheck.norm(t) in src)
# Example 0.1: corners of max 3x1+2x2, x1+x2<=4, x1+3x2<=6, x1<=3.5, and z there
Z0 = {p: 3 * p[0] + 2 * p[1] for p in [(0, 0), (_Fr(7, 2), 0), (_Fr(7, 2), _Fr(1, 2)), (3, 1), (0, 2)]}
chk("notes c0 · every listed corner is feasible", all(x + y <= 4 and x + 3 * y <= 6 and x <= _Fr(7, 2) for x, y in Z0))
eq("notes c0 · z at the corners", sorted(Z0.values()), [0, 4, _Fr(21, 2), 11, _Fr(23, 2)])
nsaid(N0, 'c0', '(3.5,0.5)', 'x_2=1,x_1=3', 'z(3.5,0.5)=10.5+1=11.5', 'z(3,1)&=9+2=11', 'z^{*}=11.5')
# Examples 2.1-2.3: the steps of the graphical minimization, meal plan and conversion
nsaid(N2, 'c2', 'x_1+x_2=4&:(4,0),(0,4)', 'x_1+3x_2=6&:(6,0),(0,2)', '(0,0):0\\not\\ge4,0\\not\\ge6',
      'x_1=4-1=3', 'z(0,4)&=3(0)+2(4)=8', 'z(3,1)&=3(3)+2(1)=11', 'z(6,0)&=3(6)+2(0)=18',
      'x_1&=10-2x_2-0.5x_3', '300-50x_2-10x_3&\\ge180', '50-8x_2+5.5x_3&\\le30', '5x_2+x_3\\le12', '8x_2-5.5x_3\\ge20',
      'x_2&\\le2.4-0.2x_3\\le2.4', 'x_2&\\ge2.5+0.6875x_3\\ge2.5', '150+25=175\\ge175', '100+100=200', '25+5=30\\le30',
      '\\max\\ w=-z=-4x_1+x_2', 'x_1-2x_2\\le3', 'x_1-2x_2^{+}+2x_2^{-}\\le3', 'x_1+x_2^{+}-x_2^{-}\\le5',
      'w^{*}=-4(0)+5-0=5', 'z=4x_1-x_2\\ge5x_1-5\\ge-5')
eq("notes c2 · meal plan bounds at x3 = 0 (12/5, 20/8)", (_Fr(12, 5), _Fr(20, 8)), (_Fr(12, 5), _Fr(5, 2)))
eq("notes c2 · 0.6875 = 5.5/8", _Fr(55, 80), _Fr(6875, 10000))

# the added reasons, in the slides and in the notes
TXT2 = {s["id"]: modelcheck.norm(s["text"]) for s in DATA["scenes"]}
for sid, frags in [("m2-corner", ["followtheiso-line", "$z$cannotriseorfall", "anedgeisnotawholeline"]), ("m2-certainty", ["\\text{slope}=-\\frac{c_1}{10}", "\\text{slope}=-1", "c_1\\ge10"])]:
    for t in frags:
        chk(f"{sid} · text states {t}", modelcheck.norm(t) in TXT2.get(sid, ""))
nsaid(N2, "c2", "$z$ is linear", "The reason is that $z$ is linear", "slope $-c_1/10$", "slope $-1$")
print(f"\n{len(P)} passed, {len(F)} failed")
sys.exit(1 if F else 0)
