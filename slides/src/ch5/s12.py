"""Ch. 5 slides: cover, contents, Section 1 (integer models and rounding), Section 2 (branch and bound)."""
from math import comb
from common import *

S1, S2 = 'Integer Models and Rounding', 'Branch and Bound'
SECTIONS = ['Integer Models and Rounding', 'Branch and Bound', 'Branch and Bound on an Assignment',
            'Making Branch and Bound Work', 'Binary Programs and the Balas Algorithm', 'Mixed-Integer Modeling', 'Dakin’s Method']

def cover():
    return ('<section class="slide cover" data-p="">\n <div style="flex:1;display:grid;grid-template-columns:1fr auto;align-items:center">\n  <div>\n'
            '   <p class="cv-eb">EE 512 &nbsp;•&nbsp; Optimization for Communication Networks</p>\n'
            '   <svg width="200" height="8" aria-label="Accent rule" style="display:block;margin:36px 0 52px"><rect width="200" height="8" fill="#C8102E"/></svg>\n'
            '   <p class="cv-ch">CHAPTER 5</p>\n   <p class="cv-t" style="margin-top:18px">Integer, Binary and Mixed-Integer Programming</p>\n  </div>\n  <p class="bignum">5</p>\n </div>\n'
            ' <div class="cv-band"><p><b>Dr. Huseyin Ugur Yildiz</b> &nbsp;·&nbsp; reading: Chinneck, <i>Practical Optimization: A Gentle Introduction</i>, Chapters 12–13</p></div>\n <aside>Cover of the Chapter 5 deck.</aside>\n</section>\n')

def contents():
    col = lambda xs, k0: '<div>' + ''.join(f'<p><b>{k0 + i}</b>{x}</p>' for i, x in enumerate(xs)) + '</div>'
    return slide('Contents', 'Chapter outline', stage(
        f'<div class="toc" style="display:grid;grid-template-columns:1fr 1fr;gap:0 80px">{col(SECTIONS[:4], 1)}{col(SECTIONS[4:], 5)}</div>'),
        'Sections of Chapter 5, in the order of the notes.')

# ---------------------------------------------------------------- figures of section 1
RND_ROWS = [([1, 10], 20), ([1, 0], 2)]
def fig_round(which, w=760, h=560):
    """The rounding model; `which` adds the rounded points (1) and the objective line (2). Small sizes use smaller type."""
    k = 1 if w >= 600 else 0.8                           # type scale: full figure or panel figure
    big = h >= 400                                       # tall enough for labels between the rows
    ls = round(25 * k)
    lines = [((1, 10, 20), 'x_1 + 10x_2 = 20', (0.15, 2.0 - 0.1 * 0.15), 0, 46 if big else 34, 'start'),
             ((1, 0, 2), 'x_1 = 2', (2, 2.9), -10, 28 if big else 24, 'end')]
    p = lattice_plot([1, 5], RND_ROWS, (0, 3.6), (0, 2.9), 'The rounding model: region, integer points and the relaxation optimum', w, h,
                     lines, poly=[(0, 0), (2, 0), (2, 1.8), (0, 2)], fs=round(24 * k), ls=ls)
    if which >= 2: p.dot((2, 1.8), 'current', '(2, 1.8)', -20, -16, 'end', size=ls)   # above-left: the objective line runs below
    else: p.dot((2, 1.8), 'current', '(2, 1.8)', 18, 36 if big else 30, size=ls)
    if which >= 1:
        p.dot((2, 2), 'hollow', 'up (2, 2)', 16, -14, size=ls)
        p.text((2, 1), 'down (2, 1), z = 7', 14, 32 if big else 28, 'start', COL['ink'], ls)
    if which >= 2:
        p.line(1, 5, 10, None, color=COL['objective'], dash='10 8', width=2.6)
        p.text((3.0, 1.4), 'z = 10', -6, 30, 'end', COL['objective'], ls)
        p.dot((0, 2), 'opt', '(0, 2)', 20, -16, size=ls)
    return p.svg()

