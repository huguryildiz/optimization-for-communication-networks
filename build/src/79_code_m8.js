/* ==========================================================================
   Code for Module 8: wireless routing models in Python.
   One entry a program, keyed by a short name. A program states the
   section's model in PuLP, solves it with HiGHS (pulp.HiGHS(msg=False,
   threads=1)), and prints the numbers the section computes. Every program
   builds the network of the teaching scenes in code: the sink 1 at the
   origin and three rings of six nodes (radius 1.2, 2.2, 3.2; first angle
   0, 30, 15 degrees, then every 60), an arc for every ordered pair within
   R_max = 1.5, 60 arcs sorted by tail and head. Energies are in nJ:
   e_tx = 50 + 0.01 d^2, e_rx = 50, and the sink spends nothing. A program
   whose bandwidth binds or belongs to the model carries the 60-character
   bandwidth string of NET8.W19 (build/src/77_labs_m8.js) and maps it onto
   the sorted arc list. Only values shared by every optimal routing are
   printed, since several optima tie.
   `title`, `what` and `try` are student text and go through md(); the code
   is plain text. Each teaching section closes with a code page
   (`CODE_BANKS_M8`) that pages through its programs.
   verify/code_check.py runs every entry and compares what it prints with `out`.
   ========================================================================== */
const CODE_BANKS_M8 = {
  'm8-code-energy': ['en-range', 'en-packet', 'en-balance'],
  'm8-code-minmax': ['mm-total', 'mm-hot', 'mm-epi', 'mm-both'],
  'm8-code-life': ['lf-life', 'lf-thr', 'lf-hop', 'lf-ratio'],
  'm8-code-practice': ['pr-status', 'pr-units', 'pr-time'],
  'm8-code-reproduce': ['rp-table', 'rp-small', 'rp-sweep', 'rp-alpha']
};

