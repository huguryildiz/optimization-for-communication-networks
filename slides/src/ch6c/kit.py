"""Building blocks for the Ch. 6c deck: slide markup and graph figures (static SVG).
build_ch6c.py imports this and writes src/ch6c/part*.body.html."""
import html, math

# ---------------------------------------------------------------- markup
CRUMB = 'EE 512 &nbsp;|&nbsp; Ch. 6c &nbsp;|&nbsp; Optimization in Wireless Networks'
RULE = '<svg class="rule" width="1664" height="8" aria-label="Title rule"><rect y="3" width="1664" height="2" fill="#D5D9E6"/><rect width="180" height="8" fill="#C8102E"/></svg>'
BOOK = '<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#1C2A5E" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-label="Open book icon" style="flex:none"><path d="M3 5.5C5.5 4.5 8.5 4.5 12 6c3.5-1.5 6.5-1.5 9-.5V19c-2.5-1-5.5-1-9 .5-3.5-1.5-6.5-1.5-9-.5z"/><path d="M12 6v13.5"/></svg>'
CHECK = '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#C8102E" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-label="Check icon"><circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16.5 9"/></svg>'

def tx(t): return t.replace('<', '\\lt ').replace('>', '\\gt ')
def m(t): return f'<span class="m">{tx(t)}</span>'
def M(t, size=48, extra=''): return f'<div class="M{(" " + extra) if extra else ""}" style="font-size:{size}px;margin:0">{tx(t)}</div>'
def esc(s): return html.escape(s, quote=False)

def head(sec, title, st=None):
    s = f'<p class="st">{st}</p>' if st else ''
    return f'<div class="hd"><div class="crumb"><p>{CRUMB}</p><p class="eb">{sec}</p></div><h2>{title}</h2>{s}{RULE}</div>'

def slide(sec, title, body, aside, p='', cls='', st=None):
    c = 'slide' + (' ' + cls if cls else '')
    return f'<section class="{c}" data-p="{p}">\n {head(sec, title, st)}\n {body}\n <aside>{aside}</aside>\n</section>\n'

def stage(inner, style=''):
    return f'<div class="stage"{f" style=\"{style}\"" if style else ""}>{inner}</div>'

def lead(t, style='', f=False): return f'<p class="lead{" f" if f else ""}"{f" style=\"{style}\"" if style else ""}>{t}</p>'
def ann(t, style='', f=False): return f'<p class="ann{" f" if f else ""}"{f" style=\"{style}\"" if style else ""}>{t}</p>'

def card(h, inner, kind='', f=False, style=''):
    cl = 'card' + (' ' + kind if kind else '') + (' f' if f else '')
    return f'<div class="{cl}"{f" style=\"{style}\"" if style else ""}><h3>{h}</h3>{inner}</div>'

def tbox(tab, inner, green=False, f=False, style='', sm=False):
    cl = 'tbox' + (' green' if green else '') + (' f' if f else '') + (' sm' if sm else '')
    return f'<div class="{cl}"{f" style=\"{style}\"" if style else ""}><p class="tab">{tab}</p><div class="tbody">{inner}</div></div>'

def nstep(n, body, note=None, f=True, mt=36):
    a = f'<p class="ann" style="margin-top:6px">{note}</p>' if note else ''
    return f'<div class="nstep{" f" if f else ""}" style="margin-top:{mt}px"><span class="n">{n}</span><div>{body}{a}</div></div>'

def panel(kind, given, qs, long=False, fig=''):
    """kind: 'EXAMPLE' or 'EXTRA EXAMPLE'; qs: list of (label, text, on)."""
    q = ''.join(f'<p class="q{" on" if on else ""}"><b>({lab})</b> {t}</p>' for lab, t, on in qs)
    return (f'<div class="panel{" long" if long else ""}"><div class="ph">{BOOK}<p class="gt">{kind}</p></div>'
            f'<p class="gx">{given}</p>{q}{fig}</div>')

def solv(label, steps):
    return f'<div class="solv"><div class="srow">{CHECK}<p>{label}</p></div>{"".join(steps)}</div>'