RN2_ROWS = [([3, 4], 16), ([1, 0], 3)]
def fig_rn2(w=620, h=520):
    k = 1 if w >= 600 else 0.76
    ls = round(25 * k)
    p = lattice_plot([4, 5], RN2_ROWS, (0, 4.6), (0, 4.6), 'Second rounding model: region 3x1 + 4x2 <= 16, x1 <= 3 with its integer points', w, h,
                     [((3, 4, 16), '3x_1 + 4x_2 = 16', (0.12, 2.35), 0, 0, 'start'), ((1, 0, 3), 'x_1 = 3', (3, 2.5), 12, 7, 'start')],
                     poly=[(0, 0), (3, 0), (3, 1.75), (0, 4)], fs=round(24 * k), ls=ls, pad=(78, 30, 34, 72) if k == 1 else (70, 26, 24, 56))
    p.dot((3, 1.75), 'current', '(3, 1.75)', -20, 22, 'end', size=ls - 2)
    p.dot((0, 4), 'opt', '(0, 4)', 18, -10, size=ls)
    return p.svg()

def bin_tree(n=3, w=700, h=460):
    nodes = [dict(id=0, p=None, lines=['all'])]
    k = 1; prev = [0]
    for lev in range(n):
        nxt = []
        for par in prev:
            for v in (0, 1):
                nodes.append(dict(id=k, p=par, lines=[f'{v}'], edge=None)); nxt.append(k); k += 1
        prev = nxt
    return tree(nodes, w, h, bw=56, bh=46, fs=24, aria='Complete tree of three binary variables with 8 leaves',
                levels=['', 'x_1', 'x_2', 'x_3'], pad=(50, 20, 20, 20))

