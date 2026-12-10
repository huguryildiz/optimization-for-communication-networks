"""Check a stated run of Phase I / Phase II or Big-M tableaux against its model.

A check from extract.js may carry `cols` (the Phase I columns, such as x_1,
s_1, a_1) and `tabs`: the tableaux a page prints, each
  {ph: 1 | 2 | 'M', B, R, z, w (Phase I), m (Big-M), e, l}
with rows written '1 0 -1 | 3'. Every tableau is rebuilt from the model and
its basis alone: the model is put in equation form here (a negative right-hand
side flipped, a slack for each <= row, a surplus and an artificial for each
>= row, an artificial for each = row), and each tableau is B^-1 [A | b] with
its reduced-cost rows c_B B^-1 A - c. It never pivots, so it shares no code
with the page.

Conventions checked (the course's): every objective row is a maximization
row. Row z holds the reduced costs of max z, or of max(-z) for a
minimization; row -W those of max -W with W the sum of the artificials; in
Big-M the row is m*M + z with cost -M on each artificial. The entering column
is the most negative entry of the driving row (lexicographic in Big-M), ties
to the smallest index; the leaving row is the minimum ratio, ties to the
smallest basic index. Phase II starts from the last Phase I basis with the
artificial columns dropped."""
from fractions import Fraction as Fr


def F(v):
    """A number or 'a/b' string as a Fraction."""
    return Fr(v) if isinstance(v, str) else Fr(str(v))

def row(s):
    """'1 -1/2 0 | 3' -> list of Fractions, RHS last."""
    return [Fr(t) for t in s.replace('|', ' ').split()]

def standard(model):
    """Column names, the matrix [A | b] of the equation form, and the artificial flags."""
    n = len(model['c'])
    rows = []
    for c in model['cons']:
        a, rel, b = [F(v) for v in c['a']], c['rel'], F(c['b'])
        if b < 0:                                    # a negative right-hand side: multiply by -1
            a, b = [-v for v in a], -b
            rel = {'<=': '>=', '>=': '<=', '=': '='}[rel]
        rows.append((a, rel, b))
    nS = sum(r != '=' for _, r, _ in rows)
    nA = sum(r != '<=' for _, r, _ in rows)
    names = [f'x_{j + 1}' for j in range(n)] + [f's_{i + 1}' for i in range(nS)] + [f'a_{i + 1}' for i in range(nA)]
    N, M, si, ai = len(names), [], n, n + nS
    for a, rel, b in rows:
        r = a + [Fr(0)] * (N - n) + [b]
        if rel != '=':                               # slack (+1) or surplus (-1)
            r[si] = Fr(1 if rel == '<=' else -1); si += 1
        if rel != '<=':                              # artificial
            r[ai] = Fr(1); ai += 1
        M.append(r)
    art = [nm.startswith('a_') for nm in names]
    return names, M, art

def solve(A, v):
    """Solve A y = v exactly (Gauss-Jordan); None when singular."""
    m = len(A)
    T = [list(A[i]) + [v[i]] for i in range(m)]
    for c in range(m):
        p = next((r for r in range(c, m) if T[r][c] != 0), None)
        if p is None:
            return None
        T[c], T[p] = T[p], T[c]
        T[c] = [x / T[c][c] for x in T[c]]
        for r in range(m):
            if r != c and T[r][c] != 0:
                T[r] = [x - T[r][c] * y for x, y in zip(T[r], T[c])]
    return [T[i][m] for i in range(m)]

def rebuild(M, keep, B):
    """B^-1 [A | b] over the kept columns, for basis B (column indices). None if singular."""
    m = len(M)
    Bm = [[M[i][k] for k in B] for i in range(m)]
    cols = [solve(Bm, [M[i][j] for i in range(m)]) for j in keep + [len(M[0]) - 1]]
    if any(c is None for c in cols):
        return None
    return [[cols[q][r] for q in range(len(cols))] for r in range(m)]

def price(R, B, keep, cost):
    """Reduced-cost row of max c.x: c_B B^-1 A_j - c_j, and c_B B^-1 b last."""
    cb = [cost[k] for k in B]
    d = [sum(cb[r] * R[r][q] for r in range(len(R))) - cost[j] for q, j in enumerate(keep)]
    return d + [sum(cb[r] * R[r][-1] for r in range(len(R)))]

