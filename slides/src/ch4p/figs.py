"""Figures of the Ch. 4 deck, drawn as static SVG with kit.Plot."""
import math
from kit import Plot, COL

W, H = 760, 640          # a full figure
SW, SH = 620, 520        # a figure beside a tableau or an example panel

def run_base(aria, w=W, h=H, seg=True):
    """The running model: x1 <= 2, x2 <= 3, x1 + x2 = 4; the feasible set is the segment (1,3)-(2,2)."""
    p = Plot(w, h, aria=aria)
    p.line(1, 0, 2, 'x_1 = 2', (2, 4.5), 10, 0)
    p.line(0, 1, 3, 'x_2 = 3', (4.0, 3), 0, -12)
    p.line(1, 1, 4, 'x_1 + x_2 = 4', (3.3, 0.7), 12, 0)
    if seg: p.seg((1, 3), (2, 2), COL['region'], 11, op=.6)
    return p

def equality(w=W, h=H):
    p = run_base('With x1 + x2 = 4 the feasible set is the segment from (1,3) to (2,2); the origin is not on it', w, h)
    p.dot((0, 0), 'hollow', '(0, 0) infeasible', 16, -16)
    p.dot((1, 3), 'plain', '(1, 3)', 14, -16); p.dot((2, 2), 'plain', '(2, 2)', 18, -12)
    p.text((1.5, 2.5), 'feasible set', 22, -16, 'start', COL['region'], 25)
    return p.svg()

RPTS = [(0, 0), (0, 3), (1, 3), (2, 2)]
RLAB = {(0, 0): (16, -16, 'start'), (0, 3): (16, 34, 'start'), (1, 3): (14, -16, 'start'), (2, 2): (18, -12, 'start')}

def run_path(k, labels, w=W, h=H, aria=''):
    """The two-phase walk of the running model up to point k, one label per point."""
    p = run_base(aria or 'Phase I walks from (0,0) to (0,3) to (1,3); Phase II moves along the segment to (2,2)', w, h)
    pts = RPTS[:k + 1]
    for a, b in zip(pts, pts[1:]): p.seg(a, b)
    for i, pt in enumerate(pts):
        last = i == len(pts) - 1
        kind = ('opt' if pt == (2, 2) else 'current') if last else ('hollow' if i < 2 else 'plain')
        dx, dy, an = RLAB[pt]
        p.dot(pt, kind, labels[i], dx, dy, an)
    return p.svg()

def bigm_path(k, w=W, h=H):
    p = run_base('The Big-M run walks from (0,0) to (2,0) to (2,2)', w, h)
    pts = [(0, 0), (2, 0), (2, 2)][:k + 1]; lab = ['z = −4M', 'z = 30 − 2M', 'z* = 50']
    for a, b in zip(pts, pts[1:]): p.seg(a, b)
    pos = [(16, -16, 'start'), (16, -16, 'start'), (18, -12, 'start')]
    for i, pt in enumerate(pts):
        last = i == len(pts) - 1
        p.dot(pt, ('opt' if i == 2 else 'current') if last else 'hollow', lab[i], *pos[i])
    return p.svg()

def geq(w=W, h=H):
    p = Plot(w, h, xr=(0, 6.6), yr=(0, 5.6), aria='The half-plane 3x1 + 5x2 >= 20: at (4,3) the surplus is 7; at the origin it would be -20')
    p.region([(20 / 3, 0), (6.6, 0), (6.6, 5.6), (0, 5.6), (0, 4)])
    p.line(3, 5, 20, '3x_1 + 5x_2 = 20', (0.3, 3.82), 12, -10)
    p.dot((4, 3), 'current', 'surplus 7', 16, -16)
    p.dot((0, 0), 'hollow', 'surplus −20', 16, -16)
    return p.svg()

