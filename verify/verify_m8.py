#!/usr/bin/env python3
"""Recompute every number stated on the Module 8 slides (88_scenes_m8.js) and
the fixed cases of its laboratory (77_labs_m8.js).

Part 1 reads the scenes and laboratory cases through extract.js. Every
wireless model the scenes carry (least total energy, min-max, lifetime,
throughput, hop count on the 19-node network) is rebuilt from its raw data
and solved by SciPy (HiGHS) in wirelesscheck.py; the stated optimum must
appear in the scene text.
Part 2 checks the remaining slide numbers one by one, from the data written
out here: the ring positions and the range give the arc set, the energy
model gives every cost, and the hand derivations of the worked examples
(cheapest routes, the ring-1 lower bound, the throughput bound) are redone.
A stated routing is checked feasible and optimal; where the optimum is not
unique, a claim about it is checked over the whole optimal face by pushing
the quantity down and up with the objective held at its optimum.
Part 3 runs the laboratory's own solver path (41_lp.js through LABS.W8.run)
on every objective and path-loss exponent and compares it with HiGHS.

Run with the project venv:   cd verify && ../.venv/bin/python verify_m8.py
Test the checks on a changed copy: verify_m8.py --swap 88_scenes_m8.js=/tmp/x.js"""
import json, math, os, subprocess, sys
from fractions import Fraction as Fr
from scipy.optimize import linprog
import modelcheck, wirelesscheck

P, F = [], []
def chk(name, ok, msg=''):
    """Record and print one PASS/FAIL line."""
    (P if ok else F).append(name)
    print(("PASS  " if ok else "FAIL  ") + name + ("" if ok else "\n      " + str(msg)))

def eq(name, got, want):
    """Exact comparison of a computed value with the stated one."""
    chk(f"{name} = {want}", got == want, f"got {got}")

def near(name, got, want, tol=5e-4):
    """A computed value against the value a page writes, to its last digit."""
    chk(f"{name} ~ {want}", abs(got - want) <= tol, f"got {got}")

# ---- part 1: the machine-readable models of the scenes and the laboratory ----
SWAP = dict(a.split('=', 1) for a in sys.argv[sys.argv.index('--swap') + 1:sys.argv.index('--swap') + 2]) if '--swap' in sys.argv else {}
DATA = modelcheck.load('M8', SWAP)
TEXT = {s['id']: modelcheck.norm(s['text']) for s in DATA['scenes']}
n1 = modelcheck.run_all(DATA['scenes'], chk)
labs = [l for l in DATA['labs'] if l['lab'] == 'W8']
n2 = modelcheck.run_all(labs, chk)
chk(f"scene models checked: {n1}, laboratory cases: {n2}", n1 == 7 and n2 == 5)
def says(sid, *tex):
    """Each TeX fragment appears in the scene text (spacing removed)."""
    for s in tex:
        chk(f"{sid} states {s}", modelcheck.norm(s) in TEXT[sid])

# ---- the lecture network, written out here from its description ---------------
# sink 1; ring 1 = 2..7 (radius 1.2, 0 + 60k deg), ring 2 = 8..13 (2.2, 30 + 60k),
# ring 3 = 14..19 (3.2, 15 + 60k); an arc joins every ordered pair within 1.5
pol = lambda r, a: (r * math.cos(math.radians(a)), r * math.sin(math.radians(a)))
POS = {1: (0.0, 0.0)}
for k in range(6):
    POS[2 + k], POS[8 + k], POS[14 + k] = pol(1.2, 60 * k), pol(2.2, 30 + 60 * k), pol(3.2, 15 + 60 * k)
RMAX, EEL, EPS = 1.5, 50, 0.01
ring = lambda v: 0 if v == 1 else 1 if v <= 7 else 2 if v <= 13 else 3
d = lambda i, j: math.dist(POS[i], POS[j])
A = sorted((i, j) for i in POS for j in POS if i != j and d(i, j) <= RMAX)
etx = lambda a: EEL + EPS * d(*a) ** 2
NS = [v for v in POS if v != 1]
# the bandwidth tables, in the order of A: 10..25 as a..p, then 1..2 and 3..5
B1 = {a: ord(c) - 87 for a, c in zip(A, 'cpocnkhknnhjemdnkbcbbjdljbdbgjefcbldchcbhgmnnefoddlcghbpkojf')}
B2 = {a: int(c) for a, c in zip(A, '122122122212121221111212211112111121111111222112112111122221')}
B3 = {a: int(c) for a, c in zip(A, '554533345335343435335335535345553534335354453353334435345553')}

eq("19-node network: arcs within range 1.5", len(A), 60)
eq("links (two arcs each)", len({tuple(sorted(a)) for a in A}), 30)
L = sorted({round(d(*a), 5) for a in A})
eq("the three link lengths (5 decimals)", L, [1.2, 1.21646, 1.30667])
eq("only ring-1 nodes have an arc into the sink", sorted(i for i, j in A if j == 1), [2, 3, 4, 5, 6, 7])
eq("each ring-2 node has two ring-1 neighbours, each ring-3 node one ring-2 partner",
   (sorted({len([j for i, j in A if i == v and ring(j) == 1]) for v in NS if ring(v) == 2}),
    sorted({len([j for i, j in A if i == v and ring(j) == 2]) for v in NS if ring(v) == 3})), ([2], [1]))
