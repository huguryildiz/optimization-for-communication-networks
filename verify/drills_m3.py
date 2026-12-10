#!/usr/bin/env python3
"""Recompute every number in the Module 3 practice questions (94_drill_m3.js).

Part 1 reads the questions through extract.js: each question's `checks`
(model + stated answer) are re-solved (modelcheck.py), the model and every
stated number must appear in the question's own text, and every printed
tableau is recomputed from the model and its basis (tabcheck.py), with each
entering and leaving choice tested. Part 2 checks the derived numbers that a
model alone does not give: slacks, shadow prices, forced variables, rays.

Run with the project venv:   cd verify && ../.venv/bin/python drills_m3.py
Test the checks on a changed copy: drills_m3.py --swap 94_drill_m3.js=/tmp/x.js"""
import itertools, re, sys
import modelcheck, tabcheck
from fractions import Fraction as Fr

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
Q = {d['id']: d for d in DATA['drills']}
n1 = modelcheck.run_all(DATA['drills'], chk)
n2 = tabcheck.run_all(DATA['drills'], chk)
chk(f"questions: {len(Q)}, models checked: {n1}, tableaux: {n2}", len(Q) == 12 and n1 >= 17 and n2 >= 35)
for k, d in Q.items():
    pts = [int(p) for p in re.findall(r'\((\d+) points\)', ' '.join(d['parts']))]
    chk(f"{k}: four parts, points sum to 25 ({'+'.join(map(str, pts))})", len(pts) == 4 and sum(pts) == 25)

# ---- an independent exact tableau ------------------------------------------------
def tableau(c, A, b):
    """First tableau of max c.x, Ax <= b, x >= 0, slack basis."""
    n, m = len(c), len(A)
    R = [[Fr(v) for v in A[i]] + [Fr(int(i == k)) for k in range(m)] + [Fr(b[i])] for i in range(m)]
    return [Fr(-v) for v in c] + [Fr(0)] * (m + 1), R, [n + i for i in range(m)]

def pivot(z, R, B, e, r):
    """Pivot on row r, column e."""
    R = [row[:] for row in R]
    R[r] = [v / R[r][e] for v in R[r]]
    for i in range(len(R)):
        if i != r and R[i][e] != 0:
            R[i] = [a - R[i][e] * b for a, b in zip(R[i], R[r])]
    B = B[:]; B[r] = e
    return [a - z[e] * b for a, b in zip(z, R[r])], R, B

def ratios(R, e):
    """Ratio of each row with a positive entry in column e (None otherwise)."""
    return [R[i][-1] / R[i][e] if R[i][e] > 0 else None for i in range(len(R))]

def run(c, A, b, picks):
    """Pivot through (entering, leaving row) pairs; returns every tableau."""
    t = [tableau(c, A, b)]
    for e, r in picks:
        t.append(pivot(*t[-1], e, r))
    return t

def xval(t, n):
    """Decision variables of a tableau."""
    z, R, B = t
    return tuple(next((R[i][-1] for i in range(len(B)) if B[i] == j), Fr(0)) for j in range(n))

def basic(t, j):
    """Value of column j in a tableau (0 when nonbasic)."""
    z, R, B = t
    return next((R[i][-1] for i in range(len(B)) if B[i] == j), Fr(0))

def zof(c, p): return sum(Fr(a) * q for a, q in zip(c, p))

def forced(t, j, v, c, n):
    """Keep the basis, force nonbasic column j to v: the basic values and z."""
    z, R, B = t
    vals = {B[i]: R[i][-1] - R[i][j] * v for i in range(len(B))}
    vals[j] = Fr(v)
    x = tuple(vals.get(k, Fr(0)) for k in range(n))
    return x, zof(c, x), z[-1] - z[j] * v

