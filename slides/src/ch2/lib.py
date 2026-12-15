"""Slide and figure helpers for the Ch. 2 deck. The markup copies the EE 304 deck kinds."""
import html, math, re
from fractions import Fraction

CRUMB = 'EE 512 &nbsp;|&nbsp; Ch. 2 &nbsp;|&nbsp; Introduction to Linear Programming'
RULE = ('<svg class="rule" width="1664" height="8" aria-label="Title rule"><rect y="3" width="1664" height="2" '
        'fill="#D5D9E6"/><rect width="180" height="8" fill="#C8102E"/></svg>')
BOOK = ('<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#1C2A5E" stroke-width="1.8" '
        'stroke-linecap="round" stroke-linejoin="round" aria-label="Open book icon" style="flex:none"><path d="M3 5.5C5.5 '
        '4.5 8.5 4.5 12 6c3.5-1.5 6.5-1.5 9-.5V19c-2.5-1-5.5-1-9 .5-3.5-1.5-6.5-1.5-9-.5z"/><path d="M12 6v13.5"/></svg>')
CHECK = ('<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#C8102E" stroke-width="2" '
         'stroke-linecap="round" stroke-linejoin="round" aria-label="Check icon"><circle cx="12" cy="12" r="9"/>'
         '<path d="M8 12.5l2.7 2.7L16.5 9"/></svg>')

# colours of the deck
NAVY, INK, RED, GOLD, PALE, MUTED, BLUE = '#1C2A5E', '#23264A', '#C8102E', '#E9B824', '#D5D9E6', '#8A8FA8', '#1F5FBF'


def esc(t):
    """Escape TeX for an HTML text node (KaTeX reads textContent)."""
    return html.escape(t, quote=False)


def P(s):
    """Prose with $...$ inline maths; the rest is HTML as written."""
    return re.sub(r'\$(.+?)\$', lambda m: f'<span class="m">{esc(m.group(1))}</span>', s)


def M(tex, size=48, style='', f=False):
    """A display formula."""
    return f'<div class="M{" f" if f else ""}" style="font-size:{size}px;margin:0;{style}">{esc(tex)}</div>'


def lead(s, style='', f=False):
    return f'<p class="lead{" f" if f else ""}" style="{style}">{P(s)}</p>'


def ann(s, style='', f=False):
    return f'<p class="ann{" f" if f else ""}" style="{style}">{P(s)}</p>'


def hd(title, eb, st=None):
    s = f'<p class="st">{P(st)}</p>' if st else ''
    return (f' <div class="hd"><div class="crumb"><p>{CRUMB}</p><p class="eb">{eb}</p></div>'
            f'<h2>{P(title)}</h2>{s}{RULE}</div>\n')


def slide(title, eb, body, p='', kind='', st=None, aside='', stage_style=''):
    k = f'slide {kind}'.strip()
    return (f'<section class="{k}" data-p="{p}">\n{hd(title, eb, st)} <div class="stage" style="{stage_style}">\n'
            f'{body}\n </div>\n <aside>{aside}</aside>\n</section>\n')


def opener(n, title, chips, p, aside):
    g = ''.join(f'<span class="gv">{P(c)}</span>' for c in chips)
    return (f'<section class="slide dark" data-p="{p}">\n <div class="hd"><p class="eb" style="display:none">{title}</p></div>\n'
            ' <div style="flex:1;display:grid;grid-template-columns:1fr auto;align-items:center">\n  <div>\n'
            '   <p class="op-eb">CHAPTER 2 &nbsp;•&nbsp; Introduction to Linear Programming</p>\n'
            '   <svg width="180" height="8" aria-label="Accent rule" style="display:block;margin:36px 0 48px"><rect width="180" height="8" fill="#C8102E"/></svg>\n'
            f'   <p class="op-n">Section {n}</p>\n   <p class="op-t" style="margin-top:20px">{title}</p>\n'
            f'   <div class="gvs" style="margin-top:44px">{g}</div>\n  </div>\n  <p class="bignum">{n}</p>\n </div>\n'
            f' <aside>{aside}</aside>\n</section>\n')


def nstep(n, tex=None, note=None, size=46, top=40, html_=None, f=True):
    body = M(tex, size) if tex is not None else html_
    a = f'<p class="ann" style="margin-top:6px">{P(note)}</p>' if note else ''
    return (f'   <div class="nstep{" f" if f else ""}" style="margin-top:{top}px"><span class="n">{n}</span>'
            f'<div>{body}{a}</div></div>\n')


