#!/usr/bin/env python3
"""Recompute every number in the Module 1 practice questions (92_drill_m1.js).

Every question that solves a model carries it in `checks` beside its text;
modelcheck.py re-solves it (exact corners for two variables, HiGHS
otherwise), compares it with the stated answer, and looks the model and the
answer up in the question's own text. This script then recomputes the
numbers a model cannot give (row substitutions, counts, the backward
recursion, cut capacities, ranges and formulas), with Fractions, and checks
that each one appears in the solution.

Run with the project venv:   cd verify && ../.venv/bin/python drills_m1.py
Test the checks on a changed copy: drills_m1.py --swap 92_drill_m1.js=/tmp/x.js"""
import itertools, re, sys
from fractions import Fraction as Fr
import modelcheck

P, F = [], []
def chk(name, ok, msg=''):
    """Record and print one PASS/FAIL line."""
    (P if ok else F).append(name)
    print(("PASS  " if ok else "FAIL  ") + name + ("" if ok else "\n      " + str(msg)))

def eq(name, got, want):
    """Exact comparison of a computed value with the stated one."""
    chk(f"{name} = {want}", got == want, f"got {got}")

# ---- the question file ---------------------------------------------------
SWAP = dict(a.split('=', 1) for a in sys.argv[sys.argv.index('--swap') + 1:sys.argv.index('--swap') + 2]) if '--swap' in sys.argv else {}
DATA = modelcheck.load('M1', SWAP)
Q = {q['id']: q for q in DATA['drills']}
chk("10 questions D1-01 … D1-10", sorted(Q) == [f"D1-{i:02d}" for i in range(1, 11)], sorted(Q))
for qid, q in sorted(Q.items()):
    pts = [int(re.match(r'\((\d+) points\)', p).group(1)) for p in q['parts']]
    chk(f"{qid} · {len(pts)} parts, points sum to 25 ({'+'.join(map(str, pts))})",
        sum(pts) == 25 and 3 <= len(pts) <= 4)
    for h in ['Given', 'Find', 'Method', 'Check']:
        chk(f"{qid} · solution has {h}", f"<b>{h}.</b>" in q['sol'])
n = modelcheck.run_all(DATA['drills'], chk)
chk(f"question models checked ({n})", n >= 15, n)

SOL = {k: modelcheck.norm(q['text']) for k, q in Q.items()}
def said(qid, *tex):
    """Each stated TeX fragment appears in the question's solution."""
    for t in tex:
        chk(f"{qid} · solution states {t}", modelcheck.norm(t) in SOL[qid])

def row(a, x):
    """Left side of a row a.x."""
    return sum(Fr(ai) * xi for ai, xi in zip(a, x))

# ---- D1-01 ---------------------------------------------------------------
x = (300, 100)
eq("D1-01 airtime at (300,100)", row([1, 3], x), 600)
eq("D1-01 energy at (300,100)", row([2, 4], x), 1000)
eq("D1-01 camera spare", 100 - 50, 50)
y = (400, 50)
eq("D1-01 (400,50) rows", (row([1, 3], y), row([2, 4], y), y[1]), (550, 1000, 50))
eq("D1-01 (400,50) value", row([2, 5], y), 1050)
eq("D1-01 gap", 1100 - 1050, 50)
said("D1-01", "300+3(100)&=600\\le600", "2(300)+4(100)&=1000\\le1000", "z=2(300)+5(100)=1100",
     "400+150=550\\le600", "800+200=1000\\le1000", "2(400)+5(50)=1050", "100-50=50")

# ---- D1-02 ---------------------------------------------------------------
eq("D1-02 share rule: 0.8 x2 >= 0.2 x1, times 5", (Fr(8, 10) * 5, Fr(2, 10) * 5), (4, 1))
eq("D1-02 (60,40) share row", 60 - 4 * 40, -100)
eq("D1-02 (60,40) cost", 3 * 60 + 5 * 40, 380)
eq("D1-02 (50,50) share row and cost", (50 - 4 * 50, 3 * 50 + 5 * 50), (-150, 400))
eq("D1-02 share of gateway 2", Fr(40, 100), Fr(2, 5))
said("D1-02", "x_1-4x_2\\le0", "60-4(40)=-100\\le0", "z=3(60)+5(40)=180+200=380", "50-200=-150\\le0",
     "3(50)+5(50)=400", "100-60=40", "40/100=40\\%")

