"""Figures of the Ch. 3 deck, drawn as static SVG with kit.Plot."""
import math
from kit import Plot, COL, MIX_POLY, mix_plot, label_markup, esc, FONT

W, H = 760, 640          # a full figure
SW, SH = 620, 520        # a figure beside an example panel

def classify():
    p = mix_plot('The traffic-mix region with points of each kind: a feasible solution, an infeasible solution, feasible and infeasible corners, and two adjacent corners', w=W, h=H)
    p.seg((2, 0), (2, 2), COL['iterate'], 6, op=.85); p.seg((2, 2), (1, 3), COL['iterate'], 6, op=.85)
    p.dot((0.8, 1.2), 'small', 'feasible solution', 0, 36, 'middle')
    p.dot((3.3, 1.6), 'hollow', 'infeasible solution', 0, -20, 'middle')
    p.dot((2, 2), 'current', 'feasible corner', -22, 36, 'end')
    p.dot((2, 3), 'hollow', 'infeasible corner', 14, -16)
    p.dot((4, 0), 'hollow'); p.text((4, 0), 'infeasible', 14, -44, 'start', COL['ink'], 24); p.text((4, 0), 'corner', 14, -18, 'start', COL['ink'], 24)
    p.dot((2, 0), 'plain'); p.dot((1, 3), 'plain')
    return p.svg()

def walk(path, zs, opt_last=True, unvisited=(), w=W, h=H, dashed=None, aria=''):
    p = mix_plot(aria or 'The simplex path on the traffic-mix region', w=w, h=h)
    for a, b in zip(path, path[1:]): p.seg(a, b)
    if dashed:
        for a, b in zip(dashed, dashed[1:]): p.seg(a, b, dash='12 9', op=.8)
    for i, (pt, z) in enumerate(zip(path, zs)):
        last = i == len(path) - 1
        kind = 'opt' if (last and opt_last) else ('current' if last else 'plain')
        lab = ('z* = ' if (last and opt_last) else 'z = ') + str(z)
        dx, dy, an = LABPOS.get(pt, (14, -14, 'start'))
        p.dot(pt, kind, lab, dx, dy, an)
    for pt, lab in unvisited:
        dx, dy, an = LABPOS.get(pt, (14, -14, 'start'))
        p.dot(pt, 'hollow', lab, dx, dy, an, color=COL['muted'])
    return p.svg()

LABPOS = {(0, 0): (14, -16, 'start'), (2, 0): (14, -16, 'start'), (2, 2): (20, 6, 'start'), (1, 3): (10, -20, 'start'),
          (0, 3): (14, 34, 'start'), (2, 3): (14, -16, 'start'), (3, 1): (14, -14, 'start')}

def iso():
    p = mix_plot('Dashed lines of equal z = 15x1 + 10x2 for z = 20, 40 and 50; the last one touches the region only at the corner (2,2)', w=W, h=H)
    for z, at, dx, dy, an in ((20, (0.7, 0.95), -12, 26, 'end'), (40, (0.95, 2.575), -12, 26, 'end'), (50, (0.15, 4.775), 14, -10, 'start')):
        p.line(15, 10, z, None, color=COL['objective'], dash='10 8', width=2.6)
        p.text(at, f'z = {z}', dx, dy, an, COL['objective'], 24)
    p.dot((2, 2), 'opt', 'z* = 50', 20, 6)
    p.dot((1, 1.5), 'small', 'z = 30', 12, 26)
    return p.svg()

def slack():
    p = mix_plot('At the plan (1,1) the unused video demand is s1 = 1 and the unused data demand is s2 = 2', w=W, h=H)
    p.seg((1, 1), (2, 1), COL['ink'], 3, '7 6'); p.seg((1, 1), (1, 3), COL['ink'], 3, '7 6')
    p.text((1.5, 1), 's_1 = 1', 0, 34, 'middle', COL['ink'], 26)
    p.text((1, 2), 's_2 = 2', -14, 8, 'end', COL['ink'], 26)
    p.dot((1, 1), 'current', '(1, 1)', -16, 34, 'end')
    return p.svg()

