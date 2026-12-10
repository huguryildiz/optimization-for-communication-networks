#!/usr/bin/env python3
"""Recompute every number stated on the Module 3 slides (84_scenes_m3.js) and
the cases of its laboratory (73_labs_m3.js).

Part 1 reads the scenes and laboratory cases through extract.js. Every
`checks` model is re-solved (modelcheck.py) and its stated answer compared;
every stated tableau is recomputed from the model and its basis alone
(tabcheck.py), with each step's entering and leaving choice tested.
Part 2 checks the remaining slide numbers one by one with exact Fractions.
Part 3 runs the laboratory's own walk through Node (s3_walk.js) and compares
it with an independent exact simplex, and runs each case through 41_lp.js.

Run with the project venv:   cd verify && ../.venv/bin/python verify_m3.py
Test the checks on a changed copy: verify_m3.py --swap 84_scenes_m3.js=/tmp/x.js"""
import json, os, subprocess, sys
import modelcheck, tabcheck
from fractions import Fraction as Fr
from math import comb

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
DATA = modelcheck.load('M3', SWAP)
labs = [it for it in DATA['labs'] if it.get('lab') == 'S3']
n1 = modelcheck.run_all(DATA['scenes'], chk)
n2 = modelcheck.run_all(labs, chk)
n3 = tabcheck.run_all(DATA['scenes'], chk)
chk(f"scene models checked: {n1}, laboratory cases: {n2}, scene tableaux: {n3}", n1 >= 15 and n2 == 4 and n3 >= 25)

# ---- an independent exact simplex ------------------------------------------------
def tableau(c, A, b):
    """First tableau of max c.x, Ax <= b, x >= 0: z row and rows, slack basis."""
    n, m = len(c), len(A)
    R = [[Fr(v) for v in A[i]] + [Fr(int(i == k)) for k in range(m)] + [Fr(b[i])] for i in range(m)]
    z = [Fr(-v) for v in c] + [Fr(0)] * m + [Fr(0)]
    return z, R, [n + i for i in range(m)]

def pivot(z, R, B, e, r):
    """Pivot on row r, column e; returns the new tableau."""
    R = [row[:] for row in R]
    p = R[r][e]
    R[r] = [v / p for v in R[r]]
    for i in range(len(R)):
        if i != r and R[i][e] != 0:
            R[i] = [a - R[i][e] * b for a, b in zip(R[i], R[r])]
    z = [a - z[e] * b for a, b in zip(z, R[r])]
    B = B[:]; B[r] = e
    return z, R, B

def ratio_row(R, B, e):
    """Minimum-ratio row over positive entries, ties to the smallest basic index."""
    cand = [(R[i][-1] / R[i][e], B[i], i) for i in range(len(R)) if R[i][e] > 0]
    return min(cand)[2] if cand else None

def walk(c, A, b, first=None):
    """Most-negative rule (ties to the smallest index). Returns status and the
    (basis, x, z) of every tableau visited. `first` forces the first entering column."""
    z, R, B = tableau(c, A, b)
    n, path = len(c), []
    for it in range(20):
        x = [next((R[i][-1] for i in range(len(B)) if B[i] == j), Fr(0)) for j in range(n)]
        path.append((B[:], tuple(x), z[-1]))
        neg = [j for j in range(len(z) - 1) if z[j] < 0]
        if not neg:
            return 'optimal', path, (z, R, B)
        e = first if (it == 0 and first is not None) else min(neg, key=lambda j: (z[j], j))
        r = ratio_row(R, B, e)
        if r is None:
            return 'unbounded', path, (z, R, B, e)
        z, R, B = pivot(z, R, B, e, r)
    return 'limit', path, None

# the laboratory's cases (part 3): the traffic mix and its variants
MIX = ([15, 10], [[1, 0], [0, 1], [1, 1]], [2, 3, 4])
DEG = ([15, 10], [[1, 0], [0, 1], [3, 1]], [2, 3, 6])
UNB = ([1, 1], [[-1, 1], [1, -2]], [1, 2])
TIE = ([10, 10], [[1, 0], [0, 1], [1, 1]], [2, 3, 4])
# the slides' running model and its variants, typed here independently of the scene file
SMIX = ([15, 10], [[1, 0], [0, 1], [1, 1]], [2, 3, 4])
SDEG = ([15, 10], [[1, 0], [0, 1], [3, 1]], [2, 3, 6])
STIE = ([10, 10], [[1, 0], [0, 1], [1, 1]], [2, 3, 4])
def zof(c, p): return sum(Fr(a) * q for a, q in zip(c, p))
def slacks(m, p):
    """Slack of every row of model m at the point p."""
    return tuple(Fr(bi) - sum(Fr(a) * q for a, q in zip(row, p)) for row, bi in zip(m[1], m[2]))