def negrhs(w=W, h=H):
    p = Plot(w, h, xr=(0, 7.4), yr=(0, 5.6), aria='The row -3x1 + 2x2 <= -12 keeps the points with 3x1 - 2x2 >= 12, to the right of the line; the origin is outside')
    p.region([(4, 0), (7.4, 0), (7.4, 5.1)])
    p.line(3, -2, 12, '3x_1 − 2x_2 = 12', (6.9, 4.35), -14, 0, 'end')
    p.dot((0, 0), 'hollow', '(0, 0) infeasible', 16, -16)
    p.dot((6, 3), 'plain', '(6, 3)', 16, 6)
    p.dot((4, 0), 'opt', '(4, 0)', -14, -18, 'end')
    return p.svg()

def free(w=W, h=H):
    """max 2x1 - x2, x1 <= 3, x1 + x2 >= 1, x2 free."""
    p = Plot(w, h, xr=(0, 4.4), yr=(-3, 3), pad=(78, 30, 34, 72), ystep=2, aria='x2 may be negative: the region x1 between 0 and 3, x1 + x2 >= 1 reaches below the x1-axis; the optimum is (3,-2)')
    p.region([(0, 1), (3, -2), (3, 3), (0, 3)])
    p.g.append(f'<line x1="{p.sx(0):.1f}" y1="{p.sy(0):.1f}" x2="{p.sx(4.4):.1f}" y2="{p.sy(0):.1f}" stroke="{COL["ink"]}" stroke-width="1.6" stroke-dasharray="6 5"/>')
    p.line(1, 0, 3, 'x_1 = 3', (3, 2.6), 10, 0)
    p.line(1, 1, 1, 'x_1 + x_2 = 1', (0.15, 0.85), 12, -14)
    p.text((4.35, 0), 'x_2 = 0', 0, -10, 'end', COL['muted'], 23)
    p.dot((3, -2), 'opt')
    p.text((0.12, -2.55), 'z* = 8 at (3, −2)', 0, 0, 'start')
    p.dot((1, 0), 'plain', 'z = 2', -14, 30, 'end')
    return p.svg()

MINREG = [(0, 4), (0, 5.4), (6.6, 5.4), (6.6, 0), (6, 0), (3, 1)]
MLAB = {(0, 0): (16, -16, 'start'), (0, 2): (16, -12, 'start'), (3, 1): (14, -14, 'start'), (0, 4): (16, -10, 'start')}

def min_path(k, labels, w=W, h=H):
    """min 3x1 + 2x2, x1 + x2 >= 4, x1 + 3x2 >= 6: the walk (0,0) -> (0,2) -> (3,1) -> (0,4) up to point k."""
    p = Plot(w, h, xr=(0, 6.6), yr=(0, 5.4), aria='Region x1 + x2 >= 4, x1 + 3x2 >= 6, away from the origin; Phase I walks (0,0), (0,2), (3,1) and Phase II moves to (0,4)')
    p.region(MINREG)
    p.line(1, 1, 4, 'x_1 + x_2 = 4', (0.45, 3.55), 14, -4)
    p.line(1, 3, 6, 'x_1 + 3x_2 = 6', (6.5, 0), 0, -60, 'end')
    pts = [(0, 0), (0, 2), (3, 1), (0, 4)][:k + 1]
    for a, b in zip(pts, pts[1:]): p.seg(a, b)
    for i, pt in enumerate(pts):
        last = i == len(pts) - 1
        kind = ('opt' if i == 3 else 'current') if last else ('hollow' if i < 2 else 'plain')
        p.dot(pt, kind, labels[i], *MLAB[pt])
    return p.svg()

