"""Ch. 6c slides: cover, contents, Section 1 (networks with side constraints) and Section 2 (the sensor network model)."""
from kit import *
import figs
from figs import R, BAL, RING1, num
import data as d

S1, S2 = 'Networks with Side Constraints', 'The Sensor Network Model'

def two(left, fig, fw=800, gap=44, al='center'):
    """Text column on the left, a figure on the right; the column is as wide as the drawing."""
    import re
    w = re.match(r'<svg width="(\d+)"', fig)
    if w: fw = int(w.group(1))
    return f'<div style="display:grid;grid-template-columns:minmax(0,1fr) {fw}px;gap:{gap}px;align-items:{al}"><div>{left}</div>{fig}</div>'

def li(t, f=False, size=36):
    return f'<p class="li{" f" if f else ""}" style="font-size:{size}px"><span class="sq">■</span><span>{t}</span></p>'

def tbl(head, rows, size=28, label=''):
    """A plain table; a block in the first header cell keeps the converted table a bordered grid."""
    lab = f' aria-label="{label}"' if label else ''
    h = '<tr>' + ''.join(f'<th>{"<div>" + c + "</div>" if i == 0 else c}</th>' for i, c in enumerate(head)) + '</tr>'
    b = ''.join('<tr>' + ''.join(f'<td>{c}</td>' for c in r) + '</tr>' for r in rows)
    return f'<table class="tbl"{lab} style="font-size:{size}px">{h}{b}</table>'

def L(t, size=34, f=True, style=''):
    return lead(t, f'font-size:{size}px;{style}', f)

# frequently used numbers, all from results.json
ARC = {(a[0], a[1]): a for a in R['arcs']}
E21, E82, E148 = ARC[(2, 1)][3], ARC[(8, 2)][3], ARC[(14, 8)][3]          # send energy of one packet (nJ)
D82, D148 = d.D[(8, 2)] ** 2, d.D[(14, 8)] ** 2
n4 = lambda v: num(v, 4)
EB = R['BAL']['E']

def cover():
    return ('<section class="slide cover" data-p="">\n <div style="flex:1;display:grid;grid-template-columns:1fr auto;align-items:center">\n  <div>\n'
            '   <p class="cv-eb">EE 512 &nbsp;•&nbsp; Optimization for Communication Networks</p>\n'
            '   <svg width="200" height="8" aria-label="Accent rule" style="display:block;margin:36px 0 52px"><rect width="200" height="8" fill="#C8102E"/></svg>\n'
            '   <p class="cv-ch">CHAPTER 6c</p>\n   <p class="cv-t" style="margin-top:18px">Optimization in Wireless Networks</p>\n  </div>\n  <p class="bignum" style="white-space:nowrap">6c</p>\n </div>\n'
            ' <div class="cv-band"><p><b>Dr. Huseyin Ugur Yildiz</b> &nbsp;·&nbsp; reading: Chinneck, <i>Practical Optimization: A Gentle Introduction</i>, Chapter 10</p></div>\n <aside>Cover of the Chapter 6c deck.</aside>\n</section>\n')

def contents():
    Lc = ['Networks with Side Constraints', 'The Sensor Network Model']
    Rc = ['Five Routing Objectives', 'Extensions']
    col = lambda xs, k0: '<div>' + ''.join(f'<p><b>{k0 + i}</b>{x}</p>' for i, x in enumerate(xs)) + '</div>'
    return slide('Contents', 'What this chapter covers', stage(
        f'<div class="toc" style="display:grid;grid-template-columns:1fr 1fr;gap:0 80px">{col(Lc, 1)}{col(Rc, 3)}</div>'),
        'Sections of Chapter 6c, in the order of the notes (pages 91–109 of Chapter 6).')

