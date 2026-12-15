"""Audit of the Ch. 3 deck numbers. Run from this folder after build_ch3.py:  python3 check_ch3.py
1. Every tableau printed on a slide (table.tb in part*.body.html) is read back from the HTML and recomputed
   from its model and the basis in its first column, by solving B y = column with exact fractions
   (no pivoting history is used). Every cell, the ratio column and the marked pivot are compared.
2. Every optimum stated on the slides is re-solved with HiGHS (scipy.optimize.linprog) when scipy is
   importable; check_ch3.js does the same with the course solver build/src/41_lp.js.
Prints one PASS/FAIL line per item and exits non-zero on any failure."""
import re, sys, html as H
from fractions import Fraction as F
from pathlib import Path
from math import comb

HERE = Path(__file__).parent
MODELS = {   # max c.x, A x <= b, x >= 0
    'mix':   ([15, 10], [[1, 0], [0, 1], [1, 1]], [2, 3, 4]),
    'tie':   ([10, 10], [[1, 0], [0, 1], [1, 1]], [2, 3, 4]),
    'deg':   ([15, 10], [[1, 0], [0, 1], [3, 1]], [2, 3, 6]),
    'new':   ([3, 2], [[1, 1], [1, 3], [1, 0]], [4, 9, 3]),
    'three': ([20, 30, 40], [[1, 2, 3], [1, 1, 2], [2, 1, 1]], [240, 160, 200]),
    'unb':   ([1, 1], [[-1, 1], [1, -2]], [1, 2]),
    'unb2':  ([1, 2], [[1, -1], [1, 0]], [2, 4]),
}
fails = 0
def report(ok, msg):
    global fails
    print(('PASS ' if ok else 'FAIL ') + msg); fails += (not ok)

def solve(M, v):
    """Solve M y = v exactly by Gauss-Jordan elimination with row swaps."""
    n = len(M); A = [list(map(F, M[i])) + [F(v[i])] for i in range(n)]
    for c in range(n):
        p = next(r for r in range(c, n) if A[r][c] != 0); A[c], A[p] = A[p], A[c]
        A[c] = [x / A[c][c] for x in A[c]]
        for r in range(n):
            if r != c and A[r][c] != 0: A[r] = [a - A[r][c] * b for a, b in zip(A[r], A[c])]
    return [A[i][n] for i in range(n)]

def expected(model, cols, basis):
    """Row 0 and constraint rows of the tableau of `model` for `basis`, from B^{-1}."""
    c, A, b = model; m, n = len(A), len(c)
    full = [list(map(F, A[i])) + [F(int(i == k)) for k in range(m)] for i in range(m)]   # [A | I]
    cost = list(map(F, c)) + [F(0)] * m
    names = [f'x_{j+1}' for j in range(n)] + [f's_{i+1}' for i in range(m)]
    assert names == cols, (names, cols)
    bi = [names.index(v) for v in basis]
    B = [[full[i][j] for j in bi] for i in range(m)]
    colvals = [solve(B, [full[i][j] for i in range(m)]) for j in range(n + m)]             # B^{-1} a_j
    rhs = solve(B, b)
    cb = [cost[j] for j in bi]
    red = [sum(cb[i] * colvals[j][i] for i in range(m)) - cost[j] for j in range(n + m)]   # reduced costs
    z = sum(cb[i] * rhs[i] for i in range(m))
    rows = [red + [z]] + [[colvals[j][i] for j in range(n + m)] + [rhs[i]] for i in range(m)]
    return rows

def num(s):
    s = s.strip().replace('−', '-').replace(' ', '')
    return F(s)

def tex2name(s):
    """'𝑥₁' as printed by KaTeX source: the .m span text, e.g. x_1."""
    return re.sub(r'\s', '', s)

