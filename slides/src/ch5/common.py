"""Shared helpers of the Ch. 5 slide scripts: text, tables, region plots with integer points, the tree views."""
from fractions import Fraction as F
from kit import *
from trees import tree
import data as D

SUB = {'x_1': 'x₁', 'x_2': 'x₂', 'x_3': 'x₃', 'x_4': 'x₄', 'x_5': 'x₅', 'x_6': 'x₆', 'x_j': 'xⱼ', 'x_N': 'x_N',
       'y_1': 'y₁', 'y_2': 'y₂', 'y_3': 'y₃', 'y_i': 'yᵢ', 'd_1': 'd₁', 'd_2': 'd₂', 'd_3': 'd₃', 'd_i': 'dᵢ',
       'u_1': 'u₁', 'u_2': 'u₂', 'u_3': 'u₃', 'c_j': 'cⱼ', 'b_i': 'bᵢ', 'z*': 'z*'}
def U(s):
    for k, v in SUB.items(): s = s.replace(k, v)
    return s

def li(t, f=False, size=36):
    return f'<p class="li{" f" if f else ""}" style="font-size:{size}px"><span class="sq">■</span><span>{t}</span></p>'

def L(t, size=34, mt=0, f=False):
    return lead(t, style=f'font-size:{size}px' + (f';margin-top:{mt}px' if mt else ''), f=f)

def grid(cols, inner, gap=44, align='center', style=''):
    return f'<div style="display:grid;grid-template-columns:{cols};gap:{gap}px;align-items:{align};{style}">{inner}</div>'

def tbl(head, rows, size=28, label='', widths=None):
    """A plain table (.tb look): head is a list of strings, rows lists of cells (HTML)."""
    lab = f' aria-label="{label}"' if label else ''
    h = '<tr>' + ''.join(f'<th>{"<div>" + c + "</div>" if i == 0 else c}</th>' for i, c in enumerate(head)) + '</tr>'   # a block in one cell keeps the converted table a bordered grid
    b = ''.join('<tr>' + ''.join(f'<td>{c}</td>' for c in r) + '</tr>' for r in rows)
    return f'<table class="tb"{lab} style="font-size:{size}px">{h}{b}</table>'

def fmt(v):
    v = F(v)
    return str(v.numerator) if v.denominator == 1 else f'{v.numerator}/{v.denominator}'
def dec(v, k=3):
    v = F(v)
    if v.denominator == 1: return str(v.numerator)
    s = f'{float(v):.{k}f}'.rstrip('0').rstrip('.')
    return s
def pt(x): return '(' + ', '.join(dec(v) for v in x) + ')'

# ---------------------------------------------------------------- region plots with integer points
def lattice_plot(c, rows, xr, yr, aria, w=760, h=600, lines=(), extra=(), shade=True, pts=True, inonly=False, step=1, poly=None, poly2=None, fs=24, ls=25, pad=(78, 30, 34, 72)):
    """rows: [(a, b)] meaning a.x <= b; lines: [((a1, a2, b), label, at, dx, dy, anchor)] drawn as constraint lines;
    extra: [((a1, a2, b), label, at, dx, dy, anchor)] drawn dashed in the cut colour (branching bounds)."""
    p = Plot(w, h, xr, yr, aria=aria, step=step, fs=fs, pad=pad)
    if shade and poly: p.region(poly)
    if poly2: p.region(poly2, fill='rgba(74,122,70,0.30)')
    for (a1, a2, b), lab, at, dx, dy, an in lines:
        p.line(a1, a2, b, lab, at, dx, dy, an, size=ls)
    for (a1, a2, b), lab, at, dx, dy, an in extra:
        p.line(a1, a2, b, lab, at, dx, dy, an, color='#B5651D', dash='10 7', width=2.6, size=ls)
    if pts:
        for i in range(int(xr[0]), int(xr[1]) + 1):
            for j in range(int(yr[0]), int(yr[1]) + 1):
                ok = all(a[0] * i + a[1] * j <= b for a, b in rows)
                if ok: p.dot((i, j), 'small')
                elif not inonly: p.dot((i, j), 'hollow')
    return p

