"""Figures of the Ch. 6b deck, drawn as static SVG with kit.Graph (which fails when a drawing leaves its frame).
Data from data.py; layouts follow site module M7."""
from kit import Graph, COL, tw
from data import *

INF_S = '∞'

def _lab(v):
    """Text of a bound: None is infinity."""
    return INF_S if v is None else (str(int(v)) if float(v) == int(v) else f'{v:g}')

# ------------------------------------------------------------------ the flow network of Section 1
F4OUT = {'iA': (150, 22), 'oC': (606, 58), 'oD': (612, 444)}     # far ends of the three outside arcs
F4SIDE = {'AB': (-14, 'end'), 'CD': (14, 'start')}                     # luc labels set beside the vertical arcs
F4LAB = {'AB': (.5, 0), 'AC': (.5, 0), 'AD': (.42, 0), 'BD': (.5, 0), 'CD': (.5, 0)}

def f4(mode='luc', f=None, x=None, hi=(), ring=(), xhi=(), aria='The flow network: four nodes A, B, C, D, five arcs and three outside arcs', k=1.1):
    """mode: luc (labels [l,u,c]), c (costs), f (a flow; f inner, x outside), plain (no labels)."""
    nodes = dict(F4['nodes']); nodes.update(F4OUT)
    pl, pr = (max(26, round(150 - 150 * k)), max(26, round(175 - 170 * k))) if mode == 'luc' else (26, 26)   # room for side labels
    g = Graph(nodes, k, (20, pr, 20, pl), aria=aria, box=(640, 460))
    f = f or F4['opt']; x = x or F4['xopt']
    for t, h, lo, up, c in F4['arcs']:
        key = t + h; at = F4LAB[key][0]
        if mode == 'luc': lab = f'[{_lab(lo)}, {_lab(up)}, {_lab(c)}]'
        elif mode == 'c': lab = _lab(c)
        elif mode == 'f': lab = _lab(f[key])
        else: lab = None
        on = mode == 'f' and f[key] > 0
        col = COL['iterate'] if key in hi else (COL['flow'] if on else (COL['muted'] if mode == 'f' else COL['ink']))
        wd = 4.6 if key in hi or on else 2.4
        side = mode == 'luc' and key in F4SIDE                                 # vertical arcs: label beside the line
        g.edge(t, h, None if side else lab, dir=True, color=col, width=wd, at=at, lsize=26, dash='9 7' if mode == 'f' and not on else None, flow=on)
        if side:
            (x1, y1), (x2, y2) = g.P[t], g.P[h]; dx, an = F4SIDE[key]
            g.text((x1 + x2) / 2 + dx, (y1 + y2) / 2 + 9, lab, 26, col, an, '600')
    # outside arcs: dashed stubs, labelled beside the stub
    XT = {'A': ('iA', 'A', (26, -50), 'start'), 'C': ('C', 'oC', (-6, -70), 'middle'), 'D': ('D', 'oD', (-30, 75), 'end')}
    for nd, io, lo, up, c in F4['ext']:
        u, v, (dx, dy), an = XT[nd]
        col = COL['iterate'] if nd in xhi else (COL['flow'] if mode == 'f' else COL['ink'])
        g.edge(u, v, None, dir=True, color=col, width=3.4 if mode == 'f' or nd in xhi else 2.4, dash=None if mode == 'f' else '8 6', flow=mode == 'f')
        if mode == 'luc': s = f'[{_lab(lo)}, {_lab(up)}, {_lab(c)}]'
        elif mode == 'c': s = _lab(c)
        elif mode == 'f': s = f'{x[nd]}'
        else: s = None
        if s is not None:
            X, Y = g.P[nd]; g.text(X + dx * k, Y + dy * k, s, 26, col, an, '700')
    for n in F4['nodes']: g.node(n, 'cur' if n in ring else 'plain')
    return g.svg()

