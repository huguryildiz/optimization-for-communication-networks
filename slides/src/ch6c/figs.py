"""Figures of the Ch. 6c deck, drawn as static SVG: the 19-node network (kit.Graph), node-energy bars and
the three-node spoke. Every drawing asserts that nothing leaves its frame."""
import json, math
from kit import Graph, COL, FONT, esc, tw
import data as d

R = json.load(open(__file__.replace('figs.py', 'results.json')))
SITE = json.load(open(__file__.replace('figs.py', 'site.json')))
key = lambda s: tuple(map(int, s.split('-')))
BAL = {key(k): v for k, v in SITE['BAL'].items()}
HOT = {key(k): v for k, v in SITE['HOT'].items()}
RING1 = [2, 3, 4, 5, 6, 7]

def num(v, k=3):
    """A number with at most k decimals, no trailing zeros."""
    s = f'{v:.{k}f}'
    if '.' in s: s = s.rstrip('0').rstrip('.')
    return '0' if s == '-0' else s

# node positions in a 640 x 640 box: the sink at the centre, 92 px per distance unit
SC = 92
POS = {v: (320 + SC * d.xy(v)[0], 320 - SC * d.xy(v)[1]) for v in d.V}
LINKS = sorted({tuple(sorted(a)) for a in d.ARCS})

def net(f=None, lab=None, hi=(), peak=(), links=None, cap=None, k=1.1, aria='', lsize=20, fdec=3, wide=None, side=None, lat=None):
    """The 19-node network. f: {arc: flow} drawn as directed thick arcs labelled with their flow (or lab(arc));
    side: {arc: +1 or -1} side for a label too long for its arc; lat: {arc: (x, y)} a hand-placed label centre;
    hi: arcs drawn in the iterate role; peak: nodes ringed; links: {link: label} on undrawn links;
    cap: {arc: label} drawn directed in the constraint role."""
    f = f or {}; cap = cap or {}
    g = Graph(POS, k, (22, 22, 22, 22), r=21, aria=aria, box=(640, 640))
    used = lambda a: f.get(a, 0) > 1e-9 or a in cap
    for u, v in LINKS:
        if used((u, v)) or used((v, u)): continue
        L = (links or {}).get((u, v))
        g.edge(u, v, L, color=COL['muted'] if (f or cap) else COL['ink'], width=1.6 if (f or cap) else 2.0, lsize=18, lcolor=COL['ink'])
    for a in list(f) + list(cap):
        if not used(a): continue
        if a in cap:
            g.edge(a[0], a[1], cap[a], dir=True, color=COL['constraint'], width=3, lsize=lsize, side=(side or {}).get(a, 1)); continue
        h = a in hi
        L = lab(a) if lab else num(f[a], fdec)
        g.edge(a[0], a[1], L, dir=True, color=COL['iterate'] if h else COL['flow'], width=4.2 if h else 3.2, lsize=lsize, side=(side or {}).get(a, 1), lat=(lat or {}).get(a))
    for v in d.V: g.node(v, 'cur' if v in peak else ('done' if v == d.SINK else 'plain'), name=str(v))
    s = g.svg()
    return s.replace('font-size="28" font-weight="700"', 'font-size="22" font-weight="700"')

