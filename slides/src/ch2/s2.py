"""Ch. 2 deck, part 2: Section 3 (the graphical method)."""
from lib import *
import vis
from s1 import MIX, MIXC, mix_fig

E3 = 'The Graphical Method'
ZMIX = lambda p: 15 * p[0] + 10 * p[1]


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

    s.append(slide('The optimum lies on the boundary', E3, '''  <div style="display:grid;grid-template-columns:1fr 1fr;gap:70px;align-items:start">
   <div>''' + lead('Write $z=\\mathbf c^{\\mathsf T}\\mathbf x=c_1x_1+c_2x_2$ with $\\mathbf c=(c_1,c_2)\\ne\\mathbf 0$. Take a point $\\mathbf x$ strictly inside the region.')
        + lead('A short step $t\\,\\mathbf c$ from $\\mathbf x$ stays in the region for a small $t>0$.', 'margin-top:20px', f=True)
        + lead('The step changes $z$ by', 'margin-top:20px', f=True)
        + M('\\begin{aligned}\\mathbf c^{\\mathsf T}(\\mathbf x+t\\mathbf c)-\\mathbf c^{\\mathsf T}\\mathbf x&=t\\,\\mathbf c^{\\mathsf T}\\mathbf c\\\\&=t\\,(c_1^2+c_2^2)>0\\end{aligned}', 44, 'margin-top:10px', f=True) + '''</div>
   <div class="f">''' + lead('So an inside point is never optimal for a maximization.')
        + tbox('Result', lead('When $\\mathbf c\\neq\\mathbf 0$, every optimal point lies on the boundary of the feasible region.', 'font-size:34px'), style='margin-top:26px')
        + ann('if $\\mathbf c=\\mathbf 0$, every feasible point has $z=0$ and is optimal', 'margin-top:18px') + '''</div>
  </div>''', p='15', aside='For a minimization step in the direction −c instead.'))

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

    s.append(slide('Why some corner is optimal', E3, '''  <div style="display:grid;grid-template-columns:1fr 1fr;gap:70px;align-items:start">
   <div>''' + lead('Assume an optimum exists, with value $z^{*}$, and $\\mathbf c\\ne\\mathbf 0$.')
        + nstep(1, None, 'Every optimal point lies on the line $\\mathbf c^{\\mathsf T}\\mathbf x=z^{*}$, and no feasible point lies beyond it.', html_=lead('The optimal points are the part of the region on the line $\\mathbf c^{\\mathsf T}\\mathbf x=z^{*}$.', 'font-size:36px'), top=26)
        + nstep(2, None, 'the region is convex: it holds the segment between any two of its points', html_=lead('That part is one point, one segment or one ray (half-line) of the boundary.', 'font-size:36px'), top=26) + '''</div>
   <div>''' + nstep(3, None, 'with $x_1,x_2\\ge0$ the region holds no whole line, so the set cannot run on forever in both directions', html_=lead('A segment or a ray ends at a corner. A single point is a corner.', 'font-size:36px'), top=0)
        + nstep(4, None, None, html_=lead('So some corner lies among the optimal points.', 'font-size:36px'), top=40)
        + ann('If $\\mathbf c=\\mathbf 0$, every feasible point is optimal, corners included. Chapter 3 builds the simplex method on this idea.', 'margin-top:40px', f=True) + '''</div>
  </div>''', p='16', aside='A short argument for the corner-point principle in two variables.'))

    # all crossings
    f = mix_fig(label='The traffic-mix lines cross at eight points: five feasible corners and three infeasible crossings (0,4), (4,0), (2,3)')
    for p in MIXC:
        f.dot(*p)
    for p, l, dx, dy, an in (((0, 4), '(0, 4)', 18, 6, 'start'), ((4, 0), '(4, 0)', 12, -16, 'start'), ((2, 3), '(2, 3)', 14, -14, 'start')):
        f.dot(*p, kind='hollow', label=l, dx=dx, dy=dy, anchor=an, color=MUTED)
    s.append(slide('Finding all corners', E3, two(
        lead('The $m=3$ constraints and $n=2$ sign constraints give $m+n=5$ boundary lines: $x_1=0$, $x_2=0$, $x_1=2$, $x_2=3$, $x_1+x_2=4$.')
        + lead('Solve each pair of lines, then keep the crossings that satisfy every constraint.', 'margin-top:12px')
        + table(['pair', 'crossing', 'feasible?'], [
            ['$x_1=0,\\ x_2=0$', '$(0,0)$', 'yes'], ['$x_1=0,\\ x_2=3$', '$(0,3)$', 'yes'], ['$x_1=0,\\ x_1+x_2=4$', '$(0,4)$', 'no: $x_2>3$'],
            ['$x_2=0,\\ x_1=2$', '$(2,0)$', 'yes'], ['$x_2=0,\\ x_1+x_2=4$', '$(4,0)$', 'no: $x_1>2$'], ['$x_1=2,\\ x_2=3$', '$(2,3)$', 'no: $x_1+x_2=5$'],
            ['$x_1=2,\\ x_1+x_2=4$', '$(2,2)$', 'yes'], ['$x_2=3,\\ x_1+x_2=4$', '$(1,3)$', 'yes']], 'font-size:25px;line-height:1.12;margin-top:12px'),
        f.svg(), align='start'), p='16–18', aside='Two pairs are parallel and never cross: x1 = 0 with x1 = 2, and x2 = 0 with x2 = 3.'))

    s.append(slide('Evaluating the corners', E3, '''  <div style="display:grid;grid-template-columns:1fr 1fr;gap:70px;align-items:start">
   <div>''' + lead('Evaluate $z=15x_1+10x_2$ at the five feasible corners.')
        + table(['corner', '$z=15x_1+10x_2$'], [['$(0,0)$', '$15(0)+10(0)=0$'], ['$(2,0)$', '$15(2)+10(0)=30$'], ['$(2,2)$', '$15(2)+10(2)=\\R{50}$'],
                                                 ['$(1,3)$', '$15(1)+10(3)=45$'], ['$(0,3)$', '$15(0)+10(3)=30$']], 'font-size:34px;line-height:1.7;margin-top:20px') + '''</div>
   <div class="f">''' + lead('The largest value is $z^{*}=50$ at $(2,2)$, as the sliding line showed.')
        + tbox('Common error', lead('Checking the infeasible crossings too. $(2,3)$ gives $z=60$, but it breaks $x_1+x_2\\le4$.', 'font-size:32px'), style='margin-top:30px') + '''</div>
  </div>''', p='16', aside='Corner enumeration gives the same optimum as the graphical method.'))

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

    s.append(slide('Why a corner search is finite', E3, '''  <div style="display:grid;grid-template-columns:1fr 1fr;gap:70px;align-items:start">
   <div>''' + lead('In $n$ variables a corner is a <b>feasible</b> point where $n$ of the $m+n$ boundary lines (or planes) meet in a single point.', 'font-size:36px;line-height:1.2')
        + lead('Choose $n$ of them in at most $\\binom{m+n}{n}$ ways, so the number of corners is finite.', 'font-size:36px;line-height:1.2;margin-top:12px', f=True)
        + M('\\begin{aligned}\\text{traffic mix: }\\tbinom{5}{2}&=10\\ \\text{pairs}\\\\&\\to 8\\ \\text{crossings}\\ \\to\\ 5\\ \\text{corners}\\end{aligned}', 36, 'margin-top:12px', f=True)
        + vis.traffic_plot(MIXC, numbered=True) + '''</div>
   <div class="f">''' + lead('With $m=n=50$ the bound is')
        + M('\\binom{100}{50}\\approx 1.0\\times10^{29}', 46, 'margin-top:12px')
        + lead('Listing every corner is hopeless. The simplex method moves from a corner to a neighbouring corner along an edge.', 'margin-top:20px')
        + lead('No move makes $z$ worse. The search stops at a corner with no better neighbour, or finds that $z$ is unbounded.', 'margin-top:16px') + '''</div>
  </div>''', p='18', aside='In two variables a look at the figure is enough; large LPs need a systematic search.'))

    # unbounded
    UNB = [(-1, 1, '<=', 1), (1, -2, '<=', 2)]
    f = Fig((0, 5), (0, 4), label='An unbounded region between the lines −x1 + x2 = 1 and x1 − 2x2 = 2; z = x1 + x2 grows without limit')
    f.region(UNB)
    f.line(-1, 1, 1, label='−x_1 + x_2 = 1', at=(2.6, 3.6), dx=-14, dy=0, anchor='end')
    f.line(1, -2, 2, label='x_1 − 2x_2 = 2', at=(3.3, 0.65), dx=0, dy=40)
    f.iso((1, 1), 3, label='z = 3', at=(0.4, 2.6), dx=12, dy=-8, color=MUTED)
    f.arrow((2.6, 1.9), (3.5, 2.8), label='z → ∞', dx=10, dy=-6)
    f.dot(0, 0, label='(0, 0)', dx=14, dy=-14)
    s.append(slide('Unbounded linear programs', E3, two(
        lead('Maximize $z=x_1+x_2$ subject to')
        + M('\\begin{aligned}-x_1+x_2&\\le1\\\\x_1-2x_2&\\le2\\\\x_1,x_2&\\ge0\\end{aligned}', 40, 'margin-top:6px')
        + lead('Follow the ray $\\mathbf x(t)=(2+2t,\\ t)$, $t\\ge0$:', 'margin-top:16px', f=True)
        + M('\\begin{aligned}-x_1+x_2&=-2-t\\le1\\ \\checkmark\\\\x_1-2x_2&=2\\le2\\ \\checkmark\\\\z&=2+3t\\to\\infty\\end{aligned}', 42, 'margin-top:10px', f=True)
        + lead('No iso-profit line is the last. The LP is <span class="term">unbounded</span> and has no optimum.', 'margin-top:18px', f=True),
        f.svg(f=True)), p='16', aside='Minimizing the same z over the same region gives (0,0) with z = 0: an unbounded region need not give an unbounded LP.'))

    # infeasible
    INF = [(1, 1, '<=', 2), (1, 2, '>=', 6)]
    f = Fig((0, 6.4), (0, 4), label='The half-planes x1 + x2 ≤ 2 and x1 + 2x2 ≥ 6 do not meet in the first quadrant')
    f.region([INF[0]], fill=PALE)
    f.region([INF[1]], fill='#F6E3A1')
    f.line(1, 1, 2, label='x_1 + x_2 = 2', at=(1.5, 0.5), dx=12, dy=-4)
    f.line(1, 2, 6, label='x_1 + 2x_2 = 6', at=(4.2, 0.9), dx=10, dy=-6)
    s.append(slide('Infeasible linear programs', E3, two(
        lead('Constraints $x_1+x_2\\le 2$ and $x_1+2x_2\\ge 6$ with $x_1,x_2\\ge0$.')
        + lead('For any point with $x_1\\ge0$ and $x_1+x_2\\le2$:', 'margin-top:22px', f=True)
        + M('\\begin{aligned}x_1+2x_2&\\le 2x_1+2x_2 &&\\text{uses } x_1\\ge0\\\\&=2(x_1+x_2)\\le 4 &&\\text{uses the first row}\\end{aligned}', 40, 'margin-top:10px', f=True)
        + lead('Since $4<6$, the second row fails. No point is feasible: the LP is <span class="term">infeasible</span>.', 'margin-top:20px', f=True),
        f.svg(f=True)), p='6, 12', aside='The two shaded half-planes have no common point with x ≥ 0.'))

    # graphical minimization (1/3)-(3/3)
    MINX = [(1, 1, '>=', 4), (1, 3, '>=', 6)]

    def min_fig(solved, lab):
        f = Fig((0, 7), (0, 5), label=lab)
        f.region(MINX)
        f.line(1, 1, 4, label='x_1 + x_2 = 4', at=(0.6, 3.4), dx=0, dy=-13, anchor='middle', rot=True)
        f.line(1, 3, 6, label='x_1 + 3x_2 = 6', at=(4.6, 0.47), dx=0, dy=-16, anchor='middle', rot=True)
        if solved:
            f.iso((3, 2), 8, label='z = 8', at=(1.0, 2.5), dx=-20, dy=0, anchor='end')
            f.iso((3, 2), 11, label='z = 11', at=(2.4, 1.9), dx=12, dy=-4, color=MUTED)
        f.dot(0, 4, 'opt' if solved else 'corner', '(0, 4)', dx=-12, dy=-26, anchor='end')
        f.dot(3, 1, label='(3, 1)', dx=14, dy=-14)
        f.dot(6, 0, label='(6, 0)', dx=10, dy=-14)
        return f.svg()

    G = 'Minimize $z=3x_1+2x_2$ subject to $x_1+x_2\\ge4$, $\\ x_1+3x_2\\ge6$, $\\ x_1,x_2\\ge0$.'
    s.append(example('A graphical minimization', E3, 'Extra example · part (a)', G,
                     [('a', 'Draw both constraints and find the allowed side of each.', True), ('b', 'Find the corners of the region.', False), ('c', 'Find the optimal plan.', False)],
                     'SOLUTION (a)', [
                         nstep(1, '\\begin{aligned}x_1+x_2=4&:\\ (4,0),\\ (0,4)\\\\x_1+3x_2=6&:\\ (6,0),\\ (0,2)\\end{aligned}', 'intercepts: set $x_2=0$, then $x_1=0$', 42, top=0),
                         nstep(2, '(0,0):\\quad 0\\not\\ge4,\\quad 0\\not\\ge6', 'the origin breaks both rows'),
                         nstep(3, None, None, html_=lead('So each allowed side is the side <b>away</b> from the origin. The region has no upper edge.', 'font-size:34px')),
                     ], p='12–16', aside='Both constraints are of the ≥ type.'))
    s.append(example('A graphical minimization', E3, 'Extra example · part (b)', G,
                     [('a', 'Draw both constraints and find the allowed side of each.', False), ('b', 'Find the corners of the region.', True), ('c', 'Find the optimal plan.', False)],
                     'SOLUTION (b)', [
                         nstep(4, '\\begin{aligned}x_1=0&:\\ x_2\\ge4,\\ x_2\\ge2\\ \\Rightarrow\\ (0,4)\\\\x_2=0&:\\ x_1\\ge4,\\ x_1\\ge6\\ \\Rightarrow\\ (6,0)\\end{aligned}', 'on an axis the larger lower bound counts', 40, top=0),
                         nstep(5, '\\begin{aligned}(x_1+3x_2)-(x_1+x_2)&=6-4\\\\2x_2&=2\\ \\Rightarrow\\ x_2=1\\\\x_1&=4-x_2=4-1=3\\end{aligned}', 'the inner corner: subtract the first line from the second', 40),
                         nstep(6, None, None, html_=lead('Corners: $(0,4)$, $(3,1)$, $(6,0)$.', 'font-size:36px')),
                     ], p='12–16', aside='The intercepts (0,2) and (4,0) each break one row, so they are not corners.'))
    s.append(example('A graphical minimization', E3, 'Extra example · part (c)', G,
                     [('a', 'Draw both constraints and find the allowed side of each.', False), ('b', 'Find the corners of the region.', False), ('c', 'Find the optimal plan.', True)],
                     'SOLUTION (c)', [
                         nstep(7, '\\begin{aligned}z(0,4)&=3(0)+2(4)=8\\\\z(3,1)&=3(3)+2(1)=11\\\\z(6,0)&=3(6)+2(0)=18\\end{aligned}', None, 40, top=0),
                         nstep(8, '\\mathbf x^{*}=(0,4),\\quad z^{*}=\\R{8}', 'with $x_1,x_2\\ge0$: $z=2(x_1+x_2)+x_1\\ge2(4)+0=8$, and $(0,4)$ reaches $8$', 44),
                     ], p='12–16', aside='Check: 0 + 4 = 4 ≥ 4 and 0 + 12 = 12 ≥ 6.'))
    s.append(slide('A graphical minimization', E3, two(
        lead('The iso-cost lines $3x_1+2x_2=z$ have slope $-1.5$.')
        + lead('For a minimization, slide the line towards <b>smaller</b> $z$. Here the costs are positive, so that is towards the origin.', 'margin-top:18px', f=True)
        + lead('The last point of the region it touches is the corner $(0,4)$, with $z^{*}=8$.', 'margin-top:18px', f=True)
        + lead('<b>Check.</b> $0+4=4\\ge4$ and $0+3(4)=12\\ge6$.', 'margin-top:18px', f=True)
        + ann('the line $z=8$ is steeper than the edge $x_1+x_2=4$, so it touches only at $(0,4)$', 'margin-top:12px', f=True),
        min_fig(True, 'Minimization region with corners (0,4), (3,1), (6,0); the iso-cost line z = 8 touches at (0,4)')),
        p='12–16', kind='tint', st='Extra example · the picture', aside='The region is unbounded, yet the minimum is finite.'))

    # spectrum model solved graphically
    SP = [(1, 1, '<=', 10), (1, 0, '<=', 6), (2, 1, '<=', 14)]
    SPC = [(0, 0), (6, 0), (6, 2), (4, 6), (0, 10)]
    f = Fig((0, 11), (0, 11), xstep=2, ystep=2, label='Spectrum model region with corners (0,0), (6,0), (6,2), (4,6), (0,10); the line z = 24 touches at (4,6)')
    f.region(SP)
    f.line(1, 1, 10, label='x_1 + x_2 = 10', at=(7.6, 2.4), dx=12, dy=-14)
    f.line(1, 0, 6, label='x_1 = 6', at=(6, 11), dx=10, dy=34)
    f.line(2, 1, 14, label='2x_1 + x_2 = 14', at=(5.25, 3.5), dx=-20, dy=0, anchor='end')
    f.iso((3, 2), 24, label='z = 24', at=(1.13, 10.3), dx=0, dy=30, anchor='middle', rot=True)
    for p in SPC:
        f.dot(*p, kind='opt' if p == (4, 6) else 'corner')
    f.note(4, 6, '(4, 6)', dx=18, dy=-10, color=RED)
    f.note(6, 2, '(6, 2)', dx=-14, dy=6, anchor='end')
    s.append(example('Sharing spectrum, solved graphically', E3, 'Extra example',
                     '$\\max z=3x_1+2x_2$ subject to $x_1+x_2\\le10$, $x_1\\le6$, $2x_1+x_2\\le14$, $x_1,x_2\\ge0$.',
                     [('a', 'Find the corners of the region.', True), ('b', 'Find the optimal plan.', True)],
                     'SOLUTION', [
                         nstep(1, 'x_1=6:\\ \\ x_2=14-2(6)=2\\ \\Rightarrow\\ (6,2)', 'licence line meets the power line', 38, top=0),
                         nstep(2, '\\begin{aligned}(2x_1+x_2)-(x_1+x_2)&=14-10\\ \\Rightarrow\\ x_1=4\\\\x_2&=10-4=6\\end{aligned}', 'spectrum line meets the power line: subtract the rows', 34, top=16),
                         nstep(3, '\\begin{array}{c|ccccc}\\mathbf x&amp;(0,0)&amp;(6,0)&amp;(6,2)&amp;(4,6)&amp;(0,10)\\\\\\hline z&amp;0&amp;18&amp;22&amp;\\R{24}&amp;20\\end{array}'.replace('&amp;', '&'), 'axes: $x_2=0$ gives $x_1\\le\\min(10,6,7)=6$; $x_1=0$ gives $x_2\\le\\min(10,14)=10$', 32, top=16),
                         nstep(4, '\\mathbf x^{*}=(4,6),\\quad z^{*}=\\R{24}', 'better than the plan $(6,2)$, $z=22$, from filling service 1 first', 42, top=26),
                     ], p='12–18', long=True, aside='The optimum uses all the spectrum and all the power.'))
    s.append(slide('Sharing spectrum, solved graphically', E3, two(
        lead('The iso-profit lines $3x_1+2x_2=z$ have slope $-1.5$.')
        + lead('The spectrum edge has slope $-1$ and the power edge has slope $-2$.', 'margin-top:18px', f=True)
        + lead('The iso-profit slope lies between them, so the line last touches the region where the two edges meet: $(4,6)$.', 'margin-top:18px', f=True)
        + M('z^{*}=3(4)+2(6)=\\R{24}', 48, 'margin-top:18px', f=True),
        f.svg()), p='12–18', kind='tint', st='Extra example · the picture', aside='The optimum uses all 10 MHz and all 14 W.'))

    s.append(summary((E3, 'Solving an LP in the plane'), [
        card('Feasible region', lead('Intersection of half-planes: convex, with straight edges. It may be unbounded or empty.', 'font-size:34px')),
        card('Iso-profit lines', M('x_2=\\tfrac{z}{c_2}-\\tfrac{c_1}{c_2}x_1', 42) + ann('for $c_2\\ne0$; parallel; slide them towards better $z$', 'margin-top:8px'), 'red'),
        card('Corner-point principle', lead('With $\\mathbf x\\ge\\mathbf0$: if an optimum exists, some corner is optimal. There are finitely many corners.', 'font-size:34px'), 'gold'),
        card('Special cases', lead('Multiple optima (parallel optimal edge), unbounded LP, infeasible LP.', 'font-size:34px')),
    ], p='12–18', aside='Summary of Section 3.'))
    return '\n'.join(s)
