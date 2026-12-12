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
import itertools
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
chk(f"scene models checked: {n1}, laboratory cases: {n2}, scene tableaux: {n3}", n1 >= 22 and n2 == 4 and n3 >= 43)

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
_L = [(r, bb) for r, bb in zip(MIX[1], MIX[2])] + [([-1, 0], 0), ([0, -1], 0)]      # all five lines as a.x <= b
_pts = set()
for (a1, b1), (a2, b2) in itertools.combinations(_L, 2):
    d = Fr(a1[0] * a2[1] - a1[1] * a2[0])
    if d == 0: continue
    p_ = ((b1 * a2[1] - a1[1] * b2) / d, (a1[0] * b2 - b1 * a2[0]) / d)
    if all(r[0] * p_[0] + r[1] * p_[1] <= bb for r, bb in _L): _pts.add(p_)
eq("m3-properties: C(5,2) = 10 line pairs, and the feasible crossings are the five corners", (comb(5, 2), sorted(_pts)), (10, sorted({(0, 0), (2, 0), (2, 2), (1, 3), (0, 3)})))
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
eq("m3-reading: s_3 = -1 (basic solution at (2,3)) in z = 50 - 5 s_1 - 10 s_3 gives 60", (slacks(SMIX, (2, 3)), zf[-1] - zf[2] * 0 - zf[4] * (-1)), ((0, 0, -1), 60))
eq("m3-reading: s_1 = -1 in the same row gives the video gain 5", zf[-1] + zf[2], 55)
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

# ---- part 2b: the three-variable program (3.3) ---------------------------------
# typed here independently of the scene file
S3 = ([20, 30, 40], [[1, 2, 3], [1, 1, 2], [2, 1, 1]], [240, 160, 200])
TXT = {s['id']: modelcheck.norm(s['text']) for s in DATA['scenes']}
def said(sid, *tex):
    """Each stated TeX fragment appears in the scene's text."""
    for t in tex:
        chk(f"{sid} · text states {t}", modelcheck.norm(t) in TXT.get(sid, ''))
st, path, end = walk(*S3)
eq("m3-ex-three: status and pivots", (st, len(path) - 1), ('optimal', 4))
eq("m3-ex-three: corners and z of the five tableaux", [(p[1], p[2]) for p in path],
   [((0, 0, 0), 0), ((0, 0, 80), 3200), ((0, 0, 80), 3200), ((60, 60, 20), 3800), ((Fr(160, 3), Fr(280, 3), 0), Fr(11600, 3))])
NM6 = ['x_1', 'x_2', 'x_3', 's_1', 's_2', 's_3']
eq("m3-ex-three: bases of the five tableaux", [[NM6[j] for j in p[0]] for p in path],
   [['s_1', 's_2', 's_3'], ['x_3', 's_2', 's_3'], ['x_3', 'x_1', 's_3'], ['x_3', 'x_1', 'x_2'], ['s_2', 'x_1', 'x_2']])
def ratios(R, e):
    """RHS / entry for each row with a positive entry, None otherwise."""
    return [R[i][-1] / R[i][e] if R[i][e] > 0 else None for i in range(len(R))]
