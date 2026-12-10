/* ==========================================================================
   Code for Module 5: Python programs on PuLP and HiGHS.
   One entry a program, keyed by a short name. Each program states one model
   of its section in PuLP, solves it with HiGHS through highspy
   (pulp.HiGHS(msg=False, threads=1)) and prints the number the section
   computes.
   `title`, `what` and `try` are student text and go through md(); the code
   is plain text. Each teaching section closes with a code page
   (`CODE_BANKS_M5`) that pages through its programs.
   verify/code_check.py runs every entry with the project's PuLP and HiGHS
   and compares what it prints with `out`.
   ========================================================================== */
const CODE_BANKS_M5 = {
  'm5-code-round': ['round-lp', 'round-check', 'round-count'],
  'm5-code-bb':    ['asg-solve', 'asg-bound', 'asg-count'],
  'm5-code-balas': ['balas-solve', 'balas-root', 'balas-enum'],
  'm5-code-dakin': ['dakin-root', 'dakin-split', 'dakin-mixed'],
  'm5-code-model': ['fc-solve', 'fc-relax', 'eo-solve', 'kn-solve', 'dv-solve']
};

const CODE_M5 = {

/* -------------------------------------------------------------- 5.1 ---- */
'round-lp': {
  title:'The relaxation and the integer program',
  what:'Solves the rounding model twice: once with continuous variables, once with integer ones. It prints both optima.',
  try:'Change the limit $x_1\\le 3.75$ to $x_1\\le 4$. Predict both optima before you run it.',
  out:'LP:      x = (3.75, 1.25), z = 13.75\ninteger: x = (1, 2), z = 12',
  py:`import pulp

def solve(cat):
    # the rounding model with continuous or integer variables
    prob = pulp.LpProblem("rounding", pulp.LpMaximize)
    x1 = pulp.LpVariable("x1", lowBound=0, cat=cat)
    x2 = pulp.LpVariable("x2", lowBound=0, cat=cat)
    prob += 2*x1 + 5*x2
    prob += 2*x1 + 6*x2 <= 15
    prob += x1 <= 3.75
    prob.solve(pulp.HiGHS(msg=False, threads=1))
    return x1.value(), x2.value(), pulp.value(prob.objective)

a = solve("Continuous")
b = solve("Integer")
print(f"LP:      x = ({a[0]:g}, {a[1]:g}), z = {a[2]:g}")
print(f"integer: x = ({b[0]:g}, {b[1]:g}), z = {b[2]:g}")`},

'round-check': {
  title:'Rounding the relaxation optimum',
  what:'Solves the relaxation, then tests the four integer points around its optimum. It prints whether each point is feasible and its objective value.',
  try:'Predict which of the four rounded points is feasible. Then run it.',
  out:'LP optimum (3.75, 1.25)\n(3, 1)  feasible    z = 11\n(3, 2)  infeasible  z = 16\n(4, 1)  infeasible  z = 13\n(4, 2)  infeasible  z = 18',
  py:`import pulp, math

prob = pulp.LpProblem("rounding", pulp.LpMaximize)
x1 = pulp.LpVariable("x1", lowBound=0)
x2 = pulp.LpVariable("x2", lowBound=0)
prob += 2*x1 + 5*x2
prob += 2*x1 + 6*x2 <= 15
prob += x1 <= 3.75
prob.solve(pulp.HiGHS(msg=False, threads=1))
a, b = x1.value(), x2.value()
print(f"LP optimum ({a:g}, {b:g})")

# round each coordinate down or up and test both constraints
for p in (math.floor(a), math.ceil(a)):
    for q in (math.floor(b), math.ceil(b)):
        ok = 2*p + 6*q <= 15 and p <= 3.75
        tag = "feasible  " if ok else "infeasible"
        print(f"({p}, {q})  {tag}  z = {2*p + 5*q}")`},

'round-count': {
  title:'Listing every integer plan',
  what:'Lists every integer point of the region, keeps the best, and compares it with the solver. This brute force works only because the region is tiny.',
  try:'Predict how many integer points the region holds. Then run it.',
  out:'integer points: 10\nbest by listing: (1, 2), z = 12\nbest by solver:  z = 12',
  py:`import pulp

# every integer point with 2x1 + 6x2 <= 15 and x1 <= 3.75
pts = [(p, q) for p in range(4) for q in range(3) if 2*p + 6*q <= 15]
best = max(pts, key=lambda t: 2*t[0] + 5*t[1])
print("integer points:", len(pts))
print(f"best by listing: {best}, z = {2*best[0] + 5*best[1]}")

# the same model solved as an integer program
prob = pulp.LpProblem("rounding", pulp.LpMaximize)
x1 = pulp.LpVariable("x1", lowBound=0, cat="Integer")
x2 = pulp.LpVariable("x2", lowBound=0, cat="Integer")
prob += 2*x1 + 5*x2
prob += 2*x1 + 6*x2 <= 15
prob += x1 <= 3.75
prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"best by solver:  z = {pulp.value(prob.objective):g}")`},

/* -------------------------------------------------------------- 5.2 ---- */
'asg-solve': {
  title:'The channel assignment as a binary program',
  what:'States the assignment of four radios to four channels with binary variables and prints the optimal assignment.',
  try:'Raise the cost of radio $D$ on channel $1$ from $3$ to $9$. Predict whether the assignment changes.',
  out:'channel 1 <- radio D\nchannel 2 <- radio A\nchannel 3 <- radio B\nchannel 4 <- radio C\ntotal cost = 18',
  py:`import pulp

R = "ABCD"
C = [[8, 3, 6, 5], [8, 9, 8, 7], [8, 5, 7, 4], [3, 8, 5, 9]]  # radio x channel
prob = pulp.LpProblem("channels", pulp.LpMinimize)
x = pulp.LpVariable.dicts("x", (range(4), range(4)), cat="Binary")
prob += pulp.lpSum(C[p][t] * x[p][t] for p in range(4) for t in range(4))
for p in range(4):  # each radio takes one channel
    prob += pulp.lpSum(x[p][t] for t in range(4)) == 1
for t in range(4):  # each channel gets one radio
    prob += pulp.lpSum(x[p][t] for p in range(4)) == 1
prob.solve(pulp.HiGHS(msg=False, threads=1))

for t in range(4):
    p = next(p for p in range(4) if x[p][t].value() > 0.5)
    print(f"channel {t + 1} <- radio {R[p]}")
print(f"total cost = {pulp.value(prob.objective):g}")`},

'asg-bound': {
  title:'The root bound',
  what:'Computes the bound at the root, where every channel takes its cheapest radio, and compares it with the optimum.',
  try:'Predict the root bound from the cost table first. Then run it.',
  out:'cheapest radio per channel: [3, 3, 5, 4]\nroot bound = 15\noptimum    = 18\ngap        = 3',
  py:`import pulp

C = [[8, 3, 6, 5], [8, 9, 8, 7], [8, 5, 7, 4], [3, 8, 5, 9]]
# relaxed bound: drop "each radio takes one channel"
low = [min(C[p][t] for p in range(4)) for t in range(4)]
print("cheapest radio per channel:", low)
print("root bound =", sum(low))

prob = pulp.LpProblem("channels", pulp.LpMinimize)
x = pulp.LpVariable.dicts("x", (range(4), range(4)), cat="Binary")
prob += pulp.lpSum(C[p][t] * x[p][t] for p in range(4) for t in range(4))
for k in range(4):
    prob += pulp.lpSum(x[k][t] for t in range(4)) == 1
    prob += pulp.lpSum(x[p][k] for p in range(4)) == 1
prob.solve(pulp.HiGHS(msg=False, threads=1))
z = pulp.value(prob.objective)
print(f"optimum    = {z:g}")
print(f"gap        = {z - sum(low):g}")`},

'asg-count': {
  title:'Checking every assignment',
  what:'Lists all $4!=24$ assignments, finds the cheapest, and checks it against the solver.',
  try:'Predict how many assignments reach the optimal cost. Then run it.',
  out:'assignments: 24\ncheapest: 18 (1 of them)\nsolver:   18',
  py:`import pulp, itertools

C = [[8, 3, 6, 5], [8, 9, 8, 7], [8, 5, 7, 4], [3, 8, 5, 9]]
# perm[t] is the radio on channel t
cost = [sum(C[p][t] for t, p in enumerate(perm))
        for perm in itertools.permutations(range(4))]
print("assignments:", len(cost))
print(f"cheapest: {min(cost)} ({cost.count(min(cost))} of them)")

prob = pulp.LpProblem("channels", pulp.LpMinimize)
x = pulp.LpVariable.dicts("x", (range(4), range(4)), cat="Binary")
prob += pulp.lpSum(C[p][t] * x[p][t] for p in range(4) for t in range(4))
for k in range(4):
    prob += pulp.lpSum(x[k][t] for t in range(4)) == 1
    prob += pulp.lpSum(x[p][k] for p in range(4)) == 1
prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"solver:   {pulp.value(prob.objective):g}")`},

/* -------------------------------------------------------------- 5.3 ---- */
'balas-solve': {
  title:'The Balas example as a binary program',
  what:'States the five-variable binary program of the worked example and prints its optimum.',
  try:'Change the cost of $x_3$ from $5$ to $9$. Predict the new optimum before you run it.',
  out:'x = (0, 1, 1, 0, 0)\nz* = 8',
  py:`import pulp

c = [1, 3, 5, 11, 12]
A = [[0, 0, 2, 2, -2], [0, 6, 0, -3, -4], [-1, -4, 6, 3, 2]]
b = [-2, 5, -2]
prob = pulp.LpProblem("balas", pulp.LpMinimize)
x = [pulp.LpVariable(f"x{j + 1}", cat="Binary") for j in range(5)]
prob += pulp.lpSum(c[j] * x[j] for j in range(5))
for i in range(3):  # every row is a >= constraint
    prob += pulp.lpSum(A[i][j] * x[j] for j in range(5)) >= b[i]
prob.solve(pulp.HiGHS(msg=False, threads=1))

xs = tuple(round(v.value()) for v in x)
print("x =", xs)
print(f"z* = {pulp.value(prob.objective):g}")`},

'balas-root': {
  title:'The tests at the root',
  what:'Tests the all-zero proposal row by row, as Balas does at the root, and prints each broken row.',
  try:'Predict which rows the all-zero plan breaks. Then run it.',
  out:'row 1: 0 >= -2  holds\nrow 2: 0 >= 5  broken\nrow 3: 0 >= -2  holds\nsolver optimum z* = 8',
  py:`import pulp

c = [1, 3, 5, 11, 12]
A = [[0, 0, 2, 2, -2], [0, 6, 0, -3, -4], [-1, -4, 6, 3, 2]]
b = [-2, 5, -2]
prop = [0, 0, 0, 0, 0]  # the cheapest plan: everything off
for i in range(3):
    lhs = sum(A[i][j] * prop[j] for j in range(5))
    print(f"row {i + 1}: {lhs} >= {b[i]}  {'holds' if lhs >= b[i] else 'broken'}")

prob = pulp.LpProblem("balas", pulp.LpMinimize)
x = [pulp.LpVariable(f"x{j + 1}", cat="Binary") for j in range(5)]
prob += pulp.lpSum(c[j] * x[j] for j in range(5))
for i in range(3):
    prob += pulp.lpSum(A[i][j] * x[j] for j in range(5)) >= b[i]
prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"solver optimum z* = {pulp.value(prob.objective):g}")`},

'balas-enum': {
  title:'All $2^5$ plans',
  what:'Lists all $32$ binary plans, keeps the feasible ones, and compares the cheapest with the solver.',
  try:'Predict how many of the $32$ plans meet all three rows. Then run it.',
  out:'plans: 32, feasible: 2\ncheapest: (0, 1, 1, 0, 0), z = 8\nsolver:   z = 8',
  py:`import pulp, itertools

c = [1, 3, 5, 11, 12]
A = [[0, 0, 2, 2, -2], [0, 6, 0, -3, -4], [-1, -4, 6, 3, 2]]
b = [-2, 5, -2]
ok = [p for p in itertools.product((0, 1), repeat=5)
      if all(sum(a * v for a, v in zip(A[i], p)) >= b[i] for i in range(3))]
best = min(ok, key=lambda p: sum(cj * v for cj, v in zip(c, p)))
print(f"plans: 32, feasible: {len(ok)}")
print(f"cheapest: {best}, z = {sum(cj * v for cj, v in zip(c, best))}")

prob = pulp.LpProblem("balas", pulp.LpMinimize)
x = [pulp.LpVariable(f"x{j + 1}", cat="Binary") for j in range(5)]
prob += pulp.lpSum(c[j] * x[j] for j in range(5))
for i in range(3):
    prob += pulp.lpSum(A[i][j] * x[j] for j in range(5)) >= b[i]
prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"solver:   z = {pulp.value(prob.objective):g}")`},

/* -------------------------------------------------------------- 5.4 ---- */
'dakin-root': {
  title:'The root relaxation and the integer optimum',
  what:'Solves the Dakin example as a linear program and as an integer program. The gap between the two is what branch and bound closes.',
  try:'Change the objective to $5x_1+4x_2$. Predict whether the root relaxation stays at the same corner.',
  out:'root LP: x = (3.75, 2.75), z = 27\ninteger: x = (4, 2), z = 26',
  py:`import pulp

def solve(cat):
    # the Dakin example with continuous or integer variables
    prob = pulp.LpProblem("dakin", pulp.LpMaximize)
    x1 = pulp.LpVariable("x1", lowBound=0, cat=cat)
    x2 = pulp.LpVariable("x2", lowBound=0, cat=cat)
    prob += 5*x1 + 3*x2
    prob += 6*x1 + 2*x2 <= 28
    prob += 2*x1 + 2*x2 <= 13
    prob.solve(pulp.HiGHS(msg=False, threads=1))
    return x1.value(), x2.value(), pulp.value(prob.objective)

a = solve("Continuous")
b = solve("Integer")
print(f"root LP: x = ({a[0]:g}, {a[1]:g}), z = {a[2]:g}")
print(f"integer: x = ({b[0]:g}, {b[1]:g}), z = {b[2]:g}")`},

'dakin-split': {
  title:'The two children of the root',
  what:'Branches on $x_1=3.75$ and solves the relaxation of each child: one with $x_1\\le 3$, one with $x_1\\ge 4$.',
  try:'Predict which child has the larger bound. Then run it.',
  out:'x1 <= 3: x = (3, 3.5), z = 25.5\nx1 >= 4: x = (4, 2), z = 26',
  py:`import pulp

def child(lo, hi):
    # the root relaxation with lo <= x1 <= hi
    prob = pulp.LpProblem("node", pulp.LpMaximize)
    x1 = pulp.LpVariable("x1", lowBound=lo, upBound=hi)
    x2 = pulp.LpVariable("x2", lowBound=0)
    prob += 5*x1 + 3*x2
    prob += 6*x1 + 2*x2 <= 28
    prob += 2*x1 + 2*x2 <= 13
    prob.solve(pulp.HiGHS(msg=False, threads=1))
    return x1.value(), x2.value(), pulp.value(prob.objective)

for name, lo, hi in (("x1 <= 3", 0, 3), ("x1 >= 4", 4, None)):
    a, b, z = child(lo, hi)
    print(f"{name}: x = ({a:g}, {b:g}), z = {z:g}")`},

'dakin-mixed': {
  title:'A mixed-integer version',
  what:'Keeps $x_1$ integer and lets $x_2$ be continuous. Only $x_1$ is ever branched on.',
  try:'Make $x_2$ the integer variable instead. Predict the new optimum before you run it.',
  out:'x = (4, 2), z = 26\nx1 = 3 would give x2 = 3.5, z = 25.5',
  py:`import pulp

prob = pulp.LpProblem("mixed", pulp.LpMaximize)
x1 = pulp.LpVariable("x1", lowBound=0, cat="Integer")
x2 = pulp.LpVariable("x2", lowBound=0)  # continuous
prob += 5*x1 + 3*x2
prob += 6*x1 + 2*x2 <= 28
prob += 2*x1 + 2*x2 <= 13
prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"x = ({x1.value():g}, {x2.value():g}), z = {pulp.value(prob.objective):g}")

# the next integer value of x1 down, with the best x2 for it
x2_best = min((28 - 6*3) / 2, (13 - 2*3) / 2)
print(f"x1 = 3 would give x2 = {x2_best:g}, z = {5*3 + 3*x2_best:g}")`},

/* -------------------------------------------------------------- 5.5 ---- */
'fc-solve': {
  title:'The fixed-charge model',
  what:'Sends $9$ units over two links, each with a set-up cost paid only when the link carries flow. A binary $y_j$ opens link $j$.',
  try:'Raise the demand from $9$ to $11$. Predict how many links open before you run it.',
  out:'flows: x1 = 9, x2 = 0\nopen:  y1 = 1, y2 = 0\ncost = 47',
  py:`import pulp

prob = pulp.LpProblem("fixed_charge", pulp.LpMinimize)
x1 = pulp.LpVariable("x1", lowBound=0)
x2 = pulp.LpVariable("x2", lowBound=0)
y1 = pulp.LpVariable("y1", cat="Binary")
y2 = pulp.LpVariable("y2", cat="Binary")
prob += 3*x1 + 2*x2 + 20*y1 + 32*y2  # unit costs plus set-up costs
prob += x1 + x2 >= 9                  # demand
prob += x1 <= 10*y1                   # no flow on a closed link
prob += x2 <= 10*y2
prob.solve(pulp.HiGHS(msg=False, threads=1))

print(f"flows: x1 = {x1.value():g}, x2 = {x2.value():g}")
print(f"open:  y1 = {round(y1.value())}, y2 = {round(y2.value())}")
print(f"cost = {pulp.value(prob.objective):g}")`},

'fc-relax': {
  title:'The fixed-charge relaxation',
  what:'Lets $y_1$ and $y_2$ take any value in $[0,1]$. The relaxation opens only the fraction of a link it uses.',
  try:'Change the link capacity $10$ to $20$. Predict the relaxed $y_1$ before you run it.',
  out:'y1 = 0.9, y2 = 0\nrelaxed cost = 45 (integer cost 47)',
  py:`import pulp

prob = pulp.LpProblem("fixed_charge_lp", pulp.LpMinimize)
x1 = pulp.LpVariable("x1", lowBound=0)
x2 = pulp.LpVariable("x2", lowBound=0)
y1 = pulp.LpVariable("y1", lowBound=0, upBound=1)  # relaxed
y2 = pulp.LpVariable("y2", lowBound=0, upBound=1)
prob += 3*x1 + 2*x2 + 20*y1 + 32*y2
prob += x1 + x2 >= 9
prob += x1 <= 10*y1
prob += x2 <= 10*y2
prob.solve(pulp.HiGHS(msg=False, threads=1))

print(f"y1 = {y1.value():g}, y2 = {y2.value() + 0.0:g}")  # + 0.0 prints -0 as 0
print(f"relaxed cost = {pulp.value(prob.objective):g} (integer cost 47)")`},

'eo-solve': {
  title:'An either/or constraint',
  what:'Requires $3x_1+2x_2\\le 18$ or $x_1+4x_2\\le 16$, inside the box $x_1\\le 6$, $x_2\\le 5$. A binary $d$ switches one row off with $M=10$.',
  try:'Change $M$ from $10$ to $5$. Predict whether the answer changes, and why.',
  out:'x = (6, 2.5), z = 8.5\nd = 1: the first row is switched off',
  py:`import pulp

prob = pulp.LpProblem("either_or", pulp.LpMaximize)
x1 = pulp.LpVariable("x1", lowBound=0, upBound=6)
x2 = pulp.LpVariable("x2", lowBound=0, upBound=5)
d = pulp.LpVariable("d", cat="Binary")
M = 10  # larger than either row can exceed its limit on the box
prob += x1 + x2
prob += 3*x1 + 2*x2 <= 18 + M*d        # off when d = 1
prob += x1 + 4*x2 <= 16 + M*(1 - d)    # off when d = 0
prob.solve(pulp.HiGHS(msg=False, threads=1))

print(f"x = ({x1.value():g}, {x2.value():g}), z = {pulp.value(prob.objective):g}")
row = "first" if d.value() > 0.5 else "second"
print(f"d = {d.value():g}: the {row} row is switched off")`},

'kn-solve': {
  title:'$k$ out of $N$ constraints',
  what:'Three rows, each with its own binary $y_i$ and its own $M_i$. The sum $\\sum_i y_i=N-k=1$ switches off exactly one row, so at least $k=2$ rows hold.',
  try:'Change $k$ from $2$ to $3$, so no row may be switched off. Predict the new $z$ before you run it.',
  out:'x = (4, 3), z = 7\nrow 1: y = 1, 7 <= 6  fails\nrow 2: y = 0, 11 <= 11  holds\nrow 3: y = 0, 10 <= 10  holds',
  py:`import pulp

# three rows f_i(x) <= b_i, each with its own M_i; at least k = 2 must hold
rows = [((1, 1), 6, 6), ((2, 1), 11, 7), ((1, 2), 10, 8)]  # (a, b, M)
N, k = len(rows), 2

prob = pulp.LpProblem("k_out_of_n", pulp.LpMaximize)
x1 = pulp.LpVariable("x1", lowBound=0, upBound=6)
x2 = pulp.LpVariable("x2", lowBound=0, upBound=6)
y = [pulp.LpVariable(f"y{i+1}", cat="Binary") for i in range(N)]
prob += x1 + x2
for (a, b, M), yi in zip(rows, y):
    prob += a[0]*x1 + a[1]*x2 <= b + M*yi  # off when y_i = 1
prob += pulp.lpSum(y) == N - k              # N - k rows switched off
prob.solve(pulp.HiGHS(msg=False, threads=1))

print(f"x = ({x1.value():g}, {x2.value():g}), z = {pulp.value(prob.objective):g}")
for i, ((a, b, _), yi) in enumerate(zip(rows, y), 1):
    lhs = a[0]*x1.value() + a[1]*x2.value()   # the row's left side at x
    ok = "holds" if lhs <= b + 1e-9 else "fails"
    print(f"row {i}: y = {round(yi.value())}, {lhs:g} <= {b}  {ok}")`},

'dv-solve': {
  title:'Power from a list of levels',
  what:'Each link $i$ transmits at one of the levels $v_j = 0.5$, $1$ or $2$ W. A binary $y_{ij}$ picks level $v_j$, so $p_i=\\sum_j v_jy_{ij}$ with $\\sum_j y_{ij}=1$, and the program finds the least total power that meets each link\'s need.',
  try:'Add the level $1.5$ W to the list. Predict the new total before you run it.',
  out:'link 1: p = 1 W (needs 0.75)\nlink 2: p = 2 W (needs 1.2)\ntotal = 3 W\ncontinuous power would give 1.95 W',
  py:`import pulp

levels = [0.5, 1, 2]           # allowed transmit powers in W
p_min = {1: 0.75, 2: 1.2}      # least power each link needs, in W
L = range(len(levels))

prob = pulp.LpProblem("discrete_power", pulp.LpMinimize)
y = {(i, j): pulp.LpVariable(f"y_{i}_{j}", cat="Binary") for i in p_min for j in L}
p = {i: pulp.lpSum(levels[j]*y[i, j] for j in L) for i in p_min}
prob += pulp.lpSum(p.values())                      # total power
for i in p_min:
    prob += pulp.lpSum(y[i, j] for j in L) == 1     # exactly one level
    prob += p[i] >= p_min[i]                         # the link's need
prob.solve(pulp.HiGHS(msg=False, threads=1))

for i in p_min:
    print(f"link {i}: p = {pulp.value(p[i]):g} W (needs {p_min[i]:g})")
print(f"total = {pulp.value(prob.objective):g} W")
print(f"continuous power would give {sum(p_min.values()):g} W")`}

};