def f4_tree(aria='A spanning tree of the network, the basis of the optimal flow'):
    """The optimal basis as a tree: basic arcs thick, nonbasic arcs dashed with their bound."""
    nodes = dict(F4['nodes']); nodes['O'] = (310, 30)
    g = Graph(nodes, 1.1, (20, 20, 20, 20), aria=aria, box=(640, 440))
    basic = {('O', 'A'): 'OA', ('A', 'B'): 'AB', ('C', 'D'): 'CD', ('C', 'O'): 'CO'}
    non = {('A', 'C'): 'at upper 6', ('A', 'D'): 'at lower 0', ('B', 'D'): 'at lower 4', ('D', 'O'): 'fixed 8'}
    for (u, v), _ in basic.items(): g.edge(u, v, None, dir=True, color=COL['flow'], width=5.2)
    for (u, v), s in non.items():
        bend = -40 if (u, v) == ('D', 'O') else 0
        g.edge(u, v, s, dir=True, color=COL['muted'], width=2.2, dash='8 6', lsize=22, bend=bend, at=.5 if (u, v) != ('A', 'D') else .38)
    for n in nodes: g.node(n, 'done' if n == 'O' else 'plain')
    return g.svg()

# ------------------------------------------------------------------ bipartite networks (transportation, assignment)
def bip(src, dst, arcs, lab=None, used=(), hi=(), stags=None, dtags=None, aria='', k=1.1, at=None, gap=None):
    """Sources on the left, sinks on the right. arcs: list of (s, d); lab: dict arc -> label; used: thick arcs."""
    n = max(len(src), len(dst)); gy = gap or (340 / (n - 1))
    nodes = {}
    for i, s in enumerate(src): nodes[s] = (150, 50 + gy * i + (n - len(src)) * gy / 2)
    for j, d in enumerate(dst): nodes[d] = (490, 50 + gy * j + (n - len(dst)) * gy / 2)
    H = 100 + gy * (n - 1)
    pl = max(20, round(120 - 150 * k)) if stags else 20; pr = max(20, round(120 - 150 * k)) if dtags else 20
    g = Graph(nodes, k, (20, pr, 20, pl), aria=aria, box=(640, H))
    for a in arcs:
        s, d = a; key = s + d
        on = key in used; h = key in hi
        col = COL['iterate'] if h else (COL['flow'] if on else (COL['muted'] if used or hi else COL['ink']))
        L = None if lab is None else lab.get(key)
        g.edge(s, d, L, dir=True, color=col, width=5 if on or h else 2.2, at=(at or {}).get(key, .3), lsize=24,
               dash='8 6' if (used and not on and not h) else None, flow=on and lab is not None)
    for nd in nodes: g.node(nd)
    for nd, s in (stags or {}).items():
        X, Y = g.P[nd]; g.text(X - 40, Y + 9, s, 26, COL['ink'], 'end', '600')
    for nd, s in (dtags or {}).items():
        X, Y = g.P[nd]; g.text(X + 40, Y + 9, s, 26, COL['ink'], 'start', '600')
    return g.svg()

def tp3(mode='cost', x=None, hi=(), aria='Three gateways A, B, C and three cells D, E, F joined by seven links', k=1.1):
    """mode: cost, flow (x matrix), plain."""
    arcs = [(TP3['src'][i], TP3['dst'][j]) for i in range(3) for j in range(3) if TP3['c'][i][j] is not None]
    if mode == 'cost': lab = {s + d: str(TP3['c'][TP3['src'].index(s)][TP3['dst'].index(d)]) for s, d in arcs}; used = ()
    elif mode == 'flow':
        X = x or TP3['x']
        lab = {s + d: str(X[TP3['src'].index(s)][TP3['dst'].index(d)]) for s, d in arcs}
        used = [k for k, v in lab.items() if v != '0']; lab = {k: v for k, v in lab.items() if k in used}
    else: lab = None; used = ()
    st = {s: f's = {v}' for s, v in zip(TP3['src'], TP3['s'])}
    dt = {d: f'd = {v}' for d, v in zip(TP3['dst'], TP3['d'])}
    return bip(TP3['src'], TP3['dst'], arcs, lab, used, hi, st, dt, aria, k=k)

def a44(perm=None, aria='Four transmitters A to D and four channels 1 to 4; an arc for each allowed pair', hi=(), k=1.0):
    arcs = [(A44['src'][i], A44['dst'][j]) for i in range(4) for j in range(4) if A44['c'][i][j] is not None]
    used = [A44['src'][i] + A44['dst'][j] for i, j in enumerate(perm)] if perm else ()
    return bip(A44['src'], A44['dst'], arcs, None, used, hi, aria=aria, k=k, gap=118)

