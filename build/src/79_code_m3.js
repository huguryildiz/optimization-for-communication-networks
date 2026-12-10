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
  'm3-code-tableau': ['tab-pivot', 'tab-path2', 'tab-shadow'],
  'm3-code-special': ['spec-degen', 'spec-unb', 'spec-tie']
};

const CODE_M3 = {

'bfs-slack': {
  title:'Slacks at the optimum',
  what:'Solves the traffic mix and prints every variable, slacks included, with its role at the optimum.',
  try:'Change the capacity from $5$ to $6$. Predict which slack becomes $0$ and which stays positive.',
  out:"x1 = 3   basic\nx2 = 2   basic\ns1 = 0   nonbasic (0)\ns2 = 2   basic\ns3 = 0   nonbasic (0)\nz* = 23",
  py:`import pulp

# traffic-mix model; each limit is named so its slack can be read
prob = pulp.LpProblem("traffic_mix", pulp.LpMaximize)
x1 = pulp.LpVariable("x1", lowBound=0)
x2 = pulp.LpVariable("x2", lowBound=0)
prob += 5*x1 + 4*x2
prob += x1 <= 3, "s1"
prob += x2 <= 4, "s2"
prob += x1 + x2 <= 5, "s3"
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
  try:'Change the data limit from $4$ to $6$. Predict how many basic solutions stay feasible.',
  out:"nonbasic x1,x2: (0,0) feasible\nnonbasic x1,s1: no point\nnonbasic x1,s2: (0,4) feasible\nnonbasic x1,s3: (0,5) infeasible\nnonbasic x2,s1: (3,0) feasible\nnonbasic x2,s2: no point\nnonbasic x2,s3: (5,0) infeasible\nnonbasic s1,s2: (3,4) infeasible\nnonbasic s1,s3: (3,2) feasible\nnonbasic s2,s3: (1,4) feasible\nfeasible basic solutions: 5\nbest corner from PuLP: (3,2)",
  py:`import itertools
import numpy as np
import pulp

# equation form [A | I] v = b with v = (x1, x2, s1, s2, s3)
names = ["x1", "x2", "s1", "s2", "s3"]
M = np.array([[1, 0, 1, 0, 0], [0, 1, 0, 1, 0], [1, 1, 0, 0, 1]], float)
b = np.array([3, 4, 5], float)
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
prob += 5*x[0] + 4*x[1]
for i in range(3):
    prob += pulp.lpSum(M[i, j]*x[j] for j in range(2)) <= b[i]
prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"best corner from PuLP: ({x[0].value():g},{x[1].value():g})")`},

'bfs-corner': {
  title:'One basis, one corner',
  what:'Sets $s_1=s_3=0$, solves the three equations for $x_1$, $x_2$ and $s_2$, and compares the corner with the solver.',
  try:'Use the basis $x_1$, $s_2$, $s_3$ instead, so <code>basic = [0, 3, 4]</code>. Predict the corner.',
  out:"basic solution: 3 2 0 2 0\nz = 23\nPuLP optimum: (3,2)",
  py:`import numpy as np
import pulp

# equation form [A | I] v = b, v = (x1, x2, s1, s2, s3)
M = np.array([[1, 0, 1, 0, 0], [0, 1, 0, 1, 0], [1, 1, 0, 0, 1]], float)
b = np.array([3, 4, 5], float)

# nonbasic s1 and s3 are 0; solve the 3x3 system for x1, x2, s2
basic = [0, 1, 3]
v = np.zeros(5)
v[basic] = np.linalg.solve(M[:, basic], b)
print("basic solution:", " ".join(f"{u:g}" for u in v))
print(f"z = {5*v[0] + 4*v[1]:g}")

# the same corner from the solver
prob = pulp.LpProblem("mix", pulp.LpMaximize)
x1, x2 = pulp.LpVariable("x1", lowBound=0), pulp.LpVariable("x2", lowBound=0)
prob += 5*x1 + 4*x2
prob += x1 <= 3
prob += x2 <= 4
prob += x1 + x2 <= 5
prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"PuLP optimum: ({x1.value():g},{x2.value():g})")`},

'ratio-enter': {
  title:'Entering variable and ratio test',
  what:'Reads the first tableau, picks the most negative entry of row $0$ and runs the ratio test over the positive entries.',
  try:'Change the RHS of row $1$ from $3$ to $6$. Predict the leaving variable.',
  out:"entering: x1 with -5\nrow 1 (s1): 3/1 = 3\nrow 2 (s2): no limit\nrow 3 (s3): 5/1 = 5\nleaving: s1   pivot element: 1\nx1 at the optimum: 3",
  py:`import numpy as np
import pulp

# first tableau of the traffic mix: row 0, then rows 1-3; last column is RHS
cols, basis = ["x1", "x2", "s1", "s2", "s3"], ["s1", "s2", "s3"]
T = np.array([[-5, -4, 0, 0, 0, 0], [1, 0, 1, 0, 0, 3],
              [0, 1, 0, 1, 0, 4], [1, 1, 0, 0, 1, 5]], float)

