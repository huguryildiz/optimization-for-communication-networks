"""Check the wireless routing models of the course pages (Module 8).

A check with model.kind == 'wsn' carries the raw data of a wireless network
and what the page states (`ans`):
  model: {sink, nodes (non-sink), arcs:[[i, j, d]], eel, eps, alpha, obj,
          E0 (a number, or {node: value}), B ({'ij': bandwidth}),
          g ({node: packets a round}, default 1)}
  obj:   total   min sum of E_i                       balance g_i
         minmax  min E with E_i <= E                  balance g_i
         life    max T with E_i <= E0, f <= T B       balance g_i T
         thr     max lambda <= 1 with E_i <= E0       balance g_i lambda
         hop     min sum of f with E_i <= E0          balance g_i
  ans:   {status, z, f:{'ij': flow}, E:{node: energy}}
The energy of node i is sum over arcs out of e_tx(d) f + e_rx * sum over arcs
in of f, with e_tx(d) = eel + eps d^alpha and e_rx = eel; the sink spends
nothing. The LP is built here from these definitions and solved by SciPy
(HiGHS); a stated flow must be the only optimum (each flow is minimized and
maximized over the optimal face). Nothing here is taken from the JavaScript.

Then the stated value appears in the page text unless text:{z:false}, and
every stated positive flow unless text:{f:false}."""
from fractions import Fraction as Fr
from scipy.optimize import linprog


def F(v):
    """A stated number (int, float or 'a/b' string) as an exact Fraction."""
    return Fr(v) if isinstance(v, str) else Fr(str(v))

def fmt(q):
    """A Fraction as the page writes it: 3, 2.5, 13.5, 7/3."""
    q = Fr(q)
    if q.denominator == 1:
        return str(q.numerator)
    d = q.denominator
    while d % 2 == 0: d //= 2
    while d % 5 == 0: d //= 5
    if d == 1:
        return f"{float(q):.6f}".rstrip('0').rstrip('.')
    return f"{q.numerator}/{q.denominator}"

