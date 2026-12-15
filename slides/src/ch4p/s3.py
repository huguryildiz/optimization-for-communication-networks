"""Ch. 4 slides: Section 4 (Big-M), Section 5 (a combined example), Section 6 (solvers in practice), chapter summary."""
from common import *

def site(tb, tag): return tb.replace('<table class="tb" ', f'<table class="tb" data-site="{tag}" ', 1)

def sec4():
    out = [opener(4, S4, p='14')]
    R = chain(RUN, [('x_1', 's_1'), ('x_2', 'a_1')])
    (b0, _, _, bo0), (b1, _, _, bo1), (b2, *_ ) = R
    out.append(slide(S4, 'The penalized objective', stage(
        lead('Big-M solves one problem instead of two. Each artificial gets a huge cost in the true objective.', style='font-size:34px') +
        nstep(1, M('\\max\\ z=15x_1+10x_2-Ma_1', 46), 'the running model, rows as in Section 2', mt=18) +
        nstep(2, L('A symbolic M ranks before every number: feasibility comes first, the objective second.')) +
        nstep(3, L('Any plan with a₁ > 0 loses M per unit of a₁. No gain in 15x₁ + 10x₂ can make up for that, so the method drives a₁ to 0.')) +
        nstep(4, L('For a minimization the penalty is added: min z = … + Ma₁ + Ma₂.')) +
        ann('M is kept as a symbol. It is never replaced by a number in a hand calculation.', 'margin-top:18px', True),
        'justify-content:flex-start'), 'Notes p. 14.', '14'))
    out.append(slide(S4, 'M as a symbol', stage(two(
        tbox('Comparing entries', '<p>Write each entry of row 0 as aM + b. Compare the M parts a first. Only when they are equal do the constants b decide.</p>') +
        nstep(1, M('-2M-4\\ <\\ -M-5', 44), 'M parts: −2 < −1. The constants do not matter.', mt=24) +
        nstep(2, M('-M-15\\ <\\ -M-10', 44), 'M parts tie at −1; constants: −15 < −10') +
        nstep(3, M('M-15\\ >\\ 0', 44), 'M part 1 > 0: positive; a numeric M needs M > 15'),
        card('Why this works', L('Take M large enough. Then aM + b has the sign of a when a ≠ 0, and the sign of b when a = 0.', 32) +
             L('Comparing pairs (a, b) in this order gives the answer every large M gives.', 32, 'margin-top:12px'), 'gold'))),
        'Notes p. 14.', '14'))
    raw = GT.start(*RUN, proper=False)
    out.append(slide(S4, 'Row 0 of the Big-M tableau', stage(
        two(nstep(1, M('z-15x_1-10x_2+Ma_1=0', 40), 'the objective as an equation: row 0', f=False, mt=0) +
        f'<div style="margin-top:12px">{gtable(raw, "M", size=25, model="run", label="Big-M tableau as written").replace("<table class=\"tb\" ", "<table class=\"tb\" data-raw=\"1\" ", 1)}</div>',
        nstep(2, M('R_0\\leftarrow R_0-M\\,R_3', 40), 'a₁ is basic: clear the M under it', f=False, mt=0) +
        f'<div style="margin-top:12px">{site(gtable(b0, "M", size=25, model="run", label="Big-M tableau in proper form"), "TRUNM:0")}</div>', gap=36) +
        nstep(3, L('RHS −4M: at the origin z = 0 − 4M, the penalty of a₁ = 4.', 31), mt=12),
        'justify-content:flex-start'), 'Notes p. 14. The M parts of row 0 are row −W of Phase I.', '14'))
    out.append(choose(S4, 'Big-M, first pivot: choose', 'Big-M pivot 1', b0, 'M', 'x_1', 's_1', 'run', [
        'Row 0: −M − 15 under x₁ and −M − 10 under x₂. The M parts tie, so the constants decide: −15 < −10. x₁ enters.',
        'Ratios: 2 ÷ 1 = 2 for s₁, 4 ÷ 1 = 4 for a₁. Row s₂ has 0: no limit. s₁ leaves.',
        'Two-phase took x₂ on the same tie. Big-M breaks it by the true objective coefficients.'], 'Notes p. 14.', '14', site='TRUNM:0', size=30,
        fig=figs.bigm_path(0, w=figs.SW, h=figs.SH)))
    out.append(result(S4, 'Big-M, first pivot: result', 'Big-M pivot 1', bo0, b1, 'M', 'run', [
        'Read: x₁ = 2, s₂ = 3, a₁ = 2. The point (2, 0).',
        'RHS −2M + 30: z = 15(2) + 10(0) − M(2) = 30 − 2M.'], 'Notes p. 14.', '14', site='TRUNM:1', size=28,
        note='add (M + 15) times the pivot row to row 0; subtract R₁′ from row 3', fig=figs.bigm_path(1, w=figs.SW, h=figs.SH)))
    out.append(choose(S4, 'Big-M, second pivot: choose', 'Big-M pivot 2', b1, 'M', 'x_2', 'a_1', 'run', [
        'Row 0: −M − 10 under x₂ is the only negative entry (M + 15 under s₁ is positive). x₂ enters.',
        'Ratios: 3 ÷ 1 = 3 for s₂, 2 ÷ 1 = 2 for a₁. Row x₁ has 0: no limit. a₁ leaves.'], 'Notes p. 14.', '14', site='TRUNM:1', size=30))
    out.append(result(S4, 'Big-M, second pivot: the optimum', 'Big-M pivot 2', bo1, b2, 'M', 'run', [
        'No entry of row 0 under a variable is negative: optimal. x* = (2, 2), s₂ = 1, z* = 50. a₁ = 0, so the RHS has no M part.',
        'The a₁ column holds M + 10 > 0: a₁ would only lower z. Two pivots, one fewer than two-phase.'], 'Notes p. 14. Same optimum as two-phase.', '14',
        site='TRUNM:2', size=28, fig=figs.bigm_path(2, w=figs.SW, h=figs.SH)))
    out.append(slide(S4, 'Why Big-M and two-phase agree', stage(
        nstep(1, M('\\text{row }0=M\\cdot(\\text{row }-W)+(\\text{row }z)', 42), 'both start this way, and every pivot is linear in the rows', f=False, mt=0) +
        nstep(2, L('Comparing M parts first means: while some M part is negative, the M parts choose the entering column, and the constants only break ties. That is Phase I.')) +
        nstep(3, L('When the M parts are all ≥ 0: if W > 0 the program is infeasible; if W = 0 the constants decide among columns with M part 0. That is Phase II.')) +
        nstep(4, M('\\text{RHS of row }0=-MW+z', 42), 'once W = 0, the value is the true z') +
        nstep(5, L('So when the program has an optimum, both reach the same optimal value. Ties may be broken differently, so the paths can differ.')) +
        ann('A numeric M behaves the same only if it is large enough for the data. A symbolic M is always large enough.', 'margin-top:16px', True),
        'justify-content:flex-start'), 'Notes p. 14.', '14'))
    Ri = chain(INF, [('x_1', 's_1'), ('x_2', 's_2')])
    i2 = Ri[2][0]
    out.append(slide(S4, 'Big-M and infeasibility', stage(two(
        lead('The infeasible variant of Section 3, by Big-M: max z = 15x₁ + 10x₂ − Ma₁. The pivots are those of Phase I.', style='font-size:31px') +
        f'<div class="f" style="margin-top:14px">{site(gtable(i2, "M", size=26, model="inf", label="Final Big-M tableau of the infeasible variant"), "TINFM:2")}</div>' +
        nstep(1, L('No entry of row 0 under a variable is negative: the tableau is optimal.', 31), mt=14) +
        nstep(2, L('Yet a₁ = 1 is basic, and the value is 60 − M.', 31), mt=10) +
        nstep(3, L('An optimal Big-M tableau with an artificial > 0 means: infeasible.', 31), mt=10),
        figs.inf_path(2, ['z = −6M', 'z = 30 − 4M', 'z = 60 − M'], w=figs.SW, h=figs.SH, gap=False), f'1fr {figs.SW}px', 32), 'justify-content:flex-start'),
        'Notes p. 14. The M part of the RHS is −W = −1.', '14'))
    out.append(slide(S4, 'Two-phase or Big-M', stage(two(
        card('Two-phase', L('Two problems: feasibility first, then the objective.', 32) + L('Every number has its true size.', 32, 'margin-top:10px') +
             L('An infeasible model is reported at the end of Phase I.', 32, 'margin-top:10px')),
        card('Big-M', L('One problem with a penalty.', 32) + L('By hand: M as a symbol. In floating point: a number that must be large enough.', 32, 'margin-top:10px') +
             L('A huge M next to small data loses digits to round-off.', 32, 'margin-top:10px'), 'red')) +
        ann('Solvers use the two-phase idea, or start from a crash basis (a quick starting basis, Section 6), rather than a numeric M.', 'margin-top:26px', True),
        'justify-content:flex-start'), 'Notes pp. 14 and 18.', '14, 18'))
    out.append(summary(S4, [
        ('Penalty', M('\\max z=c^{\\mathsf T}x-M\\textstyle\\sum a_i', 38)),
        ('Comparing', L('aM + b: the M parts first, then the constants.', 32)),
        ('Same answer', L('M parts are row −W, constants are row z.', 32)),
        ('Infeasible', L('Optimal tableau with an artificial > 0.', 32))], 'Summary of Section 4.', '14'))
    return out

