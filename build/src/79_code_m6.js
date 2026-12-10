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
  try:'Add an edge $\\{A,H\\}$. Predict the new degree sum before you run it.',
  out:"nodes: 8  edges: 14\ndegrees: A3 B3 C3 D6 E3 F4 G4 H2\nsum of degrees: 28 = 2 x 14\nconnected: True",
  py:`import networkx as nx

# the running graph: undirected edges with delays in ms
G = nx.Graph()
G.add_weighted_edges_from([("A","B",3), ("A","C",2), ("A","D",5), ("B","D",2),
    ("B","F",13), ("C","D",2), ("C","E",5), ("D","E",4), ("D","F",6), ("D","G",3),
    ("E","G",6), ("F","G",2), ("F","H",3), ("G","H",6)])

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
  what:'Tests node sequences on a five-node graph and a five-node digraph. It checks that every step is a link, that every arc is followed forwards, and that no link repeats.',
  try:'Test $D\\to A\\to B\\to E$ on the digraph. Predict the answer first.',
  out:"digraph A-B-D-E : path\ndigraph A-B-C-E : chain, not a path\ngraph   A-D-C-E : chain\ngraph   A-B-C-E-D-A : cycle\ngraph   A-B-C-D-E-C-B-A : not a cycle: a link is used twice",
  py:`import networkx as nx

# the same five nodes, as a graph and as a digraph
G = nx.Graph([("A","B"), ("A","C"), ("A","D"), ("B","C"), ("C","D"), ("C","E"), ("D","E")])
D = nx.DiGraph([("A","B"), ("C","B"), ("B","D"), ("B","E"), ("D","A"), ("D","E"), ("E","C")])

def kind(H, seq):
    steps = list(zip(seq, seq[1:]))
    # a chain needs a link at every step, in either direction
    if not all(H.has_edge(u, v) or H.has_edge(v, u) for u, v in steps):
        return "not a chain"
    links = [frozenset(st) for st in steps]
    if seq[0] == seq[-1]:             # back at the start
        return "cycle" if len(set(links)) == len(links) else "not a cycle: a link is used twice"
    if H.is_directed():
        # a path follows every arc forwards
        return "path" if all(H.has_edge(u, v) for u, v in steps) else "chain, not a path"
    return "chain"

for name, H, s in [("digraph", D, "ABDE"), ("digraph", D, "ABCE"), ("graph  ", G, "ADCE"),
                   ("graph  ", G, "ABCEDA"), ("graph  ", G, "ABCDECBA")]:
    print(name, "-".join(s), ":", kind(H, s))`},

'terms-tree': {
  title:'Testing for a spanning tree',
  what:'Tests three edge sets on a grid of six sites: connected, free of cycles, and a spanning tree.',
  try:'Replace $\\{A,D\\}$ in $S_3$ by $\\{C,F\\}$. Predict whether it becomes a spanning tree.',
  out:"T1 edges: 5  connected: True  cycle-free: True  spanning tree: True\nT2 edges: 5  connected: True  cycle-free: True  spanning tree: True\nS3 edges: 5  connected: False  cycle-free: False  spanning tree: False",
  py:`import networkx as nx

