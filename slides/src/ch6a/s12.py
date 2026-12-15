"""Ch. 6a slides: cover, contents, Section 1 (graph vocabulary) and Section 2 (shortest routes)."""
import math
from kit import *
import figs
from figs import R8, R7, K5G, K5D, F7, DJ8, DJ7, TAG8, TAG7, INF
from algo import route

S1, S2 = 'Graph Vocabulary', 'Shortest Routes and Dijkstra’s Algorithm'

def two(left, fig, fw=800, gap=44, al='center'):
    """Text column on the left, a figure of width fw on the right."""
    import re
    w = re.match(r'<svg width="(\d+)"', fig)
    if w: fw = int(w.group(1))                           # the column is exactly as wide as the drawing
    return f'<div style="display:grid;grid-template-columns:minmax(0,1fr) {fw}px;gap:{gap}px;align-items:{al}"><div>{left}</div>{fig}</div>'

def li(t, f=False, size=36):
    return f'<p class="li{" f" if f else ""}" style="font-size:{size}px"><span class="sq">■</span><span>{t}</span></p>'

def tbl(head, rows, size=28, f=False, extra=''):
    """A plain table: head is a list of header cells, rows a list of lists."""
    h = ''.join(f'<th>{c}</th>' for c in head)
    b = ''.join('<tr>' + ''.join(f'<td>{c}</td>' for c in r) + '</tr>' for r in rows)
    return f'<table class="tbl{" f" if f else ""}" style="font-size:{size}px;line-height:1.45;background:#FFFFFF;{extra}"><tr>{h}</tr>{b}</table>'

def L(t, size=34, f=True, style=''):
    return lead(t, f'font-size:{size}px;{style}', f)

def cover():
    return ('<section class="slide cover" data-p="">\n <div style="flex:1;display:grid;grid-template-columns:1fr auto;align-items:center">\n  <div>\n'
            '   <p class="cv-eb">EE 512 &nbsp;•&nbsp; Optimization for Communication Networks</p>\n'
            '   <svg width="200" height="8" aria-label="Accent rule" style="display:block;margin:36px 0 52px"><rect width="200" height="8" fill="#C8102E"/></svg>\n'
            '   <p class="cv-ch">CHAPTER 6a</p>\n   <p class="cv-t" style="margin-top:18px">Graphs and Network Algorithms</p>\n  </div>\n  <p class="bignum" style="white-space:nowrap">6a</p>\n </div>\n'
            ' <div class="cv-band"><p><b>Dr. Huseyin Ugur Yildiz</b> &nbsp;·&nbsp; reading: Chinneck, <i>Practical Optimization: A Gentle Introduction</i>, Chapters 8–9</p></div>\n <aside>Cover of the Chapter 6a deck.</aside>\n</section>\n')

def contents():
    Lc = ['Graph Vocabulary', 'Shortest Routes and Dijkstra’s Algorithm', 'Minimum Spanning Trees']
    Rc = ['Maximum Flow and Ford–Fulkerson', 'Minimum Cuts']
    col = lambda xs, k0: '<div>' + ''.join(f'<p><b>{k0 + i}</b>{x}</p>' for i, x in enumerate(xs)) + '</div>'
    return slide('Contents', 'What this chapter covers', stage(
        f'<div class="toc" style="display:grid;grid-template-columns:1fr 1fr;gap:0 80px">{col(Lc, 1)}{col(Rc, 4)}</div>'),
        'Sections of Chapter 6a, in the order of the notes (pages 1–55 of Chapter 6).')