def example(title, eb, st, gx, qs, sol, steps, p='', label='EXTRA EXAMPLE', aside='', long=False, extra_panel='', extra_sol=''):
    """Worked-example slide: problem panel on the left, numbered solution steps on the right.
    qs: list of (letter, text, on)."""
    q = ''.join(f'   <p class="q{" on" if on else ""}"><b>({l})</b> {P(t)}</p>\n' for l, t, on in qs)
    return (f'<section class="slide tint" data-p="{p}">\n{hd(title, eb, st)} <div class="ex">\n'
            f'  <div class="panel{" long" if long else ""}">\n   <div class="ph">{BOOK}<p class="gt">{label}</p></div>\n'
            f'   <p class="gx">{P(gx)}</p>\n{q}{extra_panel}  </div>\n'
            f'  <div class="solv">\n   <div class="srow">{CHECK}<p>{sol}</p></div>\n{"".join(steps)}{extra_sol}  </div>\n'
            f' </div>\n <aside>{aside}</aside>\n</section>\n')


def card(h, inner, color='', f=False, style=''):
    c = f'card {color}'.strip() + (' f' if f else '')
    return f'<div class="{c}" style="{style}"><h3>{P(h)}</h3>{inner}</div>'


def tbox(tab, inner, green=False, f=False, style=''):
    c = 'tbox' + (' green' if green else '') + (' f' if f else '')
    return f'<div class="{c}" style="{style}"><p class="tab">{P(tab)}</p><div class="tbody">{inner}</div></div>'


def summary(title_st, cards, p, aside, cols=2):
    body = (f'  <div style="display:grid;grid-template-columns:repeat({cols},1fr);gap:32px">\n   '
            + '\n   '.join(cards) + '\n  </div>')
    return slide('Summary', title_st[0], body, p=p, kind='dark', st=title_st[1], aside=aside)


def two(left, right, rw=640, gap=60, align='center'):
    """Text column on the left, a figure of width rw on the right."""
    return (f'  <div style="display:grid;grid-template-columns:1fr {rw}px;gap:{gap}px;align-items:{align}">\n'
            f'   <div>{left}</div>\n   <div>{right}</div>\n  </div>')


def table(head, rows, style='', cls='tbl'):
    th = ''.join(f'<th>{P(h)}</th>' for h in head)
    tr = ''.join('<tr>' + ''.join(f'<td>{P(str(c))}</td>' for c in r) + '</tr>' for r in rows)
    return f'<table class="{cls}" style="background:#FFFFFF;{style}"><tr>{th}</tr>{tr}</table>'


# ---------------------------------------------------------------------------
# Linear-programming figures: inline SVG, drawn from the model data.
# A constraint is (a1, a2, rel, b) for a1 x1 + a2 x2 rel b.

_N = [0]
FONT = "font-family:'Source Sans 3',Arial,sans-serif"
HALO = 'stroke:#fff;stroke-width:7px;stroke-linejoin:round;paint-order:stroke'  # white outline that keeps labels clear of lines


def _clip(poly, a1, a2, b):
    """Keep the part of a convex polygon with a1 x + a2 y <= b (Sutherland-Hodgman)."""
    out = []
    n = len(poly)
    for i in range(n):
        p, q = poly[i], poly[(i + 1) % n]
        fp, fq = a1 * p[0] + a2 * p[1] - b, a1 * q[0] + a2 * q[1] - b
        if fp <= 1e-12:
            out.append(p)
        if (fp < -1e-12 and fq > 1e-12) or (fp > 1e-12 and fq < -1e-12):
            t = fp / (fp - fq)
            out.append((p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])))
    return out


def region(cons, box):
    (x0, x1), (y0, y1) = box
    poly = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    for a1, a2, rel, b in cons:
        if rel == '<=':
            poly = _clip(poly, a1, a2, b)
        elif rel == '>=':
            poly = _clip(poly, -a1, -a2, -b)
        if not poly:
            return []
    return poly