# ---- part 2: the slide numbers -------------------------------------------------
C = SMIX[0]
# corners and adjacency
eq("m3-corners: (0,0) and (2,2) share no constraint line (tight sets intersect)",
   {'x1>=0', 'x2>=0'} & {'x1<=2', 'x1+x2<=4'}, set())
eq("m3-properties: z at (2,0)", zof(C, (2, 0)), 30)
eq("m3-properties: z at (1,3)", zof(C, (1, 3)), 45)
eq("m3-properties: z at (1,3)'s adjacent (0,3)", zof(C, (0, 3)), 30)
eq("m3-properties: z at (1,3)'s adjacent (2,2)", zof(C, (2, 2)), 50)
eq("m3-search: gain on the second move", zof(C, (2, 2)) - zof(C, (2, 0)), 20)
# slacks
eq("m3-slack: slacks at the plan (1,1)", slacks(SMIX, (1, 1)), (1, 2, 2))
eq("m3-equations: s_3 on x_1+x_2=4", 4 - 4, 0)
eq("m3-basic: df = 5 - 3", 5 - 3, 2)
eq("m3-basic: slacks at (2,2)", slacks(SMIX, (2, 2)), (0, 1, 0))
eq("m3-bfs: s_1=s_2=0 gives (2,3), then s_3", slacks(SMIX, (2, 3)), (0, 0, -1))
eq("m3-bfs: x_2=s_3=0 gives (4,0), then s_1", slacks(SMIX, (4, 0)), (-2, 3, 0))
eq("m3-ex-bfs: choices of two nonbasic of five", comb(5, 2), 10)
eq("m3-ex-bfs: x_1=s_3=0 gives (0,4), then s_2", slacks(SMIX, (0, 4)), (2, -1, 0))
for p, s in [((0, 0), (2, 3, 4)), ((0, 3), (2, 0, 1)), ((2, 0), (0, 3, 2)), ((1, 3), (1, 0, 0))]:
    eq(f"notes table: slacks at {p}", slacks(SMIX, p), s)