nodes = "ABCDEF"                      # top row A B C, bottom row D E F
# the grid has the links AB BC AD BE CF DE EF; three subsets of it
sets = {"T1": ["AB", "BC", "BE", "DE", "EF"],
        "T2": ["AB", "BC", "AD", "CF", "EF"],
        "S3": ["AB", "BC", "AD", "BE", "DE"]}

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
  what:'Checks capacity on every arc and conservation at every inner node of the running network, then prints the flow value.',
  try:'Raise $f_{DF}$ from $3$ to $4$. Predict which nodes fail conservation.',
  out:"within capacity: True\nnode B: in 3, out 3\nnode C: in 4, out 4\nnode D: in 7, out 7\nnode E: in 8, out 8\nnode F: in 7, out 7\nvalue: 14",
  py:`# the running network: arc (i, j) with capacity u in Gb/s
u = {("A","B"):5, ("A","C"):4, ("A","D"):8, ("B","D"):1, ("B","E"):3, ("E","B"):2,
     ("D","C"):3, ("C","F"):5, ("D","E"):4, ("D","F"):6, ("E","F"):1, ("F","E"):1,
     ("E","G"):10, ("F","G"):6, ("G","F"):1}

# a flow that the maximum-flow run reaches; arcs not listed carry 0
f = {a: 0 for a in u}
f.update({("A","B"):3, ("A","C"):4, ("A","D"):7, ("B","E"):3, ("D","E"):4,
          ("D","F"):3, ("C","F"):4, ("F","E"):1, ("F","G"):6, ("E","G"):8})

# capacity: 0 <= f <= u on every arc
print("within capacity:", all(0 <= f[a] <= u[a] for a in u))
# conservation: inflow = outflow at every node except A and G
for v in "BCDEF":
    fin = sum(f[a] for a in u if a[1] == v)
    fout = sum(f[a] for a in u if a[0] == v)
    print(f"node {v}: in {fin}, out {fout}")
print("value:", sum(f[a] for a in u if a[0] == "A"))`},

/* ------------------------------------------------------------ m6-code-sp ---- */
'sp-dijkstra': {
  title:'Dijkstra by hand',
  what:'Runs Dijkstra from $A$ with a heap, then follows the predecessors back from $H$. A tie between two labels goes to the first name.',
  try:'Change the delay of $\\{D,G\\}$ from $3$ to $5$. Predict the new route to $H$ and its length.',
  out:"order: ACBDEGFH\nlabels: A0 B3 C2 D4 E7 F9 G7 H12\nroute: A-C-D-G-F-H  length: 12",
  py:`import heapq

# the running graph: undirected edges with delays in ms
E = [("A","B",3), ("A","C",2), ("A","D",5), ("B","D",2), ("B","F",13), ("C","D",2),
     ("C","E",5), ("D","E",4), ("D","F",6), ("D","G",3), ("E","G",6), ("F","G",2),
     ("F","H",3), ("G","H",6)]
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
path, v = ["H"], "H"                  # walk the predecessors back from H
while v != "A": v = pred[v]; path.append(v)
print("order:", "".join(order))
print("labels:", " ".join(f"{v}{d[v]}" for v in sorted(d)))
print("route:", "-".join(reversed(path)), " length:", d["H"])`},

'sp-nx': {
  title:'Dijkstra in NetworkX',
  what:'Finds the shortest route from $A$ to $G$ in a seven-node graph, then again with a slower link $\\{F,G\\}$.',
  try:'In the first graph, set $\\{E,G\\}$ to $3$. Predict the new route and its length.',
  out:"labels: A0 B3 C2 D8 E10 F13 G14\nroute: A-C-B-D-E-F-G  length: 14\nwith F-G = 3: A-C-B-D-E-G  length: 15",
  py:`import networkx as nx

# undirected edges with delays in ms
W = nx.Graph()
W.add_weighted_edges_from([("A","B",4), ("A","C",2), ("B","C",1), ("B","D",5),
    ("C","D",8), ("C","E",10), ("D","E",2), ("D","F",6), ("E","F",3), ("E","G",5),
    ("F","G",1)])

d = nx.single_source_dijkstra_path_length(W, "A")
print("labels:", " ".join(f"{v}{d[v]}" for v in sorted(d)))
print("route:", "-".join(nx.dijkstra_path(W, "A", "G")),
      " length:", nx.dijkstra_path_length(W, "A", "G"))

# a slower link F-G changes the answer
W["F"]["G"]["weight"] = 3
print("with F-G = 3:", "-".join(nx.dijkstra_path(W, "A", "G")),
      " length:", nx.dijkstra_path_length(W, "A", "G"))`},

