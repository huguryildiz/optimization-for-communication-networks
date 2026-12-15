"""Checks for the Ch. 6b deck. Run from the repository root: python3 slides/src/ch6b/check_ch6b.py
1. data.py matches the site's data (build/src/77_labs_m7.js, NET7.DATA, read by node).
2. Every optimum on the slides is re-solved with SciPy HiGHS (linprog / milp), and with NetworkX where a graph algorithm exists.
3. The small models are re-solved with the course solver build/src/41_lp.js (check_ch6b.js).
4. Hand arguments are recomputed: reduced objectives, prices and bounds, determinants, enumerations, labels, cut capacities.
5. The key numbers appear in the built slide parts."""
import itertools, json, os, re, subprocess, sys
from fractions import Fraction as Fr
import numpy as np, networkx as nx
from scipy.optimize import linprog, milp, LinearConstraint, Bounds

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..', '..')
sys.path.insert(0, HERE)
from data import *

P, F = [], []
def chk(name, ok, msg=''):
    (P if ok else F).append(name); print(('PASS  ' if ok else 'FAIL  ') + name + ('' if ok else '   ' + str(msg)))
def close(name, got, want, tol=1e-6): chk(f'{name} = {want}', got is not None and abs(got - want) < tol, f'got {got}')

# ---------------------------------------------------------------- 1. site data
net = json.loads(subprocess.check_output(['node', '-e',
    "const fs=require('fs'),vm=require('vm');const any=new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>'':any,apply:()=>any});"
    "const c={Math,JSON,Object,Array,String,Number,Symbol,PLOT:any,APP:any,LP:any,LABS:{KIT:any}};c.window=c;vm.createContext(c);"
    "vm.runInContext(fs.readFileSync(process.argv[1],'utf8'),c);console.log(JSON.stringify(c.NET7.DATA));",
    os.path.join(ROOT, 'build', 'src', '77_labs_m7.js')]))
chk('F4 arcs = site', [list(a) for a in F4['arcs']] == net['F4']['arcs'])
chk('F4 outside arcs = site', [list(e) for e in F4['ext']] == [e[:5] for e in net['F4']['ext']])
chk('F4 optimum and z = site', F4['opt'] == net['F4']['opt'] and F4['xopt'] == net['F4']['xopt'] and str(F4['z']) == net['F4']['z'])
chk('F4 half-bound optimum = site', F4['half']['opt'] == net['F4']['half']['opt'] and str(F4['half']['z']) == net['F4']['half']['z'])
for k in ('src', 'dst', 's', 'd', 'c', 'x', 'x2', 'z'): chk(f'TP3.{k} = site', TP3[k] == net['TP3'][k])
for k in ('src', 'dst', 'c', 'perm', 'perm2', 'z'): chk(f'A44.{k} = site', A44[k] == net['A44'][k])
chk('TS8 arcs = site', [[t, h, 0, u, c] for t, h, u, c in TS8['arcs']] == net['TS8']['arcs'])
chk('TS8 b, opt, z = site', TS8['b'] == net['TS8']['b'] and TS8['opt'] == net['TS8']['opt'] and TS8['z'] == net['TS8']['z'])
g = net['GRID']
chk('grid W1 = site', [[str(u), str(v), w] for u, v, w in W1] == g['W1'])
chk('grid W2 = site', [[str(u), str(v), w] for u, v, w in W2] == g['W2'])
chk('route, length, labels = site', [str(k) for k in ROUTE] == g['route'] and ROUTE_LEN == g['len'] and DIST == g['dist'])
chk('tree and weight = site', TREE == g['tree'] and TREE_W == g['weight'])
chk('max flow and value = site', FLOW == g['flow'] and FLOW_V == g['value'])
chk('side constraint = site', SIDE['cost'] == net['SIDE']['cost'] and SIDE['delay'] == net['SIDE']['delay'] and SIDE['budget'] == net['SIDE']['budget'])

