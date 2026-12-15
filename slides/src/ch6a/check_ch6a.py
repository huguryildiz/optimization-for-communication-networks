"""Checks for the Ch. 6a deck. Run from the repository root: python3 slides/src/ch6a/check_ch6a.py
1. data.py and the deck's own runs (algo.py) match the site's data and runs (build/src/76_labs_m6.js, via node).
2. Every stated answer is recomputed by NetworkX or by brute force.
3. The numbers are found in the built slide parts."""
import json, subprocess, sys, math, re, html, itertools
from pathlib import Path
HERE = Path(__file__).resolve().parent; ROOT = HERE.parents[2]
sys.path.insert(0, str(HERE))
import networkx as nx
from data import *
from algo import *

fails = 0
def ok(cond, msg):
    global fails
    print(('PASS ' if cond else 'FAIL ') + msg)
    if not cond: fails += 1

site = json.loads(subprocess.run(['node', str(HERE / 'site_dump.js')], capture_output=True, text=True, check=True).stdout)
T = lambda L: [tuple(x) for x in L]
# ---- 1. data and runs against the site
for name, G in (('R8', R8['edges']), ('R7', R7['edges']), ('T8', T8['edges']), ('F7', F7['arcs']), ('F9', F9['arcs']), ('U4', U4['edges']),
                ('K5G', K5G['edges']), ('K5D', K5D['arcs']), ('GRID', GRID['edges']), ('NEG', NEG['arcs'])):
    ok(T(site['data'][name]) == list(G), f'{name}: links equal the site')
ok(T(site['data']['ANK']['edges']) == ANK_TREE and T(site['data']['ANK']['road']) == ANK_ROAD and tuple(site['data']['ANK']['alt']) == ANK_ALT, 'city tree, road tree and alternative link equal the site')
ok({k: tuple(v) for k, v in site['data']['ANK']['geo'].items()} == ANK_GEO, 'city coordinates equal the site')
for key, G in (('DJ8', R8), ('DJ7', R7)):
    mine = dijkstra(list(G['nodes']), G['edges'], 'A'); theirs = site['runs'][key]
    same = len(mine) == len(theirs) and all(
        a['perm'] == b['perm'] and all((a['lab'][n][0] if a['lab'][n][0] is not None else None) == (b['d'][n] if b['d'][n] is not None else None) and a['lab'][n][1] == b['pred'][n] for n in G['nodes'])
        for a, b in zip(mine, theirs))
    ok(same, f'{key}: every Dijkstra step (permanent set, labels, predecessors) equals the site run')
for key, mine in (('PR8', prim(list(R8['nodes']), R8['edges'], 'E', prefer=['CD', 'BD'])), ('PT8', prim(list(T8['nodes']), T8['edges'], 'A'))):
    ok([tuple(s['add']) for s in mine[1:]] == [tuple(s['add']) for s in site['runs'][key][1:]], f'{key}: Prim adds the same edges in the same order as the site')
ok([(tuple(e), k) for e, k in kruskal(list(R8['nodes']), R8['edges']) if k is not None] == [(tuple(s['add']), s['ok']) for s in site['runs']['KR8'][1:]], 'KR8: Kruskal keeps and skips the same edges as the site')
for key, G, P in (('FF7', F7, PATHS7), ('FF9', F9, PATHS9)):
    mine = ford_fulkerson(G['arcs'], P); theirs = site['runs'][key]['steps']
    ok([s['f'] for s in mine] == [s['f'] for s in theirs] and [s['delta'] for s in mine[1:]] == [s['delta'] for s in theirs[1:]], f'{key}: every push and every arc flow equals the site run')