'sp-lp': {
  title:'The shortest route as a linear program',
  what:'Turns each edge into two arcs and sends one unit from $A$ to $H$ at least cost. The arcs that carry the unit form the shortest route.',
  try:'Remove the edge $\\{F,G\\}$. Predict the new length.',
  out:"status: Optimal\nroute: A-C-D-G-F-H\nlength: 12",
  py:`import pulp

E = [("A","B",3), ("A","C",2), ("A","D",5), ("B","D",2), ("B","F",13), ("C","D",2),
     ("C","E",5), ("D","E",4), ("D","F",6), ("D","G",3), ("E","G",6), ("F","G",2),
     ("F","H",3), ("G","H",6)]
arcs = {(u, v): w for u, v, w in E} | {(v, u): w for u, v, w in E}
nodes = sorted({u for u, v in arcs})

# send one unit from A to H at least cost
prob = pulp.LpProblem("shortest_route", pulp.LpMinimize)
x = {a: pulp.LpVariable(f"x_{a[0]}{a[1]}", lowBound=0) for a in arcs}
prob += pulp.lpSum(arcs[a] * x[a] for a in arcs)
for v in nodes:
    out = pulp.lpSum(x[a] for a in arcs if a[0] == v)
    inn = pulp.lpSum(x[a] for a in arcs if a[1] == v)
    prob += out - inn == (1 if v == "A" else -1 if v == "H" else 0)

prob.solve(pulp.HiGHS(msg=False, threads=1))
route = ["A"]                          # follow the arcs that carry the unit
while route[-1] != "H":
    route.append(next(j for (i, j) in arcs if i == route[-1] and x[(i, j)].value() > 0.5))
print("status:", pulp.LpStatus[prob.status])
print("route:", "-".join(route))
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
  what:'Takes the edges cheapest first, ties by name, and keeps an edge only when it joins two components. It stops at $n-1$ edges.',
  try:'Lower $\\{E,G\\}$ from $6$ to $1$. Predict which edge leaves the tree and the new weight.',
  out:"add  AC (2)\nadd  BD (2)\nadd  CD (2)\nadd  FG (2)\nskip AB (3): it would close a cycle\nadd  DG (3)\nadd  FH (3)\nadd  DE (4)\ntree weight: 18  edges: 7",
  py:`E = [("A","B",3), ("A","C",2), ("A","D",5), ("B","D",2), ("B","F",13), ("C","D",2),
     ("C","E",5), ("D","E",4), ("D","F",6), ("D","G",3), ("E","G",6), ("F","G",2),
     ("F","H",3), ("G","H",6)]

# union-find: each node starts in its own component
comp = {v: v for v in "ABCDEFGH"}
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
    if len(tree) == len(comp) - 1: break   # n - 1 edges: the tree is complete
print("tree weight:", sum(w for _, _, w in tree), " edges:", len(tree))`},

'mst-prim': {
  title:'Prim by hand',
  what:'Grows one tree from $E$ with the cheapest edge that leaves it, settling two ties at weight $2$ by the list prefer. Any other tie choice gives the same tree.',
  try:'Start the tree at $A$ instead. Predict the tree weight.',
  out:"add DE (4)  tree: DE\nadd CD (2)  tree: CDE\nadd BD (2)  tree: BCDE\nadd AC (2)  tree: ABCDE\nadd DG (3)  tree: ABCDEG\nadd FG (2)  tree: ABCDEFG\nadd FH (3)  tree: ABCDEFGH\ntree weight: 18",
  py:`E = [("A","B",3), ("A","C",2), ("A","D",5), ("B","D",2), ("B","F",13), ("C","D",2),
     ("C","E",5), ("D","E",4), ("D","F",6), ("D","G",3), ("E","G",6), ("F","G",2),
     ("F","H",3), ("G","H",6)]
w = {frozenset((u, v)): c for u, v, c in E}
prefer = ["CD", "BD"]                 # on a tie, the earlier edge of this list

def rank(name):
    return prefer.index(name) if name in prefer else len(prefer)

tree, inside = [], {"E"}             # grow the tree from E
while len(inside) < 8:
    # every edge with one end inside the tree and one outside
    cand = [(c, "".join(sorted(e))) for e, c in w.items() if len(e & inside) == 1]
    c, name = min(cand, key=lambda t: (t[0], rank(t[1]), t[1]))
    tree.append((name, c))
    inside |= set(name)
    print(f"add {name} ({c})  tree: {''.join(sorted(inside))}")
print("tree weight:", sum(c for _, c in tree))`},

'mst-nx': {
  title:'Minimum spanning tree in NetworkX',
  what:'Runs Prim and Kruskal in NetworkX on an eight-site design with link costs, then lowers the cost of $\\{D,F\\}$ to $3$.',
  try:'Set $\\{D,F\\}$ to $4$. Predict the tree weight.',
  out:"prim     AB BC CE DE EF FG GH  weight: 23\nkruskal  AB BC CE DE EF FG GH  weight: 23\nD-F = 3:  AB BC CE DE DF FG GH  weight: 22",
  py:`import networkx as nx

# undirected links with their costs
G = nx.Graph()
G.add_weighted_edges_from([("A","B",4), ("A","C",7), ("B","C",3), ("B","D",6),
    ("C","E",5), ("D","E",2), ("D","F",8), ("E","F",4), ("E","G",9), ("F","G",3),
    ("F","H",7), ("G","H",2)])

for alg in ["prim", "kruskal"]:
    T = nx.minimum_spanning_tree(G, algorithm=alg)
    edges = sorted("".join(sorted(e)) for e in T.edges)
    print(f"{alg:8s}", " ".join(edges), " weight:", int(T.size(weight="weight")))

# a cheaper link D-F replaces the dearest tree edge on its cycle
G["D"]["F"]["weight"] = 3
T = nx.minimum_spanning_tree(G)
print("D-F = 3: ", " ".join(sorted("".join(sorted(e)) for e in T.edges)),
      " weight:", int(T.size(weight="weight")))`},

'mst-lp': {
  title:'The spanning tree as an integer program',
  what:'Chooses $n-1$ edges so that every cut around $A$ is crossed. HiGHS returns the minimum spanning tree.',
  try:'Delete the line with $n-1$ edges. Predict whether the answer changes.',
  out:"status: Optimal\ntree: AC BD CD DE DG FG FH\nweight: 18",
  py:`import itertools, pulp

E = [("A","B",3), ("A","C",2), ("A","D",5), ("B","D",2), ("B","F",13), ("C","D",2),
     ("C","E",5), ("D","E",4), ("D","F",6), ("D","G",3), ("E","G",6), ("F","G",2),
     ("F","H",3), ("G","H",6)]
V = "ABCDEFGH"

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
  what:'Ford–Fulkerson on the running network, along five given paths. Each push uses the residual capacities and prints the bottleneck.',
  try:'Raise $u_{AB}$ from $5$ to $7$. Predict the bottleneck of the second path.',
  out:"A-D-E-G    residuals [8, 4, 10]  delta 4  value 4\nA-B-E-G    residuals [5, 3, 6]  delta 3  value 7\nA-C-F-G    residuals [4, 5, 6]  delta 4  value 11\nA-D-F-G    residuals [4, 6, 2]  delta 2  value 13\nA-D-F-E-G  residuals [2, 4, 1, 3]  delta 1  value 14",
  py:`u = {("A","B"):5, ("A","C"):4, ("A","D"):8, ("B","D"):1, ("B","E"):3, ("E","B"):2,
     ("D","C"):3, ("C","F"):5, ("D","E"):4, ("D","F"):6, ("E","F"):1, ("F","E"):1,
     ("E","G"):10, ("F","G"):6, ("G","F"):1}
# residual capacity: a reverse direction with no arc starts at 0
r = {(j, i): 0 for (i, j) in u}
r.update(u)

paths = ["ADEG", "ABEG", "ACFG", "ADFG", "ADFEG"]
value = 0
for p in paths:
    hops = list(zip(p, p[1:]))
    res = [r[h] for h in hops]
    delta = min(res)                  # the bottleneck
    for i, j in hops:
        r[(i, j)] -= delta            # less room forwards
        r[(j, i)] += delta            # the pushed flow can be sent back
    value += delta
    print(f"{'-'.join(p):10s} residuals {res}  delta {delta}  value {value}")`},

