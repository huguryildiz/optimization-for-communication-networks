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
        illus('budget', 'Wireless sensors with small batteries relay packets to a base station; on the red route one battery is almost empty', 560), 560)), 'Notes p. 91.', '91'))
    out.append(slide(S1, 'Summary', stage('<div style="display:grid;grid-template-columns:1fr 1fr;gap:28px">' +
        card('Pure network', L('Balance rows and arc bounds only: integer corners for integer data.', 34, False)) +
        card('Side constraint', L('Any other row: energy, battery, delay. The model becomes a general LP.', 34, False), 'red') +
        card('Cost', L('Classical network solvers can lose their speed on the general LP.', 34, False), 'gold') +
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
    out.append(slide(S2, 'Summary', stage('<div style="display:grid;grid-template-columns:1fr 1fr;gap:28px">' +
        card('Network', L('19 nodes, sink 1, 60 arcs within range 1.5.', 34, False)) +
        card('Send energy of a packet', M('e^{\\text{tx}}_{ij}=50+0.01\\,d_{ij}^2', 40), 'red') +
        card('Energy of a node', L('Send cost on arcs out, receive cost on arcs in: linear in the flows.', 34, False), 'gold') +
        card('Balance', L('Out minus in equals 1 at each node except the sink; the sink collects 18.', 34, False)) + '</div>'),
        'Summary of Section 2.', '92–94', 'dark'))
    return out
