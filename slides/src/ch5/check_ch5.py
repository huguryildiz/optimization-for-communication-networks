"""Audit of the Ch. 5 deck numbers. Run from this folder:  python check_ch5.py  (needs scipy for the HiGHS part)
Every tree in data.py is rebuilt here by its own implementation of the rule the slides teach (best-first
assignment bound, Balas proposals and tests, Dakin with exact two-variable LPs), every optimum is checked by
full enumeration and by HiGHS (scipy milp), and every modelling device by cases. Then the key numbers are
looked up in the built slide parts. Prints one PASS/FAIL line per item and exits non-zero on any failure."""
import itertools, sys, re
from fractions import Fraction as F
from math import factorial, floor, ceil
from pathlib import Path
import data as D

HERE = Path(__file__).parent
bad = 0
def ok(cond, label, extra=''):
    global bad
    print(('PASS ' if cond else 'FAIL ') + label + (f'   [{extra}]' if extra else ''))
    if not cond: bad += 1

# ------------------------------------------------------------ exact LP in two variables
def lp2(c, rows, sense='max'):
    """Optimum of c.x over {rows: a.x <= b} and x >= 0 by enumerating the vertices (exact). None if empty."""
    R = [(list(map(F, a)), F(b)) for a, b in rows] + [([F(-1), F(0)], F(0)), ([F(0), F(-1)], F(0))]
    best = None
    for (a1, b1), (a2, b2) in itertools.combinations(R, 2):
        det = a1[0] * a2[1] - a1[1] * a2[0]
        if det == 0: continue
        x = ((b1 * a2[1] - b2 * a1[1]) / det, (a1[0] * b2 - a2[0] * b1) / det)
        if all(a[0] * x[0] + a[1] * x[1] <= b for a, b in R):
            z = c[0] * x[0] + c[1] * x[1]
            if best is None or (z > best[1] if sense == 'max' else z < best[1]): best = (x, z)
    return best

def int2(c, rows, box=30):
    pts = [(i, j) for i in range(box) for j in range(box) if all(a[0] * i + a[1] * j <= b for a, b in rows)]
    z = max(c[0] * i + c[1] * j for i, j in pts)
    return [p for p in pts if c[0] * p[0] + c[1] * p[1] == z], z

def rows_of(m): return list(zip(m['A'], m['b']))

# ------------------------------------------------------------ 1. rounding
for name, m, lp, it in (('rounding', D.RND, D.RND_LP, D.RND_INT), ('rounding extra', D.RN2, D.RN2_LP, D.RN2_INT)):
    x, z = lp2(m['c'], rows_of(m))
    ok(x == lp[0] and z == lp[1], f'{name}: LP optimum {lp[0]}, z = {lp[1]}', f'{x}, {z}')
    pts, zi = int2(m['c'], rows_of(m))
    ok(pts == [it[0]] and zi == it[1], f'{name}: unique integer optimum {it[0]}, z = {it[1]}', f'{pts}, {zi}')
    up = (ceil(x[0]), ceil(x[1])); dn = (floor(x[0]), floor(x[1]))
    feas = lambda p: all(a[0] * p[0] + a[1] * p[1] <= b for a, b in rows_of(m))
    ok(not feas(up) and feas(dn), f'{name}: round up {up} infeasible, round down {dn} feasible, z = {m["c"][0]*dn[0]+m["c"][1]*dn[1]}')
ok(2**20 == 1048576 and 2**100 > 10**30 and round(2**100 / 1e30, 2) == 1.27, 'explosion: 2^20 = 1 048 576, 2^100 = 1.27e30')
ok(factorial(4) == 24 and factorial(10) == 3628800 and 2**40 / 1e6 / 86400 > 12.7 and 2**40 / 1e6 / 86400 < 12.8,
   'explosion: 4! = 24, 10! = 3 628 800, 2^40 at 10^6/s = 12.7 days')
