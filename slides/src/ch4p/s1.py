"""Ch. 4 slides: cover, contents and Section 1 (what makes a program general)."""
from common import *

def cover():
    return ('<section class="slide cover" data-p="">\n <div style="flex:1;display:grid;grid-template-columns:1fr auto;align-items:center">\n  <div>\n'
            '   <p class="cv-eb">EE 512 &nbsp;•&nbsp; Optimization for Communication Networks</p>\n'
            '   <svg width="200" height="8" aria-label="Accent rule" style="display:block;margin:36px 0 52px"><rect width="200" height="8" fill="#C8102E"/></svg>\n'
            '   <p class="cv-ch">CHAPTER 4</p>\n   <p class="cv-t" style="margin-top:18px">Solving General Linear Programs</p>\n  </div>\n  <p class="bignum">4</p>\n </div>\n'
            ' <div class="cv-band"><p><b>Dr. Huseyin Ugur Yildiz</b> &nbsp;·&nbsp; reading: Chinneck, <i>Practical Optimization: A Gentle Introduction</i>, Chapters 5–7</p></div>\n <aside>Cover of the Chapter 4 deck.</aside>\n</section>\n')

def contents():
    Lc = [S1, S2, S3]; Rc = [S4, S5, S6]
    col = lambda xs, k0: '<div>' + ''.join(f'<p><b>{k0 + i}</b>{x}</p>' for i, x in enumerate(xs)) + '</div>'
    return slide('Contents', 'What this chapter covers', stage(
        f'<div class="toc" style="display:grid;grid-template-columns:1fr 1fr;gap:0 80px">{col(Lc, 1)}{col(Rc, 4)}</div>'),
        'Sections of Chapter 4. The conversions of pp. 15–16 are taught with the others in Section 1.')

