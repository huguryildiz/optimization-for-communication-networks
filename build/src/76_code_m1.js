/* ==========================================================================
   Code for Module 1: Python programs on PuLP and HiGHS.
   One entry a program, keyed by a short name with the prefix `m1-` so the
   keys never meet another module's. Each program states one model of its
   section in PuLP, solves it with HiGHS through highspy
   (pulp.HiGHS(msg=False, threads=1)) and prints the number the section
   computes, in the words of the slide.
   `title`, `what` and `try` are student text and go through md(); the code
   is plain text. Each teaching section closes with a code page
   (`CODE_BANKS_M1`) that pages through its programs.
   verify/code_check.py runs every entry with the project's PuLP and HiGHS
   and compares what it prints with `out`.
   ========================================================================== */
const CODE_BANKS_M1 = {
  'm1-code-model':    ['m1-pass-solve', 'm1-pass-compare', 'm1-pass-data'],
  'm1-code-cycle':    ['m1-cycle-disk', 'm1-cycle-near', 'm1-cycle-tol'],
  'm1-code-check':    ['m1-check-verify', 'm1-check-validate', 'm1-check-whatif'],
  'm1-code-families': ['m1-fam-chip', 'm1-fam-flow', 'm1-fam-jobs', 'm1-fam-route']
};