eq("bandwidth tables: B1 range, B2 values, B3 range", (min(B1.values()), max(B1.values()), sorted(set(B2.values())), min(B3.values()), max(B3.values())),
   (11, 25, [1, 2], 3, 5))
# the scene models carry the same arcs, lengths and bandwidths
sm = {c['label']: c['model'] for s in DATA['scenes'] for c in (s.get('checks') or [])}
m0 = sm['19-node network, total']
chk("scene models: the same 60 arcs and lengths as written out here",
    [(int(i), int(j)) for i, j, _ in m0['arcs']] == A and all(abs(float(x) - d(int(i), int(j))) < 1e-9 for i, j, x in m0['arcs']))
chk("scene models: bandwidth B1 (total, min-max, lifetime), B2 (throughput), B3 (hop count)",
    all(sm[f'19-node network, {o}']['B'] == {f'{i}{j}': b[(i, j)] for i, j in A} for o, b in
        (('total', B1), ('minmax', B1), ('life', B1), ('thr', B2), ('hop', B3))))
chk("scene models: e_el = 50, eps = 0.01, alpha = 2, sink 1",
    all((m['eel'], m['eps'], m['alpha'], m['sink']) == (50, 0.01, 2, '1') for m in sm.values()))

# ---- the energy of a routing, and LPs over the optimal face ------------------
def energy(f):
    """Energy of each non-sink node under flows f {(i, j): packets}."""
    E = {v: 0.0 for v in NS}
    for a, x in f.items():
        E[a[0]] += etx(a) * x
        if a[1] != 1:
            E[a[1]] += EEL * x
    return E

def feasible(f, rate=1.0, B=None, E0=None, tol=1e-7):
    """Balance at rate, bandwidth and budget rows of a routing."""
    for v in POS:
        net = sum(x for a, x in f.items() if a[0] == v) - sum(x for a, x in f.items() if a[1] == v)
        if abs(net - (-len(NS) * rate if v == 1 else rate)) > tol:
            return False
    if B and any(x > B[a] + tol for a, x in f.items()):
        return False
    return E0 is None or max(energy(f).values()) <= E0 + tol

def model(obj, B, E0=None):
    """The wirelesscheck model of one objective on the network written out here."""
    m = {'kind': 'wsn', 'sink': '1', 'nodes': [str(v) for v in NS], 'arcs': [[str(i), str(j), d(i, j)] for i, j in A],
         'eel': EEL, 'eps': EPS, 'alpha': 2, 'obj': obj, 'B': {f'{i}{j}': B[(i, j)] for i, j in A}}
    if E0 is not None:
        m['E0'] = E0
    return m

def face(m, row):
    """(least, largest) of a linear quantity over the optimal face of model m.
    row(nv) returns the quantity's coefficients over the model's variables."""
    c, Aub, bub, Aeq, beq, bounds, sign = wirelesscheck.build(m)
    kw = dict(A_eq=Aeq, b_eq=beq, bounds=bounds, method='highs')
    z = linprog(c, A_ub=Aub or None, b_ub=bub or None, **kw).fun
    Au2, bu2 = (Aub or []) + [list(c)], (bub or []) + [z + 1e-9 * max(1, abs(z))]
    r = row(len(c))
    lo = linprog(r, A_ub=Au2, b_ub=bu2, **kw).fun
    hi = -linprog([-v for v in r], A_ub=Au2, b_ub=bu2, **kw).fun
    return lo, hi

def erow(v, scale=1.0):
    """Energy of node v as a row over the flow variables (the added variable last)."""
    def row(nv):
        r = [0.0] * nv
        for k, a in enumerate(A):
            if a[0] == v: r[k] += etx(a) * scale
            if a[1] == v: r[k] += EEL * scale
        return r
    return row

def frow(a):
    """One arc flow as a row."""
    return lambda nv: [1.0 if k == A.index(a) else 0.0 for k in range(nv)]

def solve(m):
    return wirelesscheck.solve(m)[1]

# the two routings the scenes draw, written out here
BAL, HOT = {}, {}
for v in NS:
    up = [j for i, j in A if i == v and ring(j) == ring(v) - 1]
    if ring(v) == 3:
        BAL[(v, up[0])] = HOT[(v, up[0])] = 1
    if ring(v) == 2:
        for u in up: BAL[(v, u)] = 1
        HOT[(v, [u for u in up if u % 2 == 0][0])] = 2
    if ring(v) == 1:
        BAL[(v, 1)] = 3
        HOT[(v, 1)] = 5 if v % 2 == 0 else 1
EB, EH = energy(BAL), energy(HOT)

