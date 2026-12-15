"""Ch. 2 deck, part 1: cover, contents, Section 1 (elements of a model), Section 2 (traffic-mix example)."""
from lib import *
import vis

E1, E2 = 'Elements of an Optimization Problem', 'The Traffic-Mix Example'

# the traffic-mix model, used across the deck
MIX = [(1, 0, '<=', 2), (0, 1, '<=', 3), (1, 1, '<=', 4)]
MIXC = [(0, 0), (2, 0), (2, 2), (1, 3), (0, 3)]


def mix_fig(lines=True, label='Feasible region of the traffic-mix model', sum_lab=None, **k):
    f = Fig((0, 4.6), (0, 4.6), label=label, **k)
    f.region(MIX)
    if lines:
        f.line(1, 0, 2, label='x_1 = 2', at=(2, 4.6), dx=10, dy=34)
        f.line(0, 1, 3, label='x_2 = 3', at=(3.3, 3), dx=0, dy=-12)
        # label of x1 + x2 = 4; a slide may move it off another line
        f.line(1, 1, 4, label='x_1 + x_2 = 4', **(sum_lab or dict(at=(3.15, 0.85), dx=18, dy=0)))
    return f


def build():
    s = []
    # ---------------------------------------------------------------- cover
    s.append('''<section class="slide cover" data-p="1">
 <div style="flex:1;display:grid;grid-template-columns:1fr auto;align-items:center">
  <div>
   <p class="cv-eb">EE 512 &nbsp;•&nbsp; Optimization for Communication Networks</p>
   <svg width="200" height="8" aria-label="Accent rule" style="display:block;margin:36px 0 52px"><rect width="200" height="8" fill="#C8102E"/></svg>
   <p class="cv-ch">CHAPTER 2</p>
   <p class="cv-t" style="margin-top:18px">Introduction to<br>Linear Programming</p>
  </div>
  <p class="bignum">2</p>
 </div>
 <div class="cv-band"><p><b>Dr. Huseyin Ugur Yildiz</b> &nbsp;·&nbsp; reading: Chinneck, <i>Practical Optimization: A Gentle Introduction</i>, Chapter 2</p></div>
 <aside>Cover of the Chapter 2 deck.</aside>
</section>
''')
    s.append(slide('What this chapter covers', 'Contents', '''  <div class="toc" style="display:grid;grid-template-columns:1fr 1fr;gap:0 80px">
   <div><p><b>1</b>Elements of an Optimization Problem</p><p><b>2</b>The Traffic-Mix Example</p><p><b>3</b>The Graphical Method</p><p><b>4</b>Assumptions of Linear Programming</p></div>
   <div><p><b>5</b>Standard Form</p><p><b>6</b>Solvers and Good Practice</p><p><b>7</b>Home Exercise: A Meal Plan</p></div>
  </div>''', p='1', aside='The seven sections of the chapter.'))

    # ---------------------------------------------------------------- Section 1
    s.append(opener(1, E1, ['Variables', 'Objective', 'Constraints', 'Linear programs'], '2–8',
                    'What an optimization problem is made of, and when it is a linear program.'))

    # p.2: what optimization does; constrained versus unconstrained
    f = Fig((0, 6), (0, 5), w=640, h=520, xlabel='x', ylabel='f(x)', label='A curve f(x) with its peak at x = 4; the constraint x at most 2 moves the best point to x = 2')
    f.poly([(0, 0), (2, 0), (2, 5), (0, 5)], fill=PALE)
    pts = [(i / 20, 4 - 0.25 * (i / 20 - 4) ** 2) for i in range(0, 121)]
    f.parts.append('<path d="M' + 'L'.join(f'{f.X(x):.1f} {f.Y(y):.1f}' for x, y in pts) + f'" fill="none" stroke="{NAVY}" stroke-width="4"/>')
    f.seg((2, 0), (2, 5), INK, 3, '10 7')
    f.dot(4, 4, 'corner', 'peak of f', dx=-10, dy=-20, anchor='middle')
    f.dot(2, 3, 'opt', 'best feasible point', dx=10, dy=44, anchor='start')
    f.note(1.92, 0.22, 'allowed: x ≤ 2', dx=-6, size=24, anchor='end')
    s.append(slide('What optimization does', E1, two(
        lead('<span class="term">Optimization</span> seeks the best <i>feasible</i> (allowed) solution, if one exists.')
        + lead('“Best” means the largest performance or the smallest cost.', 'margin-top:18px')
        + lead('Here we maximize $f(x)$. Without constraints, every $x$ is a candidate; the best is the peak.', 'margin-top:30px', f=True)
        + lead('<span class="term">Constraints</span> are physical, financial or operational limits. They remove candidates.', 'margin-top:26px', f=True)
        + lead('A <span class="term">linear program</span> (LP) is an optimization problem whose objective and constraints are linear.', 'margin-top:28px', f=True),
        f.svg(f=True)), p='2', aside='With the limit x ≤ 2 the peak at x = 4 is not allowed; the best allowed point is x = 2.'))

    # p.3: three elements
    s.append(slide('Elements of an optimization problem', E1, two(
        M('x_1,\\,x_2,\\,\\dots,\\,x_n', 46) + ann('the values we choose', 'margin:6px 0 24px')
        + M('z=c_1x_1+\\dots+c_nx_n', 42) + ann('scores a choice: profit or cost', 'margin:6px 0 24px', f=True)
        + M('a_{i1}x_1+\\dots+a_{in}x_n\\le b_i', 40) + ann('say which choices are allowed; $\\ge$ and $=$ also occur', 'margin:6px 0 24px', f=True) + '''
  <div class="f">''' + lead('A point that satisfies every constraint is <span class="term">feasible</span>.', 'font-size:36px')
        + lead('The best feasible point is <span class="term">optimal</span>. The goal is to find it.', 'font-size:36px;margin-top:14px') + '</div>',
        vis.stack([('Decision variables', 'x_1, x_2, …, x_n'), ('Objective function', 'profit or cost'),
                   ('Constraints', '≤     ≥     =')])),
        p='3', aside='The formulas show the linear case used in this chapter; a constraint may also be of the ≥ or = type.'))

    # p.4: decision variables
    f = Fig((0, 4.6), (0, 4.6), label='The box 0 ≤ x1 ≤ 2, 0 ≤ x2 ≤ 3 with (1,1) inside, (2,3) at a corner and (4,1) outside')
    f.poly([(0, 0), (2, 0), (2, 3), (0, 3)])
    f.line(1, 0, 2, label='x_1 = 2', at=(2, 4.6), dx=10, dy=34)
    f.line(0, 1, 3, label='x_2 = 3', at=(3.3, 3), dx=0, dy=-12)
    f.dot(1, 1, label='(1, 1)')
    f.dot(2, 3, label='(2, 3)', dx=14, dy=-14)
    f.dot(4, 1, 'hollow', '(4, 1)', dx=-14, dy=-16, anchor='end', color=MUTED)
    s.append(slide('Decision variables', E1, two(
        lead('A <span class="term">decision variable</span> is a quantity we can adjust or control.')
        + lead('Examples: a production rate, a transmit power, the traffic sent on a link.', 'margin-top:14px')
        + lead('Each $x_j$ ranges over a set of values. Usually it has a lower and an upper bound:', 'margin-top:34px', f=True)
        + M('\\ell_j\\le x_j\\le u_j', 52, 'margin-top:14px', f=True)
        + lead('The lower bound $0$ rules out negative amounts. The upper bound rules out unrealistic ones.', 'margin-top:26px', f=True),
        f.svg(f=True)), p='4', aside='A choice of all variables is a point. Bounds keep the point in a box.'))

    # p.5: objective function
    s.append(slide('The objective function', E1, '''  <div style="display:grid;grid-template-columns:1fr 1fr;gap:70px;align-items:start">
   <div>''' + lead('The <span class="term">objective function</span> combines the variables into one number to maximize or minimize.')
        + M('z=c_1x_1+c_2x_2+\\dots+c_nx_n', 52, 'margin-top:34px')
        + lead('The coefficient $c_j$ is the contribution of one unit of $x_j$ to $z$.', 'margin-top:30px', f=True)
        + lead('$z$ may be profit, efficiency or the use of a resource.', 'margin-top:18px', f=True) + '''</div>
   <div class="f">''' + tbox('Example', lead('Revenue $15$ per unit of $x_1$ and $10$ per unit of $x_2$:', 'font-size:36px')
                               + M('\\max\\ z=15x_1+10x_2', 46, 'margin-top:18px')
                               + M('\\begin{aligned}(2,0)&:\\ z=15(2)+10(0)=30\\\\(2,2)&:\\ z=15(2)+10(2)=50\\end{aligned}', 36, 'margin-top:22px')) + '''</div>
  </div>''', p='5', aside='The objective gives every plan a single value, so plans can be compared.'))

    # p.6: constraints
    f = Fig((0, 4.6), (0, 4.6), label='The half-plane x1 + x2 ≤ 4 with (1,3) on the boundary line and (4,2) outside')
    f.region([(1, 1, '<=', 4)])
    f.line(1, 1, 4, label='x_1 + x_2 = 4', at=(3.15, 0.85), dx=18, dy=0)
    f.dot(1, 3, label='(1, 3)', dx=-14, dy=30, anchor='end')
    f.seg((4, 2), (4, 0), color=MUTED, sw=2.5, dash='9 8')
    f.seg((4, 2), (0, 2), color=MUTED, sw=2.5, dash='9 8')
    f.dot(4, 2, 'hollow', '(4, 2)', dx=-14, anchor='end', color=MUTED)
    s.append(slide('Constraints', E1, two(
        lead('A <span class="term">constraint</span> is a relation or a limit among the variables.')
        + lead('In an LP it is a linear equation or a linear inequality, for example a resource limit:', 'margin-top:14px')
        + M('a_{11}x_1+a_{12}x_2\\le b_1', 52, 'margin-top:18px')
        + lead('The constraints cut down the set of allowed points: the <span class="term">feasible region</span>.', 'margin-top:30px', f=True)
        + lead('A point that breaks even one constraint is <span class="term">infeasible</span>.', 'margin-top:18px', f=True)
        + ann('$(4,2)$: $\\ 4+2=6>4$, so it is infeasible.', 'margin-top:14px', f=True),
        f.svg(f=True)), p='6', aside='Each linear inequality in two variables keeps one side of a line.'))

    # p.7: linear programming
    s.append(slide('Linear programming', E1, '''  <div style="display:grid;grid-template-columns:1fr 1fr;gap:70px;align-items:start">
   <div>''' + lead('A <span class="term">linear program</span> has a linear objective, linear constraints and continuous (real-valued) variables.')
        + lead('<i>Linear</i>: a sum of constants times variables. No products, powers or other functions of the variables.', 'margin-top:18px')
        + lead('<i>Programming</i> means <b>planning</b>, not computer coding.', 'margin-top:34px', f=True)
        + lead('LP is linear planning written in mathematics. Uses: transport, scheduling, manufacturing, routing.', 'margin-top:18px', f=True) + '''</div>
   <div class="f">''' + card('Linear or not?', M('\\begin{aligned}&amp;15x_1+10x_2 &amp;&amp;\\text{linear}\\\\&amp;5x_1x_2 &amp;&amp;\\text{not linear (product)}\\\\&amp;x_1^{2}+x_2 &amp;&amp;\\text{not linear (power)}\\\\&amp;\\log x_1 &amp;&amp;\\text{not linear}\\end{aligned}'.replace('&amp;', '&'), 40)) + '''</div>
  </div>''', p='7', aside='Despite the restriction to linear functions, LP models many real problems.'))

    # p.8: practical importance
    s.append(slide('Practical importance of LP', E1, '''  <div style="display:grid;grid-template-columns:1fr 1fr;gap:36px">
   ''' + card('Widely used', lead('LP is one of the most widely used methods of constrained optimization.', 'font-size:36px'))
        + card('Large models', lead('Real models have millions of variables and constraints.', 'font-size:36px'), 'red', f=True)
        + card('Fast solvers', lead('Modern algorithms and computers solve large LPs efficiently.', 'font-size:36px'), 'gold', f=True)
        + card('Decisions', lead('LP supports decisions in industry, networks and operations research.', 'font-size:36px'), f=True) + '''
  </div>''' + two(lead('Its simplicity and generality make LP a core method of optimization.', 'margin-top:40px', f=True), illus('s10', 'Cell tower, power line, factory, truck, ship and plane joined by a network with one route highlighted', 640), rw=640, gap=40),
        p='8', aside='In communication networks LP appears in routing, flow assignment, scheduling and resource allocation.'))

    # extra example: linear or not
    s.append(example('Is the model linear?', E1, 'Extra example', 'Decide whether each expression can appear in a linear program.',
                     [('a', '$3x_1-2x_2+7x_3$', True), ('b', '$4x_1x_2+x_3$', True), ('c', '$2x_1+\\sqrt{x_2}$', True), ('d', '$\\dfrac{x_1+x_2}{5}\\le 8$', True)],
                     'SOLUTION', [
                         nstep(1, '3x_1-2x_2+7x_3', 'constants times single variables, added: \\textbf{linear}'.replace('\\textbf{linear}', '<b>linear</b>'), top=0),
                         nstep(2, '4x_1x_2+x_3', 'the product $x_1x_2$ ties two variables: <b>not linear</b>'),
                         nstep(3, '2x_1+\\sqrt{x_2}', '$\\sqrt{x_2}$ is not a constant times $x_2$: <b>not linear</b>'),
                         nstep(4, '\\tfrac{1}{5}x_1+\\tfrac{1}{5}x_2\\le 8', 'divide each term by the constant $5$: <b>linear</b>'),
                     ], p='7', aside='A division by a constant is a multiplication by a constant, so it keeps the expression linear.'))

    # extra example: formulate the spectrum model
    s.append(example('Sharing spectrum between two services', E1, 'Extra example · formulation',
                     'A base station has $10$ MHz of spectrum for two services. Service 1 earns $3$ and service 2 earns $2$ per MHz per hour. '
                     'Service 1 may use at most $6$ MHz. Service 1 needs $2$ W of power per MHz, service 2 needs $1$ W per MHz; $14$ W are available.',
                     [('a', 'Name the decision variables.', True), ('b', 'Write the objective and the constraints.', True)],
                     'SOLUTION', [
                         nstep(1, 'x_1,\\ x_2=\\text{MHz given to services 1 and 2}', None, 40, top=0),
                         nstep(2, '\\max\\ z=3x_1+2x_2', 'revenue per MHz times MHz, added', 42),
                         nstep(3, '\\begin{aligned}x_1+x_2&\\le 10 &&\\text{spectrum}\\\\x_1&\\le 6 &&\\text{licence}\\\\2x_1+x_2&\\le 14 &&\\text{power}\\\\x_1,x_2&\\ge 0\\end{aligned}', None, 40, top=28),
                     ], p='3–6', long=True, extra_panel=vis.shares(), aside='This model is solved by the graphical method in Section 3.'))

    s.append(summary((E1, 'Elements of a linear program'), [
        card('Variables', M('x_1,\\dots,x_n', 46) + ann('what we choose, with bounds', 'margin-top:10px')),
        card('Objective', M('\\max\\text{ or }\\min\\ z=\\textstyle\\sum_j c_jx_j', 44), 'red'),
        card('Constraints', M('\\textstyle\\sum_j a_{ij}x_j\\ \\{\\le,=,\\ge\\}\\ b_i', 46) + ann('limits; they define the feasible region', 'margin-top:10px'), 'gold'),
        card('Linear program', lead('Continuous variables, linear objective, linear constraints. “Programming” means planning.', 'font-size:34px')),
    ], p='2–8', aside='Summary of Section 1.'))

    # ---------------------------------------------------------------- Section 2
    s.append(opener(2, E2, ['Problem data', 'Formulation', 'Common-sense plan', 'Checking a model'], '9–11',
                    'The running example of the chapter, written as a linear program.'))

    s.append(slide('The problem: two traffic classes on one link', E2, '''  <div style="display:grid;grid-template-columns:1fr 760px;gap:60px;align-items:start">
   <div>''' + lead('An access link carries two traffic classes: <b>video</b> and <b>data</b>.')
        + lead('Traffic is measured in units of $100$ Mb/s.', 'margin-top:14px')
        + lead('The operator earns more per unit of video, but video demand is small.', 'margin-top:30px', f=True)
        + lead('<b>Goal:</b> choose how much of each class to carry so that the revenue per hour is as large as possible.', 'margin-top:30px', f=True) + '''</div>
   <div>''' + table(['', 'Video', 'Data'], [['Revenue per unit', '$15$', '$10$'], ['Demand (at most)', '$2$ units', '$3$ units']], 'font-size:34px;line-height:1.9')
        + '<div class="f">' + tbox('Shared limit', lead('The link carries at most $4$ units in total.', 'font-size:34px'), style='margin-top:34px') + illus('s15', 'A cell tower and a data centre joined by one link that carries video and data streams', 600, 'margin-top:20px') + '</div>' + '''</div>
  </div>''', p='9', aside='The traffic-mix examples of the chapter use these data unless stated otherwise.'))

    s.append(slide('Formulation: variables and objective', E2, '''  <div style="display:grid;grid-template-columns:1fr 1fr;gap:70px;align-items:start">
   <div>''' + lead('<b>Step 1.</b> Name each variable and its unit.')
        + M('\\begin{aligned}x_1&=\\text{video carried (units of 100 Mb/s)}\\\\x_2&=\\text{data carried (units of 100 Mb/s)}\\end{aligned}', 40, 'margin-top:22px')
        + '</div>\n   <div class="f">' + lead('<b>Step 2.</b> Objective: revenue per unit times amount, added.')
        + M('\\max\\ z=15x_1+10x_2', 54, 'margin-top:30px')
        + ann('$z$ is the revenue per hour', 'margin-top:14px') + '''</div>
  </div>''', p='10', aside='Naming the unit of each variable prevents scaling mistakes later.'))

    s.append(slide('Formulation: constraints', E2, '''  <div style="display:grid;grid-template-columns:1fr 1fr;gap:70px;align-items:start">
   <div>''' + lead('<b>Step 3.</b> One constraint per limit (s.t. = subject to).')
        + M('\\begin{aligned}x_1&\\le 2 &&\\text{video demand}\\\\x_2&\\le 3 &&\\text{data demand}\\\\x_1+x_2&\\le 4 &&\\text{link capacity}\\end{aligned}', 44, 'margin-top:22px')
        + lead('<b>Step 4.</b> Traffic cannot be negative:', 'margin-top:30px', f=True)
        + M('x_1,\\ x_2\\ge 0', 46, 'margin-top:10px', f=True) + '''</div>
   <div class="result M f" style="font-size:46px;margin:0;padding:30px 40px">\\begin{aligned}\\max\\ z&amp;=15x_1+10x_2\\\\\\text{s.t.}\\quad x_1&amp;\\le 2\\\\x_2&amp;\\le 3\\\\x_1+x_2&amp;\\le 4\\\\x_1,\\,x_2&amp;\\ge 0\\end{aligned}</div>
  </div>''', p='10', aside='The five linear inequalities together define the feasible region. s.t. means subject to.'))

    f = mix_fig(label='Traffic-mix region; the common-sense plan moves to (2,0) and then to (2,2)')
    f.seg((0, 0), (2, 0), BLUE, 6, top=True)
    f.seg((2, 0), (2, 2), BLUE, 6, top=True)
    f.dot(2, 0, label='fill video', dx=12, dy=-14)
    f.dot(2, 2, 'cur', '(2, 2)', dx=16, dy=-14)
    s.append(slide('A common-sense solution', E2, two(
        lead('<b>Idea.</b> Video earns more per unit, so carry as much video as possible first.')
        + M('x_1=2', 46, 'margin-top:16px') + ann('video demand limit', 'margin-top:6px')
        + lead('Then fill the spare link capacity with data.', 'margin-top:26px', f=True)
        + M('x_2=\\min(3,\\ 4-2)=2', 46, 'margin-top:12px', f=True) + ann('the smaller of the data limit and the spare capacity', 'margin-top:6px', f=True)
        + M('z=15(2)+10(2)=\\R{50}', 50, 'margin-top:26px', f=True),
        f.svg(f=True)), p='11', aside='The plan (2, 2) earns 50 per hour.'))

    s.append(slide('Checking a model against intuition', E2, '''  <div style="display:grid;grid-template-columns:1fr 1fr;gap:60px;align-items:start">
   <div>''' + lead('<b>Check the plan.</b> Put $(2,2)$ into every constraint.')
        + M('\\begin{aligned}x_1&=2\\le 2\\ \\checkmark\\\\x_2&=2\\le 3\\ \\checkmark\\\\x_1+x_2&=4\\le 4\\ \\checkmark\\\\x_1,x_2&=2\\ge 0\\ \\checkmark\\end{aligned}', 42, 'margin-top:20px') + '''</div>
   <div>''' + lead('Write $z^{*}$ for the optimal value. Since $(2,2)$ is feasible, an optimal solution has $z^{*}\\ge 50$.', f=True)
        + lead('If a mathematical result disagrees with common sense, recheck the model and its data.', 'margin-top:26px', f=True)
        + tbox('Common error', lead('Trusting a solver output that is worse than an obvious feasible plan. Check the solver status first; then suspect the model or the data.', 'font-size:32px'), f=True, style='margin-top:30px') + '''</div>
  </div>''', p='11', aside='Section 3 shows that (2, 2) is in fact optimal.'))

    # extra example: greedy fails on the spectrum model
    s.append(example('When common sense is not enough', E2, 'Extra example',
                     'Use the spectrum model:<br>$\\max z=3x_1+2x_2$ subject to<br>$x_1+x_2\\le10$<br>$x_1\\le6$<br>$2x_1+x_2\\le14$<br>$x_1,x_2\\ge0$.',
                     [('a', 'Give service 1 (higher revenue) as much as possible first. Find the plan and $z$.', True),
                      ('b', 'Compare with the plan $(4,6)$.', True)],
                     'SOLUTION', [
                         nstep(1, 'x_1=6', 'licence limit; power used $2(6)=12$ W', top=0),
                         nstep(2, 'x_2=\\min(10-6,\\ 14-12)=2', 'spare spectrum $4$ MHz, spare power $2$ W: power is the tighter limit', top=24),
                         nstep(3, 'z=3(6)+2(2)=22', None, top=24),
                         nstep(4, '\\begin{aligned}(4,6)&:\\ 4+6\\le10,\\ \\ 8+6\\le14\\\\z&=12+12=\\R{24}\\end{aligned}', 'feasible and better than $22$', 38, top=24),
                     ], p='11', aside='Filling the best item first gives a feasible plan but not always the optimal one.'))

    s.append(example('A larger link', E2, 'Extra example',
                     'In the traffic-mix model the link capacity grows from $4$ to $5$ units. All other data stay the same.',
                     [('a', 'Write the changed constraint.', True), ('b', 'Find the common-sense plan and its revenue.', True)],
                     'SOLUTION', [
                         nstep(1, 'x_1+x_2\\le 5', 'only the capacity row changes', top=0),
                         nstep(2, 'x_1=2', 'video first, up to its demand'),
                         nstep(3, 'x_2=\\min(3,\\ 5-2)=3', 'both limits equal $3$, so both hold with equality'),
                         nstep(4, 'z=15(2)+10(3)=\\R{60}', 'one more unit of capacity adds $10$ per hour'),
                     ], p='9–11', aside='The extra unit of capacity is filled with data, which earns 10.'))

    s.append(summary((E2, 'The traffic-mix model'), [
        card('Model', M('\\begin{aligned}\\max\\ z&=15x_1+10x_2\\\\x_1\\le 2,\\ x_2&\\le 3,\\ x_1+x_2\\le 4\\\\x_1,x_2&\\ge 0\\end{aligned}', 38)),
        card('Common-sense plan', M('(2,2),\\quad z=50', 46) + ann('video first, then data', 'margin-top:10px'), 'red'),
        card('Check', lead('Every constraint holds at the plan, so $z^{*}\\ge50$.', 'font-size:34px'), 'gold'),
        card('Limit of intuition', lead('Filling the best item first can miss the optimum: $22$ instead of $24$.', 'font-size:34px')),
    ], p='9–11', aside='Summary of Section 2.'))
    return '\n'.join(s)
