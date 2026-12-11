/* ==========================================================================
   Code for Module 7: network flow programs in Python.
   One entry a program, keyed by a short name. A program states the
   section's model in PuLP, solves it with HiGHS (pulp.HiGHS(msg=False,
   threads=1)), and prints the numbers the section computes. The data are
   the module's own: the flow network of 7.1 and 7.2, the transportation,
   assignment and transshipment examples of 7.3, and the 5 by 5 grid of 7.4.
   Where the optimum is not unique, a program prints only what every optimum
   shares (the value, a count, a total), so another solver build gives the
   same output.
   `title`, `what` and `try` are student text and go through md(); the code
   is plain text. Each teaching section closes with a code page
   (`CODE_BANKS_M7`) that pages through its programs.
   verify/code_check.py runs every entry and compares what it prints with `out`.
   ========================================================================== */
const CODE_BANKS_M7 = {
  'm7-code-flowlp': ['mcf-labels', 'mcf-matrix', 'mcf-bound'],
  'm7-code-tu': ['tu-check', 'tu-side', 'tu-data'],
  'm7-code-transport': ['tp-plan', 'tp-assign', 'tp-ship'],
  'm7-code-classic': ['cl-sp', 'cl-mf', 'cl-cut', 'cl-mst']
};

const CODE_M7 = {

/* ------------------------------------------------------------ m7-code-flowlp ---- */
'mcf-labels': {
  title:'The flow network from its arc labels',
  what:'States each arc as $[\\ell,u,c]$, the three outside arcs included, and writes one balance row per node. HiGHS returns the flow of least cost.',
  try:'Raise the capacity of $(A,C)$ from $6$ to $7$. Predict whether the cost falls.',
  out:"status: Optimal\nflows: AB=4 AC=6 AD=0 BD=4 CD=4\nenters at A: 10.0  sold at C: 2.0\ncost: 54.8",
  py:`import pulp

# arc: (lower bound, capacity, unit cost); None means no capacity
arcs = {("A","B"): (0, None, 0), ("A","C"): (0, 6, 0), ("A","D"): (0, 3, 2.5),
        ("B","D"): (4, None, 3.7), ("C","D"): (0, None, 0.5),
        ("in","A"): (0, 12, 5), ("C","out"): (0, 4, -6), ("D","out"): (8, 8, 0)}
nodes = "ABCD"                       # "in" and "out" lie outside the network

prob = pulp.LpProblem("min_cost_flow", pulp.LpMinimize)
f = {a: pulp.LpVariable(f"f_{a[0]}_{a[1]}", lowBound=l, upBound=u) for a, (l, u, c) in arcs.items()}
prob += pulp.lpSum(arcs[a][2] * f[a] for a in arcs)
for v in nodes:
    out = pulp.lpSum(f[a] for a in arcs if a[0] == v)    # flow leaving v
    inn = pulp.lpSum(f[a] for a in arcs if a[1] == v)    # flow entering v
    prob += out - inn == 0

prob.solve(pulp.HiGHS(msg=False, threads=1))
print("status:", pulp.LpStatus[prob.status])
print("flows:", " ".join(f"{i}{j}={f[(i, j)].value():g}" for (i, j) in arcs if j in nodes and i in nodes))
print("enters at A:", f[("in","A")].value(), " sold at C:", f[("C","out")].value())
print("cost:", round(pulp.value(prob.objective), 4))`},

'mcf-matrix': {
  title:'The model from its incidence matrix',
  what:'Builds the node–arc incidence matrix of the five inner arcs, prints it with the range of each $b_i$, and solves the model with the bounds.',
  try:'Reverse the arc $(C,D)$ to $(D,C)$. Predict how its column changes.',
  out:"A  1  1  1  0  0   b in [0, 12]\nB -1  0  0  1  0   b in [0, 0]\nC  0 -1  0  0  1   b in [-4, 0]\nD  0  0 -1 -1 -1   b in [-8, -8]\nevery column sums to 0: True\ncost: 54.8",
  py:`import pulp

nodes = "ABCD"
arcs = [("A","B"), ("A","C"), ("A","D"), ("B","D"), ("C","D")]
low, cap = [0, 0, 0, 4, 0], [None, 6, 3, None, None]
cost = [5, -1, 7.5, 3.7, 6.5]                # after the outside flows are substituted
b_lo, b_hi = [0, 0, -4, -8], [12, 0, 0, -8]  # range of each b_i set by the outside arcs

# incidence matrix: +1 at the tail of an arc, -1 at its head
N = [[(a[0] == v) - (a[1] == v) for a in arcs] for v in nodes]
for v, row, lo, hi in zip(nodes, N, b_lo, b_hi):
    print(v, " ".join(f"{e:2d}" for e in row), f"  b in [{lo}, {hi}]")
print("every column sums to 0:", all(sum(col) == 0 for col in zip(*N)))

prob = pulp.LpProblem("flow_from_matrix", pulp.LpMinimize)
f = [pulp.LpVariable(f"f{k}", low[k], cap[k]) for k in range(len(arcs))]
prob += pulp.lpSum(c * x for c, x in zip(cost, f))
for row, lo, hi in zip(N, b_lo, b_hi):
    prob += pulp.lpSum(e * x for e, x in zip(row, f)) >= lo     # one range per node
    prob += pulp.lpSum(e * x for e, x in zip(row, f)) <= hi
prob.solve(pulp.HiGHS(msg=False, threads=1))
print("cost:", round(pulp.value(prob.objective), 4))`},

'mcf-bound': {
  title:'The effect of a lower bound',
  what:'Solves the flow network twice: with the lower bound $4$ on $(B,D)$ and without it.',
  try:'Set the lower bound to $6$. Predict the new cost before you run it.',
  out:"lower bound on (B,D) = 4:  cost 54.8,  f_BD = 4\nlower bound on (B,D) = 0:  cost 48,  f_BD = 0",
  py:`import pulp

def solve(low_BD):
    # the flow network; low_BD is the lower bound on arc (B,D)
    arcs = {("A","B"): (0, None, 0), ("A","C"): (0, 6, 0), ("A","D"): (0, 3, 2.5),
            ("B","D"): (low_BD, None, 3.7), ("C","D"): (0, None, 0.5),
            ("in","A"): (0, 12, 5), ("C","out"): (0, 4, -6), ("D","out"): (8, 8, 0)}
    prob = pulp.LpProblem("flow", pulp.LpMinimize)
    f = {a: pulp.LpVariable(f"f_{a[0]}_{a[1]}", l, u) for a, (l, u, c) in arcs.items()}
    prob += pulp.lpSum(arcs[a][2] * f[a] for a in arcs)
    for v in "ABCD":
        prob += (pulp.lpSum(f[a] for a in arcs if a[0] == v)
                 - pulp.lpSum(f[a] for a in arcs if a[1] == v)) == 0
    prob.solve(pulp.HiGHS(msg=False, threads=1))
    return pulp.value(prob.objective), f[("B","D")].value()

for low in [4, 0]:
    z, fBD = solve(low)
    print(f"lower bound on (B,D) = {low}:  cost {z:.4g},  f_BD = {fBD:g}")`},


/* ------------------------------------------------------------ m7-code-tu ---- */
'tu-check': {
  title:'Testing total unimodularity',
  what:'Computes the determinant of every square submatrix of the incidence matrix, then solves the LP and tests every flow for integrality.',
  try:'Change one entry of the matrix to $2$. Predict which determinants appear.',
  out:"determinants found: [-1, 0, 1]  TU: True\nflows: [4.0, 6.0, 0.0, 4.0, 4.0]  all integral: True",
  py:`import itertools
import numpy as np, pulp

nodes = "ABCD"
arcs = [("A","B"), ("A","C"), ("A","D"), ("B","D"), ("C","D")]
N = np.array([[(a[0] == v) - (a[1] == v) for a in arcs] for v in nodes])

# the determinant of every square submatrix
dets = set()
for k in range(1, len(nodes) + 1):
    for R in itertools.combinations(range(len(nodes)), k):
        for C in itertools.combinations(range(len(arcs)), k):
            dets.add(round(np.linalg.det(N[np.ix_(R, C)])))
print("determinants found:", sorted(dets), " TU:", dets <= {-1, 0, 1})
# the LP over this matrix: integral bounds, so an integral corner
cost, low, cap = [5, -1, 7.5, 3.7, 6.5], [0, 0, 0, 4, 0], [None, 6, 3, None, None]
b_lo, b_hi = [0, 0, -4, -8], [12, 0, 0, -8]
prob = pulp.LpProblem("tu", pulp.LpMinimize)
f = [pulp.LpVariable(f"f{k}", low[k], cap[k]) for k in range(len(arcs))]
prob += pulp.lpSum(c * x for c, x in zip(cost, f))
for row, lo, hi in zip(N.tolist(), b_lo, b_hi):
    prob += pulp.lpSum(e * x for e, x in zip(row, f)) >= lo
    prob += pulp.lpSum(e * x for e, x in zip(row, f)) <= hi
prob.solve(pulp.HiGHS(msg=False, threads=1))
print("flows:", [x.value() for x in f], " all integral:", all(x.value() == round(x.value()) for x in f))`},

'tu-side': {
  title:'A side constraint',
  what:'Sends one unit over two links under a delay budget, first as an LP and then with binary flows.',
  try:'Raise the delay budget from $2$ to $4$. Predict whether the LP optimum is still fractional.',
  out:"LP:     x1 = 0.3333  x2 = 0.6667  cost = 2.3333\nbinary: x1 = 0  x2 = 1  cost = 3",
  py:`import pulp

def solve(cat):
    # one unit from s to t over two links; link 1 is cheap but slow
    prob = pulp.LpProblem("side", pulp.LpMinimize)
    x1 = pulp.LpVariable("x1", 0, 1, cat=cat)
    x2 = pulp.LpVariable("x2", 0, 1, cat=cat)
    prob += x1 + 3 * x2                  # cost
    prob += x1 + x2 == 1                 # balance: one unit leaves s
    prob += 4 * x1 + x2 <= 2             # side constraint: delay budget
    prob.solve(pulp.HiGHS(msg=False, threads=1))
    return x1.value(), x2.value(), pulp.value(prob.objective)

x1, x2, z = solve("Continuous")
print(f"LP:     x1 = {x1:.4f}  x2 = {x2:.4f}  cost = {z:.4f}")
x1, x2, z = solve("Integer")
print(f"binary: x1 = {x1:g}  x2 = {x2:g}  cost = {z:g}")`},

'tu-data': {
  title:'Fractional data',
  what:'Solves the flow network with $\\ell_{BD}=4$ and with $\\ell_{BD}=4.5$. The matrix is the same. Only the data change.',
  try:'Try $\\ell_{BD}=5.5$. Predict which flows become fractional.',
  out:"lower bound on (B,D) = 4: cost 54.8\n  AB=4 AC=6 AD=0 BD=4 CD=4\nlower bound on (B,D) = 4.5: cost 55.9\n  AB=4.5 AC=6 AD=0 BD=4.5 CD=3.5",
  py:`import pulp

def solve(low_BD):
    # the flow network with lower bound low_BD on arc (B,D)
    arcs = {("A","B"): (0, None, 0), ("A","C"): (0, 6, 0), ("A","D"): (0, 3, 2.5),
            ("B","D"): (low_BD, None, 3.7), ("C","D"): (0, None, 0.5),
            ("in","A"): (0, 12, 5), ("C","out"): (0, 4, -6), ("D","out"): (8, 8, 0)}
    prob = pulp.LpProblem("flow", pulp.LpMinimize)
    f = {a: pulp.LpVariable(f"f_{a[0]}_{a[1]}", l, u) for a, (l, u, c) in arcs.items()}
    prob += pulp.lpSum(arcs[a][2] * f[a] for a in arcs)
    for v in "ABCD":
        prob += (pulp.lpSum(f[a] for a in arcs if a[0] == v)
                 - pulp.lpSum(f[a] for a in arcs if a[1] == v)) == 0
    prob.solve(pulp.HiGHS(msg=False, threads=1))
    return " ".join(f"{i}{j}={f[(i, j)].value():g}" for (i, j) in arcs if len(i + j) == 2), pulp.value(prob.objective)

for low in [4, 4.5]:
    flows, z = solve(low)
    print(f"lower bound on (B,D) = {low}: cost {z:.4g}\\n  {flows}")`},


/* ------------------------------------------------------------ m7-code-transport ---- */
'tp-plan': {
  title:'A transportation plan',
  what:'States the three-by-three problem with seven links, supply rows $\\le s_i$ and demand rows $=d_j$. It prints what each gateway sends and keeps.',
  try:'Raise $c_{BE}$ from $2$ to $3$. Predict whether the cost changes.',
  out:"A sends 5, keeps 0\nB sends 1, keeps 2\nC sends 3, keeps 0\ncost: 22.0",
  py:`import pulp

src, dst = "ABC", "DEF"
s = {"A": 5, "B": 3, "C": 3}                # spare capacity of each gateway
d = {"D": 3, "E": 3, "F": 3}                # demand of each cell
c = {("A","D"): 3, ("A","E"): 1, ("B","D"): 4, ("B","E"): 2,
     ("B","F"): 4, ("C","E"): 3, ("C","F"): 3}   # no link A-F, no link C-D

prob = pulp.LpProblem("transportation", pulp.LpMinimize)
x = {k: pulp.LpVariable(f"x_{k[0]}{k[1]}", lowBound=0) for k in c}
prob += pulp.lpSum(c[k] * x[k] for k in c)
for i in src:
    prob += pulp.lpSum(x[k] for k in c if k[0] == i) <= s[i]   # supply row
for j in dst:
    prob += pulp.lpSum(x[k] for k in c if k[1] == j) == d[j]   # demand row

prob.solve(pulp.HiGHS(msg=False, threads=1))
for i in src:
    sent = sum(x[k].value() for k in c if k[0] == i)
    print(f"{i} sends {sent:g}, keeps {s[i] - sent:g}")
print("cost:", pulp.value(prob.objective))`},

'tp-assign': {
  title:'An assignment as an LP',
  what:'Solves the assignment of four transmitters with $0\\le x_{ij}\\le1$ and no integer variables, then prints every value the variables take.',
  try:'Lower $c_{C4}$ from $15$ to $14$. Predict the new cost.',
  out:"variables: 12\nvalues taken: [0.0, 1.0]\ncost: 43.0",
  py:`import pulp

# interference cost; a missing pair is not allowed and has no variable
c = {("A","2"): 9, ("A","3"): 7, ("A","4"): 13, ("B","1"): 16, ("B","2"): 13, ("B","3"): 8,
     ("C","1"): 10, ("C","3"): 6, ("C","4"): 15, ("D","1"): 11, ("D","3"): 13, ("D","4"): 17}

prob = pulp.LpProblem("assignment", pulp.LpMinimize)
# 0 <= x <= 1, continuous: the LP relaxation of the binary model
x = {k: pulp.LpVariable(f"x_{k[0]}{k[1]}", 0, 1) for k in c}
prob += pulp.lpSum(c[k] * x[k] for k in c)
for i in "ABCD":
    prob += pulp.lpSum(x[k] for k in c if k[0] == i) == 1   # one channel each
for j in "1234":
    prob += pulp.lpSum(x[k] for k in c if k[1] == j) == 1   # one transmitter each

prob.solve(pulp.HiGHS(msg=False, threads=1))
print("variables:", len(c))
print("values taken:", sorted({round(abs(x[k].value()), 9) for k in c}))
print("cost:", pulp.value(prob.objective))`},

'tp-ship': {
  title:'A transshipment network',
  what:'Solves the network of eight nodes with a balance row at every node, routers included, and a capacity on every arc.',
  try:'Cut the capacity of $(A,D)$ from $20$ to $15$. Predict whether the cost rises.',
  out:"through router D: 30.0\ncost: 325.0",
  py:`import pulp

# arc: (capacity, unit cost)
arcs = {("A","B"): (5, 1), ("A","D"): (20, 3), ("A","F"): (25, 6), ("B","D"): (10, 2),
        ("B","E"): (15, 3), ("C","E"): (10, 2), ("C","H"): (25, 5), ("D","F"): (15, 2),
        ("D","G"): (20, 3), ("E","G"): (15, 2), ("E","H"): (20, 3), ("G","F"): (20, 1)}
b = {"A": 20, "B": 25, "C": 15, "D": 0, "E": 0, "F": -10, "G": -20, "H": -30}

prob = pulp.LpProblem("transshipment", pulp.LpMinimize)
f = {a: pulp.LpVariable(f"f_{a[0]}{a[1]}", 0, arcs[a][0]) for a in arcs}
prob += pulp.lpSum(arcs[a][1] * f[a] for a in arcs)
for v in b:
    prob += (pulp.lpSum(f[a] for a in arcs if a[0] == v)
             - pulp.lpSum(f[a] for a in arcs if a[1] == v)) == b[v]   # balance

prob.solve(pulp.HiGHS(msg=False, threads=1))
print("through router D:", sum(f[a].value() for a in arcs if a[1] == "D"))
print("cost:", pulp.value(prob.objective))`},


/* ------------------------------------------------------------ m7-code-classic ---- */
'cl-sp': {
  title:'The shortest route as a flow',
  what:'Sends one unit from node $1$ to node $25$ across the grid. The arcs that carry it are the route.',
  try:'Change the delay of link $\\{4,9\\}$ from $8$ to $12$. Predict the new length.',
  out:"route: 1-2-3-4-9-10-15-20-25\nlength: 31.0",
  py:`import pulp

# the 5 x 5 grid: H[r][c] joins k and k+1, V[c][r] joins k and k+5 (delays in ms)
H = [[2,5,3,6], [1,7,9,1], [9,3,6,3], [5,6,9,6], [9,9,7,4]]
V = [[6,8,9,9], [4,9,7,8], [7,4,6,8], [8,6,8,5], [5,3,4,5]]
w = {(5*r + c + 1, 5*r + c + 2): H[r][c] for r in range(5) for c in range(4)}
w |= {(5*r + c + 1, 5*r + c + 6): V[c][r] for c in range(5) for r in range(4)}
w |= {(j, i): v for (i, j), v in w.items()}              # each link is two arcs

prob = pulp.LpProblem("shortest_route", pulp.LpMinimize)
f = {a: pulp.LpVariable(f"f_{a[0]}_{a[1]}", lowBound=0) for a in w}
prob += pulp.lpSum(w[a] * f[a] for a in w)
for v in range(1, 26):
    b = 1 if v == 1 else -1 if v == 25 else 0              # one unit from 1 to 25
    prob += (pulp.lpSum(f[a] for a in w if a[0] == v)
             - pulp.lpSum(f[a] for a in w if a[1] == v)) == b

prob.solve(pulp.HiGHS(msg=False, threads=1))
used = {a[0]: a[1] for a in w if f[a].value() > 0.5}        # next node on the route
route = [1]
while route[-1] != 25:
    route.append(used[route[-1]])
print("route:", "-".join(map(str, route)))
print("length:", pulp.value(prob.objective))`},

'cl-mf': {
  title:'The maximum flow with a value variable',
  what:'Maximizes $F$ with $b_1=F$ and $b_{25}=-F$, then compares it with the capacity of the cut $X=\\{1\\}$.',
  try:'Raise the capacity of link $\\{1,6\\}$ from $3$ to $5$. Predict the new maximum flow.',
  out:"status: Optimal\nmax flow F: 9.0\ncut X = {1}: 9",
  py:`import pulp

# the grid with link capacities in Gb/s
H = [[6,7,2,2], [9,1,7,2], [9,1,4,7], [1,3,7,9], [9,3,2,4]]
V = [[3,4,7,9], [1,2,2,5], [9,7,1,3], [6,4,1,2], [1,2,4,5]]
u = {(5*r + c + 1, 5*r + c + 2): H[r][c] for r in range(5) for c in range(4)}
u |= {(5*r + c + 1, 5*r + c + 6): V[c][r] for c in range(5) for r in range(4)}
u |= {(j, i): v for (i, j), v in u.items()}              # each link is two arcs

prob = pulp.LpProblem("max_flow", pulp.LpMaximize)
F = pulp.LpVariable("F", lowBound=0)                      # the flow value
f = {a: pulp.LpVariable(f"f_{a[0]}_{a[1]}", 0, u[a]) for a in u}
prob += F
for v in range(1, 26):
    net = (pulp.lpSum(f[a] for a in u if a[0] == v)
           - pulp.lpSum(f[a] for a in u if a[1] == v))    # out minus in
    prob += net == (F if v == 1 else -F if v == 25 else 0)

prob.solve(pulp.HiGHS(msg=False, threads=1))
print("status:", pulp.LpStatus[prob.status])
print("max flow F:", F.value())
print("cut X = {1}:", u[(1, 2)] + u[(1, 6)])              # arcs out of node 1`},

'cl-cut': {
  title:'The minimum cut, binary and relaxed',
  what:'Solves the minimum-cut program with binary variables and again with $0\\le x,y\\le1$.',
  try:'Drop the row $y_{25}=0$. Predict what the solver returns.',
  out:"Binary     min cut 9\nContinuous min cut 9",
  py:`import pulp

H = [[6,7,2,2], [9,1,7,2], [9,1,4,7], [1,3,7,9], [9,3,2,4]]
V = [[3,4,7,9], [1,2,2,5], [9,7,1,3], [6,4,1,2], [1,2,4,5]]
u = {(5*r + c + 1, 5*r + c + 2): H[r][c] for r in range(5) for c in range(4)}
u |= {(5*r + c + 1, 5*r + c + 6): V[c][r] for c in range(5) for r in range(4)}
u |= {(j, i): v for (i, j), v in u.items()}              # each link is two arcs

def solve(cat):
    prob = pulp.LpProblem("min_cut", pulp.LpMinimize)
    y = {v: pulp.LpVariable(f"y_{v}", 0, 1, cat=cat) for v in range(1, 26)}   # 1: side of node 1
    x = {a: pulp.LpVariable(f"x_{a[0]}_{a[1]}", 0, 1, cat=cat) for a in u}   # 1: cut arc
    prob += pulp.lpSum(u[a] * x[a] for a in u)
    for (i, j) in u:
        prob += x[(i, j)] >= y[i] - y[j]
    prob += y[1] == 1
    prob += y[25] == 0
    prob.solve(pulp.HiGHS(msg=False, threads=1))
    return pulp.value(prob.objective)

for cat in ["Binary", "Continuous"]:
    print(f"{cat:10s} min cut {solve(cat):g}")`},

'cl-mst': {
  title:'The spanning tree with order numbers',
  what:'Picks one parent arc for each node but the root, node $1$, and uses order numbers to forbid a cycle.',
  try:'Remove the order-number rows. Predict what goes wrong.',
  out:"parent arcs: 24\nweight: 63.0",
  py:`import pulp

H = [[6,7,2,2], [9,1,7,2], [9,1,4,7], [1,3,7,9], [9,3,2,4]]
V = [[3,4,7,9], [1,2,2,5], [9,7,1,3], [6,4,1,2], [1,2,4,5]]
w = {(5*r + c + 1, 5*r + c + 2): H[r][c] for r in range(5) for c in range(4)}
w |= {(5*r + c + 1, 5*r + c + 6): V[c][r] for c in range(5) for r in range(4)}
w |= {(j, i): v for (i, j), v in w.items()}              # both directions
n, r = 25, 1                                              # nodes, root

prob = pulp.LpProblem("mst_mtz", pulp.LpMinimize)
x = {a: pulp.LpVariable(f"x_{a[0]}_{a[1]}", cat="Binary") for a in w}
o = {v: pulp.LpVariable(f"o_{v}", 2, n) for v in range(2, n + 1)}   # order numbers
prob += pulp.lpSum(w[a] * x[a] for a in w)
for v in range(1, n + 1):
    into = pulp.lpSum(x[a] for a in w if a[1] == v)
    prob += into == (0 if v == r else 1)                  # one parent each
for (i, j) in w:
    if i != r and j != r:
        prob += o[i] - o[j] + n * x[(i, j)] <= n - 1      # no cycle

prob.solve(pulp.HiGHS(msg=False, threads=1))
print("parent arcs:", sum(round(x[a].value()) for a in w))
print("weight:", pulp.value(prob.objective))`}

};