def zero_lines():
    L = [((1, 0, 2), 's_1 = 0', (2, 4.5), 10, 0, 'start'), ((0, 1, 3), 's_2 = 0', (3.7, 3), 0, -12, 'start'),
         ((1, 1, 4), 's_3 = 0', (3.1, 0.9), 16, -8, 'start')]
    p = mix_plot('Each edge of the region is the line where one of the five variables equals 0', w=W, h=H, lines=L)
    p.text((0, 1.6), 'x_1 = 0', 12, 0, 'start', COL['ink'], 25)
    p.text((0.9, 0), 'x_2 = 0', 0, -12, 'start', COL['ink'], 25)
    return p.svg()

def cross(w=W, h=H):
    p = mix_plot('Every crossing of two of the five lines: five feasible corners drawn filled, and three infeasible crossings (2,3), (4,0), (0,4) drawn hollow', w=w, h=h)
    for pt in MIX_POLY: p.dot(pt, 'plain')
    p.dot((2, 3), 'hollow', '(2, 3)', 14, -16); p.dot((4, 0), 'hollow', '(4, 0)', 14, -16); p.dot((0, 4), 'hollow', '(0, 4)', 16, 6)
    return p.svg()

def ray(w=W, h=H):
    p = mix_plot('From the origin x1 grows along the axis; s1 reaches 0 at x1 = 2, s3 would reach 0 at x1 = 4', w=w, h=h)
    p.seg((0, 0), (2, 0)); p.arrow((2, 0), (2.7, 0))
    p.dot((0, 0), 'current', 'start', 14, -18); p.dot((2, 0), 'plain', 's_1 = 0', 14, -18)
    p.dot((4, 0), 'hollow', 's_3 = 0', 14, -16, color=COL['muted'])
    return p.svg()

def ray2(w=W, h=H):
    p = mix_plot('From (2,0) x2 grows upward; s3 reaches 0 at x2 = 2, before s2 would at x2 = 3', w=w, h=h)
    p.seg((0, 0), (2, 0), op=.5); p.seg((2, 0), (2, 2)); p.arrow((2, 2), (2, 2.6))
    p.dot((2, 0), 'plain', 'z = 30', 14, -16); p.dot((2, 2), 'current', 's_3 = 0', -22, 30, 'end')
    p.dot((2, 3), 'hollow', 's_2 = 0', 14, -16, color=COL['muted'])
    return p.svg()

def shadow(w=W, h=H):
    p = Plot(w, h, aria='Link capacity raised from 4 to 5: the optimum moves from (2,2) to (2,3) and z grows from 50 to 60')
    p.region([(0, 0), (2, 0), (2, 3), (0, 3)])
    p.line(1, 0, 2, 'x_1 = 2', (2, 4.5), 10, 0); p.line(0, 1, 3, 'x_2 = 3', (3.55, 3), 0, -12)
    p.line(1, 1, 5, 'x_1 + x_2 = 5', (3.3, 1.7), 16, -8)
    p.line(1, 1, 4, None, color=COL['muted'], dash='8 7', width=2)
    p.text((3.3, 0.15), 'old: x_1 + x_2 = 4', 0, 0, 'end', COL['muted'], 23)
    p.dot((2, 2), 'plain', 'z = 50', -16, 30, 'end'); p.dot((2, 3), 'opt', 'z* = 60', 18, -14)
    return p.svg()

def new_lp(k=2, w=W, h=H):
    """max 3x1 + 2x2, x1 + x2 <= 4, x1 + 3x2 <= 9, x1 <= 3."""
    p = Plot(w, h, aria='Region of max 3x1 + 2x2 with x1 + x2 <= 4, x1 + 3x2 <= 9, x1 <= 3, and the simplex path from the origin to (3,1)')
    p.region([(0, 0), (3, 0), (3, 1), (1.5, 2.5), (0, 3)])
    p.line(1, 1, 4, 'x_1 + x_2 = 4', (0.3, 3.7), 16, -8)
    p.line(1, 3, 9, 'x_1 + 3x_2 = 9', (4.75, 2.15), 0, 0, 'end')
    p.line(1, 0, 3, 'x_1 = 3', (3, 4.5), 10, 0)
    path = [(0, 0), (3, 0), (3, 1)][:k + 1]; zs = [0, 9, 11]
    for a, b in zip(path, path[1:]): p.seg(a, b)
    for i, pt in enumerate(path):
        last = i == len(path) - 1
        dx, dy, an = {(3, 1): (16, -4, 'start'), (3, 0): (-14, -10, 'end')}.get(pt, (14, -16, 'start'))
        p.dot(pt, 'opt' if (last and k == 2) else ('current' if last else 'plain'), ('z* = ' if (last and k == 2) else 'z = ') + str(zs[i]), dx, dy, an)
    return p.svg()

