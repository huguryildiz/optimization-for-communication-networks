"""Check the machine-readable models of the course pages against their text.

Every scene, practice question or laboratory case may carry `checks`: a list
of {label, model, ans, text}. `model` is {sense, c, cons:[{a, rel, b}], free,
int}; `ans` is what the page states: status, x (or xs for a tie), z, corners,
range {j, lo, hi}. This module re-solves each model on its own (exact corner
enumeration with Fractions for two variables, HiGHS through SciPy otherwise)
and compares the result with `ans`. It then checks that the model and every
stated number appear in the page's own text, so data and prose cannot drift.

The content comes from verify/extract.js, which reads the source files."""
import itertools, json, os, re, subprocess
from fractions import Fraction as Fr
from scipy.optimize import linprog

HERE = os.path.dirname(os.path.abspath(__file__))


def load(module, swap=None):
    """JSON of one module's scenes, questions and laboratory cases."""
    cmd = ['node', os.path.join(HERE, 'extract.js'), '--module', module]
    for k, v in (swap or {}).items():
        cmd += ['--swap', f'{k}={v}']
    return json.loads(subprocess.check_output(cmd))


# ---- numbers and TeX --------------------------------------------------------
def F(v):
    """A stated number (int, float or 'a/b' string) as an exact Fraction."""
    return Fr(v) if isinstance(v, str) else Fr(str(v))

def fmt(q):
    """A Fraction as the page writes it: 3, 2.5, -1.5 or 13/3."""
    q = Fr(q)
    if q.denominator == 1:
        return str(q.numerator)
    d = q.denominator
    while d % 2 == 0: d //= 2
    while d % 5 == 0: d //= 5
    if d == 1:                                   # a terminating decimal
        return f"{float(q):.6f}".rstrip('0').rstrip('.')
    return f"{q.numerator}/{q.denominator}"

def lin(a):
    """TeX of a1 x1 + a2 x2 + ..., as the pages write it: 2x_1+x_2, -x_1+3x_2."""
    out = ''
    for j, v in enumerate(a):
        v = F(v)
        if v == 0: continue
        s = '-' if v < 0 else ('+' if out else '')
        m = '' if abs(v) == 1 else fmt(abs(v))
        out += f"{s}{m}x_{j + 1}"
    return out

REL = {'<=': '\\le', '>=': '\\ge', '=': '='}

def con(c):
    """TeX of one constraint: 2x_1+x_2\\le10."""
    return lin(c['a']) + REL[c['rel']] + fmt(F(c['b']))

def norm(t):
    """Page text with spacing and alignment marks removed."""
    for k in ['\\qquad', '\\quad', '\\,', '\\;', '\\!', '\\ ', '&', '−']:
        t = t.replace(k, '-' if k == '−' else '')
    return re.sub(r'\s+', '', t)

def has(t, s):
    """Does the normalised text contain s, not as part of a longer number?"""
    return re.search(r'(?<![\d.])' + re.escape(s) + r'(?![\d.])', t) is not None

def tup(p):
    """A point as the page writes it: (3,4), (2,13/3)."""
    return '(' + ','.join(fmt(F(v)) for v in p) + ')'


# ---- solving ---------------------------------------------------------------
def _rows(model):
    """Constraints with Fractions, plus x_j >= 0 for every variable not free."""
    n = len(model['c'])
    rows = [([F(v) for v in c['a']], c['rel'], F(c['b'])) for c in model['cons']]
    for j in range(n):
        if j not in model.get('free', []):
            rows.append(([Fr(int(i == j)) for i in range(n)], '>=', Fr(0)))
    return rows

def _ok(rows, x):
    for a, r, b in rows:
        v = sum(ai * xi for ai, xi in zip(a, x))
        if (r == '<=' and v > b) or (r == '>=' and v < b) or (r == '=' and v != b):
            return False
    return True

def corners(model):
    """Exact feasible corners of a two-variable model."""
    rows = _rows(model)
    pts = set()
    for (a1, _, b1), (a2, _, b2) in itertools.combinations(rows, 2):
        d = a1[0] * a2[1] - a1[1] * a2[0]
        if d == 0: continue
        p = ((b1 * a2[1] - a1[1] * b2) / d, (a1[0] * b2 - b1 * a2[0]) / d)
        if _ok(rows, p): pts.add(p)
    return sorted(pts)

def highs(model):
    """Status, value and point from HiGHS (scipy linprog)."""
    Au, bu, Ae, be = [], [], [], []
    for c in model['cons']:
        a, b = [float(F(v)) for v in c['a']], float(F(c['b']))
        if c['rel'] == '<=': Au.append(a); bu.append(b)
        elif c['rel'] == '>=': Au.append([-v for v in a]); bu.append(-b)
        else: Ae.append(a); be.append(b)
    s = -1 if model['sense'] == 'max' else 1
    n = len(model['c'])
    bounds = [(None, None) if j in model.get('free', []) else (0, None) for j in range(n)]
    # `int` is true (every variable) or a list of flags; `bin` adds the bounds 0 and 1
    integ = model.get('int')
    integ = [int(bool(v)) for v in integ] if isinstance(integ, list) else ([1] * n if integ else None)
    if model.get('bin'):
        bounds = [(0, 1)] * n
        integ = [1] * n
    res = linprog([s * float(F(v)) for v in model['c']], A_ub=Au or None, b_ub=bu or None,
                  A_eq=Ae or None, b_eq=be or None, bounds=bounds, method='highs',
                  integrality=integ)
    st = {0: 'optimal', 2: 'infeasible', 3: 'unbounded'}.get(res.status, str(res.status))
    return st, (s * res.fun if res.status == 0 else None), (list(res.x) if res.status == 0 else None)

