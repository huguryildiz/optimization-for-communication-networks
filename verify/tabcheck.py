"""Check a stated sequence of simplex tableaux against its model, exactly.

A check from extract.js may carry `cols` (column names such as x_1, s_2) and
`tabs`: the tableaux a page prints, each {B, z, R, e, l} with rows written
'1 0 1 0 0 | 3'. Every tableau is recomputed from the model and its basis
alone (B^-1 [A I | b] and the reduced-cost row), never from the page's own
pivot code. Each step must enter a column with a negative reduced cost (or a
zero one at an optimum), leave by the minimum-ratio test, and give the next
basis. The last tableau must be optimal and match the stated answer, or show
the unbounded column."""
from fractions import Fraction as Fr


def F(v):
    """A number or 'a/b' string as a Fraction."""
    return Fr(v) if isinstance(v, str) else Fr(str(v))

def row(s):
    """'1 -1/2 0 | 3' -> list of Fractions, RHS last."""
    return [Fr(t) for t in s.replace('|', ' ').split()]

def index(cols, name, n):
    """Model column of a name: x_j -> j-1, s_i -> n+i-1."""
    k, i = name.split('_')
    return int(i) - 1 + (n if k == 's' else 0)

def solve(M, v):
    """Solve M y = v exactly (Gauss-Jordan); None when singular."""
    m = len(M)
    A = [list(M[i]) + [v[i]] for i in range(m)]
    for c in range(m):
        p = next((r for r in range(c, m) if A[r][c] != 0), None)
        if p is None:
            return None
        A[c], A[p] = A[p], A[c]
        A[c] = [x / A[c][c] for x in A[c]]
        for r in range(m):
            if r != c and A[r][c] != 0:
                A[r] = [x - A[r][c] * y for x, y in zip(A[r], A[c])]
    return [A[i][m] for i in range(m)]

def from_basis(model, B):
    """The tableau of basis B, computed from the model: (z row, rows)."""
    n, m = len(model['c']), len(model['cons'])
    # the full matrix [A I] by columns, and the cost of every column
    A = [[F(c['a'][j]) if j < n else Fr(int(j - n == i)) for j in range(n + m)]
         for i, c in enumerate(model['cons'])]
    b = [F(c['b']) for c in model['cons']]
    cost = [F(v) for v in model['c']] + [Fr(0)] * m
    Bm = [[A[i][k] for k in B] for i in range(m)]           # basis matrix, columns in order of B
    cols = [solve(Bm, [A[i][j] for i in range(m)]) for j in range(n + m)]
    rhs = solve(Bm, b)
    if rhs is None or any(c is None for c in cols):
        return None
    rows = [[cols[j][r] for j in range(n + m)] + [rhs[r]] for r in range(m)]
    cb = [cost[k] for k in B]
    z = [sum(cb[r] * cols[j][r] for r in range(m)) - cost[j] for j in range(n + m)]
    z.append(sum(cb[r] * rhs[r] for r in range(m)))
    return z, rows

def point(model, B, rows):
    """Decision variables read from a tableau."""
    n = len(model['c'])
    x = [Fr(0)] * n
    for r, k in enumerate(B):
        if k < n:
            x[k] = rows[r][-1]
    return tuple(x)

def check(tag, chk, report):
    """Check every tableau and every step of one stated run. Returns the count."""
    model, cols, tabs, ans = chk['model'], chk['cols'], chk['tabs'], chk.get('ans') or {}
    n = len(model['c'])
    I = lambda s: index(cols, s, n)
    # the page's columns must be the model's, in model order
    want = [f'x_{j + 1}' for j in range(n)] + [f's_{i + 1}' for i in range(len(model['cons']))]
    report(f"{tag} · tableau columns {' '.join(cols)}", cols == want, f"model needs {want}")
    for k, t in enumerate(tabs):
        B = [I(s) for s in t['B']]
        got = from_basis(model, B)
        z, R = row(t['z']), [row(r) for r in t['R']]
        report(f"{tag} · tableau {k} (basis {','.join(t['B'])}) equals B^-1[A I|b]",
               got is not None and got[0] == z and got[1] == R,
               f"computed z {got and [str(v) for v in got[0]]}")
        report(f"{tag} · tableau {k} is feasible (RHS >= 0)", all(r[-1] >= 0 for r in R))
        if not t.get('e'):
            continue
        e = I(t['e'])
        nonopt = any(v < 0 for v in z[:-1])
        # entering: nonbasic, negative reduced cost (a zero one only at an optimum)
        okE = e not in B and (z[e] < 0 or (z[e] == 0 and not nonopt))
        report(f"{tag} · step {k}: {t['e']} may enter (reduced cost {z[e]})", okE)
        pos = [(R[r][-1] / R[r][e], r) for r in range(len(R)) if R[r][e] > 0]
        if not t.get('l'):
            report(f"{tag} · step {k}: column {t['e']} has no positive entry (unbounded)",
                   not pos and ans.get('status') == 'unbounded')
            continue
        r = t['B'].index(t['l'])
        best = min(pos)[0] if pos else None
        report(f"{tag} · step {k}: {t['l']} leaves by the ratio test (ratio {best})",
               R[r][e] > 0 and R[r][-1] / R[r][e] == best)
        # the next basis is this one with l replaced by e, in the same row
        if k + 1 < len(tabs):
            nb = list(t['B']); nb[r] = t['e']
            report(f"{tag} · step {k}: next basis {','.join(nb)}", tabs[k + 1]['B'] == nb)
    last = tabs[-1]
    if ans.get('status') == 'unbounded':
        report(f"{tag} · run ends on an unbounded column", bool(last.get('e')) and not last.get('l'))
        return len(tabs)
    if not last.get('e'):
        z, R = row(last['z']), [row(r) for r in last['R']]
        B = [I(s) for s in last['B']]
        report(f"{tag} · final tableau optimal (no negative reduced cost)", all(v >= 0 for v in z[:-1]))
        x = point(model, B, R)
        pts = [tuple(F(v) for v in p) for p in (ans['xs'] if 'xs' in ans else [ans['x']] if 'x' in ans else [])]
        if pts:
            report(f"{tag} · final tableau reads x = ({','.join(map(str, x))})", x in pts, f"stated {pts}")
        if 'z' in ans:
            report(f"{tag} · final tableau reads z = {z[-1]}", z[-1] == F(ans['z']))
    return len(tabs)

def run_all(items, report, key='id'):
    """Check every stated run of a list of extracted items. Returns the tableau count."""
    n = 0
    for it in items:
        for chk in it.get('checks', []):
            if chk.get('tabs'):
                n += check(f"{it.get(key) or it.get('lab')} {chk.get('label', '')}".strip(), chk, report)
    return n