# ---- part 2: the slides --------------------------------------------------------
# 8.1 the network and the energy model
says("m8-wsn", "19-1=18")
near("m8-range: node 9 to the sink", d(9, 1), 2.2, 1e-12)
chk("m8-range: (9,1) is not an arc", (9, 1) not in A and d(9, 1) > RMAX)
says("m8-range", "R_{\\max}=1.5", "$30$links", "$60$arcs", "$1.307$", "$1.216$", "$2.2$", "=1.7074", "=1.4798", "\\cos30^{\\circ}", "\\cos15^{\\circ}")
near("m8-range: d(2,8)^2 by the law of cosines", 1.2**2 + 2.2**2 - 2*1.2*2.2*math.cos(math.radians(30)), 1.7074, 5e-5)
near("m8-range: d(8,14)^2 by the law of cosines", 2.2**2 + 3.2**2 - 2*2.2*3.2*math.cos(math.radians(15)), 1.4798, 5e-5)
eq("e_tx over 1.2, 1.307, 1.216 (4 decimals)", tuple(round(etx(a), 4) for a in ((2, 1), (8, 2), (14, 8))), (50.0144, 50.0171, 50.0148))
eq("d^2 of the three lengths (4 decimals)", tuple(round(d(*a) ** 2, 4) for a in ((2, 1), (8, 2), (14, 8))), (1.44, 1.7074, 1.4798))
eq("m8-energy: amplifier term over 1.2", round(EPS * 1.2 ** 2, 10), 0.0144)
says("m8-energy", "e_{\\text{el}}=50", "\\varepsilon=0.01", "50+0.01\\cdot1.44=50.0144", "0.01\\cdot1.2^{2}=0.0144")
eq("m8-node-energy: E_2 under the balanced routing", round(EB[2], 6), 250.0432)
eq("m8-node-energy: 3 * 50.0144 and + 2 * 50", (round(3 * 50.0144, 6), round(3 * 50.0144 + 100, 6)), (150.0432, 250.0432))
says("m8-node-energy", "E_2=3\\cdot50.0144+2\\cdot50=150.0432+100=250.0432")
eq("m8-balance: node 2 sends 3, receives 2", (BAL[(2, 1)], BAL[(8, 2)] + BAL[(13, 2)]), (3, 2))
says("m8-balance", "3-2=1", "-(|V|-1)=-(19-1)=-18")
# one packet from node 14 on 14 -> 8 -> 2 -> 1
route = [(14, 8), (8, 2), (2, 1)]
amp = EPS * sum(d(*a) ** 2 for a in route)
eq("m8-ex-energy: route 14-8-2-1 is three arcs", all(a in A for a in route), True)
eq("m8-ex-energy: electronics, amplifier, total, sends only (4 decimals)",
   (3 * 50 + 2 * 50, round(amp, 4), round(250 + amp, 4), round(sum(etx(a) for a in route), 4)), (250, 0.0463, 250.0463, 150.0463))
says("m8-ex-energy", "50+0.01(1.4798)=50.0148", "50+0.01(1.7074)=50.0171", "50+0.01(1.44)=50.0144", "150.0463+100=250.0463")
eq("m8-ex-energy: the three sends and their sum (4 decimals)", [round(etx(a), 4) for a in [(14, 8), (8, 2), (2, 1)]] + [round(sum(etx(a) for a in [(14, 8), (8, 2), (2, 1)]), 4)], [50.0148, 50.0171, 50.0144, 150.0463])
eq("m8-ex-energy: total with two receives (4 decimals)", round(sum(etx(a) for a in [(14, 8), (8, 2), (2, 1)]) + 2 * EEL, 4), 250.0463)
eq("m8-ex-energy-b: 50k + 50(k-1) for k = 1, 2, 3", [50 * k + 50 * (k - 1) for k in (1, 2, 3)], [50, 150, 250])
says("m8-ex-energy-b", "50k+50(k-1)=100k-50", "150.0463")
chk("m8-ex-energy: every hop pays less than 0.02 to the amplifier", max(EPS * d(*a) ** 2 for a in A) < 0.02)

# 8.2 least total energy
mt = model('total', B1)
zt = solve(mt)
near("m8-ex-total: least total energy (HiGHS, nJ)", zt, 2700.553)
# the cheapest route of each packet: shortest paths with arc cost e_tx + e_rx (none into the sink)
import heapq
def cheapest(s):
    dist = {s: 0.0}; q = [(0.0, s)]
    while q:
        c, u = heapq.heappop(q)
        if c > dist.get(u, 1e18): continue
        for i, j in A:
            if i == u:
                w = etx((i, j)) + (EEL if j != 1 else 0)
                if c + w < dist.get(j, 1e18):
                    dist[j] = c + w; heapq.heappush(q, (c + w, j))
    return dist[1]