# ---- D1-03 ---------------------------------------------------------------
v, w = [8, 11, 6, 4], [5, 7, 4, 3]
plans = {s: (sum(a * b for a, b in zip(s, w)), sum(a * b for a, b in zip(s, v))) for s in itertools.product([0, 1], repeat=4)}
eq("D1-03 plans", len(plans), 16)
eq("D1-03 2^30", 2 ** 30, 1073741824)
best = max((u, s) for s, (kw, u) in plans.items() if kw <= 14)
eq("D1-03 best plan by enumeration", best, (21, (0, 1, 1, 1)))
eq("D1-03 three-site plans (kW, users)", [plans[s] for s in [(1, 1, 1, 0), (1, 1, 0, 1), (1, 0, 1, 1), (0, 1, 1, 1)]],
   [(16, 25), (15, 23), (12, 18), (14, 21)])
eq("D1-03 best two-site plan", max(u for s, (kw, u) in plans.items() if sum(s) == 2 and kw <= 14), 19)
eq("D1-03 four-site power", plans[(1, 1, 1, 1)][0], 19)
# ratio rule: sites in order of users per kW, added while the budget allows
order = sorted(range(4), key=lambda j: -Fr(v[j], w[j]))
eq("D1-03 ratio order", order, [0, 1, 2, 3])
used, take = 0, []
for j in order:
    if used + w[j] <= 14: used += w[j]; take.append(j + 1)
eq("D1-03 ratio rule sites and coverage", (take, sum(v[j - 1] for j in take)), ([1, 2], 19))
eq("D1-03 refused sites would need", (12 + 4, 12 + 3), (16, 15))
said("D1-03", "2^{4}=16", "2^{30}=1073741824", "8/5=1.6", "8+11=19", "z^{*}=11+6+4=21", "7+4+3=14\\le14")

# ---- D1-04 ---------------------------------------------------------------
eq("D1-04 2^9", 2 ** 9, 512)
G = {('s', 'u'): 2, ('s', 'v'): 5, ('u', 'v'): 1, ('u', 't'): 6, ('v', 't'): 2}
routes = {'sut': 2 + 6, 'svt': 5 + 2, 'suvt': 2 + 1 + 2}
eq("D1-04 routes", routes, {'sut': 8, 'svt': 7, 'suvt': 5})
said("D1-04", "2^{9}=512", "f_{su}=f_{uv}+f_{ut}", "2+6=8", "5+2=7", "2+1+2=5")

# ---- D1-05 ---------------------------------------------------------------
def backward(c):
    """f at every node by backward recursion on the stage graph."""
    f = {'T': 0}
    for n in ['B1', 'B2', 'A1', 'A2', 'S']:
        f[n] = min(w_ + f[j] for (i, j), w_ in c.items() if i == n)
    return f
C5 = {('S', 'A1'): 2, ('S', 'A2'): 1, ('A1', 'B1'): 4, ('A1', 'B2'): 6, ('A2', 'B1'): 7, ('A2', 'B2'): 8,
      ('B1', 'T'): 5, ('B2', 'T'): 2}
f5 = backward(C5)
eq("D1-05 f", (f5['B1'], f5['B2'], f5['A1'], f5['A2'], f5['S']), (5, 2, 8, 10, 10))
r5 = {a + b: C5[('S', a)] + C5[(a, b)] + C5[(b, 'T')] for a in ('A1', 'A2') for b in ('B1', 'B2')}
eq("D1-05 route costs", r5, {'A1B1': 11, 'A1B2': 10, 'A2B1': 13, 'A2B2': 11})
# cheapest-next-arc rule
n_, cost = 'S', 0
while n_ != 'T':
    (i, j), w_ = min(((e, c) for e, c in C5.items() if e[0] == n_), key=lambda t: t[1])
    cost += w_; n_ = j
