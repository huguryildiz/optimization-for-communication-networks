"""Ch. 6b slides: Section 5 (transshipment), Section 6 (the 25-node grid as LPs) and the chapter summary."""
from kit import *
import figs
from data import *
from s1 import secsum

S5, S6 = 'The Transshipment Problem', 'The Grid Solved as Linear Programs'

def wt(W, u, v):
    """Weight of link {u, v} in a weight set."""
    for a, b, w in W:
        if {a, b} == {u, v}: return w
    raise KeyError((u, v))

def labtab(d, bold=(), size=26):
    """The 25 labels of a grid as a 5 x 5 table; route nodes in bold."""
    rows = []
    for r in range(5):
        row = []
        for c in range(5):
            k = 5 * r + c + 1
            s = f'{k}: {d[k - 1]}'
            row.append(f'<b>{s}</b>' if k in bold else s)
        rows.append(row)
    return tbl(['Col 1', 'Col 2', 'Col 3', 'Col 4', 'Col 5'], rows, size)

# ------------------------------------------------------------------ section 5
def sec5():
    out = [opener(5, S5, p='75–77')]
    out.append(slide(S5, 'Sources, routers and sinks', stage(two(
        L('Sources ' + m('A,B,C') + ' supply 20, 25 and 15 units. Sinks ' + m('F,G,H') + ' need 10, 20 and 30. Routers ' + m('D,E') + ' only pass traffic on.', 30, False) +
        L('Each arc reads "capacity, cost": the most it can carry and the cost per unit.', 30, style='margin-top:12px') +
        tbox('Transshipment', '<p>A transportation problem in which flow may pass through other nodes on the way, and arcs may have capacities.</p>', True, True, 'margin-top:16px', sm=True) +
        ann('Total supply 60 equals total demand 60.', 'margin-top:12px', True),
        figs.ts8('uc'))), 'Notes p. 75. A source has b > 0, a router b = 0, a sink b < 0.', '75'))
    out.append(slide(S5, 'The transshipment model', stage(
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:34px">' +
        '<div>' + tbox('Sets', '<p>' + m('N') + ' the nodes, ' + m('\\mathcal A') + ' the arcs.</p>', sm=True) +
        tbox('Parameters', '<p>' + m('c_{ij}') + ' unit cost, ' + m('u_{ij}') + ' capacity, ' + m('b_i') + ' net supply: ' + m('b_i\\gt0') + ' source, ' + m('b_i=0') + ' router, ' + m('b_i\\lt0') + ' sink.</p>', f=True, style='margin-top:18px', sm=True) +
        tbox('Variables', '<p>' + m('f_{ij}') + ': flow on arc ' + m('(i,j)\\in\\mathcal A') + '.</p>', True, True, 'margin-top:18px', sm=True) + '</div>' +
        '<div>' + M('\\begin{aligned}\\min\\ & \\sum_{(i,j)\\in\\mathcal A}c_{ij}f_{ij}\\\\ \\text{s.t.}\\ & \\sum_{j:(i,j)\\in\\mathcal A}f_{ij}-\\sum_{k:(k,i)\\in\\mathcal A}f_{ki}=b_i\\quad\\forall i\\in N\\\\ & 0\\le f_{ij}\\le u_{ij}\\quad\\forall (i,j)\\in\\mathcal A\\end{aligned}', 38) +
        ann('This is the minimum-cost flow program of Section 1 with zero lower bounds. Its matrix is TU; with integral b and u, every corner is integral.', 'margin-top:18px', True) + '</div></div>',
        'justify-content:flex-start'), 'Notes p. 76.', '76'))
    pan = panel('EXAMPLE', 'The network in the figure.', [('a', 'Write the balance row of every node.', True)], fig=figs.ts8('uc', k=0.78, tags=None, aria='The transshipment network'))
    sol = solv('SOLUTION', [
        nstep(1, M('\\begin{aligned}A&:\\ f_{AB}+f_{AD}+f_{AF}=20\\\\ B&:\\ f_{BD}+f_{BE}-f_{AB}=25\\\\ C&:\\ f_{CE}+f_{CH}=15\\end{aligned}', 34), 'sources: out minus in = supply', f=False, mt=0),
        nstep(2, M('\\begin{aligned}D&:\\ f_{DF}+f_{DG}-f_{AD}-f_{BD}=0\\\\ E&:\\ f_{EG}+f_{EH}-f_{BE}-f_{CE}=0\\end{aligned}', 34), 'routers: out = in', mt=12),
        nstep(3, M('\\begin{aligned}F&:\\ -f_{AF}-f_{DF}-f_{GF}=-10\\\\ G&:\\ f_{GF}-f_{DG}-f_{EG}=-20\\\\ H&:\\ -f_{CH}-f_{EH}=-30\\end{aligned}', 34), 'sinks; G also passes flow on to F', mt=12)])
    out.append(example(S5, 'Worked example: transshipment (1/4)', 'Balance rows', pan, sol, 'Notes p. 76. Common error: leaving the routers out; a router gets the row out − in = 0.', '76'))
    pan = panel('EXAMPLE', 'A flow that meets every row, drawn in the figure.', [('b', 'Check the rows.', True), ('c', 'Compute its cost.', True)], fig=figs.ts8('f', k=0.58, aria='A least-cost flow of the network'))
    sol = solv('SOLUTION', [
        nstep(1, M('\\begin{aligned}&f_{AD}=20,\\ f_{BD}=10,\\ f_{BE}=15\\\\ &f_{CH}=15,\\ f_{DF}=10,\\ f_{DG}=20,\\ f_{EH}=15\\end{aligned}', 30), 'every other arc carries 0', f=False, mt=0),
        nstep(2, L('A: 20. B: ' + m('10+15') + '. C: 15. ' + m('D') + ': in ' + m('20+10') + ', out ' + m('10+20') + '. ' + m('E') + ': in 15, out 15. ' + m('H') + ': ' + m('15+15=30') + '. ' + m('F') + ': 10. ' + m('G') + ': 20.', 30, False), mt=14),
        nstep(3, M('\\begin{aligned}z&=3(20)+2(10)+3(15)+5(15)\\\\&\\quad+2(10)+3(20)+3(15)=325\\end{aligned}', 32), '', mt=14),
        nstep(4, L('Arcs ' + m('(A,D)') + ', ' + m('(B,D)') + ', ' + m('(B,E)') + ', ' + m('(D,G)') + ' are full. Node prices prove that no flow costs less.', 30, False), mt=14)])
    out.append(example(S5, 'Worked example: transshipment (2/4)', 'A flow of cost 325', pan, sol, 'Notes p. 77.', '77'))
    rc = [['AD, BD, BE', '−1'], ['GF', '+2'], ['all other arcs', '0']]
    pan = panel('EXAMPLE', 'Node prices for A to H: ' + m('\\pi=(4,3,1,0,-1,-2,-3,-4)') + '.', [('d', 'Write z with reduced costs.', True), ('e', 'Show that ' + m('z\\ge325') + ' for every feasible flow.', True)],
                fig=figs.ts8('f', k=0.58, tags='pi', aria='The flow with a price at each node'))
    sol = solv('SOLUTION', [
        nstep(1, M('\\sum_v\\pi_vb_v=80+75+15+20+60+120=370', 34), m('4\\cdot20+3\\cdot25+1\\cdot15+(-2)(-10)+(-3)(-20)+(-4)(-30)'), f=False, mt=0),
        nstep(2, M('z=\\sum_v\\pi_vb_v+\\sum_{(i,j)}(c_{ij}-\\pi_i+\\pi_j)f_{ij}', 34), 'add and subtract ' + m('\\sum(\\pi_i-\\pi_j)f_{ij}') + '; it equals ' + m('\\sum_v\\pi_vb_v') + ' by the balance rows', mt=12),
        nstep(3, L('Reduced costs: ' + m('-1') + ' on AD, BD, BE; ' + m('+2') + ' on GF; 0 on every other arc. E.g. ' + m('\\bar c_{AD}=3-4+0=-1') + ', ' + m('\\bar c_{GF}=1+3-2=2') + '.', 29, False), mt=10),
        nstep(4, M('\\begin{aligned}z&=370-f_{AD}-f_{BD}-f_{BE}+2f_{GF}\\\\&\\ge 370-20-10-15=325\\end{aligned}', 32), 'capacities 20, 10, 15 and ' + m('f_{GF}\\ge0'), mt=12)])
    out.append(example(S5, 'Worked example: transshipment (3/4)', 'Proof of optimality', pan, sol,
                       'Notes p. 77 gives the cost; the proof is added. The flow of (2/4) reaches the bound, so it is optimal.', '77'))
    pan = panel('EXAMPLE', 'Arc (C, H) costs 5. The route C → E → H costs 2 + 3 = 5.', [('f', 'Is the optimal flow unique?', True)])
    sol = solv('SOLUTION', [
        nstep(1, L('Arcs ' + m('(C,E)') + ' and ' + m('(E,H)') + ' have reduced cost 0, and neither is full: ' + m('(C,E)') + ' carries 0 of 10, ' + m('(E,H)') + ' 15 of 20.', 30, False), f=False, mt=0),
        nstep(2, L('Move ' + m('t') + ' units from ' + m('C\\to H') + ' to ' + m('C\\to E\\to H') + ': ' + m('f_{CH}=15-t') + ', ' + m('f_{CE}=t') + ', ' + m('f_{EH}=15+t') + '.', 30, False), mt=14),
        nstep(3, M('\\Delta z=-5t+2t+3t=0', 38), 'the cost does not change', mt=14),
        nstep(4, M('0\\le t\\le\\min(10,\\ 20-15)=5', 38), 'room on (C, E) and on (E, H)', mt=14),
        nstep(5, L('(f) No. ' + m('t=5') + ' gives another optimal flow; every ' + m('t') + ' between 0 and 5 costs 325.', 30, False), mt=14)])
    out.append(example(S5, 'Worked example: transshipment (4/4)', 'A tie', pan, sol, 'Added.', '77'))
    pan = panel('EXTRA EXAMPLE', 'The capacity of arc (A, D) drops from 20 to 15.', [('a', 'Give a lower bound with the same prices.', True), ('b', 'Find a flow that reaches it.', True)])
    sol = solv('SOLUTION', [
        nstep(1, M('z=370-f_{AD}-f_{BD}-f_{BE}+2f_{GF}', 36), 'the prices and the data ' + m('\\mathbf b') + ' are unchanged', f=False, mt=0),
        nstep(2, M('z\\ge 370-15-10-15=330', 38), 'the new capacity of (A, D)', mt=14),
        nstep(3, M('f_{AD}=15,\\ f_{AF}=5,\\ f_{DF}=5', 36), 'A sends its other 5 units straight to F; D sends 5 fewer to F; all other flows unchanged', mt=14),
        nstep(4, M('z=325+5(6)-5(3)-5(2)=330', 38), 'add A–F, remove A–D and D–F for 5 units', mt=14),
        nstep(5, L('The flow reaches the bound: ' + m('z^{*}=330') + '.', 30, False), mt=14)])
    out.append(example(S5, 'A smaller capacity', 'Extra example', pan, sol, 'Extra example, added. Every other arc keeps its flow of (2/4).'))
    pan = panel('EXTRA EXAMPLE', 'Original capacities; F now needs 15 units and H needs 25.', [('a', 'Compute the bound with the same prices.', True), ('b', 'Find a flow that reaches it.', True)])
    sol = solv('SOLUTION', [
        nstep(1, M('\\sum_v\\pi_vb_v=80+75+15+30+60+100=360', 36), m('b_F=-15,\\ b_H=-25'), f=False, mt=0),
        nstep(2, M('z\\ge 360-20-10-15=315', 38), 'same reduced costs', mt=14),
        nstep(3, M('f_{DF}=15,\\ f_{DG}=15,\\ f_{EG}=5,\\ f_{EH}=10', 36), 'D sends 5 more to F; E sends 5 to G instead of H', mt=14),
        nstep(4, L('Other arcs as before: ' + m('f_{AD}=20,\\ f_{BD}=10,\\ f_{BE}=15,\\ f_{CH}=15') + '. Arcs ' + m('(D,G),(E,G)') + ' have reduced cost 0.', 30, False), mt=14),
        nstep(5, M('z=60+20+45+75+30+45+10+30=315', 36), 'the bound is reached', mt=14)])
    out.append(example(S5, 'A shift in demand', 'Extra example', pan, sol, 'Extra example, added.'))
    out.append(secsum(S5, [('Problem', 'Flow from sources to sinks may pass through routers; arcs have capacities.'),
                           ('Model', 'Balance row per node, ' + m('0\\le f\\le u') + ' per arc.'),
                           ('Routers', 'Out minus in equals 0.'),
                           ('Prices', m('z=\\sum\\pi_vb_v+\\sum\\bar c_{ij}f_{ij}') + ' with the capacities gives a lower bound.'),
                           ('Example', 'Least cost 325, proved with node prices.'),
                           ('Ties', 'Shifting flow around a cycle of reduced cost 0 (forward arcs with room, backward arcs with flow) gives other optimal flows.')], '75–77'))
    return out

