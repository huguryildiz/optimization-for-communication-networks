#!/usr/bin/env python3
"""Recompute every number stated on the Module 6 slides (87_scenes_m6.js) and
the fixed cases of its laboratories (76_labs_m6.js).

Part 1 reads the scenes and laboratory cases through extract.js. Every graph
model (shortest route, spanning tree, maximum flow) is solved again by
hand-written algorithms and by NetworkX (graphcheck.py), compared with its
stated answer, and the stated numbers must appear in the scene text.
Part 2 checks the remaining slide numbers one by one.

Run with the project venv:   cd verify && ../.venv/bin/python verify_m6.py
Test the checks on a changed copy: verify_m6.py --swap 87_scenes_m6.js=/tmp/x.js"""
import itertools, sys
import networkx as nx
import modelcheck, graphcheck

P, F = [], []
def chk(name, ok, msg=''):
    """Record and print one PASS/FAIL line."""
    (P if ok else F).append(name)
    print(("PASS  " if ok else "FAIL  ") + name + ("" if ok else "\n      " + str(msg)))

def eq(name, got, want):
    """Exact comparison of a computed value with the stated one."""
    chk(f"{name} = {want}", got == want, f"got {got}")

# ---- part 1: the machine-readable models of the scenes and laboratories ----
SWAP = dict(a.split('=', 1) for a in sys.argv[sys.argv.index('--swap') + 1:sys.argv.index('--swap') + 2]) if '--swap' in sys.argv else {}
DATA = modelcheck.load('M6', SWAP)
TEXT = {s['id']: modelcheck.norm(s['text']) for s in DATA['scenes']}
n1 = modelcheck.run_all(DATA['scenes'], chk)
labs = [l for l in DATA['labs'] if l['lab'] in ('D6', 'P6', 'F6')]
n2 = modelcheck.run_all(labs, chk)
chk(f"scene models checked: {n1}, laboratory cases: {n2}", n1 >= 15 and n2 == 4)

# ---- part 2: the numbers each slide states on its own ----------------------
# the data, written out here from the statements, not read from the artifact
G7 = [("A","B",4), ("A","C",2), ("B","C",1), ("B","D",5), ("C","D",8),
      ("C","F",10), ("D","E",2), ("D","F",6), ("E","G",4), ("F","G",3)]
N6 = [("s","a",8), ("s","b",5), ("a","c",4), ("a","d",3),
      ("b","d",4), ("d","c",2), ("c","t",5), ("d","t",8)]
X4 = [("s","a",6), ("s","b",8), ("a","b",3), ("a","c",5),
      ("b","c",3), ("b","t",4), ("c","t",9)]
W6 = [("A","B",3), ("A","C",6), ("B","C",2), ("B","D",7), ("C","D",3),
      ("C","E",8), ("D","E",4), ("D","F",5), ("E","F",3)]
PATHS = ["sadct", "sact", "sbdt", "sacdt", "sadt"]
w7 = {frozenset(e[:2]): e[2] for e in G7}
G = nx.Graph(); G.add_weighted_edges_from(G7)
def length(route):
    """Total weight of a route written as a string of node names."""
    return sum(w7[frozenset(p)] for p in zip(route, route[1:]))
def says(sid, s):
    """Does the scene text contain s (TeX, spacing removed)?"""
    chk(f"{sid} states {s}", s.replace(' ', '') in TEXT[sid])

def run(arcs, paths):
    """Flows after augmenting along the given paths, by residual capacity."""
    u = {(i, j): c for i, j, c in arcs}; f = {a: 0 for a in u}; out = []
    for p in paths:
        hops = []
        for a, b in zip(p, p[1:]):
            hops.append(((a, b), u[(a, b)] - f[(a, b)], 1) if (a, b) in u else ((b, a), f[(b, a)], -1))
        d = min(r for _, r, _ in hops)
        for e, _, sg in hops: f[e] += sg * d
        out.append(([r for _, r, _ in hops], d))
    return f, out

