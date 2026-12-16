"""Figures of the Ch. 6a deck, drawn as static SVG with kit.Graph. Data from data.py, runs from algo.py."""
import math
from kit import Graph, COL, FONT, esc, tw
from data import *
from algo import *

INF = '∞'
TAG8 = {'A': (0, -42), 'B': (0, -40), 'C': (0, 58), 'D': (0, -46), 'E': (66, 8), 'F': (0, -40), 'G': (34, 58), 'H': (0, -40)}
TAG7 = {'A': (0, -42), 'B': (0, -40), 'C': (0, 58), 'D': (0, -40), 'E': (0, 58), 'F': (0, -40), 'G': (0, 58)}

def plain(G, k=1.15, aria='', dirs=False, labels=True, pad=(30, 30, 30, 30), **kw):
    g = Graph(G['nodes'], k, pad, aria=aria, **kw)
    for u, v, w in (G.get('arcs') or G['edges']):
        g.edge(u, v, w if labels else None, dir=dirs)
    for n in G['nodes']: g.node(n)
    return g.svg()

# ------------------------------------------------------------------ section 1
def kinds():
    """A graph and a digraph on five nodes, side by side."""
    nodes = {}
    for G, s, x0 in ((K5G, '1', 0), (K5D, '2', 340)):
        for n, (x, y) in G['nodes'].items(): nodes[n + s] = (x0 + x * 0.46, 30 + y * 0.75)
    g = Graph(nodes, 1.15, (80, 30, 30, 30), r=22, aria='A graph with seven edges and a digraph with seven arcs on the five nodes A to E')
    for u, v, _ in K5G['edges']: g.edge(u + '1', v + '1')
    for u, v, _ in K5D['arcs']: g.edge(u + '2', v + '2', dir=True)
    for n in nodes: g.node(n, name=n[0])
    g.text(g.l + 165 * 1.15, 40, 'graph: edges', 28, COL['ink'], 'middle', '700')
    g.text(g.l + 485 * 1.15, 40, 'digraph: arcs', 28, COL['ink'], 'middle', '700')
    return g.svg()

def walk(G, seq, dirs, aria, red=False):
    """Highlight the links a node sequence uses; a link used twice, or an arc crossed backwards, is dashed. red=True draws the sequence in red."""
    one, two = ('#C8102E', '#C8102E') if red else (COL['flow'], COL['iterate'])
    g = Graph(G['nodes'], 1.1, (30, 30, 30, 30), aria=aria)
    L = G.get('arcs') or G['edges']
    for u, v, _ in L:
        n = sum(1 for a, b in zip(seq, seq[1:]) if {a, b} == {u, v})
        back = dirs and any((a, b) == (v, u) for a, b in zip(seq, seq[1:]))
        if not n: g.edge(u, v, dir=dirs, color=COL['muted'], width=2.2)
        elif n > 1 or back: g.edge(u, v, dir=dirs, color=two, width=6 if red else 5, dash='10 7')
        else: g.edge(u, v, dir=dirs, color=one, width=6 if red else 5)
    for n in G['nodes']: g.node(n, 'cur' if n == seq[0] else 'plain')
    return g.svg()

def trees():
    nodes = {'s0': (160, 220), 's1': (75, 120), 's2': (245, 120), 's3': (75, 320), 's4': (245, 320),
             't0': (400, 90), 't1': (560, 90), 't2': (400, 220), 't3': (560, 220), 't4': (400, 350), 't5': (560, 350)}
    g = Graph(nodes, 1.1, (30, 30, 30, 30), r=20, aria='Two trees: a star on five nodes and a tree on six nodes')
    for u, v in (('s0', 's1'), ('s0', 's2'), ('s0', 's3'), ('s0', 's4'), ('t0', 't1'), ('t1', 't3'), ('t2', 't3'), ('t2', 't4'), ('t3', 't5')):
        g.edge(u, v, width=3)
    for n in nodes: g.node(n, name='')
    return g.svg()