cr = sum(cheapest(v) for v in NS)
near("m8-ex-total: sum of the cheapest routes = the LP optimum", cr, zt, 1e-7)
parts = {r: round(sum(d(*a) ** 2 for a in [(14, 8), (8, 2), (2, 1)][3 - r:]), 4) for r in (1, 2, 3)}
eq("m8-ex-total: d^2 sums of a ring-1, ring-2, ring-3 route", (parts[1], parts[2], parts[3]), (1.44, 3.1474, 4.6272))
eq("m8-ex-total: electronics 6(50 + 150 + 250)", 6 * (50 + 150 + 250), 2700)
eq("m8-ex-total: amplifier 0.06 * 9.2146", round(0.06 * (1.44 + 3.1474 + 4.6272), 3), 0.553)
eq("m8-ex-total: the receive charge at the sink", 18 * 50, 900)
lo, hi = zip(*[face(mt, frow(a)) for a in A])
eq("m8-ex-total: no arc carries more than 5 at any least-total optimum, every B1 at least 11", (round(max(hi), 6), min(B1.values())), (5.0, 11))
says("m8-ex-total", "6(50+150+250)", "6(450)=2700", "$11$", "$5$")
says("m8-ex-total-b", "0.06(1.44+3.1474+4.6272)", "0.06(9.2146)", "z^{*}=2700+0.553=2700.553", "2.701", "18\\cdot50=900", "1.4798+1.7074+1.44=4.6272")
eq("m8-ex-total-b: 1.44 + 3.1474 + 4.6272", round(1.44 + 3.1474 + 4.6272, 4), 9.2146)
cheap = sorted(round(cheapest(v), 6) for v in NS)
eq("m8-ex-total-b: the six nodes of each ring have the same cheapest route cost", [len(set(cheap[6 * r:6 * r + 6])) for r in range(3)], [1, 1, 1])
# the hotspot routing: feasible, least total, and the range of a ring-1 node over the optimal face
chk("m8-hotspot: the hotspot routing is feasible", feasible(HOT, B=B1))
near("m8-hotspot: its total is the least total", sum(EH.values()), zt, 1e-7)
eq("m8-hotspot: E at 2, 4, 6 and at 3, 5, 7", (round(EH[2], 4), round(EH[3], 4)), (450.072, 50.0144))
r1 = [face(mt, erow(v)) for v in (2, 3, 4, 5, 6, 7)]
eq("m8-hotspot: a ring-1 node over the least-total optima, least and largest", (round(min(x for x, _ in r1), 3), round(max(y for _, y in r1), 3)), (50.014, 450.072))
says("m8-hotspot", "450.072", "50.0144", "5\\cdot50.0144+4\\cdot50=450.072")
near("m8-hotspot: 5 sends and 4 receives at node 2", 5 * 50.0144 + 4 * 50, 450.072, 1e-9)
# 8.2 min-max
mm = model('minmax', B1)
zm = solve(mm)
eq("m8-ex-minmax: min-max energy (HiGHS, 4 decimals)", round(zm, 4), 250.0432)
eq("m8-ex-minmax: least cost of a send from ring 1", round(min(etx(a) for a in A if ring(a[0]) == 1), 6), 50.0144)
eq("m8-ex-minmax: packets ring 1 receives from rings 2 and 3", len([v for v in NS if ring(v) > 1]), 12)
eq("m8-ex-minmax: the bound 18 * 50.0144 + 12 * 50 and its sixth", (round(18 * 50.0144 + 600, 4), round((18 * 50.0144 + 600) / 6, 4)), (1500.2592, 250.0432))
chk("m8-ex-minmax: the balanced routing is feasible", feasible(BAL, B=B1))
eq("m8-ex-minmax: the balanced routing at ring 1, its peak and its total", (round(EB[2], 4), round(max(EB.values()), 4), round(sum(EB.values()), 3)), (250.0432, 250.0432, 2700.553))
says("m8-ex-minmax", "18\\cdot50.0144+12\\cdot50=1500.2592", "1500.2592/6=250.0432", "E_i=3\\cdot50.0144+2\\cdot50=250.0432", "E^{*}=250.0432", "0.250", "2700.553")
says("m8-minmax", "450.072", "E=500")
says("m8-ex-energy", "1.4798", "1.7074", "1.44")

# 8.3 lifetime
ml = model('life', B1, 10 ** 6)
zl = solve(ml)
near("m8-life: T* (HiGHS)", zl, 3999.309)
near("m8-life-lp: T* = E0 / E* = 10^6 / 250.0432", 10 ** 6 / 250.0432, 3999.309)
near("m8-life: f_21 = 3 T*", 3 * zl, 11998, 0.5)
says("m8-life", "11998", "3999.309")
says("m8-life-lp", "f_{ij}\\le T\\,B_{ij}", "g_{ij}\\le B_{ij}", "10^{6}/250.0432=3999.309", "E^{*}=250.0432", "round$4000$")
# ring-1 batteries are tight in every optimum, a ring-2 battery is not
tl = [face(ml, erow(v))[0] for v in (2, 3, 4, 5, 6, 7)]
chk("m8-ex-life: every ring-1 battery row is tight at every optimum", all(abs(x - 10 ** 6) < 1e-5 * 10 ** 6 for x in tl), tl)
chk("m8-ex-life: a ring-2 battery row is slack at some optimum", face(ml, erow(8))[0] < 10 ** 6 - 1)
eq("m8-ex-life: lifetime energy of ring 1, 2, 3 under the balanced routing (mJ, 1 decimal)",
   tuple(round(EB[v] * zl / 1e6, 1) for v in (2, 8, 14)), (1.0, 0.6, 0.2))