# entering and gain
eq("m3-enter: larger rate of 2x_1+7x_2", max([(2, 'x1'), (7, 'x2')])[1], 'x2')
eq("m3-rate: gain if x_1 enters (15 x 2)", 15 * 2, 30)
eq("m3-rate: gain if x_2 enters (10 x 3)", 10 * 3, 30)
eq("m3-rate: both paths end at z*", (walk(*SMIX)[1][-1][2], walk(*SMIX, first=1)[1][-1][2]), (50, 50))
eq("m3-rate: pivots with x_1 first and x_2 first", (len(walk(*SMIX)[1]) - 1, len(walk(*SMIX, first=1)[1]) - 1), (2, 3))
# ratio test
eq("m3-ratio: s_1, s_3 at x_1=3", (2 - 3, 4 - 3), (-1, 1))
z0, R0, B0 = tableau(*SMIX)
eq("m3-ratio: limits of x_1 (s_1, s_3)", (R0[0][-1] / R0[0][0], R0[2][-1] / R0[2][0]), (2, 4))
eq("m3-ratio: row 2 entry under x_1 (no limit)", R0[1][0], 0)
eq("m3-mrt: column (2,0,-1), RHS (6,4,3): rows with a positive entry", [i + 1 for i, a in enumerate([2, 0, -1]) if a > 0], [1])
eq("m3-mrt: its ratio", Fr(6, 2), 3)
z1, R1, B1 = pivot(z0, R0, B0, 0, 0)
eq("m3-ex-mrt: at (2,0), z = 30 + 10x_2 - 15s_1 (RHS, -rbar x2, rbar s1)", (z1[-1], -z1[1], z1[2]), (30, 10, 15))
eq("m3-ex-mrt: limits on x_2 (s_2, s_3)", (R1[1][-1] / R1[1][1], R1[2][-1] / R1[2][1]), (3, 2))
eq("m3-ex-mrt: z at (2,2) = 30 + 10 x 2", z1[-1] - z1[1] * 2, 50)
eq("m3-swap: basis at (2,0)", walk(*SMIX)[1][1][0], [0, 3, 4])
eq("m3-swap: basis at (2,2)", walk(*SMIX)[1][2][0], [0, 3, 1])
# the tableau
eq("m3-tableau: RHS of row 0 at the origin", z0[-1], 0)
eq("m3-proper: s_1, s_2, s_3 at the origin", tuple(r[-1] for r in R0), (2, 3, 4))
eq("m3-iter1: ratios if x_2 entered (s_2, s_3)", (R0[1][-1] / R0[1][1], R0[2][-1] / R0[2][1]), (3, 4))
eq("m3-iter1: row 1 entry under x_2", R0[0][1], 0)
eq("m3-iter1-b: row 0 under x_2 after pivot 1", z1[1], -10)
eq("m3-iter1-b: corner and z after pivot 1", (walk(*SMIX)[1][1][1], z1[-1]), ((2, 0), 30))
eq("m3-iter2: pivot row 3 RHS", R1[2][-1], 2)
eq("m3-iter2: new z = 30 + 10 x 2", z1[-1] - z1[1] * R1[2][-1] / R1[2][1], 50)
zf, Rf, Bf = walk(*SMIX)[2]
eq("m3-optimal: basic s_2 (unused data limit)", next(Rf[i][-1] for i in range(3) if Bf[i] == 3), 1)
eq("m3-reading: row 0 under s_1", zf[2], 5)
eq("m3-reading: row 0 under s_3 (capacity)", zf[4], 10)
st, path, _ = walk([15, 10], [[1, 0], [0, 1], [1, 1]], [3, 3, 4])
eq("m3-reading: video 2 -> 3 gives z* (50 + 5)", (path[-1][2], path[-1][1]), (55, (3, 1)))
st, path, _ = walk([15, 10], [[1, 0], [0, 1], [1, 1]], [2, 3, 5])
eq("m3-reading: capacity 4 -> 5 gives z* (50 + 10)", (path[-1][2], path[-1][1]), (60, (2, 3)))
# x_2 first: three pivots
st, path, _ = walk(*SMIX, first=1)
eq("m3-ex-path: corners and z with x_2 first", [(p[1], p[2]) for p in path],
   [((0, 0), 0), ((0, 3), 30), ((1, 3), 45), ((2, 2), 50)])
