/* ==========================================================================
   Code for Module 8: wireless routing models in Python.
   One entry a program, keyed by a short name. A program states the
   section's model in PuLP, solves it with HiGHS (pulp.HiGHS(msg=False,
   threads=1)), and prints the numbers the section computes. The data are
   the module's own: the energy model e_tx(d) = 5 + 10 d^alpha, e_rx = 5
   (uJ), the spoke S, A, D and the two-ring network of the laboratory.
   `title`, `what` and `try` are student text and go through md(); the code
   is plain text. Each teaching section closes with a code page
   (`CODE_BANKS_M8`) that pages through its programs.
   verify/code_check.py runs every entry and compares what it prints with `out`.
   ========================================================================== */
const CODE_BANKS_M8 = {
  'm8-code-energy': ['en-range', 'en-route', 'en-alpha'],
  'm8-code-minmax': ['mm-total', 'mm-epi', 'mm-compare'],
  'm8-code-life': ['lf-life', 'lf-thr', 'lf-hop', 'lf-band'],
  'm8-code-practice': ['pr-status', 'pr-unsplit', 'pr-time'],
  'm8-code-reproduce': ['rp-table', 'rp-sweep', 'rp-alpha']
};

const CODE_M8 = {

/* ------------------------------------------------------------ m8-code-energy ---- */
'en-range': {
  title:'The arc set of the two-ring network',
  what:'Places the sink and six nodes on two rings, keeps each arc within range $R=2$ that ends nearer the sink, and solves the least-total routing.',
  try:'Lower the range to $R=1.5$. Predict how many arcs are left.',
  out:"arcs: 9\nAS BS CS DA DS EB ES FC FS\nleast total energy: 150",
  py:`import math, pulp

ang = {"A": 90, "B": 210, "C": 330, "D": 90, "E": 210, "F": 330}
rad = {"A": 1, "B": 1, "C": 1, "D": 2, "E": 2, "F": 2}
pol = lambda r, a: (r * math.cos(math.radians(a)), r * math.sin(math.radians(a)))
pos = {v: pol(rad[v], a) for v, a in ang.items()}
pos["S"] = (0.0, 0.0)                       # the sink at the centre
R = 2                                       # maximum range
dist = lambda i, j: math.dist(pos[i], pos[j])
arcs = {(i, j): dist(i, j) for i in ang for j in pos
        if i != j and dist(i, j) <= R + 1e-9
        and dist(j, "S") < dist(i, "S") - 1e-9}
print("arcs:", len(arcs))
print(" ".join(sorted(i + j for i, j in arcs)))

prob = pulp.LpProblem("total", pulp.LpMinimize)
f = {a: pulp.LpVariable("f_" + a[0] + a[1], lowBound=0) for a in arcs}
cost = {a: 5 + 10 * arcs[a] ** 2 + (5 if a[1] != "S" else 0) for a in arcs}
prob += pulp.lpSum(cost[a] * f[a] for a in arcs)
for v in ang:                               # one packet a round leaves each node
    out = pulp.lpSum(f[a] for a in arcs if a[0] == v)
    prob += out - pulp.lpSum(f[a] for a in arcs if a[1] == v) == 1
prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"least total energy: {pulp.value(prob.objective):g}")`},

'en-route': {
  title:'The energy of each node on the spoke',
  what:'Writes $E_i$ as send cost on the arcs out plus receive cost on the arcs in, and solves the least-total routing of the spoke.',
  try:'Raise $e^{\\text{rx}}$ from $5$ to $15$. Predict whether $D$ still relays through $A$.',
  out:"status: Optimal\nf_DA = 1  f_AS = 2  f_DS = 0\nE_A = 35  E_D = 15  total = 50",
  py:`import pulp

d = {("D", "A"): 1, ("A", "S"): 1, ("D", "S"): 2}          # arc lengths
etx = {a: 5 + 10 * d[a] ** 2 for a in d}                   # transmit energy, uJ
erx = 5                                                    # receive energy, uJ
nodes = ["A", "D"]  # the sink S spends nothing

prob = pulp.LpProblem("total_energy", pulp.LpMinimize)
f = {a: pulp.LpVariable(f"f_{a[0]}{a[1]}", lowBound=0) for a in d}
E = {v: pulp.lpSum(etx[a] * f[a] for a in d if a[0] == v)
        + erx * pulp.lpSum(f[a] for a in d if a[1] == v) for v in nodes}
prob += pulp.lpSum(E.values())
for v in nodes:  # balance: one packet a round
    out = pulp.lpSum(f[a] for a in d if a[0] == v)
    prob += out - pulp.lpSum(f[a] for a in d if a[1] == v) == 1

prob.solve(pulp.HiGHS(msg=False, threads=1))
print("status:", pulp.LpStatus[prob.status])
print("  ".join(f"f_{i}{j} = {f[(i, j)].value():g}" for i, j in d))
print(f"E_A = {E['A'].value():g}  E_D = {E['D'].value():g}",
      f" total = {pulp.value(prob.objective):g}")`},

'en-alpha': {
  title:'The path-loss exponent decides the route',
  what:'Solves the least-total routing of the spoke for $\\alpha=1,2,3$. A small $\\alpha$ makes the long hop cheap.',
  try:'Set $\\varepsilon=4$ in place of $10$. Predict the smallest $\\alpha$ at which $D$ relays.',
  out:"alpha = 1: f_DA = 0  total = 40\nalpha = 2: f_DA = 1  total = 50\nalpha = 3: f_DA = 1  total = 50",
  py:`import pulp

d = {("D", "A"): 1, ("A", "S"): 1, ("D", "S"): 2}          # arc lengths
nodes = ["A", "D"]

def total(alpha):
    """Least total energy of the spoke for one path-loss exponent."""
    etx = {a: 5 + 10 * d[a] ** alpha for a in d}
    prob = pulp.LpProblem("total", pulp.LpMinimize)
    f = {a: pulp.LpVariable(f"f_{a[0]}{a[1]}", lowBound=0) for a in d}
    prob += pulp.lpSum((etx[a] + (5 if a[1] != "S" else 0)) * f[a] for a in d)
    for v in nodes:
        out = pulp.lpSum(f[a] for a in d if a[0] == v)
        prob += out - pulp.lpSum(f[a] for a in d if a[1] == v) == 1
    prob.solve(pulp.HiGHS(msg=False, threads=1))
    return f[("D", "A")].value(), pulp.value(prob.objective)

for alpha in [1, 2, 3]:
    x, z = total(alpha)
    print(f"alpha = {alpha}: f_DA = {x:g}  total = {z:g}")`},

/* ------------------------------------------------------------ m8-code-minmax ---- */
'mm-total': {
  title:'Least total energy on the two rings',
  what:'Solves the least-total routing of the laboratory network and prints the energy of each node. The inner ring carries the outer traffic.',
  try:'Remove the arc $(D,A)$. Predict the energy of $A$ and of $D$.',
  out:"total = 150\nA 35  B 35  C 35  D 15  E 15  F 15",
  py:`import pulp

inner, outer = ["A", "B", "C"], ["D", "E", "F"]
d = {}  # arc lengths of the three spokes
for a, o in zip(inner, outer):
    d[(a, "S")], d[(o, a)], d[(o, "S")] = 1, 1, 2
nodes = inner + outer

prob = pulp.LpProblem("total", pulp.LpMinimize)
f = {a: pulp.LpVariable(f"f_{a[0]}{a[1]}", lowBound=0) for a in d}
E = {v: pulp.lpSum((5 + 10 * d[a] ** 2) * f[a] for a in d if a[0] == v)
        + 5 * pulp.lpSum(f[a] for a in d if a[1] == v) for v in nodes}
prob += pulp.lpSum(E.values())
for v in nodes:
    out = pulp.lpSum(f[a] for a in d if a[0] == v)
    prob += out - pulp.lpSum(f[a] for a in d if a[1] == v) == 1

prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"total = {pulp.value(prob.objective):g}")
print("  ".join(f"{v} {round(E[v].value(), 6):g}" for v in nodes))`},

'mm-epi': {
  title:'Min-max energy with one added variable',
  what:'Adds the variable $E$ with $E_i\\le E$ for every node and minimizes $E$. Every node ends at the same energy.',
  try:'Drop the row $E_D\\le E$. Predict $E^{*}$ and the flow $f_{DA}$.',
  out:"E* = 27\nf_DA = 0.6  f_AS = 1.6  f_DS = 0.4\nE_A = 27  E_D = 27",
  py:`import pulp

d = {("D", "A"): 1, ("A", "S"): 1, ("D", "S"): 2}
nodes = ["A", "D"]

prob = pulp.LpProblem("min_max", pulp.LpMinimize)
f = {a: pulp.LpVariable(f"f_{a[0]}{a[1]}", lowBound=0) for a in d}
Emax = pulp.LpVariable("E", lowBound=0)                    # the epigraph variable
E = {v: pulp.lpSum((5 + 10 * d[a] ** 2) * f[a] for a in d if a[0] == v)
        + 5 * pulp.lpSum(f[a] for a in d if a[1] == v) for v in nodes}
prob += Emax
for v in nodes:
    out = pulp.lpSum(f[a] for a in d if a[0] == v)
    prob += out - pulp.lpSum(f[a] for a in d if a[1] == v) == 1
    prob += E[v] <= Emax  # every node below the bound

prob.solve(pulp.HiGHS(msg=False, threads=1))
r = lambda v: round(v, 6)
print(f"E* = {r(Emax.value()):g}")
print("  ".join(f"f_{i}{j} = {r(f[(i, j)].value()):g}" for i, j in d))
print(f"E_A = {r(E['A'].value()):g}  E_D = {r(E['D'].value()):g}")`},

'mm-compare': {
  title:'Total against peak',
  what:'Solves the spoke under both objectives and prints the total and the peak energy of each routing.',
  try:'Change the long hop to $d_{DS}=1.5$. Predict which objective changes its routing.',
  out:"total:  sum = 50  peak = 35\nminmax: sum = 54  peak = 27",
  py:`import pulp

d = {("D", "A"): 1, ("A", "S"): 1, ("D", "S"): 2}
nodes = ["A", "D"]

def route(obj):
    """Solve the spoke for one objective; return the total and the peak energy."""
    prob = pulp.LpProblem(obj, pulp.LpMinimize)
    f = {a: pulp.LpVariable(f"f_{a[0]}{a[1]}", lowBound=0) for a in d}
    Emax = pulp.LpVariable("E", lowBound=0)
    E = {v: pulp.lpSum((5 + 10 * d[a] ** 2) * f[a] for a in d if a[0] == v)
            + 5 * pulp.lpSum(f[a] for a in d if a[1] == v) for v in nodes}
    prob += pulp.lpSum(E.values()) if obj == "total" else Emax
    for v in nodes:
        out = pulp.lpSum(f[a] for a in d if a[0] == v)
        prob += out - pulp.lpSum(f[a] for a in d if a[1] == v) == 1
        prob += E[v] <= Emax
    prob.solve(pulp.HiGHS(msg=False, threads=1))
    e = [E[v].value() for v in nodes]
    return round(sum(e), 6), round(max(e), 6)

for obj in ["total", "minmax"]:
    s, p = route(obj)
    print(f"{obj + ':':7} sum = {s:g}  peak = {p:g}")`},

/* ------------------------------------------------------------ m8-code-life ---- */
'lf-life': {
  title:'Maximum lifetime of the spoke',
  what:'Each node makes $T$ packets over the lifetime and spends at most $E_0=270$. HiGHS maximizes $T$.',
  try:'Give $A$ a battery of $540$ and keep $270$ for $D$. Predict whether $T^{*}$ doubles.',
  out:"T* = 10\nf_DA = 6  f_AS = 16  f_DS = 4",
  py:`import pulp

d = {("D", "A"): 1, ("A", "S"): 1, ("D", "S"): 2}
nodes, E0 = ["A", "D"], 270  # battery of each node, uJ

prob = pulp.LpProblem("lifetime", pulp.LpMaximize)
f = {a: pulp.LpVariable(f"f_{a[0]}{a[1]}", lowBound=0) for a in d}
T = pulp.LpVariable("T", lowBound=0)  # rounds until the first battery is empty
prob += T
for v in nodes:
    out = pulp.lpSum(f[a] for a in d if a[0] == v)
    inn = pulp.lpSum(f[a] for a in d if a[1] == v)
    prob += out - inn == T  # T packets over the lifetime
    send = pulp.lpSum((5 + 10 * d[a] ** 2) * f[a] for a in d if a[0] == v)
    prob += send + 5 * inn <= E0

prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"T* = {round(T.value(), 6):g}")
print("  ".join(f"f_{i}{j} = {round(f[(i, j)].value(), 6):g}" for i, j in d))`},

'lf-thr': {
  title:'Maximum common rate',
  what:'Every node sends at the rate $\\lambda\\le1$ with a budget of $13.5$ a round. HiGHS maximizes $\\lambda$.',
  try:'Raise the budget to $40$. Predict $\\lambda^{*}$.',
  out:"lambda* = 0.5\ndelivered a round = 1",
  py:`import pulp

d = {("D", "A"): 1, ("A", "S"): 1, ("D", "S"): 2}
nodes, E0 = ["A", "D"], 13.5                               # budget a round, uJ

prob = pulp.LpProblem("throughput", pulp.LpMaximize)
f = {a: pulp.LpVariable(f"f_{a[0]}{a[1]}", lowBound=0) for a in d}
lam = pulp.LpVariable("lam", lowBound=0, upBound=1)        # the common rate
prob += lam
for v in nodes:
    out = pulp.lpSum(f[a] for a in d if a[0] == v)
    inn = pulp.lpSum(f[a] for a in d if a[1] == v)
    prob += out - inn == lam  # lambda packets a round
    send = pulp.lpSum((5 + 10 * d[a] ** 2) * f[a] for a in d if a[0] == v)
    prob += send + 5 * inn <= E0

prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"lambda* = {round(lam.value(), 6):g}")
print(f"delivered a round = {round(len(nodes) * lam.value(), 6):g}")`},

'lf-hop': {
  title:'Hop count with and without a budget',
  what:'Minimizes $\\sum f_{ij}$, the total hop count, for a budget that does not bind and for $E_0=30$.',
  try:'Set the budget to $25$. Predict the status.',
  out:"E0 = 100: hops = 2  f_DA = 0\nE0 = 30: hops = 2.5  f_DA = 0.5",
  py:`import pulp

d = {("D", "A"): 1, ("A", "S"): 1, ("D", "S"): 2}
nodes = ["A", "D"]

def hops(E0):
    """Least hop count of the spoke under an energy budget E0 a round."""
    prob = pulp.LpProblem("hops", pulp.LpMinimize)
    f = {a: pulp.LpVariable(f"f_{a[0]}{a[1]}", lowBound=0) for a in d}
    prob += pulp.lpSum(f.values())  # every arc counts one hop
    for v in nodes:
        inn = pulp.lpSum(f[a] for a in d if a[1] == v)
        prob += pulp.lpSum(f[a] for a in d if a[0] == v) - inn == 1
        send = pulp.lpSum((5 + 10 * d[a] ** 2) * f[a] for a in d if a[0] == v)
        prob += send + 5 * inn <= E0
    prob.solve(pulp.HiGHS(msg=False, threads=1))
    return pulp.value(prob.objective), f[("D", "A")].value()

for E0 in [100, 30]:
    h, x = hops(E0)
    print(f"E0 = {E0}: hops = {round(h, 6):g}  f_DA = {round(x, 6):g}")`},

'lf-band': {
  title:'Lifetime with a bandwidth limit',
  what:'Caps each long hop at $B=0.25$ packet a round, so $f_{ij}\\le T\\,B_{ij}$ over the lifetime. The relays take more load and $T^{*}$ falls.',
  try:'Raise the cap to $B=0.5$. Predict $T^{*}$.',
  out:"T* = 9\nf_DS = 2.25 on each long hop",
  py:`import pulp

inner, outer, E0, B = ["A", "B", "C"], ["D", "E", "F"], 270, 0.25
d = {}
for a, o in zip(inner, outer):
    d[(a, "S")], d[(o, a)], d[(o, "S")] = 1, 1, 2
nodes = inner + outer

prob = pulp.LpProblem("lifetime_bandwidth", pulp.LpMaximize)
f = {a: pulp.LpVariable(f"f_{a[0]}{a[1]}", lowBound=0) for a in d}
T = pulp.LpVariable("T", lowBound=0)
prob += T
for v in nodes:
    inn = pulp.lpSum(f[a] for a in d if a[1] == v)
    prob += pulp.lpSum(f[a] for a in d if a[0] == v) - inn == T
    send = pulp.lpSum((5 + 10 * d[a] ** 2) * f[a] for a in d if a[0] == v)
    prob += send + 5 * inn <= E0
for a in d:
    if d[a] == 2:
        prob += f[a] <= B * T  # B packets a round on a long hop

prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"T* = {round(T.value(), 6):g}")
print(f"f_DS = {round(f[('D', 'S')].value(), 6):g} on each long hop")`},

/* ------------------------------------------------------------ m8-code-practice ---- */
'pr-status': {
  title:'Read the status first',
  what:'Solves two models with the budget $E_0=20$. The throughput model is optimal. The hop-count model is infeasible, since no routing keeps both nodes under $20$.',
  try:'Set $E_0=27$. Predict both statuses.',
  out:"throughput: Optimal  lambda = 0.740741\nhop count: Infeasible",
  py:`import pulp

d = {("D", "A"): 1, ("A", "S"): 1, ("D", "S"): 2}
nodes, E0 = ["A", "D"], 20

def model(kind):
    """The throughput or hop-count model of the spoke under the budget E0."""
    thr = kind == "throughput"
    prob = pulp.LpProblem(kind, pulp.LpMaximize if thr else pulp.LpMinimize)
    f = {a: pulp.LpVariable(f"f_{a[0]}{a[1]}", lowBound=0) for a in d}
    lam = pulp.LpVariable("lam", lowBound=0, upBound=1)
    prob += lam if thr else pulp.lpSum(f.values())
    for v in nodes:
        inn = pulp.lpSum(f[a] for a in d if a[1] == v)
        out = pulp.lpSum(f[a] for a in d if a[0] == v)
        prob += out - inn == (lam if thr else 1)
        send = pulp.lpSum((5 + 10 * d[a] ** 2) * f[a] for a in d if a[0] == v)
        prob += send + 5 * inn <= E0
    prob.solve(pulp.HiGHS(msg=False, threads=1))
    return pulp.LpStatus[prob.status], lam.value()

st, lam = model("throughput")
print(f"throughput: {st}  lambda = {round(lam, 6)}")
print("hop count:", model("hops")[0])`},

'pr-unsplit': {
  title:'Unsplittable packets need integers',
  what:'Solves min-max energy on the spoke twice: with a split flow, and with the packet of $D$ on one route ($f_{DA}$ binary). The integer peak is higher.',
  try:'Allow $D$ to send two half packets: make $2f_{DA}$ an integer. Predict the peak.',
  out:"split packets: E* = 27\none route each: E* = 35",
  py:`import pulp

d = {("D", "A"): 1, ("A", "S"): 1, ("D", "S"): 2}
nodes = ["A", "D"]

def minmax(cat):
    """Min-max energy of the spoke; cat is 'Continuous' or 'Integer'."""
    prob = pulp.LpProblem("min_max", pulp.LpMinimize)
    f = {a: pulp.LpVariable(f"f_{a[0]}{a[1]}", lowBound=0, cat=cat) for a in d}
    Emax = pulp.LpVariable("E", lowBound=0)
    prob += Emax
    for v in nodes:
        inn = pulp.lpSum(f[a] for a in d if a[1] == v)
        prob += pulp.lpSum(f[a] for a in d if a[0] == v) - inn == 1
        send = pulp.lpSum((5 + 10 * d[a] ** 2) * f[a] for a in d if a[0] == v)
        prob += send + 5 * inn <= Emax
    prob.solve(pulp.HiGHS(msg=False, threads=1))
    return round(Emax.value(), 6)

print("split packets: E* =", f"{minmax('Continuous'):g}")
print("one route each: E* =", f"{minmax('Integer'):g}")`},

'pr-time': {
  title:'A time limit and the solution status',
  what:'Solves the one-route min-max model on the two rings with a time limit of $10$ s. It prints the status and the solution status: only Optimal Solution Found means the optimum is proved.',
  try:'Set the time limit to $0.001$ s. Predict which line can change.',
  out:"status: Optimal\nsolution: Optimal Solution Found\nE* = 35",
  py:`import pulp

inner, outer = ["A", "B", "C"], ["D", "E", "F"]
d = {}
for a, o in zip(inner, outer):
    d[(a, "S")], d[(o, a)], d[(o, "S")] = 1, 1, 2
nodes = inner + outer

prob = pulp.LpProblem("min_max_one_route", pulp.LpMinimize)
f = {a: pulp.LpVariable(f"f_{a[0]}{a[1]}", lowBound=0, cat="Integer") for a in d}
Emax = pulp.LpVariable("E", lowBound=0)
prob += Emax
for v in nodes:
    inn = pulp.lpSum(f[a] for a in d if a[1] == v)
    prob += pulp.lpSum(f[a] for a in d if a[0] == v) - inn == 1
    send = pulp.lpSum((5 + 10 * d[a] ** 2) * f[a] for a in d if a[0] == v)
    prob += send + 5 * inn <= Emax

solver = pulp.HiGHS(msg=False, threads=1)
solver.timeLimit = 10                                        # seconds
prob.solve(solver)
print("status:", pulp.LpStatus[prob.status])
# 'Solution Found' means a feasible point that is not proved optimal
print("solution:", pulp.LpSolution[prob.sol_status])
print(f"E* = {round(Emax.value(), 6):g}")`},

/* ------------------------------------------------------------ m8-code-reproduce ---- */
'rp-table': {
  title:'From the extraction table to code',
  what:'Writes the extraction table as Python data, builds the lifetime model from it, and compares $T^{*}$ with the reported value $10$.',
  try:'Change the unit of $E_0$ to mJ by writing $0.27$. Predict the printed gap.',
  out:"T* = 10\nreported = 10, gap = 0",
  py:`import pulp

table = {"arcs": {("D", "A"): 1, ("A", "S"): 1, ("D", "S"): 2},   # sets and d_ij
         "nodes": ["A", "D"], "eel": 5, "eps": 10, "alpha": 2,     # uJ, uJ/d^a, -
         "E0": 270, "reported_T": 10}                              # battery, uJ
d, t = table["arcs"], table

prob = pulp.LpProblem("lifetime", pulp.LpMaximize)
f = {a: pulp.LpVariable(f"f_{a[0]}{a[1]}", lowBound=0) for a in d}
T = pulp.LpVariable("T", lowBound=0)
prob += T
for v in t["nodes"]:
    inn = pulp.lpSum(f[a] for a in d if a[1] == v)
    prob += pulp.lpSum(f[a] for a in d if a[0] == v) - inn == T
    e = {a: t["eel"] + t["eps"] * d[a] ** t["alpha"] for a in d}  # e_tx
    send = pulp.lpSum(e[a] * f[a] for a in d if a[0] == v)
    prob += send + t["eel"] * inn <= t["E0"]

prob.solve(pulp.HiGHS(msg=False, threads=1))
T_star = round(T.value(), 6)
print("T* =", f"{T_star:g}")
print(f"reported = {t['reported_T']}, gap = {abs(T_star - t['reported_T']):g}")`},

'rp-sweep': {
  title:'Vary one parameter: the battery',
  what:'Solves the lifetime model for three batteries $E_0$. The lifetime grows in proportion, as $T^{*}=E_0/E^{*}$ says.',
  try:'Add a bandwidth limit $f_{DS}\\le0.25\\,T$. Predict whether $T^{*}$ is still proportional to $E_0$.',
  out:"E0 = 135: T* = 5\nE0 = 270: T* = 10\nE0 = 540: T* = 20",
  py:`import pulp

d = {("D", "A"): 1, ("A", "S"): 1, ("D", "S"): 2}
nodes = ["A", "D"]

def lifetime(E0):
    """Maximum lifetime of the spoke for a battery of E0 uJ."""
    prob = pulp.LpProblem("lifetime", pulp.LpMaximize)
    f = {a: pulp.LpVariable(f"f_{a[0]}{a[1]}", lowBound=0) for a in d}
    T = pulp.LpVariable("T", lowBound=0)
    prob += T
    for v in nodes:
        inn = pulp.lpSum(f[a] for a in d if a[1] == v)
        prob += pulp.lpSum(f[a] for a in d if a[0] == v) - inn == T
        send = pulp.lpSum((5 + 10 * d[a] ** 2) * f[a] for a in d if a[0] == v)
        prob += send + 5 * inn <= E0
    prob.solve(pulp.HiGHS(msg=False, threads=1))
    return round(T.value(), 6)

for E0 in [135, 270, 540]:
    print(f"E0 = {E0}: T* = {lifetime(E0):g}")`},

'rp-alpha': {
  title:'Vary one parameter: the path-loss exponent',
  what:'Solves the lifetime model for $\\alpha=2,3,4$. A larger $\\alpha$ makes the long hop dearer, so more traffic goes through $A$ and the lifetime falls.',
  try:'Predict the share of the packet of $D$ that goes through $A$ when $\\alpha=2$.',
  out:"alpha = 2: T* = 10.000  share via A = 0.600\nalpha = 3: T* = 8.836  share via A = 0.778\nalpha = 4: T* = 8.270  share via A = 0.882",
  py:`import pulp

d = {("D", "A"): 1, ("A", "S"): 1, ("D", "S"): 2}
nodes, E0 = ["A", "D"], 270

def lifetime(alpha):
    """Maximum lifetime of the spoke, and the share of D's packets via A."""
    prob = pulp.LpProblem("lifetime", pulp.LpMaximize)
    f = {a: pulp.LpVariable(f"f_{a[0]}{a[1]}", lowBound=0) for a in d}
    T = pulp.LpVariable("T", lowBound=0)
    prob += T
    for v in nodes:
        inn = pulp.lpSum(f[a] for a in d if a[1] == v)
        prob += pulp.lpSum(f[a] for a in d if a[0] == v) - inn == T
        send = pulp.lpSum((5 + 10 * d[a] ** alpha) * f[a] for a in d if a[0] == v)
        prob += send + 5 * inn <= E0
    prob.solve(pulp.HiGHS(msg=False, threads=1))
    return T.value(), f[("D", "A")].value() / T.value()

for alpha in [2, 3, 4]:
    T, share = lifetime(alpha)
    print(f"alpha = {alpha}: T* = {T:.3f}  share via A = {share:.3f}")`}

};
