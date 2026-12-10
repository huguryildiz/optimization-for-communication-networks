#!/usr/bin/env python3
"""Recompute every number stated on the Module 7 slides (88_scenes_m7.js) and
the fixed cases of its laboratory (77_labs_m7.js).

Part 1 reads the scenes and laboratory cases through extract.js. Every flow
model (min-cost flow, transportation, assignment) is solved again by SciPy
(HiGHS), NetworkX and enumeration (flowcheck.py); every graph model of
section 7.4 by hand-written algorithms and NetworkX (graphcheck.py); the
side-constraint model exactly by its corners (modelcheck.py). The stated
numbers must appear in the scene text.
Part 2 checks the remaining slide numbers one by one, from the data written
out here: determinants, cycle costs, the LP forms of section 7.4.

Run with the project venv:   cd verify && ../.venv/bin/python verify_m7.py
Test the checks on a changed copy: verify_m7.py --swap 88_scenes_m7.js=/tmp/x.js"""
import itertools, sys
import numpy as np
from fractions import Fraction as Fr
from scipy.optimize import linprog, milp, LinearConstraint, Bounds
import modelcheck, flowcheck

P, F = [], []
def chk(name, ok, msg=''):
    """Record and print one PASS/FAIL line."""
    (P if ok else F).append(name)
    print(("PASS  " if ok else "FAIL  ") + name + ("" if ok else "\n      " + str(msg)))

def eq(name, got, want):
    """Exact comparison of a computed value with the stated one."""
    chk(f"{name} = {want}", got == want, f"got {got}")

# ---- part 1: the machine-readable models of the scenes and the laboratory ----
SWAP = dict(a.split('=', 1) for a in sys.argv[sys.argv.index('--swap') + 1:sys.argv.index('--swap') + 2]) if '--swap' in sys.argv else {}
DATA = modelcheck.load('M7', SWAP)
TEXT = {s['id']: modelcheck.norm(s['text']) for s in DATA['scenes']}
n1 = modelcheck.run_all(DATA['scenes'], chk)
labs = [l for l in DATA['labs'] if l['lab'] == 'T7']
n2 = modelcheck.run_all(labs, chk)
chk(f"scene models checked: {n1}, laboratory cases: {n2}", n1 >= 11 and n2 == 3)
def says(sid, *tex):
    """Each TeX fragment appears in the scene text (spacing removed)."""
    for s in tex:
        chk(f"{sid} states {s}", modelcheck.norm(s) in TEXT[sid])

# ---- the data, written out here from the statements ---------------------------
NODES = "ABCDE"
R5 = [("A","C",0,None,2), ("A","D",0,4,5), ("B","C",0,None,1), ("B","E",1,None,7),
      ("C","D",0,5,2), ("C","E",0,3,2), ("D","E",0,None,2)]
B5 = {"A": 6, "B": 4, "C": 0, "D": -5, "E": -5}
OPT = {"AC": 5, "AD": 1, "BC": 3, "BE": 1, "CD": 5, "CE": 3, "DE": 1}
INC = np.array([[(a[0] == v) - (a[1] == v) for a in R5] for v in NODES])
def tu(M):
    """Brute force: every square submatrix has determinant 0, +1 or -1."""
    M = np.array(M); m, n = M.shape
    return all(round(np.linalg.det(M[np.ix_(R, C)])) in (-1, 0, 1)
               for k in range(1, min(m, n) + 1)
               for R in itertools.combinations(range(m), k) for C in itertools.combinations(range(n), k))
def mcf(arcs, b):
    """Min-cost flow by linprog: value and flow."""
    A = [[(a[0] == v) - (a[1] == v) for a in arcs] for v in NODES]
    r = linprog([a[4] for a in arcs], A_eq=A, b_eq=[b[v] for v in NODES], bounds=[(a[2], a[3]) for a in arcs], method='highs')
    return r.fun, {a[0] + a[1]: round(x, 9) for a, x in zip(arcs, r.x)}

# 7.1 flow programs
eq("m7-mcf: c_BE f_BE", 7 * 2, 14)
says("m7-mcf", "7\\cdot2=14")
eq("m7-balance: row D of the incidence matrix (AC AD BC BE CD CE DE)", INC[3].tolist(), [0, -1, 0, 0, -1, 0, 1])
says("m7-balance", "f_{DE}-f_{AD}-f_{CD}=-5")
eq("m7-incidence: row C", INC[2].tolist(), [-1, 0, -1, 0, 1, 1, 0])
says("m7-incidence", "-1,0,-1,0,1,1,0")
eq("m7-incidence: every column sums to 0", INC.sum(axis=0).tolist(), [0] * 7)
eq("m7-ex-lp: number of flow variables", len(R5), 7)
says("m7-ex-lp", "2f_{AC}+5f_{AD}+f_{BC}+7f_{BE}", "+2f_{CD}+2f_{CE}+2f_{DE}",
     "f_{AD}\\le4", "f_{BE}\\ge1", "f_{CD}\\le5", "f_{CE}\\le3")
