"""Audit of the Ch. 4 deck numbers. Run from this folder after build_ch4.py, with a Python that has scipy:
   python3 check_ch4.py
1. Every tableau printed on a slide (table.tb in part*.body.html) is read back from the HTML and rebuilt
   from its model and the basis in its first column as B^-1 [A | b], with the reduced-cost rows of max z
   (or max -z), max -W and the M part of Big-M (verify/phasecheck.py of the site; no pivoting history).
   The ratio column, the marked pivot and the entering column are checked too.
2. Tableaux tagged data-site are compared cell by cell with the site's arrays in build/src/85_scenes_m4.js.
3. Every optimum, status, shadow price and range stated on the slides is re-solved with HiGHS (scipy).
Prints one PASS/FAIL line per item and exits non-zero on any failure."""
import re, sys
from fractions import Fraction as F
from pathlib import Path
HERE = Path(__file__).parent; ROOT = HERE.parents[2]
sys.path.insert(0, str(ROOT / 'verify'))
import phasecheck as PC

MODELS = {  # (sense, c, [(a, rel, b)])
    'run':  ('max', [15, 10], [([1, 0], '<=', 2), ([0, 1], '<=', 3), ([1, 1], '=', 4)]),
    'min':  ('min', [3, 2], [([1, 1], '>=', 4), ([1, 3], '>=', 6)]),
    'inf':  ('max', [15, 10], [([1, 0], '<=', 2), ([0, 1], '<=', 3), ([1, 1], '>=', 6)]),
    'conv': ('min', [15, 10], [([1, 0], '<=', 2), ([0, 1], '=', 3), ([1, 1], '>=', 4)]),
    'convmax': ('max', [15, 10], [([1, 0], '<=', 2), ([0, 1], '=', 3), ([1, 1], '>=', 4)]),
    'red':  ('max', [2, 1], [([1, 1], '=', 2), ([2, 2], '=', 4), ([1, 0], '<=', 1)]),
}
fails = 0
def report(ok, msg):
    global fails
    print(('PASS ' if ok else 'FAIL ') + msg); fails += (not ok)

def pc_model(name):
    s, c, cons = MODELS[name]
    return {'sense': s, 'c': c, 'cons': [{'a': a, 'rel': r, 'b': b} for a, r, b in cons]}

def cell(x): return re.sub(r'<[^>]+>', '', x).strip()
def tname(x): return re.sub(r'\s', '', cell(x)).replace('−', '-')
def num(s): return F(s.replace('−', '-').replace(' ', ''))
def mnum(s):
    """'−2M + 30' -> (-2, 30); '15' -> (0, 15); 'M' -> (1, 0)."""
    s = s.replace('−', '-').replace(' ', '')
    m = re.fullmatch(r'([+-]?[\d/]*)M([+-][\d/]+)?', s)
    if not m: return (F(0), F(s))
    a = m.group(1); a = F(1) if a in ('', '+') else F(-1) if a == '-' else F(a)
    return (a, F(m.group(2)) if m.group(2) else F(0))

# ---------------------------------------------------------------- the site's arrays
site_src = (ROOT / 'build/src/85_scenes_m4.js').read_text()
SITE = {}
for nm in ('TRUN', 'TRUNM', 'TMIN', 'TINF', 'TINFM'):
    body = re.search(r'const ' + nm + r' = \[(.*?)\];', site_src, re.S).group(1)
    SITE[nm] = []
    for ent in re.findall(r'\{ph:.*?\}(?=,\s*\{ph:|\s*$)', body.strip(), re.S):
        d = {'B': re.search(r"B:\[([^\]]*)\]", ent).group(1).replace("'", '').split(',')}
        for k in ('w', 'z', 'm'):
            g = re.search(k + r":'([^']*)'", ent)
            if g: d[k] = PC.row(g.group(1))
        d['R'] = [PC.row(r) for r in re.findall(r"'([^']*)'", re.search(r'R:\[([^\]]*)\]', ent).group(1))]
        SITE[nm].append(d)

