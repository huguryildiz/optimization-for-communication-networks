#!/usr/bin/env python3
"""Recompute every number in the Module 7 practice questions (98_drill_m7.js).

Part 1 reads the questions through extract.js: each question's models
(transportation, assignment, minimum-cost flow, shortest route, maximum
flow, and the two-variable side-constraint LP) are solved again by SciPy
(HiGHS), NetworkX and full enumeration (flowcheck.py, graphcheck.py,
modelcheck.py). Each stated optimum must be the only one and must appear in
the question's own text. Part 2 checks the derived numbers a model alone
does not give: starting plans, cycle costs, lists of assignments and cuts,
determinants, thresholds and LP relaxations.

Run with the project venv:   cd verify && ../.venv/bin/python drills_m7.py
Test the checks on a changed copy: drills_m7.py --swap 98_drill_m7.js=/tmp/x.js"""
import itertools, re, sys
from fractions import Fraction as Fr
import networkx as nx
import numpy as np
from scipy.optimize import linprog
import modelcheck
from flowcheck import tp_cycle_costs

P, F = [], []
def chk(name, ok, msg=''):
    """Record and print one PASS/FAIL line."""
    (P if ok else F).append(name)
    print(("PASS  " if ok else "FAIL  ") + name + ("" if ok else "\n      " + str(msg)))

def eq(name, got, want):
    """Exact comparison of a computed value with the stated one."""
    chk(f"{name} = {want}", got == want, f"got {got}")

# ---- part 1: the question file -------------------------------------------
SWAP = dict(a.split('=', 1) for a in sys.argv[sys.argv.index('--swap') + 1:sys.argv.index('--swap') + 2]) if '--swap' in sys.argv else {}
DATA = modelcheck.load('M7', SWAP)
Q = {q['id']: q for q in DATA['drills']}
n = modelcheck.run_all(DATA['drills'], chk)
chk(f"every question carries checks ({n} models)", all(q['checks'] for q in Q.values()))
chk("12 questions D7-01 … D7-12", sorted(Q) == [f"D7-{i:02d}" for i in range(1, 13)], sorted(Q))
for qid, q in sorted(Q.items()):
    pts = [int(re.match(r'\((\d+) points\)', p).group(1)) for p in q['parts']]
    chk(f"{qid} · {len(pts)} parts, points sum to 25 ({'+'.join(map(str, pts))})", sum(pts) == 25 and len(pts) == 4)
    for h in ['Given', 'Find', 'Method', 'Check']:
        chk(f"{qid} · solution has {h}", f"<b>{h}.</b>" in q['sol'])
    # the statement gives exactly the data of the first model
    m, T = q['checks'][0]['model'], modelcheck.norm(q['text'])
    if m.get('kind') == 'tp':
        for i, a in enumerate(m['src']):
            for j, b in enumerate(m['dst']):
                if m['c'][i][j] is not None:
                    chk(f"{qid} · statement gives c_{{{a}{b}}}={m['c'][i][j]}", f"c_{{{a}{b}}}={m['c'][i][j]}" in T)
    elif m.get('kind') == 'asg':
        for i, a in enumerate(m['src']):
            for j, b in enumerate(m['dst']):
                if m['c'][i][j] is not None:
                    chk(f"{qid} · statement gives c_{{{a}{b}}}={m['c'][i][j]}", f"c_{{{a}{b}}}={m['c'][i][j]}" in T)
    elif m.get('kind') == 'mcf':
        for u, v, lo, up, c in m['arcs']:
            s = f"({u},{v})[{lo},{'\\infty' if up is None else up},{c}]"
            chk(f"{qid} · statement gives {s}", s in T)
    elif m.get('kind') in ('sp', 'flow'):
        for u, v, w in m['arcs']:
            s = f"{'u' if m['kind'] == 'flow' else 'c'}_{{{u}{v}}}={w}"   # capacity u_ij, cost c_ij
            chk(f"{qid} · statement gives {s}", s in T)

