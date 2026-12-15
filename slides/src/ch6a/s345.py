"""Ch. 6a slides: Section 3 (minimum spanning trees), Section 4 (maximum flow), Section 5 (minimum cuts), chapter summary."""
from kit import *
import figs
from figs import R8, T8, F7, F9, PR8, PT8, FF7, FF9, CUT16, CUT18, CUT22, CUT14, CUT9
from algo import ename, kruskal, reach, cut_value, residual
from s12 import two, li, tbl, L

S3, S4, S5 = 'Minimum Spanning Trees', 'Maximum Flow and Ford–Fulkerson', 'Minimum Cuts'
E = lambda e: m(f'\\{{{e[0]},{e[1]}\\}}')          # an edge as TeX
A = lambda u, v: m(f'({u},{v})')                    # an arc as TeX

# ------------------------------------------------------------------ section 3
def pstep(G, steps, k, title, extra, aside, p, fw=800):
    S = steps[k]; prev = steps[k - 1]['tree']
    cand = ', '.join(f'{E(e)}: {e[2]}' for e in S['cand'])   # edge and its weight, as {A,C}: 2
    ties = S['ties']
    pick = S['add']; tot = sum(e[2] for e in S['edges'])
    body = (L('Tree: ' + m('\\{' + ','.join(prev) + '\\}') + '. Edges with one end in the tree:', 30, False) +
            L(cand, 30, style='margin-top:8px') +
            nstep(1, L(('Cheapest: weight ' + str(pick[2]) + '. ' + ('Tie between ' + ' and '.join(E(e) for e in ties) + '; take ' + E(pick) + '.' if len(ties) > 1 else 'Add ' + E(pick) + '.')), 30, False), mt=16) +
            nstep(2, M(f'\\text{{total}}={tot}', 40), mt=12) + extra)
    return slide(S3, title, stage(two(body, figs.primfig(G, steps, k), fw)), aside, p)