def sec1():
    out = [opener(1, S1, p='2–5, 15–16')]
    out.append(slide(S1, 'Standard form and its starting corner', stage(two(
        tbox('Standard form', '<p>Maximize, every constraint of type ≤, every right-hand side b ≥ 0, every variable ≥ 0.</p>') +
        '<div class="f" style="margin-top:24px">' + lp('c^{\\mathsf T}x', ['Ax\\le b', 'x\\ge 0'], 38) + '</div>' + L('with data b ≥ 0', 30) +
        nstep(1, L('Add one slack per row: the slacks form the first basis.'), mt=20) +
        nstep(2, L('With x = 0 each slack equals its b ≥ 0, so the origin is a feasible corner.')),
        card('A general program may have', li('a minimization objective', size=34) + li('an equality row', True, 34) +
             li('a ≥ row', True, 34) + li('a negative right-hand side', True, 34) + li('a variable that may be negative', True, 34)) +
        ann('Each one is converted. Some leave the origin infeasible, and the slack basis is lost.', 'margin-top:20px', True)),
        'justify-content:flex-start'), 'Notes p. 2. The simplex method of Chapter 3 assumed standard form.', '2'))
    out.append(slide(S1, 'Why a feasible start is needed', stage(two(
        nstep(1, L('Each primal simplex pivot changes the basis and keeps a basic feasible solution, usually at an adjacent corner.'), 'the ratio test keeps every basic variable ≥ 0', f=False, mt=0) +
        nstep(2, L('So the method needs one basic feasible solution to begin with.')) +
        nstep(3, L('In standard form the slack basis at the origin gives it for free.')) +
        nstep(4, L('A general program may give no such start. The origin may break a row.')) +
        tbox('Plan of this chapter', '<p>Convert the program. Find a feasible corner first (Phase I). Then optimize the true objective from it (Phase II).</p>', True, True, 'margin-top:30px'),
        illus('start', 'A network region drawn among cell towers and a data center; a red path leads from a point outside the region to a flag on one of its corners', 640),
        '1fr 640px', 40, 'center'), 'justify-content:flex-start'), 'Notes p. 2.', '2'))
    # minimization
    out.append(slide(S1, 'Minimization as maximization', stage(
        lead('Minimizing f and maximizing −f give the same optimal plan. Only the sign of the optimal value changes.', style='font-size:34px') +
        nstep(1, M('f(x^{*})\\le f(x)\\ \\ \\text{for every feasible } x', 42), 'x* minimizes f', mt=16) +
        nstep(2, M('-f(x^{*})\\ge -f(x)\\ \\ \\text{for every feasible } x', 42), 'multiply by −1: the inequality turns over') +
        nstep(3, M('\\min f=-\\max\\,(-f),\\ \\ \\text{same } x^{*}', 42), 'so x* also maximizes −f') +
        nstep(4, M('\\min\\ z=12x_1+5x_2-7x_3\\ \\Longrightarrow\\ \\max\\ (-z)=-12x_1-5x_2+7x_3', 40), 'change the sign of every objective coefficient') +
        ann('The tableau row is labeled −z. At the end, z* is minus the RHS of that row.', 'margin-top:16px', True),
        'justify-content:flex-start'), 'Notes p. 3. The constraints do not change.', '3'))
    out.append(slide(S1, 'Two ways to handle a minimization', stage(two(
        card('Convert (used here)', L('Maximize −z with the usual rule: the most negative entry of row −z enters.') +
             L('Stop when row −z has no negative entry under a variable.', st='margin-top:12px') + L('Report z* = −(RHS of row −z).', st='margin-top:12px')),
        card('Keep the minimization', L('Row z comes from z − cᵀx = 0.') +
             L('The most positive entry enters.', st='margin-top:12px') + L('Stop when no entry of row z under a variable is positive.', st='margin-top:12px'), 'red', True)) +
        ann('With the same tie rule, both make the same pivots. We convert, so one set of rules serves every program.', 'margin-top:28px', True),
        'justify-content:flex-start'), 'Notes p. 3. The second rule is the mirror image of the first, not a harder method.', '3'))
    pan = panel('EXTRA EXAMPLE', (lp('z = 3x_1 + 2x_2', ['x_1 + x_2 \\ge 4', 'x_1 + 3x_2 \\ge 6', 'x_1,\\ x_2 \\ge 0'], sense='min')),
                [('a', 'Write the objective that the tableau maximizes.', True), ('b', 'A run ends with RHS −8 in row −z at x = (0, 4). Find z*.', True), ('c', 'Check the value.', True)])
    sol = solv('SOLUTION', [
        nstep(1, M('\\max\\ (-z)=-3x_1-2x_2', 42), 'change both signs; the two rows stay as they are', f=False, mt=0),
        nstep(2, M('-z^{*}=-8\\ \\Rightarrow\\ z^{*}=8', 42), 'the RHS of row −z is the value of −z'),
        nstep(3, M('z(0,4)=3(0)+2(4)=8', 42), 'substitute the plan into the original objective'),
        nstep(4, L('Common error: report −8 as the minimum cost. A cost of −8 is not even possible here.', 30))])
    out.append(example(S1, 'Reading a minimum', 'Extra example', pan, sol, 'Extra example, added. The model is the minimization of Chapter 2; Section 2 solves it in full.'))
    # equality
    out.append(slide(S1, 'Equality constraints', stage(two(
        lead('The running model: an access link carries video x₁ and data x₂ (units of 100 Mb/s). Now the link must be used to exactly its capacity.', style='font-size:32px') +
        M('\\begin{aligned}\\max\\ z&=15x_1+10x_2\\\\x_1&\\le 2\\\\x_2&\\le 3\\\\x_1+x_2&=4\\\\x_1,x_2&\\ge0\\end{aligned}', 42, 'f') +
        nstep(1, L('The feasible set is a segment, not an area.', 32), mt=14) +
        nstep(2, L('At the origin the equality reads 0 = 4: the origin is infeasible. An equality with right-hand side 0 would keep it.', 32), mt=10),
        figs.equality(), f'1fr {figs.W}px', 36, 'center')),
        'Notes p. 4. An equality with a nonzero right-hand side removes the origin.', '4'))
    out.append(slide(S1, 'No slack for an equality', stage(
        nstep(1, L('A slack measures the unused part of a ≤ limit. An equality has no unused part.'), f=False, mt=0) +
        nstep(2, M('x_1+x_2=4\\ \\text{has no basic variable at } x=0', 42), 'no column of the row is a unit column') +
        nstep(3, L('Add an artificial variable a₁ ≥ 0. It has no meaning in the model; it only gives the row a basic variable.')) +
        nstep(4, M('\\begin{aligned}x_1+s_1&=2\\\\x_2+s_2&=3\\\\x_1+x_2+a_1&=4\\end{aligned}', 42), 'first basis s₁ = 2, s₂ = 3, a₁ = 4') +
        nstep(5, L('A point solves the true rows only when a₁ = 0. Section 2 drives it to 0.')),
        'justify-content:flex-start'), 'Notes p. 5.', '5'))
    # >= rows
    out.append(slide(S1, 'A ≥ constraint takes a surplus variable', stage(two(
        tbox('Surplus variable', '<p>The amount by which a ≥ row is exceeded. It is subtracted and must stay ≥ 0.</p>') +
        nstep(1, M('\\begin{aligned}3x_1+5x_2&\\ge 20\\\\ \\iff\\ 3x_1+5x_2-s_1&=20,\\ \\ s_1\\ge0\\end{aligned}', 38), 's₁ = 3x₁ + 5x₂ − 20 is the excess', mt=18) +
        nstep(2, M('(4,3):\\ s_1=12+15-20=7\\ge0', 38), 'a point of the region has a nonnegative surplus', mt=12) +
        nstep(3, M('(0,0):\\ s_1=-20<0', 38), 'the origin is outside, so s₁ cannot be the first basic variable', mt=12),
        figs.geq(), f'1fr {figs.W}px', 36, 'center')),
        'Notes p. 15. Writing +s₁ instead of −s₁ would turn the row into a ≤ row.', '15'))
    out.append(slide(S1, 'A ≥ constraint also takes an artificial variable', stage(
        nstep(1, M('3x_1+5x_2-s_1=20', 44), 'the surplus form of the row', f=False, mt=0) +
        nstep(2, L('With x = 0 the row forces s₁ = −20. A basic variable must be ≥ 0, so s₁ cannot start the basis.')) +
        nstep(3, M('3x_1+5x_2-s_1+a_1=20', 44), 'add an artificial with coefficient +1') +
        nstep(4, L('Now a₁ = 20 at x = 0 and s₁ = 0. The row has a feasible starting basic variable.')) +
        tbox('Rule', '<p>A ≥ row gets a surplus (−1) and an artificial (+1). An = row gets an artificial only. A ≤ row gets a slack (+1).</p>', True, True, 'margin-top:28px'),
        'justify-content:flex-start'), 'Notes p. 15.', '15'))
    # negative rhs
    out.append(slide(S1, 'Negative right-hand sides', stage(two(
        nstep(1, M('-3x_1+2x_2\\le -12', 40), 'a ≤ row with b < 0', f=False, mt=0) +
        nstep(2, M('s=-12-(-3\\cdot0+2\\cdot0)=-12<0', 38), 'a slack at the origin would be negative', mt=12) +
        nstep(3, M('3x_1-2x_2\\ge 12', 40), 'multiply both sides by −1: the inequality turns over', mt=12) +
        nstep(4, M('3x_1-2x_2-s_1+a_1=12', 40), 'now b > 0: treat it as a ≥ row', mt=12) +
        ann('Multiply the whole row, every coefficient and b, and flip ≤ to ≥ (or ≥ to ≤). An equality stays an equality.', 'margin-top:16px', True),
        figs.negrhs(), f'1fr {figs.W}px', 36, 'center')),
        'Notes p. 16. The region keeps the points with 3x₁ − 2x₂ ≥ 12; the origin is not one of them.', '16'))
    # unrestricted
    out.append(slide(S1, 'Variables that may be negative', stage(
        lead('A variable without a sign limit is called unrestricted (free). The simplex tableau needs every variable ≥ 0, so write it as a difference.', style='font-size:34px') +
        nstep(1, M('x_j=x_j^{+}-x_j^{-},\\qquad x_j^{+}\\ge0,\\ x_j^{-}\\ge0', 44), mt=16) +
        nstep(2, M('x_j^{+}=\\max(x_j,0),\\quad x_j^{-}=\\max(-x_j,0)', 42), 'every real number splits this way: x = 3 gives (3, 0), x = −2 gives (0, 2)') +
        nstep(3, L('In each row and in z, replace the column Aⱼ of xⱼ by two columns: Aⱼ for xⱼ⁺ and −Aⱼ for xⱼ⁻.')) +
        nstep(4, L('The two columns are negatives of each other, so a basis never holds both. At a basic solution one of them is 0.')),
        'justify-content:flex-start'), 'Notes p. 2 names unrestricted variables; this is the standard substitution.', '2'))
    FREE_LP = lp('z = 2x_1 - x_2', ['x_1 \\le 3', 'x_1 + x_2 \\ge 1', 'x_1 \\ge 0,\\ x_2\\ \\text{unrestricted}'], 28)
    FREE_Q = ['Write the model with nonnegative variables only.', 'Find the optimum.', 'Read x₂⁺ and x₂⁻.']
    pan = panel('EXTRA EXAMPLE', FREE_LP, [(l, t, l in 'ab') for l, t in zip('abc', FREE_Q)])
    sol = solv('SOLUTION (a, b)', [
        nstep(1, lp('2x_1-x_2^{+}+x_2^{-}', ['x_1\\le3', 'x_1+x_2^{+}-x_2^{-}\\ge1', 'x_1,\\ x_2^{+},\\ x_2^{-}\\ge 0'], 32), 'substitute x₂ = x₂⁺ − x₂⁻', f=False, mt=0),
        nstep(2, M('x_2\\ge 1-x_1\\ \\Rightarrow\\ z\\le 2x_1-(1-x_1)=3x_1-1', 34), 'z falls as x₂ grows, so x₂ takes its lowest value', mt=16)])
    out.append(example(S1, 'An unrestricted variable (1/2)', 'Extra example', pan, sol, 'Extra example, added. Checked by a solver: (3, −2), z* = 8.'))
    pan = panel('EXTRA EXAMPLE', FREE_LP, [(l, t, l in 'bc') for l, t in zip('abc', FREE_Q)])
    sol = solv('SOLUTION (b, c)', [
        nstep(3, M('x_1=3:\\ z^{*}=8,\\ x_2=1-3=-2', 36), '3x₁ − 1 grows with x₁, and x₁ ≤ 3', f=False, mt=0),
        nstep(4, M('x_2^{+}=0,\\ x_2^{-}=2', 36), 'the basic solution', mt=10),
        nstep(5, L('Check: 3 ≤ 3; 3 + (−2) = 1 ≥ 1; z = 6 + 2 = 8.', 30), mt=10),
        f'<div style="margin-top:20px">{figs.free(w=540, h=230)}</div>'])
    out.append(example(S1, 'An unrestricted variable (2/2)', 'Extra example', pan, sol, 'Extra example, added. Checked by a solver: (3, −2), z* = 8.'))
    pan = panel('EXTRA EXAMPLE', (lp('z = x_1 + x_2', ['-3x_1 + 2x_2 \\le -12', 'x_1,\\ x_2 \\ge 0'], sense='min')),
                [('a', 'Convert the model to equation form for Phase I.', True), ('b', 'Find the optimum from the converted row.', True)])
    sol = solv('SOLUTION', [
        nstep(1, M('3x_1-2x_2\\ge 12', 38), 'multiply by −1 and flip', f=False, mt=0),
        nstep(2, lp(None, ['\\max\\ (-z)=-x_1-x_2', '3x_1-2x_2-s_1+a_1=12'], 34), 'surplus and artificial; Phase I drives a₁ from 12 to 0', mt=12),
        nstep(3, M('x_1\\ge 4+\\tfrac23 x_2\\ \\Rightarrow\\ z\\ge 4+\\tfrac53 x_2\\ge 4', 38), 'solve the row for x₁, then add x₂', mt=12),
        nstep(4, M('x^{*}=(4,0),\\ \\ z^{*}=4', 40), 'equality holds when x₂ = 0 and x₁ = 4', mt=12),
        nstep(5, L('Check: −3(4) + 2(0) = −12 ≤ −12.', 30), mt=12)])
    out.append(example(S1, 'Converting a negative right-hand side', 'Extra example', pan, sol, 'Extra example, added. Checked by a solver: (4, 0), z* = 4.'))
    pan = panel('EXTRA EXAMPLE', (lp(None, ['x_1 + x_2 \\le 8', 'x_1 - x_2 \\ge 1', 'x_1 + 2x_2 = 6', '-x_1 + x_2 \\le -2'])),
                [('a', 'Which rows need an artificial variable?', True), ('b', 'How many slack, surplus and artificial variables are added?', True)])
    sol = solv('SOLUTION', [
        nstep(1, L('Row 4 has b < 0: multiply by −1 to get x₁ − x₂ ≥ 2.', 32), f=False, mt=0),
        nstep(2, L('Row 1 (≤): one slack. It starts the basis.', 32), mt=16),
        nstep(3, L('Rows 2 and 4 (≥): one surplus and one artificial each.', 32), mt=16),
        nstep(4, L('Row 3 (=): one artificial.', 32), mt=16),
        nstep(5, L('Total: 1 slack, 2 surpluses, 3 artificials. The first basis is the slack and the three artificials.', 32), mt=16)])
    out.append(example(S1, 'Counting the added variables', 'Extra example', pan, sol, 'Extra example, added.'))
    out.append(slide(S1, 'Common errors in conversion', stage(
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:30px 36px">' +
        tbox('Common error', '<p>Give a ≥ row a slack with +1. The row then says the opposite limit. The surplus is subtracted.</p>') +
        tbox('Common error', '<p>Multiply a row by −1 and keep its inequality direction. The direction of the inequality must turn over.</p>', f=True) +
        tbox('Common error', '<p>Report the final value of max(−z) as z*. The minimum is its negative.</p>', f=True) +
        tbox('Common error', '<p>Leave out the artificial of an equality row. The row then has no basic variable, and the tableau is not in proper form.</p>', f=True) + '</div>',
        'justify-content:flex-start'), 'Errors students make when they convert by hand.', '3–5, 15–16'))
    out.append(summary(S1, [
        ('Minimization', M('\\min z=-\\max(-z)', 42)),
        ('Rows', L('≤: slack. ≥: surplus and artificial. =: artificial.', 32)),
        ('Negative b', L('Multiply the row by −1 and flip the inequality.', 32)),
        ('Free variable', M('x_j=x_j^{+}-x_j^{-}', 42))], 'Summary of Section 1.', '2–5, 15–16'))
    return out