def inf_path(k, labels, w=W, h=H, gap=False):
    """x1 <= 2, x2 <= 3, x1 + x2 >= 6: no feasible point. Phase I walks (0,0) -> (2,0) -> (2,3)."""
    p = Plot(w, h, xr=(0, 6.6), yr=(0, 6.6), aria='The box x1 <= 2, x2 <= 3 and the half-plane x1 + x2 >= 6 do not meet; Phase I stops at (2,3), one unit short')
    p.region([(0, 0), (2, 0), (2, 3), (0, 3)], fill='rgba(40,86,126,0.10)')
    p.region([(6, 0), (6.6, 0), (6.6, 6.6), (0, 6.6), (0, 6)], fill='rgba(40,86,126,0.10)')
    p.line(1, 0, 2, 'x_1 = 2', (2, 6.2), 10, 0)
    p.line(0, 1, 3, 'x_2 = 3', (6.5, 3), 0, -12, 'end')
    p.line(1, 1, 6, 'x_1 + x_2 = 6', (6.5, 1.6), 0, 0, 'end')
    pts = [(0, 0), (2, 0), (2, 3)][:k + 1]
    for a, b in zip(pts, pts[1:]): p.seg(a, b)
    pos = [(16, -16, 'start'), (16, -16, 'start'), (-16, -16, 'end')]
    for i, pt in enumerate(pts):
        p.dot(pt, 'current' if i == len(pts) - 1 else 'hollow', labels[i], *pos[i])
    if k == 2 and gap:
        p.seg((2, 3), (2.5, 3.5), COL['ink'], 3, '7 6')
        p.text((2.5, 3.5), 'gap: W = 1', 12, -4, 'start', COL['ink'], 24)
    return p.svg()

def conv_path(k, labels, w=W, h=H, opt=None):
    """x1 <= 2, x2 = 3, x1 + x2 >= 4: the feasible set is the segment (1,3)-(2,3)."""
    p = Plot(w, h, xr=(0, 4.8), yr=(0, 4.8), aria='With x2 = 3 and x1 + x2 >= 4 the feasible set is the segment from (1,3) to (2,3); Phase I walks (0,0), (0,3), (1,3)')
    p.line(1, 0, 2, 'x_1 = 2', (2, 4.5), 10, 0)
    p.line(0, 1, 3, 'x_2 = 3', (4.0, 3), 0, -12)
    p.line(1, 1, 4, 'x_1 + x_2 = 4', (3.3, 0.7), 12, 0)
    p.seg((1, 3), (2, 3), COL['region'], 11, op=.6)
    pts = [(0, 0), (0, 3), (1, 3), (2, 3)][:k + 1]
    for a, b in zip(pts, pts[1:]): p.seg(a, b)
    pos = {(0, 0): (16, -16, 'start'), (0, 3): (16, 34, 'start'), (1, 3): (18, -16, 'start'), (2, 3): (10, -22, 'start')}
    for i, pt in enumerate(pts):
        last = i == len(pts) - 1
        kind = ('opt' if pt == opt else 'current') if last else ('hollow' if i < 2 else 'plain')
        p.dot(pt, kind, labels[i], *pos[pt])
    return p.svg()

def red_path(k, labels, w=W, h=H):
    """x1 + x2 = 2 and 2x1 + 2x2 = 4 (the same line), x1 <= 1: feasible segment (0,2)-(1,1)."""
    p = Plot(w, h, xr=(0, 3.2), yr=(0, 3.2), aria='The two equalities are the same line x1 + x2 = 2; with x1 <= 1 the feasible set is the segment from (0,2) to (1,1); Phase I walks (0,0), (1,0), (1,1)')
    p.line(1, 1, 2, 'x_1 + x_2 = 2', (2.0, 0.0), 10, -12)
    p.line(1, 0, 1, 'x_1 = 1', (1, 3.0), 10, 0)
    p.seg((0, 2), (1, 1), COL['region'], 11, op=.6)
    pts = [(0, 0), (1, 0), (1, 1)][:k + 1]
    for a, b in zip(pts, pts[1:]): p.seg(a, b)
    pos = [(12, -8, 'start'), (18, 28, 'start'), (16, -14, 'start')]
    for i, pt in enumerate(pts):
        last = i == len(pts) - 1
        p.dot(pt, ('opt' if i == 2 else 'current') if last else 'hollow', labels[i], *pos[i])
    return p.svg()