eq("m7-ex-lp-b: sum of supplies", sum(B5.values()), 0)
says("m7-ex-lp-b", "f_{AC}+f_{AD}=6", "f_{BC}+f_{BE}=4", "f_{CD}+f_{CE}-f_{AC}-f_{BC}=0",
     "f_{DE}-f_{AD}-f_{CD}=-5", "-f_{BE}-f_{CE}-f_{DE}=-5", "6+4+0-5-5=0")
# 7.2 unimodularity
sub = INC[np.ix_([2, 3], [1, 4])]          # rows C, D; columns (A,D), (C,D)
eq("m7-tu: submatrix rows C,D columns (A,D),(C,D)", sub.tolist(), [[0, 1], [-1, -1]])
eq("m7-tu: its determinant", round(np.linalg.det(sub)), 1)
chk("m7-tu: the incidence matrix of the running network is TU", tu(INC))
chk("m7-tu: a row 4x1 + x2 is not TU", not tu([[1, 1], [4, 1]]))
T23M = [[1,1,1,0,0,0],[0,0,0,1,1,1],[1,0,0,1,0,0],[0,1,0,0,1,0],[0,0,1,0,0,1]]
chk("m7-tu-net: the 2x3 transportation matrix is TU", tu(T23M))
NEG = T23M[:2] + [[-v for v in r] for r in T23M[2:]]
chk("m7-tu-net: with the demand rows negated every column holds one +1 and one -1",
    all(sorted(c) == [-1, 0, 0, 0, 1] for c in zip(*NEG)))
chk("m7-tu-net: incidence matrix with identity rows stacked under it is TU", tu(np.vstack([INC[:, :4], np.eye(4, dtype=int)])))
z, f = mcf(R5, B5)
eq("m7-integral: optimum of the running network", (round(z), f), (43, OPT))
# m7-side: the integer version
eq("m7-side: binary optimum (x1 = 1 breaks 4x1 + x2 <= 2)", min(x1 + 3 * x2 for x1, x2 in [(1, 0), (0, 1)] if 4 * x1 + x2 <= 2), 3)
eq("m7-side: x1 <= 1/3 from 4x1 + (1 - x1) <= 2", Fr(2 - 1, 4 - 1), Fr(1, 3))
eq("m7-side: z = 3 - 2 x1 at x1 = 1/3", 3 - 2 * Fr(1, 3), Fr(7, 3))
R5H = [(a[0], a[1], a[2], 3.5 if a[:2] == ("C", "E") else a[3], a[4]) for a in R5]
zh, fh = mcf(R5H, B5)
eq("m7-ex-tu: optimum with u_CE = 3.5", (zh, fh), (41.5, {"AC": 5.5, "AD": 0.5, "BC": 3, "BE": 1, "CD": 5, "CE": 3.5, "DE": 0.5}))
eq("m7-ex-tu: balances at E, D, A", (1 + 3.5 + 0.5, 0.5 + 5 - 0.5, 5.5 + 0.5), (5, 5, 6))
# 7.3 transportation, assignment, transshipment
C23, X23 = [[4, 6, 8], [5, 3, 7]], [[4, 0, 3], [0, 3, 2]]
eq("m7-transport: total supply and demand", (7 + 5, 4 + 3 + 5), (12, 12))
eq("m7-ex-transport: variables", 2 * 3, 6)
eq("m7-ex-transport: cost of the plan", 4 * 4 + 8 * 3 + 3 * 3 + 7 * 2, 63)
says("m7-ex-transport", "4\\cdot4+8\\cdot3+3\\cdot3+7\\cdot2=63")
eq("m7-ex-transport: greedy cheapest warehouse per site", [min(range(2), key=lambda i: C23[i][j]) for j in range(3)], [0, 1, 1])
eq("m7-ex-transport: B would need", 3 + 5, 8)
eq("m7-ex-transport-b: cycle costs of the empty cells A2 and B1", flowcheck.tp_cycle_costs(C23, X23), {(0, 1): 2, (1, 0): 2})
says("m7-ex-transport-b", "6-8+7-3=2", "5-7+8-4=2")
N = None
C33 = [[6, 4, N], [5, 9, 7], [8, 5, 6]]
allowed = {p: sum(C33[i][p[i]] for i in range(3)) for p in itertools.permutations(range(3)) if all(C33[i][p[i]] is not None for i in range(3))}
eq("m7-ex-assign: allowed assignments", (len(allowed), sorted(allowed.values())), (4, [15, 18, 19, 21]))
says("m7-ex-assign", "6+9+6=21", "6+7+5=18", "4+5+6=15", "4+7+8=19")
eq("m7-ex-assign: cheapest channel of A, B, C", [min((c, j) for j, c in enumerate(r) if c is not None)[1] + 1 for r in C33], [2, 1, 2])
eq("m7-ex-transship: cost terms", [OPT[a[0] + a[1]] * a[4] for a in R5], [10, 5, 3, 7, 10, 6, 2])
says("m7-ex-transship", "10+5+3+7+10+6+2=43")
R5L = [(a[0], a[1], 0, a[3], a[4]) for a in R5]
eq("m7-ex-transship: optimum without the lower bound on (B,E)", round(mcf(R5L, B5)[0]), 42)
# 7.4 Module 6 problems as programs, solved here in their LP forms
W6 = {("A","B"): 3, ("A","C"): 6, ("B","C"): 2, ("B","D"): 7, ("C","D"): 3,
      ("C","E"): 8, ("D","E"): 4, ("D","F"): 5, ("E","F"): 3}