# 6.1 terms
eq("m6-tree: edges of a spanning tree on 7 nodes", 7 - 1, 6)
f3, _ = run(N6, PATHS[:3])
eq("m6-capacity: f(a,d), f(b,d), f(d,c) after path 3", (f3[("a","d")], f3[("b","d")], f3[("d","c")]), (2, 4, 2))
eq("m6-capacity: f(d,t) by conservation at d", f3[("a","d")] + f3[("b","d")] - f3[("d","c")], 4)
eq("m6-capacity: f(d,t) in the run", f3[("d","t")], 4)
# 6.2 shortest route
eq("m6-sp: length of A,B,D,E,G", length("ABDEG"), 15)
eq("m6-dijk-neg: A->C->B with C->B = -2", 3 + (-2), 1)
eq("m6-dijk-cost: doubling n multiplies n^2 by", (2 * 7) ** 2 // 7 ** 2, 4)
d6 = nx.single_source_dijkstra_path_length(nx.DiGraph([(u, v, {"weight": w}) for u, v, w in W6]), "A")
eq("m6-ex-sp: d_B and the direct arc A->C", (d6["B"], 6), (3, 6))
eq("m6-ex-sp-b: through E with D->F = 9", (d6["E"] + 3, d6["D"] + 9), (15, 17))
# 6.3 spanning tree
eq("m6-prim-run: edges leaving {A,B,C,D}", sorted(w for e, w in w7.items() if len(e & set("ABCD")) == 1), [2, 6, 10])
eq("m6-mst-cut: edges between {A,B,C} and the rest", sorted(w for e, w in w7.items() if len(e & set("ABC")) == 1), [5, 8, 10])
spt = nx.single_source_dijkstra(G, "A")[1]                   # shortest-path tree from A
eq("m6-mst-sp: shortest-path tree weight", sum(w7[frozenset(p[-2:])] for v, p in spt.items() if v != "A"), 24)
eq("m6-mst-sp: route A to F inside the spanning tree", length("ACBDEGF"), 17)
eq("m6-mst-sp: shortest route A to F", nx.dijkstra_path_length(G, "A", "F"), 12)
# 6.4 maximum flow
eq("m6-maxflow: capacity out of s", 8 + 5, 13)
f2, out = run(N6, PATHS)
eq("m6-ff-run: residuals and bottleneck of every path",
   out, [([8, 3, 2, 5], 2), ([6, 4, 3], 3), ([5, 4, 8], 4), ([3, 1, 2, 4], 1), ([2, 1, 3], 1)])
fr, _ = run(N6, PATHS[:2])
eq("m6-residual: r(a,c) and r(c,a) after path 2", (4 - fr[("a","c")], fr[("a","c")]), (1, 3))
eq("m6-ff-back: f(d,c) before and after path 4", (run(N6, PATHS[:3])[0][("d","c")], run(N6, PATHS[:4])[0][("d","c")]), (2, 1))
eq("m6-ff-final: flow out of s", (f2[("s","a")], f2[("s","b")]), (7, 4))
for v in "abcd":
    fin = sum(f2[(i, j)] for i, j, _ in N6 if j == v); fout = sum(f2[(i, j)] for i, j, _ in N6 if i == v)
    chk(f"m6-ff-final: conservation at {v} ({fin} = {fout})", fin == fout)
# forward arcs only, after paths 1 to 3: the extra flow on u - f, no backward arcs
R = nx.DiGraph([(i, j, {"capacity": c - f3[(i, j)]}) for i, j, c in N6])
eq("m6-ff-back: forward-only value after paths 1-3", 9 + nx.maximum_flow_value(R, "s", "t"), 10)
says("m6-ff-back", "reach$10$")
# 6.5 cuts
cap = lambda arcs, X: sum(c for i, j, c in arcs if i in X and j not in X)
eq("m6-cut: u({s,a}) on the running network", cap(N6, {"s", "a"}), 12)
X4b = [(i, j, 6 if (i, j) == ("b", "t") else c) for i, j, c in X4]
eq("m6-ex-flow-b: u({s,a,b}) with u(b,t) = 6", cap(X4b, {"s", "a", "b"}), 14)
eq("m6-ex-flow-b: capacity out of s", cap(X4b, {"s"}), 14)
fx, _ = run(X4, ["sbt", "sact", "sbct"])
eq("m6-ex-cut: r(s,a), r(s,b), r(a,b) at the end", (6 - fx[("s","a")], 8 - fx[("s","b")], 3 - fx[("a","b")]), (1, 1, 3))
# 6.6 quick check
eq("m6-quick: edges of a tree on 10 nodes", 10 - 1, 9)
eq("m6-quick: bottleneck of residuals 5, 2, 7", min(5, 2, 7), 2)

# ---- every number checked above, found on its own page ---------------------
for sid, texs in {
    'm6-tree': ['n-1=7-1=6'], 'm6-capacity': ['2+4=6', '6-2=4'], 'm6-sp': ['4+5+2+4=15'],
    'm6-dijk-neg': ['3+(-2)=1'], 'm6-dijk-cost': ['2^2=4'], 'm6-ex-sp': ['haslabel$3$', 'has$6$'],
    'm6-ex-sp-b': ['d_E+3=12+3=15', 'd_D+9=8+9=17'], 'm6-prim-run': ['weigh$10$,$2$and$6$'],
    'm6-mst-cut': ['5<8<10'], 'm6-mst-sp': ['2+1+5+2+10+4=24', '2+1+5+2+4+3=17', 'length$12$'],
    'm6-maxflow': ['8+5=13'], 'm6-ff-run': ['8,3,2,5', '6,4,3', '5,4,8', '3,1,2,4', '2,1,3'],
    'm6-residual': ['r_{ac}=4-3=1', 'r_{ca}=f_{ac}=3'], 'm6-ff-back': ['from$2$to$1$'],
    'm6-ff-final': ['7+4=11', 'a:7=4+3', 'c:4+1=5', 'd:3+4=1+6'], 'm6-cut': ['5+4+3=12'],
    'm6-ex-flow-b': ['5+3+6=14', '6+8=14'], 'm6-ex-cut': ['r_{sa}=1', 'r_{sb}=1', 'r_{ab}=3'],
    'm6-quick': ['$10$nodes', '$9$edges', '$5$,$2$and$7$', '$15$']}.items():
    for t in texs:
        says(sid, t)

print(f"\n{len(P)} passed, {len(F)} failed")
sys.exit(1 if F else 0)