const CODE_M1 = {

/* -------------------------------------------------------------- 1.1 ---- */
'm1-pass-solve': {
  title:'The satellite-pass model',
  what:'States the satellite-pass model, solves it, and prints the status, the plan and its value.',
  try:'Make the pass $12$ minutes long instead of $10$. Predict the new plan before you run it.',
  out:'status: Optimal\nx1 = 4, x2 = 2\nz* = 26',
  py:`import pulp

# x1: GB of images, x2: GB of telemetry in one pass
prob = pulp.LpProblem("satellite_pass", pulp.LpMaximize)
x1 = pulp.LpVariable("x1", lowBound=0)
x2 = pulp.LpVariable("x2", lowBound=0)

prob += 5*x1 + 3*x2, "value"
prob += 2*x1 + x2 <= 10, "time"
prob += x1 + x2 <= 6, "disk"

prob.solve(pulp.HiGHS(msg=False, threads=1))
print("status:", pulp.LpStatus[prob.status])
print(f"x1 = {x1.value():g}, x2 = {x2.value():g}")
print(f"z* = {pulp.value(prob.objective):g}")`},

'm1-pass-compare': {
  title:'The solver’s plan against common sense',
  what:'Solves the model, then prints the value of the images-first plan beside the solver’s plan.',
  try:'Raise the telemetry value from $3$ to $4$. Predict whether the gap between the two plans grows.',
  out:'images first (5, 0): z = 25\nsolver (4, 2): z = 26\ngain: 1',
  py:`import pulp

prob = pulp.LpProblem("satellite_pass", pulp.LpMaximize)
x1 = pulp.LpVariable("x1", lowBound=0)
x2 = pulp.LpVariable("x2", lowBound=0)
prob += 5*x1 + 3*x2
prob += 2*x1 + x2 <= 10
prob += x1 + x2 <= 6
prob.solve(pulp.HiGHS(msg=False, threads=1))

# fill the pass with images: 10 minutes at 2 min per GB
a1, a2 = 10/2, 0
za = 5*a1 + 3*a2
zb = pulp.value(prob.objective)
print(f"images first ({a1:g}, {a2:g}): z = {za:g}")
print(f"solver ({x1.value():g}, {x2.value():g}): z = {zb:g}")
print(f"gain: {zb - za:g}")`},

'm1-pass-data': {
  title:'The model built from data',
  what:'Keeps the data of each product in a dictionary and builds the same model from it, so a new product is one more line.',
  try:'Add a third product, logs, with $0.5$ min per GB and value $1$ per GB. Predict whether it enters the plan.',
  out:'images: 4 GB\ntelemetry: 2 GB\nvalue: 26',
  py:`import pulp

# product: (minutes per GB, value per GB)
data = {"images": (2, 5), "telemetry": (1, 3)}
pass_min, disk_gb = 10, 6

prob = pulp.LpProblem("satellite_pass", pulp.LpMaximize)
x = {p: pulp.LpVariable(p, lowBound=0) for p in data}
prob += pulp.lpSum(data[p][1] * x[p] for p in data)
prob += pulp.lpSum(data[p][0] * x[p] for p in data) <= pass_min
prob += pulp.lpSum(x[p] for p in data) <= disk_gb
prob.solve(pulp.HiGHS(msg=False, threads=1))

for p in data:
    print(f"{p}: {x[p].value():g} GB")
print(f"value: {pulp.value(prob.objective):g}")`},

/* -------------------------------------------------------------- 1.2 ---- */
'm1-cycle-disk': {
  title:'An estimated disk size',
  what:'Solves the model for three estimates of the free disk and prints the plan for each.',
  try:'Add the estimate $s=4.5$. Predict whether the plan still uses all of the pass.',
  out:'s = 5.5: plan (4.5, 1), z* = 25.5\ns = 6: plan (4, 2), z* = 26\ns = 6.5: plan (3.5, 3), z* = 26.5',
  py:`import pulp

for s in (5.5, 6, 6.5):
    prob = pulp.LpProblem("satellite_pass", pulp.LpMaximize)
    x1 = pulp.LpVariable("x1", lowBound=0)
    x2 = pulp.LpVariable("x2", lowBound=0)
    prob += 5*x1 + 3*x2
    prob += 2*x1 + x2 <= 10
    prob += x1 + x2 <= s          # the disk estimate
    prob.solve(pulp.HiGHS(msg=False, threads=1))
    z = pulp.value(prob.objective)
    print(f"s = {s:g}: plan ({x1.value():g}, {x2.value():g}), z* = {z:g}")`},

'm1-cycle-near': {
  title:'Two nearly parallel rows',
  what:'Finds the crossing of $x_1+x_2=4$ and $x_1+1.1x_2=b$ for $b=4.2$ and $b=4.3$. Both rows are equalities, so the solver only has to find the one feasible point.',
  try:'Change $1.1$ to $1.01$ and $4.3$ to $4.21$. Predict how far the crossing moves now.',
  out:'b = 4.2: (2, 2)\nb = 4.3: (1, 3)',
  py:`import pulp

for b in (4.2, 4.3):
    prob = pulp.LpProblem("crossing", pulp.LpMinimize)
    x1 = pulp.LpVariable("x1", lowBound=0)
    x2 = pulp.LpVariable("x2", lowBound=0)
    prob += 0 * x1                      # no objective: any feasible point
    prob += x1 + x2 == 4
    prob += x1 + 1.1*x2 == b
    prob.solve(pulp.HiGHS(msg=False, threads=1))
    # round to 6 digits: the answer carries tiny float errors
    print(f"b = {b:g}: ({round(x1.value(), 6):g}, {round(x2.value(), 6):g})")`},

'm1-cycle-tol': {
  title:'Checking a plan with a tolerance',
  what:'Solves the model, then tests each row of the solution with a small tolerance, because a computed value can sit a hair above its limit.',
  try:'Set the tolerance to $0$ and run it. Predict whether every row still reads holds.',
  out:'time: 10 <= 10 holds\ndisk: 6 <= 6 holds',
  py:`import pulp

prob = pulp.LpProblem("satellite_pass", pulp.LpMaximize)
x1 = pulp.LpVariable("x1", lowBound=0)
x2 = pulp.LpVariable("x2", lowBound=0)
prob += 5*x1 + 3*x2
prob += 2*x1 + x2 <= 10, "time"
prob += x1 + x2 <= 6, "disk"
prob.solve(pulp.HiGHS(msg=False, threads=1))

tol = 1e-9
for name, con in prob.constraints.items():
    lhs, rhs = pulp.value(con.expr), -con.constant
    ok = lhs <= rhs + tol               # within the tolerance
    print(f"{name}: {lhs:g} <= {rhs:g} {'holds' if ok else 'broken'}")`},

/* -------------------------------------------------------------- 1.3 ---- */
'm1-check-verify': {
  title:'Verification: substitute the plan',
  what:'Solves a coded model whose time row has its coefficients swapped, then substitutes the plan into the written model.',
  try:'Fix the coded time row to $2x_1+x_2\\le10$. Predict which rows then read ok.',
  out:'code returns (6, 0)\ntime: 2(6) + 0 = 12 > 10  broken\ndisk: 6 + 0 = 6 <= 6  ok',
  py:`import pulp

prob = pulp.LpProblem("coded_model", pulp.LpMaximize)
x1 = pulp.LpVariable("x1", lowBound=0)
x2 = pulp.LpVariable("x2", lowBound=0)
prob += 5*x1 + 3*x2
prob += x1 + 2*x2 <= 10          # coding error: should be 2*x1 + x2
prob += x1 + x2 <= 6
prob.solve(pulp.HiGHS(msg=False, threads=1))
a, b = x1.value(), x2.value()
print(f"code returns ({a:g}, {b:g})")

# the written model, row by row
t, d = 2*a + b, a + b
print(f"time: 2({a:g}) + {b:g} = {t:g} {'<=' if t <= 10 else '>'} 10  {'ok' if t <= 10 else 'broken'}")
print(f"disk: {a:g} + {b:g} = {d:g} {'<=' if d <= 6 else '>'} 6  {'ok' if d <= 6 else 'broken'}")`},

'm1-check-validate': {
  title:'Validation: add the missing rule',
  what:'Solves the model before and after the operator’s rule $x_2\\ge3$ is added.',
  try:'Make the rule at least $4$ GB of telemetry. Predict the new plan and its value.',
  out:'before: (4, 2), z* = 26\nafter:  (3, 3), z* = 24',
  py:`import pulp

def solve(min_tele):
    prob = pulp.LpProblem("satellite_pass", pulp.LpMaximize)
    x1 = pulp.LpVariable("x1", lowBound=0)
    x2 = pulp.LpVariable("x2", lowBound=min_tele)   # the operator's rule
    prob += 5*x1 + 3*x2
    prob += 2*x1 + x2 <= 10
    prob += x1 + x2 <= 6
    prob.solve(pulp.HiGHS(msg=False, threads=1))
    return x1.value(), x2.value(), pulp.value(prob.objective)

a, b, z = solve(0)
print(f"before: ({a:g}, {b:g}), z* = {z:g}")
a, b, z = solve(3)
print(f"after:  ({a:g}, {b:g}), z* = {z:g}")`},

'm1-check-whatif': {
  title:'Sensitivity: a what-if loop',
  what:'Solves the model again for several image values $c_1$ and prints the plan and value of each scenario.',
  try:'Add the scenarios $c_1=3$ and $c_1=6$. Predict what is special about them.',
  out:'c1 = 2: plan (0, 6), z* = 18\nc1 = 4: plan (4, 2), z* = 22\nc1 = 5: plan (4, 2), z* = 26\nc1 = 7: plan (5, 0), z* = 35',
  py:`import pulp

for c1 in (2, 4, 5, 7):
    prob = pulp.LpProblem("satellite_pass", pulp.LpMaximize)
    x1 = pulp.LpVariable("x1", lowBound=0)
    x2 = pulp.LpVariable("x2", lowBound=0)
    prob += c1*x1 + 3*x2               # the uncertain image value
    prob += 2*x1 + x2 <= 10
    prob += x1 + x2 <= 6
    prob.solve(pulp.HiGHS(msg=False, threads=1))
    z = pulp.value(prob.objective)
    print(f"c1 = {c1}: plan ({x1.value():g}, {x2.value():g}), z* = {z:g}")`},

/* -------------------------------------------------------------- 1.4 ---- */
'm1-fam-chip': {
  title:'A linear program: satellite bandwidth',
  what:'Leases bandwidth to three services within the power on board and the demand caps. Each cap is a bound on its variable.',
  try:'Raise the power from $10\\,000$ W to $10\\,600$ W. Predict which service gains bandwidth.',
  out:'status: Optimal\nx1 = 70, x2 = 80, x3 = 52.5\nz* = 7762.5\npower used: 10000 W',
  py:`import pulp

# MHz leased to TV (x1), internet (x2) and IoT (x3)
value = {"x1": 58, "x2": 43, "x3": 5}     # per MHz a day
watts = {"x1": 50, "x2": 55, "x3": 40}    # amplifier power per MHz
cap = {"x1": 70, "x2": 80, "x3": 65}      # demand caps in MHz

prob = pulp.LpProblem("satellite_bandwidth", pulp.LpMaximize)
x = {k: pulp.LpVariable(k, lowBound=0, upBound=cap[k]) for k in value}
prob += pulp.lpSum(value[k] * x[k] for k in x), "value"
prob += pulp.lpSum(watts[k] * x[k] for k in x) <= 10000, "power"

prob.solve(pulp.HiGHS(msg=False, threads=1))
print("status:", pulp.LpStatus[prob.status])
print(", ".join(f"{k} = {v.value():g}" for k, v in x.items()))
print(f"z* = {pulp.value(prob.objective):g}")
print(f"power used: {sum(watts[k] * x[k].value() for k in x):g} W")`},

'm1-fam-flow': {
  title:'A network model: maximum flow',
  what:'States the shipping network as a flow model: a capacity on each arc and conservation at every port. It maximizes the flow out of ST and prints flow/capacity on each arc.',
  try:'Raise the capacity of arc $(\\text{NO},\\text{LA})$ from $70$ to $90$. Predict the new maximum flow.',
  out:'maximum flow: 150\nST-RO 50/50\nST-BO 70/70\nST-LI 30/40\nRO-NY 50/60\nBO-NY 30/40\nBO-NO 40/50\nLI-NO 30/30\nNY-LA 80/80\nNO-LA 70/70',
  py:`import pulp

cap = {("ST","RO"): 50, ("ST","BO"): 70, ("ST","LI"): 40, ("RO","NY"): 60, ("BO","NY"): 40,
       ("BO","NO"): 50, ("LI","NO"): 30, ("NY","LA"): 80, ("NO","LA"): 70}
prob = pulp.LpProblem("max_flow", pulp.LpMaximize)
f = {e: pulp.LpVariable(f"f_{e[0]}_{e[1]}", 0, u) for e, u in cap.items()}

prob += pulp.lpSum(f[e] for e in cap if e[0] == "ST")          # flow out of ST
for n in ("RO", "BO", "LI", "NY", "NO"):                       # in = out at every port
    prob += (pulp.lpSum(f[e] for e in cap if e[1] == n)
             == pulp.lpSum(f[e] for e in cap if e[0] == n))

prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"maximum flow: {pulp.value(prob.objective):g}")
for (i, j), v in f.items():
    print(f"{i}-{j} {v.value():g}/{cap[i, j]}")         # flow/capacity`},

'm1-fam-jobs': {
  title:'An integer program: scheduling four jobs',
  what:'Schedules four jobs on five machines. One binary variable for each pair of jobs on a machine says which goes first. It minimizes the finish time of the last job.',
  try:'Make job $1$ take $10$ instead of $16$ on machine $1$. Predict whether the finish time falls.',
  out:'binary order variables: 30\nshortest finish time: 81',
  py:`import itertools, pulp

# each job visits the machines in its own order: (machine, duration)
jobs = {1: [(1, 16), (2, 6), (3, 17), (5, 7), (4, 9)],
        2: [(5, 16), (4, 10), (1, 16), (3, 5), (2, 7)],
        3: [(4, 18), (3, 11), (5, 11), (1, 11), (2, 8)],
        4: [(5, 15), (1, 18), (4, 14), (3, 6), (2, 8)]}
p = {(j, m): d for j in jobs for m, d in jobs[j]}
M = sum(p.values())                                    # longer than any schedule
prob = pulp.LpProblem("job_shop", pulp.LpMinimize)
s = {k: pulp.LpVariable(f"s_{k[0]}_{k[1]}", lowBound=0) for k in p}
C = pulp.LpVariable("C", lowBound=0)
prob += C                                              # finish time of the last job
for j, ops in jobs.items():
    for (a, _), (b, _) in zip(ops, ops[1:]):           # a job's next operation waits
        prob += s[j, a] + p[j, a] <= s[j, b]
    prob += s[j, ops[-1][0]] + p[j, ops[-1][0]] <= C
pairs = [(m, i, k) for m in range(1, 6) for i, k in itertools.combinations(jobs, 2)]
for m, i, k in pairs:                                  # one job at a time on a machine
    y = pulp.LpVariable(f"y_{m}_{i}{k}", cat="Binary")  # y = 1: job i goes first
    prob += s[i, m] + p[i, m] <= s[k, m] + M * (1 - y)
    prob += s[k, m] + p[k, m] <= s[i, m] + M * y
prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"binary order variables: {len(pairs)}")
print(f"shortest finish time: {pulp.value(C):g}")`},

'm1-fam-route': {
  title:'A staged decision: the cheapest route',
  what:'Solves the stage graph two ways: backwards, stage by stage, and as one shortest-route model in PuLP.',
  try:'Change the cost of arc $(A_2,B_1)$ from $1$ to $6$. Predict the new best route.',
  out:'backward: f(S) = 9\nPuLP: cost = 9, arcs S-A2 A2-B1 B1-T',
  py:`import pulp

c = {("S","A1"): 2, ("S","A2"): 4, ("A1","B1"): 7, ("A1","B2"): 3,
     ("A2","B1"): 1, ("A2","B2"): 5, ("B1","T"): 4, ("B2","T"): 6}
f = {"T": 0}                                   # backward recursion
for n in ("B1", "B2", "A1", "A2", "S"):
    f[n] = min(w + f[j] for (i, j), w in c.items() if i == n)
print(f"backward: f(S) = {f['S']}")

prob = pulp.LpProblem("route", pulp.LpMinimize)
x = {e: pulp.LpVariable(f"x_{e[0]}{e[1]}", 0, 1) for e in c}
prob += pulp.lpSum(c[e] * x[e] for e in c)
for n in ("S", "A1", "A2", "B1", "B2"):        # one unit leaves S, passes on
    out_ = pulp.lpSum(x[e] for e in c if e[0] == n)
    in_ = pulp.lpSum(x[e] for e in c if e[1] == n)
    prob += out_ - in_ == (1 if n == "S" else 0)
prob.solve(pulp.HiGHS(msg=False, threads=1))
used = " ".join(f"{i}-{j}" for (i, j) in c if x[i, j].value() > 0.5)
print(f"PuLP: cost = {pulp.value(prob.objective):g}, arcs {used}")`}

};