const CODE_M8 = {

/* ------------------------------------------------------------ m8-code-energy ---- */
'en-range': {
  title:'The arc set within range',
  what:'Places the sink and three rings of six nodes, and keeps every ordered pair within $R_{\\max}=1.5$ as an arc. HiGHS then finds the fewest hops from node $9$ to the sink.',
  try:'Raise the range to $R_{\\max}=2.3$. Predict the hop count of node $9$.',
  out:"arcs: 60  links: 30\nlengths: [1.2, 1.216, 1.307]\n(9, 1) is an arc: False\nhops from node 9: 2",
  py:`import math, pulp

pos = {1: (0.0, 0.0)}  # the sink 1 at the centre
for v in range(2, 20):  # rings of six: nodes 2-7, 8-13, 14-19
    r, k = divmod(v - 2, 6)  # ring index and place on the ring
    rad, t = [1.2, 2.2, 3.2][r], math.radians([0, 30, 15][r] + 60 * k)
    pos[v] = (rad * math.cos(t), rad * math.sin(t))
d = lambda i, j: math.dist(pos[i], pos[j])
A = [(i, j) for i in pos for j in pos if i != j and d(i, j) <= 1.5]  # R_max = 1.5
print("arcs:", len(A), " links:", len(A) // 2)
print("lengths:", sorted({round(d(i, j), 3) for i, j in A}))
print("(9, 1) is an arc:", (9, 1) in A)

prob = pulp.LpProblem("hops", pulp.LpMinimize)  # fewest hops for the packet of node 9
f = {a: pulp.LpVariable(f"f_{a[0]}_{a[1]}", lowBound=0) for a in A}
prob += pulp.lpSum(f.values())  # every arc used counts one hop
for v in pos:  # one packet leaves node 9 and ends at the sink
    out = pulp.lpSum(f[a] for a in A if a[0] == v)
    prob += out - pulp.lpSum(f[a] for a in A if a[1] == v) == {9: 1, 1: -1}.get(v, 0)
prob.solve(pulp.HiGHS(msg=False, threads=1))
print("hops from node 9:", round(pulp.value(prob.objective)))`},

'en-packet': {
  title:'The energy of one packet',
  what:'Writes $E_i$ as send cost on the arcs out plus receive cost on the arcs in. HiGHS then routes the packet of node $14$ at the least energy.',
  try:'Give the sink $1$ an energy row as well. Predict the energy of the packet.',
  out:"arcs used: 3\nenergy: 250.0463 nJ",
  py:`import math, pulp

pos = {1: (0.0, 0.0)}  # the sink 1 at the centre
for v in range(2, 20):  # rings of six: nodes 2-7, 8-13, 14-19
    r, k = divmod(v - 2, 6)  # ring index and place on the ring
    rad, t = [1.2, 2.2, 3.2][r], math.radians([0, 30, 15][r] + 60 * k)
    pos[v] = (rad * math.cos(t), rad * math.sin(t))
A = [(i, j) for i in pos for j in pos if i != j and math.dist(pos[i], pos[j]) <= 1.5]
etx = {(i, j): 50 + 0.01 * math.dist(pos[i], pos[j]) ** 2 for i, j in A}  # send, nJ

prob = pulp.LpProblem("one_packet", pulp.LpMinimize)
f = {a: pulp.LpVariable(f"f_{a[0]}_{a[1]}", lowBound=0) for a in A}
E = {v: pulp.lpSum(etx[a] * f[a] for a in A if a[0] == v)  # send on every arc out
        + 50 * pulp.lpSum(f[a] for a in A if a[1] == v)  # receive on every arc in
     for v in range(2, 20)}  # the sink 1 has no energy row
prob += pulp.lpSum(E.values())
for v in pos:  # one packet leaves node 14 and ends at the sink
    out = pulp.lpSum(f[a] for a in A if a[0] == v)
    prob += out - pulp.lpSum(f[a] for a in A if a[1] == v) == {14: 1, 1: -1}.get(v, 0)
prob.solve(pulp.HiGHS(msg=False, threads=1))
print("arcs used:", sum(f[a].value() > 0.5 for a in A))
print(f"energy: {pulp.value(prob.objective):.4f} nJ")`},

'en-balance': {
  title:'The redundant sink row',
  what:'Solves the least-total model twice, with the balance row of the sink and without it. The rows add to zero, so both give the same answer.',
  try:'Set the right side of the sink row to $-17$. Predict the status of the first model.',
  out:"sink row kept: Optimal, total 2700.553 nJ\nsink row dropped: Optimal, total 2700.553 nJ",
  py:`import math, pulp

pos = {1: (0.0, 0.0)}  # the sink 1 at the centre
for v in range(2, 20):  # rings of six: nodes 2-7, 8-13, 14-19
    r, k = divmod(v - 2, 6)  # ring index and place on the ring
    rad, t = [1.2, 2.2, 3.2][r], math.radians([0, 30, 15][r] + 60 * k)
    pos[v] = (rad * math.cos(t), rad * math.sin(t))
A = [(i, j) for i in pos for j in pos if i != j and math.dist(pos[i], pos[j]) <= 1.5]
etx = {(i, j): 50 + 0.01 * math.dist(pos[i], pos[j]) ** 2 for i, j in A}  # send, nJ

def solve(sink_row):
    """Least total energy, with or without the balance row of the sink."""
    prob = pulp.LpProblem("total", pulp.LpMinimize)
    f = {a: pulp.LpVariable(f"f_{a[0]}_{a[1]}", lowBound=0) for a in A}
    prob += pulp.lpSum((etx[a] + (50 if a[1] != 1 else 0)) * f[a] for a in A)
    for v in pos if sink_row else range(2, 20):  # one packet a node, 18 into the sink
        out = pulp.lpSum(f[a] for a in A if a[0] == v)
        prob += out - pulp.lpSum(f[a] for a in A if a[1] == v) == (1 if v != 1 else -18)
    prob.solve(pulp.HiGHS(msg=False, threads=1))
    return pulp.LpStatus[prob.status], pulp.value(prob.objective)

for row in [True, False]:
    st, z = solve(row)
    print(f"sink row {'kept' if row else 'dropped'}: {st}, total {z:.3f} nJ")`},

/* ------------------------------------------------------------ m8-code-minmax ---- */
'mm-total': {
  title:'Least total energy',
  what:'Solves the least-total model and prints only values that every optimal routing shares. The bandwidth rows are left out: every $B_{ij}$ is at least $11$, and no arc needs more than $5$.',
  try:'Raise $e^{\\text{rx}}$ from $50$ to $60$ nJ. Predict $z^{*}$.',
  out:"z* = 2700.553 nJ\nring 1 together: 1500.259\neach ring-2 node: 150.034  each ring-3 node: 50.015",
  py:`import math, pulp

pos = {1: (0.0, 0.0)}  # the sink 1 at the centre
for v in range(2, 20):  # rings of six: nodes 2-7, 8-13, 14-19
    r, k = divmod(v - 2, 6)  # ring index and place on the ring
    rad, t = [1.2, 2.2, 3.2][r], math.radians([0, 30, 15][r] + 60 * k)
    pos[v] = (rad * math.cos(t), rad * math.sin(t))
A = [(i, j) for i in pos for j in pos if i != j and math.dist(pos[i], pos[j]) <= 1.5]
etx = {(i, j): 50 + 0.01 * math.dist(pos[i], pos[j]) ** 2 for i, j in A}  # send, nJ

prob = pulp.LpProblem("total", pulp.LpMinimize)
f = {a: pulp.LpVariable(f"f_{a[0]}_{a[1]}", lowBound=0) for a in A}
E = {v: pulp.lpSum(etx[a] * f[a] for a in A if a[0] == v)  # send on every arc out
        + 50 * pulp.lpSum(f[a] for a in A if a[1] == v)  # receive on every arc in
     for v in range(2, 20)}  # the sink 1 has no energy row
prob += pulp.lpSum(E.values())
for v in E:  # one packet a round leaves each node
    out = pulp.lpSum(f[a] for a in A if a[0] == v)
    prob += out - pulp.lpSum(f[a] for a in A if a[1] == v) == 1
prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"z* = {pulp.value(prob.objective):.3f} nJ")
print(f"ring 1 together: {sum(E[v].value() for v in range(2, 8)):.3f}")
print(f"each ring-2 node: {E[8].value():.3f}  each ring-3 node: {E[14].value():.3f}")`},

'mm-hot': {
  title:'A hotspot at the least total',
  what:'Stops ring $2$ from sending to nodes $3$, $5$ and $7$, and solves the least-total model again. The total stays $2700.553$ nJ, but nodes $2$, $4$ and $6$ become hotspots.',
  try:'Forbid nodes $2$, $4$ and $6$ instead. Predict the ring-$1$ energies.',
  out:"total: 2700.553 nJ\nring 1: [450.072, 50.0144, 450.072, 50.0144, 450.072, 50.0144]",
  py:`import math, pulp

pos = {1: (0.0, 0.0)}  # the sink 1 at the centre
for v in range(2, 20):  # rings of six: nodes 2-7, 8-13, 14-19
    r, k = divmod(v - 2, 6)  # ring index and place on the ring
    rad, t = [1.2, 2.2, 3.2][r], math.radians([0, 30, 15][r] + 60 * k)
    pos[v] = (rad * math.cos(t), rad * math.sin(t))
A = [(i, j) for i in pos for j in pos if i != j and math.dist(pos[i], pos[j]) <= 1.5]
etx = {(i, j): 50 + 0.01 * math.dist(pos[i], pos[j]) ** 2 for i, j in A}  # send, nJ

prob = pulp.LpProblem("hotspot", pulp.LpMinimize)
f = {a: pulp.LpVariable(f"f_{a[0]}_{a[1]}", lowBound=0) for a in A}
E = {v: pulp.lpSum(etx[a] * f[a] for a in A if a[0] == v)  # send on every arc out
        + 50 * pulp.lpSum(f[a] for a in A if a[1] == v)  # receive on every arc in
     for v in range(2, 20)}
prob += pulp.lpSum(E.values())  # least total energy
for v in E:
    out = pulp.lpSum(f[a] for a in A if a[0] == v)
    prob += out - pulp.lpSum(f[a] for a in A if a[1] == v) == 1
for i, j in A:  # ring 2 may not send to nodes 3, 5, 7
    if 8 <= i <= 13 and j in (3, 5, 7):
        prob += f[(i, j)] == 0
prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"total: {pulp.value(prob.objective):.3f} nJ")
print("ring 1:", [round(E[v].value(), 4) for v in range(2, 8)])`},

'mm-epi': {
  title:'Min-max energy with one added variable',
  what:'Adds the variable $E$ with $E_i\\le E$ for every node and minimizes $E$. Every ring-$1$ node ends at the bound $250.0432$ nJ.',
  try:'Drop the row $E_2\\le E$. Predict $E^{*}$ and the energy of node $2$.',
  out:"E* = 250.0432 nJ\nring 1: [250.0432, 250.0432, 250.0432, 250.0432, 250.0432, 250.0432]",
  py:`import math, pulp

pos = {1: (0.0, 0.0)}  # the sink 1 at the centre
for v in range(2, 20):  # rings of six: nodes 2-7, 8-13, 14-19
    r, k = divmod(v - 2, 6)  # ring index and place on the ring
    rad, t = [1.2, 2.2, 3.2][r], math.radians([0, 30, 15][r] + 60 * k)
    pos[v] = (rad * math.cos(t), rad * math.sin(t))
A = [(i, j) for i in pos for j in pos if i != j and math.dist(pos[i], pos[j]) <= 1.5]
etx = {(i, j): 50 + 0.01 * math.dist(pos[i], pos[j]) ** 2 for i, j in A}  # send, nJ

prob = pulp.LpProblem("min_max", pulp.LpMinimize)
f = {a: pulp.LpVariable(f"f_{a[0]}_{a[1]}", lowBound=0) for a in A}
Emax = pulp.LpVariable("E")  # the epigraph variable
E = {v: pulp.lpSum(etx[a] * f[a] for a in A if a[0] == v)  # send on every arc out
        + 50 * pulp.lpSum(f[a] for a in A if a[1] == v)  # receive on every arc in
     for v in range(2, 20)}
prob += Emax
for v in E:
    out = pulp.lpSum(f[a] for a in A if a[0] == v)
    prob += out - pulp.lpSum(f[a] for a in A if a[1] == v) == 1
    prob += E[v] <= Emax  # every node below the bound
prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"E* = {Emax.value():.4f} nJ")
print("ring 1:", [round(E[v].value(), 4) for v in range(2, 8)])`},

'mm-both': {
  title:'The least peak, then the least total',
  what:'Minimizes the peak $E$ first. Then it keeps that peak and minimizes the total. The balanced routing is optimal for both, so the total stays $2700.553$ nJ.',
  try:'Swap the stages: the least total first, then the least peak. Predict the peak.',
  out:"least peak: 250.0432 nJ\nleast total with that peak: 2700.553 nJ",
  py:`import math, pulp

pos = {1: (0.0, 0.0)}  # the sink 1 at the centre
for v in range(2, 20):  # rings of six: nodes 2-7, 8-13, 14-19
    r, k = divmod(v - 2, 6)  # ring index and place on the ring
    rad, t = [1.2, 2.2, 3.2][r], math.radians([0, 30, 15][r] + 60 * k)
    pos[v] = (rad * math.cos(t), rad * math.sin(t))
A = [(i, j) for i in pos for j in pos if i != j and math.dist(pos[i], pos[j]) <= 1.5]
etx = {(i, j): 50 + 0.01 * math.dist(pos[i], pos[j]) ** 2 for i, j in A}  # send, nJ
prob = pulp.LpProblem("two_stage", pulp.LpMinimize)
f = {a: pulp.LpVariable(f"f_{a[0]}_{a[1]}", lowBound=0) for a in A}
Emax = pulp.LpVariable("E")
E = {v: pulp.lpSum(etx[a] * f[a] for a in A if a[0] == v)
        + 50 * pulp.lpSum(f[a] for a in A if a[1] == v) for v in range(2, 20)}
for v in E:
    out = pulp.lpSum(f[a] for a in A if a[0] == v)
    prob += out - pulp.lpSum(f[a] for a in A if a[1] == v) == 1
    prob += E[v] <= Emax
prob += Emax  # stage 1: the least peak
prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"least peak: {Emax.value():.4f} nJ")
prob += Emax <= Emax.value() + 1e-6  # stage 2: keep that peak
prob.setObjective(pulp.lpSum(E.values()))  # and spend the least in total
prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"least total with that peak: {pulp.value(prob.objective):.3f} nJ")`},

/* ------------------------------------------------------------ m8-code-life ---- */
'lf-life': {
  title:'Maximum lifetime',
  what:'Each node makes $T$ packets over the lifetime and spends at most $E_0=10^{6}$ nJ. The bandwidth $B_{ij}$ comes as a string of letters, $a$ to $p$ for $10$ to $25$ packets a round.',
  try:'Write the battery as $E_0=1$, in mJ. Predict $T^{*}$.',
  out:"T* = 3999.309 rounds\nf_2,1 = 11998 packets",
  py:`import math, pulp

pos = {1: (0.0, 0.0)}  # the sink 1 at the centre
for v in range(2, 20):  # rings of six: nodes 2-7, 8-13, 14-19
    r, k = divmod(v - 2, 6)  # ring index and place on the ring
    rad, t = [1.2, 2.2, 3.2][r], math.radians([0, 30, 15][r] + 60 * k)
    pos[v] = (rad * math.cos(t), rad * math.sin(t))
A = [(i, j) for i in pos for j in pos if i != j and math.dist(pos[i], pos[j]) <= 1.5]
etx = {(i, j): 50 + 0.01 * math.dist(pos[i], pos[j]) ** 2 for i, j in A}  # send, nJ
B = {a: ord(c) - 87 for a, c in zip(A, "cpocnkhknnhjemdnkbcbbjdljbdbgjefcbldchcbhgmnnefoddlcghbpkojf")}
E0 = 10 ** 6  # battery: 1 mJ in nJ; B: letter a..p = 10..25 packets a round
prob = pulp.LpProblem("lifetime", pulp.LpMaximize)
f = {a: pulp.LpVariable(f"f_{a[0]}_{a[1]}", lowBound=0) for a in A}  # packets over the lifetime
T = pulp.LpVariable("T", lowBound=0)  # rounds until the first battery is empty
prob += T
for v in range(2, 20):
    inn = pulp.lpSum(f[a] for a in A if a[1] == v)
    prob += pulp.lpSum(f[a] for a in A if a[0] == v) - inn == T  # T packets of its own
    prob += pulp.lpSum(etx[a] * f[a] for a in A if a[0] == v) + 50 * inn <= E0
for a in A:
    prob += f[a] <= T * B[a]  # bandwidth over T rounds
prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"T* = {T.value():.3f} rounds")
print(f"f_2,1 = {f[(2, 1)].value():.0f} packets")`},

'lf-thr': {
  title:'Maximum common rate',
  what:'Every node sends at the rate $\\lambda\\le1$ with a budget of $150$ nJ a round. The bandwidth $B_{ij}$, $1$ or $2$ packets a round, bounds each flow.',
  try:'Remove the bandwidth bounds. Predict $\\lambda^{*}$.',
  out:"lambda* = 0.4545\ninto the sink a round: 8.181 packets",
  py:`import math, pulp

pos = {1: (0.0, 0.0)}  # the sink 1 at the centre
for v in range(2, 20):  # rings of six: nodes 2-7, 8-13, 14-19
    r, k = divmod(v - 2, 6)  # ring index and place on the ring
    rad, t = [1.2, 2.2, 3.2][r], math.radians([0, 30, 15][r] + 60 * k)
    pos[v] = (rad * math.cos(t), rad * math.sin(t))
A = [(i, j) for i in pos for j in pos if i != j and math.dist(pos[i], pos[j]) <= 1.5]
etx = {(i, j): 50 + 0.01 * math.dist(pos[i], pos[j]) ** 2 for i, j in A}  # send, nJ
B = dict(zip(A, map(int, "122122122212121221111212211112111121111111222112112111122221")))
E0 = 150  # budget a round, nJ; B: packets a round on each arc
prob = pulp.LpProblem("throughput", pulp.LpMaximize)
f = {a: pulp.LpVariable(f"f_{a[0]}_{a[1]}", lowBound=0, upBound=B[a]) for a in A}
lam = pulp.LpVariable("lam", lowBound=0, upBound=1)  # the common rate
prob += lam
for v in range(2, 20):
    inn = pulp.lpSum(f[a] for a in A if a[1] == v)
    prob += pulp.lpSum(f[a] for a in A if a[0] == v) - inn == lam  # lambda packets a round
    prob += pulp.lpSum(etx[a] * f[a] for a in A if a[0] == v) + 50 * inn <= E0
prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"lambda* = {lam.value():.4f}")
print(f"into the sink a round: {18 * lam.value():.3f} packets")`},

'lf-hop': {
  title:'Minimum hop count with a budget',
  what:'Minimizes $\\sum f_{ij}$, the total hop count, under the budget $E_0=350$ nJ and the bandwidth $B_{ij}$ of $3$ to $5$ packets a round.',
  try:'Lower the budget to $E_0=250$ nJ. Predict the status.',
  out:"status: Optimal\nH* = 36 hops, 2 hops a packet on average",
  py:`import math, pulp

pos = {1: (0.0, 0.0)}  # the sink 1 at the centre
for v in range(2, 20):  # rings of six: nodes 2-7, 8-13, 14-19
    r, k = divmod(v - 2, 6)  # ring index and place on the ring
    rad, t = [1.2, 2.2, 3.2][r], math.radians([0, 30, 15][r] + 60 * k)
    pos[v] = (rad * math.cos(t), rad * math.sin(t))
A = [(i, j) for i in pos for j in pos if i != j and math.dist(pos[i], pos[j]) <= 1.5]
etx = {(i, j): 50 + 0.01 * math.dist(pos[i], pos[j]) ** 2 for i, j in A}  # send, nJ
B = dict(zip(A, map(int, "554533345335343435335335535345553534335354453353334435345553")))
E0 = 350  # budget a round, nJ; B: packets a round on each arc
prob = pulp.LpProblem("hops", pulp.LpMinimize)
f = {a: pulp.LpVariable(f"f_{a[0]}_{a[1]}", lowBound=0, upBound=B[a]) for a in A}
prob += pulp.lpSum(f.values())  # a packet adds one for every arc it crosses
for v in range(2, 20):
    inn = pulp.lpSum(f[a] for a in A if a[1] == v)
    prob += pulp.lpSum(f[a] for a in A if a[0] == v) - inn == 1
    prob += pulp.lpSum(etx[a] * f[a] for a in A if a[0] == v) + 50 * inn <= E0
prob.solve(pulp.HiGHS(msg=False, threads=1))
print("status:", pulp.LpStatus[prob.status])
H = pulp.value(prob.objective)  # the total hop count
print(f"H* = {H:.0f} hops, {H / 18:.0f} hops a packet on average")`},

'lf-ratio': {
  title:'Lifetime from min-max',
  what:'Solves the lifetime model and the min-max model with one function. The lifetime equals $E_0/E^{*}$.',
  try:'Double the battery. Predict $T^{*}$ and $E^{*}$.',
  out:"T* = 3999.309  E* = 250.0432  E0 / E* = 3999.309",
  py:`import math, pulp

pos = {1: (0.0, 0.0)}  # the sink 1 at the centre
for v in range(2, 20):  # rings of six: nodes 2-7, 8-13, 14-19
    r, k = divmod(v - 2, 6)  # ring index and place on the ring
    rad, t = [1.2, 2.2, 3.2][r], math.radians([0, 30, 15][r] + 60 * k)
    pos[v] = (rad * math.cos(t), rad * math.sin(t))
A = [(i, j) for i in pos for j in pos if i != j and math.dist(pos[i], pos[j]) <= 1.5]
etx = {(i, j): 50 + 0.01 * math.dist(pos[i], pos[j]) ** 2 for i, j in A}  # send, nJ
E0 = 10 ** 6  # battery: 1 mJ in nJ

def solve(life):  # the lifetime T* if life, else the min-max energy E*
    prob = pulp.LpProblem("m", pulp.LpMaximize if life else pulp.LpMinimize)
    f = {a: pulp.LpVariable(f"f_{a[0]}_{a[1]}", lowBound=0) for a in A}
    t = pulp.LpVariable("t", lowBound=0)  # T or E
    prob += t
    for v in range(2, 20):
        inn = pulp.lpSum(f[a] for a in A if a[1] == v)
        prob += pulp.lpSum(f[a] for a in A if a[0] == v) - inn == (t if life else 1)
        prob += pulp.lpSum(etx[a] * f[a] for a in A if a[0] == v) + 50 * inn <= (E0 if life else t)
    prob.solve(pulp.HiGHS(msg=False, threads=1))
    return t.value()

T, Em = solve(True), solve(False)
print(f"T* = {T:.3f}  E* = {Em:.4f}  E0 / E* = {E0 / Em:.3f}")`},

/* ------------------------------------------------------------ m8-code-practice ---- */
'pr-status': {
  title:'Read the status first',
  what:'Solves two models with the budget $E_0=100$ nJ. The throughput model is optimal at a lower rate. The hop-count model is infeasible, since ring $1$ needs $1500.2592$ nJ and its six budgets give $600$.',
  try:'Raise the budget to $E_0=260$ nJ. Predict both statuses.',
  out:"throughput: Optimal, lambda* = 0.3636\nhop count: Infeasible",
  py:`import math, pulp

pos = {1: (0.0, 0.0)}  # the sink 1 at the centre
for v in range(2, 20):  # rings of six: nodes 2-7, 8-13, 14-19
    r, k = divmod(v - 2, 6)  # ring index and place on the ring
    rad, t = [1.2, 2.2, 3.2][r], math.radians([0, 30, 15][r] + 60 * k)
    pos[v] = (rad * math.cos(t), rad * math.sin(t))
A = [(i, j) for i in pos for j in pos if i != j and math.dist(pos[i], pos[j]) <= 1.5]
etx = {(i, j): 50 + 0.01 * math.dist(pos[i], pos[j]) ** 2 for i, j in A}  # send, nJ
B = dict(zip(A, map(int, "122122122212121221111212211112111121111111222112112111122221")))  # throughput bandwidth
E0 = 100  # budget a round, nJ, below the min-max energy 250.0432
def model(thr):  # throughput if thr, else hop count (its bandwidth never binds)
    prob = pulp.LpProblem("m", pulp.LpMaximize if thr else pulp.LpMinimize)
    f = {a: pulp.LpVariable(f"f_{a[0]}_{a[1]}", 0, B[a] if thr else None) for a in A}
    lam = pulp.LpVariable("lam", lowBound=0, upBound=1)
    prob += lam if thr else pulp.lpSum(f.values())
    for v in range(2, 20):
        inn = pulp.lpSum(f[a] for a in A if a[1] == v)
        prob += pulp.lpSum(f[a] for a in A if a[0] == v) - inn == (lam if thr else 1)
        prob += pulp.lpSum(etx[a] * f[a] for a in A if a[0] == v) + 50 * inn <= E0
    prob.solve(pulp.HiGHS(msg=False, threads=1))
    return pulp.LpStatus[prob.status], lam.value()
st, lam = model(True)
print(f"throughput: {st}, lambda* = {lam:.4f}")
print("hop count:", model(False)[0])`},

'pr-units': {
  title:'Units and solver tolerances',
  what:'Solves min-max energy in nJ and in J, with the rescaling inside the solver on and off. In J every energy coefficient is below the tolerance $10^{-7}$. Without rescaling the solver stops early at $350.0576$ nJ and still reports Optimal.',
  try:'Write the energies in $\\mu$J, with the unit $10^{-3}$. Predict the result without rescaling.',
  out:"in nJ: rescaled Optimal 250.0432 nJ, not rescaled Optimal 250.0432 nJ\nin J: rescaled Optimal 250.0432 nJ, not rescaled Optimal 350.0576 nJ",
  py:`import math, pulp

pos = {1: (0.0, 0.0)}  # the sink 1 at the centre
for v in range(2, 20):  # rings of six: nodes 2-7, 8-13, 14-19
    r, k = divmod(v - 2, 6)  # ring index and place on the ring
    rad, t = [1.2, 2.2, 3.2][r], math.radians([0, 30, 15][r] + 60 * k)
    pos[v] = (rad * math.cos(t), rad * math.sin(t))
A = [(i, j) for i in pos for j in pos if i != j and math.dist(pos[i], pos[j]) <= 1.5]
def peak(unit, rescale):  # min-max energy; unit = 1 for nJ, 1e-9 for J
    etx = {(i, j): (50 + 0.01 * math.dist(pos[i], pos[j]) ** 2) * unit for i, j in A}
    prob = pulp.LpProblem("min_max", pulp.LpMinimize)
    f = {a: pulp.LpVariable(f"f_{a[0]}_{a[1]}", lowBound=0) for a in A}
    Emax = pulp.LpVariable("E")
    prob += Emax
    for v in range(2, 20):
        inn = pulp.lpSum(f[a] for a in A if a[1] == v)
        prob += pulp.lpSum(f[a] for a in A if a[0] == v) - inn == 1
        prob += pulp.lpSum(etx[a] * f[a] for a in A if a[0] == v) + 50 * unit * inn <= Emax
    solver = pulp.HiGHS(msg=False, threads=1)
    solver.optionsDict = {} if rescale else {"simplex_scale_strategy": 0}  # 0: no rescaling
    prob.solve(solver)
    return f"{pulp.LpStatus[prob.status]} {Emax.value() / unit:.4f} nJ"

for unit, name in [(1, "nJ"), (1e-9, "J")]:
    print(f"in {name}: rescaled {peak(unit, True)}, not rescaled {peak(unit, False)}")`},

'pr-time': {
  title:'A time limit and the solution status',
  what:'Solves min-max energy with whole flows, so each packet follows one route, under a time limit of $10$ s. Only the solution status Optimal Solution Found means the optimum is proved.',
  try:'Make the flows continuous. Predict $E^{*}$.',
  out:"status: Optimal\nsolution: Optimal Solution Found\nE* = 250.0432 nJ",
  py:`import math, pulp

pos = {1: (0.0, 0.0)}  # the sink 1 at the centre
for v in range(2, 20):  # rings of six: nodes 2-7, 8-13, 14-19
    r, k = divmod(v - 2, 6)  # ring index and place on the ring
    rad, t = [1.2, 2.2, 3.2][r], math.radians([0, 30, 15][r] + 60 * k)
    pos[v] = (rad * math.cos(t), rad * math.sin(t))
A = [(i, j) for i in pos for j in pos if i != j and math.dist(pos[i], pos[j]) <= 1.5]
etx = {(i, j): 50 + 0.01 * math.dist(pos[i], pos[j]) ** 2 for i, j in A}  # send, nJ
prob = pulp.LpProblem("min_max_one_route", pulp.LpMinimize)
f = {a: pulp.LpVariable(f"f_{a[0]}_{a[1]}", lowBound=0, cat="Integer") for a in A}
Emax = pulp.LpVariable("E")
prob += Emax
for v in range(2, 20):  # every packet on one route: whole flows
    inn = pulp.lpSum(f[a] for a in A if a[1] == v)
    prob += pulp.lpSum(f[a] for a in A if a[0] == v) - inn == 1
    prob += pulp.lpSum(etx[a] * f[a] for a in A if a[0] == v) + 50 * inn <= Emax

solver = pulp.HiGHS(msg=False, threads=1)
solver.timeLimit = 10  # seconds
prob.solve(solver)
print("status:", pulp.LpStatus[prob.status])
# 'Solution Found' means a feasible point that is not proved optimal
print("solution:", pulp.LpSolution[prob.sol_status])
print(f"E* = {Emax.value():.4f} nJ")`},

/* ------------------------------------------------------------ m8-code-reproduce ---- */
'rp-table': {
  title:'From the extraction table to code',
  what:'Writes the extraction table as Python data and builds the lifetime model from it. Then it compares $T^{*}$ with the reported value $3999.309$.',
  try:'Write $E_0$ in mJ, as $1$. Predict the gap.',
  out:"T* = 3999.309 rounds\nreported = 3999.309, gap = 0.000",
  py:`import math, pulp

table = {"rings": [(1.2, 0), (2.2, 30), (3.2, 15)], "R_max": 1.5,  # radius, first angle
         "e_el": 50, "eps": 0.01, "alpha": 2, "E0": 10 ** 6,  # energy model and battery, nJ
         "reported_T": 3999.309}  # the number to reproduce, rounds
pos = {1: (0.0, 0.0)}  # the sink 1 at the centre
for v in range(2, 20):  # rings of six nodes
    r, k = divmod(v - 2, 6)
    rad, a0 = table["rings"][r]
    pos[v] = (rad * math.cos(math.radians(a0 + 60 * k)), rad * math.sin(math.radians(a0 + 60 * k)))
d = {(i, j): math.dist(pos[i], pos[j]) for i in pos for j in pos if i != j}
A = [a for a in d if d[a] <= table["R_max"]]
etx = {a: table["e_el"] + table["eps"] * d[a] ** table["alpha"] for a in A}
prob = pulp.LpProblem("lifetime", pulp.LpMaximize)
f = {a: pulp.LpVariable(f"f_{a[0]}_{a[1]}", lowBound=0) for a in A}
T = pulp.LpVariable("T", lowBound=0)
prob += T
for v in range(2, 20):
    inn = pulp.lpSum(f[a] for a in A if a[1] == v)
    prob += pulp.lpSum(f[a] for a in A if a[0] == v) - inn == T
    prob += pulp.lpSum(etx[a] * f[a] for a in A if a[0] == v) + table["e_el"] * inn <= table["E0"]
prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"T* = {T.value():.3f} rounds")
print(f"reported = {table['reported_T']}, gap = {abs(T.value() - table['reported_T']):.3f}")`},

'rp-small': {
  title:'A small case and a row check',
  what:'Compares the min-max energy with the bound from ring $1$, worked by hand. Then it substitutes the solution into every row of the model.',
  try:'Change the receive cost in the energy rows to $40$ nJ, but not in the hand bound. Predict which number changes.',
  out:"by hand: 250.0432 nJ  solver: 250.0432 nJ\nlargest balance error: 0.000000  every E_i <= E: True",
  py:`import math, pulp

pos = {1: (0.0, 0.0)}  # the sink 1 at the centre
for v in range(2, 20):  # rings of six: nodes 2-7, 8-13, 14-19
    r, k = divmod(v - 2, 6)  # ring index and place on the ring
    rad, t = [1.2, 2.2, 3.2][r], math.radians([0, 30, 15][r] + 60 * k)
    pos[v] = (rad * math.cos(t), rad * math.sin(t))
A = [(i, j) for i in pos for j in pos if i != j and math.dist(pos[i], pos[j]) <= 1.5]
etx = {(i, j): 50 + 0.01 * math.dist(pos[i], pos[j]) ** 2 for i, j in A}  # send, nJ
prob = pulp.LpProblem("min_max", pulp.LpMinimize)
f = {a: pulp.LpVariable(f"f_{a[0]}_{a[1]}", lowBound=0) for a in A}
Emax = pulp.LpVariable("E")
prob += Emax
for v in range(2, 20):
    inn = pulp.lpSum(f[a] for a in A if a[1] == v)
    prob += pulp.lpSum(f[a] for a in A if a[0] == v) - inn == 1
    prob += pulp.lpSum(etx[a] * f[a] for a in A if a[0] == v) + 50 * inn <= Emax
prob.solve(pulp.HiGHS(msg=False, threads=1))
hand = (18 * etx[(2, 1)] + 12 * 50) / 6  # ring 1 sends 18 packets, receives 12
print(f"by hand: {hand:.4f} nJ  solver: {Emax.value():.4f} nJ")
rows = prob.constraints.values()  # substitute the solution into every row
bal = max(abs(c.value()) for c in rows if c.sense == pulp.LpConstraintEQ)
ok = all(c.value() <= 1e-6 for c in rows if c.sense == pulp.LpConstraintLE)
print(f"largest balance error: {bal:.6f}  every E_i <= E: {ok}")`},

'rp-sweep': {
  title:'Vary one parameter: the battery',
  what:'Solves the lifetime model for three batteries. The lifetime grows in proportion, as $T^{*}=E_0/E^{*}$ says.',
  try:'Add $E_0=4$ mJ to the list. Predict $T^{*}$ before you run it.',
  out:"E0 = 0.5 mJ: T* = 1999.654 rounds\nE0 = 1 mJ: T* = 3999.309 rounds\nE0 = 2 mJ: T* = 7998.618 rounds",
  py:`import math, pulp

pos = {1: (0.0, 0.0)}  # the sink 1 at the centre
for v in range(2, 20):  # rings of six: nodes 2-7, 8-13, 14-19
    r, k = divmod(v - 2, 6)  # ring index and place on the ring
    rad, t = [1.2, 2.2, 3.2][r], math.radians([0, 30, 15][r] + 60 * k)
    pos[v] = (rad * math.cos(t), rad * math.sin(t))
A = [(i, j) for i in pos for j in pos if i != j and math.dist(pos[i], pos[j]) <= 1.5]
etx = {(i, j): 50 + 0.01 * math.dist(pos[i], pos[j]) ** 2 for i, j in A}  # send, nJ

def lifetime(E0):
    """Maximum lifetime T* in rounds for a battery of E0 nJ."""
    prob = pulp.LpProblem("lifetime", pulp.LpMaximize)
    f = {a: pulp.LpVariable(f"f_{a[0]}_{a[1]}", lowBound=0) for a in A}
    T = pulp.LpVariable("T", lowBound=0)
    prob += T
    for v in range(2, 20):
        inn = pulp.lpSum(f[a] for a in A if a[1] == v)
        prob += pulp.lpSum(f[a] for a in A if a[0] == v) - inn == T
        prob += pulp.lpSum(etx[a] * f[a] for a in A if a[0] == v) + 50 * inn <= E0
    prob.solve(pulp.HiGHS(msg=False, threads=1))
    return T.value()

for mJ in [0.5, 1, 2]:
    print(f"E0 = {mJ} mJ: T* = {lifetime(mJ * 10 ** 6):.3f} rounds")`},

'rp-alpha': {
  title:'Vary one parameter: the path-loss exponent',
  what:'Solves the lifetime model for $\\alpha=2,3,4$. The lifetime falls only a little: every hop is at most $1.307$ long, so the $50$ nJ of the electronics dominates each send.',
  try:'Raise $\\varepsilon$ from $0.01$ to $1$. Predict whether $\\alpha$ then matters more.',
  out:"alpha = 2: T* = 3999.309 rounds\nalpha = 3: T* = 3999.171 rounds\nalpha = 4: T* = 3999.005 rounds",
  py:`import math, pulp

pos = {1: (0.0, 0.0)}  # the sink 1 at the centre
for v in range(2, 20):  # rings of six: nodes 2-7, 8-13, 14-19
    r, k = divmod(v - 2, 6)  # ring index and place on the ring
    rad, t = [1.2, 2.2, 3.2][r], math.radians([0, 30, 15][r] + 60 * k)
    pos[v] = (rad * math.cos(t), rad * math.sin(t))
A = [(i, j) for i in pos for j in pos if i != j and math.dist(pos[i], pos[j]) <= 1.5]

def lifetime(alpha, E0=10 ** 6):
    """Maximum lifetime T* in rounds for a path-loss exponent alpha."""
    etx = {(i, j): 50 + 0.01 * math.dist(pos[i], pos[j]) ** alpha for i, j in A}
    prob = pulp.LpProblem("lifetime", pulp.LpMaximize)
    f = {a: pulp.LpVariable(f"f_{a[0]}_{a[1]}", lowBound=0) for a in A}
    T = pulp.LpVariable("T", lowBound=0)
    prob += T
    for v in range(2, 20):
        inn = pulp.lpSum(f[a] for a in A if a[1] == v)
        prob += pulp.lpSum(f[a] for a in A if a[0] == v) - inn == T
        prob += pulp.lpSum(etx[a] * f[a] for a in A if a[0] == v) + 50 * inn <= E0
    prob.solve(pulp.HiGHS(msg=False, threads=1))
    return T.value()

for alpha in [2, 3, 4]:
    print(f"alpha = {alpha}: T* = {lifetime(alpha):.3f} rounds")`}

};
