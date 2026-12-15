"""Ch. 6b slides: Section 3 (transportation) and Section 4 (assignment)."""
from kit import *
import figs
from data import *
from s1 import secsum

S3, S4 = 'The Transportation Problem', 'The Assignment Problem'
NA = '–'

def costtab(c, rows, cols, size=28, on=()):
    """Cost table; None is a pair that is not allowed; on: cells (i, j) to mark."""
    body = [[f'<b>{rows[i]}</b>'] + [('<span class="on">' if (i, j) in on else '') + (NA if v is None else str(v)) + ('</span>' if (i, j) in on else '') for j, v in enumerate(r)] for i, r in enumerate(c)]
    t = tbl(['Cost'] + list(cols), body, size)
    for i, j in on:   # mark chosen cells by class
        pass
    return t

# ------------------------------------------------------------------ section 3
def sec3():
    out = [opener(3, S3, p='62–68')]
    out.append(slide(S3, 'Gateways and cells', stage(two(
        L('Three gateways ' + m('A,B,C') + ' can send 5, 3 and 3 units of traffic. Three cells ' + m('D,E,F') + ' need 3 units each.', 32, False) +
        L('Seven links join them. Each carries its cost per unit and has no capacity limit. ' + m('A') + ' has no link to ' + m('F') + ', and ' + m('C') + ' none to ' + m('D') + '.', 32, style='margin-top:14px') +
        tbox('Question', '<p>How many units should each gateway send to each cell, so that every cell gets what it needs at least total cost?</p>', True, True, 'margin-top:20px', sm=True) +
        ann('Every arc runs from a source to a sink; no flow passes through another node. This is a transportation problem.', 'margin-top:16px', True),
        figs.tp3('cost'), 700)), 'Notes pp. 62–63. s is the supply of a gateway, d the demand of a cell.', '62–63'))
    out.append(slide(S3, 'The transportation model', stage(
        L('One variable ' + m('x_{ij}\\ge0') + ' per link: the units sent from gateway ' + m('i') + ' to cell ' + m('j') + '.', 34, False) +
        nstep(1, M('\\min\\ z=3x_{AD}+x_{AE}+4x_{BD}+2x_{BE}+4x_{BF}+3x_{CE}+3x_{CF}', 40), 'cost per unit times units, on each of the seven links', mt=18) +
        nstep(2, M('x_{AD}+x_{AE}\\le5,\\quad x_{BD}+x_{BE}+x_{BF}\\le3,\\quad x_{CE}+x_{CF}\\le3', 40), 'supply rows: a gateway sends at most what it has', mt=18) +
        nstep(3, M('x_{AD}+x_{BD}=3,\\quad x_{AE}+x_{BE}+x_{CE}=3,\\quad x_{BF}+x_{CF}=3', 40), 'demand rows: a cell gets exactly what it needs', mt=18) +
        ann('Common error: writing the supply rows as equalities. Supply 11 cannot equal demand 9, so no plan would be feasible.', 'margin-top:24px', True),
        'justify-content:flex-start'), 'Notes p. 64. The links of C go to E and F.', '64'))
    out.append(slide(S3, 'Compact form', stage(
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:34px">' +
        '<div>' + tbox('Sets', '<p>' + m('S=\\{A,B,C\\}') + ' gateways, ' + m('T=\\{D,E,F\\}') + ' cells, ' + m('K\\subseteq S\\times T') + ' the links.</p>', sm=True) +
        tbox('Parameters', '<p>' + m('c_{ij}') + ' cost per unit on link ' + m('(i,j)') + ', ' + m('s_i') + ' supply of gateway ' + m('i') + ', ' + m('d_j') + ' demand of cell ' + m('j') + '.</p>', f=True, style='margin-top:18px', sm=True) +
        tbox('Variables', '<p>' + m('x_{ij}\\ge0') + ' for every ' + m('(i,j)\\in K') + '.</p>', True, True, 'margin-top:18px', sm=True) + '</div>' +
        '<div>' + L('The model:', 32, False) +
        M('\\begin{aligned}\\min\\ & \\sum_{(i,j)\\in K}c_{ij}x_{ij}\\\\ \\text{s.t.}\\ & \\sum_{j:(i,j)\\in K}x_{ij}\\le s_i\\quad \\forall i\\in S\\\\ & \\sum_{i:(i,j)\\in K}x_{ij}=d_j\\quad \\forall j\\in T\\\\ & x_{ij}\\ge0\\end{aligned}', 40, 'f') +
        ann('Each sum includes only the links that exist. Writing them over all of ' + m('S\\times T') + ' would add the pairs ' + m('(A,F)') + ' and ' + m('(C,D)') + '.', 'margin-top:14px', True) + '</div></div>',
        'justify-content:flex-start'), 'Notes pp. 65–66.', '65–66'))
    out.append(slide(S3, 'From compact rows to explicit rows', stage(
        L('A row with "for all" stands for one row per member of the set. Write out each sum over the links that exist.', 34, False) +
        tbl(['Compact row', 'Member', 'Explicit row'], [
            [m('\\sum_j x_{ij}\\le s_i'), m('i=A'), m('x_{AD}+x_{AE}\\le 5')], ['', m('i=B'), m('x_{BD}+x_{BE}+x_{BF}\\le 3')], ['', m('i=C'), m('x_{CE}+x_{CF}\\le 3')],
            [m('\\sum_i x_{ij}=d_j'), m('j=D'), m('x_{AD}+x_{BD}=3')], ['', m('j=E'), m('x_{AE}+x_{BE}+x_{CE}=3')], ['', m('j=F'), m('x_{BF}+x_{CF}=3')]], 30, extra='margin-top:22px') +
        ann('Three gateways and three cells give six rows. Each variable appears in exactly two of them: its gateway row and its cell row.', 'margin-top:22px', True),
        'justify-content:flex-start'), 'Notes p. 67.', '67'))
    out.append(slide(S3, 'Supply check', stage(
        L('A quick test before solving: can the gateways cover the cells at all?', 34, False) +
        nstep(1, M('\\sum_{j}\\sum_{i}x_{ij}=\\sum_j d_j', 40), 'add the demand rows', mt=18) +
        nstep(2, M('\\sum_{i}\\sum_{j}x_{ij}\\le\\sum_i s_i', 40), 'add the supply rows; the left side is the same double sum', mt=18) +
        nstep(3, M('\\sum_j d_j\\le\\sum_i s_i:\\qquad 9\\le 11', 40), 'so total supply must cover total demand', mt=18) +
        tbox('Necessary, not sufficient', '<p>The test can pass while no plan exists: a cell may be linked only to gateways with too little supply. The extra examples show a case.</p>', True, True, 'margin-top:26px', sm=True),
        'justify-content:flex-start'), 'Notes p. 63. Here 11 ≥ 9 passes, and a plan exists.', '63'))
    mat = [['A', '1', '1', '', '', '', '', '', '≤ 5'], ['B', '', '', '1', '1', '1', '', '', '≤ 3'], ['C', '', '', '', '', '', '1', '1', '≤ 3'],
           ['D', '1', '', '1', '', '', '', '', '= 3'], ['E', '', '1', '', '1', '', '1', '', '= 3'], ['F', '', '', '', '', '1', '', '1', '= 3']]
    out.append(slide(S3, 'The constraint matrix', stage(
        tbl(['Row', m('x_{AD}'), m('x_{AE}'), m('x_{BD}'), m('x_{BE}'), m('x_{BF}'), m('x_{CE}'), m('x_{CF}'), 'Right side'], mat, 30) +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:28px;margin-top:26px">' +
        card('Two ones per column', L('One in the gateway row, one in the cell row. Blank entries are 0.', 30, False)) +
        card('TU', L('Multiply the cell rows by ' + m('-1') + ': an incidence matrix. With integral ' + m('s') + ' and ' + m('d') + ', every corner is integral.', 30, False), 'red') +
        '</div>', 'justify-content:flex-start'), 'Notes pp. 64–67, 70.', '64–67'))
    # worked example
    pan = panel('EXAMPLE', 'Gateways A, B, C hold 5, 3, 3; cells D, E, F need 3 each; costs as in the figure.',
                [('a', 'Build a starting plan: fill the cheapest open link first. The rule does not guarantee the optimum.', True), ('b', 'Give its cost.', True)], fig=figs.tp3('cost', k=0.62))
    sol = solv('SOLUTION', [
        nstep(1, L('Links by cost: ' + m('AE') + ' 1, ' + m('BE') + ' 2, ' + m('AD,CE,CF') + ' 3, ' + m('BD,BF') + ' 4.', 30, False), f=False, mt=0),
        nstep(2, M('x_{AE}=\\min(5,3)=3', 36), 'A has 5, E needs 3; E is now full', mt=12),
        nstep(3, L(m('BE') + ' (2) and ' + m('CE') + ' (3) are closed: ' + m('E') + ' is full.', 30, False), mt=12),
        nstep(4, M('x_{AD}=\\min(5-3,3)=2,\\quad x_{CF}=\\min(3,3)=3', 36), 'next links of cost 3', mt=12),
        nstep(5, M('x_{BD}=\\min(3,3-2)=1', 36), 'D still needs 1; BF is closed, F is full', mt=12),
        nstep(6, M('z=3(2)+1(3)+4(1)+3(3)=22', 38), 'B keeps 2 units', mt=12)])
    out.append(example(S3, 'Worked example: a plan (1/3)', 'Cheapest link first', pan, sol, 'Notes p. 68. This greedy rule gives a good plan, not always an optimal one; the next two slides test it.', '68'))
    pan = panel('EXAMPLE', 'The plan ' + m('x_{AD}=2,\\ x_{AE}=3,\\ x_{BD}=1,\\ x_{CF}=3') + '. Put one unit on a link that is unused. Keep every demand met and every supply within limit.',
                [('c', 'Price the move for each unused link.', True), ('d', 'Price one unit less from A and from C.', True)], fig=figs.tp3('flow', k=0.55, aria='The plan of cost 22'))
    sol = solv('SOLUTION', [
        nstep(1, M('BE:\\ +2-1+3-4=0', 36), 'on BE, off AE (E stays at 3), on AD, off BD (D stays at 3)', f=False, mt=0),
        nstep(2, M('BF:\\ +4-3=1', 36), 'on BF, off CF; B still sends 2 ≤ 3', mt=12),
        nstep(3, M('CE:\\ +3-1+3-4-3+4=2', 36), 'as BE, but C is full: off CF, on BF', mt=12),
        nstep(4, M('\\text{less from }A:\\ -3+4=1,\\quad \\text{less from }C:\\ -3+4=1', 34), 'B, which has room, takes over D or F', mt=12),
        nstep(5, L('No move lowers the cost. The move onto ' + m('BE') + ' costs 0.', 30, False), mt=12)])
    out.append(example(S3, 'Worked example: a plan (2/3)', 'Cycle test', pan, sol, 'Notes p. 68; the test is added. A move is a cycle of + and − changes that keeps every row satisfied.', '68'))
    pan = panel('EXAMPLE', 'Prove that 22 is optimal with prices: ' + m('u_i\\ge0') + ' for each gateway, ' + m('v_j') + ' for each cell, with ' + m('v_j-u_i\\le c_{ij}') + ' on every link.',
                [('e', 'Find prices with ' + m('v_j-u_i=c_{ij}') + ' on used links.', True), ('f', 'Derive z ≥ 22.', True)], fig=figs.tp3('flow', TP3['x2'], k=0.55, aria='The second optimal plan'))
    sol = solv('SOLUTION', [
        nstep(1, M('u_A=1,\\ u_B=u_C=0;\\quad v_D=4,\\ v_E=2,\\ v_F=3', 34), 'B has room, so ' + m('u_B=0') + '; ' + m('u_C=0') + ' (BF needs ' + m('3+u_C\\le4') + '); then BD, AD, AE, CF give the rest', f=False, mt=0),
        nstep(2, L('Unused links: ' + m('BE:\\ 2-0\\le2') + ', ' + m('BF:\\ 3\\le4') + ', ' + m('CE:\\ 2\\le3') + '. All hold.', 30, False), mt=12),
        nstep(3, M('\\begin{aligned}z&=\\textstyle\\sum c_{ij}x_{ij}\\ge\\sum(v_j-u_i)x_{ij}\\\\&=\\textstyle\\sum_j v_jd_j-\\sum_i u_i\\sum_j x_{ij}\\end{aligned}', 30), m('x\\ge0') + '; regroup by cell and by gateway', mt=12),
        nstep(4, M('z\\ge 3(4+2+3)-1\\cdot5=22', 38), m('u\\ge0') + ' and each gateway sends at most ' + m('s_i'), mt=12),
        nstep(5, L('Second optimum (figure): ' + m('x_{AD}=3,\\ x_{AE}=2,\\ x_{BE}=1,\\ x_{CF}=3') + ', cost 22. A simplex solver returns one of these two corners.', 30, False), mt=12)])
    out.append(example(S3, 'Worked example: a plan (3/3)', 'Optimality', pan, sol, 'Notes p. 68 shows one optimal plan; the price proof and the second plan are added. BE has v − u = c, which is why the move onto BE costs 0.', '68'))
    # extras
    pan = panel('EXTRA EXAMPLE', 'Same data, but link AE now costs 4 per unit.',
                [('a', 'Build a plan with the cheapest link first.', True), ('b', 'Prove it optimal with prices.', True)])
    sol = solv('SOLUTION', [
        nstep(1, M('x_{BE}=3,\\quad x_{AD}=3,\\quad x_{CF}=3', 36), 'BE (2) first, then the links of cost 3; CE is closed once E is full', f=False, mt=0),
        nstep(2, M('z=2(3)+3(3)+3(3)=24', 38), 'A keeps 2 units', mt=14),
        nstep(3, M('u_A=u_B=u_C=0;\\quad v_D=3,\\ v_E=2,\\ v_F=3', 34), 'A has room: ' + m('u_A=0') + '; the used links give ' + m('v') + '; ' + m('u_B=u_C=0') + ' also works', mt=14),
        nstep(4, L('Check: ' + m('AE:\\ 2\\le4') + ', ' + m('BD:\\ 3\\le4') + ', ' + m('BF:\\ 3\\le4') + ', ' + m('CE:\\ 2\\le3') + '.', 30, False), mt=14),
        nstep(5, M('z\\ge 3(3+2+3)-0=24', 38), 'the bound of (3/3); the plan is optimal', mt=14)])
    out.append(example(S3, 'A costlier link', 'Extra example', pan, sol, 'Extra example, added. Checked with an LP solver.'))
    pan = panel('EXTRA EXAMPLE', 'Gateway A holds 4 units and links only to cell C. Gateway B holds 2 units and links to C and D. Cells C and D need 3 each.',
                [('a', 'Does the supply check pass?', True), ('b', 'Is there a feasible plan?', True)])
    sol = solv('SOLUTION', [
        nstep(1, M('s_A+s_B=4+2=6\\ \\ge\\ 6=d_C+d_D', 38), 'the check passes', f=False, mt=0),
        nstep(2, M('x_{BD}=3', 38), 'D is linked to B only', mt=16),
        nstep(3, M('x_{BC}+x_{BD}\\le 2\\ \\Rightarrow\\ x_{BD}\\le 2\\lt 3', 38), 'B holds only 2', mt=16),
        nstep(4, L('(b) No plan exists. The check is necessary but not sufficient.', 32, False), mt=16)])
    out.append(example(S3, 'A supply check that misleads', 'Extra example', pan, sol, 'Extra example, added.'))
    pan = panel('EXTRA EXAMPLE', 'Add a dummy cell G with demand 11 − 9 = 2 and cost 0 on links from A, B and C.',
                [('a', 'Write the supply rows.', True), ('b', 'What does ' + m('x_{BG}') + ' mean in the optimal plan?', True)])
    sol = solv('SOLUTION', [
        nstep(1, M('x_{AD}+x_{AE}+x_{AG}=5', 38), 'now every row is an equality: supply 11 = demand 11', f=False, mt=0),
        nstep(2, M('\\begin{aligned}x_{BD}+x_{BE}+x_{BF}+x_{BG}&=3\\\\ x_{CE}+x_{CF}+x_{CG}&=3\\end{aligned}', 34), '', mt=14),
        nstep(3, L('The links to ' + m('G') + ' cost 0, so ' + m('z') + ' is unchanged: ' + m('z^{*}=22') + '.', 32, False), mt=14),
        nstep(4, M('x_{AG}=0,\\quad x_{BG}=2,\\quad x_{CG}=0', 38), 'the units a gateway keeps', mt=14),
        nstep(5, L('(b) ' + m('x_{BG}') + ' is the slack of the supply row of ' + m('B') + '.', 32, False), mt=14)])
    out.append(example(S3, 'A balanced version', 'Extra example', pan, sol, 'Extra example, added. A balanced problem has equality rows only, which some solution methods need.'))
    out.append(secsum(S3, [('Model', 'One ' + m('x_{ij}') + ' per link; supply rows ' + m('\\le s_i') + ', demand rows ' + m('=d_j') + '.'),
                           ('Compact form', 'Sums over the links that exist; one row per gateway and per cell.'),
                           ('Supply check', m('\\sum d_j\\le\\sum s_i') + ' is necessary, not sufficient.'),
                           ('Matrix', 'Two ones per column; TU after negating the demand rows.'),
                           ('Test', 'Price each move along a cycle; no negative move means optimal.'),
                           ('Example', 'Least cost 22, reached by two plans.')], '62–68'))
    return out