# ------------------------------------------------------------------ section 1
def sec1():
    out = [opener(1, 'Graph Vocabulary', p='2–12')]
    out.append(slide(S1, 'Network models', stage(
        li('A network model has nodes, links between them, and something that moves on the links.') +
        li('The picture of the model is also its mathematics: each link becomes a variable or a weight.', True) +
        li('Routing, cabling and capacity questions in communication networks take this form.', True) +
        li('Network problems have a special structure. Algorithms built for it are usually much faster than a general solver.', True) +
        li('The same models serve transport, energy, logistics and scheduling.', True)),
        'Notes p. 2.', '2'))
    out.append(slide(S1, 'Graphs and digraphs', stage(two(
        L('A graph ' + m('G=(V,E)') + ' is a set of nodes ' + m('V') + ' and a set of links ' + m('E') + '.', 32, False) +
        tbox('Edge', '<p>A link ' + m('\\{i,j\\}') + ' with no direction. It can be crossed both ways.</p>', f=True, style='margin-top:18px', sm=True) +
        tbox('Arc', '<p>A link ' + m('(i,j)') + ' from its tail ' + m('i') + ' to its head ' + m('j') + '. A graph whose links are arcs is a digraph.</p>', True, True, 'margin-top:18px', sm=True) +
        L('A network is a graph with numbers on its links: a delay, a cost or a capacity.', 32, style='margin-top:18px'),
        figs.kinds(), 800)), 'Notes pp. 3–4. Left: 7 edges on A–E. Right: 7 arcs on A–E.', '3–4'))
    rows = [['data network', 'routers', 'optical fibers', 'data packets'], ['telephone network', 'switching centers', 'trunk lines', 'calls'],
            ['road network', 'cities', 'highways', 'vehicles'], ['water supply', 'pipe junctions', 'pipes', 'water']]
    out.append(slide(S1, 'One model, many systems', stage(two(
        tbl(['System', 'Nodes', 'Links', 'What moves'], rows, 30) +
        ann('The algorithms of this chapter use only the nodes, the links and the numbers on them.', 'margin-top:30px', True),
        illus('systems', 'Routers, a telephone exchange, a highway junction and water pipes under one network of nodes and links', 600), 600)), 'Notes p. 4. The same three roles appear in every system.', '4'))
    out.append(slide(S1, 'Chains and paths', stage(two(
        tbox('Chain', '<p>A sequence of nodes in which each neighboring pair is joined by a link. Arc directions do not matter. A chain is simple when no node repeats.</p>', sm=True) +
        tbox('Path', '<p>A chain that crosses every arc forward, from tail to head.</p>', f=True, style='margin-top:18px', sm=True) +
        L('On the digraph, ' + m('A,B,D,E') + ' uses the arcs ' + m('(A,B)') + ', ' + m('(B,D)') + ', ' + m('(D,E)') + ', all forward. It is a path.', 32, style='margin-top:22px') +
        ann('On the undirected graph of the previous slides, ' + m('A,B,C,E') + ' is a chain. A path from ' + m('i') + ' to ' + m('j') + ' means ' + m('j') + ' can be reached from ' + m('i') + '.', 'margin-top:18px', True),
        figs.walk(K5D, 'ABDE', True, 'The path A, B, D, E on the digraph, drawn thick'), 740)), 'Notes pp. 5, 7.', '5, 7'))
    out.append(slide(S1, 'A chain that is not a path', stage(two(
        L('Take the sequence ' + m('A,B,C,E') + ' on the same digraph.', 34, False) +
        nstep(1, M('A\\to B:\\ \\text{arc } (A,B),\\ \\text{forward}', 40), mt=18) +
        nstep(2, M('B\\to C:\\ \\text{only the arc } (C,B),\\ \\text{backward}', 40)) +
        nstep(3, M('C\\to E:\\ \\text{only the arc } (E,C),\\ \\text{backward}', 40)) +
        nstep(4, L('Two arcs are crossed against their direction. ' + m('A,B,C,E') + ' is a chain, not a path.', 32, False)),
        figs.walk(K5D, 'ABCE', True, 'The chain A, B, C, E on the digraph; the two arcs crossed backward are dashed'), 740)),
        'Notes p. 7. Dashed: an arc crossed against its direction.', '7'))
    out.append(slide(S1, 'Cycles and connectivity', stage(two(
        tbox('Cycle', '<p>A chain that returns to its first node and uses no link twice.</p>', sm=True) +
        L('On the graph, ' + m('A,B,C,E,D,A') + ' uses ' + m('\\{A,B\\},\\{B,C\\},\\{C,E\\},\\{E,D\\},\\{D,A\\}') + ', each once. It is a cycle.', 32, style='margin-top:18px') +
        tbox('Connected graph', '<p>A chain joins every pair of nodes.</p>', f=True, style='margin-top:20px', sm=True) +
        ann('In a graph with edges, a cycle gives a second route between its nodes. A network that must survive one link failure needs cycles.', 'margin-top:18px', True),
        figs.walk(K5G, 'ABCEDA', False, 'The cycle A, B, C, E, D, A on the graph, drawn thick'), 740)), 'Notes pp. 6–7.', '6–7'))
    out.append(slide(S1, 'A closed chain that is not a cycle', stage(two(
        L('Take the sequence ' + m('A,B,C,D,E,C,B,A') + '.', 34, False) +
        nstep(1, L('It starts and ends at ' + m('A') + ', and each step uses an edge of the graph.', 32, False), mt=18) +
        nstep(2, L('It uses ' + m('\\{B,C\\}') + ' on the way out and again on the way back.', 32, False)) +
        nstep(3, L('It also uses ' + m('\\{A,B\\}') + ' twice.', 32, False)) +
        nstep(4, L('A cycle uses no link twice, so this closed chain is not a cycle.', 32, False)),
        figs.walk(K5G, 'ABCDECBA', False, 'The walk A, B, C, D, E, C, B, A; the two edges used twice are dashed'), 740)), 'Notes p. 7.', '7'))
    out.append(slide(S1, 'Trees', stage(two(
        tbox('Tree', '<p>A connected graph with no cycle. Exactly one simple chain joins any two of its nodes.</p>', sm=True) +
        L('Why a tree on ' + m('n') + ' nodes has ' + m('n-1') + ' edges:', 32, style='margin-top:22px') +
        nstep(1, L('A tree with ' + m('n\\ge 2') + ' nodes has a leaf: a node with one edge.', 30, False), 'follow a longest simple chain; a second edge at its last node would close a cycle or extend the chain', mt=12) +
        nstep(2, L('Remove the leaf and its edge. What is left is a tree on ' + m('n-1') + ' nodes.', 30, False), mt=12) +
        nstep(3, L('Repeat until one node is left, with 0 edges. Each removal took one edge: ' + m('n-1') + ' in all.', 30, False), mt=12),
        figs.trees(), 740)), 'Notes pp. 8–9. A leaf exists: the end of a longest simple chain has no second neighbor, or a cycle or a longer chain would exist.', '8–9'))
    out.append(slide(S1, 'Spanning trees', stage(
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:30px;align-items:center">' + figs.grid_tree(0) + figs.grid_tree(1) + '</div>' +
        tbox('Spanning tree', '<p>A tree that uses links of the graph and reaches every node. Dropping one link of a cycle keeps all nodes joined; repeat until no cycle is left. This grid has 6 nodes and 7 links; each spanning tree keeps 6 − 1 = 5.</p>', True, True, 'margin-top:20px', sm=True),
        'justify-content:flex-start'),
        'Notes p. 9. Removing one edge from a spanning tree disconnects it; adding one closes a cycle.', '9'))
    tot = sum(w for _, _, w in figs.ANK_TREE)
    names = {'Umitkoy': 'Ümitköy', 'Cayyolu': 'Çayyolu', 'Golbasi': 'Gölbaşı', 'Kizilay': 'Kızılay', 'Kecioren': 'Keçiören', 'ODTU': 'ODTÜ'}
    nm = lambda s: names.get(s, s)
    rows = [[f'{nm(u)}–{nm(v)}', f'{w:.2f}'] for u, v, w in figs.ANK_TREE]
    out.append(slide(S1, 'A spanning tree on a city map', stage(two(
        L('Nine city sites must be joined by cable; a link costs its straight-line length in km. The table gives the cheapest tree, found by the method of Section 3.', 32, False) +
        tbl(['Link', 'km'], rows, 24, extra='margin-top:10px;line-height:1.3') +
        M(f'\\text{{total}}=50.61\\ \\text{{km}}', 40, 'f') + ann('Gölbaşı joins Bilkent: 9.91 km is less than 10.59 km to ODTÜ (dashed).', 'margin-top:8px', True),
        figs.ank(), 800, al='start')),
        'Notes p. 10. Lengths are straight-line (great-circle) distances from latitude and longitude. The dashed link ODTÜ–Gölbaşı (10.59 km) is the next shortest way to reach Gölbaşı.', '10'))
    rows = [[f'{nm(u)}–{nm(v)}', f'{w:.2f}'] for u, v, w in figs.ANK_ROAD]
    out.append(slide(S1, 'The same sites by road', stage(two(
        L('Now a link follows the roads, so it costs the driving length. The tree built on the given road lengths joins Gölbaşı to ODTÜ.', 32, False) +
        tbl(['Link', 'km'], rows, 26, extra='margin-top:12px') +
        M('\\text{total}=69.87\\ \\text{km}', 40, 'f'),
        figs.ank(True), 800, al='start')),
        'Notes p. 11. Gölbaşı now joins ODTÜ, not Bilkent. Road lengths are 1.1 to 1.9 times the straight-line lengths.', '11'))
    out.append(slide(S1, 'Capacities, sources and sinks', stage(two(
        tbox('Capacity', '<p>' + m('u_{ij}') + ': the most flow arc ' + m('(i,j)') + ' can carry at one time.</p>', sm=True) +
        tbox('Source and sink', '<p>The source ' + m('s') + ' puts flow into the network; the sink ' + m('t') + ' takes it out. Here ' + m('s=A') + ', ' + m('t=G') + '.</p>', f=True, style='margin-top:16px', sm=True) +
        tbox('Conservation', '<p>With ' + m('f_{ij}') + ' the flow on arc ' + m('(i,j)') + ', inflow equals outflow at every other node:</p>' + M('\\sum_i f_{ij}=\\sum_k f_{jk}', 40), True, True, 'margin-top:16px', sm=True),
        figs.flow_net(), 800)), 'Notes p. 12. Capacities in Gb/s. The links B–E, E–F and F–G carry one arc each way.', '12'))
    # extra examples
    pan = panel('EXTRA EXAMPLE', 'The digraph has the arcs (A,B), (C,B), (B,D), (B,E), (D,A), (D,E), (E,C).',
                [('a', 'Is D, A, B, E a path?', True), ('b', 'Is C, E, D a path?', True), ('c', 'Is A, B, D, A a cycle?', True)])
    sol = solv('SOLUTION', [
        nstep(1, L('(a) ' + m('(D,A),(A,B),(B,E)') + ' are all arcs, crossed forward. <b>A path.</b>', 32, False), f=False, mt=0),
        nstep(2, L('(b) ' + m('C\\to E') + ' needs ' + m('(C,E)') + ', but only ' + m('(E,C)') + ' exists. ' + m('E\\to D') + ' needs ' + m('(E,D)') + '; only ' + m('(D,E)') + ' exists. <b>A chain only.</b>', 32, False), mt=24),
        nstep(3, L('(c) ' + m('(A,B),(B,D),(D,A)') + ' are arcs, forward, each used once, back to ' + m('A') + '. <b>A cycle</b>, and even a directed one.', 32, False), mt=24)])
    out.append(example(S1, 'Reading a digraph', 'Extra example', pan, sol, 'Extra example, added. Same digraph as the earlier slides.'))
    pan = panel('EXTRA EXAMPLE', 'The grid of six sites: two squares A, B, E, D and B, C, F, E share the link {B, E}.',
                [('a', 'How many links does a spanning tree drop?', True), ('b', 'How many spanning trees does the grid have?', True)])
    sol = solv('SOLUTION', [
        nstep(1, M('7-(6-1)=2\\ \\text{links dropped}', 40), 'a spanning tree keeps n − 1 = 5 of the 7 links', f=False, mt=0),
        nstep(2, L('Each cycle must lose a link. Keep ' + m('\\{B,E\\}') + ': drop one of the 3 other links of each square, ' + m('3\\times3=9') + ' ways.', 30, False), mt=18),
        nstep(3, L('Drop ' + m('\\{B,E\\}') + ': the outer ring of 6 links is one cycle; drop one more of its 6 links, 6 ways.', 30, False), mt=18),
        nstep(4, M('9+6=15\\ \\text{spanning trees}', 40), mt=14)])
    out.append(example(S1, 'Counting spanning trees', 'Extra example', pan, sol, 'Extra example, added. Checked by Kirchhoff’s matrix-tree count: 15.'))
    pan = panel('EXTRA EXAMPLE', 'In the running network a flow sends 4 on A→D→E→G, 3 on A→B→E→G and 4 on A→C→F→G.',
                [('a', 'Check conservation at E and at F.', True), ('b', 'What is the value of the flow?', True)])
    sol = solv('SOLUTION', [
        nstep(1, M('E:\\ \\underbrace{4}_{(D,E)}+\\underbrace{3}_{(B,E)}=\\underbrace{7}_{(E,G)}', 40), f=False, mt=0),
        nstep(2, M('F:\\ \\underbrace{4}_{(C,F)}=\\underbrace{4}_{(F,G)}', 40), mt=18),
        nstep(3, M('v=\\underbrace{3+4+4}_{\\text{out of }A}=\\underbrace{7+4}_{\\text{into }G}=11', 40), 'the net flow out of the source equals the net flow into the sink', mt=18),
        nstep(4, L('Each arc keeps ' + m('f\\le u') + ': AB 3/5, AC 4/4, AD 4/8, BE 3/3, CF 4/5, DE 4/4, EG 7/10, FG 4/6.', 30, False), mt=14)])
    out.append(example(S1, 'A feasible flow', 'Extra example', pan, sol, 'Extra example, added. This is the flow after three paths of Section 4.'))
    out.append(slide(S1, 'Summary', stage('<div style="display:grid;grid-template-columns:1fr 1fr;gap:28px">' +
        card('Edge and arc', L(m('\\{i,j\\}') + ' has no direction; ' + m('(i,j)') + ' runs from ' + m('i') + ' to ' + m('j') + '.', 34, False)) +
        card('Chain, path, cycle', L('A chain ignores arc directions; a path follows them. A cycle returns to its start with no repeated link.', 32, False), 'red') +
        card('Tree', M('n\\ \\text{nodes}\\ \\Rightarrow\\ n-1\\ \\text{edges}', 44), 'gold') +
        card('Flow network', L('Capacities on arcs, a source, a sink, conservation at every other node.', 34, False)) + '</div>'),
        'Summary of Section 1.', '2–12', 'dark'))
    return out

