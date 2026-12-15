"""Ch. 4 slides: Section 2 (the two-phase method) and Section 3 (detecting infeasibility)."""
from common import *

WL = ['W = 4', 'W = 1', 'W = 0']
ZL = ['z = 0', 'z = 30', 'z = 45', 'z* = 50']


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
    out.append(summary(S2, [
        ('Phase I', M('\\min W=\\textstyle\\sum a_i', 42)),
        ('Proper form', L('Subtract each row holding an artificial from row −W.', 32)),
        ('End of Phase I', L('W = 0: feasible corner. Drop row −W and the artificial columns.', 32)),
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
    out.append(slide(S3, 'Where infeasibility comes from', stage(
        card('Rows that contradict each other', L('These three rows cannot all hold:', 32) + lp(None, ['x_1 \\le 2', 'x_2 \\le 3', 'x_1 + x_2 \\ge 6'], 30, style='margin:4px 0 0')) +
        card('A sign or direction mistake', L('A limit typed as ≥ instead of ≤, or a row multiplied by −1 without the flip.', 32), 'red', True, 'margin-top:16px') +
        card('A relation modeled wrongly', L('Wrong units, a demand larger than the capacity, an equality where a limit was meant.', 32), 'gold', True, 'margin-top:22px') +
        ann('An infeasible result is often a modeling error. Check the data and the signs first.', 'margin-top:22px', True),
        'justify-content:flex-start'), 'Notes p. 13.', '13'))
    out.append(slide(S3, 'Irreducible infeasible subset', stage(
        tbox('Irreducible infeasible subset (IIS)', '<p>A set of constraints that cannot hold together, while every proper subset of it can.</p>') +
        nstep(1, L('{x₁ ≤ 2, x₂ ≤ 3}: the origin satisfies both.'), 'test every pair of the three rows of the previous slide', mt=22) +
        nstep(2, L('{x₁ ≤ 2, x₁ + x₂ ≥ 6}: the point (2, 4) satisfies both.')) +
        nstep(3, L('{x₂ ≤ 3, x₁ + x₂ ≥ 6}: the point (3, 3) satisfies both.')) +
        nstep(4, L('All three together fail, so the IIS is all three rows.')) +
        ann('Many solvers compute an IIS on request, so the modeler knows which rows to look at. It is minimal, not always the smallest.', 'margin-top:18px', True),
        'justify-content:flex-start'), 'Notes pp. 13 and 22. An IIS is minimal for inclusion; it need not be the smallest conflicting set.', '13, 22'))
    out.append(summary(S3, [
        ('Test', M('\\min W>0\\Rightarrow\\text{infeasible}', 40)),
        ('Reason', L('Any feasible point would give W = 0.', 32)),
        ('Causes', L('Conflicting rows, sign mistakes, wrong relations.', 32)),
        ('IIS', L('A conflicting set whose proper subsets are all feasible.', 32))], 'Summary of Section 3.', '13'))
    return out
