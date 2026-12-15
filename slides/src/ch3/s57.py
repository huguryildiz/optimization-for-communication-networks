"""Ch. 3 slides, sections 5-7 and the chapter summary: the tableau, the three-variable program, special cases."""
from kit import *
import figs

S5, S6, S7 = 'The Simplex Tableau', 'A Three-Variable Example', 'Special Cases'
C2 = [[1, 0], [0, 1], [1, 1]]; B2 = [2, 3, 4]

def run(t, seq):
    """Pivot a tableau along [(entering, leaving row or None)]: list of (tableau, entering, leaving row, ops)."""
    out = []
    for e, l in seq:
        q = t.col(e); r = l if l is not None else t.leave(q)
        nt, ops = t.pivot(q, r); out.append((t, e, r, ops)); t = nt
    out.append((t, None, None, None)); return out

def opslead(ops, size=34):
    return lead('; &nbsp; '.join(m(x) for x in ops_lines(ops)), style=f'font-size:{size}px')

def read(t, names):
    return ', '.join(f'{n} = {fs(t.value(n))}' for n in names)

U = lambda s: s.replace('x_1', 'x₁').replace('x_2', 'x₂').replace('x_3', 'x₃').replace('s_1', 's₁').replace('s_2', 's₂').replace('s_3', 's₃')

def pivot_pair(sec, title, st, T, e, r, ops, nxt, model, notes, aside, p='', size=27, extra=''):
    """One slide: the marked tableau with ratios, the row operations, the next tableau."""
    t_e = U(e); lv = U(T.basis[r - 1])
    body = (tableau(T, e, r, True, size, model, f'Tableau before the pivot: {t_e} enters, {lv} leaves') +
            nstep(1, lead(notes, style='font-size:30px'), f=False, mt=14) +
            nstep(2, opslead(ops, 30), mt=12) +
            f'<div class="f" style="margin-top:14px">{tableau(nxt, size=size, model=model, label="Tableau after the pivot")}</div>' + extra)
    return slide(sec, title, stage(body, 'justify-content:flex-start'), aside, p, st=st)