ST = [['AB', 'BC', 'BE', 'DE', 'EF'], ['AB', 'BC', 'AD', 'CF', 'EF']]
def grid_tree(k, w=None):
    g = Graph(GRID['nodes'], 0.95 if w else 1.1, (20, 20, 20, 20), aria=f'Spanning tree {k + 1} of the grid of six sites: five of its seven links, drawn thick')
    for u, v, _ in GRID['edges']:
        if ename(u, v) in ST[k]: g.edge(u, v, color=COL['flow'], width=6)
        else: g.edge(u, v, color=COL['muted'], width=2.2, dash='7 6')
    for n in GRID['nodes']: g.node(n)
    return g.svg()

def ank(road=False):
    k0 = math.cos(39.9 * math.pi / 180); s = 17 * 111.19
    nodes = {n: (66 + s * k0 * (lo - 32.5727), 56 + s * (39.9779 - la)) for n, (la, lo) in ANK_GEO.items()}
    g = Graph(nodes, 1.0, (20, 120, 20, 70), r=9, aria=('Road tree' if road else 'Straight-line tree') + ' joining nine sites of Ankara, drawn to scale with north up over the main roads and lakes', box=(640, 460))
    # background: OpenStreetMap main roads and the Mogan and Eymir lakes, same projection as the nodes
    import json, pathlib
    osm = json.loads(pathlib.Path(__file__).with_name('osm_ankara.json').read_text())
    pt = lambda la, lo: f'{g.l + 66 + s * k0 * (lo - 32.5727):.1f},{g.t + 56 + s * (39.9779 - la):.1f}'
    lake = ''.join('M' + 'L'.join(pt(*q) for q in r) + 'Z' for r in osm['lakes'])
    rd = ''.join('M' + 'L'.join(pt(*q) for q in r) for r in osm['roads'])
    g.under.insert(0, f'<defs><clipPath id="ankclip{int(road)}"><rect width="{g.w}" height="{g.h}"/></clipPath></defs>'
                      f'<g clip-path="url(#ankclip{int(road)})"><path d="{lake}" fill="#DCE8F4"/>'
                      f'<path d="{rd}" fill="none" stroke="#D3D7E3" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/></g>')
    g.text(g.w - 6, g.h - 8, '© OpenStreetMap contributors', 15, COL['muted'], 'end')
    E = ANK_ROAD if road else ANK_TREE
    other = ANK_TREE[6] if road else ANK_ALT
    g.edge(other[0], other[1], None, color=COL['muted'], width=2.4, dash='8 6')
    pos = {'CayyoluUmitkoy': .5, 'BilkentCayyolu': .5}
    for u, v, w in E: g.edge(u, v, None, color=COL['flow'], width=5)
    TG = {'Sincan': (0, -22, 'middle'), 'Umitkoy': (16, -14, 'start'), 'Cayyolu': (-16, 8, 'end'), 'Bilkent': (-12, 32, 'end'),
          'ODTU': (16, 34, 'start'), 'Golbasi': (16, 8, 'start'), 'Kizilay': (18, 8, 'start'), 'Kecioren': (-16, 8, 'end'), 'Mamak': (0, 36, 'middle')}
    NAME = {'Umitkoy': 'Ümitköy', 'Cayyolu': 'Çayyolu', 'Golbasi': 'Gölbaşı', 'Kizilay': 'Kızılay', 'Kecioren': 'Keçiören', 'ODTU': 'ODTÜ'}
    for n in nodes:
        x, y = g.P[n]
        g.lines.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="9" fill="{COL["ink"]}"/>')
        dx, dy, an = TG[n]; g.text(x + dx, y + dy, NAME.get(n, n), 24, COL['ink'], an, '600')
    return g.svg()

def flow_net(caps=True, k=1.15, aria='The running network: arcs with capacities in Gb/s', cut=None, X=()):
    g = Graph(F7['nodes'], k, (30, 30, 30, 30), aria=aria)
    pair = {(u, v) for u, v, _ in F7['arcs']}
    for u, v, c in F7['arcs']:
        b = 26 if (v, u) in pair else 0
        g.edge(u, v, c if caps else None, dir=True, bend=b)
    for n in F7['nodes']: g.node(n, 'done' if n in X else ('cur' if n in 'AG' and not X else 'plain'))
    if cut: g.curve(*cut)
    return g.svg()