# ------------------------------------------------------------------ transshipment
TSLAB = {'AB': .5, 'AD': .5, 'AF': .5, 'BD': .5, 'BE': .5, 'CE': .5, 'CH': .5, 'DF': .5, 'DG': .5, 'EG': .5, 'EH': .5, 'GF': .5}
TSTAG = {'A': (-52, 9, 'end'), 'B': (-52, 9, 'end'), 'C': (-52, 9, 'end'), 'D': (0, -38, 'middle'), 'E': (0, -36, 'middle'),
         'F': (52, 9, 'start'), 'G': (52, 9, 'start'), 'H': (52, 9, 'start')}

def ts8(mode='uc', f=None, hi=(), tags='b', aria='A transshipment network of eight nodes: sources A, B, C, routers D, E, sinks F, G, H', k=1.0):
    """mode: uc (capacity, cost), f (a flow), plain. tags: 'b' node balances, 'pi' node prices, None."""
    g = Graph(TS8['nodes'], k, (20, 150, 30, 150), aria=aria, box=(720, 450))
    f = f or TS8['opt']
    for t, h, u, c in TS8['arcs']:
        key = t + h
        if mode == 'uc': lab = f'{u}, {c}'
        elif mode == 'f': lab = str(f[key]) if f[key] else None
        else: lab = None
        on = mode == 'f' and f[key] > 0
        col = COL['iterate'] if key in hi else (COL['flow'] if on else (COL['muted'] if mode == 'f' else COL['ink']))
        g.edge(t, h, lab, dir=True, color=col, width=4.6 if on or key in hi else 2.2, at=TSLAB[key], lsize=24,
               dash='8 6' if mode == 'f' and not on else None, flow=on)
    for n in TS8['nodes']: g.node(n, 'cur' if n in ('D', 'E') and tags == 'b' and mode == 'uc' else 'plain')
    if tags:
        for n, (dx, dy, an) in TSTAG.items():
            X, Y = g.P[n]
            v = TS8['b'][n] if tags == 'b' else TS8['pi'][n]
            s = (f'b = {v}' if tags == 'b' else f'π = {v}').replace('-', '−')
            if n == 'D' and k < 0.8: dy = g.P['A'][1] - 10 - Y   # small drawing: above the A-F link, not on it
            g.text(X + dx, Y + dy, s, 24, COL['ink'], an, '600')
    return g.svg(fit=k < 0.8, style='display:block;margin:0 auto' if k < 0.8 else '')   # small drawing: as wide as its content, centred

# ------------------------------------------------------------------ the grid
def ekey(u, v): return f'{min(u, v)}-{max(u, v)}'

def grid(W, mode='w', route=(), tree=(), flow=None, cut=None, cut_arcs=(), dim_labels=False, aria='A grid of 25 nodes', k=1.18, lsize=21):
    """mode w: all weights; route: nodes of a route (thick, directed); tree: link keys (thick);
    flow: dict link key -> amount (directed low to high), labels f/u; cut: points of a cut line; cut_arcs: arcs drawn in cut colour."""
    g = Graph(GRID_POS, k, (14, 14, 14, 14), r=20, aria=aria, box=(640, 440))
    rset = {ekey(a, b): (a, b) for a, b in zip(route, route[1:])}
    for u, v, w in W:
        key = ekey(u, v)
        if key in rset:
            a, b = rset[key]; g.edge(a, b, str(w), dir=True, color=COL['flow'], width=5.2, lsize=lsize, flow=True)
        elif tree and key in tree:
            g.edge(u, v, str(w), color=COL['flow'], width=5.2, lsize=lsize)
        elif flow is not None:
            fv = flow.get(key, 0)
            if (u, v) in cut_arcs: g.edge(u, v, f'{fv}/{w}', dir=True, color=COL['cut'], width=5.2, lsize=lsize)
            elif fv: g.edge(u, v, f'{fv}/{w}', dir=True, color=COL['flow'], width=4.4, lsize=lsize, flow=True)
            else: g.edge(u, v, f'0/{w}', color=COL['muted'], width=1.8, dash='6 5', lsize=lsize, lcolor=COL['muted'])
        elif (u, v) in cut_arcs:
            g.edge(u, v, str(w), dir=True, color=COL['cut'], width=5.2, lsize=lsize)
        else:
            faint = bool(route or tree or cut_arcs)
            g.edge(u, v, str(w), color=COL['muted'] if faint else COL['ink'], width=1.8 if faint else 2.2,
                   dash='6 5' if faint else None, lsize=lsize, lcolor=COL['muted'] if faint and dim_labels else None)
    for n in GRID_POS: g.node(n, ('cur' if k >= 1 else 'done') if n in (1, 25) else 'plain', name=str(n))
    if cut: g.curve(cut)
    return g.svg()

