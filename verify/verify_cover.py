#!/usr/bin/env python3
"""Recompute every number Figure 1 of the cover page states (web/fig.js).

Figure 1 is a sensor network that sends one packet per sensor per round to a
base station. It compares shortest-path routing with the max-lifetime linear
program. The data block of web/fig.js (between /*DATA*/ and /*END*/) holds the
field, the energy model, the shortest-path tree and the LP flows; this script
reads it, solves both routings again and compares.

The LP is solved in two stages: first the longest lifetime, then, at that
lifetime, the least total energy, so that no flow is spent on a cycle. The
second stage must have a unique optimum, or the drawn flows would be arbitrary.

Run with the project venv:   cd verify && ../.venv/bin/python verify_cover.py
Print a fresh data block:    ../.venv/bin/python verify_cover.py --emit"""
import heapq, json, math, os, re, sys
import numpy as np
from scipy.optimize import linprog

HERE = os.path.dirname(os.path.abspath(__file__))
FIG = os.path.join(HERE, '..', 'web', 'fig.js')
INDEX = os.path.join(HERE, '..', 'web', 'index.html')

P, F = [], []
def chk(name, ok, msg=''):
    """Record and print one PASS/FAIL line."""
    (P if ok else F).append(name)
    print(("PASS  " if ok else "FAIL  ") + name + ("" if ok else "\n      " + str(msg)))

# ---- the data block of fig.js -------------------------------------------------
src = open(FIG, encoding='utf8').read()
D = json.loads(re.search(r'/\*DATA\*/(.*?)/\*END\*/', src, re.S).group(1))
M = D['model']
nodes = [tuple(p) for p in D['sensors']] + [tuple(D['sink'])]  # the sink is the last node
N = len(D['sensors']); SINK = N

dist = lambda i, j: math.dist(nodes[i], nodes[j])
etx = lambda i, j: M['Eelec'] + M['eps'] * dist(i, j) ** M['alpha']   # energy to send one packet
erx = lambda j: 0 if j == SINK else M['Erx']                           # energy to receive one (the sink is mains-powered)
arcs = [(i, j) for i in range(N) for j in range(N + 1) if i != j and dist(i, j) <= M['range']]

# ---- shortest-path routing: each packet takes its least-energy route ------------
cost = {(i, j): etx(i, j) + erx(j) for i, j in arcs}
best = [math.inf] * (N + 1); nxt = [None] * (N + 1); best[SINK] = 0
pq = [(0.0, SINK)]
while pq:                                    # Dijkstra from the sink, over reversed arcs
    c, v = heapq.heappop(pq)
    if c > best[v]: continue
    for (i, j) in arcs:
        if j == v and c + cost[i, j] < best[i]:
            best[i] = c + cost[i, j]; nxt[i] = j; heapq.heappush(pq, (best[i], i))
sp_load = [0.0] * N                          # energy each sensor spends per round
relays = [set() for _ in range(N)]           # sensors whose packets pass through each sensor
for s in range(N):
    v = s
    while v != SINK:
        u = nxt[v]; sp_load[v] += etx(v, u)
        if u != SINK: sp_load[u] += erx(u); relays[u].add(s)
        v = u
sp_life = [M['E0'] / e for e in sp_load]
T_sp = min(sp_life); first = sp_life.index(T_sp)

# ---- the max-lifetime LP, per round: g = packets per round on each arc ------------
A = len(arcs)
Aeq = np.zeros((N, A + 1)); beq = np.ones(N)   # out - in = 1 packet of its own per round
Aen = np.zeros((N, A + 1))                     # energy per round of each sensor
for k, (i, j) in enumerate(arcs):
    Aeq[i, k] += 1
    if j != SINK: Aeq[j, k] -= 1
    Aen[i, k] += etx(i, j)
    if j != SINK: Aen[j, k] += erx(j)
Aub = Aen.copy(); Aub[:, -1] = -1              # energy per round <= m for every sensor
c1 = np.zeros(A + 1); c1[-1] = 1              # stage 1: minimize the largest energy per round m
r1 = linprog(c1, A_ub=Aub, b_ub=np.zeros(N), A_eq=Aeq, b_eq=beq, method='highs')
m_star = r1.x[-1]; T_lp = M['E0'] / m_star    # the lifetime is the battery over the worst drain

