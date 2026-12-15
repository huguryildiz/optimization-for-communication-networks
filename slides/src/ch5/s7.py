"""Ch. 5 slides, Section 7 (Dakin's method) and the chapter summary."""
from common import *

S7 = 'Dakin’s Method'
DROWS = [([1, 1], 6), ([9, 5], 45)]
DLINES = [((1, 1, 6), 'x_1 + x_2 = 6', (6.65, 1.05), 0, 0, 'end'), ((9, 5, 45), '9x_1 + 5x_2 = 45', (0.55, 8.0), 14, 0, 'start')]
BASE = [(0, 0), (5, 0), (3.75, 2.25), (0, 6)]

def fig_dak(poly2=None, cuts=(), opt=None, optlab=None, kind='current', w=660, h=560, dx=14, dy=-14, aria='The link-plan region with its integer points'):
    p = lattice_plot([8, 5], DROWS, (0, 6.8), (0, 9.4), aria, w, h, DLINES, extra=cuts, poly=BASE, poly2=poly2, inonly=True)
    if opt: p.dot(opt, kind, optlab, dx, dy)
    return p.svg()

def vlab(v, x): return ((1, 0, v), f'x_1 = {v}', (v, 8.9), 8, 0, 'start')
def hlab(v): return ((0, 1, v), f'x_2 = {v}', (5.6, v), 0, -10, 'start')

T = D.DAKT
BFS = [1, 2, 3, 4, 5, 6, 7]
def dv(k, ring=None, order=BFS, w=820, h=460): return dak_view(T, k, order, w=w, h=h, ring=ring)

def corners(rows, items, size=32):
    """Corner list of a node LP as TeX lines: items = [(point text, z text)]."""
    return M('\\begin{aligned}' + '\\\\'.join(f'{a}&:\\ z={b}' for a, b in items) + '\\end{aligned}', size)

