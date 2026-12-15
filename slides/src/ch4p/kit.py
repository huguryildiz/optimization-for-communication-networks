"""Building blocks for the Ch. 4 deck: exact pivots of general tableaux, slide markup and figures.
build_ch4.py imports this and writes src/ch4/part*.body.html."""
from fractions import Fraction as F
import html, math

# ---------------------------------------------------------------- numbers
def fs(v):
    """A fraction as slide text: -20/3 -> '−20/3', 4 -> '4'."""
    v = F(v)
    s = str(abs(v.numerator)) if v.denominator == 1 else f'{abs(v.numerator)}/{v.denominator}'
    return ('−' if v < 0 else '') + s

def ft(v):
    """A fraction as TeX: -20/3 -> '-\\tfrac{20}{3}'."""
    v = F(v)
    s = str(abs(v.numerator)) if v.denominator == 1 else f'\\tfrac{{{abs(v.numerator)}}}{{{v.denominator}}}'
    return ('-' if v < 0 else '') + s

class Tab:
    """A simplex tableau of a max problem. row[0] is row 0 (reduced costs | z), rows 1..m the constraints."""
    def __init__(self, cols, rows, basis):
        self.cols, self.rows, self.basis = list(cols), [[F(x) for x in r] for r in rows], list(basis)

    @staticmethod
    def start(c, A, b, cols=None):
        """First tableau of max c.x, Ax <= b, x >= 0, with one slack per row."""
        n, m = len(c), len(A)
        cols = cols or [f'x_{j+1}' for j in range(n)] + [f's_{i+1}' for i in range(m)]
        r0 = [-F(v) for v in c] + [F(0)] * m + [F(0)]
        rows = [r0] + [[F(v) for v in A[i]] + [F(int(i == k)) for k in range(m)] + [F(b[i])] for i in range(m)]
        return Tab(cols, rows, [f's_{i+1}' for i in range(m)])

    def col(self, name): return self.cols.index(name)

    def ratios(self, q):
        """Ratio of each constraint row for entering column q: a value, or None (no limit)."""
        return [r[-1] / r[q] if r[q] > 0 else None for r in self.rows[1:]]

    def leave(self, q):
        """Row index (1..m) of the minimum ratio; ties go to the upper row; None if unbounded."""
        rs = self.ratios(q); best = None
        for i, v in enumerate(rs):
            if v is not None and (best is None or v < rs[best]): best = i
        return None if best is None else best + 1

    def pivot(self, q, r):
        """The next tableau after pivoting on row r (1..m), column q; plus the row operations."""
        rows = [list(x) for x in self.rows]; p = rows[r][q]; ops = []
        if p != 1:
            rows[r] = [v / p for v in rows[r]]; ops.append((r, None, p))      # divide the pivot row
        for i in range(len(rows)):
            if i != r and rows[i][q] != 0:
                k = rows[i][q]; rows[i] = [a - k * b for a, b in zip(rows[i], rows[r])]; ops.append((i, r, k))
        basis = list(self.basis); basis[r - 1] = self.cols[q]
        return Tab(self.cols, rows, basis), ops

    def value(self, name):
        """Value of a variable at this basic solution."""
        return self.rows[self.basis.index(name) + 1][-1] if name in self.basis else F(0)

    def z(self): return self.rows[0][-1]

def ops_lines(ops, rowname=lambda i: f'R_{i}'):
    """Row operations as tex2u-safe TeX lines, one per row changed."""
    out = []
    for i, r, k in ops:
        if r is None:
            inv = 1 / F(k)
            coef = f'{inv}' if inv.denominator == 1 else f'({inv.numerator}/{inv.denominator})'
            out.append(f"{rowname(i)}' = {coef}{rowname(i)}" if k.denominator != 1 else f"{rowname(i)}' = {rowname(i)} / {k}")
        else:
            c = -k
            sg = '+' if c > 0 else '-'
            a = abs(c)
            coef = '' if a == 1 else (f'{a}' if a.denominator == 1 else f'({a.numerator}/{a.denominator})')
            out.append(f"{rowname(i)}' = {rowname(i)} {sg} {coef}{rowname(r)}'")
    return out

