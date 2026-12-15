"""Ch. 6b slides: cover, contents, Section 1 (network flows as LPs) and Section 2 (unimodularity and network simplex)."""
from kit import *
import figs
from data import *

S1, S2 = 'Network Flows as Linear Programs', 'Unimodularity and Network Simplex'
SECS = [S1, S2, 'The Transportation Problem', 'The Assignment Problem', 'The Transshipment Problem', 'The Grid Solved as Linear Programs']

def cover():
    return ('<section class="slide cover" data-p="">\n <div style="flex:1;display:grid;grid-template-columns:1fr auto;align-items:center">\n  <div>\n'
            '   <p class="cv-eb">EE 512 &nbsp;•&nbsp; Optimization for Communication Networks</p>\n'
            '   <svg width="200" height="8" aria-label="Accent rule" style="display:block;margin:36px 0 52px"><rect width="200" height="8" fill="#C8102E"/></svg>\n'
            '   <p class="cv-ch">CHAPTER 6𝑏</p>\n   <p class="cv-t" style="margin-top:18px">Network Flow Programming</p>\n  </div>\n  <p class="bignum" style="white-space:nowrap">6𝑏</p>\n </div>\n'
            ' <div class="cv-band"><p><b>Dr. Huseyin Ugur Yildiz</b> &nbsp;·&nbsp; reading: Chinneck, <i>Practical Optimization: A Gentle Introduction</i>, Chapter 10</p></div>\n <aside>Cover of the Chapter 6b deck.</aside>\n</section>\n')

def contents():
    col = lambda xs, k0: '<div>' + ''.join(f'<p><b>{k0 + i}</b>{x}</p>' for i, x in enumerate(xs)) + '</div>'
    return slide('Contents', 'What this chapter covers', stage(
        f'<div class="toc" style="display:grid;grid-template-columns:1fr 1fr;gap:0 80px">{col(SECS[:3], 1)}{col(SECS[3:], 4)}</div>'),
        'Sections of Chapter 6b, in the order of the notes (pages 56–90 of Chapter 6).')

def secsum(sec, items, p=''):
    """A section summary: up to six short cards."""
    kinds = ['', 'red', 'gold', 'gold', '', 'red']
    cards = ''.join(card(h, L(t, 29, False), kinds[i % 6]) for i, (h, t) in enumerate(items))
    return slide(sec, 'Section summary', stage(f'<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:26px">{cards}</div>'),
                 'Summary of the section.', p)