z0, R0, B0 = tableau(*S3)
eq("m3-ex-three: first entering (most negative -40) is x_3", min(range(6), key=lambda j: (z0[j], j)), 2)
eq("m3-ex-three: first ratios 240/3, 160/2, 200/1", ratios(R0, 2), [80, 80, 200])
eq("m3-ex-three: tie goes to s_1, pivot 3", (ratio_row(R0, B0, 2), R0[0][2]), (0, 3))
eq("m3-ex-three: df = 6 variables - 3 equations", 6 - 3, 3)
z1, R1, B1 = pivot(z0, R0, B0, 2, 0)
eq("m3-ex-three-b: z = 40 x 80", (z1[-1], 40 * 80), (3200, 3200))
eq("m3-ex-three-b: s_2 basic at 0", next(R1[i][-1] for i in range(3) if B1[i] == 4), 0)
eq("m3-ex-three-b: s_2 = 160 - 2(80)", 160 - 2 * 80, 0)
eq("m3-ex-three-b: x_1 enters with -20/3", (min(range(6), key=lambda j: (z1[j], j)), z1[0]), (0, Fr(-20, 3)))
eq("m3-ex-three-b: ratios 240, 0, 72", ratios(R1, 0), [240, 0, 72])
eq("m3-ex-three-b: row s_2 entry 1/3", R1[1][0], Fr(1, 3))
z2, R2, B2 = pivot(z1, R1, B1, 0, 1)
eq("m3-ex-three-c: pivot 1/3 keeps z = 3200", z2[-1], 3200)
eq("m3-ex-three-c: x_2 enters with -10", (min(range(6), key=lambda j: (z2[j], j)), z2[1]), (1, -10))
eq("m3-ex-three-c: ratios 80, none, 60", ratios(R2, 1), [80, None, 60])
eq("m3-ex-three-c: new z = 3200 + 10 x 60", (3200 + 10 * 60, z2[-1] - z2[1] * 60), (3800, 3800))
z3, R3_, B3 = pivot(z2, R2, B2, 1, 2)
eq("m3-ex-three-d: pivot 2, z = 3800 at (60,60,20)", (R2[2][1], z3[-1]), (2, 3800))
eq("m3-ex-three-d: s_2 enters with -5", (min(range(6), key=lambda j: (z3[j], j)), z3[4]), (4, -5))
eq("m3-ex-three-d: ratios 40/3, 120, none", ratios(R3_, 4), [Fr(40, 3), 120, None])
z4, R4, B4 = pivot(z3, R3_, B3, 4, 0)
eq("m3-ex-three-e: pivot 3/2, gain 5 x 40/3 = 200/3", (R3_[0][4], z4[-1] - z3[-1]), (Fr(3, 2), Fr(200, 3)))
eq("m3-ex-three-e: final row 0", z4, [0, 0, Fr(10, 3), Fr(40, 3), 0, Fr(10, 3), Fr(11600, 3)])
XS = (Fr(160, 3), Fr(280, 3), 0)
eq("m3-ex-three-e: slacks at x*", slacks(S3, XS), (0, Fr(40, 3), 0))
eq("m3-ex-three-f: check rows 240, 440/3, 200", tuple(sum(Fr(a) * q for a, q in zip(r, XS)) for r in S3[1]), (240, Fr(440, 3), 200))
eq("m3-ex-three-f: room in row 2: 160 - 440/3", 160 - Fr(440, 3), Fr(40, 3))
eq("m3-ex-three-f: z at x*", zof(S3[0], XS), Fr(11600, 3))
# the polyhedron: every feasible intersection of three of the six planes
import itertools
H = [(r, b) for r, b in zip(S3[1], S3[2])] + [([int(i == j) for i in range(3)], 0) for j in range(3)]
def solve3(rows):
    """Solve a 3x3 system exactly; None when singular."""
    A = [[Fr(v) for v in r] + [Fr(b)] for r, b in rows]
    for c in range(3):
        p = next((i for i in range(c, 3) if A[i][c] != 0), None)
        if p is None: return None
        A[c], A[p] = A[p], A[c]
        A[c] = [v / A[c][c] for v in A[c]]
        for i in range(3):
            if i != c: A[i] = [a - A[i][c] * b for a, b in zip(A[i], A[c])]
    return tuple(A[i][3] for i in range(3))
def tight(p):
    """Indices of the planes through p."""
    return frozenset(k for k, (r, b) in enumerate(H) if sum(Fr(a) * q for a, q in zip(r, p)) == b)
VX = set()
for trip in itertools.combinations(H, 3):
    p = solve3(trip)
    if p and all(v >= 0 for v in p) and all(sum(Fr(a) * q for a, q in zip(r, p)) <= b for r, b in zip(S3[1], S3[2])):
        VX.add(p)