def rhs_range(w=W, h=H):
    """b1 from 1 to 4: the optimum slides along the capacity line from (1,3) to (4,0)."""
    p = Plot(w, h, xr=(0, 4.8), yr=(0, 4.8), aria='As the limit x1 <= b1 moves from 1 to 4, the optimum slides along x1 + x2 = 4 from (1,3) to (4,0)')
    p.line(0, 1, 3, 'x_2 = 3', (4.0, 3), 12, -12)
    p.line(1, 1, 4, 'x_1 + x_2 = 4', (2.6, 1.4), 14, -4)
    for b, lab in ((1, 'b_1 = 1'), (2, 'b_1 = 2'), (4, 'b_1 = 4')):
        p.line(1, 0, b, None, color=COL['muted'] if b != 2 else COL['constraint'], dash=None if b == 2 else '8 7', width=2.2)
        p.text((b, 4.55), lab, 8, 0, 'start', COL['muted'] if b != 2 else COL['constraint'], 23)
    p.seg((1, 3), (4, 0), COL['iterate'], 7, op=.55)
    p.dot((1, 3), 'plain', 'z* = 45', -12, 32, 'end'); p.dot((2, 2), 'opt', 'z* = 50', 18, -12)
    p.dot((4, 0), 'plain', 'z* = 60', 12, -14, 'start')
    return p.svg()

def obj_range(w=W, h=H):
    """The objective line through (2,2) for c1 = 15; for c1 = 10 the objective line is the capacity line itself."""
    p = run_base('The objective line 15x1 + 10x2 = 50 touches the segment only at (2,2); for c1 = 10 the objective line lies along x1 + x2 = 4', w, h)
    p.line(15, 10, 50, None, color=COL['objective'], dash='10 8', width=2.6)
    p.text((0.36, 4.45), 'c_1 = 15', 26, 4, 'start', COL['objective'], 24)
    for i, t in enumerate(('c_1 = 10: lines of', 'equal z run along', 'x_1 + x_2 = 4')):
        p.text((0.12, 0.95), t, 0, 30 * i, 'start', COL['muted'], 23)
    p.dot((2, 2), 'opt', '(2, 2)', 18, -12); p.dot((1, 3), 'plain', '(1, 3)', -12, 32, 'end')
    return p.svg()

def algos(w=W, h=H):
    p = Plot(w, h, xr=(0, 4.8), yr=(0, 4.8), aria='The simplex method walks along edges from corner to corner (solid); an interior-point method cuts through the inside (dashed)')
    poly = [(0, 0), (3, 0), (4, 1.5), (3, 3.6), (1, 4), (0, 2.5)]
    p.region(poly)
    for a, b in zip(poly, poly[1:] + poly[:1]): p.seg(a, b, COL['constraint'], 2.4)
    for a, b in zip([(0, 0), (3, 0), (4, 1.5)], [(3, 0), (4, 1.5), (3, 3.6)]): p.seg(a, b, COL['iterate'], 6)
    pts = [(1.2, 1.0), (1.8, 1.9), (2.4, 2.8), (2.85, 3.4), (3, 3.6)]
    for a, b in zip(pts, pts[1:]): p.seg(a, b, COL['objective'], 4, '10 8')
    for q in pts[:-1]: p.dot(q, 'small')
    for q in [(0, 0), (3, 0), (4, 1.5)]: p.dot(q, 'plain')
    p.dot((3, 3.6), 'opt', 'optimum', 20, -16)
    p.text((4.0, 1.0), 'simplex:', 14, 0, 'start', COL['iterate'], 24)
    p.text((4.0, 1.0), 'edges', 14, 28, 'start', COL['iterate'], 24)
    p.text((1.2, 1.0), 'interior point', -14, 30, 'start', COL['objective'], 24)
    return p.svg()