# ------------------------------------------------------------------ section 1
def sec1():
    out = [opener(1, S1, p='56–60')]
    out.append(slide(S1, 'From a network to a linear program', stage(
        '<div style="display:grid;grid-template-columns:minmax(0,1fr) 600px;gap:40px;align-items:center"><div>' +   # bullets left, illustration right
        li('Many network problems can be written as linear programs (LPs). The constraint matrix then has a special pattern.', size=32) +
        li('One variable per arc: the amount of flow it carries.', True, 32) +
        li('One equation per node: what leaves the node minus what enters it equals the net supply of the node. This is flow conservation.', True, 32) +
        li('Each arc has bounds on its flow and a cost per unit of flow. The objective is the total cost.', True, 32) +
        li('An arc with one end outside the network brings flow in or takes it out. It models a source or a sink.', True, 32) +
        li('Network flow programming means writing a network problem in this form and solving it as an LP.', True, 32) + '</div>' +
        illus('network', 'Ship, truck, factory, power line, cell tower and plane joined by a network; one route highlighted', 600) + '</div>'),
        'Notes p. 56.', '56'))
    out.append(slide(S1, 'Flow variables and the total cost', stage(two(
        tbox('Flow variable', '<p>Arc ' + m('(i,j)') + ' carries ' + m('f_{ij}\\ge 0') + ' units, from ' + m('i') + ' to ' + m('j') + '.</p>', sm=True) +
        tbox('Unit cost', '<p>Each unit on arc ' + m('(i,j)') + ' costs ' + m('c_{ij}') + '. A negative cost is a gain.</p>', f=True, style='margin-top:16px', sm=True) +
        L('The minimum-cost flow problem chooses the flows that minimize the total cost:', 32, style='margin-top:18px') +
        M('\\min\\ z=\\sum_{(i,j)} c_{ij}\\,f_{ij}', 46, 'f') +
        ann('Example: arc ' + m('(B,D)') + ' costs 3.7 per unit. Four units on it add ' + m('3.7\\cdot 4=14.8') + ' to ' + m('z') + '.', 'margin-top:12px', True),
        figs.f4('c', aria='The flow network with the unit cost of each arc'))), 'Notes pp. 56, 58. The figure is the network used through this section; the numbers are unit costs.', '56, 58'))
    out.append(slide(S1, 'Flow balance at a node', stage(two(
        L('Balance at node ' + m('i') + ': flow out minus flow in, over arcs inside the network, equals the net supply ' + m('b_i') + '.', 32, False) +
        M('\\sum_{j:(i,j)} f_{ij}-\\sum_{k:(k,i)} f_{ki}=b_i', 44, 'f') +
        tbl(['Node', 'Out', 'In', m('b'), 'Kind'], [[m('i'), '4 + 6 = 10', '3 + 2 = 5', '5', 'source, ' + m('b\\gt 0')],
                                                  [m('j'), '1 + 4 = 5', '3 + 2 = 5', '0', 'router'],
                                                  [m('k'), '3 + 1 = 4', '5 + 2 = 7', '−3', 'sink, ' + m('b\\lt 0')]], 28, extra='margin-top:16px') +
        ann('The dashed arc at a source brings ' + m('b_i') + ' units in from outside; at a sink it takes ' + m('-b_i') + ' units out.', 'margin-top:12px', True),
        figs.node_kinds(), 640)), 'Notes p. 57. Left to right in the figure: a source i, a router j (net supply 0), a sink k.', '57'))
    out.append(slide(S1, 'Total supply equals total demand', stage(
        L('Add the balance rows of all nodes. Watch what happens to one arc ' + m('(i,j)') + '.', 34, False) +
        nstep(1, L(m('f_{ij}') + ' appears in row ' + m('i') + ' with ' + m('+1') + ' (it leaves ' + m('i') + ').', 32, False), mt=20) +
        nstep(2, L(m('f_{ij}') + ' appears in row ' + m('j') + ' with ' + m('-1') + ' (it enters ' + m('j') + '). It appears in no other row.', 32, False)) +
        nstep(3, M('\\sum_i\\Big(\\sum_j f_{ij}-\\sum_k f_{ki}\\Big)=\\sum_{(i,j)}(f_{ij}-f_{ij})=0', 36), 'the two entries of every arc cancel', mt=16) +
        nstep(4, M('\\sum_i b_i=0', 36), 'the right sides add up the same way', mt=16) +
        tbox('Two consequences', '<p>A network without outside arcs is feasible only if total supply equals total demand. When the totals match, any one balance row follows from the others and can be dropped.</p>', True, True, 'margin-top:16px', sm=True),
        'justify-content:flex-start'), 'Notes p. 57. This is why one balance row is redundant.', '57'))
    out.append(slide(S1, 'Bounds and the arc label', stage(two(
        L('Each arc has a lower bound ' + m('\\ell_{ij}') + ' and an upper bound (capacity) ' + m('u_{ij}') + ':', 32, False) +
        M('\\ell_{ij}\\le f_{ij}\\le u_{ij}', 46, 'f') +
        tbox('Arc label', '<p>The figure writes ' + m('[\\ell,u,c]') + ' on each arc. A missing value means ' + m('\\ell=0') + ', ' + m('u=\\infty') + ' or ' + m('c=0') + '.</p>', f=True, style='margin-top:16px', sm=True) +
        ann('A link of capacity 25 and cost 6 reads ' + m('[0,25,6]') + '. A lower bound above zero forces flow onto an arc: ' + m('(B,D)') + ' must carry at least 4 units.', 'margin-top:14px', True),
        figs.f4('luc', aria='The flow network, each arc labelled with lower bound, capacity and cost'))), 'Notes pp. 58–59. Usually the lower bound is 0.', '58–59'))
    out.append(slide(S1, 'Arcs with one end outside', stage(two(
        L('Three dashed arcs have one end outside the network (also called phantom arcs). Each one sets the net supply of its node.', 32, False) +
        nstep(1, L('Into ' + m('A') + ', ' + m('[0,12,5]') + ': ' + m('f_{\\to A}') + ' units enter, ' + m('0\\le f_{\\to A}\\le 12') + ', each costs 5. So ' + m('b_A=f_{\\to A}') + '.', 30, False), mt=14) +
        nstep(2, L('Out of ' + m('C') + ', ' + m('[0,4,-6]') + ': up to 4 units are sold at ' + m('C') + ', each earns 6. So ' + m('b_C=-f_{C\\to}') + '.', 30, False), mt=14) +
        nstep(3, L('Out of ' + m('D') + ', ' + m('[8,8,0]') + ': exactly 8 units are delivered. So ' + m('b_D=-8') + '.', 30, False), mt=14) +
        nstep(4, L(m('B') + ' has no outside arc, so ' + m('b_B=0') + '.', 30, False), mt=14),
        figs.f4('luc', xhi='ACD', aria='The flow network with its three outside arcs marked'))), 'Notes pp. 56, 59. An outside arc makes the net supply of its node a variable with bounds.', '56, 59'))
    inc = [['A', '1', '1', '1', '0', '0'], ['B', '−1', '0', '0', '1', '0'], ['C', '0', '−1', '0', '0', '1'], ['D', '0', '0', '−1', '−1', '−1']]
    out.append(slide(S1, 'The node–arc incidence matrix', stage(two(
        L('Write the balance rows as one matrix ' + m('\\mathbf A') + ': one row per node, one column per inner arc.', 32, False) +
        tbox('Column of arc (i, j)', '<p>' + m('+1') + ' in row ' + m('i') + ' (the tail), ' + m('-1') + ' in row ' + m('j') + ' (the head), ' + m('0') + ' elsewhere.</p>', sm=True, style='margin-top:14px') +
        tbl(['Node', m('(A,B)'), m('(A,C)'), m('(A,D)'), m('(B,D)'), m('(C,D)')], inc, 28, extra='margin-top:18px') +
        ann('Row ' + m('C') + ' reads ' + m('f_{CD}-f_{AC}') + ': out minus in.', 'margin-top:10px', True),
        figs.f4('plain', hi=['CD'], ring='CD', aria='The arc (C, D) leaves C and enters D'))), 'Notes pp. 57, 60. Every column has exactly one +1 and one −1.', '57, 60'))
    out.append(slide(S1, 'The minimum-cost flow program', stage(
        L('With ' + m('\\mathbf f') + ' the vector of arc flows, the whole model is:', 34, False) +
        M('\\begin{aligned}\\min\\ \\ & z=\\mathbf c^{\\mathsf T}\\mathbf f\\\\ \\text{subject to}\\ \\ & \\mathbf A\\mathbf f=\\mathbf b\\\\ & \\boldsymbol\\ell\\le\\mathbf f\\le\\mathbf u\\end{aligned}', 48, 'f') +
        '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:24px;margin-top:26px">' +
        card('Rows', L('One balance row per node. ' + m('\\mathbf A') + ' is the incidence matrix.', 30, False)) +
        card('Columns', L('One variable per arc, with its bounds and its cost.', 30, False), 'red') +
        card('Data', L(m('\\mathbf b') + ' supplies and demands, ' + m('\\mathbf c') + ' costs, ' + m('\\boldsymbol\\ell,\\mathbf u') + ' bounds.', 30, False), 'gold') +
        '</div>' + ann('An outside arc with bounds can stay as an extra variable. It can also become a range on its node row, as in the next example.', 'margin-top:22px', True),
        'justify-content:flex-start'), 'Notes pp. 56–58.', '56–58'))
    # worked example
    pan = panel('EXAMPLE', 'Traffic enters at A for 5 a unit. D needs exactly 8 units. Traffic sold at C earns 6 a unit.',
                [('a', 'Write the objective.', True), ('b', 'Express it in the five inner flows.', True)], fig=figs.f4('luc', k=0.64, aria='The labelled flow network'))
    sol = solv('SOLUTION', [
        nstep(1, M('\\min\\ z=5f_{\\to A}-6f_{C\\to}+2.5f_{AD}+3.7f_{BD}+0.5f_{CD}', 34), 'cost of every arc; a gain enters with a minus sign', f=False, mt=0),
        nstep(2, M('f_{\\to A}=f_{AB}+f_{AC}+f_{AD}', 36), 'balance at A: what enters leaves on the three arcs', mt=18),
        nstep(3, M('f_{C\\to}=f_{AC}-f_{CD}', 36), 'balance at C: in on (A, C), out on (C, D) and the outside arc', mt=18),
        nstep(4, M('z=5f_{AB}-f_{AC}+7.5f_{AD}+3.7f_{BD}+6.5f_{CD}', 34), 'substitute and collect: 5 − 6 = −1 on ' + m('f_{AC}') + ', 5 + 2.5 on ' + m('f_{AD}') + ', 6 + 0.5 on ' + m('f_{CD}') + '', mt=18)])
    out.append(example(S1, 'Worked example: the flow program (1/4)', 'Objective', pan, sol, 'Notes pp. 59–60.', '59–60'))
    pan = panel('EXAMPLE', 'Same network. Each outside arc becomes a range on its node row.',
                [('c', 'Write one balance row per node.', True), ('d', 'Write the bounds of the inner arcs.', True)], fig=figs.f4('luc', k=0.7, xhi='ACD', aria='The labelled flow network'))
    sol = solv('SOLUTION', [
        nstep(1, M('A:\\ \\ 0\\le f_{AB}+f_{AC}+f_{AD}\\le 12', 36), m('b_A=f_{\\to A}') + ', and 0 ≤ ' + m('f_{\\to A}') + ' ≤ 12', f=False, mt=0),
        nstep(2, M('B:\\ \\ f_{BD}-f_{AB}=0', 36), 'no outside arc', mt=12),
        nstep(3, M('C:\\ \\ -4\\le f_{CD}-f_{AC}\\le 0', 36), 'out minus in = −' + m('f_{C\\to}') + ', and 0 ≤ ' + m('f_{C\\to}') + ' ≤ 4', mt=12),
        nstep(4, M('D:\\ \\ -f_{AD}-f_{BD}-f_{CD}=-8', 36), 'three arcs enter D, eight units leave', mt=12),
        nstep(5, M('f_{AC}\\le 6,\\quad f_{AD}\\le 3,\\quad f_{BD}\\ge 4,\\quad \\mathbf f\\ge 0', 36), 'from the labels', mt=12)])
    out.append(example(S1, 'Worked example: the flow program (2/4)', 'Constraints', pan, sol,
                       'Notes p. 60. Common error: writing row C with the upper limit only. The outside arc also has the lower bound 0, so row C needs both limits.', '60'))
    pan = panel('EXAMPLE', 'Use the two equality rows to remove two variables from z.',
                [('e', 'Eliminate ' + m('f_{AB}') + ' with row B and ' + m('f_{CD}') + ' with row D.', True), ('f', 'Write z in ' + m('f_{BD}') + ', ' + m('f_{AD}') + ' and ' + m('f_{AC}') + ' only.', True)])
    sol = solv('SOLUTION', [
        nstep(1, M('f_{AB}=f_{BD}', 38), 'row B', f=False, mt=0),
        nstep(2, M('f_{CD}=8-f_{AD}-f_{BD}', 38), 'row D', mt=16),
        nstep(3, M('\\begin{aligned}z=\\ &5f_{BD}-f_{AC}+7.5f_{AD}+3.7f_{BD}\\\\ &+6.5(8-f_{AD}-f_{BD})\\end{aligned}', 32), 'substitute both into z from part (b)', mt=12),
        nstep(4, M('z=52+2.2\\,f_{BD}+1.0\\,f_{AD}-f_{AC}', 40), '5 + 3.7 − 6.5 = 2.2;  7.5 − 6.5 = 1.0;  6.5 · 8 = 52', mt=16),
        nstep(5, M('C:\\ -4\\le 8-f_{AD}-f_{BD}-f_{AC}\\le 0', 36), 'row C with ' + m('f_{CD}') + ' replaced', mt=16)])
    out.append(example(S1, 'Worked example: the flow program (3/4)', 'Reduction', pan, sol, 'Added derivation: the reduced objective gives an exact optimality argument.', '60'))
    pan = panel('EXAMPLE', 'Minimize z = 52 + 2.2 ' + m('f_{BD}') + ' + 1.0 ' + m('f_{AD}') + ' − ' + m('f_{AC}') + '.',
                [('g', 'Find the least-cost flow and its cost.', True), ('h', 'Check every row.', True)], fig=figs.f4('f', k=0.68, aria='The least-cost flow'))
    sol = solv('SOLUTION', [
        nstep(1, L('Each term is smallest at a bound: ' + m('f_{BD}=4') + ' (lower), ' + m('f_{AD}=0') + ' (lower), ' + m('f_{AC}=6') + ' (upper).', 30, False), f=False, mt=0),
        nstep(2, M('z\\ge 52+2.2\\cdot4+1.0\\cdot0-6=54.8', 38), 'no flow can do better than this bound', mt=14),
        nstep(3, M('f_{AB}=4,\\ \\ f_{CD}=8-0-4=4', 36), 'rows B and D', mt=14),
        nstep(4, L('Row ' + m('C') + ': ' + m('4-6=-2\\in[-4,0]') + '. Row ' + m('A') + ': ' + m('4+6+0=10\\le 12') + '. The bound is reached.', 30, False), mt=14),
        nstep(5, M('z^{*}=54.8', 44), '10 units enter, 8 reach D, 2 are sold at C', mt=14)])
    out.append(example(S1, 'Worked example: the flow program (4/4)', 'Solution', pan, sol,
                       'Notes pp. 59–60 give the model only; the solution is added. Per unit: route A–C–D costs 5.5, A–D 7.5, A–B–D 8.7; a unit sold at C gains 1. Common error: reading −6 as a gain of 6; each unit sold first enters at A for 5.', '59–60'))
    # extra examples
    pan = panel('EXTRA EXAMPLE', 'Same network, but a unit sold at C now earns only 4: the outside arc at C reads [0, 4, −4].',
                [('a', 'Write the reduced objective.', True), ('b', 'Find the least-cost flow.', True)])
    sol = solv('SOLUTION', [
        nstep(1, M('z=5f_{AB}+1\\cdot f_{AC}+7.5f_{AD}+3.7f_{BD}+4.5f_{CD}', 36), 'as in (1/4) with −4 for −6: 5 − 4 = 1 on ' + m('f_{AC}') + ', 0.5 + 4 = 4.5 on ' + m('f_{CD}') + '', f=False, mt=0),
        nstep(2, M('z=36+4.2f_{BD}+3f_{AD}+f_{AC}', 38), '' + m('f_{AB}') + ' = ' + m('f_{BD}') + ' and ' + m('f_{CD}') + ' = 8 − ' + m('f_{AD}') + ' − ' + m('f_{BD}') + '', mt=14),
        nstep(3, L('Now ' + m('f_{AC}') + ' has a positive coefficient, so it should be small; but row ' + m('C') + ' needs ' + m('f_{AC}\\ge f_{CD}=8-f_{AD}-f_{BD}') + '.', 30, False), mt=14),
        nstep(4, M('z\\ge 44+3.2f_{BD}+2f_{AD}', 38), 'put the smallest allowed ' + m('f_{AC}=8-f_{AD}-f_{BD}') + ' into z: 36 + 8 = 44, 4.2 − 1 = 3.2, 3 − 1 = 2', mt=14),
        nstep(5, M('z^{*}=44+3.2\\cdot4=56.8', 40), '' + m('f_{BD}') + ' = 4, ' + m('f_{AD}') + ' = 0, ' + m('f_{AC}') + ' = ' + m('f_{CD}') + ' = 4: nothing is sold at C', mt=14)])
    out.append(example(S1, 'A lower sale price', 'Extra example', pan, sol, 'Extra example, added. Selling at C now gains 4 − 5 = −1 per unit, so the sale stops.'))
    pan = panel('EXTRA EXAMPLE', 'Original prices, but D now needs exactly 10 units: the outside arc at D reads [10, 10, 0].',
                [('a', 'Find the least-cost flow.', True), ('b', 'Which bounds are active?', True)])
    sol = solv('SOLUTION', [
        nstep(1, M('z=65+2.2f_{BD}+1.0f_{AD}-f_{AC}', 38), 'part (3/4) with 10 in place of 8 in row D: 6.5 · 10 = 65', f=False, mt=0),
        nstep(2, L('Row ' + m('C') + ' needs ' + m('f_{AC}\\ge f_{CD}=10-f_{AD}-f_{BD}') + ', and ' + m('f_{AC}\\le 6') + '.', 30, False), mt=14),
        nstep(3, L('Take ' + m('f_{BD}=4') + ', ' + m('f_{AD}=0') + ': then ' + m('f_{CD}=6') + ' and ' + m('f_{AC}=6') + '. Each term of ' + m('z') + ' is at its best bound.', 30, False), mt=14),
        nstep(4, M('z^{*}=65+8.8+0-6=67.8', 40), '(b) active: ' + m('f_{AC}=6') + ' (upper), ' + m('f_{BD}=4') + ', ' + m('f_{AD}=0') + ', ' + m('f_{C\\to}=0') + ' (lower)', mt=14),
        nstep(5, L('Check: ' + m('A') + ': ' + m('4+6+0=10\\le 12') + '. ' + m('C') + ': ' + m('6-6=0') + '. ' + m('D') + ': ' + m('0+4+6=10') + '.', 30, False), mt=14)])
    out.append(example(S1, 'A larger delivery', 'Extra example', pan, sol, 'Extra example, added. The extra 2 units take the cheapest route A–C–D and use the room that sales used before.'))
    pan = panel('EXTRA EXAMPLE', 'A network of three nodes with arcs (1, 2), (2, 3), (1, 3) and no outside arcs. The data give b = (5, −2, −4).',
                [('a', 'Can any flow meet these balances?', True), ('b', 'Which change of ' + m('b_3') + ' makes it possible?', True)])
    sol = solv('SOLUTION', [
        nstep(1, M('b_1+b_2+b_3=5-2-4=-1\\ne0', 40), 'the balance rows always add to zero', f=False, mt=0),
        nstep(2, L('(a) No flow meets these balances, whatever the bounds.', 32, False), mt=18),
        nstep(3, M('b_3=-3:\\quad 5-2-3=0', 40), 'total supply then equals total demand', mt=18),
        nstep(4, L('(b) With ' + m('b_3=-3') + ' and no capacity limits, ' + m('f_{12}=2,\\ f_{13}=3,\\ f_{23}=0') + ' is one feasible flow: node 2 gets 2, node 3 gets 3.', 30, False), mt=18)])
    out.append(example(S1, 'A balance check', 'Extra example', pan, sol, 'Extra example, added. The sum test is necessary; capacities can still make a balanced problem infeasible.'))
    out.append(secsum(S1, [('Variables', 'One flow ' + m('f_{ij}') + ' per arc, with ' + m('\\ell_{ij}\\le f_{ij}\\le u_{ij}') + '.'),
                           ('Balance', 'Out minus in equals ' + m('b_i') + ': positive at a source, negative at a sink.'),
                           ('Sum', 'The balance rows add to zero, so ' + m('\\sum_i b_i=0') + '.'),
                           ('Matrix', 'Incidence matrix: each column has one ' + m('+1') + ' and one ' + m('-1') + '.'),
                           ('Outside arcs', 'They turn ' + m('b_i') + ' into a variable with bounds and a cost.'),
                           ('Example', 'Least cost ' + m('54.8') + ', found by reducing ' + m('z') + ' and setting each variable at a bound.')], '56–60'))
    return out