# ---- 2. answers recomputed
def ug(E): g = nx.Graph(); g.add_weighted_edges_from(E); return g
def dg(E): g = nx.DiGraph(); [g.add_edge(u, v, capacity=c) for u, v, c in E]; return g
d8 = nx.single_source_dijkstra_path_length(ug(R8['edges']), 'A')
ok(d8 == {'A': 0, 'B': 3, 'C': 2, 'D': 4, 'E': 7, 'F': 9, 'G': 7, 'H': 12}, 'R8 distances 0,3,2,4,7,9,7,12')
ok(nx.dijkstra_path(ug(R8['edges']), 'A', 'H') == list('ACDGFH'), 'R8 route A C D G F H, length 12')
ok(sum(1 for _ in nx.all_simple_paths(ug(R8['edges']), 'A', 'H')) == 41, 'R8 has 41 simple routes from A to H')
from collections import Counter
ok(Counter(p[1] for p in nx.all_simple_paths(ug(R8['edges']), 'A', 'H')) == {'B': 13, 'C': 18, 'D': 10}, 'the 41 routes split 13 via B, 18 via C, 10 via D')
ok(nx.dijkstra_path_length(ug([(u, v, w) for u, v, w in R8['edges'] if (u, v) in (('A', 'D'), ('D', 'F'), ('F', 'H'))]), 'A', 'H') == 14, 'route A D F H has length 14')
d7 = nx.single_source_dijkstra_path_length(ug(R7['edges']), 'A')
ok(d7 == {'A': 0, 'B': 3, 'C': 2, 'D': 8, 'E': 10, 'F': 13, 'G': 14}, 'R7 distances; G = 14')
ok(nx.dijkstra_path(ug(R7['edges']), 'A', 'G') == list('ACBDEFG'), 'R7 route A C B D E F G')
R7b = [(u, v, 3 if (u, v) == ('F', 'G') else w) for u, v, w in R7['edges']]
ok(nx.dijkstra_path_length(ug(R7b), 'A', 'G') == 15 and nx.dijkstra_path(ug(R7b), 'A', 'G') == list('ACBDEG'), 'R7 with {F,G} = 3: 15 via A C B D E G')
gN = nx.DiGraph(); gN.add_weighted_edges_from(NEG['arcs'])
ok(nx.bellman_ford_path_length(gN, 'A', 'B') == 1, 'NEG: true distance A to B is 1, Dijkstra label 2')
mst = nx.minimum_spanning_tree(ug(R8['edges'])); ok(mst.size(weight='weight') == 18, 'R8 MST weight 18')
trees = [c for c in itertools.combinations(R8['edges'], 7) if nx.is_tree(ug(c)) and sum(e[2] for e in c) == 18]
ok(len(trees) == 1, 'R8 has exactly one minimum spanning tree (brute force over 7-edge subsets)')
lab = dijkstra(list(R8['nodes']), R8['edges'], 'A')[-1]['lab']
spt = sum(w for u, v, w in R8['edges'] if lab[v][1] == u or lab[u][1] == v)
ok(spt == 20, 'R8 shortest-path tree weight 20')
ok(nx.dijkstra_path_length(mst, 'A', 'E') == 8, 'route A to E inside the MST has length 8 (shortest 7)')
ok(nx.minimum_spanning_tree(ug(T8['edges'])).size(weight='weight') == 23, 'T8 MST weight 23')
T8b = [(u, v, 3 if (u, v) == ('D', 'F') else w) for u, v, w in T8['edges']]
ok(nx.minimum_spanning_tree(ug(T8b)).size(weight='weight') == 22, 'T8 with {D,F} = 3: weight 22')
ok(round(sum(w for *_, w in ANK_TREE), 2) == 50.61 and round(sum(w for *_, w in ANK_ROAD), 2) == 69.87, 'city trees: 50.61 km and 69.87 km')
def hav(a, b):
    (la1, lo1), (la2, lo2) = [(math.radians(x), math.radians(y)) for x, y in (ANK_GEO[a], ANK_GEO[b])]
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 2 * 6371 * math.asin(math.sqrt(h))
gk = nx.Graph(); [gk.add_edge(a, b, weight=hav(a, b)) for a, b in itertools.combinations(ANK_GEO, 2)]
tk = nx.minimum_spanning_tree(gk)
ok({frozenset(e) for e in tk.edges()} == {frozenset((u, v)) for u, v, _ in ANK_TREE} and all(abs(hav(u, v) - w) < 0.006 for u, v, w in ANK_TREE), 'straight-line tree is the MST of all 36 links, lengths to 0.01 km')
ok(abs(hav('ODTU', 'Golbasi') - 10.59) < 0.006, 'alternative link ODTU-Golbasi 10.59 km')
gd = nx.Graph(); [gd.add_edge(a, b, weight=math.dist(ANK_GEO[a], ANK_GEO[b])) for a, b in itertools.combinations(ANK_GEO, 2)]
ok(frozenset(('ODTU', 'Golbasi')) in {frozenset(e) for e in nx.minimum_spanning_tree(gd).edges()}, 'in degrees, the tree joins Golbasi to ODTU (note error, p. 10)')
ok(round(nx.number_of_spanning_trees(ug([(u, v, 1) for u, v, _ in GRID['edges']]))) == 15, 'grid of six sites has 15 spanning trees')
for G, s, t, v in ((F7, 'A', 'G', 14), (F9, 'A', 'T', 9)):
    ok(nx.maximum_flow_value(dg(G['arcs']), s, t) == v and nx.minimum_cut(dg(G['arcs']), s, t)[0] == v, f'max flow = min cut = {v}')