# ------------------------------------------------------------------ section 5
def sec5():
    out = [opener(5, 'The Simplex Tableau', p='20–28')]
    R = run(Tab.start([15, 10], C2, B2), [('x_1', None), ('x_2', None)])
    (t0, _, r0, o0), (t1, _, r1, o1), (t2, *_ ) = R
    out.append(slide(S5, 'The tableau: equations as a table', stage(
        nstep(1, M('z=15x_1+10x_2\\ \\ \\Longrightarrow\\ \\ z-15x_1-10x_2+0s_1+0s_2+0s_3=0', 42), 'move the objective to the left: this is row 0', f=False, mt=0) +
        nstep(2, M('x_1+0x_2+s_1+0s_2+0s_3=2', 42), 'row 1; rows 2 and 3 are written the same way') +
        f'<div class="f" style="margin-top:26px">{tableau(t0, size=30, model="mix", label="First tableau of the traffic mix")}</div>' +
        ann('One row per equation, one column per variable, the right-hand sides under RHS.', 'margin-top:16px', True),
        'justify-content:flex-start'), 'Notes pp. 20–21. Row 0 holds the reduced costs; the z column is left out because it never changes.', '20–21'))
    out.append(slide(S5, 'Proper form', stage(
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:start"><div>' +
        tbox('Proper form', '<p>Each constraint row has exactly one basic variable. Its column has 1 in that row and 0 in every other row, row 0 included. If every constraint RHS is ≥ 0, the basic solution is feasible.</p>') +
        tbox('Reading the solution', '<p>A basic variable equals the RHS of its row. A nonbasic variable is 0. The RHS of row 0 is z.</p>', True, True, 'margin-top:24px') +
        '</div><div>' + tableau(t0, size=28, model='mix', label='First tableau in proper form') +
        lead('x₁ = x₂ = 0; s₁ = 2, s₂ = 3, s₃ = 4; z = 0: the corner (0, 0).', style='font-size:32px;margin-top:20px', f=True) + '</div></div>',
        'justify-content:flex-start'), 'Notes p. 21. The slack columns form the identity, so the first tableau is already in proper form.', '21'))
    out.append(slide(S5, 'First iteration: choose the pivot', stage(
        tableau(t0, 'x_1', r0, True, 30, 'mix', 'First tableau with x1 entering and s1 leaving') +
        nstep(1, lead('Entering: the most negative entry of row 0 is −15, under x₁. A row-0 entry of −15 means a gain of 15 per unit.', style='font-size:34px'), f=False, mt=22) +
        nstep(2, lead('Ratio test over the positive entries of the x₁ column: 2 ÷ 1 = 2 and 4 ÷ 1 = 4. Row 2 has 0: no limit.', style='font-size:34px'), mt=14) +
        nstep(3, lead('Smallest ratio 2: s₁ leaves. The pivot element is the 1 where the x₁ column meets row 1.', style='font-size:34px'), mt=14),
        'justify-content:flex-start'), 'Notes pp. 22–23.', '22–23'))
    out.append(slide(S5, 'First iteration: pivot', stage(
        lead('Rᵢ is row i before the pivot and Rᵢ′ is row i after it. The pivot is already 1, so R₁′ = R₁.', style='font-size:32px') +
        nstep(1, opslead(o0, 34), 'clear the x₁ column: add 15 times the pivot row to row 0, subtract it from row 3', mt=14) +
        f'<div class="f" style="margin-top:20px">{tableau(t1, size=30, model="mix", label="Tableau after the first pivot")}</div>' +
        nstep(2, lead('Read: x₁ = 2, s₂ = 3, s₃ = 2, x₂ = s₁ = 0. The corner (2, 0) with z = 30.', style='font-size:34px'), mt=18),
        'justify-content:flex-start'), 'Notes pp. 22–24. Row 0 still has −10 under x2, so the tableau is not optimal.', '22–24'))
    out.append(slide(S5, 'Second iteration: choose the pivot', stage(
        tableau(t1, 'x_2', r1, True, 30, 'mix', 'Second tableau with x2 entering and s3 leaving') +
        nstep(1, lead('Entering: −10 under x₂ is the only negative entry of row 0.', style='font-size:34px'), f=False, mt=22) +
        nstep(2, lead('Ratios: row 2 gives 3 ÷ 1 = 3, row 3 gives 2 ÷ 1 = 2. Row 1 has 0 in the x₂ column: no limit.', style='font-size:34px'), mt=14) +
        nstep(3, lead('Smallest ratio 2: s₃ leaves. The pivot element is 1, in row 3.', style='font-size:34px'), mt=14),
        'justify-content:flex-start'), 'Notes pp. 24–25.', '24–25'))
    out.append(slide(S5, 'Second iteration: pivot', stage(
        nstep(1, opslead(o1, 34), 'the pivot row is row 3; clear the x₂ column in rows 0 and 2', f=False, mt=0) +
        f'<div class="f" style="margin-top:20px">{tableau(t2, size=30, model="mix", label="Tableau after the second pivot")}</div>' +
        nstep(2, lead('Read: x₁ = 2, s₂ = 1, x₂ = 2, s₁ = s₃ = 0. The corner (2, 2) with z = 30 + 10 × 2 = 50.', style='font-size:34px'), mt=18),
        'justify-content:flex-start'), 'Notes pp. 24–26.', '24–26'))
    out.append(slide(S5, 'The optimal tableau', stage(
        tableau(t2, size=30, model='mix', label='Optimal tableau of the traffic mix') +
        nstep(1, lead('Row 0 has no negative entry: stop.', style='font-size:36px'), f=False, mt=24) +
        nstep(2, M('(x_1,x_2,s_1,s_2,s_3)=(2,2,0,1,0),\\qquad z^{*}=50', 46), 'basic variables from the RHS column, nonbasic ones are 0', mt=16) +
        nstep(3, lead('Check: 2 ≤ 2, 2 ≤ 3, 2 + 2 = 4 ≤ 4; z = 15(2) + 10(2) = 50.', style='font-size:34px'), mt=16),
        'justify-content:flex-start'), 'Notes pp. 27–28. Same optimum as the drawing in Chapter 2.', '27–28'))
    out.append(slide(S5, 'Optimality test for a feasible tableau', stage(
        nstep(1, M('z+5s_1+10s_3=50', 46), 'row 0 of the optimal tableau, written as an equation', f=False, mt=0) +
        nstep(2, M('z=50-5s_1-10s_3', 46), 'move the nonbasic terms to the right') +
        nstep(3, M('s_1\\ge0,\\ s_3\\ge0\\ \\Rightarrow\\ z\\le 50', 46), 'every feasible point has nonnegative slacks') +
        nstep(4, M('\\text{in general: } z=z_0-\\sum_{j\\ \\text{nonbasic}}\\bar c_j x_j,\\quad \\bar c_j\\ge0\\ \\Rightarrow\\ z\\le z_0', 42),
              'c̄ⱼ is the row-0 entry of column j, its reduced cost; z₀ is the value of the current BFS, which reaches it, so z₀ = z*') +
        ann('For a maximization: optimal when no entry of row 0 is negative.', 'margin-top:20px', True),
        'justify-content:flex-start'), 'Notes p. 27. This is Property 2 of Section 2 read from the table.', '27'))
    out.append(slide(S5, 'Shadow prices in row 0', stage(
        '<div style="display:grid;grid-template-columns:1fr 760px;gap:40px;align-items:center"><div>' +
        tbox('Shadow price', '<p>The row-0 entry under a slack column: the gain in z* from one more unit of that resource, while the current basis stays feasible.</p>') +
        nstep(1, M('z=50-5s_1-10s_3', 40), 'row 0 of the optimal tableau', mt=24) +
        nstep(2, lead('Capacity 4 → 5, same basis: the old slack s₃ = 4 − x₁ − x₂ becomes −1.', style='font-size:30px'), mt=10) +
        nstep(3, M('z=50-10(-1)=60', 38), mt=10) + nstep(4, M('x_2=2+s_1-s_3=3,\\ x_1=2', 38), 'rows 3 and 1; s₂ = 1 − s₁ + s₃ = 0 ≥ 0', mt=10) +
        nstep(5, lead('New optimum (2, 3), z* = 60.', style='font-size:30px'), mt=10) +
        '</div>' + figs.shadow() + '</div>'), 'Notes pp. 3 and 27. Checked by a solver: capacity 5 gives (2,3), z = 60. Chapter 4 gives the range.', '3, 27'))
    pan = panel('EXTRA EXAMPLE', 'Optimal row 0 of the traffic mix: z + 5s₁ + 10s₃ = 50. Video demand grows from 2 to 3.',
                [('a', 'Predict the new z* from the shadow price.', True), ('b', 'Find the new plan from the optimal rows.', True)])
    sol = solv('SOLUTION', [
        nstep(1, M('\\text{demand } 2\\to3:\\ s_1^{\\text{old}}=2-x_1=-1', 42), 'the new limit is met with equality, x₁ = 3', f=False, mt=0),
        nstep(2, M('z=50-5(-1)-10(0)=55', 44)),
        nstep(3, M('x_1=2-s_1=3,\\quad x_2=2+s_1-s_3=1', 42), 'rows 1 and 3 of the optimal tableau'),
        nstep(4, M('s_2=1-s_1+s_3=2\\ge0', 42), 'row 2: the basis stays feasible, so the prediction holds'),
        nstep(5, lead('Check: 3 ≤ 3, 1 ≤ 3, 3 + 1 = 4 ≤ 4; z = 45 + 10 = 55.', style='font-size:30px'))])
    out.append(example(S5, 'A shadow price at work', 'Extra example', pan, sol, 'Extra example, added. Checked by a solver: (3,1), z = 55.'))
    # another entering choice: x2 first
    R2 = run(Tab.start([15, 10], C2, B2), [('x_2', None), ('x_1', None), ('s_2', None)])
    notes2 = ['Any column with a negative row-0 entry may enter. Take x₂ (−10). Ratios 3 ÷ 1 = 3, 4 ÷ 1 = 4: s₂ leaves.',
              'x₁ enters (−15). Ratios 2 ÷ 1 = 2, 1 ÷ 1 = 1; row 2 has 0: s₃ leaves. Corner (1, 3), z = 45.',
              'Only s₂ has a negative entry (−5). Ratios 1 ÷ 1 = 1 for s₁, 3 ÷ 1 = 3 for x₂; row 3 has −1: s₁ leaves.']
    for k in range(3):
        T, e, r, ops = R2[k]; nxt = R2[k + 1][0]
        ex2 = nstep(3, lead('Row 0 has no negative entry: optimum (2, 2), z* = 50, in three pivots instead of two.', style='font-size:28px'), mt=10) if k == 2 else ''
        out.append(pivot_pair(S5, 'Another entering choice', f'Extra example · pivot {k + 1} of 3', T, e, r, ops, nxt, 'mix', notes2[k],
                              ['Extra example, added: x2 enters first. The walk is (0,0) to (0,3) to (1,3) to (2,2).',
                               'Extra example, added. After this pivot the search is at (1,3) with z = 45.',
                               'Extra example, added. A slack may enter. The final tableau is the same optimal tableau as before: (2,2), z = 50; three pivots instead of two.'][k], size=25, extra=ex2))
    # a fresh LP
    R3 = run(Tab.start([3, 2], [[1, 1], [1, 3], [1, 0]], [4, 9, 3]), [('x_1', None), ('x_2', None)])
    (u0, _, ur0, uo0), (u1, _, ur1, uo1), (u2, *_ ) = R3
    pan = panel('EXTRA EXAMPLE', lp('z = 3x_1 + 2x_2', ['x_1 + x_2 \\le 4', 'x_1 + 3x_2 \\le 9', 'x_1 \\le 3', 'x_1,\\ x_2 \\ge 0']),
                [('a', 'Write the first tableau and choose the first pivot.', True), ('b', 'Pivot to the optimum.', False), ('c', 'Check the answer.', False)], long=True)
    sol = solv('SOLUTION (a)', [
        tableau(u0, 'x_1', ur0, True, 26, 'new', 'First tableau of the extra example with x1 entering and s3 leaving'),
        nstep(1, lead('x₁ enters (−3). Ratios 4 ÷ 1 = 4, 9 ÷ 1 = 9, 3 ÷ 1 = 3: s₃ leaves; pivot 1.', style='font-size:30px'), mt=16),
        f'<div style="margin-top:16px;display:flex;justify-content:center">{figs.new_lp(0, 500, 260)}</div>'])
    out.append(example(S5, 'A complete run', 'Extra example · part (a)', pan, sol, 'Extra example, added.'))
    pan = panel('EXTRA EXAMPLE', lp('z = 3x_1 + 2x_2', ['x_1 + x_2 \\le 4', 'x_1 + 3x_2 \\le 9', 'x_1 \\le 3', 'x_1,\\ x_2 \\ge 0']),
                [('a', 'Write the first tableau and choose the first pivot.', False), ('b', 'Pivot to the optimum.', True), ('c', 'Check the answer.', False)], long=True)
    sol = solv('SOLUTION (b)', [
        nstep(2, opslead(uo0, 28), f=False, mt=0),
        f'<div class="f" style="margin-top:10px">{tableau(u1, "x_2", ur1, True, 26, "new", "Second tableau with x2 entering and s1 leaving")}</div>',
        nstep(3, lead('Corner (3, 0), z = 9. x₂ enters (−2). Ratios 1 ÷ 1 = 1, 6 ÷ 3 = 2; row 3 has 0: s₁ leaves.', style='font-size:28px'), mt=12),
        nstep(4, opslead(uo1, 28), mt=10)])
    out.append(example(S5, 'A complete run', 'Extra example · part (b)', pan, sol, 'Extra example, added.'))
    pan = panel('EXTRA EXAMPLE', lp('z = 3x_1 + 2x_2', ['x_1 + x_2 \\le 4', 'x_1 + 3x_2 \\le 9', 'x_1 \\le 3', 'x_1,\\ x_2 \\ge 0']),
                [('a', 'Write the first tableau and choose the first pivot.', False), ('b', 'Pivot to the optimum.', False), ('c', 'Check the answer.', True)], long=True)
    sol = solv('SOLUTION (b), (c)', [
        tableau(u2, size=24, model='new', label='Optimal tableau of the extra example'),
        nstep(5, lead('Row 0 has no negative entry: x* = (3, 1), z* = 11, slacks (0, 3, 0).', style='font-size:28px'), mt=8),
        nstep(6, lead('Check: 3 + 1 = 4 ≤ 4, 3 + 3 = 6 ≤ 9, 3 ≤ 3; z = 9 + 2 = 11.', style='font-size:28px'), mt=4),
        f'<div style="margin-top:6px;display:flex;justify-content:center">{figs.new_lp(2, 500, 290)}</div>'])
    out.append(example(S5, 'A complete run', 'Extra example · part (c)', pan, sol, 'Extra example, added. Checked by a solver: (3,1), z = 11.'))
    out.append(slide(S5, 'Summary', stage('<div style="display:grid;grid-template-columns:1fr 1fr;gap:28px">' +
        card('One iteration', lead('Most negative row-0 entry enters; minimum ratio leaves; pivot to proper form.', style='font-size:32px')) +
        card('Row operations', M("R_r'=R_r/a_{rq},\\quad R_i'=R_i-a_{iq}R_r'\\ (i\\ne r)", 40), 'red') +
        card('Stop', M('\\bar c_j\\ge0\\ \\forall j\\ \\Rightarrow\\ z=z_0-\\textstyle\\sum\\bar c_jx_j\\le z_0', 38), 'gold') +
        card('Traffic mix', M('x^{*}=(2,2),\\ z^{*}=50;\\ \\text{prices } 5,\\,0,\\,10', 40)) + '</div>'), 'Summary of Section 5.', '20–28', 'dark'))
    return out