# ---------------------------------------------------------------- 1. tableaux on the slides
src = ''.join(p.read_text() for p in sorted(HERE.glob('part*.body.html')))
tables = re.findall(r'<table class="tb" ([^>]*)>(.*?)</table>', src, re.S)
for k, (attrs, body) in enumerate(tables):
    A = dict(re.findall(r'data-(\w+)="([^"]*)"', attrs))
    if 'model' not in A: continue
    mname, ph = A['model'], A['ph']
    rows = re.findall(r'<tr[^>]*>(.*?)</tr>', body, re.S)
    headA = re.findall(r'<th([^>]*)>(.*?)</th>', rows[0], re.S)
    heads = [cell(h) for _, h in headA]
    cols = [tname(h) for _, h in headA[1:] if cell(h) not in ('RHS', 'Ratio')]
    has_ratio = 'Ratio' in heads
    ecol = next((tname(h) for a, h in headA if 'ec' in a), None)
    nobj = 2 if ph == '1' else 1
    objs, data, basis, ratios, pv = [], [], [], [], None
    for i, r in enumerate(rows[1:]):
        tds = re.findall(r'<td([^>]*)>(.*?)</td>', r, re.S)
        vals = [cell(v) for _, v in tds[1:1 + len(cols) + 1]]
        if i < nobj: objs.append(vals); continue
        basis.append(tname(tds[0][1])); data.append([num(v) for v in vals])
        for j, (attr, _) in enumerate(tds[1:1 + len(cols)]):
            if 'pv' in attr: pv = (i - nobj, cols[j])
        if has_ratio: ratios.append(cell(tds[-1][1]))
    model = pc_model(mname)
    names, M, art = PC.standard(model)
    s = 1 if model['sense'] == 'max' else -1
    cz = [s * F(v) for v in model['c']] + [F(0)] * (len(names) - len(model['c']))
    cw = [F(-1) if a else F(0) for a in art]
    tag = f"tableau {k+1:2d} [{mname} ph {ph}] basis {basis}"
    keep = [j for j in range(len(names)) if ph != '2' or not art[j]]
    report([names[j] for j in keep] == cols, f'{tag}: columns {cols}')
    if 'drop' in A: M = [r for i, r in enumerate(M) if i != int(A['drop']) - 1]
    if A.get('raw'):   # the first tableau as written, before the basic columns are cleared
        want_rows = [[r[j] for j in keep] + [r[-1]] for r in M]
        okr = data == want_rows
        if ph == 'M':
            okz = [mnum(v) for v in objs[0]] == [(-cw[j], -cz[j]) for j in keep] + [(F(0), F(0))]; okw = True
        else:
            okz = [num(v) for v in objs[-1]] == [-cz[j] for j in keep] + [F(0)]
            okw = ph != '1' or [num(v) for v in objs[0]] == [-cw[j] for j in keep] + [F(0)]
        report(okr and okz and okw, f'{tag}: raw first tableau = equation form as written')
        continue
    B = [names.index(b) for b in basis]
    R = PC.rebuild(M, keep, B)
    if R is None: report(False, f'{tag}: basis is singular'); continue
    gz, gw = PC.price(R, B, keep, cz), PC.price(R, B, keep, cw)
    if ph == '1': got_obj = [[num(v) for v in objs[0]], [num(v) for v in objs[1]]]; want_obj = [gw, gz]
    elif ph == '2': got_obj = [[num(v) for v in objs[0]]]; want_obj = [gz]
    else: got_obj = [[mnum(v) for v in objs[0]]]; want_obj = [list(zip(gw, gz))]
    report(R == data and got_obj == want_obj, f'{tag}: every cell = B^-1 recomputation')
    if 'site' in A:
        sn, si = A['site'].split(':'); st = SITE[sn][int(si)]
        same = st['B'] == basis and st['R'] == data and st['z'] == gz and (('w' not in st) or st['w'] == gw) and (('m' not in st) or st['m'] == gw)
        report(same, f'{tag}: equals the site tableau {sn}[{si}]')
    if ecol:
        q = cols.index(ecol)
        drive = (lambda j: (gw[j], gz[j])) if ph == 'M' else (lambda j: (gw[j],)) if ph == '1' else (lambda j: (gz[j],))
        nb = [j for j in range(len(cols)) if keep[j] not in B]
        best = min(drive(j) for j in nb)
        report(drive(q) == best and best < tuple(F(0) for _ in best), f'{tag}: {ecol} enters with a most negative entry {drive(q)}')
        okr = True; mins = None
        for i in range(len(R)):
            a, b = R[i][q], R[i][-1]
            if has_ratio:
                okr &= (ratios[i].endswith('= ' + str(b / a).replace('-', '−')) if a > 0 else ratios[i] == 'no limit')
            if a > 0 and (mins is None or b / a < mins): mins = b / a
        if has_ratio: report(okr, f'{tag}: ratio column')
        ties = [i for i in range(len(R)) if R[i][q] > 0 and R[i][-1] / R[i][q] == mins]
        report(pv is not None and pv[1] == ecol and pv[0] in ties, f'{tag}: pivot {pv} on a minimum-ratio row {ties}')