ok(1 + 3 + 6 + 12 == 22, 'enumeration tree x1 in {1,2,3}, x2,x3 in {0,1}: 1 + 3 + 6 + 12 = 22 nodes, 12 leaves')

# ------------------------------------------------------------ 2. small B&B items
ok(-10 - 5 + 6 + 4 == -5 and -10 + 0 + 6 + 4 == 0, 'pruning test: (1,1,?,?) reaches -5 < 0; (1,0,?,?) reaches 0')
ok(0 - 4 + 2 + 0 == -2 and 3 + 0 + 2 == 5, 'extra pruning test 3x1-4x2+2x3-x4 >= 4: (0,1,?,?) reaches -2, (1,0,?,?) reaches 5')
bd = {0: 10, 1: 14, 2: 12, 3: 16, 4: 15, 5: 13, 6: 18}
kids = {0: [1, 2], 1: [3, 4], 2: [5, 6]}
def bestfirst():
    out, opn = [], [0]
    while opn:
        k = min(opn, key=lambda i: (bd[i], i)); opn.remove(k); out.append(k); opn += kids.get(k, [])
    return out
ok(bestfirst() == [0, 2, 5, 1, 4, 3, 6], 'node selection extra: best-first order 0,2,5,1,4,3,6', bestfirst())
ok(F(50 - 48, 50) == F(4, 100) and F(20 - 19, 20) == F(5, 100), 'gaps: (50-48)/50 = 4 %, (20-19)/20 = 5 %')

# ------------------------------------------------------------ 3. assignment, best-first
def assign_bb(C, inc0=None):
    n = len(C); names = 'ABCD'[:n]; nodes = []; inc = [inc0]
    def relax(fix):
        used = set(fix); ch = list(fix)
        for t in range(len(fix), n):
            p = min((p for p in range(n) if names[p] not in used), key=lambda p: (C[p][t], p)); ch.append(names[p])
        return ''.join(ch), sum(C[names.index(r)][t] for t, r in enumerate(ch))
    def make(fix, par):
        rel, b = relax(fix); full = len(set(rel)) == n
        nd = dict(id=len(nodes), p=par, fix=fix, rel=rel, bd=b, st='open'); nodes.append(nd)
        if full:
            if inc[0] is None or b < inc[0]: nd['st'] = 'feasible'; inc[0] = b
            else: nd['st'] = 'bound'
        elif inc[0] is not None and b >= inc[0]: nd['st'] = 'bound'
        return nd
    make('', None)
    while True:
        opn = [x for x in nodes if x['st'] == 'open']
        for x in opn:
            if inc[0] is not None and x['bd'] >= inc[0]: x['st'] = 'bound'
        opn = [x for x in nodes if x['st'] == 'open']
        if not opn: break
        x = min(opn, key=lambda x: (x['bd'], x['id'])); x['st'] = 'bud'
        for r in names:
            if r not in x['fix']: make(x['fix'] + r, x['id'])
    return nodes, inc[0]
nodes, inc = assign_bb(D.ASG)
got = [(x['id'], x['p'], x['fix'], x['rel'], x['bd'], x['st']) for x in nodes]
ok(got == D.ASGT, 'assignment tree: 13 nodes, creation order, relaxed choices, bounds and endings match the site')
perm = sorted((sum(D.ASG['ABCD'.index(r)][t] for t, r in enumerate(p)), ''.join(p)) for p in itertools.permutations('ABCD'))
ok(perm[0] == (11, 'DBAC') and perm[1][0] == 12, 'assignment: all 24 listed, minimum DBAC = 11, next best 12', perm[:3])
# root children bounds and sums
for rel, s in (('DCDC', '2+1+2+2'), ('ACDC', '9+1+2+2'), ('BCDC', '4+1+2+2'), ('CBDA', '3+3+2+5'), ('DCCC', '2+1+3+2'),
               ('DACC', '2+5+3+2'), ('DBCC', '2+3+3+2'), ('DCAA', '2+1+4+5'), ('BADC', '4+5+2+2'), ('BCDA', '4+1+2+5'),
               ('BDCC', '4+4+3+2'), ('DBAC', '2+3+4+2'), ('DBCA', '2+3+3+5')):
    ok('+'.join(str(D.ASG['ABCD'.index(r)][t]) for t, r in enumerate(rel)) == s, f'assignment sum {rel} = {s} = {eval(s)}')