eq("m8-ex-life: the units slip 1 / 250.0432 (3 decimals)", round(1 / 250.0432, 3), 0.004)
eq("m8-ex-life: B_21 at least 11", B1[(2, 1)] >= 11, True)
says("m8-ex-life", "T^{*}=E_0/E^{*}=10^{6}/250.0432=3999.309", "10^{6}")
says("m8-ex-life-b", "f_{2,1}=3T^{*}=3(3999.309)\\approx11998", "E_2=T^{*}\\cdot250.0432=10^{6}", "11T^{*}", "T^{*}=0.004")
eq("m8-ex-life-b: f_21 = 3 T* from the LP lifetime", round(3 * zl), 11998)
chk("m8-ex-total: an extra hop (100 nJ) outweighs any amplifier part (< 0.05 nJ per route)", max(EPS * sum(d(*a) ** 2 for a in [(14, 8), (8, 2), (2, 1)][3 - r:]) for r in (1, 2, 3)) < 0.05)
# 8.3 throughput
mth = model('thr', B2, 150)
zth = solve(mth)
eq("m8-ex-thr: lambda* (HiGHS, 4 decimals) and (|V|-1) lambda* (3 decimals)", (round(zth, 4), round(18 * zth, 3)), (0.4545, 8.181))
eq("m8-thr / m8-ex-thr: sink-arc bandwidths from 2..7", tuple(B2[(v, 1)] for v in (2, 3, 4, 5, 6, 7)), (1, 2, 2, 2, 1, 1))
eq("m8-ex-thr: sink intake 1+2+2+2+1+1", sum(B2[(v, 1)] for v in (2, 3, 4, 5, 6, 7)), 9)
lam = Fr(15, 2) / Fr(33, 2)
eq("m8-ex-thr: 18 lam <= 3 + 3(1.5 + 0.5 lam) gives lam <= 5/11", lam, Fr(5, 11))
chk("m8-ex-thr: the bound holds and the solver is slightly below it", zth <= float(lam) + 1e-12 and float(lam) - zth < 1e-4)
eq("m8-ex-thr: 5/11 (4 decimals)", round(5 / 11, 4), 0.4545)
eq("m8-ex-thr: least send cost is at least 50", min(etx(a) for a in A) >= 50, True)
mb = dict(mth); mb.pop('E0'); mb['E0'] = 10 ** 9
me = dict(mth); me['B'] = {}
eq("m8-ex-thr: bandwidth alone, budget alone (3 and 1 decimals)", (round(solve(mb), 3), round(solve(me), 1)), (0.5, 0.6))
t5 = [face(mth, erow(v)) for v in (3, 4, 5)]
chk("m8-ex-thr: nodes 3, 4, 5 sit at the budget 150 at every optimum", all(abs(x - 150) < 1e-4 and abs(y - 150) < 1e-4 for x, y in t5), t5)
says("m8-ex-thr", "18\\lambda\\le3+3(1.5+0.5\\lambda)", "\\lambda\\le5/11", "\\text{out}_k\\le1.5+0.5\\lambda", "100\\text{out}_k-50\\lambda",
     "\\lambda^{*}=0.4545", "(|V|-1)\\lambda^{*}=8.181", "\\lambda=0.5", "0.6", "18\\lambda\\le9")
says("m8-thr", "18\\cdot0.5=9")
# 8.3 hop count
mh = model('hop', B3, 350)
eq("m8-ex-hop: H* (HiGHS)", round(solve(mh), 9), 36)
eq("m8-hop: 6*1 + 6*2 + 6*3", 6 * 1 + 6 * 2 + 6 * 3, 36)
chk("m8-ex-hop: the balanced routing meets B3 and the budget 350", feasible(BAL, B=B3, E0=350) and max(BAL.values()) <= min(B3.values()))
eq("m8-ex-hop: hops of the balanced routing, per packet", (sum(BAL.values()), sum(BAL.values()) / 18), (36, 2.0))
eq("m8-ex-hop: node 6 at most, over the 36-hop optima", round(face(mh, erow(6))[1], 6), 350.0)
says("m8-ex-hop", "6\\cdot1+6\\cdot2+6\\cdot3=36", "H^{*}=36", "36/18=2", "250.0432\\le350", "f_{ij}\\le3\\le B_{ij}", "$350$nJ")
says("m8-hop", "6\\cdot1+6\\cdot2+6\\cdot3=36")
# 8.4 and 8.5
mi = model('hop', B3, 100)
eq("m8-status: hop count with E0 = 100 is infeasible", wirelesscheck.solve(mi)[0], 'infeasible')
eq("m8-status: throughput with E0 = 100 is optimal (lambda = 0 is feasible)", wirelesscheck.solve(model('thr', B2, 100))[0], 'optimal')
eq("m8-status: ring 1 needs 1500.2592 against 6 * 100", 1500.2592 > 6 * 100, True)
says("m8-status", "E_0=100", "250.0432")
eq("m8-ex-paper: nodes, arcs, longest arc, B1 range", (len(POS), len(A), round(max(d(*a) for a in A), 3), min(B1.values()), max(B1.values())), (19, 60, 1.307, 11, 25))
says("m8-ex-paper", "$19$,$60$", "$1.2$to$1.307$,$1.5$", "$50$,$0.01$", "$10^{6}$,$11$to$25$")
says("m8-reproduce-b", "10^{6}\\text{nJ}")
says("m8-total", "60+18=78")
# quick check and recall deck
eq("m8-quick: doubling d with alpha = 2", Fr(2) ** 2, 4)
eq("m8-quick: receive one packet and send it to the sink (4 decimals)", round(EEL + etx((2, 1)), 4), 100.0144)
says("m8-quick", "50+50.0144=100.0144")
# the recall deck and figure labels are drawn by functions, so their text is read from the scene file itself
SRC = open(SWAP.get('88_scenes_m8.js', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'build', 'src', '88_scenes_m8.js'))).read()
DECK = modelcheck.norm(SRC[SRC.index("id:'m8-synth'"):SRC.index("id:'m8-lab-wireless'")].replace('\\\\', '\\'))
for s in ["2700.553", "450.072$against$50.0144", "1500.2592/6=250.0432", "10^{6}/250.0432=3999.309", "\\lambda^{*}=0.4545", "50.0144$nJover$d=1.2"]:
    chk(f"m8-synth deck states {s}", modelcheck.norm(s) in DECK)
