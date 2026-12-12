"""Check the network flow models of the course pages: minimum-cost flow,
transportation and assignment (Module 7).

A check with model.kind in {'mcf', 'tp', 'asg'} carries the data and what the
page states (`ans`). Each stated optimum is recomputed twice, independently:
  mcf  SciPy linprog (HiGHS) and NetworkX network simplex
  tp   SciPy linprog (HiGHS) and full enumeration of the corners (two free
       variables in a balanced 2x3 problem) or NetworkX network simplex
  asg  every permutation, and the LP relaxation 0 <= x <= 1 by linprog
Each stated optimal flow or plan must be the only optimum: every variable is
minimized and maximized over the optimal face, and the two must agree.
None of this code is taken from the JavaScript of the pages.

Then the stated value and every stated positive amount must appear in the
page text, unless `text:{field:false}` says the prose does not state it."""
import itertools
from fractions import Fraction as Fr
import networkx as nx
from scipy.optimize import linprog

INF = None


def F(v):
    """A stated number (int, float or 'a/b' string) as an exact Fraction."""
    return Fr(v) if isinstance(v, str) else Fr(str(v))

def fmt(q):
    """A Fraction as the page writes it: 3, 2.5, 7/3."""
    q = Fr(q)
    if q.denominator == 1:
        return str(q.numerator)
    if q.denominator in (2, 4, 5, 10):
        return f"{float(q):g}"
    return f"{q.numerator}/{q.denominator}"

def near(a, b):
    return abs(float(a) - float(b)) < 1e-7


# ---- a generic LP with an optimal-face uniqueness test ----------------------
def lp(c, Aeq, beq, bounds, Aub=None, bub=None):
    """Optimum value, one optimal point, and whether that point is the only one."""
    kw = dict(A_eq=Aeq or None, b_eq=beq or None, bounds=bounds, method='highs')
    r = linprog(c, A_ub=Aub or None, b_ub=bub or None, **kw)
    if r.status != 0:
        return {0: 'optimal', 2: 'infeasible', 3: 'unbounded'}.get(r.status, str(r.status)), None, None, None
    z, uniq = r.fun, True
    # keep the cost at its optimum and push each variable down and up
    Au2, bu2 = (Aub or []) + [list(c)], (bub or []) + [z + 1e-9 * max(1, abs(z))]
    for j in range(len(c)):
        e = [0.0] * len(c); e[j] = 1.0
        lo = linprog(e, A_ub=Au2, b_ub=bu2, **kw).fun
        hi = -linprog([-v for v in e], A_ub=Au2, b_ub=bu2, **kw).fun
        # the cost slack scales with |z|, so the range a variable may move does too
        if hi - lo > 1e-7 * max(1, abs(z)):
            uniq = False
    return 'optimal', z, list(r.x), uniq


# ---- minimum-cost flow --------------------------------------------------------
def check_mcf(tag, m, a, report):
    nodes, arcs, b = m['nodes'], m['arcs'], m['b']
    c = [float(F(x[4])) for x in arcs]
    Aeq = [[(x[0] == v) - (x[1] == v) for x in arcs] for v in nodes]    # outflow minus inflow
    beq = [float(F(b.get(v, 0))) for v in nodes]
    bounds = [(float(F(x[2])), None if x[3] is None else float(F(x[3]))) for x in arcs]
    st, z, X, uniq = lp(c, Aeq, beq, bounds)
    report(f"{tag} · status optimal", st == 'optimal', st)
    if st != 'optimal':
        return
    report(f"{tag} · z* = {a['z']} (linprog)", near(z, F(a['z'])), f"linprog {z}")
    # NetworkX network simplex needs integral data: shift the lower bounds out
    if all(F(x[2]).denominator == 1 and (x[3] is None or F(x[3]).denominator == 1) for x in arcs) \
            and all(F(v).denominator == 1 for v in b.values()):
        G = nx.DiGraph()
        dem = {v: -int(F(b.get(v, 0))) for v in nodes}
        base = 0
        for u, v, lo, up, cc in arcs:
            lo = int(lo); dem[u] += lo; dem[v] -= lo; base += lo * cc
            G.add_edge(u, v, weight=cc, **({} if up is None else {'capacity': int(up) - lo}))
        for v in nodes:
            G.add_node(v, demand=dem[v])
        cost, _ = nx.network_simplex(G)
        report(f"{tag} · z* = {a['z']} (network simplex)", near(cost + base, F(a['z'])), f"network simplex {cost + base}")
    if 'flow' in a:
        got = {x[0] + x[1]: X[k] for k, x in enumerate(arcs)}
        report(f"{tag} · stated flow is the optimum", all(near(got[k], F(v)) for k, v in a['flow'].items())
               and set(a['flow']) == set(got), f"linprog {got}")
        report(f"{tag} · the optimal flow is unique", uniq)
        # the stated flow is feasible and costs z
        fl = {k: F(v) for k, v in a['flow'].items()}
        ok = all(F(x[2]) <= fl[x[0] + x[1]] and (x[3] is None or fl[x[0] + x[1]] <= F(x[3])) for x in arcs)
        ok = ok and all(sum(fl[x[0] + x[1]] * ((x[0] == v) - (x[1] == v)) for x in arcs) == F(b.get(v, 0)) for v in nodes)
        report(f"{tag} · stated flow meets every bound and balance", ok)
        report(f"{tag} · stated flow costs {a['z']}", sum(fl[x[0] + x[1]] * F(x[4]) for x in arcs) == F(a['z']))
        # with integral data the optimal corner must be integral
        data = [x[2] for x in arcs] + [x[3] for x in arcs if x[3] is not None] + list(b.values())
        if all(F(v).denominator == 1 for v in data):
            report(f"{tag} · integral data give an integral flow", all(v.denominator == 1 for v in fl.values()))