# gap at the moment BC is found: open DB with 10, incumbent 12
ok(round(100 * F(12 - 10, 12), 1) == F(167, 10) or abs(float(100 * F(2, 12)) - 16.7) < 0.05, 'assignment gap after BCDA: (12-10)/12 = 16.7 %')
ok(abs(float(F(12 - 11, 12)) * 100 - 8.3) < 0.05, 'assignment: stopping at 12 loses (12-11)/12 = 8.3 % <= 16.7 %')
# heuristic start incumbent 11
def greedy(C):
    used, ch = set(), ''
    for t in range(len(C)):
        p = min((p for p in range(len(C)) if p not in used), key=lambda p: (C[p][t], p)); used.add(p); ch += 'ABCD'[p]
    return ch, sum(C['ABCD'.index(r)][t] for t, r in enumerate(ch))
ok(greedy(D.ASG) == ('DCAB', 13), 'greedy heuristic: channel by channel, cheapest free radio: DCAB = 2+1+4+6 = 13', greedy(D.ASG))
n3, i3 = assign_bb(D.AS3)
0 and print('     3x3 tree:', [(x['id'], x['p'], x['fix'], x['rel'], x['bd'], x['st']) for x in n3])
p3 = sorted((sum(D.AS3['ABC'.index(r)][t] for t, r in enumerate(p)), ''.join(p)) for p in itertools.permutations('ABC'))
ok(i3 == 14 and p3[0] == (14, 'CAB') and p3[1][0] == 15, 'extra 3x3 assignment: B&B and listing give CAB = 14, next 15', p3)
AS3T = D.AS3T
ok([(x['id'], x['p'], x['fix'], x['rel'], x['bd'], x['st']) for x in n3] == AS3T, 'extra 3x3 tree matches the slide table')

# ------------------------------------------------------------ 4. Balas
def balas(c, A, b):
    n = len(c); nodes = []; inc = [None, None]
    def prop(fix):
        x = list(fix) + [0] * (n - len(fix))
        if fix and fix[-1] == 0 and len(fix) < n: x[len(fix)] = 1
        return x
    cost = lambda x: sum(c[j] * x[j] for j in range(n))
    lhs = lambda i, x: sum(A[i][j] * x[j] for j in range(n))
    reach = lambda i, fix: sum(A[i][j] * fix[j] for j in range(len(fix))) + sum(max(A[i][j], 0) for j in range(len(fix), n))
    def mk(fix, p):
        x = prop(fix)
        nodes.append(dict(id=len(nodes), p=p, fix=''.join(map(str, fix)), prop=''.join(map(str, x)), bd=cost(x),
                          br=[i + 1 for i in range(len(A)) if lhs(i, x) < b[i]], st=None, imp=None))
        return nodes[-1]
    def visit(nd):
        fix = [int(ch) for ch in nd['fix']]
        if inc[0] is not None and nd['bd'] >= inc[0]: nd['st'] = 'bound'; return
        if not nd['br']: nd['st'] = 'feasible'; inc[0], inc[1] = nd['bd'], nd['prop']; return
        imp = [i + 1 for i in range(len(A)) if reach(i, fix) < b[i]]
        if imp: nd['st'] = 'impossible'; nd['imp'] = imp[0]; return
        nd['st'] = 'bud'
        kids = sorted([fix + [1], fix + [0]], key=lambda k: (cost(prop(k)), 0 if k[-1] == 1 else 1))
        for m in [mk(k, nd['id']) for k in kids]: visit(m)
    visit(mk([], None))
    return nodes, inc
