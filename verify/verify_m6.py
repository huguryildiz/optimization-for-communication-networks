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
R8 = [("A","B",3), ("A","C",2), ("A","D",5), ("B","D",2), ("B","F",13), ("C","D",2), ("C","E",5),
      ("D","E",4), ("D","F",6), ("D","G",3), ("E","G",6), ("F","G",2), ("F","H",3), ("G","H",6)]
R7 = [("A","B",4), ("A","C",2), ("B","C",1), ("B","D",5), ("C","D",8), ("C","E",10), ("D","E",2),
      ("D","F",6), ("E","F",3), ("E","G",5), ("F","G",1)]
T8 = [("A","B",4), ("A","C",7), ("B","C",3), ("B","D",6), ("C","E",5), ("D","E",2), ("D","F",8),
      ("E","F",4), ("E","G",9), ("F","G",3), ("F","H",7), ("G","H",2)]
F7 = [("A","B",5), ("A","C",4), ("A","D",8), ("B","D",1), ("B","E",3), ("E","B",2), ("D","C",3), ("C","F",5),
      ("D","E",4), ("D","F",6), ("E","F",1), ("F","E",1), ("E","G",10), ("F","G",6), ("G","F",1)]
F9 = [("A","B",6), ("A","C",7), ("B","D",4), ("B","E",5), ("C","E",3), ("C","F",4), ("D","G",3), ("E","G",5),
      ("E","H",4), ("F","H",3), ("G","T",4), ("H","T",5)]
K5G = ["AB", "AC", "AD", "BC", "CD", "CE", "DE"]                 # the graph of section 6.1
K5D = ["AB", "CB", "BD", "BE", "DA", "DE", "EC"]                 # the digraph of section 6.1
GRID = ["AB", "BC", "AD", "BE", "CF", "DE", "EF"]
PATHS = ["ADEG", "ABEG", "ACFG", "ADFG", "ADFEG"]
PATHS9 = ["ABDGT", "ABEGT", "ABEHT", "ACEHT", "ACFHT"]

def wmap(E):
    """Weight of each undirected edge, keyed by its two ends."""
    return {frozenset(e[:2]): e[2] for e in E}
w8, w7, wt = wmap(R8), wmap(R7), wmap(T8)
def length(w, route):
    """Total weight of a route written as a string of node names."""
    return sum(w[frozenset(p)] for p in zip(route, route[1:]))
def graph(E):
    """An undirected NetworkX graph of a weighted edge list."""
    G = nx.Graph(); G.add_weighted_edges_from(E); return G
G8 = graph(R8)
def says(sid, s):
    """Does the scene text contain s (TeX, spacing removed)?"""
    chk(f"{sid} states {s}", s.replace(' ', '') in TEXT[sid])

def run(arcs, paths):
    """Flows after augmenting along the given paths, by residual capacity:
    a forward arc with room first, else cancel flow on the reverse arc."""
    u = {(i, j): c for i, j, c in arcs}; f = {a: 0 for a in u}; out = []
    for p in paths:
        hops = []
        for a, b in zip(p, p[1:]):
            if (a, b) in u and u[(a, b)] - f[(a, b)] > 0:
                hops.append(((a, b), u[(a, b)] - f[(a, b)], 1))
            else:
                hops.append(((b, a), f[(b, a)], -1))
        d = min(r for _, r, _ in hops)
        for e, _, sg in hops: f[e] += sg * d
        out.append(([r for _, r, _ in hops], d))
    return f, out
cap = lambda arcs, X: sum(c for i, j, c in arcs if i in X and j not in X)
def residual_reach(arcs, f, s):
    """Nodes reachable from s along positive residual capacity."""
    R = nx.DiGraph()
    for i, j, c in arcs:
        if c - f[(i, j)] > 0: R.add_edge(i, j)
        if f[(i, j)] > 0: R.add_edge(j, i)
    return nx.descendants(R, s) | {s}

# 6.1 terms
links = lambda L: {frozenset(x) for x in L}
eq("m6-graph: links in the graph and in the digraph", (len(K5G), len(K5D)), (7, 7))
def kind(seq, dirs, und):
    """path, chain, cycle or not a cycle, read link by link."""
    st = list(zip(seq, seq[1:])); L = [frozenset(x) for x in st]
    if not all(l in und for l in L): return "not a chain"
    if seq[0] == seq[-1]: return "cycle" if len(set(L)) == len(L) else "not a cycle"
    return "path" if all(a + b in dirs for a, b in st) else "chain"