# ---------------------------------------------------------------- 2. HiGHS
def mcf(nodes, arcs, b, integer=False):
    """arcs: (t, h, l, u, c); balance out - in = b; returns (status, z, flows)."""
    A = [[(1 if a[0] == v else 0) - (1 if a[1] == v else 0) for a in arcs] for v in nodes]
    r = linprog([a[4] for a in arcs], A_eq=A, b_eq=[b.get(v, 0) for v in nodes], bounds=[(a[2], a[3]) for a in arcs], method='highs')
    return r.status, (r.fun if r.status == 0 else None), (dict(zip([a[0] + a[1] for a in arcs], r.x)) if r.status == 0 else None)

def f4(sell=6, dem=8, lbd=4):
    arcs = [a if a[:2] != ('B', 'D') else ('B', 'D', lbd, None, 3.7) for a in F4['arcs']]
    arcs = arcs + [('O', 'A', 0, 12, 5), ('C', 'O', 0, 4, -sell), ('D', 'O', dem, dem, 0)]
    return mcf(['A', 'B', 'C', 'D', 'O'], arcs, {})
st, z, x = f4(); close('flow network z*', z, 54.8)
chk('flow network optimum = slide', all(abs(x[k] - v) < 1e-7 for k, v in F4['opt'].items()) and abs(x['OA'] - 10) < 1e-7 and abs(x['CO'] - 2) < 1e-7)
st, z, x = f4(lbd=4.5); close('lower bound 4.5: z*', z, 55.9)
chk('lower bound 4.5: flow = slide', all(abs(x[k] - v) < 1e-7 for k, v in F4['half']['opt'].items()))
st, z, x = f4(sell=4); close('sale price 4: z*', z, 56.8)
chk('sale price 4: f = (4, 4, 0, 4, 4), nothing sold', all(abs(x[k] - v) < 1e-7 for k, v in dict(AB=4, AC=4, AD=0, BD=4, CD=4, CO=0).items()))
st, z, x = f4(dem=10); close('delivery 10: z*', z, 67.8)
chk('delivery 10: f_CD = 6, f_AC = 6, nothing sold', all(abs(x[k] - v) < 1e-7 for k, v in dict(AC=6, CD=6, BD=4, AD=0, CO=0, OA=10).items()))
# the reduced objective of (3/4) and its extra versions, over many feasible points
rng = np.random.default_rng(1)
def zfull(f, sell=6): fA = f['AB'] + f['AC'] + f['AD']; fC = f['AC'] - f['CD']; return 5 * fA - sell * fC + 2.5 * f['AD'] + 3.7 * f['BD'] + 0.5 * f['CD']
ok1 = ok2 = ok3 = True
for _ in range(200):
    BD, AD, AC = rng.uniform(4, 8), rng.uniform(0, 3), rng.uniform(0, 6)
    for dem, sell in ((8, 6), (10, 6), (8, 4)):
        f = dict(AB=BD, AC=AC, AD=AD, BD=BD, CD=dem - AD - BD)
        if dem == 8 and sell == 6: ok1 &= abs(zfull(f) - (52 + 2.2 * BD + AD - AC)) < 1e-9
        if dem == 10: ok2 &= abs(zfull(f) - (65 + 2.2 * BD + AD - AC)) < 1e-9
        if sell == 4: ok3 &= abs(zfull(f, 4) - (36 + 4.2 * BD + 3 * AD + AC)) < 1e-9
