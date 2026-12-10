/* ==========================================================================
   Code for Module 6: Python programs on graphs and networks.
   One entry a program, keyed by a short name. A program builds the
   section's graph, runs the section's algorithm by hand, in NetworkX, or as
   a PuLP model solved with HiGHS (pulp.HiGHS(msg=False, threads=1)), and
   prints the number the section computes.
   `title`, `what` and `try` are student text and go through md(); the code
   is plain text. Each teaching section closes with a code page
   (`CODE_BANKS_M6`) that pages through its programs.
   verify/code_check.py runs every entry and compares what it prints with `out`.
   ========================================================================== */
const CODE_BANKS_M6 = {
  'm6-code-terms': ['terms-build', 'terms-path', 'terms-tree', 'terms-flow'],
  'm6-code-sp': ['sp-dijkstra', 'sp-nx', 'sp-lp', 'sp-neg'],
  'm6-code-mst': ['mst-kruskal', 'mst-prim', 'mst-nx', 'mst-lp'],
  'm6-code-flow': ['flow-ff', 'flow-lp', 'flow-nx'],
  'm6-code-cut': ['cut-reach', 'cut-enum', 'cut-lp']
};

const CODE_M6 = {

/* ------------------------------------------------------------ m6-code-terms ---- */
'terms-build': {
  title:'Nodes, edges and degrees',
  what:'Builds the running graph in NetworkX and prints its size, the degree of every node and the degree sum.',
  try:'Add an edge $\\{A,G\\}$. Predict the new degree sum before you run it.',
  out:"nodes: 7  edges: 10\ndegrees: A2 B3 C4 D4 E2 F3 G2\nsum of degrees: 20 = 2 x 10\nconnected: True",
  py:`import networkx as nx

# the running graph: undirected edges with weights
G = nx.Graph()
G.add_weighted_edges_from([("A","B",4), ("A","C",2), ("B","C",1), ("B","D",5),
    ("C","D",8), ("C","F",10), ("D","E",2), ("D","F",6), ("E","G",4), ("F","G",3)])

# count nodes and edges
print("nodes:", G.number_of_nodes(), " edges:", G.number_of_edges())

# the degree of a node is the number of edges that touch it
deg = dict(G.degree())
print("degrees:", " ".join(f"{v}{deg[v]}" for v in sorted(deg)))

# each edge adds 1 to two degrees
print("sum of degrees:", sum(deg.values()), "= 2 x", G.number_of_edges())
print("connected:", nx.is_connected(G))`},

'terms-path': {
  title:'Chain, path or cycle',
  what:'Tests a sequence of nodes in the running digraph: is every step a link, and does it follow each arc forwards?',
  try:'Test $A\\to C\\to D\\to F\\to G$. Predict the answer first.',
  out:"A -> B -> D -> E -> G : path\nA -> C -> B -> D : chain\nA -> B -> C -> A : cycle\nA -> D -> E -> G : not a chain",
  py:`import networkx as nx

# the running graph with every link directed as listed
G = nx.DiGraph([("A","B"), ("A","C"), ("B","C"), ("B","D"), ("C","D"),
    ("C","F"), ("D","E"), ("D","F"), ("E","G"), ("F","G")])

def kind(seq):
    steps = list(zip(seq, seq[1:]))
    # a chain needs a link at every step, in either direction
    if not all(G.has_edge(u, v) or G.has_edge(v, u) for u, v in steps):
        return "not a chain"
    links = [frozenset(st) for st in steps]
    if seq[0] == seq[-1] and len(set(links)) == len(links):
        return "cycle"            # back to the start, no link used twice
    if all(G.has_edge(u, v) for u, v in steps):
        return "path"             # every arc followed forwards
    return "chain"                # some arc crossed against its direction

for s in ["ABDEG", "ACBD", "ABCA", "ADEG"]:
    print(" -> ".join(s), ":", kind(s))`},

'terms-tree': {
  title:'Testing for a spanning tree',
  what:'Tests three edge sets on seven nodes: connected, free of cycles, and a spanning tree.',
  try:'Add the edge $\\{D,F\\}$ to $T_3$. Predict whether it becomes a spanning tree.',
  out:"T1 edges: 6  connected: True  cycle-free: True  spanning tree: True\nT2 edges: 6  connected: False  cycle-free: False  spanning tree: False\nT3 edges: 5  connected: False  cycle-free: True  spanning tree: False",
  py:`import networkx as nx

nodes = "ABCDEFG"
# three candidate edge sets on the same seven nodes
sets = {"T1": ["AC", "BC", "BD", "DE", "EG", "FG"],
        "T2": ["AB", "AC", "BC", "DE", "EG", "FG"],
        "T3": ["AC", "BC", "BD", "DE", "EG"]}

for name, edges in sets.items():
    T = nx.Graph()
    T.add_nodes_from(nodes)
    T.add_edges_from(edges)
    # a spanning tree: connected, no cycle, n - 1 edges
    print(name, "edges:", T.number_of_edges(),
          " connected:", nx.is_connected(T),
          " cycle-free:", nx.is_forest(T),
          " spanning tree:", nx.is_tree(T))`},

'terms-flow': {
  title:'Checking a flow',
  what:'Checks capacity on every arc and conservation at every inner node, then prints the flow value.',
  try:'Raise $f_{dc}$ from $1$ to $2$. Predict which nodes fail conservation.',
  out:"within capacity: True\nnode a: in 7, out 7\nnode b: in 4, out 4\nnode c: in 5, out 5\nnode d: in 7, out 7\nvalue: 11",
  py:`import networkx as nx

# the running network: arc (i, j) with capacity u
N = nx.DiGraph()
for i, j, u in [("s","a",8), ("s","b",5), ("a","c",4), ("a","d",3),
                ("b","d",4), ("d","c",2), ("c","t",5), ("d","t",8)]:
    N.add_edge(i, j, u=u)

# a flow that the max-flow run will reach
f = {("s","a"):7, ("s","b"):4, ("a","c"):4, ("a","d"):3,
     ("b","d"):4, ("d","c"):1, ("c","t"):5, ("d","t"):6}

# capacity: 0 <= f <= u on every arc
print("within capacity:", all(0 <= f[e] <= N.edges[e]["u"] for e in N.edges))
# conservation: inflow = outflow at every node except s and t
for v in "abcd":
    fin = sum(f[(i, v)] for i in N.predecessors(v))
    fout = sum(f[(v, j)] for j in N.successors(v))
    print(f"node {v}: in {fin}, out {fout}")
print("value:", sum(f[("s", j)] for j in N.successors("s")))`},

/* ------------------------------------------------------------ m6-code-sp ---- */
'sp-dijkstra': {
  title:'Dijkstra by hand',
  what:'Runs Dijkstra from $A$ with a heap, then follows the predecessors back from $G$.',
  try:'Change the weight of $\\{B,C\\}$ from $1$ to $3$. Predict the new route to $G$ and its length.',
  out:"order: ACBDEFG\nlabels: A0 B3 C2 D8 E10 F12 G14\nroute: A-C-B-D-E-G  length: 14",
  py:`import heapq

# undirected edges with non-negative weights
E = [("A","B",4), ("A","C",2), ("B","C",1), ("B","D",5), ("C","D",8),
     ("C","F",10), ("D","E",2), ("D","F",6), ("E","G",4), ("F","G",3)]
adj = {}
for u, v, w in E:
    adj.setdefault(u, []).append((v, w)); adj.setdefault(v, []).append((u, w))

d, pred, done, order = {"A": 0}, {}, set(), []
heap = [(0, "A")]
while heap:
    du, u = heapq.heappop(heap)       # smallest label, ties by name
    if u in done: continue
    done.add(u); order.append(u)      # u becomes permanent
    for v, w in adj[u]:
        if v not in done and du + w < d.get(v, float("inf")):
            d[v], pred[v] = du + w, u     # a shorter label for v
            heapq.heappush(heap, (d[v], v))

path, v = ["G"], "G"
while v != "A": v = pred[v]; path.append(v)
print("order:", "".join(order))
print("labels:", " ".join(f"{v}{d[v]}" for v in sorted(d)))
print("route:", "-".join(reversed(path)), " length:", d["G"])`},

'sp-nx': {
  title:'Dijkstra in NetworkX',
  what:'Finds the shortest route in a directed network, then again with a heavier arc $D\\to F$.',
  try:'Set $D\\to F$ to $7$. Predict whether the route changes.',
  out:"labels: A0 B3 C5 D8 E12 F13\nroute: A-B-C-D-F  length: 13\nwith D->F = 9: A-B-C-D-E-F  length: 15",
  py:`import networkx as nx

# a directed network: each arc has a non-negative weight
W = nx.DiGraph()
W.add_weighted_edges_from([("A","B",3), ("A","C",6), ("B","C",2), ("B","D",7),
    ("C","D",3), ("C","E",8), ("D","E",4), ("D","F",5), ("E","F",3)])

d = nx.single_source_dijkstra_path_length(W, "A")
print("labels:", " ".join(f"{v}{d[v]}" for v in sorted(d)))
print("route:", "-".join(nx.dijkstra_path(W, "A", "F")),
      " length:", nx.dijkstra_path_length(W, "A", "F"))

# a heavier arc D -> F changes the answer
W["D"]["F"]["weight"] = 9
print("with D->F = 9:", "-".join(nx.dijkstra_path(W, "A", "F")),
      " length:", nx.dijkstra_path_length(W, "A", "F"))`},

'sp-lp': {
  title:'The shortest route as a linear program',
  what:'Sends one unit from $A$ to $G$ at least cost. The arcs that carry the unit form the shortest route.',
  try:'Remove the edge $\\{D,E\\}$. Predict the new length.',
  out:"status: Optimal\narcs used: AC BD CB DE EG\nlength: 14",
  py:`import pulp

E = [("A","B",4), ("A","C",2), ("B","C",1), ("B","D",5), ("C","D",8),
     ("C","F",10), ("D","E",2), ("D","F",6), ("E","G",4), ("F","G",3)]
arcs = {(u, v): w for u, v, w in E} | {(v, u): w for u, v, w in E}
nodes = sorted({u for u, v in arcs})

# send one unit from A to G at least cost
prob = pulp.LpProblem("shortest_route", pulp.LpMinimize)
x = {a: pulp.LpVariable(f"x_{a[0]}{a[1]}", lowBound=0) for a in arcs}
prob += pulp.lpSum(arcs[a] * x[a] for a in arcs)
for v in nodes:
    out = pulp.lpSum(x[a] for a in arcs if a[0] == v)
    inn = pulp.lpSum(x[a] for a in arcs if a[1] == v)
    prob += out - inn == (1 if v == "A" else -1 if v == "G" else 0)

prob.solve(pulp.HiGHS(msg=False, threads=1))
print("status:", pulp.LpStatus[prob.status])
print("arcs used:", " ".join(f"{i}{j}" for (i, j) in sorted(arcs) if x[(i, j)].value() > 0.5))
print("length:", round(pulp.value(prob.objective)))`},

'sp-neg': {
  title:'A negative weight',
  what:'Runs Dijkstra on a network with one negative arc and compares it with Bellman–Ford.',
  try:'Change $C\\to B$ to $+2$. Predict whether the two methods then agree.',
  out:"Dijkstra label of B: 2\ntrue distance to B: 1  via A-C-B",
  py:`import networkx as nx

# one negative arc: C -> B costs -2
N = nx.DiGraph()
N.add_weighted_edges_from([("A","B",2), ("A","C",3), ("C","B",-2)])

# Dijkstra, by hand: make the smallest label permanent, never revisit it
d, done = {"A": 0, "B": 2, "C": 3}, set()
for _ in range(3):
    u = min((v for v in d if v not in done), key=lambda v: (d[v], v))
    done.add(u)
    for v in N.successors(u):
        if v not in done:
            d[v] = min(d[v], d[u] + N[u][v]["weight"])
print("Dijkstra label of B:", d["B"])

# Bellman-Ford allows negative weights
bf = nx.single_source_bellman_ford_path_length(N, "A")
print("true distance to B:", bf["B"], " via", "-".join(nx.bellman_ford_path(N, "A", "B")))`},

/* ------------------------------------------------------------ m6-code-mst ---- */
'mst-kruskal': {
  title:'Kruskal by hand',
  what:'Takes the edges cheapest first and keeps an edge only when it joins two components.',
  try:'Lower $\\{C,F\\}$ from $10$ to $2$. Predict which edge it replaces.',
  out:"add  BC (1)\nadd  AC (2)\nadd  DE (2)\nadd  FG (3)\nskip AB (4): it would close a cycle\nadd  EG (4)\nadd  BD (5)\nskip DF (6): it would close a cycle\nskip CD (8): it would close a cycle\nskip CF (10): it would close a cycle\ntree weight: 17  edges: 6",
  py:`E = [("A","B",4), ("A","C",2), ("B","C",1), ("B","D",5), ("C","D",8),
     ("C","F",10), ("D","E",2), ("D","F",6), ("E","G",4), ("F","G",3)]

# union-find: each node starts in its own component
comp = {v: v for v in "ABCDEFG"}
def find(v):
    while comp[v] != v: v = comp[v]
    return v

tree = []
for u, v, w in sorted(E, key=lambda e: (e[2], e[0] + e[1])):
    ru, rv = find(u), find(v)
    if ru == rv:
        print(f"skip {u}{v} ({w}): it would close a cycle")
        continue
    comp[ru] = rv                     # join the two components
    tree.append((u, v, w))
    print(f"add  {u}{v} ({w})")
print("tree weight:", sum(w for _, _, w in tree), " edges:", len(tree))`},

'mst-prim': {
  title:'Prim by hand',
  what:'Grows one tree from $A$, adding the cheapest edge that leaves it.',
  try:'Start the tree at $G$ instead. Predict the tree weight.',
  out:"add AC (2)  tree: AC\nadd BC (1)  tree: ABC\nadd BD (5)  tree: ABCD\nadd DE (2)  tree: ABCDE\nadd EG (4)  tree: ABCDEG\nadd FG (3)  tree: ABCDEFG\ntree weight: 17",
  py:`E = [("A","B",4), ("A","C",2), ("B","C",1), ("B","D",5), ("C","D",8),
     ("C","F",10), ("D","E",2), ("D","F",6), ("E","G",4), ("F","G",3)]
w = {frozenset((u, v)): c for u, v, c in E}

tree, inside = [], {"A"}             # grow the tree from A
while len(inside) < 7:
    # every edge with one end inside the tree and one outside
    cand = [(c, "".join(sorted(e))) for e, c in w.items() if len(e & inside) == 1]
    c, name = min(cand)               # cheapest, ties by name
    tree.append((name, c))
    inside |= set(name)
    print(f"add {name} ({c})  tree: {''.join(sorted(inside))}")
print("tree weight:", sum(c for _, c in tree))`},

'mst-nx': {
  title:'Minimum spanning tree in NetworkX',
  what:'Runs Prim and Kruskal in NetworkX, then raises the weight of $\\{B,D\\}$ to $9$.',
  try:'Set $\\{B,D\\}$ to $8$. Predict the tree weight.',
  out:"prim     AC BC BD DE EG FG  weight: 17\nkruskal  AC BC BD DE EG FG  weight: 17\nB-D = 9:  AC BC CD DE EG FG  weight: 20",
  py:`import networkx as nx

G = nx.Graph()
G.add_weighted_edges_from([("A","B",4), ("A","C",2), ("B","C",1), ("B","D",5),
    ("C","D",8), ("C","F",10), ("D","E",2), ("D","F",6), ("E","G",4), ("F","G",3)])

for alg in ["prim", "kruskal"]:
    T = nx.minimum_spanning_tree(G, algorithm=alg)
    edges = sorted("".join(sorted(e)) for e in T.edges)
    print(f"{alg:8s}", " ".join(edges), " weight:", int(T.size(weight="weight")))

# raising a tree edge above the cheapest swap changes the tree
G["B"]["D"]["weight"] = 9
T = nx.minimum_spanning_tree(G)
print("B-D = 9: ", " ".join(sorted("".join(sorted(e)) for e in T.edges)),
      " weight:", int(T.size(weight="weight")))`},

'mst-lp': {
  title:'The spanning tree as an integer program',
  what:'Chooses $n-1$ edges so that every cut around $A$ is crossed. HiGHS returns the minimum spanning tree.',
  try:'Delete the line with $n-1$ edges. Predict whether the answer changes.',
  out:"status: Optimal\ntree: AC BC BD DE EG FG\nweight: 17",
  py:`import itertools, pulp

E = [("A","B",4), ("A","C",2), ("B","C",1), ("B","D",5), ("C","D",8),
     ("C","F",10), ("D","E",2), ("D","F",6), ("E","G",4), ("F","G",3)]
V = "ABCDEFG"

prob = pulp.LpProblem("mst", pulp.LpMinimize)
y = {(u, v): pulp.LpVariable(f"y_{u}{v}", cat="Binary") for u, v, _ in E}
prob += pulp.lpSum(w * y[(u, v)] for u, v, w in E)
prob += pulp.lpSum(y.values()) == len(V) - 1        # n - 1 edges
# every cut between S and the rest carries at least one tree edge
for k in range(1, len(V)):
    for S in itertools.combinations(V, k):
        if "A" in S:
            prob += pulp.lpSum(y[e] for e in y if (e[0] in S) != (e[1] in S)) >= 1

prob.solve(pulp.HiGHS(msg=False, threads=1))
print("status:", pulp.LpStatus[prob.status])
print("tree:", " ".join(u + v for (u, v) in y if y[(u, v)].value() > 0.5))
print("weight:", round(pulp.value(prob.objective)))`},

/* ------------------------------------------------------------ m6-code-flow ---- */
'flow-ff': {
  title:'Augmenting paths by hand',
  what:'Ford–Fulkerson with the path of fewest arcs, on residual capacities, printing each path and its bottleneck.',
  try:'Raise $u_{ad}$ from $3$ to $5$. Predict the new maximum flow.',
  out:"sact  delta 4  value 4\nsadt  delta 3  value 7\nsbdt  delta 4  value 11",
  py:`from collections import deque

u = {("s","a"):8, ("s","b"):5, ("a","c"):4, ("a","d"):3,
     ("b","d"):4, ("d","c"):2, ("c","t"):5, ("d","t"):8}
r = dict(u) | {(j, i): 0 for (i, j) in u}       # residual capacities

def bfs():
    # fewest arcs from s to t on arcs with r > 0, neighbours by name
    pred, q = {"s": None}, deque(["s"])
    while q:
        i = q.popleft()
        for (a, j) in sorted(r):
            if a == i and r[(a, j)] > 0 and j not in pred:
                pred[j] = i; q.append(j)
    return pred

value = 0
while "t" in (pred := bfs()):
    path, j = ["t"], "t"
    while pred[j]: j = pred[j]; path.append(j)
    hops = list(zip(path[::-1], path[::-1][1:]))
    delta = min(r[h] for h in hops)               # the bottleneck
    for i, j in hops: r[(i, j)] -= delta; r[(j, i)] += delta
    value += delta
    print("".join(path[::-1]), " delta", delta, " value", value)`},

'flow-lp': {
  title:'Maximum flow as a linear program',
  what:'States capacity bounds and conservation in PuLP and maximizes the flow out of $s$.',
  try:'Raise $u_{ct}$ from $5$ to $9$. Predict whether the value changes.',
  out:"status: Optimal\nmax flow: 11\nf(s,a) = 7  f(s,b) = 4",
  py:`import pulp

u = {("s","a"):8, ("s","b"):5, ("a","c"):4, ("a","d"):3,
     ("b","d"):4, ("d","c"):2, ("c","t"):5, ("d","t"):8}

prob = pulp.LpProblem("max_flow", pulp.LpMaximize)
f = {a: pulp.LpVariable(f"f_{a[0]}{a[1]}", lowBound=0, upBound=u[a]) for a in u}
# the value: everything that leaves s
prob += f[("s","a")] + f[("s","b")]
# conservation at every node except s and t
for v in "abcd":
    prob += (pulp.lpSum(f[a] for a in u if a[1] == v)
             == pulp.lpSum(f[a] for a in u if a[0] == v)), f"node_{v}"

prob.solve(pulp.HiGHS(msg=False, threads=1))
print("status:", pulp.LpStatus[prob.status])
print("max flow:", round(pulp.value(prob.objective)))
print("f(s,a) =", round(f[("s","a")].value()), " f(s,b) =", round(f[("s","b")].value()))`},

'flow-nx': {
  title:'Maximum flow in NetworkX',
  what:'Computes the maximum flow of two networks, then widens one arc.',
  try:'Set $u_{bt}=8$. Predict the value first.',
  out:"running network: 11\nexample network: 12\nwith u(b,t) = 6: 14",
  py:`import networkx as nx

def net(arcs):
    N = nx.DiGraph()
    for i, j, c in arcs:
        N.add_edge(i, j, capacity=c)
    return N

N6 = net([("s","a",8), ("s","b",5), ("a","c",4), ("a","d",3),
          ("b","d",4), ("d","c",2), ("c","t",5), ("d","t",8)])
X4 = net([("s","a",6), ("s","b",8), ("a","b",3), ("a","c",5),
          ("b","c",3), ("b","t",4), ("c","t",9)])

print("running network:", nx.maximum_flow_value(N6, "s", "t"))
print("example network:", nx.maximum_flow_value(X4, "s", "t"))
# a wider arc b -> t
X4["b"]["t"]["capacity"] = 6
print("with u(b,t) = 6:", nx.maximum_flow_value(X4, "s", "t"))`},

/* ------------------------------------------------------------ m6-code-cut ---- */
'cut-reach': {
  title:'The cut from the residual graph',
  what:'Solves the maximum flow, builds the residual graph and collects the nodes $s$ can still reach.',
  try:'Raise $u_{bd}$ from $4$ to $6$. Predict the new set $X$.',
  out:"max flow: 11\nX = ['a', 'b', 's']\ncut arcs: ac ad bd  capacity: 11",
  py:`import networkx as nx

N = nx.DiGraph()
for i, j, c in [("s","a",8), ("s","b",5), ("a","c",4), ("a","d",3),
                ("b","d",4), ("d","c",2), ("c","t",5), ("d","t",8)]:
    N.add_edge(i, j, capacity=c)

value, F = nx.maximum_flow(N, "s", "t")
# residual graph: forward room u - f, backward room f
R = nx.DiGraph()
for i, j in N.edges:
    if N[i][j]["capacity"] - F[i][j] > 0: R.add_edge(i, j)
    if F[i][j] > 0: R.add_edge(j, i)

X = nx.descendants(R, "s") | {"s"}    # nodes s can still reach
cut = [(i, j) for i, j in N.edges if i in X and j not in X]
print("max flow:", value)
print("X =", sorted(X))
print("cut arcs:", " ".join(i + j for i, j in sorted(cut)),
      " capacity:", sum(N[i][j]["capacity"] for i, j in cut))`},

'cut-enum': {
  title:'Every cut, listed',
  what:'Lists all $16$ cuts that separate $s$ from $t$, and sorts them by capacity.',
  try:'Raise $u_{ac}$ to $5$. Predict the minimum and how many cuts reach it.',
  out:"cuts: 16\nX = {a,b,s}  capacity 11\nX = {a,b,c,s}  capacity 12\nX = {a,s}  capacity 12\nminimum: 11  reached by 1 cut",
  py:`import itertools

u = {("s","a"):8, ("s","b"):5, ("a","c"):4, ("a","d"):3,
     ("b","d"):4, ("d","c"):2, ("c","t"):5, ("d","t"):8}
inner = "abcd"

cuts = []
# X holds s and any subset of the inner nodes; t stays outside
for k in range(len(inner) + 1):
    for S in itertools.combinations(inner, k):
        X = {"s", *S}
        cap = sum(c for (i, j), c in u.items() if i in X and j not in X)
        cuts.append((cap, "".join(sorted(X))))

cuts.sort()
print("cuts:", len(cuts))
for cap, X in cuts[:3]:
    print(f"X = {{{','.join(X)}}}  capacity {cap}")
print("minimum:", cuts[0][0], " reached by", sum(c == cuts[0][0] for c, _ in cuts), "cut")`},

'cut-lp': {
  title:'The minimum cut as a linear program',
  what:'Puts $p_v=1$ on the $s$ side and pays $u_{ij}$ on every arc that leaves it.',
  try:'Remove the bound $p_t=0$. Predict the new optimum.',
  out:"status: Optimal\nmin cut: 11\ncut arcs: ac ad bd",
  py:`import pulp

u = {("s","a"):8, ("s","b"):5, ("a","c"):4, ("a","d"):3,
     ("b","d"):4, ("d","c"):2, ("c","t"):5, ("d","t"):8}

# p_v = 1 puts v on the s side; d_ij = 1 marks a cut arc
prob = pulp.LpProblem("min_cut", pulp.LpMinimize)
p = {v: pulp.LpVariable(f"p_{v}", 0, 1) for v in "sabcdt"}
d = {a: pulp.LpVariable(f"d_{a[0]}{a[1]}", lowBound=0) for a in u}
prob += pulp.lpSum(u[a] * d[a] for a in u)
for (i, j) in u:
    prob += d[(i, j)] >= p[i] - p[j]      # i inside and j outside: pay u_ij
prob += p["s"] == 1
prob += p["t"] == 0

prob.solve(pulp.HiGHS(msg=False, threads=1))
print("status:", pulp.LpStatus[prob.status])
print("min cut:", round(pulp.value(prob.objective)))
print("cut arcs:", " ".join(i + j for (i, j) in u if d[(i, j)].value() > 0.5))`}

};