# ------------------------------------------------------------------ section 2
def sec2():
    out = [opener(2, S2, p='61')]
    out.append(slide(S2, 'Why integral flows matter', stage(
        '<div style="display:grid;grid-template-columns:minmax(0,1fr) 600px;gap:40px;align-items:center"><div>' +   # bullets left, illustration right
        li('Many network decisions are whole: a channel is given to one transmitter, a cable is laid or not.', size=32) +
        li('General integer programs are often solved by branch and bound, which may solve very many LPs.', True, 32) +
        li('A network LP with integral supplies and bounds has integral corners. The simplex method stops at a corner, so one LP gives a whole-number answer.', True, 32) +
        li('The reason is a property of the constraint matrix: total unimodularity.', True, 32) +
        li('Network simplex works on a tree-shaped basis, so its pivots need only additions and subtractions. LP solvers find such network parts inside larger LPs.', True, 32) + '</div>' +
        illus('whole', 'Transmitters each given one channel, a cable laid in full, whole containers on a truck', 600) + '</div>'),
        'Notes p. 61.', '61'))
    out.append(slide(S2, 'Totally unimodular matrices', stage(
        tbox('Totally unimodular (TU)', '<p>A matrix is TU when every square submatrix has determinant ' + m('0') + ', ' + m('+1') + ' or ' + m('-1') + '. Each entry is a ' + m('1\\times1') + ' submatrix, so every entry is ' + m('0') + ' or ' + m('\\pm1') + '.</p>', sm=True) +
        L('Two submatrices of the incidence matrix of Section 1:', 32, style='margin-top:22px') +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:30px;margin-top:8px">' +
        card('Rows C, D; arcs (A,D), (C,D)', M('\\det\\begin{pmatrix}0&1\\\\-1&-1\\end{pmatrix}=0\\cdot(-1)-1\\cdot(-1)=1', 36)) +
        card('Rows A, B, D; arcs (A,B), (A,D), (B,D)', M('\\det\\begin{pmatrix}1&1&0\\\\-1&0&1\\\\0&-1&-1\\end{pmatrix}=1\\cdot1-1\\cdot1=0', 34), 'red') +
        '</div>' + ann('Ignoring directions, the second set of arcs forms the cycle A–B–D–A. Its rows add to zero, so the determinant is 0.', 'margin-top:16px', True),
        'justify-content:flex-start'), 'Notes p. 61. A row with entry 4, such as ' + m('4x_1+x_2\\le 2') + ', cannot belong to a TU matrix.', '61'))
    out.append(slide(S2, 'Incidence matrices are TU (1/2)', stage(
        L('Claim: every square submatrix ' + m('\\mathbf S') + ' of an incidence matrix has ' + m('\\det\\mathbf S\\in\\{0,\\pm1\\}') + '. Proof by induction on the size ' + m('k') + '.', 34, False) +
        nstep(1, L('Size ' + m('k=1') + ': ' + m('\\mathbf S') + ' is one entry, ' + m('0') + ' or ' + m('\\pm1') + '. True.', 32, False), mt=22) +
        nstep(2, L('Assume the claim for size ' + m('k-1') + '. Each column of ' + m('\\mathbf S') + ' is part of an arc column, so it holds at most one ' + m('+1') + ' and at most one ' + m('-1') + '.', 32, False)) +
        nstep(3, L('So each column of ' + m('\\mathbf S') + ' has 0, 1 or 2 nonzero entries.', 32, False)),
        'justify-content:flex-start'), 'Notes p. 61 states the integrality result; the proof is added.', '61'))
    out.append(slide(S2, 'Incidence matrices are TU (2/2)', stage(
        '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:26px">' +
        card('A zero column', L('Then ' + m('\\det\\mathbf S=0') + '.', 30, False)) +
        card('A column with one nonzero', L('Expand along it: ' + m('\\det\\mathbf S=\\pm1\\cdot\\det\\mathbf S\'') + ', with ' + m('\\mathbf S\'') + ' of size ' + m('k-1') + '. By the assumption, ' + m('\\det\\mathbf S\'\\in\\{0,\\pm1\\}') + '.', 30, False), 'red') +
        card('Every column has two', L('Each column holds one ' + m('+1') + ' and one ' + m('-1') + '. Adding all rows gives the zero row, so the rows are dependent and ' + m('\\det\\mathbf S=0') + '.', 30, False), 'gold') +
        '</div>' +
        tbox('Result', '<p>In every case ' + m('\\det\\mathbf S\\in\\{0,\\pm1\\}') + '. The incidence matrix of any directed network is TU.</p>', True, True, 'margin-top:30px', sm=True) +
        ann('Multiplying a row or a column by ' + m('-1') + ' only changes the sign of a determinant, so TU is kept.', 'margin-top:18px', True),
        'justify-content:flex-start'), 'Notes p. 61; proof added.', '61'))
    out.append(slide(S2, 'More matrices that stay TU', stage(two(
        tbox('Transportation and assignment', '<p>Each column ' + m('x_{ij}') + ' has a ' + m('1') + ' in the row of source ' + m('i') + ' and a ' + m('1') + ' in the row of sink ' + m('j') + '. Multiply all sink rows by ' + m('-1') + ': each column has one ' + m('+1') + ' and one ' + m('-1') + ', an incidence matrix. So the matrix is TU.</p>', sm=True) +
        tbox('Bounds', '<p>A bound ' + m('f_{ij}\\le u_{ij}') + ' adds a row with a single 1. A square submatrix that uses such a row has a zero row, or it can be expanded along the single 1. Repeat until only rows of the TU part remain. So ' + m('[\\mathbf A;\\mathbf I]') + ' is TU.</p>', True, True, 'margin-top:20px', sm=True) +
        tbox('Slack columns', '<p>A slack variable adds a column with a single 1, which expands the same way.</p>', f=True, style='margin-top:20px', sm=True),
        figs.tp3('plain', aria='A transportation network: every arc runs from a source to a sink'), 700)),
        'Notes pp. 61, 70. These are the matrices of Sections 3–5.', '61'))
    out.append(slide(S2, 'Integral data give integral corners', stage(
        L('A corner of ' + m('\\{\\mathbf A\\mathbf f=\\mathbf b,\\ \\boldsymbol\\ell\\le\\mathbf f\\le\\mathbf u\\}') + ' is a basic solution. Each nonbasic arc sits at a bound. The basic flows solve a square system:', 32, False) +
        nstep(1, M('\\mathbf B\\,\\mathbf f_B=\\mathbf b-\\textstyle\\sum_{\\text{nonbasic }(i,j)}\\mathbf a_{ij}\\,f_{ij}=:\\mathbf r', 40), m('\\mathbf B') + ': the basic columns, square and nonsingular once one redundant balance row per connected part is dropped; ' + m('\\mathbf a_{ij}') + ': the column of arc ' + m('(i,j)'), mt=16) +
        nstep(2, L('If ' + m('\\mathbf b') + ', ' + m('\\boldsymbol\\ell') + ', ' + m('\\mathbf u') + ' are integral, then ' + m('\\mathbf r') + ' is integral: integers times integers.', 30, False), mt=16) +
        nstep(3, M('f_{B,k}=\\dfrac{\\det\\mathbf B_k}{\\det\\mathbf B}', 42), 'Cramer’s rule; ' + m('\\mathbf B_k') + ' is ' + m('\\mathbf B') + ' with column ' + m('k') + ' replaced by ' + m('\\mathbf r'), mt=16) +
        nstep(4, L(m('\\det\\mathbf B=\\pm1') + ' because ' + m('\\mathbf A') + ' is TU and ' + m('\\mathbf B') + ' is nonsingular. ' + m('\\det\\mathbf B_k') + ' is an integer. So every ' + m('f_{B,k}') + ' is an integer.', 30, False), mt=16),
        'justify-content:flex-start'), 'Notes p. 61. The costs c play no part in this argument.', '61'))
    out.append(slide(S2, 'Conditions of the integrality result', stage(
        tbox('Result', '<p>' + m('\\mathbf A') + ' TU and ' + m('\\mathbf b,\\boldsymbol\\ell,\\mathbf u') + ' integral ' + m('\\Rightarrow') + ' every corner is integral. If the LP has an optimum, the simplex method returns an integral optimal corner; for network flow models, so does network simplex.</p>', True, sm=True) +
        '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:24px;margin-top:26px">' +
        card('Costs are free', L('Fractional costs such as 2.5 and 3.7 do not matter. Section 1 has an integral optimum.', 29, False)) +
        card('Data must be integral', L('A bound of 4.5 can give a fractional corner. The next example shows it.', 29, False), 'red') +
        card('Corners, not all optima', L('With two optimal corners, every point between them is also optimal. An interior-point solver may return such a point.', 29, False), 'gold') +
        '</div>' +
        ann('A side constraint, such as a delay budget, adds a row that is not part of a network matrix. The matrix can stop being TU, and the guarantee is lost.', 'margin-top:22px', True),
        'justify-content:flex-start'), 'Notes p. 61 states the result with integral right-hand sides only; the bounds must be integral too.', '61'))
    out.append(slide(S2, 'Network simplex: a basis is a tree', stage(two(
        L('Add a node ' + m('O') + ' for "outside". A basis of a connected network with ' + m('n') + ' nodes has ' + m('n-1') + ' basic arcs. A cycle would make their columns dependent, so they form a spanning tree.', 30, False) +
        L('The optimal basis of Section 1: arcs ' + m('(O,A),(A,B),(C,O),(C,D)') + '. Solve for their flows by peeling leaves:', 30, style='margin-top:12px') +
        nstep(1, M('B:\\ f_{AB}=f_{BD}=4', 34), 'leaf B: one basic arc', mt=10) +
        nstep(2, M('D:\\ f_{CD}=8-f_{AD}-f_{BD}=8-0-4=4', 34), 'leaf D', mt=10) +
        nstep(3, M('A:\\ f_{OA}=f_{AB}+f_{AC}+f_{AD}=4+6+0=10', 34), 'leaf A', mt=10) +
        nstep(4, M('C:\\ f_{CO}=f_{AC}-f_{CD}=6-4=2', 34), 'last arc', mt=10) +
        ann('Nonbasic arcs (dashed) sit at their bounds. Only integers are added and subtracted.', 'margin-top:10px', True),
        figs.f4_tree(), 700)), 'Notes p. 61. Nonbasic arcs (dashed) sit at a bound: (A, C) at 6, (A, D) at 0, (B, D) at 4, (D, O) fixed at 8.', '61'))
    out.append(slide(S2, 'Network simplex: node prices', stage(two(
        L('Give each node a price ' + m('\\pi_v') + ' with ' + m('c_{ij}=\\pi_i-\\pi_j') + ' on every basic arc. Start with ' + m('\\pi_O=0') + ' and walk the tree:', 30, False) +
        M('\\begin{aligned}&\\pi_A=\\pi_O-5=-5,\\ \\ \\pi_B=\\pi_A-0=-5\\\\ &\\pi_C=\\pi_O-6=-6,\\ \\ \\pi_D=\\pi_C-0.5=-6.5\\end{aligned}', 32) +
        L('Reduced cost of a nonbasic arc: ' + m('\\overline{c}_{ij}=c_{ij}-\\pi_i+\\pi_j') + '.', 30, style='margin-top:12px') +
        tbl(['Arc', 'At', m('\\overline{c}_{ij}'), 'Optimal if'], [[m('(A,D)'), 'lower 0', '2.5 + 5 − 6.5 = 1.0', m('\\overline{c}\\ge0')], [m('(B,D)'), 'lower 4', '3.7 + 5 − 6.5 = 2.2', m('\\overline{c}\\ge0')],
                                                       [m('(A,C)'), 'upper 6', '0 + 5 − 6 = −1', m('\\overline{c}\\le0')]], 26, extra='margin-top:10px') +
        ann('An arc at its lower bound can only increase, so it needs ' + m('\\overline{c}\\ge0') + '; at its upper bound it can only decrease, so it needs ' + m('\\overline{c}\\le0') + '. All three hold, so the basis is optimal; (D, O) is fixed at 8. These are the coefficients 1.0, 2.2, −1 of Section 1.', 'margin-top:10px', True),
        figs.f4_tree(aria='The optimal basis tree'), 640)),
        'Notes p. 61. A pivot pushes flow around the one cycle that an entering arc closes in the tree: again only additions and subtractions. Solvers find such network parts inside larger LPs and treat them this way.', '61'))
    pan = panel('EXAMPLE', 'Section 1 network, but the lower bound of (B, D) is raised from 4 to 4.5.',
                [('a', 'Is the matrix still TU?', True), ('b', 'Find the least-cost flow. Is it integral?', True)], fig=figs.f4('f', F4['half']['opt'], F4['half']['xopt'], k=0.68, aria='The least-cost flow with lower bound 4.5'))
    sol = solv('SOLUTION', [
        nstep(1, L('(a) Yes: only a bound changed; ' + m('\\mathbf A') + ' is the same.', 30, False), f=False, mt=0),
        nstep(2, M('z=52+2.2f_{BD}+1.0f_{AD}-f_{AC}', 36), 'the reduced objective does not depend on the bounds', mt=14),
        nstep(3, M('f_{BD}=4.5,\\ f_{AD}=0,\\ f_{AC}=6', 36), 'each term at its best bound', mt=14),
        nstep(4, M('z^{*}=52+2.2\\cdot4.5-6=55.9', 38), '' + m('f_{AB}') + ' = 4.5, ' + m('f_{CD}') + ' = 3.5, 2.5 sold at C, 10.5 enter', mt=14),
        nstep(5, L('(b) Not integral: the data are not integral, so the result does not apply.', 30, False), mt=14)])
    out.append(example(S2, 'Fractional data', 'Example', pan, sol, 'Notes p. 61. Common error: expecting an integral optimum from TU alone.', '61'))
    pan = panel('EXTRA EXAMPLE', 'Three nodes, three edges. Each node may use at most one chosen edge. Maximize the number of chosen edges. The LP allows ' + m('0\\le x_e\\le 1') + '.',
                [('a', 'Is the matrix TU?', True), ('b', 'Solve the LP. Compare with integral x.', True)], fig=figs.triangle(k=0.55))
    sol = solv('SOLUTION', [
        nstep(1, M('\\det\\begin{pmatrix}1&0&1\\\\1&1&0\\\\0&1&1\\end{pmatrix}=1\\cdot1-0+1\\cdot1=2', 36), 'rows = nodes, columns = edges ' + m('x_{12},x_{23},x_{13}') + '; not TU', f=False, mt=0),
        nstep(2, M('2(x_{12}+x_{23}+x_{13})\\le 3', 38), 'each node row says: its two edges add to at most 1; add the three rows', mt=14),
        nstep(3, M('x=(\\tfrac12,\\tfrac12,\\tfrac12),\\quad z^{*}_{\\rm LP}=\\tfrac32', 38), 'meets the bound', mt=14),
        nstep(4, L('Integral ' + m('x') + ': two links share a node, so at most one link: ' + m('z^{*}=1') + '.', 30, False), mt=14)])
    out.append(example(S2, 'A matrix that is not TU', 'Extra example', pan, sol, 'Extra example, added. An edge matrix of an undirected odd cycle is not an incidence matrix of a digraph, and the LP corner is fractional.'))
    pan = panel('EXAMPLE', 'One unit goes from s to t over two links. The flow-weighted delay may be at most 2.',
                [('a', 'Solve the LP with the budget row.', True), ('b', 'Solve it with ' + m('x\\in\\{0,1\\}') + '.', True)], fig=figs.side(k=0.6))
    sol = solv('SOLUTION', [
        nstep(1, M('\\min\\ x_1+3x_2,\\ \\ x_1+x_2=1,\\ \\ 4x_1+x_2\\le 2,\\ \\ x\\ge0', 34), 'flow row plus one side row', f=False, mt=0),
        nstep(2, M('4x_1+(1-x_1)\\le2\\ \\Rightarrow\\ x_1\\le\\tfrac13', 38), '' + m('x_2=1-x_1') + '', mt=14),
        nstep(3, M('z=3-2x_1\\ \\Rightarrow\\ x=(\\tfrac13,\\tfrac23),\\ z^{*}=\\tfrac73', 38), 'take ' + m('x_1') + ' as large as allowed', mt=14),
        nstep(4, L('(b) ' + m('x_1=1') + ' breaks the budget ' + m('(4\\gt2)') + '. Only ' + m('x_2=1') + ' is left: ' + m('z^{*}=3') + '.', 30, False), mt=14)])
    out.append(example(S2, 'A side constraint', 'Example', pan, sol, 'Notes pp. 61, 91. Energy, bandwidth and delay limits in wireless networks are side constraints of this kind.', '61'))
    out.append(secsum(S2, [('TU', 'Every square submatrix has determinant ' + m('0') + ' or ' + m('\\pm1') + '.'),
                           ('Network matrices', 'Incidence, transportation and assignment matrices are TU; bound rows keep it.'),
                           ('Integrality', 'TU and integral ' + m('\\mathbf b,\\boldsymbol\\ell,\\mathbf u') + ' give integral corners, by Cramer’s rule.'),
                           ('Conditions', 'Costs may be fractional. Fractional b or bounds, or a side row, can give a fractional corner.'),
                           ('Basis', 'A basis of a connected network is a spanning tree; flows follow by peeling leaves.'),
                           ('Pivot', 'Node prices and cycle pushes use only additions and subtractions.')], '61'))
    return out
