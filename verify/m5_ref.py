"""Reference algorithms for Module 5, written from the rules the module teaches.

They are independent of the artifact's JavaScript: the LP at a node is solved
exactly (corner enumeration with Fractions) for two variables and with HiGHS
(SciPy) otherwise. verify_m5.py and drills_m5.py compare every stated tree
with the tree these functions build.

- dakin(model, select, rule): Dakin branch and bound. A node is solved when it
  is taken from the open list; dfs takes the <= child first, bfs is first in
  first out, best takes the open node whose parent bound is best (ties: the
  node created first). Prune order: infeasible, bound (not strictly better
  than the incumbent), integral.
- balas(c, A, b): the additive algorithm in its taught form (min, >= rows,
  0 <= c_1 <= ... <= c_n): variables fixed in index order; a 1-child is
  bounded by the cost of its ones, a 0-child by that cost plus c_{N+1}; a node
  is pruned by bound, fathomed as feasible when its proposed completion is
  feasible, or as impossible when some row cannot reach its right-hand side.
  Depth-first, the child with the smaller bound first (tie: the 1-child).
- assign(C): best-first branch and bound for an n x n assignment problem,
  tasks assigned in order; the bound gives each open task its cheapest
  unused person."""
import itertools
from fractions import Fraction as Fr
from scipy.optimize import linprog, milp, LinearConstraint, Bounds
import numpy as np

INF = float('inf')
CHECK_HIGHS = True   # compare every exact LP with HiGHS (off only in data searches)


def F(v):
    """A number (int, float or 'a/b') as an exact Fraction."""
    return Fr(v) if isinstance(v, str) else Fr(str(v))


# ---- the LP at a node ------------------------------------------------------
def lp2(model, lb, ub):
    """Exact LP over two variables with bounds: (status, z, x, unique)."""
    rows = [([F(v) for v in c['a']], c['rel'], F(c['b'])) for c in model['cons']]
    for j in range(2):
        if lb[j] is not None and lb[j] != -INF: rows.append(([Fr(int(i == j)) for i in range(2)], '>=', Fr(lb[j])))
        if ub[j] is not None and ub[j] != INF: rows.append(([Fr(int(i == j)) for i in range(2)], '<=', Fr(ub[j])))
    def ok(x):
        for a, r, b in rows:
            v = a[0] * x[0] + a[1] * x[1]
            if (r == '<=' and v > b) or (r == '>=' and v < b) or (r == '=' and v != b): return False
        return True
    pts = set()
    for (a1, _, b1), (a2, _, b2) in itertools.combinations(rows, 2):
        d = a1[0] * a2[1] - a1[1] * a2[0]
        if d == 0: continue
        p = ((b1 * a2[1] - a1[1] * b2) / d, (a1[0] * b2 - b1 * a2[0]) / d)
        if ok(p): pts.add(p)
    if not pts: return 'infeasible', None, None, True
    c = [F(v) for v in model['c']]
    val = {p: c[0] * p[0] + c[1] * p[1] for p in pts}
    best = max(val.values()) if model['sense'] == 'max' else min(val.values())
    opt = sorted(p for p in pts if val[p] == best)
    # the region is bounded in every course example; an unbounded one is flagged
    if CHECK_HIGHS:
        st, v, _ = lpn(model, lb, ub)
        if st != 'optimal' or abs(v - float(best)) > 1e-7: return 'check:' + st, None, None, False
    return 'optimal', best, list(opt[0]), len(opt) == 1


def lpn(model, lb, ub):
    """LP by HiGHS (floats): (status, z, x)."""
    Au, bu, Ae, be = [], [], [], []
    for c in model['cons']:
        a, b = [float(F(v)) for v in c['a']], float(F(c['b']))
        if c['rel'] == '<=': Au.append(a); bu.append(b)
        elif c['rel'] == '>=': Au.append([-v for v in a]); bu.append(-b)
        else: Ae.append(a); be.append(b)
    s = -1 if model['sense'] == 'max' else 1
    bnds = [(None if l in (None, -INF) else float(l), None if u in (None, INF) else float(u)) for l, u in zip(lb, ub)]
    r = linprog([s * float(F(v)) for v in model['c']], A_ub=Au or None, b_ub=bu or None,
                A_eq=Ae or None, b_eq=be or None, bounds=bnds, method='highs')
    st = {0: 'optimal', 2: 'infeasible', 3: 'unbounded'}.get(r.status, str(r.status))
    return st, (s * r.fun if r.status == 0 else None), (list(r.x) if r.status == 0 else None)


