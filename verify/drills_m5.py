#!/usr/bin/env python3
"""Recompute every number in the Module 5 practice questions (96_drill_m5.js).

Part 1 reads the questions through extract.js. Every `checks` entry is run by
verify_m5.run_checks: a model is re-solved by HiGHS (modelcheck.py), a Dakin
or Balas tree is rebuilt node by node by m5_ref.py from the taught rules, and
the model and the stated answer must appear in the question's own text.
Part 2 checks the derived numbers a model alone does not give: big-M values,
enumeration tables, counts and conversions.

Run with the project venv:   cd verify && ../.venv/bin/python drills_m5.py
Test the checks on a changed copy: drills_m5.py --swap 96_drill_m5.js=/tmp/x.js"""
import itertools, sys
from fractions import Fraction as Fr
import modelcheck, m5_ref
from modelcheck import norm, has
from verify_m5 import run_checks

P, F = [], []
def chk(name, ok, msg=''):
    """Record and print one PASS/FAIL line."""
    (P if ok else F).append(name)
    print(("PASS  " if ok else "FAIL  ") + name + ("" if ok else "\n      " + str(msg)))

# ---- part 1: every check of every question ---------------------------------------
SWAP = dict(a.split('=', 1) for a in sys.argv[sys.argv.index('--swap') + 1:sys.argv.index('--swap') + 2]) if '--swap' in sys.argv else {}
DATA = modelcheck.load('M5', SWAP)
Q = {q['id']: q for q in DATA['drills']}
n = run_checks(DATA['drills'], chk)
chk(f"14 questions, {n} checks", len(Q) == 14 and n >= 25)

# every question: four parts worth 25 points, a worked solution in the five steps
for q in DATA['drills']:
    pts = [int(p.split(' points')[0].lstrip('(')) for p in q['parts']]
    chk(f"{q['id']} · four parts, {'+'.join(map(str, pts))} = 25", len(pts) == 4 and sum(pts) == 25)
    chk(f"{q['id']} · Given, Find, Method, Solution, Check", all(f"<b>{k}" in q['sol'] for k in ('Given', 'Find', 'Method', 'Solution', 'Check')))

# ---- part 2: the derived numbers ----------------------------------------------------
# the question data, typed again here so the counts below are independent of the page
R = lambda a, rel, b: {'a': a, 'rel': rel, 'b': b}
Q1 = {'sense': 'max', 'c': [8, 5], 'cons': [R([4, 4], '<=', 34), R([3, 1], '<=', 22)]}
Q2 = {'sense': 'max', 'c': [3, 2], 'cons': [R([4, 8], '<=', 26), R([6, 2], '<=', 14)]}
Q3 = {'sense': 'max', 'c': [6, 8], 'cons': [R([4, 2], '<=', 25), R([2, 4], '<=', 23)]}
Q4 = {'sense': 'max', 'c': [7, 6], 'cons': [R([6, 3], '<=', 18), R([4, 4], '<=', 13)]}
Q5 = {'sense': 'min', 'c': [5, 4], 'cons': [R([5, 2], '>=', 14), R([4, 4], '>=', 13)]}
B6 = ([2, 6, 10, 12, 14], [[-2, 3, -1, 5, -1], [-4, -3, 6, 1, -2], [2, -3, -2, -4, 1]], [-3, 2, -2])
B7 = ([3, 10, 11, 12], [[-3, -4, 3, -2], [-2, 3, 6, 4]], [-1, 3])
B8 = ([5, 6, 8, 12], [[-3, 2, 5, 3], [-1, 3, 4, -4]], [-4, 4])
def say(qid, name, ok, *shown):
    """A derived number: true, and each shown string present in the question text."""
    T = norm(Q[qid]['text'])
    miss = [s for s in shown if not (has(T, s) if s[:1].isdigit() or s[:1] == '-' else s in T)]
    chk(f"{qid} · {name}", ok and not miss, f"missing in text: {miss}" if miss else "value wrong")