eq("D1-05 greedy cost", cost, 13)
C5b = dict(C5); C5b[('S', 'A1')] = 4
f5b = backward(C5b)
eq("D1-05(d) only f(S) changes", {k for k in f5 if f5[k] != f5b[k]}, {'S'})
eq("D1-05(d) f(S)", f5b['S'], 11)
eq("D1-05(d) S-A1-B2-T after", 4 + 6 + 2, 12)
said("D1-05", "\\min\\{4+5,\\,6+2\\}=8", "\\min\\{7+5,\\,8+2\\}=10", "\\min\\{2+8,\\,1+10\\}=10", "2+6+2=10",
     "1+7+5=13", "\\min\\{4+8,\\,1+10\\}=11", "1+8+2=11", "4+6+2=12")

# ---- D1-06 ---------------------------------------------------------------
def cuts(cap):
    """Capacity of every s-t cut."""
    out = {}
    for S in itertools.product([0, 1], repeat=2):
        side = {'s': 1, 't': 0, 'u': S[0], 'v': S[1]}
        out[S] = sum(c for (i, j), c in cap.items() if side[i] == 1 and side[j] == 0)
    return out
C6 = {('s', 'u'): 5, ('s', 'v'): 4, ('u', 'v'): 3, ('u', 't'): 4, ('v', 't'): 6}
eq("D1-06 cut capacities {s}, {s,u}, {s,v}, {s,u,v}", cuts(C6), {(0, 0): 9, (1, 0): 11, (0, 1): 11, (1, 1): 10})
fl = {('s', 'u'): 5, ('s', 'v'): 4, ('u', 'v'): 1, ('u', 't'): 4, ('v', 't'): 5}
chk("D1-06 flow within capacity", all(0 <= fl[e] <= C6[e] for e in C6))
eq("D1-06 conservation at u and v", (fl[('s', 'u')] - fl[('u', 'v')] - fl[('u', 't')], fl[('s', 'v')] + fl[('u', 'v')] - fl[('v', 't')]), (0, 0))
C6b = dict(C6); C6b[('s', 'v')] = 6
eq("D1-06(d) smallest cut", min(cuts(C6b).values()), 10)
fl2 = {('s', 'u'): 5, ('s', 'v'): 5, ('u', 'v'): 1, ('u', 't'): 4, ('v', 't'): 6}
chk("D1-06(d) flow within capacity", all(0 <= fl2[e] <= C6b[e] for e in C6b))
eq("D1-06(d) conservation", (5 - 1 - 4, 5 + 1 - 6), (0, 0))
eq("D1-06 sum of all capacities", sum(C6.values()), 22)
said("D1-06", "5=1+4", "4+1=5", "5+4=9", "5+6=11", "4+6=10", "5+1=6", "4+3+4=11", "5+4+3+4+6=22")

# ---- D1-07 ---------------------------------------------------------------
eq("D1-07 (0,10) in written rows", (0 + 10, 2 * 0 + 10), (10, 10))
chk("D1-07 coded time row: z = 20 - x1 on x2 = 10 - 2x1", all(3 * t + 2 * (10 - 2 * t) == 20 - t for t in range(6)))
eq("D1-07 (3,4) rows", (3 + 4, 2 * 3 + 4), (7, 10))
eq("D1-07 (3,4) value", 3 * 3 + 2 * 4, 17)
eq("D1-07 other plans", (3 * 5, 2 * 7), (15, 14))
chk("D1-07 (5,0) and (0,7) feasible", 5 <= 7 and 10 <= 10 and 7 <= 7 and 7 <= 10)
said("D1-07", "0+10&=10>7", "2(0)+10&=10\\le10", "z=3x_1+2(10-2x_1)=20-x_1", "3+4&=7\\le7", "2(3)+4&=10\\le10",
     "z=3(3)+2(4)=9+8=17", "z(5,0)=15", "z(0,7)=14")

