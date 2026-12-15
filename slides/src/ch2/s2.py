"""Ch. 2 deck, part 2: Section 3 (the graphical method)."""
from lib import *
import vis
from s1 import MIX, MIXC, mix_fig

E3 = 'The Graphical Method'


def build():
    s = []
    s.append(opener(3, E3, ['Half-planes', 'Feasible region', 'Iso-profit lines', 'Corner points', 'Multiple optima'], '12–18',
                    'With two variables a linear program can be drawn and solved in the plane.'))

    # half-plane
    f = Fig((0, 4.6), (0, 4.6), label='The line x1 + x2 = 4 through (4,0) and (0,4); the side with the origin is shaded')
    f.region([(1, 1, '<=', 4)])
    f.line(1, 1, 4, label='x_1 + x_2 = 4', at=(3.15, 0.85), dx=18, dy=0)
    f.dot(4, 0, label='(4, 0)', dx=12, dy=-16)
    f.dot(0, 4, label='(0, 4)', dx=18, dy=6)
    f.dot(0, 0, 'cur', 'test point', dx=18, dy=-16)
    s.append(slide('A constraint as a half-plane', E3, two(
        lead('With two variables, each linear inequality keeps one side of a line: a <span class="term">half-plane</span>.')
        + lead('<b>Step 1.</b> Draw the line where the constraint holds with equality. For $x_1+x_2\\le4$ use its two intercepts:', 'margin-top:26px', f=True)
        + M('\\begin{aligned}x_2=0&\\ \\Rightarrow\\ x_1=4\\\\x_1=0&\\ \\Rightarrow\\ x_2=4\\end{aligned}', 44, 'margin-top:10px', f=True)
        + lead('<b>Step 2.</b> Test a point off the line, such as the origin:', 'margin-top:26px', f=True)
        + M('0+0\\le 4\\ \\checkmark', 44, 'margin-top:8px', f=True) + ann('so the side holding the origin is allowed', 'margin-top:4px', f=True),
        f.svg(f=True)), p='12', aside='Constraint x1 + x2 ≤ 4 of the traffic-mix model.'))

    # feasible region
    f = mix_fig(label='Feasible region of the traffic-mix model: a pentagon with corners (0,0), (2,0), (2,2), (1,3), (0,3)')
    for p in MIXC:
        f.dot(*p)
    f.note(0.12, 1.4, 'feasible region', size=30, color=NAVY, weight=700)
    s.append(slide('The feasible region', E3, two(
        lead('The <span class="term">feasible region</span> is the set of points that satisfy every constraint.')
        + lead('It is the intersection of all the half-planes:', 'margin-top:18px')
        + M('\\{x_1\\le2\\}\\cap\\{x_2\\le3\\}\\cap\\{x_1+x_2\\le4\\}\\cap\\{x_1,x_2\\ge0\\}', 38, 'margin-top:14px')
        + lead('Here it is the shaded polygon with five corners.', 'margin-top:30px', f=True)
        + lead('An optimal point lies in this region. The next slides show that it lies on its edge.', 'margin-top:18px', f=True),
        f.svg()), p='12', aside='The shaded area holds the feasible points of the traffic-mix model.'))

    # searching
    s.append(slide('Searching for the optimum', E3, '''  <div style="display:grid;grid-template-columns:1fr 1fr;gap:70px;align-items:start">
   <div>''' + tbox('Naive search', lead('Try many feasible points and keep the one with the largest $z$.', 'font-size:34px'))
        + lead('Testing every feasible point never ends: there are infinitely many. Testing a finite sample may miss the best one.', 'margin-top:28px', f=True) + '''</div>
   <div class="f">''' + tbox('Use the geometry', lead('Draw the points that share one value of $z$. These are straight lines.', 'font-size:34px'), green=True)
        + lead('An <span class="term">iso-profit line</span> is the set of points with the same $z$. A larger $z$ means a higher profit (here, revenue).', 'margin-top:28px')
        + ann('for a minimization it is called an iso-cost line', 'margin-top:10px') + '''</div>
  </div>''', p='13', aside='Iso means equal: an iso-profit line has equal profit along it.'))

    # iso-profit lines
    f = mix_fig(label='Traffic-mix region with dashed iso-profit lines z = 20, 30, 40 and 50, all parallel')
    for z, lab, y in ((20, 'z = 20', 0.5), (30, 'z = 30', 1.3), (40, 'z = 40', 2.2), (50, 'z = 50', 3.7)):
        f.iso((15, 10), z, label=lab, at=((z - 10 * y) / 15, y), dx=0, dy=-10, anchor='middle', size=26, rot=True)
    f.arrow((2.6, 3.4), (3.3, 3.87), label='larger z', dx=-40, dy=-16)
    s.append(slide('Iso-profit lines', E3, two(
        lead('Fix a value of $z$ and solve for $x_2$:')
        + M('\\begin{aligned}15x_1+10x_2&=z\\\\10x_2&=z-15x_1 &&\\text{subtract }15x_1\\\\x_2&=\\tfrac{z}{10}-1.5\\,x_1 &&\\text{divide by }10\\end{aligned}', 42, 'margin-top:12px')
        + lead('The slope is $-15/10=-1.5$ for every $z$. All iso-profit lines are <b>parallel</b>.', 'margin-top:24px', f=True)
        + lead('A larger $z$ raises the intercept $z/10$: the line moves up and to the right.', 'margin-top:16px', f=True),
        f.svg(f=True)), p='14', aside='Only the intercept changes with z; the slope stays −1.5.'))

    # sliding
    f = mix_fig(label='The iso-profit line z = 50 touches the region only at the corner (2,2); z = 60 misses the region',
                sum_lab=dict(at=(3.5, 0.75), dx=12, dy=0, size=26))
    f.iso((15, 10), 50, label='z = 50', at=(3.1, 0.35), dx=-24, dy=0, anchor='end', size=26)
    f.iso((15, 10), 60, label='z = 60', at=(2.4, 2.4), dx=12, dy=0, color=MUTED, size=26)
    f.dot(2, 2, 'opt', '(2, 2)', dx=-18, dy=36, anchor='end')
    s.append(slide('Sliding the line to the optimum', E3, two(
        lead('<b>Graphical method.</b>')
        + lead('1. Draw the feasible region.', 'margin:12px 0 0 30px') + lead('2. Draw one iso-profit line.', 'margin:8px 0 0 30px')
        + lead('3. Slide it in the direction of larger $z$ until it is about to leave the region.', 'margin:8px 0 0 30px')
        + lead('4. The last point it touches is optimal.', 'margin:8px 0 0 30px')
        + M('\\mathbf x^{*}=(2,2),\\quad z^{*}=15(2)+10(2)=\\R{50}', 46, 'margin-top:30px', f=True)
        + ann('no feasible point does better: $z=10(x_1+x_2)+5x_1\\le 10(4)+5(2)=50$', 'margin-top:8px', f=True),
        f.svg(f=True)), p='15', aside='The bound uses x1 + x2 ≤ 4 and x1 ≤ 2; the plan (2, 2) reaches it.'))

    # corner-point principle
    f = mix_fig(label='The five corners of the traffic-mix region with their z values; (2,2) with z = 50 is starred')
    lab = {(0, 0): ('(0,0): 0', 14, -14, 'start'), (2, 0): ('(2,0): 30', 14, -14, 'start'), (2, 2): ('(2,2): 50', 16, -4, 'start'),
           (1, 3): ('(1,3): 45', 14, -14, 'start'), (0, 3): ('(0,3): 30', 14, 40, 'start')}
    for p in MIXC:
        t, dx, dy, an = lab[p]
        f.dot(*p, kind='opt' if p == (2, 2) else 'corner', label=t, dx=dx, dy=dy, anchor=an)
    s.append(slide('The corner-point principle', E3, two(
        lead('In two variables, a <span class="term">corner point</span> (vertex) is a point of the region where two constraint lines cross.')
        + tbox('Corner-point principle', lead('If an LP with $x_1,\\dots,x_n\\ge0$ has an optimal solution, at least one corner point is optimal.', 'font-size:34px'), style='margin-top:30px', f=True)
        + lead('So it is enough to check the corners. This idea is the basis of the simplex method.', 'margin-top:30px', f=True),
        f.svg(f=True)), p='16', aside='Both conditions matter: an infeasible or unbounded LP has no optimum, and a region without corners (free variables) can have optima but no corner.'))

    # multiple optima
    f = mix_fig(label='Objective 10x1 + 10x2: the iso-profit line z = 40 lies along the edge from (1,3) to (2,2)')
    f.iso((10, 10), 20, label='z = 20', at=(0.7, 1.3), dx=0, dy=-10, anchor='middle', rot=True)
    f.iso((10, 10), 30, label='z = 30', at=(1.0, 2.0), dx=0, dy=-10, anchor='middle', rot=True)
    f.seg((1, 3), (2, 2), RED, 9, top=True)
    f.dot(1, 3, 'opt', '(1, 3)', dx=14, dy=-14)
    f.dot(2, 2, 'opt', '(2, 2)', dx=18, dy=-10)
    f.note(2, 2.45, 'z = 40', dx=14, dy=0, color=RED, size=30)
    s.append(slide('Multiple optima', E3, two(
        lead('Change the objective to $z=10x_1+10x_2$. Its iso-profit lines have slope $-10/10=-1$.')
        + lead('The edge $x_1+x_2=4$ also has slope $-1$. The last line to touch the region lies along this edge.', 'margin-top:18px', f=True)
        + M('\\begin{aligned}z(1,3)&=10(1)+10(3)=40\\\\z(2,2)&=10(2)+10(2)=40\\end{aligned}', 44, 'margin-top:16px', f=True)
        + lead('Every point of the edge, such as $(1.5,2.5)$, gives $z^{*}=40$: infinitely many optimal solutions.', 'margin-top:18px', f=True),
        f.svg(f=True)), p='17', aside='A simplex-based solver reports one optimal corner, even when a whole edge is optimal.'))

    s.append(slide('When do multiple optima occur?', E3, '''  <div style="display:grid;grid-template-columns:1fr 1fr;gap:70px;align-items:start">
   <div>''' + lead('<b>Condition.</b> The iso-profit line is parallel to the edge where it <i>last</i> touches the region.')
        + M('-\\frac{c_1}{c_2}=-1\\ \\Rightarrow\\ c_1=c_2', 46, 'margin-top:16px') + ann('for the edge $x_1+x_2=4$ of the traffic-mix region; a maximization also needs $c_1=c_2>0$, so that $z$ grows towards that edge', 'margin-top:6px')
        + lead('A simplex-based solver reports one optimal corner. Two solvers can report different corners of the same optimal edge.', 'margin-top:26px', f=True) + '''</div>
   <div class="f">''' + vis.traffic_plot(MIXC) + tbox('Common error', lead('Matching slopes alone is not enough. Minimize $z=10x_1+10x_2$: the slope is the same, but the iso-cost line last touches the region at the origin only.', 'font-size:34px'))
        + M('\\min\\ 10x_1+10x_2:\\ \\ \\mathbf x^{*}=(0,0),\\ z^{*}=0', 34, 'margin-top:26px') + '''</div>
  </div>''', p='17', aside='Here one solver returned (2,2) and another returned (1,3); both have z = 40.'))

    s.append(summary((E3, 'Solving an LP in the plane'), [
        card('Feasible region', lead('Intersection of half-planes: convex, with straight edges. It may be unbounded or empty.', 'font-size:34px')),
        card('Iso-profit lines', M('x_2=\\tfrac{z}{c_2}-\\tfrac{c_1}{c_2}x_1', 42) + ann('for $c_2\\ne0$; parallel; slide them towards better $z$', 'margin-top:8px'), 'red'),
        card('Corner-point principle', lead('With $\\mathbf x\\ge\\mathbf0$: if an optimum exists, some corner is optimal. There are finitely many corners.', 'font-size:34px'), 'gold'),
        card('Multiple optima', lead('An objective parallel to an edge makes the whole edge optimal.', 'font-size:34px')),
    ], p='12–18', aside='Summary of Section 3.'))
    return '\n'.join(s)
