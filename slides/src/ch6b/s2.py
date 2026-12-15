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
        tbox('Necessary, not sufficient', '<p>The test can pass while no plan exists: a cell may be linked only to gateways with too little supply.</p>', True, True, 'margin-top:26px', sm=True),
        'justify-content:flex-start'), 'Notes p. 63. Here 11 ≥ 9 passes, and a plan exists.', '63'))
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
    out.append(example(S3, 'Worked example: a plan', 'Cheapest link first', pan, sol, 'Notes p. 68. This greedy rule gives a good plan, not always an optimal one.', '68'))
    out.append(secsum(S3, [('Model', 'One ' + m('x_{ij}') + ' per link; supply rows ' + m('\\le s_i') + ', demand rows ' + m('=d_j') + '.'),
                           ('Compact form', 'Sums over the links that exist; one row per gateway and per cell.'),
                           ('Supply check', m('\\sum d_j\\le\\sum s_i') + ' is necessary, not sufficient.'),
                           ('Example', 'Cheapest link first gives a plan of cost 22.')], '62–68'))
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
    out.append(secsum(S4, [('Problem', 'Match each transmitter to one channel and each channel to one transmitter.'),
                           ('Network', 'Supply 1 at each transmitter, demand 1 at each channel.'),
                           ('Model', 'One variable per allowed pair; two sets of rows equal to 1.'),
                           ('No IP needed', 'TU, unit supplies and demands: the LP corner is already 0 or 1.'),
                           ('Error', 'Cheapest channel for each transmitter can give a channel twice.'),
                           ('Example', 'Least cost 43, reached by two assignments.')], '69–74'))
    return out
