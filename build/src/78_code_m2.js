/* ==========================================================================
   Code for Module 2: Python programs on PuLP and HiGHS.
   One entry a program, keyed by a short name. Each program states one model
   of its section in PuLP, solves it with HiGHS through highspy
   (pulp.HiGHS(msg=False, threads=1)) and prints the number the section
   computes, in the words of the slide.
   `title`, `what` and `try` are student text and go through md(); the code
   is plain text. Each teaching section closes with a code page
   (`CODE_BANKS_M2`) that pages through its programs.
   verify/code_check.py runs every entry with the project's PuLP and HiGHS
   and compares what it prints with `out`.
   ========================================================================== */
const CODE_BANKS_M2 = {
  'm2-code-model':    ['mix-solve', 'mix-check', 'mix-diet'],
  'm2-code-graph':    ['graph-iso', 'graph-min', 'graph-contact'],
  'm2-code-corner':   ['corner-table', 'corner-tie', 'corner-unbounded', 'corner-infeasible'],
  'm2-code-assume':   ['assume-sens', 'assume-round', 'assume-int'],
  'm2-code-standard': ['std-data', 'std-convert', 'std-origin']
};

const CODE_M2 = {

/* -------------------------------------------------------------- 2.1 ---- */
'mix-solve': {
  title:'The traffic-mix model',
  what:'States the traffic-mix model, solves it, and prints the status, the plan and the revenue.',
  try:'Raise the link capacity from $4$ to $5$. Predict the new plan and revenue before you run it.',
  out:'status: Optimal\nx1 = 2, x2 = 2\nz* = 50',
  py:`import pulp

# traffic-mix model: video x1, data x2, in units of 100 Mb/s
prob = pulp.LpProblem("traffic_mix", pulp.LpMaximize)
x1 = pulp.LpVariable("x1", lowBound=0)
x2 = pulp.LpVariable("x2", lowBound=0)

prob += 15*x1 + 10*x2, "revenue"
prob += x1 <= 2, "video_demand"
prob += x2 <= 3, "data_demand"
prob += x1 + x2 <= 4, "link_capacity"

prob.solve(pulp.HiGHS(msg=False, threads=1))
print("status:", pulp.LpStatus[prob.status])
print(f"x1 = {x1.value():g}, x2 = {x2.value():g}")
print(f"z* = {pulp.value(prob.objective):g}")`},

'mix-check': {
  title:'Checking a plan against the constraints',
  what:'Solves the model, then prints each constraint at the optimum: its left side, its limit and the unused amount.',
  try:'Predict which constraint keeps unused capacity at the optimum. Then run it.',
  out:'video_demand   2 <= 2   unused 0\ndata_demand    2 <= 3   unused 1\nlink_capacity  4 <= 4   unused 0\ncommon-sense plan (2, 2): z = 50',
  py:`import pulp

prob = pulp.LpProblem("traffic_mix", pulp.LpMaximize)
x1 = pulp.LpVariable("x1", lowBound=0)
x2 = pulp.LpVariable("x2", lowBound=0)
prob += 15*x1 + 10*x2
prob += x1 <= 2, "video_demand"
prob += x2 <= 3, "data_demand"
prob += x1 + x2 <= 4, "link_capacity"
prob.solve(pulp.HiGHS(msg=False, threads=1))

# left side, limit and unused amount of every constraint
for name, con in prob.constraints.items():
    lhs, rhs = pulp.value(con.expr), -con.constant
    print(f"{name:14s} {lhs:g} <= {rhs:g}   unused {rhs - lhs:g}")

# the common-sense plan earns the same
print(f"common-sense plan (2, 2): z = {15*2 + 10*2}")`},

'mix-diet': {
  title:'A model with no feasible plan',
  what:'States the meal-plan model with its equality and prints the status the solver returns.',
  try:'Change the protein need from $180$ to $175$. Predict the status, then run it.',
  out:'status: Infeasible',
  py:`import pulp

# servings of three foods; cost 4, 3 and 2 per serving
prob = pulp.LpProblem("meal_plan", pulp.LpMinimize)
x = [pulp.LpVariable(f"x{j}", lowBound=0) for j in (1, 2, 3)]

prob += 4*x[0] + 3*x[1] + 2*x[2], "cost"
prob += 30*x[0] + 10*x[1] + 5*x[2] >= 180, "protein"
prob += 20*x[0] + 40*x[1] + 10*x[2] == 200, "carbohydrate"
prob += 5*x[0] + 2*x[1] + 8*x[2] <= 30, "vitamins"

prob.solve(pulp.HiGHS(msg=False, threads=1))
print("status:", pulp.LpStatus[prob.status])`},

/* -------------------------------------------------------------- 2.2 ---- */
'graph-iso': {
  title:'Iso-profit lines',
  what:'Solves the traffic-mix model, then prints the slope of the iso-profit lines and where three of them cross the axes.',
  try:'Change the revenues to $6$ and $2$. Predict the slope first.',
  out:'slope = -c1/c2 = -1.5\nz = 20: x1-intercept 1.333, x2-intercept 2\nz = 40: x1-intercept 2.667, x2-intercept 4\nz = 50: x1-intercept 3.333, x2-intercept 5',
  py:`import pulp

c1, c2 = 15, 10
prob = pulp.LpProblem("traffic_mix", pulp.LpMaximize)
x1 = pulp.LpVariable("x1", lowBound=0)
x2 = pulp.LpVariable("x2", lowBound=0)
prob += c1*x1 + c2*x2
prob += x1 <= 2
prob += x2 <= 3
prob += x1 + x2 <= 4
prob.solve(pulp.HiGHS(msg=False, threads=1))
zstar = pulp.value(prob.objective)

print(f"slope = -c1/c2 = {-c1/c2:g}")
for level in (20, 40, zstar):
    # on each axis the other variable is zero
    print(f"z = {level:g}: x1-intercept {level/c1:.3f}, x2-intercept {level/c2:g}")`},

'graph-min': {
  title:'A graphical minimization',
  what:'Solves $\\min z=3x_1+2x_2$ subject to $x_1+x_2\\ge4$ and $x_1+3x_2\\ge6$, and prints the cost at each corner.',
  try:'Change the cost of $x_2$ from $2$ to $4$. Predict the cheapest corner before you run it.',
  out:'status: Optimal\nx* = (0, 4), z* = 8\ncorner (0, 4): z = 8\ncorner (3, 1): z = 11\ncorner (6, 0): z = 18',
  py:`import pulp

prob = pulp.LpProblem("min_cost", pulp.LpMinimize)
x1 = pulp.LpVariable("x1", lowBound=0)
x2 = pulp.LpVariable("x2", lowBound=0)
prob += 3*x1 + 2*x2
prob += x1 + x2 >= 4
prob += x1 + 3*x2 >= 6
prob.solve(pulp.HiGHS(msg=False, threads=1))

print("status:", pulp.LpStatus[prob.status])
print(f"x* = ({x1.value():g}, {x2.value():g}), z* = {pulp.value(prob.objective):g}")
# the three corners found by hand
for p in [(0, 4), (3, 1), (6, 0)]:
    print(f"corner {p}: z = {3*p[0] + 2*p[1]}")`},

'graph-contact': {
  title:'The last contact of the iso-profit line',
  what:'Asks whether any feasible plan reaches revenue $z$, by adding $15x_1+10x_2\\ge z$ to the model.',
  try:'Add the level $z=49.5$. Predict the status before you run it.',
  out:'z >= 30: Optimal\nz >= 50: Optimal\nz >= 55: Infeasible',
  py:`import pulp

def reaches(level):
    prob = pulp.LpProblem("contact", pulp.LpMaximize)
    x1 = pulp.LpVariable("x1", lowBound=0)
    x2 = pulp.LpVariable("x2", lowBound=0)
    prob += 0*x1                       # no objective: only feasibility
    prob += x1 <= 2
    prob += x2 <= 3
    prob += x1 + x2 <= 4
    prob += 15*x1 + 10*x2 >= level   # the iso-profit line or beyond
    prob.solve(pulp.HiGHS(msg=False, threads=1))
    return pulp.LpStatus[prob.status]

for level in (30, 50, 55):
    print(f"z >= {level}: {reaches(level)}")`},

/* -------------------------------------------------------------- 2.3 ---- */
'corner-table': {
  title:'The corner table',
  what:'Fixes the plan at each corner of the traffic-mix region with bounds, solves, and prints the revenue there and at the optimum.',
  try:'Add the crossing $(4,0)$ to the list. Predict the status before you run it.',
  out:'(0, 0): Optimal, z = 0\n(2, 0): Optimal, z = 30\n(2, 2): Optimal, z = 50\n(1, 3): Optimal, z = 45\n(0, 3): Optimal, z = 30',
  py:`import pulp

def revenue_at(a, b):
    prob = pulp.LpProblem("corner", pulp.LpMaximize)
    x1 = pulp.LpVariable("x1", lowBound=a, upBound=a)   # fixed at a
    x2 = pulp.LpVariable("x2", lowBound=b, upBound=b)   # fixed at b
    prob += 15*x1 + 10*x2
    prob += x1 <= 2
    prob += x2 <= 3
    prob += x1 + x2 <= 4
    prob.solve(pulp.HiGHS(msg=False, threads=1))
    return pulp.LpStatus[prob.status], pulp.value(prob.objective)

for p in [(0, 0), (2, 0), (2, 2), (1, 3), (0, 3)]:
    status, z = revenue_at(*p)
    print(f"{p}: {status}, z = {z:g}")`},

'corner-tie': {
  title:'Multiple optima',
  what:'Solves the traffic-mix model with $z=10x_1+10x_2$. The solver returns one corner, and both ends of the optimal edge give the same value.',
  try:'Set the coefficient of $x_1$ to $15$. Predict whether the tie survives.',
  out:'z* = 40\nz(1, 3) = 40\nz(2, 2) = 40\nz(1.5, 2.5) = 40',
  py:`import pulp

prob = pulp.LpProblem("tie", pulp.LpMaximize)
x1 = pulp.LpVariable("x1", lowBound=0)
x2 = pulp.LpVariable("x2", lowBound=0)
prob += 10*x1 + 10*x2
prob += x1 <= 2
prob += x2 <= 3
prob += x1 + x2 <= 4
prob.solve(pulp.HiGHS(msg=False, threads=1))

print(f"z* = {pulp.value(prob.objective):g}")
# both ends of the edge x1 + x2 = 4 and a point between them
for p in [(1, 3), (2, 2), (1.5, 2.5)]:
    print(f"z{p} = {10*p[0] + 10*p[1]:g}")`},

'corner-unbounded': {
  title:'An unbounded program',
  what:'Maximizes $x_1+x_2$ over a region with no upper edge, then minimizes it over the same region.',
  try:'Add the constraint $x_1\\le 6$. Predict the new status of the maximization.',
  out:'maximize: Unbounded\nminimize: Optimal z* = 0',
  py:`import pulp

def solve(sense):
    prob = pulp.LpProblem("ray", sense)
    x1 = pulp.LpVariable("x1", lowBound=0)
    x2 = pulp.LpVariable("x2", lowBound=0)
    prob += x1 + x2
    prob += -x1 + x2 <= 1
    prob += x1 - 2*x2 <= 2
    prob.solve(pulp.HiGHS(msg=False, threads=1))
    return prob

print("maximize:", pulp.LpStatus[solve(pulp.LpMaximize).status])
low = solve(pulp.LpMinimize)
print("minimize:", pulp.LpStatus[low.status], f"z* = {pulp.value(low.objective):g}")`},

'corner-infeasible': {
  title:'An infeasible program',
  what:'States two constraints whose feasible sides do not meet when $x\\ge0$, and prints the status.',
  try:'Change $x_1+2x_2\\ge6$ to $x_1+2x_2\\ge4$. Predict the status and the optimum.',
  out:'status: Infeasible\nlargest x1 + 2*x2 = 4',
  py:`import pulp

prob = pulp.LpProblem("empty", pulp.LpMaximize)
x1 = pulp.LpVariable("x1", lowBound=0)
x2 = pulp.LpVariable("x2", lowBound=0)
prob += x1 + x2
prob += x1 + x2 <= 2
prob += x1 + 2*x2 >= 6
prob.solve(pulp.HiGHS(msg=False, threads=1))

print("status:", pulp.LpStatus[prob.status])
# the largest x1 + 2*x2 allowed by x1 + x2 <= 2 is at (0, 2)
print("largest x1 + 2*x2 =", 0 + 2*2)`},

/* -------------------------------------------------------------- 2.4 ---- */
'assume-sens': {
  title:'Sensitivity to the video revenue',
  what:'Solves the traffic-mix model for several values of the video revenue $c_1$ and prints the plan and $z^{*}$.',
  try:'Add $c_1=10$ to the list. Predict what makes that case different.',
  out:'c1 =  5: plan (1, 3), z* = 35\nc1 =  8: plan (1, 3), z* = 38\nc1 = 14: plan (2, 2), z* = 48\nc1 = 15: plan (2, 2), z* = 50\nc1 = 20: plan (2, 2), z* = 60',
  py:`import pulp

def best(c1):
    prob = pulp.LpProblem("mix", pulp.LpMaximize)
    x1 = pulp.LpVariable("x1", lowBound=0)
    x2 = pulp.LpVariable("x2", lowBound=0)
    prob += c1*x1 + 10*x2
    prob += x1 <= 2
    prob += x2 <= 3
    prob += x1 + x2 <= 4
    prob.solve(pulp.HiGHS(msg=False, threads=1))
    return x1.value(), x2.value(), pulp.value(prob.objective)

for c1 in (5, 8, 14, 15, 20):
    a, b, z = best(c1)
    print(f"c1 = {c1:2d}: plan ({a:g}, {b:g}), z* = {z:g}")`},

'assume-round': {
  title:'Rounding a fractional optimum',
  what:'Solves $\\max x_1+2x_2$ with $-2x_1+2x_2\\le1$ and $2x_1+2x_2\\le7$, then tests the two rounded plans.',
  try:'Change the second limit from $7$ to $8$. Predict whether the rounding still fails.',
  out:'LP: (1.5, 2), z = 5.5\n(1, 2) feasible: False\n(2, 2) feasible: False',
  py:`import pulp

prob = pulp.LpProblem("divisible", pulp.LpMaximize)
x1 = pulp.LpVariable("x1", lowBound=0)
x2 = pulp.LpVariable("x2", lowBound=0)
prob += x1 + 2*x2
prob += -2*x1 + 2*x2 <= 1
prob += 2*x1 + 2*x2 <= 7
prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"LP: ({x1.value():g}, {x2.value():g}), z = {pulp.value(prob.objective):g}")

# both roundings of x1 = 1.5, with x2 = 2
for a, b in [(1, 2), (2, 2)]:
    ok = (-2*a + 2*b <= 1) and (2*a + 2*b <= 7)
    print(f"({a}, {b}) feasible: {ok}")`},

'assume-int': {
  title:'The integer optimum',
  what:'Solves the same program with whole-number variables (`cat="Integer"`) and prints the integer optimum.',
  try:'Remove `cat="Integer"` from $x_2$ only. Predict the new optimum.',
  out:'status: Optimal\ninteger: (2, 1), z = 4\nLP value 5.5 is an upper bound on it',
  py:`import pulp

prob = pulp.LpProblem("whole", pulp.LpMaximize)
x1 = pulp.LpVariable("x1", lowBound=0, cat="Integer")
x2 = pulp.LpVariable("x2", lowBound=0, cat="Integer")
prob += x1 + 2*x2
prob += -2*x1 + 2*x2 <= 1
prob += 2*x1 + 2*x2 <= 7
prob.solve(pulp.HiGHS(msg=False, threads=1))

print("status:", pulp.LpStatus[prob.status])
print(f"integer: ({x1.value():g}, {x2.value():g}), z = {pulp.value(prob.objective):g}")
print("LP value 5.5 is an upper bound on it")`},

/* -------------------------------------------------------------- 2.5 ---- */
'std-data': {
  title:'The model as data',
  what:'Builds the traffic-mix model from $\\mathbf c$, $A$ and $\\mathbf b$ in loops, the way a large model is built.',
  try:'Add a third class with revenue $18$ that uses the link only. Predict the size of $A$ and the new $z^{*}$.',
  out:'m = 3 constraints, n = 2 variables\nx* = (2, 2), z* = 50',
  py:`import pulp

c = [15, 10]
A = [[1, 0],
     [0, 1],
     [1, 1]]
b = [2, 3, 4]
m, n = len(A), len(c)

prob = pulp.LpProblem("standard_form", pulp.LpMaximize)
x = [pulp.LpVariable(f"x{j+1}", lowBound=0) for j in range(n)]
prob += pulp.lpSum(c[j]*x[j] for j in range(n))
for i in range(m):
    prob += pulp.lpSum(A[i][j]*x[j] for j in range(n)) <= b[i]

prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"m = {m} constraints, n = {n} variables")
print("x* = (" + ", ".join(f"{v.value():g}" for v in x) + f"), z* = {pulp.value(prob.objective):g}")`},

'std-convert': {
  title:'A model and its standard form',
  what:'Solves $\\min z=4x_1-x_2$ with $x_2$ free, then its standard form with $x_2=x_2^{+}-x_2^{-}$, and compares the answers.',
  try:'Drop the limit $x_1+x_2\\le5$ from both. Predict the status of each.',
  out:'original: x = (0, 5), z* = -5\nstandard: x2+ = 5, x2- = 0, w* = 5',
  py:`import pulp

S = pulp.HiGHS(msg=False, threads=1)
# the original: a minimization with x2 free
p = pulp.LpProblem("original", pulp.LpMinimize)
x1 = pulp.LpVariable("x1", lowBound=0)
x2 = pulp.LpVariable("x2", lowBound=None)
p += 4*x1 - x2
p += -x1 + 2*x2 >= -3
p += x1 + x2 <= 5
p.solve(S)
print(f"original: x = ({x1.value():g}, {x2.value():g}), z* = {pulp.value(p.objective):g}")

# standard form: max w = -z, constraints <= with b >= 0, x2 split
q = pulp.LpProblem("standard", pulp.LpMaximize)
y1, yp, ym = (pulp.LpVariable(v, lowBound=0) for v in ("x1", "x2p", "x2m"))
q += -4*y1 + yp - ym
q += y1 - 2*yp + 2*ym <= 3
q += y1 + yp - ym <= 5
q.solve(S)
print(f"standard: x2+ = {yp.value():g}, x2- = {ym.value():g}, w* = {pulp.value(q.objective):g}")`},

'std-origin': {
  title:'The origin as a starting corner',
  what:'Tests the origin against every constraint of the traffic-mix model, then solves and prints the path value at each corner.',
  try:'Change the capacity row to $x_1+x_2\\ge 1$. Predict whether the origin is still feasible.',
  out:'origin feasible: True\ncorner (0, 0): z = 0\ncorner (2, 0): z = 30\ncorner (2, 2): z = 50\nsolver z* = 50',
  py:`import pulp

prob = pulp.LpProblem("origin", pulp.LpMaximize)
x1 = pulp.LpVariable("x1", lowBound=0)
x2 = pulp.LpVariable("x2", lowBound=0)
prob += 15*x1 + 10*x2
prob += x1 <= 2
prob += x2 <= 3
prob += x1 + x2 <= 4

# set the origin and test each constraint there
x1.varValue, x2.varValue = 0, 0
print("origin feasible:", all(con.valid() for con in prob.constraints.values()))

# the corners on one path from the origin to the optimum
for p in [(0, 0), (2, 0), (2, 2)]:
    print(f"corner {p}: z = {15*p[0] + 10*p[1]}")
prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"solver z* = {pulp.value(prob.objective):g}")`}

};
