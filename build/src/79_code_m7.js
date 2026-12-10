/* ==========================================================================
   Code for Module 7: network flow programs in Python.
   One entry a program, keyed by a short name. A program states the
   section's model in PuLP, solves it with HiGHS (pulp.HiGHS(msg=False,
   threads=1)), and prints the numbers the section computes. The data are
   the module's own: the running network, the transportation and assignment
   examples, and the graphs of Module 6 for section 7.4.
   `title`, `what` and `try` are student text and go through md(); the code
   is plain text. Each teaching section closes with a code page
   (`CODE_BANKS_M7`) that pages through its programs.
   verify/code_check.py runs every entry and compares what it prints with `out`.
   ========================================================================== */
const CODE_BANKS_M7 = {
  'm7-code-flowlp': ['mcf-labels', 'mcf-matrix', 'mcf-bound'],
  'm7-code-tu': ['tu-check', 'tu-side', 'tu-data'],
  'm7-code-transport': ['tp-plan', 'tp-assign', 'tp-lab'],
  'm7-code-classic': ['cl-sp', 'cl-mf', 'cl-cut', 'cl-mst']
};

const CODE_M7 = {

/* ------------------------------------------------------------ m7-code-flowlp ---- */
'mcf-labels': {
  title:'The running network from its arc labels',
  what:'States each arc as $[\\ell,u,c]$ and each node supply $b_i$, then writes one balance row per node. HiGHS returns the flow of least cost.',
  try:'Raise the capacity of $(C,E)$ from $3$ to $4$. Predict whether the cost falls.',
  out:"status: Optimal\nflows: AC=5 AD=1 BC=3 BE=1 CD=5 CE=3 DE=1\ncost: 43.0",
  py:`import pulp

# arc: (lower bound, capacity, unit cost); None means no capacity
arcs = {("A","C"): (0, None, 2), ("A","D"): (0, 4, 5), ("B","C"): (0, None, 1),
        ("B","E"): (1, None, 7), ("C","D"): (0, 5, 2), ("C","E"): (0, 3, 2),
        ("D","E"): (0, None, 2)}
b = {"A": 6, "B": 4, "C": 0, "D": -5, "E": -5}     # net supply of each node

prob = pulp.LpProblem("min_cost_flow", pulp.LpMinimize)
f = {a: pulp.LpVariable(f"f_{a[0]}{a[1]}", lowBound=l, upBound=u) for a, (l, u, c) in arcs.items()}
prob += pulp.lpSum(arcs[a][2] * f[a] for a in arcs)
for v in b:
    out = pulp.lpSum(f[a] for a in arcs if a[0] == v)    # flow leaving v
    inn = pulp.lpSum(f[a] for a in arcs if a[1] == v)    # flow entering v
    prob += out - inn == b[v]

prob.solve(pulp.HiGHS(msg=False, threads=1))
print("status:", pulp.LpStatus[prob.status])
print("flows:", " ".join(f"{i}{j}={f[(i, j)].value():g}" for (i, j) in arcs))
print("cost:", pulp.value(prob.objective))`},

'mcf-matrix': {
  title:'The model from its incidence matrix',
  what:'Builds the node–arc incidence matrix, prints it with $b$, and solves $N\\mathbf f=\\mathbf b$ with the bounds.',
  try:'Reverse the arc $(D,E)$ to $(E,D)$. Predict how its column changes.',
  out:"A  1  1  0  0  0  0  0  b = 6\nB  0  0  1  1  0  0  0  b = 4\nC -1  0 -1  0  1  1  0  b = 0\nD  0 -1  0  0 -1  0  1  b = -5\nE  0  0  0 -1  0 -1 -1  b = -5\nevery column sums to 0: True\ncost: 43.0",
  py:`import pulp

nodes = "ABCDE"
arcs = [("A","C"), ("A","D"), ("B","C"), ("B","E"), ("C","D"), ("C","E"), ("D","E")]
cost = [2, 5, 1, 7, 2, 2, 2]
low, cap = [0, 0, 0, 1, 0, 0, 0], [None, 4, None, None, 5, 3, None]
b = [6, 4, 0, -5, -5]

# incidence matrix: +1 at the tail of an arc, -1 at its head
N = [[(a[0] == v) - (a[1] == v) for a in arcs] for v in nodes]
for v, row in zip(nodes, N):
    print(v, " ".join(f"{e:2d}" for e in row), " b =", b[nodes.index(v)])
print("every column sums to 0:", all(sum(col) == 0 for col in zip(*N)))

prob = pulp.LpProblem("flow_from_matrix", pulp.LpMinimize)
f = [pulp.LpVariable(f"f{k}", low[k], cap[k]) for k in range(len(arcs))]
prob += pulp.lpSum(c * x for c, x in zip(cost, f))
for row, bi in zip(N, b):
    prob += pulp.lpSum(e * x for e, x in zip(row, f)) == bi    # one balance row per node
prob.solve(pulp.HiGHS(msg=False, threads=1))
print("cost:", pulp.value(prob.objective))`},

'mcf-bound': {
  title:'The effect of a lower bound',
  what:'Solves the running network twice: with the lower bound $1$ on $(B,E)$ and without it.',
  try:'Set the lower bound to $2$. Predict the new cost before you run it.',
  out:"lower bound on (B,E) = 1:  cost 43,  f_BE = 1\nlower bound on (B,E) = 0:  cost 42,  f_BE = 0",
  py:`import pulp

def solve(low_BE):
    # the running network; low_BE is the lower bound on arc (B,E)
    arcs = {("A","C"): (0, None, 2), ("A","D"): (0, 4, 5), ("B","C"): (0, None, 1),
            ("B","E"): (low_BE, None, 7), ("C","D"): (0, 5, 2), ("C","E"): (0, 3, 2),
            ("D","E"): (0, None, 2)}
    b = {"A": 6, "B": 4, "C": 0, "D": -5, "E": -5}
    prob = pulp.LpProblem("flow", pulp.LpMinimize)
    f = {a: pulp.LpVariable(f"f_{a[0]}{a[1]}", l, u) for a, (l, u, c) in arcs.items()}
    prob += pulp.lpSum(arcs[a][2] * f[a] for a in arcs)
    for v in b:
        prob += (pulp.lpSum(f[a] for a in arcs if a[0] == v)
                 - pulp.lpSum(f[a] for a in arcs if a[1] == v)) == b[v]
    prob.solve(pulp.HiGHS(msg=False, threads=1))
    return pulp.value(prob.objective), f[("B","E")].value()

for low in [1, 0]:
    z, fBE = solve(low)
    print(f"lower bound on (B,E) = {low}:  cost {z:g},  f_BE = {fBE:g}")`},

/* ------------------------------------------------------------ m7-code-tu ---- */
'tu-check': {
  title:'Testing total unimodularity',
  what:'Computes the determinant of every square submatrix of the incidence matrix, then solves the LP and tests every flow for integrality.',
  try:'Change one entry of the matrix to $2$. Predict which determinants appear.',
  out:"determinants found: [-1, 0, 1]  TU: True\nflows: [5.0, 1.0, 3.0, 1.0, 5.0, 3.0, 1.0]  all integral: True",
  py:`import itertools
import numpy as np, pulp

nodes = "ABCDE"
arcs = [("A","C"), ("A","D"), ("B","C"), ("B","E"), ("C","D"), ("C","E"), ("D","E")]
N = np.array([[(a[0] == v) - (a[1] == v) for a in arcs] for v in nodes])

# the determinant of every square submatrix
dets = set()
for k in range(1, len(nodes) + 1):
    for R in itertools.combinations(range(len(nodes)), k):
        for C in itertools.combinations(range(len(arcs)), k):
            dets.add(round(np.linalg.det(N[np.ix_(R, C)])))
print("determinants found:", sorted(dets), " TU:", dets <= {-1, 0, 1})

# the LP over this matrix: integral data, so an integral corner
cost, b = [2, 5, 1, 7, 2, 2, 2], [6, 4, 0, -5, -5]
low, cap = [0, 0, 0, 1, 0, 0, 0], [None, 4, None, None, 5, 3, None]
prob = pulp.LpProblem("tu", pulp.LpMinimize)
f = [pulp.LpVariable(f"f{k}", low[k], cap[k]) for k in range(len(arcs))]
prob += pulp.lpSum(c * x for c, x in zip(cost, f))
for row, bi in zip(N.tolist(), b):
    prob += pulp.lpSum(e * x for e, x in zip(row, f)) == bi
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
  what:'Solves the running network with $u_{CE}=3$ and with $u_{CE}=3.5$. The matrix is the same; only the data change.',
  try:'Try $u_{CE}=2.5$. Predict which flows become fractional.',
  out:"u_CE = 3: cost 43\n  AC=5 AD=1 BC=3 BE=1 CD=5 CE=3 DE=1\nu_CE = 3.5: cost 41.5\n  AC=5.5 AD=0.5 BC=3 BE=1 CD=5 CE=3.5 DE=0.5",
  py:`import pulp

def solve(u_CE):
    # the running network with capacity u_CE on arc (C,E)
    arcs = {("A","C"): (0, None, 2), ("A","D"): (0, 4, 5), ("B","C"): (0, None, 1),
            ("B","E"): (1, None, 7), ("C","D"): (0, 5, 2), ("C","E"): (0, u_CE, 2),
            ("D","E"): (0, None, 2)}
    b = {"A": 6, "B": 4, "C": 0, "D": -5, "E": -5}
    prob = pulp.LpProblem("flow", pulp.LpMinimize)
    f = {a: pulp.LpVariable(f"f_{a[0]}{a[1]}", l, u) for a, (l, u, c) in arcs.items()}
    prob += pulp.lpSum(arcs[a][2] * f[a] for a in arcs)
    for v in b:
        prob += (pulp.lpSum(f[a] for a in arcs if a[0] == v)
                 - pulp.lpSum(f[a] for a in arcs if a[1] == v)) == b[v]
    prob.solve(pulp.HiGHS(msg=False, threads=1))
    return " ".join(f"{i}{j}={f[(i, j)].value():g}" for (i, j) in arcs), pulp.value(prob.objective)

for u in [3, 3.5]:
    flows, z = solve(u)
    print(f"u_CE = {u}: cost {z:g}\\n  {flows}")`},

/* ------------------------------------------------------------ m7-code-transport ---- */
'tp-plan': {
  title:'A transportation plan',
  what:'States the balanced two-by-three problem with supply and demand rows and prints the optimal plan.',
  try:'Raise $c_{B3}$ from $7$ to $9$. Predict whether the plan changes.',
  out:"A 4 0 3\nB 0 3 2\ncost: 63.0",
  py:`import pulp

src, dst = ["A", "B"], ["1", "2", "3"]
s = {"A": 7, "B": 5}                        # supply of each warehouse
d = {"1": 4, "2": 3, "3": 5}                # demand of each site
c = {("A","1"): 4, ("A","2"): 6, ("A","3"): 8,
     ("B","1"): 5, ("B","2"): 3, ("B","3"): 7}

prob = pulp.LpProblem("transportation", pulp.LpMinimize)
x = {k: pulp.LpVariable(f"x_{k[0]}{k[1]}", lowBound=0) for k in c}
prob += pulp.lpSum(c[k] * x[k] for k in c)
for i in src:
    prob += pulp.lpSum(x[(i, j)] for j in dst) <= s[i]     # supply row
for j in dst:
    prob += pulp.lpSum(x[(i, j)] for i in src) == d[j]     # demand row

prob.solve(pulp.HiGHS(msg=False, threads=1))
for i in src:
    print(i, " ".join(f"{x[(i, j)].value():g}" for j in dst))
print("cost:", pulp.value(prob.objective))`},

'tp-assign': {
  title:'An assignment as an LP',
  what:'Solves the assignment with $0\\le x_{ij}\\le1$ and no integer variables, then prints every value the variables take.',
  try:'Lower $c_{C2}$ from $5$ to $3$. Predict the new assignment.',
  out:"values taken: [0.0, 1.0]\nassignment: A->2 B->1 C->3\ncost: 15.0",
  py:`import pulp

# interference cost; A may not use channel 3, so that pair has no variable
c = {("A","1"): 6, ("A","2"): 4,
     ("B","1"): 5, ("B","2"): 9, ("B","3"): 7,
     ("C","1"): 8, ("C","2"): 5, ("C","3"): 6}

prob = pulp.LpProblem("assignment", pulp.LpMinimize)
# 0 <= x <= 1, continuous: the LP relaxation of the binary model
x = {k: pulp.LpVariable(f"x_{k[0]}{k[1]}", 0, 1) for k in c}
prob += pulp.lpSum(c[k] * x[k] for k in c)
for i in "ABC":
    prob += pulp.lpSum(x[k] for k in c if k[0] == i) == 1   # one channel each
for j in "123":
    prob += pulp.lpSum(x[k] for k in c if k[1] == j) == 1   # one transmitter each

prob.solve(pulp.HiGHS(msg=False, threads=1))
print("values taken:", sorted({abs(x[k].value()) for k in c}))
print("assignment:", " ".join(f"{i}->{j}" for (i, j) in c if x[(i, j)].value() > 0.5))
print("cost:", pulp.value(prob.objective))`},

'tp-lab': {
  title:'Spare supply',
  what:'Solves the three-by-three problem of the laboratory, where supply exceeds demand, and prints the supply each source leaves unused.',
  try:'Cut the supply of $B$ from $6$ to $4$. Predict who serves site $2$.',
  out:"A 5 0 0   unused 3\nB 1 5 0   unused 0\nC 0 0 4   unused 1\ncost: 60.0",
  py:`import pulp

src, dst = "ABC", "123"
s = {"A": 8, "B": 6, "C": 5}                 # total supply 19
d = {"1": 6, "2": 5, "3": 4}                 # total demand 15
c = {("A","1"): 5, ("A","2"): 7, ("A","3"): 6, ("B","1"): 4, ("B","2"): 3,
     ("B","3"): 8, ("C","1"): 9, ("C","2"): 6, ("C","3"): 4}

prob = pulp.LpProblem("transportation", pulp.LpMinimize)
x = {k: pulp.LpVariable(f"x_{k[0]}{k[1]}", lowBound=0) for k in c}
prob += pulp.lpSum(c[k] * x[k] for k in c)
for i in src:
    prob += pulp.lpSum(x[(i, j)] for j in dst) <= s[i]
for j in dst:
    prob += pulp.lpSum(x[(i, j)] for i in src) == d[j]

prob.solve(pulp.HiGHS(msg=False, threads=1))
for i in src:
    sent = sum(x[(i, j)].value() for j in dst)
    print(i, " ".join(f"{x[(i, j)].value():g}" for j in dst), f"  unused {s[i] - sent:g}")
print("cost:", pulp.value(prob.objective))`},

/* ------------------------------------------------------------ m7-code-classic ---- */
'cl-sp': {
  title:'The shortest route as a flow',
  what:'Sends one unit from $A$ to $F$ on the directed network of Module 6. The arcs that carry it are the route.',
  try:'Change the delay of $(D,F)$ to $9$. Predict the new route and its length.',
  out:"arcs with flow 1: AB BC CD DF\nflows are 0 or 1: True\nlength: 13.0",
  py:`import pulp

# the directed network of Module 6, delays in ms
w = {("A","B"): 3, ("A","C"): 6, ("B","C"): 2, ("B","D"): 7, ("C","D"): 3,
     ("C","E"): 8, ("D","E"): 4, ("D","F"): 5, ("E","F"): 3}
b = {"A": 1, "B": 0, "C": 0, "D": 0, "E": 0, "F": -1}   # one unit from A to F

prob = pulp.LpProblem("shortest_route", pulp.LpMinimize)
f = {a: pulp.LpVariable(f"f_{a[0]}{a[1]}", lowBound=0) for a in w}
prob += pulp.lpSum(w[a] * f[a] for a in w)
for v in b:
    prob += (pulp.lpSum(f[a] for a in w if a[0] == v)
             - pulp.lpSum(f[a] for a in w if a[1] == v)) == b[v]

prob.solve(pulp.HiGHS(msg=False, threads=1))
print("arcs with flow 1:", " ".join(i + j for (i, j) in w if f[(i, j)].value() > 0.5))
print("flows are 0 or 1:", all(f[a].value() in (0, 1) for a in w))
print("length:", pulp.value(prob.objective))`},

'cl-mf': {
  title:'The maximum flow with a value variable',
  what:'Maximizes $F$ with $b_s=F$ and $b_t=-F$, then compares it with the capacity of one cut.',
  try:'Raise $u_{bt}$ from $4$ to $6$. Predict the new maximum flow.',
  out:"status: Optimal\nmax flow F: 12.0\ncut {s,a,b}: 12",
  py:`import pulp

u = {("s","a"): 6, ("s","b"): 8, ("a","b"): 3, ("a","c"): 5,
     ("b","c"): 3, ("b","t"): 4, ("c","t"): 9}

prob = pulp.LpProblem("max_flow", pulp.LpMaximize)
F = pulp.LpVariable("F", lowBound=0)                        # the flow value
f = {a: pulp.LpVariable(f"f_{a[0]}{a[1]}", 0, u[a]) for a in u}
prob += F
for v in "sabct":
    net = (pulp.lpSum(f[a] for a in u if a[0] == v)
           - pulp.lpSum(f[a] for a in u if a[1] == v))      # out minus in
    prob += net == (F if v == "s" else -F if v == "t" else 0)

prob.solve(pulp.HiGHS(msg=False, threads=1))
print("status:", pulp.LpStatus[prob.status])
print("max flow F:", F.value())
# a cut bounds every flow: X = {s, a, b}
print("cut {s,a,b}:", sum(u[a] for a in u if a[0] in "sab" and a[1] not in "sab"))`},

'cl-cut': {
  title:'The minimum cut, binary and relaxed',
  what:'Solves the minimum-cut program with binary variables and again with $0\\le x,y\\le1$.',
  try:'Drop the row $y_t=0$. Predict what the solver returns.',
  out:"Binary     min cut 11  s side: sab\nContinuous min cut 11  s side: sab",
  py:`import pulp

u = {("s","a"): 8, ("s","b"): 5, ("a","c"): 4, ("a","d"): 3,
     ("b","d"): 4, ("d","c"): 2, ("c","t"): 5, ("d","t"): 8}

def solve(cat):
    prob = pulp.LpProblem("min_cut", pulp.LpMinimize)
    y = {v: pulp.LpVariable(f"y_{v}", 0, 1, cat=cat) for v in "sabcdt"}   # 1: s side
    x = {a: pulp.LpVariable(f"x_{a[0]}{a[1]}", 0, 1, cat=cat) for a in u}  # 1: cut arc
    prob += pulp.lpSum(u[a] * x[a] for a in u)
    for (i, j) in u:
        prob += x[(i, j)] >= y[i] - y[j]
    prob += y["s"] == 1
    prob += y["t"] == 0
    prob.solve(pulp.HiGHS(msg=False, threads=1))
    side = "".join(v for v in "sabcdt" if y[v].value() > 0.5)
    return pulp.value(prob.objective), side

for cat in ["Binary", "Continuous"]:
    z, side = solve(cat)
    print(f"{cat:10s} min cut {z:g}  s side: {side}")`},

'cl-mst': {
  title:'The spanning tree with order numbers',
  what:'Picks one parent arc for each node but the root, and uses order numbers to forbid a cycle.',
  try:'Remove the order-number rows. Predict what goes wrong.',
  out:"parent arcs: AC BD CB DE EG GF\nweight: 17.0",
  py:`import pulp

E = {("A","B"): 4, ("A","C"): 2, ("B","C"): 1, ("B","D"): 5, ("C","D"): 8,
     ("C","F"): 10, ("D","E"): 2, ("D","F"): 6, ("E","G"): 4, ("F","G"): 3}
V, r = "ABCDEFG", "A"
n = len(V)
w = E | {(j, i): c for (i, j), c in E.items()}             # both directions

prob = pulp.LpProblem("mst_mtz", pulp.LpMinimize)
x = {a: pulp.LpVariable(f"x_{a[0]}{a[1]}", cat="Binary") for a in w}
o = {v: pulp.LpVariable(f"o_{v}", 2, n) for v in V if v != r}   # order numbers
prob += pulp.lpSum(w[a] * x[a] for a in w)
for v in V:
    into = pulp.lpSum(x[a] for a in w if a[1] == v)
    prob += into == (0 if v == r else 1)                     # one parent each
for (i, j) in w:
    if i != r and j != r:
        prob += o[i] - o[j] + n * x[(i, j)] <= n - 1          # no cycle

prob.solve(pulp.HiGHS(msg=False, threads=1))
print("parent arcs:", " ".join(i + j for (i, j) in sorted(w) if x[(i, j)].value() > 0.5))
print("weight:", pulp.value(prob.objective))`}

};