# ---------------------------------------------------------------- markup
CRUMB = 'EE 512 &nbsp;|&nbsp; Ch. 4 &nbsp;|&nbsp; Solving General Linear Programs'
RULE = '<svg class="rule" width="1664" height="8" aria-label="Title rule"><rect y="3" width="1664" height="2" fill="#D5D9E6"/><rect width="180" height="8" fill="#C8102E"/></svg>'
BOOK = '<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#1C2A5E" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-label="Open book icon" style="flex:none"><path d="M3 5.5C5.5 4.5 8.5 4.5 12 6c3.5-1.5 6.5-1.5 9-.5V19c-2.5-1-5.5-1-9 .5-3.5-1.5-6.5-1.5-9-.5z"/><path d="M12 6v13.5"/></svg>'
CHECK = '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#C8102E" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-label="Check icon"><circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16.5 9"/></svg>'

def m(t): return f'<span class="m">{t}</span>'
def M(t, size=48, extra=''): return f'<div class="M{(" " + extra) if extra else ""}" style="font-size:{size}px;margin:0">{t}</div>'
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

def panel(kind, given, qs, long=False, fig='', side=False):
    """kind: 'EXAMPLE' or 'EXTRA EXAMPLE'; qs: list of (label, text, on); side: stacked model left, questions right."""
    q = ''.join(f'<p class="q{" on" if on else ""}"><b>({lab})</b> {t}</p>' for lab, t, on in qs)
    g = given if given.startswith('<div') else f'<p class="gx">{given}</p>'
    if side:                                               # two columns save the height of the stacked model
        g, q = f'<div style="display:grid;grid-template-columns:auto 1fr;gap:28px;align-items:start">{g}<div>{q}</div></div>', ''
    return (f'<div class="panel{" long" if long else ""}"><div class="ph">{BOOK}<p class="gt">{kind}</p></div>'
            f'{g}{q}{fig}</div>')

def lp(obj, cons, size=30, sense='max', style=''):
    """An LP stated with one constraint per line, as a KaTeX block (obj=None: the rows alone)."""
    head = [f'\\{sense}\\ & {obj}'] if obj else []              # objective row
    rows = head + [('\\text{s.t.}\\ ' if (i == 0 and obj) else '') + f'& {c}' for i, c in enumerate(cons)]
    return (f'<div class="M" style="font-size:{size}px;margin:4px 0 10px;text-align:left;{style}">'
            '\\begin{aligned}' + '\\\\[-0.25em]'.join(rows) + '\\end{aligned}</div>')

def given(text, block):
    """Panel statement: a line of text followed by a stacked KaTeX block."""
    return f'<div><p class="gx">{text}</p>{block}</div>'

def solv(label, steps):
    return f'<div class="solv"><div class="srow">{CHECK}<p>{label}</p></div>{"".join(steps)}</div>'

def example(sec, title, st, pan, sol, aside, p=''):
    return slide(sec, title, f'<div class="ex">\n  {pan}\n  {sol}\n </div>', aside, p, 'tint', st)

def opener(num, title, chapter_line='CHAPTER 4 &nbsp;•&nbsp; Solving General Linear Programs', p=''):
    body = (f'<div style="flex:1;display:grid;grid-template-columns:1fr auto;align-items:center"><div>'
            f'<p class="op-eb">{chapter_line}</p>'
            f'<svg width="180" height="8" aria-label="Accent rule" style="display:block;margin:36px 0 48px"><rect width="180" height="8" fill="#C8102E"/></svg>'
            f'<p class="op-n">Section {num}</p><p class="op-t" style="margin-top:20px">{title}</p></div>'
            f'<p class="bignum">{num}</p></div>')
    return (f'<section class="slide dark" data-p="{p}">\n <div class="hd"><p class="eb" style="display:none">{title}</p></div>\n'
            f' {body}\n <aside>Opener of section {num}.</aside>\n</section>\n')