# ------------------------------------------------------------------ section 1
def sec1():
    sp = R['spoke']
    out = [opener(1, S1, p='91')]
    out.append(slide(S1, 'Pure network models', stage(
        li('In a pure network model every row is a flow balance or a bound on one arc.') +
        li('In the balance row of node ' + m('i') + ', arc ' + m('(i,j)') + ' has ' + m('+1') + ', arc ' + m('(k,i)') + ' has ' + m('-1') + ', and every other arc ' + m('0') + '.', True) +
        li('So each column of the balance matrix holds one ' + m('+1') + ', one ' + m('-1') + ' and zeros. This node–arc incidence matrix is totally unimodular.', True) +
        li('With integer supplies and capacities, every corner of the feasible region is then integer.', True) +
        li('Network simplex uses this structure and often solves large network problems faster than general simplex.', True)),
        'Notes p. 91. Recall of Chapter 6b: total unimodularity gives integer corners only for integer data.', '91'))
    rows = [['Energy budget of a node', 'energy of a node, a sum over its arcs, at most a budget', 'No'],
            ['Battery shared over many rounds', 'the same, counted over the lifetime', 'No'],
            ['Bandwidth of an arc', 'a bound on the flow of one arc: a capacity', 'Yes'],
            ['Transmission range', 'decides which arcs exist', 'Yes'],
            ['Delay (total hop count)', 'the flows of all arcs added in one row, at most a limit', 'No']]
    out.append(slide(S1, 'Side constraints in wireless networks', stage(
        tbox('Side constraint', '<p>A row that is neither a flow balance with ' + m('\\pm1') + ' coefficients nor a bound on one arc.</p>', sm=True) +
        tbl(['Requirement', 'How it enters the model', 'Network form kept?'], rows, 28) ,
        'justify-content:flex-start;gap:22px'),
        'Notes p. 91. A capacity keeps the network form; an energy row does not.', '91'))
    out.append(slide(S1, 'What a side constraint changes', stage(two(
        nstep(1, L('The model becomes a general linear program. Total unimodularity is no longer guaranteed.', 34, False), f=False, mt=0) +
        nstep(2, L('An optimal corner may be fractional even when all data are integer.', 34, False)) +
        nstep(3, L('Network simplex no longer applies directly. General simplex or interior-point methods solve the model.', 34, False)) +
        nstep(4, L('Some solvers find the network part of the matrix. They solve it fast and treat the side rows separately, in turns.', 34, False)) +
        ann('A fractional flow is an average rate: 0.6 packets a round means 6 packets over 10 rounds.', 'margin-top:26px', True),
        illus('budget', 'Wireless sensors with small batteries relay packets to a base station; on the red route one battery is almost empty', 560), 560)), 'Notes p. 91. The next two slides show a fractional optimum on a three-node network.', '91'))
    pan = panel('EXTRA EXAMPLE', 'A spoke: node ' + m('D') + ' is 2 from the sink ' + m('S') + ', relay ' + m('A') + ' is halfway. Energy in µJ: '
                + 'sending over distance ' + m('d') + ' costs ' + m('e^{\\text{tx}}(d)=5+10\\,d^{2}') + ', receiving costs ' + m('e^{\\text{rx}}=5') + '. ' + m('A') + ' and ' + m('D') + ' each make one packet a round.',
                [('a', 'Write the energy of ' + m('A') + ' and ' + m('D') + ' when ' + m('D') + ' sends ' + m('x') + ' directly, ' + m('0\\le x\\le1') + '.', True),
                 ('b', 'Find the routing that minimizes the larger of the two.', True)])
    sol = solv('SOLUTION', [
        nstep(1, M('f_{DS}=x,\\quad f_{DA}=1-x,\\quad f_{AS}=2-x', 38), 'balance at D, then at A: A sends its own packet and the 1 − x it receives', f=False, mt=0),
        nstep(2, M('E_D=15(1-x)+45x=15+30x', 38), 'D sends 1 − x over d = 1 and x over d = 2', mt=14),
        nstep(3, M('E_A=5(1-x)+15(2-x)=35-20x', 38), 'A receives 1 − x and sends 2 − x', mt=10),
        nstep(4, M('15+30x=35-20x\\ \\Rightarrow\\ 50x=20\\ \\Rightarrow\\ x=0.4', 38), 'one energy rises with x, the other falls: the larger is least where they meet', mt=10),
        nstep(5, M('E_D=E_A=15+30(0.4)=27\\ \\mu\\text{J},\\quad 0\\le0.4\\le1', 38), 'the meeting point is feasible', mt=10)])
    out.append(example(S1, 'A fractional optimum (1/2)', 'Extra example', pan, sol,
                       f'Extra example, added; the same spoke as the site laboratory. Solver: x = {num(sp["minmax"]["f"]["DS"])}, E = {num(sp["minmax"]["z"])}.'))
    f = sp['minmax']['f']
    out.append(slide(S1, 'A fractional optimum (2/2)', stage(two(
        L('The optimum sends ' + m(f'f_{{DA}}={num(f["DA"])}') + ', ' + m(f'f_{{AS}}={num(f["AS"])}') + ', ' + m(f'f_{{DS}}={num(f["DS"])}') + '.', 34, False) +
        tbox('Why it is fractional', '<p>The energy rows have coefficients 15, 45 and 5. They are not ' + m('\\pm1') + ', so integer corners are no longer guaranteed. Here the optimum is the point ' + m('x=0.4') + ' where the two energies meet.</p>', f=True, style='margin-top:20px', sm=True) +
        tbox('Check', '<p>' + m('E_D=15(0.6)+45(0.4)=27') + ' and ' + m('E_A=5(0.6)+15(1.6)=27') + '.</p>', True, True, 'margin-top:12px', sm=True) +
        ann('With integer flows only, the two choices give a larger energy of 35 µJ (' + m('x=0') + ') and 45 µJ (' + m('x=1') + '). The integer best is 35 µJ.', 'margin-top:18px', True),
        figs.spoke(f, sp['minmax']['E'], aria='The min-max routing of the spoke: 0.6 from D to A, 1.6 from A to S, 0.4 from D to S; both nodes spend 27'), 700)),
        'Extra example, added. At x = 0: E_A = 35, E_D = 15; at x = 1: E_A = 15, E_D = 45. Flows are average packets per round: D sends directly in 2 of every 5 rounds.', ''))
    pan = panel('EXTRA EXAMPLE', 'Candidate rows for the sensor model of Section 2: flow balance at each node, the energy row ' + m('E_i=\\sum_j e^{\\text{tx}}_{ij}f_{ij}+e^{\\text{rx}}\\sum_k f_{ki}') +
                ', a budget ' + m('E_i\\le E_0') + ', a bandwidth ' + m('f_{ij}\\le B_{ij}') + ' and a hop limit ' + m('\\sum f_{ij}\\le H_{\\max}') + '.',
                [('a', 'Which rows keep the network form?', True), ('b', 'Which rows are side constraints, and why?', True)])
    sol = solv('SOLUTION', [
        nstep(1, L('Flow balance: one ' + m('+1') + ' for each arc out, one ' + m('-1') + ' for each arc in. <b>Network row.</b>', 32, False), f=False, mt=0),
        nstep(2, L(m('f_{ij}\\le B_{ij}') + ' bounds one variable. <b>A capacity, network form kept.</b>', 32, False), mt=20),
        nstep(3, L('The energy row has coefficients ' + m('e^{\\text{tx}}_{ij}') + ' and ' + m('e^{\\text{rx}}') + ', not ' + m('\\pm1') + '. <b>Side constraint.</b>', 32, False), mt=20),
        nstep(4, L('With ' + m('E_i') + ' put in, ' + m('E_i\\le E_0') + ' is a row over all arcs at node ' + m('i') + '. <b>Side constraint.</b>', 32, False), mt=20),
        nstep(5, L(m('\\sum f_{ij}\\le H_{\\max}') + ' joins arcs from many nodes in one row. <b>Side constraint.</b>', 32, False), mt=20)])
    out.append(example(S1, 'Spotting side constraints', 'Extra example', pan, sol, 'Extra example, added.'))
    out.append(slide(S1, 'Summary', stage('<div style="display:grid;grid-template-columns:1fr 1fr;gap:28px">' +
        card('Pure network', L('Balance rows and arc bounds only: integer corners for integer data.', 34, False)) +
        card('Side constraint', L('Any other row: energy, battery, delay. The model becomes a general LP.', 34, False), 'red') +
        card('Fractional optimum', M('x=0.4,\\ \\ E=27\\ \\mu\\text{J}', 44), 'gold') +
        card('Solvers', L('Some solvers detect the network part and handle the side rows separately.', 34, False)) + '</div>'),
        'Summary of Section 1.', '91', 'dark'))
    return out