def sec3():
    out = [opener(3, 'Minimum Spanning Trees', p='28–38')]
    out.append(slide(S3, 'The minimum spanning tree problem', stage(two(
        tbox('Minimum spanning tree', '<p>In a connected graph with edges, a spanning tree of least total weight.</p>', sm=True) +
        nstep(1, L('With positive weights a cycle wastes money: drop its heaviest link and all nodes stay joined.', 30, False), mt=18) +
        nstep(2, L('So the best design has no cycle. It is a spanning tree with ' + m('n-1=7') + ' links.', 30, False)) +
        nstep(3, L('It is not a shortest-route problem: no origin or destination is chosen.', 30, False)) +
        ann('Uses: cabling, backbone and power-grid design, and grouping similar data points (clustering). Here each weight is the cost of building that link.', 'margin-top:14px', True),
        figs.plain(R8, aria='The running graph with link costs'), 800)), 'Notes p. 28.', '28'))
    out.append(slide(S3, 'The greedy algorithm (Prim)', stage(two(
        L('The graph has edges and is connected.', 34, False) + nstep(1, L('<b>Start.</b> Take any one node as the tree.', 36, False), mt=14) +
        nstep(2, L('<b>Select.</b> Among the edges with one end in the tree and one end outside, take the cheapest.', 36, False)) +
        nstep(3, L('<b>Grow.</b> Add that edge and its outside node to the tree.', 36, False)) +
        nstep(4, L('<b>Repeat</b> until all ' + m('n') + ' nodes are in the tree.', 36, False)) +
        ann('An edge with both ends in the tree is never taken, so no cycle can form. Each step takes the cheapest edge available and never undoes it.', 'margin-top:26px', True),
        illus('cabling', 'Sites joined by cables that form a tree; unbuilt links dashed, the next cable in red', 560), 560)), 'Notes p. 29.', '29'))
    S = PR8
    out.append(pstep(R8, S, 1, 'Step 1: start at E', '', 'Notes p. 30. Ringed: the node added at this step. Dashed: nodes not yet in the tree.', '30'))
    out.append(pstep(R8, S, 2, 'Step 2: a tie at weight 2', ann('Either choice gives a tree of the same total weight.', 'margin-top:12px', True), 'Notes p. 31.', '31'))
    out.append(pstep(R8, S, 3, 'Step 3: B joins', ann(E('AC') + ' became a candidate when C joined.', 'margin-top:12px', True), 'Notes p. 32. The notes do not mention the second tie, with {A,C}.', '32'))
    out.append(pstep(R8, S, 4, 'Step 4: A joins', ann(E('AB') + ' now has both ends in the tree. It would close a cycle.', 'margin-top:12px', True), 'Notes p. 33.', '33'))
    out.append(pstep(R8, S, 5, 'Step 5: G joins', '', 'Notes p. 34.', '34'))
    out.append(pstep(R8, S, 6, 'Step 6: F joins', '', 'Notes p. 35.', '35'))
    out.append(pstep(R8, S, 7, 'Step 7: H joins', ann('All 8 nodes are in the tree, with 7 edges. Stop.', 'margin-top:12px', True), 'Notes p. 36.', '36'))
    rows = [[str(k), E(S[k]['add']), str(S[k]['add'][2]), str(sum(e[2] for e in S[k]['edges']))] for k in range(1, 8)]
    out.append(slide(S3, 'The tree and its weight', stage(two(
        tbl(['Step', 'Edge added', 'Weight', 'Total'], rows, 30) +
        M('4+2+2+2+3+2+3=18', 44, 'f'),
        figs.primfig(R8, S, 7, final=True, aria='The minimum spanning tree of the running graph, seven thick edges of total weight 18'), 800)),
        'Notes p. 36. Checked by NetworkX: weight 18.', '36'))
    out.append(slide(S3, 'The cut property', stage(
        L('Split the nodes into two groups. Let ' + m('e') + ' be a cheapest edge between the groups. Claim: some minimum tree contains ' + m('e') + '.', 32, False) +
        nstep(1, L('Take a minimum tree ' + m('T') + '. If it contains ' + m('e') + ', done. If not, adding ' + m('e') + ' closes a cycle.', 30, False), mt=14) +
        nstep(2, L('The cycle crosses the split at ' + m('e') + ', so it crosses back at another edge ' + m('f') + '.', 30, False), 'a cycle that leaves a group must return to it') +
        nstep(3, L('Remove ' + m('f') + ': ' + m('T+e-f') + ' joins all nodes and has ' + m('n-1') + ' edges, so it is a tree.', 30, False)) +
        nstep(4, M('w(T+e-f)=w(T)+w_e-w_f\\ \\le\\ w(T)', 42), m('w_e\\le w_f') + ' because ' + m('e') + ' is a cheapest crossing edge') +
        ann('For Prim, let the split be the current tree ' + m('S') + ' and the rest, and let ' + m('T') + ' contain ' + m('S') + '. No edge of ' + m('S') + ' crosses the split, so ' + m('f\\notin S') + ' and ' + m('T+e-f') + ' still contains ' + m('S') + '. By induction the final tree is minimum.', 'margin-top:12px', True),
        'justify-content:flex-start'), 'Notes p. 29 states optimality without proof; this is the cut (exchange) argument.', '29'))
    out.append(slide(S3, 'The cut property on the running graph ', stage(two(
        L('Split: ' + m('\\{A,B,C,D\\}') + ' and ' + m('\\{E,F,G,H\\}') + '.', 32, False) +
        nstep(1, M('\\{D,G\\}\\,3,\\ \\{D,E\\}\\,4,\\ \\{C,E\\}\\,5,\\ \\{D,F\\}\\,6,\\ \\{B,F\\}\\,13', 34), 'the five crossing edges', mt=16) +
        nstep(2, L('The cheapest is ' + E('DG') + ', weight 3. It is in the tree.', 30, False), mt=16) +
        nstep(3, L('The tree also uses ' + E('DE') + ', weight 4, across the same split. A tree may cross a split more than once.', 30, False), mt=16),
        figs.cut_prop(), 800)), 'Notes p. 29, illustrated. A tree may use more than one crossing edge; the property only says the cheapest one is safe.', '29'))
    out.append(slide(S3, 'Ties and uniqueness', stage(
        L('Two ties occurred: ' + E('BD') + ', ' + E('CD') + ' at step 2, and ' + E('AC') + ', ' + E('BD') + ' at step 3.', 32, False) +
        nstep(1, L('A tie means the run could pick either edge next. Both edges may still end in the tree, as here.', 30, False), mt=16) +
        nstep(2, L('A minimum tree is unique when every edge outside it is heavier than every tree edge on the cycle it closes. Then no minimum tree holds that edge: swapping it for a lighter cycle edge would lower the weight.', 28, False)) +
        nstep(3, M('\\{A,B\\}\\,3:\\ \\text{cycle } A,C,D,B,A \\text{ with tree edges } 2,2,2<3', 36), 'the most expensive tree edge on the cycle is lighter') +
        nstep(4, M('AD\\,5>2,\\ BF\\,13>3,\\ CE\\,5>4,\\ DF\\,6>3,\\ EG\\,6>4,\\ GH\\,6>3', 34), 'each other outside edge against the largest tree edge on its cycle') +
        nstep(5, L('This graph has exactly one minimum spanning tree, weight 18, although ties occurred.', 30, False)) +
        ann('Common error: concluding that a tie always gives several minimum trees.', 'margin-top:12px', True),
        'justify-content:flex-start'), 'Notes pp. 31 and 36 say ties allow multiple trees; here they do not. Checked by brute force over all 7-edge subsets: one tree of weight 18.', '31, 36'))
    K = kruskal(list(R8['nodes']), R8['edges'])
    rows = [[E(e), str(e[2]), 'kept' if kk else ('skipped: cycle' if kk is False else 'not needed')] for e, kk in K]
    out.append(slide(S3, 'A check by Kruskal’s algorithm', stage(two(
        nstep(1, L('Sort the edges by weight.', 32, False), f=False, mt=0) +
        nstep(2, L('Take the next edge. Keep it unless it closes a cycle with the kept edges.', 32, False)) +
        nstep(3, L('Stop at ' + m('n-1=7') + ' kept edges.', 32, False)) +
        ann('Kruskal keeps the same seven edges, total 18.', 'margin-top:18px', True),
        tbl(['Edge', 'Weight', 'Decision'], rows, 23, extra='line-height:1.3'), 640)), 'Extra method, added as a check. Ties in weight are taken by edge name.', '29'))
    out.append(slide(S3, 'Spanning tree or shortest routes', stage(
        figs.two_trees() +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:30px;margin-top:10px">' +
        M('\\text{shortest-path tree: } 3+2+2+5+3+2+3=20', 34) + M('\\text{minimum tree: } 4+2+2+2+3+2+3=18', 34) + '</div>' +
        ann('A shortest-path tree holds a shortest route from one origin to every node. In the minimum tree the route A, C, D, E has length 2 + 2 + 4 = 8; the shortest route to E is 7.', 'margin-top:12px', True),
        'justify-content:flex-start'), 'Notes p. 28: the spanning tree does not give shortest routes.', '28'))
    out.append(slide(S3, 'Second example: eight sites', stage(two(
        tbox('Given', '<p>Eight sites and twelve possible links with their costs.</p>', sm=True) +
        tbox('Find', '<p>A cheapest set of links that reaches all eight sites, and its cost.</p>', f=True, style='margin-top:16px', sm=True) +
        tbox('Method', '<p>Prim from ' + m('A') + '. Stop at ' + m('8-1=7') + ' edges.</p>', f=True, style='margin-top:16px', sm=True),
        figs.plain(T8, aria='Second spanning-tree example: eight nodes and twelve edges with costs'), 800)), 'Notes p. 37.', '37'))
    P = PT8
    rows = []
    for k in range(1, 8):
        Sk = P[k]
        rows.append([str(k), m('\\{' + ','.join(P[k - 1]['tree']) + '\\}'), ', '.join(f'{e[0]}{e[1]}: {e[2]}' for e in Sk['cand']), E(Sk['add']), str(sum(e[2] for e in Sk['edges']))])
    out.append(slide(S3, 'Second example: the run', stage(
        tbl(['Step', 'Tree', 'Edges leaving the tree', 'Added', 'Total'], rows, 26) +
        ann('Each step adds the cheapest edge leaving the tree. No ties occur.', 'margin-top:16px', True),
        'justify-content:flex-start'), 'Notes p. 38. The notes add {F,G} and {G,H} in one step; here they are steps 6 and 7.', '38'))
    out.append(slide(S3, 'Second example: the tree', stage(two(
        nstep(1, M('\\{A,B\\},\\{B,C\\},\\{C,E\\},\\{D,E\\},\\{E,F\\},\\{F,G\\},\\{G,H\\}', 32), 'seven edges, all eight nodes', f=False, mt=0) +
        nstep(2, M('4+3+5+2+4+3+2=23', 44)) +
        nstep(3, L('Check by Kruskal: it keeps ' + E('DE') + ', ' + E('GH') + ', ' + E('BC') + ', ' + E('FG') + ', ' + E('AB') + ', ' + E('EF') + ', ' + E('CE') + ': the same tree.', 30, False)) +
        ann('Common error: adding {A, C} because it touches A. Once A, B and C are in the tree, it would close a cycle.', 'margin-top:14px', True),
        figs.primfig(T8, P, 7, final=True, aria='Second example: the minimum spanning tree, seven thick edges of total cost 23'), 800)),
        'Notes p. 38. Checked by NetworkX: 23.', '38'))
    pan = panel('EXTRA EXAMPLE', 'In the second example the cost of {D, F} falls from 8 to 3.',
                [('a', 'Which cycle does {D, F} close with the tree?', True), ('b', 'Find the new minimum cost.', True)])
    sol = solv('SOLUTION', [
        nstep(1, L('In the tree, ' + m('D') + ' and ' + m('F') + ' are joined by ' + E('DE') + ' and ' + E('EF') + '. Cycle: ' + m('D,E,F,D') + '.', 30, False), f=False, mt=0),
        nstep(2, L('The heaviest edge on that cycle is ' + E('EF') + ' with 4, more than 3.', 30, False), mt=18),
        nstep(3, M('23-4+3=22', 44), 'swap {E,F} for {D,F}', mt=18),
        nstep(4, L('Check: Prim from ' + m('A') + ' adds AB, BC, CE, DE, DF, FG, GH: ' + m('4+3+5+2+3+3+2=22') + '.', 30, False), mt=14)])
    out.append(example(S3, 'A cheaper link', 'Extra example', pan, sol, 'Extra example, added. Checked by NetworkX: 22.'))
    out.append(slide(S3, 'Summary', stage('<div style="display:grid;grid-template-columns:1fr 1fr;gap:28px">' +
        card('Goal', L('Join all nodes at the least total weight: a tree of ' + m('n-1') + ' edges.', 34, False)) +
        card('Greedy', L('Add the cheapest edge leaving the tree, until all nodes are in.', 34, False), 'red') +
        card('Cut property', M('w(T+e-f)\\le w(T)', 44), 'gold') +
        card('Not shortest routes', L('Running graph: tree weight 18; shortest-path tree 20.', 34, False)) + '</div>'),
        'Summary of Section 3.', '28–38', 'dark'))
    return out