# ---- part 2: derived numbers, question by question ------------------------------
# D3-01
c, A, b = [2, 3], [[1, 1], [1, 3], [1, 0]], [6, 12, 5]
T = run(c, A, b, [(1, 1), (0, 0)])
eq("D3-01: slacks at the origin", tuple(basic(T[0], 2 + i) for i in range(3)), (6, 12, 5))
eq("D3-01: first ratios (s_1, s_2, s_3)", ratios(T[0][1], 1), [6, 4, None])
eq("D3-01: corner after pivot 1 and z", (xval(T[1], 2), T[1][0][-1]), ((0, 4), 12))
eq("D3-01: slacks at the optimum", tuple(basic(T[2], 2 + i) for i in range(3)), (0, 0, 2))
eq("D3-01: z at the corners (0,0),(5,0),(5,1),(3,3),(0,4)", [zof(c, p) for p in [(0, 0), (5, 0), (5, 1), (3, 3), (0, 4)]], [0, 10, 13, 15, 12])
# D3-02
c, A, b = [8, 7], [[1, 1], [2, 1], [1, 0]], [5, 7, 3]
T = run(c, A, b, [(0, 2), (1, 1), (4, 0)])
eq("D3-02: path corners", [xval(t, 2) for t in T], [(0, 0), (3, 0), (3, 1), (2, 3)])
eq("D3-02: path z", [t[0][-1] for t in T], [0, 24, 31, 37])
eq("D3-02: reduced cost of s_3 at pivot 3", T[2][0][4], -6)
eq("D3-02: s_3 at the optimum", basic(T[3], 4), 1)
eq("D3-02: z at (0,5)", zof(c, (0, 5)), 35)
# D3-03
c, A, b = [3, 4], [[1, 1], [1, 2], [1, 0]], [5, 8, 4]
T = run(c, A, b, [(1, 1), (0, 0)])
eq("D3-03: z after pivot 1", T[1][0][-1], 16)
eq("D3-03: row 0 under s_1, s_2, s_3", T[2][0][2:5], [2, 1, 0])
eq("D3-03: slacks at the optimum", tuple(basic(T[2], 2 + i) for i in range(3)), (0, 0, 2))
eq("D3-03: predicted z* for power 9 and channels 6", (18 + T[2][0][3], 18 + T[2][0][2]), (19, 20))
# D3-04
c, A, b = [3, 6, 2], [[3, 1, 2], [1, 2, 1], [2, 1, 0]], [5, 15, 4]
T = run(c, A, b, [(1, 2), (2, 0)])
eq("D3-04: z after pivot 1", T[1][0][-1], 24)
eq("D3-04: row 0 under x_1 after pivot 1", T[1][0][0], 9)
eq("D3-04: slacks at the optimum", tuple(basic(T[2], 3 + i) for i in range(3)), (0, Fr(13, 2), 0))
eq("D3-04: reduced cost of x_1", T[2][0][0], 10)
x, z1, z2 = forced(T[2], 0, Fr(1, 4), c, 3)
eq("D3-04: x_1 = 1/4 gives x", x, (Fr(1, 4), Fr(7, 2), Fr(3, 8)))
eq("D3-04: and z (by substitution, by reduced cost)", (z1, z2), (Fr(45, 2), Fr(45, 2)))
chk("D3-04: forced plan is feasible", all(sum(Fr(a) * v for a, v in zip(r, x)) <= bb for r, bb in zip(A, b)))
chk("D3-04: text states (0,4,1/2) and 22.5", '(0,4,1/2)' in modelcheck.norm(Q['D3-04']['text']) and '22.5' in Q['D3-04']['text'])
# D3-05
c, A, b = [4, 3, 5], [[1, 0, 1], [1, 2, 2], [2, 0, 1]], [5, 17, 6]
T = run(c, A, b, [(2, 0), (1, 1), (0, 2)])
eq("D3-05: z along the run", [t[0][-1] for t in T], [0, 25, Fr(71, 2), 36])
eq("D3-05: row 0 under x_1 after pivots 1 and 2", (T[1][0][0], T[2][0][0]), (1, Fr(-1, 2)))
eq("D3-05: pivot 2 multiplier of row 0 and new row 2 under x_1", (-T[1][0][1], T[2][1][1][0]), (3, Fr(-1, 2)))
eq("D3-05: slacks at the optimum", tuple(basic(T[3], 3 + i) for i in range(3)), (0, 0, 0))
# D3-06
c, A, b = [5, 8, 3], [[1, 2, 1], [1, 3, 1], [0, 2, 0]], [6, 16, 4]
T = run(c, A, b, [(1, 2), (0, 0), (5, 2)])
eq("D3-06: first ratios", ratios(T[0][1], 1), [3, Fr(16, 3), 2])
eq("D3-06: after pivot 1 (x, s_1, s_2, z)", (xval(T[1], 3), basic(T[1], 3), basic(T[1], 4), T[1][0][-1]), ((0, 2, 0), 2, 10, 16))
eq("D3-06: after pivot 2 (x, z)", (xval(T[2], 3), T[2][0][-1]), ((2, 2, 0), 26))
eq("D3-06: optimum (x, s_2, s_3, z)", (xval(T[3], 3), basic(T[3], 4), basic(T[3], 5), T[3][0][-1]), ((6, 0, 0), 10, 4, 30))
eq("D3-06: row 0 under x_2 at the optimum", T[3][0][1], 2)
# D3-07
c, A, b = [5, 4, 6], [[0, 1, 2], [1, 0, 1], [0, 2, 3]], [7, 2, 24]
T = run(c, A, b, [(1, 0), (0, 1)])
eq("D3-07: final basis {x_2, x_1, s_3}", T[-1][2], [1, 0, 5])
eq("D3-07: s_3 = 10", basic(T[-1], 5), 10)
eq("D3-07: row 0 under x_3, s_1, s_2", (T[-1][0][2], T[-1][0][3], T[-1][0][4]), (7, 4, 5))
eq("D3-07: power used at (2,7,0)", 2 * 7, 14)
eq("D3-07: power used at (2,8,0)", 2 * 8, 16)
x, z1, z2 = forced(T[-1], 2, 1, c, 3)
eq("D3-07: x_3 = 1 gives x", x, (1, 5, 1))
eq("D3-07: and z (by substitution, by reduced cost)", (z1, z2), (31, 31))
# D3-08: the six basic solutions
c, A, b = [3, 5], [[1, 1], [1, 3]], [4, 6]
M = [[Fr(v) for v in A[i]] + [Fr(int(i == k)) for k in range(2)] for i in range(2)]
sols = {}
for nb in itertools.combinations(range(4), 2):
    bs = [j for j in range(4) if j not in nb]
    d = M[0][bs[0]] * M[1][bs[1]] - M[0][bs[1]] * M[1][bs[0]]
    v0 = (b[0] * M[1][bs[1]] - M[0][bs[1]] * b[1]) / d
    v1 = (M[0][bs[0]] * b[1] - b[0] * M[1][bs[0]]) / d
    full = [Fr(0)] * 4; full[bs[0]] = v0; full[bs[1]] = v1
    sols[nb] = tuple(full)