def said(qid, *tex):
    """Each TeX fragment appears in the question's solution."""
    for t in tex:
        chk(f"{qid} · solution states {t}", modelcheck.norm(t) in modelcheck.norm(Q[qid]['sol']))

# ---- part 2: derived numbers, from the data written out here ----------------
def least_cost(s, d, C):
    """Least-cost starting plan: cheapest open cell first, ties by row then column."""
    s, d = list(s), list(d)
    x = [[0] * len(d) for _ in s]
    cells = sorted((C[i][j], i, j) for i in range(len(s)) for j in range(len(d)) if C[i][j] is not None)
    for c, i, j in cells:
        q = min(s[i], d[j])
        if q > 0:
            x[i][j] = q; s[i] -= q; d[j] -= q
    return x
def cost(C, x):
    return sum(C[i][j] * x[i][j] for i in range(len(x)) for j in range(len(x[0])) if x[i][j])

# D7-01
C1 = [[4, 7, 3], [6, 5, 4]]
x1 = least_cost([6, 8], [5, 4, 5], C1)
eq("D7-01(b) least-cost start", x1, [[1, 0, 5], [4, 4, 0]])
eq("D7-01(b) start cost", cost(C1, x1), 63)
eq("D7-01(c) cycle costs of the start", tp_cycle_costs(C1, x1), {(0, 1): 4, (1, 2): -1})
eq("D7-01(c) cycle costs of the optimum", tp_cycle_costs(C1, [[5, 0, 1], [0, 4, 4]]), {(0, 1): 3, (1, 0): 1})
said("D7-01", "x_{A1}=5", "x_{A3}=1", "x_{B2}=4", "x_{B3}=4", "=63", "=59")
# D7-02: the dummy column has cost 0 and is filled first (dummy before others)
C2 = [[6, 3, 4, 0], [7, 2, 8, 0]]
x2 = least_cost([9, 7], [4, 5, 4, 3], C2)
eq("D7-02(b) least-cost start", x2, [[2, 0, 4, 3], [2, 5, 0, 0]])
eq("D7-02(b) start cost", cost(C2, x2), 52)
eq("D7-02(c) cycle costs of the start", tp_cycle_costs(C2, x2), {(0, 1): 2, (1, 2): 3, (1, 3): -1})
eq("D7-02(c) cycle costs of the optimum", tp_cycle_costs(C2, [[4, 0, 4, 1], [0, 5, 0, 2]]), {(0, 1): 1, (1, 0): 1, (1, 2): 4})
eq("D7-02(d) stock left at A and B", (9 - 8, 7 - 5), (1, 2))
# D7-03
C3 = [[4, 3, None], [5, 6, 4]]
x3 = least_cost([5, 6], [4, 3, 4], C3)
eq("D7-03(b) least-cost start", x3, [[2, 3, 0], [2, 0, 4]])
eq("D7-03(b) start cost", cost(C3, x3), 43)
eq("D7-03(c) cycle cost of B2", C3[1][1] - C3[0][1] + C3[0][0] - C3[1][0], 2)
# D7-04: all allowed assignments and the c_C1 threshold
C4 = [[7, 5, 8], [None, 6, 4], [6, 9, 5]]
def asg(C):
    return sorted((sum(C[i][p[i]] for i in range(3)), p) for p in itertools.permutations(range(3)) if all(C[i][p[i]] is not None for i in range(3)))
eq("D7-04(b) allowed assignments and costs", [v for v, _ in asg(C4)], [15, 18, 20, 20])
def keeps(t):
    C = [r[:] for r in C4]; C[2][0] = t
    L = asg(C); return L[0][1] == (1, 2, 0) and L[0][0] < L[1][0]
