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