eq("m6-chain: A,B,D,E on the digraph", kind("ABDE", K5D, links(K5D)), "path")
eq("m6-chain: A,B,C,E on the digraph", kind("ABCE", K5D, links(K5D)), "chain")
eq("m6-chain: C,E,D on the digraph", kind("CED", K5D, links(K5D)), "chain")
eq("m6-cycle: A,B,C,E,D,A on the graph", kind("ABCEDA", K5G, links(K5G)), "cycle")
eq("m6-cycle: A,B,C,D,E,C,B,A on the graph", kind("ABCDECBA", K5G, links(K5G)), "not a cycle")
eq("m6-cycle: A,D,C,B,A on the graph", kind("ADCBA", K5G, links(K5G)), "cycle")
eq("m6-ex-terms: A,B,C,E,D,A on the digraph", kind("ABCEDA", K5D, links(K5D)), "cycle")
eq("m6-ex-terms: (A,B),(B,D),(B,E),(E,C) is a spanning tree",
   nx.is_tree(nx.Graph([tuple(x) for x in ["AB", "BD", "BE", "EC"]])), True)
Gg = nx.Graph([tuple(x) for x in GRID])
eq("m6-tree: the grid has 6 nodes and 7 edges", (Gg.number_of_nodes(), Gg.number_of_edges()), (6, 7))
for k, T in enumerate([["AB","BC","BE","DE","EF"], ["AB","BC","AD","CF","EF"]], 1):
    eq(f"m6-tree: spanning tree {k} of the grid", nx.is_tree(nx.Graph([tuple(x) for x in T])) and set(T) <= set(GRID), True)