# ------------------------------------------------------------------ section 2
def dlab(steps, k, n):
    d, p = steps[k]['lab'][n]
    return '∞' if d is None else (f'[{d}, –]' if p is None else f'[{d}, {p}]')

def dstep(G, steps, k, tags, title, body, aside, p, fw=800):
    return slide(S2, title, stage(two(body, figs.dijk(G, steps, k, tags), fw)), aside, p)

def sec2():
    out = [opener(2, 'Shortest Routes and Dijkstra’s Algorithm', p='13–27')]
    import networkx as nx
    g = nx.Graph(); g.add_weighted_edges_from(R8['edges'])
    nroutes = sum(1 for _ in nx.all_simple_paths(g, 'A', 'H'))
    out.append(slide(S2, 'The shortest-route problem', stage(two(
        tbox('Shortest route', '<p>Each link has a weight ' + m('w_{ij}\\ge 0') + ': a delay, a cost or a distance; here a delay in ms. The length of a route is the sum of its weights. Find a route of least length from the origin to the destination.</p>', sm=True) +
        L('The running graph: 8 routers, 14 links. Find the fastest route from ' + m('A') + ' to ' + m('H') + ', and its delay.', 32, style='margin-top:22px'),
        figs.plain(R8, aria='The running graph: eight nodes, fourteen edges with delays in ms'), 800)), 'Notes pp. 13–14.', '13–14'))
    out.append(slide(S2, 'Too many routes to list', stage(two(
        nstep(1, M('A,D,F,H:\\quad 5+6+3=14', 42), 'one route, read off the figure', f=False, mt=0) +
        nstep(2, M('A,C,D,G,F,H:\\quad 2+2+3+2+3=12', 42), 'a longer chain of links can be faster') +
        nstep(3, L(f'From {m("A")} to {m("H")} this small graph already has {nroutes} routes that visit no node twice: 13 begin with A–B, 18 with A–C, 10 with A–D.', 32, False)) +
        nstep(4, L('The count can grow exponentially with the size of the network. A method must find the best route without listing them all.', 32, False)),
        figs.plain(R8, aria='The running graph'), 800)), f'Notes p. 13. The count {nroutes} is of simple routes A to H, checked by NetworkX.', '13'))
    out.append(slide(S2, 'Labels: the idea of Dijkstra’s algorithm', stage(
        tbox('Label', '<p>Each node ' + m('j') + ' carries ' + m('[d_j,\\,p_j]') + ': the length ' + m('d_j') + ' of the best route found so far, and the node ' + m('p_j') + ' it came from.</p>') +
        tbox('Permanent and tentative', '<p>A permanent label is final. A tentative label may still fall. A permanent label is drawn boxed.</p>', f=True, style='margin-top:18px') +
        L('When node ' + m('i') + ' becomes permanent, each neighbor ' + m('j') + ' that is not permanent is updated:', 34, style='margin-top:22px') +
        M('d_j\\ \\leftarrow\\ \\min\\big(d_j,\\ d_i+w_{ij}\\big)', 52, 'f') +
        ann('If the second term is strictly smaller, ' + m('p_j') + ' becomes ' + m('i') + ' (the new route goes through ' + m('i') + '); on a tie, ' + m('p_j') + ' stays.', 'margin-top:10px', True),
        'justify-content:flex-start'), 'Notes pp. 15–16.', '15–16'))
    out.append(slide(S2, 'Dijkstra’s algorithm', stage(two(
        nstep(1, L('<b>Start.</b> Give the origin the label ' + m('[0,\\,–]') + ' and every other node ' + m('\\infty') + '.', 36, False), f=False, mt=0) +
        nstep(2, L('<b>Select.</b> Among the tentative labels, take the smallest. Make that node permanent.', 36, False)) +
        nstep(3, L('<b>Update.</b> Update every tentative node joined to it by an edge, or by an arc out of it.', 36, False)) +
        nstep(4, L('<b>Repeat</b> until the destination is permanent. If no finite tentative label is left first, the destination cannot be reached.', 36, False)) +
        ann('Ties: either node may be taken; the final distances are the same. Here a tie goes to the node first in the alphabet. The weights must be nonnegative.', 'margin-top:26px', True),
        illus('routes', 'A city network: settled nodes near the start, open rings farther out, and the fastest route in red', 560), 560)), 'Notes pp. 15–16. Why nonnegative weights are needed comes after the run.', '15–16'))
    S = DJ8
    out.append(dstep(R8, S, 1, TAG8, 'Step 1: the origin A',
        L('Start: ' + m('A') + ' gets ' + m('[0,\\,–]') + '. It is the only finite label, so it becomes permanent.', 32, False) +
        L('Update the three neighbors of ' + m('A') + ':', 32, style='margin-top:16px') +
        nstep(1, M('d_B=\\min(\\infty,\\,0+3)=3', 40), mt=14) + nstep(2, M('d_C=\\min(\\infty,\\,0+2)=2', 40), mt=14) +
        nstep(3, M('d_D=\\min(\\infty,\\,0+5)=5', 40), mt=14),
        'Notes pp. 16–17. Dashed links: the tentative predecessor of a node.', '16–17'))
    out.append(dstep(R8, S, 2, TAG8, 'Step 2: C becomes permanent',
        L('Smallest tentative label: ' + m('d_C=2<d_B=3<d_D=5') + '. Make ' + m('C') + ' permanent.', 32, False) +
        nstep(1, M('d_D=\\min(5,\\,2+2)=4', 40), 'the route through C is shorter than the direct link', mt=16) +
        nstep(2, M('d_E=\\min(\\infty,\\,2+5)=7', 40), mt=16) +
        ann('A tentative label can fall: ' + m('D') + ' dropped from 5 to 4.', 'margin-top:16px', True),
        'Notes p. 17.', '17'))
    out.append(dstep(R8, S, 3, TAG8, 'Step 3: B becomes permanent',
        L('Smallest tentative label: ' + m('d_B=3') + '. Make ' + m('B') + ' permanent.', 32, False) +
        nstep(1, M('d_D=\\min(4,\\,3+2)=4', 40), 'no change: the route through C stays', mt=16) +
        nstep(2, M('d_F=\\min(\\infty,\\,3+13)=16', 40), mt=16) +
        ann(m('A') + ' is permanent already, so the link ' + m('\\{A,B\\}') + ' is not used for an update.', 'margin-top:16px', True),
        'Notes p. 18.', '18'))
    out.append(dstep(R8, S, 4, TAG8, 'Step 4: D becomes permanent',
        L('Smallest tentative label: ' + m('d_D=4') + '; the others are ' + m('d_E=7') + ' and ' + m('d_F=16') + '. Make ' + m('D') + ' permanent.', 32, False) +
        nstep(1, M('d_E=\\min(7,\\,4+4)=7', 40), 'no change', mt=14) +
        nstep(2, M('d_F=\\min(16,\\,4+6)=10', 40), 'F now comes from D', mt=14) +
        nstep(3, M('d_G=\\min(\\infty,\\,4+3)=7', 40), mt=14),
        'Notes p. 19.', '19'))
    out.append(dstep(R8, S, 5, TAG8, 'Step 5: a tie between E and G',
        L(m('d_E=d_G=7') + ', both below ' + m('d_F=10') + '. Either may go first; take ' + m('E') + '.', 32, False) +
        nstep(1, M('d_G=\\min(7,\\,7+6)=7', 40), 'no change; C and D are permanent already', mt=16) +
        nstep(2, L('Taking ' + m('G') + ' first: ' + m('d_E=\\min(7,\\,7+6)=7') + ', ' + m('d_F=9') + ', ' + m('d_H=13') + '. Then ' + m('E') + ' changes nothing. Both orders give the same labels.', 30, False), mt=16) +
        ann('With positive weights, a second shortest route arises only from a tie in an update, ' + m('d_i+w_{ij}=d_j') + '. None occurs in this run.', 'margin-top:14px', True),
        'Notes p. 20. A tie in the selection does not change any final distance.', '20'))
    out.append(dstep(R8, S, 6, TAG8, 'Step 6: G becomes permanent',
        L('Smallest tentative label: ' + m('d_G=7') + '. Make ' + m('G') + ' permanent.', 32, False) +
        nstep(1, M('d_F=\\min(10,\\,7+2)=9', 40), 'F now comes from G', mt=16) +
        nstep(2, M('d_H=\\min(\\infty,\\,7+6)=13', 40), mt=16),
        'Notes pp. 20–21.', '20–21'))
    out.append(dstep(R8, S, 7, TAG8, 'Step 7: F becomes permanent',
        L('Smallest tentative label: ' + m('d_F=9') + '; the other is ' + m('d_H=13') + '. Make ' + m('F') + ' permanent.', 32, False) +
        nstep(1, M('d_H=\\min(13,\\,9+3)=12', 40), 'H now comes from F', mt=16) +
        ann('The link ' + m('\\{B,F\\}') + ' gives no update: ' + m('B') + ' is permanent.', 'margin-top:16px', True),
        'Notes p. 21.', '21'))
    out.append(dstep(R8, S, 8, TAG8, 'Step 8: the destination H',
        L('Only ' + m('H') + ' is left, with ' + m('[12,\\,F]') + '. Make it permanent.', 32, False) +
        L('The destination is permanent, so the algorithm stops.', 32, style='margin-top:16px') +
        M('d_H=12\\ \\text{ms}', 48, 'f'),
        'Notes p. 22.', '22'))
    nodes = list(R8['nodes'])
    rows = []
    for k in range(1, len(S)):
        row = [str(k), m(S[k]['cur'])]
        for n in nodes:
            d, p = S[k]['lab'][n]
            if n in S[k - 1]['perm']: c = ''
            elif d is None: c = '∞'
            else: c = f'{d}, {p or "–"}'
            if n == S[k]['cur']: c = f'<b>{c}</b>'
            row.append(c)
        rows.append(row)
    out.append(slide(S2, 'The whole run in one table', stage(
        tbl(['Step', 'Permanent'] + [m(n) for n in nodes], rows, 28) +
        ann('Each row shows the labels after that step’s update; the bold label is the one made permanent at that step. A blank cell: the node was permanent before the step.', 'margin-top:20px', True),
        'justify-content:flex-start'), 'Notes pp. 17–22, in one table. Checked against NetworkX: distances 0, 3, 2, 4, 7, 9, 7, 12.', '17–22'))
    out.append(slide(S2, 'Recovering the route', stage(two(
        L('Each node made permanent, except the origin, adds the link to its predecessor to a shortest-path tree. Start at the destination and follow these links back to the origin.', 30, False) +
        nstep(1, M('H\\leftarrow F\\leftarrow G\\leftarrow D\\leftarrow C\\leftarrow A', 42), m('p_H=F,\\ p_F=G,\\ p_G=D,\\ p_D=C,\\ p_C=A'), mt=16) +
        nstep(2, M('A\\to C\\to D\\to G\\to F\\to H', 42), 'read it backward', mt=16) +
        nstep(3, M('d_H=2+2+3+2+3=12', 42), 'the link weights add up to the label of H', mt=16) +
        ann('Common error: reading the route from the order in which nodes became permanent (A, C, B, D, E, G, F, H). B and E are not on the route. Tracing forward from A needs a choice: A has two tree links, to B and to C.', 'margin-top:16px', True),
        figs.dijk(R8, S, 8, TAG8, 'H', True, aria='All labels permanent; the shortest route A, C, D, G, F, H drawn thick'), 800)),
        'Notes p. 23. The thick links form the shortest-path tree; the thickest are the route to H.', '23'))
    out.append(slide(S2, 'Permanent labels are final', stage(
        L('Every finite label is the length of a route already found. The origin’s label 0 is final, since no route has negative length. Now let ' + m('i') + ' have the smallest tentative label ' + m('d_i') + ', and take any route ' + m('R') + ' from the origin to ' + m('i') + '.', 30, False) +
        nstep(1, L(m('R') + ' starts in the permanent set and ends outside it. Let ' + m('k') + ' be its first node outside the set.', 32, False), mt=16) +
        nstep(2, M('\\text{length of } R \\text{ up to } k\\ \\ge\\ d_k', 42), 'the node before ' + m('k') + ' is permanent, its label is final (earlier steps), and its update gave ' + m('d_k') + ' ≤ that length') +
        nstep(3, M('d_k\\ \\ge\\ d_i', 42), m('d_i') + ' is the smallest tentative label') +
        nstep(4, M('\\text{length of } R\\ \\ge\\ \\text{length up to } k\\ \\ge\\ d_i', 42), 'the rest of ' + m('R') + ', from ' + m('k') + ' to ' + m('i') + ', has weights ≥ 0') +
        ann('No route to ' + m('i') + ' is shorter than ' + m('d_i') + ', so ' + m('d_i') + ' is final. Step 4 is where nonnegative weights are needed.', 'margin-top:14px', True),
        'justify-content:flex-start'), 'Notes p. 15 states the result; this is its proof by the first node outside the permanent set.', '15'))
    out.append(slide(S2, 'A negative weight breaks the method', stage(two(
        L('Arc ' + m('(C,B)') + ' has weight ' + m('-2') + '.', 34, False) +
        nstep(1, M('d_B=2,\\quad d_C=3', 40), 'labels after A becomes permanent', mt=16) +
        nstep(2, L(m('B') + ' has the smaller label and becomes permanent with 2.', 32, False), mt=16) +
        nstep(3, M('A\\to C\\to B:\\ 3+(-2)=1<2', 40), 'a shorter route arrives too late', mt=16) +
        ann('Common error: running Dijkstra’s algorithm with a negative weight. Step 4 of the proof fails, and the label of B is wrong.', 'margin-top:16px', True),
        figs.neg(), 760)), 'Notes p. 15 states the condition. Other methods (Bellman–Ford) handle negative weights without negative cycles.', '15'))
    out.append(slide(S2, 'Work of the algorithm', stage(two(
        L('Count the operations on a graph with ' + m('n') + ' nodes and ' + m('m') + ' links.', 32, False) +
        nstep(1, L('At most ' + m('n') + ' steps; each makes one node permanent.', 30, False), mt=14) +
        nstep(2, L('With a plain list, each step scans up to ' + m('n') + ' labels for the smallest.', 30, False), mt=14) +
        nstep(3, L('Over the run, each link is used for at most two updates.', 30, False), mt=14) +
        nstep(4, M('n\\cdot n+2m=O(n^2)', 40), 'a simple graph has ' + m('m\\le n(n-1)/2'), mt=14) +
        nstep(5, L('A heap finds the smallest label without a full scan. With a Fibonacci heap: at most ' + m('n') + ' removals of the smallest label and at most ' + m('m') + ' label decreases, ' + m('O(m+n\\log n)') + ' in all.', 30, False), mt=14),
        figs.cost_plot(), 720)), 'Notes pp. 15 and 26. The plot uses m = 3n, a sparse graph.', '15, 26'))
    rows = [[f'10<sup>{e}</sup>', f'{math.log2(10**e):.1f}', f'{math.log2(10**e)**(2/3):.1f}'] for e in (3, 6, 9)]
    out.append(slide(S2, 'Single-origin shortest routes: newer bounds', stage(
        L('In 2025, Duan, Mao, Mao, Shu and Yin gave a deterministic method for shortest routes from one origin:', 32, False) +
        M('O\\big(m\\,\\log^{2/3} n\\big)', 52, 'f') +
        L('It holds for directed graphs with real, nonnegative weights, when the weights are only compared and added.', 30, style='margin-top:6px') +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:36px;margin-top:18px;align-items:start"><div>' +
        nstep(1, M('m=cn,\\ c\\ \\text{fixed}:', 36) + M('\\frac{m\\log^{2/3}n}{m+n\\log n}=\\frac{c\\,\\log^{2/3}n}{c+\\log n}\\to 0', 36), 'on sparse graphs the new bound grows more slowly', f=False, mt=0) +
        nstep(2, M('m\\approx n^2:\\quad n^2\\log^{2/3}n\\ \\text{ vs. }\\ n^2', 38), 'on dense graphs Dijkstra’s bound is smaller', mt=16) +
        '</div><div class="f">' + tbl([m('n'), m('\\log_2 n'), m('\\log_2^{2/3} n')], rows, 30) +
        ann('Big-O hides constant factors, so these are growth rates, not running times.', 'margin-top:10px') +
        f'<p style="font-size:22px;line-height:1.35;color:#4E5370;margin-top:14px">R. Duan, J. Mao, X. Mao, X. Shu, L. Yin, “Breaking the sorting barrier for directed single-source shortest paths,” in <i>Proc. ACM STOC</i>, 2025, pp. 36–44, doi:10.1145/3717823.3718179. Journal version: <i>J. ACM</i>, vol. 73, no. 6, 2026, doi:10.1145/3849867.</p>' + '</div></div>',
        'justify-content:flex-start'),
        'Notes pp. 26–27. Source: R. Duan, J. Mao, X. Mao, X. Shu, L. Yin, “Breaking the Sorting Barrier for Directed Single-Source Shortest Paths,” in Proc. STOC 2025, pp. 36–44, doi:10.1145/3717823.3718179; journal version J. ACM 73(6), 2026, doi:10.1145/3849867; preprint arXiv:2504.17033. Abstract and Theorem 1.1: deterministic O(m log^(2/3) n), directed graphs, real nonnegative weights, comparison-addition model; first to beat O(m + n log n) on sparse graphs.', '26–27'))
    # second example
    out.append(slide(S2, 'Second example: shortest route from A to G', stage(two(
        tbox('Given', '<p>Seven routers and eleven links with delays in ms.</p>', sm=True) +
        tbox('Find', '<p>The shortest route from ' + m('A') + ' to ' + m('G') + ' and its delay.</p>', f=True, style='margin-top:16px', sm=True) +
        tbox('Method', '<p>Every delay is nonnegative, so Dijkstra’s algorithm applies. Ties go to the node first in the alphabet.</p>', f=True, style='margin-top:16px', sm=True),
        figs.plain(R7, aria='Second example: seven nodes, eleven edges with delays in ms'), 800)), 'Notes p. 24.', '24'))
    S7 = DJ7
    out.append(dstep(R7, S7, 3, TAG7, 'Second example: steps 1 to 3',
        nstep(1, L(m('A') + ' permanent: ' + m('d_B=4,\\ d_C=2') + '.', 30, False), f=False, mt=0) +
        nstep(2, L(m('C') + ' permanent, ' + m('2<4') + ':', 30, False), mt=12) +
        M('d_B=\\min(4,\\,2+1)=3,\\ \\ d_D=2+8=10,\\ \\ d_E=2+10=12', 32) +
        nstep(3, L(m('B') + ' permanent, ' + m('3<10<12') + ':', 30, False), mt=12) +
        M('d_D=\\min(10,\\,3+5)=8', 36) +
        ann('B is reached through C, not by the direct link {A, B}: 3 < 4.', 'margin-top:12px', True),
        'Notes p. 25, steps 1–3.', '25'))
    out.append(dstep(R7, S7, 7, TAG7, 'Second example: steps 4 to 7',
        nstep(4, L(m('D') + ' permanent, ' + m('8<12') + ':', 30, False), f=False, mt=0) +
        M('d_E=\\min(12,\\,8+2)=10,\\ \\ d_F=8+6=14', 34) +
        nstep(5, L(m('E') + ' permanent, ' + m('10<14') + ':', 30, False), mt=12) +
        M('d_F=\\min(14,\\,10+3)=13,\\ \\ d_G=10+5=15', 34) +
        nstep(6, L(m('F') + ' permanent, ' + m('13<15') + ': ' + m('d_G=\\min(15,\\,13+1)=14') + '.', 30, False), mt=12) +
        nstep(7, L(m('G') + ' permanent (14). Stop.', 30, False), mt=12),
        'Notes p. 25, steps 4–6 (the last step of the notes makes G permanent).', '25'))
    out.append(slide(S2, 'Second example: route and check', stage(two(
        nstep(1, M('G\\leftarrow F\\leftarrow E\\leftarrow D\\leftarrow B\\leftarrow C\\leftarrow A', 40), 'follow the predecessors', f=False, mt=0) +
        nstep(2, M('d_G=2+1+5+2+3+1=14', 42), 'A–C, C–B, B–D, D–E, E–F, F–G') +
        nstep(3, L('Check: the other link into ' + m('G') + ' gives ' + m('d_E+5=15>14') + '. The direct link into ' + m('B') + ' gives ' + m('4>3') + '.', 30, False)) +
        ann('Common error: freezing the first label of E, 12. A tentative label can still fall: D lowers it to 8 + 2 = 10.', 'margin-top:16px', True),
        figs.dijk(R7, S7, 7, TAG7, 'G', True, aria='Second example: the shortest route A, C, B, D, E, F, G drawn thick'), 800)),
        'Notes p. 25. Checked by NetworkX: 14, route A C B D E F G.', '25'))
    pan = panel('EXTRA EXAMPLE', 'In the second example the delay of {F, G} rises from 1 to 3. All other delays stay.',
                [('a', 'Which labels change?', True), ('b', 'Find the new shortest delay from A to G and its route.', True)])
    sol = solv('SOLUTION', [
        nstep(1, L('Labels up to ' + m('F') + ' do not use ' + m('\\{F,G\\}') + ': ' + m('d_F=13') + ', ' + m('d_E=10') + ' as before.', 30, False), f=False, mt=0),
        nstep(2, M('d_G=\\min\\big(\\underbrace{10+5}_{\\text{via }E},\\ \\underbrace{13+3}_{\\text{via }F}\\big)=15', 40), mt=18),
        nstep(3, L('New route: ' + m('A\\to C\\to B\\to D\\to E\\to G') + ', delay 15.', 30, False), mt=18),
        nstep(4, L('(a) Only the label of ' + m('G') + ' changes: ' + m('[14,\\,F]') + ' becomes ' + m('[15,\\,E]') + '. Check: ' + m('2+1+5+2+5=15') + '.', 30, False), mt=14)])
    out.append(example(S2, 'A slower link', 'Extra example', pan, sol, 'Extra example, added. Checked by NetworkX: 15.'))
    pan = panel('EXTRA EXAMPLE', 'Labels on the running graph: ' + m('d_B=3') + ' is permanent; ' + m('d_D=4') + ' and ' + m('d_F=16') + ' (from B) are tentative.',
                [('a', 'D is made permanent. Update F (link {D, F} weighs 6).', True), ('b', 'Later, after E, G is made permanent with ' + m('d_G=7') + '. Update F again ({F, G} weighs 2).', True)])
    sol = solv('SOLUTION', [
        nstep(1, M('d_F=\\min(16,\\,4+6)=10,\\quad p_F=D', 42), f=False, mt=0),
        nstep(2, M('d_F=\\min(10,\\,7+2)=9,\\quad p_F=G', 42), mt=20),
        nstep(3, L('The label of ' + m('F') + ' fell twice: 16, 10, 9. Only the last one is used for the route.', 30, False), mt=20),
        nstep(4, L('Common error: keeping the first label because a link reached the node first.', 30, False), mt=14)])
    out.append(example(S2, 'A label that falls twice', 'Extra example', pan, sol, 'Extra example, added; steps 3, 4 and 6 of the run.'))
    out.append(slide(S2, 'Summary', stage('<div style="display:grid;grid-template-columns:1fr 1fr;gap:28px">' +
        card('Update', M('d_j\\leftarrow\\min(d_j,\\,d_i+w_{ij})', 42)) +
        card('Select', L('The smallest tentative label becomes permanent. With weights ≥ 0 it is final.', 34, False), 'red') +
        card('Route', L('Follow the predecessors back from the destination.', 34, False), 'gold') +
        card('Work', L(m('O(n^2)') + ' with a list; ' + m('O(m+n\\log n)') + ' with a Fibonacci heap.', 34, False)) + '</div>'),
        'Summary of Section 2.', '13–27', 'dark'))
    return out