# ---------------------------------------------------------------- section 1
def sec1():
    out = [opener(1, S1, p='2–4')]
    out.append(slide(S1, 'Integer decision variables', stage(grid('1fr 1fr',
        '<div>' + li('Many decisions are counts: radios, base stations, relays, links.') +
        li('Others are yes-or-no choices: build a link or not, switch a relay on or not.', True) +
        li('A plan that installs 2.6 base stations cannot be carried out.', True) +
        li('An <b>integer program</b> (IP) is a linear program (LP) in which some or all variables must be integers.', True) + '</div>' +
        '<div>' + illus('counts', 'A row of building sites: two whole cell towers linked to a data center, two empty sites, and a half-height tower crossed out in red', 420, style='margin:0 auto 18px;width:420px') + tbox('Integer variable', '<p>' + m('x_j\\in\\{0,1,2,\\dots\\}') + '. A count.</p>', sm=True) +
        tbox('Binary variable', '<p>' + m('y_j\\in\\{0,1\\}') + '. A yes-or-no choice: 1 means yes.</p>', f=True, style='margin-top:20px', sm=True) +
        tbox('Integrality requirement', '<p>The simplex method returns a corner. A corner may give a fractional value to a variable that must be an integer.</p>', True, True, 'margin-top:20px', sm=True) + '</div>',
        align='start')), 'Notes p. 2. Branch and bound, the method of this chapter, is the base of modern integer solvers.', '2'))
    out.append(slide(S1, 'The LP relaxation', stage(grid('1fr 760px',
        '<div>' + L('The <b>LP relaxation</b> is the same program with the integer conditions removed.') +
        M('\\begin{aligned}\\max\\ z&=x_1+5x_2\\\\x_1+10x_2&\\le 20\\\\x_1&\\le 2\\\\x_1,\\,x_2&\\ge 0\\ \\ (\\text{integer in the IP})\\end{aligned}', 40, 'f') +
        nstep(1, L('Every feasible integer plan is also feasible for the relaxation: the relaxed set is the larger one.', 32), mt=18) +
        nstep(2, M('z^{*}_{\\text{IP}}\\le z^{*}_{\\text{LP}}\\ \\ (\\max)', 40), 'the best over a larger set is at least as good', mt=14) +
        '</div>' + fig_round(0))), 'Notes p. 3. The dots are the integer points: filled when feasible, hollow when not. The ringed point is the relaxation optimum.', '3'))
    pan = panel('EXAMPLE', '<div>' + grid('auto 1fr', lp('z=x_1+5x_2', ['x_1+10x_2\\le 20', 'x_1\\le 2', 'x_1,\\,x_2\\ge 0,\\ \\text{integer}'], 24) +
                '<p class="gx">Relaxation optimum ' + m('(2,\\,1.8)') + ': ' + m('x_2=(20-2)/10=1.8') + ', ' + m('z=2+9=11') + '.</p>', gap=22) + '</div>',
                [('a', 'Round ' + m('x_2') + ' up. Is the point feasible?', True), ('b', 'Round ' + m('x_2') + ' down. What is z?', True),
                 ('c', 'Is the rounded-down point optimal?', True)], fig=fig_round(1, 540, 250))
    sol = solv('SOLUTION', [
        nstep(1, M('(2,2):\\ 2+10(2)=22>20', 38), 'row 1 fails: rounding up is infeasible', mt=0),
        nstep(2, M('(2,1):\\ 2+10(1)=12\\le 20,\\ \\ 2\\le 2', 38), 'both rows hold: feasible', mt=18),
        nstep(3, M('z=2+5(1)=7', 40), mt=18),
        nstep(4, L('No. The point (0, 2) is feasible and gives z = 10 &gt; 7. The next slide lists every integer point.', 30), mt=18)])
    out.append(example(S1, 'Rounding the relaxation optimum', 'Example', pan, sol, 'Notes p. 3. Common error: rounding the LP optimum and calling it optimal.', '3'))
    out.append(slide(S1, 'Listing the integer points', stage(grid('1fr 760px',
        '<div>' + L('List the integer points by the value of ' + m('x_2') + '. The objective grows with ' + m('x_1') + ', so take the largest ' + m('x_1^{\\max}=\\min(2,\\,20-10x_2)') + ':', 32) +
        nstep(1, M('x_2=0:\\ x_1\\le 2,\\ \\ z\\le 2', 38), 'take x₁ = 2', mt=14) +
        nstep(2, M('x_2=1:\\ x_1\\le 2,\\ \\ z=2+5=7', 38), 'x₁ + 10 ≤ 20 allows x₁ = 2') +
        nstep(3, M('x_2=2:\\ x_1\\le 20-20=0,\\ \\ z=10', 38), 'x₁ must be 0') +
        nstep(4, M('x_2\\ge 3:\\ x_1+30>20', 38), 'no feasible point') +
        ann('The integer optimum is (0, 2) with z* = 10. Rounding down gives only 7.', 'margin-top:10px', True) +
        '</div>' + fig_round(2, 660, 480))), 'Notes p. 3. The relaxation value 11 is an upper bound: 10 ≤ 11.', '3'))
    pan = panel('EXTRA EXAMPLE', given('', lp('z=4x_1+5x_2', ['3x_1+4x_2\\le 16', 'x_1\\le 3', 'x_1,\\,x_2\\ge 0,\\ \\text{integer}'], 26)),
                [('a', 'Find the relaxation optimum from the corners.', True), ('b', 'Round it up and down.', True), ('c', 'Find the integer optimum.', True)],
                fig=fig_rn2(540, 240))
    sol = solv('SOLUTION', [
        nstep(1, M('\\begin{aligned}&(0,0):0,\\ (3,0):12,\\ (0,4):20\\\\&(3,\\,1.75):\\ 12+8.75=20.75\\end{aligned}', 34), 'x₂ = (16 − 9)/4 = 1.75 on x₁ = 3', mt=0),
        nstep(2, M('(3,2):\\ 9+8=17>16;\\quad (3,1):\\ z=17', 34), 'up is infeasible, down is feasible', mt=14),
        nstep(3, M('x_1=0,1,2,3:\\ \\ x_2\\le 4,3,2,1', 34), 'largest x₂: (16 − 3x₁)/4 rounded down to an integer', mt=14),
        nstep(4, M('z=20,\\ 19,\\ 18,\\ 17\\ \\Rightarrow\\ z^{*}=20\\ \\text{at }(0,4)', 34), 'the best plan is at the other end of the region', mt=14)])
    out.append(example(S1, 'Rounding a second program', 'Extra example', pan, sol, 'Extra example, added. Rounding down is 17; the optimum 20 is three units away in x₁.'))
    out.append(slide(S1, 'Combinatorial explosion', stage(grid('1fr 700px',
        '<div>' + L('Full enumeration checks every candidate plan and keeps the best feasible one. Count the plans:', 32) +
        nstep(1, M('n\\ \\text{binary variables}:\\ \\ 2\\cdot2\\cdots2=2^{n}', 38), 'each variable doubles the number of plans', mt=14) +
        nstep(2, M('2^{20}=1\\,048\\,576>10^{6}', 38)) +
        nstep(3, M('2^{100}\\approx1.27\\times10^{30}>10^{30}', 38)) +
        nstep(4, M('n\\ \\text{variables with } k \\text{ values each}:\\ k^{n}', 38), 'general integers grow faster: k > 2') +
        '</div>' + bin_tree())), 'Notes p. 4. Three binary variables give 2³ = 8 leaves in the tree on the right.', '4'))
    pan = panel('EXTRA EXAMPLE', 'A computer checks one million plans per second.',
                [('a', 'How long does it take to list all plans of 40 binary variables?', True),
                 ('b', 'How many ways are there to give 10 radios to 10 channels, one each?', True),
                 ('c', 'How many plans have 3 integer variables with values 0 to 9?', True)])
    sol = solv('SOLUTION', [
        nstep(1, M('2^{40}=1\\,099\\,511\\,627\\,776\\approx1.1\\times10^{12}', 36), mt=0),
        nstep(2, M('\\frac{1.1\\times10^{12}}{10^{6}\\ /\\text{s}}=1.1\\times10^{6}\\ \\text{s}\\approx12.7\\ \\text{days}', 36), 'one day is 86 400 s', mt=16),
        nstep(3, M('10!=10\\cdot9\\cdots1=3\\,628\\,800', 36), '10 choices for channel 1, 9 for channel 2, and so on', mt=16),
        nstep(4, M('10\\cdot10\\cdot10=10^{3}=1000', 36), 'k = 10 values, n = 3 variables', mt=16)])
    out.append(example(S1, 'Counting plans', 'Extra example', pan, sol, 'Extra example, added. Adding one binary variable doubles the time.'))
    out.append(slide(S1, 'Summary', stage(grid('1fr 1fr',
        card('Integer program', L('Some variables must be integers. Binary variables model yes-or-no choices.', 34)) +
        card('Relaxation', L('Drop the integer conditions. Its optimum bounds the integer optimum.', 34), 'red') +
        card('Rounding', L('Rounding up can be infeasible. Rounding down can be far from optimal.', 34), 'gold') +
        card('Enumeration', L('Binary: ' + m('2^{n}') + '. k values each: ' + m('k^{n}') + '. One-to-one assignment: ' + m('n!') + '.', 32)), gap=32)), 'Summary of Section 1.', '2–4', 'dark'))
    return out