eq("m6-tree: edges of a spanning tree on 6 nodes", 6 - 1, 5)
f3, _ = run(F7, PATHS[:3])
eq("m6-capacity: value after three paths", 4 + 3 + 4, sum(f3[a] for a in f3 if a[0] == "A"))
eq("m6-capacity: f(B,E), f(D,E), f(E,G) after path 3", (f3[("B","E")], f3[("D","E")], f3[("E","G")]), (3, 4, 7))
eq("m6-capacity: f(E,B), f(E,F), f(F,E) after path 3", (f3[("E","B")], f3[("E","F")], f3[("F","E")]), (0, 0, 0))
# 6.2 shortest route
eq("m6-sp: length of A,D,F,H", length(w8, "ADFH"), 14)
d8 = nx.single_source_dijkstra_path_length(G8, "A")
eq("m6-dijkstra: labels of B, C, D after step 1", (w8[frozenset("AB")], w8[frozenset("AC")], w8[frozenset("AD")]), (3, 2, 5))
eq("m6-dijk-run: D falls to min(5, 2+2)", min(5, 2 + 2), d8["D"])
eq("m6-dijk-run: E via C and G via D after step 4", (d8["C"] + 5, d8["D"] + 3, d8["D"] + 6), (7, 7, 10))
eq("m6-dijk-run: E via D is not better", d8["D"] + 4, 8)
eq("m6-dijk-route: route A-C-D-G-F-H", length(w8, "ACDGFH"), 12)
eq("m6-dijk-neg: A->C->B with C->B = -2", 3 + (-2), 1)
eq("m6-dijk-cost: doubling n multiplies n^2 by", (2 * 7) ** 2 // 7 ** 2, 4)
d7 = nx.single_source_dijkstra_path_length(graph(R7), "A")
eq("m6-ex-sp: labels of B and C after A", (w7[frozenset("AB")], w7[frozenset("AC")]), (4, 2))
eq("m6-ex-sp-b: route A-C-B-D-E-F-G", length(w7, "ACBDEFG"), 14)
eq("m6-ex-sp-b: through E, and the direct edge to B", (d7["E"] + 5, w7[frozenset("AB")], d7["B"]), (15, 4, 3))
eq("m6-ex-sp-b: first label of E, then through D", (d7["C"] + 10, d7["D"] + 2), (12, 10))
eq("m6-ex-sp-b: with {F,G} = 3, through E and through F", (d7["E"] + 5, d7["F"] + 3), (15, 16))
# 6.3 spanning tree
eq("m6-mst: edges of a spanning tree on 8 nodes", 8 - 1, 7)
eq("m6-prim: edges of E", sorted((w for e, w in w8.items() if "E" in e)), [4, 5, 6])
eq("m6-prim-run: edges leaving {A,B,C,D,E}", sorted(w for e, w in w8.items() if len(e & set("ABCDE")) == 1), [3, 6, 6, 13])
eq("m6-prim-run: total of the seven edges", 4 + 2 + 2 + 2 + 3 + 2 + 3, nx.minimum_spanning_tree(G8).size(weight="weight"))
eq("m6-kruskal: weight of {A,B}", w8[frozenset("AB")], 3)
eq("m6-mst-cut: edges between {A,B,C,D} and the rest", sorted(w for e, w in w8.items() if len(e & set("ABCD")) == 1), [3, 4, 5, 6, 13])
spt = nx.single_source_dijkstra(G8, "A")[1]                   # shortest-path tree from A
eq("m6-mst-sp: shortest-path tree weight", sum(w8[frozenset(p[-2:])] for v, p in spt.items() if v != "A"), 20)
eq("m6-mst-sp: route A to E inside the spanning tree", length(w8, "ACDE"), 8)
eq("m6-mst-sp: shortest route A to E", d8["E"], 7)
Gt = graph(T8)
eq("m6-ex-mst-b: Prim's tree from A", 4 + 3 + 5 + 2 + 4 + 3 + 2, nx.minimum_spanning_tree(Gt).size(weight="weight"))
eq("m6-ex-mst-b: Kruskal keeps the same edges", sorted("".join(sorted(e)) for e in nx.minimum_spanning_tree(Gt, algorithm="kruskal").edges()),
   sorted(["DE", "GH", "BC", "FG", "AB", "EF", "CE"]))
Gt2 = graph([(a, b, 3 if a + b == "DF" else w) for a, b, w in T8])
eq("m6-ex-mst-b: with {D,F} = 3", nx.minimum_spanning_tree(Gt2).size(weight="weight"), 23 - 4 + 3)

# the city map: nine sites, latitude and longitude in degrees, typed here
import math, re, os
GEO = {"Sincan": (39.9557, 32.5727), "Umitkoy": (39.8978, 32.6966), "Cayyolu": (39.8808, 32.7095),
       "Bilkent": (39.8675, 32.7426), "ODTU": (39.8882, 32.7842), "Golbasi": (39.7950, 32.8100),
       "Kizilay": (39.9208, 32.8540), "Kecioren": (39.9779, 32.8679), "Mamak": (39.9560, 32.9230)}
EARTH = 6371.0                                                # km, the sphere of the scene
def hav(a, b):
    """Great-circle length in km between two sites."""
    (p1, l1), (p2, l2) = [(math.radians(x), math.radians(y)) for x, y in (GEO[a], GEO[b])]
    h = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin((l2 - l1) / 2) ** 2
    return 2 * EARTH * math.asin(math.sqrt(h))
PAIRS = list(itertools.combinations(GEO, 2))
KM = {frozenset(p): round(hav(*p), 2) for p in PAIRS}           # the lengths as the page rounds them
DEG = {frozenset((a, b)): math.hypot(GEO[a][0] - GEO[b][0], GEO[a][1] - GEO[b][1]) for a, b in PAIRS}
def mst(w, drop=()):
    """Minimum spanning tree of the complete graph on the sites, by NetworkX."""
    G = nx.Graph(); G.add_weighted_edges_from((*sorted(e), x) for e, x in w.items() if e not in drop)
    return {frozenset(e) for e in nx.minimum_spanning_tree(G).edges()}
TK = mst(KM)
km = lambda E: round(sum(KM[e] for e in E), 2)
eq("m6-mst-map: pairs of nine sites", len(PAIRS), 36)
# the drawn data: the three edge lists of NET6.DATA.ANK, read from the laboratory file
SRC = open(SWAP.get('76_labs_m6.js', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'build', 'src', '76_labs_m6.js'))).read()
ANK = SRC[SRC.index('ANK: (function'):]
def jsedges(name):
    """An edge list of ANK as {pair: length}."""
    body = re.search(name + r':\[(\[.*?\])\]', ANK, re.S).group(1)
    return {frozenset((u, v)): float(w) for u, v, w in re.findall(r"\['(\w+)','(\w+)',([\d.]+)\]", body)}
