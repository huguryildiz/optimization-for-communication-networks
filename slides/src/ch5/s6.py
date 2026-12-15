"""Ch. 5 slides, Section 6: mixed-integer modeling with binary variables."""
from common import *

S6 = 'Mixed-Integer Modeling'

def fig_eo(w=700, h=520):
    p = Plot(w, h, (0, 7), (0, 5), aria='Either-or: the region of row 1 lies inside the region of row 2; the allowed plans are their union')
    p.region([(0, 0), (6, 0), (0, 4)])
    p.region([(0, 0), (4, 0), (0, 4)], fill='rgba(74,122,70,0.30)')
    p.line(1, 1, 4, 'row 1: x_1 + x_2 = 4', (0.25, 1.36), 0, 0, 'start')   # under its line, inside the darker region
    p.line(1, 1.5, 6, 'row 2: x_1 + 1.5x_2 = 6', (4.2, 1.2), 14, -6, 'start')
    return p.svg()

def fig_L(w=560, h=420):
    p = Plot(w, h, (0, 4.6), (0, 4.6), aria='Either x1 <= 1 or x2 <= 1 inside the box 0..4: an L-shaped set')
    p.region([(0, 0), (1, 0), (1, 4), (0, 4)]); p.region([(0, 0), (4, 0), (4, 1), (0, 1)])
    p.line(1, 0, 1, 'x_1 = 1', (1, 2.6), 8, 0, 'start'); p.line(0, 1, 1, 'x_2 = 1', (1.15, 1), 0, -12, 'start')
    p.line(1, 0, 4, None, color=COL['muted'], dash='6 6'); p.line(0, 1, 4, None, color=COL['muted'], dash='6 6')
    p.dot((1, 4), 'opt', '(1, 4): z = 14', 16, -14)   # above the dashed box edge; p.dot((4, 1), 'current', '(4, 1): z = 11', -12, -22, 'end')
    return p.svg()

def fig_fc(w=640, h=420):
    p = Plot(w, h, (0, 10.5), (0, 55), aria='Fixed-charge cost: 0 at x = 0, then 20 + 3x for x > 0', step=1, xl='x', yl='cost')
    p.g = [e for e in p.g if 'font-size="24"' not in e or 'text-anchor="end"' not in e]   # drop the crowded y tick labels
    for v in (20, 40):
        Y = p.sy(v); p.g.append(f'<text x="{p.l - 22}" y="{Y + 8:.1f}" font-size="24" text-anchor="end" fill="{COL["ink"]}" {FONT}>{v}</text>')
    p.seg((0.0, 20), (10, 50), COL['objective'], 4)
    p.dot((0, 0), 'small'); p.dot((0, 20), 'hollow')
    p.text((10, 50), '20 + 3x', -10, -14, 'end', COL['objective'], 26)
    p.text((0, 0), 'x = 0: cost 0', 16, -14, 'start', COL['ink'], 24)
    return p.svg()

def truth(head, rows, size=28):
    return tbl(head, [[str(c) for c in r] for r in rows], size, 'Truth table')