BIGM_LP = given('Solve by Big-M:', lp('z = 15x_1 + 10x_2', ['x_1 \\le 2', 'x_2 = 3', 'x_1 + x_2 \\ge 4'], 26, 'min')
                + '<p class="gx">The objective is max (−z) = −15x₁ − 10x₂ − Ma₁ − Ma₂.</p>')

def sec5():
    out = [opener(5, S5, p='17')]
    R = chain(CONV, [('x_2', 'a_1'), ('x_1', 'a_2')])
    (c0, _, _, co0), (c1, _, _, co1), (c2, *_ ) = R
    d0 = c2.drop_art()
    rawc = GT.start(*CONV, proper=False)
    out.append(slide(S5, 'One model, three departures', stage(two(
        M('\\begin{aligned}\\min\\ z&=15x_1+10x_2\\\\x_1&\\le 2\\\\x_2&=3\\\\x_1+x_2&\\ge 4\\\\x_1,x_2&\\ge 0\\end{aligned}', 44) +
        nstep(1, L('A minimization: maximize −z.', 32), mt=18) + nstep(2, L('An equality: x₂ = 3.', 32), mt=10) + nstep(3, L('A ≥ row: x₁ + x₂ ≥ 4.', 32), mt=10) +
        ann('The feasible set is the segment of x₂ = 3 from x₁ = 1 to x₁ = 2. The origin breaks two rows.', 'margin-top:16px', True),
        figs.conv_path(0, ['(0, 0)']), f'1fr {figs.W}px', 36, 'center')), 'Notes p. 17. A link with data fixed at 3 units, video at most 2, and at least 4 units in total; the cost is minimized.', '17'))
    out.append(slide(S5, 'Equation form and the Phase I rows', stage(
        '<div style="display:grid;grid-template-columns:auto 1fr;gap:48px;align-items:start">'
        + nstep(1, M('\\max\\ (-z)=-15x_1-10x_2', 36), 'row −z', f=False, mt=0)
        + nstep(2, lp(None, ['x_1+s_1=2', 'x_2+a_1=3', 'x_1+x_2-s_2+a_2=4'], 30), 'slack; artificial; surplus and artificial', f=False, mt=0) + '</div>' +
        nstep(3, M('\\min\\ W=a_1+a_2,\\quad R_W\\leftarrow R_W-R_2-R_3', 40), 'clear the 1s under a₁ and a₂', mt=10) +
        f'<div class="f" style="margin-top:18px">{gtable(c0, "1", size=27, model="conv", zl="-z", label="Phase I tableau in proper form")}</div>' +
        nstep(4, L('At the origin W = 3 + 4 = 7.', 31), mt=10),
        'justify-content:flex-start'), 'Notes p. 17 gives this form; the slides finish the solution.', '17'))
    out.append(choose(S5, 'Phase I, first pivot', 'Choose', c0, '1', 'x_2', 'a_1', 'conv', [
        'Row −W: −1 under x₁, −2 under x₂. The most negative is −2: x₂ enters.',
        'Ratios: 3 ÷ 1 = 3 for a₁, 4 ÷ 1 = 4 for a₂. Row s₁ has 0: no limit. a₁ leaves.'], 'Notes p. 17, solved here.', '17', size=26, zl='-z',
        fig=figs.conv_path(0, ['W = 7'], w=figs.SW, h=figs.SH)))
    out.append(result(S5, 'Phase I, first pivot: result', 'Result', co0, c1, '1', 'conv', [
        'Read: x₂ = 3, s₁ = 2, a₂ = 1. The point (0, 3), W = 1.'], 'Notes p. 17, solved here.', '17', size=26, zl='-z',
        fig=figs.conv_path(1, ['W = 7', 'W = 1'], w=figs.SW, h=figs.SH)))
    out.append(choose(S5, 'Phase I, second pivot', 'Choose', c1, '1', 'x_1', 'a_2', 'conv', [
        'Row −W: only −1 under x₁ is negative. x₁ enters.',
        'Ratios: 2 ÷ 1 = 2 for s₁, 1 ÷ 1 = 1 for a₂. Row x₂ has 0: no limit. a₂ leaves.'], 'Notes p. 17, solved here.', '17', size=26, zl='-z'))
    out.append(result(S5, 'Phase I, second pivot: result', 'End of Phase I', co1, c2, '1', 'conv', [
        'Row −W ≥ 0 and W = 0: Phase I ends. No artificial is basic.',
        'Read: x₁ = 1, x₂ = 3, s₁ = 1, s₂ = 0. The corner (1, 3).'], 'Notes p. 17, solved here.', '17', size=26, zl='-z',
        fig=figs.conv_path(2, ['W = 7', 'W = 1', 'W = 0'], w=figs.SW, h=figs.SH)))
    out.append(slide(S5, 'Phase II: optimal at once', stage(two(
        f'{gtable(d0, "2", size=30, model="conv", zl="-z", label="First Phase II tableau of the combined example")}' +
        nstep(1, L('Row −z has no negative entry under a variable. The first feasible corner is already optimal: Phase II makes no pivot.', 31), mt=18) +
        nstep(2, M('-z^{*}=-45\\ \\Rightarrow\\ z^{*}=45,\\quad x^{*}=(1,3)', 40), 'minus the RHS of row −z', mt=12) +
        nstep(3, L('Check: 1 ≤ 2; 3 = 3; 1 + 3 = 4 ≥ 4; z = 15(1) + 10(3) = 45.', 31), mt=12) +
        nstep(4, L('Why: along the segment cost grows with x₁, so the left end (1, 3) is cheapest.', 31), mt=12),
        figs.conv_path(2, ['W = 7', 'W = 1', 'z* = 45'], w=figs.SW, h=figs.SH, opt=(1, 3)), f'1fr {figs.SW}px', 32), 'justify-content:flex-start'),
        'Notes p. 17, solved here. Checked by a solver: (1, 3), z* = 45.', '17'))
    # extra: the same rows, maximized
    Rx = chain(CONVMAX, [('x_2', 'a_1'), ('x_1', 'a_2')])
    e2 = Rx[2][0]; f0 = e2.drop_art(); f1, fo = f0.pivot('s_2', 's_1')
    pan = panel('EXTRA EXAMPLE', 'Keep the three rows, but maximize z = 15x₁ + 10x₂.',
                [('a', 'Which tableau ends Phase I?', True), ('b', 'Finish Phase II.', True)])
    sol = solv('SOLUTION', [
        nstep(1, L('Phase I ignores z: it ends at the same corner (1, 3). Row z only changes sign.', 27), f=False, mt=0),
        f'<div style="margin-top:8px">{gtable(f0, "2", "s_2", "s_1", True, 21, "convmax", "First Phase II tableau of the maximization")}</div>',
        nstep(2, L('s₂ enters (−15); only row s₁ limits it (1 ÷ 1 = 1): s₁ leaves. ', 27) + opslead(fo, '2', 26), mt=8),
        f'<div style="margin-top:8px">{gtable(f1, "2", size=21, model="convmax", label="Optimal tableau of the maximization")}</div>',
        nstep(3, L('Optimal: x* = (2, 3), z* = 60, the right end of the segment.', 27), mt=8)])
    out.append(example(S5, 'The same rows, maximized', 'Extra example', pan, sol, 'Extra example, added. Checked by a solver: (2, 3), z* = 60.'))
    # extra: Big-M on the same model
    Rb = chain(CONV, [('x_2', 'a_1'), ('x_1', 'a_2')])
    (g0, _, _, go0), (g1, _, _, go1), (g2, *_ ) = Rb
    pan = panel('EXTRA EXAMPLE', BIGM_LP,
                [('a', 'Set up row 0.', True), ('b', 'Make the two pivots.', True), ('c', 'Read the optimum.', False)])
    sol = solv('SOLUTION (a, b)', [
        nstep(1, M('R_0\\leftarrow R_0-M R_2-M R_3', 32), 'clear the M under a₁ and a₂', f=False, mt=0),
        f'<div style="margin-top:6px">{gtable(g0, "M", "x_2", "a_1", True, 21, "conv", "First Big-M tableau of the combined example", zl="-z")}</div>',
        nstep(2, L('−2M + 10 is the most negative (M part −2): x₂ enters; ratios 3 and 4: a₁ leaves.', 25), mt=6),
        f'<div style="margin-top:6px">{gtable(g1, "M", "x_1", "a_2", True, 21, "conv", "Big-M tableau after pivot 1", zl="-z")}</div>',
        nstep(3, L('−M + 15 enters (x₁); ratios 2 and 1: a₂ leaves.', 25), mt=6)])
    out.append(example(S5, 'The same model by Big-M (1/2)', 'Extra example', pan, sol, 'Extra example, added. Pivot 1 adds (2M − 10) times row 2 to row 0 and subtracts row 2 from row 3.'))
    pan = panel('EXTRA EXAMPLE', BIGM_LP,
                [('a', 'Set up row 0.', False), ('b', 'Make the two pivots.', False), ('c', 'Read the optimum.', True)])
    sol = solv('SOLUTION (c)', [
        nstep(4, opslead(go1, 'M', 27), f=False, mt=0),
        f'<div style="margin-top:8px">{gtable(g2, "M", size=24, model="conv", label="Optimal Big-M tableau of the combined example", zl="-z")}</div>',
        nstep(5, L('Entries M + 5 and M − 15 are positive (M part 1): optimal. x* = (1, 3), z* = 45, as by two phases.', 27), mt=10),
        nstep(6, L('With a number for M: M − 15 > 0 needs M > 15. At M = 5 every (0, t) with 0 ≤ t ≤ 3 ties at cost 35, and none is feasible.', 27), mt=10)])
    out.append(example(S5, 'The same model by Big-M (2/2)', 'Extra example', pan, sol, 'Extra example, added. Checked by a solver: with M = 5 the penalized optimum is (0, 0), cost 35 (every (0, t) with 0 ≤ t ≤ 3 ties); for M > 15 it is (1, 3), cost 45.'))
    out.append(slide(S5, 'How large must a numeric M be?', stage(
        lead('Solve the penalized model min 15x₁ + 10x₂ + M(a₁ + a₂) with a number for M.', style='font-size:34px') +
        f'<table class="tb" style="font-size:32px;margin-top:20px"><tr><th>M</th><th>One optimal point</th><th>Artificials</th><th>Penalized cost</th><th>Right answer?</th></tr>'
        '<tr><td>5</td><td>(0, 0)</td><td>a₁ = 3, a₂ = 4</td><td>35</td><td>no</td></tr>'
        '<tr><td>12</td><td>(0, 3)</td><td>a₂ = 1</td><td>42</td><td>no</td></tr>'
        '<tr><td>20</td><td>(1, 3)</td><td>none</td><td>45</td><td>yes</td></tr></table>' +
        nstep(1, L('Common error: put a number such as M = 10 into the tableau. Here any M below 15 gives a wrong plan.', 32), mt=22) +
        nstep(2, L('The bound comes from the final row: M > 15. At M = 15 the infeasible (0, 3) ties at cost 45. A very large M avoids that, but then round-off grows.', 32)),
        'justify-content:flex-start'), 'Extra example, added. Values from a solver run with each M. At M = 15 exactly, both plans cost 45.', '14'))
    out.append(summary(S5, [
        ('Convert', L('max(−z); slack, artificial, surplus and artificial.', 32)),
        ('Phase I', L('Two pivots: (0, 0) → (0, 3) → (1, 3), W = 7 → 1 → 0.', 32)),
        ('Phase II', L('No pivot: x* = (1, 3), z* = 45.', 32)),
        ('Big-M', L('Same optimum when M > 15; symbolic M always works.', 32))], 'Summary of Section 5.', '17'))
    return out