JE, JR = jsedges('edges'), jsedges('road')
JA = re.search(r"alt:\['(\w+)','(\w+)',([\d.]+)\]", ANK).groups()
eq("m6-mst-map: drawn tree = minimum spanning tree in km", set(JE), TK)
eq("m6-mst-map: drawn lengths = haversine, R = 6371 km", JE, {e: KM[e] for e in TK})
gm = {'nodes': list(GEO), 'arcs': [(*sorted(e), KM[e]) for e in KM]}
eq("m6-mst-map: hand-written Kruskal gives the same tree", {frozenset(e[:2]) for e in graphcheck.kruskal(gm)}, TK)
# unique: every other pair is longer than each tree link on the chain it would close
Tg = nx.Graph(); Tg.add_edges_from(tuple(e) for e in TK)
gap = min(KM[e] - max(KM[frozenset(p)] for p in zip(c, c[1:])) for e in KM if e not in TK for c in [nx.shortest_path(Tg, *e)])
chk(f"m6-mst-map: the tree is the only minimum tree (margin {gap:.2f} km)", gap > 0)
eq("m6-mst-map: total length", km(TK), 50.61)
eq("m6-mst-map: total of unrounded lengths, to 0.01 km", round(sum(hav(*e) for e in TK), 2), 50.60)
B, O = frozenset(("Bilkent", "Golbasi")), frozenset(("ODTU", "Golbasi"))
eq("m6-mst-map: the dashed link", (frozenset(JA[:2]), float(JA[2])), (O, KM[O]))
eq("m6-mst-map: Bilkent-Golbasi and ODTU-Golbasi in km", (KM[B], KM[O]), (9.91, 10.59))
eq("m6-mst-map: Golbasi's two nearest sites", sorted((KM[frozenset(("Golbasi", x))], x) for x in GEO if x != "Golbasi")[:2],
   [(9.91, "Bilkent"), (10.59, "ODTU")])
eq("m6-mst-map: tree in degrees swaps only Bilkent-Golbasi for ODTU-Golbasi", (TK - mst(DEG), mst(DEG) - TK), ({B}, {O}))
eq("m6-mst-map: ODTU-Golbasi and Bilkent-Golbasi in degrees", (round(DEG[O], 4), round(DEG[B], 4)), (0.0967, 0.0990))
eq("m6-mst-map: km per degree of longitude and of latitude", (round(math.pi * EARTH / 180 * math.cos(math.radians(39.9))),
   round(math.pi * EARTH / 180)), (85, 111))
eq("m6-mst-map: without Bilkent-Golbasi", km(mst(KM, drop={B})), 51.29)
eq("m6-mst-map: stated swap", round(50.61 - 9.91 + 10.59, 2), 51.29)
# the road tree: its eight lengths are given data; its pairs and sums are checked
eq("m6-mst-road: road tree = straight-line tree with Golbasi moved to ODTU", set(JR), (TK - {B}) | {O})
eq("m6-mst-road: total road length", round(sum(JR.values()), 2), 69.87)
ratio = [JR[e] / hav(*e) for e in JR]
chk(f"m6-mst-road: every road longer than its straight line, {min(ratio):.3f} to {max(ratio):.3f}", 1.1 <= min(ratio) and max(ratio) <= 1.9)
eq("m6-mst-road: road total over straight-line total", round(69.87 / 50.61, 2), 1.38)
for u, v, w in re.findall(r"\['(\w+)','(\w+)',([\d.]+)\]", re.search(r'road:\[(\[.*?\])\]', ANK, re.S).group(1)):
    says('m6-mst-road', f"{u}–{v}${KM[frozenset((u, v))]:.2f}$${float(w):.2f}$")
# the drawn sites: the coordinates of the module and of the notes equal the ones typed here,
# and both draw them on one scale with longitude shrunk by cos 39.9 (north up, km-true)
NOTESRC = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'notes', 'src', 'c6.js')).read()
def geo(src, start):
    """The {site: (lat, lon)} dictionary that follows `start` in a source file."""
    body = src[src.index(start):]; body = body[:body.index('}')]
    return {n: (float(a), float(b)) for n, a, b in re.findall(r"(\w+):\[([\d.]+),([\d.]+)\]", body)}
eq("m6-mst-map: drawn coordinates (module) = typed coordinates", geo(ANK, 'const geo = {'), GEO)
eq("notes c6: drawn coordinates = typed coordinates", geo(NOTESRC, 'const GEO = {'), GEO)
chk("m6-mst-map: the module projects both axes on one km scale", "const k = Math.cos(39.9*Math.PI/180), s = 17*111.19" in ANK
    and "nodes[n] = [66 + s*k*(lo - 32.5727), 56 + s*(39.9779 - la)]" in ANK)
chk("notes c6: the same projection", "[66 + 17*111.19*Math.cos(39.9*Math.PI/180)*(lo - 32.5727), 56 + 17*111.19*(39.9779 - la)]" in NOTESRC)
# the answer marked correct on each prediction is the computed one
SCN = open(SWAP.get('87_scenes_m6.js', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'build', 'src', '87_scenes_m6.js'))).read()
def marked(key):
    """The choice an ask marks as its answer, as a number."""
    m = re.search(r"ask:\{key:'" + key + r"', choices:\[(.*?)\], answer:(\d)", SCN)
    return float(re.findall(r"\$([\d.]+)\$", m.group(1))[int(m.group(2))])