def sec6():
    out = [opener(6, S6, p='34–40')]
    out.append(slide(S6, 'Mixed-integer programs', stage(grid('1fr 1fr',
        '<div>' + L('A <b>mixed-integer program</b> (MIP) has integer variables and may also have continuous ones.', 34) +
        li('Pure integer and pure binary programs are the cases with no continuous variable.', True, 32) +
        li('The LP relaxation of a MIP gives the bound at each branch-and-bound node (Section 7).', True, 32) +
        li('Used in network design, routing, logistics, scheduling, capacity planning and resource allocation.', True, 32) + '</div>' +
        '<div>' + tbox('Binary variables as switches', '<p>A binary y can switch a constraint on or off, pick one value from a list, or add a cost only when a link is used. The next slides build each device.</p>', sm=True) +
        tbox('Large constant M', '<p>M is a constant at least as large as the largest amount by which a switched-off row can exceed its right-hand side, over the plans considered. It is found from bounds on the variables.</p>', True, True, 'margin-top:18px', sm=True) + '</div>', align='start')),
        'Notes p. 34. The devices of this section combine discrete choices with continuous flows and powers.', '34'))
    out.append(slide(S6, 'Either-or constraints', stage(grid('1fr 700px',
        '<div>' + L('A radio runs in mode 1 or mode 2. Mode 1 needs row 1, mode 2 needs row 2. At least one of the two must hold; y selects the one that is enforced.', 32) +
        M('\\begin{aligned}x_1+x_2&\\le 4+My\\\\x_1+1.5x_2&\\le 6+M(1-y)\\\\x_1,x_2\\ge0,\\ \\ y&\\in\\{0,1\\}\\end{aligned}', 38, 'f') +
        nstep(1, lp(None, ['y=0:\\ \\ x_1+x_2\\le4', 'x_1+1.5x_2\\le 6+M'], 32), 'row 1 is in force; row 2 is switched off', mt=14) +
        nstep(2, lp(None, ['y=1:\\ \\ x_1+x_2\\le4+M', 'x_1+1.5x_2\\le 6'], 32), 'row 2 is in force; row 1 is switched off', mt=10) +
        '</div>' + fig_eo(), align='center')), 'Notes p. 35. The allowed plans form the union of the two regions. Here region 1 lies inside region 2.', '35'))
    out.append(slide(S6, 'Choosing M', stage(
        L('A switched-off row must hold for every plan the model allows. Every allowed plan meets row 1 or row 2, so it lies in region 2 and 0 ≤ x₁ ≤ 6, 0 ≤ x₂ ≤ 4.', 32) +
        nstep(1, M('\\max(x_1+x_2)=6+4=10\\ \\Rightarrow\\ M\\ge 10-4=6', 40), 'row 1 off: 4 + M must reach the largest left side over the box', mt=20) +
        nstep(2, M('\\max(x_1+1.5x_2)=6+1.5(4)=12\\ \\Rightarrow\\ M\\ge 12-6=6', 40), 'row 2 off: the same for row 2') +
        nstep(3, M('M=6', 44), 'large enough for both rows; the smallest value the box gives') +
        nstep(4, L('Tighter values use the row that stays in force. Row 1 off: row 2 holds, so ' + m('\\max(x_1+x_2)=6') + ' and ' + m('M_1=2') + '. Row 2 off: row 1 holds, so ' + m('M_2=0') + '.', 28)) +
        ann('Common error: a huge M such as 10⁶. It is valid, but it can weaken the LP relaxation, slow the solver and cause rounding errors.', 'margin-top:20px', True),
        'justify-content:flex-start'), 'Notes p. 35. Any M from the box gives a correct integer model; a smaller valid M gives a tighter relaxation. Here M₂ = 0 shows that region 1 lies inside region 2.', '35'))
    pan = panel('EXTRA EXAMPLE', given('', lp('z=2x_1+3x_2', ['0\\le x_1,\\,x_2\\le4', 'x_1\\le1\\ \\ \\text{or}\\ \\ x_2\\le1'], 30)),
                [('a', 'Write the model with a binary y and the M the box gives.', True), ('b', 'Solve it case by case.', True)], fig=fig_L(420, 300))
    sol = solv('SOLUTION', [
        nstep(1, lp(None, ['x_1\\le1+3y', 'x_2\\le1+3(1-y)', 'y\\in\\{0,1\\}'], 30), 'M = 4 − 1 = 3: x₁ and x₂ never exceed 4', mt=0),
        nstep(2, M('y=0:\\ x_1\\le1,\\ x_2\\le4\\ \\Rightarrow\\ (1,4),\\ z=2+12=14', 34), 'each variable at its upper limit', mt=14),
        nstep(3, M('y=1:\\ x_1\\le4,\\ x_2\\le1\\ \\Rightarrow\\ (4,1),\\ z=8+3=11', 34), mt=14),
        nstep(4, M('z^{*}=14\\ \\text{at }(1,4),\\ y=0', 36), 'the set is not convex: (1, 4) and (4, 1) are in it, their midpoint (2.5, 2.5) is not', mt=14)])
    out.append(example(S6, 'Either-or on a box', 'Extra example', pan, sol, 'Extra example, added. The point (4, 4) lies in neither part, so it is excluded.'))
    out.append(slide(S6, 'k out of N constraints', stage(
        L('N rows ' + m('f_i(\\mathbf x)\\le b_i') + ' are given, each ' + m('f_i') + ' linear; at least k of them must hold. Give row i a binary switch ' + m('y_i') + ' and its own ' + m('M_i') + ':', 34) +
        M('\\begin{aligned}f_i(\\mathbf x)&\\le b_i+M_iy_i,\\quad i=1,\\dots,N\\\\\\textstyle\\sum_{i=1}^{N}y_i&=N-k,\\qquad y_i\\in\\{0,1\\}\\end{aligned}', 42, 'f') +
        nstep(1, L(m('y_i=0') + ': row i must hold. ' + m('y_i=1') + ': row i is switched off.', 32), mt=18) +
        nstep(2, L('Exactly N − k switches are 1, so exactly k rows are forced to hold.', 32)) +
        nstep(3, L('A switched-off row may still hold. So “at least k” rows hold, which is what is wanted.', 32)) +
        ann('Use: k of N link budgets, redundant paths, or a design that may break some soft rules.', 'margin-top:16px', True),
        'justify-content:flex-start'), 'Notes p. 36. Each M_i is found from bounds on f_i, as for the either-or device.', '36'))
    pan = panel('EXTRA EXAMPLE', given('Maximize ' + m('x_1+x_2') + ' with ' + m('0\\le x_1,x_2\\le5') + '. At least 2 of these 3 rows must hold:', lp(None, ['x_1\\le3', 'x_2\\le2', 'x_1+x_2\\le4'], 30)),
                [('a', 'Write the k-out-of-N model with M values from the box.', True), ('b', 'Solve it case by case.', True)])
    sol = solv('SOLUTION', [
        nstep(1, M('M_1=5-3=2,\\ M_2=5-2=3,\\ M_3=10-4=6', 32), 'largest left side over the box minus b_i; valid, not the tightest', mt=0),
        nstep(2, lp(None, ['x_1\\le3+2y_1', 'x_2\\le2+3y_2', 'x_1+x_2\\le4+6y_3', '\\textstyle\\sum y_i=1,\\ \\ y_i\\in\\{0,1\\}'], 28), 'N − k = 3 − 2 = 1', mt=14),
        nstep(3, M('y_1=1:\\ 4;\\quad y_2=1:\\ 4;\\quad y_3=1:\\ 3+2=5', 34), 'row 3 binds in the first two cases', mt=14),
        nstep(4, M('z^{*}=5\\ \\text{at }(3,2),\\ \\text{row 3 off}', 36), mt=14)])
    out.append(example(S6, 'Two of three rows', 'Extra example', pan, sol, 'Extra example, added. At (3, 2) rows 1 and 2 hold with equality; row 3 gives 5 > 4. With the two rows still in force, smaller values suffice: M₁ = 1, M₂ = 2, M₃ = 1.'))
    out.append(slide(S6, 'A function with N allowed values', stage(grid('1fr 1fr',
        '<div>' + L('A linear expression ' + m('f(\\mathbf x)') + ' may take only the values ' + m('v_1,\\dots,v_N') + ', nothing in between. Give each value a binary:', 32) +
        M('\\begin{aligned}f(\\mathbf x)&=\\textstyle\\sum_{i=1}^{N}v_iy_i\\\\\\textstyle\\sum_{i=1}^{N}y_i&=1,\\quad y_i\\in\\{0,1\\}\\end{aligned}', 42, 'f') +
        nstep(1, L('The sum forces exactly one ' + m('y_i=1') + '. Then ' + m('f=v_i') + ', one of the allowed values.', 32), mt=18) +
        nstep(2, L('The values may be on the right-hand side too: a capacity of 10, 40 or 100 units.', 32)) + '</div>' +
        '<div>' + tbox('Transmit power', '<p>Power may be 0.5, 1 or 2 W:</p>' + M('p=0.5y_1+1y_2+2y_3,\\ \\ y_1+y_2+y_3=1', 32), sm=True) +
        nstep(1, M('\\mathbf y=(0,0,1)\\ \\Rightarrow\\ p=2\\ \\text{W}', 36), mt=18) + '</div>', align='start')),
        'Notes p. 37. Used for capacity planning and for costs that change in steps.', '37'))
    pan = panel('EXTRA EXAMPLE', 'A link needs received power at least 2.5 mW. The path gain is 3 mW per W, so the received power is 3p mW. The power p may be 0.5, 1 or 2 W. Use as little power as possible.',
                [('a', 'Write the model.', True), ('b', 'Solve it.', True)])
    sol = solv('SOLUTION', [
        nstep(1, M('\\min\\ p=0.5y_1+y_2+2y_3', 36), mt=0),
        nstep(2, M('3(0.5y_1+y_2+2y_3)\\ge2.5,\\ \\ y_1+y_2+y_3=1,\\ \\ y_i\\in\\{0,1\\}', 30), mt=14),
        nstep(3, M('p=0.5:\\ 1.5<2.5;\\ \\ p=1:\\ 3\\ge2.5;\\ \\ p=2:\\ 6\\ge2.5', 34), 'test each allowed value', mt=14),
        nstep(4, M('p^{*}=1\\ \\text{W},\\ \\ \\mathbf y=(0,1,0)', 36), 'the continuous answer 2.5/3 ≈ 0.83 W is not allowed', mt=14)])
    out.append(example(S6, 'Picking a power level', 'Extra example', pan, sol, 'Extra example, added.'))
    out.append(slide(S6, 'Fixed charge', stage(grid('1fr 640px',
        '<div>' + L('A link costs K to set up as soon as it carries any traffic, plus c per unit. The cost jumps at x = 0: a linear term cannot draw the jump.', 32) +
        M('\\begin{aligned}\\min\\ &Ky+cx,\\ \\ K>0\\\\0\\le x&\\le My,\\quad y\\in\\{0,1\\}\\end{aligned}', 40, 'f') +
        nstep(1, M('x>0\\ \\Rightarrow\\ My\\ge x>0\\ \\Rightarrow\\ y=1', 36), 'traffic forces the setup cost', mt=16) +
        nstep(2, M('x=0:\\ y=0\\ \\text{is cheaper by }K', 36), 'the minimization switches y off by itself') +
        nstep(3, L('M is the largest traffic the link can carry: its capacity.', 30)) +
        '</div>' + fig_fc(), align='center')), 'Notes p. 38. The binary turns a cost with a jump into a mixed-integer linear program (MILP).', '38'))
    out.append(slide(S6, 'Two links with setup costs (1/2)', stage(grid('1fr 1fr',
        '<div>' + tbox('Given', '<p>Send at least 9 units from s to t over two parallel links. Link 1: setup 20, 3 a unit. Link 2: setup 32, 2 a unit. Each carries at most 10.</p>', sm=True) +
        nstep(1, L('Variables: flow ' + m('x_i\\ge0') + ' and switch ' + m('y_i\\in\\{0,1\\}') + ' for link i.', 30), mt=18) +
        nstep(2, L('Cost: setup times ' + m('y_i') + ', plus unit cost times ' + m('x_i') + '.', 30)) +
        nstep(3, L('Demand row, and ' + m('x_i\\le10y_i') + ' with M = 10, the capacity.', 30)) + '</div>' +
        '<div>' + M('\\begin{aligned}\\min\\ z&=20y_1+32y_2+3x_1+2x_2\\\\x_1+x_2&\\ge 9\\\\x_1&\\le10y_1\\\\x_2&\\le10y_2\\\\x_i\\ge0,\\ \\ y_i&\\in\\{0,1\\}\\end{aligned}', 42) + '</div>', align='start')),
        'Worked example of the fixed-charge device. Two binaries give four cases.'))
    out.append(slide(S6, 'Two links with setup costs (2/2)', stage(grid('1fr 1fr',
        '<div>' + nstep(1, M('(y_1,y_2)=(0,0):\\ x_1+x_2\\le0<9', 34), 'infeasible', f=False, mt=0) +
        nstep(2, M('(1,0):\\ 20+3(9)=47', 36), 'all 9 units on link 1') +
        nstep(3, M('(0,1):\\ 32+2(9)=50', 36), 'all 9 units on link 2') +
        nstep(4, M('(1,1):\\ 52+2(9)=70', 36), 'both open: the cheaper unit cost carries all 9') +
        tbox('Answer', '<p>Open link 1 only: x₁ = 9, x₂ = 0, z* = 47. Link 2’s lower unit cost does not pay back its higher setup cost. With positive costs the flow is exactly 9.</p>', True, True, 'margin-top:16px', sm=True) + '</div>' +
        '<div>' + tbox('LP relaxation', '<p>Let 0 ≤ yᵢ ≤ 1. The rows need yᵢ ≥ xᵢ/10, and Kᵢ &gt; 0, so the optimum takes yᵢ = xᵢ/10. A unit on link 1 then costs 20/10 + 3 = 5, on link 2 32/10 + 2 = 5.2: z = 5x₁ + 5.2x₂.</p>', sm=True) +
        nstep(1, M('z_{\\text{LP}}=5(9)=45,\\ \\ y_1=0.9', 38), 'all 9 units on link 1; it pays only 90 % of the setup cost', mt=18) +
        nstep(2, M('45\\le 47', 38), 'a relaxation bound, as it must be') + '</div>', align='start')),
        'Check: listing the four cases gives 47 as the least cost.'))
    out.append(slide(S6, 'Logical AND', stage(grid('1fr 1fr',
        '<div>' + L('Binary ' + m('d_1,d_2') + '. We want ' + m('d=1') + ' exactly when both are 1: ' + m('d=d_1d_2') + '. The product is not linear. Three rows and ' + m('d\\ge0') + ' replace it.', 32) +
        lp(None, ['d\\le d_1', 'd\\le d_2', 'd\\ge d_1+d_2-1', 'd\\ge0'], 34, extra='f') +
        nstep(1, L('If some ' + m('d_i=0') + ': ' + m('d\\le0') + ', so d = 0.', 30), mt=16) +
        nstep(2, L('If both are 1: ' + m('d\\ge1') + ', so d = 1.', 30)) +
        '</div>' + '<div>' + truth([m('d_1'), m('d_2'), 'rows allow', m('d')], [[0, 0, m('d\\le0'), 0], [0, 1, m('d\\le0'), 0], [1, 0, m('d\\le0'), 0], [1, 1, m('d\\ge1'), 1]], 32) + nstep(3, lp(None, ['n\\ \\text{inputs: }d\\le d_i\\ \\forall i', 'd\\ge\\textstyle\\sum_{i=1}^{n}d_i-(n-1)', 'd\\ge0'], 30), 'the sum reaches n only when every input is 1') +
        nstep(4, M('d=\\min(d_1,\\dots,d_n)', 34)) + '</div>', align='center')),
        'Notes p. 39. d = min(d₁, d₂) for binary inputs. Used when two conditions must hold at the same time.', '39'))
    out.append(slide(S6, 'Logical OR', stage(grid('1fr 1fr',
        '<div>' + L('We want ' + m('d=1') + ' when at least one input is 1: ' + m('d=\\max(d_1,d_2)') + '.', 32) +
        lp(None, ['d\\ge d_1', 'd\\ge d_2', 'd\\le d_1+d_2', 'd\\le1'], 34, extra='f') +
        nstep(1, L('If both are 0: ' + m('d\\le0') + ', so d = 0.', 30), mt=16) +
        nstep(2, L('If some ' + m('d_i=1') + ': ' + m('d\\ge1') + ', so d = 1.', 30)) +
        ann('This is the inclusive OR: both inputs may be 1. To allow at most one active input, add d₁ + d₂ ≤ 1; to require exactly one, use d₁ + d₂ = 1.', 'margin-top:14px', True) +
        '</div>' + '<div>' + truth([m('d_1'), m('d_2'), 'rows allow', m('d')], [[0, 0, m('d\\le0'), 0], [0, 1, m('d\\ge1'), 1], [1, 0, m('d\\ge1'), 1], [1, 1, m('d\\ge1'), 1]], 32) + nstep(3, lp(None, ['n\\ \\text{inputs: }d\\ge d_i\\ \\forall i', 'd\\le\\textstyle\\sum_{i=1}^{n}d_i', 'd\\le1'], 30), 'so d = max(d₁, …, dₙ)') + '</div>', align='center')),
        'Notes p. 40. Used for alternative or redundant ways of switching something on.', '40'))
    rows = []
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                e = b | c; rows.append([a, b, c, e, a & e])
    pan = panel('EXTRA EXAMPLE', 'A relay is on (d = 1) when link 1 uses it and at least one of links 2 and 3 does: ' + m('d=d_1\\ \\text{AND}\\ (d_2\\ \\text{OR}\\ d_3)') + '.',
                [('a', 'Write linear rows with one helper binary e.', True), ('b', 'Check them on all 8 input cases.', True)])
    sol = solv('SOLUTION', [
        grid('1fr 1fr', nstep(1, lp(None, ['e\\ge d_2', 'e\\ge d_3', 'e\\le d_2+d_3', 'e\\le1'], 28), 'e = d₂ OR d₃', mt=0) +
        nstep(2, lp(None, ['d\\le d_1', 'd\\le e', 'd\\ge d_1+e-1', 'd\\ge0'], 28), 'd = d₁ AND e', mt=0), gap=24, align='start'),
        nstep(3, truth([m('d_1'), m('d_2'), m('d_3'), m('e'), m('d')], rows, 20), mt=8),
        nstep(4, L('d = 1 only in rows 6, 7 and 8, where d₁ = 1 and e = 1.', 28), mt=6)])
    out.append(example(S6, 'Combining AND and OR', 'Extra example', pan, sol, 'Extra example, added. Build a nested rule from the inside out, one helper binary per inner operation.'))
    out.append(slide(S6, 'Summary', stage(grid('1fr 1fr 1fr',
        card('Either-or', lp(None, ['f_1\\le b_1+My', 'f_2\\le b_2+M(1-y)'], 30)) +
        card('k of N', lp(None, ['f_i\\le b_i+M_iy_i', '\\textstyle\\sum y_i=N-k'], 30), 'red') +
        card('N values', lp(None, ['f=\\textstyle\\sum v_iy_i', '\\textstyle\\sum y_i=1'], 30), 'gold') +
        card('Fixed charge', lp('Ky+cx', ['0\\le x\\le My'], 30, 'min')) +
        card('AND', lp(None, ['d\\le d_i', 'd\\ge\\textstyle\\sum d_i-(n-1)', 'd\\ge0'], 28), 'red') +
        card('OR', lp(None, ['d\\ge d_i', 'd\\le\\textstyle\\sum d_i', 'd\\le1'], 28), 'gold'), gap=26) +
        ann('All switches are binary. Either-or, k of N and fixed charge use a large constant M: choose the smallest valid one the other bounds justify. N values, AND and OR need no M.', 'margin-top:24px'), 'justify-content:flex-start'), 'Summary of Section 6.', '34–40', 'dark'))
    return out