# edges: two corners sharing two planes; faces: planes holding three or more corners
EDG = {frozenset((p, q)) for p, q in itertools.combinations(VX, 2) if len(tight(p) & tight(q)) >= 2}
FACES = [k for k in range(6) if sum(k in tight(p) for p in VX) >= 3]
eq("m3-ex-three-f: corners, edges, faces (Euler V - E + F = 2)", (len(VX), len(EDG), len(FACES), len(VX) - len(EDG) + len(FACES)), (7, 11, 6, 2))
poly = next(c for s in DATA['scenes'] if s['id'] == 'm3-ex-three-f' for c in s['checks'] if c['label'] == 'polyhedron')
PV = {k: tuple(Fr(v) for v in p) for k, p in poly['verts'].items()}
eq("m3-ex-three-f: drawn corners V1..V7 are the corners", set(PV.values()), VX)
eq("m3-ex-three-f: drawn edges are the edges", {frozenset((PV[u], PV[v])) for u, v in poly['edges']}, EDG)
eq("m3-ex-three-f: V3 is the optimum", PV['V3'], XS)
eq("m3-ex-three-f: V1, V2, V4, V5, V6, V7", [PV[k] for k in ('V1', 'V2', 'V4', 'V5', 'V6', 'V7')],
   [(60, 60, 20), (0, 0, 80), (0, 120, 0), (80, 0, 40), (100, 0, 0), (0, 0, 0)])
eq("m3-ex-three-f: drawn path is the run's corners", [PV[k] for k in poly['path']], [p[1] for p in path])
eq("m3-ex-three-f: corners never visited", len(VX - {p[1] for p in path}), 3)
said('m3-ex-three', 'z=20x_1+30x_2+40x_3', 'x_1+2x_2+3x_3\\le240', 'x_1+x_2+2x_3\\le160', '2x_1+x_2+x_3\\le200',
     '$-20$, $-30$, $-40$', 'both give $80$', 'the pivot is $3$')
said('m3-ex-three-b', 'V_2=(0,0,80)', '40\\times80=3200', 's_2=160-2(80)=0', 'the ratio $0$', '-\\tfrac{20}{3}')
said('m3-ex-three-c', '$z=3200$', '$80$ and $60$', '10\\times60=600', '3200+600=3800')
said('m3-ex-three-d', 'V_1=(60,60,20)', '$z=3800$', 'ratio $60$', 'the pivot is $2$', '\\tfrac{40}{3}<120', '$-5$ under $s_2$')
said('m3-ex-three-e', '5\\times\\tfrac{40}{3}=\\tfrac{200}{3}', '\\mathbf x^{*}=(\\tfrac{160}{3},\\tfrac{280}{3},0)',
     'z^{*}=\\tfrac{11600}{3}', 's_2=\\tfrac{40}{3}', 'pivot is $\\tfrac32$')
said('m3-ex-three-f', 'V_4=(0,120,0)', 'V_5=(80,0,40)', 'V_6=(100,0,0)', '7-4=3', '=\\tfrac{440}{3}\\le160',
     '160-\\tfrac{440}{3}=\\tfrac{40}{3}', '=\\tfrac{11600}{3}')

# the notes chapter: its tableaux, ratios, row operations and corner table
NSRC = modelcheck.norm(open(SWAP.get('c3.js', os.path.join(HERE, '..', 'notes', 'src', 'c3.js'))).read().replace('\\\\', '\\'))
def nsaid(*tex):
    """Each TeX fragment appears in notes/src/c3.js."""
    for t in tex:
        chk(f"notes c3 · states {t}", modelcheck.norm(t) in NSRC)
def tabstr(z, R):
    """A tableau as the notes write it: 'a b c | r' rows."""
    sf = lambda r: ' '.join(str(v) for v in r[:-1]) + ' | ' + str(r[-1])
    return [sf(z)] + [sf(r) for r in R]
for k, (zz, RR) in enumerate([(z0, R0), (z1, R1), (z2, R2), (z3, R3_), (z4, R4)]):
    rows = tabstr(zz, RR)
    nsaid(*[f"'{r}'" for r in rows])