eq("m6-mst-map: marked answer = total without Bilkent-Golbasi", marked('m6-mst-map'), km(mst(KM, drop={B})))
eq("m6-mst-road: marked answer = road total over straight-line total", marked('m6-mst-road'), round(sum(JR.values()) / km(TK), 2))
# 6.4 maximum flow
eq("m6-maxflow: capacity out of A", 5 + 4 + 8, cap(F7, {"A"}))
f2, out = run(F7, PATHS)
eq("m6-ff-run: residuals and bottleneck of every path",
   out, [([8, 4, 10], 4), ([5, 3, 6], 3), ([4, 5, 6], 4), ([4, 6, 2], 2), ([2, 4, 1, 3], 1)])
eq("m6-residual: r(A,D) and r(D,A) at the end", (8 - f2[("A","D")], f2[("A","D")]), (1, 7))
eq("m6-ff-final: flow out of A", (f2[("A","B")], f2[("A","C")], f2[("A","D")]), (3, 4, 7))
eq("m6-ff-final: flow into G", (f2[("E","G")], f2[("F","G")]), (8, 6))
for v in "BCDEF":
    fin = sum(f2[(i, j)] for i, j, _ in F7 if j == v); fout = sum(f2[(i, j)] for i, j, _ in F7 if i == v)
    chk(f"m6-ff-final: conservation at {v} ({fin} = {fout})", fin == fout)
eq("m6-ff-final: value against network flow", sum(f2[a] for a in f2 if a[0] == "A"),
   nx.maximum_flow_value(nx.DiGraph([(i, j, {"capacity": c}) for i, j, c in F7]), "A", "G"))
# the unit network: residual of each end after each path, net flow on each link
U = ["AC", "AD", "CD", "CB", "DB"]
def unet(paths):
    """Net flow on each link, in its listed direction, after the given paths."""
    g = {l: 0 for l in U}
    for p in paths:
        for a, b in zip(p, p[1:]):
            if a + b in g: g[a + b] += 1
            else: g[b + a] -= 1
    return g
g1, g2 = unet(["ACDB"]), unet(["ACDB", "ADCB"])
eq("m6-ff-back: r(C,D), r(D,C) at start, after path 1, after path 2",
   [(1 - g["CD"], 1 + g["CD"]) for g in ({l: 0 for l in U}, g1, g2)], [(1, 1), (0, 2), (1, 1)])
eq("m6-ff-back: final flow on each link", g2, {"AC": 1, "AD": 1, "CD": 0, "CB": 1, "DB": 1})
UA = [(a, b, 1) for l in U for a, b in (l, l[::-1])]
eq("m6-ff-back: maximum flow with one unit each way", nx.maximum_flow_value(nx.DiGraph([(i, j, {"capacity": c}) for i, j, c in UA]), "A", "B"), 2)
UD = [(l[0], l[1], 1) for l in U]                                # every link one way only
fd = run(UD, ["ACDB"])[0]
RD = nx.DiGraph(); RD.add_nodes_from("ABCD"); RD.add_edges_from((i, j) for i, j, c in UD if c - fd[(i, j)] > 0)
eq("notes: one-way links, forward arcs only, after path 1: a path is left", nx.has_path(RD, "A", "B"), False)
f9, out9 = run(F9, PATHS9)
eq("m6-ex-flow: residuals and bottleneck of every path",
   out9, [([6, 4, 3, 4], 3), ([3, 5, 5, 1], 1), ([2, 4, 4, 5], 2), ([7, 3, 2, 3], 2), ([5, 4, 3, 1], 1)])
eq("m6-ex-flow-b: value out of A and into T", (f9[("A","B")] + f9[("A","C")], f9[("G","T")] + f9[("H","T")]), (9, 9))
for v in "BCDEFGH":
    fin = sum(f9[(i, j)] for i, j, _ in F9 if j == v); fout = sum(f9[(i, j)] for i, j, _ in F9 if i == v)
    chk(f"m6-ex-flow-b: conservation at {v} ({fin} = {fout})", fin == fout)