def tie(w=W, h=H):
    p = mix_plot('z = 10x1 + 10x2: the x1-first path (solid) ends at (2,2) and the x2-first path (dashed) ends at (1,3); both give z = 40', w=w, h=h)
    p.seg((0, 0), (2, 0)); p.seg((2, 0), (2, 2))
    p.seg((0, 0), (0, 3), dash='12 9', op=.8); p.seg((0, 3), (1, 3), dash='12 9', op=.8)
    p.dot((0, 0), 'plain', 'z = 0', 14, -16); p.dot((2, 0), 'plain', 'z = 20', 14, -16); p.dot((0, 3), 'plain', 'z = 30', 14, 34)
    p.dot((2, 2), 'opt', 'z* = 40', 20, 6); p.dot((1, 3), 'opt', 'z* = 40', 10, -20)
    return p.svg()

def deg(k=1, w=W, h=H):
    """max 15x1 + 10x2, x1 <= 2, x2 <= 3, 3x1 + x2 <= 6: three lines meet at (2,0)."""
    p = Plot(w, h, aria='Region with x1 <= 2, x2 <= 3, 3x1 + x2 <= 6: the three lines x2 = 0, x1 = 2 and 3x1 + x2 = 6 meet at (2,0)')
    p.region([(0, 0), (2, 0), (1, 3), (0, 3)])
    p.line(1, 0, 2, 'x_1 = 2', (2, 4.5), 10, 0); p.line(0, 1, 3, 'x_2 = 3', (3.55, 3), 0, -12)
    p.line(3, 1, 6, '3x_1 + x_2 = 6', (0.42, 4.6), 14, 0)
    path = [(0, 0), (2, 0), (1, 3)]
    if k >= 1: p.seg((0, 0), (2, 0))
    if k >= 3: p.seg((2, 0), (1, 3))
    p.dot((0, 0), 'plain', 'z = 0', 14, -16)
    p.dot((2, 0), 'current' if k < 3 else 'plain', 'z = 30', 16, -18)
    if k >= 3: p.dot((1, 3), 'opt', 'z* = 45', 14, -18)
    return p.svg()

def unb(w=W, h=H):
    p = Plot(w, h, xr=(0, 5), yr=(0, 4), aria='Region -x1 + x2 <= 1, x1 - 2x2 <= 2 runs on without end; from (2,0) the ray x1 = 2 + 2t, x2 = t raises z without limit')
    p.region([(0, 0), (2, 0), (5, 1.5), (5, 4), (3, 4), (0, 1)])
    p.line(-1, 1, 1, '−x_1 + x_2 = 1', (2.2, 3.2), -14, 0, 'end')
    p.line(1, -2, 2, 'x_1 − 2x_2 = 2', (4.95, 0.5), 0, 0, 'end')
    p.seg((0, 0), (2, 0)); p.arrow((2, 0), (4, 1))
    p.text((2.9, 1.25), 'z → ∞', 0, 0, 'start', COL['iterate'], 26)
    p.dot((0, 0), 'plain', 'z = 0', 14, -16); p.dot((2, 0), 'current', 'z = 2', -18, -20, 'end')
    return p.svg()

def unb2(w=W, h=H):
    p = Plot(w, h, xr=(0, 5), yr=(0, 5), aria='Region x1 - x2 <= 2, x1 <= 4 is open upward; x2 can grow without limit from the origin')
    p.region([(0, 0), (2, 0), (4, 2), (4, 5), (0, 5)])
    p.line(1, -1, 2, 'x_1 − x_2 = 2', (4.4, 2.4), 8, 18)
    p.line(1, 0, 4, 'x_1 = 4', (4, 4.75), 10, 0)
    p.arrow((0, 0), (0, 3.2)); p.text((0, 2.2), 'x_2 grows: z = 2x_2 → ∞', 18, 0, 'start', COL['iterate'], 25)
    p.dot((0, 0), 'current', 'z = 0', 16, -18)
    return p.svg()