# ------------------------------------------------------------------ section 2
def sec2():
    out = [opener(2, S2, p='92–94')]
    out.append(slide(S2, 'A multi-hop sensor network', stage(two(
        L('Eighteen radio nodes lie on three rings around a sink, node ' + m('1') + ': 19 nodes in all. A line joins two nodes within radio range.', 32, False) +
        tbox('Data', '<p>In each round, every node except the sink makes one packet. All ' + m('18') + ' packets must reach the sink.</p>', f=True, style='margin-top:18px', sm=True) +
        tbox('Multi-hop', '<p>Only ring-1 nodes reach the sink. A node farther out hands its packet to a relay nearer the sink.</p>', True, True, 'margin-top:18px', sm=True) +
        ann('Question: how should the packets be routed? The answer depends on what we optimize.', 'margin-top:16px', True),
        figs.net(k=1.0, aria='The 19-node network: sink 1 at the centre, ring 1 nodes 2 to 7, ring 2 nodes 8 to 13, ring 3 nodes 14 to 19'))),
        'Notes p. 92. The network has 19 nodes: the sink and 18 nodes that make packets.', '92'))
    rows = [['sink', m('1'), m('0'), '—'], ['ring 1', m('2,\\dots,7'), m('1.2'), m('0^\\circ,60^\\circ,\\dots,300^\\circ')],
            ['ring 2', m('8,\\dots,13'), m('2.2'), m('30^\\circ,90^\\circ,\\dots,330^\\circ')], ['ring 3', m('14,\\dots,19'), m('3.2'), m('15^\\circ,75^\\circ,\\dots,315^\\circ')]]
    out.append(slide(S2, 'Sets and positions', stage(
        tbox('Sets', '<p>' + m('V=\\{1,2,\\dots,19\\}') + ', the nodes; ' + m('s=1') + ', the sink; ' + m('V\\setminus\\{s\\}') + ', the ' + m('18') + ' nodes that make packets.</p>', sm=True) +
        tbl(['Group', 'Nodes', 'Radius', 'Angles'], rows, 30) +
        L('A node at radius ' + m('r') + ' and angle ' + m('\\theta') + ' sits at ' + m('(r\\cos\\theta,\\ r\\sin\\theta)') + '. Distances have no unit.', 32),
        'justify-content:flex-start;gap:22px'), 'Notes pp. 92–93.', '92–93'))
    out.append(slide(S2, 'Arcs within range', stage(two(
        M('\\mathcal A=\\{(i,j)\\in V\\times V:\\ i\\ne j,\\ d_{ij}\\le R_{\\max}\\},\\ \\ R_{\\max}=1.5', 36) +
        L('Two radii and the angle between them give a distance (law of cosines):', 30, style='margin-top:14px') +
        nstep(1, M('d_{2,8}^2=1.2^2+2.2^2-2(1.2)(2.2)\\cos30^\\circ=' + n4(D82), 34), mt=10) +
        nstep(2, M('d_{8,14}^2=2.2^2+3.2^2-2(2.2)(3.2)\\cos15^\\circ=' + n4(D148), 34), mt=10) +
        nstep(3, L('So ' + m(f'd_{{2,8}}={num(d.D[(2, 8)], 4)}') + ', ' + m(f'd_{{8,14}}={num(d.D[(8, 14)], 4)}') + ', and ring-1 neighbors are ' + m('1.2') + ' apart.', 30, False), mt=10) +
        nstep(4, L('Each ring-2 node reaches two ring-1 nodes, each ring-3 node one ring-2 node. Links: ' + m('6+6+12+6=30') + ', so ' + m(f'|\\mathcal A|={len(d.ARCS)}') + '.', 30, False), 'sink, ring 1, ring 1–2, ring 2–3; every other pair is more than 1.5 apart', mt=10),
        figs.net(links={(1, 2): '1.2', (2, 3): '1.2', (2, 8): num(d.D[(2, 8)], 3), (8, 14): num(d.D[(8, 14)], 3)}, k=1.0,
                 aria='One link of each length is labelled: 1.2 to the sink and within ring 1, 1.307 from ring 1 to ring 2, 1.216 from ring 2 to ring 3'))),
        'Notes p. 93. Every other pair of nodes is farther apart than 1.5. The shortest excluded pairs: ring 3 to ring 1 about 2.064, two ring-1 nodes 2.078, ring 2 to the sink 2.2, ring 3 to its second ring-2 node about 2.264.', '93'))
    out.append(slide(S2, 'Transmit and receive energy', stage(two(
        L('A radio spends energy on its electronics for every packet, and on its amplifier when it sends.', 32, False) +
        M('e^{\\text{tx}}_{ij}=e_{\\text{el}}+\\varepsilon\\,d_{ij}^{\\,2},\\qquad e^{\\text{rx}}=e_{\\text{el}}', 44, 'f') +
        L(m('e_{\\text{el}}=50') + ' nJ, ' + m('\\varepsilon=0.01') + ' nJ per unit distance squared. The exponent 2 models free-space loss.', 30, style='margin-top:10px') +
        nstep(1, M('d=1.2:\\quad 50+0.01(1.44)=' + n4(E21), 36), mt=12) +
        nstep(2, M('d=' + num(d.D[(2, 8)], 4) + ':\\quad 50+0.01(' + n4(D82) + ')\\approx' + n4(E82), 36), mt=12) +
        nstep(3, M('d=' + num(d.D[(8, 14)], 4) + ':\\quad 50+0.01(' + n4(D148) + ')\\approx' + n4(E148), 36), mt=12) +
        ann('The electronics term dominates: the amplifier adds less than 0.02 nJ per hop here.', 'margin-top:12px', True),
        figs.net(f={(14, 8): 1, (8, 2): 1, (2, 1): 1}, hi=[(14, 8), (8, 2), (2, 1)], lab=lambda a: n4(ARC[a][3]), k=1.0, lsize=16,
                 side={(14, 8): -1}, lat={(2, 1): (397.2, 323)},
                 aria='The route 14, 8, 2, 1, each arc labelled with the energy of sending one packet along it'))),
        'Notes p. 93. Values in nJ per packet, to four decimals.', '93'))
    out.append(slide(S2, 'The energy of a node', stage(two(
        L('A node pays ' + m('e^{\\text{tx}}_{ij}') + ' for each packet it sends on ' + m('(i,j)') + ' and ' + m('e^{\\text{rx}}') + ' for each packet it receives.', 32, False) +
        M('E_i=\\sum_{j:\\,(i,j)\\in\\mathcal A}e^{\\text{tx}}_{ij}\\,f_{ij}\\;+\\;e^{\\text{rx}}\\!\\!\\sum_{k:\\,(k,i)\\in\\mathcal A}f_{ki},\\qquad i\\ne s', 36, 'f') +
        tbox('Variables', '<p>' + m('f_{ij}\\ge0') + ': packets a round on arc ' + m('(i,j)') + '. ' + m('E_i\\ge0') + ': energy node ' + m('i') + ' spends in a round.</p>', sm=True, style='margin-top:16px') +
        ann(m('E_i') + ' is linear in the flows. The sink has a fixed power supply: it has no energy row.', 'margin-top:14px', True),
        figs.net(f=BAL, hi=[(8, 2), (13, 2), (2, 1)], peak=[2], k=1.0,
                 aria='One routing: node 2 receives one packet from node 8 and one from node 13, and sends three to the sink'))),
        'Notes pp. 93–94. In the drawn routing node 2 receives 2 packets and sends 3.', '93–94'))
    out.append(slide(S2, 'Flow balance with packet sources', stage(two(
        L('Each node except the sink sends out what it receives plus its own packet. No arc leaves the sink in any routing we use (' + m('f_{sj}=0') + '), so the sink only takes packets in:', 32, False) +
        M('\\sum_{j:\\,(i,j)}f_{ij}-\\sum_{k:\\,(k,i)}f_{ki}=\\begin{cases}1,&i\\ne s\\\\-(|V|-1),&i=s\\end{cases}', 40, 'f') +
        nstep(1, L('Node 2 in the drawn routing: ' + m('f_{2,1}-(f_{8,2}+f_{13,2})=3-2=1') + '.', 30, False), mt=14) +
        nstep(2, L('Sink: nothing out, 18 in, so ' + m('0-18=-18=-(19-1)') + ': a net inflow of 18.', 30, False), mt=12) +
        nstep(3, L('Adding all 19 rows gives ' + m('0=18-18') + ': each arc appears once with ' + m('+1') + ' and once with ' + m('-1') + '.', 30, False), mt=12) +
        ann('So the sink row follows from the other 18. A model may keep it or drop it.', 'margin-top:12px', True),
        figs.net(f=BAL, hi=[(8, 2), (13, 2), (2, 1)], k=1.0, aria='Two packets enter node 2 and three leave it'))),
        'Notes pp. 94, 97, 100. Outflow minus inflow, as in Chapter 6b.', '94'))
    sink = [(v, 1) for v in RING1]
    out.append(slide(S2, 'Bandwidth', stage(two(
        L('An arc carries at most ' + m('B_{ij}') + ' packets a round:', 32, False) + M('0\\le f_{ij}\\le B_{ij}', 44, 'f') +
        L('Three bandwidth tables are used, one per family of models:', 30, style='margin-top:12px') +
        tbl(['Table', 'Range', 'Used by'], [[m('B^{(1)}'), m(f'{min(d.B1.values())}\\text{{ to }}{max(d.B1.values())}'), 'total, min-max, lifetime'],
                                            [m('B^{(2)}'), m('1\\text{ or }2'), 'throughput'], [m('B^{(3)}'), m(f'{min(d.B3.values())}\\text{{ to }}{max(d.B3.values())}'), 'hop count']], 28) +
        ann('The figure shows ' + m('B^{(2)}') + ' on the six arcs into the sink: ' + m('1+2+2+2+1+1=9') + ' packets a round at most.', 'margin-top:12px', True),
        figs.net(cap={a: str(d.B2[a]) for a in sink}, k=1.0, aria='The six arcs into the sink with their bandwidth in table 2: 1 from nodes 2, 6, 7 and 2 from nodes 3, 4, 5'))),
        'Notes pp. 93–94. Each table gives one value per arc (60 values).', '93–94'))
    out.append(slide(S2, 'Size of the model', stage(
        L('Count the parts of the minimum-energy model before solving it.', 34, False) +
        tbl(['Part', 'Count', 'Reason'], [
            ['flow variables ' + m('f_{ij}'), m(str(len(d.ARCS))), 'one per arc'],
            ['energy variables ' + m('E_i'), m('18'), 'one per node except the sink'],
            ['balance rows', m('18'), 'one per node; the sink row is implied'],
            ['energy rows', m('18'), 'one per node except the sink'],
            ['bandwidth bounds', m(str(len(d.ARCS))), 'one per arc']], 30) +
        ann('Total: ' + m('60+18=78') + ' variables and ' + m('36') + ' rows besides the bounds.', 'margin-top:24px', True),
        'justify-content:flex-start;gap:20px'), 'Notes p. 94.', '94'))
    # worked examples
    pan = panel('EXAMPLE', 'The packet of node ' + m('14') + ' takes the route ' + m('14\\to8\\to2\\to1') + '.',
                [('a', 'How much energy does the network spend on this one packet?', True), ('b', 'How much of it is amplifier energy?', True)])
    tx = E148 + E82 + E21
    sol = solv('SOLUTION', [
        nstep(1, M(f'{n4(E148)}+{n4(E82)}+{n4(E21)}={n4(tx)}', 38), 'three sends', f=False, mt=0),
        nstep(2, M('2\\times50=100', 38), 'the relays 8 and 2 each receive once; the sink pays nothing', mt=16),
        nstep(3, M(f'{n4(tx)}+100={n4(tx + 100)}\\ \\text{{nJ}}', 38), mt=16),
        nstep(4, M(f'0.01({n4(D148)}+{n4(D82)}+1.44)\\approx{n4(0.01 * (D148 + D82 + 1.44))}\\ \\text{{nJ}}', 38), mt=16),
        nstep(5, M(f'{n4(0.01 * (D148 + D82 + 1.44))}/{n4(tx + 100)}\\approx{num(100 * 0.01 * (D148 + D82 + 1.44) / (tx + 100), 4)}\\%', 38), 'the amplifier share of the total', mt=16)])
    out.append(example(S2, 'Energy of one packet', 'Worked example', pan, sol, 'Notes p. 93; worked example, added. On a fewest-hop route a packet from ring k makes k sends and k − 1 receives.', '93'))
    pan = panel('EXAMPLE', 'The even split: each ring-3 node sends its packet to its ring-2 neighbor. Each ring-2 node sends one packet to each ring-1 neighbor. Each ring-1 node sends 3 to the sink.',
                [('a', 'Find ' + m('E_2') + ': node 2 receives one packet from 8 and one from 13.', True), ('b', 'Find ' + m('E_8') + ': node 8 receives one packet from 14 and sends one to 2 and one to 3.', True)])
    sol = solv('SOLUTION', [
        nstep(1, M(f'E_2=3({n4(E21)})+2(50)', 38), 'three sends at d = 1.2, two receives', f=False, mt=0),
        nstep(2, M(f'={n4(3 * E21)}+100={n4(EB["2"])}\\ \\text{{nJ}}', 38), mt=14),
        nstep(3, M(f'E_8=2({num(E82, 6)})+1(50)', 38), 'two sends at d = 1.3067 (send energy to six decimals), one receive', mt=20),
        nstep(4, M(f'={num(2 * E82, 6)}+50\\approx{n4(EB["8"])}\\ \\text{{nJ}}', 38), mt=14)])
    out.append(example(S2, 'Energy of a relay node', 'Worked example', pan, sol, 'Notes p. 94; worked example, added.', '94'))
    pan = panel('EXAMPLE', 'The even split: each ring-3 node sends 1 to its ring-2 neighbor (so ' + m('f_{14,8}=1') + '), each ring-2 node 1 to each ring-1 neighbor (' + m('f_{8,2}=f_{8,3}=1') + '), and each ring-1 node ' + m('3') + ' to the sink.',
                [('a', 'Check the balance of node 8.', True), ('b', 'Check the balance of the sink.', True), ('c', 'Is every flow within ' + m('B^{(3)}') + '?', True)])
    sol = solv('SOLUTION', [
        nstep(1, M('(1+1)-1=1', 40), 'node 8: out to 2 and 3, in from 14', f=False, mt=0),
        nstep(2, M('0-6(3)=-18', 40), 'the sink receives 3 from each of the six ring-1 nodes', mt=18),
        nstep(3, L('The largest flow is ' + m('3') + ', and every entry of ' + m('B^{(3)}') + ' is at least ' + m(str(min(d.B3.values()))) + '. <b>Yes.</b>', 32, False), mt=18)])
    out.append(example(S2, 'Checking a routing', 'Worked example', pan, sol, 'Worked example, added.'))
    out.append(slide(S2, 'Summary', stage('<div style="display:grid;grid-template-columns:1fr 1fr;gap:28px">' +
        card('Network', L('19 nodes, sink 1, 60 arcs within range 1.5.', 34, False)) +
        card('Send energy of a packet', M('e^{\\text{tx}}_{ij}=50+0.01\\,d_{ij}^2', 40), 'red') +
        card('Energy of a node', L('Send cost on arcs out, receive cost on arcs in: linear in the flows.', 34, False), 'gold') +
        card('Balance', L('Out minus in equals 1 at each node except the sink; the sink collects 18.', 34, False)) + '</div>'),
        'Summary of Section 2.', '92–94', 'dark'))
    return out
