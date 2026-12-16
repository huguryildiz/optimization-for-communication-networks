"""Search trees as static SVG for the Ch. 5 deck. A node is a box with one to three text lines;
state is shown by shape as well as colour: a pruned node is dashed and carries a cross and its reason,
the incumbent a star, the node being worked on a thick ring, a node not yet created is faint."""
import math
from kit import COL, FONT, label_markup, esc

INK, MUTED = COL['ink'], COL['muted']
PRUNE = '#8A8FA8'          # grey for pruned boxes
RING = COL['iterate']      # node in work
STAR = COL['objective']    # incumbent
EDGE = '#5B6078'
TAG = '#C8102E'           # red names on the tree-terms slide

def star(x, y, r=13):
    pts = ' '.join(f'{x + (r if i % 2 == 0 else r * .45) * math.cos(-math.pi / 2 + i * math.pi / 5):.1f},'
                   f'{y + (r if i % 2 == 0 else r * .45) * math.sin(-math.pi / 2 + i * math.pi / 5):.1f}' for i in range(10))
    return f'<polygon points="{pts}" fill="{STAR}" stroke="{INK}" stroke-width="1.4" stroke-linejoin="round"/>'

def tree(nodes, w=900, h=560, bw=120, bh=64, fs=22, pad=(30, 30, 30, 50), aria='Search tree', edge_fs=20, levels=None):
    """nodes: list of dict(id, p, lines=[str], edge=str|None, st in {'', 'pruned', 'inc', 'ring', 'dim', 'hide'},
    reason=str|None). Children are drawn in list order. Text uses x_1-style subscripts."""
    nodes = [n for n in nodes if n.get('st') != 'hide']
    kids = {n['id']: [m['id'] for m in nodes if m['p'] == n['id']] for n in nodes}
    by = {n['id']: n for n in nodes}
    root = next(n['id'] for n in nodes if n['p'] is None)
    depth = {}
    def dfs(i, d):
        depth[i] = d
        for k in kids[i]: dfs(k, d + 1)
    dfs(root, 0)
    D = max(depth.values())
    # contour packing: each subtree sits one unit right of its left neighbours at every depth; parents centred over children
    def lay(i):
        pos = {i: 0.0}
        if not kids[i]: return pos
        acc = {}
        for k in kids[i]:
            sub = lay(k)
            if acc:
                rgt, lft = {}, {}
                for j, x in acc.items(): rgt[depth[j]] = max(rgt.get(depth[j], -1e9), x)
                for j, x in sub.items(): lft[depth[j]] = min(lft.get(depth[j], 1e9), x)
                sh = max(rgt[d] - lft[d] + 1 for d in lft if d in rgt)
                sub = {j: x + sh for j, x in sub.items()}
            acc.update(sub)
        c = (acc[kids[i][0]] + acc[kids[i][-1]]) / 2
        pos.update({j: x - c for j, x in acc.items()})
        return pos
    xs = lay(root)
    u0 = min(xs.values()); xs = {j: x - u0 for j, x in xs.items()}
    um = max(xs.values())
    L, R, T, B = pad
    X = lambda i: L + bw / 2 + (xs[i] / um) * (w - L - R - bw) if um > 0 else w / 2
    Y = lambda i: T + bh / 2 + (depth[i] / max(D, 1)) * (h - T - B - bh)
    # warn when boxes in one row or one column of rows come too close
    import sys
    rows = {}
    for n in nodes: rows.setdefault(depth[n['id']], []).append(X(n['id']))
    hgap = min([b - a - bw for r in rows.values() for a, b in zip(sorted(r), sorted(r)[1:])] or [99])
    vgap = (h - T - B - bh) / max(D, 1) - bh if D else 99
    if hgap < 14 or vgap < 30: print(f'TREE-TIGHT hgap={hgap:.0f} vgap={vgap:.0f} w={w} h={h} bw={bw} bh={bh}: {aria}', file=sys.stderr)
    g, top = [], []
    for n in nodes:
        if n['p'] is None: continue
        x1, y1, x2, y2 = X(n['p']), Y(n['p']) + bh / 2, X(n['id']), Y(n['id']) - bh / 2
        dim = n.get('st') == 'dim'
        g.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{"#E3E5EE" if dim else EDGE}" stroke-width="{1.5 if dim else 2}"/>')
        if n.get('edge') and not dim:
            mx, my = (x1 + x2) / 2, (y1 + y2) / 2
            anc = 'end' if x2 < x1 - 1 else ('start' if x2 > x1 + 1 else 'start')
            dx = -8 if anc == 'end' else 8
            top.append(f'<text x="{mx + dx:.1f}" y="{my - 8:.1f}" font-size="{edge_fs}" text-anchor="{anc}" fill="{INK}" '
                       f'stroke="#FFFFFF" stroke-width="6" stroke-linejoin="round" paint-order="stroke" {FONT}>{label_markup(n["edge"])}</text>')
    for n in nodes:
        x, y, st = X(n['id']), Y(n['id']), n.get('st', '')
        dim = st == 'dim'
        stroke = PRUNE if st == 'pruned' else (RING if st == 'ring' else INK)
        sw = 4.5 if st == 'ring' else (3 if st == 'inc' else 2)
        dash = ' stroke-dasharray="7 5"' if st == 'pruned' else ''
        fill = '#FFF6E0' if st == 'inc' else ('#F3F4F8' if st == 'pruned' else '#FFFFFF')
        if dim: stroke, sw, dash, fill = '#E3E5EE', 1.5, ' stroke-dasharray="4 4"', '#FFFFFF'
        g.append(f'<rect x="{x - bw / 2:.1f}" y="{y - bh / 2:.1f}" width="{bw}" height="{bh}" rx="10" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{dash}/>')
        if dim: continue
        lines = n.get('lines', [])
        lh = fs * 1.12
        y0 = y - (len(lines) - 1) * lh / 2 + fs * 0.35
        col = MUTED if st == 'pruned' else INK
        for k, t in enumerate(lines):
            top.append(f'<text x="{x:.1f}" y="{y0 + k * lh:.1f}" font-size="{fs}" text-anchor="middle" fill="{col}" {FONT}>{label_markup(t)}</text>')
        if st == 'pruned':
            cx, cy = x + bw / 2 - 2, y - bh / 2 + 2
            top.append(f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="11" fill="#FFFFFF" stroke="{PRUNE}" stroke-width="2"/>'
                       f'<path d="M{cx - 5:.1f},{cy - 5:.1f}L{cx + 5:.1f},{cy + 5:.1f}M{cx + 5:.1f},{cy - 5:.1f}L{cx - 5:.1f},{cy + 5:.1f}" stroke="{INK}" stroke-width="2.2"/>')
        if st == 'inc':
            top.append(star(x + bw / 2 - 2, y - bh / 2 + 2))
        if n.get('tag'):
            # a red name beside the box, joined to it by a short line: right or left side
            t, side = n['tag']; sg = 1 if side == 'right' else -1; ex = x + sg * (bw / 2 + 4)
            top.append(f'<line x1="{ex:.1f}" y1="{y:.1f}" x2="{ex + sg * 24:.1f}" y2="{y:.1f}" stroke="{TAG}" stroke-width="2.5"/>'
                       f'<text x="{ex + sg * 30:.1f}" y="{y + fs * 0.35:.1f}" font-size="{fs + 1}" font-weight="700" text-anchor="{"start" if sg > 0 else "end"}" fill="{TAG}" {FONT}>{label_markup(t)}</text>')
        if n.get('reason'):
            top.append(f'<text x="{x:.1f}" y="{y + bh / 2 + fs * 0.95:.1f}" font-size="{fs - 3}" text-anchor="middle" fill="{INK}" '
                       f'stroke="#FFFFFF" stroke-width="6" stroke-linejoin="round" paint-order="stroke" {FONT}>{label_markup(n["reason"])}</text>')
    if levels:
        for d, t in enumerate(levels):
            if d > D: break
            yy = T + bh / 2 + (d / max(D, 1)) * (h - T - B - bh) + 7
            top.append(f'<text x="6" y="{yy:.1f}" font-size="{fs - 2}" fill="{MUTED}" {FONT}>{label_markup(t)}</text>')
    return (f'<svg width="{w}" height="{h}" viewBox="0 0 {w} {h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="{esc(aria)}" '
            f'style="flex:none">' + ''.join(g) + ''.join(top) + '</svg>')