# ---------------------------------------------------------------- tableau
TABCSS = '''<style>
.tb{width:100%;border-collapse:collapse;background:#FFFFFF;font-size:30px;line-height:1.25;text-align:center}
.tb th,.tb td{padding:4px 14px;border:1.5px solid #B9BFD3;min-width:62px}
.tb th{background:#EAECF4;color:#1C2A5E;font-weight:700}
.tb td.bv{font-weight:600;color:#1C2A5E;background:#F5F7FC}
.tb tr.r0 td{border-bottom:3px solid #1C2A5E}
.tb td.ec,.tb th.ec{background:#E3DDF0}
.tb td.lr{background:#E3DDF0}
.tb td.pv{background:#6A5A92;color:#FFFFFF;font-weight:700}
.tb td.rt{color:#4E5370;font-style:italic;background:#FFFFFF}
.tb td.rt.win{color:#C8102E;font-weight:700;font-style:normal}
.tb td.rhs{font-weight:600}
.tb .bxk,.tb .pvb{display:inline-block}
.tbox.sm .tbody{padding:12px 26px}.tbox.sm .tbody p{font-size:30px}.tbox.sm .tab{padding:9px 18px;font-size:24px}
</style>'''

def tableau(t, e=None, l=None, ratios=False, size=30, model='', label=''):
    """HTML table of a tableau. e: entering column name; l: leaving row index (1..m); ratios: add the ratio column."""
    q = t.col(e) if e else None
    hdr = '<tr><th><span class="bxk">Basic</span></th>' + ''.join(f'<th{" class=\"ec\"" if j == q else ""}>{m(c)}</th>' for j, c in enumerate(t.cols)) + '<th>RHS</th>'
    if ratios: hdr += '<th>Ratio</th>'
    hdr += '</tr>'
    body = ''
    rs = t.ratios(q) if (ratios and q is not None) else None
    for i, r in enumerate(t.rows):
        name = 'z' if i == 0 else t.basis[i - 1]
        cells = f'<td class="bv">{m(name)}</td>'
        for j, v in enumerate(r[:-1]):
            cl = []
            if i == l and j == q: cl = ['pv']; pvv = True
            elif j == q and i > 0: cl = ['ec']
            elif i == l: cl = ['lr']
            txt = f'<span class="pvb">{fs(v)}</span>' if cl == ['pv'] else fs(v)
            cells += f'<td{" class=\"" + " ".join(cl) + "\"" if cl else ""}>{txt}</td>'
        cells += f'<td class="rhs{" lr" if i == l else ""}">{fs(r[-1])}</td>'
        if ratios:
            if i == 0 or q is None: cells += '<td class="rt"></td>'
            else:
                v = rs[i - 1]
                if v is None: txt = 'no limit'
                else: txt = f'{fs(r[-1])} ÷ {fs(r[q])} = {fs(v)}' if r[q].denominator == 1 else f'{fs(r[-1])} ÷ ({fs(r[q])}) = {fs(v)}'
                cells += f'<td class="rt{" win" if i == l else ""}">{txt}</td>'
        body += f'<tr{" class=\"r0\"" if i == 0 else ""}>{cells}</tr>'
    lab = f' aria-label="{label}"' if label else ''
    return f'<table class="tb" data-model="{model}" style="font-size:{size}px"{lab}>{hdr}{body}</table>'

# ---------------------------------------------------------------- figures (static SVG)
COL = dict(region='#4A7A46', wash='rgba(74,122,70,0.16)', constraint='#28567E', objective='#C08422',
           iterate='#6A5A92', ink='#23264A', muted='#8A8FA8', grid='#E1E4EC')
FONT = "style=\"font-family:'Source Sans 3',Arial,sans-serif\""

# Sub- and superscripts move with dy (shifts every renderer honours); the next text moves back by the same amount.
SUB, SUP = 0.3, -0.5                                   # shift in em of the small (0.72em) glyph
def _small(t, shift):
    return f'<tspan dy="{shift}em" font-size="0.72em">{esc(t)}</tspan>'
def _back(shift): return f'{-shift * 0.72:.3f}'        # the same shift in em of the parent text

def sub(name):
    """'x_1' -> SVG text with a subscript; plain text otherwise."""
    if '_' in name:
        a, b = name.split('_', 1)
        return f'<tspan font-style="italic">{esc(a)}</tspan>' + _small(b, SUB)
    return esc(name)