# ------------------------------------------------------------------ section 4
def sec4():
    out = [opener(4, S4, p='69–74')]
    c = A44['c']; R = A44['src']; C = A44['dst']
    out.append(slide(S4, 'Transmitters and channels', stage(two(
        L('Four transmitters ' + m('A,B,C,D') + ' each need one channel out of ' + m('1,2,3,4') + '. Each channel serves one transmitter.', 32, False) +
        L('The table gives the interference cost of each pair. A dash marks a pair that is not allowed.', 32, style='margin-top:12px') +
        costtab(c, R, C, 30) +
        tbox('Question', '<p>Which one-to-one assignment has the least total cost?</p>', True, True, 'margin-top:16px', sm=True),
        figs.a44(), 640)), 'Notes pp. 69–70. Four pairs are not allowed, so the figure has 12 arcs, not 16.', '69–70'))
    out.append(slide(S4, 'An assignment is a transportation problem', stage(two(
        L('Treat each transmitter as a source with supply 1 and each channel as a sink with demand 1.', 32, False) +
        nstep(1, L('An outside arc ' + m('[1,1,0]') + ' brings exactly one unit into each transmitter.', 30, False), mt=14) +
        nstep(2, L('An outside arc ' + m('[1,1,0]') + ' takes exactly one unit out of each channel.', 30, False), mt=14) +
        nstep(3, L('A unit on arc ' + m('(i,j)') + ' means: transmitter ' + m('i') + ' uses channel ' + m('j') + '.', 30, False), mt=14) +
        nstep(4, L('The matrix is TU and every supply, demand and bound is 0 or 1. So the LP corner has every ' + m('x_{ij}') + ' equal to 0 or 1.', 30, False), mt=14) +
        ann('No integer program is needed: replace ' + m('x_{ij}\\in\\{0,1\\}') + ' by ' + m('0\\le x_{ij}\\le1') + '.', 'margin-top:14px', True),
        figs.a44(aria='The assignment network'), 640)), 'Notes pp. 70–71.', '70–71'))
    out.append(slide(S4, 'The assignment model', stage(
        nstep(1, M('\\begin{aligned}\\min\\ z=\\ &9x_{A2}+7x_{A3}+13x_{A4}+16x_{B1}+13x_{B2}+8x_{B3}\\\\ +\\ &10x_{C1}+6x_{C3}+15x_{C4}+11x_{D1}+13x_{D3}+17x_{D4}\\end{aligned}', 36), 'one variable per allowed pair', f=False, mt=0) +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:30px;margin-top:20px">' +
        card('One channel per transmitter', M('\\begin{aligned}x_{A2}+x_{A3}+x_{A4}&=1\\\\x_{B1}+x_{B2}+x_{B3}&=1\\\\x_{C1}+x_{C3}+x_{C4}&=1\\\\x_{D1}+x_{D3}+x_{D4}&=1\\end{aligned}', 34)) +
        card('One transmitter per channel', M('\\begin{aligned}x_{B1}+x_{C1}+x_{D1}&=1\\\\x_{A2}+x_{B2}&=1\\\\x_{A3}+x_{B3}+x_{C3}+x_{D3}&=1\\\\x_{A4}+x_{C4}+x_{D4}&=1\\end{aligned}', 34), 'red') +
        '</div>' + ann('Bounds: ' + m('0\\le x_{ij}\\le1') + ' for every allowed pair. A pair that is not allowed has no variable. Common error: keeping it with cost 0.', 'margin-top:16px', True),
        'justify-content:flex-start'), 'Notes p. 72.', '72'))
    out.append(slide(S4, 'Compact form', stage(
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:34px">' +
        '<div>' + tbox('Sets', '<p>' + m('P=\\{A,B,C,D\\}') + ' transmitters, ' + m('Q=\\{1,2,3,4\\}') + ' channels, ' + m('K\\subseteq P\\times Q') + ' the allowed pairs.</p>', sm=True) +
        tbox('Parameters', '<p>' + m('c_{ij}') + ': cost of giving channel ' + m('j') + ' to transmitter ' + m('i') + '.</p>', f=True, style='margin-top:18px', sm=True) +
        tbox('Variables', '<p>' + m('x_{ij}\\in\\{0,1\\}') + ' for ' + m('(i,j)\\in K') + ': 1 if ' + m('i') + ' uses ' + m('j') + '.</p>', True, True, 'margin-top:18px', sm=True) + '</div>' +
        '<div>' + M('\\begin{aligned}\\min\\ & \\sum_{(i,j)\\in K}c_{ij}x_{ij}\\\\ \\text{s.t.}\\ & \\sum_{j:(i,j)\\in K}x_{ij}=1\\quad\\forall i\\in P\\\\ & \\sum_{i:(i,j)\\in K}x_{ij}=1\\quad\\forall j\\in Q\\\\ & 0\\le x_{ij}\\le 1\\end{aligned}', 40) +
        ann('The last line replaces ' + m('x_{ij}\\in\\{0,1\\}') + '. The LP has the same optimum and an integral optimal corner: the matrix is TU and the supplies and bounds are integral.', 'margin-top:16px', True) + '</div></div>',
        'justify-content:flex-start'), 'Notes p. 73.', '73'))
    rows = [['A2, B3, C4, D1', '9 + 8 + 15 + 11', '<b>43</b>'], ['A4, B2, C3, D1', '13 + 13 + 6 + 11', '<b>43</b>'], ['A2, B3, C1, D4', '9 + 8 + 10 + 17', '44'],
            ['A3, B2, C4, D1', '7 + 13 + 15 + 11', '46'], ['A3, B2, C1, D4', '7 + 13 + 10 + 17', '47'], ['A2, B1, C3, D4', '9 + 16 + 6 + 17', '48'],
            ['A4, B2, C1, D3', '13 + 13 + 10 + 13', '49'], ['A2, B1, C4, D3', '9 + 16 + 15 + 13', '53']]
    pan = panel('EXAMPLE', 'The cost table of the last slides.', [('a', 'List every assignment that uses allowed pairs only.', True), ('b', 'Find the least cost.', True)],
                fig=costtab(c, R, C, 26))
    sol = solv('SOLUTION', [
        nstep(1, L('Channel 2 goes to ' + m('A') + ' or ' + m('B') + ': no other transmitter may use it. Try each case, then each channel for the rest.', 29, False), f=False, mt=0),
        '<div style="margin-top:12px">' + tbl(['Assignment', 'Costs', m('z')], rows, 26) + '</div>',
        nstep(2, L('Eight of the ' + m('4!=24') + ' assignments are allowed. The least cost is ' + m('z^{*}=43') + ', reached twice.', 29, False), mt=12)])
    out.append(example(S4, 'Worked example: an assignment (1/2)', 'Enumeration', pan, sol, 'Notes p. 74.', '74'))
    pan = panel('EXAMPLE', 'The two optimal assignments.', [('c', 'Draw an optimum.', True), ('d', 'What does an LP solver return?', True)],
                fig=figs.a44(A44['perm'], aria='Optimal assignment A to 4, B to 2, C to 3, D to 1', k=0.72))
    sol = solv('SOLUTION', [
        nstep(1, M('A4,\\ B2,\\ C3,\\ D1:\\ \\ 13+13+6+11=43', 36), 'thick arcs in the figure', f=False, mt=0),
        nstep(2, M('A2,\\ B3,\\ C4,\\ D1:\\ \\ 9+8+15+11=43', 36), 'the second optimum', mt=14),
        nstep(3, L('(d) A simplex solver on the LP with ' + m('0\\le x\\le1') + ' returns a corner with every ' + m('x_{ij}\\in\\{0,1\\}') + ' and ' + m('z^{*}=43') + '.', 30, False), mt=14),
        nstep(4, L('Every point between the two corners also costs 43, but it is not a corner.', 30, False), mt=14),
        nstep(5, L('Common error: giving each transmitter its cheapest channel. ' + m('A,B,C') + ' would all take channel 3.', 30, False), mt=14)])
    out.append(example(S4, 'Worked example: an assignment (2/2)', 'Solution', pan, sol, 'Notes p. 74 shows the first optimum; the second is added.', '74'))
    # extras
    c3 = [[6, 4, None], [5, 9, 7], [8, 5, 6]]
    pan = panel('EXTRA EXAMPLE', 'Three transmitters, three channels. A may not use channel 3.', [('a', 'List the allowed assignments.', True), ('b', 'Find the optimum.', True)],
                fig=costtab(c3, ['A', 'B', 'C'], ['1', '2', '3'], 28))
    sol = solv('SOLUTION', [
        nstep(1, M('A1:\\ \\ B2,C3:\\ 6+9+6=21;\\quad B3,C2:\\ 6+7+5=18', 34), 'A takes channel 1', f=False, mt=0),
        nstep(2, M('A2:\\ \\ B1,C3:\\ 4+5+6=15;\\quad B3,C1:\\ 4+7+8=19', 34), 'A takes channel 2', mt=16),
        nstep(3, M('z^{*}=15:\\quad A2,\\ B1,\\ C3', 40), 'four allowed assignments of the 3! = 6', mt=16)])
    out.append(example(S4, 'A three-channel assignment', 'Extra example', pan, sol, 'Extra example, added.'))
    pan = panel('EXTRA EXAMPLE', 'The four-transmitter example, but D may no longer use channel 1.', [('a', 'Which assignments of the table survive?', True), ('b', 'Find the new optimum.', True)])
    sol = solv('SOLUTION', [
        nstep(1, L('Drop the three rows of the table with ' + m('D1') + ': five remain.', 30, False), f=False, mt=0),
        nstep(2, M('\\begin{aligned}A2,B3,C1,D4&:\\ 44\\\\ A3,B2,C1,D4&:\\ 47\\\\ A2,B1,C3,D4&:\\ 48\\\\ A4,B2,C1,D3&:\\ 49\\\\ A2,B1,C4,D3&:\\ 53\\end{aligned}', 32), '', mt=14),
        nstep(3, M('z^{*}=44:\\quad A2,\\ B3,\\ C1,\\ D4', 40), 'the ban costs 1 more than before', mt=14)])
    out.append(example(S4, 'One more pair not allowed', 'Extra example', pan, sol, 'Extra example, added.'))
    pan = panel('EXTRA EXAMPLE', 'Only A, B, C need a channel; there are still four channels.', [('a', 'Change the model.', True), ('b', 'Find the optimum by cases on channel 3.', True)])
    sol = solv('SOLUTION', [
        nstep(1, L('(a) Channel rows become ' + m('\\sum_i x_{ij}\\le 1') + ': one channel stays free.', 30, False), f=False, mt=0),
        nstep(2, M('\\text{3 to }A:\\ 7+\\min(13+10,\\ 13+15,\\ 16+15)=30', 34), 'then B on 1 or 2, C on 1 or 4', mt=12),
        nstep(3, M('\\text{3 to }B:\\ 8+\\min(9+10,\\ 9+15,\\ 13+10)=27', 34), 'A on 2 or 4, C on 1 or 4', mt=12),
        nstep(4, M('\\text{3 to }C:\\ 6+\\min(9+16,\\ 13+16,\\ 13+13)=31', 34), 'A on 2 or 4, B on 1 or 2', mt=12),
        nstep(5, M('\\text{3 free}:\\ \\min(9+16+15,\\ 13+13+10)=36', 34), '', mt=12),
        nstep(6, M('z^{*}=27:\\quad A2,\\ B3,\\ C1', 38), 'channel 4 stays free', mt=12)])
    out.append(example(S4, 'More channels than transmitters', 'Extra example', pan, sol, 'Extra example, added.'))
    out.append(secsum(S4, [('Problem', 'Match each transmitter to one channel and each channel to one transmitter.'),
                           ('Network', 'Supply 1 at each transmitter, demand 1 at each channel.'),
                           ('Model', 'One variable per allowed pair; two sets of rows equal to 1.'),
                           ('No IP needed', 'TU, unit supplies and demands: the LP corner is already 0 or 1.'),
                           ('Error', 'Cheapest channel for each transmitter can give a channel twice.'),
                           ('Example', 'Least cost 43, reached by two assignments.')], '69–74'))
    return out
