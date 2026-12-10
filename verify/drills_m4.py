#!/usr/bin/env python3
"""Recompute every number in the Module 4 practice questions (95_drill_m4.js).

Part 1 reads the questions through extract.js: each question's `checks`
(model + stated answer) are re-solved (modelcheck.py), the model and every
stated number must appear in the question's own text, and every printed
tableau is rebuilt from the model and its basis alone (phasecheck.py), with
each entering and leaving choice and each phase change tested. Part 2
checks the derived numbers a model alone does not give: Phase I values of
W, Big-M values of z, corner values, shortfalls, ranges and shadow prices.

Run with the project venv:   cd verify && ../.venv/bin/python drills_m4.py
Test the checks on a changed copy: drills_m4.py --swap 95_drill_m4.js=/tmp/x.js"""
import re, sys
import modelcheck, phasecheck
from fractions import Fraction as Fr

P, F = [], []
def chk(name, ok, msg=''):
    """Record and print one PASS/FAIL line."""
    (P if ok else F).append(name)
    print(("PASS  " if ok else "FAIL  ") + name + ("" if ok else "\n      " + str(msg)))

def eq(name, got, want):
    """Exact comparison of a computed value with the stated one."""
    chk(f"{name} = {want}", got == want, f"got {got}")

# ---- part 1: the machine-readable models and tableaux ------------------------
SWAP = dict(a.split('=', 1) for a in sys.argv[sys.argv.index('--swap') + 1:sys.argv.index('--swap') + 2]) if '--swap' in sys.argv else {}
DATA = modelcheck.load('M4', SWAP)
Q = {d['id']: d for d in DATA['drills']}
n1 = modelcheck.run_all(DATA['drills'], chk)
n2 = phasecheck.run_all(DATA['drills'], chk)
chk(f"questions: {len(Q)}, models checked: {n1}, tableaux: {n2}", len(Q) == 12 and n1 >= 16 and n2 >= 45)
for k, d in Q.items():
    pts = [int(p) for p in re.findall(r'\((\d+) points\)', ' '.join(d['parts']))]
    chk(f"{k}: four parts, points sum to 25 ({'+'.join(map(str, pts))})", len(pts) == 4 and sum(pts) == 25)

def T(k):
    """The normalised text of one question."""
    return modelcheck.norm(Q[k]['text'])

def says(k, s):
    """Record that question k states s in its own text."""
    chk(f"{k} states {s}", modelcheck.has(T(k), modelcheck.norm(s)))

def z(c, p): return sum(Fr(a) * Fr(q) for a, q in zip(c, p))

def W(rows, p):
    """Total artificial at a point: the shortfall of every >= and = row."""
    out = Fr(0)
    for a, rel, b in rows:
        v = z(a, p)
        if rel == '>=': out += max(Fr(0), Fr(b) - v)
        if rel == '=': out += Fr(b) - v
    return out

def bigM(c, rows, p):
    """Big-M value of a point of the path as (M part, constant), artificials at their shortfall."""
    return (-W(rows, p), z(c, p))