def label_markup(s):
    """Text with $x_1$-style variables: each token x_1, s_3, z, V_2 written with a subscript."""
    import re
    out, back = '', None                               # back: the dy owed by the next piece of text
    def put(piece, raw=False):
        nonlocal out, back
        t = piece if raw else esc(piece)
        if back is not None:
            out += f'<tspan dy="{back}em">{t}</tspan>'; back = None   # return to the baseline
        else: out += t
    for tok in re.split(r'([A-Za-z]_\{?\w+\}?|\bz\*|\bz\b)', s):
        if not tok: continue
        if re.fullmatch(r'[A-Za-z]_\{?\w+\}?', tok):
            a, b = tok.split('_', 1); b = b.strip('{}')
            if back is not None: put('<tspan font-style="italic">' + esc(a) + '</tspan>', raw=True)
            else: out += f'<tspan font-style="italic">{esc(a)}</tspan>'
            out += _small(b, SUB); back = _back(SUB)
        elif tok == 'z*':
            if back is not None: put('<tspan font-style="italic">z</tspan>', raw=True)
            else: out += '<tspan font-style="italic">z</tspan>'
            out += _small('*', SUP); back = _back(SUP)
        elif tok == 'z':
            put('<tspan font-style="italic">z</tspan>', raw=True)
        else: put(tok)
    return out

