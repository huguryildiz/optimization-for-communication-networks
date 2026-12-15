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
            '   <p class="cv-ch">CHAPTER 6b</p>\n   <p class="cv-t" style="margin-top:18px">Network Flow Programming</p>\n  </div>\n  <p class="bignum" style="white-space:nowrap">6b</p>\n </div>\n'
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
    out.append(example(S1, 'Worked example: the flow program (1/2)', 'Objective', pan, sol, 'Notes pp. 59–60.', '59–60'))
    pan = panel('EXAMPLE', 'Same network. Each outside arc becomes a range on its node row.',
                [('c', 'Write one balance row per node.', True), ('d', 'Write the bounds of the inner arcs.', True)], fig=figs.f4('luc', k=0.7, xhi='ACD', aria='The labelled flow network'))
    sol = solv('SOLUTION', [
        nstep(1, M('A:\\ \\ 0\\le f_{AB}+f_{AC}+f_{AD}\\le 12', 36), m('b_A=f_{\\to A}') + ', and 0 ≤ ' + m('f_{\\to A}') + ' ≤ 12', f=False, mt=0),
        nstep(2, M('B:\\ \\ f_{BD}-f_{AB}=0', 36), 'no outside arc', mt=12),
        nstep(3, M('C:\\ \\ -4\\le f_{CD}-f_{AC}\\le 0', 36), 'out minus in = −' + m('f_{C\\to}') + ', and 0 ≤ ' + m('f_{C\\to}') + ' ≤ 4', mt=12),
        nstep(4, M('D:\\ \\ -f_{AD}-f_{BD}-f_{CD}=-8', 36), 'three arcs enter D, eight units leave', mt=12),
        nstep(5, M('f_{AC}\\le 6,\\quad f_{AD}\\le 3,\\quad f_{BD}\\ge 4,\\quad \\mathbf f\\ge 0', 36), 'from the labels', mt=12)])
    out.append(example(S1, 'Worked example: the flow program (2/2)', 'Constraints', pan, sol,
                       'Notes p. 60. Common error: writing row C with the upper limit only. The outside arc also has the lower bound 0, so row C needs both limits.', '60'))
    out.append(secsum(S1, [('Variables', 'One flow ' + m('f_{ij}') + ' per arc, with ' + m('\\ell_{ij}\\le f_{ij}\\le u_{ij}') + '.'),
                           ('Balance', 'Out minus in equals ' + m('b_i') + ': positive at a source, negative at a sink.'),
                           ('Outside arcs', 'They turn ' + m('b_i') + ' into a variable with bounds and a cost.'),
                           ('Example', 'The network of pp. 59–60 as an LP: objective in the inner flows, one balance row per node, bounds from the labels.')], '56–60'))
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
        li('Pivots in a network LP need only additions and subtractions, so the network simplex method is much faster than the ordinary simplex method. LP solvers find such network parts inside larger LPs.', True, 32) + '</div>' +
        illus('whole', 'Transmitters each given one channel, a cable laid in full, whole containers on a truck', 600) + '</div>'),
        'Notes p. 61.', '61'))
    out.append(secsum(S2, [('Whole decisions', 'Many network decisions are whole numbers: a channel, a cable, a container.'),
                           ('Integrality', 'Integral supplies and bounds give integral corners (unimodularity), so one LP gives a whole-number answer.'),
                           ('Network simplex', 'Pivots use only additions and subtractions, so it is much faster than the ordinary simplex method.'),
                           ('Solvers', 'LP solvers find network parts inside larger LPs and solve them by network simplex.')], '61'))
    return out