F9h = [(i, j, 5 if (i, j) == ("E","H") else c) for i, j, c in F9]
eq("m6-ex-flow-b: cut through (G,T),(H,T) with u(E,H) = 5", cap(F9h, set("ABCDEFGH")), 9)
F9t = [(i, j, 6 if (i, j) == ("H","T") else c) for i, j, c in F9]
eq("notes: max flow with u(H,T) = 6", nx.maximum_flow_value(nx.DiGraph([(i, j, {"capacity": c}) for i, j, c in F9t]), "A", "T"), 10)
eq("notes: residuals of A-C-F-H-T on the flow of 9, u(H,T) = 6",
   [7 - f9[("A","C")], 4 - f9[("C","F")], 3 - f9[("F","H")], 6 - f9[("H","T")]], [4, 3, 2, 1])
# 6.5 cuts
eq("m6-cut: the three cuts", [cap(F7, set(X)) for X in ("AB", "ABCD", "ABCDE")], [16, 18, 22])
eq("m6-cut: arcs leaving {A,B}", sorted((i + j, c) for i, j, c in F7 if i in "AB" and j not in "AB"),
   [("AC", 4), ("AD", 8), ("BD", 1), ("BE", 3)])
eq("m6-mincut: reachable set at the end", sorted(residual_reach(F7, f2, "A")), list("ABCDF"))
eq("m6-mincut: arcs leaving it", sorted((i + j, c) for i, j, c in F7 if i in "ABCDF" and j not in "ABCDF"),
   [("BE", 3), ("DE", 4), ("FE", 1), ("FG", 6)])
eq("m6-ex-cut: reachable set at the end", sorted(residual_reach(F9, f9, "A")), list("ABCDEFGH"))
eq("m6-ex-cut: r(A,C) at the end", 7 - f9[("A","C")], 4)
eq("m6-ex-cut: X = {A}", cap(F9, {"A"}), 13)
eq("m6-ex-cut: saturated arcs off the cut", sorted(i + j for i, j, c in F9 if f9[(i, j)] == c and j != "T"), ["AB", "DG", "EH"])
# 6.6 quick check
eq("m6-quick: edges of a tree on 10 nodes", 10 - 1, 9)
eq("m6-quick: bottleneck of residuals 5, 2, 7", min(5, 2, 7), 2)

# ---- every label of the two Dijkstra tables and the two path tables ---------
def dijkstra_steps(E, s):
    """Labels [d, p] after each step; the tentative node of least label, then
    of first name, is made permanent."""
    adj = {}
    for a, b, w in E:
        adj.setdefault(a, []).append((b, w)); adj.setdefault(b, []).append((a, w))
    d, p, perm, steps = {s: 0}, {s: None}, [], []
    while len(perm) < len(adj):
        cur = min((v for v in d if v not in perm), key=lambda v: (d[v], v))
        perm.append(cur)
        for v, w in adj[cur]:
            if v not in perm and d[cur] + w < d.get(v, float("inf")):
                d[v], p[v] = d[cur] + w, cur
        steps.append((cur, dict(d), dict(p)))
    return steps
lab = lambda d, p, v: f"{d[v]},{p[v]}" if p[v] else f"{d[v]}"
for sid, E in (("m6-dijk-run", R8), ("m6-ex-sp", R7)):
    st = dijkstra_steps(E, "A")
    for k, (cur, d, p) in enumerate(st, 1):
        says(sid, "\\boxed{" + lab(d, p, cur) + "}")              # the node made permanent at step k
        for v in d:
            if v not in [c for c, _, _ in st[:k]]:
                says(sid, "[" + lab(d, p, v) + "]")              # a tentative label after step k
for sid, rows in (("m6-ff-run", out), ("m6-ex-flow", out9)):
    for r, dl in rows:
        says(sid, ",".join(map(str, r)))

# ---- the notes of Chapter 6: each sum they state, tied to the data -----------
import os
NOTES = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'notes', 'src', 'c6.js')).read().replace(' ', '')
for frag, ok in [("2+1+5+2+3+1=14", length(w7, "ACBDEFG") == 14), ("9+3=12", d8["F"] + 3 == 12),
                 ("3+2+2+5+3+2+3=20", sum(w8[frozenset(p[-2:])] for v, p in spt.items() if v != "A") == 20), ("4+3+5+2+4+3+2=23", nx.minimum_spanning_tree(Gt).size(weight="weight") == 23),
                 ("23-4+3=22", nx.minimum_spanning_tree(Gt2).size(weight="weight") == 22),
                 ("3+4+7=14", f2[("A","B")] + f2[("A","C")] + f2[("A","D")] == 14), ("8+6=14", f2[("E","G")] + f2[("F","G")] == 14),
                 ("5+4+8=17", cap(F7, {"A"}) == 17), ("3+1+2+2+1=9", [x for _, x in out9] == [3, 1, 2, 2, 1]),
                 ("4+5=9", cap(F9, set("ABCDEFGH")) == 9), ("7+6=13", cap(F9, {"A"}) == 13), ("2+2+4=8", length(w8, "ACDE") == 8),
                 ("1-1+0=0", 1 - g1["CD"] == 0), ("1-0+1=2", 1 + g1["CD"] == 2),
                 ("10+5=15", d7["E"] + 5 == 15), ("13+3=16", d7["F"] + 3 == 16)]:
    chk(f"notes c6 state {frag}, true for the data", ok and frag in NOTES)