# ---------------------------------------------------------------- 1. tableaux
parts = sorted(HERE.glob('part*.body.html'))
src = ''.join(p.read_text() for p in parts)
tables = re.findall(r'<table class="tb" data-model="(\w+)"[^>]*>(.*?)</table>', src, re.S)
for k, (mname, body) in enumerate(tables):
    rows = re.findall(r'<tr[^>]*>(.*?)</tr>', body, re.S)
    headA = re.findall(r'<th([^>]*)>(.*?)</th>', rows[0], re.S)
    head = [h for _, h in headA]
    cell = lambda x: re.sub(r'<[^>]+>', '', x)
    cols = [tex2name(cell(h)) for h in head[1:] if cell(h) not in ('RHS', 'Ratio')]
    has_ratio = 'Ratio' in [cell(h) for h in head]
    ecol = next((tex2name(cell(h)) for a, h in headA if 'ec' in a), None)
    data, basis, ratios, pv = [], [], [], None
    for i, r in enumerate(rows[1:]):
        tds = re.findall(r'<td([^>]*)>(.*?)</td>', r, re.S)
        name = tex2name(cell(tds[0][1]))
        if i: basis.append(name)
        vals = tds[1:1 + len(cols) + 1]
        data.append([num(cell(v)) for _, v in vals])
        for j, (attr, _) in enumerate(vals[:-1]):
            if 'pv' in attr: pv = (i, cols[j])
        if has_ratio: ratios.append(cell(tds[-1][1]).strip())
    exp = expected(MODELS[mname], cols, basis)
    same = all(a == b for ra, rb in zip(data, exp) for a, b in zip(ra, rb)) and len(data) == len(exp)
    report(same, f'tableau {k+1:2d} [{mname}] basis {basis}: every cell matches B^-1 recomputation')
    if has_ratio and ecol:
        q = cols.index(ecol); okr = True; best = None
        for i in range(1, len(exp)):
            a, b = exp[i][q], exp[i][-1]; txt = ratios[i]
            if a > 0:
                v = b / a; okr &= txt.endswith('= ' + str(v).replace('-', '−'))
                if best is None or v < best[0]: best = (v, i)
            else: okr &= txt == 'no limit'
        report(okr, f'tableau {k+1:2d} ratio column for entering {ecol}')
        if best is None:
            report(pv is None, f'tableau {k+1:2d} no pivot marked: column {ecol} has no positive entry (unbounded)')
        else:
            ties = [i for i in range(1, len(exp)) if exp[i][q] > 0 and exp[i][-1] / exp[i][q] == best[0]]
            report(pv is not None and pv[1] == ecol and pv[0] in ties, f'tableau {k+1:2d} pivot at a minimum-ratio row {pv}, ties {ties}')
        alt = exp[0][q] == 0 and all(v >= 0 for v in exp[0][:-1])     # optimal tableau: a zero entry gives another optimum
        report(exp[0][q] < 0 or alt, f'tableau {k+1:2d} entering column {ecol}: row-0 entry {exp[0][q]}' + (' (zero at an optimal tableau: another optimum)' if alt else ''))
print(f'{len(tables)} tableaux read from the slides')

# ---------------------------------------------------------------- 2. stated optima and other numbers
CLAIMS = [  # (label, c, A, b, expected status, x*, z*)
    ('traffic mix', [15, 10], [[1, 0], [0, 1], [1, 1]], [2, 3, 4], 'optimal', [2, 2], 50),
    ('z = 10x1 + 15x2', [10, 15], [[1, 0], [0, 1], [1, 1]], [2, 3, 4], 'optimal', [1, 3], 55),
    ('capacity 5', [15, 10], [[1, 0], [0, 1], [1, 1]], [2, 3, 5], 'optimal', [2, 3], 60),
    ('video demand 3', [15, 10], [[1, 0], [0, 1], [1, 1]], [3, 3, 4], 'optimal', [3, 1], 55),
    ('complete run', [3, 2], [[1, 1], [1, 3], [1, 0]], [4, 9, 3], 'optimal', [3, 1], 11),
    ('three variables', [20, 30, 40], [[1, 2, 3], [1, 1, 2], [2, 1, 1]], [240, 160, 200], 'optimal', [F(160, 3), F(280, 3), 0], F(11600, 3)),
    ('three variables, b1 = 241', [20, 30, 40], [[1, 2, 3], [1, 1, 2], [2, 1, 1]], [241, 160, 200], 'optimal', [53, 94, 0], 3880),
    ('tie 10x1 + 10x2', [10, 10], [[1, 0], [0, 1], [1, 1]], [2, 3, 4], 'optimal', None, 40),
    ('degenerate', [15, 10], [[1, 0], [0, 1], [3, 1]], [2, 3, 6], 'optimal', [1, 3], 45),
    ('unbounded', [1, 1], [[-1, 1], [1, -2]], [1, 2], 'unbounded', None, None),
    ('unbounded extra', [1, 2], [[1, -1], [1, 0]], [2, 4], 'unbounded', None, None),
]
try:
    from scipy.optimize import linprog
    for lab, c, A, b, st, x, z in CLAIMS:
        r = linprog([-v for v in c], A_ub=A, b_ub=b, bounds=[(0, None)] * len(c), method='highs')
        if st == 'unbounded': report(r.status == 3, f'HiGHS: {lab} is unbounded'); continue
        okz = r.status == 0 and abs(-r.fun - float(z)) < 1e-9
        okx = x is None or all(abs(a - float(e)) < 1e-9 for a, e in zip(r.x, x))
        report(okz and okx, f'HiGHS: {lab}: z* = {-r.fun:.6f} (slide {z}), x = {[round(v, 6) for v in r.x]}')
