"""Ch. 5 slides, Section 3 (branch and bound on the channel assignment) and Section 4 (making it work)."""
from common import *

S3, S4 = 'Branch and Bound on an Assignment', 'Making Branch and Bound Work'
A = D.ASG
R = 'ABCD'
def cost(r, t): return A[R.index(r)][t]
def sumtex(rel): return '+'.join(str(cost(r, t)) for t, r in enumerate(rel)) + f'={sum(cost(r, t) for t, r in enumerate(rel))}'

def cost_table(C=A, names='ABCD', size=30, hl=None):
    """Cost table; hl: set of (radio, channel) cells to mark."""
    n = len(C)
    head = ['Radio'] + [f'ch. {t + 1}' for t in range(n)]
    rows = []
    for p in range(n):
        cells = [f'<b>{names[p]}</b>']
        for t in range(n):
            v = C[p][t]
            cells.append(f'<span style="display:inline-block;padding:0 10px;border:2.5px solid #6A5A92;border-radius:8px;font-weight:700">{v}</span>' if hl and (names[p], t) in hl else str(v))
        rows.append(cells)
    return tbl(head, rows, size, 'Interference cost of each radio on each channel')

def node_rows(ids, inc_note):
    rows = []
    for i in ids:
        n = D.ASGT[i]
        rows.append([n[2], ','.join(n[3]), M(sumtex(n[3]), 27), inc_note.get(i, '')])
    return tbl(['Node', 'Choice', 'Bound', 'Result'], rows, 26, 'Children of the expanded node')