def solve_lp(c, rows, box=None):
    """Exact optimum of a two-variable max problem with <= rows."""
    m = {'sense': 'max', 'c': c, 'cons': [{'a': a, 'rel': '<=', 'b': b} for a, b in rows]}
    return modelcheck.solve(m)

# Dakin: the root by elimination, and the node counts quoted in the prose
say('D5-01', 'root 6.75, 1.75 from -8x1 = -54', Fr(-54, -8) == Fr(27, 4) and 22 - 3 * Fr(27, 4) == Fr(7, 4), '-54', '6.75', '1.75')
say('D5-01', 'slopes -1.6 between -1 and -3', Fr(-8, 5) == Fr(-16, 10), '-1.6')
say('D5-01', 'depth-first 7, breadth-first 5, mixed 3 nodes',
    [len(m5_ref.dakin(dict(Q1, int=i), s)[0]) for s, i in (('dfs', True), ('bfs', True), ('dfs', [True, False]))] == [7, 5, 3], '7', '5', '3')
say('D5-01', 'check: 28+4=32, 21+1=22; (6,2)=58, (5,3)=55', 4 * 7 + 4 == 32 and 3 * 7 + 1 == 22 and 8 * 6 + 10 == 58 and 40 + 15 == 55, '32', '58', '55')
say('D5-02', 'root -20x1 = -30; best-first 5 nodes against 7', Fr(-30, -20) == Fr(3, 2) and len(m5_ref.dakin(dict(Q2, int=True), 'best')[0]) == 5, '-30', '5', '7')
say('D5-02', 'check (2,1): 16, 14; (1,2.75): 26, 11.5; rounding (2,3): 32, 18',
    8 + 8 == 16 and 12 + 2 == 14 and 4 + 22 == 26 and 6 + Fr(11, 2) == Fr(23, 2) and 8 + 24 == 32 and 12 + 6 == 18, '16', '11.5', '32', '18')
say('D5-03', 'root: 6x2 = 21; 9 nodes depth-first, 11 breadth-first; (4,4) gives 24>23',
    46 - 25 == 21 and [len(m5_ref.dakin(dict(Q3, int=True), s)[0]) for s in ('dfs', 'bfs')] == [9, 11] and 8 + 16 == 24, '21', '9', '11', '24')
say('D5-04', 'root -4x1 = -11; 9 nodes first rule, 7 most fractional; (2,1)=20, (1,2)=19',
    Fr(-11, -4) == Fr(11, 4) and [len(m5_ref.dakin(dict(Q4, int=True), 'dfs', r)[0]) for r in ('first', 'most')] == [9, 7]
    and 14 + 6 == 20 and 7 + 12 == 19, '-11', '9', '7', '20', '19')
say('D5-04', 'distances to an integer: 0.25 and 0.5', Fr(11, 4) - 2 == Fr(3, 4) and 3 - Fr(11, 4) == Fr(1, 4), '0.25', '0.5')
say('D5-05', 'root 3x1 = 7.5; 7 nodes both ways; (3,1) costs 19; (3,0)=15, (1,2)=13 infeasible',
    Fr(15, 2) / 3 == Fr(5, 2) and [len(m5_ref.dakin(dict(Q5, int=True), s)[0]) for s in ('dfs', 'bfs')] == [7, 7]
    and 15 + 4 == 19 and 15 + 2 >= 14 and 12 + 4 >= 13 and 4 * 3 < 13 and 5 + 4 < 14, '7.5', '7', '19', '17', '16', '15', '13')
# Balas: counts, conversions and the rows of the checks
say('D5-06', '2^5 = 32 plans, 9 nodes; rows at x*: -1, 6, -2', 2 ** 5 == 32 and len(m5_ref.balas(*B6)[0]) == 9
    and [sum(a * v for a, v in zip(r, (0, 0, 1, 0, 0))) for r in B6[1]] == [-1, 6, -2], '32', '9', '-1', '6', '-2')