# ------------------------------------------------------------------ section 4
def arcs_of(G, f):
    return {(u, v): (f[i], c) for i, (u, v, c) in enumerate(G['arcs'])}

def ffstep(G, steps, k, title, extra, aside, p):
    S = steps[k]; path = S['path']; hops = list(zip(path, path[1:]))
    res = ', '.join(f'r_{{{a}{b}}}={r}' for (a, b), r in zip(hops, S['res']))
    val = sum(steps[j]['delta'] for j in range(1, k + 1))
    body = (L('Path ' + str(k) + ': ' + m('\\to '.join(path)) + '.', 32, False) +
            nstep(1, M(res, 34), 'residual capacities before the push', mt=14) +
            nstep(2, M(f'\\delta=\\min({",".join(str(r) for r in S["res"])})={S["delta"]}', 40), 'the bottleneck', mt=14) +
            nstep(3, M(f'v={val - S["delta"]}+{S["delta"]}={val}', 40), 'the value of the flow', mt=14) +
            nstep(4, M(',\\ \\ '.join(f'r_{{{a}{b}}}={r}-{S["delta"]}={r - S["delta"]}' for (a, b), r in list(zip(hops, S['res']))[:2]), 28) + (M(',\\ \\ '.join(f'r_{{{a}{b}}}={r}-{S["delta"]}={r - S["delta"]}' for (a, b), r in list(zip(hops, S['res']))[2:]), 28) if len(hops) > 2 else ''), 'after the push; each reverse residual grows by ' + str(S['delta']), mt=14) + extra)
    return slide(S4, title, stage(two(body, figs.flowfig(G, steps, k), 800)), aside, p)