import re

def codesvg(code, label, fs=21, lh=35, pad=22, w=800):
    """Monospace code drawn as an image, one token per column, so every line and indent survives conversion."""
    cw = fs * 0.602                                        # Menlo advance width
    lines = code.split('\n')
    h = len(lines) * lh + 2 * 18                           # rows plus top and bottom margin
    KW = {'import', 'print'}                               # keywords in bold navy
    rx = re.compile(r'(#.*$)|("[^"]*")|([A-Za-z_][A-Za-z_0-9]*)|(\s+)|(.)')
    out = [f'<rect x="0" y="0" width="{w}" height="{h}" fill="#F5F7FC" stroke="#B9BFD3" stroke-width="2"/>']
    for i, ln in enumerate(lines):
        y = 18 + i * lh + lh * 0.7                         # baseline of this row
        col = 0
        for m in rx.finditer(ln):
            tok = m.group(0)
            if m.group(4) is None:                         # skip blanks, keep their width
                if m.group(2):
                    st, fill = '', '#1B7F4B'               # strings in green
                elif m.group(3) and tok in KW:
                    st, fill = 'font-weight:700', '#1C2A5E'
                else:
                    st, fill = '', '#23264A'
                x = pad + col * cw
                out.append(f'<text x="{x:.1f}" y="{y:.1f}" style="font-family:Menlo,Consolas,monospace;font-size:{fs}px;fill:{fill};{st}">{esc(tok)}</text>')
            col += len(tok)
    return (f'<svg width="{w}" height="{h}" viewBox="0 0 {w} {h}" aria-label="{esc(label)}" style="flex:none;display:block">'
            + ''.join(out) + '</svg>')