# ------------------------------------------------------------------ section 6
def sec6():
    out = [opener(6, S6, p='78–90')]
    out.append(slide(S6, 'A grid of 25 routers', stage(two(
        L('Twenty-five routers sit on a 5 × 5 grid. Each line is a pair of opposite arcs with the same number on both: node set ' + m('V=\\{1,\\dots,25\\}') + ', arc set ' + m('\\mathcal A') + ' of 80 arcs.', 31, False) +
        L('The same grid answers four questions as programs:', 31, style='margin-top:14px') +
        li('shortest route from node 1 to node 25,', True, 30) + li('cheapest spanning tree,', True, 30) +
        li('maximum flow from 1 to 25,', True, 30) + li('minimum cut between 1 and 25.', True, 30) +
        ann('Shown: the delays of the shortest-route question. The other three use a second set of numbers, drawn from the second shortest-route example on.', 'margin-top:12px', True),
        figs.grid_s(W1, aria='The grid with the delay of every link'), al='center')), 'Notes p. 78. Nodes are numbered row by row: node k is in row ⌈k/5⌉.', '78'))
    out.append(slide(S6, 'The shortest route as a flow program', stage(
        L('Send one unit from node 1 to node 25. The cost of the flow is the delay of the route it takes.', 34, False) +
        '<div style="display:grid;grid-template-columns:minmax(0,1fr) 420px;gap:40px;align-items:center">' +   # program left, illustration right
        M('\\begin{aligned}\\min\\ & \\sum_{(i,j)\\in\\mathcal A}w_{ij}f_{ij}\\\\ \\text{s.t.}\\ & \\sum_{j}f_{vj}-\\sum_{i}f_{iv}=\\begin{cases}1&v=1\\\\-1&v=25\\\\0&\\text{otherwise}\\end{cases}\\\\ & f_{ij}\\ge0\\end{aligned}', 40, 'f') +
        illus('route', 'A grid network with one shortest route from a laptop to a server', 420) + '</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:28px;margin-top:16px">' +
        card('Integral flow', L('TU and ' + m('\\mathbf b') + ' of 1, −1, 0 give an integral optimal corner. With no loops, one integral unit follows one path, so every ' + m('f_{ij}\\in\\{0,1\\}') + ': the unit is not split.', 29, False)) +
        card('No loops', L('Every delay is positive. A unit circling a loop only adds cost, so the optimum has none.', 29, False), 'red') +
        '</div>', 'justify-content:flex-start'), 'Notes p. 79. 40 links give 80 arcs and 80 variables; 25 balance rows.', '79'))
    r = ROUTE; ws = [wt(W1, a, b) for a, b in zip(r, r[1:])]
    out.append(slide(S6, 'The shortest route', stage(two(
        L('The LP returns ' + m('f_{ij}=1') + ' on eight arcs and 0 elsewhere. They form the route', 31, False) +
        M('1\\to2\\to3\\to4\\to9\\to10\\to15\\to20\\to25', 38) +
        L('Its delay is the objective value:', 31, style='margin-top:10px') +
        M('z^{*}=' + '+'.join(map(str, ws)) + f'={sum(ws)}', 40, 'f') +
        ann('The route first runs along the top row, then turns down. Distance labels prove that no route is shorter.', 'margin-top:14px', True),
        figs.grid_s(W1, route=ROUTE, aria='The shortest route from node 1 to node 25, drawn thick'))), 'Notes p. 80.', '80'))
    D = DIST
    pan = panel('EXAMPLE', 'Labels ' + m('d_k') + ' from Dijkstra’s algorithm (Chapter 6a): the shortest distance from node 1 to node ' + m('k') + '.', [('a', 'Show that every route from 1 to 25 has delay ≥ 31.', True)],
                fig=labtab(D, ROUTE, 24))
    sol = solv('SOLUTION', [
        nstep(1, M('d_j\\le d_i+w_{ij}\\quad\\text{for every arc }(i,j)', 36), 'a label is never more than a neighbor’s label plus the link', f=False, mt=0),
        nstep(2, M('\\sum_{t}w_{v_tv_{t+1}}\\ge\\sum_t\\big(d_{v_{t+1}}-d_{v_t}\\big)', 36), 'add step 1 along any route ' + m('1=v_0,\\dots,v_k=25'), mt=12),
        nstep(3, M('=d_{25}-d_1=31-0=31', 38), 'the sum telescopes', mt=12),
        nstep(4, M('\\begin{aligned}d_{20}&=\\min(22+4,\\ 31+6,\\ 31+5)=26\\\\ d_{25}&=\\min(26+5,\\ 35+4)=31\\end{aligned}', 32), 'two label checks over all neighbors', mt=12),
        nstep(5, L('The route of the last slide has delay 31, so it is shortest.', 30, False), mt=12)])
    out.append(example(S6, 'Proof with distance labels', 'Optimality', pan, sol, 'Added. The negated labels are node prices, as in Section 5.', '80'))
    wr = WRONG_ROUTE; ww = [wt(W1, a, b) for a, b in zip(wr, wr[1:])]
    out.append(slide(S6, 'A route that looks short', stage(two(
        L('The route ' + m('1\\to6\\to7\\to8\\to9\\to14\\to19\\to24\\to25') + ' also has eight links, the fewest possible: every route needs four steps right and four down.', 31, False) +
        M('' + '+'.join(map(str, ww)) + f'={sum(ww)}', 40, 'f') +
        L('It is 15 longer than the shortest route. Its links 7–8 and 8–9 alone cost 16.', 31, style='margin-top:12px') +
        ann('Common error: counting links instead of adding delays, or keeping the first route that reaches node 25.', 'margin-top:16px', True),
        figs.grid_s(W1, route=WRONG_ROUTE, aria='A route of eight links with delay 46'))), 'Notes p. 80. Every route from 1 to 25 needs at least 8 links: 4 steps right and 4 steps down.', '80'))
    D2 = [0, 6, 13, 15, 17, 3, 7, 8, 15, 17, 7, 9, 10, 14, 19, 12, 11, 11, 15, 23, 21, 16, 14, 16, 20]
    R2 = [1, 2, 7, 12, 13, 18, 23, 24, 25]
    pan = panel('EXTRA EXAMPLE', 'The same grid with the second set of numbers (used for the tree, the flow and the cut) read as delays.', [('a', 'Find the shortest route from 1 to 25.', True)],
                fig=figs.grid_s(W2, route=R2, k=0.8, aria='The grid with the second set of numbers and the route of delay 20'))
    sol = solv('SOLUTION', [
        nstep(1, L('Run Dijkstra from node 1, e.g. ' + m('d_6=3,\\ d_2=6,\\ d_7=\\min(3+9,6+1)=7') + '. Final labels below; route nodes in bold.', 28, False) + labtab(D2, R2, 22), f=False, mt=0),
        nstep(2, M('1\\to2\\to7\\to12\\to13\\to18\\to23\\to24\\to25', 32), 'follow each node back to the neighbor that set its label', mt=8),
        nstep(3, M('6+1+2+1+1+3+2+4=20=d_{25}', 32), 'delay of the route', mt=8),
        nstep(4, L('By the label argument, no route is shorter than 20.', 28, False), mt=8)])
    out.append(example(S6, 'Shortest route, second weights', 'Extra example', pan, sol, 'Extra example, added. The route drops to row 2 at once because link 2–7 costs 1.'))
    out.append(slide(S6, 'A spanning tree as a program', stage(
        L('A spanning tree joins all 25 nodes with 24 links and no cycle. The constraint "no cycle" is not a balance row, so the MTZ model adds order variables.', 32, False) +
        '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:24px;margin-top:20px">' +
        card('Arcs both ways', L('Each link ' + m('\\{i,j\\}') + ' gives arcs ' + m('(i,j)') + ' and ' + m('(j,i)') + '. ' + m('x_{ij}=1') + ' makes ' + m('i') + ' the parent of ' + m('j') + '.', 29, False)) +
        card('A root', L('Node ' + m('r=1') + ' is the root. Every other node has exactly one parent.', 29, False), 'red') +
        card('Order numbers', L('Each node gets a continuous order number ' + m('o_i') + '. A child must have a larger number than its parent. This rules out cycles.', 29, False), 'gold') +
        '</div>' +
        ann('This is the Miller–Tucker–Zemlin (MTZ) way of forbidding cycles. The tree is chosen by a mixed-integer linear program (MILP).', 'margin-top:20px', True),
        'justify-content:flex-start'), 'Notes pp. 81–82.', '81–82'))
    out.append(slide(S6, 'The MTZ model', stage(
        M('\\begin{aligned}\\min\\ & \\sum_{(i,j)\\in\\mathcal A}c_{ij}x_{ij}\\\\ \\text{s.t.}\\ & \\textstyle\\sum_{i}x_{iv}=1\\quad v\\ne r, \\qquad \\sum_i x_{ir}=0\\\\ & \\textstyle\\sum_{(i,j)}x_{ij}=n-1\\\\ & o_r=1,\\qquad 2\\le o_i\\le n\\quad i\\ne r\\\\ & o_i-o_j+n\\,x_{ij}\\le n-1\\quad (i,j)\\in\\mathcal A,\\ i,j\\ne r\\\\ & x_{ij}\\in\\{0,1\\}\\end{aligned}', 38) +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:28px;margin-top:14px">' +
        card('If ' + m('x_{ij}=1'), M('o_i-o_j+n\\le n-1\\ \\Rightarrow\\ o_j\\ge o_i+1', 32)) +
        card('If ' + m('x_{ij}=0'), M('o_i-o_j\\le n-1', 32) + L('always true, since ' + m('o_i-o_j\\le n-2') + '.', 28, False), 'red') +
        '</div>' + ann('Here ' + m('n=|V|=25') + ', ' + m('c_{ij}') + ' is the weight of link ' + m('\\{i,j\\}') + ', and the ' + m('o_i') + ' are continuous.', 'margin-top:12px', True), 'justify-content:flex-start'), 'Notes p. 83. Here n = 25. The row Σx = n − 1 follows from the parent rows and can be dropped.', '83'))
    out.append(slide(S6, 'Why the order numbers forbid cycles', stage(
        L('Suppose the chosen arcs contain a directed cycle ' + m('v_1\\to v_2\\to\\cdots\\to v_k\\to v_1') + '.', 34, False) +
        nstep(1, L('The root has no parent, so it is not on the cycle: each ' + m('v_t\\ne r') + '.', 32, False), mt=20) +
        nstep(2, M('o_{v_2}\\ge o_{v_1}+1,\\ \\ o_{v_3}\\ge o_{v_2}+1,\\ \\ \\dots,\\ \\ o_{v_1}\\ge o_{v_k}+1', 38), 'each arc of the cycle has x = 1', mt=18) +
        nstep(3, M('o_{v_1}\\ge o_{v_1}+k\\ \\Rightarrow\\ 0\\ge k', 40), 'add the k inequalities; the o terms cancel', mt=18) +
        nstep(4, L('This is false for ' + m('k\\ge1') + '. So no cycle exists. Each non-root node has one parent; following parents never repeats a node, so it ends at the root.', 32, False), mt=18) +
        tbox('Result', '<p>The chosen arcs form a spanning tree directed away from the root.</p>', True, True, 'margin-top:22px', sm=True),
        'justify-content:flex-start'), 'Notes p. 83 states that MTZ enforces a single rooted tree; the argument is added.', '83'))
    out.append(slide(S6, 'The cheapest spanning tree', stage(two(
        L('The mixed-integer program, solved by branch and bound, returns a tree of weight', 31, False) +
        M('z^{*}=63', 46, 'f') +
        L('The order rows carry the coefficient ' + m('n=25') + ', so the TU guarantee is lost. Here the LP relaxation gives 51.24, below 63, so a MILP solver uses branch and bound.', 30, style='margin-top:14px') +
        ann('Link ' + m('\\{21,22\\}') + ' also weighs 9 and may replace ' + m('\\{16,21\\}') + ': a second tree of weight 63.', 'margin-top:14px', True),
        figs.grid_s(W2, tree=TREE, aria='A cheapest spanning tree of the grid, weight 63, drawn thick'))), 'Notes p. 84. Prim or Kruskal (Chapter 6a) find the same weight much faster.', '84'))
    rows = [['1', '2–7, 5–10, 7–8, 12–13, 13–18, 14–19, 16–17', '—', '7'],
            ['2', '3–4, 4–5, 7–12, 9–10, 10–15, 12–17, 19–24, 23–24', '—', '16'],
            ['3', '1–6, 18–23, 22–23', '17–18', '9'],
            ['4', '6–11, 9–14, 15–20, 24–25', '13–14', '16'],
            ['5', '—', '17–22, 20–25', '0'],
            ['6', '1–2', '4–9', '6'],
            ['7', '—', '2–3, 8–9, 8–13, 11–16, 14–15, 18–19', '0'],
            ['9', '16–21', '3–8, 6–7, 11–12, 19–20, 21–22', '9']]
    out.append(slide(S6, 'Check with Kruskal’s algorithm', stage(
        L('Kruskal (Chapter 6a): take links from lightest up; skip a link that would close a cycle.', 32, False) +
        tbl(['Weight', 'Links taken', 'Links skipped', 'Added'], rows, 26, extra='margin-top:14px') +
        M('7+16+9+16+6+9=63\\quad\\text{with }7+8+3+4+1+1=24\\ \\text{links}', 36, 'f') +
        ann('The tie at weight 9: once 16–21 is taken, 21–22 closes a cycle, and the other way round.', 'margin-top:8px', True),
        'justify-content:flex-start'), 'Notes p. 84. Within one weight the order of the links does not change the total.', '84'))
    out.append(slide(S6, 'Maximum flow as a program', stage(
        L('Now read the second set of numbers as capacities ' + m('u_{ij}') + ', in Gb/s. How much can node 1 send to node 25?', 33, False) +
        M('\\begin{aligned}\\max\\ & F\\\\ \\text{s.t.}\\ & \\sum_{j}f_{vj}-\\sum_{i}f_{iv}=\\begin{cases}F&v=1\\\\-F&v=25\\\\0&\\text{otherwise}\\end{cases}\\\\ & 0\\le f_{ij}\\le u_{ij},\\quad F\\ge0\\end{aligned}', 40, 'f') +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:28px;margin-top:14px">' +
        card('F is a variable', L('Move it to the left: column ' + m('F') + ' has ' + m('-1') + ' in row 1 and ' + m('+1') + ' in row 25, so the matrix stays TU. With integral capacities the optimum ' + m('F') + ' is integral.', 29, False)) +
        card('Size', L('80 arc flows plus ' + m('F') + '; 25 balance rows; 80 capacity bounds.', 29, False), 'red') +
        '</div>', 'justify-content:flex-start'), 'Notes p. 86.', '86'))
    out.append(slide(S6, 'A maximum flow of 9', stage(two(
        L('The LP returns ' + m('F^{*}=9') + '. A flow arc reads ' + m('f/u') + '.', 31, False) +
        L('Both arcs out of node 1 are full: 6 of 6 and 3 of 3. Node 1 cannot send more.', 31, style='margin-top:12px') +
        nstep(1, M('F=\\text{flow out of }X-\\text{flow into }X', 34), 'add the balance rows of the nodes in a set X that holds 1, not 25', mt=16) +
        nstep(2, M('F\\le u(X)=u_{1,2}+u_{1,6}=6+3=9', 34), 'X = {1}: flow out ≤ capacity, flow in ≥ 0', mt=12) +
        ann('So 9 is the maximum. Many other flows also reach 9.', 'margin-top:12px', True),
        figs.grid_s(W2, flow=FLOW, cut_arcs=[(1, 2), (1, 6)], aria='A maximum flow of value 9; the two arcs out of node 1 are full'))), 'Notes p. 87.', '87'))
    prow = []
    for p, a in PATHS:
        prow.append([' → '.join(map(str, p)), str(a)])
    out.append(slide(S6, 'The flow as seven routes', stage(two(
        L('Start from zero flow and augment along these routes in order (Ford–Fulkerson, Chapter 6a). Each route carries the least capacity left on its arcs; e.g. route 2 meets 15 → 20 with 4 − 1 = 3 left.', 31, False) +
        tbl(['Route', 'Units'], prow, 26, extra='margin-top:12px') +
        M('F^{*}=1+3+1+1+1+1+1=9', 38, 'f'),
        figs.grid_s(W2, flow=FLOW, aria='The maximum flow of value 9'))), 'Notes p. 87. Each route uses only arcs that go right or down.', '87'))
    out.append(slide(S6, 'Minimum cut as a program', stage(
        L('A cut splits the nodes into a source side ' + m('S') + ' and a sink side ' + m('T') + ', with ' + m('1\\in S') + ' and ' + m('25\\in T') + '. Its capacity is the sum of the capacities of the arcs from ' + m('S') + ' to ' + m('T') + '.', 32, False) +
        M('\\begin{aligned}\\min\\ & \\sum_{(i,j)\\in\\mathcal A}u_{ij}x_{ij}\\\\ \\text{s.t.}\\ & x_{ij}\\ge y_i-y_j\\quad\\forall(i,j)\\in\\mathcal A\\\\ & y_1=1,\\ \\ y_{25}=0,\\qquad x_{ij},y_v\\in\\{0,1\\}\\end{aligned}', 40, 'f') +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:28px;margin-top:14px">' +
        card('y: the sides', L(m('y_v=1') + ' puts node ' + m('v') + ' in ' + m('S') + '; ' + m('y_v=0') + ' puts it in ' + m('T') + '.', 29, False)) +
        card('x: the cut arcs', L('If ' + m('i\\in S') + ' and ' + m('j\\in T') + ', then ' + m('x_{ij}\\ge1') + ' and the arc is paid for. Otherwise ' + m('x_{ij}=0') + ' is allowed.', 29, False), 'red') +
        '</div>', 'justify-content:flex-start'), 'Notes p. 89.', '89'))
    out.append(slide(S6, 'A minimum cut of 9', stage(two(
        L('The program returns ' + m('y_1=1') + ', every other ' + m('y_v=0') + ', and ' + m('x=1') + ' on ' + m('(1,2)') + ' and ' + m('(1,6)') + ':', 31, False) +
        M('z^{*}=6+3=9=F^{*}', 40, 'f') +
        L('The minimum cut equals the maximum flow, as the max-flow min-cut theorem (Chapter 6a) states.', 31, style='margin-top:12px') +
        tbox('Two more cuts of 9', '<p>' + m('T=\\{25\\}') + ': ' + m('u_{20,25}+u_{24,25}=5+4') + '. ' + m('T=\\{24,25\\}') + ': ' + m('u_{19,24}+u_{23,24}+u_{20,25}=2+2+5') + '.</p>', True, True, 'margin-top:14px', sm=True) +
        ann('With ' + m('0\\le x,y\\le1') + ' the LP also gives 9. For the flow of value 9, by the balance rows: ' + m('\\sum u_{ij}x_{ij}\\ge\\sum f_{ij}x_{ij}\\ge\\sum f_{ij}(y_i-y_j)=9(y_1-y_{25})=9') + '.', 'margin-top:12px', True),
        figs.grid_s(W2, cut_arcs=[(1, 2), (1, 6)], cut=[(125, 0), (125, 85), (0, 85)], aria='The minimum cut around node 1: arcs (1,2) and (1,6)'))), 'Notes p. 90 shows the cut around node 1; the two other cuts are added.', '90'))
    pan = panel('EXTRA EXAMPLE', 'The capacity of arc (1, 6) is raised from 3 to 5.', [('a', 'Does the maximum flow grow?', True)])
    sol = solv('SOLUTION', [
        nstep(1, M('u(\\{1\\})=6+5=11', 38), 'the cut around node 1 grows', f=False, mt=0),
        nstep(2, M('u(V\\setminus\\{25\\})=u_{20,25}+u_{24,25}=5+4=9', 36), 'the cut around node 25 is unchanged', mt=14),
        nstep(3, M('F\\le 9', 40), 'every flow is at most every cut', mt=14),
        nstep(4, L('The old flow of 9 is still feasible. So ' + m('F^{*}=9') + ': raising one capacity does not help while another cut of 9 remains.', 30, False), mt=14)])
    out.append(example(S6, 'A larger capacity', 'Extra example', pan, sol, 'Extra example, added. Common error: raising the capacity of a cut arc and expecting more flow when the minimum cut is not unique.'))
    pan = panel('EXTRA EXAMPLE', 'Use the first set of numbers (the delays) as capacities.', [('a', 'Bound the flow from 1 to 25 with the cut around node 1.', True), ('b', 'What is the maximum flow?', True)])
    sol = solv('SOLUTION', [
        nstep(1, M('u(\\{1\\})=u_{1,2}+u_{1,6}=2+6=8', 38), 'first-set numbers of links 1–2 and 1–6', f=False, mt=0),
        nstep(2, M('u(V\\setminus\\{25\\})=u_{20,25}+u_{24,25}=5+4=9', 36), 'a weaker bound', mt=14),
        nstep(3, L('Routes 1–2–3–4–5–10–15–20–25 (2 units), 1–6–11–12–13–14–15–20–25 (2) and 1–6–11–16–17–18–19–24–25 (4) carry 8, so ' + m('F^{*}=8') + ' and the minimum cut is the cut around node 1.', 30, False), mt=14)])
    out.append(example(S6, 'Other capacities', 'Extra example', pan, sol, 'Extra example, added. Checked with an LP solver and with a max-flow routine.'))
    out.append(secsum(S6, [('Shortest route', 'One unit from 1 to 25; TU gives a 0–1 corner, positive delays exclude loops. Delay 31.'),
                           ('Proof', 'Labels with ' + m('d_j\\le d_i+w_{ij}') + ' bound every route.'),
                           ('Tree', 'MTZ order numbers forbid cycles; weight 63, solved as a MILP.'),
                           ('Max flow', m('\\max F') + ' with ' + m('\\pm F') + ' at the ends; value 9.'),
                           ('Min cut', m('x_{ij}\\ge y_i-y_j') + '; capacity 9 equals the maximum flow.'),
                           ('Ties', 'Two trees of 63, three cuts of 9.')], '78–90'))
    return out