q = int(np.argmin(T[0, :-1]))                  # most negative entry of row 0
print("entering:", cols[q], "with", f"{T[0, q]:g}")
for i in range(1, 4):                           # ratios over positive entries only
    a, rhs = T[i, q], T[i, -1]
    print(f"row {i} ({basis[i-1]}):", f"{rhs:g}/{a:g} = {rhs/a:g}" if a > 0 else "no limit")
r = min((i for i in range(1, 4) if T[i, q] > 0), key=lambda i: T[i, -1] / T[i, q])
print("leaving:", basis[r-1], "  pivot element:", f"{T[r, q]:g}")

# the solver agrees: x1 ends at its limit 3
prob = pulp.LpProblem("mix", pulp.LpMaximize)
x1, x2 = pulp.LpVariable("x1", lowBound=0), pulp.LpVariable("x2", lowBound=0)
prob += 5*x1 + 4*x2
prob += x1 <= 3
prob += x2 <= 4
prob += x1 + x2 <= 5
prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"x1 at the optimum: {x1.value():g}")`},

'ratio-second': {
  title:'The second move',
  what:'Runs the same two choices at the corner $(3,0)$ and computes the new $z$ from the step length.',
  try:'Change the RHS of row $3$ from $2$ to $5$. Predict which variable leaves now.',
  out:"entering: x2\nratios: s2 4, s3 2\nleaving: s3, x2 grows by 2, z = 15 + 4*2 = 23\nPuLP z* = 23",
  py:`import numpy as np
import pulp

# tableau at the corner (3,0): basis x1, s2, s3
cols, basis = ["x1", "x2", "s1", "s2", "s3"], ["x1", "s2", "s3"]
T = np.array([[0, -4, 5, 0, 0, 15], [1, 0, 1, 0, 0, 3],
              [0, 1, 0, 1, 0, 4], [0, 1, -1, 0, 1, 2]], float)

q = int(np.argmin(T[0, :-1]))
ratios = {basis[i-1]: T[i, -1] / T[i, q] for i in range(1, 4) if T[i, q] > 0}
print("entering:", cols[q])
print("ratios:", ", ".join(f"{k} {v:g}" for k, v in ratios.items()))
leave = min(ratios, key=ratios.get)
step = ratios[leave]
print(f"leaving: {leave}, x2 grows by {step:g}, z = {T[0, -1]:g} + {-T[0, q]:g}*{step:g} = {T[0, -1] - T[0, q]*step:g}")

prob = pulp.LpProblem("mix", pulp.LpMaximize)
x1, x2 = pulp.LpVariable("x1", lowBound=0), pulp.LpVariable("x2", lowBound=0)
prob += 5*x1 + 4*x2
prob += x1 <= 3
prob += x2 <= 4
prob += x1 + x2 <= 5
prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"PuLP z* = {pulp.value(prob.objective):g}")`},

'ratio-gain': {
  title:'Rate against total gain',
  what:'Compares the rate of each entering variable with the total gain of its first move.',
  try:'Change the data limit to $5$. Predict whether the largest rate and the largest gain still differ.',
  out:"x1 enters: rate 5, grows to 3, gain 15\nx2 enters: rate 4, grows to 4, gain 16\nlargest rate: x1\nlargest gain: x2\nz* = 23",
  py:`import pulp

# first move from the origin: rate (objective coefficient) against total gain
c = {"x1": 5, "x2": 4}
limit = {"x1": 3, "x2": 4}          # how far each can grow before a slack hits 0
for v in c:
    print(f"{v} enters: rate {c[v]}, grows to {limit[v]}, gain {c[v]*limit[v]}")
print("largest rate:", max(c, key=c.get))
print("largest gain:", max(c, key=lambda v: c[v]*limit[v]))

# either choice reaches the same optimum
prob = pulp.LpProblem("mix", pulp.LpMaximize)
x1, x2 = pulp.LpVariable("x1", lowBound=0), pulp.LpVariable("x2", lowBound=0)
prob += 5*x1 + 4*x2
prob += x1 <= 3
prob += x2 <= 4
prob += x1 + x2 <= 5
prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"z* = {pulp.value(prob.objective):g}")`},

'tab-pivot': {
  title:'Pivoting the tableau',
  what:'Pivots the traffic-mix tableau with exact fractions until row $0$ has no negative entry, then checks $z^{*}$ with PuLP.',
  try:'Change the objective to $3x_1+4x_2$. Predict the first entering variable.',
  out:"x1 enters, s1 leaves, pivot 1\n  row 0: 0 -4 5 0 0 15\nx2 enters, s3 leaves, pivot 1\n  row 0: 0 0 1 0 4 23\nbasis: ['x1', 's2', 'x2']  z* = 23\nPuLP z* = 23",
  py:`from fractions import Fraction as F
import pulp

cols, basis = ["x1", "x2", "s1", "s2", "s3"], ["s1", "s2", "s3"]
T = [[F(v) for v in row] for row in [[-5, -4, 0, 0, 0, 0], [1, 0, 1, 0, 0, 3],
                                     [0, 1, 0, 1, 0, 4], [1, 1, 0, 0, 1, 5]]]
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
prob += 5*x[0] + 4*x[1]
for a, b in [((1, 0), 3), ((0, 1), 4), ((1, 1), 5)]:
    prob += a[0]*x[0] + a[1]*x[1] <= b
prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"PuLP z* = {pulp.value(prob.objective):g}")`},

'tab-path2': {
  title:'Another entering choice',
  what:'Lets $x_2$ enter first and then follows the most-negative rule. It prints $z$ after every pivot.',
  try:'Let <code>q = 0</code> on the first pivot instead. Predict the number of pivots.',
  out:"x2 in: z = 16\nx1 in: z = 21\ns2 in: z = 23\n3 pivots here, 2 with x1 first\nPuLP z* = 23",
  py:`from fractions import Fraction as F
import pulp

cols, basis = ["x1", "x2", "s1", "s2", "s3"], ["s1", "s2", "s3"]
T = [[F(v) for v in row] for row in [[-5, -4, 0, 0, 0, 0], [1, 0, 1, 0, 0, 3],
                                     [0, 1, 0, 1, 0, 4], [1, 1, 0, 0, 1, 5]]]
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
prob += 5*x[0] + 4*x[1]
for a, b in [((1, 0), 3), ((0, 1), 4), ((1, 1), 5)]:
    prob += a[0]*x[0] + a[1]*x[1] <= b
prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"PuLP z* = {pulp.value(prob.objective):g}")`},

'tab-shadow': {
  title:'Row 0 as shadow prices',
  what:'Solves the traffic mix again with one more unit of each limit and prints the gain in $z^{*}$.',
  try:'Predict the gain from two more units of capacity, then run <code>zstar(3, 4, 7)</code>.',
  out:"z* = 23\nvideo +1: z* = 24, gain 1\ndata +1: z* = 23, gain 0\ncapacity +1: z* = 27, gain 4",
  py:`import pulp

def zstar(b1, b2, b3):
    """Optimal revenue of the traffic mix with limits b1, b2, b3."""
    prob = pulp.LpProblem("mix", pulp.LpMaximize)
    x1, x2 = pulp.LpVariable("x1", lowBound=0), pulp.LpVariable("x2", lowBound=0)
    prob += 5*x1 + 4*x2
    prob += x1 <= b1
    prob += x2 <= b2
    prob += x1 + x2 <= b3
    prob.solve(pulp.HiGHS(msg=False, threads=1))
    return pulp.value(prob.objective)

base = zstar(3, 4, 5)
print(f"z* = {base:g}")
# one more unit of each limit; row 0 of the final tableau reads 1, 0, 4
for name, b in [("video", (4, 4, 5)), ("data", (3, 5, 5)), ("capacity", (3, 4, 6))]:
    print(f"{name} +1: z* = {zstar(*b):g}, gain {zstar(*b) - base:g}")`},

'spec-degen': {
  title:'A degenerate pivot',
  what:'Runs the simplex method on the model with three lines through $(3,0)$. The second pivot has ratio $0$.',
  try:'Change $2x_1+x_2\\le 6$ to $2x_1+x_2\\le 7$. Predict whether a degenerate pivot remains.',
  out:"x1 in, ratio 3: z = 15\nx2 in, ratio 0: z = 15 (degenerate)\ns1 in, ratio 2: z = 21\nPuLP: (1,4), z* = 21",
  py:`from fractions import Fraction as F
import pulp

# max 5x1 + 4x2, x1 <= 3, x2 <= 4, 2x1 + x2 <= 6: three lines meet at (3,0)
cols, basis = ["x1", "x2", "s1", "s2", "s3"], ["s1", "s2", "s3"]
T = [[F(v) for v in row] for row in [[-5, -4, 0, 0, 0, 0], [1, 0, 1, 0, 0, 3],
                                     [0, 1, 0, 1, 0, 4], [2, 1, 0, 0, 1, 6]]]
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
prob += 5*x[0] + 4*x[1]
for a, b in [((1, 0), 3), ((0, 1), 4), ((2, 1), 6)]:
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
  what:'Solves $\\max 4x_1+4x_2$ on the traffic-mix region and evaluates both optimal corners and a point between them.',
  try:'Change the objective to $4x_1+5x_2$. Predict whether the tie survives.',
  out:"z* = 20 at (1,4)\n(3, 2): z = 20\n(1, 4): z = 20\n(2, 3): z = 20",
  py:`import pulp

# max 4x1 + 4x2 on the traffic-mix region: the objective is parallel to x1 + x2 = 5
prob = pulp.LpProblem("tie", pulp.LpMaximize)
x1 = pulp.LpVariable("x1", lowBound=0)
x2 = pulp.LpVariable("x2", lowBound=0)
prob += 4*x1 + 4*x2
prob += x1 <= 3
prob += x2 <= 4
prob += x1 + x2 <= 5
prob.solve(pulp.HiGHS(msg=False, threads=1))
print(f"z* = {pulp.value(prob.objective):g} at ({x1.value():g},{x2.value():g})")

# both optimal corners, and a point between them
for p in [(3, 2), (1, 4), (2, 3)]:
    print(f"{p}: z = {4*p[0] + 4*p[1]}")`}


};