def etx(m, d):
    """Transmit energy of one packet over distance d, from the model's own data.
    A distance written 'sqrt(k)' is the square root of k, kept exact for even alpha."""
    a = int(m['alpha'])
    if isinstance(d, str) and d.startswith('sqrt('):
        k = F(d[5:-1])
        p = k ** (a // 2) if a % 2 == 0 else float(k) ** (a / 2)
    else:
        p = F(d) ** a
    return float(F(m['eel']) + F(m['eps']) * F(p) if not isinstance(p, float) else float(F(m['eel'])) + float(F(m['eps'])) * p)


def build(m):
    """(c, A_ub, b_ub, A_eq, b_eq, bounds, sign) of the model; variables are the
    arc flows, then one added variable (E, T or lambda) where the objective has one."""
    arcs, nodes, sink, obj = m['arcs'], m['nodes'], m['sink'], m['obj']
    n = len(arcs)
    aux = obj in ('minmax', 'life', 'thr')
    nv = n + (1 if aux else 0)
    g = {v: float(F((m.get('g') or {}).get(v, 1))) for v in nodes}
    E0 = m.get('E0')
    e0 = (lambda v: float(F(E0[v]))) if isinstance(E0, dict) else (lambda v: float(F(E0)))
    B = {k: float(F(v)) for k, v in (m.get('B') or {}).items()}

    def erow(v):
        """Energy of node v as a row over the variables."""
        r = [0.0] * nv
        for j, (i, k, d) in enumerate(arcs):
            if i == v: r[j] += etx(m, d)
            if k == v: r[j] += float(F(m['eel']))
        return r

    Aeq, beq, Aub, bub = [], [], [], []
    # balance: outflow minus inflow at every node, the sink included
    for v in list(nodes) + [sink]:
        r = [0.0] * nv
        for j, (i, k, d) in enumerate(arcs):
            r[j] += (i == v) - (k == v)
        rate = -sum(g.values()) if v == sink else g[v]
        if obj in ('life', 'thr'):
            r[n] = -rate; Aeq.append(r); beq.append(0.0)
        else:
            Aeq.append(r); beq.append(rate)
    c = [0.0] * nv
    bounds = [(0, None)] * nv
    if obj == 'total':
        for v in nodes:
            c = [a + b for a, b in zip(c, erow(v))]
    elif obj == 'minmax':
        c[n] = 1.0
        for v in nodes:
            r = erow(v); r[n] = -1.0; Aub.append(r); bub.append(0.0)
    else:
        for v in nodes:
            Aub.append(erow(v)); bub.append(e0(v))
        if obj == 'hop':
            c = [1.0] * n
        else:
            c[n] = -1.0                                   # maximize T or lambda
        if obj == 'thr':
            bounds[n] = (0, 1)
    # bandwidth: f <= B per round, or f <= T B over a lifetime
    for j, (i, k, d) in enumerate(arcs):
        if i + k in B:
            r = [0.0] * nv; r[j] = 1.0
            if obj == 'life':
                r[n] = -B[i + k]; Aub.append(r); bub.append(0.0)
            else:
                Aub.append(r); bub.append(B[i + k])
    sign = -1 if obj in ('life', 'thr') else 1
    return c, Aub, bub, Aeq, beq, bounds, sign


def solve(m):
    """status, optimal value, flows {arc: value}, energies {node: value}, unique?"""
    c, Aub, bub, Aeq, beq, bounds, sign = build(m)
    kw = dict(A_eq=Aeq, b_eq=beq, bounds=bounds, method='highs')
    r = linprog(c, A_ub=Aub or None, b_ub=bub or None, **kw)
    if r.status != 0:
        return {2: 'infeasible', 3: 'unbounded'}.get(r.status, str(r.status)), None, None, None, None
    z = r.fun
    arcs = m['arcs']
    # hold the objective at its optimum, then push each flow down and up
    Au2, bu2 = (Aub or []) + [list(c)], (bub or []) + [z + 1e-9 * max(1, abs(z))]
    uniq = True
    for j in range(len(arcs)):
        e = [0.0] * len(c); e[j] = 1.0
        lo = linprog(e, A_ub=Au2, b_ub=bu2, **kw).fun
        hi = -linprog([-v for v in e], A_ub=Au2, b_ub=bu2, **kw).fun
        if hi - lo > 1e-7:
            uniq = False
    f = {a[0] + a[1]: r.x[j] for j, a in enumerate(arcs)}
    E = {v: sum(etx(m, a[2]) * f[a[0] + a[1]] for a in arcs if a[0] == v)
            + float(F(m['eel'])) * sum(f[a[0] + a[1]] for a in arcs if a[1] == v) for v in m['nodes']}
    return 'optimal', sign * z, f, E, uniq


def near(a, b):
    return abs(float(a) - float(b)) < 1e-6 * max(1.0, abs(float(b)))


def run(where, chk, T, report, has):
    """Re-solve one wireless model and compare it with what the page states."""
    m, a, opt = chk['model'], chk.get('ans') or {}, chk.get('text') or {}
    tag = f"{where} {chk.get('label', '')}".strip()
    st, z, f, E, uniq = solve(m)
    want = a.get('status', 'optimal')
    report(f"{tag} · status {want}", st == want, f"solver: {st}")
    if st != 'optimal' or want != 'optimal':
        return
    if 'z' in a:
        report(f"{tag} · optimum = {fmt(F(a['z']))}", near(z, F(a['z'])), f"solver: {z}")
        if opt.get('z', True):
            report(f"{tag} · text states {fmt(F(a['z']))}", has(T, fmt(F(a['z']))))
    if 'f' in a:
        want_f = {k: F(v) for k, v in a['f'].items()}
        report(f"{tag} · flows {', '.join(f'{k}={fmt(v)}' for k, v in want_f.items())}",
               all(near(f[k], want_f.get(k, 0)) for k in f) and set(want_f) <= set(f),
               f"solver: { {k: round(v, 6) for k, v in f.items()} }")
        report(f"{tag} · the stated routing is the only optimum", uniq)
        if opt.get('f', True):
            for k, v in want_f.items():
                if v > 0:
                    report(f"{tag} · text states f_{k} = {fmt(v)}", has(T, fmt(v)))
    if 'E' in a:
        want_E = {k: F(v) for k, v in a['E'].items()}
        report(f"{tag} · energies {', '.join(f'{k}={fmt(v)}' for k, v in want_E.items())}",
               all(near(E[k], v) for k, v in want_E.items()), f"solver: { {k: round(v, 6) for k, v in E.items()} }")
        if opt.get('E', True):
            for k, v in want_E.items():
                report(f"{tag} · text states E_{k} = {fmt(v)}", has(T, fmt(v)))
