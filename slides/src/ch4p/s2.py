"""Ch. 4 slides: Section 2 (the two-phase method) and Section 3 (detecting infeasibility)."""
from common import *

WL = ['W = 4', 'W = 1', 'W = 0']
ZL = ['z = 0', 'z = 30', 'z = 45', 'z* = 50']

RED_LP = lp('z = 2x_1 + x_2', ['x_1 + x_2 = 2', '2x_1 + 2x_2 = 4', 'x_1 \\le 1', 'x \\ge 0'], 26)

def sec2():
    out = [opener(2, S2, p='5–12')]
    R = chain(RUN, [('x_2', 's_2'), ('x_1', 'a_1')])
    (t0, _, _, o0), (t1, _, _, o1), (t2, *_ ) = R
    p0 = t2.drop_art(); p1, po = p0.pivot('s_2', 's_1')
    out.append(slide(S2, 'Artificial variables', stage(two(
        M('\\begin{aligned}x_1+s_1&=2\\\\x_2+s_2&=3\\\\x_1+x_2+a_1&=4\\end{aligned}', 44) +
        tbox('Artificial variable', '<p>A variable added to a = or ≥ row only to give it a starting basic variable. A solution with every artificial at 0 is feasible for the true model.</p>', f=True, style='margin-top:22px') +
        nstep(1, M('a_1=4-x_1-x_2', 40), 'the shortfall of x₁ + x₂ below the capacity 4', mt=18) +
        nstep(2, L('First basis s₁, s₂, a₁ at the origin: s₁ = 2, s₂ = 3, a₁ = 4.', 32), mt=10),
        figs.run_path(2, ['a_1 = 4', 'a_1 = 1', 'a_1 = 0'], aria='The artificial a1 is 4 at the origin, 1 at (0,3) and 0 at (1,3), on the capacity line'), f'1fr {figs.W}px', 36, 'center')),
        'Notes p. 5. The running model of Section 1.', '5'))
    out.append(slide(S2, 'The Phase I problem', stage(
        lead('Phase I ignores the true objective. It looks for a point where every artificial is 0.', style='font-size:34px') +
        nstep(1, M('\\min\\ W=a_1+a_2+\\dots\\iff\\max\\ (-W)', 44), 'W is the sum of the artificial variables', mt=16) +
        nstep(2, M('a_i\\ge0\\ \\Rightarrow\\ W\\ge 0', 44), 'a sum of nonnegative terms') +
        nstep(3, M('W=0\\iff a_1=a_2=\\dots=0', 44), 'the sum is 0 only when every term is 0') +
        nstep(4, L('So min W = 0 exactly when the true rows have a feasible point. Then Phase I ends at a feasible corner.')) +
        ann('Phase II then maximizes the true objective from that corner.', 'margin-top:18px', True),
        'justify-content:flex-start'), 'Notes pp. 6 and 9.', '6, 9'))
    raw = GT.start(*RUN, proper=False)
    rt = gtable(raw, '1', size=30, model='run', label='Phase I tableau as first written, not yet in proper form').replace('<table class="tb" ', '<table class="tb" data-raw="1" ', 1)
    out.append(slide(S2, 'Two objective rows', stage(
        nstep(1, M('-W+a_1=0', 42), 'row −W: the objective of Phase I, written as an equation', f=False, mt=0) +
        nstep(2, M('z-15x_1-10x_2=0', 42), 'row z: the true objective, carried along for Phase II', mt=10) +
        f'<div class="f" style="margin-top:20px">{rt}</div>' +
        nstep(3, L('a₁ is basic, yet row −W holds 1 under it. Basic columns must hold 0 in every objective row.', 32), 'this tableau is not in proper form', mt=16),
        'justify-content:flex-start'), 'Notes p. 7. The z column and the −W column never change, so they are left out.', '7'))
    out.append(slide(S2, 'Proper form for row −W', stage(
        nstep(1, M('R_W\\leftarrow R_W-R_3', 42), 'subtract the row of a₁ to clear the 1 under a₁', f=False, mt=0) +
        nstep(2, M('(0,0,0,0,1\\,|\\,0)-(1,1,0,0,1\\,|\\,4)=(-1,-1,0,0,0\\,|\\,-4)', 38), 'entries under x₁, x₂, s₁, s₂, a₁ and the RHS', mt=10) +
        f'<div class="f" style="margin-top:18px">{gtable(t0, "1", size=30, model="run", label="First Phase I tableau in proper form").replace("<table class=\"tb\" ", "<table class=\"tb\" data-site=\"TRUN:0\" ", 1)}</div>' +
        nstep(3, L('Read: s₁ = 2, s₂ = 3, a₁ = 4, so W = 4 and −W = −4. Row z needs no change: no basic column has a nonzero entry there.', 31), mt=14) +
        ann('With several artificials, subtract every row that holds one.', 'margin-top:12px', True),
        'justify-content:flex-start'), 'Notes pp. 7–8.', '7–8'))
    out.append(choose(S2, 'Phase I, first pivot: choose', 'Pivot 1 of Phase I', t0, '1', 'x_2', 's_2', 'run', [
        'Row −W drives Phase I. It holds −1 under x₁ and under x₂: a tie, so either may enter. This run takes x₂.',
        'Ratios over the positive entries of the x₂ column: 3 ÷ 1 = 3 for s₂ and 4 ÷ 1 = 4 for a₁. Row s₁ has 0: no limit.',
        'Smallest ratio 3: s₂ leaves. The pivot is the 1 in row 2.'], 'Notes p. 10.', '10', site='TRUN:0'))
    out.append(result(S2, 'Phase I, first pivot: result', 'Pivot 1 of Phase I', o0, t1, '1', 'run', [
        'Read: x₂ = 3, s₁ = 2, a₁ = 1; x₁ = s₂ = 0. The point (0, 3) with W = 1 and z = 30.',
        'a₁ = 1 > 0: (0, 3) is not yet feasible, since 0 + 3 ≠ 4.'], 'Notes p. 10. Row z is updated with the same operations as every other row.', '10', site='TRUN:1'))
    out.append(choose(S2, 'Phase I, second pivot: choose', 'Pivot 2 of Phase I', t1, '1', 'x_1', 'a_1', 'run', [
        'Row −W has one negative entry, −1 under x₁: x₁ enters. (The +1 under s₂ would raise W.)',
        'Ratios: 2 ÷ 1 = 2 for s₁ and 1 ÷ 1 = 1 for a₁. Row x₂ has 0: no limit.',
        'Smallest ratio 1: a₁ leaves. An artificial that leaves the basis never needs to return.'], 'Notes p. 10.', '10', site='TRUN:1'))
    out.append(result(S2, 'Phase I, second pivot: result', 'End of Phase I', o1, t2, '1', 'run', [
        'Row −W has no negative entry under a variable: Phase I is optimal, with W = 0.',
        'Read: x₁ = 1, x₂ = 3, s₁ = 1, a₁ = 0. The corner (1, 3) is feasible: 1 ≤ 2, 3 ≤ 3, 1 + 3 = 4. Here z = 45.'],
        'Notes p. 10.', '10', site='TRUN:2'))
    out.append(slide(S2, 'The Phase I walk', stage(two(
        nstep(1, L('Start: x₁ and x₂ nonbasic. The origin, W = 4. It is a corner of the relaxed rows, not of the true model.', 32), f=False, mt=0) +
        nstep(2, L('Pivot 1: x₁ and s₂ nonbasic. The point (0, 3), W = 1. Still infeasible.', 32), mt=18) +
        nstep(3, L('Pivot 2: s₂ and a₁ nonbasic. The corner (1, 3), W = 0. Feasible: Phase I ends.', 32), mt=18) +
        ann('Here W falls 4 → 1 → 0. Only the last point satisfies the equality.', 'margin-top:22px', True),
        figs.run_path(2, WL), f'1fr {figs.W}px', 36, 'center')), 'Notes p. 12.', '12'))
    out.append(slide(S2, 'From Phase I to Phase II', stage(
        nstep(1, L('Delete row −W. Its job is done.'), f=False, mt=0) +
        nstep(2, L('Delete every artificial column. A nonbasic artificial is 0; without its column it stays 0 for good.')) +
        nstep(3, L('Keep row z. It was updated at every pivot, so it is already in proper form for the basis s₁, x₂, x₁.')) +
        f'<div class="f" style="margin-top:22px">{gtable(p0, "2", size=30, model="run", label="First Phase II tableau").replace("<table class=\"tb\" ", "<table class=\"tb\" data-site=\"TRUN:3\" ", 1)}</div>' +
        nstep(4, L('Row z holds −5 under s₂: the corner (1, 3) is not optimal yet.'), mt=16),
        'justify-content:flex-start'), 'Notes pp. 9 and 11.', '9, 11'))
    out.append(choose(S2, 'Phase II pivot: choose', 'Phase II', p0, '2', 's_2', 's_1', 'run', [
        'Row z drives Phase II. Its only negative entry is −5, under s₂: s₂ enters.',
        'Ratios: 1 ÷ 1 = 1 for s₁ and 3 ÷ 1 = 3 for x₂. Row x₁ has −1: no limit.',
        'Smallest ratio 1: s₁ leaves. As s₂ grows, x₂ = 3 − s₂ falls and x₁ = 1 + s₂ rises: the plan slides down the capacity line.'],
        'Notes p. 11.', '11', site='TRUN:3', size=30))
    out.append(result(S2, 'Phase II pivot: the optimum', 'Phase II', po, p1, '2', 'run', [
        'Row z has no negative entry under a variable: optimal. x₁ = 2, x₂ = 2, s₂ = 1, s₁ = 0; z* = 50.',
        'Check: 2 ≤ 2, 2 ≤ 3, 2 + 2 = 4; z = 15(2) + 10(2) = 50.'], 'Notes p. 11. Same optimum as the drawing.', '11', site='TRUN:4', size=30))
    out.append(slide(S2, 'The whole walk', stage(two(
        card('Phase I', L('(0, 0) → (0, 3) → (1, 3).', 32) + L('W falls 4 → 1 → 0.', 32, 'margin-top:10px') + L('The first two points break the capacity row.', 32, 'margin-top:10px')) +
        card('Phase II', L('(1, 3) → (2, 2) along the feasible segment.', 32) + L('z rises 45 → 50.', 32, 'margin-top:10px'), 'red', True, 'margin-top:24px') +
        ann('Values of z at the first two points belong to infeasible points. They are not plans.', 'margin-top:20px', True),
        figs.run_path(3, ZL), f'1fr {figs.W}px', 36, 'center')), 'Notes p. 12.', '12'))
    out.append(slide(S2, 'An artificial left in the basis', stage(
        lead('Phase I can end with W = 0 while an artificial is still basic, at value 0. Look at its row.', style='font-size:34px') +
        two(card('A nonzero entry in a true column', L('Pivot on that entry. The artificial leaves; its value was 0, so no value changes.', 32) +
                 L('This degenerate pivot may use a negative entry: the RHS is 0.', 32, 'margin-top:10px')),
            card('Zeros in every true column', L('Without the artificial columns the row reads 0 = 0.', 32) +
                 L('It is a combination of the other rows: redundant. Delete it.', 32, 'margin-top:10px'), 'red'), gap=32) +
        ann('Then drop the artificial columns and start Phase II as usual.', 'margin-top:22px', True),
        'justify-content:flex-start'), 'Notes p. 9 says Phase II starts when the artificials reach 0. This slide covers a basic artificial at 0.', '9'))
    # extra: redundant equalities
    Rr = chain(RED, [('x_1', 's_1'), ('x_2', 'a_1')])
    (r0, _, _, ro0), (r1, _, _, ro1), (r2, *_ ) = Rr
    r3 = r2.drop_row('a_2'); r4 = r3.drop_art()
    def redtab(T, mode, **k):
        return gtable(T, mode, model='red', **k)
    pan = panel('EXTRA EXAMPLE', RED_LP,
                [('a', 'Set up the first Phase I tableau.', True), ('b', 'Run Phase I.', False), ('c', 'Start Phase II.', False)], side=True)
    sol = solv('SOLUTION (a)', [
        '<div style="display:grid;grid-template-columns:auto 1fr;gap:36px;align-items:start">'
        + nstep(1, lp(None, ['x_1+x_2+a_1=2', '2x_1+2x_2+a_2=4', 'x_1+s_1=1'], 28), 'two artificials, one slack', f=False, mt=0)
        + nstep(2, M('R_W\\leftarrow R_W-R_1-R_2', 34), 'clear the 1s under a₁ and a₂', f=False, mt=0) + '</div>',
        f'<div style="margin-top:14px">{redtab(r0, "1", e="x_1", l="s_1", ratios=True, size=23, label="First Phase I tableau of the redundant model")}</div>',
        nstep(3, L('x₁ and x₂ tie at −3; take x₁. Smallest ratio 1 ÷ 1 = 1: s₁ leaves.', 27), mt=10)])
    out.append(example(S2, 'Redundant equalities (1/4)', 'Extra example', pan, sol, 'Extra example, added. The two equalities describe the same line.'))
    pan = panel('EXTRA EXAMPLE', RED_LP,
                [('a', 'Set up the first Phase I tableau.', False), ('b', 'Run Phase I.', True), ('c', 'Start Phase II.', False)],
                side=True, fig=f'<div style="margin-top:12px">{figs.red_path(1, ["W = 6", "W = 3"], w=540, h=260)}</div>')
    sol = solv('SOLUTION (b) · pivot 1', [
        nstep(4, opslead(ro0, '1', 25), f=False, mt=0),
        f'<div style="margin-top:12px">{redtab(r1, "1", e="x_2", l="a_1", ratios=True, size=25, label="Phase I tableau after pivot 1")}</div>',
        nstep(5, L('Read: x₁ = 1, a₁ = 1, a₂ = 2. The point (1, 0), W = 3.', 29), mt=12),
        nstep(6, L('x₂ enters (−3). Ratios 1 ÷ 1 = 1 and 2 ÷ 2 = 1 tie; take the smaller index: a₁ leaves.', 29), mt=12)])
    out.append(example(S2, 'Redundant equalities (2/4)', 'Extra example', pan, sol, 'Extra example, added.'))
    pan = panel('EXTRA EXAMPLE', RED_LP,
                [('a', 'Set up the first Phase I tableau.', False), ('b', 'Run Phase I.', True), ('c', 'Start Phase II.', False)],
                side=True, fig=f'<div style="margin-top:12px">{figs.red_path(2, ["W = 6", "W = 3", "W = 0"], w=540, h=260)}</div>')
    sol = solv('SOLUTION (b) · pivot 2', [
        nstep(7, opslead(ro1, '1', 25), f=False, mt=0),
        f'<div style="margin-top:12px">{redtab(r2, "1", size=25, label="Phase I tableau after pivot 2")}</div>',
        nstep(8, L('Row −W has no negative entry under a variable and W = 0: Phase I ends at (1, 1).', 29), mt=12),
        nstep(9, L('But a₂ is still basic, at value 0.', 29), mt=12)])
    out.append(example(S2, 'Redundant equalities (3/4)', 'Extra example', pan, sol, 'Extra example, added.'))
    pan = panel('EXTRA EXAMPLE', RED_LP,
                [('a', 'Set up the first Phase I tableau.', False), ('b', 'Run Phase I.', False), ('c', 'Start Phase II.', True)], side=True)
    sol = solv('SOLUTION (c)', [
        nstep(10, L('W = 0, but a₂ is still basic at 0. Its row holds 0 under x₁, x₂, s₁: it is redundant (the second equality is twice the first).', 28), f=False, mt=0),
        nstep(11, L('Delete that row, the row −W and the artificial columns:', 28), mt=10),
        f'<div style="margin-top:8px">{redtab(r4, "2", size=26, label="First Phase II tableau after the redundant row is deleted").replace("<table class=\"tb\" ", "<table class=\"tb\" data-drop=\"2\" ", 1)}</div>',
        nstep(12, L('Row z has no negative entry under a variable: optimal at once. x* = (1, 1), z* = 3.', 28), mt=10),
        nstep(13, L('Check: 1 + 1 = 2, 2 + 2 = 4, 1 ≤ 1; z = 2 + 1 = 3.', 28), mt=10)])
    out.append(example(S2, 'Redundant equalities (4/4)', 'Extra example', pan, sol, 'Extra example, added. Checked by a solver: (1, 1), z* = 3.'))
    # extra: the minimization (site TMIN)
    Rm = chain(MIN, [('x_2', 'a_2'), ('x_1', 'a_1')])
    (m0, _, _, mo0), (m1, _, _, mo1), (m2, *_ ) = Rm
    q0 = m2.drop_art(); q1, qo = q0.pivot('s_2', 'x_1')
    rawm = GT.start(*MIN, proper=False)
    MG = 'Minimize z = 3x₁ + 2x₂ subject to x₁ + x₂ ≥ 4, x₁ + 3x₂ ≥ 6, x ≥ 0.'
    out.append(slide(S2, 'A minimization (1/5)', stage(two(
        nstep(1, M('\\max\\ (-z)=-3x_1-2x_2', 38), 'minimization as maximization', f=False, mt=0) +
        nstep(2, M('\\begin{aligned}x_1+x_2-s_1+a_1&=4\\\\x_1+3x_2-s_2+a_2&=6\\end{aligned}', 38), 'each ≥ row: surplus and artificial', mt=10) +
        nstep(3, M('R_W\\leftarrow R_W-R_1-R_2', 38), 'clear the 1s under a₁ and a₂', mt=10) +
        f'<div class="f" style="margin-top:18px">{gtable(m0, "1", size=26, model="min", zl="-z", label="Phase I tableau in proper form").replace("<table class=\"tb\" ", "<table class=\"tb\" data-site=\"TMIN:0\" ", 1)}</div>',
        lp('z = 3x_1 + 2x_2', ['x_1 + x_2 \\ge 4', 'x_1 + 3x_2 \\ge 6', 'x \\ge 0'], 28, 'min', 'margin-bottom:16px') + figs.min_path(0, ["W = 10"], w=figs.SW, h=figs.SH - 40), f'1fr {figs.SW}px', 30, 'start'), 'justify-content:flex-start'),
        'Extra example, added. The minimization of Chapter 2, now by two phases. ' + MG, 'Ch. 2'))
    out.append(choose(S2, 'A minimization (2/5)', 'Extra example · Phase I pivot 1', m0, '1', 'x_2', 'a_2', 'min', [
        'Row −W: −2 under x₁, −4 under x₂. The most negative is −4: x₂ enters.',
        'Ratios 4 ÷ 1 = 4 for a₁ and 6 ÷ 3 = 2 for a₂: a₂ leaves on the pivot 3.'], 'Extra example, added.', 'Ch. 2', size=25, site='TMIN:0', zl='-z',
        fig=figs.min_path(1, ['W = 10', 'W = 2'], w=figs.SW, h=figs.SH)))
    out.append(pair(S2, 'A minimization (3/5)', 'Extra example · Phase I pivot 2', m1, '1', 'x_1', 'a_1', mo1, m2, 'min',
        'After pivot 1 (R₂′ = R₂/3, then clear x₂): row −W has −2/3 under x₁ and −1/3 under s₂. The most negative, −2/3, makes x₁ enter. Ratios 2 ÷ (2/3) = 3 and 2 ÷ (1/3) = 6: a₁ leaves.',
        'Row −W ≥ 0 and W = 0: Phase I ends at (3, 1), where z = 11.', 'Extra example, added.',
        'Ch. 2', size=24, zl='-z', site='TMIN:1', site2='TMIN:2'))
    out.append(pair(S2, 'A minimization (4/5)', 'Extra example · Phase II', q0, '2', 's_2', 'x_1', qo, q1, 'min',
        'Drop row −W and a₁, a₂. Row −z holds −1/2 under s₂: s₂ enters. Ratio 3 ÷ (1/2) = 6 for x₁; row x₂ has −1/2: no limit. x₁ leaves.',
        'Row −z has no negative entry under a variable: optimal. −z* = −8, so z* = 8 at (0, 4).', 'Extra example, added.', 'Ch. 2', size=26, zl='-z', site='TMIN:3', site2='TMIN:4'))
    out.append(slide(S2, 'A minimization (5/5)', stage(two(
        nstep(1, L('Phase I: (0, 0) → (0, 2) → (3, 1). W falls 10 → 2 → 0.', 32), f=False, mt=0) +
        nstep(2, L('Phase II: (3, 1) → (0, 4). The cost falls 11 → 8.', 32), mt=16) +
        nstep(3, M('x^{*}=(0,4),\\quad z^{*}=3(0)+2(4)=8', 40), 'basic x₂ = 4, nonbasic x₁ = 0', mt=16) +
        nstep(4, L('Check: 0 + 4 = 4 ≥ 4; 0 + 12 = 12 ≥ 6, with surplus s₂ = 6.', 32), mt=16) +
        ann('Same optimum as the drawing in Chapter 2.', 'margin-top:20px', True),
        figs.min_path(3, ['W = 10', 'W = 2', 'z = 11', 'z* = 8']), f'1fr {figs.W}px', 36, 'center')), 'Extra example, added. Checked by a solver: (0, 4), z* = 8.', 'Ch. 2'))
    out.append(summary(S2, [
        ('Phase I', M('\\min W=\\textstyle\\sum a_i', 42)),
        ('Proper form', L('Subtract each row holding an artificial from row −W.', 32)),
        ('End of Phase I', L('W = 0: feasible corner. Pivot out any artificial basic at 0 (delete its row if redundant), then drop row −W and the artificial columns.', 30)),
        ('Phase II', L('Continue with row z by the rules of Chapter 3.', 32))], 'Summary of Section 2.', '5–12'))
    return out