except ImportError:
    print('SKIP HiGHS checks: scipy not importable with this Python')

# corner lists and counts
V3 = {'V1': (60, 60, 20), 'V2': (0, 0, 80), 'V3': (F(160, 3), F(280, 3), 0), 'V4': (0, 120, 0), 'V5': (80, 0, 40), 'V6': (100, 0, 0), 'V7': (0, 0, 0)}
import itertools
c3, A3, b3 = MODELS['three']
planes = [(A3[i], b3[i]) for i in range(3)] + [([int(j == k) for j in range(3)], 0) for k in range(3)]
found = set()
for trio in itertools.combinations(planes, 3):
    M = [list(t[0]) for t in trio]; v = [t[1] for t in trio]
    try: p = solve(M, v)
    except StopIteration: continue
    if all(x >= 0 for x in p) and all(sum(F(a) * x for a, x in zip(A3[i], p)) <= b3[i] for i in range(3)): found.add(tuple(p))
report(found == {tuple(map(F, v)) for v in V3.values()}, f'three variables: the seven corners V1..V7 ({len(found)} found by enumeration)')
# count the feasible trios (= feasible bases): the slide says 10 of 20, giving 7 corners
nfeas = 0
for trio in itertools.combinations(planes, 3):
    M = [list(t[0]) for t in trio]; v = [t[1] for t in trio]
    try: p = solve(M, v)
    except StopIteration: continue
    if all(x >= 0 for x in p) and all(sum(F(a) * x for a, x in zip(A3[i], p)) <= b3[i] for i in range(3)): nfeas += 1
report(nfeas == 10, f'three variables: {nfeas} of the 20 bases are feasible (slide: 10)')
# traffic mix: 8 of the 10 line pairs cross
L2 = [([1, 0], 0), ([0, 1], 0), ([1, 0], 2), ([0, 1], 3), ([1, 1], 4)]
ncross = sum(1 for a, b in itertools.combinations(L2, 2) if a[0][0] * b[0][1] - a[0][1] * b[0][0] != 0)
report(ncross == 8, f'traffic mix: {ncross} of the 10 line pairs cross (slide: 8)')
zs = {k: sum(F(a) * x for a, x in zip(c3, v)) for k, v in V3.items()}
report([zs[k] for k in ('V7', 'V6', 'V2', 'V5', 'V4', 'V1', 'V3')] == [0, 2000, 3200, 3200, 3600, 3800, F(11600, 3)], 'three variables: z at each corner as listed')
report(comb(5, 2) == 10 and comb(30, 10) == 30045015 and comb(6, 3) == 20, 'counts C(5,2) = 10, C(30,10) = 30045015, C(6,3) = 20')
mixc = {(0, 0): 0, (2, 0): 30, (2, 2): 50, (1, 3): 45, (0, 3): 30}
report(all(15 * x + 10 * y == z for (x, y), z in mixc.items()), 'traffic-mix corner values 0, 30, 50, 45, 30')
report(all(10 * x + 15 * y == z for (x, y), z in {(0, 0): 0, (2, 0): 20, (2, 2): 50, (1, 3): 55, (0, 3): 45}.items()), 'z = 10x1 + 15x2 corner values')
print('FAILED:', fails) if fails else print('ALL PASSED')
sys.exit(1 if fails else 0)