cheap = [p for p in itertools.product((0, 1), repeat=5) if sum(c * v for c, v in zip(B6[0], p)) < 10]
say('D5-06', 'the plans cheaper than 10 cost 0, 2, 6, 8 and break row 2',
    sorted(sum(c * v for c, v in zip(B6[0], p)) for p in cheap) == [0, 2, 6, 8]
    and all(sum(a * v for a, v in zip(B6[1][1], p)) < B6[2][1] for p in cheap), '0', '2', '6', '8')
# D5-07: the conversion maps the original program onto the Balas program
y2x = [1, 3, 0, 2]                       # x_j = y_{y2x[j]+1}: x1=y2, x2=y4, x3=y1, x4=y3
orig_c, orig_A, orig_b = [11, 3, 12, 10], [[3, -3, -2, -4], [6, -2, 4, 3]], [-1, 3]
say('D5-07', 'Balas form: costs 3, 10, 11, 12 and rows permuted from the original',
    [orig_c[k] for k in y2x] == B7[0] and [[orig_A[i][k] for k in y2x] for i in range(2)] == B7[1] and orig_b == B7[2],
    '3x_1+10x_2+11x_3+12x_4', '-3x_1-4x_2+3x_3-2x_4\\ge-1', '-2x_1+3x_2+6x_3+4x_4\\ge3', '\\mathbfy^{*}=(1,0,0,0)')
say('D5-08', 'node 4 rules out 2^2 = 4 of 16 plans; row 2 at x*: 4', 2 ** 2 == 4 and 2 ** 4 == 16
    and sum(a * v for a, v in zip(B8[1][1], (0, 0, 1, 0))) == 4, '4', '16')
# D5-09: w = 1 - x4 turns the original program into the Balas program
ok9 = True
for x1, x2, x3, x4 in itertools.product((0, 1), repeat=4):
    w = 1 - x4
    zo = 2 * x1 + 7 * x2 + 8 * x3 - 14 * w
    zb = 2 * x1 + 7 * x2 + 8 * x3 + 14 * x4
    r1o, r1b = 5 * x1 + 6 * x3 + 5 * w >= 11, 5 * x1 + 6 * x3 - 5 * x4 >= 6
    r2o, r2b = 2 * x1 - 5 * x2 + x3 - 2 * w >= -3, 2 * x1 - 5 * x2 + x3 + 2 * x4 >= -1
    ok9 &= zo == zb - 14 and r1o == r1b and r2o == r2b
say('D5-09', 'w = 1-x4: same rows, z = z\' - 14 on all 16 plans; optimum 8-14 = -6, node 4 gives -4',
    ok9 and 8 - 14 == -6 and 10 - 14 == -4, '5x_1+6x_3-5x_4\\ge6', '2x_1-5x_2+x_3+2x_4\\ge-1', '-6', '-4')
# D5-10: the table of choices of y and the relaxation
f, cu, u, D = [30, 20, 25], [2, 4, 3], [10, 8, 16], 18
rows10 = {}
for y in itertools.product((0, 1), repeat=3):
    if sum(u[j] * y[j] for j in range(3)) < D: continue
    rem, xs = D, [0, 0, 0]
    for j in sorted([j for j in range(3) if y[j]], key=lambda j: cu[j]):
        xs[j] = min(u[j], rem); rem -= xs[j]
    rows10[y] = (tuple(xs), sum(f[j] * y[j] + cu[j] * xs[j] for j in range(3)))
say('D5-10', 'feasible choices 102, 99, 101, 119', rows10 == {(1, 1, 0): ((10, 8, 0), 102), (1, 0, 1): ((10, 0, 8), 99),
    (0, 1, 1): ((0, 2, 16), 101), (1, 1, 1): ((10, 0, 8), 119)}, '102', '99', '101', '119', '34', '26', '24')
say('D5-10', 'relaxation unit costs 5, 6.5, 4.5625; z = 83; 20%',
    [cu[j] + Fr(f[j], u[j]) for j in range(3)] == [5, Fr(13, 2), Fr(73, 16)] and 16 * Fr(73, 16) + 2 * 5 == 83 and Fr(2, 10) == Fr(20, 100),
    '6.5', '4.5625', '83', '20\\%')