# ------------------------------------------------------------------ section 2
def dijk(G, steps, k_, tags, t=None, final=False, k=1.15, aria=None, pad=(30, 30, 30, 30)):
    """State after step k_: permanent nodes shaded with boxed labels, the node of this step ringed,
    predecessor links in the flow colour (solid: permanent, dashed: tentative)."""
    S = steps[k_]; lab, perm = S['lab'], S['perm']
    g = Graph(G['nodes'], k, pad, aria=aria or f'Labels after step {k_} of Dijkstra')
    route_e = set()
    if final and t:
        r = route(steps, t); route_e = {ename(a, b) for a, b in zip(r, r[1:])}
    for u, v, w in G['edges']:
        pe = (lab[v][1] == u) or (lab[u][1] == v)
        child = v if lab[v][1] == u else u
        if final and ename(u, v) in route_e: g.edge(u, v, w, color=COL['flow'], width=7)
        elif pe and child in perm: g.edge(u, v, w, color=COL['flow'], width=4.5 if final else 5)
        elif pe: g.edge(u, v, w, color=COL['flow'], width=3, dash='9 6')
        else: g.edge(u, v, w, color=COL['muted'] if final else COL['ink'], width=2.2)
    for n in G['nodes']:
        kind = 'cur' if (n == S['cur'] and not final) else ('done' if n in perm else ('plain' if lab[n][0] is not None else 'dim'))
        g.node(n, kind)
        d, p = lab[n]
        s = INF if d is None else (f'[{d}, –]' if p is None else f'[{d}, {p}]')
        dx, dy = tags[n]
        g.tag(n, s, dx, dy, boxed=n in perm, color=COL['ink'] if d is not None else COL['muted'])
    return g.svg()

def neg():
    g = Graph(NEG['nodes'], 1.1, (40, 40, 40, 40), aria='A digraph with arcs A to B of weight 2, A to C of weight 3 and C to B of weight minus 2')
    g.edge('A', 'B', 2, dir=True, color=COL['flow'], width=5); g.edge('A', 'C', 3, dir=True); g.edge('C', 'B', '−2', dir=True)
    for n in 'ACB': g.node(n, 'done' if n in 'AB' else 'plain')
    g.tag('A', '[0, –]', 0, 58, True); g.tag('B', '[2, A]', 0, 58, True); g.tag('C', '[3, A]', 0, -42)
    return g.svg()