chk('reduced objective z = 52 + 2.2 f_BD + f_AD - f_AC', ok1); chk('delivery 10: z = 65 + 2.2 f_BD + f_AD - f_AC', ok2); chk('sale 4: z = 36 + 4.2 f_BD + 3 f_AD + f_AC', ok3)
chk('inner-flow objective coefficients 5, -1, 7.5, 3.7, 6.5', all(abs(zfull(dict(AB=a, AC=b, AD=c, BD=d, CD=e)) - (5 * a - b + 7.5 * c + 3.7 * d + 6.5 * e)) < 1e-9 for a, b, c, d, e in rng.uniform(0, 5, (50, 5))))
# network simplex: tree flows and prices
pi = dict(O=0, A=-5, B=-5, C=-6, D=-6.5)
cost = {'OA': 5, 'AB': 0, 'AC': 0, 'AD': 2.5, 'BD': 3.7, 'CD': 0.5, 'CO': -6, 'DO': 0}
chk('basic arcs have c = pi_i - pi_j', all(abs(cost[a] - (pi[a[0]] - pi[a[1]])) < 1e-9 for a in ('OA', 'AB', 'CD', 'CO')))
rc = {a: round(cost[a] - pi[a[0]] + pi[a[1]], 9) for a in ('AD', 'BD', 'AC')}
chk('reduced costs AD 1.0, BD 2.2, AC -1', rc == {'AD': 1.0, 'BD': 2.2, 'AC': -1.0}, rc)
# determinants and total unimodularity
nodes4 = ['A', 'B', 'C', 'D']; inc = np.array([[(1 if a[0] == v else 0) - (1 if a[1] == v else 0) for a in F4['arcs']] for v in nodes4])
def det(Mx): return round(np.linalg.det(np.array(Mx, float)))
chk('det [[0,1],[-1,-1]] = 1 (rows C, D; arcs AD, CD)', det(inc[np.ix_([2, 3], [2, 4])]) == 1 and inc[np.ix_([2, 3], [2, 4])].tolist() == [[0, 1], [-1, -1]])
chk('det (rows A, B, D; arcs AB, AD, BD) = 0', det(inc[np.ix_([0, 1, 3], [0, 2, 3])]) == 0 and inc[np.ix_([0, 1, 3], [0, 2, 3])].tolist() == [[1, 1, 0], [-1, 0, 1], [0, -1, -1]])
def is_tu(Mx):
    Mx = np.array(Mx); m, n = Mx.shape
    for k in range(1, min(m, n) + 1):
        for R in itertools.combinations(range(m), k):
            for C in itertools.combinations(range(n), k):
                if det(Mx[np.ix_(R, C)]) not in (-1, 0, 1): return False
    return True
chk('incidence matrix of the flow network is TU (all square submatrices)', is_tu(inc))
tpv = [(i, j) for i in range(3) for j in range(3) if TP3['c'][i][j] is not None]
tpm = [[1 if v[0] == i else 0 for v in tpv] for i in range(3)] + [[1 if v[1] == j else 0 for v in tpv] for j in range(3)]
chk('transportation matrix is TU', is_tu(tpm))
tri = [[1, 0, 1], [1, 1, 0], [0, 1, 1]]
chk('triangle matrix det = 2 (not TU)', det(tri) == 2)
r = linprog([-1, -1, -1], A_ub=tri, b_ub=[1, 1, 1], bounds=[(0, 1)] * 3, method='highs'); close('triangle LP optimum', -r.fun, 1.5)
chk('triangle LP point (1/2, 1/2, 1/2)', np.allclose(r.x, 0.5))
best = max(sum(x) for x in itertools.product((0, 1), repeat=3) if all(np.dot(row, x) <= 1 for row in tri)); chk('triangle integer optimum = 1', best == 1)
r = linprog(SIDE['cost'], A_eq=[[1, 1]], b_eq=[1], A_ub=[SIDE['delay']], b_ub=[2], method='highs'); close('side constraint z*', r.fun, 7 / 3)
chk('side constraint x = (1/3, 2/3)', np.allclose(r.x, [1 / 3, 2 / 3]))
chk('side constraint integer: only x2 = 1 feasible, cost 3', [x for x in ((1, 0), (0, 1)) if np.dot(SIDE['delay'], x) <= 2] == [(0, 1)])

# transportation
def tp(s, d, c, eq=False):
    var = [(i, j) for i in range(len(s)) for j in range(len(d)) if c[i][j] is not None]
    Au = [[1 if v[0] == i else 0 for v in var] for i in range(len(s))]; Ae = [[1 if v[1] == j else 0 for v in var] for j in range(len(d))]
    r = linprog([c[i][j] for i, j in var], A_ub=None if eq else Au, b_ub=None if eq else s, A_eq=Ae + (Au if eq else []), b_eq=d + (s if eq else []), method='highs')
    return r.status, (r.fun if r.status == 0 else None), var, r.x