CODE = '''import pulp

prob = pulp.LpProblem("full_link", pulp.LpMaximize)
x1 = pulp.LpVariable("x1", lowBound=0)
x2 = pulp.LpVariable("x2", lowBound=0)
prob += 15*x1 + 10*x2
prob += x1 <= 2, "video"
prob += x2 <= 3, "data"
prob += x1 + x2 == 4, "capacity"
prob.solve(pulp.HiGHS(msg=False, threads=1))
print(x1.value(), x2.value(), pulp.value(prob.objective))'''

def sec6():
    out = [opener(6, S6, p='18–23')]
    out.append(slide(S6, 'What a solver does for you', stage(
        '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:22px">' +
        card('1 · Presolve', L('Remove redundant rows, fix variables, scale the data.', 30)) +
        card('2 · Convert', L('Slacks, surpluses, artificials, signs, free variables.', 30), 'red') +
        card('3 · Solve', L('Simplex variants or an interior-point method.', 30), 'gold') +
        card('4 · Map back', L('Report x*, z*, prices and ranges in the original variables.', 30)) + '</div>' +
        nstep(1, L('The modeler writes the model as the problem is. The conversions of Sections 1–5 happen inside.'), mt=30) +
        nstep(2, L('The modeler still checks that the model matches the real system.')) +
        nstep(3, L('Knowing the conversions helps to read an infeasible report and the solver output.')),
        'justify-content:flex-start'), 'Notes p. 18.', '18'))
    out.append(slide(S6, 'Sensitivity analysis', stage(
        lead('Data are estimates. Sensitivity analysis asks how the optimum reacts when a number changes a little.', style='font-size:34px') +
        two(tbox('Shadow price', '<p>The gain in z* per extra unit of a right-hand side, while the optimal basis stays feasible.</p>') +
            tbox('Reduced cost', '<p>The row-0 entry of a nonbasic column: how much z drops per unit of that variable.</p>', f=True, style='margin-top:20px'),
            tbox('Allowable range', '<p>The interval of one data value over which the same basis stays optimal.</p>', True) +
            ann('Use: find which data matter most, and collect those with care.', 'margin-top:20px', True), gap=32),
        'justify-content:flex-start'), 'Notes p. 19.', '19'))
    out.append(slide(S6, 'Shadow prices of the running model', stage(
        nstep(1, M('z+5s_1=50\\ \\ (a_1=0)', 42), 'row z of the optimal tableau of Section 2', f=False, mt=0) +
        nstep(2, M('z=50-5s_1', 42), 'with b₁ = 2 + Δ the row reads z + 5s₁ = 50 + 5Δ, and s₁ stays 0') +
        nstep(3, L('x₁ ≤ 2: price 5. One more unit raises z* by 5.')) +
        nstep(4, L('x₂ ≤ 3: price 0. s₂ = 1 is basic: one unit of data demand is unused.')) +
        nstep(5, L('x₁ + x₂ = 4: price 10. Capacity 5 gives the optimum (2, 3) with z* = 60 = 50 + 10.'), 'in Big-M this is the M + 10 under a₁, without the M') +
        ann('A limit with unused room has price 0.', 'margin-top:16px', True),
        'justify-content:flex-start'), 'Notes p. 19. Checked by a solver: the duals are 5, 0, 10.', '19'))
    out.append(slide(S6, 'Range of a right-hand side', stage(two(
        L('Let the video limit be b₁ = 2 + Δ. Only the RHS column changes: Δ times the final column of s₁ (1, −1, 1).', 31) +
        nstep(1, M('s_2=1+\\Delta\\ge0\\ \\Rightarrow\\ \\Delta\\ge-1', 38), 'row 1 of the optimal tableau', mt=14) +
        nstep(2, M('x_2=2-\\Delta\\ge0\\ \\Rightarrow\\ \\Delta\\le 2', 38), 'row 2', mt=10) +
        nstep(3, M('x_1=2+\\Delta\\ge0\\ \\Rightarrow\\ \\Delta\\ge-2', 38), 'row 3', mt=10) +
        nstep(4, M('-1\\le\\Delta\\le2\\iff 1\\le b_1\\le 4', 40), 'all three must hold', mt=10) +
        nstep(5, M('z^{*}=50+5\\Delta', 40), 'inside the range: b₁ = 1 gives 45, b₁ = 4 gives 60', mt=10),
        figs.rhs_range(w=figs.SW, h=figs.SH), f'1fr {figs.SW}px', 32), 'justify-content:flex-start'),
        'Checked by a solver: b₁ = 1 gives 45, b₁ = 4 gives 60. The final column of s₁ is B⁻¹ times its first column e₁.', '19'))
    out.append(slide(S6, 'The basis stays, the values move', stage(
        nstep(1, M('\\text{rows: } B^{-1}A,\\ \\ B^{-1}b\\qquad\\text{row }z:\\ c_B^{\\mathsf T}B^{-1}A-c^{\\mathsf T}', 40), 'B holds the basic columns; c_B, x_B: their costs and values', f=False, mt=0) +
        nstep(2, L('The column entries of row z do not depend on b. A change in b leaves every reduced cost as it was.')) +
        nstep(3, L('If B⁻¹b stays ≥ 0, the basis is still feasible and still optimal.')) +
        nstep(4, M('x_B^{*}=B^{-1}b,\\quad z^{*}=c_B^{\\mathsf T}B^{-1}b', 42), 'these do change, linearly in b') +
        nstep(5, M('b_1=3:\\ x^{*}=(3,1),\\ z^{*}=55,\\ \\text{basis } s_2,x_2,x_1', 40), 'same basis as at b₁ = 2, new values') +
        ann('Outside the range a basic variable would turn negative: this basis is no longer feasible, and another basis (or none) takes over.', 'margin-top:16px', True),
        'justify-content:flex-start'), 'Notes p. 19. Checked by a solver: b₁ = 3 gives (3, 1), z* = 55.', '19'))
    out.append(slide(S6, 'Range of an objective coefficient', stage(two(
        L('Let the video revenue be c₁ = 15 + δ. Only row z changes.', 31) +
        nstep(1, L('Row z first gets −δ under x₁. Clear it by adding δ times row x₁.', 31), mt=14) +
        nstep(2, L('Row x₁ holds 1 under s₁. So the entry under s₁ becomes 5 + δ.', 31), mt=10) +
        nstep(3, M('5+\\delta\\ge0\\iff c_1\\ge 10', 40), 'the basis stays optimal', mt=10) +
        nstep(4, L('For every c₁ ≥ 10 the plan (2, 2) stays optimal; z* = 2c₁ + 20 changes.', 31), mt=10) +
        nstep(5, L('At c₁ = 10 the objective line lies on the capacity line: every point from (1, 3) to (2, 2) is optimal.', 31), mt=10),
        figs.obj_range(w=figs.SW, h=figs.SH), f'1fr {figs.SW}px', 32), 'justify-content:flex-start'),
        'Checked by a solver: c₁ = 12 keeps (2, 2), c₁ = 9 moves the optimum to (1, 3).', '19'))
    pan = panel('EXTRA EXAMPLE', 'The running model: optimum (2, 2), z* = 50; prices 5, 0, 10; range 1 ≤ b₁ ≤ 4; c₁ ≥ 10.',
                [('a', 'The data limit grows to x₂ ≤ 4. New z*?', True), ('b', 'c₁ drops to 12. Is (2, 2) still optimal?', True),
                 ('c', 'c₁ drops to 9. New optimum?', True), ('d', 'b₁ grows to 5. Does the price 5 still apply?', True)])
    sol = solv('SOLUTION', [
        nstep(1, L('(a) Price 0: z* = 50. x₂ = 2 never reached 3.', 30), f=False, mt=0),
        nstep(2, L('(b) 12 ≥ 10: yes. z* = 12(2) + 10(2) = 44.', 30), mt=14),
        nstep(3, L('(c) 9 < 10: the basis changes. The other end (1, 3) wins: 9 + 30 = 39 > 9(2) + 20 = 38.', 30), mt=14),
        nstep(4, L('(d) 5 is outside 1 to 4: no. x₂ = 2 − 3 < 0. The new optimum is (4, 0), z* = 60, not 50 + 15 = 65.', 30), mt=14)])
    out.append(example(S6, 'Reading sensitivity', 'Extra example', pan, sol, 'Extra example, added. Every value checked by a solver.'))
    out.append(slide(S6, 'Linear programming in practice', stage(two(
        li('Linear programs plan large systems in industry, engineering and logistics, and in networks.') +
        li('Decades of research made the algorithms much faster and more reliable.', True) +
        li('Large models often need a specialized method rather than the textbook tableau.', True) +
        li('Run time depends on sparsity (the share of zero entries), structure and the numbers of rows and columns.', True) +
        li('In practice, speed on real models matters more than the worst-case bound.', True),
        illus('practice', 'A landscape with a cell tower, a wind turbine, a power pylon, a factory, a port with a container ship, a truck and an airplane, joined by a network with one red route', 720),
        '1fr 720px', 40, 'center'), 'justify-content:flex-start'), 'Notes p. 20.', '20'))
    out.append(slide(S6, 'Linear programming algorithms', stage(two(
        card('Simplex family', L('Revised simplex keeps B⁻¹ or its factors, not the whole tableau.', 30) +
             L('Dual simplex keeps row 0 optimal and repairs a negative RHS. It restarts well after a change in b or a new row.', 30, 'margin-top:8px') +
             L('Network simplex works directly on the graph of a flow problem.', 30, 'margin-top:8px')) +
        card('Interior point', L('A few costly steps through the inside of the region. Strong on very large sparse models; dense columns make each step costly.', 30) +
             L('Hybrid: an interior-point solve, then a crossover to a corner.', 30, 'margin-top:8px'), 'red', True, 'margin-top:20px'),
        figs.algos(w=figs.SW, h=figs.SH), f'1fr {figs.SW}px', 32), 'justify-content:flex-start'),
        'Notes p. 21. Dual simplex fits when the old basis is still dual feasible (row z optimal) but no longer primal feasible.', '21'))
    out.append(slide(S6, 'Techniques inside a solver', stage(
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:24px">' +
        card('Warm and hot starts', L('Reuse the basis of an earlier, similar run.', 31)) +
        card('Crash basis', L('Build a good starting basis quickly, with few artificials.', 31), 'red') +
        card('Scaling', L('Rescale rows and columns so coefficients have similar sizes, to cut round-off error.', 31), 'gold') +
        card('Presolve', L('Remove redundant rows and fixed variables before solving.', 31)) + '</div>' +
        tbox('IIS detection', '<p>For an infeasible model, report an irreducible infeasible subset of rows (Section 3).</p>', True, True, 'margin-top:24px'),
        'justify-content:flex-start'), 'Notes p. 22.', '22'))
    out.append(slide(S6, 'Modeling languages', stage(two(
        li('A modeling language states the model in algebra, close to the paper version.', size=32) +
        li('AMPL, GAMS and AIMMS handle linear, integer and nonlinear models.', True, 32) +
        li('Index sets are expanded into rows and columns automatically.', True, 32) +
        li('The same model can be sent to another solver with one change.', True, 32) +
        li('In this course: PuLP in Python, solved by HiGHS.', True, 32),
        codesvg(CODE, 'PuLP program of the running model, one statement per line')
        + ann('It prints 2.0 2.0 50.0: the optimum of Section 2.', 'margin-top:14px', True), '1fr 1fr', 36), 'justify-content:flex-start'),
        'Notes p. 23. The program states the running model; the equality row has no slack in the code either.', '23'))
    out.append(summary(S6, [
        ('Solvers', L('Convert, presolve and scale automatically.', 32)),
        ('Prices', L('From the optimal basis: 5, 0, 10 here (10 is the M + 10 of Big-M without the M).', 30)),
        ('Ranges', L('1 ≤ b₁ ≤ 4 and c₁ ≥ 10 keep the basis optimal.', 32)),
        ('Algorithms', L('Revised, dual and network simplex; interior point.', 32))], 'Summary of Section 6.', '18–23'))
    return out

def chapter_summary():
    return slide('Chapter summary', 'Chapter 4 in one slide', stage(
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:24px">' +
        card('Convert', L('min → max(−z); ≤ slack, ≥ surplus and artificial, = artificial; negative b: flip the row; free x = x⁺ − x⁻.', 30)) +
        card('Phase I', L('Minimize W, the sum of the artificials. W* = 0: feasible corner. W* > 0: infeasible.', 30), 'red') +
        card('Phase II', L('Clear any artificial basic at 0, drop row −W and the artificial columns, and continue with row z or −z.', 28), 'gold') +
        card('Big-M', L('One run with penalty M; compare aM + b by the M part first.', 30)) +
        card('Sensitivity', L('Shadow prices and ranges come from the optimal tableau.', 30), 'gold') +
        card('Practice', L('Solvers convert for you. Two-phase ideas, not a numeric M.', 30), 'red') + '</div>'),
        'Summary of Chapter 4.', '1–23', 'dark')