def cost_plot(w=720, h=540):
    """Operations of Dijkstra with a plain list (n^2) and with a heap (m + n log2 n, m = 3n)."""
    l, r, t, b = 96, 30, 30, 80
    sx = lambda n: l + n / 200 * (w - l - r); sy = lambda v: h - b - v / 40 * (h - t - b)
    o = [f'<svg width="{w}" height="{h}" viewBox="0 0 {w} {h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Operation counts of Dijkstra for n from 0 to 200: n squared grows far faster than m plus n log n with m = 3n" style="flex:none">']
    for k in range(0, 201, 50):
        o.append(f'<line x1="{sx(k):.1f}" y1="{t}" x2="{sx(k):.1f}" y2="{h-b}" stroke="#E1E4EC" stroke-width="1.2"/>'
                 f'<text x="{sx(k):.1f}" y="{h-b+32}" font-size="24" text-anchor="middle" fill="{COL["ink"]}" {FONT}>{k}</text>')
    for k in range(0, 41, 10):
        o.append(f'<line x1="{l}" y1="{sy(k):.1f}" x2="{w-r}" y2="{sy(k):.1f}" stroke="#E1E4EC" stroke-width="1.2"/>'
                 f'<text x="{l-12}" y="{sy(k)+8:.1f}" font-size="24" text-anchor="end" fill="{COL["ink"]}" {FONT}>{k}</text>')
    o.append(f'<line x1="{l}" y1="{h-b}" x2="{w-r}" y2="{h-b}" stroke="{COL["ink"]}" stroke-width="2.2"/><line x1="{l}" y1="{h-b}" x2="{l}" y2="{t}" stroke="{COL["ink"]}" stroke-width="2.2"/>')
    o.append(f'<text x="{(l+w-r)/2:.1f}" y="{h-8}" font-size="26" text-anchor="middle" fill="{COL["ink"]}" {FONT}><tspan font-style="italic">n</tspan> (number of nodes)</text>')
    o.append(f'<text x="28" y="{(t+h-b)/2:.1f}" font-size="26" text-anchor="middle" fill="{COL["ink"]}" transform="rotate(-90 28 {(t+h-b)/2:.1f})" {FONT}>operations (× 1000)</text>')
    p1 = ' '.join(f'{sx(n):.1f},{sy(n*n/1000):.1f}' for n in range(0, 201, 4))
    p2 = ' '.join(f'{sx(n):.1f},{sy((3*n + n*math.log2(max(n,1)))/1000):.1f}' for n in range(1, 201, 4))
    o.append(f'<polyline points="{p1}" fill="none" stroke="{COL["ink"]}" stroke-width="3.4"/>')
    o.append(f'<polyline points="{p2}" fill="none" stroke="{COL["flow"]}" stroke-width="3.4" stroke-dasharray="10 7"/>')
    def lab(x, y, anchor, col, body):
        # white halo drawn as its own layer, so a raised or lowered glyph never paints over its neighbour
        a = f'x="{x:.1f}" y="{y:.1f}" font-size="26" text-anchor="{anchor}" {FONT}'
        return (f'<text {a} fill="#FFFFFF" stroke="#FFFFFF" stroke-width="7" stroke-linejoin="round">{body}</text>'
                f'<text {a} fill="{col}">{body}</text>')
    o.append(lab(sx(150) - 14, sy(22.5) - 10, 'end', COL['ink'], 'plain list: <tspan font-style="italic">n</tspan><tspan dy="-10" font-size="0.7em">2</tspan>'))
    o.append(lab(sx(140), sy(1.8) - 24, 'middle', COL['flow'], 'heap: <tspan font-style="italic">m</tspan> + <tspan font-style="italic">n</tspan> log<tspan dy="5" font-size="0.7em">2</tspan><tspan dy="-5"> </tspan><tspan font-style="italic">n</tspan>, <tspan font-style="italic">m</tspan> = 3<tspan font-style="italic">n</tspan>'))
    return ''.join(o) + '</svg>'

# ------------------------------------------------------------------ section 3
def primfig(G, steps, k_, k=1.15, final=False, aria=None, start=None):
    """Prim after step k_: tree edges thick in the flow colour, the edge added at this step in the iterate colour,
    nodes outside the tree dashed."""
    S = steps[k_]; tree, chosen = S['tree'], S['edges']
    g = Graph(G['nodes'], k, (30, 30, 30, 30), aria=aria or f'Spanning tree after step {k_} of the greedy algorithm')
    ch = {ename(u, v) for u, v, _ in chosen}; add = ename(*S['add'][:2]) if S['add'] and not final else None
    for u, v, w in G['edges']:
        e = ename(u, v)
        if e == add: g.edge(u, v, w, color=COL['iterate'], width=7)
        elif e in ch: g.edge(u, v, w, color=COL['flow'], width=5.5)
        elif (u in tree) != (v in tree) and not final: g.edge(u, v, w, color=COL['ink'], width=2.4)
        else: g.edge(u, v, w, color=COL['muted'], width=2, dash='7 6')
    for n in G['nodes']:
        g.node(n, 'cur' if (S['add'] and n == (S['add'][1] if S['add'][0] in steps[k_ - 1]['tree'] else S['add'][0]) and not final) else ('done' if n in tree else 'dim'))
    return g.svg()