# D5-11: M values and the corners of both modes
say('D5-11', 'M_A = 12, M_B = 16', 2 * 8 + 6 - 10 == 12 and 8 + 4 * 6 - 16 == 16, '12', '16')
KA = modelcheck.corners({'sense': 'max', 'c': [2, 4], 'cons': [{'a': [2, 1], 'rel': '<=', 'b': 10}, {'a': [1, 0], 'rel': '<=', 'b': 8}, {'a': [0, 1], 'rel': '<=', 'b': 6}]})
KB = modelcheck.corners({'sense': 'max', 'c': [2, 4], 'cons': [{'a': [1, 4], 'rel': '<=', 'b': 16}, {'a': [1, 0], 'rel': '<=', 'b': 8}, {'a': [0, 1], 'rel': '<=', 'b': 6}]})
say('D5-11', 'mode A corners give 0, 10, 28, 24; mode B 0, 16, 24, 16',
    sorted(KA) == sorted([(0, 0), (5, 0), (2, 6), (0, 6)]) and [2 * p[0] + 4 * p[1] for p in [(0, 0), (5, 0), (2, 6), (0, 6)]] == [0, 10, 28, 24]
    and sorted(KB) == sorted([(0, 0), (8, 0), (8, 2), (0, 4)]) and [2 * p[0] + 4 * p[1] for p in [(0, 0), (8, 0), (8, 2), (0, 4)]] == [0, 16, 24, 16],
    '(5,0)', '(0,6)', '(8,0)', '(0,4)', '10', '24')
say('D5-11', 'M = 5: row A at (8,2) is 18 > 15; check 26 <= 32', 16 + 2 == 18 > 10 + 5 and 2 + 24 == 26 <= 32, '18', '15', '26', '32')
# D5-12: M values, the pairs, and the switched-off row
say('D5-12', 'M = 10, 12, 7', [6 + 12 - 8, 18 + 6 - 12, 6 + 6 - 5] == [10, 12, 7], '10', '12', '7')
say('D5-12', 'row 2 at (5,0) is 15 > 12, within 24', 15 > 12 and 12 + 12 == 24, '15', '24')
# D5-13: the nine pairs
pairs = {p: (p[0] + p[1], 2 * p[0] + p[1], 2 * p[0] + 3 * p[1]) for p in itertools.product((1, 3, 6), repeat=2)}
feas = {p: v for p, v in pairs.items() if v[0] <= 8 and v[1] <= 12}
say('D5-13', '9 pairs, 5 feasible, best (1,6) with 20; zero level gives 3, 9, 18',
    len(pairs) == 9 and sorted(feas) == [(1, 1), (1, 3), (1, 6), (3, 1), (3, 3)] and max(v[2] for v in feas.values()) == 20
    and [3 * q for q in (1, 3, 6)] == [3, 9, 18] and pairs[(3, 6)][2] == 24, '9', '20', '18', '24')
# D5-14: the enumeration table
tab14 = {}
for x in itertools.product((0, 1), repeat=3):
    e = 3 * x[0] + 4 * x[1] + 2 * x[2]
    if e > 7: continue
    d, g = max(0, x[0] + x[1] - 1), max(x[1], x[2])
    tab14[x] = (e, d, g, 6 * x[0] + 5 * x[1] + 4 * x[2] - 4 * d - 2 * g)
say('D5-14', 'seven plans within the budget, best (1,0,1) with 8; (1,1,1) needs 9',
    len(tab14) == 7 and max(tab14.values(), key=lambda v: v[3]) == tab14[(1, 0, 1)] and tab14[(1, 0, 1)][3] == 8
    and 3 + 4 + 2 == 9 and tab14[(1, 1, 0)][3] == 5, '8', '9', '5', '11')

print(f"\n{len(P)} passed, {len(F)} failed")
sys.exit(1 if F else 0)