# the stepwise examples of the notes: Dijkstra labels, Prim totals, path values, conservation
inflow = lambda v: [f9[(i, j)] for i, j, _ in F9 if j == v and f9[(i, j)]]
outflow = lambda v: [f9[(i, j)] for i, j, _ in F9 if i == v and f9[(i, j)]]
PRIM = [4, 3, 5, 2, 4, 3, 2]
for frag, ok in [("d_B&=\\\\min\\\\{4,\\\\,2+1\\\\}=3", d7["B"] == 3), ("d_D=\\\\min\\\\{10,\\\\,3+5\\\\}=8", d7["D"] == 8),
                 ("d_E&=\\\\min\\\\{12,\\\\,8+2\\\\}=10", d7["E"] == 10), ("d_F&=\\\\min\\\\{14,\\\\,10+3\\\\}=13", d7["F"] == 13),
                 ("d_G=\\\\min\\\\{15,\\\\,13+1\\\\}=14", d7["G"] == 14), ("6+7=13", cap(F9, {"A"}) == 13),
                 ("B&:\\\\6=3+3", (inflow("B"), outflow("B")) == ([6], [3, 3])), ("C&:\\\\3=2+1", (inflow("C"), outflow("C")) == ([3], [2, 1])),
                 ("E&:\\\\3+2=1+4", (inflow("E"), outflow("E")) == ([3, 2], [1, 4])), ("G&:\\\\3+1=4", (inflow("G"), outflow("G")) == ([3, 1], [4])),
                 ("H&:\\\\4+1=5", (inflow("H"), outflow("H")) == ([4, 1], [5]))] + \
                [(f"Thetotalis${t}$", t == sum(PRIM[:k + 1])) for k, t in enumerate([4, 7, 12, 14, 18, 21, 23])] + \
                [(f"andthevalueis${v}$", v == sum(x for _, x in out9[:k + 1])) for k, v in enumerate([3, 4, 6, 8, 9])]:
    chk(f"notes c6 state {frag}, true for the data", ok and frag in NOTES)
# Prim in notes Example 6.2: each step lists exactly the edges leaving the tree and adds the cheapest
prim_rows = re.findall(r"\['Step(\d)','Theedgesleaving(.*?)'\]", NOTES[NOTES.index('Example6.2'):NOTES.index('Example6.3')])
tree, total, sim = {"A"}, 0, []
while len(tree) < 8:
    leave = {e: w for e, w in wt.items() if len(e & tree) == 1}
    best = min(leave, key=leave.get)
    tree |= best; total += leave[best]
    sim.append(({"".join(sorted(e)): w for e, w in leave.items()}, "".join(sorted(best)), total))
got = []
for _, body in prim_rows:
    listed = {a + b: int(w) for a, b, w in re.findall(r"\$([A-H])([A-H])\\\\,(\d+)\$", body.split('Add')[0])}
    add = "".join(sorted(re.search(r"Add\$\\\\\{([A-H]),([A-H])\\\\\}\$", body).groups()))
    t = int(re.search(r"Thetotalis\$(\d+)\$", body).group(1))
    got.append(({"".join(sorted(k)): v for k, v in listed.items()}, add, t))
