/* ==========================================================================
   Code for Module 4: Python programs on PuLP and HiGHS.
   One entry a program, keyed by a short name. Each program states a model
   of its section in PuLP, solves it with HiGHS through highspy
   (pulp.HiGHS(msg=False, threads=1)) and prints the number the section
   computes. Programs that follow a tableau by hand do it with exact
   fractions, then check the answer with PuLP. Big-M stays symbolic: an
   entry aM + b is the pair (a, b), compared as a tuple.
   `title`, `what` and `try` are student text and go through md(); the code
   is plain text. Each teaching section closes with a code page
   (`CODE_BANKS_M4`) that pages through its programs.
   verify/code_check.py runs every entry with the project's PuLP and HiGHS
   and compares what it prints with `out`.
   ========================================================================== */
const CODE_BANKS_M4 = {
  'm4-code-convert': ['conv-min', 'conv-eq', 'conv-neg'],
  'm4-code-phase1': ['p1-model', 'p1-tableau', 'p1-infeas'],
  'm4-code-phase2': ['p2-run', 'p2-min', 'p2-status'],
  'm4-code-bigm': ['bigm-sym', 'bigm-numeric', 'bigm-shadow'],
  'm4-code-sens': ['sens-prices', 'sens-rhs', 'sens-cost']
};