c2 = np.append(Aen.sum(0)[:A], 0)             # stage 2: least total energy at that m
bnd = [(0, None)] * A + [(m_star, m_star * (1 + 1e-12))]
r2 = linprog(c2, A_ub=Aub, b_ub=np.zeros(N), A_eq=Aeq, b_eq=beq, bounds=bnd, method='highs')
g = r2.x[:A]; tot = r2.fun

if '--emit' in sys.argv:                       # print the data block for fig.js
    out = dict(D, sp=nxt[:N], lp=[[i, j, float('%.10g' % g[k])] for k, (i, j) in enumerate(arcs) if g[k] > 1e-9])
    print(json.dumps(out, separators=(',', ':'))); sys.exit()

# ---- checks against the data block ---------------------------------------------------
chk("every sensor reaches the sink", all(n is not None for n in nxt[:N]))
chk("stored shortest-path tree matches", nxt[:N] == D['sp'], f"got {nxt[:N]}")
chk("stage 1 and stage 2 solved", r1.status == 0 and r2.status == 0)

# uniqueness of stage 2: every arc flow has the same min and max over the optimal face
face_ub = np.vstack([Aub, c2[None, :]]); face_b = np.append(np.zeros(N), tot * (1 + 1e-10) + 1e-9)
spread = 0.0
for k in range(A):
    e = np.zeros(A + 1); e[k] = 1
    lo = linprog(e, A_ub=face_ub, b_ub=face_b, A_eq=Aeq, b_eq=beq, bounds=bnd, method='highs').fun
    hi = -linprog(-e, A_ub=face_ub, b_ub=face_b, A_eq=Aeq, b_eq=beq, bounds=bnd, method='highs').fun
    spread = max(spread, hi - lo)
chk("stage 2 optimum is unique (largest arc spread < 1e-6)", spread < 1e-6, f"spread {spread}")

stored = {(i, j): f for i, j, f in D['lp']}
diff = max(abs(stored.get(a, 0.0) - g[k]) for k, a in enumerate(arcs))
chk("stored LP flows match (max diff < 1e-6)", diff < 1e-6 and set(stored) <= set(arcs), f"diff {diff}")

# the drain the figure computes from the stored flows
drain = [0.0] * N
for (i, j), f in stored.items():
    drain[i] += etx(i, j) * f
    if j != SINK: drain[j] += erx(j) * f
empty = [i for i in range(N) if abs(drain[i] - m_star) < 1e-6 * m_star]

# ---- the numbers the cover states ---------------------------------------------------------
def says(*s):
    """Each phrase appears on the cover page or in the figure."""
    page = open(INDEX, encoding='utf8').read() + src
    for t in s: chk(f"cover states '{t}'", t in page)

chk(f"shortest path: first empty at round {T_sp:.6g} = 1000", abs(T_sp - 1000) < 1e-9)
chk(f"the first empty sensor is n{first + 1}, next to the sink", nxt[first] == SINK)
chk(f"n{first + 1} relays the packets of {len(relays[first])} = 9 other sensors", len(relays[first]) == 9)
chk(f"LP lifetime {T_lp:.6f} rounds to 2190", round(T_lp) == 2190)
chk(f"lifetime ratio {T_lp / T_sp:.4f} rounds to 2.19", round(T_lp / T_sp, 2) == 2.19)
chk(f"{len(empty)} of {N} sensors empty together at the LP lifetime = 7", len(empty) == 7)
chk("number of sensors = 12", N == 12)
says("round 1,000", "2,190", "2.19", "Seven sensors", "nine other sensors", "Twelve")

# the PDF cover art draws the same network from a copy of the data block
art = open(os.path.join(HERE, '..', 'notes', 'src', 'render.js'), encoding='utf8').read()
m = re.search(r'/\*DATA\*/(.*?)/\*END\*/', art, re.S)
chk("PDF cover art (notes/src/render.js) carries the same data block", bool(m) and json.loads(m.group(1)) == D)

print(f"\n{len(P)} passed, {len(F)} failed")
sys.exit(1 if F else 0)