class Plot:
    """A 2-D LP figure in plot units, drawn as one SVG."""
    def __init__(self, w=760, h=640, xr=(0, 4.8), yr=(0, 4.8), pad=(78, 30, 34, 72), step=1, xl='x_1', yl='x_2', aria='', ystep=None):
        self.w, self.h, self.xr, self.yr = w, h, xr, yr
        self.l, self.r, self.t, self.b = pad
        self.g, self.top, self.aria = [], [], aria
        self.sx = lambda x: self.l + (x - xr[0]) / (xr[1] - xr[0]) * (w - self.l - self.r)
        self.sy = lambda y: h - self.b - (y - yr[0]) / (yr[1] - yr[0]) * (h - self.t - self.b)
        # grid, axes, ticks, axis names
        for k in range(int(math.ceil(xr[0])), int(xr[1]) + 1, step):
            X = self.sx(k); self.g.append(f'<line x1="{X:.1f}" y1="{self.t}" x2="{X:.1f}" y2="{h-self.b}" stroke="{COL["grid"]}" stroke-width="1.2"/>')
            self.g.append(f'<text x="{X:.1f}" y="{h-self.b+36}" font-size="24" text-anchor="middle" fill="{COL["ink"]}" {FONT}>{k}</text>')
        for k in range(int(math.ceil(yr[0])), int(yr[1]) + 1, step):
            Y = self.sy(k); self.g.append(f'<line x1="{self.l}" y1="{Y:.1f}" x2="{w-self.r}" y2="{Y:.1f}" stroke="{COL["grid"]}" stroke-width="1.2"/>')
            # y tick labels sit clear of point markers on the axis; ystep thins them on a short axis
            if k and k % (ystep or step) == 0: self.g.append(f'<text x="{self.l-22}" y="{Y+8:.1f}" font-size="24" text-anchor="end" fill="{COL["ink"]}" {FONT}>{k}</text>')
        self.g.append(f'<line x1="{self.l}" y1="{h-self.b}" x2="{w-self.r+4}" y2="{h-self.b}" stroke="{COL["ink"]}" stroke-width="2.2"/>')
        self.g.append(f'<line x1="{self.l}" y1="{h-self.b}" x2="{self.l}" y2="{self.t-4}" stroke="{COL["ink"]}" stroke-width="2.2"/>')
        self.g.append(f'<text x="{w-self.r-6}" y="{h-self.b+62}" font-size="28" text-anchor="end" fill="{COL["ink"]}" {FONT}>{sub(xl)}</text>')
        self.g.append(f'<text x="{self.l-58}" y="{self.t+20}" font-size="28" text-anchor="middle" fill="{COL["ink"]}" {FONT}>{sub(yl)}</text>')

    def P(self, p): return self.sx(p[0]), self.sy(p[1])

    def region(self, poly, fill=None):
        pts = ' '.join(f'{self.sx(x):.1f},{self.sy(y):.1f}' for x, y in poly)
        self.g.append(f'<polygon points="{pts}" fill="{fill or COL["wash"]}" stroke="none"/>')

    def line(self, a, b, c, label=None, at=None, dx=0, dy=0, anchor='start', color=None, dash=None, width=2.4):
        """The line a.x = c clipped to the plot box, with an optional label at plot point `at`."""
        (x0, x1), (y0, y1) = self.xr, self.yr; pts = []
        if b != 0:
            for x in (x0, x1):
                y = (c - a * x) / b
                if y0 - 1e-9 <= y <= y1 + 1e-9: pts.append((x, y))
        if a != 0:
            for y in (y0, y1):
                x = (c - b * y) / a
                if x0 - 1e-9 <= x <= x1 + 1e-9: pts.append((x, y))
        pts = sorted(set((round(p[0], 9), round(p[1], 9)) for p in pts))
        if len(pts) < 2: return
        p, q = pts[0], pts[-1]
        d = f' stroke-dasharray="{dash}"' if dash else ''
        self.g.append(f'<line x1="{self.sx(p[0]):.1f}" y1="{self.sy(p[1]):.1f}" x2="{self.sx(q[0]):.1f}" y2="{self.sy(q[1]):.1f}" stroke="{color or COL["constraint"]}" stroke-width="{width}"{d}/>')
        if label: self.text(at, label, dx, dy, anchor, color or COL['constraint'], 25)

    def seg(self, p, q, color=None, width=5, dash=None, op=1):
        d = f' stroke-dasharray="{dash}"' if dash else ''
        (X1, Y1), (X2, Y2) = self.P(p), self.P(q)
        self.g.append(f'<line x1="{X1:.1f}" y1="{Y1:.1f}" x2="{X2:.1f}" y2="{Y2:.1f}" stroke="{color or COL["iterate"]}" stroke-width="{width}" stroke-linecap="round"{d} opacity="{op}"/>')

    def arrow(self, p, q, color=None, width=4):
        (X1, Y1), (X2, Y2) = self.P(p), self.P(q); L = math.hypot(X2 - X1, Y2 - Y1); ux, uy = (X2 - X1) / L, (Y2 - Y1) / L
        c = color or COL['iterate']; bx, by = X2 - ux * 18, Y2 - uy * 18
        self.top.append(f'<line x1="{X1:.1f}" y1="{Y1:.1f}" x2="{bx:.1f}" y2="{by:.1f}" stroke="{c}" stroke-width="{width}" stroke-linecap="round"/>'
                        f'<path d="M{X2:.1f},{Y2:.1f}L{bx-uy*9:.1f},{by+ux*9:.1f}L{bx+uy*9:.1f},{by-ux*9:.1f}Z" fill="{c}"/>')

    def dot(self, p, kind='plain', label=None, dx=14, dy=-14, anchor='start', size=24, color=None):
        X, Y = self.P(p)
        if kind == 'hollow':
            self.top.append(f'<circle cx="{X:.1f}" cy="{Y:.1f}" r="9" fill="#FFFFFF" stroke="{COL["ink"]}" stroke-width="2.6"/>')
        elif kind == 'current':
            self.top.append(f'<circle cx="{X:.1f}" cy="{Y:.1f}" r="15" fill="none" stroke="{COL["iterate"]}" stroke-width="3.2"/><circle cx="{X:.1f}" cy="{Y:.1f}" r="7" fill="{COL["iterate"]}"/>')
        elif kind == 'opt':
            pts = ' '.join(f'{X + (16 if i % 2 == 0 else 7) * math.cos(-math.pi/2 + i*math.pi/5):.1f},{Y + (16 if i % 2 == 0 else 7) * math.sin(-math.pi/2 + i*math.pi/5):.1f}' for i in range(10))
            self.top.append(f'<polygon points="{pts}" fill="{COL["objective"]}" stroke="{COL["ink"]}" stroke-width="1.5" stroke-linejoin="round"/>')
        elif kind == 'small':
            self.top.append(f'<circle cx="{X:.1f}" cy="{Y:.1f}" r="6" fill="{COL["ink"]}"/>')
        else:
            self.top.append(f'<circle cx="{X:.1f}" cy="{Y:.1f}" r="8" fill="{COL["ink"]}" stroke="#FFFFFF" stroke-width="1.5"/>')
        if label: self.text(p, label, dx, dy, anchor, color or COL['ink'], size)

    def text(self, p, s, dx=0, dy=0, anchor='start', color=None, size=24, halo=True):
        X, Y = self.P(p)
        h = 'stroke="#FFFFFF" stroke-width="7" stroke-linejoin="round" paint-order="stroke" ' if halo else ''
        self.top.append(f'<text x="{X+dx:.1f}" y="{Y+dy:.1f}" font-size="{size}" text-anchor="{anchor}" fill="{color or COL["ink"]}" {h}{FONT}>{label_markup(s)}</text>')

    def svg(self, style=''):
        return (f'<svg width="{self.w}" height="{self.h}" viewBox="0 0 {self.w} {self.h}" xmlns="http://www.w3.org/2000/svg" '
                f'role="img" aria-label="{esc(self.aria)}" style="flex:none;{style}">' + ''.join(self.g) + ''.join(self.top) + '</svg>')

