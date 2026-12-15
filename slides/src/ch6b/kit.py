"""Building blocks for the Ch. 6b deck: slide markup and graph figures (static SVG).
build_ch6b.py imports this and writes src/ch6b/part*.body.html."""
import html, math

# ---------------------------------------------------------------- markup
CRUMB = 'EE 512 &nbsp;|&nbsp; Ch. 6b &nbsp;|&nbsp; Network Flow Programming'
RULE = '<svg class="rule" width="1664" height="8" aria-label="Title rule"><rect y="3" width="1664" height="2" fill="#D5D9E6"/><rect width="180" height="8" fill="#C8102E"/></svg>'
BOOK = '<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#1C2A5E" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-label="Open book icon" style="flex:none"><path d="M3 5.5C5.5 4.5 8.5 4.5 12 6c3.5-1.5 6.5-1.5 9-.5V19c-2.5-1-5.5-1-9 .5-3.5-1.5-6.5-1.5-9-.5z"/><path d="M12 6v13.5"/></svg>'
CHECK = '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#C8102E" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-label="Check icon"><circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16.5 9"/></svg>'

def tx(t): return t.replace('<', '\\lt ').replace('>', '\\gt ')
def m(t):
    """Inline math. Plain names (node letters, numbers, arcs such as (A,D)) stay text, so a paragraph converts as text."""
    import re
    if re.fullmatch(r'[A-Z0-9(),\s]+', t):
        return re.sub(r',(?=\S)', ', ', t)
    return f'<span class="m">{tx(t)}</span>'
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

def opener(num, title, chapter_line='CHAPTER 6b &nbsp;•&nbsp; Network Flow Programming', p=''):
    body = (f'<div style="flex:1;display:grid;grid-template-columns:1fr auto;align-items:center"><div>'
            f'<p class="op-eb">{chapter_line}</p>'
            f'<svg width="180" height="8" aria-label="Accent rule" style="display:block;margin:36px 0 48px"><rect width="180" height="8" fill="#C8102E"/></svg>'
            f'<p class="op-n">Section {num}</p><p class="op-t" style="margin-top:20px">{title}</p></div>'
            f'<p class="bignum">{num}</p></div>')
    return (f'<section class="slide dark" data-p="{p}">\n <div class="hd"><p class="eb" style="display:none">{title}</p></div>\n'
            f' {body}\n <aside>Opener of section {num}.</aside>\n</section>\n')

# ---------------------------------------------------------------- graph figures (static SVG)
FLOWMARK = '#14707E'   # one step off the flow colour: invisible in print, found again after conversion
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

    def edge(self, u, v, label=None, dir=False, color=None, width=2.4, dash=None, bend=0, at=0.5, lsize=26, lcolor=None, op=1, lbox=True, flow=False):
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
        else:
            head, ex2, ey2 = '', ex, ey
        if bend:
            self.lines.append(f'<path d="M{sx:.1f},{sy:.1f}Q{mx:.1f},{my:.1f} {ex2:.1f},{ey2:.1f}" fill="none" stroke="{c}" stroke-width="{width}" stroke-linecap="round"{d} opacity="{op}"/>' + head)
            lx = (1 - at) ** 2 * x1 + 2 * (1 - at) * at * mx + at ** 2 * x2; ly = (1 - at) ** 2 * y1 + 2 * (1 - at) * at * my + at ** 2 * y2
            geom = f'<path d="M{sx:.1f},{sy:.1f}Q{mx:.1f},{my:.1f} {ex2:.1f},{ey2:.1f}" fill="none"'
        else:
            self.lines.append(f'<line x1="{sx:.1f}" y1="{sy:.1f}" x2="{ex2:.1f}" y2="{ey2:.1f}" stroke="{c}" stroke-width="{width}" stroke-linecap="round"{d} opacity="{op}"/>' + head)
            lx, ly = x1 + (x2 - x1) * at, y1 + (y2 - y1) * at
            if label is not None:   # keep the label box clear of both node circles and of the arrowhead
                bw, bh = tw(str(label), lsize) + 12, lsize + 4
                half = abs(ux) * bw / 2 + abs(uy) * bh / 2                           # box extent along the link
                lo, hi = self.r + 4 + half, L - self.r - (18 if dir else 0) - 4 - half
                if lo <= hi:
                    dd = min(max(at * L, lo), hi); lx, ly = x1 + ux * dd, y1 + uy * dd
                else:   # link too short: set the box beside the free part of the link, on its right
                    dd = L / 2; side = abs(nx) * bw / 2 + abs(ny) * bh / 2 + 10
                    lx, ly = x1 + ux * dd - nx * side, y1 + uy * dd - ny * side
            geom = f'<line x1="{sx:.1f}" y1="{sy:.1f}" x2="{ex2:.1f}" y2="{ey2:.1f}"'
        if flow:   # thin marker stroke in FLOWMARK; anim_ch6b.py turns it into moving dots in the converted drawings
            self.lines.append(geom + f' stroke="{FLOWMARK}" stroke-width="{max(1.6, width * 0.42):.1f}" stroke-linecap="butt"/>')
        if label is not None:
            s = str(label); wd = tw(s, lsize) + 12; hh = lsize + 4
            if lbox:
                self.over.append(f'<rect x="{lx - wd / 2:.1f}" y="{ly - hh / 2:.1f}" width="{wd:.1f}" height="{hh:.1f}" rx="6" fill="#FFFFFF" stroke="{lcolor or c}" stroke-width="1.2" opacity="0.97"/>')
            sv = s.replace('∞', '<tspan font-family="Arial, sans-serif" font-size="1.15em">∞</tspan>')
            self.over.append(f'<text x="{lx:.1f}" y="{ly + lsize * 0.34:.1f}" font-size="{lsize}" font-weight="600" text-anchor="middle" fill="{lcolor or c}" {FONT}>{sv}</text>')
            self._bb(lx - wd / 2, ly - hh / 2, lx + wd / 2, ly + hh / 2, f'label {u}{v} {s}')
        for px, py in ((sx, sy), (ex, ey)): self._bb(px - 9, py - 9, px + 9, py + 9, f'end {u}{v}')
        if bend: self._bb(min(mx, (x1 + x2) / 2) - 4, min(my, (y1 + y2) / 2) - 4, max(mx, (x1 + x2) / 2) + 4, max(my, (y1 + y2) / 2) + 4, f'bend {u}{v}')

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

    def svg(self, style='', margin=2, fit=False):
        if fit:   # trim the width to the drawn content and shift it, so the drawing sits centred in its column
            x0 = min(b[0] for b in self.boxes) - 8; x1 = max(b[2] for b in self.boxes) + 8
            self.boxes = [(b[0] - x0, b[1], b[2] - x0, b[3], b[4]) for b in self.boxes]   # boxes in the new frame
            self.under.insert(0, f'<g transform="translate({-x0:.1f},0)">'); self.over.append('</g>')
            self.w = round(x1 - x0)
        bad = [b for b in self.boxes if b[0] < margin or b[1] < margin or b[2] > self.w - margin or b[3] > self.h - margin]
        assert not bad, f'outside the frame {self.w}x{self.h}: ' + '; '.join(f'{b[4]} ({b[0]:.0f},{b[1]:.0f},{b[2]:.0f},{b[3]:.0f})' for b in bad[:4])
        return (f'<svg width="{self.w}" height="{self.h}" viewBox="0 0 {self.w} {self.h}" xmlns="http://www.w3.org/2000/svg" '
                f'role="img" aria-label="{esc(self.aria)}" style="flex:none;{style}">' + ''.join(self.under) + ''.join(self.lines) + ''.join(self.over) + '</svg>')