st, z, var, x = tp(TP3['s'], TP3['d'], TP3['c']); close('transportation z*', z, 22)
def tpcost(X, c): return sum(c[i][j] * X[i][j] for i in range(3) for j in range(3) if c[i][j] is not None)
def tpfeas(X, s, d, c): return all(X[i][j] == 0 or c[i][j] is not None for i in range(3) for j in range(3)) and all(sum(X[i]) <= s[i] for i in range(3)) and all(sum(X[i][j] for i in range(3)) == d[j] for j in range(3))
for k in ('x', 'x2'): chk(f'plan {k} feasible with cost 22', tpfeas(TP3[k], TP3['s'], TP3['d'], TP3['c']) and tpcost(TP3[k], TP3['c']) == 22)
C = {'AD': 3, 'AE': 1, 'BD': 4, 'BE': 2, 'BF': 4, 'CE': 3, 'CF': 3}
chk('cycle costs BE 0, BF 1, CE 2', (C['BE'] - C['AE'] + C['AD'] - C['BD'], C['BF'] - C['CF'], C['CE'] - C['AE'] + C['AD'] - C['BD'] - C['CF'] + C['BF']) == (0, 1, 2))
chk('less from A: -3 + 4 = 1; less from C: -3 + 4 = 1', (-C['AD'] + C['BD'], -C['CF'] + C['BF']) == (1, 1))
u = dict(A=1, B=0, C=0); v = dict(D=4, E=2, F=3)
chk('prices: v - u <= c on all links, = on used links', all(v[k[1]] - u[k[0]] <= C[k] for k in C) and all(v[k[1]] - u[k[0]] == C[k] for k in ('AD', 'AE', 'BD', 'CF')))
chk('price bound 3(4+2+3) - 1*5 = 22', 3 * (4 + 2 + 3) - 5 == 22)
cae = [[3, 4, None], [4, 2, 4], [None, 3, 3]]
st, z, var, x = tp(TP3['s'], TP3['d'], cae); close('link AE at 4: z*', z, 24)
chk('AE at 4: plan BE 3, AD 3, CF 3 costs 24', tpcost([[3, 0, 0], [0, 3, 0], [0, 0, 3]], cae) == 24 and tpfeas([[3, 0, 0], [0, 3, 0], [0, 0, 3]], TP3['s'], TP3['d'], cae))
C2 = dict(C, AE=4); v2 = dict(D=3, E=2, F=3)
chk('AE at 4: prices u = 0, v = (3, 2, 3) are valid', all(v2[k[1]] <= C2[k] for k in C2))
chk('balanced version (dummy cell) z* = 22, B keeps 2', abs(tp(TP3['s'], TP3['d'] + [2], [r + [0] for r in TP3['c']], True)[1] - 22) < 1e-9)
r = linprog([0, 0, 0], A_ub=[[1, 0, 0], [0, 1, 1]], b_ub=[4, 2], A_eq=[[1, 1, 0], [0, 0, 1]], b_eq=[3, 3], method='highs')   # AC, BC, BD
chk('misleading supply check: infeasible', r.status == 2)
cd = [[3, 1, None], [4, 2, 4], [3, None, 3]]      # the variant written with x_CD in the D row
close('variant with link C-D in place of C-E: z*', tp(TP3['s'], TP3['d'], cd)[1], 22)

# assignment
def asg(c):
    m, n = len(c), len(c[0]); return sorted((sum(c[i][p[i]] for i in range(m)), p) for p in itertools.permutations(range(n), m) if all(c[i][p[i]] is not None for i in range(m)))