V6 = "ABCDEF"
r = linprog(list(W6.values()), A_eq=[[(a[0] == v) - (a[1] == v) for a in W6] for v in V6],
            b_eq=[1 if v == "A" else -1 if v == "F" else 0 for v in V6], bounds=(0, None), method='highs')
eq("m7-sp-lp: LP value and arcs with flow", (round(r.fun), [a[0] + a[1] for a, x in zip(W6, r.x) if x > 0.5]), (13, ["AB", "BC", "CD", "DF"]))
chk("m7-sp-lp: every flow is 0 or 1", all(abs(x) < 1e-9 or abs(x - 1) < 1e-9 for x in r.x))
def maxflow(u, nodes):
    """max F with balance rows and 0 <= f <= u; variables [f..., F]."""
    A = [[(a[0] == v) - (a[1] == v) for a in u] + [-(v == 's') + (v == 't')] for v in nodes]
    r = linprog([0] * len(u) + [-1], A_eq=A, b_eq=[0] * len(nodes), bounds=[(0, c) for c in u.values()] + [(0, None)], method='highs')
    return -r.fun
N6 = {("s","a"): 8, ("s","b"): 5, ("a","c"): 4, ("a","d"): 3, ("b","d"): 4, ("d","c"): 2, ("c","t"): 5, ("d","t"): 8}
X4 = {("s","a"): 6, ("s","b"): 8, ("a","b"): 3, ("a","c"): 5, ("b","c"): 3, ("b","t"): 4, ("c","t"): 9}
eq("m7-mf-lp: LP value on the network of Module 6", round(maxflow(N6, "sabcdt")), 11)
eq("m7-ex-mf: LP value", round(maxflow(X4, "sabct")), 12)
eq("m7-ex-mf: variables (7 arcs and F)", len(X4) + 1, 8)
def feasible(u, f, nodes, val):
    ok = all(0 <= f[a] <= u[a] for a in u)
    for v in nodes:
        net = sum(f[a] for a in u if a[0] == v) - sum(f[a] for a in u if a[1] == v)
        ok = ok and net == (val if v == 's' else -val if v == 't' else 0)
    return ok
chk("m7-mf-lp: the drawn flow 7,4,4,3,4,1,5,6 is feasible with value 11", feasible(N6, dict(zip(N6, [7,4,4,3,4,1,5,6])), "sabcdt", 11))
FX = dict(zip(X4, [5,7,0,5,3,4,8]))
chk("m7-ex-mf: the stated flow is feasible with value 12", feasible(X4, FX, "sabct", 12))
says("m7-ex-mf", "f_{sa}=5", "f_{sb}=7", "f_{ac}=5", "f_{bc}=3", "f_{bt}=4", "f_{ct}=8", "5+3+4=12")
eq("m7-ex-mf: cut {s,a,b}", sum(c for a, c in X4.items() if a[0] in "sab" and a[1] not in "sab"), 12)
def mincut(u, nodes, integral):
    """min sum u x, x_ij >= y_i - y_j, y_s = 1, y_t = 0; variables [x..., y...]."""
    n, m = len(u), len(nodes)
    A = [[-(k == i) for k in range(n)] + [(nodes[q] == a[0]) - (nodes[q] == a[1]) for q in range(m)] for i, a in enumerate(u)]
    lo = [0] * (n + m); hi = [1] * (n + m)
    lo[n + nodes.index('s')] = 1; hi[n + nodes.index('t')] = 0
    res = milp(list(u.values()) + [0] * m, constraints=[LinearConstraint(A, -np.inf, 0)], bounds=Bounds(lo, hi),
               integrality=[1 if integral else 0] * (n + m))
    return round(res.fun, 9), sorted(v for q, v in enumerate(nodes) if res.x[n + q] > 0.5), [a[0] + a[1] for i, a in enumerate(u) if res.x[i] > 0.5]