def example(sec, title, st, pan, sol, aside, p=''):
    return slide(sec, title, f'<div class="ex">\n  {pan}\n  {sol}\n </div>', aside, p, 'tint', st)

def opener(num, title, chapter_line='CHAPTER 6c &nbsp;•&nbsp; Optimization in Wireless Networks', p=''):
    body = (f'<div style="flex:1;display:grid;grid-template-columns:1fr auto;align-items:center"><div>'
            f'<p class="op-eb">{chapter_line}</p>'
            f'<svg width="180" height="8" aria-label="Accent rule" style="display:block;margin:36px 0 48px"><rect width="180" height="8" fill="#C8102E"/></svg>'
            f'<p class="op-n">Section {num}</p><p class="op-t" style="margin-top:20px">{title}</p></div>'
            f'<p class="bignum">{num}</p></div>')
    return (f'<section class="slide dark" data-p="{p}">\n <div class="hd"><p class="eb" style="display:none">{title}</p></div>\n'
            f' {body}\n <aside>Opener of section {num}.</aside>\n</section>\n')

# ---------------------------------------------------------------- graph figures (static SVG)
COL = dict(flow='#14707F', cut='#8B3A62', iterate='#6A5A92', constraint='#28567E', objective='#C08422',
           ink='#23264A', muted='#9AA0B8', faint='#C9CDDA', region='#4A7A46')
FONT = "font-family=\"'Source Sans 3',Arial,sans-serif\""

def tw(s, size):
    """Rough width of a text run in px, for the frame check."""
    import re
    s = re.sub(r'<[^>]+>', '', s)
    return sum(0.30 if ch in ' ,.[]()|:;1lij' else 0.56 for ch in s) * size