# ---------------------------------------------------------------- the assignment tree
def asg_view(k, inc_at=None, ring=None, w=900, h=560):
    """The assignment tree with nodes 0..k created; node states as of that moment."""
    T = D.ASGT
    made = [n for n in T if n[0] <= k]
    feas = [n for n in made if n[5] == 'feasible']
    inc = min(feas, key=lambda n: n[4]) if feas else None
    nodes = []
    for (i, p, fix, rel, b, st) in T:
        if i > k: nodes.append(dict(id=i, p=p, st='dim')); continue
        branched = any(m[1] == i and m[0] <= k for m in T)
        s, reason = '', None
        if branched: s = ''
        elif inc and inc[0] == i: s = 'inc'
        elif inc and b >= inc[4]: s, reason = 'pruned', f'{b} ≥ {inc[4]}'
        if ring == i: s = 'ring'
        nodes.append(dict(id=i, p=p, lines=[fix or 'root', f'b = {b}'], st=s, reason=reason))
    return tree(nodes, w, h, bw=108, bh=64, fs=24, aria='Branch-and-bound tree of the channel assignment')

def bal_view(T, upto, w=900, h=560, ring=None, bw=118, fs=20, bh=60, pad=(30, 30, 30, 50)):
    """A Balas tree as it stands once node `upto` has been visited (depth-first order).
    T rows: id, p, fix, prop, bd, br, st, imp. Visited nodes show their outcome; created, unvisited ones are bud nodes."""
    order = visit_order(T)
    vis = order[:order.index(upto) + 1]
    created = set(vis) | {n[0] for n in T if n[1] in vis and T[n[1]][6] == 'bud'}
    def inc_before(i):
        prior = [T[j] for j in order[:order.index(i)] if T[j][6] == 'feasible']
        return min(prior, key=lambda n: n[4]) if prior else None
    feas = [T[j] for j in vis if T[j][6] == 'feasible']
    inc = min(feas, key=lambda n: n[4]) if feas else None
    nodes = []
    for (i, p, fix, prop, bd, br, st, imp) in T:
        if i not in created: nodes.append(dict(id=i, p=p, st='dim')); continue
        lab = '(' + ','.join(fix) + ')' if fix else 'root'
        s, reason = '', None
        if i in vis:
            if st == 'feasible' and inc and inc[0] == i: s = 'inc'
            elif st == 'feasible': s, reason = 'pruned', 'beaten'
            elif st == 'impossible': s, reason = 'pruned', f'row {imp}'
            elif st == 'bound': s, reason = 'pruned', f'{bd} ≥ {inc_before(i)[4]}'
        if ring == i: s = 'ring'
        nodes.append(dict(id=i, p=p, lines=[lab, f'b = {bd}'], st=s, reason=reason,
                          edge=(f'x_1 = {fix}' if len(fix) == 1 else None)))
    return tree(nodes, w, h, bw=bw, bh=bh, fs=fs, pad=pad, aria='Balas search tree')

def visit_order(T):
    """Depth-first visit order of a Balas tree (children in id order = smaller bound first)."""
    kids = {}
    for n in T: kids.setdefault(n[1], []).append(n[0])
    out = []
    def go(i):
        out.append(i)
        for k in kids.get(i, []): go(k)
    go(0); return out
def visit_before(T, a, b):
    o = visit_order(T); return o.index(a) < o.index(b)

def dak_view(T, k_solved, order, w=860, h=560, ring=None, prune_vs=None):
    """A Dakin tree; nodes solved so far (in `order`, the first k_solved) are drawn, others faint."""
    done = order[:k_solved]
    inc = None; incs = {}
    for n in order[:k_solved]:
        row = next(r for r in T if r[0] == n)
        incs[n] = inc
        if row[5] == 'integral' and (inc is None or row[3] > inc[1]): inc = (n, row[3])
    nodes = []
    for (num, par, br, z, x, end) in T:
        edge = None
        if br: edge = f'x_{br[0] + 1} {"≤" if br[1] == "<=" else "≥"} {br[2]}'
        if num not in done: nodes.append(dict(id=num, p=par, st='dim', edge=edge)); continue
        lines = [f'{num}: empty'] if z is None else [f'{num}: z = {dec(z)}', pt(x)]
        s, reason = '', None
        if end == 'integral' and inc and inc[0] == num: s = 'inc'
        elif end == 'integral': s, reason = 'pruned', 'integral, beaten'
        elif end == 'infeasible': s, reason = 'pruned', 'empty'
        elif end == 'bound': s, reason = 'pruned', f'{dec(z)} ≤ {dec(incs[num][1])}'
        if ring == num: s = 'ring'
        nodes.append(dict(id=num, p=par, lines=lines, st=s, reason=reason, edge=edge))
    return tree(nodes, w, h, bw=170, bh=64, fs=22, aria='Dakin branch-and-bound tree')