def chapter_summary():
    return slide('Summary', 'Chapter summary', stage('<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:26px">' +
        card('Flow program', L(m('\\min\\mathbf c^{\\mathsf T}\\mathbf f') + ', ' + m('\\mathbf A\\mathbf f=\\mathbf b') + ', ' + m('\\boldsymbol\\ell\\le\\mathbf f\\le\\mathbf u') + ' with an incidence matrix.', 30, False)) +
        card('Integrality', L('TU matrix and integral ' + m('\\mathbf b,\\boldsymbol\\ell,\\mathbf u') + ': integral corners. A side row can break it.', 30, False), 'red') +
        card('Network simplex', L('A basis of a connected network is a spanning tree; pivots add and subtract along a cycle.', 30, False), 'gold') +
        card('Transportation', L('Supply rows ' + m('\\le s_i') + ', demand rows ' + m('=d_j') + '. Example: 22.', 30, False), 'gold') +
        card('Assignment and transshipment', L('Assignment: supplies and demands of 1, cost 43. Transshipment: routers with ' + m('b=0') + ', cost 325.', 30, False)) +
        card('Grid', L('Route 31, tree 63 (MILP), maximum flow 9 = minimum cut 9.', 30, False), 'red') +
        '</div>'), 'Summary of Chapter 6b.', '56–90', 'dark')