eq("notes c6 Ex 6.2 · edges leaving the tree, edge added and total at each Prim step", got, sim)
# the city map in the notes: its drawn links and every number of its paragraphs
NE = {frozenset((u, v)): float(w) for u, v, w in re.findall(r"\['(\w+)','(\w+)',([\d.]+),-?\d+\]", NOTES[NOTES.index('constMAPE='):])}
eq("notes c6: drawn city tree = the minimum tree, with its lengths", NE, {e: KM[e] for e in TK})
for frag, ok in [("radius$6371$km", EARTH == 6371), ("all$36$pairs", len(PAIRS) == 36),
                 ("2.19+3.19+4.23+5.29\\\\\\\\&+6.46+6.97+9.91+12.37=50.61", km(TK) == 50.61),
                 ("about$85$km", round(math.pi * EARTH / 180 * math.cos(math.radians(39.9))) == 85),
                 ("about$111$km", round(math.pi * EARTH / 180) == 111),
                 ("$0.0967^\\\\circ$against$0.0990^\\\\circ$toBilkent", (round(DEG[O], 4), round(DEG[B], 4)) == (0.0967, 0.0990)),
                 ("$10.59>9.91$", (KM[O], KM[B]) == (10.59, 9.91)), ("is$51.29$kmlong", km(mst(DEG)) == 51.29),
                 ("$1.1$to$1.9$", 1.1 <= min(ratio) and max(ratio) <= 1.9), ("Itis$69.87$kmlong", round(sum(JR.values()), 2) == 69.87),
                 ("label:'10.59'", KM[O] == 10.59)]:
    chk(f"notes c6 state {frag}, true for the data", ok and frag in NOTES)

# ---- every number checked above, found on its own page ---------------------
for sid, texs in {
    'm6-tree': ['n-1=6-1=5', '$6$nodesand$7$edges', 'n\\ge2', 'n-1$nodes'], 'm6-capacity': ['value$11$', '3+4=7'], 'm6-sp': ['5+6+3=14'],
    'm6-dijkstra': ['[3,A]', '[2,A]', '[5,A]', '2<3<5'], 'm6-dijk-run': ['2+2)=4', '[7,C]', '[7,D]', '[10,D]'],
    'm6-dijk-route': ['2+2+3+2+3=12', '[12,F]', '[7,D]'],
    'm6-dijk-neg': ['3+(-2)=1'], 'm6-dijk-cost': ['2^2=4'], 'm6-ex-sp': ['haslabel$2$', 'has$4$'],
    'm6-ex-sp-b': ['2+1+5+2+3+1=14', 'd_E+5=10+5=15', '4>3=d_B', '8+2=10', 'd_F+3=13+3=16'],
    'm6-mst': ['8-1=7'], 'm6-prim': ['4<5<6'], 'm6-prim-run': ['4+2+2+2+3+2+3=18', 'weigh$3$,$6$,$6$and$13$'],
    'm6-mst-cut': ['3<4<5<6<13'], 'm6-mst-sp': ['3+2+2+5+3+2+3=20', '4+2+2+2+3+2+3=18', '2+2+4=8', 'length$7$'],
    'm6-ex-mst': ['4<7', '8-1=7'], 'm6-ex-mst-b': ['4+3+5+2+4+3+2=23', '23-4+3=22'],
    'm6-mst-map': ['2.19+3.19+4.23+5.29+6.46\\\\+6.97+9.91+12.37=50.61', 'all$36$pairs', 'about$85$km', 'about$111$km',
                   '$0.0967^\\circ<0.0990^\\circ$', '$10.59>9.91$', '50.61-9.91+10.59=51.29', '$51.29$'],
    'm6-mst-road': ['2.73+5.53+6.29+7.46+7.74\\\\+9.52+14.66+15.94=69.87', '$1.1$to$1.9$times', 'is$50.61$km',
                    'roadtree$69.87$km', '69.87/50.61\\approx1.38', '$1.38$', 'about$38$percent', 'GolbasitoODTU,nottoBilkent'],
    'm6-maxflow': ['5+4+8=17', 'f_{tj}', 'sourcerowequalsminusthesinkrow'], 'm6-ff': ['8,4,10', 'r_{DE}=4'], 'm6-ff-run': ['5,3,6', '\\min(5,3,6)=3'],
    'm6-residual': ['r_{AD}=8-7=1', 'r_{DA}=f_{AD}=7'], 'm6-ff-back': ['1+1=2', '2-1=1', '1-1=0'],
    'm6-ff-final': ['3+4+7=14', '5+4+8=17', 'D:7=4+3', 'E:3+4+1=8', 'F:4+3=6+1'],
    'm6-ex-flow': ['6,4,3,4'], 'm6-ex-flow-b': ['v=6+3=4+5=9', '6=3+3', '3=2+1', '3+2=1+4', '3+1=4', '4+1=5', '4+5=9'],
    'm6-cut': ['4+8+1+3=16'], 'm6-mincut': ['3+4+1+6=14'],
    'm6-ex-cut': ['room$4$', '4+5=9', '6+7=13'],
    'm6-quick': ['$10$nodes', '$9$edges', '$5$,$2$and$7$', '$15$']}.items():
    for t in texs:
        says(sid, t)

print(f"\n{len(P)} passed, {len(F)} failed")
sys.exit(1 if F else 0)