print(f'{len(tables)} tableaux read from the slides')

# ---------------------------------------------------------------- 2. the site's runs, rebuilt here too
for nm, (mname, ph) in {'TRUN': ('run', None), 'TRUNM': ('run', 'M'), 'TMIN': ('min', None), 'TINF': ('inf', None), 'TINFM': ('inf', 'M')}.items():
    model = pc_model(mname); names, M, art = PC.standard(model)
    ok = True
    for t in SITE[nm]:
        keep = [j for j in range(len(names)) if not (art[j] and len(t['R'][0]) - 1 < len(names))]
        R = PC.rebuild(M, keep, [names.index(b) for b in t['B']]); ok &= R == t['R']
    report(ok, f'site {nm}: every tableau is B^-1 [A | b] of model {mname}')

# ---------------------------------------------------------------- 3. stated numbers by HiGHS
CLAIMS = [  # (label, sense, c, cons, status, x, z)
    ('running model', 'max', [15, 10], MODELS['run'][2], 'optimal', [2, 2], 50),
    ('minimization', 'min', [3, 2], MODELS['min'][2], 'optimal', [0, 4], 8),
    ('infeasible variant', 'max', [15, 10], MODELS['inf'][2], 'infeasible', None, None),
    ('combined example (min)', 'min', [15, 10], MODELS['conv'][2], 'optimal', [1, 3], 45),
    ('combined example (max)', 'max', [15, 10], MODELS['conv'][2], 'optimal', [2, 3], 60),
    ('redundant equalities', 'max', [2, 1], MODELS['red'][2], 'optimal', [1, 1], 3),
    ('running model, b1 = 1', 'max', [15, 10], [([1, 0], '<=', 1), ([0, 1], '<=', 3), ([1, 1], '=', 4)], 'optimal', [1, 3], 45),
    ('running model, b1 = 3', 'max', [15, 10], [([1, 0], '<=', 3), ([0, 1], '<=', 3), ([1, 1], '=', 4)], 'optimal', [3, 1], 55),
    ('running model, b1 = 4', 'max', [15, 10], [([1, 0], '<=', 4), ([0, 1], '<=', 3), ([1, 1], '=', 4)], 'optimal', [4, 0], 60),
    ('running model, b1 = 5', 'max', [15, 10], [([1, 0], '<=', 5), ([0, 1], '<=', 3), ([1, 1], '=', 4)], 'optimal', [4, 0], 60),
    ('running model, b1 = 0.5', 'max', [15, 10], [([1, 0], '<=', 0.5), ([0, 1], '<=', 3), ([1, 1], '=', 4)], 'infeasible', None, None),
    ('running model, capacity 5', 'max', [15, 10], [([1, 0], '<=', 2), ([0, 1], '<=', 3), ([1, 1], '=', 5)], 'optimal', [2, 3], 60),
    ('running model, x2 <= 4', 'max', [15, 10], [([1, 0], '<=', 2), ([0, 1], '<=', 4), ([1, 1], '=', 4)], 'optimal', [2, 2], 50),
    ('running model, c1 = 12', 'max', [12, 10], MODELS['run'][2], 'optimal', [2, 2], 44),
    ('running model, c1 = 9', 'max', [9, 10], MODELS['run'][2], 'optimal', [1, 3], 39),
    ('free variable example', 'max', [2, -1], [([1, 0], '<=', 3), ([1, 1], '>=', 1)], 'optimal', [3, -2], 8),
    ('negative-rhs example', 'min', [1, 1], [([-3, 2], '<=', -12)], 'optimal', [4, 0], 4),
    ('IIS example', 'max', [0, 0], [([1, 0], '<=', 2), ([1, 0], '>=', 3), ([0, 1], '<=', 5)], 'infeasible', None, None),
]
try:
    from scipy.optimize import linprog
    for lab, sense, c, cons, st, x, z in CLAIMS:
        sg = -1 if sense == 'max' else 1
        Aub, bub, Aeq, beq = [], [], [], []
        for a, rel, b in cons:
            if rel == '<=': Aub.append(a); bub.append(b)
            elif rel == '>=': Aub.append([-v for v in a]); bub.append(-b)
            else: Aeq.append(a); beq.append(b)
        bounds = [(0, None), (None, None)] if lab == 'free variable example' else [(0, None)] * len(c)
        r = linprog([sg * v for v in c], A_ub=Aub or None, b_ub=bub or None, A_eq=Aeq or None, b_eq=beq or None, bounds=bounds, method='highs')
        if st == 'infeasible': report(r.status == 2, f'HiGHS: {lab} is infeasible'); continue
        okz = r.status == 0 and abs(sg * r.fun - z) < 1e-9
        okx = x is None or all(abs(a - e) < 1e-9 for a, e in zip(r.x, x))
        report(okz and okx, f'HiGHS: {lab}: z* = {sg * r.fun:g} (slide {z}), x = {[round(v, 6) for v in r.x]}')
    # shadow prices of the running model: 5, 0, 10 (duals of the three rows)
    r = linprog([-15, -10], A_ub=[[1, 0], [0, 1]], b_ub=[2, 3], A_eq=[[1, 1]], b_eq=[4], bounds=[(0, None)] * 2, method='highs')
    y = [-v for v in r.ineqlin.marginals] + [-v for v in r.eqlin.marginals]
    report(all(abs(a - b) < 1e-9 for a, b in zip(y, [5, 0, 10])), f'HiGHS duals of the running model {y} (slide 5, 0, 10)')
    # numeric M in the combined example: M = 5 -> (0,0) cost 35; M = 12 -> (0,3), a2 = 1, cost 42; M = 20 -> (1,3), cost 45
    for Mv, x, a, cost in ((5, [0, 0], [3, 4], 35), (12, [0, 3], [0, 1], 42), (20, [1, 3], [0, 0], 45)):
        r = linprog([15, 10, 0, Mv, Mv], A_ub=[[1, 0, 0, 0, 0]], b_ub=[2], A_eq=[[0, 1, 0, 1, 0], [1, 1, -1, 0, 1]], b_eq=[3, 4], bounds=[(0, None)] * 5, method='highs')
        ok = abs(r.fun - cost) < 1e-9 and all(abs(u - v) < 1e-9 for u, v in zip(list(r.x[:2]) + list(r.x[3:]), x + a))
        report(ok, f'HiGHS: numeric M = {Mv}: point {list(r.x[:2])}, artificials {list(r.x[3:])}, cost {r.fun:g} (slide {x}, {a}, {cost})')
    # phase I of the IIS example: min a1 with x1 <= 2, x1 - s + a1 = 3 gives W* = 1 at x1 = 2
    r = linprog([0, 0, 1], A_ub=[[1, 0, 0]], b_ub=[2], A_eq=[[1, -1, 1]], b_eq=[3], bounds=[(0, None)] * 3, method='highs')
    report(abs(r.fun - 1) < 1e-9 and abs(r.x[0] - 2) < 1e-9, f'HiGHS: IIS example Phase I W* = {r.fun:g} at x1 = {r.x[0]:g} (slide 1 at 2)')
except ImportError:
    print('SKIP HiGHS checks: scipy not importable with this Python')
print('FAILED:', fails) if fails else print('ALL PASSED')
sys.exit(1 if fails else 0)