# ---------------------------------------------------------------- layout helpers
def two(left, fig, fw=800, gap=44, al='center'):
    """Text column on the left, a figure on the right (the column is as wide as the drawing)."""
    import re
    w = re.match(r'<svg width="(\d+)"', fig)
    if w: fw = int(w.group(1))
    return f'<div style="display:grid;grid-template-columns:minmax(0,1fr) {fw}px;gap:{gap}px;align-items:{al}"><div>{left}</div>{fig}</div>'

def li(t, f=False, size=36):
    return f'<p class="li{" f" if f else ""}" style="font-size:{size}px"><span class="sq">■</span><span>{t}</span></p>'

def tbl(head, rows, size=28, label='', extra=''):
    """A plain table; a block in the first header cell keeps the converted table a bordered grid."""
    lab = f' aria-label="{label}"' if label else ''
    h = '<tr>' + ''.join(f'<th>{"<div>" + c + "</div>" if i == 0 else c}</th>' for i, c in enumerate(head)) + '</tr>'
    # a blank cell holds a no-break space; blank_cells.py keeps it blank after conversion
    b = ''.join('<tr>' + ''.join(f'<td>{c if str(c).strip() else "&#160;"}</td>' for c in r) + '</tr>' for r in rows)
    return f'<table class="tb"{lab} style="font-size:{size}px;{extra}">{h}{b}</table>'

def L(t, size=34, f=True, style=''):
    return lead(t, f'font-size:{size}px;{style}', f)

def num(v):
    """A number without a trailing .0"""
    return str(int(v)) if float(v) == int(v) else f'{v:g}'

TABCSS = '''<style>
.tb{width:100%;border-collapse:collapse;background:#FFFFFF;font-size:30px;line-height:1.25;text-align:center}
.tb th,.tb td{padding:4px 14px;border:1.5px solid #B9BFD3;min-width:62px}
.tb th{background:#EAECF4;color:#1C2A5E;font-weight:700}
.tb td.on{background:#E3DDF0;font-weight:700;color:#1C2A5E}
.tb td.k{font-weight:600;color:#1C2A5E;background:#F5F7FC}
.tbox.sm .tbody{padding:12px 26px}.tbox.sm .tbody p{font-size:30px}.tbox.sm .tab{padding:9px 18px;font-size:24px}
</style>'''


def illus(name, alt, w, ratio=1024 / 1536, style=''):
    """Placeholder drawing for a raster illustration; post.py swaps the converted image for img/<name>.png."""
    h = round(w * ratio)                                  # keep the PNG's aspect ratio
    return (f'<div style="{style}"><svg width="{w}" height="{h}" viewBox="0 0 {w} {h}" aria-label="ILLUS {name}|{esc(alt)}" '
            f'style="display:block"><rect width="{w}" height="{h}" fill="#fff"/></svg></div>')