'flow-lp': {
  title:'Maximum flow as a linear program',
  what:'States capacity bounds and conservation in PuLP and maximizes the flow out of $A$. It prints only flows that every maximum flow shares.',
  try:'Raise $u_{BE}$ from $3$ to $5$. Predict whether the value changes.',
  out:"status: Optimal\nmax flow: 14\nf(B,E) = 3  f(D,E) = 4  f(F,E) = 1  f(F,G) = 6  f(E,G) = 8",
  py:`import pulp

u = {("A","B"):5, ("A","C"):4, ("A","D"):8, ("B","D"):1, ("B","E"):3, ("E","B"):2,
     ("D","C"):3, ("C","F"):5, ("D","E"):4, ("D","F"):6, ("E","F"):1, ("F","E"):1,
     ("E","G"):10, ("F","G"):6, ("G","F"):1}

prob = pulp.LpProblem("max_flow", pulp.LpMaximize)
f = {a: pulp.LpVariable(f"f_{a[0]}{a[1]}", lowBound=0, upBound=u[a]) for a in u}
# the value: everything that leaves A
prob += pulp.lpSum(f[a] for a in u if a[0] == "A")
# conservation at every node except A and G
for v in "BCDEF":
    prob += (pulp.lpSum(f[a] for a in u if a[1] == v)
             == pulp.lpSum(f[a] for a in u if a[0] == v)), f"node_{v}"

prob.solve(pulp.HiGHS(msg=False, threads=1))
print("status:", pulp.LpStatus[prob.status])
print("max flow:", round(pulp.value(prob.objective)))
# these five flows are the same in every maximum flow
print("  ".join(f"f({i},{j}) = {round(f[(i, j)].value())}"
      for i, j in [("B","E"), ("D","E"), ("F","E"), ("F","G"), ("E","G")]))`},