# row operations: the multiplier of each row is its entry in the pivot column
for (zz, RR, e, r, want), lines in [((z0, R0, 2, 0, [3, -40, 2, 1]), ['R_1\\leftarrowR_1\\div3', 'R_0\\leftarrowR_0+40R_1', 'R_2\\leftarrowR_2-2R_1', 'R_3\\leftarrowR_3-R_1']),
                               ((z1, R1, 0, 1, [Fr(1, 3), Fr(-20, 3), Fr(1, 3), Fr(5, 3)]), ['R_2\\leftarrowR_2\\div\\tfrac13', 'R_0\\leftarrowR_0+\\tfrac{20}{3}R_2', 'R_1\\leftarrowR_1-\\tfrac13R_2', 'R_3\\leftarrowR_3-\\tfrac53R_2']),
                               ((z2, R2, 1, 2, [2, -10, 1, -1]), ['R_3\\leftarrowR_3\\div2', 'R_0\\leftarrowR_0+10R_3', 'R_1\\leftarrowR_1-R_3', 'R_2\\leftarrowR_2+R_3']),
                               ((z3, R3_, 4, 0, [Fr(3, 2), -5, Fr(1, 2), Fr(-5, 2)]), ['R_1\\leftarrowR_1\\div\\tfrac32', 'R_0\\leftarrowR_0+5R_1', 'R_2\\leftarrowR_2-\\tfrac12R_1', 'R_3\\leftarrowR_3+\\tfrac52R_1'])]:
    others = [(0, zz[e])] + [(i + 1, RR[i][e]) for i in range(3) if i != r]
    eq(f"notes c3 · pivot {RR[r][e]} and multipliers of rows {[i for i, _ in others]}", [RR[r][e]] + [m for _, m in others], want)
    nsaid(*lines)
nsaid('$240/3=80$', '$160/2=80$', '$200/1=200$', '$80\\div\\tfrac13=240$', '$0\\div\\tfrac13=0$', '$120\\div\\tfrac53=72$',
      '$80/1=80$', '$120/2=60$', '$20\\div\\tfrac32=\\tfrac{40}{3}$', '$60\\div\\tfrac12=120$',
      '$6-3=3$', '160-2(80)=0', '10\\times60=600', '5\\times\\tfrac{40}{3}=\\tfrac{200}{3}', '=240\\le240', '=\\tfrac{440}{3}\\le160',
      '=200\\le200', '20\\cdot\\tfrac{160}{3}+30\\cdot\\tfrac{280}{3}=\\tfrac{11600}{3}', '160-\\tfrac{440}{3}=\\tfrac{40}{3}', 's=(0,\\tfrac{40}{3},0)', 'z^{*}=\\tfrac{11600}{3}')
# notes Example 3.2: the x_2-first path, its ratios, row operations and corners
zP, RP, BP = tableau(*MIX)
for e, r, mult, corner, zz in [(1, 1, {0: 10, 3: -1}, (0, 3), 30), (0, 2, {0: 15, 1: -1}, (1, 3), 45), (3, 0, {0: 5, 2: -1, 3: 1}, (2, 2), 50)]:
    got = {0: -zP[e]} | {i + 1: -RP[i][e] for i in range(3) if i != r and RP[i][e] != 0}
    eq(f"notes c3 Ex 3.2 · pivot on row {r + 1}: pivot 1 and multipliers", (RP[r][e], got), (1, mult))
    zP, RP, BP = pivot(zP, RP, BP, e, r)
    x = [next((RP[i][-1] for i in range(3) if BP[i] == j), 0) for j in (0, 1)]
    eq(f"notes c3 Ex 3.2 · corner and z after the pivot", (tuple(x), zP[-1]), (corner, zz))
chk("notes c3 Ex 3.2 · ends optimal (no negative entry in row 0)", min(zP[:-1]) >= 0)
nsaid('R_0\\leftarrowR_0+10R_2', 'R_3\\leftarrowR_3-R_2', 'R_0\\leftarrowR_0+15R_3', 'R_1\\leftarrowR_1-R_3',
      'R_0\\leftarrowR_0+5R_1', 'R_2\\leftarrowR_2-R_1', 'R_3\\leftarrowR_3+R_1', '(0,0)\\to(0,3)\\to(1,3)\\to(2,2)',
      '$1\\le2$, $3\\le3$ and $3+3=6\\le6$', 'z=15(1)+10(3)=45', 'x_1&=2&&\\text{no bound}', 'z=30+10(2)=50')