def brute(c, A, b):
    n = len(c)
    pts = sorted((sum(c[j] * x[j] for j in range(n)), x) for x in itertools.product([0, 1], repeat=n)
                 if all(sum(A[i][j] * x[j] for j in range(n)) >= b[i] for i in range(len(A))))
    return pts
for name, m, T, opt in (('Balas', D.BAL, D.BALT, D.BAL_OPT), ('Balas extra (4 variables)', D.BL4, D.BL4T, D.BL4_OPT)):
    ns, inc = balas(m['c'], m['A'], m['b'])
    got = [(x['id'], x['p'], x['fix'], x['prop'], x['bd'], x['br'], x['st'], x['imp']) for x in ns]
    ok(got == T, f'{name}: tree of {len(T)} nodes matches (proposals, bounds, broken rows, endings)')
    bf = brute(m['c'], m['A'], m['b'])
    ok(bf[0][1] == opt[0] and bf[0][0] == opt[1] and bf[1][0] > bf[0][0], f'{name}: listing all {2**len(m["c"])} gives unique {opt}', bf[:2])
    ok(inc[0] == opt[1], f'{name}: Balas ends at z = {opt[1]}')
# conversion extra
c, A, rel, b = D.CNV['c'], D.CNV['A'], D.CNV['rel'], D.CNV['b']
same = True
for x in itertools.product([0, 1], repeat=3):
    f0 = all((sum(A[i][j] * x[j] for j in range(3)) <= b[i]) if rel[i] == '<=' else (sum(A[i][j] * x[j] for j in range(3)) >= b[i]) for i in range(2))
    u = (1 - x[1], x[2], 1 - x[0])
    f1 = all(sum(D.CNV_B['A'][i][j] * u[j] for j in range(3)) >= D.CNV_B['b'][i] for i in range(2))
    z0 = sum(c[j] * x[j] for j in range(3)); w = sum(D.CNV_B['c'][j] * u[j] for j in range(3)) + D.CNV_B['const']
    same &= (f0 == f1) and (z0 == -w)
ok(same, 'conversion extra: all 8 points keep feasibility, and z = -(u1 + 3u2 + 4u3 - 5)')
ns, inc = balas(D.CNV_B['c'], D.CNV_B['A'], D.CNV_B['b'])
ok([(x['fix'], x['bd'], x['st']) for x in ns] == [('', 0, 'bud'), ('1', 1, 'feasible'), ('0', 3, 'bound')] and inc[1] == '100',
   'conversion extra: Balas gives u = (1,0,0), cost 1, so x = (1,0,0), z = 5 - 1 = 4', [(x['fix'], x['bd'], x['st']) for x in ns])
bfo = max((sum(c[j] * x[j] for j in range(3)), x) for x in itertools.product([0, 1], repeat=3)
          if 2 * x[0] + x[1] + 3 * x[2] <= 3 and x[0] - x[1] + 2 * x[2] >= 1)
ok(bfo == (4, (1, 0, 0)), 'conversion extra: listing the original gives (1,0,0), z = 4', bfo)

# ------------------------------------------------------------ 5. Dakin
def dakin(m, order='bfs'):
    """Dakin with exact LPs; nodes numbered on creation; returns {number: (parent, bound, z, x, ending)} and solve order."""
    rows0 = rows_of(m); out = {}; seq = [1]; inc = [None]
    queue = [(1, None, None, [])]
    solved = []
    while queue:
        num, par, br, extra = queue.pop(0) if order == 'bfs' else queue.pop()
        solved.append(num)
        rows = rows0 + extra
        r = lp2(m['c'], rows)
        if r is None: out[num] = (par, br, None, None, 'infeasible'); continue
        x, z = r
        if inc[0] is not None and z <= inc[0]: out[num] = (par, br, z, x, 'bound'); continue
        fr = [j for j in range(2) if x[j].denominator != 1]
        if not fr: out[num] = (par, br, z, x, 'integral'); inc[0] = z; continue
        j = fr[0]; out[num] = (par, br, z, x, f'branch x{j+1}')
        lo = (j, '<=', floor(x[j])); hi = (j, '>=', ceil(x[j]))
        a = [0, 0]; a[j] = 1; b_ = [0, 0]; b_[j] = -1
        kids = [(seq[0] + 1, num, lo, extra + [(a, floor(x[j]))]), (seq[0] + 2, num, hi, extra + [(b_, -ceil(x[j]))])]
        seq[0] += 2
        queue += kids if order == 'bfs' else kids[::-1]
    return out, solved, inc[0]
