"""Ch. 5 slides, Section 5: binary programs and the Balas additive algorithm."""
from common import *

S5 = 'Binary Programs and the Balas Algorithm'
B = D.BAL
C, AA, BB = B['c'], B['A'], B['b']

def vec(s): return '(' + ','.join(s) + ')'
def lhs(i, x, A=AA): return sum(A[i][j] * int(x[j]) for j in range(len(x)))
def reach_terms(i, fix, A=AA):
    """fixed part and the positive free coefficients of row i."""
    fixed = sum(A[i][j] * int(fix[j]) for j in range(len(fix)))
    pos = [A[i][j] for j in range(len(fix), len(A[i])) if A[i][j] > 0]
    return fixed, pos

def rowcheck(x, A=AA, b=BB):
    """Row values of a proposal as TeX: '(1)\\ 6\\ge2 ...'."""
    parts = []
    for i in range(len(A)):
        v = lhs(i, x, A); okk = v >= b[i]
        parts.append(f'({i + 1})\\ {v}{"\\ge" if okk else "<"}{b[i]}')
    return ',\\ \\ '.join(parts)

def reach_tex(i, fix, A=AA, b=BB):
    fixed, pos = reach_terms(i, fix, A)
    tot = fixed + sum(pos)
    terms = f'{fixed}' + ''.join(f'+{p}' for p in pos)
    return f'\\text{{row }}{i + 1}:\\ {terms}={tot}{"\\ge" if tot >= b[i] else "<"}{b[i]}'

def model_tex(size=34):
    return M('\\begin{aligned}\\min\\ z&=3x_1+5x_2+6x_3+9x_4+10x_5+10x_6\\\\(1)\\ \\ -2x_1+6x_2-3x_3+4x_4+x_5-2x_6&\\ge 2\\\\'
             '(2)\\ \\ -5x_1-3x_2+x_3+3x_4-2x_5+x_6&\\ge -2\\\\(3)\\ \\ 5x_1-x_2+4x_3-2x_4+2x_5-x_6&\\ge 3\\\\x_j&\\in\\{0,1\\}\\end{aligned}', size)

BW = 820
def bview(k, ring=None, T=D.BALT, w=BW, h=560):
    return bal_view(T, k, w=w, h=h, ring=ring, bw=92, fs=19)