eq("D3-08: x_1,x_2 nonbasic", sols[(0, 1)], (0, 0, 4, 6))
eq("D3-08: x_1,s_1 nonbasic", sols[(0, 2)], (0, 4, 0, -6))
eq("D3-08: x_1,s_2 nonbasic", sols[(0, 3)], (0, 2, 2, 0))
eq("D3-08: x_2,s_1 nonbasic", sols[(1, 2)], (4, 0, 0, 2))
eq("D3-08: x_2,s_2 nonbasic", sols[(1, 3)], (6, 0, -2, 0))
eq("D3-08: s_1,s_2 nonbasic", sols[(2, 3)], (3, 1, 0, 0))
eq("D3-08: feasible basic solutions", sum(min(s) >= 0 for s in sols.values()), 4)
T = run(c, A, b, [(1, 1), (0, 0)])
eq("D3-08: path and z", [(xval(t, 2), t[0][-1]) for t in T], [((0, 0), 0), ((0, 2), 10), ((3, 1), 14)])
eq("D3-08: z at (4,0)", zof(c, (4, 0)), 12)
# D3-09: degeneracy
c, A, b = [3, 2], [[1, 0], [2, 1], [1, 1]], [2, 4, 3]
T = run(c, A, b, [(0, 0), (1, 1), (2, 2)])
eq("D3-09: first ratios (tie of s_1 and s_2)", ratios(T[0][1], 0), [2, 2, 3])
eq("D3-09: s_2 after pivot 1 (degenerate)", basic(T[1], 3), 0)
eq("D3-09: corners and z", [(xval(t, 2), t[0][-1]) for t in T], [((0, 0), 0), ((2, 0), 6), ((2, 0), 6), ((1, 2), 7)])
eq("D3-09: ratio of pivot 2", ratios(T[1][1], 1)[1], 0)
T2 = run(c, A, b, [(0, 1), (1, 2)])
eq("D3-09: other tie-break, corners and z", [(xval(t, 2), t[0][-1]) for t in T2], [((0, 0), 0), ((2, 0), 6), ((1, 2), 7)])
eq("D3-09: z at (0,0),(2,0),(0,3)", [zof(c, p) for p in [(0, 0), (2, 0), (0, 3)]], [0, 6, 6])
# D3-10: unboundedness
c, A, b = [1, 3], [[-1, 1], [1, -2], [-2, 1]], [2, 4, 1]
T = run(c, A, b, [(1, 2), (0, 0)])
eq("D3-10: corners and z", [(xval(t, 2), t[0][-1]) for t in T], [((0, 0), 0), ((0, 1), 3), ((1, 3), 10)])
eq("D3-10: s_3 column at the end", [r[4] for r in T[-1][1]], [-1, -1, -1])
eq("D3-10: reduced cost of s_3", T[-1][0][4], -4)
ok = True
for t in range(0, 50):
    x = (1 + Fr(t), 3 + Fr(t))
    ok &= all(sum(Fr(a) * v for a, v in zip(r, x)) <= bb for r, bb in zip(A, b)) and zof(c, x) == 10 + 4 * t