want = {n: (p, br, z, x, e) for n, p, br, z, x, e in D.DAKT}
got, solved, inc = dakin(D.DAK, 'bfs')
ok(got == want and solved == list(range(1, 8)) and inc == 40, 'Dakin breadth-first: 7 nodes, every LP optimum, z and ending match', solved)
gd, sd, incd = dakin(D.DAK, 'dfs')
ok(sd == D.DFS_ORDER and incd == 40 and all(gd[k][:4] == want[k][:4] for k in want), 'Dakin depth-first: order 1,2,3,4,6,7,5, same LPs, z* = 40', sd)
pts, zi = int2(D.DAK['c'], rows_of(D.DAK))
ok(pts == [(5, 0)] and zi == 40 and len([1 for i in range(7) for j in range(10) if i + j <= 6 and 9 * i + 5 * j <= 45]) == 25,
   'Dakin: 25 integer plans, unique best (5,0), z = 40')
ok(float(F(365, 9)) - 40.5555 > 0.00005 and round(float(F(365, 9)), 3) == 40.556, 'Dakin node 4: z = 365/9 = 40.556')
want = {n: (p, br, z, x, e) for n, p, br, z, x, e in D.RDT}
got, solved, inc = dakin(D.RND, 'bfs')
ok(got == want and inc == 10, 'Dakin extra on the rounding model: 3 nodes, (2,1) z = 7, then (0,2) z = 10', got)
# node LP corner lists used on the slides
for extra, x, z in (([([1, 0], 3)], (3, 3), 39), ([([-1, 0], -4)], (4, F(9, 5)), 41), ([([-1, 0], -4), ([0, 1], 1)], (F(40, 9), 1), F(365, 9)),
                    ([([-1, 0], -4), ([0, 1], 1), ([1, 0], 4)], (4, 1), 37), ([([-1, 0], -4), ([0, 1], 1), ([-1, 0], -5)], (5, 0), 40)):
    r = lp2(D.DAK['c'], rows_of(D.DAK) + extra)
    ok(r[0] == tuple(map(F, x)) and r[1] == z, f'Dakin node LP {extra}: {x}, z = {z}')
ok(lp2(D.DAK['c'], rows_of(D.DAK) + [([-1, 0], -4), ([0, -1], -2)]) is None, 'Dakin node 5: x1 >= 4 and x2 >= 2 leave no point (9*4 + 5*2 = 46 > 45)')

# ------------------------------------------------------------ 6. modelling devices
ok(max(x1 + x2 for x1 in (0, 6) for x2 in (0, 4)) - 4 == 6 and 6 + F(3, 2) * 4 - 6 == 6, 'either-or: M = 6 over the box 0<=x1<=6, 0<=x2<=4')
def eo2():
    best = []
    for y in (0, 1):
        r = lp2(D.EO2['c'], [([1, 0], 1 + 3 * y), ([0, 1], 1 + 3 * (1 - y)), ([1, 0], 4), ([0, 1], 4)])
        best.append(r)
    return best
r0, r1 = eo2()
ok(r0[0] == (1, 4) and r0[1] == 14 and r1[0] == (4, 1) and r1[1] == 11, 'either-or extra: y=0 gives (1,4), z = 14; y=1 gives (4,1), z = 11')
ok(4 - 1 == 3, 'either-or extra: M = 4 - 1 = 3 for both rows')
cases = []
for drop in range(3):
    rows = [D.KN['rows'][i] for i in range(3) if i != drop] + [([1, 0], 5), ([0, 1], 5)]
    cases.append(lp2([1, 1], rows))