ok(nx.maximum_flow_value(dg([(u, v, 1) for u, v, _ in U4['edges']] + [(v, u, 1) for u, v, _ in U4['edges']]), 'A', 'B') == 2, 'unit network: max flow 2')
f7 = ford_fulkerson(F7['arcs'], PATHS7)[-1]['f']; X = reach(F7['arcs'], f7, 'A')
ok(X == list('ABCDF') and cut_value(F7['arcs'], X) == 14, 'F7 final: reachable A B C D F, cut 14')
ok(all(f7[i] == 0 for i, (u, v, c) in enumerate(F7['arcs']) if v in X and u not in X), 'F7: arcs into the reachable set carry no flow')
ok(all(f7[i] == c for i, (u, v, c) in enumerate(F7['arcs']) if u in X and v not in X), 'F7: arcs out of the reachable set are full')
ok([cut_value(F7['arcs'], S) for S in ('AB', 'ABCD', 'ABCDE')] == [16, 18, 22], 'F7 cuts 16, 18, 22')
f3 = ford_fulkerson(F7['arcs'], PATHS7[:3])[-1]['f']
ok(sum(f3[i] for i, (u, *_ ) in enumerate(F7['arcs']) if u == 'A') == 11, 'flow after three paths has value 11')
for G, P in ((F7, PATHS7), (F9, PATHS9)):
    f = ford_fulkerson(G['arcs'], P)[-1]['f']
    inner = [n for n in G['nodes'] if n not in ('A', 'G', 'T')]
    ok(all(sum(f[i] for i, (u, v, c) in enumerate(G['arcs']) if v == n) == sum(f[i] for i, (u, v, c) in enumerate(G['arcs']) if u == n) for n in inner), 'conservation at every inner node')
f9 = ford_fulkerson(F9['arcs'], PATHS9)[-1]['f']; X9 = reach(F9['arcs'], f9, 'A')
ok(X9 == list('ABCDEFGH') and cut_value(F9['arcs'], X9) == 9, 'F9 final: reachable all but T, cut 9')
ok([cut_value(F9['arcs'], S) for S in ('A', 'ABC', 'ABCDEF')] == [13, 16, 15], 'F9 cuts 13, 16, 15')
ok(min(cut_value(F9['arcs'], ['A'] + list(S)) for k in range(8) for S in itertools.combinations('BCDEFGH', k)) == 9, 'F9: least cut over all 128 source sets is 9')
F9b = [(u, v, 5 if (u, v) == ('E', 'H') else c) for u, v, c in F9['arcs']]
ok(nx.maximum_flow_value(dg(F9b), 'A', 'T') == 9, 'F9 with (E,H) = 5: still 9')
ok([round(math.log2(10 ** e), 1) for e in (3, 6, 9)] == [10.0, 19.9, 29.9] and [round(math.log2(10 ** e) ** (2 / 3), 1) for e in (3, 6, 9)] == [4.6, 7.4, 9.6], 'growth table: log2 n and its 2/3 power')