# small node names: the kit draws 28 px names; grid nodes use 2-digit numbers, so shrink them
def _small_names(svg):
    return svg.replace('font-size="28" font-weight="700" text-anchor="middle" fill="#23264A"', 'font-size="22" font-weight="700" text-anchor="middle" fill="#23264A"')

def grid_s(*a, **kw): return _small_names(grid(*a, **kw))

# ------------------------------------------------------------------ small figures
def triangle(aria='Three nodes joined by three edges: a triangle', k=0.9):
    g = Graph({'1': (120, 330), '2': (320, 70), '3': (520, 330)}, k, (20, 20, 20, 20), aria=aria, box=(640, 400))
    for u, v in (('1', '2'), ('2', '3'), ('1', '3')): g.edge(u, v, '½', lsize=28, color=COL['flow'], width=4)
    for n in '123': g.node(n)
    return g.svg()

def side(x=None, aria='Two parallel links from s to t', k=1.0):
    g = Graph({'s': (90, 200), 't': (550, 200)}, k, (20, 20, 20, 20), aria=aria, box=(640, 400))
    s1 = 'link 1: cost 1, delay 4' + (f', carries {x[0]}' if x else '')
    s2 = 'link 2: cost 3, delay 1' + (f', carries {x[1]}' if x else '')
    g.edge('s', 't', None, dir=True, bend=70 * k, color=COL['flow'], width=4)
    g.edge('s', 't', None, dir=True, bend=-70 * k, color=COL['flow'], width=4)
    X = (g.P['s'][0] + g.P['t'][0]) / 2; Y = g.P['s'][1]
    g.text(X, Y - 70 * k - 14, s1, 26, COL['flow'], 'middle', '600')   # above the upper link
    g.text(X, Y + 70 * k + 32, s2, 26, COL['flow'], 'middle', '600')   # below the lower link
    for n in 'st': g.node(n)
    return g.svg()

def node_kinds(aria='Three nodes: a source with net outflow, a transshipment node, and a sink with net inflow'):
    """Three small stars: source (b > 0), transshipment (b = 0), sink (b < 0)."""
    P = {}
    for i, c in enumerate(('S', 'T', 'K')):
        x0 = 110 + 210 * i
        P[c] = (x0, 220); P[c + 'a'] = (x0 - 70, 110); P[c + 'b'] = (x0 - 70, 330); P[c + 'c'] = (x0 + 70, 110); P[c + 'd'] = (x0 + 70, 330)
        P[c + 'x'] = (x0, 400 if c != 'S' else 40)
    g = Graph(P, 1.0, (20, 20, 20, 20), r=24, aria=aria, box=(640, 440))
    lab = {'S': ('3', '2', '4', '6'), 'T': ('3', '2', '1', '4'), 'K': ('5', '2', '3', '1')}
    for c in 'STK':
        a, b, cc, d = lab[c]
        g.edge(c + 'a', c, a, dir=True, at=.45, lsize=24); g.edge(c + 'b', c, b, dir=True, at=.45, lsize=24)
        g.edge(c, c + 'c', cc, dir=True, at=.55, lsize=24); g.edge(c, c + 'd', d, dir=True, at=.55, lsize=24)
        if c == 'S': g.edge(c + 'x', c, '5', dir=True, color=COL['flow'], dash='8 6', width=3.2, lsize=24)
        if c == 'K': g.edge(c, c + 'x', '3', dir=True, color=COL['flow'], dash='8 6', width=3.2, lsize=24)
        for q in 'abcd': g.lines.append('')
    for c, nm in (('S', 'i'), ('T', 'j'), ('K', 'k')): g.node(c, name=nm)
    for c in 'STK':
        for q in 'abcdx':
            if c == 'T' and q == 'x': continue
            x, y = g.P[c + q]; g.lines.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="7" fill="{COL["muted"]}"/>')
    return g.svg()