'flow-nx': {
  title:'Maximum flow in NetworkX',
  what:'Computes the maximum flow of two networks, then widens one arc of the second.',
  try:'Set $u_{EH}=5$ instead. Predict the value first.',
  out:"running network: 14\nnine-node network: 9\nwith u(H,T) = 6: 10",
  py:`import networkx as nx

def net(arcs):
    N = nx.DiGraph()
    for i, j, c in arcs:
        N.add_edge(i, j, capacity=c)
    return N

F7 = net([("A","B",5), ("A","C",4), ("A","D",8), ("B","D",1), ("B","E",3), ("E","B",2),
          ("D","C",3), ("C","F",5), ("D","E",4), ("D","F",6), ("E","F",1), ("F","E",1),
          ("E","G",10), ("F","G",6), ("G","F",1)])
F9 = net([("A","B",6), ("A","C",7), ("B","D",4), ("B","E",5), ("C","E",3), ("C","F",4),
          ("D","G",3), ("E","G",5), ("E","H",4), ("F","H",3), ("G","T",4), ("H","T",5)])

print("running network:", nx.maximum_flow_value(F7, "A", "G"))
print("nine-node network:", nx.maximum_flow_value(F9, "A", "T"))
# a wider arc H -> T
F9["H"]["T"]["capacity"] = 6
print("with u(H,T) = 6:", nx.maximum_flow_value(F9, "A", "T"))`},