def solve(model):
    """status, z, optimal points: exact for a continuous two-variable model."""
    st, v, x = highs(model)
    if st != 'optimal':
        return st, None, []
    if len(model['c']) == 2 and not model.get('int') and not model.get('bin'):
        K = corners(model)
        val = {p: sum(F(c) * q for c, q in zip(model['c'], p)) for p in K}
        z = max(val.values()) if model['sense'] == 'max' else min(val.values())
        if abs(float(z) - v) > 1e-7: return 'mismatch', z, []
        return st, z, sorted(p for p in K if val[p] == z)
    z = Fr(v).limit_denominator(10**6)
    return st, z, [tuple(Fr(q).limit_denominator(10**6) for q in x)]


# ---- one check ---------------------------------------------------------------
def run(where, chk, txt, report):
    """Re-solve one model, compare it with its stated answer, and look for the
    model and the answer in the page text. report(name, ok, msg) records a line."""
    m, a, opt = chk['model'], chk.get('ans') or {}, chk.get('text') or {}
    if m.get('kind') in ('sp', 'mst', 'flow', 'calc'):
        # a graph model: shortest route, spanning tree or maximum flow
        import graphcheck
        return graphcheck.run(where, chk, norm(txt), report, has)
    if m.get('kind') == 'wsn':
        # a wireless routing model (Module 8)
        import wirelesscheck
        return wirelesscheck.run(where, chk, norm(txt), report, has)
    if m.get('kind') in ('mcf', 'tp', 'asg'):
        # a network flow model: min-cost flow, transportation or assignment
        import flowcheck
        return flowcheck.run(where, chk, norm(txt), report, has)
    tag = f"{where} {chk.get('label', '')}".strip()
    T = norm(txt)
    st, z, X = solve(m)
    want = a.get('status', 'optimal')
    report(f"{tag} · status {want}", st == want, f"solver: {st}")
    if st == want == 'optimal':
        if 'z' in a:
            report(f"{tag} · z* = {fmt(F(a['z']))}", z == F(a['z']), f"solver z* = {fmt(z)}")
        pts = sorted(tuple(F(v) for v in p) for p in (a['xs'] if 'xs' in a else [a['x']] if 'x' in a else []))
        if pts:
            if len(m['c']) == 2 and not m.get('int'):
                report(f"{tag} · optimal point(s) {', '.join(tup(p) for p in pts)}", X == pts,
                       f"solver: {', '.join(tup(p) for p in X)}")
            else:
                report(f"{tag} · x* = {tup(pts[0])}", X and all(abs(p - q) < Fr(1, 10**6) for p, q in zip(X[0], pts[0])),
                       f"solver: {X}")
    if 'corners' in a:
        K = sorted(tuple(F(v) for v in p) for p in a['corners'])
        report(f"{tag} · corners", corners(m) == K, f"solver: {[tup(p) for p in corners(m)]}")
    if 'range' in a:
        r, j = a['range'], a['range']['j']
        x0 = tuple(F(v) for v in (a['x'] if 'x' in a else a['xs'][0]))
        # an end that is None, '-inf' or 'inf' is unbounded on that side
        lo, hi = r.get('lo'), r.get('hi')
        lo = None if lo in (None, '-inf') else F(lo)
        hi = None if hi in (None, 'inf') else F(hi)
        # scan c_j on a grid of step 1/8 that reaches 2 past each stated end,
        # or out to -100 / 100 on an unbounded side, negative values included
        bot = lo - 2 if lo is not None else Fr(-100)
        top = hi + 2 if hi is not None else Fr(100)
        grid = [Fr(i, 8) for i in range(int(bot * 8) - 1, int(top * 8) + 1)]
        grid = [g for g in grid if bot <= g <= top]
        keep = []
        for g in grid:
            c = list(m['c']); c[j] = g
            s2, _, X2 = solve(dict(m, c=c))
            if s2 == 'optimal' and x0 in X2: keep.append(g)
        lo_ok = keep and (min(keep) == lo if lo is not None else min(keep) == grid[0])
        hi_ok = keep and (max(keep) == hi if hi is not None else max(keep) == grid[-1])
        show = lambda v, inf: inf if v is None else fmt(v)
        report(f"{tag} · c_{j + 1} range [{show(lo, '-inf')}, {show(hi, 'inf')}]", bool(lo_ok and hi_ok),
               f"solver: [{fmt(min(keep)) if keep else '-'}, {fmt(max(keep)) if keep else '-'}]")
    # the model and the answer must be on the page
    if opt.get('model', True):
        if opt.get('obj', True):
            report(f"{tag} · text states objective {lin(m['c'])}", has(T, lin(m['c'])))
        if opt.get('cons', True):
            for c in m['cons']:
                report(f"{tag} · text states {con(c)}", has(T, con(c)))
    if opt.get('z', True) and 'z' in a:
        report(f"{tag} · text states z* = {fmt(F(a['z']))}", has(T, fmt(F(a['z']))))
    if opt.get('x', True):
        for p in (a['xs'] if 'xs' in a else [a['x']] if 'x' in a else []):
            report(f"{tag} · text states {tup(p)}", tup(p) in T)
    if opt.get('corners', True):
        for p in a.get('corners', []):
            report(f"{tag} · text states corner {tup(p)}", tup(p) in T)
    if 'range' in a:
        for v in [a['range'].get('lo'), a['range'].get('hi')]:
            if v not in (None, '-inf', 'inf'):
                report(f"{tag} · text states range end {fmt(F(v))}", has(T, fmt(F(v))))


