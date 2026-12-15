"""Small axis-free diagrams and schematic plots for Chapter 2."""
from lib import Fig, NAVY, RED, GOLD, BLUE, PALE, INK, esc


class Sketch(Fig):
    """Use Fig labels with pixel coordinates and no automatic ticks."""

    def __init__(self, height, label, width=640):
        super().__init__((0, width), (0, height), w=width, h=height,
                         pad=(0, 0, 0, 0), label=label)

    def caption(self, x, y, text, color=NAVY, size=28):
        self.text(x, y, text, size, 'middle', color, 600, raw='_' not in text)

    def box(self, x, y, w, h, fill, stroke='none'):
        self.parts.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" '
                          f'fill="{fill}" stroke="{stroke}" stroke-width="3"/>')

    def path(self, d, color=NAVY, fill='none', sw=3):
        self.parts.append(f'<path d="{d}" fill="{fill}" stroke="{color}" stroke-width="{sw}"/>')

    def point(self, x, y, color=NAVY, r=7):
        self.parts.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{color}"/>')

    def svg(self):
        return (f'<svg width="{self.w}" height="{self.h}" viewBox="0 0 {self.w} {self.h}" '
                f'style="display:block;margin:12px auto 0" aria-label="{esc(self.label)}">'
                + ''.join(self.parts + self.top) + '</svg>')


def stack(rows, arrows=True):
    """Link successive stages, or list simultaneous conditions without arrows."""
    height, gap = (104, 74) if arrows else (58, 14)
    f = Sketch(len(rows) * (height + gap) - gap + 12, rows[0][0])
    for i, (title, detail) in enumerate(rows):
        y = 6 + i * (height + gap)
        color = (NAVY, BLUE, RED, NAVY)[i]
        f.box(50, y, 540, height, 'white', color)
        f.box(50, y, 12, height, color)
        if arrows:
            f.caption(320, y + 42, title, color, 30)
            f.caption(320, y + 81, detail, INK, 26)
        else:
            f.caption(207, y + 38, title, color)
            f.caption(440, y + 38, detail, INK)
        if arrows and i:
            f.path(f'M320 {y-62}v36', NAVY, sw=4)
            f.path(f'M308 {y-28}h24l-12 16Z', NAVY, NAVY)
    return f.svg()


def shares(traffic=False):
    """One possible split of the available capacity."""
    f = Sketch(150, 'Video and data' if traffic else 'Spectrum', 544)
    left, right, total = ('Video', 'Data', '4 units') if traffic else ('Service 1', 'Service 2', '10 MHz')
    # The spectrum example must satisfy the power row as well as the licence.
    split = 272 if traffic else 220
    f.caption((12 + split)/2, 34, left)
    f.caption((split + 532)/2, 34, right)
    f.box(12, 51, split-12, 34, BLUE)
    f.box(split, 51, 532-split, 34, GOLD)
    f.path('M12 94v10H532V94')
    f.caption(272, 140, total)
    return f.svg()


def traffic_plot(corners, numbered=False):
    f = Sketch(304, 'Corners' if numbered else 'Optimal edge')
    # Use the actual traffic-mix vertices in boundary order.
    pts = [(140 + 145*x, 260 - 72*y) for x, y in corners]
    f.path('M' + 'L'.join(f'{x} {y}' for x, y in pts) + 'Z', NAVY, PALE)
    if numbered:
        for i, ((x, y), (dx, dy)) in enumerate(zip(pts, [(-28,10),(28,10),(28,10),(0,-18),(-28,10)]), 1):
            f.point(x, y, RED, 9)
            f.caption(x+dx, y+dy, str(i))
    else:
        # Both lines have slope -1 in model coordinates.
        f.path('M140 116L430 260', BLUE)
        f.path('M248.75 26L520.625 161', RED)
        f.path('M285 44L430 116', RED, sw=9)
        for x, y in pts[2:4]:
            f.point(x, y, RED, 10)
        f.caption(488, 53, 'Optimal edge', RED)
        f.caption(244, 236, 'Iso-profit line', BLUE, 26)
    return f.svg()


def assumptions():
    f = Sketch(464, 'Assumptions of linear programming')
    # Straight line through the origin and two contributions to a sum.
    f.path('M56 28V156H254')
    f.path('M56 156L236 34', BLUE, sw=5)
    f.caption(155, 204, 'Proportionality')
    f.box(374, 46, 82, 28, BLUE)
    f.box(456, 85, 126, 28, GOLD)
    f.box(374, 124, 82, 28, BLUE)
    f.box(456, 124, 126, 28, GOLD)
    f.caption(478, 204, 'Additivity')
    # A fractional position on a continuum and a fixed coefficient.
    f.path('M34 352H276M34 337v30M276 337v30')
    f.point(155, 352, RED, 10)
    f.caption(155, 318, '1.5', RED)
    f.caption(155, 430, 'Real-valued variables', NAVY, 26)
    f.path('M382 272V382H578')
    f.path('M382 322H578', BLUE, sw=5)
    f.caption(480, 300, 'c_j', BLUE)
    f.caption(480, 430, 'Exact data')
    return f.svg()


def addition():
    f = Sketch(244, 'Separate effects and total effect')
    for y, label, a, b in [(20, 'c_1x_1', 196, 0), (94, 'c_2x_2', 0, 150),
                            (180, 'Total effect', 196, 150)]:
        f.caption(100, y+29, label)
        f.box(214, y, a, 38, BLUE)
        f.box(214+a, y, b, 38, GOLD)
    f.path('M32 155H604', PALE)
    return f.svg()


def rounding():
    f = Sketch(222, 'LP optimum and both roundings', 544)
    # Map (x1, x2) to (62 + 120*x1, 202 - 71*x2).
    f.path('M62 202V166.5L242 60L482 202Z', NAVY, PALE)
    for i in range(4):
        for j in range(3):
            x, y = 62+120*i, 202-71*j
            if j == 2 and i in (1, 2):
                f.path(f'M{x-9} {y-9}l18 18m0 -18l-18 18', RED, sw=5)
            else:
                f.point(x, y, INK, 6)
    f.point(242, 60, BLUE, 10)
    f.caption(242, 31, 'LP optimum', BLUE, 26)
    return f.svg()


def units():
    f = Sketch(192, 'Link capacity', 544)
    # Aligned scales put the real limit and the overloaded plan at the same ticks.
    for y, name, limit, plan, dy in [(64, 'units', '4', '5', -20), (122, 'Mb/s', '400', '500', 48)]:
        f.caption(64, y+9, name)
        f.path(f'M136 {y}H516')
        for x, value, color in [(440, limit, NAVY), (516, plan, RED)]:
            f.path(f'M{x} {y-9}v18', color)
            f.caption(x, y+dy, value, color, 26)
        f.path(f'M440 {y}h76', RED, sw=6)
    return f.svg()