# ------------------------------------------------------------------ section 6
def sec6():
    out = [opener(6, 'A Three-Variable Example', p='29–32')]
    T0 = Tab.start([20, 30, 40], [[1, 2, 3], [1, 1, 2], [2, 1, 1]], [240, 160, 200])
    R = run(T0, [('x_3', None), ('x_1', None), ('x_2', None), ('s_2', None)])
    out.append(slide(S6, 'The program and its polyhedron', stage(
        '<div style="display:grid;grid-template-columns:1fr 760px;gap:30px;align-items:center"><div>' +
        M('\\begin{aligned}\\max\\ z&=20x_1+30x_2+40x_3\\\\ x_1+2x_2+3x_3&\\le240\\\\ x_1+x_2+2x_3&\\le160\\\\ 2x_1+x_2+x_3&\\le200\\\\ x_1,x_2,x_3&\\ge0\\end{aligned}', 42) +
        nstep(1, lead('Add slacks s₁, s₂, s₃: 6 variables, 3 equations.', style='font-size:32px'), mt=20) +
        nstep(2, M('\\mathrm{df}=6-3=3', 42), 'three nonbasic variables at every corner', mt=14) +
        '</div>' + figs.poly3(0, 760, 600) + '</div>'), 'Notes p. 29. The region is a solid with seven corners; the search starts at the origin V7.', '29'))
    notes = ['Entering: −40 under x₃ is the most negative. Ratios 240 ÷ 3 = 80 and 160 ÷ 2 = 80 tie; 200 ÷ 1 = 200. Either may leave; take the upper row, s₁.',
             'x₁ enters (−20/3). Row s₂ has RHS 0 and a positive entry: its ratio 0 is the smallest. s₂ leaves.',
             'x₂ enters (−10). Ratios 80 ÷ 1 = 80 and 120 ÷ 2 = 60; row x₁ has −1: no limit. s₃ leaves.',
             'Only s₂ has a negative entry (−5): a slack enters. Ratios 20 ÷ (3/2) = 40/3 and 60 ÷ (1/2) = 120; row x₂ has −5/2. x₃ leaves.']
    reads = ['Pivot 3. After it, s₂ = 160 − 2(80) = 0 stays basic: a degenerate solution. V₂ = (0, 0, 80), z = 40 × 80 = 3200.',
             'The step length is 0: the basis changes, but the point stays V₂ and z stays 3200. A zero step does not prove optimality: −10 under x₂ remains.',
             'RHS: x₃ = 20, x₁ = 60, x₂ = 60. New corner V₁ = (60, 60, 20), z = 3200 + 10 × 60 = 3800.',
             'New corner V₃ = (160/3, 280/3, 0), z = 3800 + 5 × 40/3 = 11600/3. Row 0 has no negative entry: optimal.']
    asides = ['Notes pp. 29–30. The tie at 80 is the reason the next pivot is degenerate.',
              'Notes p. 30. A degenerate pivot.', 'Notes pp. 30–31.', 'Notes p. 31.']
    for k in range(4):
        T, e, r, ops = R[k]; nxt = R[k + 1][0]
        out.append(slide(S6, f'Pivot {k + 1}: choose the pivot', stage(
            tableau(T, e, r, True, 28, 'three', f'Tableau {k} of the three-variable program') +
            nstep(1, lead(notes[k], style='font-size:32px'), f=False, mt=20) +
            nstep(2, lead(f'Pivot element {fs(T.rows[r][T.col(e)])}, in row {r} ({U(T.basis[r - 1])}).', style='font-size:32px'), mt=12),
            'justify-content:flex-start'), asides[k], ['29–30', '30', '30–31', '31'][k]))
        out.append(slide(S6, f'Pivot {k + 1}: row operations', stage(
            nstep(1, opslead(ops, 32), 'divide the pivot row by the pivot, then clear the entering column' if T.rows[r][T.col(e)] != 1 else 'clear the entering column', f=False, mt=0) +
            f'<div class="f" style="margin-top:18px">{tableau(nxt, size=28, model="three", label=f"Tableau {k + 1} of the three-variable program")}</div>' +
            nstep(2, lead(reads[k], style='font-size:32px'), mt=18),
            'justify-content:flex-start'), asides[k], ['29–30', '30', '30–31', '31'][k]))
    out.append(slide(S6, 'Reading the optimum', stage(
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:start"><div>' +
        nstep(1, M('x^{*}=\\left(\\tfrac{160}{3},\\ \\tfrac{280}{3},\\ 0\\right)', 46), 'x₁, x₂ basic; x₃ nonbasic', f=False, mt=0) +
        nstep(2, M('s_1=0,\\ \\ s_2=\\tfrac{40}{3},\\ \\ s_3=0', 46), 'only the second constraint has room left') +
        nstep(3, M('z^{*}=\\tfrac{11600}{3}\\approx 3866.7', 46)) +
        '</div><div class="f">' + card('Check: substitute x*', M('\\begin{aligned}\\tfrac{160}{3}+2\\cdot\\tfrac{280}{3}&=240\\le240\\\\ \\tfrac{160}{3}+\\tfrac{280}{3}&=\\tfrac{440}{3}\\le160\\\\ 2\\cdot\\tfrac{160}{3}+\\tfrac{280}{3}&=200\\le200\\\\ 20\\cdot\\tfrac{160}{3}+30\\cdot\\tfrac{280}{3}&=\\tfrac{11600}{3}\\end{aligned}', 38)) +
        ann('160 − 440/3 = 40/3, the value of s₂.', 'margin-top:12px') + '</div></div>', 'justify-content:flex-start'),
        'Notes p. 31. Checked by a solver: z = 11600/3.', '31'))
    out.append(slide(S6, 'The path on the polyhedron', stage(
        '<div style="display:grid;grid-template-columns:1fr 760px;gap:30px;align-items:center"><div>' +
        lead('V₇ = (0, 0, 0), z = 0', style='font-size:34px') + lead('→ V₂ = (0, 0, 80), z = 3200', style='font-size:34px;margin-top:10px') +
        lead('→ V₂ again (degenerate pivot)', style='font-size:34px;margin-top:10px') + lead('→ V₁ = (60, 60, 20), z = 3800', style='font-size:34px;margin-top:10px') +
        lead('→ V₃ = (160/3, 280/3, 0), z = 11600/3', style='font-size:34px;margin-top:10px') +
        ann('Never visited: V₄ = (0, 120, 0), V₅ = (80, 0, 40), V₆ = (100, 0, 0).', 'margin-top:22px', True) +
        '</div>' + figs.poly3(4, 760, 600) + '</div>'), 'Notes p. 32. Four pivots, four distinct corners visited out of seven.', '32'))
    rows = [('V₇', '(0, 0, 0)', '0'), ('V₆', '(100, 0, 0)', '2000'), ('V₂', '(0, 0, 80)', '3200'), ('V₅', '(80, 0, 40)', '3200'),
            ('V₄', '(0, 120, 0)', '3600'), ('V₁', '(60, 60, 20)', '3800'), ('V₃', '(160/3, 280/3, 0)', '11600/3 ≈ 3866.7')]
    tbl = ('<table class="tbl" style="font-size:26px;line-height:1.25;background:#FFFFFF"><tr><th>Corner</th><th>(x₁, x₂, x₃)</th><th>z</th></tr>' +
           ''.join(f'<tr><td>{a}</td><td>{b}</td><td>{c}</td></tr>' for a, b, c in rows) + '</table>')
    pan = panel('EXTRA EXAMPLE', 'The seven feasible corners of the three-variable program are known.',
                [('a', 'Verify that V₁ = (60, 60, 20) is a corner.', True), ('b', 'Rank all seven corners by z.', True)])
    sol = solv('SOLUTION', [
        nstep(1, M('60+120+60=240,\\ \\ 60+60+40=160,\\ \\ 120+60+20=200', 30), 'all three constraints active: three planes meet, and x ≥ 0', f=False, mt=0),
        f'<div class="f" style="margin-top:14px">{tbl}</div>',
        nstep(2, lead('The largest value is at V₃, as the tableau found.', style='font-size:28px'), mt=10)])
    out.append(example(S6, 'Listing the corners as a check', 'Extra example', pan, sol, 'Extra example, added. Corners enumerated and checked by a solver.'))
    pan = panel('EXTRA EXAMPLE', 'Optimal row 0: z + (10/3)x₃ + (40/3)s₁ + 0s₂ + (10/3)s₃ = 11600/3.',
                [('a', 'Give the shadow price of each constraint.', True), ('b', 'Raise the first right-hand side from 240 to 241. Find the new plan and z*.', True)])
    sol = solv('SOLUTION', [
        nstep(1, M('y_1=\\tfrac{40}{3},\\quad y_2=0,\\quad y_3=\\tfrac{10}{3}', 42), 'yᵢ is the shadow price of constraint i: the row-0 entry under sᵢ; y₂ = 0 since constraint 2 has room', f=False, mt=0),
        nstep(2, M('b_1\\to241:\\ s_1^{\\text{old}}=240-(x_1+2x_2+3x_3)=-1', 40), 'the s₁ column holds (−1/3, −1/3, 2/3) in rows s₂, x₁, x₂'),
        nstep(3, M('s_2=\\tfrac{40}{3}-\\tfrac13=13,\\ \\ x_1=\\tfrac{160}{3}-\\tfrac13=53,\\ \\ x_2=\\tfrac{280}{3}+\\tfrac23=94', 36), 'with s₁ = −1, each basic value is its RHS plus its s₁ entry; all stay ≥ 0, so the basis holds'),
        nstep(4, M('z^{*}=\\tfrac{11600}{3}+\\tfrac{40}{3}=3880=20(53)+30(94)', 40))])
    out.append(example(S6, 'Shadow prices of the three-variable program', 'Extra example', pan, sol, 'Extra example, added. Checked by a solver: b1 = 241 gives (53, 94, 0), z = 3880.'))
    B = run(T0, [('x_1', None)])
    pan = panel('EXTRA EXAMPLE', 'Run the first pivot of the same program with the smallest-index rule: the first column with a negative row-0 entry enters.',
                [('a', 'Which variable enters, and which leaves?', True), ('b', 'Where does the search go?', True)])
    sol = solv('SOLUTION', [
        tableau(B[0][0], 'x_1', B[0][2], True, 24, 'three', 'First tableau with x1 entering and s3 leaving'),
        nstep(1, lead('x₁ enters (first negative entry, −20). Ratios 240, 160, 200 ÷ 2 = 100: s₃ leaves, pivot 2.', style='font-size:28px'), mt=14),
        nstep(2, lead('x₁ = 100, z = 20 × 100 = 2000: the corner V₆ = (100, 0, 0).', style='font-size:28px'), mt=10),
        nstep(3, lead('A different path from the most-negative rule. Every run that reaches an optimum gives the same z*.', style='font-size:28px'), mt=10)])
    out.append(example(S6, 'Another entering rule', 'Extra example', pan, sol, 'Extra example, added. The smallest-index rule is the entering half of Bland’s rule (Section 7).'))
    out.append(slide(S6, 'Summary', stage('<div style="display:grid;grid-template-columns:1fr 1fr;gap:28px">' +
        card('Same steps in 3-D', lead('Six variables, three rows, df = 3; four pivots from V₇ to V₃.', style='font-size:32px')) +
        card('Optimum', M('x^{*}=\\left(\\tfrac{160}{3},\\tfrac{280}{3},0\\right),\\ z^{*}=\\tfrac{11600}{3}', 40), 'red') +
        card('Tie and degeneracy', lead('A minimum-ratio tie leaves a basic variable at 0. The next pivot may have step length 0; here it does.', style='font-size:32px'), 'gold') +
        card('A slack may enter', lead('Any nonbasic column with a negative row-0 entry may enter, a slack included.', style='font-size:32px')) + '</div>'), 'Summary of Section 6.', '29–32', 'dark'))
    return out