chk("D3-10: ray (1+t, 3+t) feasible with z = 10+4t for t = 0..49", ok)
eq("D3-10: s_2 on the ray at t=0", basic(T[-1], 3), 9)
eq("D3-10: ray meets x_1+x_2=10 at t", Fr(10 - 4, 2), 3)
# D3-11: multiple optima
c, A, b = [2, 4], [[1, 2], [1, 0], [0, 1]], [8, 4, 3]
T = run(c, A, b, [(1, 2), (0, 0), (4, 1)])
eq("D3-11: corners and z", [(xval(t, 2), t[0][-1]) for t in T], [((0, 0), 0), ((0, 3), 12), ((2, 3), 16), ((4, 2), 16)])
eq("D3-11: row 0 at the first optimum", T[2][0][:5], [0, 0, 2, 0, 0])
eq("D3-11: z on the edge (2+2l, 3-l)", {zof(c, (2 + 2 * Fr(l, 4), 3 - Fr(l, 4))) for l in range(5)}, {16})
eq("D3-11: z at (0,0),(4,0),(0,3)", [zof(c, p) for p in [(0, 0), (4, 0), (0, 3)]], [0, 8, 12])
# D3-12: tie for entering
c, A, b = [3, 3], [[2, 1], [1, 2], [0, 1]], [8, 7, 3]
Ta = run(c, A, b, [(0, 0), (1, 1)])
Tb = run(c, A, b, [(1, 2), (0, 1), (4, 0)])
eq("D3-12: x_1 first, corners and z", [(xval(t, 2), t[0][-1]) for t in Ta], [((0, 0), 0), ((4, 0), 12), ((3, 2), 15)])
eq("D3-12: x_2 first, corners and z", [(xval(t, 2), t[0][-1]) for t in Tb], [((0, 0), 0), ((0, 3), 9), ((1, 3), 12), ((3, 2), 15)])
eq("D3-12: z at the corners (0,0),(4,0),(3,2),(1,3),(0,3)", [zof(c, p) for p in [(0, 0), (4, 0), (3, 2), (1, 3), (0, 3)]], [0, 12, 15, 12, 9])

print(f"\n{len(P)} passed, {len(F)} failed")
sys.exit(1 if F else 0)