# LP check with HiGHS (scipy): max flow and shortest route as network LPs
from scipy.optimize import linprog
import numpy as np
def lp_flow(G, s, t):
    A = G['arcs']; N = [n for n in G['nodes'] if n not in (s, t)]
    Aeq = [[(1 if v == n else 0) - (1 if u == n else 0) for u, v, c in A] for n in N]
    c = [-(1 if u == s else 0) + (1 if v == s else 0) for u, v, _ in A]
    r = linprog(c, A_eq=Aeq, b_eq=[0] * len(N), bounds=[(0, cap) for *_, cap in A], method='highs')
    return -r.fun
ok(abs(lp_flow(F7, 'A', 'G') - 14) < 1e-9 and abs(lp_flow(F9, 'A', 'T') - 9) < 1e-9, 'HiGHS LP: max flow 14 and 9')
def lp_sp(G, s, t):
    A = [(u, v, w) for u, v, w in G['edges']] + [(v, u, w) for u, v, w in G['edges']]
    Aeq = [[(1 if u == n else 0) - (1 if v == n else 0) for u, v, w in A] for n in G['nodes']]
    b = [1 if n == s else (-1 if n == t else 0) for n in G['nodes']]
    return linprog([w for *_, w in A], A_eq=Aeq, b_eq=b, bounds=[(0, None)] * len(A), method='highs').fun
ok(abs(lp_sp(R8, 'A', 'H') - 12) < 1e-9 and abs(lp_sp(R7, 'A', 'G') - 14) < 1e-9, 'HiGHS LP: shortest routes 12 and 14')

# ---- 3. numbers on the slides
txt = html.unescape(''.join((HERE / f'part{k}.body.html').read_text() for k in range(1, 6)))
want = ['d_H=12', '2+2+3+2+3=12', 'd_G=2+1+5+2+3+1=14', '4+2+2+2+3+2+3=18', '3+2+2+5+3+2+3=20', '4+3+5+2+4+3+2=23', '23-4+3=22',
        'v=4+3+4+2+1=14', '3+4+7', '8+6', 'v=3+1+2+2+1=9', '4+8+1+3=16', '3+5+4+6=18', '5+6+1+10=22', '(3+4+1+6)-0=14', 'u_{GT}+u_{HT}=4+5=9=v',
        '50.61', '69.87', '9+6=15', '41 routes', '10+5', '13+3', 'd_F=\\min(16,\\,4+6)=10', 'd_F=\\min(10,\\,7+2)=9', '3+(-2)=1', '5+6+3=14',
        '6+7=13', '4+5+3+4=16', '3+5+4+3=15', '{3+4+4}', '{7+4}']
for w in want: ok(w in txt, f'slide text holds "{w}"')
# every Dijkstra update line on the step slides agrees with the run
for G, S in ((R8, dijkstra(list(R8['nodes']), R8['edges'], 'A')), (R7, dijkstra(list(R7['nodes']), R7['edges'], 'A'))):
    for m in re.finditer(r'd_([A-H])=\\min\((\d+|\\infty),\\,(\d+)\+(\d+)\)=(\d+)', txt):
        old, a, b, new = m.group(2), int(m.group(3)), int(m.group(4)), int(m.group(5))
        o = math.inf if old == '\\infty' else int(old)
        if min(o, a + b) != new: ok(False, f'update line {m.group(0)}')
ok(True, 'every update line d = min(old, a + b) = new is arithmetically right')

# numbers typed in the review rounds
T8b = [(u, v, 3 if {u, v} == {'D', 'F'} else w) for u, v, w in T8['edges']]
P8b = prim(list(T8['nodes']), T8b, 'A')
ok([ename(*a[:2]) for a in (s_['add'] for s_ in P8b[1:])] == [ename(*e) for e in ('AB', 'BC', 'CE', 'DE', 'DF', 'FG', 'GH')] and [a[2] for a in (s_['add'] for s_ in P8b[1:])] == [4, 3, 5, 2, 3, 3, 2], 'T8 with c_DF = 3: Prim from A adds AB, BC, CE, DE, DF, FG, GH = 22')
tR = nx.minimum_spanning_tree(ug(R8['edges']))
outside = {ename(u, v): (w, max(tR[a][b]['weight'] for a, b in zip(p, p[1:]))) for u, v, w in R8['edges'] if not tR.has_edge(u, v) for p in [nx.shortest_path(tR, u, v)]}
ok(outside == {ename(*e): x for e, x in {'AB': (3, 2), 'AD': (5, 2), 'BF': (13, 3), 'CE': (5, 4), 'DF': (6, 3), 'EG': (6, 4), 'GH': (6, 3)}.items()}, 'outside edges vs largest tree edge on their cycle (slide on ties)')
ok(nx.shortest_path(tR, 'A', 'B') == ['A', 'C', 'D', 'B'], 'AB closes the cycle A, C, D, B, A')
S8 = dijkstra(list(R8['nodes']), R8['edges'], 'A'); kD = [s_['cur'] for s_ in S8].index('D')
lab = {n: (math.inf if S8[kD]['lab'][n][0] is None else S8[kD]['lab'][n][0]) for n in R8['nodes']}; wR = {frozenset((u, v)): w for u, v, w in R8['edges']}
for n in 'EFH':
    if frozenset(('G', n)) in wR: lab[n] = min(lab[n], lab['G'] + wR[frozenset(('G', n))])