# ------------------------------------------------------------------ section 7
def sec7():
    out = [opener(7, 'Special Cases', p='33–36')]
    RT = run(Tab.start([10, 10], C2, B2), [('x_1', None), ('x_2', None), ('s_1', None)])
    out.append(slide(S7, 'Tie for the entering variable', stage(
        '<div style="display:grid;grid-template-columns:1fr 760px;gap:40px;align-items:center"><div>' +
        tbox('Tie for entering', '<p>Two columns share the most negative row-0 entry. Either may enter: both raise z at the same rate.</p>') +
        '<div class="f" style="margin-top:22px">' + lead('Example: the traffic-mix region with equal prices.', style='font-size:32px') + lp('z = 10x_1 + 10x_2', MIXC, 28) + lead('Row 0 reads −10, −10.', style='font-size:32px') + '</div>' +
        lead('x₁ first: (0, 0) → (2, 0) → (2, 2). x₂ first: (0, 0) → (0, 3) → (1, 3).', style='font-size:32px;margin-top:14px', f=True) +
        lead('Both reach z* = 40. The number of pivots can differ; z* cannot.', style='font-size:32px;margin-top:14px', f=True) +
        ann('Solvers break the tie by a fixed order, often the smallest index.', 'margin-top:16px', True) +
        '</div>' + figs.tie() + '</div>'), 'Notes p. 33. Checked by a solver: z = 40.', '33'))
    for k in range(2):
        T, e, r, ops = RT[k]; nxt = RT[k + 1][0]
        note = ['Tie: −10 under x₁ and x₂. Take x₁. Ratios 2 ÷ 1 = 2, 4 ÷ 1 = 4: s₁ leaves.',
                'x₂ enters (−10). Ratios 3 ÷ 1 = 3, 2 ÷ 1 = 2: s₃ leaves. The next tableau is optimal with z = 40.'][k]
        out.append(pivot_pair(S7, 'Tie for entering: the run', f'Extra example · pivot {k + 1} of 2', T, e, r, ops, nxt, 'tie', note,
                              'Extra example, added. The final tableau has 0 under the nonbasic s1: see multiple optima below.'))
    TD = Tab.start([15, 10], [[1, 0], [0, 1], [3, 1]], [2, 3, 6])
    RD = run(TD, [('x_1', 1), ('x_2', None), ('s_1', None)])
    out.append(slide(S7, 'Tie for leaving: degeneracy', stage(
        '<div style="display:grid;grid-template-columns:1fr 700px;gap:36px;align-items:center"><div>' +
        lp('z = 15x_1 + 10x_2', ['x_1 \\le 2', 'x_2 \\le 3', '3x_1 + x_2 \\le 6', 'x_1,\\ x_2 \\ge 0'], 28) + lead('The capacity row is now 3x₁ + x₂ ≤ 6. Three lines meet at (2, 0).', style='font-size:30px') +
        f'<div style="margin-top:16px">{tableau(RD[0][0], "x_1", 1, True, 26, "deg", "First tableau of the degenerate model")}</div>' +
        nstep(1, lead('x₁ enters. Ratios 2 ÷ 1 = 2 and 6 ÷ 3 = 2 tie. Either may leave; take s₁.', style='font-size:30px'), mt=14) +
        nstep(2, lead('Both reach 0 together: s₃ stays basic with value 0. A basic variable at 0 makes the solution <b>degenerate</b>.', style='font-size:30px'), mt=10) +
        '</div>' + figs.deg(1, 700, 600) + '</div>'), 'Notes p. 34. More lines are active at (2,0) than the two needed to fix it.', '34'))
    dnotes = ['', 'x₂ enters (−10). Ratios 3 ÷ 1 = 3 and 0 ÷ 1 = 0: s₃ leaves with ratio 0. z stays 30: a degenerate pivot.',
              's₁ enters (−15). Ratios 2 ÷ 1 = 2 and 3 ÷ 3 = 1; row x₂ has −3: s₂ leaves, pivot 3. z rises by 15 × 1 to 45.']
    out.append(slide(S7, 'First pivot: a degenerate solution', stage(
        nstep(1, opslead(RD[0][3], 32), 'pivot on row 1 of the tableau above', f=False, mt=0) +
        f'<div class="f" style="margin-top:16px">{tableau(RD[1][0], size=28, model="deg", label="Tableau after the first pivot")}</div>' +
        nstep(2, lead('A positive step: corner (2, 0), z = 30. But s₃ = 0 is basic: the solution is degenerate.', style='font-size:32px'), mt=16),
        'justify-content:flex-start'), 'Notes p. 34, worked out.', '34'))
    for k in (1, 2):
        T, e, r, ops = RD[k]; nxt = RD[k + 1][0]
        extra = (nstep(3, lead('Optimal: (x₁, x₂) = (1, 3), z* = 45. Check: 1 ≤ 2, 3 ≤ 3, 3 + 3 = 6 ≤ 6.', style='font-size:28px'), mt=10) if k == 2 else '')
        out.append(pivot_pair(S7, 'Degenerate pivot: the run', f'Example · pivot {k + 1} of 3', T, e, r, ops, nxt, 'deg', dnotes[k],
                              ['', 'Notes p. 34, worked out. The basis changes; the point (2,0) does not.',
                               'Notes p. 34, worked out. Checked by a solver: (1,3), z = 45.'][k], '34', 25, extra))
    out.append(slide(S7, 'Cycling and anti-cycling rules', stage(
        '<div style="display:grid;grid-template-columns:1fr 640px;gap:40px;align-items:center"><div>' +
        tbox('Cycling', '<p>A degenerate pivot leaves z unchanged. A run of them can return to an earlier basis and repeat forever.</p>') +
        tbox('Bland’s rule', '<p>Fix a variable order. Enter the first variable with a negative row-0 entry. On a minimum-ratio tie, the first basic variable leaves. No basis repeats.</p>', True, True, 'margin-top:20px') +
        tbox('Perturbation', '<p>Add symbolic ε, ε², … to the right-hand sides (the lexicographic rule). Ratio ties disappear.</p>', f=True, style='margin-top:20px') +
        '</div>' + figs.cycle() + '</div>'), 'Notes p. 34. Two standard anti-cycling rules: Bland’s smallest-index rule, and perturbing the right-hand sides (or its exact form, the lexicographic rule). Cycling is rare in practice.', '34'))
    TU = Tab.start([1, 1], [[-1, 1], [1, -2]], [1, 2])
    RU = run(TU, [('x_1', None)])
    u1 = RU[1][0]
    out.append(slide(S7, 'Unbounded programs', stage(
        '<div style="display:grid;grid-template-columns:1fr 700px;gap:36px;align-items:center"><div>' +
        lp('z = x_1 + x_2', ['{-x_1} + x_2 \\le 1', 'x_1 - 2x_2 \\le 2', 'x \\ge 0']) + lead('One pivot (x₁ in, ratio 2 ÷ 1 = 2, s₂ out) gives:', style='font-size:30px') +
        f'<div style="margin-top:14px">{tableau(u1, "x_2", None, True, 28, "unb", "Tableau with x2 entering and no positive entry in its column")}</div>' +
        nstep(1, lead('x₂ enters (−3). Its column (−1, −2) has no positive entry: no row limits it.', style='font-size:30px'), mt=14) +
        nstep(2, M('s_1=3+x_2,\\ \\ x_1=2+2x_2,\\ \\ z=2+3x_2\\to\\infty', 38), 'every basic variable grows; none reaches 0', mt=10) +
        '</div>' + figs.unb(700, 560) + '</div>'), 'Notes p. 35. Checked by a solver: unbounded. In a minimization the objective can fall without limit in the same way; a solver stops with the status unbounded, which usually signals a missing constraint.', '35'))
    TU2 = Tab.start([1, 2], [[1, -1], [1, 0]], [2, 4])
    pan = panel('EXTRA EXAMPLE', lp('z = x_1 + 2x_2', ['x_1 - x_2 \\le 2', 'x_1 \\le 4', 'x_1,\\ x_2 \\ge 0']),
                [('a', 'Run the first step of the tableau.', True), ('b', 'What is missing from the model?', True)])
    sol = solv('SOLUTION', [
        tableau(TU2, 'x_2', None, True, 26, 'unb2', 'First tableau with x2 entering and no positive entry'),
        nstep(1, lead('x₂ enters (−2). Its column (−1, 0) has no positive entry: unbounded at the first step.', style='font-size:28px'), mt=14),
        nstep(2, M('s_1=2+x_2,\\ s_2=4,\\ z=2x_2\\to\\infty', 36), mt=10),
        nstep(3, lead('No constraint limits x₂ from above. Check the model for a missing demand limit, resource limit or other assumption.', style='font-size:28px'), mt=10)])
    out.append(example(S7, 'Spotting an unbounded model', 'Extra example', pan, sol, 'Extra example, added. Checked by a solver: unbounded.'))
    out.append(slide(S7, 'Multiple optimal solutions', stage(
        '<div style="display:grid;grid-template-columns:1fr 700px;gap:36px;align-items:center"><div>' +
        f'<div>{tableau(RT[2][0], "s_1", RT[2][2], True, 26, "tie", "Optimal tableau with a zero under the nonbasic s1")}</div>' +
        nstep(1, lead('Back to z = 10x₁ + 10x₂ on the traffic mix. Optimal: no negative entry. But nonbasic s₁ has 0 in row 0.', style='font-size:30px'), mt=14) +
        nstep(2, lead('Enter s₁: ratios 2 ÷ 1 = 2, 1 ÷ 1 = 1; row x₂ has −1. s₂ leaves at s₁ = 1.', style='font-size:30px'), mt=10) +
        nstep(3, lead('New corner (1, 3) with z = 40 + 0 × 1 = 40: another optimum.', style='font-size:30px'), mt=10) +
        '</div>' + figs.mult(700, 560) + '</div>'), 'Notes p. 36. A zero entry gives another optimal corner when its ratio test allows a positive step.', '36'))
    out.append(slide(S7, 'An optimal edge', stage(
        nstep(1, opslead(RT[2][3], 32), 'the pivot of the previous slide', f=False, mt=0) +
        f'<div class="f" style="margin-top:16px">{tableau(RT[3][0], size=28, model="tie", label="The other optimal tableau")}</div>' +
        nstep(2, M('x=(1-\\lambda)(2,2)+\\lambda(1,3)=(2-\\lambda,\\ 2+\\lambda),\\quad 0\\le\\lambda\\le1', 38), 'the segment between the two optimal corners', mt=16) +
        nstep(3, M('z=10(2-\\lambda)+10(2+\\lambda)=40', 40), 'each such point lies on x₁ + x₂ = 4 with 1 ≤ x₁ ≤ 2 and 2 ≤ x₂ ≤ 3, so it is feasible; the same z for every λ'),
        'justify-content:flex-start'), 'Notes p. 36. The planner may pick any point on the edge for other reasons.', '36'))
    rows = [('Row 0 has no negative entry', 'optimal'), ('… and a nonbasic column has 0 in row 0', 'maybe more optima'),
            ('Two columns tie for most negative', 'pick either'), ('Two rows tie for the minimum ratio', 'degenerate next solution'),
            ('Minimum ratio is 0', 'degenerate pivot: z unchanged'), ('Negative row-0 entry, no positive entry below it', 'unbounded')]
    tbl = ('<table class="tbl" style="font-size:32px;line-height:1.6;background:#FFFFFF"><tr><th>What the tableau shows</th><th>Meaning</th></tr>' +
           ''.join(f'<tr><td>{a}</td><td>{b}</td></tr>' for a, b in rows) + '</table>')
    out.append(slide(S7, 'Summary', stage(tbl), 'Summary of Section 7.', '33–36', 'dark'))
    return out

def chapter_summary():
    return slide('Summary', 'Chapter summary', stage('<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:26px">' +
        card('Corners', lead('If an optimum exists and the region has a corner, some corner is optimal. A corner with no improving edge is optimal.', style='font-size:30px')) +
        card('Slack form', lead('Equations with slacks; df variables nonbasic at 0; a BFS is a feasible corner.', style='font-size:30px'), 'red') +
        card('Entering', lead('Usually the most negative entry of row 0. Bland’s rule (smallest eligible index) prevents cycling.', style='font-size:30px'), 'gold') +
        card('Leaving', M('\\min_{a_{iq}>0}\\ b_i/a_{iq}', 40), 'gold') +
        card('Stop', lead('No negative entry in row 0: optimal. A negative entry with no positive entry below: unbounded.', style='font-size:30px')) +
        card('Special cases', lead('Ties, degeneracy (Bland’s rule), unbounded columns, zero reduced costs.', style='font-size:30px'), 'red') +
        '</div>'), 'Summary of Chapter 3.', '1–36', 'dark')
