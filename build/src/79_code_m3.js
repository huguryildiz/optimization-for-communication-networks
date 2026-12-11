/* ==========================================================================
   Code for Module 3: Python programs on PuLP and HiGHS.
   One entry a program, keyed by a short name. Each program states a model
   of its section in PuLP, solves it with HiGHS through highspy
   (pulp.HiGHS(msg=False, threads=1)) and prints the number the section
   computes. Programs that follow the tableau by hand do it with NumPy or
   with exact fractions, then check the answer with PuLP.
   `title`, `what` and `try` are student text and go through md(); the code
   is plain text. Each teaching section closes with a code page
   (`CODE_BANKS_M3`) that pages through its programs.
   verify/code_check.py runs every entry with the project's PuLP and HiGHS
   and compares what it prints with `out`.
   ========================================================================== */
const CODE_BANKS_M3 = {
  'm3-code-bfs': ['bfs-slack', 'bfs-list', 'bfs-corner'],
  'm3-code-ratio': ['ratio-enter', 'ratio-second', 'ratio-gain'],
  'm3-code-tableau': ['tab-pivot', 'tab-path2', 'tab-three', 'tab-shadow'],
  'm3-code-special': ['spec-degen', 'spec-unb', 'spec-tie']
};

const CODE_M3 = {

'bfs-slack': {
  title:'Slacks at the optimum',
  what:'Solves the traffic mix and prints every variable, slacks included, with its role at the optimum.',
  try:'Change the objective to $10x_1+15x_2$. Predict which slacks become $0$ and which stays positive.',
  out:"x1 = 2   basic\nx2 = 2   basic\ns1 = 0   nonbasic (0)\ns2 = 1   basic\ns3 = 0   nonbasic (0)\nz* = 50",
  py:`import pulp

# traffic-mix model; each limit is named so its slack can be read
prob = pulp.LpProblem("traffic_mix", pulp.LpMaximize)
x1 = pulp.LpVariable("x1", lowBound=0)
x2 = pulp.LpVariable("x2", lowBound=0)
prob += 15*x1 + 10*x2
prob += x1 <= 2, "s1"
prob += x2 <= 3, "s2"
prob += x1 + x2 <= 4, "s3"
prob.solve(pulp.HiGHS(msg=False, threads=1))

# a constraint a.x <= b is stored as a.x - b <= 0, so its slack is -(a.x - b)
values = {"x1": x1.value(), "x2": x2.value()}
for name, con in prob.constraints.items():
    values[name] = round(-con.value(), 9) + 0.0
for name, v in values.items():
    print(f"{name} = {v:g}  ", "basic" if v > 1e-9 else "nonbasic (0)")
print(f"z* = {pulp.value(prob.objective):g}")`},

'bfs-list': {
  title:'Every basic solution',
  what:'Chooses two nonbasic variables in all ten ways, solves for the other three and marks each basic solution feasible or not.',
  try:'Change the data limit from $3$ to $5$. Predict how many basic solutions stay feasible.',
  out:"nonbasic x1,x2: (0,0) feasible\nnonbasic x1,s1: no point\nnonbasic x1,s2: (0,3) feasible\nnonbasic x1,s3: (0,4) infeasible\nnonbasic x2,s1: (2,0) feasible\nnonbasic x2,s2: no point\nnonbasic x2,s3: (4,0) infeasible\nnonbasic s1,s2: (2,3) infeasible\nnonbasic s1,s3: (2,2) feasible\nnonbasic s2,s3: (1,3) feasible\nfeasible basic solutions: 5\nbest corner from PuLP: (2,2)",
  py:`import itertools
import numpy as np
import pulp

# equation form [A | I] v = b with v = (x1, x2, s1, s2, s3)
names = ["x1", "x2", "s1", "s2", "s3"]
M = np.array([[1, 0, 1, 0, 0], [0, 1, 0, 1, 0], [1, 1, 0, 0, 1]], float)
b = np.array([2, 3, 4], float)
feasible = 0
for nb in itertools.combinations(range(5), 2):        # two nonbasic variables
    basic = [j for j in range(5) if j not in nb]
    if abs(np.linalg.det(M[:, basic])) < 1e-9:
        print(f"nonbasic {names[nb[0]]},{names[nb[1]]}: no point"); continue
    v = np.zeros(5); v[basic] = np.linalg.solve(M[:, basic], b)
    ok = (v >= -1e-9).all(); feasible += ok
    print(f"nonbasic {names[nb[0]]},{names[nb[1]]}: ({v[0]:g},{v[1]:g})", "feasible" if ok else "infeasible")
print("feasible basic solutions:", feasible)

prob = pulp.LpProblem("mix", pulp.LpMaximize)
x = [pulp.LpVariable(n, lowBound=0) for n in names[:2]]
prob += 15*x[0] + 10*x[1]
for i in range(3):
    prob += pulp.lpSum(M[i, j]*x[j] for j in range(2)) <= b[i]
prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"best corner from PuLP: ({x[0].value():g},{x[1].value():g})")`},

'bfs-corner': {
  title:'One basis, one corner',
  what:'Sets $s_1=s_3=0$, solves the three equations for $x_1$, $x_2$ and $s_2$, and compares the corner with the solver.',
  try:'Use the basis $x_1$, $s_2$, $s_3$ instead, so <code>basic = [0, 3, 4]</code>. Predict the corner.',
  out:"basic solution: 2 2 0 1 0\nz = 50\nPuLP optimum: (2,2)",
  py:`import numpy as np
import pulp

# equation form [A | I] v = b, v = (x1, x2, s1, s2, s3)
M = np.array([[1, 0, 1, 0, 0], [0, 1, 0, 1, 0], [1, 1, 0, 0, 1]], float)
b = np.array([2, 3, 4], float)

# nonbasic s1 and s3 are 0; solve the 3x3 system for x1, x2, s2
basic = [0, 1, 3]
v = np.zeros(5)
v[basic] = np.linalg.solve(M[:, basic], b)
print("basic solution:", " ".join(f"{u:g}" for u in v))
print(f"z = {15*v[0] + 10*v[1]:g}")

# the same corner from the solver
prob = pulp.LpProblem("mix", pulp.LpMaximize)
x1, x2 = pulp.LpVariable("x1", lowBound=0), pulp.LpVariable("x2", lowBound=0)
prob += 15*x1 + 10*x2
prob += x1 <= 2
prob += x2 <= 3
prob += x1 + x2 <= 4
prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"PuLP optimum: ({x1.value():g},{x2.value():g})")`},

'ratio-enter': {
  title:'Entering variable and ratio test',
  what:'Reads the first tableau, picks the most negative entry of row $0$ and runs the ratio test over the positive entries.',
  try:'Change the RHS of row $1$ from $2$ to $5$. Predict the leaving variable.',
  out:"entering: x1 with -15\nrow 1 (s1): 2/1 = 2\nrow 2 (s2): no limit\nrow 3 (s3): 4/1 = 4\nleaving: s1   pivot element: 1\nx1 at the optimum: 2",
  py:`import numpy as np
import pulp

# first tableau of the traffic mix: row 0, then rows 1-3; last column is RHS
cols, basis = ["x1", "x2", "s1", "s2", "s3"], ["s1", "s2", "s3"]
T = np.array([[-15, -10, 0, 0, 0, 0], [1, 0, 1, 0, 0, 2],
              [0, 1, 0, 1, 0, 3], [1, 1, 0, 0, 1, 4]], float)

q = int(np.argmin(T[0, :-1]))                  # most negative entry of row 0
print("entering:", cols[q], "with", f"{T[0, q]:g}")
for i in range(1, 4):                           # ratios over positive entries only
    a, rhs = T[i, q], T[i, -1]
    print(f"row {i} ({basis[i-1]}):", f"{rhs:g}/{a:g} = {rhs/a:g}" if a > 0 else "no limit")
r = min((i for i in range(1, 4) if T[i, q] > 0), key=lambda i: T[i, -1] / T[i, q])
print("leaving:", basis[r-1], "  pivot element:", f"{T[r, q]:g}")

# the solver agrees: x1 ends at its limit 2
prob = pulp.LpProblem("mix", pulp.LpMaximize)
x1, x2 = pulp.LpVariable("x1", lowBound=0), pulp.LpVariable("x2", lowBound=0)
prob += 15*x1 + 10*x2
prob += x1 <= 2
prob += x2 <= 3
prob += x1 + x2 <= 4
prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"x1 at the optimum: {x1.value():g}")`},

'ratio-second': {
  title:'The second move',
  what:'Runs the same two choices at the corner $(2,0)$ and computes the new $z$ from the step length.',
  try:'Change the RHS of row $3$ from $2$ to $4$. Predict which variable leaves now.',
  out:"entering: x2\nratios: s2 3, s3 2\nleaving: s3, x2 grows by 2, z = 30 + 10*2 = 50\nPuLP z* = 50",
  py:`import numpy as np
import pulp

# tableau at the corner (2,0): basis x1, s2, s3
cols, basis = ["x1", "x2", "s1", "s2", "s3"], ["x1", "s2", "s3"]
T = np.array([[0, -10, 15, 0, 0, 30], [1, 0, 1, 0, 0, 2],
              [0, 1, 0, 1, 0, 3], [0, 1, -1, 0, 1, 2]], float)

q = int(np.argmin(T[0, :-1]))
ratios = {basis[i-1]: T[i, -1] / T[i, q] for i in range(1, 4) if T[i, q] > 0}
print("entering:", cols[q])
print("ratios:", ", ".join(f"{k} {v:g}" for k, v in ratios.items()))
leave = min(ratios, key=ratios.get)
step = ratios[leave]
print(f"leaving: {leave}, x2 grows by {step:g}, z = {T[0, -1]:g} + {-T[0, q]:g}*{step:g} = {T[0, -1] - T[0, q]*step:g}")

prob = pulp.LpProblem("mix", pulp.LpMaximize)
x1, x2 = pulp.LpVariable("x1", lowBound=0), pulp.LpVariable("x2", lowBound=0)
prob += 15*x1 + 10*x2
prob += x1 <= 2
prob += x2 <= 3
prob += x1 + x2 <= 4
prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"PuLP z* = {pulp.value(prob.objective):g}")`},

'ratio-gain': {
  title:'Rate against total gain',
  what:'Compares the rate of each entering variable with the total gain of its first move.',
  try:'Change the rate of $x_2$ from $10$ to $12$ in <code>c</code>. Predict which variable has the largest rate and which move the largest gain.',
  out:"x1 enters: rate 15, grows to 2, gain 30\nx2 enters: rate 10, grows to 3, gain 30\nlargest rate: x1\ngains equal: True\nz* = 50",
  py:`import pulp

# first move from the origin: rate (objective coefficient) against total gain
c = {"x1": 15, "x2": 10}
limit = {"x1": 2, "x2": 3}          # how far each can grow before a slack hits 0
gain = {v: c[v]*limit[v] for v in c}
for v in c:
    print(f"{v} enters: rate {c[v]}, grows to {limit[v]}, gain {gain[v]}")
print("largest rate:", max(c, key=c.get))
print("gains equal:", gain["x1"] == gain["x2"])   # the total gain cannot decide here

# either choice reaches the same optimum
prob = pulp.LpProblem("mix", pulp.LpMaximize)
x1, x2 = pulp.LpVariable("x1", lowBound=0), pulp.LpVariable("x2", lowBound=0)
prob += 15*x1 + 10*x2
prob += x1 <= 2
prob += x2 <= 3
prob += x1 + x2 <= 4
prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"z* = {pulp.value(prob.objective):g}")`},

'tab-pivot': {
  title:'Pivoting the tableau',
  what:'Pivots the traffic-mix tableau with exact fractions until row $0$ has no negative entry, then checks $z^{*}$ with PuLP.',
  try:'Change the objective to $10x_1+15x_2$. Predict the first entering variable.',
  out:"x1 enters, s1 leaves, pivot 1\n  row 0: 0 -10 15 0 0 30\nx2 enters, s3 leaves, pivot 1\n  row 0: 0 0 5 0 10 50\nbasis: ['x1', 's2', 'x2']  z* = 50\nPuLP z* = 50",
  py:`from fractions import Fraction as F
import pulp

cols, basis = ["x1", "x2", "s1", "s2", "s3"], ["s1", "s2", "s3"]
T = [[F(v) for v in row] for row in [[-15, -10, 0, 0, 0, 0], [1, 0, 1, 0, 0, 2],
                                     [0, 1, 0, 1, 0, 3], [1, 1, 0, 0, 1, 4]]]
while min(T[0][:-1]) < 0:                          # stop: no negative entry in row 0
    q = T[0][:-1].index(min(T[0][:-1]))            # most negative column enters
    r = min((i for i in (1, 2, 3) if T[i][q] > 0), key=lambda i: T[i][-1] / T[i][q])
    print(f"{cols[q]} enters, {basis[r-1]} leaves, pivot {T[r][q]}")
    basis[r-1] = cols[q]
    T[r] = [v / T[r][q] for v in T[r]]             # divide the pivot row
    for i in range(4):                             # clear the pivot column elsewhere
        if i != r:
            T[i] = [a - T[i][q] * b for a, b in zip(T[i], T[r])]
    print("  row 0:", " ".join(str(v) for v in T[0]))
print("basis:", basis, " z* =", T[0][-1])

prob = pulp.LpProblem("mix", pulp.LpMaximize)
x = [pulp.LpVariable(f"x{j+1}", lowBound=0) for j in range(2)]
prob += 15*x[0] + 10*x[1]
for a, b in [((1, 0), 2), ((0, 1), 3), ((1, 1), 4)]:
    prob += a[0]*x[0] + a[1]*x[1] <= b
prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"PuLP z* = {pulp.value(prob.objective):g}")`},

'tab-path2': {
  title:'Another entering choice',
  what:'Lets $x_2$ enter first and then follows the most-negative rule. It prints $z$ after every pivot.',
  try:'Let <code>q = 0</code> on the first pivot instead. Predict the number of pivots.',
  out:"x2 in: z = 30\nx1 in: z = 45\ns2 in: z = 50\n3 pivots here, 2 with x1 first\nPuLP z* = 50",
  py:`from fractions import Fraction as F
import pulp

cols, basis = ["x1", "x2", "s1", "s2", "s3"], ["s1", "s2", "s3"]
T = [[F(v) for v in row] for row in [[-15, -10, 0, 0, 0, 0], [1, 0, 1, 0, 0, 2],
                                     [0, 1, 0, 1, 0, 3], [1, 1, 0, 0, 1, 4]]]
k = 0
while min(T[0][:-1]) < 0:
    q = 1 if k == 0 else T[0][:-1].index(min(T[0][:-1]))   # x2 first, then most negative
    k += 1
    r = min((i for i in (1, 2, 3) if T[i][q] > 0), key=lambda i: T[i][-1] / T[i][q])
    basis[r-1] = cols[q]
    T[r] = [v / T[r][q] for v in T[r]]
    for i in range(4):
        if i != r:
            T[i] = [a - T[i][q] * b for a, b in zip(T[i], T[r])]
    print(f"{cols[q]} in: z = {T[0][-1]}")
print(f"{k} pivots here, 2 with x1 first")
prob = pulp.LpProblem("mix", pulp.LpMaximize)
x = [pulp.LpVariable(f"x{j+1}", lowBound=0) for j in range(2)]
prob += 15*x[0] + 10*x[1]
for a, b in [((1, 0), 2), ((0, 1), 3), ((1, 1), 4)]:
    prob += a[0]*x[0] + a[1]*x[1] <= b
prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"PuLP z* = {pulp.value(prob.objective):g}")`},

'tab-shadow': {
  title:'Row 0 as shadow prices',
  what:'Solves the traffic mix again with one more unit of each limit and prints the gain in $z^{*}$.',
  try:'Predict the gain from two more units of capacity, then run <code>zstar(2, 3, 6)</code>.',
  out:"z* = 50\nvideo +1: z* = 55, gain 5\ndata +1: z* = 50, gain 0\ncapacity +1: z* = 60, gain 10",
  py:`import pulp

def zstar(b1, b2, b3):
    """Optimal revenue of the traffic mix with limits b1, b2, b3."""
    prob = pulp.LpProblem("mix", pulp.LpMaximize)
    x1, x2 = pulp.LpVariable("x1", lowBound=0), pulp.LpVariable("x2", lowBound=0)
    prob += 15*x1 + 10*x2
    prob += x1 <= b1
    prob += x2 <= b2
    prob += x1 + x2 <= b3
    prob.solve(pulp.HiGHS(msg=False, threads=1))
    return pulp.value(prob.objective)

base = zstar(2, 3, 4)
print(f"z* = {base:g}")
# one more unit of each limit; row 0 of the final tableau reads 5, 0, 10
for name, b in [("video", (3, 3, 4)), ("data", (2, 4, 4)), ("capacity", (2, 3, 5))]:
    print(f"{name} +1: z* = {zstar(*b):g}, gain {zstar(*b) - base:g}")`},

'tab-three': {
  title:'Three variables',
  what:'Pivots the three-variable tableau with exact fractions. It prints every pivot with its ratio, then checks $z^{*}$ with PuLP.',
  try:'Break the first ratio tie the other way: let $s_2$ leave instead of $s_1$. Predict the number of pivots.',
  out:"x3 enters, s1 leaves, ratio 80, pivot 3\n  z = 3200\nx1 enters, s2 leaves, ratio 0, pivot 1/3\n  z = 3200\nx2 enters, s3 leaves, ratio 60, pivot 2\n  z = 3800\ns2 enters, x3 leaves, ratio 40/3, pivot 3/2\n  z = 11600/3\nbasis: ['s2', 'x1', 'x2']  RHS: 40/3 160/3 280/3\nPuLP z* = 3866.6667 = 11600/3",
  py:`from fractions import Fraction as F
import pulp

cols, basis = ["x1", "x2", "x3", "s1", "s2", "s3"], ["s1", "s2", "s3"]
T = [[F(v) for v in row] for row in [[-20, -30, -40, 0, 0, 0, 0], [1, 2, 3, 1, 0, 0, 240],
                                     [1, 1, 2, 0, 1, 0, 160], [2, 1, 1, 0, 0, 1, 200]]]
while min(T[0][:-1]) < 0:                          # stop: no negative entry in row 0
    q = T[0][:-1].index(min(T[0][:-1]))            # most negative column enters
    r = min((i for i in (1, 2, 3) if T[i][q] > 0), key=lambda i: T[i][-1] / T[i][q])  # a tie keeps the upper row
    print(f"{cols[q]} enters, {basis[r-1]} leaves, ratio {T[r][-1] / T[r][q]}, pivot {T[r][q]}")
    basis[r-1] = cols[q]
    T[r] = [v / T[r][q] for v in T[r]]             # divide the pivot row
    for i in range(4):                             # clear the pivot column elsewhere
        if i != r:
            T[i] = [a - T[i][q] * b for a, b in zip(T[i], T[r])]
    print("  z =", T[0][-1])
print("basis:", basis, " RHS:", " ".join(str(T[i][-1]) for i in (1, 2, 3)))

prob = pulp.LpProblem("three", pulp.LpMaximize)
x = [pulp.LpVariable(f"x{j+1}", lowBound=0) for j in range(3)]
prob += 20*x[0] + 30*x[1] + 40*x[2]
for a, b in [((1, 2, 3), 240), ((1, 1, 2), 160), ((2, 1, 1), 200)]:
    prob += pulp.lpSum(a[j] * x[j] for j in range(3)) <= b
prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"PuLP z* = {pulp.value(prob.objective):.4f} = {F(pulp.value(prob.objective)).limit_denominator(100)}")`},

'spec-degen': {
  title:'A degenerate pivot',
  what:'Runs the simplex method on the model with three lines through $(2,0)$. The second pivot has ratio $0$.',
  try:'Change $3x_1+x_2\\le 6$ to $3x_1+x_2\\le 7$. Predict whether a degenerate pivot remains.',
  out:"x1 in, ratio 2: z = 30\nx2 in, ratio 0: z = 30 (degenerate)\ns1 in, ratio 1: z = 45\nPuLP: (1,3), z* = 45",
  py:`from fractions import Fraction as F
import pulp

# max 15x1 + 10x2, x1 <= 2, x2 <= 3, 3x1 + x2 <= 6: three lines meet at (2,0)
cols, basis = ["x1", "x2", "s1", "s2", "s3"], ["s1", "s2", "s3"]
T = [[F(v) for v in row] for row in [[-15, -10, 0, 0, 0, 0], [1, 0, 1, 0, 0, 2],
                                     [0, 1, 0, 1, 0, 3], [3, 1, 0, 0, 1, 6]]]
while min(T[0][:-1]) < 0:
    q = T[0][:-1].index(min(T[0][:-1]))
    rows = [i for i in (1, 2, 3) if T[i][q] > 0]
    theta = min(T[i][-1] / T[i][q] for i in rows)  # ties: first row, smallest index here
    r = [i for i in rows if T[i][-1] / T[i][q] == theta][0]
    basis[r-1] = cols[q]
    T[r] = [v / T[r][q] for v in T[r]]
    for i in range(4):
        if i != r:
            T[i] = [a - T[i][q] * b for a, b in zip(T[i], T[r])]
    print(f"{cols[q]} in, ratio {theta}: z = {T[0][-1]}" + (" (degenerate)" if theta == 0 else ""))
prob = pulp.LpProblem("deg", pulp.LpMaximize)
x = [pulp.LpVariable(f"x{j+1}", lowBound=0) for j in range(2)]
prob += 15*x[0] + 10*x[1]
for a, b in [((1, 0), 2), ((0, 1), 3), ((3, 1), 6)]:
    prob += a[0]*x[0] + a[1]*x[1] <= b
prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"PuLP: ({x[0].value():g},{x[1].value():g}), z* = {pulp.value(prob.objective):g}")`},

'spec-unb': {
  title:'An unbounded program',
  what:'Solves the unbounded model and walks along the ray the tableau finds, where $z$ grows without limit.',
  try:'Add the constraint $x_1\\le 8$. Predict the status and $z^{*}$.',
  out:"status: Unbounded\nt = 0: point (2, 0), feasible True, z = 2\nt = 1: point (4, 1), feasible True, z = 5\nt = 10: point (22, 10), feasible True, z = 32\nt = 100: point (202, 100), feasible True, z = 302",
  py:`import pulp

# max x1 + x2 with -x1 + x2 <= 1 and x1 - 2x2 <= 2: the region has no end
prob = pulp.LpProblem("unbounded", pulp.LpMaximize)
x1 = pulp.LpVariable("x1", lowBound=0)
x2 = pulp.LpVariable("x2", lowBound=0)
prob += x1 + x2
prob += -x1 + x2 <= 1
prob += x1 - 2*x2 <= 2
prob.solve(pulp.HiGHS(msg=False, threads=1))
print("status:", pulp.LpStatus[prob.status])

# the ray the tableau finds: from (2,0), x1 = 2 + 2t, x2 = t
for t in [0, 1, 10, 100]:
    p = (2 + 2*t, t)
    ok = -p[0] + p[1] <= 1 and p[0] - 2*p[1] <= 2
    print(f"t = {t}: point {p}, feasible {ok}, z = {p[0] + p[1]}")`},

'spec-tie': {
  title:'Multiple optima',
  what:'Solves $\\max 10x_1+10x_2$ on the traffic-mix region and evaluates both optimal corners and a point between them.',
  try:'Change the objective to $10x_1+12x_2$. Predict whether the tie survives.',
  out:"z* = 40 at (1,3)\n(2, 2): z = 40\n(1, 3): z = 40\n(1.5, 2.5): z = 40",
  py:`import pulp

# max 10x1 + 10x2 on the traffic-mix region: the objective is parallel to x1 + x2 = 4
prob = pulp.LpProblem("tie", pulp.LpMaximize)
x1 = pulp.LpVariable("x1", lowBound=0)
x2 = pulp.LpVariable("x2", lowBound=0)
prob += 10*x1 + 10*x2
prob += x1 <= 2
prob += x2 <= 3
prob += x1 + x2 <= 4
prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"z* = {pulp.value(prob.objective):g} at ({x1.value():g},{x2.value():g})")

# both optimal corners, and a point between them
for p in [(2, 2), (1, 3), (1.5, 2.5)]:
    print(f"{p}: z = {10*p[0] + 10*p[1]:g}")`}


};