TW, TH = 820, 520
def sec3():
    out = [opener(3, S3, p='16–20')]
    out.append(slide(S3, 'Channel assignment', stage(grid('1fr 1fr',
        '<div>' + L('Four radios A, B, C, D must use four channels 1, 2, 3, 4. Each channel gets exactly one radio, and each radio exactly one channel.', 34) +
        L('Radio r on channel t causes interference cost ' + m('c_{rt}') + '. Find the assignment with the least total cost.', 34, 18) +
        nstep(1, M('4!=4\\cdot3\\cdot2\\cdot1=24\\ \\text{assignments}', 38), 'small enough to list, so the answer can be checked', mt=18) +
        nstep(2, L('Branching: level t of the tree fixes the radio on channel t. A node is written by its fixed radios: node D puts radio D on channel 1.', 30), mt=14) +
        '</div>' + '<div>' + cost_table(size=34) + '</div>', align='center')),
        'Notes p. 16. The same table on the site gives radios and channels; the four letters are the radios.', '16'))
    out.append(slide(S3, 'The bound: the cheapest free radio on each channel', stage(grid('1fr 760px',
        '<div>' + L('Relax one rule: a radio not yet fixed may serve several open channels. Each open channel then takes its cheapest radio that is not fixed yet.', 30) +
        nstep(1, M('\\text{ch. 1: }\\min(9,4,3,2)=2\\ (D)', 34), 'column 1 of the table', mt=10) +
        nstep(2, M('\\text{ch. 2: }\\min(5,3,1,4)=1\\ (C)', 34)) +
        nstep(3, M('\\begin{aligned}&\\text{ch. 3: }\\min(4,5,3,2)=2\\ (D)\\\\&\\text{ch. 4: }\\min(5,6,2,6)=2\\ (C)\\end{aligned}', 34)) +
        nstep(4, M('\\text{root: } D,C,D,C:\\ 2+1+2+2=7', 36), 'D and C repeat, so this is not an assignment') +
        ann('Every assignment is also a relaxed choice, so it costs at least the relaxed minimum: the bound is optimistic.', 'margin-top:8px', True) +
        '</div><div>' + cost_table(size=32, hl={('D', 0), ('C', 1), ('D', 2), ('C', 3)}) + '</div>', align='center')),
        'Notes pp. 16–17. A relaxed choice that uses every radio once is a complete assignment, and then it is the best one in its node.', '16–17'))
    out.append(slide(S3, 'Level 1: the four children of the root', stage(grid('1fr ' + str(TW) + 'px',
        '<div>' + node_rows([1, 2, 3, 4], {1: 'pruned 14 ≥ 13', 2: 'bud', 3: 'incumbent 13', 4: 'bud'}) +
        nstep(1, L('Node C chooses C, B, D, A: every radio once. A complete assignment: first incumbent 13.', 28), mt=14) +
        nstep(2, L('Node A cannot go below 14 ≥ 13: pruned. B (9) and D (8) stay as bud nodes.', 28), mt=10) +
        '</div>' + asg_view(4, w=TW, h=TH), align='start')),
        'Notes p. 17. The fixed radio on channel 1 is removed from the choices of channels 2 to 4.', '17'))
    out.append(slide(S3, 'Expanding node D', stage(grid('1fr ' + str(TW) + 'px',
        '<div>' + L('Best-first: the bud nodes are B (9) and D (8). D has the better bound, so D is expanded.', 30) +
        '<div class="f" style="margin-top:14px">' + node_rows([5, 6, 7], {5: 'bud', 6: 'bud', 7: 'bud'}) + '</div>' +
        nstep(1, L('In node DA, radios B and C are free for channels 3 and 4: C costs 3 and 2.', 28), mt=14) +
        nstep(2, L('No child is complete; every bound is below 13. Bud nodes: B (9), DB (10), DA (12), DC (12).', 28), mt=10) +
        '</div>' + asg_view(7, w=TW, h=TH), align='start')),
        'Notes p. 18. Best-first always expands the bud node with the smallest bound.', '18'))
    out.append(slide(S3, 'Expanding node B: a new incumbent', stage(grid('1fr ' + str(TW) + 'px',
        '<div>' + L('The best bud node is now B (9).', 30) +
        '<div class="f" style="margin-top:14px">' + node_rows([8, 9, 10], {8: 'pruned 13 ≥ 13', 9: 'incumbent 12', 10: 'pruned 13 ≥ 12'}) + '</div>' +
        nstep(1, L('BC gives B, C, D, A: every radio once, cost 12 &lt; 13. New incumbent.', 28), mt=14) +
        nstep(2, L('DA (12) and DC (12) are now no better than 12: pruned. Only DB (10) is left.', 28), mt=10) +
        '</div>' + asg_view(10, w=TW, h=TH), align='start')),
        'Notes p. 19. A node whose bound ties the incumbent cannot hold a cheaper assignment, so it is pruned.', '19'))
    out.append(slide(S3, 'Expanding node DB: the optimum', stage(grid('1fr ' + str(TW) + 'px',
        '<div>' + L('Only channel 4 is left open in each child, so each child is a complete assignment.', 30) +
        '<div class="f" style="margin-top:14px">' + node_rows([11, 12], {11: 'incumbent 11', 12: 'pruned 13 ≥ 11'}) + '</div>' +
        nstep(1, M('D,B,A,C:\\ 2+3+4+2=11<12', 36), 'the new incumbent', mt=16) +
        nstep(2, L('No bud node is left. Optimum: channel 1 D, channel 2 B, channel 3 A, channel 4 C; cost 11.', 28), mt=10) +
        '</div>' + asg_view(12, w=TW, h=TH), align='start')),
        'Notes p. 20. DBAC is a new incumbent; it replaces BCDA = 12.', '20'))
    rows = []
    res = {0: 'branched', 1: 'pruned 14 ≥ 13', 2: 'branched', 3: 'incumbent 13', 4: 'branched', 5: 'pruned 12 ≥ 12', 6: 'branched',
           7: 'pruned 12 ≥ 12', 8: 'pruned 13 ≥ 13', 9: 'incumbent 12', 10: 'pruned 13 ≥ 12', 11: 'incumbent 11', 12: 'pruned 13 ≥ 11'}
    for n in D.ASGT:
        rows.append([str(n[0]), n[2] or 'root', ', '.join(n[3]), M(sumtex(n[3]), 26), res[n[0]]])
    out.append(slide(S3, 'The search as a table, and a check', stage(grid('1.25fr 1fr',
        tbl(['#', 'Fixed', 'Relaxed choice', 'Bound', 'Result'], rows, 24, 'All 13 nodes of the assignment search') +
        '<div>' + nstep(1, L('The search created 13 nodes and found the optimum after expanding only 4 of them.', 30), f=False, mt=0) +
        nstep(2, L('Check: list all 24 assignments, grouped by the radio on channel 1. The group minima are A 16, B 12, C 13, D 11: the least cost 11 is only for D, B, A, C.', 28), mt=14) +
        nstep(3, L('The next best cost is 12 (B, C, D, A). So the first incumbent 13 was not optimal.', 30), mt=14) +
        ann('Common error: stopping at the first complete assignment. It is only an incumbent until every bud node is closed.', 'margin-top:18px', True) +
        '</div>', align='start')), 'Notes pp. 17–20. Nodes are numbered in the order they are created. The Result column compares each bound with the incumbent at the moment the node is tested; the final tree compares each closed node with the final incumbent.', '17–20'))
    out.append(slide(S3, 'Summary', stage(grid('1fr 1fr',
        card('Branching', L('Level t fixes the radio on channel t.', 34)) +
        card('Bound', L('Each open channel takes its cheapest free radio; radios may repeat.', 34), 'red') +
        card('Fathoming', L('A relaxed choice that uses each radio once is a complete assignment: the best of its node.', 32), 'gold') +
        card('Result', L('13 nodes created, 4 expanded; listing would check 24 assignments. Optimum D, B, A, C with cost 11.', 32)), gap=32)), 'Summary of Section 3.', '16–20', 'dark'))
    return out