# ---- result statements bound to the stated answers ----------------------------
# A page that writes z^{*}=value, x^{*}=(…) or W^{*}=value must state one of the
# answers its own checks carry. The value is the last link of an equality chain
# (z^{*}=27+2=29 states 29); a link that is not a plain number is not read.
FRAC = re.compile(r'\\[td]?frac\{\d+\}\{\d+\}')

def links(rest):
    """The links of an equality chain that starts the text: '27+2=29.' -> ['27+2', '29']."""
    out, cur, i = [], '', 0
    while i < len(rest):
        m = FRAC.match(rest, i)
        if m:
            cur += m.group(0); i = m.end(); continue
        ch = rest[i]
        if ch == '=':
            out.append(cur); cur = ''; i += 1; continue
        decimal = ch == '.' and cur[-1:].isdigit() and rest[i + 1:i + 2].isdigit()
        if ch in '$,;:<>\\' or (ch == '.' and not decimal):
            break
        cur += ch; i += 1
    return out + [cur]

def num(t):
    """A plain number in TeX (3, -1.5, 7/2, \\tfrac{7}{2}) as a Fraction, or None."""
    t = t.strip().rstrip('.,')
    m = re.fullmatch(r'(-?)\\[td]?frac\{(\d+)\}\{(\d+)\}', t)
    if m:
        return Fr(int(m.group(2)), int(m.group(3))) * (-1 if m.group(1) else 1)
    if re.fullmatch(r'-?\d+(?:\.\d+)?(?:/\d+)?', t):
        return F(t)
    return None

def point(t):
    """A tuple (a,b,…) in TeX as Fractions, or None."""
    m = re.match(r'\(([^()]*)\)', t)
    if not m:
        return None
    v = [num(x) for x in m.group(1).split(',')]
    return tuple(v) if v and all(x is not None for x in v) else None

def statements(T, key):
    """(text after '=', sign) of every `key^{*}=` in the normalised text; a
    leading minus (-z^{*}=-8) gives sign -1."""
    return [(T[m.end():], -1 if m.group(1) else 1)
            for m in re.finditer(r'(-?)(?:\\mathbf\{?)?' + key + r'\}?\^(?:\{\*\}|\*)=', T)]

def bind(where, txt, checks, report):
    """Every z*, x* and W* the text states must equal an answer of the item's checks."""
    T = norm(txt)
    ans = [c.get('ans') or {} for c in checks]
    zs = {F(a['z']) for a in ans if isinstance(a.get('z'), (int, float, str))}
    ws = {F(a['W']) for a in ans if isinstance(a.get('W'), (int, float, str))}
    # only flat points: a matrix plan (a transport x) is not a stated x* of this form
    xs = {tuple(F(v) for v in p) for a in ans for p in (a.get('xs') or ([a['x']] if a.get('x') else []))
          if isinstance(p, list) and all(isinstance(v, (int, float, str)) for v in p)}
    for key, allowed in (('z', zs), ('W', ws)):
        if not allowed:
            continue                                   # the item states no such answer
        for rest, sg in statements(T, key):
            v = num(links(rest)[-1])
            if v is None:
                continue                               # an expression, not a value
            v *= sg
            report(f"{where} · stated {key}* = {fmt(v)} is an answer of its checks", v in allowed,
                   f"answers: {sorted(fmt(q) for q in allowed)}")
    if xs:
        for rest, sg in statements(T, 'x'):
            p = point(rest)
            if p is None:
                continue
            report(f"{where} · stated x* = {tup(p)} is an answer of its checks", p in xs,
                   f"answers: {sorted(tup(q) for q in xs)}")


def run_all(items, report, where_key='id'):
    """Run every check of a list of extracted items. Returns the number run."""
    n = 0
    for it in items:
        where = it.get(where_key) or f"{it.get('lab')}/{it.get('case')}"
        for chk in it.get('checks', []):
            run(where, chk, it.get('text', ''), report); n += 1
        if it.get('checks') and it.get('text'):
            bind(where, it['text'], it['checks'], report)
    return n