for lab in ["'14-8':'50.0148'", "'8-2':'50.0171'", "'2-1':'50.0144'", "'2-8':'1.307'", "'8-14':'1.216'",
            "'2-1':'1', '3-1':'2', '4-1':'2', '5-1':'2', '6-1':'1', '7-1':'1'"]:
    chk(f"figure labels in the scene file: {lab}", lab in SRC)

says("m8-reproduce-b", "250.0432")
# the notes chapter states the same results and none of the spoke's
NSRC = modelcheck.norm(open(SWAP.get('c8.js', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'notes', 'src', 'c8.js'))).read().replace('\\\\', '\\'))
for s in ["2700.553", "250.0432", "1500.2592", "3999.309", "0.4545", "8.181", "5/11", "450.072", "50.0144", "250.0463", "11998", "H^{*}=36"]:
    chk(f"notes c8 state {s}", s in NSRC)
# the stepwise examples of the notes, each value tied to its computation
for s, ok in [("50+0.01(1.4798)=50.0148", round(50 + EPS * 1.4798, 4) == 50.0148), ("50+0.01(1.7074)=50.0171", round(50 + EPS * 1.7074, 4) == 50.0171),
              ("50+0.01(1.44)=50.0144", round(50 + EPS * 1.44, 4) == 50.0144), ("150.0463+100=250.0463", round(250 + amp, 4) == 250.0463),
              ("6(450)=2700", 6 * (50 + 150 + 250) == 2700), ("3T^{*}=3(3999.309)\\approx11998", round(3 * zl) == 11998),
              ("=1\\text{mJ}=10^{6}\\text{nJ}", True)]:
    chk(f"notes c8 state {s}, true for the data", ok and s in NSRC)
for s in ["270/27", "x=0.6", "13.5", "H^{*}=2.5", "E^{*}=27"]:
    chk(f"notes c8 no longer state {s}", s not in NSRC)

# the routings the figures draw: the page's own BAL and HOT against the ones written out here
JS19 = r"""
const fs=require('fs'), vm=require('vm');
const any=new Proxy(function(){}, {get:(t,k)=>k===Symbol.toPrimitive?()=>'':any, apply:()=>any});
const ctx={console, Math, JSON, Object, Array, String, Number, Set, Map, PLOT:any, APP:any, LABS:{KIT:{M:x=>x, GH:()=>v=>v}}};
ctx.window=ctx; vm.createContext(ctx); vm.runInContext(fs.readFileSync(process.argv[1],'utf8'), ctx);
const W=ctx.NET8.W19; console.log(JSON.stringify({BAL:W.BAL, HOT:W.HOT}));
"""
LABF = SWAP.get('77_labs_m8.js', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'build', 'src', '77_labs_m8.js'))
PG = json.loads(subprocess.check_output(['node', '-e', JS19, LABF]))
tod = lambda f: {tuple(map(int, k.split('-'))): v for k, v in f.items()}
eq("the balanced routing the figures draw", tod(PG['BAL']), BAL)
eq("the hotspot routing the figure draws", tod(PG['HOT']), HOT)
for sid, use in (("m8-node-energy", "f:G.BAL"), ("m8-ex-total", "f:G.BAL"), ("m8-hotspot", "G.energy(G.HOT)"), ("m8-ex-minmax", "f:G.BAL"),
                 ("m8-life", "scale(G.BAL, O.life)"), ("m8-ex-hop", "G.energy(G.BAL)")):
    seg = SRC[SRC.index(f"id:'{sid}'"):]
    seg = seg[:seg.index("\n{ id:")] if "\n{ id:" in seg else seg
    chk(f"{sid} draws {use}", use in seg)

# the answer key of every prediction card: the marked choice is the one the numbers give
import re
ASK = {m.group(1): (re.findall(r"'((?:[^'\\]|\\.)*)'", m.group(2)), int(m.group(3)))
       for m in re.finditer(r"ask:\{key:'([\w-]+)'(?:, q:'(?:[^'\\]|\\.)*')?, choices:\[(.*?)\], answer:(\d)", SRC, re.S)}