class Graph:
    """A node-link drawing. Positions are given in a 640 x 440 box and scaled by k."""
    def __init__(self, nodes, k=1.15, pad=(30, 30, 30, 30), w=None, h=None, r=25, aria='', box=(640, 440)):
        self.k, self.r, self.aria = k, r, aria
        self.l, self.t = pad[3], pad[0]
        self.w = w or round(box[0] * k + pad[1] + pad[3]); self.h = h or round(box[1] * k + pad[0] + pad[2])
        self.P = {n: (self.l + x * k, self.t + y * k) for n, (x, y) in nodes.items()}
        self.under, self.lines, self.over, self.boxes = [], [], [], []
        self.segs, self.pend, self.nr = [], [], {}    # drawn straight segments; labels placed at the end; node radii
        self.heads = []                               # arrowhead boxes

    def _bb(self, x0, y0, x1, y1, what):
        self.boxes.append((x0, y0, x1, y1, what))

    def text(self, x, y, s, size=26, color=None, anchor='middle', weight='400', halo=True, italic=False):
        s = s.replace('∞', '<tspan font-family="Arial, sans-serif" font-size="1.15em">∞</tspan>')
        h = 'stroke="#FFFFFF" stroke-width="8" stroke-linejoin="round" paint-order="stroke" ' if halo else ''
        it = ' font-style="italic"' if italic else ''
        self.over.append(f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size}" font-weight="{weight}" text-anchor="{anchor}" '
                         f'fill="{color or COL["ink"]}" {h}{FONT}{it}>{s}</text>')
        wd = tw(s, size); x0 = x - wd / 2 if anchor == 'middle' else (x - wd if anchor == 'end' else x)
        self._bb(x0 - 4, y - size * 0.80, x0 + wd + 4, y + size * 0.25, 'text ' + s)

    def edge(self, u, v, label=None, dir=False, color=None, width=2.4, dash=None, bend=0, at=0.5, lsize=26, lcolor=None, op=1, lbox=True, side=1, lat=None):
        """A link from u to v; bend (px) curves it to the left of u->v; label sits on the link with a white box."""
        import math
        (x1, y1), (x2, y2) = self.P[u], self.P[v]
        L = math.hypot(x2 - x1, y2 - y1); ux, uy = (x2 - x1) / L, (y2 - y1) / L; nx, ny = uy, -ux   # left normal (y down)
        mx, my = (x1 + x2) / 2 + nx * bend * 2, (y1 + y2) / 2 + ny * bend * 2                     # control point
        c = color or COL['ink']; d = f' stroke-dasharray="{dash}"' if dash else ''
        # end points on the circles, along the curve's end tangents
        def toward(px, py, qx, qy, dist):
            D = math.hypot(qx - px, qy - py); return px + (qx - px) / D * dist, py + (qy - py) / D * dist
        sx, sy = toward(x1, y1, mx, my, self.r) if bend else toward(x1, y1, x2, y2, self.r)
        ex, ey = toward(x2, y2, mx, my, self.r) if bend else toward(x2, y2, x1, y1, self.r)
        if dir:
            tx, ty = (ex - mx, ey - my) if bend else (ex - sx, ey - sy); T = math.hypot(tx, ty); tx, ty = tx / T, ty / T
            bx, by = ex - tx * 18, ey - ty * 18
            head = f'<path d="M{ex:.1f},{ey:.1f}L{bx - ty * 8:.1f},{by + tx * 8:.1f}L{bx + ty * 8:.1f},{by - tx * 8:.1f}Z" fill="{c}" opacity="{op}"/>'
            ex2, ey2 = bx + tx * 2, by + ty * 2
            self.heads.append((min(ex, bx) - 9, min(ey, by) - 9, max(ex, bx) + 9, max(ey, by) + 9))
        else:
            head, ex2, ey2 = '', ex, ey
        if bend:
            self.lines.append(f'<path d="M{sx:.1f},{sy:.1f}Q{mx:.1f},{my:.1f} {ex2:.1f},{ey2:.1f}" fill="none" stroke="{c}" stroke-width="{width}" stroke-linecap="round"{d} opacity="{op}"/>' + head)
            lx = (1 - at) ** 2 * x1 + 2 * (1 - at) * at * mx + at ** 2 * x2; ly = (1 - at) ** 2 * y1 + 2 * (1 - at) * at * my + at ** 2 * y2
        else:
            self.segs.append((sx, sy, ex, ey))
            self.lines.append(f'<line x1="{sx:.1f}" y1="{sy:.1f}" x2="{ex2:.1f}" y2="{ey2:.1f}" stroke="{c}" stroke-width="{width}" stroke-linecap="round"{d} opacity="{op}"/>' + head)
            # the label sits on the visible shaft, between the circle and the arrow base
            lx, ly = sx + (ex2 - sx) * at, sy + (ey2 - sy) * at
        if label is not None:
            s = str(label); wd = tw(s, lsize) + 12; hh = lsize + 4
            if lat: lx, ly = lat                   # a hand-placed label centre (figure px)
            elif not bend:
                # straight edges: the label is placed at the end, on its shaft if it fits there and is clear
                self.pend.append(dict(s=s, wd=wd, hh=hh, a=(sx, sy), b=(ex2, ey2), n=(nx, ny), u=(ux, uy), side=side,
                                      seg=len(self.segs) - 1, c=lcolor or c, size=lsize, box=lbox, what=f'label {u}{v} {s}'))
                label = None
        if label is not None:
            self._label(lx, ly, s, wd, hh, lcolor or c, lsize, lbox, f'label {u}{v} {s}')
        for px, py in ((sx, sy), (ex, ey)): self._bb(px - 9, py - 9, px + 9, py + 9, f'end {u}{v}')
        if bend: self._bb(min(mx, (x1 + x2) / 2) - 4, min(my, (y1 + y2) / 2) - 4, max(mx, (x1 + x2) / 2) + 4, max(my, (y1 + y2) / 2) + 4, f'bend {u}{v}')

    def _label(self, lx, ly, s, wd, hh, c, size, box, what):
        """An edge label: a white box with the value, centred at (lx, ly)."""
        if box:
            self.over.append(f'<rect x="{lx - wd / 2:.1f}" y="{ly - hh / 2:.1f}" width="{wd:.1f}" height="{hh:.1f}" rx="6" fill="#FFFFFF" stroke="{c}" stroke-width="1.2" opacity="0.97"/>')
        self.over.append(f'<text x="{lx:.1f}" y="{ly + size * 0.34:.1f}" font-size="{size}" font-weight="600" text-anchor="middle" fill="{c}" {FONT}>{s}</text>')
        self._bb(lx - wd / 2, ly - hh / 2, lx + wd / 2, ly + hh / 2, what)

    def _place(self):
        """Put each pending label beside its line at the first spot clear of nodes, lines and other labels."""
        import math
        def seg_len(x1, y1, x2, y2, r):               # length of a segment inside a box (Liang-Barsky)
            t0, t1 = 0.0, 1.0; dx, dy = x2 - x1, y2 - y1
            for p, q in ((-dx, x1 - r[0]), (dx, r[2] - x1), (-dy, y1 - r[1]), (dy, r[3] - y1)):
                if p == 0:
                    if q < 0: return 0
                else:
                    t = q / p
                    if p < 0: t0 = max(t0, t)
                    else: t1 = min(t1, t)
                    if t0 > t1: return 0
            return (t1 - t0) * math.hypot(dx, dy)
        placed = [b for b in self.boxes if b[4].startswith('label') or b[4].startswith('text')]
        for L in self.pend:
            (ax, ay), (bx, by), (nx, ny), (ux, uy) = L['a'], L['b'], L['n'], L['u']; wd, hh = L['wd'], L['hh']
            shaft = math.hypot(bx - ax, by - ay); along = abs(ux) * wd + abs(uy) * hh
            base = (abs(nx) * wd + abs(ny) * hh) / 2 + 6
            cands = []                                   # (penalty, centre): on the shaft first, then beside it
            for t in (0.5, 0.42, 0.58, 0.34, 0.66):
                if t * shaft >= along / 2 + 4 and (1 - t) * shaft >= along / 2 + 4:
                    cands.append((abs(t - 0.5) * 0.01, ax + (bx - ax) * t, ay + (by - ay) * t))
            for sd in (L['side'], -L['side']):
                for extra in (0, 6, 12, 18, 26):
                    for t in (0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8):
                        cands.append((0.2 + (0.01 if sd != L['side'] else 0) + extra * 0.01 + abs(t - 0.5) * 0.01,
                                      ax + (bx - ax) * t + nx * (base + extra) * sd, ay + (by - ay) * t + ny * (base + extra) * sd))
            best = None
            for pen, cx, cy in cands:
                r = (cx - wd / 2 - 3, cy - hh / 2 - 3, cx + wd / 2 + 3, cy + hh / 2 + 3)
                bad = sum(seg_len(*g, r) for i, g in enumerate(self.segs) if i != L['seg'])
                for n, (px, py) in self.P.items():       # node circles, a ringed node with its ring
                    qx, qy = max(r[0], min(px, r[2])), max(r[1], min(py, r[3]))
                    if math.hypot(qx - px, qy - py) < self.nr.get(n, self.r + 3): bad += 100
                for h in self.heads:                     # arrowheads
                    if min(r[2], h[2]) > max(r[0], h[0]) + 2 and min(r[3], h[3]) > max(r[1], h[1]) + 2: bad += 50
                for b in placed:                         # labels already placed
                    if min(r[2], b[2]) > max(r[0], b[0]) and min(r[3], b[3]) > max(r[1], b[1]): bad += 100
                if r[0] < 2 or r[1] < 2 or r[2] > self.w - 2 or r[3] > self.h - 2: bad += 1000
                if best is None or bad + pen < best[0]: best = (bad + pen, cx, cy)
            self._label(best[1], best[2], L['s'], wd, hh, L['c'], L['size'], L['box'], L['what'])
            placed.append(self.boxes[-1])

    def node(self, n, kind='plain', name=None):
        """kind: plain, dim (not yet reached), cur (ringed: the node of this step), done (filled pale: permanent / in tree), src, sink."""
        x, y = self.P[n]; r = self.r
        fill, stroke, dash, tc = '#FFFFFF', COL['ink'], '', COL['ink']
        if kind == 'dim': stroke, dash, tc = COL['muted'], ' stroke-dasharray="5 4"', COL['muted']
        if kind == 'done': fill = '#E3DDF0'
        if kind == 'cur': fill = '#E3DDF0'; self.under.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r + 9}" fill="none" stroke="{COL["iterate"]}" stroke-width="4"/>')
        self.lines.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{fill}" stroke="{stroke}" stroke-width="2.6"{dash}/>')
        nm = n if name is None else name
        if nm: self.over.append(f'<text x="{x:.1f}" y="{y + 9.5:.1f}" font-size="28" font-weight="700" text-anchor="middle" fill="{tc}" {FONT}>{nm}</text>')
        rr = r + (9 if kind == 'cur' else 0) + 3
        self.nr[n] = rr
        self._bb(x - rr, y - rr, x + rr, y + rr, 'node ' + str(n))

    def tag(self, n, s, dx, dy, boxed=False, color=None, size=25, anchor='middle'):
        """A label beside node n (e.g. a Dijkstra label [d, p]); boxed when permanent."""
        x, y = self.P[n]; X, Y = x + dx * self.k, y + dy * self.k
        c = color or COL['ink']
        if boxed:
            wd = tw(s, size) + 14; x0 = X - wd / 2 if anchor == 'middle' else (X if anchor == 'start' else X - wd)
            self.over.append(f'<rect x="{x0:.1f}" y="{Y - size * 0.86:.1f}" width="{wd:.1f}" height="{size * 1.24:.1f}" rx="4" fill="#FFFFFF" stroke="{COL["iterate"]}" stroke-width="2.4"/>')
            X = x0 + wd / 2; anchor = 'middle'
        self.text(X, Y, s, size, c, anchor, '600')

    def curve(self, pts, label=None, at=None, color=None, size=25, anchor='start', closed=False):
        """A dashed cut line through the points (given in the 640 x 440 box)."""
        c = color or COL['cut']; Q = [(self.l + x * self.k, self.t + y * self.k) for x, y in pts]
        d = 'M' + ' L'.join(f'{x:.1f},{y:.1f}' for x, y in Q) + (' Z' if closed else '')
        self.under.append(f'<path d="{d}" fill="none" stroke="{c}" stroke-width="3.4" stroke-dasharray="11 8" stroke-linejoin="round"/>')
        for x, y in Q: self._bb(x - 3, y - 3, x + 3, y + 3, 'cut point')
        if label:
            X, Y = self.l + at[0] * self.k, self.t + at[1] * self.k
            self.text(X, Y, label, size, c, anchor, '700')

    def svg(self, style='', margin=2):
        self._place()
        bad = [b for b in self.boxes if b[0] < margin or b[1] < margin or b[2] > self.w - margin or b[3] > self.h - margin]
        assert not bad, f'outside the frame {self.w}x{self.h}: ' + '; '.join(f'{b[4]} ({b[0]:.0f},{b[1]:.0f},{b[2]:.0f},{b[3]:.0f})' for b in bad[:4])
        return (f'<svg width="{self.w}" height="{self.h}" viewBox="0 0 {self.w} {self.h}" xmlns="http://www.w3.org/2000/svg" '
                f'role="img" aria-label="{esc(self.aria)}" style="flex:none;{style}">' + ''.join(self.under) + ''.join(self.lines) + ''.join(self.over) + '</svg>')

def illus(name, alt, w, ratio=1024 / 1536, style=''):
    """Placeholder drawing for a raster illustration; post.py swaps the converted image for img/<name>.png."""
    h = round(w * ratio)                                  # keep the PNG's aspect ratio
    return (f'<div style="{style}"><svg width="{w}" height="{h}" viewBox="0 0 {w} {h}" aria-label="ILLUS {name}|{esc(alt)}" '
            f'style="display:block"><rect width="{w}" height="{h}" fill="#fff"/></svg></div>')
