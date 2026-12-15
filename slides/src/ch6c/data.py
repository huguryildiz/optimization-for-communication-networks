"""The 19-node wireless network of the Ch. 6c deck: the same data as site module M8 (NET8.W19).
Sink 1 at the centre; ring 1 = nodes 2-7 (radius 1.2, angles 0+60k), ring 2 = 8-13 (2.2, 30+60k),
ring 3 = 14-19 (3.2, 15+60k). An arc joins every ordered pair within R = 1.5.
Energy (nJ per packet): e_tx = 50 + 0.01 d^2, e_rx = 50; the sink spends nothing."""
import math

EEL, EPS, ALPHA, RMAX = 50.0, 0.01, 2, 1.5      # electronics, amplifier, path-loss exponent, range
SINK = 1
POL = {1: (0.0, 0.0)}                            # node -> (radius, angle in degrees)
for k in range(6):
    POL[2 + k] = (1.2, 60 * k); POL[8 + k] = (2.2, 30 + 60 * k); POL[14 + k] = (3.2, 15 + 60 * k)
V = list(range(1, 20))                           # all nodes
NS = [v for v in V if v != SINK]                 # the 18 nodes that make packets

def xy(v):
    """Position of node v in distance units."""
    r, a = POL[v]; return (r * math.cos(math.radians(a)), r * math.sin(math.radians(a)))

def dist(i, j):
    """Euclidean distance between nodes i and j."""
    p, q = xy(i), xy(j); return math.hypot(p[0] - q[0], p[1] - q[1])

def ring(v):
    """Ring of node v (0 for the sink)."""
    return 0 if v == 1 else 1 if v <= 7 else 2 if v <= 13 else 3

# every ordered pair within range, sorted by tail then head (the site's order)
ARCS = [(i, j) for i in V for j in V if i != j and dist(i, j) <= RMAX + 1e-9]
D = {a: dist(*a) for a in ARCS}
ETX = {a: EEL + EPS * D[a] ** ALPHA for a in ARCS}   # transmit energy of one packet on arc a

# bandwidth tables of the site, in the order of ARCS (packets a round)
B1 = {a: ord(c) - 87 for a, c in zip(ARCS, 'cpocnkhknnhjemdnkbcbbjdljbdbgjefcbldchcbhgmnnefoddlcghbpkojf')}
B2 = {a: int(c) for a, c in zip(ARCS, '122122122212121221111212211112111121111111222112112111122221')}
B3 = {a: int(c) for a, c in zip(ARCS, '554533345335343435335335535345553534335354453353334435345553')}

def energy(f):
    """Energy of each non-sink node under flows f {arc: packets}."""
    E = {v: 0.0 for v in NS}
    for (i, j), x in f.items():
        if x == 0: continue
        E[i] += ETX[(i, j)] * x
        if j != SINK: E[j] += EEL * x
    return E