def two_trees():
    """Shortest-path tree from A (left) and minimum spanning tree (right) of the running graph."""
    st = dijkstra(list(R8['nodes']), R8['edges'], 'A'); lab = st[-1]['lab']
    spt = {ename(n, lab[n][1]) for n in R8['nodes'] if lab[n][1]}
    mst = {ename(u, v) for u, v, _ in prim(list(R8['nodes']), R8['edges'], 'E', prefer=['CD', 'BD'])[-1]['edges']}
    nodes = {}
    for s, x0 in (('1', 0), ('2', 330)):
        for n, (x, y) in R8['nodes'].items(): nodes[n + s] = (x0 + x * 0.5, 40 + y * 0.72)
    g = Graph(nodes, 1.45, (60, 20, 20, 20), r=20, box=(640, 330), aria='Two trees on the running graph: the shortest-path tree from A, weight 20, and the minimum spanning tree, weight 18')
    for s, T in (('1', spt), ('2', mst)):
        for u, v, w in R8['edges']:
            if ename(u, v) in T: g.edge(u + s, v + s, w, color=COL['flow'], width=5, lsize=22)
            else: g.edge(u + s, v + s, None, color=COL['faint'], width=1.8, dash='6 5')
    for n in nodes: g.node(n, name=n[0])
    g.text(g.l + 165 * 1.45, 34, 'shortest-path tree from A', 26, COL['ink'], 'middle', '700')
    g.text(g.l + 495 * 1.45, 34, 'minimum spanning tree', 26, COL['ink'], 'middle', '700')
    return g.svg()

def cut_prop():
    """The split {A,B,C,D} | {E,F,G,H} of the running graph and the five crossing edges."""
    g = Graph(R8['nodes'], 1.15, (30, 30, 30, 30), aria='The nodes of the running graph split into A, B, C, D and E, F, G, H; five edges cross the split and the cheapest, D G of weight 3, is drawn thick')
    X = set('ABCD')
    for u, v, w in R8['edges']:
        if (u in X) != (v in X): g.edge(u, v, w, color=COL['iterate'] if ename(u, v) == 'DG' else COL['ink'], width=7 if ename(u, v) == 'DG' else 3)
        else: g.edge(u, v, w, color=COL['muted'], width=2)
    for n in R8['nodes']: g.node(n, 'done' if n in X else 'plain')
    g.curve([(400, 5), (365, 100), (348, 185), (358, 255), (300, 268), (292, 345), (304, 435)], 'split', (290, 432), anchor='end')
    return g.svg()

# ------------------------------------------------------------------ section 4
PAIR7 = {(u, v) for u, v, _ in F7['arcs']}
def flowfig(G, steps, k_, path=True, k=1.15, aria=None, cut=None, sat=True):
    """Flow after step k_: each arc reads f/u; arcs with flow in the flow colour, saturated ones thick;
    the path of this step in the iterate colour."""
    S = steps[k_]; f = S['f']; p = S['path'] if (path and S['path']) else ''
    hop = {(a, b) for a, b in zip(p, p[1:])}
    pair = {(u, v) for u, v, _ in G['arcs']}
    g = Graph(G['nodes'], k, (30, 30, 30, 30), aria=aria or f'Flow after path {k_}')
    for i, (u, v, c) in enumerate(G['arcs']):
        b = 26 if (v, u) in pair else 0
        on = (u, v) in hop or ((v, u) in hop and f[i] < steps[k_ - 1]['f'][i] if k_ else False)
        col = COL['iterate'] if on else (COL['flow'] if f[i] > 0 else COL['ink'])
        wd = 6.5 if (sat and f[i] == c and c > 0) else (4 if f[i] > 0 or on else 2.2)
        g.edge(u, v, f'{f[i]}/{c}', dir=True, bend=b, color=col, width=wd, lsize=24)
    s, t = G['src'], G['snk']
    for n in G['nodes']: g.node(n, 'cur' if n in (s, t) else 'plain')
    if cut: g.curve(*cut)
    return g.svg()