al = asg(A44['c'])
chk('assignment: 8 allowed of 24', len(al) == 8)
chk('assignment costs 43,43,44,46,47,48,49,53', [z for z, _ in al] == [43, 43, 44, 46, 47, 48, 49, 53])
chk('the two optima = site perms', {p for z, p in al if z == 43} == {tuple(A44['perm']), tuple(A44['perm2'])})
var = [(i, j) for i in range(4) for j in range(4) if A44['c'][i][j] is not None]
r = linprog([A44['c'][i][j] for i, j in var], A_eq=[[1 if v[0] == i else 0 for v in var] for i in range(4)] + [[1 if v[1] == j else 0 for v in var] for j in range(4)], b_eq=[1] * 8, bounds=[(0, 1)] * len(var), method='highs')
close('assignment LP z*', r.fun, 43); chk('assignment LP corner is 0/1', np.allclose(r.x, np.round(r.x)))
c3 = [[6, 4, None], [5, 9, 7], [8, 5, 6]]; a3 = asg(c3)
chk('three channels: 4 allowed, costs 15, 18, 19, 21; optimum A2 B1 C3', [z for z, _ in a3] == [15, 18, 19, 21] and a3[0][1] == (1, 0, 2))
cb = [r[:] for r in A44['c']]; cb[3][0] = None; ab = asg(cb)
chk('ban D1: 5 left, 44 47 48 49 53; optimum A2 B3 C1 D4', [z for z, _ in ab] == [44, 47, 48, 49, 53] and ab[0][1] == (1, 2, 0, 3))
a34 = asg(A44['c'][:3]); chk('three transmitters, four channels: optimum 27 = A2 B3 C1', a34[0] == (27, (1, 2, 0)))
def best_with3(who):
    return min(z for z, p in a34 if (who is None and 2 not in p) or (who is not None and p[who] == 2))
chk('cases on channel 3: A 30, B 27, C 31, free 36', [best_with3(0), best_with3(1), best_with3(2), best_with3(None)] == [30, 27, 31, 36])

# transshipment
ts_arcs = [(t, h, 0, u, c) for t, h, u, c in TS8['arcs']]
st, z, x = mcf(list(TS8['b']), ts_arcs, TS8['b']); close('transshipment z*', z, 325)
cost8 = {t + h: c for t, h, u, c in TS8['arcs']}; cap8 = {t + h: u for t, h, u, c in TS8['arcs']}
def flowok(f, b):
    return all(0 <= f[k] <= cap8[k] for k in f) and all(sum(f[a] for a in f if a[0] == v) - sum(f[a] for a in f if a[1] == v) == b[v] for v in b)
chk('site flow feasible, cost 325', flowok(TS8['opt'], TS8['b']) and sum(cost8[k] * v for k, v in TS8['opt'].items()) == 325)
pib = sum(TS8['pi'][v] * TS8['b'][v] for v in TS8['b']); chk('sum pi b = 370', pib == 370)
rc8 = {a: cost8[a] - TS8['pi'][a[0]] + TS8['pi'][a[1]] for a in cost8}
chk('reduced costs: -1 on AD, BD, BE; +2 on GF; 0 elsewhere', rc8 == {**{a: 0 for a in cost8}, 'AD': -1, 'BD': -1, 'BE': -1, 'GF': 2})
chk('bound 370 - 20 - 10 - 15 = 325', 370 - cap8['AD'] - cap8['BD'] - cap8['BE'] == 325)
alt = dict(TS8['opt'], CH=10, CE=5, EH=20)
chk('tie: t = 5 flow feasible, cost 325; t <= min(10, 20 - 15)', flowok(alt, TS8['b']) and sum(cost8[k] * v for k, v in alt.items()) == 325 and min(cap8['CE'], cap8['EH'] - 15) == 5)
a15 = [(t, h, 0, 15 if t + h == 'AD' else u, c) for t, h, u, c in TS8['arcs']]
close('capacity AD 15: z*', mcf(list(TS8['b']), a15, TS8['b'])[1], 330)
f15 = dict(TS8['opt'], AD=15, AF=5, DF=5); cap8['AD'] = 15
chk('capacity AD 15: slide flow feasible, cost 330', flowok(f15, TS8['b']) and sum(cost8[k] * v for k, v in f15.items()) == 330); cap8['AD'] = 20
b2 = dict(TS8['b'], F=-15, H=-25)
close('demand shift: z*', mcf(list(b2), ts_arcs, b2)[1], 315)
fs = dict(TS8['opt'], DF=15, DG=15, EG=5, EH=10)
chk('demand shift: sum pi b = 360, slide flow feasible, cost 315', sum(TS8['pi'][v] * b2[v] for v in b2) == 360 and flowok(fs, b2) and sum(cost8[k] * v for k, v in fs.items()) == 315)
chk('G->F direction does not matter: F->G also gives 325', abs(mcf(list(TS8['b']), [a if a[:2] != ('G', 'F') else ('F', 'G', 0, 20, 1) for a in ts_arcs], TS8['b'])[1] - 325) < 1e-9)