eq("m3-ex-path: first ratios (s_2, s_3)", (R0[1][-1] / R0[1][1], R0[2][-1] / R0[2][1]), (3, 4))
zp, Rp, Bp = pivot(*pivot(z0, R0, B0, 1, 1), 0, 2)
eq("m3-ex-path: row 0 under s_2 at (1,3)", zp[3], -5)
# ties, degeneracy, unboundedness, multiple optima
eq("m3-tie: x_1 first path and z", [(p[1], p[2]) for p in walk(*STIE)[1]], [((0, 0), 0), ((2, 0), 20), ((2, 2), 40)])
st, path, _ = walk(*STIE, first=1)
eq("m3-tie: x_2 first path, optimal", (st, [(p[1], p[2]) for p in path]), ('optimal', [((0, 0), 0), ((0, 3), 30), ((1, 3), 40)]))
st, path, _ = walk(*SDEG)
eq("m3-degenerate: first ratios tie (s_1, s_3)", (Fr(2, 1), Fr(6, 3)), (2, 2))
eq("m3-degenerate: s_3 after the first pivot", 6 - 3 * 2 - 0, 0)
eq("m3-degenerate: path corners and z", [(p[1], p[2]) for p in path], [((0, 0), 0), ((2, 0), 30), ((2, 0), 30), ((1, 3), 45)])
zd, Rd, Bd = pivot(*tableau(*SDEG), 0, 0)
eq("m3-ex-degen: row 3 RHS and entry under x_2 at (2,0)", (Rd[2][-1], Rd[2][1]), (0, 1))
eq("m3-ex-degen: its ratio wins", ratio_row(Rd, Bd, 1), 2)
eq("m3-ex-degen: check at (1,3): 3x_1+x_2", 3 * 1 + 3, 6)
eq("m3-cycling: change in z = reduced cost x ratio, ratio 0", Fr(-10) * 0, 0)
st, path, end = walk(*UNB)
eq("m3-unbounded: lab/scene run ends unbounded", st, 'unbounded')
zu, Ru, Bu, eu = end
eq("m3-unbounded: entering column x_2 entries", [r[eu] for r in Ru], [-1, -2])
eq("m3-unbounded: s_1 = 3 + x_2 (RHS, rate)", (Ru[0][-1], -Ru[0][eu]), (3, 1))
eq("m3-unbounded: x_1 = 2 + 2x_2 (RHS, rate)", (Ru[1][-1], -Ru[1][eu]), (2, 2))
eq("m3-unbounded: z = 2 + 3x_2", (zu[-1], -zu[eu]), (2, 3))
zt, Rt, Bt = walk(*STIE)[2]
eq("m3-multiple: s_1 nonbasic with zero reduced cost at (2,2)", zt[2], 0)
eq("m3-multiple: ratios for s_1 (s_2 row, x_1 row)", sorted((Rt[i][-1] / Rt[i][2], Bt[i]) for i in range(3) if Rt[i][2] > 0), [(1, 3), (2, 0)])
zt2, Rt2, Bt2 = pivot(zt, Rt, Bt, 2, ratio_row(Rt, Bt, 2))
eq("m3-multiple: next corner", tuple(next((Rt2[i][-1] for i in range(3) if Bt2[i] == j), Fr(0)) for j in range(2)), (1, 3))
eq("m3-multiple: z unchanged", zt2[-1], 40)
# quick check
eq("m3-qc0: basic variables = constraints", 4, 4)
eq("m3-qc1: most negative of (-2,3,-6,0) is column", min(range(4), key=lambda j: [-2, 3, -6, 0][j]) + 1, 3)
eq("m3-qc2: ratio rows of column (4,-1,2), RHS (8,3,6)", min((Fr(b, a), i + 1) for i, (a, b) in enumerate([(4, 8), (-1, 3), (2, 6)]) if a > 0), (2, 1))
eq("m3-qc2: row 3 ratio", Fr(6, 2), 3)
eq("m3-qc3: row (0,2,0,1) has no negative entry", min([0, 2, 0, 1]) >= 0, True)

# ---- part 3: the laboratory --------------------------------------------------------
js = json.loads(subprocess.run(['node', os.path.join(HERE, 's3_walk.js')], capture_output=True, text=True, check=True).stdout)
NAMES = lambda n: [f'x_{j + 1}' for j in range(n)] + [f's_{i + 1}' for i in range(3)]
for k, (c, A, b) in {'mix': MIX, 'deg': DEG, 'unb': UNB, 'tie': TIE}.items():
    st, path, end = walk(c, A, b)
    want = [{'B': [NAMES(2)[j] for j in B], 'x': [str(v) for v in x], 'z': str(zz)} for B, x, zz in path]
    chk(f"lab S3 {k}: page walk = exact simplex ({st}, {len(path) - 1} pivots)",
        js[k]['status'] == st and js[k]['path'] == want, js[k])
    if st == 'unbounded':
        eq(f"lab S3 {k}: unbounded column", js[k]['enter'], NAMES(2)[end[3]])
cases = [{'id': k, 'method': 'solve', 'model': {'sense': 'max', 'c': c, 'A': A, 'rel': ['<='] * len(A), 'b': b},
          'opts': {'scale': False, 'trace': False}} for k, (c, A, b) in {'mix': MIX, 'deg': DEG, 'unb': UNB, 'tie': TIE}.items()]
res = {r['id']: r.get('result', r) for r in json.loads(subprocess.run(['node', os.path.join(HERE, 'lp_trace.js')],
       input=json.dumps(cases), capture_output=True, text=True, check=True).stdout)}
for k, (wst, wz) in {'mix': ('optimal', 50), 'deg': ('optimal', 45), 'unb': ('unbounded', None), 'tie': ('optimal', 40)}.items():
    r = res[k]
    chk(f"lab S3 {k}: 41_lp.js {wst}" + (f" z* = {wz}" if wz else ''),
        r.get('status') == wst and (wz is None or abs(r.get('obj') - wz) < 1e-9), r)

print(f"\n{len(P)} passed, {len(F)} failed")
sys.exit(1 if F else 0)