def sec4():
    out = [opener(4, 'Maximum Flow and Ford–Fulkerson', p='39–51')]
    out.append(slide(S4, 'The maximum-flow problem', stage(two(
        tbox('Maximum flow', '<p>Send as much flow as possible from the source ' + m('s') + ' to the sink ' + m('t') + '.</p>', sm=True) +
        nstep(1, M('0\\le f_{ij}\\le u_{ij}\\ \\ \\text{on every arc}', 38), 'capacity', mt=16) +
        nstep(2, M('\\textstyle\\sum_i f_{ij}=\\sum_k f_{jk}\\ \\ \\text{at every } j\\ne s,t', 38), 'conservation') +
        nstep(3, M('v=\\textstyle\\sum_j f_{sj}-\\sum_i f_{is}', 38), 'the value: net flow out of the source') +
        ann('Several routes share the work. A saturated arc, with ' + m('f=u') + ', can carry no more forward flow.', 'margin-top:14px', True),
        figs.flow_net(), 800)), 'Notes p. 39.', '39'))
    out.append(slide(S4, 'The running network', stage(two(
        L('Source ' + m('A') + ', sink ' + m('G') + ', capacities in Gb/s. How much traffic can go from ' + m('A') + ' to ' + m('G') + '?', 32, False) +
        nstep(1, L('Arc ' + A('A', 'B') + ' carries up to 5 from ' + m('A') + ' to ' + m('B') + ', and nothing from ' + m('B') + ' to ' + m('A') + '.', 30, False), mt=16) +
        nstep(2, L('The links ' + m('B') + '–' + m('E') + ', ' + m('E') + '–' + m('F') + ', ' + m('F') + '–' + m('G') + ' have an arc each way, with their own capacities.', 30, False)) +
        nstep(3, M('v\\le u_{AB}+u_{AC}+u_{AD}=5+4+8=17', 40), 'all flow leaves A on these three arcs, and no arc enters A'),
        figs.flow_net(), 800)), 'Notes p. 40. The arc between C and D runs from D to C with capacity 3.', '40'))
    out.append(slide(S4, 'Residual capacities', stage(two(
        tbox('Residual capacity', '<p>How much more can move from one node to another, given the current flow.</p>', sm=True) +
        L('An arc ' + A('i', 'j') + ' with flow ' + m('f_{ij}') + ' gives two residual capacities:', 32, style='margin-top:12px') +
        nstep(1, M('r_{ij}=u_{ij}-f_{ij}', 44), 'room left forward', mt=10) +
        nstep(2, M('r_{ji}=f_{ij}', 44), 'flow that can be sent back, that is, cancelled', mt=10) +
        nstep(3, M('A\\to D:\\ f=7,\\ u=8\\ \\Rightarrow\\ r_{AD}=1,\\ r_{DA}=7', 38), mt=10) +
        nstep(4, M('r_{ij}=u_{ij}-f_{ij}+f_{ji}', 40), 'arcs both ways add; a missing arc has u = f = 0', mt=10),
        tbox('Residual graph', '<p>All positive residual capacities together. Solid: some forward room, possibly with flow to cancel. Dashed: only flow that could be sent back.</p>', True, sm=True), 560)),
        'Notes p. 41. Where arcs run both ways between two nodes, their residuals add.', '41'))
    out.append(slide(S4, 'The Ford–Fulkerson method', stage(two(
        nstep(1, L('<b>Start</b> with ' + m('f=0') + ' on every arc.', 36, False), f=False, mt=0) +
        nstep(2, L('<b>Find</b> an augmenting path: a path from ' + m('s') + ' to ' + m('t') + ' in the residual graph, every residual positive.', 36, False)) +
        nstep(3, L('<b>Push</b> its bottleneck ' + m('\\delta=\\min r_{ij}') + ' along it. A backward step cancels flow.', 36, False)) +
        nstep(4, L('<b>Update</b> each step ' + m('i\\to j') + ' of the path: ' + m('r_{ij}\\leftarrow r_{ij}-\\delta') + ', ' + m('r_{ji}\\leftarrow r_{ji}+\\delta') + '. <b>Stop</b> when no augmenting path is left.', 36, False)) +
        ann('Any augmenting path with no repeated node may be taken. Capacities are integers here. Each arc label reads f/u (flow/capacity).', 'margin-top:26px', True),
        illus('flow', 'Pipes from a data center to a city, some full; one red path carries extra flow', 560), 560)), 'Notes p. 41.', '41'))
    S = FF7
    out.append(ffstep(F7, S, 1, 'Path 1', ann('Arc ' + A('D', 'E') + ' is now full: 4 of 4. Thick arcs are saturated.', 'margin-top:14px', True), 'Notes p. 42. Each arc reads f/u; the path of this step is in the iterate color.', '42'))
    out.append(ffstep(F7, S, 2, 'Path 2', ann('Arc ' + A('B', 'E') + ' is now full: 3 of 3.', 'margin-top:14px', True), 'Notes p. 43.', '43'))
    out.append(ffstep(F7, S, 3, 'Path 3', ann('Arc ' + A('A', 'C') + ' is now full: 4 of 4.', 'margin-top:14px', True), 'Notes p. 44.', '44'))
    out.append(ffstep(F7, S, 4, 'Path 4', ann(m('r_{FG}=6-4=2') + ': path 3 already uses 4 of ' + A('F', 'G') + '.', 'margin-top:14px', True), 'Notes p. 45.', '45'))
    out.append(ffstep(F7, S, 5, 'Path 5', ann('This path goes ' + m('D\\to F\\to E\\to G') + ': ' + A('F', 'E') + ' carries the last unit to ' + m('E') + '.', 'margin-top:14px', True), 'Notes p. 46.', '46'))
    rows = [[str(k), m('\\to '.join(S[k]['path'])), ', '.join(str(r) for r in S[k]['res']), str(S[k]['delta']), str(sum(S[j]['delta'] for j in range(1, k + 1)))] for k in range(1, 6)]
    out.append(slide(S4, 'The five augmenting paths', stage(
        tbl(['Path', 'Nodes', 'Residuals on the path', m('\\delta'), m('v')], rows, 32) +
        M('v=4+3+4+2+1=14', 46, 'f') +
        ann('Common error: adding the capacities along a path. A path carries only its smallest residual.', 'margin-top:12px', True),
        'justify-content:flex-start'), 'Notes pp. 42–46.', '42–46'))
    f = S[-1]['f']; X = reach(F7['arcs'], f, 'A')
    out.append(slide(S4, 'The final residual graph', stage(two(
        L('After path 5, search the residual graph from ' + m('A') + ':', 32, False) +
        nstep(1, L('From ' + m('A') + ': ' + m('B') + ' and ' + m('D') + ' ' + m('(r_{AB}=2,\\ r_{AD}=1)') + '. From ' + m('D') + ': ' + m('C') + ' and ' + m('F') + ' ' + m('(r_{DC}=3,\\ r_{DF}=3)') + '. Reachable: ' + m('A,B,C,D,F') + ' (shaded).', 28, False), mt=14) +
        nstep(2, M('r_{BE}=0,\\ r_{DE}=0,\\ r_{FE}=0,\\ r_{FG}=0', 38), 'every arc from the shaded set to E or G is full', mt=14) +
        nstep(3, L('Neither ' + m('E') + ' nor ' + m('G') + ' can be reached, so no augmenting path is left. Stop.', 30, False), mt=14) +
        ann('Each number is the residual ' + m('r_{ij}=u_{ij}-f_{ij}+f_{ji}') + '. Dashed: only flow that could be sent back.', 'margin-top:14px', True),
        figs.resfig(F7, f, aria='The final residual graph of the running network; A, B, C, D and F are reachable from A', reach_=X), 800)),
        'Notes p. 47 (right). Between two nodes joined both ways, the residuals add.', '47'))
    rows = [[A(u, v), f'{f[i]}/{c}', 'full' if f[i] == c else ('used' if f[i] else 'empty')] for i, (u, v, c) in enumerate(F7['arcs']) if f[i] or (u, v) in (('B', 'D'), ('D', 'C'))]
    out.append(slide(S4, 'The maximum flow', stage(two(
        nstep(1, M('B:\\ 3=3', 36) , 'inflow = outflow at each inner node', f=False, mt=0) +
        nstep(2, M('C:\\ 4=4,\\quad D:\\ 7=4+3', 36), mt=10) +
        nstep(3, M('E:\\ 3+4+1=8,\\quad F:\\ 4+3=6+1', 36), mt=10) +
        nstep(4, M('v=\\underbrace{3+4+7}_{\\text{out of }A}=\\underbrace{8+6}_{\\text{into }G}=14', 38), mt=10) +
        ann('The source capacity 17 is not reached. The limit lies elsewhere (Section 5).', 'margin-top:10px', True),
        figs.flowfig(F7, S, 5, path=False, aria='The maximum flow of value 14; each arc reads f/u'), 800)),
        'Notes p. 48. Empty arcs: (B,D), (E,B), (D,C), (E,F), (G,F).', '48'))
    out.append(slide(S4, 'Backward residuals (1/2)', stage(
        L('Four nodes; every link carries one unit in either direction. The numbers are residuals at each end.', 32, False) +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:30px;margin-top:10px">' +
        '<div>' + figs.u4(0) + ann('Start: 1 each way on every link.', 'margin-top:4px') + '</div>' +
        '<div class="f">' + figs.u4(1) + ann('Path 1: ' + m('A\\to C\\to D\\to B') + ', ' + m('\\delta=1') + '. Now ' + m('r_{CD}=1-1=0') + ' and ' + m('r_{DC}=1+1=2') + '.', 'margin-top:4px') + '</div></div>',
        'justify-content:flex-start'), 'Notes p. 49, panels (a) and (b).', '49'))
    out.append(slide(S4, 'Backward residuals (2/2)', stage(
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:30px">' +
        '<div>' + figs.u4(2) + ann('Path 2: ' + m('A\\to D\\to C\\to B') + ' uses ' + m('r_{DC}=2') + '. It cancels the unit sent from C to D.', 'margin-top:4px') + '</div>' +
        '<div class="f">' + figs.u4(3) + ann('Final flow, value 2. The middle link carries 1 − 1 = 0.', 'margin-top:4px') + '</div></div>' +
        ann('Path 2 has ' + m('\\delta=\\min(1,2,1)=1') + ', and ' + m('r_{DC}=2-1=1') + '. The two crossings of the middle link cancel, so the flow of 2 uses only the four outer links. A backward residual is how a later path undoes earlier flow.', 'margin-top:14px', True),
        'justify-content:flex-start'), 'Notes p. 49, panels (c) and (d).', '49'))
    out.append(slide(S4, 'The method stops', stage(
        L('With integer capacities, Ford–Fulkerson ends after finitely many paths:', 34, False) +
        nstep(1, L('All residuals start as integers. A push of an integer ' + m('\\delta') + ' keeps them integers.', 32, False), mt=16) +
        nstep(2, M('\\delta\\ge 1\\ \\text{at every push}', 42), 'a positive integer is at least 1') +
        nstep(3, M('v\\le\\textstyle\\sum_j u_{sj}=5+4+8=17', 42), 'the capacity out of the source bounds every flow') +
        nstep(4, L('Each push raises ' + m('v') + ' by ' + m('\\delta\\ge1') + ', so at most 17 pushes can happen here. The run used 5.', 32, False)) +
        ann('Section 5 shows that the flow is then maximum. With irrational capacities a bad path order may never stop.', 'margin-top:14px', True),
        'justify-content:flex-start'), 'Notes p. 41 says the final flow is optimal; this slide gives the stopping argument. Choosing shortest augmenting paths (Edmonds–Karp) also bounds the number of paths.', '41'))
    out.append(slide(S4, 'Second example: maximum flow from A to T', stage(two(
        tbox('Given', '<p>A diamond of nine nodes, twelve arcs with capacities.</p>', sm=True) +
        tbox('Find', '<p>A maximum flow from ' + m('A') + ' to ' + m('T') + '.</p>', f=True, style='margin-top:16px', sm=True) +
        tbox('Method', '<p>Ford–Fulkerson, taking the paths from the top of the drawing down.</p>', f=True, style='margin-top:16px', sm=True) +
        M('v\\le u_{AB}+u_{AC}=6+7=13', 38, 'f'),
        figs.plain(F9, dirs=True, aria='Second flow example: nine nodes in a diamond, twelve arcs with capacities'), 800)), 'Notes p. 50.', '50'))
    S9 = FF9
    rows = [[str(k), m('\\to '.join(S9[k]['path'])), ', '.join(str(r) for r in S9[k]['res']), str(S9[k]['delta']), str(sum(S9[j]['delta'] for j in range(1, k + 1)))] for k in range(1, 6)]
    out.append(slide(S4, 'Second example: the paths', stage(
        tbl(['Path', 'Nodes', 'Residuals on the path', m('\\delta'), m('v')], rows, 32) +
        nstep(1, L('Path 2: ' + m('r_{GT}=4-3=1') + ', because path 1 already sent 3 on ' + A('G', 'T') + '.', 30, False), mt=18) +
        nstep(2, L('Path 3: ' + m('r_{AB}=6-3-1=2') + ', ' + m('r_{BE}=5-1=4') + '. Path 4: ' + m('r_{EH}=4-2=2') + ', ' + m('r_{HT}=5-2=3') + '.', 30, False)) +
        nstep(3, L('Path 5: ' + m('r_{HT}=5-4=1') + '. After it, both arcs into ' + m('T') + ' are full.', 30, False)),
        'justify-content:flex-start'), 'Notes p. 51.', '51'))
    f9 = S9[-1]['f']
    out.append(slide(S4, 'Second example: the maximum flow', stage(two(
        nstep(1, M('v=3+1+2+2+1=9', 42), f=False, mt=0) +
        nstep(2, M('v=\\underbrace{6+3}_{\\text{out of }A}=\\underbrace{4+5}_{\\text{into }T}=9', 38)) +
        nstep(3, M('B:\\ 6=3+3,\\ \\ C:\\ 3=2+1,\\ \\ D:\\ 3=3', 34), 'conservation') + nstep(4, M('E:\\ 3+2=1+4,\\ \\ F:\\ 1=1', 34), mt=10) + nstep(5, M('G:\\ 3+1=4,\\ \\ H:\\ 4+1=5', 34), mt=10) +
        ann('Both arcs into T are full, so no more flow can reach T.', 'margin-top:12px', True),
        figs.flowfig(F9, S9, 5, path=False, aria='Second example: maximum flow of value 9; each arc reads f/u'), 800)),
        'Notes pp. 51, 55. Checked by NetworkX: 9.', '51'))
    out.append(slide(S4, 'Summary', stage('<div style="display:grid;grid-template-columns:1fr 1fr;gap:28px">' +
        card('Residual', M('r_{ij}=u_{ij}-f_{ij}+f_{ji}', 42)) +
        card('Augment', L('Push the bottleneck ' + m('\\delta') + ' along a path with positive residuals.', 34, False), 'red') +
        card('Backward step', L('Cancels earlier flow, so a poor early path can be repaired.', 34, False), 'gold') +
        card('Stop', L('No augmenting path left. Integer capacities: finitely many pushes.', 34, False)) + '</div>'),
        'Summary of Section 4.', '39–51', 'dark'))
    return out

