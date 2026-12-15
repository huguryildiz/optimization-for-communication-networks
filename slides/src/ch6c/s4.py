"""Ch. 6c slides: Section 4 (extensions) and the chapter summary."""
from kit import *
import figs
from figs import R, BAL, RING1, num
import data as d
from s12 import two, li, tbl, L, E21, n4, EB

S4 = 'Extensions'
ZT, ZM = R['total']['z'], R['minmax']['z']

def sec4():
    sp = R['spoke']
    out = [opener(4, S4, p='109')]
    out.append(slide(S4, 'Beyond the five objectives', stage(
        tbl(['Model', 'What it adds'], [
            ['fairness-aware routing', 'balance energy or rate across nodes, then optimize a second goal'],
            ['energy–delay trade-off', 'least energy under a hop limit, or hops plus a weight times the peak node energy, which penalizes busy relays'],
            ['quality-of-service (QoS) throughput', 'largest rate under delay, reliability and energy rows'],
            ['multi-sink or mobile sink', 'several collection points, or a sink that moves between rounds'],
            ['stochastic routing', 'uncertain traffic, link quality or energy with known probabilities: optimize an expected value'],
            ['robust routing', 'uncertain data in a known range: protect against the worst case']], 30) +
        ann('Each one keeps the flow model of this chapter and adds rows, variables or a second objective.', 'margin-top:22px', True),
        'justify-content:flex-start'), 'Notes p. 109.', '109'))
    mr = R['minmax']
    out.append(slide(S4, 'Fairness-aware routing', stage(two(
        L('Min-max alone does not fix the total. A lexicographic (two-stage) model fixes the peak first, then saves energy. Both stages keep ' + m('f\\in\\mathcal F') + ':', 32, False) +
        nstep(1, M('E^*=\\min\\ \\max_i E_i', 38), 'stage 1: the min-max model', mt=14) +
        nstep(2, M('\\min\\ \\textstyle\\sum_i E_i\\quad\\text{s.t.}\\quad E_i\\le E^*', 38), 'stage 2: least total among the fairest routings', mt=14) +
        nstep(3, L('On the 19-node network stage 1 gives ' + m(n4(ZM)) + ' nJ. Stage 2 gives ' + m(num(R['fair_total'], 3)) + ' nJ, the least total of all.', 30, False), mt=14) +
        ann('Without stage 2, a min-max routing may spend more than ' + m(str(int(mr['total_span'][1] // 100 * 100))) + ' nJ.', 'margin-top:12px', True),
        figs.net(f=BAL, peak=RING1, k=1.0, aria='The even split: one routing optimal in both stages, ring-1 nodes ringed at the peak'))),
        f'Notes p. 109. Solver: stage 2 = {num(R["fair_total"], 6)} nJ; it equals the least total energy.', '109'))
    tr = sp['trade']
    pan = panel('EXTRA EXAMPLE', 'On the spoke, find the least total energy when the hop count may be at most ' + m('H_{\\max}') + ', for ' + m('2\\le H_{\\max}\\le3') + '.',
                [('a', 'Write energy and hops in terms of ' + m('x=f_{DS}') + ', ' + m('0\\le x\\le1') + '.', True), ('b', 'Find the least energy for ' + m('H_{\\max}=2,\\ 2.5,\\ 3') + '.', True)],
)
    sol = solv('SOLUTION', [
        nstep(1, M('H(f)=(1-x)+(2-x)+x=3-x', 36), 'the flows on DA, AS and DS added', f=False, mt=0),
        nstep(2, M('\\text{energy}=(15+30x)+(35-20x)=50+10x', 36), 'the energies of D and A from Section 1', mt=14),
        nstep(3, L(m('3-x\\le H_{\\max}') + ' gives ' + m('x\\ge3-H_{\\max}') + '. Energy grows with ' + m('x') + ', so take ' + m('x=3-H_{\\max}') + ', which lies in ' + m('[0,1]') + '.', 30, False), mt=14),
        nstep(4, M(f'x=1,\\,0.5,\\,0:\\quad 50+10x={num(tr["2"])},\\ {num(tr["2.5"])},\\ {num(tr["3"])}\\ \\mu\\text{{J}}', 36), 'for the hop limits 2, 2.5 and 3; each hop saved costs 10 µJ', mt=14)])
    out.append(example(S4, 'Energy–delay trade-off', 'Extra example', pan, sol, 'Notes p. 109; extra example, added. Solver: 60, 55, 50 µJ.', '109'))
    th = R['thr']
    out.append(slide(S4, 'QoS-constrained throughput', stage(
        L('A quality-of-service (QoS) row limits the delay of the delivered packets. Here: on average at most 2 hops a packet.', 32, False) +
        M('\\max\\ \\lambda\\quad\\text{s.t. the throughput rows and}\\quad \\textstyle\\sum_{(i,j)}f_{ij}\\le2\\cdot18\\lambda', 42, 'f') +
        nstep(1, L('Every throughput optimum of Section 3 uses at least ' + m(num(th['avg_hops'], 3)) + ' hops a packet (solver: the least over all of them), above the limit.', 32, False), mt=16) +
        nstep(2, L('Each packet needs at least its ring number of hops, so the hop sum is at least ' + m('36\\lambda') + '. The row forces equality: every packet takes a fewest-hop route.', 32, False), mt=14) +
        nstep(3, L('Then the packets of nodes ' + m('2,6,7,12,13,18,19') + ' reach the sink only through nodes ' + m('2,6,7') + ', whose sink arcs carry 1 each in ' + m('B^{(2)}') + ':', 32, False) + M('7\\lambda\\le3\\ \\Rightarrow\\ \\lambda\\le3/7', 38), mt=14) +
        nstep(4, L('The solver finds a routing that reaches it: ' + m(f'\\lambda^*=3/7\\approx{num(R["qos_lam"], 4)}') + ', so ' + m(num(18 * R['qos_lam'], 3)) + ' packets a round instead of ' + m(num(th['delivered'], 3)) + '.', 32, False), mt=14) +
        ann('Each extra service requirement can only lower the best rate, never raise it.', 'margin-top:22px', True),
        'justify-content:flex-start'), f'Notes p. 109. Solver: lambda* = {num(R["qos_lam"], 7)} (3/7).', '109'))
    out.append(slide(S4, 'Multi-sink and mobile-sink routing', stage(two(
        nstep(1, L('<b>Several sinks.</b> Let ' + m('S') + ' be the set of sinks. Add a super sink ' + m('t') + ' and an arc of zero cost from each sink to it. A real sink now has balance ' + m('0') + ', and ' + m('t') + ' collects ' + m('|V|-|S|') + ' packets.', 32, False), f=False, mt=0) +
        nstep(2, L('<b>Choosing sink places.</b> A binary ' + m('y_k=1') + ' opens candidate place ' + m('k') + ', and ' + m('f_{kt}\\le M\\,y_k') + ' with ' + m('M') + ' the number of packets made a round. With ' + m('\\sum_k y_k=p') + ', which opens ' + m('p') + ' sinks, this is a mixed-integer program, as in Chapter 5.', 32, False)) +
        nstep(3, L('<b>Mobile sink.</b> The sink stays at place ' + m('k') + ' for ' + m('t_k') + ' rounds, with its own flows ' + m('f^k') + ' and balance ' + m('t_k') + ' at each sensor. Each sensor\'s energy summed over the places is at most its battery; ' + m('\\sum_k t_k') + ' is maximized.', 32, False)) +
        ann('A sink near the busy relays shares their load: fewer packets cross the ring next to any one sink.', 'margin-top:24px', True),
        illus('mobile', 'A collection vehicle follows a red route over farm fields and stops at three points to gather data from nearby sensors', 560), 560)), 'Notes p. 109.', '109'))
    lb = (18 * (55 + E21 - 50) + 12 * 55) / 6
    pan = panel('EXTRA EXAMPLE', 'The electronics energy is not known exactly: ' + m('e_{\\text{el}}') + ' lies between ' + m('50') + ' and ' + m('55') + ' nJ. A robust routing must keep the peak low in the worst case.',
                [('a', 'Which value of ' + m('e_{\\text{el}}') + ' is the worst case?', True), ('b', 'Find the robust min-max energy.', True)])
    sol = solv('SOLUTION', [
        nstep(1, L('Every ' + m('E_i') + ' grows with ' + m('e_{\\text{el}}') + ' for any flows, so the worst case is ' + m('e_{\\text{el}}=55') + '.', 30, False), f=False, mt=0),
        nstep(2, M('\\textstyle\\sum_{i=2}^{7}E_i\\ge18(55.0144)+12(55)', 38), 'the ring-1 bound of Section 3 with the new value', mt=14),
        nstep(3, M(f'\\max_i E_i\\ge{n4(lb * 6)}/6={n4(lb)}', 38), mt=14),
        nstep(4, L('The even split meets it. Rings 2 and 3 then spend ' + m(f'2({num(d.ETX[(8, 2)] + 5, 6)})+55\\approx{num(2 * (d.ETX[(8, 2)] + 5) + 55, 4)}') + ' and ' + m(num(d.ETX[(14, 8)] + 5, 4)) + ', below the peak.', 30, False), mt=14),
        nstep(5, L('The robust peak is ' + m(n4(R['robust55'])) + ' nJ, ' + m(num(R['robust55'] - ZM, 0)) + ' nJ above the nominal one.', 30, False), mt=14)])
    out.append(example(S4, 'Robust routing', 'Extra example', pan, sol, f'Notes p. 109; extra example, added. Solver: {num(R["robust55"], 6)} nJ.', '109'))
    out.append(slide(S4, 'Summary', stage('<div style="display:grid;grid-template-columns:1fr 1fr;gap:28px">' +
        card('Fairness', L('Fix the peak first, then minimize the total: ' + m(num(R['fair_total'], 3)) + ' nJ.', 32, False)) +
        card('Energy and delay', L('On the spoke, for ' + m('2\\le H_{\\max}\\le3') + ':', 30, False) + M('\\text{energy}=50+10(3-H_{\\max})\\ \\mu\\text{J}', 36), 'red') +
        card('QoS', L('A delay row lowers the best rate: ' + m(num(R['qos_lam'], 4)) + ' instead of ' + m(num(R['thr']['z'], 4)) + '.', 32, False), 'gold') +
        card('Sinks and uncertainty', L('Super sink, binary sink choice, worst-case data.', 32, False)) + '</div>'),
        'Summary of Section 4.', '109', 'dark'))
    return out

def chapter_summary():
    return slide('Chapter summary', 'Chapter 6c in one slide', stage('<div style="display:grid;grid-template-columns:1fr 1fr;gap:26px">' +
        card('Side constraints', L('Energy budgets and hop limits that couple many arcs break the network form; the model is a general LP.', 32, False)) +
        card('Energy model', M('E_i=\\textstyle\\sum e^{\\text{tx}}_{ij}f_{ij}+e^{\\text{rx}}\\sum f_{ki}', 36), 'red') +
        card('Linearizations', L('min-max: ' + m('E_i\\le E') + '. Lifetime: ' + m('f=Tg') + ', then ' + m('T^*=E_0/E^*') + ' for equal batteries and the same per-round rows.', 30, False), 'gold') +
        card('Objectives differ', L('Same network: least total and fewest hops do not fix the peak; min-max and lifetime do.', 32, False)) + '</div>'),
        'Summary of Chapter 6c.', '91–109', 'dark')