eq("D7-04(d) c_C1 values that keep the optimum (0..12)", [t for t in range(13) if keeps(t)], list(range(9)))
# D7-05: all six assignments of three transmitters to two channels
C5 = [[6, 8], [5, 4], [7, 6]]
eq("D7-05(b) six assignments", sorted(C5[i][0] + C5[k][1] for i in range(3) for k in range(3) if i != k), [10, 11, 11, 12, 13, 15])
eq("D7-05(d) six assignments after c_B2 = 6", sorted(C5[i][0] + [8, 6, 6][k] for i in range(3) for k in range(3) if i != k), [11, 12, 12, 13, 13, 15])
# square form with a dummy channel of cost 0 gives the same optimum
sq = [[6, 8, 0], [5, 4, 0], [7, 6, 0]]
eq("D7-05(c) square form with a dummy channel", min(sum(sq[i][p[i]] for i in range(3)) for p in itertools.permutations(range(3))), 10)
# D7-06 to D7-08: route costs
eq("D7-06(b) route costs ABD, ABCD, ACD, ABC, AC", (1 + 3, 1 + 2 + 2, 4 + 2, 1 + 2, 4), (4, 5, 6, 3, 4))
eq("D7-07(b) route costs ACD, BCD, AD, BE, ACE, BCE", (1 + 2, 2 + 2, 6, 3, 1 + 4, 2 + 4), (3, 4, 6, 3, 5, 6))
eq("D7-08(d) route costs ABCD, ABD, ACD", (1 + 1 + 2, 1 + 4, 3 + 2), (4, 5, 5))
# D7-08: incidence matrix, rank, determinant, total unimodularity by brute force
nodes8, arcs8 = 'ABCD', ['AB', 'AC', 'BC', 'BD', 'CD']
N8 = np.array([[(a[0] == v) - (a[1] == v) for a in arcs8] for v in nodes8])
eq("D7-08(b) rows sum to zero", N8.sum(axis=0).tolist(), [0] * 5)
eq("D7-08(b) rank of N", int(np.linalg.matrix_rank(N8)), 3)
eq("D7-08(c) det rows A,B,C cols AB,AC,BC", int(round(np.linalg.det(N8[:3, :3]))), 0)
def tu(M):
    m, k = M.shape
    return all(round(np.linalg.det(M[np.ix_(r, c)])) in (-1, 0, 1)
               for q in range(1, min(m, k) + 1) for r in itertools.combinations(range(m), q) for c in itertools.combinations(range(k), q))
chk("D7-08(c) the incidence matrix is totally unimodular", tu(N8))
said("D7-08", "f_{AB}=2", "f_{AC}=1", "f_{BC}=2", "f_{CD}=3", "f_{BD}=0")
# D7-09: every s-t route and its delay
g9 = nx.DiGraph(); g9.add_weighted_edges_from([('s','a',4),('s','b',1),('b','a',2),('a','c',3),('b','c',6),('a','t',7),('c','t',2)])
eq("D7-09(c) all routes and delays", sorted((nx.path_weight(g9, p, 'weight'), ''.join(p)) for p in nx.all_simple_paths(g9, 's', 't')),
   [(8, 'sbact'), (9, 'sact'), (9, 'sbct'), (10, 'sbat'), (11, 'sat')])
# the LP of (a) solved directly gives the route
arcs9 = list(g9.edges(data='weight'))
A9 = [[(u == v) - (w == v) for u, w, _ in arcs9] for v in 'sabct']
r9 = linprog([c for *_, c in arcs9], A_eq=A9, b_eq=[1, 0, 0, 0, -1], bounds=[(0, None)] * len(arcs9), method='highs')
eq("D7-09(a) LP optimum and used arcs", (round(r9.fun), sorted(u + w for (u, w, _), f in zip(arcs9, r9.x) if f > 0.5)), (8, ['ac', 'ba', 'ct', 'sb']))
# D7-10 / D7-11: max flow LP, all cuts, the stated flows
def N(s):
    g = nx.DiGraph()
    for t in s.split(): g.add_edge(t[0], t[1], capacity=int(t[2:]))
    return g