# the grid
def G_(W): G = nx.Graph(); G.add_weighted_edges_from(W); return G
def D_(W): D = nx.DiGraph(); [D.add_edge(u, v, capacity=w, weight=w) or D.add_edge(v, u, capacity=w, weight=w) for u, v, w in W]; return D
G1, G2 = G_(W1), G_(W2); arcs1 = [(u, v, w) for u, v, w in W1] + [(v, u, w) for u, v, w in W1]
A = [[(1 if a[0] == k else 0) - (1 if a[1] == k else 0) for a in arcs1] for k in range(1, 26)]
r = linprog([a[2] for a in arcs1], A_eq=A, b_eq=[1 if k == 1 else (-1 if k == 25 else 0) for k in range(1, 26)], bounds=(0, None), method='highs')
close('shortest route LP z*', r.fun, 31)
used = sorted((a[0], a[1]) for a, f in zip(arcs1, r.x) if f > 0.5)
chk('shortest route LP returns the slide route, integral', np.allclose(r.x, np.round(r.x)) and used == sorted(zip(ROUTE, ROUTE[1:])))
chk('networkx: unique shortest route, length 31', list(nx.all_shortest_paths(G1, 1, 25, weight='weight')) == [ROUTE] and nx.dijkstra_path_length(G1, 1, 25) == 31)
d1 = nx.single_source_dijkstra_path_length(G1, 1); chk('labels d_k = Dijkstra', [d1[k] for k in range(1, 26)] == DIST)
chk('labels satisfy d_j <= d_i + w on every arc', all(DIST[v - 1] <= DIST[u - 1] + w and DIST[u - 1] <= DIST[v - 1] + w for u, v, w in W1))
wr = sum(G1[u][v]['weight'] for u, v in zip(WRONG_ROUTE, WRONG_ROUTE[1:])); chk('route through 6, 7, 8, 9, 14, 19, 24 costs 46', wr == 46)
chk('d20 = min(22+4, 31+6) = 26, d25 = min(26+5, 35+4) = 31', DIST[14] == 22 and DIST[18] == 31 and DIST[19] == 26 and DIST[23] == 35 and G1[15][20]['weight'] == 4 and G1[19][20]['weight'] == 6 and G1[20][25]['weight'] == 5 and G1[24][25]['weight'] == 4)
d2 = nx.single_source_dijkstra_path_length(G2, 1)
chk('second weights: labels and route 20', [d2[k] for k in range(1, 26)] == [0, 6, 13, 15, 17, 3, 7, 8, 15, 17, 7, 9, 10, 14, 19, 12, 11, 11, 15, 23, 21, 16, 14, 16, 20]
    and list(nx.all_shortest_paths(G2, 1, 25, weight='weight')) == [[1, 2, 7, 12, 13, 18, 23, 24, 25]])
# spanning tree: MTZ MILP (n = 25, root 1)
n = 25; arcs2 = [(u, v, w) for u, v, w in W2] + [(v, u, w) for u, v, w in W2]; m_ = len(arcs2)
nv = m_ + n                                             # x for each arc, then o_1..o_25
c = np.r_[[a[2] for a in arcs2], np.zeros(n)]
rows, lo, hi = [], [], []
for v in range(1, n + 1):                               # parents
    row = np.zeros(nv); row[[i for i, a in enumerate(arcs2) if a[1] == v]] = 1; rows.append(row); lo.append(0 if v == 1 else 1); hi.append(0 if v == 1 else 1)