WANT = {'m8-wsn': f'${len(NS)}$', 'm8-range': 'No' if d(9, 1) > RMAX else 'Yes', 'm8-energy': f'${round(EPS * 1.44, 4)}$ nJ',
        'm8-node-energy': f'${round(EB[2], 4)}$', 'm8-balance': f'$-{len(NS)}$', 'm8-ex-energy': 'The electronics', 'm8-ex-energy-b': f'${50 * 2 + 50 * 1}$ nJ',
        'm8-total': f'${len(A) + len(NS)}$', 'm8-ex-total': 'No' if max(hi) < min(B1.values()) else 'Yes', 'm8-ex-total-b': f'${round(6 * EPS, 2)}$',
        'm8-hotspot': 'Nodes $2,4,6$', 'm8-minmax': f'Yes, to ${round(EH[2], 3)}$', 'm8-ex-minmax': 'The ring-1 nodes',
        'm8-life': 'Packets over the lifetime', 'm8-life-lp': f'${math.floor(10 ** 6 / 250.0432)}$', 'm8-ex-life': 'The six ring-1 rows', 'm8-ex-life-b': f'About ${round(3 * 10 ** 6 / 250.0432, -3):.0f}$',
        'm8-thr': f'${int(18 * 0.5)}$', 'm8-ex-thr': 'No' if sum(B2[(v, 1)] for v in range(2, 8)) < 18 else 'Yes',
        'm8-hop': f'${6 * 1 + 6 * 2 + 6 * 3}$', 'm8-ex-hop': 'No', 'm8-side': 'A mixed-integer program', 'm8-solvers': 'Branch and bound',
        'm8-modelling': 'The sets and parameters', 'm8-status': 'Optimal', 'm8-paper': 'Mark $E_0$ as missing', 'm8-ex-paper': 'A variable',
        'm8-reproduce': 'Find the difference first', 'm8-reproduce-b': '$10^{6}$', 'm8-qc0': '$4$', 'm8-qc1': f'${round(EEL + etx((2, 1)), 4)}$',
        'm8-qc2': 'a linear program', 'm8-qc3': '$2$', 'm8-qc4': 'a shortest route', 'm8-qc5': 'not proved optimal'}
eq("every prediction card has a known answer", sorted(ASK), sorted(WANT))
for k, (ch, ans) in sorted(ASK.items()):
    got = ch[ans].replace('\\\\', '\\') if ans < len(ch) else None
    chk(f"{k}: the marked answer is {WANT.get(k)}", got == WANT.get(k), f"marked {got}")

# every decimal the notes write is a value computed here (drawing code left out)
NBODY = open(SWAP.get('c8.js', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'notes', 'src', 'c8.js'))).read()
NBODY = NBODY[NBODY.index("{t:'h2'"):]
OK = {round(x, n) for x, n in [
    (1 / 250.0432, 3), (EPS, 2), (0.02, 2), (amp, 4), (0.06, 2), (0.25, 2), (zth, 4), (0.5, 1), (0.06 * 9.2146, 3), (150 / 250.0432, 4),
    (1.2, 1), (d(8, 14), 3), (d(2, 8), 3), (1.44, 2), (d(8, 14) ** 2, 4), (RMAX, 1), (d(2, 8) ** 2, 4), (2.2, 1), (zt / 1000, 3),
    (parts[2], 4), (3.2, 1), (2.64 * math.sqrt(3), 4), (parts[3], 4), (1.44 + 4.84, 2), (7.5, 1), (18 * zth, 3),
    (14.08 * math.cos(math.radians(15)), 4), (4.84 + 10.24, 2), (16.5, 1), (etx((2, 1)), 4), (etx((14, 8)), 4), (etx((8, 2)), 4),
    (EB[8], 4), (3 * 50.0144, 4), (sum(etx(a) for a in route), 4), (EB[14] * zl / 1000, 2), (EB[2], 4), (250 + amp, 4),
    (5 * 50.0144, 4), (EH[2], 3), (EB[8] * zl / 1000, 2), (18 * 50.0144, 4), (1500.2592, 4), (zt, 3), (zl, 3)]}
ND = {float(x) for x in re.findall(r'(?<![\w.])\d+\.\d+(?![\w.])', NBODY)} - {8.1, 8.2, 8.3, 8.4, 8.5, 8.6}
extra = sorted(x for x in ND if x not in OK)
chk(f"notes c8: every decimal ({len(ND)}) is a value computed here", not extra, f"not computed: {extra}")

# ---- the laboratory network (two rings, its own energy model) ----------------
RPOS = {"S": (0, 0), "A": pol(1, 90), "B": pol(1, 210), "C": pol(1, 330), "D": pol(2, 90), "E": pol(2, 210), "F": pol(2, 330)}
rd = lambda i, j: math.dist(RPOS[i], RPOS[j])
ARCS = sorted(i + j for i in RPOS for j in RPOS if i != j and i != "S" and rd(i, j) <= 2 + 1e-9 and rd(j, "S") < rd(i, "S") - 1e-9)
eq("laboratory network: arcs within range 2 that end nearer the sink", ARCS, ["AS", "BS", "CS", "DA", "DS", "EB", "ES", "FC", "FS"])
lab_arcs = sorted(a[0] + a[1] for a in labs[0]['checks'][0]['model']['arcs'])
eq("the laboratory network carries exactly those arcs", lab_arcs, ARCS)
LSRC = open(SWAP.get('77_labs_m8.js', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'build', 'src', '77_labs_m8.js'))).read()
chk("the laboratory states its own energy model 5 + 10 d^alpha and 5", "$e^{\\\\text{tx}}(d)=5+10\\\\,d^{\\\\alpha}$ and $e^{\\\\text{rx}}=5$" in LSRC)