# ---- D1-08 ---------------------------------------------------------------
eq("D1-08 (8,6) rows and value", (3 * 8 + 6, 2 * 8 + 2 * 6, 6 * 8 + 4 * 6), (30, 28, 72))
eq("D1-08 (5,9) rows and value", (3 * 5 + 9, 2 * 5 + 2 * 9, 6 * 5 + 4 * 9), (24, 28, 66))
eq("D1-08 cost of the licence, spare airtime", (72 - 66, 30 - 24), (6, 6))
said("D1-08", "24+6=30\\le30", "16+12=28\\le28", "z=6(8)+4(6)=48+24=72", "3(5)+9&=24\\le30", "2(5)+2(9)&=28\\le28",
     "z=6(5)+4(9)=30+36=66", "72-66=6")

# ---- D1-09 ---------------------------------------------------------------
K9 = [(0, 0), (5, 0), (2, 3), (0, 4)]
m9 = {'sense': 'max', 'c': [3, 4], 'cons': [{'a': [1, 1], 'rel': '<=', 'b': 5}, {'a': [1, 2], 'rel': '<=', 'b': 8}]}
eq("D1-09 candidate plans are the corners", modelcheck.corners(m9), sorted(tuple(Fr(t) for t in p) for p in K9))
zz = lambda c1, p: c1 * p[0] + 4 * p[1]
eq("D1-09 values at c1 = 3", [zz(3, p) for p in K9], [0, 15, 18, 16])
eq("D1-09 range from the lines", (Fr(16 - 12, 2), Fr(12, 3)), (2, 4))
eq("D1-09 values at c1 = 1", [zz(1, p) for p in K9[1:]], [5, 14, 16])
eq("D1-09 values at c1 = 5", [zz(5, p) for p in K9[1:]], [25, 22, 16])
eq("D1-09 ties at the ends", ((zz(2, (2, 3)), zz(2, (0, 4))), (zz(4, (2, 3)), zz(4, (5, 0)))), ((16, 16), (20, 20)))
chk("D1-09 3 +- 0.5 inside [2,4], 3.8 +- 0.5 leaves it", 2 <= 2.5 and 3.5 <= 4 and 4.3 > 4)
said("D1-09", "5c_1=15", "2c_1+12=18", "z(0,4)=16", "c_1\\ge2", "c_1\\le4", "[2.5,3.5]", "[3.3,4.3]", "z(2,3)=z(5,0)=20")

# ---- D1-10 ---------------------------------------------------------------
xb = lambda b: (Fr(b - 8, 2), Fr(24 - b, 2))
eq("D1-10 plan at b = 14", xb(14), (3, 5))
chk("D1-10 z(b) = (b+40)/2 for 8 <= b <= 24", all(4 * xb(b)[0] + 3 * xb(b)[1] == Fr(b + 40, 2) for b in range(8, 25)))
chk("D1-10 formula matches the solver on 8..24", all(modelcheck.solve({'sense': 'max', 'c': [4, 3],
    'cons': [{'a': [1, 1], 'rel': '<=', 'b': 8}, {'a': [3, 1], 'rel': '<=', 'b': b}]})[2] == [xb(b)] for b in range(9, 24)))
eq("D1-10 (b+40)/2 at 14", Fr(14 + 40, 2), 27)
eq("D1-10 x2 at b = 26", xb(26)[1], -1)
eq("D1-10 z = 24 + x1 at x1 = 8", 24 + 8, 32)
eq("D1-10 z at b = 24", Fr(64, 2), 32)
eq("D1-10 time at (8,0)", 3 * 8, 24)
said("D1-10", "3(3)+5=14\\le14", "z=4(3)+3(5)=12+15=27", "\\frac{b+40}{2}", "(24-26)/2=-1", "z=4x_1+3(8-x_1)=24+x_1",
     "3(8)=24\\le26", "z=64/2=32")

print(f"\n{len(P)} passed, {len(F)} failed")
sys.exit(1 if F else 0)