def mult(w=W, h=H):
    p = mix_plot('For z = 10x1 + 10x2 the whole edge from (2,2) to (1,3) is optimal with z = 40; the dashed line z = 40 runs along it', w=w, h=h)
    p.line(10, 10, 40, None, color=COL['objective'], dash='10 8', width=2.4)
    p.seg((2, 2), (1, 3), COL['objective'], 9, op=.9)
    p.dot((2, 2), 'opt', '(2, 2)', 20, 6); p.dot((1, 3), 'opt', '(1, 3)', 10, -20)
    p.dot((1.5, 2.5), 'small', '(1.5, 2.5)', -14, 30, 'end')
    return p.svg()

def walk_other(w=W, h=H):
    return walk([(0, 0), (0, 3), (1, 3)], [0, 45, 55], True, [((2, 2), 'z = 50'), ((2, 0), 'z = 20')], w, h,
                aria='Corner walk for z = 10x1 + 15x2: (0,0) to (0,3) to (1,3), where z = 55')

def cycle(w=640, h=430):
    cx, cy, R = 320, 205, 150; n = 6; g = []
    at = lambda k: (cx + 1.45 * R * math.cos(-math.pi / 2 + 2 * math.pi * k / n), cy + R * math.sin(-math.pi / 2 + 2 * math.pi * k / n))
    for k in range(n):
        (x1, y1), (x2, y2) = at(k), at((k + 1) % n); L = math.hypot(x2 - x1, y2 - y1); ux, uy = (x2 - x1) / L, (y2 - y1) / L
        s = 58 * abs(ux) + 34 * abs(uy); a, b = (x1 + ux * s, y1 + uy * s), (x2 - ux * s, y2 - uy * s)
        bx, by = b[0] - ux * 14, b[1] - uy * 14
        g.append(f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{bx:.1f}" y2="{by:.1f}" stroke="{COL["iterate"]}" stroke-width="3"/>'
                 f'<path d="M{b[0]:.1f},{b[1]:.1f}L{bx-uy*8:.1f},{by+ux*8:.1f}L{bx+uy*8:.1f},{by-ux*8:.1f}Z" fill="{COL["iterate"]}"/>')
    for k in range(n):
        x, y = at(k)
        g.append(f'<rect x="{x-50:.1f}" y="{y-28:.1f}" width="100" height="56" rx="4" fill="#FFFFFF" stroke="{COL["ink"]}" stroke-width="2.2"/>'
                 f'<text x="{x:.1f}" y="{y+10:.1f}" font-size="28" text-anchor="middle" fill="{COL["ink"]}" {FONT}>{label_markup(f"B_{k+1}")}</text>')
    g.append(f'<text x="{cx}" y="{cy-4}" font-size="25" text-anchor="middle" fill="{COL["ink"]}" {FONT}>same corner,</text>'
             f'<text x="{cx}" y="{cy+28}" font-size="25" text-anchor="middle" fill="{COL["ink"]}" {FONT}>same {label_markup("z")}</text>')
    return (f'<svg width="{w}" height="{h}" viewBox="0 0 {w} {h}" xmlns="http://www.w3.org/2000/svg" role="img" '
            f'aria-label="Six bases B1 to B6 in a ring: each degenerate pivot leads to the next and the last leads back to B1" style="flex:none">' + ''.join(g) + '</svg>')

# ---- the three-variable polyhedron, oblique projection
V3 = {'V1': (60, 60, 20), 'V2': (0, 0, 80), 'V3': (160 / 3, 280 / 3, 0), 'V4': (0, 120, 0), 'V5': (80, 0, 40), 'V6': (100, 0, 0), 'V7': (0, 0, 0)}
E3 = [('V7', 'V2'), ('V7', 'V4'), ('V7', 'V6'), ('V2', 'V4'), ('V2', 'V1'), ('V2', 'V5'), ('V4', 'V3'), ('V3', 'V1'), ('V3', 'V6'), ('V1', 'V5'), ('V5', 'V6')]
F3 = [('V7', 'V6', 'V5', 'V2'), ('V2', 'V4', 'V3', 'V1'), ('V2', 'V1', 'V5'), ('V3', 'V6', 'V5', 'V1')]
PATH3 = ['V7', 'V2', 'V2', 'V1', 'V3']
LAB3 = {'V1': (0, 46, 'middle'), 'V2': (-18, 8, 'end'), 'V3': (20, 10, 'start'), 'V4': (-4, -22, 'middle'),
        'V5': (-18, 44, 'middle'), 'V6': (-18, 30, 'end'), 'V7': (-24, 10, 'end')}

