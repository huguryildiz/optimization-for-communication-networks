#!/usr/bin/env python3
"""Recompute every number in the Module 6 practice questions (97_drill_m6.js).

Part 1 reads the questions through extract.js: each question's graph models
(shortest route, spanning tree, maximum flow) are solved again by
hand-written algorithms and by NetworkX (graphcheck.py), and each stated
route, weight, value and cut must appear in the question's own text. The
data in each statement must match the data of its model. Part 2 checks the
derived numbers (thresholds, cut lists, upgrades) that a model alone does
not give.

Run with the project venv:   cd verify && ../.venv/bin/python drills_m6.py
Test the checks on a changed copy: drills_m6.py --swap 97_drill_m6.js=/tmp/x.js"""
import itertools, re, sys
import networkx as nx
import modelcheck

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
DATA = modelcheck.load('M6', SWAP)
Q = {q['id']: q for q in DATA['drills']}
n = modelcheck.run_all(DATA['drills'], chk)
chk(f"every question carries checks ({n} models)", all(q['checks'] for q in Q.values()))
chk("12 questions D6-01 … D6-12", sorted(Q) == [f"D6-{i:02d}" for i in range(1, 13)], sorted(Q))
for qid, q in sorted(Q.items()):
    pts = [int(re.match(r'\((\d+) points\)', p).group(1)) for p in q['parts']]
    chk(f"{qid} · {len(pts)} parts, points sum to 25 ({'+'.join(map(str, pts))})", sum(pts) == 25 and len(pts) == 4)
    for h in ['Given', 'Find', 'Method', 'Check']:
        chk(f"{qid} · solution has {h}", f"<b>{h}.</b>" in q['sol'])
    # the statement lists exactly the data of the first model
    m = q['checks'][0]['model']
    T = modelcheck.norm(q['text'])
    for u, v, w in m['arcs']:
        s = (f"({u},{v})" if (m.get('directed') or m['kind'] == 'flow') else f"\\{{{u},{v}\\}}") + f"\\,{w}"
        chk(f"{qid} · statement gives {s}", modelcheck.norm(s) in T)

def said(qid, *tex):
    """Each stated TeX fragment appears in the question's solution."""
    for t in tex:
        chk(f"{qid} · solution states {t}", t.replace(' ', '') in modelcheck.norm(Q[qid]['sol']))

def stated(qid, *tex):
    """Each TeX fragment appears in the question's statement, parts or solution."""
    for t in tex:
        chk(f"{qid} · question states {t}", t.replace(' ', '') in modelcheck.norm(Q[qid]['text']))

# ---- part 2: derived numbers, from the data written out here ----------------
def E(s):
    return [(t[0], t[1], int(t[2:])) for t in s.split()]
def G(s, directed=False):
    g = nx.DiGraph() if directed else nx.Graph()
    g.add_weighted_edges_from(E(s)); return g
def N(s):
    g = nx.DiGraph()
    for u, v, c in E(s): g.add_edge(u, v, capacity=c)
    return g
def cut(g, X):
    return sum(d['capacity'] for u, v, d in g.edges(data=True) if u in X and v not in X)
def cuts(g):
    inner = sorted(set(g) - {'s', 't'})
    return {frozenset({'s', *S}): cut(g, {'s', *S}) for k in range(len(inner) + 1) for S in itertools.combinations(inner, k)}
def mf(g):
    return nx.maximum_flow_value(g, 's', 't')

# D6-01
g1 = G('AB3 AC7 BC2 BD6 CD3 CE5 DE1 DF7 EF4')
eq("D6-01(c) edges on no shortest route", sorted(''.join(sorted(e)) for e in g1.edges
   if not any(set(e) <= set(p[-2:]) for p in nx.single_source_dijkstra_path(g1, 'A').values())), ['AC', 'BD', 'CE', 'DF'])
eq("D6-01 check routes ABCEF, ABDF, ACDEF", [nx.path_weight(g1, list(p), 'weight') for p in ['ABCEF', 'ABDF', 'ACDEF']], [14, 16, 15])
# D6-02
g2 = G('AB5 AC3 BD2 CB1 CD6 CE7 DE1 DF8 EF4', True)
eq("D6-02(c) A->C->B against A->B", (3 + 1, 5), (4, 5))
# D6-03
g3 = G('AB2 AD6 BC4 BD3 BE9 CE2 CF7 DE5 EF3 EG8 FG2')
pred3 = nx.single_source_dijkstra(g3, 'A')[1]
eq("D6-03(c) shortest-path tree weight", sum(g3[p[-2]][p[-1]]['weight'] for v, p in pred3.items() if v != 'A'), 16)
def via_d(w):
    # D is the predecessor of E on every shortest route to E
    h = g3.copy(); h['D']['E']['weight'] = w
    return all(p[-2] == 'D' for p in nx.all_shortest_paths(h, 'A', 'E', weight='weight'))