def node_lp(model, lb, ub):
    """(status, z, x as Fractions, unique) for any size; exact when n = 2."""
    if len(model['c']) == 2: return lp2(model, lb, ub)
    st, v, x = lpn(model, lb, ub)
    if st != 'optimal': return st, None, None, True
    q = [Fr(t).limit_denominator(1000) for t in x]
    return st, Fr(v).limit_denominator(1000), q, True


def milp_opt(model):
    """Optimal value and point of the integer program by HiGHS."""
    n = len(model['c'])
    s = -1 if model['sense'] == 'max' else 1
    A = [[float(F(v)) for v in c['a']] for c in model['cons']]
    lo = [-np.inf if c['rel'] == '<=' else float(F(c['b'])) for c in model['cons']]
    hi = [np.inf if c['rel'] == '>=' else float(F(c['b'])) for c in model['cons']]
    integ = model.get('int')
    integ = [int(bool(v)) for v in integ] if isinstance(integ, list) else [1] * n
    ub = [1 if model.get('bin') else np.inf] * n
    r = milp([s * float(F(v)) for v in model['c']], constraints=LinearConstraint(A, lo, hi),
             integrality=integ, bounds=Bounds([0] * n, ub))
    if r.status != 0: return None, None
    return Fr(s * r.fun).limit_denominator(1000), [Fr(t).limit_denominator(1000) for t in r.x]


# ---- Dakin ---------------------------------------------------------------------
def dakin(model, select='dfs', rule='first'):
    """The full tree in processing order. Each node: id, parent, depth, branch
    (j, '<='|'>=', value), lb, ub, status, z, x, unique, prune, var, inc."""
    n = len(model['c'])
    integ = model.get('int')
    integ = [bool(v) for v in integ] if isinstance(integ, list) else [True] * n
    better = (lambda a, b: a > b) if model['sense'] == 'max' else (lambda a, b: a < b)
    seq = 0
    pend = [dict(parent=None, depth=0, branch=None, lb=[0] * n, ub=[INF] * n, key=None, seq=0)]
    nodes, inc, incx = [], None, None
    while pend:
        if select == 'dfs': nd = pend.pop()
        elif select == 'bfs': nd = pend.pop(0)
        else:
            k = 0
            for i in range(1, len(pend)):
                if better(pend[i]['key'], pend[k]['key']) or (pend[i]['key'] == pend[k]['key'] and pend[i]['seq'] < pend[k]['seq']): k = i
            nd = pend.pop(k)
        st, z, x, uniq = node_lp(model, nd['lb'], nd['ub'])
        node = dict(id=len(nodes), parent=nd['parent'], depth=nd['depth'], branch=nd['branch'],
                    lb=nd['lb'], ub=nd['ub'], status=st, z=z, x=x, unique=uniq, prune=None, var=None)
        nodes.append(node)
        if st == 'infeasible': node['prune'] = 'infeasible'
        elif st != 'optimal': node['prune'] = st; break
        elif inc is not None and not better(z, inc): node['prune'] = 'bound'
        else:
            fr = [j for j in range(n) if integ[j] and x[j].denominator != 1]
            if not fr:
                node['prune'] = 'integral'; inc, incx = z, x
            else:
                if rule == 'first': j = fr[0]
                else:
                    dist = lambda v: abs(v - round(v))
                    j = max(fr, key=lambda q: (dist(x[q]), -q))
                node['var'] = j
                v = x[j]
                fl, ce = v.numerator // v.denominator, v.numerator // v.denominator + 1
                ubL = list(nd['ub']); ubL[j] = fl
                lbR = list(nd['lb']); lbR[j] = ce
                seq += 1; down = dict(parent=node['id'], depth=nd['depth'] + 1, branch=(j, '<=', fl), lb=list(nd['lb']), ub=ubL, key=z, seq=seq)
                seq += 1; up = dict(parent=node['id'], depth=nd['depth'] + 1, branch=(j, '>=', ce), lb=lbR, ub=list(nd['ub']), key=z, seq=seq)
                if select == 'dfs': pend += [up, down]
                else: pend += [down, up]
        node['inc'] = inc
    return nodes, inc, incx