# ------------------------------------------------------------------ section 5
def cutslide(X, cut, val, title, arcs_out, arcs_in, aside, p):
    terms = '+'.join(str(c) for _, _, c in arcs_out)
    body = (L('Take ' + m('X=\\{' + ','.join(X) + '\\}') + '. Arcs from ' + m('X') + ' to the rest:', 32, False) +
            nstep(1, M(',\\ '.join(f'({u},{v})\\,{c}' for u, v, c in arcs_out), 36), mt=14) +
            nstep(2, M(f'u(X,\\bar X)={terms}={val}', 42), mt=14) +
            (nstep(3, L('Not counted: ' + ', '.join(A(u, v) for u, v, _ in arcs_in) + (', which point into ' if len(arcs_in) > 1 else ', which points into ') + m('X') + '.', 30, False), mt=14) if arcs_in else ''))
    return slide(S5, title, stage(two(body, figs.flow_net(cut=cut, X=X, aria=f'The running network with the cut X = {{{",".join(X)}}} of capacity {val}'), 800)), aside, p)

def split(G, X):
    out_ = [(u, v, c) for u, v, c in G['arcs'] if u in X and v not in X]
    in_ = [(u, v, c) for u, v, c in G['arcs'] if v in X and u not in X]
    return out_, in_