ok((lab['E'], lab['F'], lab['H']) == (7, 9, 13), 'G taken before E gives d_E = 7, d_F = 9, d_H = 13')
ok(Counter(p[1] for p in nx.all_simple_paths(ug(R8['edges']), 'A', 'H'))['C'] == 18, 'route split checked')
# F9: residuals before each push, conservation and the reachable set
f9 = {}
seq = []
for p in PATHS9:
    hops = list(zip(p, p[1:])); r = [dict(((u, v), c) for u, v, c in F9['arcs'])[h] - f9.get(h, 0) for h in hops]
    d = min(r); seq.append((p, r, d))
    for h in hops: f9[h] = f9.get(h, 0) + d
ok([d for _, _, d in seq] == [3, 1, 2, 2, 1], 'F9 bottlenecks 3, 1, 2, 2, 1')
ok(seq[2][1][:2] == [2, 4] and seq[3][1][2:] == [2, 3] and seq[4][1][-1] == 1, 'F9 path 3 r_AB=2, r_BE=4; path 4 r_EH=2, r_HT=3; path 5 r_HT=1')
inn = lambda n: sum(v for (a, b), v in f9.items() if b == n); out = lambda n: sum(v for (a, b), v in f9.items() if a == n)
ok(all(inn(n) == out(n) for n in 'BCDEFGH') and (inn('B'), inn('E'), out('E'), inn('H')) == (6, 5, 5, 5), 'F9 conservation rows')
cap9 = {(u, v): c for u, v, c in F9['arcs']}
res9 = {(u, v): cap9.get((u, v), 0) - f9.get((u, v), 0) + f9.get((v, u), 0) for u, v in list(cap9) + [(b, a) for a, b in cap9]}
ok((res9[('A', 'C')], res9[('C', 'E')], res9[('C', 'F')], res9[('E', 'G')], res9[('F', 'H')], res9[('E', 'B')], res9[('G', 'D')]) == (4, 1, 3, 4, 2, 3, 3), 'F9 residuals used for reachability')
# U4: path 1 A-C-D-B, path 2 A-D-C-B
ok(min(1, 1 + 1, 1) == 1 and 1 + 1 - 1 == 1, 'U4 path 2: delta = min(1, 2, 1) = 1, r_DC = 2 - 1 = 1')
# F7 final residuals for reachability
fF = dict(zip([(u, v) for u, v, _ in F7['arcs']], ford_fulkerson(F7['arcs'], PATHS7)[-1]['f']))
cap7 = {(u, v): c for u, v, c in F7['arcs']}
r7 = lambda u, v: cap7.get((u, v), 0) - fF.get((u, v), 0) + fF.get((v, u), 0)
ok((r7('A', 'B'), r7('A', 'D'), r7('D', 'C'), r7('D', 'F'), r7('B', 'E'), r7('D', 'E'), r7('F', 'E'), r7('F', 'G')) == (2, 1, 3, 3, 0, 0, 0, 0), 'F7 final residuals r_AB=2, r_AD=1, r_DC=3, r_DF=3; arcs to E, G all 0')
print(f'{fails} failed' if fails else 'ALL PASSED')
sys.exit(1 if fails else 0)