# ---- Balas (taught rules) --------------------------------------------------------
def balas(c, A, b):
    """Taught additive algorithm. Returns nodes in creation order and the
    incumbent. Node: id, parent, fix (tuple of 0/1 for x_1..x_N), bound,
    prop (proposed completion), status ('root'|'bound'|'feasible'|
    'impossible'|'bud'), viol (rows the proposal breaks), imp (row proved
    impossible), inc (incumbent after the node is evaluated), order (when it
    was expanded, or None)."""
    n, m = len(c), len(A)
    assert all(c[j] >= 0 for j in range(n)) and all(c[j] <= c[j + 1] for j in range(n - 1))
    lhs = lambda i, x: sum(A[i][j] * x[j] for j in range(n))
    nodes = []
    inc, incx = INF, None
    def evaluate(parent, fix):
        nonlocal inc, incx
        N = len(fix)
        prop = list(fix) + [0] * (n - N)
        if N and fix[-1] == 0 and N < n: prop[N] = 1
        bound = sum(c[j] * prop[j] for j in range(n))
        viol = [i for i in range(m) if lhs(i, prop) < b[i]]
        imp = None
        for i in range(m):
            best = sum(A[i][j] * fix[j] for j in range(N)) + sum(max(A[i][j], 0) for j in range(N, n))
            if best < b[i]: imp = i; break
        nd = dict(id=len(nodes), parent=parent, fix=tuple(fix), bound=bound, prop=tuple(prop),
                  viol=viol, imp=imp, order=None)
        if bound >= inc: nd['status'] = 'bound'
        elif not viol:
            nd['status'] = 'feasible'; inc, incx = bound, tuple(prop)
        elif imp is not None: nd['status'] = 'impossible'
        elif N == n: nd['status'] = 'impossible'
        else: nd['status'] = 'bud'
        nd['inc'] = inc
        nodes.append(nd)
        return nd
    root = evaluate(None, [])
    stack = [root] if root['status'] == 'bud' else []
    k = 0
    while stack:
        nd = stack.pop()
        if nd['bound'] >= inc:
            nd['status'] = 'bound-late'; continue
        nd['order'] = k; k += 1
        one = evaluate(nd['id'], list(nd['fix']) + [1])
        zero = evaluate(nd['id'], list(nd['fix']) + [0])
        live = [ch for ch in (one, zero) if ch['status'] == 'bud']
        # smaller bound first (tie: the 1-child): push the other one first
        live.sort(key=lambda ch: (ch['bound'], -ch['fix'][-1]))
        stack += live[::-1]
    return nodes, inc, incx


def enum_bin(c, A, b, sense='min', rel=None):
    """Full enumeration of a binary program: best value and all optimal points."""
    n = len(c)
    rel = rel or ['>='] * len(A)
    best, pts = None, []
    for x in itertools.product([0, 1], repeat=n):
        okk = True
        for i in range(len(A)):
            v = sum(A[i][j] * x[j] for j in range(n))
            if (rel[i] == '>=' and v < b[i]) or (rel[i] == '<=' and v > b[i]) or (rel[i] == '=' and v != b[i]): okk = False; break
        if not okk: continue
        z = sum(c[j] * x[j] for j in range(n))
        if best is None or (z < best if sense == 'min' else z > best): best, pts = z, [x]
        elif z == best: pts.append(x)
    return best, pts


# ---- assignment by best-first branch and bound --------------------------------------
def assign(C):
    """Nodes in creation order: id, parent, fix (persons for tasks 1..k), bound,
    relax (the relaxed choice for every task), status ('bud'|'feasible'|
    'bound'|'leaf'), inc after evaluation, order (expansion order)."""
    n = len(C)
    nodes = []
    inc, incfix = INF, None
    def evaluate(parent, fix):
        nonlocal inc, incfix
        used = set(fix)
        relax = list(fix)
        for t in range(len(fix), n):
            free = [p for p in range(n) if p not in used]
            relax.append(min(free, key=lambda p: (C[p][t], p)))
        bound = sum(C[relax[t]][t] for t in range(n))
        nd = dict(id=len(nodes), parent=parent, fix=tuple(fix), relax=tuple(relax), bound=bound, order=None)
        if bound >= inc: nd['status'] = 'bound'
        elif len(set(relax)) == n:
            nd['status'] = 'feasible'; inc, incfix = bound, tuple(relax)
        else: nd['status'] = 'bud'
        nd['inc'] = inc
        nodes.append(nd)
        return nd
    root = evaluate(None, [])
    openl = [root] if root['status'] == 'bud' else []
    k = 0
    while openl:
        nd = min(openl, key=lambda q: (q['bound'], q['id']))
        openl.remove(nd)
        if nd['bound'] >= inc:
            nd['status'] = 'bound-late'; continue
        nd['order'] = k; k += 1
        used = set(nd['fix'])
        for p in range(n):
            if p in used: continue
            ch = evaluate(nd['id'], list(nd['fix']) + [p])
            if ch['status'] == 'bud': openl.append(ch)
    return nodes, inc, incfix