def bars(E, peak=(), E0=None, E0lab=None, unit='nJ', ystep=100, dec=0, w=900, h=440, rng=None, aria='', top=None):
    """Energy of the 18 nodes as bars grouped by ring. E: {node: value}; peak: nodes outlined in the iterate
    role and marked; E0: a budget line; rng: {node: (lo, hi)} drawn as a dashed bracket beside each bar."""
    L, Rm, T, B = 92, (128 if E0 is not None else 26), 34, 92
    ks = d.NS; n = len(ks)
    ymax = top or math.ceil(max([E0 or 0] + [E[v] for v in ks] + ([r[1] for r in rng.values()] if rng else [])) * 1.15 / ystep) * ystep
    X = lambda i: L + (i + 0.5) * (w - L - Rm) / n
    Y = lambda y: T + (h - T - B) * (1 - y / ymax)
    bw = (w - L - Rm) / n * 0.56
    out, boxes = [], []
    def text(x, y, s, size, color=COL['ink'], anchor='middle', weight='400'):
        out.append(f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size}" font-weight="{weight}" text-anchor="{anchor}" fill="{color}" {FONT}>{s}</text>')
        wd = tw(s, size); x0 = x - wd / 2 if anchor == 'middle' else (x - wd if anchor == 'end' else x)
        boxes.append((x0, y - size * 0.8, x0 + wd, y + size * 0.25, s))
    yv = 0
    while yv <= ymax + 1e-9:                       # grid and y ticks
        out.append(f'<line x1="{L}" y1="{Y(yv):.1f}" x2="{w - Rm}" y2="{Y(yv):.1f}" stroke="#E3E6EE" stroke-width="1.2"/>')
        text(L - 10, Y(yv) + 7, num(yv, 2), 20, COL['ink'], 'end'); yv += ystep
    out.append(f'<line x1="{L}" y1="{Y(0):.1f}" x2="{w - Rm}" y2="{Y(0):.1f}" stroke="{COL["ink"]}" stroke-width="2"/>')
    out.append(f'<line x1="{L}" y1="{T - 6}" x2="{L}" y2="{Y(0):.1f}" stroke="{COL["ink"]}" stroke-width="2"/>')
    # subscripts are shifted with dy, which every renderer draws the same way
    yl = f'<tspan font-style="italic">E</tspan><tspan dy="5" font-size="16">i</tspan><tspan dy="-5"> ({unit})</tspan>'
    out.append(f'<text x="22" y="{(T + Y(0)) / 2:.1f}" font-size="22" text-anchor="middle" fill="{COL["ink"]}" transform="rotate(-90 22 {(T + Y(0)) / 2:.1f})" {FONT}>{yl}</text>')
    boxes.append((10, (T + Y(0)) / 2 - tw(yl, 22) / 2, 30, (T + Y(0)) / 2 + tw(yl, 22) / 2, 'ylabel'))
    for i, v in enumerate(ks):
        x, val, p = X(i), E[v], v in peak
        if rng:
            lo, hi = rng[v]
            if hi - lo > 1e-3 * max(1, hi):
                xr = x + bw / 2 + 5
                out.append(f'<path d="M{xr - 4:.1f},{Y(lo):.1f}H{xr:.1f}V{Y(hi):.1f}H{xr - 4:.1f}" fill="none" stroke="{COL["objective"]}" stroke-width="2.6"/>')
                boxes.append((xr - 4, Y(hi) - 2, xr + 2, Y(lo) + 2, 'range'))
        out.append(f'<rect x="{x - bw / 2:.1f}" y="{Y(val):.1f}" width="{bw:.1f}" height="{Y(0) - Y(val):.1f}" fill="#D5D9E6" stroke="{COL["iterate"] if p else COL["ink"]}" stroke-width="{3.2 if p else 1.3}"/>')
        lab, lx = num(val, dec), x
        if rng and rng[v][1] - rng[v][0] > 1e-3 * max(1, rng[v][1]):
            lx = min(x, x + bw / 2 + 1 - 3 - tw(lab, 17) / 2)   # keep the value clear of its range bracket
            left = (X(i - 1) + bw / 2 + 8) if i else L + 4       # and of the previous bracket or the axis
            lx = max(lx, left + tw(lab, 17) / 2)
        text(lx, Y(val) - 8, lab, 17, COL['iterate'] if p else COL['ink'], 'middle', '700' if p else '400')
        text(x, Y(0) + 26, str(v), 20)
    for r in (1, 2, 3):
        xa, xb = X(6 * (r - 1)) - bw / 2, X(6 * r - 1) + bw / 2
        out.append(f'<path d="M{xa:.1f},{Y(0) + 38:.1f}V{Y(0) + 44:.1f}H{xb:.1f}V{Y(0) + 38:.1f}" fill="none" stroke="{COL["muted"]}" stroke-width="1.6"/>')
        text((xa + xb) / 2, Y(0) + 70, f'ring {r}', 21)
    if E0 is not None:
        out.append(f'<line x1="{L}" y1="{Y(E0):.1f}" x2="{w - Rm + 8}" y2="{Y(E0):.1f}" stroke="{COL["constraint"]}" stroke-width="2.6" stroke-dasharray="10 6"/>')
        text(w - Rm + 14, Y(E0) + 7, f'<tspan font-style="italic">E</tspan><tspan dy="5" font-size="15">0</tspan><tspan dy="-5"> = {E0lab or num(E0)}</tspan>', 21, COL['constraint'], 'start', '700')
    bad = [b for b in boxes if b[0] < 1 or b[1] < 1 or b[2] > w - 1 or b[3] > h - 1]
    assert not bad, f'bars outside the frame {w}x{h}: {bad[:3]}'
    return (f'<svg width="{w}" height="{h}" viewBox="0 0 {w} {h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="{esc(aria)}" style="flex:none">'
            + ''.join(out) + '</svg>')

SPOS = {'D': (70, 230), 'A': (320, 230), 'S': (570, 230)}
def spoke(f=None, E=None, aria='', k=1.0, cost=False):
    """The three-node spoke D -> A -> S with the long hop D -> S. f: flows; E: node energies shown under D and A;
    cost: label each arc with its send energy instead."""
    g = Graph(SPOS, k, (10, 20, 20, 20), r=26, aria=aria, box=(640, 330))
    arcs = [('D', 'A', 1, None), ('A', 'S', 1, None), ('D', 'S', 2, 55)]
    for u, v, dd, bend in arcs:
        x = (f or {}).get(u + v)
        if cost: L = f'{5 + 10 * dd * dd} µJ'
        elif f is None: L = f'd = {dd}'
        else: L = num(x) if x > 1e-9 else '0'
        on = f is None or x > 1e-9
        g.edge(u, v, L, dir=True, bend=bend or 0, color=COL['flow'] if (f and on) else (COL['muted'] if f else COL['ink']),
               width=4 if (f and on) else 2.4, dash=None if on else '8 6', lsize=24)
    for v in SPOS: g.node(v, 'done' if v == 'S' else 'plain')
    if E:
        for v in ('D', 'A'): g.tag(v, f'E = {num(E[v])}', 0, 58, boxed=True)
    return g.svg()