def sec5():
    out = [opener(5, 'Minimum Cuts', p='52–55')]
    out.append(slide(S5, 'Cuts and their capacity', stage(
        tbox('Cut', '<p>A split of the nodes into a set ' + m('X') + ' that holds the source and the rest ' + m('\\bar X') + ' that holds the sink.</p>') +
        nstep(1, M('u(X,\\bar X)=\\sum_{i\\in X,\\ j\\in\\bar X}u_{ij}', 50), 'the capacity: arcs from X to the rest only', mt=24) +
        nstep(2, L('Every path from ' + m('s') + ' to ' + m('t') + ' starts in ' + m('X') + ' and ends outside it, so it uses an arc that leaves ' + m('X') + '.', 34, False)) +
        nstep(3, L('A minimum cut is a cut of least capacity: the narrowest part of the network.', 34, False)),
        'justify-content:flex-start'), 'Notes p. 52.', '52'))
    for X, cut, title, p in ((['A', 'B'], CUT16, 'A first cut', '53'), (['A', 'B', 'C', 'D'], CUT18, 'A second cut', '53'), (['A', 'B', 'C', 'D', 'E'], CUT22, 'A third cut', '53')):
        o, i = split(F7, X); val = sum(c for *_, c in o)
        out.append(cutslide(X, cut, val, title, o, i, 'Notes p. 53. Shaded: the set X. Common error: counting an arc that points back into X.', p))
    out.append(slide(S5, 'Every flow is at most every cut', stage(
        L('Take any feasible flow of value ' + m('v') + ' and any cut ' + m('(X,\\bar X)') + '.', 34, False) +
        nstep(1, M('v=\\sum_{j\\in X}\\Big(\\sum_k f_{jk}-\\sum_i f_{ij}\\Big)', 42), 'add the balance of every node in X: the source gives v, the others 0', mt=16) +
        nstep(2, M('v=\\sum_{\\text{out of }X}f_{ij}-\\sum_{\\text{into }X}f_{ij}', 42), 'an arc inside X appears once with + and once with −') +
        nstep(3, M('v\\le\\sum_{\\text{out of }X}u_{ij}-0=u(X,\\bar X)', 42), 'f ≤ u on arcs out of X, f ≥ 0 on arcs into X') +
        ann('So the maximum flow is at most the minimum cut. On the running network: v ≤ 16, 18 and 22 from the three cuts.', 'margin-top:14px', True),
        'justify-content:flex-start'), 'Notes p. 52, first half of the theorem, derived.', '52'))
    f = FF7[-1]['f']; X = reach(F7['arcs'], f, 'A'); o, i = split(F7, X)
    fa = {(u, v): f[k] for k, (u, v, c) in enumerate(F7['arcs'])}
    out.append(slide(S5, 'The max-flow min-cut theorem', stage(two(
        L('At the end of Ford–Fulkerson, let ' + m('X') + ' be the nodes reachable from ' + m('A') + ' in the residual graph: ' + m('\\{' + ','.join(X) + '\\}') + '. No augmenting path is left, so ' + m('G\\notin X') + ': ' + m('X') + ' is a cut.', 30, False) +
        nstep(1, L('Arcs out of ' + m('X') + ' have no room: ' + ', '.join(f'{A(u, v)} {fa[(u, v)]}/{c}' for u, v, c in o) + '.', 28, False), 'else their head would be reachable', mt=12) +
        nstep(2, L('Arcs into ' + m('X') + ' carry nothing: ' + ', '.join(f'{A(u, v)} {fa[(u, v)]}/{c}' for u, v, c in i) + '.', 28, False), 'else the backward residual would reach their tail', mt=12) +
        nstep(3, M('v=(3+4+1+6)-0=14=u(X,\\bar X)', 38), 'equality in the bound of the last slide', mt=12) +
        tbox('Theorem', '<p>The maximum flow equals the minimum cut capacity. Steps 1–3 hold in any network once no augmenting path is left.</p>', True, True, 'margin-top:12px', sm=True),
        figs.flowfig(F7, FF7, 5, path=False, cut=CUT14, aria='The maximum flow with the minimum cut X = A, B, C, D, F of capacity 14'), 800)),
        'Notes pp. 52, 54. The flow 14 meets the cut 14, so both are optimal.', '52, 54'))
    out.append(slide(S5, 'Finding a minimum cut', stage(
        nstep(1, L('Run Ford–Fulkerson until no augmenting path is left (integer capacities make it stop).', 36, False), f=False, mt=0) +
        nstep(2, L('In the final residual graph, mark every node reachable from the source. That is ' + m('X') + '.', 36, False)) +
        nstep(3, L('The arcs from ' + m('X') + ' to the rest are all full; their capacities add up to the flow value.', 36, False)) +
        nstep(4, L('Check also that the arcs from the rest back into ' + m('X') + ' carry no flow.', 36, False)) +
        ann('Common error: taking every full arc as the cut. Arc (A, C) is full, but both its ends lie in X, so it is not on the cut.', 'margin-top:22px', True),
        'justify-content:flex-start'), 'Notes p. 54. The notes give the full crossing arcs and their total; step 4 adds the condition on arcs back into X.', '54'))
    f9 = FF9[-1]['f']; X9 = reach(F9['arcs'], f9, 'A')
    out.append(slide(S5, 'Second example: a minimum cut', stage(two(
        nstep(1, L('Arc ' + A('A', 'C') + ' has room 4. From ' + m('C') + ' the residual graph reaches ' + m('E') + ' and ' + m('F') + ', then ' + m('G') + ' and ' + m('H') + '.', 28, False), f=False, mt=0) +
        nstep(2, L('Residuals used: ' + m('r_{AC}=4,\\ r_{CE}=1,\\ r_{CF}=3,\\ r_{EG}=4,\\ r_{FH}=2') + '; backward ' + m('r_{EB}=3,\\ r_{GD}=3') + ' reach ' + m('B') + ' and ' + m('D') + '.', 28, False), mt=12) +
        nstep(3, M('X=\\{A,B,C,D,E,F,G,H\\},\\ \\bar X=\\{T\\}', 34), mt=12) +
        nstep(4, M('u(X,\\bar X)=u_{GT}+u_{HT}=4+5=9=v', 38), 'flow and cut meet: both are optimal', mt=12),
        figs.resfig(F9, f9, aria='Final residual graph of the second example; every node but T is reachable from A', reach_=X9, cut=CUT9), 800)),
        'Notes p. 55. Checked by NetworkX: max flow 9, min cut 9.', '55'))
    pan = panel('EXTRA EXAMPLE', 'In the second example, compare three cuts.',
                [('a', 'X = {A}.', True), ('b', 'X = {A, B, C}.', True), ('c', 'X = {A, B, C, D, E, F}.', True)])
    vals = [cut_value(F9['arcs'], S) for S in (['A'], ['A', 'B', 'C'], list('ABCDEF'))]
    sol = solv('SOLUTION', [
        nstep(1, M(f'(a)\\ \\ 6+7={vals[0]}', 40), 'arcs ' + A('A', 'B') + ', ' + A('A', 'C'), f=False, mt=0),
        nstep(2, M(f'(b)\\ \\ 4+5+3+4={vals[1]}', 40), 'arcs ' + A('B', 'D') + ', ' + A('B', 'E') + ', ' + A('C', 'E') + ', ' + A('C', 'F'), mt=18),
        nstep(3, M(f'(c)\\ \\ 3+5+4+3={vals[2]}', 40), 'arcs ' + A('D', 'G') + ', ' + A('E', 'G') + ', ' + A('E', 'H') + ', ' + A('F', 'H'), mt=18),
        nstep(4, L('All exceed 9. For ' + m('\\bar X=\\{T\\}') + ' the crossing arcs ' + m('(G,T),(H,T)') + ' give 9, the smallest.', 30, False), 'no arc points back into X in any of the three', mt=14)])
    out.append(example(S5, 'Other cuts are larger', 'Extra example', pan, sol, 'Extra example, added. Checked by enumerating all cuts: minimum 9.'))
    pan = panel('EXTRA EXAMPLE', 'In the second example the capacity of (E, H) rises from 4 to 5.',
                [('a', 'Can the maximum flow reach 10?', True), ('b', 'What is the new maximum flow?', True)])
    sol = solv('SOLUTION', [
        nstep(1, L('The cut ' + m('\\bar X=\\{T\\}') + ' does not contain ' + A('E', 'H') + '. Its capacity stays ' + m('4+5=9') + '.', 30, False), f=False, mt=0),
        nstep(2, M('v\\le u(X,\\bar X)=9', 42), 'every flow is at most every cut', mt=18),
        nstep(3, L('The old flow of 9 is still feasible. <b>So the maximum flow stays 9</b>; 10 is impossible.', 30, False), mt=18),
        nstep(4, L('If some minimum cut does not contain an arc, raising that arc leaves the cut, and so the bound, unchanged.', 30, False), mt=14)])
    out.append(example(S5, 'A larger capacity that does not help', 'Extra example', pan, sol, 'Extra example, added. Checked by NetworkX: 9.'))
    out.append(slide(S5, 'Summary', stage('<div style="display:grid;grid-template-columns:1fr 1fr;gap:28px">' +
        card('Cut capacity', M('u(X,\\bar X)=\\textstyle\\sum_{i\\in X,\\,j\\notin X}u_{ij}', 40)) +
        card('Weak bound', M('v\\le u(X,\\bar X)', 44), 'red') +
        card('Theorem', M('\\max v=\\min u(X,\\bar X)', 44), 'gold') +
        card('Find it', L('Nodes reachable in the final residual graph form ' + m('X') + '.', 34, False)) + '</div>'),
        'Summary of Section 5.', '52–55', 'dark'))
    return out

def chapter_summary():
    return slide('Summary', 'Chapter summary', stage('<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:26px">' +
        card('Graphs', L('Edges have no direction; arcs do. A tree on ' + m('n') + ' nodes has ' + m('n-1') + ' edges.', 30, False)) +
        card('Dijkstra', L('Smallest tentative label becomes permanent. Weights must be nonnegative.', 30, False), 'red') +
        card('Routes', L('Follow predecessors back. Cost ' + m('O(n^2)') + ', or ' + m('O(m+n\\log n)') + ' with a Fibonacci heap.', 30, False), 'gold') +
        card('Spanning tree', L('Prim adds the cheapest edge leaving the tree; the cut property makes it safe.', 30, False), 'gold') +
        card('Maximum flow', L('Ford–Fulkerson pushes bottlenecks along augmenting paths, with backward residuals.', 30, False)) +
        card('Minimum cut', M('\\max v=\\min u(X,\\bar X)', 40), 'red') +
        '</div>'), 'Summary of Chapter 6a.', '1–55', 'dark')
