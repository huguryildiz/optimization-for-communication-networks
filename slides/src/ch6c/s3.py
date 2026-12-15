"""Ch. 6c slides: Section 3, the five routing objectives on the 19-node network."""
from kit import *
import figs
from figs import R, BAL, HOT, RING1, num
import data as d
from s12 import two, li, tbl, L, ARC, E21, E82, E148, D82, D148, n4, EB

S3 = 'Five Routing Objectives'
NS = d.NS
Ei = lambda res: {int(k): v for k, v in res.items()}
rng = lambda o: {v: (R[o]['Elo'][str(v)], R[o]['Ehi'][str(v)]) for v in NS}
ZT, ZM, ZL, ZTH, ZH = R['total']['z'], R['minmax']['z'], R['life']['z'], R['thr']['z'], R['hop']['z']
T = R['life']['zfull']

def model_box(lines, size=40):
    return M('\\begin{aligned}' + '\\\\'.join(lines) + '\\end{aligned}', size)

def sec3():
    out = [opener(3, S3, p='93–108')]
    out.append(slide(S3, 'One network, five questions', stage(
        L('The network and the energy formulas stay the same. Each objective changes the goal and adjusts some balance, energy or bandwidth rows.', 34, False) +
        tbl(['Objective', 'What it asks', 'Added variable'], [
            ['minimum total energy', 'spend the least energy in the whole network', '—'],
            ['min-max energy', 'make the busiest node spend as little as possible', m('E')],
            ['maximum lifetime', 'keep every battery alive for the most rounds', m('T')],
            ['maximum throughput', 'deliver the largest common packet rate', m('\\lambda')],
            ['minimum hop count', 'use the fewest transmissions, a measure of delay', '—']], 30) +
        ann('Canonical form: a minimization becomes the maximization of the negative objective, and each equality becomes two opposite inequalities. A solver accepts all five as written.', 'margin-top:20px', True),
        'justify-content:flex-start;gap:20px'), 'Notes pp. 93–108.', '93–108'))

    # ---------------- minimum total energy
    out.append(slide(S3, 'Minimum total energy: the model', stage(two(
        model_box(['\\min\\ &\\textstyle\\sum_{i\\ne s}E_i',
                   '\\text{s.t.}\\ &\\text{out}_i-\\text{in}_i=1, & i\\ne s',
                   '&E_i=\\textstyle\\sum_j e^{\\text{tx}}_{ij}f_{ij}+e^{\\text{rx}}\\sum_k f_{ki}, & i\\ne s',
                   '&0\\le f_{ij}\\le B^{(1)}_{ij}, & (i,j)\\in\\mathcal A'], 38) +
        L('Here ' + m('\\text{out}_i') + ' and ' + m('\\text{in}_i') + ' are the flow sums out of and into node ' + m('i') + '.', 30, style='margin-top:16px') +
        ann('The sum runs over the nodes that spend energy, not over the arcs.', 'margin-top:12px', True),
        figs.net(k=1.0, aria='The 19-node network'))), 'Notes p. 94.', '94'))
    out.append(slide(S3, 'Minimum-cost flow form', stage(
        L('Put each ' + m('E_i') + ' into the objective and collect the terms of each arc.', 34, False) +
        nstep(1, L('Drop the six arcs out of the sink, ' + m('f_{sj}=0') + ': flow out of the sink only goes round a loop back to it. Removing the loop keeps every balance and lowers the energy.', 32, False), mt=8) +
        nstep(2, M('\\sum_{i\\ne s}E_i=\\sum_{(i,j):\\,i\\ne s}e^{\\text{tx}}_{ij}f_{ij}+e^{\\text{rx}}\\!\\!\\sum_{(k,i):\\,i\\ne s}\\!\\!f_{ki}', 38), 'every arc is sent once by its tail; it is received by its head unless the head is the sink', mt=8) +
        nstep(3, M('c_{ij}=\\begin{cases}e^{\\text{tx}}_{ij}+e^{\\text{rx}},&j\\ne s\\\\ e^{\\text{tx}}_{ij},&j=s\\end{cases}', 38), 'the cost of one packet on arc (i, j), i ≠ s', mt=8) +
        nstep(4, M('\\min\\ \\sum_{(i,j)}c_{ij}f_{ij}\\quad\\text{s.t. balance and bandwidth}', 38), 'a minimum-cost flow: the network form of Chapter 6b', mt=8) +
        ann('With no side row left, network simplex applies and integer bandwidths give an integer optimum.', 'margin-top:8px', True),
        'justify-content:flex-start'), 'Notes p. 94. The energy rows only define E_i, so they can be substituted away.', '94'))
    pan = panel('EXAMPLE', 'Minimize the total energy of the 19-node network with bandwidth ' + m('B^{(1)}') + ' (every entry at least ' + m(str(min(d.B1.values()))) + ').',
                [('a', 'Find the electronics part of the optimum.', True), ('b', 'Add the amplifier part.', True)])
    sol = solv('SOLUTION', [
        nstep(1, L('On fewest-hop routes a ring-1 node sends at most ' + m('1+2+2=5') + ' packets: its own and both packets of its two ring-2 neighbors. Every entry of ' + m('B^{(1)}') + ' is at least 11, so bandwidth never binds.', 30, False), f=False, mt=0),
        nstep(2, M('\\text{ring }k:\\quad 50k+50(k-1)=100k-50', 38), 'k sends and k − 1 receives; an extra hop costs 100 nJ, far more than any amplifier term', mt=14),
        nstep(3, M('6(50)+6(150)+6(250)=2700', 38), 'six nodes on each ring', mt=14)])
    out.append(example(S3, 'Least total energy (1/2)', 'Worked example', pan, sol,
                       f'Notes pp. 95–96. Solver (HiGHS): {num(ZT, 6)} nJ.', '95–96'))
    pan = panel('EXAMPLE', 'The cheapest route from ring ' + m('k') + ' has ' + m('k') + ' hops, with squared lengths ' + m('1.44') + ' (to the sink), ' + m('1.7074') + ' (ring 2 to 1) and ' + m('1.4798') + ' (ring 3 to 2).',
                [('b', 'Add the amplifier part to the electronics part, 2700 nJ.', True)])
    sol = solv('SOLUTION', [
        nstep(1, M(f'1.44,\\quad 1.7074+1.44={n4(D82 + 1.44)},\\quad 1.4798+{n4(D82 + 1.44)}={n4(D148 + D82 + 1.44)}', 34), 'sums of squared lengths along the cheapest route from rings 1, 2, 3', f=False, mt=0),
        nstep(2, M(f'0.06(1.44+{n4(D82 + 1.44)}+{n4(D148 + D82 + 1.44)})\\approx{num(0.06 * (1.44 + D82 + 1.44 + D148 + D82 + 1.44), 3)}', 36), 'six packets per ring, times ε = 0.01', mt=14),
        nstep(3, M(f'z^*=2700+{num(ZT - 2700, 3)}={num(ZT, 3)}\\ \\text{{nJ}}\\approx{num(ZT / 1000, 3)}\\ \\mu\\text{{J}}', 36), mt=14)])
    out.append(example(S3, 'Least total energy (2/2)', 'Worked example', pan, sol,
                       f'Notes pp. 95–96. Solver (HiGHS): {num(ZT, 6)} nJ.', '95–96'))
    out.append(slide(S3, 'One optimal routing', stage(two(
        L('One optimal routing splits the traffic evenly. Each packet takes a route with the fewest hops.', 32, False) +
        tbl(['Node', 'Sends', 'Receives', m('E_i') + ' (nJ)'], [
            ['ring 3', m('1'), m('0'), m(n4(EB['14']))], ['ring 2', m('2'), m('1'), m(n4(EB['8']))], ['ring 1', m('3'), m('2'), m(n4(EB['2']))]], 30) +
        M(f'6({n4(EB["2"])}+{n4(EB["8"])}+{n4(EB["14"])})\\approx{num(R["BAL"]["total"], 3)}', 36, 'f') +
        ann('This routing splits the ring-2 packets evenly: each ring-2 node sends one packet to each ring-1 neighbor.', 'margin-top:14px', True),
        figs.net(f=BAL, k=1.0, aria='One routing of least total energy: ring 3 to ring 2 one packet each, ring 2 one packet to each ring-1 neighbor, ring 1 three packets to the sink'))),
        'Notes p. 95. Total checked against the optimum.', '95'))
    tr = R['total']
    out.append(slide(S3, 'Many optimal routings', stage(two(
        L('A ring-2 node may send both packets to one ring-1 neighbor at the same cost. The total is the same for every split.', 32, False) +
        L('Here nodes ' + m('2,4,6') + ' take all the relaying:', 32, style='margin-top:14px') +
        M(f'E_2=5({n4(E21)})+4(50)={num(R["HOT"]["peak"], 3)}', 38, 'f') +
        L('The total is still ' + m(num(R['HOT']['total'], 3)) + ' nJ.', 32, style='margin-top:10px') +
        L('A ring-1 node that receives ' + m('r') + ' packets, ' + m('0\\le r\\le4') + ', sends ' + m('1+r') + ':', 30, style='margin-top:12px') +
        M(f'E_i={n4(E21)}(1+r)+50r={n4(E21)}+{n4(E21 + 50)}\\,r', 34, 'f') +
        ann('So a ring-1 node spends from ' + m(n4(tr['Elo']['2'])) + ' (' + m('r=0') + ') to ' + m(num(tr['Ehi']['2'], 3)) + ' nJ (' + m('r=4') + '). Gold brackets: these ranges, from the solver.', 'margin-top:10px', True),
        figs.bars(Ei(R['HOT']['E']), peak=[2, 4, 6], rng=rng('total'), w=860, h=460,
                  aria='Node energy under a routing of least total energy that loads nodes 2, 4 and 6 at 450 nJ; brackets show each node range over all optimal routings'))),
        'Notes p. 96. The solver may return any of these routings.', '96'))
    out.append(slide(S3, 'What minimum total energy shows', stage(two(
        nstep(1, L('Every optimal routing spends ' + m(num(ZT, 3)) + ' nJ in total: the least energy the network can spend.', 34, False), f=False, mt=0) +
        nstep(2, L('The peak node energy is not controlled: it lies between ' + m(num(tr['peak_span'][0], 4)) + ' and ' + m(num(tr['peak_span'][1], 3)) + ' nJ.', 34, False)) +
        nstep(3, L('The ring-1 nodes send their own 6 packets and forward the 12 packets of rings 2 and 3. A hotspot is a node that spends far more than the others.', 34, False)) +
        nstep(4, L('With equal batteries a hotspot dies first. Every route through it is lost, and the outer nodes must find another relay.', 34, False)) +
        ann('Low total energy does not mean long life.', 'margin-top:26px', True),
        illus('hotspot', 'Sensors on rings around a base station; the crowded inner ring is drawn in red as overworked relays', 560), 560)), 'Notes p. 96.', '96'))

    # ---------------- min-max energy
    out.append(slide(S3, 'Min-max energy: the goal', stage(
        L('Make the node that spends the most energy spend as little as possible:', 34, False) +
        M('\\min_{f}\\ \\max_{i\\ne s}\\ E_i(f)', 52, 'f') +
        nstep(1, L('The function ' + m('\\max_i E_i') + ' is not linear: its graph has corners where the largest ' + m('E_i') + ' changes.', 32, False), mt=24) +
        nstep(2, L('A linear program needs a linear objective and linear rows.', 32, False)) +
        nstep(3, L('The largest node energy can be written with one extra variable and 18 extra rows.', 32, False)) +
        ann('The same move linearizes any minimum of a maximum of linear functions.', 'margin-top:24px', True),
        'justify-content:flex-start'), 'Notes p. 97.', '97'))
    out.append(slide(S3, 'Linearizing the min-max objective', stage(
        nstep(1, L('Let ' + m('\\mathcal F') + ' be the set of routings that meet the balance and bandwidth rows. Add a variable ' + m('E') + ' above every node energy:', 32, False) + M('E_i(f)\\le E,\\qquad i\\ne s', 40), f=False, mt=0) +
        nstep(2, L('For a fixed ' + m('f') + ', these rows say ' + m('E\\ge\\max_i E_i(f)') + '. So the smallest feasible ' + m('E') + ' is exactly ' + m('\\max_i E_i(f)') + '.', 32, False), mt=18) +
        nstep(3, L('Minimizing ' + m('E') + ' over ' + m('(f,E)') + ' therefore minimizes ' + m('\\max_i E_i(f)') + ' over ' + m('f') + ':', 32, False) +
              M('\\min_{f\\in\\mathcal F,\\,E}\\{E:\\ E_i(f)\\le E\\ \\ \\forall i\\ne s\\}=\\min_{f\\in\\mathcal F}\\ \\max_{i\\ne s} E_i(f)', 40), mt=18) +
        nstep(4, L('At an optimum, ' + m('E') + ' equals the largest ' + m('E_i') + '. If ' + m('E') + ' were larger, lowering it would keep all rows and improve the objective.', 32, False), mt=18),
        'justify-content:flex-start'), 'Notes p. 97. This is the epigraph form: E bounds the maximum from above.', '97'))
    out.append(slide(S3, 'Min-max energy: the model', stage(two(
        model_box(['\\min\\ &E',
                   '\\text{s.t.}\\ &\\text{out}_i-\\text{in}_i=1, & i\\ne s',
                   '&E_i=\\textstyle\\sum_j e^{\\text{tx}}_{ij}f_{ij}+e^{\\text{rx}}\\sum_k f_{ki}, & i\\ne s',
                   '&E_i\\le E, & i\\ne s',
                   '&0\\le f_{ij}\\le B^{(1)}_{ij}'], 38) +
        L('Variables: ' + m('60') + ' flows, ' + m('18') + ' energies and ' + m('E') + '. The rows ' + m('E_i\\le E') + ' are side constraints.', 30, style='margin-top:16px') +
        ann('The figure shows the optimal routing found in the next example; ringed nodes sit at the peak.', 'margin-top:12px', True),
        figs.net(f=BAL, peak=RING1, k=1.0, aria='A min-max optimal routing, the even split, with the six ring-1 nodes ringed at the peak'))), 'Notes pp. 97–98.', '97–98'))
    lb = 18 * E21 + 12 * 50
    pan = panel('EXAMPLE', 'Find the min-max energy ' + m('E^*') + ' of the 19-node network with ' + m('B^{(1)}') + '.',
                [('a', 'Find a lower bound from the ring-1 nodes.', True), ('b', 'Find a routing that meets it.', True)])
    sol = solv('SOLUTION', [
        nstep(1, L('Only ring-1 nodes reach the sink, so together they send all ' + m('18') + ' packets to it, each at ' + m(n4(E21)) + ' or more.', 30, False), f=False, mt=0),
        nstep(2, L('They also receive the ' + m('12') + ' packets of rings 2 and 3, at ' + m('50') + ' each.', 30, False), mt=12),
        nstep(3, M(f'\\textstyle\\sum_{{i=2}}^{{7}}E_i\\ge18({n4(E21)})+12(50)={n4(lb)}', 36), mt=12),
        nstep(4, M(f'\\max_i E_i\\ge {n4(lb)}/6={n4(lb / 6)}', 36), 'the largest of six numbers is at least their average', mt=12),
        nstep(5, L('The even split meets it: each ring-1 node sends 3 and receives 2, so ' + m(f'E_i={n4(EB["2"])}') + '. Rings 2 and 3 spend ' + m(n4(EB['8'])) + ' and ' + m(n4(EB['14'])) + ', and every flow is at most ' + m('3\\le11') + '. Hence ' + m(f'E^*={n4(ZM)}') + ' nJ.', 30, False), mt=12)])
    out.append(example(S3, 'Min-max energy', 'Worked example', pan, sol, f'Notes pp. 98–99. Solver (HiGHS): E* = {num(ZM, 6)} nJ.', '98–99'))
    mr = R['minmax']
    out.append(slide(S3, 'What min-max energy shows', stage(two(
        L('In every optimal routing all six ring-1 nodes spend exactly ' + m(n4(ZM)) + ' nJ, about ' + m(num(ZM / 1000, 3)) + ' µJ: their sum is at least ' + m(f'6E^*') + ' and each is at most ' + m('E^*') + '.', 32, False) +
        nstep(1, L('The peak is ' + m(num(R['total']['peak_span'][1] - ZM, 2)) + ' nJ lower than in the worst routing of least total energy.', 30, False), mt=14) +
        nstep(2, L('Min-max fixes only the peak. Some optimal routings also send packets back and forth on ring-2 to ring-3 links. These loops waste energy but leave the ring-1 peak unchanged: the total can exceed ' + m(str(int(mr['total_span'][1] // 100 * 100))) + ' nJ.', 30, False), mt=14) +
        nstep(3, L('The even split has both the least peak and the least total, ' + m(num(R['BAL']['total'], 3)) + ' nJ.', 30, False), mt=14),
        figs.bars(Ei(EB), peak=RING1, rng=rng('minmax'), w=860, h=460,
                  aria='Node energy of the even split: ring 1 at 250 nJ, ring 2 at 150, ring 3 at 50; brackets show each node range over all min-max optimal routings'))),
        f'Notes p. 99. Gold brackets: range over all min-max optimal routings. Largest total among them: {num(mr["total_span"][1], 2)} nJ.', '99'))

    # ---------------- maximum lifetime
    out.append(slide(S3, 'Maximum lifetime: the question', stage(
        tbox('Lifetime', '<p>' + m('T') + ' is the number of rounds until the first node empties its battery. Every node except the sink starts with ' + m('E_0=1') + ' mJ ' + m('=10^6') + ' nJ.</p>', sm=True) +
        L('A first attempt keeps the flows of one round, ' + m('g_{ij}') + ', and repeats them for ' + m('T\\ge0') + ' rounds. For every ' + m('i\\ne s') + ':', 34, style='margin-top:22px') +
        M('\\max\\ T\\quad\\text{s.t.}\\quad T\\,E_i(g)\\le E_0,\\quad \\text{out}_i(g)-\\text{in}_i(g)=1,\\quad 0\\le g_{ij}\\le B^{(1)}_{ij}', 40, 'f') +
        ann('The product ' + m('T\\,E_i(g)') + ' multiplies two variables. The rows are not linear.', 'margin-top:20px', True),
        'justify-content:flex-start'), 'Notes p. 100.', '100'))
    out.append(slide(S3, 'Linearizing the lifetime model', stage(
        nstep(1, L('Count packets over the whole lifetime instead: ' + m('f_{ij}=T\\,g_{ij}') + '.', 32, False), f=False, mt=0) +
        nstep(2, L('Balance: multiply ' + m('\\text{out}_i(g)-\\text{in}_i(g)=1') + ' by ' + m('T') + ':', 32, False) + M('\\text{out}_i(f)-\\text{in}_i(f)=T', 38), mt=16) +
        nstep(3, L('Energy: ' + m('E_i') + ' is linear in the flows, so ' + m('T\\,E_i(g)=E_i(Tg)=E_i(f)') + ':', 32, False) + M('E_i(f)\\le E_0', 38), mt=16) +
        nstep(4, L('Bandwidth: ' + m('g_{ij}\\le B_{ij}') + ' times ' + m('T') + ' gives ' + m('f_{ij}\\le T\\,B_{ij}') + '.', 32, False), mt=16) +
        nstep(5, L('Every row is now linear in ' + m('(f,T)') + '. Given ' + m('f') + ' and ' + m('T>0') + ', the routing of one round is ' + m('g=f/T') + '.', 32, False), mt=16),
        'justify-content:flex-start'), 'Notes p. 100. The substitution f = T g removes the product of variables.', '100'))
    out.append(slide(S3, 'Maximum lifetime: the model', stage(two(
        model_box(['\\max\\ &T',
                   '\\text{s.t.}\\ &\\text{out}_i-\\text{in}_i=T, & i\\ne s',
                   '&\\textstyle\\sum_j e^{\\text{tx}}_{ij}f_{ij}+e^{\\text{rx}}\\sum_k f_{ki}\\le E_0, & i\\ne s',
                   '&0\\le f_{ij}\\le T\\,B^{(1)}_{ij},\\quad T\\ge0'], 38) +
        L(m('f_{ij}') + ' counts packets over the whole lifetime. The sink collects ' + m('18\\,T') + ' packets. The LP allows a fractional number of rounds.', 30, style='margin-top:16px') +
        ann('The figure shows an optimal routing found below. Over the lifetime it carries about ' + m('3999') + ' packets on each ring-3 and ring-2 arc and ' + m('11998') + ' on each arc into the sink.', 'margin-top:12px', True),
        figs.net(f={figs.key(k_): v for k_, v in R['life']['flows'].items()}, lab=lambda a: None, k=1.0,
                 aria='Lifetime flows of an optimal routing: about 3999 packets on each ring-3 and ring-2 arc, 11998 on each sink arc'))), 'Notes pp. 100–101.', '100–101'))
    out.append(slide(S3, 'Lifetime equals battery over min-max', stage(
        nstep(1, L('Assume ' + m('T>0') + ' and the same battery ' + m('E_0>0') + ' at every node except the sink. Divide the model by ' + m('T') + ' and write ' + m('\\tau=1/T') + ':', 32, False) +
              M('\\text{out}_i(g)-\\text{in}_i(g)=1,\\quad E_i(g)\\le E_0\\,\\tau,\\quad g_{ij}\\le B^{(1)}_{ij}', 38), f=False, mt=0) +
        nstep(2, L('Maximizing ' + m('T') + ' is minimizing ' + m('\\tau') + ', which is minimizing ' + m('E=E_0\\tau') + ':', 32, False) +
              M('\\min_{g\\in\\mathcal F,\\,E}\\ E\\quad\\text{s.t.}\\quad E_i(g)\\le E,\\ i\\ne s', 38), mt=16) +
        nstep(3, L('This is the min-max model with the same table ' + m('B^{(1)}') + '. So ' + m('E_0\\tau^*=E^*') + ':', 32, False) + M('T^*=E_0/E^*', 44), mt=16) +
        ann('The identity needs equal batteries and the same per-round rows, the same bandwidth table included, in both models.', 'margin-top:16px', True),
        'justify-content:flex-start'), 'Notes pp. 100–101.', '100–101'))
    lf = R['life']['flows']
    pan = panel('EXAMPLE', 'Each battery holds ' + m('E_0=1') + ' mJ. The min-max energy of one round is ' + m(f'E^*={n4(ZM)}') + ' nJ.',
                [('a', 'Find the maximum lifetime ' + m('T^*') + '.', True), ('b', 'Find the lifetime flows on a sink arc and a ring-3 arc.', True)])
    sol = solv('SOLUTION', [
        nstep(1, M('E_0=1\\ \\text{mJ}=10^6\\ \\text{nJ}', 38), 'one unit for both energies', f=False, mt=0),
        nstep(2, M(f'T^*=10^6/{n4(ZM)}={num(ZL, 3)}\\ \\text{{rounds}}', 38), 'the network completes 3999 full rounds', mt=16),
        nstep(3, M(f'f_{{2,1}}=3T^*\\approx{round(lf["2-1"])},\\quad f_{{14,8}}=T^*\\approx{round(lf["14-8"])}', 38), 'f = T g with the even split g', mt=16),
        nstep(4, M(f'E_2=T^*({n4(ZM)})=10^6\\ \\text{{nJ}}', 38), 'check: a ring-1 battery is just empty', mt=16)])
    out.append(example(S3, 'Maximum lifetime', 'Worked example', pan, sol, f'Notes p. 101. Solver (HiGHS): T* = {num(ZL, 6)} rounds.', '101'))
    lr = R['life']
    El = {v: x / 1e6 for v, x in Ei(lr['Elife']).items()}
    rl = {v: (lr['Elo'][str(v)] / 1e6, lr['Ehi'][str(v)] / 1e6) for v in NS}
    out.append(slide(S3, 'What maximum lifetime shows', stage(two(
        L('Energy over the whole lifetime, in mJ, for the even split times ' + m('T^*') + ':', 32, False) +
        nstep(1, L('Ring-1 nodes reach the battery limit together, in every optimal routing.', 30, False), mt=14) +
        nstep(2, L('Here each ring-2 node spends ' + m(f'{num(EB["8"], 4)}\\,T^*\\ \\text{{nJ}}\\approx{num(El[8], 4)}') + ' mJ and each ring-3 node ' + m(f'{num(EB["14"], 4)}\\,T^*\\ \\text{{nJ}}\\approx{num(El[14], 4)}') + ' mJ (1 mJ = ' + m('10^6') + ' nJ). Other optimal routings raise these up to ' + m(num(rl[8][1], 1)) + ' and ' + m(num(rl[14][1], 1)) + ' mJ.', 30, False), mt=14) +
        nstep(3, L('In the even split the outer nodes still hold energy when the network stops. The batteries near the sink decide the lifetime.', 30, False), mt=14),
        figs.bars(El, peak=RING1, E0=1, E0lab='1', unit='mJ', ystep=0.2, dec=1, rng=rl, w=860, h=460,
                  aria='Lifetime energy: ring 1 at the 1 mJ battery, ring 2 at 0.6 mJ, ring 3 at 0.2 mJ; brackets show ranges over all optimal routings'))),
        'Notes p. 102. Gold brackets: range over all lifetime-optimal routings.', '102'))

    # ---------------- maximum throughput
    th = R['thr']
    out.append(slide(S3, 'Maximum throughput: the model', stage(two(
        L('Each node except the sink generates ' + m('\\lambda') + ' packets a round, the same rate for all. Each may spend at most ' + m('E_0=150') + ' nJ a round.', 32, False) +
        model_box(['\\max\\ &\\lambda',
                   '\\text{s.t.}\\ &\\text{out}_i-\\text{in}_i=\\lambda, & i\\ne s',
                   '&E_i(f)\\le E_0, & i\\ne s',
                   '&0\\le f_{ij}\\le B^{(2)}_{ij},\\quad 0\\le\\lambda\\le1'], 38) +
        ann('The sink receives ' + m('(|V|-1)\\lambda=18\\lambda') + ' packets a round. One common rate keeps any node from being starved.', 'margin-top:16px', True),
        figs.net(cap={(v, 1): str(d.B2[(v, 1)]) for v in RING1}, k=1.0, aria='The six arcs into the sink with their bandwidth in table 2'))),
        'Notes p. 103. Here E_0 is a budget for one round.', '103'))
    out.append(slide(S3, 'Bandwidth and budget together', stage(
        nstep(1, L('Nodes ' + m('2,6,7') + ' have ' + m('B^{(2)}=1') + ' to the sink, and only ring-1 nodes reach it.', 32, False), f=False, mt=0) +
        nstep(2, L('Every send of a ring-1 node ' + m('k') + ' costs at least ' + m(n4(E21)) + ' (distance 1.2 or more), and ' + m('\\text{in}_k=\\text{out}_k-\\lambda') + ':', 32, False) +
              M(f'150\\ge E_k\\ge{n4(E21)}\\,\\text{{out}}_k+50(\\text{{out}}_k-\\lambda)\\ \\Rightarrow\\ \\text{{out}}_k\\le\\frac{{150+50\\lambda}}{{{n4(E21 + 50)}}}', 38), mt=14) +
        nstep(3, L('All ' + m('18\\lambda') + ' packets reach the sink over ring-1 arcs, and ' + m('f_{k,1}\\le\\text{out}_k') + ':', 32, False) +
              M(f'18\\lambda\\le\\underbrace{{1+1+1}}_{{2,6,7}}+3\\cdot\\frac{{150+50\\lambda}}{{{n4(E21 + 50)}}}\\ \\Rightarrow\\ \\lambda\\le\\frac{{{n4(3 * (E21 + 50))}+450}}{{{n4(18 * (E21 + 50))}-150}}\\approx{num((3 * (E21 + 50) + 450) / (18 * (E21 + 50) - 150), 7)}', 36), mt=14) +
        nstep(4, L('The solver reaches this bound, so ' + m(f'\\lambda^*\\approx{num(ZTH, 4)}') + '. Without the amplifier term the bound is ' + m('5/11\\approx0.45455') + '.', 32, False), mt=14),
        'justify-content:flex-start'), 'Notes pp. 103–104.', '103–104'))
    fth = {figs.key(k): v for k, v in th['flows'].items()}
    out.append(slide(S3, 'The throughput optimum', stage(two(
        M(f'\\lambda^*\\approx{num(ZTH, 4)},\\qquad 18\\lambda^*\\approx{num(th["delivered"], 3)}\\ \\text{{packets a round}}', 40) +
        nstep(1, L('The bound is reached, so its bandwidth rows (nodes 2, 6, 7) and budget rows (nodes 3, 4, 5) are tight. In every optimal routing nodes ' + m('2,6,7') + ' send ' + m('1') + ' to the sink: their bandwidth is full.', 30, False), mt=16) +
        nstep(2, L('Nodes ' + m('3,4,5') + ' send ' + m('\\approx' + num(th['fixed']['3-1'], 3)) + ' each and spend the whole budget: ' + m(f'{n4(E21)}\\,\\text{{out}}_k+50(\\text{{out}}_k-\\lambda^*)=150') + '.', 30, False), mt=14) +
        nstep(3, L('The figure shows one optimal routing; the inner flows are not unique.', 30, False), mt=14) +
        ann('Bandwidth alone allows ' + m(f'\\lambda=9/18={num(th["bw_only"], 3)}') + ': the sink arcs take 9 packets (the solver confirms it is reachable). The budget alone allows ' + m(f'150/{n4(ZM)}\\approx{num(th["budget_only"], 4)}') + ': the min-max routing scaled by ' + m('\\lambda') + '. Together they allow less.', 'margin-top:14px', True),
        figs.net(f=fth, peak=[3, 4, 5], k=1.04, lsize=17, fdec=3,
                 aria='One routing of maximum throughput, flows rounded to three decimals; nodes 3, 4 and 5 ringed at the budget'))),
        f'Notes p. 104. Solver (HiGHS): lambda* = {num(th["lam"], 7)}; flows of one optimal routing, rounded.', '104'))
    out.append(slide(S3, 'What maximum throughput shows', stage(two(
        L('Energy of each node in one round at ' + m(f'\\lambda^*={num(ZTH, 4)}') + ':', 32, False) +
        nstep(1, L('Nodes ' + m('3,4,5') + ' sit on the budget ' + m('150') + ' nJ in every optimal routing. They set the rate.', 30, False), mt=14) +
        nstep(2, L('The network can generate and deliver ' + m(num(th['delivered'], 3)) + ' packets a round, against ' + m('18') + ' at full rate. Energy at nodes ' + m('3,4,5') + ' and bandwidth at nodes ' + m('2,6,7') + ' limit the rate together.', 30, False), mt=14) +
        nstep(3, L('In this routing rings 2 and 3 spend far less than the budget. Their spare energy cannot be used, because the relays near the sink are full.', 30, False), mt=14),
        figs.bars(Ei(th['E']), peak=[3, 4, 5], E0=150, ystep=50, rng=rng('thr'), w=860, h=460,
                  aria='Node energy at maximum throughput: nodes 3, 4 and 5 at the 150 nJ budget; brackets show ranges over all optimal routings'))),
        'Notes p. 105. Gold brackets: range over all throughput-optimal routings.', '105'))

    # ---------------- minimum hop count
    hp = R['hop']
    out.append(slide(S3, 'Minimum hop count: the model', stage(two(
        model_box(['\\min\\ &H(f)=\\textstyle\\sum_{(i,j)}f_{ij}',
                   '\\text{s.t.}\\ &\\text{out}_i-\\text{in}_i=1, & i\\ne s',
                   '&E_i(f)\\le E_0, & i\\ne s',
                   '&0\\le f_{ij}\\le B^{(3)}_{ij}'], 38) +
        L('A packet that crosses ' + m('k') + ' arcs adds ' + m('k') + ' to the sum. ' + m('H(f)') + ' counts the transmissions of a round. It measures delay when every hop takes the same time and queues are short.', 30, style='margin-top:16px') +
        ann('Here ' + m('E_0=350') + ' nJ a round. Without the energy rows this is a shortest-route flow with every arc weight ' + m('1') + '. The figure shows an optimal routing found next.', 'margin-top:12px', True),
        figs.net(f=BAL, k=1.0, aria='A hop-optimal routing, the even split'))), 'Notes pp. 106–107.', '106–107'))
    pan = panel('EXAMPLE', 'Find the least hop count with ' + m('E_0=350') + ' nJ and ' + m('B^{(3)}') + ' (entries ' + m('3') + ' to ' + m('5') + ').',
                [('a', 'Find a lower bound.', True), ('b', 'Find a routing that meets it.', True), ('c', 'What is the average route length?', True)])
    sol = solv('SOLUTION', [
        nstep(1, M('H(f)\\ge6(1)+6(2)+6(3)=36', 38), 'a packet from ring k needs at least k hops', f=False, mt=0),
        nstep(2, L('The even split uses fewest-hop routes. Its largest flow is 3, and every entry of ' + m('B^{(3)}') + ' is at least 3.', 30, False), mt=14),
        nstep(3, M(f'\\max_i E_i={n4(EB["2"])}\\le350', 38), 'every budget row holds', mt=14),
        nstep(4, M(f'H^*={num(ZH)},\\qquad 36/18=2\\ \\text{{hops per packet}}', 38), mt=14)])
    out.append(example(S3, 'Minimum hop count', 'Worked example', pan, sol, f'Notes pp. 107–108. Solver (HiGHS): {num(ZH, 6)} hops; with E_0 = 100 nJ the model is infeasible.', '107–108'))
    out.append(slide(S3, 'What minimum hop count shows', stage(two(
        L('Every optimal routing uses ' + m('36') + ' hops and spends ' + m(num(hp['total_span'][0], 3)) + ' nJ. The split of the relaying among ring-1 nodes is not unique.', 32, False) +
        nstep(1, L('Nodes ' + m('3,6,7') + ' have ' + m('B^{(3)}=5') + ' to the sink. The budget gives ' + m(f'{n4(E21 + 50)}\\,\\text{{out}}_i-50\\le350') + ', so ' + m(f'\\text{{out}}_i\\le400/{n4(E21 + 50)}\\approx{num(400 / (E21 + 50), 4)}') + ': some optimal routings put them on the budget.', 30, False), mt=14) +
        nstep(2, L('Nodes ' + m('2,4,5') + ' have ' + m('B^{(3)}=3') + ': at most 3 sends and 2 receives, so at most ' + m(num(hp['Ehi']['2'], 4)) + ' nJ.', 30, False), mt=14) +
        nstep(3, L('So a solver may return a routing whose hotspots sit on the budget. Hop count ignores where the energy is spent.', 30, False), mt=14),
        figs.bars(Ei(EB), E0=350, ystep=100, rng=rng('hop'), w=860, h=460,
                  aria='Node energy of the even split, all below the budget 350 nJ; brackets show that nodes 3, 6, 7 can reach 350 in other optimal routings'))),
        'Notes p. 108. Gold brackets: range over all hop-optimal routings.', '108'))

    # ---------------- comparison
    tr, mr, lr = R['total'], R['minmax'], R['life']
    rows = [['min total energy', m(num(ZT, 3)) + ' nJ', m(f'{num(tr["peak_span"][0], 1)}\\text{{–}}{num(tr["peak_span"][1], 1)}'), m(num(tr['total_span'][0], 1)), m('36')],
            ['min-max energy', m(n4(ZM)) + ' nJ', m(num(mr['peak_span'][0], 1)), m(f'{num(mr["total_span"][0], 1)}\\text{{–}}{num(mr["total_span"][1], 1)}'), m(f'{num(mr["hops_span"][0], 0)}\\text{{–}}{num(mr["hops_span"][1], 3)}')],
            ['max lifetime', m(num(ZL, 3)) + ' rounds', m(num(1e6 / T, 1)), m(f'{num(lr["total_span"][0] / T, 1)}\\text{{–}}{num(lr["total_span"][1] / T, 1)}'), m(f'{num(lr["hops_span"][0] / T, 0)}\\text{{–}}{num(lr["hops_span"][1] / T, 3)}')],
            ['max throughput', m(f'\\lambda={num(ZTH, 4)}'), m('150'), m(f'{num(th["total_span"][0], 1)}\\text{{–}}{num(th["total_span"][1], 1)}'), m(f'{num(th["hops_span"][0], 1)}\\text{{–}}{num(th["hops_span"][1], 1)}')],
            ['min hop count', m('36') + ' hops', m(f'{num(hp["peak_span"][0], 1)}\\text{{–}}{num(hp["peak_span"][1], 1)}'), m(num(hp['total_span'][0], 1)), m('36')]]
    out.append(slide(S3, 'Five objectives side by side', stage(
        L('Fix the objective at its optimum, then minimize and maximize each quantity with the solver (largest peak: maximize each ' + m('E_i') + ' in turn). Values per round, rounded (lifetime: divided by ' + m('T^*') + ').', 30, False) +
        tbl(['Objective', 'Optimum', 'Peak ' + m('E_i') + ' (nJ)', 'Total energy (nJ)', 'Hops'], rows, 28) +
        ann('Throughput moves only ' + m(num(th['delivered'], 3)) + ' packets a round, so its energy and hops are not comparable with the other rows.', 'margin-top:16px', True),
        'justify-content:flex-start;gap:20px'),
        'Notes pp. 96, 99, 102, 105, 108. Solver (HiGHS); minimum and maximum of each quantity over the optimal face.', '96–108'))
    out.append(slide(S3, 'What the comparison shows', stage(
        nstep(1, L('Least total energy and fewest hops do not fix the peak: it can reach ' + m(num(tr['peak_span'][1], 1)) + ' or ' + m('350') + ' nJ.', 32, False), f=False, mt=0) +
        nstep(2, L('Min-max fixes the peak at ' + m(n4(ZM)) + ' but not the total. Maximum lifetime behaves the same, scaled by ' + m('T^*') + '.', 32, False)) +
        nstep(3, L('Lifetime follows the peak: with the worst least-energy routing it would be ' + m(f'10^6/{num(tr["peak_span"][1], 3)}={num(1e6 / tr["peak_span"][1], 1)}') + ' rounds, not ' + m(num(ZL, 1)) + '.', 32, False)) +
        nstep(4, L('Maximum throughput is limited near the sink, by energy at nodes 3, 4, 5 and bandwidth at nodes 2, 6, 7.', 32, False)) +
        ann('One routing, the even split, is optimal for total energy, min-max, lifetime and hop count at once. None of the single objectives guarantees that a solver returns it.', 'margin-top:22px', True),
        'justify-content:flex-start'), 'Notes pp. 96–108.', '96–108'))

    # ---------------- extra examples on the spoke
    sp = R['spoke']
    pan = panel('EXTRA EXAMPLE', 'The spoke of Section 1: ' + m('e^{\\text{tx}}=15') + ' over ' + m('d=1') + ', ' + m('45') + ' over ' + m('d=2') + ', ' + m('e^{\\text{rx}}=5') + ' µJ. ' + m('A') + ' and ' + m('D') + ' make one packet each.',
                [('a', 'Find the least total energy.', True), ('b', 'Find the least hop count with no budget.', True), ('c', 'Which nodes spend more in (b) than in (a)?', True)])
    sol = solv('SOLUTION', [
        nstep(1, M('D\\to A\\to S:\\ 15+5+15=35\\ <\\ D\\to S:\\ 45', 38), 'the relay route is cheaper for the packet of D', f=False, mt=0),
        nstep(2, M(f'z^*=\\underbrace{{15}}_{{A\\text{{’s packet}}}}+\\underbrace{{35}}_{{D\\text{{’s packet}}}}={num(sp["total"]["z"])}\\ \\mu\\text{{J}}', 38), 'energy per packet route, not per node', mt=14),
        nstep(3, M(f'H^*=1+1={num(sp["hop0"]["z"])}', 38), 'D sends directly: one hop instead of two', mt=14),
        nstep(4, M(f'E_D:\\ {num(sp["total"]["E"]["D"])}\\to{num(sp["hop0"]["E"]["D"])},\\quad E_A:\\ {num(sp["total"]["E"]["A"])}\\to{num(sp["hop0"]["E"]["A"])}', 38), 'fewer hops cost D more and save A', mt=14)])
    out.append(example(S3, 'Energy against hops on the spoke', 'Extra example', pan, sol, 'Extra example, added; the spoke of the site laboratory.'))
    pan = panel('EXTRA EXAMPLE', 'On the spoke the min-max energy of one round is ' + m(f'E^*={num(sp["minmax"]["z"])}') + ' µJ, with ' + m('x=0.4') + ' sent directly.',
                [('a', 'Each battery holds ' + m('E_0=270') + ' µJ. Find the maximum lifetime.', True), ('b', 'Each node may spend ' + m('13.5') + ' µJ a round. Find the maximum common rate ' + m('\\lambda') + '.', True)])
    sol = solv('SOLUTION', [
        nstep(1, M(f'T^*=E_0/E^*=270/27={num(sp["life"]["z"])}\\ \\text{{rounds}}', 38), 'no bandwidth limit, so lifetime = battery / min-max', f=False, mt=0),
        nstep(2, M(f'f=T^*g:\\ f_{{DA}}={num(sp["life"]["f"]["DA"])},\\ f_{{AS}}={num(sp["life"]["f"]["AS"])},\\ f_{{DS}}={num(sp["life"]["f"]["DS"])}', 36), 'ten rounds of 0.6, 1.6, 0.4', mt=14),
        nstep(3, L('Any routing at rate ' + m('\\lambda>0') + ', divided by ' + m('\\lambda') + ', is a routing of one packet each; its peak is at least 27. So its own peak is at least ' + m('27\\lambda') + ', and ' + m('27\\lambda\\le13.5') + '.', 30, False), mt=14),
        nstep(4, M(f'\\lambda^*=13.5/27={num(sp["thr"]["z"])}', 38), 'reached by the min-max routing scaled by 0.5; below the cap λ ≤ 1', mt=14)])
    out.append(example(S3, 'Lifetime and throughput on the spoke', 'Extra example', pan, sol,
                       f'Extra example, added. Solver: T* = {num(sp["life"]["z"])}, lambda* = {num(sp["thr"]["z"])}.'))
    out.append(slide(S3, 'Summary', stage('<div style="display:grid;grid-template-columns:1fr 1fr;gap:28px">' +
        card('Min total energy', L('A minimum-cost flow: ' + m(num(ZT, 3)) + ' nJ. The peak is left free.', 32, False)) +
        card('Min-max', M('\\min E,\\ \\ E_i\\le E', 40) + L(m(f'E^*={n4(ZM)}') + ' nJ', 30, False), 'red') +
        card('Lifetime', M('f=Tg,\\quad T^*=E_0/E^*', 40) + L(m(num(ZL, 3)) + ' rounds, with equal batteries and the same per-round rows', 30, False), 'gold') +
        card('Throughput and hops', L(m(f'\\lambda^*={num(ZTH, 4)}') + ', set by energy and bandwidth near the sink. Fewest hops: ' + m('36') + ', peak not fixed.', 32, False)) + '</div>'),
        'Summary of Section 3.', '93–108', 'dark'))
    return out