# ---- transportation ----------------------------------------------------------
def tp_lp(m):
    s, d, C = m['s'], m['d'], m['c']
    cells = [(i, j) for i in range(len(s)) for j in range(len(d)) if C[i][j] is not None]
    c = [C[i][j] for i, j in cells]
    rows_s = [[int(i == k) for i, j in cells] for k in range(len(s))]
    rows_d = [[int(j == k) for i, j in cells] for k in range(len(d))]
    if m.get('srel', '<=') == '=':
        return cells, lp(c, rows_s + rows_d, list(s) + list(d), [(0, None)] * len(cells))
    return cells, lp(c, rows_d, list(d), [(0, None)] * len(cells), rows_s, list(s))

def check_tp(tag, m, a, report):
    cells, (st, z, X, uniq) = tp_lp(m)
    want = a.get('status', 'optimal')
    report(f"{tag} · status {want}", st == want, st)
    if st != 'optimal':
        return
    report(f"{tag} · z* = {a['z']} (linprog)", near(z, F(a['z'])), f"linprog {z}")
    # a second way: network simplex on the bipartite network with a dummy sink
    s, d, C = m['s'], m['d'], m['c']
    G = nx.DiGraph()
    for i, v in enumerate(s): G.add_node(('s', i), demand=-v)
    for j, v in enumerate(d): G.add_node(('d', j), demand=v)
    spare = sum(s) - sum(d)
    G.add_node('dummy', demand=spare)
    for i, j in cells: G.add_edge(('s', i), ('d', j), weight=C[i][j])
    for i in range(len(s)): G.add_edge(('s', i), 'dummy', weight=0)
    report(f"{tag} · z* = {a['z']} (network simplex)", near(nx.network_simplex(G)[0], F(a['z'])))
    if 'x' in a:
        got = [[0] * len(d) for _ in s]
        for k, (i, j) in enumerate(cells): got[i][j] = X[k]
        report(f"{tag} · stated plan is the optimum", all(near(got[i][j], F(a['x'][i][j])) for i in range(len(s)) for j in range(len(d))), got)
        report(f"{tag} · the optimal plan is unique", uniq)
        report(f"{tag} · plan is integral", all(F(v).denominator == 1 for r in a['x'] for v in r))

def tp_cycle_costs(C, x):
    """For a 2 x n plan: the cost change of one unit moved onto each empty cell
    around the cycle through a used cell of the other row and the shared column."""
    out = {}
    for i in range(2):
        for j in range(len(C[0])):
            if x[i][j]: continue
            k = 1 - i
            for jj in range(len(C[0])):
                if jj != j and x[i][jj] and x[k][j] and x[k][jj]:
                    out[(i, j)] = C[i][j] - C[i][jj] + C[k][jj] - C[k][j]
    return out


# ---- assignment ----------------------------------------------------------------
def check_asg(tag, m, a, report):
    C = m['c']; n = len(C)
    perms = [(sum(C[i][p[i]] for i in range(n)), p) for p in itertools.permutations(range(n))
             if all(C[i][p[i]] is not None for i in range(n))]
    best = min(perms)[0]
    opt = [p for v, p in perms if v == best]
    report(f"{tag} · z* = {a['z']} by enumeration of {len(perms)} assignments", best == a['z'], f"enumeration {best}")
    if 'perm' in a:
        report(f"{tag} · the stated assignment is the only optimum", opt == [tuple(a['perm'])], f"optimal {opt}")
    cells, (st, z, X, uniq) = tp_lp({'s': [1] * n, 'd': [1] * n, 'c': C, 'srel': '='})
    report(f"{tag} · LP relaxation gives {a['z']} with 0/1 values", st == 'optimal' and near(z, a['z'])
           and all(near(v, 0) or near(v, 1) for v in X), f"LP {z} {X}")


# ---- dispatch --------------------------------------------------------------------
def run(where, chk, T, report, has):
    """One flow check. T is the normalised page text; has(T, s) finds a number."""
    m, a, opt = chk['model'], chk.get('ans') or {}, chk.get('text') or {}
    tag = f"{where} {chk.get('label', '')}".strip()
    k = m['kind']
    if k == 'mcf':
        check_mcf(tag, m, a, report)
        if opt.get('flow', True):
            for arc, v in a.get('flow', {}).items():
                if F(v):
                    s = f"f_{{{arc}}}={fmt(F(v))}"
                    report(f"{tag} · text states {s}", s in T)
    elif k == 'tp':
        check_tp(tag, m, a, report)
        if opt.get('x', True) and 'x' in a:
            for i, row in enumerate(a['x']):
                for j, v in enumerate(row):
                    if F(v):
                        s = f"x_{{{m['src'][i]}{m['dst'][j]}}}={fmt(F(v))}"
                        report(f"{tag} · text states {s}", s in T)
    elif k == 'asg':
        check_asg(tag, m, a, report)
        if opt.get('perm', True) and 'perm' in a:
            for i, j in enumerate(a['perm']):
                s = f"x_{{{m['src'][i]}{m['dst'][j]}}}"
                report(f"{tag} · text states {s}", s in T)
    else:
        report(f"{tag} · unknown flow kind {k}", False)
        return
    if opt.get('z', True) and 'z' in a:
        report(f"{tag} · text states z* = {fmt(F(a['z']))}", has(T, fmt(F(a['z']))))