def check(tag, chk, report):
    """Check every tableau and step of one stated run. Returns the tableau count."""
    model, tabs, ans = chk['model'], chk['tabs'], chk.get('ans') or {}
    names, M, art = standard(model)
    n, s = len(model['c']), 1 if model['sense'] == 'max' else -1
    report(f"{tag} · Phase I columns {' '.join(chk['cols'])}", chk['cols'] == names, f"model needs {names}")
    cz = [s * F(v) for v in model['c']] + [Fr(0)] * (len(names) - n)   # max z, or max(-z)
    cw = [Fr(-1) if a else Fr(0) for a in art]                           # max -W; also the M part
    allowed = set(range(len(names)))                                     # a departed artificial never returns
    for k, t in enumerate(tabs):
        ph = t['ph']
        keep = [j for j in range(len(names)) if ph != 2 or not art[j]]
        kn = [names[j] for j in keep]
        B = [names.index(b) for b in t['B']]
        R = rebuild(M, keep, B)
        where = f"{tag} · tableau {k} (phase {ph}, basis {','.join(t['B'])})"
        if R is None:
            report(where + " is a basis", False); continue
        got = {'R': R, 'z': price(R, B, keep, cz)}
        if ph == 1: got['w'] = price(R, B, keep, cw)
        if ph == 'M': got['m'] = price(R, B, keep, cw)
        for key in got:
            want = [row(r) for r in t['R']] if key == 'R' else row(t[key])
            report(f"{where}: row{'s' if key == 'R' else ' ' + key} = B^-1 data", got[key] == want,
                   f"computed {[[str(v) for v in x] for x in got[key]] if key == 'R' else [str(v) for v in got[key]]}")
        report(f"{where}: RHS >= 0", all(r[-1] >= 0 for r in R))
        # the driving row: -W in Phase I, (M, const) pairs in Big-M, z in Phase II
        pair = lambda q: (got['m'][q], got['z'][q]) if ph == 'M' else (got['w'][q] if ph == 1 else got['z'][q],)
        neg = [q for q in range(len(keep)) if keep[q] in allowed and keep[q] not in B and pair(q) < tuple(Fr(0) for _ in pair(q))]
        if t.get('e'):
            q = kn.index(t['e'])
            best = min(neg, key=lambda j: (pair(j), j)) if neg else None
            report(f"{tag} · step {k}: {t['e']} enters (most negative, smallest index on a tie)", q == best,
                   f"eligible {[kn[j] for j in neg]}")
            pos = [(R[r][-1] / R[r][q], B[r], r) for r in range(len(R)) if R[r][q] > 0]
            if not t.get('l'):
                report(f"{tag} · step {k}: column {t['e']} has no positive entry (unbounded)",
                       not pos and ans.get('status') == 'unbounded')
                continue
            r = t['B'].index(t['l'])
            report(f"{tag} · step {k}: {t['l']} leaves by the ratio test", bool(pos) and min(pos)[2] == r,
                   f"ratios {[(str(a), names[b]) for a, b, _ in pos]}")
            if art[B[r]]:
                allowed.discard(B[r])
            if k + 1 < len(tabs):
                nb = list(t['B']); nb[r] = t['e']
                report(f"{tag} · step {k}: next basis {','.join(nb)}", tabs[k + 1]['B'] == nb)
            continue
        # no pivot after this tableau: it must be optimal in its driving row
        report(f"{where}: optimal in its driving row", not neg, f"eligible {[kn[j] for j in neg]}")
        if ph == 1:
            W = -got['w'][-1]
            if W > 0:
                report(f"{tag} · Phase I ends with W = {W} > 0: infeasible", ans.get('status') == 'infeasible'
                       and (k == len(tabs) - 1) and ('W' not in ans or F(ans['W']) == W), f"stated {ans}")
            else:
                report(f"{tag} · Phase I ends with W = 0 and no artificial basic",
                       W == 0 and not any(art[b] for b in B))
                if k + 1 < len(tabs):
                    report(f"{tag} · Phase II starts from the Phase I basis",
                           tabs[k + 1]['ph'] == 2 and tabs[k + 1]['B'] == t['B'])
            continue
        if k + 1 < len(tabs):
            report(f"{where}: an optimal tableau is the last one", False); continue
        positive_art = any(art[B[r]] and R[r][-1] > 0 for r in range(len(R)))
        if ph == 'M' and positive_art:
            report(f"{tag} · Big-M ends with an artificial at a positive level: infeasible",
                   ans.get('status') == 'infeasible' and ('W' not in ans or F(ans['W']) == -got['m'][-1]))
            continue
        x = tuple(next((R[r][-1] for r in range(len(R)) if B[r] == j), Fr(0)) for j in range(n))
        z = s * got['z'][-1]
        if ph == 'M':
            report(f"{tag} · Big-M optimum has no M in z", got['m'][-1] == 0)
        pts = [tuple(F(v) for v in p) for p in (ans['xs'] if 'xs' in ans else [ans['x']] if 'x' in ans else [])]
        if pts:
            report(f"{tag} · final tableau reads x = ({','.join(map(str, x))})", x in pts, f"stated {pts}")
        if 'z' in ans:
            report(f"{tag} · final tableau reads z = {z}", z == F(ans['z']), f"stated {ans['z']}")
    return len(tabs)

def run_all(items, report, key='id'):
    """Check every stated run of a list of extracted items. Returns the tableau count."""
    n = 0
    for it in items:
        for chk in it.get('checks', []):
            if chk.get('tabs') and chk.get('kind') == 'phase':
                n += check(f"{it.get(key) or it.get('lab')} {chk.get('label', '')}".strip(), chk, report)
    return n