eq("m7-cut-lp: binary program", mincut(N6, "sabcdt", True), (11, ["a", "b", "s"], ["ac", "ad", "bd"]))
eq("m7-cut-lp: LP relaxation value", mincut(N6, "sabcdt", False)[0], 11)
eq("m7-cut-lp: cut arcs 4+3+4", 4 + 3 + 4, 11)
# the spanning tree by the ordering-variable program
E7 = {("A","B"): 4, ("A","C"): 2, ("B","C"): 1, ("B","D"): 5, ("C","D"): 8,
      ("C","F"): 10, ("D","E"): 2, ("D","F"): 6, ("E","G"): 4, ("F","G"): 3}
V7, n7 = "ABCDEFG", 7
def mtz(parents=True, root_in=True, order=True, E=E7, V=V7):
    """The tree program as the slide, the notes and the code state it; flags drop a row family."""
    n = len(V)
    arcs = list(E) + [(j, i) for i, j in E]
    w = [E.get(a, E.get((a[1], a[0]))) for a in arcs]
    nx_, no = len(arcs), n - 1
    rows, lb, ub = [], [], []
    for v in V:
        if (v == "A" and root_in) or (v != "A" and parents):   # no parent for A, one for every other node
            rows.append([int(a[1] == v) for a in arcs] + [0] * no); lb.append(0 if v == "A" else 1); ub.append(lb[-1])
    oi = {v: k for k, v in enumerate(V[1:])}
    for k, (i, j) in enumerate(arcs):
        if order and i != "A" and j != "A":                       # o_i - o_j + n x_ij <= n - 1
            r_ = [0] * (nx_ + no); r_[k] = n; r_[nx_ + oi[i]] += 1; r_[nx_ + oi[j]] -= 1
            rows.append(r_); lb.append(-np.inf); ub.append(n - 1)
    res = milp(w + [0] * no, constraints=[LinearConstraint(rows, lb, ub)],
               bounds=Bounds([0] * nx_ + [2] * no, [1] * nx_ + [n] * no), integrality=[1] * nx_ + [0] * no)
    return round(res.fun), sorted(''.join(sorted(a)) for k, a in enumerate(arcs) if res.x[k] > 0.5)
eq("m7-mst-milp: MTZ program value and tree (6 arcs)", mtz(), (17, ["AC", "BC", "BD", "DE", "EG", "FG"]))
# guards: each row family is needed; a model missing one must not reproduce the stated tree
chk("MTZ without the parent rows does not give the tree (it gives cost 0, no arc)", mtz(parents=False) == (0, []), mtz(parents=False))
chk("MTZ without the order rows does not give the tree", mtz(order=False) != (17, ["AC", "BC", "BD", "DE", "EG", "FG"]), mtz(order=False))
# the notes run the program on the running graph of Chapter 6 (8 nodes, 14 edges)
E8 = {("A","B"): 3, ("A","C"): 2, ("A","D"): 5, ("B","D"): 2, ("B","F"): 13, ("C","D"): 2, ("C","E"): 5,
      ("D","E"): 4, ("D","F"): 6, ("D","G"): 3, ("E","G"): 6, ("F","G"): 2, ("F","H"): 3, ("G","H"): 6}
eq("notes 7.4: MTZ program on the running graph (7 arcs)", mtz(E=E8, V="ABCDEFGH"), (18, ["AC", "BD", "CD", "DE", "DG", "FG", "FH"]))
# the notes state every row family the program needs
import os
NOTES = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'notes', 'src', 'c7.js')).read().replace(' ', '')
for frag in ['\\\\sum_{i}x_{iv}&=1', '\\\\sum_{i}x_{ir}&=0', 'o_i-o_j+n\\\\,x_{ij}&\\\\len-1', '2\\\\leo_i&\\\\len', 'weight$18$', '$7$arcs', '$v^{*}=14$', 'capacity$14$', '2+1+5+2+3+1=14']:
    chk(f"notes 7.4 state {frag}", frag in NOTES)
eq("m7-mst-milp: order coefficient n", n7, 7)
# 7.5 quick check
eq("m7-quick: b of a sink receiving 8", 0 - 8, -8)
eq("m7-quick: variables of a 4x4 assignment", 4 * 4, 16)
says("m7-quick", "4\\cdot4=16")
# the laboratory's statement of size
eq("T7: variables and rows of a 3x3 problem", (3 * 3, 3 + 3), (9, 6))

print(f"\n{len(P)} passed, {len(F)} failed")
sys.exit(1 if F else 0)