row = np.zeros(nv); row[:m_] = 1; rows.append(row); lo.append(n - 1); hi.append(n - 1)
for i, (a, b_, w) in enumerate(arcs2):                  # order rows
    if a == 1 or b_ == 1: continue
    row = np.zeros(nv); row[m_ + a - 1] = 1; row[m_ + b_ - 1] = -1; row[i] = n; rows.append(row); lo.append(-np.inf); hi.append(n - 1)
lb = np.r_[np.zeros(m_), [1] + [2] * (n - 1)]; ub = np.r_[np.ones(m_), [1] + [n] * (n - 1)]
res = milp(c, constraints=LinearConstraint(np.array(rows), lo, hi), integrality=np.r_[np.ones(m_), np.zeros(n)], bounds=Bounds(lb, ub))
close('MTZ MILP tree weight', res.fun, 63)
rl = milp(c, constraints=LinearConstraint(np.array(rows), lo, hi), integrality=np.zeros(nv), bounds=Bounds(lb, ub))   # LP relaxation
print('INFO  MTZ LP relaxation', rl.fun)
close('MTZ LP relaxation', rl.fun, 51.24)
chk('networkx minimum spanning tree weight 63', nx.minimum_spanning_tree(G2).size(weight='weight') == 63)
chk('site tree is a spanning tree of weight 63', nx.is_tree(nx.Graph([tuple(map(int, e.split('-'))) for e in TREE])) and sum(G2[int(e.split('-')[0])][int(e.split('-')[1])]['weight'] for e in TREE) == 63 and len(TREE) == 24)
alt_t = [e for e in TREE if e != '16-21'] + ['21-22']
chk('tie: 21-22 for 16-21 is also a tree of weight 63', nx.is_tree(nx.Graph([tuple(map(int, e.split('-'))) for e in alt_t])) and G2[21][22]['weight'] == G2[16][21]['weight'] == 9)
# Kruskal table
E = sorted(W2, key=lambda e: (e[2], e[0], e[1])); uf = {i: i for i in range(1, 26)}
def fd(x):
    while uf[x] != x: x = uf[x]
    return x
take, skip = {}, {}
for u_, v_, w in E:
    a, b_ = fd(u_), fd(v_)
    if a != b_: uf[a] = b_; take.setdefault(w, []).append(f'{u_}–{v_}')
    else: skip.setdefault(w, []).append(f'{u_}–{v_}')
want_take = {1: '2–7, 5–10, 7–8, 12–13, 13–18, 14–19, 16–17', 2: '3–4, 4–5, 7–12, 9–10, 10–15, 12–17, 19–24, 23–24', 3: '1–6, 18–23, 22–23', 4: '6–11, 9–14, 15–20, 24–25', 6: '1–2', 9: '16–21'}
want_skip = {3: '17–18', 4: '13–14', 5: '17–22, 20–25', 6: '4–9', 9: '3–8, 6–7, 11–12, 19–20, 21–22'}
chk('Kruskal links taken = table', {w: ', '.join(v) for w, v in take.items()} == want_take, take)
chk('Kruskal links skipped = table (weight 7: all six)', {w: ', '.join(v) for w, v in skip.items() if w != 7} == want_skip and len(skip[7]) == 6, skip)
chk('Kruskal sum 7+16+9+16+6+9 = 63 with 24 links', sum(w * len(v) for w, v in take.items()) == 63 and sum(len(v) for v in take.values()) == 24)
# maximum flow
D2 = D_(W2); close('networkx max flow', nx.maximum_flow_value(D2, 1, 25), 9)
nvar = m_ + 1
A = np.zeros((25, nvar))
for i, (a, b_, w) in enumerate(arcs2): A[a - 1, i] += 1; A[b_ - 1, i] -= 1
A[0, -1] = -1; A[24, -1] = 1
r = linprog(np.r_[np.zeros(m_), -1], A_eq=A, b_eq=np.zeros(25), bounds=[(0, a[2]) for a in arcs2] + [(0, None)], method='highs')
close('max flow LP F*', -r.fun, 9)
fl = {}
for k, v in FLOW.items(): a, b_ = map(int, k.split('-')); fl[(a, b_)] = v
chk('slide flow: within capacity, balanced, value 9', all(0 <= v <= G2[a][b_]['weight'] for (a, b_), v in fl.items())
    and all(sum(v for (a, b_), v in fl.items() if a == k) - sum(v for (a, b_), v in fl.items() if b_ == k) == (9 if k == 1 else (-9 if k == 25 else 0)) for k in range(1, 26)))