# the running model (the traffic mix): max 15x1 + 10x2, x1 <= 2, x2 <= 3, x1 + x2 <= 4
MIX_POLY = [(0, 0), (2, 0), (2, 2), (1, 3), (0, 3)]

def mix_plot(aria, labels=True, w=760, h=640, xr=(0, 4.8), yr=(0, 4.8), lines=None):
    """The traffic-mix region with its three constraint lines."""
    p = Plot(w, h, xr, yr, aria=aria)
    p.region(MIX_POLY)
    L = lines or [((1, 0, 2), 'x_1 = 2', (2, 4.5), 10, 0, 'start'), ((0, 1, 3), 'x_2 = 3', (4.0, 3), 0, -12, 'start'),
                  ((1, 1, 4), 'x_1 + x_2 = 4', (3.3, 0.7), 12, 0, 'start')]
    for (a, b, c), lab, at, dx, dy, an in L:
        p.line(a, b, c, lab if labels else None, at, dx, dy, an)
    return p

# ---------------------------------------------------------------- general tableaux (Ch. 4)
def eqform(sense, c, cons):
    """Equation form of a model: column names, constraint rows [A | b], Phase I row -W, row z (or -z).
    cons: list of (a, rel, b). A <= row gets a slack, a >= row a surplus and an artificial, an = row an artificial.
    A negative b is flipped first. Slacks and surpluses are s_1, s_2, ... in row order; artificials a_1, a_2, ..."""
    rows = []
    for a, rel, b in cons:
        a, b = [F(v) for v in a], F(b)
        if b < 0: a, b, rel = [-v for v in a], -b, {'<=': '>=', '>=': '<=', '=': '='}[rel]
        rows.append((a, rel, b))
    n = len(c); nS = sum(r != '=' for _, r, _ in rows); nA = sum(r != '<=' for _, r, _ in rows)
    cols = [f'x_{j+1}' for j in range(n)] + [f's_{i+1}' for i in range(nS)] + [f'a_{i+1}' for i in range(nA)]
    N, M, si, ai, basis = len(cols), [], n, n + nS, []
    for a, rel, b in rows:
        r = a + [F(0)] * (N - n) + [b]
        if rel == '<=': r[si] = F(1); basis.append(cols[si]); si += 1
        elif rel == '>=': r[si] = F(-1); si += 1
        if rel != '<=': r[ai] = F(1); basis.append(cols[ai]); ai += 1
        M.append(r)
    sg = 1 if sense == 'max' else -1
    cz = [sg * F(v) for v in c] + [F(0)] * (N - n)            # max z or max(-z)
    cw = [F(-1) if x.startswith('a_') else F(0) for x in cols]  # max -W (also the M part of Big-M)
    return cols, M, cz, cw, basis

