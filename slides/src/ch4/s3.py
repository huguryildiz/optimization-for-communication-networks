"""Ch. 4 slides: Section 4 (Big-M), Section 5 (a combined example), Section 6 (solvers in practice), chapter summary."""
from common import *

def site(tb, tag): return tb.replace('<table class="tb" ', f'<table class="tb" data-site="{tag}" ', 1)

def sec4():
    out = [opener(4, S4, p='14')]
    out.append(slide(S4, 'The penalized objective', stage(
        lead('Big-M solves one problem instead of two. Each artificial gets a huge cost in the true objective.', style='font-size:34px') +
        nstep(1, M('\\max\\ z=15x_1+10x_2-Ma_1', 46), 'the running model, rows as in Section 2', mt=18) +
        nstep(2, L('A symbolic M ranks before every number: feasibility comes first, the objective second.')) +
        nstep(3, L('Any plan with a₁ > 0 loses M per unit of a₁. No gain in 15x₁ + 10x₂ can make up for that, so the method drives a₁ to 0.')) +
        nstep(4, L('For a minimization the penalty is added: min z = … + Ma₁ + Ma₂.')) +
        ann('M is kept as a symbol. It is never replaced by a number in a hand calculation.', 'margin-top:18px', True),
        'justify-content:flex-start'), 'Notes p. 14.', '14'))
    out.append(slide(S4, 'Two-phase or Big-M', stage(two(
        card('Two-phase', L('Two problems: feasibility first, then the objective.', 32) + L('Every number has its true size.', 32, 'margin-top:10px') +
             L('An infeasible model is reported at the end of Phase I.', 32, 'margin-top:10px')),
        card('Big-M', L('One problem with a penalty.', 32) + L('By hand: M as a symbol. In floating point: a number that must be large enough.', 32, 'margin-top:10px') +
             L('A huge M next to small data loses digits to round-off.', 32, 'margin-top:10px'), 'red')) +
        ann('Solvers use the two-phase idea, or start from a crash basis (a quick starting basis, Section 6), rather than a numeric M.', 'margin-top:26px', True),
        'justify-content:flex-start'), 'Notes pp. 14 and 18.', '14, 18'))
    out.append(summary(S4, [
        ('Penalty', M('\\max z=c^{\\mathsf T}x-M\\textstyle\\sum a_i', 38)),
        ('Effect', L('Any a > 0 costs M per unit, so the method drives every artificial to 0.', 32)),
        ('Risk', L('A huge M next to small data loses digits to round-off.', 32)),
        ('Practice', L('Solvers prefer the two-phase method.', 32))], 'Summary of Section 4.', '14'))
    return out

def sec5():
    out = [opener(5, S5, p='17')]
    R = chain(CONV, [('x_2', 'a_1'), ('x_1', 'a_2')])
    (c0, _, _, co0), (c1, _, _, co1), (c2, *_ ) = R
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
        'justify-content:flex-start'), 'Notes p. 17.', '17'))
    out.append(summary(S5, [
        ('Convert', L('max(−z); slack, artificial, surplus and artificial.', 32)),
        ('Phase I row', M('-W+a_1+a_2=0', 40)),
        ('Phase II row', M('-z+15x_1+10x_2=0', 40)),
        ('Next', L('Solve it by Phase I and Phase II, as in Section 2.', 32))], 'Summary of Section 5.', '17'))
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
            ann('Use: find which data matter most, and collect those with care.', 'margin-top:20px', True) +
            ann('The optimal basis can stay the same while x* and z* change.', 'margin-top:14px', True), gap=32),
        'justify-content:flex-start'), 'Notes p. 19.', '19'))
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
        ('Sensitivity', L('Shadow prices, reduced costs and allowable ranges show which data matter.', 30)),
        ('Techniques', L('Warm and crash starts, scaling, presolve, IIS detection.', 32)),
        ('Algorithms', L('Revised, dual and network simplex; interior point.', 32))], 'Summary of Section 6.', '18–23'))
    return out

def chapter_summary():
    return slide('Chapter summary', 'Chapter 4 in one slide', stage(
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:24px">' +
        card('Convert', L('min → max(−z); ≤ slack, ≥ surplus and artificial, = artificial; negative b: flip the row.', 30)) +
        card('Phase I', L('Minimize W, the sum of the artificials. W* = 0: feasible corner. W* > 0: infeasible.', 30), 'red') +
        card('Phase II', L('Drop row −W and the artificial columns, and continue with row z or −z.', 30), 'gold') +
        card('Big-M', L('One run with a large penalty M on each artificial.', 30)) +
        card('Sensitivity', L('Shadow prices, reduced costs and ranges from the solver report.', 30), 'gold') +
        card('Practice', L('Solvers convert for you. Two-phase ideas, not a numeric M.', 30), 'red') + '</div>'),
        'Summary of Chapter 4.', '1–23', 'dark')