# ---- part 3: the laboratory's own solver path against HiGHS ---------------------
JS = r"""
const fs=require('fs'), vm=require('vm'), path=require('path');
const [root, labFile]=process.argv.slice(1), src=path.join(root,'build','src');
const any=new Proxy(function(){}, {get:(t,k)=>k===Symbol.toPrimitive?()=>'':any, apply:()=>any});
const ctx={console, Math, JSON, Object, Array, String, Number, Set, Map, PLOT:any, APP:any,
  LABS:{KIT:{M:x=>x, F:x=>x, GH:()=>v=>v, T:x=>x, el:any}}};
ctx.window=ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(src,'41_lp.js'),'utf8'), ctx);
vm.runInContext(fs.readFileSync(labFile,'utf8'), ctx);
const out=[];
for(const [obj,E0] of [['total',null],['minmax',null],['life',270],['thr',13.5],['hop',30],['hop',20],['thr',40]])
  for(const alpha of [2,3,4]){ const r=vm.runInContext('LABS.W8.run', ctx)({obj, alpha, E0});
    out.push({obj, alpha, E0, status:r.status, z:r.z, f:r.f || null}); }
console.log(JSON.stringify(out));
"""
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LAB = SWAP.get('77_labs_m8.js', os.path.join(ROOT, 'build', 'src', '77_labs_m8.js'))
runs = json.loads(subprocess.check_output(['node', '-e', JS, ROOT, LAB]))
ring = labs[0]['checks'][0]['model']
def lab_feasible(r, tol=1e-7):
    """Recompute balance, node energies and the objective from the flows the lab returned."""
    f = {i + j: float(r['f'].get(i + j, 0)) for i, j, _ in ring['arcs']}
    if min(f.values()) < -tol:
        return False, 'negative flow', None
    # the rate every node sends: 1 a round, T over the lifetime, lambda in the throughput model
    rate = r['z'] if r['obj'] in ('life', 'thr') else 1
    E = {v: 0.0 for v in ring['nodes']}
    for i, j, d in ring['arcs']:
        E[i] += (5 + 10 * float(d) ** r['alpha']) * f[i + j]
        if j != ring['sink']:
            E[j] += 5 * f[i + j]
    for v in ring['nodes']:
        net = sum(f[i + j] for i, j, _ in ring['arcs'] if i == v) - sum(f[i + j] for i, j, _ in ring['arcs'] if j == v)
        if abs(net - rate) > tol:
            return False, f'balance at {v}: {net} != {rate}', None
    if r['E0'] is not None and max(E.values()) > r['E0'] + tol:
        return False, f'energy above E0: {max(E.values())}', None
    if r['obj'] == 'thr' and rate > 1 + tol:
        return False, 'lambda above 1', None
    # the objective the flows give
    zf = {'total': sum(E.values()), 'minmax': max(E.values()), 'life': rate, 'thr': rate, 'hop': sum(f.values())}[r['obj']]
    return True, '', zf
for r in runs:
    m = dict(ring, obj=r['obj'], alpha=r['alpha'])
    if r['E0'] is not None:
        m['E0'] = r['E0']
    st, z, *_ = wirelesscheck.solve(m)
    tag = f"{r['obj']}, alpha {r['alpha']}, E0 {r['E0']}"
    ok = st == r['status'] and (st != 'optimal' or abs(z - r.get('z', 1e99)) < 1e-7 * max(1, abs(z)))
    chk(f"W8 lab solver = HiGHS: {tag}: {st} {round(z, 6) if z is not None else ''}", ok, f"lab: {r['status']} {r.get('z')}")
    if st == 'optimal':
        # the lab's own flows must be feasible and reach the optimum; a tie in flows is allowed
        good, why, zf = (lab_feasible(r) if r.get('f') else (False, 'no flows returned', None))
        chk(f"W8 lab flows feasible and optimal: {tag}", good and abs(zf - z) < 1e-6 * max(1, abs(z)), why or f"objective from flows {zf}")
eq("W8 size: variables (9 flows + 1) and the most rows (6 + 6 + 1)", (len(ARCS) + 1, 6 + 6 + 1), (10, 13))

# term-project rubric: the six weights read from the slide cards add up to the stated total, and the notes table matches
import re
_sc = SRC[SRC.index("id:'m8-project'"):SRC.index("id:'m8-quick'")]
_w = {k: int(v) for k, v in re.findall(r"head:'([^'·]+?) · \$(\d+)\$'", _sc)}
eq("m8-project: six criteria and their weights sum to the 100 the lede states", (len(_w), sum(_w.values()), "add up to $100$" in _sc), (6, 100, True))
_w['Total'] = 100
_nt = dict(re.findall(r"\['([A-Z][a-z]+(?: [a-z]+)*)','\$(\d+)\$'", NBODY[NBODY.index("The term-project rubric"):]))
eq("notes c8: rubric table has the same criteria and weights as the slide", {k: int(v) for k, v in _nt.items()}, _w)

print(f"\n{len(P)} passed, {len(F)} failed")
sys.exit(1 if F else 0)