def cuts(g):
    inner = sorted(set(g) - {'s', 't'})
    return {''.join(sorted({'s', *S}, key='sabc'.index)): sum(d['capacity'] for u, v, d in g.edges(data=True) if u in {'s', *S} and v not in {'s', *S})
            for k in range(len(inner) + 1) for S in itertools.combinations(inner, k)}
def maxflow_lp(g):
    """max v as an LP: variables f (one per arc) and v; returns v."""
    E = list(g.edges(data='capacity'))
    A = [[(u == x) - (w == x) for u, w, _ in E] + [-(x == 's') + (x == 't')] for x in 'sabct']
    r = linprog([0] * len(E) + [-1], A_eq=A, b_eq=[0] * 5, bounds=[(0, c) for *_, c in E] + [(0, None)], method='highs')
    return -r.fun
g10 = N('sa6 sb5 ab2 ac3 bc4 bt4 ct7')
eq("D7-10(a) LP value", round(maxflow_lp(g10)), 10)
eq("D7-10(c) cut {s,a}", cuts(g10)['sa'], 10)
g11 = N('sa5 sb7 ab3 ac6 bc2 bt5 ct6')
eq("D7-11(b) all eight cuts", cuts(g11), {'s': 12, 'sa': 16, 'sb': 12, 'sc': 18, 'sab': 13, 'sac': 16, 'sbc': 16, 'sabc': 11})
for X in ['\\{s\\}', '\\{s,a\\}', '\\{s,b\\}', '\\{s,c\\}', '\\{s,a,b\\}', '\\{s,a,c\\}', '\\{s,b,c\\}', '\\{s,a,b,c\\}']:
    said("D7-11", X)
def flow_ok(g, f):
    """f (in edge order) meets capacities and conservation; returns the value."""
    E = list(g.edges(data='capacity'))
    ok = all(0 <= x <= c for (_, _, c), x in zip(E, f))
    bal = {v: sum(x for (u, w, _), x in zip(E, f) if u == v) - sum(x for (u, w, _), x in zip(E, f) if w == v) for v in g}
    return ok and all(bal[v] == 0 for v in 'abc'), bal['s']
eq("D7-10 stated flow feasible, value", flow_ok(g10, [5, 5, 2, 3, 3, 4, 6]), (True, 10))
eq("D7-11(c) stated flow feasible, value", flow_ok(g11, [5, 6, 0, 5, 1, 5, 6]), (True, 11))
said("D7-11", "f_{sa}=5", "f_{sb}=6", "f_{ab}=0", "f_{ac}=5", "f_{bc}=1", "f_{bt}=5", "f_{ct}=6")
# D7-11(d): the min-cut LP with 0 <= x, y <= 1
E11 = list(g11.edges(data='capacity')); V = 'sabct'
nx_, ny = len(E11), len(V)
Aub = [[-(k == e) for k in range(nx_)] + [(V[j] == u) - (V[j] == w) for j in range(ny)] for e, (u, w, _) in enumerate(E11)]
r11 = linprog([c for *_, c in E11] + [0] * ny, A_ub=Aub, b_ub=[0] * nx_,
              bounds=[(0, 1)] * nx_ + [(1, 1) if v == 's' else (0, 0) if v == 't' else (0, 1) for v in V], method='highs')
eq("D7-11(d) relaxed min-cut LP value", round(r11.fun, 9), 11)
# D7-12: the two-by-two determinant and the integer points
eq("D7-12(d) det [[1,1],[3,1]]", 1 * 1 - 1 * 3, -2)
eq("D7-12(c) integer points with x1+x2=2 and 3x1+x2<=5, and costs", [(x1, 2 - x1, 2 * x1 + 5 * (2 - x1)) for x1 in range(3) if 3 * x1 + (2 - x1) <= 5], [(0, 2, 10), (1, 1, 7)])
eq("D7-12(b) x1 bound from the budget", Fr(5 - 2, 2), Fr(3, 2))

print(f"\n{len(P)} passed, {len(F)} failed")
sys.exit(1 if F else 0)