# notes Example 3.2: every ratio the steps state comes from the tableau before the pivot
NAMES = ['x_1', 'x_2', 's_1', 's_2', 's_3']
zP, RP, BP = tableau(*MIX)
for e, r in [(1, 1), (0, 2), (3, 0)]:
    for i in range(3):
        if RP[i][e] > 0:
            q = RP[i][-1] / RP[i][e]
            nsaid(f"${RP[i][-1]}/{RP[i][e]}={q}$for${NAMES[BP[i]]}$")
    eq(f"notes c3 Ex 3.2 · leaving row {r + 1} has the least ratio", r, min((RP[i][-1] / RP[i][e], i) for i in range(3) if RP[i][e] > 0)[1])
    zP, RP, BP = pivot(zP, RP, BP, e, r)
# the optimality test: row 0 of the final traffic-mix tableau as an equation
zF, RF, BF = tableau(*MIX)
zF, RF, BF = pivot(zF, RF, BF, 0, 0)
zF, RF, BF = pivot(zF, RF, BF, 1, 2)
eq("m3-optimal: final row 0 has 5 under s1, 10 under s3, z = 50", (zF[2], zF[4], zF[-1], min(zF[:-1])), (5, 10, 50, 0))
said("m3-optimal", "z+5s_1+10s_3=50", "z=50-5s_1-10s_3")
nsaid("z+5s_1+10s_3=50", "z&=50-5s_1-10s_3")
ZV = {k: zof(S3[0], v) for k, v in PV.items()}
eq("notes c3 · corner values V1..V7", [ZV[f'V{i}'] for i in range(1, 8)], [3800, 3200, Fr(11600, 3), 3600, 3200, 2000, 0])
nsaid("['$V_1$','$(60,60,20)$','$3800$']", "['$V_2$','$(0,0,80)$','$3200$']", "'$\\tfrac{11600}{3}$']",
      "['$V_4$','$(0,120,0)$','$3600$']", "['$V_5$','$(80,0,40)$','$3200$']", "['$V_6$','$(100,0,0)$','$2000$']", "['$V_7$','$(0,0,0)$','$0$']")
nv = {'V1': (60, 60, 20), 'V2': (0, 0, 80), 'V3': (Fr(160, 3), Fr(280, 3), 0), 'V4': (0, 120, 0), 'V5': (80, 0, 40), 'V6': (100, 0, 0), 'V7': (0, 0, 0)}
eq("notes c3 · figure corners are the corners", set(nv.values()), VX)
nsaid("V1:[60,60,20], V2:[0,0,80], V3:[160/3,280/3,0], V4:[0,120,0], V5:[80,0,40], V6:[100,0,0], V7:[0,0,0]")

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

# the ratios the split runs state, tied to their text (tabcheck re-derives each pivot)
said('m3-ex-path', '3/1=3', '4/1=4'); said('m3-ex-path-b', '2/1=2', '1/1=1'); said('m3-ex-path-c', '1/1=1', '3/1=3')
said('m3-ex-degen', '3/1=3', '0/1=0'); said('m3-ex-degen-b', '2/1=2', '3/3=1', '15(1)+10(3)=45')
# the added reasons: z in terms of the nonbasic variables, convexity, and the count of corners
said('m3-properties', '\\binom{m}{n}'); said('m3-reading', 'z=50-5s_1-10s_3', 's_3=-1', '50+10=60')
nsaid('z=50-5s_1-10s_3', 'z=50-5(0)-10(-1)=60', '\\binom{m}{n}', '\\binom{5}{2}=10', 'non-negative mix of the edge directions')
print(f"\n{len(P)} passed, {len(F)} failed")
sys.exit(1 if F else 0)