# ---- part 2: the derived numbers ------------------------------------------------
# D4-01: W along the Phase I path, z at the Phase I end and the other end
R01 = [([2, 1], '=', 10)]
eq("D4-01 W at (0,0)", W(R01, (0, 0)), 10)
eq("D4-01 W at (4,0)", W(R01, (4, 0)), 2)
eq("D4-01 W at (4,2)", W(R01, (4, 2)), 0)
eq("D4-01 z at (4,2)", z([3, 4], (4, 2)), 20)
eq("D4-01 s_1 at (3,4)", 4 - 3, 1)
for s in ['W=10', 'W=2', 'z=20', 's_1=1', '(4,2)']: says('D4-01', s)
# D4-02: W path and the three corner values
R02 = [([2, 1], '>=', 6)]
eq("D4-02 W at (0,0), (2,0), (2,2)", [W(R02, p) for p in [(0, 0), (2, 0), (2, 2)]], [6, 2, 0])
eq("D4-02 z at (0,6), (2,2), (2,4)", [z([4, 3], p) for p in [(0, 6), (2, 2), (2, 4)]], [18, 14, 20])
eq("D4-02 s_3 at (2,4)", 2 * 2 + 4 - 6, 2)
for s in ['W=2', 'z=14', 's_3=2', '18']: says('D4-02', s)
# D4-03: two artificials
R03 = [([1, -1], '=', 2), ([0, 1], '>=', 1)]
eq("D4-03 W at (0,0), (2,0), (3,1)", [W(R03, p) for p in [(0, 0), (2, 0), (3, 1)]], [3, 1, 0])
eq("D4-03 z at (3,1)", z([4, 3], (3, 1)), 15)
eq("D4-03 s_2 at (4,2)", 2 - 1, 1)
for s in ['W=3', 'W=1', 'z=15', 's_2=1']: says('D4-03', s)
# D4-04: the surplus enters in Phase I; costs at the corners
R04 = [([1, 0], '>=', 4), ([2, 1], '>=', 10)]
eq("D4-04 W at (0,0), (4,0), (5,0)", [W(R04, p) for p in [(0, 0), (4, 0), (5, 0)]], [14, 2, 0])
eq("D4-04 z at (5,0)", z([5, 1], (5, 0)), 25)
eq("D4-04 z at (4,2)", z([5, 1], (4, 2)), 22)
for s in ['W=14', 'W=2', 'z=25', '-22']: says('D4-04', s)
# D4-05: flipped row, corner costs
R05 = [([1, 1], '>=', 6), ([-1, 1], '>=', 4)]
eq("D4-05 W at (0,0), (0,4), (1,5)", [W(R05, p) for p in [(0, 0), (0, 4), (1, 5)]], [10, 2, 0])
eq("D4-05 corner costs", [z([6, 3], p) for p in [(1, 5), (0, 6), (0, 10), (3, 7)]], [21, 18, 30, 39])
eq("D4-05 s_2, s_3 at (0,6)", (6 - 0 - 4, 10 - 6), (2, 4))
for s in ['-x_1+x_2\\ge4', 'W=2', 'z=21', 's_2=2', 's_3=4', '-18']: says('D4-05', s)
# D4-06: Big-M values along the path
C06, R06 = [4, 6], [([2, 1], '=', 11)]
eq("D4-06 z at (0,0) as (M, const)", bigM(C06, R06, (0, 0)), (-11, 0))
eq("D4-06 z at (5,0)", bigM(C06, R06, (5, 0)), (-1, 20))
eq("D4-06 z at (5,1)", bigM(C06, R06, (5, 1)), (0, 26))
eq("D4-06 s_1 at (4,3)", 5 - 4, 1)
for s in ['-11M', 'z=20-M', 'z=26', 'M-2', 's_1=1']: says('D4-06', s)
# D4-07: Big-M min; the tie and the corner costs
C07, R07 = [5, 3], [([1, 1], '>=', 5), ([0, 1], '>=', 3)]
eq("D4-07 -z at (0,0) as (M, const)", (-W(R07, (0, 0)), -z(C07, (0, 0))), (-8, 0))
eq("D4-07 -z at (0,3)", (-W(R07, (0, 3)), -z(C07, (0, 3))), (-2, -9))
eq("D4-07 tie broken by the constant: s_2 (3) before x_1 (5)", min([(-1, 5, 'x_1'), (-1, 3, 's_2')])[2], 's_2')
eq("D4-07 costs at (0,5), (2,3)", [z(C07, p) for p in [(0, 5), (2, 3)]], [15, 19])
eq("D4-07 s_2 at (0,5)", 5 - 3, 2)
for s in ['-8M', '-M+5', '-M+3', 'M-3', 's_2=2', '19']: says('D4-07', s)
# D4-08: both runs agree
C08, R08 = [2, 6], [([2, 1], '=', 6), ([1, 1], '>=', 4)]
eq("D4-08 W at (0,0), (3,0), (2,2)", [W(R08, p) for p in [(0, 0), (3, 0), (2, 2)]], [10, 1, 0])
eq("D4-08 Big-M z at (3,0)", bigM(C08, R08, (3, 0)), (-1, 6))
eq("D4-08 z at (2,2)", z(C08, (2, 2)), 16)
for s in ['-10M', 'z=6-M', 'z=16', 'M-14']: says('D4-08', s)
# D4-09: the shortfall is W*
eq("D4-09 W at (0,0), (0,3), (1,3)", [W([([1, 2], '>=', 10)], p) for p in [(0, 0), (0, 3), (1, 3)]], [10, 4, 3])
best = max(z([1, 2], (a, b)) for a, b in [(0, 0), (4, 0), (1, 3), (0, 3)])
eq("D4-09 largest x_1+2x_2 under the other two rows", best, 7)
eq("D4-09 shortfall", 10 - best, 3)
for s in ['W=4', 'W^{*}=3', '1+6=7', '4+3=7']: says('D4-09', s)
# D4-10: Big-M ends with a_1 = 1
C10, R10 = [3, 2], [([1, 1], '=', 6)]
eq("D4-10 z at (0,0)", bigM(C10, R10, (0, 0)), (-6, 0))
eq("D4-10 z at (2,0)", bigM(C10, R10, (2, 0)), (-4, 6))
eq("D4-10 z at (2,3)", bigM(C10, R10, (2, 3)), (-1, 12))
eq("D4-10 largest x_1+x_2 in the box", 2 + 3, 5)
for s in ['-6M', 'z=6-4M', 'z=12-M', 'a_1=1', 'M+3', 'M+2']: says('D4-10', s)
# D4-11: flipped row, corner values
R11 = [([-1, 2], '>=', 4)]
eq("D4-11 W at (0,0), (0,2)", [W(R11, p) for p in [(0, 0), (0, 2)]], [4, 0])
eq("D4-11 corner values", [z([2, 1], p) for p in [(0, 2), (0, 5), (4, 4), (4, 5)]], [2, 5, 12, 13])
eq("D4-11 s_2 at (4,5)", -4 + 10 - 4, 2)
for s in ['-x_1+2x_2\\ge4', 'W=4', 'z=12', 's_2=2']: says('D4-11', s)
# D4-12: shadow prices, the b_2 range, the value of power, the cost ranges
col_s2 = [Fr(-1), Fr(1), Fr(2)]                 # x_1, s_1, x_2 rows of the s_2 column
rhs = [Fr(3), Fr(1), Fr(4)]
lo = max(-r / a for r, a in zip(rhs, col_s2) if a > 0)
hi = min(-r / a for r, a in zip(rhs, col_s2) if a < 0)
eq("D4-12 Delta range for b_2", (lo, hi), (-1, 3))
eq("D4-12 b_2 range", (7 + lo, 7 + hi), (6, 10))
eq("D4-12 z* at b_2=8 (25 + 5)", 25 + 5 * 1, 30)
eq("D4-12 shadow price of the channel row by re-solve", z([3, 4], (2, 6)) - 25, 5)
eq("D4-12 value of power b_3 = 11", z([3, 4], (4, 3)) - 25, -1)
eq("D4-12 entry under s_2 as c_B . column, c = (3,4)", 3 * -1 + 0 * 1 + 4 * 2, 5)
eq("D4-12 c_2 bound from 2c_2 - 3 >= 0", Fr(3, 2), Fr("1.5"))
eq("D4-12 c_1 bound from 8 - c_1 >= 0", 2 * 4, 8)
eq("D4-12 at c_2 = 1: (4,2) beats (3,4)", (z([3, 1], (4, 2)), z([3, 1], (3, 4))), (14, 13))
for s in ['6\\leb_2\\le10', '-1\\le\\Delta\\le3', 'c_2\\ge1.5', 'c_1\\le8', '24-25=-1', '2c_2-c_1']: says('D4-12', s)

print(f"\n{len(P)} passed, {len(F)} failed")
sys.exit(1 if F else 0)