def line_box(a1, a2, b, box):
    """Segment of the line a1 x + a2 y = b inside the box."""
    (x0, x1), (y0, y1) = box
    pts = []
    if abs(a2) > 1e-12:
        for x in (x0, x1):
            y = (b - a1 * x) / a2
            if y0 - 1e-9 <= y <= y1 + 1e-9:
                pts.append((x, y))
    if abs(a1) > 1e-12:
        for y in (y0, y1):
            x = (b - a2 * y) / a1
            if x0 - 1e-9 <= x <= x1 + 1e-9:
                pts.append((x, y))
    uniq = []
    for p in pts:
        if all(abs(p[0] - q[0]) + abs(p[1] - q[1]) > 1e-9 for q in uniq):
            uniq.append(p)
    return uniq[:2] if len(uniq) >= 2 else None


def label_svg(s, size=30):
    """Plain label to SVG text: x_1 -> italic x with subscript 1; <= and >= to symbols."""
    d, fs = round(0.25 * size), round(0.7 * size)  # subscript drop and size in px
    s = s.replace('<=', '≤').replace('>=', '≥').replace('-', '−')
    out = ''
    i = 0
    while i < len(s):
        ch = s[i]
        if ch in 'xzwc' and (i + 1 < len(s) and s[i + 1] == '_'):
            out += f'<tspan font-style="italic">{ch}</tspan><tspan dy="{d}" font-size="{fs}">{html.escape(s[i + 2])}</tspan><tspan dy="-{d}">\u200b</tspan>'
            i += 3
            continue
        if ch in 'xzw' and (i + 1 >= len(s) or not s[i + 1].isalpha()) and (i == 0 or not s[i - 1].isalpha()):
            out += f'<tspan font-style="italic">{ch}</tspan>'
        else:
            out += html.escape(ch)
        i += 1
    return out