/* ------------------------------------------------------------ m6-code-cut ---- */
'cut-reach': {
  title:'The cut from the residual graph',
  what:'Solves the maximum flow, builds the residual graph and collects the nodes $A$ can still reach.',
  try:'Raise $u_{FG}$ from $6$ to $8$. Predict the new set $X$.',
  out:"max flow: 14\nX = ['A', 'B', 'C', 'D', 'F']\ncut arcs: BE DE FE FG  capacity: 14",
  py:`import networkx as nx

N = nx.DiGraph()
for i, j, c in [("A","B",5), ("A","C",4), ("A","D",8), ("B","D",1), ("B","E",3), ("E","B",2),
                ("D","C",3), ("C","F",5), ("D","E",4), ("D","F",6), ("E","F",1), ("F","E",1),
                ("E","G",10), ("F","G",6), ("G","F",1)]:
    N.add_edge(i, j, capacity=c)

value, F = nx.maximum_flow(N, "A", "G")
# residual graph: forward room u - f, backward room f
R = nx.DiGraph()
for i, j in N.edges:
    if N[i][j]["capacity"] - F[i][j] > 0: R.add_edge(i, j)
    if F[i][j] > 0: R.add_edge(j, i)

X = nx.descendants(R, "A") | {"A"}    # nodes A can still reach
cut = [(i, j) for i, j in N.edges if i in X and j not in X]
print("max flow:", value)
print("X =", sorted(X))
print("cut arcs:", " ".join(i + j for i, j in sorted(cut)),
      " capacity:", sum(N[i][j]["capacity"] for i, j in cut))`},

'cut-enum': {
  title:'Every cut, listed',
  what:'Lists all $32$ cuts that separate $A$ from $G$, and sorts them by capacity.',
  try:'Raise $u_{BE}$ to $5$. Predict the minimum and how many cuts reach it.',
  out:"cuts: 32\nX = {A,B,C,D,F}  capacity 14\nX = {A,B}  capacity 16\nX = {A,B,C,D,E,F}  capacity 16\nminimum: 14  reached by 1 cut",
  py:`import itertools

u = {("A","B"):5, ("A","C"):4, ("A","D"):8, ("B","D"):1, ("B","E"):3, ("E","B"):2,
     ("D","C"):3, ("C","F"):5, ("D","E"):4, ("D","F"):6, ("E","F"):1, ("F","E"):1,
     ("E","G"):10, ("F","G"):6, ("G","F"):1}
inner = "BCDEF"

cuts = []
# X holds A and any subset of the inner nodes; G stays outside
for k in range(len(inner) + 1):
    for S in itertools.combinations(inner, k):
        X = {"A", *S}
        cap = sum(c for (i, j), c in u.items() if i in X and j not in X)
        cuts.append((cap, "".join(sorted(X))))

cuts.sort()
print("cuts:", len(cuts))
for cap, X in cuts[:3]:
    print(f"X = {{{','.join(X)}}}  capacity {cap}")
print("minimum:", cuts[0][0], " reached by", sum(c == cuts[0][0] for c, _ in cuts), "cut")`},

'cut-lp': {
  title:'The minimum cut as a linear program',
  what:'Puts $p_v=1$ on the side of $A$ and pays $u_{ij}$ on every arc that leaves it.',
  try:'Remove the bound $p_G=0$. Predict the new optimum.',
  out:"status: Optimal\nmin cut: 14\ncut arcs: BE DE FE FG",
  py:`import pulp

u = {("A","B"):5, ("A","C"):4, ("A","D"):8, ("B","D"):1, ("B","E"):3, ("E","B"):2,
     ("D","C"):3, ("C","F"):5, ("D","E"):4, ("D","F"):6, ("E","F"):1, ("F","E"):1,
     ("E","G"):10, ("F","G"):6, ("G","F"):1}

# p_v = 1 puts v on the side of A; d_ij = 1 marks a cut arc
prob = pulp.LpProblem("min_cut", pulp.LpMinimize)
p = {v: pulp.LpVariable(f"p_{v}", 0, 1) for v in "ABCDEFG"}
d = {a: pulp.LpVariable(f"d_{a[0]}{a[1]}", lowBound=0) for a in u}
prob += pulp.lpSum(u[a] * d[a] for a in u)
for (i, j) in u:
    prob += d[(i, j)] >= p[i] - p[j]      # i inside and j outside: pay u_ij
prob += p["A"] == 1
prob += p["G"] == 0

prob.solve(pulp.HiGHS(msg=False, threads=1))
print("status:", pulp.LpStatus[prob.status])
print("min cut:", round(pulp.value(prob.objective)))
print("cut arcs:", " ".join(i + j for (i, j) in sorted(u) if d[(i, j)].value() > 0.5))`}

};