def sec4():
    out = [opener(4, S4, p='21–22')]
    out.append(slide(S4, 'Keys to a fast search', stage(grid('1fr 1fr',
        tbox('Strong bounds', '<p>A bound close to the true best value of a node prunes more nodes. It may cost more to compute.</p>', sm=True) +
        tbox('Early infeasibility tests', '<p>A cheap test, as in Section 2, removes a node before its subtree is built.</p>', sm=True) +
        tbox('Variable order', '<p>Branching first on variables in tight constraints often prunes children early.</p>', sm=True) +
        tbox('A good first incumbent', '<p>A <b>heuristic</b>, a fast rule with no proof of optimality, gives an incumbent at the start, so the bound test works from the first node.</p>', True, sm=True),
        gap=28, align='start') + grid('1fr 480px', ann('Integer solvers combine all four.', 'margin-top:26px', True) +
        illus('search', 'A tree of plans spreads down from one node above a landscape of towers, a factory and a port; faded branches are cut off and a red path leads to a flagged leaf', 480), align='start'),
        'justify-content:flex-start'), 'Notes p. 21. A heuristic is a fast rule that finds a good plan without a proof of optimality.', '21'))
    out.append(slide(S4, 'Stopping early: the optimality gap', stage(grid('1fr 1fr',
        '<div>' + L('Sometimes a good plan now is worth more than a proved optimum later. For a minimization:', 32) +
        nstep(1, M('z_{\\text{inc}}\\ge z^{*}\\ge b_{\\text{best}}', 40), 'the incumbent is a plan; the best open bound is no greater than any feasible plan left', mt=16) +
        nstep(2, M('\\text{gap}=\\frac{z_{\\text{inc}}-b_{\\text{best}}}{z_{\\text{inc}}}', 42), mt=12) +
        nstep(3, M('\\frac{z_{\\text{inc}}-z^{*}}{z_{\\text{inc}}}\\le\\text{gap}', 40), 'since z* ≥ b_best', mt=12) +
        nstep(4, L('Stop when the gap is at most β %. The optimum can then improve on the incumbent by at most β % of the incumbent value. This holds for a positive incumbent.', 28), mt=12) + '</div>' +
        '<div>' + tbox('Beam search', '<p>Keep only a fixed number of the most promising bud nodes. Saves memory; may lose the optimum, and then the gap is no longer a guarantee.</p>', sm=True) +
        tbox('Depth-first', '<p>Often finds a feasible plan early. An early stop gives a usable plan only if an incumbent exists.</p>', f=True, style='margin-top:18px', sm=True) +
        tbox('Use', '<p>Very large integer programs, and problems with little memory or time.</p>', True, True, 'margin-top:18px', sm=True) + '</div>', align='start')),
        'Notes p. 22. The gap is often written relative to the incumbent, as here; solvers report it in percent.', '22'))
    out.append(slide(S4, 'Summary', stage(grid('1fr 1fr',
        card('Speed', L('Strong bounds, early tests, a good variable order and a heuristic incumbent.', 32)) +
        card('Heuristic', L('A heuristic plan is quick and often good; it is a starting incumbent, not an answer.', 32), 'red') +
        card('Gap', M('\\frac{z_{\\text{inc}}-b_{\\text{best}}}{z_{\\text{inc}}}', 46), 'gold') +
        card('Early stop', L('Minimization, incumbent above 0: stop at gap ≤ β %. The optimum improves on the incumbent by at most β % of its value.', 28)), gap=32)), 'Summary of Section 4.', '21–22', 'dark'))
    return out