def poly3(k, w=W, h=600, coords=False):
    s = 3.6
    pr = lambda p: (150 + s * (0.5 * p[0] + 0.9 * p[1]), 420 + s * (0.35 * p[0] - 0.28 * p[1] - p[2]))
    at = lambda v: pr(V3[v]); g = []; L = []
    line = lambda a, b, c, wd, d=None: g.append(f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{b[0]:.1f}" y2="{b[1]:.1f}" stroke="{c}" stroke-width="{wd}" stroke-linecap="round"{f" stroke-dasharray=\"{d}\"" if d else ""}/>')
    for frm, tip, nm, d in (((100, 0, 0), (122, 0, 0), 'x_1', (16, 8)), ((0, 120, 0), (0, 148, 0), 'x_2', (14, 8)), ((0, 0, 80), (0, 0, 102), 'x_3', (14, 8))):
        o, q = pr(frm), pr(tip); n = math.hypot(q[0] - o[0], q[1] - o[1]); ux, uy = (q[0] - o[0]) / n, (q[1] - o[1]) / n
        line(o, (q[0] - ux * 10, q[1] - uy * 10), COL['muted'], 2)
        g.append(f'<path d="M{q[0]:.1f},{q[1]:.1f}L{q[0]-ux*14-uy*6:.1f},{q[1]-uy*14+ux*6:.1f}L{q[0]-ux*14+uy*6:.1f},{q[1]-uy*14-ux*6:.1f}Z" fill="{COL["muted"]}"/>')
        L.append(f'<text x="{q[0]+d[0]:.1f}" y="{q[1]+d[1]:.1f}" font-size="26" fill="{COL["ink"]}" {FONT}>{label_markup(nm)}</text>')
    for fc in F3:
        g.append(f'<polygon points="{" ".join(f"{at(v)[0]:.1f},{at(v)[1]:.1f}" for v in fc)}" fill="{COL["wash"]}" stroke="none"/>')
    for u, v in E3:
        back = (u, v) == ('V7', 'V4')
        line(at(u), at(v), COL['muted'] if back else COL['constraint'], 2 if back else 2.6, '7 6' if back else None)
    path = PATH3[:k + 1]
    for a, b in zip(path, path[1:]):
        if a != b: line(at(a), at(b), COL['iterate'], 7)
    cur = path[-1]
    for v in V3:
        X, Y = at(v)
        if v == cur and k == 4:
            pts = ' '.join(f'{X + (17 if i % 2 == 0 else 7.5) * math.cos(-math.pi/2 + i*math.pi/5):.1f},{Y + (17 if i % 2 == 0 else 7.5) * math.sin(-math.pi/2 + i*math.pi/5):.1f}' for i in range(10))
            L.append(f'<polygon points="{pts}" fill="{COL["objective"]}" stroke="{COL["ink"]}" stroke-width="1.5"/>')
        elif v == cur:
            L.append(f'<circle cx="{X:.1f}" cy="{Y:.1f}" r="15" fill="none" stroke="{COL["iterate"]}" stroke-width="3.2"/><circle cx="{X:.1f}" cy="{Y:.1f}" r="7" fill="{COL["iterate"]}"/>')
        else:
            L.append(f'<circle cx="{X:.1f}" cy="{Y:.1f}" r="7" fill="{COL["ink"]}" stroke="#FFFFFF" stroke-width="1.5"/>')
        dx, dy, an = LAB3[v]
        L.append(f'<text x="{X+dx:.1f}" y="{Y+dy:.1f}" font-size="26" text-anchor="{an}" fill="{COL["iterate"] if v == cur and k < 4 else COL["ink"]}" stroke="#FFFFFF" stroke-width="6" paint-order="stroke" {FONT}>{label_markup("V_" + v[1])}</text>')
    return (f'<svg width="{w}" height="{h}" viewBox="0 0 {w} {h}" xmlns="http://www.w3.org/2000/svg" role="img" '
            f'aria-label="The feasible polyhedron of the three-variable program with corners V1 to V7; the search is at {cur}" style="flex:none">' + ''.join(g) + ''.join(L) + '</svg>')