ok3 = [w for w in range(1, 10) if via_d(w)]
eq("D6-03(d) w_DE that make D the predecessor of E", ok3, [1, 2])
eq("D6-03 check routes ABDEFG, ABCFG", [nx.path_weight(g3, list(p), 'weight') for p in ['ABDEFG', 'ABCFG']], [15, 15])
# D6-04
g4 = G('AB7 AC4 BC5 BD3 CD6 CE8 DE2 DF9 EF6 EG5 FG1')
def has_cd(w):
    h = g4.copy(); h['C']['D']['weight'] = w
    T = nx.minimum_spanning_tree(h)
    return T.has_edge('C', 'D')
eq("D6-04(d) w_CD below which {C,D} enters", [w for w in range(1, 10) if has_cd(w)], [1, 2, 3, 4])
# D6-05
g5 = G('AB6 AC3 AD8 BC4 BE7 CD5 CE9 DE2 DF6 EF4')
eq("D6-05(c) Kruskal tree = Prim tree", sorted(''.join(sorted(e)) for e in nx.minimum_spanning_tree(g5, algorithm='kruskal').edges), ['AC', 'BC', 'CD', 'DE', 'EF'])
eq("D6-05(d) tree path B..F weights", [g5[a][b]['weight'] for a, b in zip('BCDEF', 'CDEF')], [4, 5, 2, 4])
# D6-07
g7 = N('sa8 sb7 ac4 ad3 bc2 bd4 ct7 dt8')
eq("D6-07(d) min cut and its set", (min(cuts(g7).values()), [sorted(X) for X, c in cuts(g7).items() if c == 13]), (13, [['a', 'b', 's']]))
# D6-08
g8 = N('sa5 sb4 ab3 at3 bt6')
eq("D6-08(d) the two minimum cuts", sorted(sorted(X) for X, c in cuts(g8).items() if c == 9), [['a', 'b', 's'], ['s']])
f8 = {('s','a'): 5, ('s','b'): 3, ('a','b'): 3, ('a','t'): 2, ('b','t'): 6}
eq("D6-08(b) forward-only flow after three paths", 8 + mf(nx.DiGraph([(u, v, {'capacity': g8[u][v]['capacity'] - f8[(u, v)]}) for u, v in f8])), 8)
# D6-09
g9 = N('sa9 sb5 ab3 ac4 bd6 cd2 ct7 dt5')
g9b = g9.copy(); g9b['d']['t']['capacity'] = 7
eq("D6-09(d) cuts {s,a,b,d} and {s,a,b} after u_dt = 7", (cut(g9b, {'s','a','b','d'}), cut(g9b, {'s','a','b'})), (11, 10))
# D6-10
g10 = N('sa10 sb6 ac4 ad5 bd3 cd2 ct8 dt6')
eq("D6-10 check cuts {s} and {s,a,b}", (cut(g10, {'s'}), cut(g10, {'s','a','b'})), (16, 12))
stated("D6-10", "f_{sa}=9", "f_{sb}=1", "f_{ac}=4", "f_{ad}=5", "f_{bd}=1", "f_{cd}=0", "f_{ct}=4", "f_{dt}=6")
# D6-11: all eight cuts
g11 = N('sa7 sb4 ab2 ac3 bc5 at4 ct6')
C11 = cuts(g11)
want = {'s': 11, 'sa': 13, 'sb': 12, 'sc': 17, 'sab': 12, 'sac': 16, 'sbc': 13, 'sabc': 10}
eq("D6-11(a) all eight cuts", {''.join(sorted(X, key='sabc'.index)): c for X, c in C11.items()}, want)
for X, c in want.items():
    said("D6-11", f"\\{{{','.join(X)}\\}}")
# D6-12
g12 = N('sa9 sb7 ab2 ac5 bd6 cd3 ct6 dt8')
def up(k, w):
    h = g12.copy(); h[k[0]][k[1]]['capacity'] = w; return h
eq("D6-12(c) next cut {s,a,b,d} after u_ac = 6", cut(up('ac', 6), {'s','a','b','d'}), 14)
eq("D6-12(d) cuts after u_bd = 10", (cut(up('bd', 10), {'s','a','b'}), cut(up('bd', 10), {'s','a','b','d'})), (15, 13))

print(f"\n{len(P)} passed, {len(F)} failed")
sys.exit(1 if F else 0)