ok([c[1] for c in cases] == [4, 4, 5] and cases[2][0] == (3, 2), 'k-of-N extra: dropping row 1, 2, 3 gives 4, 4, 5; best (3,2)', cases)
ok([5 - 3, 5 - 2, 10 - 4] == D.KN['M'], 'k-of-N extra: M = 2, 3, 6 over the box 0..5')
ok(min(v for v in D.DISC['vals'] if 3 * F(v) >= F(5, 2)) == 1, 'discrete extra: 3p >= 2.5 with p in {0.5,1,2} gives p = 1 W')
for y, val in (((1, 0), 47), ((0, 1), 50), ((1, 1), 70)):
    opts = [20 * y[0] + 32 * y[1] + 3 * x1 + 2 * (9 - x1) for x1 in range(0, 10) if x1 <= 10 * y[0] and 9 - x1 <= 10 * y[1]]
    ok(min(opts) == val, f'fixed charge: y = {y} costs {val}', min(opts))
ok(F(20, 10) + 3 == 5 and F(32, 10) + 2 == F(26, 5) and 5 * 9 == 45 and F(9, 10) * 20 == 18, 'fixed charge relaxation: 5 vs 5.2 a unit, z = 45, y1 = 0.9')
ok(all(set(d for d in (0, 1) if d <= a and d <= b and d >= a + b - 1) == {a & b} for a in (0, 1) for b in (0, 1)), 'AND: three rows force d = d1 d2')
ok(all(set(d for d in (0, 1) if d >= a and d >= b and d <= a + b and d <= 1) == {a | b} for a in (0, 1) for b in (0, 1)), 'OR: four rows force d = max(d1, d2)')
ok(all(set(d for d in (0, 1) if all(d <= v for v in t) and d >= sum(t) - 2) == {min(t)} for t in itertools.product((0, 1), repeat=3)), 'AND of 3: d >= sum - (n-1)')
ok(all(set(d for d in (0, 1) if all(d >= v for v in t) and d <= sum(t)) == {max(t)} for t in itertools.product((0, 1), repeat=3)), 'OR of 3: d <= sum')
# d = d1 AND (d2 OR d3) with e = d2 OR d3
ok(all(set(d for d in (0, 1) for e in (0, 1) if e >= t[1] and e >= t[2] and e <= t[1] + t[2] and d <= t[0] and d <= e and d >= t[0] + e - 1)
           == {t[0] & (t[1] | t[2])} for t in itertools.product((0, 1), repeat=3)), 'combined extra: d = d1 AND (d2 OR d3)')