const CODE_M4 = {

'conv-min': {
  title:'A minimization, two ways',
  what:'Solves $\\min z=3x_1+2x_2$ directly, then as $\\max(-z)$, and recovers $z^{*}$ from the second.',
  try:'Change the cost of $x_2$ from $2$ to $4$. Predict the new plan before you run it.',
  out:"min z:      x = (0, 4), z* = 8\nmax (-z):   x = (0, 4), max = -8\nrecovered:  z* = -(-8) = 8",
  py:`import pulp

def solve(sense, sign):
    prob = pulp.LpProblem("power", sense)
    x1 = pulp.LpVariable("x1", lowBound=0)
    x2 = pulp.LpVariable("x2", lowBound=0)
    prob += sign*(3*x1 + 2*x2)          # objective z, or -z
    prob += x1 + x2 >= 4
    prob += x1 + 3*x2 >= 6
    prob.solve(pulp.HiGHS(msg=False, threads=1))
    return x1.value(), x2.value(), pulp.value(prob.objective)

a1, a2, zmin = solve(pulp.LpMinimize, 1)
b1, b2, zneg = solve(pulp.LpMaximize, -1)
print(f"min z:      x = ({a1:g}, {a2:g}), z* = {zmin:g}")
print(f"max (-z):   x = ({b1:g}, {b2:g}), max = {zneg:g}")
print(f"recovered:  z* = -({zneg:g}) = {-zneg:g}")`},

'conv-eq': {
  title:'An equality row',
  what:'Solves the running model with the power budget $x_1+2x_2=9$ and shows that the origin breaks it.',
  try:'Change the budget from $9$ to $10$. Predict which limit still binds.',
  out:"status: Optimal\nx* = (3, 3), z* = 27\npower row at the origin: 0 + 2*0 = 0 but it must equal 9\nso a_1 starts at 9",
  py:`import pulp

prob = pulp.LpProblem("power_budget", pulp.LpMaximize)
x1 = pulp.LpVariable("x1", lowBound=0)
x2 = pulp.LpVariable("x2", lowBound=0)
prob += 5*x1 + 4*x2
prob += x1 <= 3, "video"
prob += x2 <= 4, "data"
prob += x1 + 2*x2 == 9, "power"            # an equality: no slack
prob.solve(pulp.HiGHS(msg=False, threads=1))

print("status:", pulp.LpStatus[prob.status])
print(f"x* = ({x1.value():g}, {x2.value():g}), z* = {pulp.value(prob.objective):g}")
# the violation of the power row at the origin is what a_1 must absorb
print("power row at the origin: 0 + 2*0 =", 0 + 2*0, "but it must equal 9")
print("so a_1 starts at", 9 - 0 - 2*0)`},

'conv-neg': {
  title:'A negative right-hand side',
  what:'Solves a model with $x_1-x_2\\le-2$, then with the row multiplied by $-1$, $-x_1+x_2\\ge2$. The answers agree.',
  try:'Change $-2$ to $-4$. Predict whether the optimal plan moves.',
  out:" x1 - x2 <= -2:  x* = (1, 5), z* = 17\n-x1 + x2 >= 2:  x* = (1, 5), z* = 17",
  py:`import pulp

def solve(flipped):
    prob = pulp.LpProblem("neg_rhs", pulp.LpMaximize)
    x1 = pulp.LpVariable("x1", lowBound=0)
    x2 = pulp.LpVariable("x2", lowBound=0)
    prob += 2*x1 + 3*x2
    prob += x1 + x2 <= 6
    if flipped:
        prob += -x1 + x2 >= 2           # multiplied by -1: the sign flips
    else:
        prob += x1 - x2 <= -2           # as written
    prob += x2 <= 5
    prob.solve(pulp.HiGHS(msg=False, threads=1))
    return x1.value(), x2.value(), pulp.value(prob.objective)

for flipped in (False, True):
    a, b, z = solve(flipped)
    form = "-x1 + x2 >= 2" if flipped else " x1 - x2 <= -2"
    print(f"{form}:  x* = ({a:g}, {b:g}), z* = {z:g}")`},

'p1-model': {
  title:'The Phase I problem itself',
  what:'Writes the running model in equation form with the artificial $a_1$, and solves $\\min W=a_1$ with PuLP.',
  try:'Change the budget to $13$, above what $x_1\\le3$ and $x_2\\le4$ allow. Predict $W^{*}$.',
  out:"W* = 0\npoint found satisfies every row: True\nverdict: feasible corner found",
  py:`import pulp

# equation form: slacks s1, s2 and the artificial a1 of the power row
prob = pulp.LpProblem("phase_one", pulp.LpMinimize)
v = {n: pulp.LpVariable(n, lowBound=0) for n in ["x1", "x2", "s1", "s2", "a1"]}
prob += v["a1"]                                   # W = a1
prob += v["x1"] + v["s1"] == 3
prob += v["x2"] + v["s2"] == 4
prob += v["x1"] + 2*v["x2"] + v["a1"] == 9
prob.solve(pulp.HiGHS(msg=False, threads=1))

W = pulp.value(prob.objective)
x = (v["x1"].value(), v["x2"].value())
print(f"W* = {W:g}")
ok = x[0] <= 3 and x[1] <= 4 and abs(x[0] + 2*x[1] - 9) < 1e-9
print("point found satisfies every row:", ok)
print("verdict:", "feasible corner found" if W < 1e-9 else "infeasible")`},

'p1-tableau': {
  title:'Phase I by tableau',
  what:'Pivots row $-W$ of the running model with exact fractions and prints $W$ and the basis after each pivot. PuLP then gives $z^{*}$.',
  try:'Start with $x_1$ entering instead of $x_2$. Predict how many pivots Phase I needs.',
  out:"x2 enters: basis ['s1', 'x2', 'a1'], W = 1\nx1 enters: basis ['s1', 'x2', 'x1'], W = 0\nPhase II will reach z* = 27.0",
  py:`from fractions import Fraction as F
import pulp

cols = ["x1", "x2", "s1", "s2", "a1"]
R = [[F(v) for v in r] for r in ([1,0,1,0,0,3], [0,1,0,1,0,4], [1,2,0,0,1,9])]
w = [F(v) for v in (-1, -2, 0, 0, 0, -9)]       # row -W after R_W - R_3
B = ["s1", "s2", "a1"]
while min(w[:-1]) < 0:
    j = w.index(min(w[:-1]))                      # most negative enters
    r = min((R[i][-1] / R[i][j], i) for i in range(3) if R[i][j] > 0)[1]
    R[r] = [v / R[r][j] for v in R[r]]
    for i in range(3):
        if i != r: R[i] = [a - R[i][j]*b for a, b in zip(R[i], R[r])]
    w = [a - w[j]*b for a, b in zip(w, R[r])]
    B[r] = cols[j]
    print(f"{cols[j]} enters: basis {B}, W = {-w[-1]}")

prob = pulp.LpProblem("mix", pulp.LpMaximize)
x1, x2 = pulp.LpVariable("x1", 0), pulp.LpVariable("x2", 0)
prob += 5*x1 + 4*x2; prob += x1 <= 3; prob += x2 <= 4; prob += x1 + 2*x2 == 9
prob.solve(pulp.HiGHS(msg=False, threads=1))
print("Phase II will reach z* =", pulp.value(prob.objective))`},

'p1-infeas': {
  title:'Phase I on an infeasible program',
  what:'Solves the Phase I problem of $x_1\\le3$, $x_2\\le4$, $x_1+x_2\\ge8$. Its optimum $W^{*}=1$ is the shortfall.',
  try:'Change $8$ to $7$. Predict $W^{*}$.',
  out:"W* = 1\nx1 + x2 reaches 7 of the 8 required\nverdict: infeasible: Phase II never starts",
  py:`import pulp

prob = pulp.LpProblem("phase_one", pulp.LpMinimize)
v = {n: pulp.LpVariable(n, lowBound=0) for n in ["x1", "x2", "s1", "s2", "s3", "a1"]}
prob += v["a1"]                                   # W = a1
prob += v["x1"] + v["s1"] == 3
prob += v["x2"] + v["s2"] == 4
prob += v["x1"] + v["x2"] - v["s3"] + v["a1"] == 8   # surplus s3, artificial a1
prob.solve(pulp.HiGHS(msg=False, threads=1))

W = pulp.value(prob.objective)
print(f"W* = {W:g}")
print(f"x1 + x2 reaches {v['x1'].value() + v['x2'].value():g} of the 8 required")
print("verdict:", "feasible" if W < 1e-9 else "infeasible: Phase II never starts")`},

'p2-run': {
  title:'The Phase II pivot',
  what:'Starts from the Phase II tableau at $(1,4)$, pivots with exact fractions until row $z$ has no negative entry, and checks with PuLP.',
  try:'Change the objective to $2x_1+4x_2$ and rebuild row $z$. Predict whether Phase II pivots at all.',
  out:"s2 enters, s1 leaves: z = 27\nfinal basis ['s2', 'x2', 'x1'] values ['1', '3', '3']\nPuLP: x* = (3, 3), z* = 27",
  py:`from fractions import Fraction as F
import pulp

cols = ["x1", "x2", "s1", "s2"]
R = [[F(v) for v in r] for r in ([0,0,1,2,2], [0,1,0,1,4], [1,0,0,-2,1])]
z = [F(v) for v in (0, 0, 0, -6, 21)]           # row z after Phase I
B = ["s1", "x2", "x1"]
while min(z[:-1]) < 0:
    j = z.index(min(z[:-1]))
    r = min((R[i][-1] / R[i][j], i) for i in range(3) if R[i][j] > 0)[1]
    R[r] = [v / R[r][j] for v in R[r]]
    for i in range(3):
        if i != r: R[i] = [a - R[i][j]*b for a, b in zip(R[i], R[r])]
    z = [a - z[j]*b for a, b in zip(z, R[r])]
    print(f"{cols[j]} enters, {B[r]} leaves: z = {z[-1]}"); B[r] = cols[j]
print("final basis", B, "values", [str(row[-1]) for row in R])

prob = pulp.LpProblem("mix", pulp.LpMaximize)
x1, x2 = pulp.LpVariable("x1", 0), pulp.LpVariable("x2", 0)
prob += 5*x1 + 4*x2; prob += x1 <= 3; prob += x2 <= 4; prob += x1 + 2*x2 == 9
prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"PuLP: x* = ({x1.value():g}, {x2.value():g}), z* = {pulp.value(prob.objective):g}")`},

'p2-min': {
  title:'The minimization, solved',
  what:'Solves $\\min z=3x_1+2x_2$ with $x_1+x_2\\ge4$, $x_1+3x_2\\ge6$ and prints each surplus at the optimum.',
  try:'Change the first row to $x_1+x_2\\ge5$. Predict which surplus becomes $0$.',
  out:"x* = (0, 4), z* = 8\nsurplus of first row: 0\nsurplus of second row: 6\nmax (-z) would end with RHS -8.0",
  py:`import pulp

prob = pulp.LpProblem("power", pulp.LpMinimize)
x1 = pulp.LpVariable("x1", lowBound=0)
x2 = pulp.LpVariable("x2", lowBound=0)
prob += 3*x1 + 2*x2
prob += x1 + x2 >= 4, "first"
prob += x1 + 3*x2 >= 6, "second"
prob.solve(pulp.HiGHS(msg=False, threads=1))

print(f"x* = ({x1.value():g}, {x2.value():g}), z* = {pulp.value(prob.objective):g}")
# a row a.x >= b is stored as a.x - b >= 0, so its value is the surplus
for name, con in prob.constraints.items():
    print(f"surplus of {name} row: {con.value():g}")
print("max (-z) would end with RHS", -pulp.value(prob.objective))`},

'p2-status': {
  title:'An infeasible status',
  what:'Gives PuLP the infeasible variant and prints the status HiGHS reports.',
  try:'Raise the limit $x_2\\le4$ to $x_2\\le5$. Predict the status and $z^{*}$.',
  out:"status: Infeasible\nlargest x1 + x2 allowed by the limits: 7\nshortfall W* = 1",
  py:`import pulp

prob = pulp.LpProblem("infeasible_mix", pulp.LpMaximize)
x1 = pulp.LpVariable("x1", lowBound=0)
x2 = pulp.LpVariable("x2", lowBound=0)
prob += 5*x1 + 4*x2
prob += x1 <= 3
prob += x2 <= 4
prob += x1 + x2 >= 8                 # at most 3 + 4 = 7 is possible
prob.solve(pulp.HiGHS(msg=False, threads=1))

print("status:", pulp.LpStatus[prob.status])
print("largest x1 + x2 allowed by the limits:", 3 + 4)
print("shortfall W* =", 8 - (3 + 4))`},

'bigm-sym': {
  title:'Big-M with $M$ as a symbol',
  what:'Runs Big-M on the running model. Each entry of row $0$ is a pair $(a,b)$ for $aM+b$, and Python compares pairs as tuples.',
  try:'Swap the costs to $4x_1+5x_2$ and rebuild row $0$. Predict the first entering variable.',
  out:"x2 enters: z = -1M + 16\nx1 enters: z = 0M + 21\ns2 enters: z = 0M + 27\nentry under a1: 1M + 2\nPuLP z* = 27.0",
  py:`from fractions import Fraction as F
import pulp

cols = ["x1", "x2", "s1", "s2", "a1"]
R = [[F(v) for v in r] for r in ([1,0,1,0,0,3], [0,1,0,1,0,4], [1,2,0,0,1,9])]
m = [F(v) for v in (-1, -2, 0, 0, 0, -9)]       # M parts of row 0
c = [F(v) for v in (-5, -4, 0, 0, 0, 0)]        # constant parts
B = ["s1", "s2", "a1"]
while min((m[j], c[j]) for j in range(5)) < (0, 0):
    j = min(range(5), key=lambda k: (m[k], c[k]))
    r = min((R[i][-1] / R[i][j], i) for i in range(3) if R[i][j] > 0)[1]
    R[r] = [v / R[r][j] for v in R[r]]
    for i in range(3):
        if i != r: R[i] = [a - R[i][j]*b for a, b in zip(R[i], R[r])]
    m = [a - m[j]*b for a, b in zip(m, R[r])]; c = [a - c[j]*b for a, b in zip(c, R[r])]
    B[r] = cols[j]
    print(f"{cols[j]} enters: z = {m[-1]}M + {c[-1]}")
print("entry under a1:", f"{m[4]}M + {c[4]}")
prob = pulp.LpProblem("mix", pulp.LpMaximize)
x1, x2 = pulp.LpVariable("x1", 0), pulp.LpVariable("x2", 0)
prob += 5*x1 + 4*x2; prob += x1 <= 3; prob += x2 <= 4; prob += x1 + 2*x2 == 9
prob.solve(pulp.HiGHS(msg=False, threads=1)); print("PuLP z* =", pulp.value(prob.objective))`},

'bigm-numeric': {
  title:'A numeric $M$ can be too small',
  what:'Solves the Big-M version of the minimization with numbers in place of $M$. A small value lets the artificials stay positive and gives a wrong plan.',
  try:'Add $M=3$ to the list. Predict whether the plan is right.',
  out:"M =  0.4: x = (0, 0), a1 + a2 = 10, wrong: artificials stay\nM =    1: x = (0, 2), a1 + a2 = 2, wrong: artificials stay\nM =   10: x = (0, 4), a1 + a2 = 0, right\nthe true optimum is x = (0, 4) with z* = 8",
  py:`import pulp

for M in [0.4, 1, 10]:
    prob = pulp.LpProblem("bigM", pulp.LpMinimize)
    x1, x2 = pulp.LpVariable("x1", 0), pulp.LpVariable("x2", 0)
    s1, s2 = pulp.LpVariable("s1", 0), pulp.LpVariable("s2", 0)
    a1, a2 = pulp.LpVariable("a1", 0), pulp.LpVariable("a2", 0)
    prob += 3*x1 + 2*x2 + M*(a1 + a2)         # a numeric penalty
    prob += x1 + x2 - s1 + a1 == 4
    prob += x1 + 3*x2 - s2 + a2 == 6
    prob.solve(pulp.HiGHS(msg=False, threads=1))
    art = a1.value() + a2.value()
    verdict = "right" if art < 1e-9 else "wrong: artificials stay"
    print(f"M = {M:>4}: x = ({x1.value():g}, {x2.value():g}), a1 + a2 = {art:g}, {verdict}")
print("the true optimum is x = (0, 4) with z* = 8")`},

'bigm-shadow': {
  title:'The $a_1$ column as a price',
  what:'The final Big-M row holds $M+2$ under $a_1$. Its constant part $2$ is the gain from one more unit of the power budget, checked here by solving again.',
  try:'Predict $z^{*}$ for a budget of $11$, then run <code>zstar(11)</code>.',
  out:"budget 9: z* = 27\nbudget 10: z* = 29\ngain per unit = 2  (constant part of M + 2)",
  py:`import pulp

def zstar(budget):
    prob = pulp.LpProblem("mix", pulp.LpMaximize)
    x1 = pulp.LpVariable("x1", lowBound=0)
    x2 = pulp.LpVariable("x2", lowBound=0)
    prob += 5*x1 + 4*x2
    prob += x1 <= 3
    prob += x2 <= 4
    prob += x1 + 2*x2 == budget
    prob.solve(pulp.HiGHS(msg=False, threads=1))
    return pulp.value(prob.objective)

z9, z10 = zstar(9), zstar(10)
print(f"budget 9: z* = {z9:g}")
print(f"budget 10: z* = {z10:g}")
print(f"gain per unit = {z10 - z9:g}  (constant part of M + 2)")`},

'sens-prices': {
  title:'Shadow prices by re-solving',
  what:'Adds one unit to each right-hand side of the running model in turn and prints the gain in $z^{*}$.',
  try:'Predict the gain from one unit less of $x_1\\le3$, then change <code>+ 1</code> to <code>- 1</code>.',
  out:"z* = 27\nx1 <= 3: shadow price 3\nx2 <= 4: shadow price 0\nx1 + 2x2 = 9: shadow price 2",
  py:`import pulp

def zstar(b):
    prob = pulp.LpProblem("mix", pulp.LpMaximize)
    x1 = pulp.LpVariable("x1", lowBound=0)
    x2 = pulp.LpVariable("x2", lowBound=0)
    prob += 5*x1 + 4*x2
    prob += x1 <= b[0]
    prob += x2 <= b[1]
    prob += x1 + 2*x2 == b[2]
    prob.solve(pulp.HiGHS(msg=False, threads=1))
    return pulp.value(prob.objective)

b = [3, 4, 9]
base = zstar(b)
print(f"z* = {base:g}")
for i, name in enumerate(["x1 <= 3", "x2 <= 4", "x1 + 2x2 = 9"]):
    bb = list(b); bb[i] += 1
    print(f"{name}: shadow price {zstar(bb) - base:g}")`},

'sens-rhs': {
  title:'The range of $b_1$',
  what:'Moves the limit $x_1\\le b_1$ from $1$ to $10$ and prints $z^{*}$ with its gain per unit. The gain stays $3$ between $1$ and $9$.',
  try:'Predict $z^{*}$ at $b_1=0.5$ before you add it to the list.',
  out:"b1 =  1: z* = 21\nb1 =  2: z* = 24  gain 3\nb1 =  3: z* = 27  gain 3\nb1 =  4: z* = 30  gain 3\nb1 =  5: z* = 33  gain 3\nb1 =  6: z* = 36  gain 3\nb1 =  7: z* = 39  gain 3\nb1 =  8: z* = 42  gain 3\nb1 =  9: z* = 45  gain 3\nb1 = 10: z* = 45  gain 0",
  py:`import pulp

def zstar(b1):
    prob = pulp.LpProblem("mix", pulp.LpMaximize)
    x1 = pulp.LpVariable("x1", lowBound=0)
    x2 = pulp.LpVariable("x2", lowBound=0)
    prob += 5*x1 + 4*x2
    prob += x1 <= b1
    prob += x2 <= 4
    prob += x1 + 2*x2 == 9
    prob.solve(pulp.HiGHS(msg=False, threads=1))
    return pulp.value(prob.objective)

prev = None
for b1 in range(1, 11):
    z = zstar(b1)
    gain = "" if prev is None else f"  gain {z - prev:g}"
    print(f"b1 = {b1:>2}: z* = {z:g}{gain}")
    prev = z`},

'sens-cost': {
  title:'The range of $c_1$',
  what:'Changes the coefficient $c_1$ of $x_1$ and prints the optimal plan. The plan $(3,3)$ holds for every $c_1$ above $2$.',
  try:'Predict the plan at $c_1=-1$, then add it to the list.',
  out:"c1 =   0: x* = (1, 4), z* = 16\nc1 =   1: x* = (1, 4), z* = 17\nc1 = 1.5: x* = (1, 4), z* = 17.5\nc1 = 2.5: x* = (3, 3), z* = 19.5\nc1 =   3: x* = (3, 3), z* = 21\nc1 =   5: x* = (3, 3), z* = 27\nc1 =   8: x* = (3, 3), z* = 36",
  py:`import pulp

def plan(c1):
    prob = pulp.LpProblem("mix", pulp.LpMaximize)
    x1 = pulp.LpVariable("x1", lowBound=0)
    x2 = pulp.LpVariable("x2", lowBound=0)
    prob += c1*x1 + 4*x2
    prob += x1 <= 3
    prob += x2 <= 4
    prob += x1 + 2*x2 == 9
    prob.solve(pulp.HiGHS(msg=False, threads=1))
    return x1.value(), x2.value(), pulp.value(prob.objective)

for c1 in [0, 1, 1.5, 2.5, 3, 5, 8]:
    a, b, z = plan(c1)
    print(f"c1 = {c1:>3}: x* = ({a:g}, {b:g}), z* = {z:g}")`}

};