def resfig(G, f, k=1.15, aria='', reach_=None, cut=None):
    """Residual graph: per ordered node pair the total residual capacity, positive ones drawn; pairs used both ways bent."""
    r = residual(G['arcs'], f); pos = {kk: v for kk, v in r.items() if v > 0}
    g = Graph(G['nodes'], k, (30, 30, 30, 30), aria=aria)
    for (u, v), c in sorted(pos.items()):
        b = 26 if (v, u) in pos else 0
        fwd = any(a == u and bb == v for a, bb, _ in G['arcs'])
        g.edge(u, v, c, dir=True, bend=b, color=COL['constraint'], width=2.6, dash=None if fwd else '8 6', lsize=24)
    for n in G['nodes']: g.node(n, 'done' if reach_ and n in reach_ else 'plain')
    if cut: g.curve(*cut)
    return g.svg()

def u4(k_):
    """Frames of the unit network: 0 start, 1 after path ACDB, 2 after path ADCB, 3 final flow."""
    P = [['A', 'C', 'D', 'B'], ['A', 'D', 'C', 'B']]
    net = {ename(u, v): 0 for u, v, _ in U4['edges']}    # flow on each link, + in listed direction
    for p in P[:min(k_, 2)]:
        for a, b in zip(p, p[1:]):
            for u, v, _ in U4['edges']:
                if (u, v) == (a, b): net[ename(u, v)] += 1
                if (u, v) == (b, a): net[ename(u, v)] -= 1
    g = Graph(U4['nodes'], 0.95, (20, 30, 20, 30), aria=['Each link carries one unit either way', 'After the first path A C D B', 'After the second path A D C B', 'The final flow of value 2; the middle link carries nothing'][k_])
    cur = P[k_ - 1] if 1 <= k_ <= 2 else []
    for u, v, c in U4['edges']:
        gl = net[ename(u, v)]
        if k_ < 3:
            on = any({a, b} == {u, v} for a, b in zip(cur, cur[1:]))
            g.edge(u, v, None, color=COL['iterate'] if on else COL['ink'], width=5 if on else 2.4)
            # residual at each end: from u to v is c - g, from v to u is c + g
            g.edge(u, v, c - gl, color='none', width=0, at=0.24, lsize=24, lcolor=COL['constraint'])
            g.edge(u, v, c + gl, color='none', width=0, at=0.76, lsize=24, lcolor=COL['constraint'])
        else:
            if gl: g.edge(u if gl > 0 else v, v if gl > 0 else u, abs(gl), dir=True, color=COL['flow'], width=5, lsize=24)
            else: g.edge(u, v, 0, color=COL['muted'], width=2.4, dash='8 6', lsize=24)
    for n in U4['nodes']: g.node(n, 'cur' if n in 'AB' else 'plain')
    return g.svg()

F7['src'], F7['snk'], F9['src'], F9['snk'] = 'A', 'G', 'A', 'T'
FF7 = ford_fulkerson(F7['arcs'], PATHS7)
FF9 = ford_fulkerson(F9['arcs'], PATHS9)
DJ8 = dijkstra(list(R8['nodes']), R8['edges'], 'A')
DJ7 = dijkstra(list(R7['nodes']), R7['edges'], 'A')
PR8 = prim(list(R8['nodes']), R8['edges'], 'E', prefer=['CD', 'BD'])
PT8 = prim(list(T8['nodes']), T8['edges'], 'A')

CUT16 = ([(290, 8), (235, 150), (160, 197), (150, 262), (150, 340), (142, 432)], 'u = 16', (158, 428))
CUT18 = ([(365, 8), (368, 125), (368, 315), (378, 432)], 'u = 18', (390, 428))
CUT22 = ([(520, 8), (510, 118), (470, 200), (470, 250), (428, 330), (418, 432)], 'u = 22', (345, 428))
CUT14 = ([(395, 8), (398, 112), (440, 118), (470, 185), (545, 205), (560, 270), (588, 305), (590, 432)], 'u = 14', (600, 428))
CUT9 = ([(548, 8), (548, 432)], 'u = 9', (560, 428))