def sec7():
    out = [opener(7, S7, p='41–43')]
    out.append(slide(S7, 'Dakin’s branching rule', stage(grid('1fr 660px',
        '<div>' + L('Dakin’s method is branch and bound with the LP relaxation as the bound. It handles general integers and mixed-integer programs.', 32) +
        nstep(1, L('Solve the relaxation of the node by the simplex method (Chapters 3 and 4).', 30), mt=16) +
        nstep(2, L('If an integer variable has a fractional value v, make two children, each with one more bound. The floor ⌊v⌋ rounds down to an integer, the ceiling ⌈v⌉ rounds up: ⌊3.75⌋ = 3, ⌈3.75⌉ = 4.', 28)) +
        M('x_j\\le\\lfloor v\\rfloor\\qquad\\text{or}\\qquad x_j\\ge\\lceil v\\rceil', 42, 'f') +
        nstep(3, L('The strip ' + m('\\lfloor v\\rfloor<x_j<\\lceil v\\rceil') + ' is cut away. It holds no integer value of ' + m('x_j') + ', so no integer plan is lost.', 30), mt=14) +
        nstep(4, L('The current LP optimum lies in the strip, so neither child can return it.', 30)) +
        '</div>' + fig_dak(cuts=[vlab(3, 0), vlab(4, 0)], opt=(3.75, 2.25), optlab='(3.75, 2.25)', w=660, h=540, dx=30,
                           aria='Branching on x1 = 3.75 removes the strip 3 < x1 < 4, which holds no integer point'), align='center')),
        'Notes p. 43. A child’s LP differs from its parent’s by one bound, so it can start from the parent’s optimal basis.', '43'))
    out.append(slide(S7, 'One node of Dakin’s method', stage(grid('1fr 1fr',
        '<div>' + nstep(1, L('Solve the relaxation with the node’s bounds.', 32), f=False, mt=0) +
        nstep(2, L('<b>Empty</b>: the bounds leave no feasible point. Prune.', 32)) +
        nstep(3, L('<b>Bound</b> (maximization): if z is not above the incumbent, prune.', 32)) +
        nstep(4, L('<b>Integral</b>: every integer-restricted variable has an integer value. Fathom: new incumbent.', 32)) +
        nstep(5, L('Otherwise branch on the first integer-restricted variable with a fractional value. A continuous variable is never branched on.', 30)) + '</div>' +
        '<div>' + tbox('Order', '<p>Nodes are numbered as they are created. Breadth-first solves them in that order. A node is tested against the incumbent of the moment it is solved.</p>', sm=True) +
        tbox('The LP value as a bound', '<p>The node’s integer plans are feasible for its relaxation, so none earns more than its LP optimum.</p>', f=True, style='margin-top:18px', sm=True) +
        ann('Common error: branching on a variable that is already integral. Branch only on a fractional one.', 'margin-top:18px', True) + '</div>', align='start')),
        'Notes p. 43.', '43'))
    out.append(slide(S7, 'The link plan and its relaxation', stage(grid('1fr 660px',
        '<div>' + L(m('x_1') + ' wideband and ' + m('x_2') + ' narrowband links share 6 channels and a power budget of 45.', 28) + M('\\max\\ z=8x_1+5x_2,\\ \\ x_1+x_2\\le 6,\\ \\ 9x_1+5x_2\\le 45,\\ \\ x\\ge0\\ \\text{integer}', 32) +
        nstep(1, M('(0,0):\\ 0,\\ \\ (5,0):\\ 40,\\ \\ (0,6):\\ 30', 32), 'z at the corners on the axes', mt=14) +
        nstep(2, M('\\begin{aligned}(9x_1+5x_2)-5(x_1+x_2)&=45-30\\\\4x_1=15\\ \\Rightarrow\\ x_1&=3.75,\\ \\ x_2=2.25\\end{aligned}', 32), 'the two lines cross: subtract 5 times row 1 from row 2', mt=10) +
        nstep(3, M('z=8(3.75)+5(2.25)=41.25', 34), 'the best corner: node 1', mt=10) +
        '</div>' + fig_dak(opt=(3.75, 2.25), optlab='(3.75, 2.25), z = 41.25', aria='The link-plan region; the relaxation optimum (3.75, 2.25) is ringed'), align='center')),
        'Notes p. 41. 41.25 is an upper bound: no integer plan earns more.', '41'))
    out.append(slide(S7, 'Nodes 2 and 3: branching on x₁', stage(grid('1fr 820px',
        '<div>' + L('Node 1 has ' + m('x_1=3.75') + ': branch with ' + m('x_1\\le3') + ' (node 2) and ' + m('x_1\\ge4') + ' (node 3).', 30) +
        nstep(1, M('(0,0):0,\\ (3,0):24,\\ (3,3):24+15=39,\\ (0,6):30', 30), 'node 2: x₂ = 6 − 3 = 3 on x₁ = 3; 9·3 + 5·3 = 42 ≤ 45', mt=12) +
        nstep(2, L('Node 2 gives (3, 3), z = 39: integral. First incumbent 39.', 30), mt=10) +
        nstep(3, M('(4,0):32,\\ (5,0):40,\\ (4,\\,1.8):32+9=41', 30), 'node 3: x₂ = (45 − 36)/5 = 1.8 on x₁ = 4; x₁ + x₂ = 5.8 ≤ 6', mt=10) +
        nstep(4, L('Node 3 gives (4, 1.8), z = 41 &gt; 39: branch on ' + m('x_2=1.8') + '.', 30), mt=10) +
        '</div>' + dv(3, ring=3), align='start')), 'Notes p. 42. The notes show each node’s region next to its box.', '42'))
    out.append(slide(S7, 'The regions of nodes 2 and 3', stage(grid('1fr 1fr',
        '<div>' + fig_dak(poly2=[(0, 0), (3, 0), (3, 3), (0, 6)], cuts=[vlab(3, 0)], opt=(3, 3), optlab='node 2: (3, 3), z = 39', kind='opt', w=620, h=520, dx=26,
                          aria='Node 2: the part x1 <= 3 with its optimum (3,3)') + '</div>' +
        '<div>' + fig_dak(poly2=[(4, 0), (5, 0), (4, 1.8)], cuts=[vlab(4, 0)], opt=(4, 1.8), optlab='node 3: (4, 1.8), z = 41', w=620, h=520,
                          aria='Node 3: the small triangle x1 >= 4 with its optimum (4,1.8)') + '</div>', gap=30) +
        ann('Each node keeps the darker part of the region. Its LP optimum is a corner of that part.', 'margin-top:8px', True), 'justify-content:flex-start'),
        'Notes p. 42. The integer point (3, 3) was inside the region but not a corner of it until x₁ ≤ 3 was added.', '42'))
    out.append(slide(S7, 'Nodes 4 and 5: branching on x₂', stage(grid('1fr 820px',
        '<div>' + L('Node 3 adds ' + m('x_2\\le1') + ' (node 4) or ' + m('x_2\\ge2') + ' (node 5) to ' + m('x_1\\ge4') + '.', 30) +
        nstep(1, M('\\begin{aligned}x_2=1:\\ 9x_1+5=45\\ \\Rightarrow\\ x_1&=40/9\\approx4.444\\\\z=8(40/9)+5&=365/9\\approx40.556\\end{aligned}', 32), 'node 4: the corner on x₂ = 1; the others (4,0): 32, (5,0): 40, (4,1): 37', mt=14) +
        nstep(2, L('Node 4: z = 365/9 &gt; 39 and ' + m('x_1') + ' is fractional: branch on ' + m('x_1') + '.', 30), mt=10) +
        nstep(3, M('x_1\\ge4,\\ x_2\\ge2:\\ \\ 9x_1+5x_2\\ge36+10=46>45', 32), 'node 5: the region is empty', mt=10) +
        nstep(4, L('Node 5 is pruned as empty.', 30), mt=10) +
        '</div>' + dv(5, ring=4), align='start')), 'Notes p. 42. 365/9 ≈ 40.556.', '42'))
    out.append(slide(S7, 'Nodes 6 and 7: the optimum', stage(grid('1fr 820px',
        '<div>' + L('Node 4 has ' + m('x_1=40/9\\approx4.444') + ': add ' + m('x_1\\le4') + ' (node 6) or ' + m('x_1\\ge5') + ' (node 7).', 30) +
        nstep(1, M('(4,0):\\ 32,\\ \\ (4,1):\\ 32+5=37', 30), 'node 6: 4 ≤ x₁ ≤ 4 and x₂ ≤ 1', mt=12) +
        nstep(2, L('Node 6: 37 ≤ 39. Pruned by bound, although (4, 1) is integral.', 30), mt=10) +
        nstep(3, M('x_1\\ge5,\\ 9x_1+5x_2\\le45\\ \\Rightarrow\\ x_1=5,\\ x_2=0', 32), 'node 7: only one point is left', mt=10) +
        nstep(4, M('z=8(5)=40>39', 34), 'integral and better: the new incumbent', mt=10) +
        ann('No bud node is left. Optimum (5, 0), z* = 40, below the bound 41.25.', 'margin-top:12px', True) +
        '</div>' + dv(7), align='start')), 'Notes p. 42. Node 6 is integral but not better than the incumbent 39.', '42'))
    rows = []
    for (num, par, br, z, x, end) in T:
        add = '–' if not br else f'x{"₁" if br[0] == 0 else "₂"} {"≤" if br[1] == "<=" else "≥"} {br[2]}'
        res = {'integral': 'integral', 'infeasible': 'empty', 'bound': 'pruned: 37 ≤ 39'}.get(end, end.replace('x1', 'on x₁').replace('x2', 'on x₂'))
        if num == 2: res = 'integral: incumbent 39'
        if num == 7: res = 'integral: incumbent 40'
        rows.append([str(num), '–' if par is None else str(par), add, pt(x) if x else 'none', dec(z) if z is not None else '–', res])
    out.append(slide(S7, 'Breadth-first and depth-first', stage(grid('1.2fr 1fr',
        '<div>' + tbl(['Node', 'Parent', 'Added', 'LP optimum', 'z', 'Result'], rows, 24, 'The seven nodes of the Dakin search') +
        nstep(1, L('Breadth-first solves the nodes in the order 1 to 7.', 28), mt=16) +
        nstep(2, L('Depth-first solves 1, 2, 3, 4, 6, 7, 5. Node 5 waits; its parent’s z = 41 &gt; 40, so the parent bound alone cannot prune it.', 28), mt=10) + '</div>' +
        '<div>' + nstep(1, L('Both orders solve 7 LPs and end at (5, 0), z* = 40.', 30), f=False, mt=0) +
        nstep(2, L('Check: for x₁ = 0 to 5 the region holds 7, 6, 5, 4, 2, 1 integer plans, 25 in all. The best z in each group is 30, 33, 36, 39, 37, 40: the unique maximum is 40 at (5, 0).', 28), mt=14) +
        nstep(3, L('The relaxation 41.25 rounded down is 41, but no plan reaches 41.', 30), mt=14) + '</div>', align='start')),
        'Notes pp. 42–43. (3, 3) and (5, 0) are the two integer plans that updated the incumbent.', '42–43'))
    # extra: Dakin on the rounding model
    RT = D.RDT
    pan = panel('EXTRA EXAMPLE', 'The rounding model of Section 1: ' + m('\\max z=x_1+5x_2') + ', ' + m('x_1+10x_2\\le20') + ', ' + m('x_1\\le2') + ', ' + m('x\\ge0') + ', integer. Its relaxation optimum is ' + m('(2,\\,1.8)') + ', ' + m('z=11') + '.',
                [('a', 'Run Dakin’s method, breadth-first.', True), ('b', 'Compare with rounding.', True)],
                fig=dak_view(RT, 3, [1, 2, 3], w=540, h=270))
    sol = solv('SOLUTION', [
        nstep(1, L('Node 1: ' + m('x_2=1.8') + ' is fractional. Node 2 adds ' + m('x_2\\le1') + ', node 3 adds ' + m('x_2\\ge2') + '.', 30), mt=0),
        nstep(2, M('\\text{node 2: }(2,1),\\ z=2+5=7', 34), 'corners (0,0), (2,0), (2,1), (0,1): z = 0, 2, 7, 5; integral: incumbent 7', mt=12),
        nstep(3, M('\\text{node 3: }0\\le x_1\\le20-10x_2\\le0\\ \\Rightarrow\\ (0,2),\\ z=10', 34), 'integral and 10 > 7: new incumbent', mt=12),
        nstep(4, L('Optimum (0, 2), z* = 10, with 3 LPs. Rounding (2, 1.8) down gave only 7.', 30), mt=12)])
    out.append(example(S7, 'Dakin on the rounding model', 'Extra example', pan, sol, 'Extra example, added. The answer agrees with the listing of Section 1.'))
    out.append(slide(S7, 'Summary', stage(grid('1fr 1fr',
        card('Bound', L('The LP relaxation of the node, solved with the node’s added bounds.', 32)) +
        card('Branch', M('x_j\\le\\lfloor v\\rfloor\\ \\ \\text{or}\\ \\ x_j\\ge\\lceil v\\rceil', 40), 'red') +
        card('Prune', L('Empty; z not better than the incumbent; every integer-restricted variable integral (fathom).', 30), 'gold') +
        card('Link plan', L('7 nodes; optimum (5, 0), z* = 40 ≤ 41.25.', 32)), gap=32)), 'Summary of Section 7.', '41–43', 'dark'))
    return out

def chapter_summary():
    return slide('Summary', 'Chapter summary', stage(grid('1fr 1fr 1fr',
        card('Integer models', L('Counts and yes-or-no choices. Rounding the LP optimum can fail.', 30)) +
        card('Branch and bound', L('Branch, bound with an optimistic value, prune, stop when no bud node is left.', 30), 'red') +
        card('Assignment', L('Bound: cheapest free radio per channel. Optimum D, B, A, C, cost 11.', 30), 'gold') +
        card('Balas', L('Binary, min, rows ≥, costs 0 ≤ c₁ ≤ … ≤ cₙ. Proposals and three tests; no LP.', 28)) +
        card('Modeling', L('Either-or, k of N and fixed charge use binaries with M; N values, AND and OR use binaries directly.', 28), 'red') +
        card('Dakin', L('LP relaxation per node; branch on a fractional integer variable with ⌊v⌋ and ⌈v⌉.', 30), 'gold'), gap=26)),
        'Summary of Chapter 5.', '1–43', 'dark')