# ---------------------------------------------------------------- figures of section 2
def enum_tree(ring=None, w=1300, h=500):
    nodes = [dict(id=0, p=None, lines=['all'], st='')]
    k = 1; lvl1 = []
    for v in (1, 2, 3):
        nodes.append(dict(id=k, p=0, lines=[f'x_1 = {v}'], st='ring' if ring == v else '')); lvl1.append(k); k += 1
    lvl2 = []
    for par in lvl1:
        for v in (0, 1):
            nodes.append(dict(id=k, p=par, lines=[f'x_2 = {v}'])); lvl2.append(k); k += 1
    for par in lvl2:
        for v in (0, 1):
            nodes.append(dict(id=k, p=par, lines=[f'{v}'])); k += 1
    return tree(nodes, w, h, bw=86, bh=48, fs=23, aria='Complete enumeration tree of x1 in 1,2,3 and x2, x3 in 0,1',
                levels=['', '', '', 'x_3'], pad=(56, 16, 16, 16))

def small_tree(spec, w=700, h=440, bw=150, bh=72, fs=26, aria='Search tree'):
    return tree([dict(id=i, p=p, lines=l, st=s, reason=r, edge=e) for i, p, l, s, r, e in spec], w, h, bw=bw, bh=bh, fs=fs, aria=aria)