class GT:
    """A general tableau: constraint rows, row z (reduced costs of max z or max(-z)) and row w
    (reduced costs of max -W, or the M part of a Big-M row). Rows are lists of Fractions, RHS last."""
    def __init__(self, cols, rows, z, w, basis):
        self.cols, self.rows, self.z, self.w, self.basis = list(cols), [list(r) for r in rows], list(z), (list(w) if w else None), list(basis)

    @staticmethod
    def start(sense, c, cons, proper=True):
        """First tableau. proper=False: rows z and -W as written, before the basic columns are cleared."""
        cols, M, cz, cw, basis = eqform(sense, c, cons)
        z = [-v for v in cz] + [F(0)]; w = [-v for v in cw] + [F(0)]
        t = GT(cols, M, z, w, basis)
        if proper:
            for i, b in enumerate(basis):
                q = cols.index(b)
                for obj in (t.z, t.w):
                    k = obj[q]
                    if k: obj[:] = [x - k * y for x, y in zip(obj, t.rows[i])]
        return t

    def col(self, name): return self.cols.index(name)
    def ratios(self, q): return [r[-1] / r[q] if r[q] > 0 else None for r in self.rows]

    def pivot(self, e, l):
        """Pivot: e enters, basic variable l leaves. Returns the new tableau and the row operations
        as (target, source, factor): target' = target - factor * source' (source None: divide by factor)."""
        q = self.col(e); r = self.basis.index(l)
        rows = [list(x) for x in self.rows]; p = rows[r][q]; ops = []
        if p != 1: rows[r] = [v / p for v in rows[r]]; ops.append((r + 1, None, p))
        z, w = list(self.z), (list(self.w) if self.w else None)
        for tag, obj in (('w', w), ('z', z)):
            if obj is not None and obj[q] != 0:
                k = obj[q]; obj[:] = [a - k * b for a, b in zip(obj, rows[r])]; ops.append((tag, r + 1, k))
        for i in range(len(rows)):
            if i != r and rows[i][q] != 0:
                k = rows[i][q]; rows[i] = [a - k * b for a, b in zip(rows[i], rows[r])]; ops.append((i + 1, r + 1, k))
        basis = list(self.basis); basis[r] = e
        return GT(self.cols, rows, z, w, basis), ops

    def drop_art(self):
        """Phase II view: artificial columns and row -W removed."""
        keep = [j for j, c in enumerate(self.cols) if not c.startswith('a_')] + [len(self.cols)]
        cols = [self.cols[j] for j in keep[:-1]]
        return GT(cols, [[r[j] for j in keep] for r in self.rows], [self.z[j] for j in keep], None, self.basis)

    def drop_row(self, name):
        """Remove the constraint row whose basic variable is `name` (a redundant row)."""
        i = self.basis.index(name)
        return GT(self.cols, self.rows[:i] + self.rows[i+1:], self.z, self.w, self.basis[:i] + self.basis[i+1:])

    def value(self, name): return self.rows[self.basis.index(name)][-1] if name in self.basis else F(0)

def mfmt(a, b):
    """aM + b as slide text: (-1,-15) -> '−M − 15', (0,30) -> '30', (-2,30) -> '−2M + 30'."""
    a, b = F(a), F(b)
    if a == 0: return fs(b)
    ma = ('−' if a < 0 else '') + ('' if abs(a) == 1 else fs(abs(a))) + 'M'
    if b == 0: return ma
    return f'{ma} {"+" if b > 0 else "−"} {fs(abs(b))}'

def mkey(a, b): return (F(a), F(b))

