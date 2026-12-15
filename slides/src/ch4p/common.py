"""Shared models, runs and slide helpers of the Ch. 4 deck."""
from kit import *
import figs

S1, S2, S3 = 'What Makes a Program General', 'The Two-Phase Method', 'Detecting Infeasibility'
S4, S5, S6 = 'The Big-M Method', 'A Combined Example', 'Solvers in Practice'

RUN = ('max', [15, 10], [([1, 0], '<=', 2), ([0, 1], '<=', 3), ([1, 1], '=', 4)])
MIN = ('min', [3, 2], [([1, 1], '>=', 4), ([1, 3], '>=', 6)])
INF = ('max', [15, 10], [([1, 0], '<=', 2), ([0, 1], '<=', 3), ([1, 1], '>=', 6)])
CONV = ('min', [15, 10], [([1, 0], '<=', 2), ([0, 1], '=', 3), ([1, 1], '>=', 4)])
CONVMAX = ('max', [15, 10], [([1, 0], '<=', 2), ([0, 1], '=', 3), ([1, 1], '>=', 4)])
RED = ('max', [2, 1], [([1, 1], '=', 2), ([2, 2], '=', 4), ([1, 0], '<=', 1)])

def chain(model, seq):
    """Tableaux of a run: [(tableau, entering, leaving, ops of the pivot that follows)], last with None."""
    t = GT.start(*model); out = []
    for e, l in seq:
        nt, ops = t.pivot(e, l); out.append((t, e, l, ops)); t = nt
    out.append((t, None, None, None)); return out

U = lambda s: (s.replace('x_1', 'x₁').replace('x_2', 'x₂').replace('x_3', 'x₃').replace('s_1', 's₁').replace('s_2', 's₂')
               .replace('s_3', 's₃').replace('a_1', 'a₁').replace('a_2', 'a₂'))

def opslead(ops, mode, size=32, zl='z'):
    return lead(' &nbsp;&nbsp; '.join(m(x) for x in gops(ops, mode, zl)), style=f'font-size:{size}px')

def li(t, f=False, size=36):
    return f'<p class="li{" f" if f else ""}" style="font-size:{size}px"><span class="sq">■</span><span>{t}</span></p>'

def two(left, right, cols='1fr 1fr', gap=40, align='start'):
    return f'<div style="display:grid;grid-template-columns:{cols};gap:{gap}px;align-items:{align}"><div>{left}</div><div>{right}</div></div>'

def choose(sec, title, st, T, mode, e, l, model, steps, aside, p='', size=28, site=None, zl='z', fig=None):
    """A slide: the marked tableau with its ratio column, then the reasons for the choice."""
    tb = gtable(T, mode, e, l, True, size, model, f'Tableau with {U(e)} entering and {U(l)} leaving', zl=zl)
    if site: tb = tb.replace('<table class="tb" ', f'<table class="tb" data-site="{site}" ', 1)
    body = tb + ''.join(nstep(i + 1, lead(s, style='font-size:31px'), f=(i > 0), mt=(18 if i == 0 else 10)) for i, s in enumerate(steps))
    if fig: body = two(body, fig, f'1fr {figs.SW}px', 32)
    return slide(sec, title, stage(body, 'justify-content:flex-start'), aside, p, st=st)

def result(sec, title, st, ops, T, mode, model, read, aside, p='', size=28, site=None, zl='z', note=None, fig=None, extra=''):
    """A slide: the row operations of a pivot, the new tableau and what it reads."""
    tb = gtable(T, mode, size=size, model=model, label='Tableau after the pivot', zl=zl)
    if site: tb = tb.replace('<table class="tb" ', f'<table class="tb" data-site="{site}" ', 1)
    body = (nstep(1, opslead(ops, mode, 31, zl), note or 'pivot row first, then clear the entering column in every other row; a prime marks an updated row', f=False, mt=0) +
            f'<div class="f" style="margin-top:16px">{tb}</div>' +
            ''.join(nstep(i + 2, lead(s, style='font-size:31px'), mt=12) for i, s in enumerate(read)) + extra)
    if fig: body = two(body, fig, f'1fr {figs.SW}px', 32)
    return slide(sec, title, stage(body, 'justify-content:flex-start'), aside, p, st=st)

def pair(sec, title, st, T, mode, e, l, ops, N, model, why, read, aside, p='', size=25, zl='z', site=None, site2=None):
    """A compact slide: marked tableau with ratios, the operations, the next tableau."""
    a = gtable(T, mode, e, l, True, size, model, f'Tableau with {U(e)} entering and {U(l)} leaving', zl=zl)
    b = gtable(N, mode, size=size, model=model, label='Tableau after the pivot', zl=zl)
    if site: a = a.replace('<table class="tb" ', f'<table class="tb" data-site="{site}" ', 1)
    if site2: b = b.replace('<table class="tb" ', f'<table class="tb" data-site="{site2}" ', 1)
    body = (a + nstep(1, lead(why, style='font-size:29px'), f=False, mt=12) + nstep(2, opslead(ops, mode, 29, zl), mt=8) +
            f'<div class="f" style="margin-top:12px">{b}</div>' + (nstep(3, lead(read, style='font-size:29px'), mt=10) if read else ''))
    return slide(sec, title, stage(body, 'justify-content:flex-start'), aside, p, st=st)

def summary(sec, cards, aside, p):
    kinds = ['', 'red', 'gold', '']
    inner = ''.join(card(h, x, kinds[i % 4]) for i, (h, x) in enumerate(cards))
    return slide(sec, 'Summary', stage(f'<div style="display:grid;grid-template-columns:1fr 1fr;gap:28px">{inner}</div>'), aside, p, 'dark')

def L(t, size=34, st=''): return lead(t, style=f'font-size:{size}px;{st}')