# ------------------------------------------------------------ 7. HiGHS cross-check
try:
    import numpy as np
    from scipy.optimize import milp, LinearConstraint, Bounds, linprog
    def hmilp(c, A, lo, hi, integ, sense=1, lb=0, ub=np.inf):
        r = milp(np.array(c, float) * sense, constraints=LinearConstraint(np.array(A, float), lo, hi), integrality=integ, bounds=Bounds(lb, ub))
        return r.x, r.fun * sense
    x, z = hmilp(D.RND['c'], D.RND['A'], -np.inf, D.RND['b'], [1, 1], -1); ok(abs(z - 10) < 1e-9, 'HiGHS: rounding integer optimum 10')
    x, z = hmilp(D.RN2['c'], D.RN2['A'], -np.inf, D.RN2['b'], [1, 1], -1); ok(abs(z - 20) < 1e-9, 'HiGHS: rounding extra integer optimum 20')
    x, z = hmilp(D.DAK['c'], D.DAK['A'], -np.inf, D.DAK['b'], [1, 1], -1); ok(abs(z - 40) < 1e-9 and np.allclose(x, [5, 0]), 'HiGHS: Dakin optimum (5,0), 40')
    r = linprog(-np.array(D.DAK['c']), A_ub=D.DAK['A'], b_ub=D.DAK['b'], method='highs'); ok(abs(-r.fun - 41.25) < 1e-9, 'HiGHS: Dakin relaxation 41.25')
    for nm, m, zz in (('Balas', D.BAL, 11), ('Balas extra', D.BL4, 5)):
        x, z = hmilp(m['c'], m['A'], m['b'], np.inf, [1] * len(m['c']), 1, 0, 1); ok(abs(z - zz) < 1e-9, f'HiGHS: {nm} optimum {zz}')
    for nm, C, zz in (('assignment', D.ASG, 11), ('3x3 assignment', D.AS3, 14)):
        n = len(C); A = []; lo = []
        for p in range(n): A.append([1 if k // n == p else 0 for k in range(n * n)])
        for t in range(n): A.append([1 if k % n == t else 0 for k in range(n * n)])
        x, z = hmilp([C[k // n][k % n] for k in range(n * n)], A, 1, 1, [1] * n * n, 1, 0, 1); ok(abs(z - zz) < 1e-9, f'HiGHS: {nm} optimum {zz}')
    # fixed charge: x1, x2, y1, y2
    A = [[1, 1, 0, 0], [1, 0, -10, 0], [0, 1, 0, -10]]
    x, z = hmilp([3, 2, 20, 32], A, [9, -np.inf, -np.inf], [np.inf, 0, 0], [0, 0, 1, 1], 1, 0, [np.inf, np.inf, 1, 1]); ok(abs(z - 47) < 1e-9, 'HiGHS: fixed charge 47')
    r = linprog([3, 2, 20, 32], A_ub=[[-1, -1, 0, 0], [1, 0, -10, 0], [0, 1, 0, -10]], b_ub=[-9, 0, 0], bounds=[(0, None)] * 2 + [(0, 1)] * 2, method='highs')
    ok(abs(r.fun - 45) < 1e-9 and abs(r.x[2] - 0.9) < 1e-9, 'HiGHS: fixed charge relaxation 45, y1 = 0.9')
    # either-or extra as a MIP: x1, x2, y
    x, z = hmilp([2, 3, 0], [[1, 0, -3], [0, 1, 3]], -np.inf, [1, 4], [1, 1, 1], -1, 0, [4, 4, 1]); ok(abs(z - 14) < 1e-9, 'HiGHS: either-or extra 14')
    # k-of-N extra: x1, x2, y1..y3, sum y = 1
    x, z = hmilp([1, 1, 0, 0, 0], [[1, 0, -2, 0, 0], [0, 1, 0, -3, 0], [1, 1, 0, 0, -6], [0, 0, 1, 1, 1]], [-np.inf] * 3 + [1], [3, 2, 4, 1],
                 [1, 1, 1, 1, 1], -1, 0, [5, 5, 1, 1, 1]); ok(abs(z - 5) < 1e-9, 'HiGHS: k-of-N extra 5')
except ImportError:
    print('SKIP HiGHS checks: scipy not importable')

# ------------------------------------------------------------ 8. numbers on the built slides
parts = ''.join(p.read_text() for p in sorted(HERE.glob('part*.body.html')))
if parts:
    txt = re.sub(r'<[^>]+>', ' ', parts)
    for s in ['41.25', '365/9', '40.556', 'D, B, A, C', 'C, B, D, A', 'B, C, D, A', 'D, C, A, B', '1\\,048\\,576', '(0,1,1,0,0,0)', '(1,0,0,1,0,0)', '(5,0)', 'C, A, B', '8.3', '16.7', '=45', '=47']:
        ok(s.replace(' ', '') in txt.replace(' ', ''), f'slides state {s}')
    for s in ['40.5555', '40.555 ']:
        ok(s not in txt, f'slides do not state {s.strip()}')
else:
    print('SKIP slide text checks: no part*.body.html yet')

print('ALL PASSED' if not bad else f'FAILED: {bad}')
sys.exit(1 if bad else 0)