class Fig:
    """One plane figure. Data coordinates map to a w x h pixel frame with margins."""

    def __init__(self, xr, yr, w=640, h=560, pad=(30, 30, 70, 80), xstep=1, ystep=1, xlabel='x_1', ylabel='x_2',
                 label='Linear-programming figure', fmt=None, ytx=48):
        self.xr, self.yr, self.w, self.h = xr, yr, w, h
        self.pt, self.pr, self.pb, self.pl = pad
        self.parts, self.top = [], []
        self.label = label
        self.fmt = fmt or (lambda v: f'{v:g}'.replace('-', '−'))
        self.xstep, self.ystep, self.xlabel, self.ylabel = xstep, ystep, xlabel, ylabel
        self.ytx = ytx  # distance of the y-axis title from the axis, in px

    def X(self, v):
        return self.pl + (v - self.xr[0]) / (self.xr[1] - self.xr[0]) * (self.w - self.pl - self.pr)

    def Y(self, v):
        return self.pt + (self.yr[1] - v) / (self.yr[1] - self.yr[0]) * (self.h - self.pt - self.pb)

    def text(self, x, y, s, size=30, anchor='start', color=INK, weight=400, raw=False, top=True, tf=''):
        t = s if raw else label_svg(s, size)
        tf = f' transform="{tf}"' if tf else ''  # optional transform, used for labels laid along a line
        e = (f'<text x="{x:.1f}" y="{y:.1f}"{tf} text-anchor="{anchor}" style="{FONT};font-size:{size}px;'
             f'font-weight:{weight};fill:{color};{HALO}">{t}</text>')
        (self.top if top else self.parts).append(e)

    def note(self, xv, yv, s, dx=0, dy=0, **k):
        self.text(self.X(xv) + dx, self.Y(yv) + dy, s, **k)

    def poly(self, pts, fill=PALE, stroke='none', sw=0, opacity=1):
        if not pts:
            return
        d = 'M' + 'L'.join(f'{self.X(p[0]):.1f} {self.Y(p[1]):.1f}' for p in pts) + 'Z'
        self.parts.append(f'<path d="{d}" fill="{fill}" fill-opacity="{opacity}" stroke="{stroke}" stroke-width="{sw}"/>')

    def region(self, cons, fill=PALE, signs=True):
        c = list(cons) + ([(-1, 0, '<=', 0), (0, -1, '<=', 0)] if signs else [])
        self.poly(region(c, (self.xr, self.yr)), fill=fill)

    def seg(self, p, q, color=INK, sw=3, dash=None, top=False):
        d = f' stroke-dasharray="{dash}"' if dash else ''
        e = (f'<line x1="{self.X(p[0]):.1f}" y1="{self.Y(p[1]):.1f}" x2="{self.X(q[0]):.1f}" y2="{self.Y(q[1]):.1f}" '
             f'stroke="{color}" stroke-width="{sw}" stroke-linecap="round"{d}/>')
        (self.top if top else self.parts).append(e)

    def line(self, a1, a2, b, color=INK, sw=3, dash=None, label=None, at=None, dx=10, dy=-10, size=30, anchor='start', lcolor=None, rot=False):
        s = line_box(a1, a2, b, (self.xr, self.yr))
        if not s:
            return
        self.seg(s[0], s[1], color, sw, dash)
        if label:
            p = at if at else max(s, key=lambda q: q[1])
            if rot:  # label turned to the line's slope; dx runs along the line, dy across it
                (u0, v0), (u1, v1) = sorted(((self.X(q[0]), self.Y(q[1])) for q in s))
                a = math.degrees(math.atan2(v1 - v0, u1 - u0))
                self.text(dx, dy, label, size=size, anchor=anchor, color=lcolor or color,
                          tf=f'translate({self.X(p[0]):.1f} {self.Y(p[1]):.1f}) rotate({a:.1f})')
                return
            self.note(p[0], p[1], label, dx=dx, dy=dy, size=size, anchor=anchor, color=lcolor or color)

    def iso(self, c, z, label=None, color=RED, **k):
        self.line(c[0], c[1], z, color=color, sw=3, dash='12 8', label=label, lcolor=color, **k)

    def dot(self, xv, yv, kind='corner', label=None, dx=14, dy=-14, size=30, anchor='start', color=None):
        x, y = self.X(xv), self.Y(yv)
        if kind == 'opt':
            r1, r2 = 18, 7.5
            pts = []
            for i in range(10):
                r = r1 if i % 2 == 0 else r2
                a = -1.5708 + i * 3.14159 / 5
                import math
                pts.append(f'{x + r * math.cos(a):.1f},{y + r * math.sin(a):.1f}')
            self.top.append(f'<polygon points="{" ".join(pts)}" fill="{RED}" stroke="#FFFFFF" stroke-width="1.5"/>')
        elif kind == 'hollow':
            self.top.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="8" fill="#FFFFFF" stroke="{MUTED}" stroke-width="3"/>')
        elif kind == 'cur':
            self.top.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="13" fill="none" stroke="{BLUE}" stroke-width="3.5"/>'
                            f'<circle cx="{x:.1f}" cy="{y:.1f}" r="6" fill="{BLUE}"/>')
        else:
            self.top.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="8" fill="{color or INK}"/>')
        if label:
            self.text(x + dx, y + dy, label, size=size, anchor=anchor, color=color or (RED if kind == 'opt' else INK))

    def arrow(self, p, q, color=RED, label=None, dx=10, dy=-10, size=30):
        x1, y1, x2, y2 = self.X(p[0]), self.Y(p[1]), self.X(q[0]), self.Y(q[1])
        import math
        a = math.atan2(y2 - y1, x2 - x1)
        h = [(x2, y2), (x2 - 18 * math.cos(a - 0.4), y2 - 18 * math.sin(a - 0.4)), (x2 - 18 * math.cos(a + 0.4), y2 - 18 * math.sin(a + 0.4))]
        self.top.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{color}" stroke-width="3.5"/>'
                        f'<polygon points="{" ".join(f"{u:.1f},{v:.1f}" for u, v in h)}" fill="{color}"/>')
        if label:
            self.text(x2 + dx, y2 + dy, label, size=size, color=color)

    def svg(self, f=False):
        x0, x1, y0, y1 = self.X(self.xr[0]), self.X(self.xr[1]), self.Y(self.yr[0]), self.Y(self.yr[1])
        ax = []
        # ticks and tick labels
        v = self.xr[0]
        import math
        k = math.ceil(self.xr[0] / self.xstep - 1e-9)
        while k * self.xstep <= self.xr[1] + 1e-9:
            t = k * self.xstep
            X = self.X(t)
            ax.append(f'<line x1="{X:.1f}" y1="{y0:.1f}" x2="{X:.1f}" y2="{y0 + 8:.1f}" stroke="{INK}" stroke-width="2"/>')
            ax.append(f'<text x="{X:.1f}" y="{y0 + 38:.1f}" text-anchor="middle" style="{FONT};font-size:26px;fill:{INK}">{self.fmt(t)}</text>')
            k += 1
        k = math.ceil(self.yr[0] / self.ystep - 1e-9)
        while k * self.ystep <= self.yr[1] + 1e-9:
            t = k * self.ystep
            Y = self.Y(t)
            ax.append(f'<line x1="{x0 - 8:.1f}" y1="{Y:.1f}" x2="{x0:.1f}" y2="{Y:.1f}" stroke="{INK}" stroke-width="2"/>')
            ax.append(f'<text x="{x0 - 14:.1f}" y="{Y + 9:.1f}" text-anchor="end" style="{FONT};font-size:26px;fill:{INK}">{self.fmt(t)}</text>')
            k += 1
        # the coordinate axes where they fall inside the frame, else the frame edges
        ax_x = self.Y(0) if self.yr[0] <= 0 <= self.yr[1] else y0
        ax_y = self.X(0) if self.xr[0] <= 0 <= self.xr[1] else x0
        ax.append(f'<line x1="{x0:.1f}" y1="{ax_x:.1f}" x2="{x1:.1f}" y2="{ax_x:.1f}" stroke="{INK}" stroke-width="2.5"/>')
        ax.append(f'<line x1="{ax_y:.1f}" y1="{y0:.1f}" x2="{ax_y:.1f}" y2="{y1:.1f}" stroke="{INK}" stroke-width="2.5"/>')
        xm = (x0 + x1) / 2  # axis title position, moved off a tick label that sits under it
        tm = self.xr[0] + (xm - self.pl) / (self.w - self.pl - self.pr) * (self.xr[1] - self.xr[0])
        if abs(tm / self.xstep - round(tm / self.xstep)) < 0.3:
            xm += (self.X(self.xstep) - self.X(0)) / 2
        ax.append(f'<text x="{xm:.1f}" y="{y0 + 54:.1f}" text-anchor="middle" style="{FONT};font-size:30px;fill:{INK}">{label_svg(self.xlabel)}</text>')
        ym = (y0 + y1) / 2  # y-axis title position, moved off a tick label beside it
        tv = self.yr[1] - (ym - self.pt) / (self.h - self.pt - self.pb) * (self.yr[1] - self.yr[0])
        if abs(tv / self.ystep - round(tv / self.ystep)) < 0.3:
            ym += (self.Y(0) - self.Y(self.ystep)) / 2
        ax.append(f'<text x="{x0 - self.ytx:.1f}" y="{ym:.1f}" text-anchor="middle" transform="rotate(-90 {x0 - self.ytx:.1f} {ym:.1f})" style="{FONT};font-size:30px;fill:{INK}">{label_svg(self.ylabel)}</text>')
        _N[0] += 1
        cid = f'c2cl{_N[0]}'
        clip = f'<clipPath id="{cid}"><rect x="{x0:.1f}" y="{y1:.1f}" width="{x1 - x0:.1f}" height="{y0 - y1:.1f}"/></clipPath>'
        body = (f'<defs>{clip}</defs><g clip-path="url(#{cid})">{"".join(self.parts)}</g>'
                + ''.join(ax) + ''.join(self.top))
        cls = ' class="f"' if f else ''
        return (f'<svg{cls} width="{self.w}" height="{self.h}" viewBox="0 0 {self.w} {self.h}" aria-label="{html.escape(self.label)}" '
                f'style="flex:none;display:block">{body}</svg>')


def small(svg, w=420):
    """Scale a 640 x 560 figure down to width w."""
    return svg.replace('width="640" height="560"', f'width="{w}" height="{round(w * 560 / 640)}"')


def frac(v):
    """A number as a slide prints it."""
    f = Fraction(v).limit_denominator(100)
    return str(f.numerator) if f.denominator == 1 else f'{float(v):g}'


def illus(name, alt, w, style=''):
    """Placeholder drawing for a raster illustration; post.py swaps the converted image for the PNG."""
    ratio = {'s10': 458 / 1100, 's79': 487 / 1100, 's15': 487 / 1100, 's71': 487 / 1100}[name]
    h = round(w * ratio)
    return (f'<div style="{style}"><svg width="{w}" height="{h}" viewBox="0 0 {w} {h}" aria-label="ILLUS {name}|{html.escape(alt)}" '
            f'style="display:block"><rect width="{w}" height="{h}" fill="#fff"/></svg></div>')