def visit_tree(order, label, w=560, h=380):
    nodes = []
    for i in range(7):
        nodes.append(dict(id=i, p=None if i == 0 else (i - 1) // 2, lines=[f'{i}', f'visit {order.index(i) + 1}']))
    return f'<div><p class="ann" style="text-align:center;margin-bottom:6px">{label}</p>' + tree(nodes, w, h, bw=112, bh=64, fs=23, aria=f'{label} visiting order on a seven-node tree') + '</div>'

# ---------------------------------------------------------------- section 2
def sec2():
    out = [opener(2, S2, p='5–15')]
    out.append(slide(S2, 'Branch and bound: the idea', stage(grid('1fr 700px',
        '<div>' + nstep(1, L('<b>Branch.</b> Split the set of plans into smaller sets. Each set is a node of a tree.', 34), f=False, mt=0) +
        nstep(2, L('<b>Bound.</b> For each node, compute a value that no feasible plan in it can beat.', 34)) +
        nstep(3, L('<b>Prune.</b> Drop a node that cannot hold a better plan than the best one found so far.', 34)) +
        ann('A dropped node removes its whole subtree. Its plans are ruled out without being listed.', 'margin-top:24px', True) + '</div>' +
        small_tree([(0, None, ['all plans'], '', None, None), (1, 0, ['y = 1', 'b = 12'], '', None, None), (2, 0, ['y = 0', 'b = 20'], 'pruned', 'cannot beat 15', None),
                    (3, 1, ['plan', 'z = 15'], 'inc', None, None), (4, 1, ['b = 13'], '', None, None)], aria='A small search tree of a minimization: one node pruned, one incumbent'))),
        'Notes p. 5. The tree grows only where a better plan may still be found.', '5'))
    out.append(slide(S2, 'Tree terms', stage(
        enum_tree(ring=2) +
        grid('1fr 1fr 1fr', tbox('Root and leaf', '<p>The root holds every plan. In this enumeration tree a leaf fixes every variable: one complete plan.</p>', sm=True) +
             tbox('Parent and child', '<p>A child adds one restriction to its parent; here it fixes one more variable. The ringed node x₁ = 2 is a child of the root.</p>', sm=True) +
             tbox('Bud node', '<p>A node that is not yet expanded and not yet ruled out. The search keeps a list of bud nodes.</p>', True, sm=True),
             gap=24, align='start', style='margin-top:14px'), 'justify-content:flex-start'),
        'Notes pp. 6–7. The tree enumerates x₁ ∈ {1, 2, 3} and x₂, x₃ ∈ {0, 1}; the leaf label is the value of x₃.', '6–7'))
    pan = panel('EXTRA EXAMPLE', 'The complete tree of the previous slide: ' + m('x_1\\in\\{1,2,3\\}') + ', ' + m('x_2,x_3\\in\\{0,1\\}') + '.',
                [('a', 'How many nodes does each level have?', True), ('b', 'How many nodes and leaves in total?', True),
                 ('c', 'How many leaves lie under the node ' + m('x_1=2') + '?', True)])
    sol = solv('SOLUTION', [
        nstep(1, M('1,\\quad 3,\\quad 3\\cdot2=6,\\quad 6\\cdot2=12', 38), 'each level multiplies by the number of values of its variable', mt=0),
        nstep(2, M('1+3+6+12=22\\ \\text{nodes},\\ \\ 12\\ \\text{leaves}', 38), 'leaves = plans = 3 · 2 · 2', mt=20),
        nstep(3, M('2\\cdot2=4\\ \\text{leaves}', 38), 'x₂ and x₃ are still free under it', mt=20)])
    out.append(example(S2, 'Counting the nodes of a tree', 'Extra example', pan, sol, 'Extra example, added. Pruning one node at level 1 removes 1 + 2 + 4 = 7 nodes.'))
    out.append(slide(S2, 'The bounding function', stage(grid('1fr 700px',
        '<div>' + tbox('Bound', '<p>A value that no plan in the node can beat. For a minimization: a lower bound on the cost. For a maximization: an upper bound on the profit.</p>', sm=True) +
        tbox('Incumbent', '<p>The best feasible plan found so far. Its value is ' + m('z_{\\text{inc}}') + '. N denotes a node.</p>', f=True, style='margin-top:16px', sm=True) +
        nstep(1, M('b(N)\\le \\text{cost of every feasible plan in } N', 34), 'the bound is optimistic (minimization)', mt=20) +
        nstep(2, M('b(N)\\ge z_{\\text{inc}}\\ \\Rightarrow\\ \\text{every feasible plan in } N\\ \\text{costs}\\ \\ge z_{\\text{inc}}', 32), 'chain the two inequalities: N holds nothing better', mt=14) +
        ann('Common error: a bound that is not optimistic. The search may then prune the node that holds the optimum.', 'margin-top:16px', True) +
        '</div>' + small_tree([(0, None, ['root', 'b = 15'], '', None, None), (1, 0, ['node 1', 'b = 20'], 'inc', None, None),
                               (2, 0, ['node 2', 'b = 22'], 'pruned', '22 ≥ 20', None), (3, 0, ['node 3', 'b = 16'], 'ring', None, None)],
                              aria='A minimization with incumbent 20: node 2 with bound 22 is pruned, node 3 with bound 16 stays'), align='start')),
        'Notes p. 8. A strong bound is close to the true best value of the node, and so prunes more. Finding one is often problem-specific.', '8'))
    out.append(slide(S2, 'Branching', stage(grid('1fr 700px',
        '<div>' + L('Pick a free variable. Give each child one of its values, or one part of its range.', 34) +
        nstep(1, L('Binary ' + m('x_j') + ': two children, ' + m('x_j=1') + ' and ' + m('x_j=0') + '.', 32), mt=18) +
        nstep(2, L('General integer: one child per value, or two children with ' + m('x_j\\le v') + ' and ' + m('x_j\\ge v+1') + ', for an integer ' + m('v') + '.', 32)) +
        nstep(3, L('Order, by a heuristic (a fast rule with no guarantee): branch first on a variable in a tight constraint, one that holds with equality. Its children are often pruned early.', 32)) +
        '</div>' + small_tree([(0, None, ['node'], '', None, None), (1, 0, ['y = 1'], '', None, 'y = 1'), (2, 0, ['y = 0'], '', None, 'y = 0'),
                               (3, 1, ['x_1 = 0'], '', None, None), (4, 1, ['x_1 = 1'], '', None, None), (5, 1, ['x_1 = 2'], '', None, None)], bw=110,
                              aria='A binary variable gives two children; an integer variable with three values gives three'))),
        'Notes p. 9. Dakin’s rule in Section 7 is the two-range form for general integers.', '9'))
    out.append(slide(S2, 'Node selection', stage(
        grid('1fr 1fr', visit_tree([0, 1, 2, 3, 4, 5, 6], 'Breadth-first') + visit_tree([0, 1, 3, 4, 2, 5, 6], 'Depth-first'), gap=40) +
        grid('1fr 1fr 1fr', tbox('Depth-first', '<p>Expand a deepest bud node, left child first. Reaches a complete plan early, keeps few nodes open, and a child LP can reuse its parent’s final simplex basis (warm start).</p>', sm=True) +
             tbox('Breadth-first', '<p>Expand the oldest bud node, level by level. Keeps many nodes open; rarely used on large problems.</p>', sm=True) +
             tbox('Best-first', '<p>Expand the bud node with the best bound. Often expands the fewest nodes when the bounds are strong.</p>', True, sm=True),
             gap=24, align='start', style='margin-top:10px'), 'justify-content:flex-start'),
        'Notes pp. 10–11. A warm start reuses the parent’s final simplex basis: the child differs by one bound.', '10–11'))
    bds = [10, 14, 12, 16, 15, 13, 18]
    tr = tree([dict(id=i, p=None if i == 0 else (i - 1) // 2, lines=[f'{i}', f'b = {bds[i]}']) for i in range(7)], 540, 290, bw=100, bh=56, fs=21, pad=(10, 10, 10, 10),
              aria='Seven-node tree of a minimization with bounds 10, 14, 12, 16, 15, 13, 18')
    pan = panel('EXTRA EXAMPLE', 'A minimization. All seven nodes are visited; none is pruned. Their bounds are shown in the tree.',
                [('a', 'Give the breadth-first and the depth-first order.', True), ('b', 'Give the best-first order.', True)], fig=tr)
    sol = solv('SOLUTION', [
        nstep(1, M('\\text{breadth: }0,1,2,3,4,5,6', 36), 'level by level, left to right', mt=0),
        nstep(2, M('\\text{depth: }0,1,3,4,2,5,6', 36), 'down the left branch first', mt=16),
        nstep(3, L('Best-first: start at 0. Bud nodes 1 (14) and 2 (12): take 2. Bud 1, 5, 6 with 14, 13, 18: take 5. Then 1 (14), 4 (15), 3 (16), 6 (18).', 30), mt=16),
        nstep(4, M('\\text{best: }0,2,5,1,4,3,6', 36), 'smallest bound first among the bud nodes', mt=16)])
    out.append(example(S2, 'Three orders on one tree', 'Extra example', pan, sol, 'Extra example, added. A child is a bud node only after its parent is expanded.'))
    out.append(slide(S2, 'Pruning an infeasible node', stage(grid('1fr 700px',
        '<div>' + L('Prune a node when no completion of it can meet some constraint. Example, binary variables:', 32) +
        M('-10x_1-5x_2+6x_3+4x_4\\ge 0', 40, 'f') +
        nstep(1, L('At node (1, 1, ?, ?) the fixed part is ' + m('-10-5=-15') + '.', 32), mt=16) +
        nstep(2, L('The free part is largest when ' + m('x_j=1') + ' for a positive coefficient and ' + m('x_j=0') + ' otherwise: ' + m('6+4=10') + '.', 32)) +
        nstep(3, M('\\text{largest left side}=-15+10=-5<0', 38), 'no completion reaches 0') +
        ann('So the node is pruned. Its 4 leaves are never listed.', 'margin-top:14px', True) + '</div>' +
        small_tree([(0, None, ['(1,?,?,?)'], '', None, None), (1, 0, ['(1,1,?,?)'], 'pruned', 'left side ≤ −5 < 0', 'x_2 = 1'),
                    (2, 0, ['(1,0,?,?)'], 'ring', None, 'x_2 = 0')], aria='Node (1,1,?,?) is pruned because the constraint cannot reach 0'))),
        'Notes p. 12. The test needs no LP: it only adds the coefficients that can help.', '12'))
    pan = panel('EXTRA EXAMPLE', 'Binary variables. Test each node: can some completion still meet the constraint?',
                [('a', m('-10x_1-5x_2+6x_3+4x_4\\ge 0') + ' at (1, 0, ?, ?).', True), ('b', m('3x_1-4x_2+2x_3-x_4\\ge 4') + ' at (0, 1, ?, ?).', True),
                 ('c', 'The constraint of (b) at (1, 0, ?, ?).', True)])
    sol = solv('SOLUTION', [
        nstep(1, M('-10+0+6+4=0\\ge 0', 38), 'reached at x₃ = x₄ = 1: keep the node', mt=0),
        nstep(2, M('0-4+2+0=-2<4', 38), 'x₃ = 1 helps, x₄ = 0 is best: prune', mt=20),
        nstep(3, M('3-0+2+0=5\\ge 4', 38), 'keep the node', mt=20),
        nstep(4, L('A free variable with a positive coefficient is set to 1. Any other free variable is set to 0.', 30), mt=20)])
    out.append(example(S2, 'Infeasibility tests', 'Extra example', pan, sol, 'Extra example, added. A kept node is not yet feasible; it only may become feasible.'))
    out.append(slide(S2, 'Pruning by bound', stage(
        L('A node is pruned when its bound is no better than the incumbent.', 36) +
        nstep(1, M('\\text{minimization: prune if } b(N)\\ge z_{\\text{inc}}', 42), mt=22) +
        nstep(2, M('\\text{maximization: prune if } b(N)\\le z_{\\text{inc}}', 42)) +
        nstep(3, L('Why “no better” and not “worse”: a plan of the same value would not improve the incumbent. A tie is pruned too.', 34)) +
        nstep(4, L('The bound must be optimistic, so that no descendant can beat it. Then no descendant can beat the incumbent.', 34)) +
        ann('Strong bounds can remove large subtrees. A tie is pruned when one optimal plan is enough.', 'margin-top:20px', True), 'justify-content:flex-start'),
        'Notes p. 13. A node whose bound equals the incumbent cannot improve it, so it is dropped as well.', '13'))
    out.append(slide(S2, 'Fathoming and the incumbent', stage(grid('1fr 700px',
        '<div>' + tbox('Fathomed node', '<p>A node whose bounding solution, the solution of its relaxation that gives ' + m('b(N)') + ', meets every constraint of the original problem.</p>', sm=True) +
        nstep(1, L('For a minimization: the bounding solution costs ' + m('b(N)') + ', and every plan in N costs at least ' + m('b(N)') + '.', 32), mt=18) +
        nstep(2, L('It is itself a plan of N. So it is the best plan of N, and N needs no branching.', 32)) +
        nstep(3, L('If it beats the incumbent, it becomes the new incumbent. Otherwise it is dropped.', 32)) +
        '</div>' + small_tree([(0, None, ['root', 'b = 15'], '', None, None), (1, 0, ['node 1', 'b = 20'], 'pruned', 'feasible, 20', None),
                               (2, 0, ['node 2', 'b = 18'], 'inc', 'feasible, 18', None), (3, 0, ['node 3', 'b = 19'], 'pruned', '19 ≥ 18', None)],
                              aria='Nodes 1 and 2 end in complete plans; the cheaper one, 18, is the incumbent; node 3 is pruned'), align='start')),
        'Notes p. 14. Fathoming saves the branching below a node whose relaxed solution is already a valid plan.', '14'))
    out.append(slide(S2, 'Termination', stage(
        L('Stop when no bud node is left. If an incumbent exists, it is optimal; if none exists, the problem is infeasible. The reason:', 34) +
        nstep(1, L('Every plan lies under some node of the final tree that was pruned or fathomed.', 34), mt=20) +
        nstep(2, L('A node pruned as infeasible holds no plan.', 34)) +
        nstep(3, L('A node pruned by bound holds no plan better than the incumbent of that moment, and the incumbent only improves.', 34)) +
        nstep(4, L('A fathomed node holds no plan better than its own solution, which was compared with the incumbent.', 34)) +
        tbox('Condition', '<p>The argument needs optimistic bounds, and children that together hold every feasible plan of their parent. Then the result is exact. Often most plans are never listed; in the worst case the tree is complete.</p>', True, True, 'margin-top:20px', sm=True),
        'justify-content:flex-start'), 'Notes p. 15.', '15'))
    out.append(slide(S2, 'Summary', stage(grid('1fr 1fr 1fr',
        card('Tree', L('Root, child, leaf, bud. A node restricts some variables.', 32)) +
        card('Bound', L('Optimistic: lower for a minimization, upper for a maximization.', 32), 'red') +
        card('Branch', L('Two children for a binary; values or ranges for an integer.', 32), 'gold') +
        card('Select', L('Depth-first, breadth-first or best-first.', 32)) +
        card('Prune', L('Infeasible, or bound no better than the incumbent. Fathom a node whose bounding solution is feasible.', 30), 'red') +
        card('Stop', L('No bud node left: the incumbent, if any, is optimal.', 32), 'gold'), gap=26)), 'Summary of Section 2.', '5–15', 'dark'))
    return out
