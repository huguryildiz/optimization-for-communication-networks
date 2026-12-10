# P0 spike: PuLP+highspy (option 1) vs scipy linprog/milp (option 2), same cases.
import time, json
R = {}
def rec(k, v): R[k] = v; print(k, '->', v)

# ---------- Option 1: PuLP driving HiGHS through highspy ----------
try:
    import pulp
    rec('o1.import', pulp.__version__)
    rec('o1.available', pulp.HiGHS(msg=False).available())
    def S(): return pulp.HiGHS(msg=False, threads=1)
    # LP: Acme-like 2-variable LP
    p = pulp.LpProblem('lp', pulp.LpMaximize)
    x = pulp.LpVariable('x', 0); y = pulp.LpVariable('y', 0)
    p += 15*x + 10*y; p += x <= 2; p += y <= 3; p += x + y <= 4
    st = p.solve(S()); rec('o1.lp', (pulp.LpStatus[st], pulp.value(p.objective), x.value(), y.value()))
    # MILP: small integer program
    p = pulp.LpProblem('mip', pulp.LpMaximize)
    a = pulp.LpVariable('a', 0, cat='Integer'); b = pulp.LpVariable('b', 0, cat='Integer')
    p += 5*a + 8*b; p += a + b <= 6; p += 5*a + 9*b <= 45
    st = p.solve(S()); rec('o1.mip', (pulp.LpStatus[st], pulp.value(p.objective), a.value(), b.value()))
    # Flow: min-energy routing, 3 sensors -> sink via relays
    N = ['s1','s2','s3','r1','r2']; sink='t'
    E = {('s1','r1'):1,('s2','r1'):1,('s2','r2'):1,('s3','r2'):1,('r1','t'):2,('r2','t'):2,('s1','t'):5,('s3','t'):5,('r1','r2'):1}
    g = {'s1':1,'s2':1,'s3':1,'r1':0,'r2':0}
    p = pulp.LpProblem('flow', pulp.LpMinimize)
    f = {e: pulp.LpVariable('f_%s_%s'%e, 0) for e in E}
    p += pulp.lpSum(E[e]*f[e] for e in E)
    for n in N: p += pulp.lpSum(f[e] for e in E if e[0]==n) - pulp.lpSum(f[e] for e in E if e[1]==n) == g[n]
    st = p.solve(S()); rec('o1.flow', (pulp.LpStatus[st], pulp.value(p.objective)))
    # Infeasible
    p = pulp.LpProblem('inf', pulp.LpMaximize); x = pulp.LpVariable('x', 0)
    p += x; p += x >= 3; p += x <= 1
    rec('o1.infeasible', pulp.LpStatus[p.solve(S())])
    # Unbounded
    p = pulp.LpProblem('unb', pulp.LpMaximize); x = pulp.LpVariable('x', 0); y = pulp.LpVariable('y', 0)
    p += x + y; p += x - y <= 1
    rec('o1.unbounded', pulp.LpStatus[p.solve(S())])
    # Time limit on a harder binary knapsack-like MILP
    import random; random.seed(1); n = 150
    w = [random.randint(10, 99) for _ in range(n)]; v = [wi + random.randint(-5, 5) for wi in w]
    p = pulp.LpProblem('tl', pulp.LpMaximize); z = [pulp.LpVariable('z%d'%i, cat='Binary') for i in range(n)]
    p += pulp.lpSum(v[i]*z[i] for i in range(n)); p += pulp.lpSum(w[i]*z[i] for i in range(n)) <= sum(w)//2
    for k in range(40): p += pulp.lpSum(random.randint(1,30)*z[i] for i in range(n)) <= 900 + 7*k
    t = time.time(); st = p.solve(pulp.HiGHS(msg=False, threads=1, timeLimit=1))
    rec('o1.timelimit', (pulp.LpStatus[st], round(time.time()-t, 2), pulp.value(p.objective)))
    # Repeated solves in one session
    t = time.time(); ok = 0
    for k in range(30):
        p = pulp.LpProblem('rep', pulp.LpMaximize); x = pulp.LpVariable('x', 0); y = pulp.LpVariable('y', 0)
        p += (k+1)*x + y; p += x + y <= 4; p += x <= 2
        if pulp.LpStatus[p.solve(S())] == 'Optimal' and abs(pulp.value(p.objective) - (2*(k+1)+2)) < 1e-9: ok += 1
    rec('o1.repeat30', (ok, round(time.time()-t, 2)))
except Exception as e:
    import traceback; traceback.print_exc(); rec('o1.error', repr(e))

# ---------- Option 2: scipy linprog / milp ----------
try:
    import numpy as np, scipy
    from scipy.optimize import linprog, milp, LinearConstraint, Bounds
    rec('o2.import', scipy.__version__)
    r = linprog([-15, -10], A_ub=[[1,0],[0,1],[1,1]], b_ub=[2,3,4], method='highs'); rec('o2.lp', (r.status, -r.fun, list(r.x)))
    r = milp([-5,-8], constraints=LinearConstraint([[1,1],[5,9]], -np.inf, [6,45]), integrality=[1,1], bounds=Bounds(0, np.inf)); rec('o2.mip', (r.status, -r.fun, list(r.x)))
    r = linprog([1], A_ub=[[-1],[1]], b_ub=[-3,1], method='highs'); rec('o2.infeasible', (r.status, r.message[:40]))
    r = linprog([-1,-1], A_ub=[[1,-1]], b_ub=[1], method='highs'); rec('o2.unbounded', (r.status, r.message[:40]))
    import networkx as nx
    G = nx.DiGraph(); G.add_edge('s','a',capacity=3); G.add_edge('a','t',capacity=2); G.add_edge('s','t',capacity=1)
    rec('o2.networkx_maxflow', nx.maximum_flow_value(G,'s','t'))
except Exception as e:
    import traceback; traceback.print_exc(); rec('o2.error', repr(e))
RESULT = json.dumps(R)