agg = {}
for p, amt in PATHS:
    for a, b_ in zip(p, p[1:]): agg[(a, b_)] = agg.get((a, b_), 0) + amt
chk('seven routes add up to the slide flow, total 9', agg == fl and sum(a for _, a in PATHS) == 9)
def cap(S): return sum(D2[u_][v_]['capacity'] for u_ in S for v_ in D2[u_] if v_ not in S)
chk('cuts of capacity 9: {1}, all but 25, all but {24, 25}', cap({1}) == 9 and cap(set(range(1, 25))) == 9 and cap(set(range(1, 26)) - {24, 25}) == 9)
# min cut program: x per arc, y per node
nvc = m_ + 25; cc = np.r_[[a[2] for a in arcs2], np.zeros(25)]
Ac = np.zeros((m_, nvc))
for i, (a, b_, w) in enumerate(arcs2): Ac[i, i] = 1; Ac[i, m_ + a - 1] = -1; Ac[i, m_ + b_ - 1] = 1    # x_ij - y_i + y_j >= 0
lbc = np.zeros(nvc); ubc = np.ones(nvc); lbc[m_] = ubc[m_] = 1; lbc[m_ + 24] = ubc[m_ + 24] = 0
res = milp(cc, constraints=LinearConstraint(Ac, 0, np.inf), integrality=np.ones(nvc), bounds=Bounds(lbc, ubc)); close('min cut MILP', res.fun, 9)
r = linprog(cc, A_ub=-Ac, b_ub=np.zeros(m_), bounds=list(zip(lbc, ubc)), method='highs'); close('min cut LP relaxation', r.fun, 9)
D3 = D_(W2); D3[1][6]['capacity'] = 5; close('capacity (1,6) = 5: max flow', nx.maximum_flow_value(D3, 1, 25), 9)
D1 = D_(W1); close('first numbers as capacities: max flow', nx.maximum_flow_value(D1, 1, 25), 8)
chk('first numbers: cut {1} = 2 + 6 = 8, all-but-25 cut = 9', D1[1][2]['capacity'] + D1[1][6]['capacity'] == 8 and D1[20][25]['capacity'] + D1[24][25]['capacity'] == 9)

# ---------------------------------------------------------------- 3. the course solver
out = subprocess.run(['node', os.path.join(HERE, 'check_ch6b.js')], capture_output=True, text=True, cwd=ROOT)
for line in out.stdout.strip().splitlines():
    if line.startswith(('PASS', 'FAIL')): chk('41_lp.js: ' + line[5:].strip(), line.startswith('PASS'))

# ---------------------------------------------------------------- 5. text
text = ''.join(open(os.path.join(HERE, f'part{k}.body.html')).read() for k in range(1, 7))
for s in ['54.8', '55.9', '56.8', '67.8', 'z=52+2.2', '\\tfrac73', '\\tfrac32', '=22', '=24', '=43', '=44', '=27', '=15', '=325', '=330', '=315', '=370', '=31', '=46', '=20', '=63', '=9', '=8']:
    chk(f'slides state {s}', s in text.replace(' ', ''))
print(f'\n{len(P)} passed, {len(F)} failed'); print('ALL PASSED' if not F else 'FAILED'); sys.exit(1 if F else 0)