def gtable(t, mode, e=None, l=None, ratios=False, size=28, model='', label='', zl='z', wl='-W'):
    """HTML of a general tableau. mode: '1' Phase I (rows -W and z), '2' Phase II (row z only, no artificial
    columns: pass t.drop_art()), 'M' Big-M (one row 0 with entries aM + b). e: entering column; l: leaving basic variable."""
    q = t.col(e) if e else None; lr = t.basis.index(l) + 1 if l else None
    hdr = '<tr><th><span class="bxk">Basic</span></th>' + ''.join(f'<th{" class=\"ec\"" if j == q else ""}>{m(c)}</th>' for j, c in enumerate(t.cols)) + '<th>RHS</th>'
    if ratios: hdr += '<th>Ratio</th>'
    hdr += '</tr>'
    objs = []
    if mode == '1': objs = [(wl, [fs(v) for v in t.w]), (zl, [fs(v) for v in t.z])]
    elif mode == '2': objs = [(zl, [fs(v) for v in t.z])]
    else: objs = [(zl, [mfmt(a, b) for a, b in zip(t.w, t.z)])]
    body = ''
    for k, (name, vals) in enumerate(objs):
        cells = f'<td class="bv">{m(name.replace("-", "−") if False else name)}</td>'
        for j, v in enumerate(vals[:-1]):
            cells += f'<td{" class=\"ec\"" if j == q and k == 0 and False else ""}>{v}</td>'
        cells += f'<td class="rhs">{vals[-1]}</td>'
        if ratios: cells += '<td class="rt"></td>'
        body += f'<tr class="{"r0" if k == len(objs) - 1 else "ro"}">{cells}</tr>'
    rs = t.ratios(q) if (ratios and q is not None) else None
    for i, r in enumerate(t.rows, 1):
        cells = f'<td class="bv">{m(t.basis[i-1])}</td>'
        for j, v in enumerate(r[:-1]):
            cl = []
            if i == lr and j == q: cl = ['pv']
            elif j == q: cl = ['ec']
            elif i == lr: cl = ['lr']
            txt = f'<span class="pvb">{fs(v)}</span>' if cl == ['pv'] else fs(v)
            cells += f'<td{" class=\"" + " ".join(cl) + "\"" if cl else ""}>{txt}</td>'
        cells += f'<td class="rhs{" lr" if i == lr else ""}">{fs(r[-1])}</td>'
        if ratios:
            v = rs[i-1]
            if q is None: txt = ''
            elif v is None: txt = 'no limit'
            else: txt = f'{fs(r[-1])} ÷ {fs(r[q])} = {fs(v)}' if r[q].denominator == 1 else f'{fs(r[-1])} ÷ ({fs(r[q])}) = {fs(v)}'
            cells += f'<td class="rt{" win" if i == lr else ""}">{txt}</td>'
        body += f'<tr>{cells}</tr>'
    lab = f' aria-label="{label}"' if label else ''
    return f'<table class="tb" data-model="{model}" data-ph="{mode}" style="font-size:{size}px"{lab}>{hdr}{body}</table>'

def gops(ops, mode, zl='z'):
    """Row operations as TeX lines. Rows: R_W (row -W), R_z (row z), R_0 (Big-M row 0), R_1.. constraint rows."""
    def nm(i):
        if i == 'w': return 'R_W' if mode == '1' else None
        if i == 'z': return 'R_0' if mode == 'M' else ('R_{-z}' if zl == '-z' else 'R_z')
        return f'R_{i}'
    out = []; Mrow = {}
    for i, r, k in ops:
        if mode == 'M' and i in ('w', 'z'):
            Mrow.setdefault('r', r); Mrow[i] = k; continue
        if r is None:
            inv = 1 / F(k)
            out.append(f"{nm(i)}' = {nm(i)} / {fs(k)}" if F(k).denominator == 1 else (f"{nm(i)}' = {fs(inv)}{nm(i)}" if inv.denominator == 1 else f"{nm(i)}' = ({ft(inv)}){nm(i)}")); continue
        c = -F(k); sg = '+' if c > 0 else '-'; a = abs(c)
        coef = '' if a == 1 else (fs(a) if a.denominator == 1 else f'({ft(a)})')
        out.append(f"{nm(i)}' = {nm(i)} {sg} {coef}{nm(r)}'")
    if Mrow:
        a, b = Mrow.get('w', 0), Mrow.get('z', 0)       # row 0 gets -(aM + b) times the pivot row
        k = mfmt(-F(a), -F(b)).replace('−', '-')
        sgn = '+'
        out.insert(0, f"R_0' = R_0 + ({k})R_{Mrow['r']}'")
    return out

def illus(name, alt, w, ratio=1024 / 1536, style=''):
    """Placeholder drawing for a raster illustration; post.py swaps the converted image for img/<name>.png."""
    h = round(w * ratio)
    return (f'<div style="{style}"><svg width="{w}" height="{h}" viewBox="0 0 {w} {h}" aria-label="ILLUS {name}|{esc(alt)}" '
            f'style="display:block"><rect width="{w}" height="{h}" fill="#fff"/></svg></div>')