def sec3():
    out = [opener(3, S3, p='13')]
    out.append(slide(S3, 'A positive minimum of W', stage(two(
        lead('Phase I also answers a second question: does any feasible point exist?', style='font-size:34px') +
        nstep(1, L('Suppose some x satisfies every true row and x ≥ 0.'), mt=16) +
        nstep(2, L('Give it slacks and surpluses from its rows, and set every artificial to 0. This is a feasible point of the Phase I rows.'), 'each row then holds as an equation') +
        nstep(3, M('W=0\\ \\text{there, and}\\ W\\ge 0\\ \\text{everywhere}\\ \\Rightarrow\\ \\min W=0', 34)) +
        nstep(4, M('\\min W>0\\ \\Rightarrow\\ \\text{no feasible point}', 44), 'the contrapositive of steps 1–3') +
        ann('Only the optimal W decides. A positive W in the middle of Phase I says nothing yet.', 'margin-top:18px', True),
        illus('infeasible', 'Trucks and data packets queue at a narrow link between two groups of buildings and towers; a red barrier marks the overloaded link', 560),
        '1fr 560px', 40, 'center'), 'justify-content:flex-start'), 'Notes p. 13.', '13'))
    Ri = chain(INF, [('x_1', 's_1'), ('x_2', 's_2')])
    (i0, _, _, io0), (i1, _, _, io1), (i2, *_ ) = Ri
    out.append(slide(S3, 'An infeasible program (1/4)', stage(two(
        L('The running link with a new demand: at least 6 units in total.', 32) +
        nstep(1, M('x_1+x_2-s_3+a_1=6,\\quad R_W\\leftarrow R_W-R_3', 34), 'surplus and artificial; clear a₁ in row −W', mt=12) +
        f'<div class="f" style="margin-top:12px">{gtable(i0, "1", "x_1", "s_1", True, 23, "inf", "First Phase I tableau of the infeasible variant").replace("<table class=\"tb\" ", "<table class=\"tb\" data-site=\"TINF:0\" ", 1)}</div>' +
        nstep(2, L('x₁ and x₂ tie at −1; take x₁. Ratios 2 and 6: s₁ leaves.', 29), mt=10),
        lp('z = 15x_1 + 10x_2', ['x_1 \\le 2', 'x_2 \\le 3', 'x_1 + x_2 \\ge 6', 'x_1,\\ x_2 \\ge 0'], 28, style='margin-bottom:16px') + figs.inf_path(0, ["W = 6"], w=figs.SW, h=figs.SH - 70), f'1fr {figs.SW}px', 30), 'justify-content:flex-start'),
        'Notes p. 13. With x₁ ≤ 2 and x₂ ≤ 3 the sum is at most 5.', '13'))
    out.append(result(S3, 'An infeasible program (2/4)', 'Phase I pivot 1', io0, i1, '1', 'inf', [
        'Read: x₁ = 2, s₂ = 3, a₁ = 4. The point (2, 0), W = 4.',
        'Row −W: only −1 under x₂ is negative, so x₂ enters next.'], 'Notes p. 13.', '13', size=27, site='TINF:1',
        fig=figs.inf_path(1, ['W = 6', 'W = 4'], w=figs.SW, h=figs.SH)))
    out.append(pair(S3, 'An infeasible program (3/4)', 'Phase I pivot 2', i1, '1', 'x_2', 's_2', io1, i2, 'inf',
        'x₂ enters (−1). Ratios 3 ÷ 1 = 3 for s₂ and 4 ÷ 1 = 4 for a₁; row x₁ has 0: no limit. s₂ leaves.',
        '', 'Notes p. 13.', '13', size=22, site='TINF:1', site2='TINF:2'))
    out.append(slide(S3, 'An infeasible program (4/4)', stage(two(
        nstep(1, L('Row −W has no negative entry under a variable: Phase I is optimal.', 32), f=False, mt=0) +
        nstep(2, M('-W^{*}=-1\\ \\Rightarrow\\ W^{*}=1>0', 42), 'the RHS of row −W', mt=14) +
        nstep(3, L('So no point meets all three rows. Stop: Phase II never starts.', 32), mt=14) +
        nstep(4, L('Read: x = (2, 3) with a₁ = 1. The best the box can do is 2 + 3 = 5, one unit short of 6.', 32), mt=14),
        figs.inf_path(2, ['W = 6', 'W = 4', 'W = 1']), f'1fr {figs.W}px', 36, 'center')), 'Notes p. 13. Checked by a solver: infeasible.', '13'))
    out.append(slide(S3, 'Where infeasibility comes from', stage(
        card('Rows that contradict each other', L('These three rows cannot all hold:', 32) + lp(None, ['x_1 \\le 2', 'x_2 \\le 3', 'x_1 + x_2 \\ge 6'], 30, style='margin:4px 0 0')) +
        card('A sign or direction mistake', L('A limit typed as ≥ instead of ≤, or a row multiplied by −1 without the flip.', 32), 'red', True, 'margin-top:16px') +
        card('A relation modeled wrongly', L('Wrong units, a demand larger than the capacity, an equality where a limit was meant.', 32), 'gold', True, 'margin-top:22px') +
        ann('An infeasible result is often a modeling error. Check the data and the signs first.', 'margin-top:22px', True),
        'justify-content:flex-start'), 'Notes p. 13.', '13'))
    out.append(slide(S3, 'Irreducible infeasible subset', stage(
        tbox('Irreducible infeasible subset (IIS)', '<p>A set of constraints that cannot hold together, while every proper subset of it can.</p>') +
        nstep(1, L('{x₁ ≤ 2, x₂ ≤ 3}: the origin satisfies both.'), 'test every pair of the infeasible variant', mt=22) +
        nstep(2, L('{x₁ ≤ 2, x₁ + x₂ ≥ 6}: the point (2, 4) satisfies both.')) +
        nstep(3, L('{x₂ ≤ 3, x₁ + x₂ ≥ 6}: the point (3, 3) satisfies both.')) +
        nstep(4, L('All three together fail, so the IIS is all three rows.')) +
        ann('Many solvers compute an IIS on request, so the modeler knows which rows to look at. It is minimal, not always the smallest.', 'margin-top:18px', True),
        'justify-content:flex-start'), 'Notes pp. 13 and 22. An IIS is minimal for inclusion; it need not be the smallest conflicting set.', '13, 22'))
    pan = panel('EXTRA EXAMPLE', (lp(None, ['x_1 \\le 2', 'x_1 \\ge 3', 'x_2 \\le 5', 'x_1,\\ x_2 \\ge 0'])),
                [('a', 'Is it feasible?', True), ('b', 'Find an IIS.', True), ('c', 'What does Phase I report?', True)])
    sol = solv('SOLUTION', [
        nstep(1, L('x₁ ≤ 2 and x₁ ≥ 3 cannot both hold: infeasible.', 32), f=False, mt=0),
        nstep(2, L('{x₁ ≤ 2, x₁ ≥ 3} is infeasible; each row alone is feasible. So it is an IIS.', 32), mt=18),
        nstep(3, L('x₂ ≤ 5 is not part of it: dropping it changes nothing.', 32), mt=18),
        nstep(4, M('x_1-s_2+a_1=3,\\ x_1\\le2\\ \\Rightarrow\\ a_1\\ge 1', 36), 'the artificial must cover the gap', mt=18),
        nstep(5, L('At x₁ = 2, x₂ = 0, s₂ = 0 the bound is met: a₁ = 1, so W* = 1 > 0.', 32), mt=18)])
    out.append(example(S3, 'Finding an IIS', 'Extra example', pan, sol, 'Extra example, added. Phase I: min a₁ with x₁ ≤ 2 gives a₁ = 3 − x₁ + s₂ ≥ 1.'))
    out.append(summary(S3, [
        ('Test', M('\\min W>0\\Rightarrow\\text{infeasible}', 40)),
        ('Reason', L('Any feasible point would give W = 0.', 32)),
        ('Causes', L('Conflicting rows, sign mistakes, wrong relations.', 32)),
        ('IIS', L('A conflicting set whose proper subsets are all feasible.', 32))], 'Summary of Section 3.', '13'))
    return out