def sec5():
    out = [opener(5, S5, p='23–33')]
    out.append(slide(S5, 'Binary integer programs', stage(grid('1fr 1fr',
        '<div>' + L('A <b>binary integer program</b> (BIP) has a linear objective, linear constraints, and variables that are 0 or 1.', 34) +
        li('Select a link or not; switch a relay on or not; route a flow over a path or not.', True, 32) +
        li('Many integer models can be rewritten with binary variables only.', True, 32) +
        li('The Balas additive algorithm solves a BIP by branch and bound with additions and comparisons only: no LP is solved.', True, 32) + '</div>' +
        '<div>' + tbox('Binary expansion', '<p>An integer 0 ≤ x ≤ 7 is written with three binaries:</p>' + M('x=y_1+2y_2+4y_3', 40), sm=True) +
        nstep(1, M('x=5:\\ \\ y=(1,0,1),\\ \\ 1+0+4=5', 36), 'each integer value has exactly one binary code', mt=18) +
        illus('switches', 'A network of a data center, routers and cell towers; switched-on links are solid lines, switched-off links are dashed and grey', 440, style='margin:22px auto 0;width:440px') + '</div>', align='start')),
        'Notes p. 23. The algorithm is named after Egon Balas (1965).', '23'))
    out.append(slide(S5, 'The form the Balas algorithm needs', stage(
        lp('z=\\textstyle\\sum_{j=1}^{n}c_jx_j', ['\\textstyle\\sum_{j=1}^{n}a_{ij}x_j\\ge b_i,\\ \\ i=1,\\dots,m', 'x_j\\in\\{0,1\\}'], 36, 'min') +
        L('n variables, m rows; ' + m('c_j') + ' is a cost, ' + m('a_{ij}') + ' a row coefficient, ' + m('b_i') + ' a right-hand side.', 28, 10) +
        grid('1fr 1fr', tbox('1. Minimize', '<p>The objective is a minimization.</p>', sm=True) +
             tbox('2. Rows of type ≥', '<p>Every constraint is written as ≥.</p>', sm=True) +
             tbox('3. Binary variables', '<p>Every ' + m('x_j\\in\\{0,1\\}') + '.</p>', sm=True) +
             tbox('4. Ordered costs', '<p>' + m('0\\le c_1\\le c_2\\le\\cdots\\le c_n') + ': nonnegative, cheapest first.</p>', True, sm=True), gap=24, align='start', style='margin-top:24px') +
        ann('Why: with c ≥ 0, setting a variable to 0 never raises the cost, so the all-zero vector has the least cost, before the rows are checked.', 'margin-top:22px', True),
        'justify-content:flex-start'), 'Notes p. 24. The next slide shows how any binary program is brought to this form.', '24'))
    out.append(slide(S5, 'Bringing a program to Balas form', stage(
        nstep(1, M('\\max z\\ \\longrightarrow\\ \\min\\,(-z)', 40), 'the same plans are optimal', f=False, mt=0) +
        nstep(2, M('\\textstyle\\sum_j a_{ij}x_j\\le b_i\\ \\longrightarrow\\ \\sum_j(-a_{ij})x_j\\ge -b_i', 40), 'multiply by −1; an equality becomes one ≤ row and one ≥ row') +
        nstep(3, M('c_j<0:\\ \\ x_j=1-x_j^{\\prime},\\qquad c_jx_j=c_j-c_jx_j^{\\prime}', 40), 'the new cost −c_j > 0; keep the constant c_j and add it back when z is reported') +
        nstep(4, M('a_{ij}x_j=a_{ij}-a_{ij}x_j^{\\prime}', 40), 'in each row: the right-hand side becomes b_i − a_ij') +
        nstep(5, L('Renumber the variables by cost, cheapest first.', 34)) +
        ann('Common error: forgetting to renumber after the conversion. The variable with the smallest cost must come first.', 'margin-top:18px', True),
        'justify-content:flex-start'), 'Notes p. 24. The complement x′ = 1 − x is again binary.', '24'))
    pan = panel('EXTRA EXAMPLE', m('\\max z=4x_1+x_2-3x_3') + ' subject to ' + m('2x_1+x_2+3x_3\\le3') + ', ' + m('x_1-x_2+2x_3\\ge1') + ', ' + m('x_j\\in\\{0,1\\}') + '.',
                [('a', 'Bring the program to Balas form.', True), ('b', 'Rename the variables cheapest first.', True)])
    sol = solv('SOLUTION', [
        nstep(1, M('\\min w=-4x_1-x_2+3x_3,\\quad w=-z', 32), 'step 1', mt=0),
        nstep(2, M('x_1=1-y_1,\\ x_2=1-y_2:\\ \\ w=4y_1+y_2+3x_3-5', 32), 'step 3: −4 and −1 are negative', mt=12),
        nstep(3, M('-2x_1-x_2-3x_3\\ge-3\\ \\Rightarrow\\ 2y_1+y_2-3x_3\\ge 0', 32), 'step 2, then substitute: −2 − 1 moves right', mt=12),
        nstep(4, M('(1-y_1)-(1-y_2)+2x_3\\ge1\\ \\Rightarrow\\ -y_1+y_2+2x_3\\ge1', 32), 'row 2 is already ≥', mt=12),
        nstep(5, M('u_1=y_2,\\ u_2=x_3,\\ u_3=y_1:\\ \\min\\ u_1+3u_2+4u_3-5', 32), 'costs 1 ≤ 3 ≤ 4', mt=8),
        nstep(6, M('u_1-3u_2+2u_3\\ge0,\\ \\ u_1+2u_2-u_3\\ge1,\\ \\ u_j\\in\\{0,1\\}', 30), 'the rows in the new names; solved later in this section', mt=8)])
    out.append(example(S5, 'A conversion (1/2)', 'Extra example', pan, sol, 'Extra example, added. The rows in u: u₁ − 3u₂ + 2u₃ ≥ 0 and u₁ + 2u₂ − u₃ ≥ 1.'))
    out.append(slide(S5, 'Branching and the bound in Balas', stage(grid('1fr 1fr',
        '<div>' + L('Variables are fixed in their order. At level N the node fixes ' + m('x_N') + ': one child takes ' + m('x_N=1') + ', the other ' + m('x_N=0') + '.', 32) +
        L('Each node proposes one cheap completion, its <b>proposal</b>. Its cost is the bound b.', 32, 14) +
        nstep(1, M('x_N=1:\\ \\text{free }=0,\\ \\ b=\\textstyle\\sum_{j\\le N}c_jx_j', 32), 'with c ≥ 0 no completion is cheaper', mt=16) +
        nstep(2, M('x_N=0,\\ N<n:\\ x_{N+1}=1,\\ b=\\textstyle\\sum_{j\\le N}c_jx_j+c_{N+1}', 26), 'other free variables 0; if N = n the plan is complete and is tested as it is', mt=14) + '</div>' +
        '<div>' + tbox('The 0-child and the next variable', '<p>Its all-zero completion is the proposal of an ancestor. That proposal was infeasible, or the ancestor would not have been branched. So some free variable must be 1. The cheapest one is ' + m('x_{N+1}') + ', by the cost order.</p>', sm=True) +
        tbox('Example', '<p>Costs 3, 5, 6, 9, 10, 10. Node (1, 0): proposal (1, 0, 1, 0, 0, 0), b = 3 + 6 = 9.</p>', True, True, 'margin-top:18px', sm=True) + '</div>', align='start')),
        'Notes p. 25. Every completion of the 0-child, except the infeasible all-zero one, costs at least b, so the bound is optimistic.', '25'))
    out.append(slide(S5, 'Three tests at a node', stage(grid('1fr 1fr',
        '<div>' + nstep(1, L('<b>Bound.</b> If b is not below the incumbent: prune.', 32), f=False, mt=0) +
        nstep(2, L('<b>Feasible.</b> If the proposal meets every row: it is the cheapest feasible completion of the node. Fathom; new incumbent.', 32)) +
        nstep(3, L('<b>Impossible.</b> If some row cannot reach ' + m('b_i') + ' even at its best: prune.', 32)) +
        M('\\text{fixed part}+\\textstyle\\sum_{j\\ \\text{free}}\\max(a_{ij},0)<b_i', 38, 'f') +
        nstep(4, L('Otherwise branch on the next variable.', 32)) + '</div>' +
        '<div>' + tbox('Order of the search', '<p>Depth-first. Of the two children, the one with the smaller bound goes first; on a tie, the 1-child.</p>', sm=True) +
        tbox('Example', '<p>Row 2 is −5x₁ − 3x₂ + x₃ + 3x₄ − 2x₅ + x₆ ≥ −2. At node (1, 1) its best value is −5 − 3 + 1 + 3 + 1 = −3 &lt; −2: impossible.</p>', True, True, 'margin-top:18px', sm=True) + '</div>', align='start')),
        'Notes p. 25. “Infeasible proposal” and “impossible node” differ: if the proposal is infeasible, the impossibility test decides; the node is branched only if it passes.', '25'))
    # --- the worked program
    out.append(slide(S5, 'The worked program and its root', stage(grid('1fr ' + str(BW) + 'px',
        '<div>' + model_tex(26) +
        nstep(1, L('2⁶ = 64 binary plans. The costs are already in order 3 ≤ 5 ≤ 6 ≤ 9 ≤ 10 ≤ 10.', 28), mt=14) +
        nstep(2, M('\\text{root: }(0,0,0,0,0,0),\\ b=0:\\ ' + rowcheck('000000'), 28), 'rows 1 and 3 fail', mt=10) +
        nstep(3, M(reach_tex(0, '') + ',\\ \\ ' + reach_tex(2, ''), 28), 'neither row rules the node out: branch on x₁', mt=10) +
        '</div>' + bview(0, ring=0), align='start')), 'Notes p. 26. Row 2 holds at the root (0 ≥ −2).', '26'))
    out.append(slide(S5, 'The two children of the root', stage(grid('1fr ' + str(BW) + 'px',
        '<div>' + nstep(1, M('x_1=1:\\ (1,0,0,0,0,0),\\ b=3', 34), 'the 1-child adds nothing', f=False, mt=0) +
        nstep(2, M('x_1=0:\\ (0,1,0,0,0,0),\\ b=5', 34), 'the 0-child adds x₂, the next cheapest', mt=12) +
        nstep(3, L('3 &lt; 5, so node 1 (x₁ = 1) is visited first.', 30), mt=12) +
        nstep(4, M(rowcheck('100000'), 30), 'node 1: rows 1 and 2 fail', mt=12) +
        nstep(5, M(reach_tex(0, '1') + ',\\ \\ ' + reach_tex(1, '1'), 28), 'each row can still be met on its own: branch on x₂', mt=12) +
        '</div>' + bview(1, ring=1), align='start')), 'Notes p. 27. Node 2 waits as a bud node.', '27'))
    out.append(slide(S5, 'Under x₁ = 1: nodes 3 and 4', stage(grid('1fr ' + str(BW) + 'px',
        '<div>' + nstep(1, M('3\\ (1,1):\\ (1,1,0,0,0,0),\\ b=8', 32), 'smaller bound: visited first', f=False, mt=0) +
        nstep(2, M(rowcheck('110000'), 30), 'row 2 fails', mt=10) +
        nstep(3, M(reach_tex(1, '11'), 32), 'impossible: node 3 is pruned', mt=10) +
        nstep(4, M('4\\ (1,0):\\ (1,0,1,0,0,0),\\ b=9', 32), 'the 0-child adds x₃', mt=14) +
        nstep(5, M(rowcheck('101000'), 30), 'rows 1 and 2 fail', mt=10) +
        nstep(6, M(reach_tex(0, '10') + ',\\ \\ ' + reach_tex(1, '10'), 28), 'possible: branch on x₃', mt=10) +
        '</div>' + bview(4, ring=4), align='start')), 'Notes p. 28. Node 3 has bound 8 but no completion meets row 2.', '28'))
    out.append(slide(S5, 'Under (1, 0): the first incumbent', stage(grid('1fr ' + str(BW) + 'px',
        '<div>' + nstep(1, M('5\\ (1,0,1):\\ (1,0,1,0,0,0),\\ b=9', 32), 'the same proposal as its parent', f=False, mt=0) +
        nstep(2, M(reach_tex(0, '101'), 32), 'impossible: node 5 is pruned', mt=10) +
        nstep(3, M('6\\ (1,0,0):\\ (1,0,0,1,0,0),\\ b=3+9=12', 32), 'the 0-child adds x₄', mt=14) +
        nstep(4, M('-2+4=2\\ge2,\\ \\ -5+3=-2\\ge-2,\\ \\ 5-2=3\\ge3', 30), 'every row holds', mt=10) +
        tbox('Incumbent', '<p>Node 6 is fathomed: the plan (1, 0, 0, 1, 0, 0) with z = 12 is the first incumbent. The whole branch x₁ = 1 is now closed.</p>', True, True, 'margin-top:16px', sm=True) +
        '</div>' + bview(6, ring=6), align='start')), 'Notes p. 29. Each row of node 6 holds with equality.', '29'))
    out.append(slide(S5, 'Under x₁ = 0: nodes 7 and 8', stage(grid('1fr ' + str(BW) + 'px',
        '<div>' + nstep(1, M('2\\ (0):\\ b=5<12;\\ \\ ' + rowcheck('010000'), 28), 'rows 2 and 3 fail', f=False, mt=0) +
        nstep(2, M(reach_tex(1, '0') + ',\\ \\ ' + reach_tex(2, '0'), 28), 'possible: branch on x₂', mt=10) +
        nstep(3, M('7\\ (0,1):\\ (0,1,0,0,0,0),\\ b=5', 32), 'the 1-child keeps its parent’s proposal', mt=14) +
        nstep(4, M('8\\ (0,0):\\ (0,0,1,0,0,0),\\ b=6', 32), 'the 0-child adds x₃', mt=10) +
        nstep(5, M('7:\\ ' + reach_tex(1, '01') + ',\\ \\ ' + reach_tex(2, '01'), 26), 'node 7 (smaller bound) is possible: branch on x₃', mt=10) +
        '</div>' + bview(7, ring=7), align='start')), 'Notes p. 30. Neither child of node 2 is pruned. Both enter the bud list; node 7 is visited first while node 8 waits.', '30'))
    out.append(slide(S5, 'Under (0, 1): a better incumbent', stage(grid('1fr ' + str(BW) + 'px',
        '<div>' + nstep(1, M('9\\ (0,1,1):\\ (0,1,1,0,0,0),\\ b=5+6=11<12', 32), 'smaller bound: visited first', f=False, mt=0) +
        nstep(2, M('6-3=3\\ge2,\\ \\ -3+1=-2\\ge-2,\\ \\ -1+4=3\\ge3', 30), 'every row holds: fathomed', mt=10) +
        tbox('New incumbent', '<p>z = 11 &lt; 12: the plan (0, 1, 1, 0, 0, 0) replaces (1, 0, 0, 1, 0, 0).</p>', True, True, 'margin-top:14px', sm=True) +
        nstep(3, M('10\\ (0,1,0):\\ (0,1,0,1,0,0),\\ b=5+9=14\\ge11', 32), 'pruned by bound before any row is tested', mt=16) +
        '</div>' + bview(10, ring=9), align='start')), 'Notes p. 31.', '31'))
    out.append(slide(S5, 'Under (0, 0): nodes 11 to 14', stage(grid('1fr ' + str(BW) + 'px',
        '<div>' + nstep(1, M('8\\ (0,0):\\ b=6<11;\\ \\ ' + reach_tex(0, '00'), 28), 'row 1 fails (−3 &lt; 2) but can still hold: branch on x₃', f=False, mt=0) +
        nstep(2, M('11\\ (0,0,1):\\ (0,0,1,0,0,0),\\ b=6;\\ \\ (1)\\ -3<2', 28), 'row 1 fails; rows 2 and 3 hold (1 ≥ −2, 4 ≥ 3)', mt=10) +
        nstep(3, M(reach_tex(0, '001'), 28), 'possible: branch on x₄', mt=8) +
        nstep(4, M('13\\ (0,0,1,1):\\ b=6+9=15\\ge11', 30), 'pruned by bound', mt=10) +
        nstep(5, M('14\\ (0,0,1,0):\\ (0,0,1,0,1,0),\\ b=6+10=16\\ge11', 30), 'pruned by bound', mt=10) +
        nstep(6, M('12\\ (0,0,0):\\ (0,0,0,1,0,0),\\ b=9<11;\\ \\ (3)\\ -2<3', 26), 'proposal fails row 3', mt=10) +
        nstep(7, M(reach_tex(2, '000'), 28), 'impossible: pruned', mt=8) +
        '</div>' + bview(12), align='start')), 'Notes pp. 32–33. Node 12 proposes (0,0,0,1,0,0); its row 3 can reach only 2 (x₅ = 1).', '32–33'))
    rows = []
    res = {'bud': 'branch', 'feasible': 'feasible', 'impossible': 'impossible', 'bound': 'bound'}
    for (i, p, fix, prop, bd, br, st, imp) in D.BALT:
        what = res[st] + (f': row {imp}' if st == 'impossible' else '') + (f' ({bd} ≥ 11)' if st == 'bound' else '') + (f', z = {bd}' if st == 'feasible' else '')
        rows.append([f'{i}: ' + (vec(fix) if fix else 'root'), vec(prop), str(bd), ', '.join(map(str, br)) or 'none', what])
    out.append(slide(S5, 'The Balas search as a table, and a check', stage(grid('1.35fr 1fr',
        tbl(['Node: fixed', 'Proposal', 'b', 'Rows the proposal breaks', 'Result'], rows, 22, 'All 15 nodes of the Balas search') +
        '<div>' + nstep(1, L('15 nodes instead of 64 plans. No LP was solved: only sums and comparisons.', 30), f=False, mt=0) +
        nstep(2, M('x^{*}=(0,1,1,0,0,0),\\ \\ z^{*}=5+6=11', 36), mt=14) +
        nstep(3, L('Check: listing all 64 plans gives four feasible ones: 011000 → 11, 100100 → 12, 001110 → 25, 011110 → 30. The minimum 11 is unique.', 28), mt=14) +
        ann('Nodes 10, 13 and 14 are pruned by bound; their rows were never tested in the search and are listed only as a check.', 'margin-top:16px', True) + '</div>', align='start')),
        'Notes pp. 26–33. The node numbers give the order of creation; the visit order is 0, 1, 3, 4, 5, 6, 2, 7, 9, 10, 8, 11, 13, 14, 12.', '26–33'))
    # conversion example, solved
    pan = panel('EXTRA EXAMPLE', 'The converted program: ' + m('\\min\\ u_1+3u_2+4u_3-5') + ', ' + m('u_1-3u_2+2u_3\\ge0') + ', ' + m('u_1+2u_2-u_3\\ge1') + ', ' + m('u_j\\in\\{0,1\\}') + '.',
                [('a', 'Run the Balas algorithm on ' + m('q=u_1+3u_2+4u_3') + '; then ' + m('w=q-5') + '.', True), ('b', 'Translate the answer back to x and z.', True)])
    sol = solv('SOLUTION', [
        nstep(1, M('\\text{root }(0,0,0):\\ b=0,\\ \\ (1)\\ 0\\ge0,\\ (2)\\ 0<1', 32), 'row 2 can reach 1 + 2 = 3: branch on u₁', mt=0),
        nstep(2, M('u_1=1:\\ (1,0,0),\\ b=1;\\ \\ 1\\ge0,\\ 1\\ge1', 32), 'feasible: incumbent q = 1, so w = −4', mt=12),
        nstep(3, M('u_1=0:\\ (0,1,0),\\ b=3\\ge1', 32), 'pruned by bound', mt=12),
        nstep(4, M('u=(1,0,0):\\ x_2=1-u_1=0,\\ x_3=u_2=0,\\ x_1=1-u_3=1', 32), mt=12),
        nstep(5, M('z=-w=-(q-5)=-(1-5)=4;\\ \\ \\text{check }4(1)+0-0=4', 32), 'listing the 8 plans of the original gives 4 too', mt=12)])
    out.append(example(S5, 'A conversion (2/2)', 'Extra example', pan, sol, 'Extra example, added. Rows of the original at x = (1, 0, 0): 2 ≤ 3 and 1 ≥ 1.'))
    # four-variable example
    T4 = D.BL4T
    def v4(k): return bal_view(T4, k, w=540, h=290, bw=92, fs=17, bh=44, pad=(8, 10, 8, 26))
    A4, b4 = D.BL4['A'], D.BL4['b']
    pan = panel('EXTRA EXAMPLE', m('\\min z=x_1+3x_2+4x_3+7x_4') + ', ' + m('(1)\\ -x_1+2x_2+4x_3-x_4\\ge2') + ', ' + m('(2)\\ 4x_1+x_2+x_3-2x_4\\ge3') + ', binary.',
                [('a', 'Evaluate the root and its children.', True), ('b', 'Follow the 1-child down to the first incumbent.', True)], long=True, fig=v4(5))
    sol = solv('SOLUTION', [
        nstep(1, M('\\text{root }(0,0,0,0):\\ 0<2,\\ 0<3', 30), 'row 1 can reach 6, row 2 can reach 6: branch', mt=0),
        nstep(2, M('x_1=1:\\ (1,0,0,0),\\ b=1;\\ \\ x_1=0:\\ (0,1,0,0),\\ b=3', 30), 'x₁ = 1 has the smaller bound: first; x₁ = 0 waits', mt=12),
        nstep(3, M('(1):\\ (1)\\ -1<2,\\ (2)\\ 4\\ge3', 30), 'row 1 can reach −1 + 2 + 4 = 5: branch on x₂', mt=12),
        nstep(4, M('(1,1):\\ (1,1,0,0),\\ b=4;\\ \\ (1)\\ 1<2', 30), 'can reach 1 + 4 = 5; (1, 0) with b = 5 waits', mt=12),
        nstep(5, M('(1,1,1):\\ (1,1,1,0),\\ b=8;\\ \\ 5\\ge2,\\ 6\\ge3', 30), 'feasible: incumbent 8', mt=12)])
    out.append(example(S5, 'A four-variable Balas run (1/2)', 'Extra example', pan, sol, 'Extra example, added. Depth-first, smaller bound first: the visit order is root, (1), (1, 1), (1, 1, 1).'))
    pan = panel('EXTRA EXAMPLE', 'Continue from the incumbent 8 found at (1, 1, 1).',
                [('a', 'Finish the search.', True), ('b', 'Check the answer by listing.', True)], fig=v4(2))
    sol = solv('SOLUTION', [
        nstep(1, M('(1,1,0):\\ (1,1,0,1),\\ b=1+3+7=11\\ge8', 30), 'pruned by bound', mt=0),
        nstep(2, M('(1,0):\\ (1,0,1,0),\\ b=5<8', 30), 'the bud node left from before', mt=12),
        nstep(3, M('(1)\\ -1+4=3\\ge2,\\ \\ (2)\\ 4+1=5\\ge3', 30), 'feasible: new incumbent 5', mt=12),
        nstep(4, M('(0):\\ (0,1,0,0),\\ b=3<5;\\ \\ (2)\\ 1<3;\\ \\ 0+1+1=2<3', 28), 'the proposal fails row 2, and row 2 cannot reach 3: pruned', mt=12),
        nstep(5, M('x^{*}=(1,0,1,0),\\ z^{*}=5', 32), '7 nodes. Listing: 1010 → 5, 1110 → 8, 1011 → 12, 1111 → 15; the other 12 plans break a row', mt=12)])
    out.append(example(S5, 'A four-variable Balas run (2/2)', 'Extra example', pan, sol, 'Extra example, added. Depth-first found 8 first; the better plan 5 waited in the other branch.'))
    out.append(slide(S5, 'Summary', stage(grid('1fr 1fr 1fr',
        card('Form', L('min, rows ≥, binary, 0 ≤ c₁ ≤ … ≤ cₙ. Complement a variable with a negative cost.', 30)) +
        card('Proposal', L('1-child: free variables 0. 0-child: the next variable 1, if one is left.', 30), 'red') +
        card('Bound', L('The cost of the proposal; no feasible completion is cheaper.', 30), 'gold') +
        card('Tests', L('Bound ≥ incumbent; proposal feasible; row impossible.', 30)) +
        card('Impossible', M('\\text{fixed}+\\textstyle\\sum_{j\\ \\text{free}}\\max(a_{ij},0)<b_i', 32), 'red') +
        card('Result', L('15 nodes for 64 plans; optimum (0, 1, 1, 0, 0, 0), z = 11.', 30), 'gold'), gap=26)), 'Summary of Section 5.', '23–33', 'dark'))
    return out
