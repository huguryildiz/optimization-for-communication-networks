"""Ch. 2 deck, part 3: Sections 4 (assumptions), 5 (standard form), 6 (solvers and practice), 7 (meal plan)."""
from lib import *
import vis
from s1 import MIX, MIXC, mix_fig

E4, E5, E6, E7 = 'Assumptions of Linear Programming', 'Standard Form', 'Solvers and Good Practice', 'Home Exercise: A Meal Plan'








def build():
    s = []
    # ================================================================ Section 4
    s.append(opener(4, E4, ['Additivity', 'Proportionality', 'Real-valued variables', 'Exact data', 'Sensitivity'], '19–23',
                    'A linear program approximates the real system; these properties must hold at least nearly.'))

    s.append(slide('Assumptions of linear programming', E4, two(
        lead('<b>Linear functions.</b> The objective and every constraint are linear combinations of the variables. The real system is approximated by straight lines.', 'font-size:34px;line-height:1.2;margin-bottom:20px')
        + lead('<b>Additivity and proportionality.</b> The terms add up, and each term grows in step with its variable.', 'font-size:34px;line-height:1.2;margin-bottom:20px', f=True)
        + lead('<b>Real-valued variables.</b> Variables may take fractional values, such as $1.5$.', 'font-size:34px;line-height:1.2;margin-bottom:20px', f=True)
        + lead('<b>Exact data.</b> Every coefficient $c_j$, $a_{ij}$, $b_i$ is known exactly and does not change.', 'font-size:34px;line-height:1.2;margin-bottom:20px', f=True)
        + lead('If one of them fails, the LP solution may be suboptimal, or even infeasible, for the real problem.', 'font-size:34px', f=True),
        vis.assumptions()),
        p='19', aside='The next slides look at each assumption.'))

    # additivity
    s.append(slide('Additivity', E4, '''  <div style="display:grid;grid-template-columns:1fr 1fr;gap:70px;align-items:start">
   <div>''' + lead('<span class="term">Additivity:</span> the total effect is the sum of the separate effects of the variables.')
        + M('z=c_1x_1+c_2x_2+\\dots+c_nx_n', 46, 'margin-top:20px')
        + lead('No <b>interaction term</b> such as $5x_1x_2$ is allowed. It makes the effect of $x_1$ depend on $x_2$.', 'margin-top:26px', f=True)
        + vis.addition() + '''</div>
   <div class="f">''' + tbox('Example that is not additive', lead('A joint discount: buying both items together costs less than the sum of the two prices.', 'font-size:34px')
                               + M('\\text{cost}=4x_1+3x_2-0.5\\,x_1x_2', 40, 'margin-top:16px'))
        + tbox('Common error', lead('Writing a joint discount as a product $x_1x_2$ in an LP. The model is then no longer linear.', 'font-size:34px'), style='margin-top:30px') + '''</div>
  </div>''', p='20', aside='Products of decision variables break linearity.'))

    # proportionality
    f = Fig((0, 2.4), (0, 36), xstep=0.5, ystep=6, xlabel='x_1', ylabel='revenue', pad=(30, 30, 70, 100), ytx=68, label='Revenue 15x1 is a line through the origin; with a set-up charge of 10 it is 15x1 − 10 for x1 > 0',
            fmt=lambda v: f'{v:g}')
    pts = [(i / 50, 15 * i / 50) for i in range(0, 121)]
    f.parts.append('<path d="M' + 'L'.join(f'{f.X(x):.1f} {f.Y(y):.1f}' for x, y in pts) + f'" fill="none" stroke="{NAVY}" stroke-width="4"/>')
    pts = [(i / 50, 15 * i / 50 - 10) for i in range(34, 121)]
    f.parts.append('<path d="M' + 'L'.join(f'{f.X(x):.1f} {f.Y(y):.1f}' for x, y in pts) + f'" fill="none" stroke="{RED}" stroke-width="4" stroke-dasharray="12 8"/>')
    f.note(1.5, 22.5, '15x_1', dx=-14, dy=-8, anchor='end', color=NAVY)
    f.note(2.0, 20, '15x_1 − 10', dx=0, dy=34, color=RED)
    s.append(slide('Proportionality', E4, two(
        lead('<span class="term">Proportionality:</span> each term changes in proportion to its variable.')
        + M('x_1\\to 2x_1\\ \\Rightarrow\\ 15x_1\\to 2(15x_1)', 44, 'margin-top:16px') + ann('doubling $x_1$ doubles its effect', 'margin-top:4px')
        + lead('This means constant returns to scale. Start-up costs and economies of scale are excluded.', 'margin-top:26px', f=True)
        + lead('With a set-up charge of $10$, net revenue is $15x_1-10$ for $x_1>0$ and $0$ for $x_1=0$:', 'margin-top:22px', f=True)
        + M('x_1=1\\to 5,\\qquad x_1=2\\to 20\\neq 2(5)', 42, 'margin-top:8px', f=True)
        + ann('a set-up charge needs an integer (on/off) variable, Chapter 5; other nonlinear relations may need nonlinear programming', 'margin-top:6px', f=True),
        f.svg(f=True)), p='20', aside='A set-up charge breaks proportionality.'))

    # real-valued variables
    RND = [(-2, 2, '<=', 1), (2, 2, '<=', 7)]
    f = Fig((0, 4), (0, 3), label='Lattice points of the region −2x1 + 2x2 ≤ 1, 2x1 + 2x2 ≤ 7; the LP optimum (1.5, 2) and the integer optimum (2, 1)')
    f.region(RND)
    f.line(-2, 2, 1, label='−2x_1 + 2x_2 = 1', at=(0.75, 1.25), dx=0, dy=-16, anchor='middle', rot=True)
    f.line(2, 2, 7, label='2x_1 + 2x_2 = 7', at=(3.0, 0.5), dx=14, dy=0)
    for i in range(5):
        for j in range(4):
            ok = -2 * i + 2 * j <= 1 and 2 * i + 2 * j <= 7
            if (i, j) in ((2, 1),):
                continue
            f.dot(i, j, 'corner' if ok else 'hollow', color=None if ok else MUTED)
    f.dot(1.5, 2, 'opt', '(1.5, 2)', dx=0, dy=-50, anchor='middle', size=26)
    f.dot(2, 1, 'cur', '(2, 1)', dx=-16, dy=-14, anchor='end')
    s.append(slide('Real-valued variables', E4, two(
        lead('In an LP every variable is continuous: it may take any real value the constraints allow. A rate of $1.5$ units per day is fine.')
        + lead('For people, vehicles or radios a fraction has no meaning. <b>Integer</b> or <b>binary</b> programming handles such cases (Chapter 5).', 'margin-top:18px', f=True)
        + lead('Rounding an LP optimum may give an infeasible point.', 'margin-top:22px', f=True)
        + ann('$\\max z=x_1+2x_2$; filled dots: feasible whole-number points; hollow dots: infeasible', 'margin-top:10px', f=True),
        f.svg(f=True)), p='21', aside='Rounding an LP point can break a constraint.'))

    # data accuracy
    s.append(slide('Data accuracy', E4, '''  <div style="display:grid;grid-template-columns:1fr 1fr;gap:70px;align-items:start">
   <div>''' + lead('An LP treats every parameter as known exactly.')
        + lead('In practice, profits, costs and capacities are often <b>estimates</b>.', 'margin-top:18px', f=True)
        + lead('Uncertain data can make the decision less reliable. A different estimate may give a different optimal plan.', 'margin-top:18px', f=True) + '''</div>
   <div class="f">''' + tbox('Examples of uncertain data', lead('Revenue per unit of traffic next month.', 'font-size:34px') + lead('Demand for a traffic class.', 'font-size:34px;margin-top:8px')
                               + lead('Usable capacity of a wireless link.', 'font-size:34px;margin-top:8px'))
        + lead('So we ask how much the answer moves when the data move: <span class="term">sensitivity analysis</span>.', 'margin-top:30px') + '''</div>
  </div>''', p='22', aside='Sensitivity analysis measures how the solution responds to changes in the data.'))

    # sensitivity
    f = mix_fig(label='Objective 14x1 + 10x2 on the traffic-mix region: the optimum stays at (2,2) with z = 48')
    f.iso((14, 10), 48, label='z = 48', at=(1.0, 3.4), dx=0, dy=-10, anchor='middle', rot=True)
    f.dot(2, 2, 'opt', '(2, 2)', dx=-18, dy=34, anchor='end')
    s.append(slide('Sensitivity analysis', E4, two(
        lead('<span class="term">Sensitivity analysis</span> asks how a small change in the data changes the optimal plan.')
        + lead('Let the video revenue drop from $15$ to $c_1$. The corner $(2,2)$ stays optimal while the iso-profit line is at least as steep as the edge $x_1+x_2=4$:', 'margin-top:18px', f=True)
        + M('-\\frac{c_1}{10}\\le -1\\ \\Rightarrow\\ c_1\\ge 10', 44, 'margin-top:10px', f=True)
        + lead('$c_1=14\\ge10$: the plan stays $(2,2)$, and $z^{*}=14(2)+10(2)=48$.', 'margin-top:18px', f=True),
        f.svg(f=True)), p='23', aside='For c1 > 10 the corner (2,2) is the only optimum; at c1 = 10 the whole edge to (1,3) is optimal.'))

    s.append(slide('Robust and fragile decisions', E4, '''  <div style="display:grid;grid-template-columns:1fr 1fr;gap:32px">
   ''' + card('Stable decision', lead('The optimal plan stays the same over a range of the data. Only $z^{*}$ may move.', 'font-size:34px'))
        + card('Unstable decision', lead('A small change moves the optimum to another corner. Check what choosing the wrong corner would cost.', 'font-size:34px'), 'red', f=True) + '''
  </div>''' + lead('If the plan changes a lot for a small change of the data, check how much $z^{*}$ changes too before acting on it.', 'margin-top:40px', f=True)
        + lead('A robust model gives similar results under small changes of its data.', 'margin-top:18px', f=True),
        p='23', aside='Chapter 4 shows how solvers report these ranges.'))

    s.append(summary((E4, 'When is an LP valid?'), [
        card('Additivity', lead('Total effect = sum of the separate effects. No cross terms.', 'font-size:34px')),
        card('Proportionality', lead('Each effect grows in step with its variable. No set-up charges.', 'font-size:34px'), 'red'),
        card('Real-valued variables', lead('Fractions allowed. Rounding can break a constraint.', 'font-size:34px'), 'gold'),
        card('Exact data', lead('Data are estimates in practice. Sensitivity analysis tests the plan.', 'font-size:34px')),
    ], p='19–23', aside='Summary of Section 4.'))

    # ================================================================ Section 5
    s.append(opener(5, E5, ['Four conditions', 'Matrix form', 'The origin', 'Nonnegativity'], '24–27',
                    'One fixed form of an LP, used by the simplex method in Chapter 3.'))

    s.append(slide('Standard form', E5, '''  <div style="display:grid;grid-template-columns:1fr 1fr;gap:70px;align-items:start">
   <div>''' + lead('In this course, an LP is in <span class="term">standard form</span> when')
        + lead('1. the objective is <b>maximized</b>;', 'margin:16px 0 0 30px') + lead('2. every functional constraint (any constraint other than a sign constraint) is of the $\\le$ type;', 'margin:10px 0 0 30px')
        + lead('3. every right-hand side $b_i$ is nonnegative;', 'margin:10px 0 0 30px') + lead('4. every variable is nonnegative.', 'margin:10px 0 0 30px') + '''</div>
   <div class="f">''' + M('\\begin{aligned}\\max\\ z&=c_1x_1+\\dots+c_nx_n\\\\\\text{s.t.}\\ \\ a_{i1}x_1+\\dots+a_{in}x_n&\\le b_i,\\ \\ i=1,\\dots,m\\\\x_j&\\ge0,\\ \\ b_i\\ge0\\end{aligned}', 33)
        + M('\\max\\ \\mathbf c^{\\mathsf T}\\mathbf x\\ \\ \\text{s.t.}\\ \\ A\\mathbf x\\le\\mathbf b,\\ \\ \\mathbf x\\ge\\mathbf 0,\\ \\ \\mathbf b\\ge\\mathbf 0', 40, 'margin-top:40px')
        + ann('matrix form', 'margin-top:6px') + '''</div>
  </div>''', p='24', aside='Standard form is a simple, fixed structure; Chapter 4 handles LPs that do not fit it.'))

    s.append(slide('Structure of standard form', E5, '''  <div style="display:grid;grid-template-columns:1fr 1fr;gap:70px;align-items:start">
   <div>''' + lead('$m$ functional constraints and $n$ variables.')
        + lead('In a resource model, $a_{ij}$ is how much of resource $i$ one unit of $x_j$ uses.', 'margin-top:18px', f=True)
        + lead('$b_i$: how much of resource $i$ is available.', 'margin-top:14px', f=True)
        + lead('Each variable adds $c_jx_j$ to $z$ and uses some of the resources.', 'margin-top:14px', f=True)
        + vis.stack([('Objective', 'max z'), ('Constraints', 'Ax ≤ b'),
                     ('Resources', 'b ≥ 0'), ('Variables', 'x ≥ 0')], arrows=False) + '''</div>
   <div class="f">''' + tbox('Traffic-mix model', M('\\begin{aligned}\\max\\ z&=15x_1+10x_2\\\\x_1&\\le2,\\ \\ x_2\\le3,\\ \\ x_1+x_2\\le4\\\\x_1,\\,x_2&\\ge0\\end{aligned}', 38)
                               + M('\\mathbf c=\\begin{bmatrix}15\\\\10\\end{bmatrix},\\ A=\\begin{bmatrix}1&0\\\\0&1\\\\1&1\\end{bmatrix},\\ \\mathbf b=\\begin{bmatrix}2\\\\3\\\\4\\end{bmatrix}', 38, 'margin-top:16px')
                               + ann('$m=3$, $n=2$: $A$ is $3\\times2$', 'margin-top:8px')) + '''</div>
  </div>''', p='25', aside='The traffic-mix model is already in standard form.'))

    # origin
    f = mix_fig(label='Traffic-mix region; a corner search starts at the origin, moves to (2,0) and then to (2,2)')
    f.seg((0, 0), (2, 0), BLUE, 6, top=True)
    f.seg((2, 0), (2, 2), BLUE, 6, top=True)
    f.dot(0, 0, 'cur', 'start: z = 0', dx=18, dy=-16)
    f.dot(2, 0, label='z = 30', dx=14, dy=-14)
    f.dot(2, 2, 'opt', 'z = 50', dx=18, dy=-10)
    s.append(slide('The origin as a starting corner', E5, two(
        lead('In standard form the origin $\\mathbf x=\\mathbf 0$ is feasible:')
        + M('A\\mathbf 0=\\mathbf 0\\le\\mathbf b', 46, 'margin-top:10px') + ann('uses $\\mathbf b\\ge\\mathbf 0$', 'margin-top:4px')
        + lead('It is a corner: the $n$ sign constraints $x_j\\ge0$ all hold with equality there.', 'margin-top:20px', f=True)
        + lead('So a search can start at the origin. The simplex method does this.', 'margin-top:16px', f=True)
        + lead('Here each move goes along an edge to a neighbouring corner and never lowers $z$. The search ends at $(2,2)$, which has no better neighbour.', 'margin-top:16px', f=True),
        f.svg(f=True)), p='26', aside='Path (0,0) → (2,0) → (2,2) with z = 0, 30, 50.'))

    s.append(slide('Nonnegativity and realism', E5, '''  <div style="display:grid;grid-template-columns:1fr 1fr;gap:70px;align-items:start">
   <div>''' + lead('Always include $x_j\\ge0$ when a negative value has no meaning.')
        + lead('When a variable measures a physical amount, such as production or traffic, a negative value has no meaning.', 'margin-top:16px')
        + lead('Explicit bounds keep a solver from returning such values. They also make feasibility easy to check.', 'margin-top:16px', f=True) + '''</div>
   <div class="f">''' + lead('Some models need signed variables, such as a change in flow. Write a free variable as a difference:')
        + M('x_j=x_j^{+}-x_j^{-},\\qquad x_j^{+},\\,x_j^{-}\\ge0', 44, 'margin-top:16px')
        + ann('every real number is a difference of two nonnegative numbers', 'margin-top:8px') + '''</div>
  </div>''', p='27', aside='The split keeps the model in standard form.'))

    s.append(summary((E5, 'Standard form'), [
        card('Definition', M('\\max\\ \\mathbf c^{\\mathsf T}\\mathbf x,\\ A\\mathbf x\\le\\mathbf b,\\ \\mathbf x\\ge\\mathbf 0,\\ \\mathbf b\\ge\\mathbf 0', 38)),
        card('Starting corner', lead('With $\\mathbf b\\ge\\mathbf 0$ the origin is a feasible corner.', 'font-size:34px'), 'red'),
        card('Nonnegativity', lead('State the sign of each variable. Some models allow signed variables.', 'font-size:34px'), 'gold'),
        card('Use', lead('The simplex method of Chapter 3 starts from this form.', 'font-size:34px')),
    ], p='24–27', aside='Summary of Section 5.'))

    # ================================================================ Section 6
    s.append(opener(6, E6, ['Solvers', 'Modelling tools', 'Good practice', 'Pitfalls'], '28–30',
                    'Solving LPs with software, and how to trust the answer.'))

    s.append(slide('LP solvers and modelling tools', E6, two(
        lead('<b>Solvers.</b> Available in Excel, MATLAB and Python. The simplex method moves between corners. Interior-point methods move through the inside of the region.', 'font-size:34px;line-height:1.2;margin-bottom:20px')
        + lead('<b>Modelling tools.</b> Pyomo, PuLP and GAMS state the model and pass it to a solver, such as CPLEX, Gurobi or HiGHS, which computes the solution.', 'font-size:34px;line-height:1.2;margin-bottom:20px', f=True)
        + lead('<b>Data links.</b> Tools read data from databases, update it, and switch between solver engines.', 'font-size:34px;line-height:1.2;margin-bottom:20px', f=True)
        + lead('<b>Formulation first.</b> A solver solves the model it is given. A correct formulation is what makes the result meaningful.', 'font-size:34px;line-height:1.2;margin-bottom:20px', f=True),
        illus('s71', 'A laptop with model code and a feasible region, an arrow to a solver gear', 640)), p='28', aside='This course uses PuLP with the HiGHS solver.'))

    s.append(slide('Good practice', E6, '''  <div class="li"><span class="sq">■</span><p>Test the model against real-world intuition.</p></div>
  <div class="li f"><span class="sq">■</span><p>Understand the assumptions before trusting the results.</p></div>
  <div class="li f"><span class="sq">■</span><p>Check the data for errors and for unrealistic linearity.</p></div>
  <div class="li f"><span class="sq">■</span><p>Use sensitivity analysis to judge how robust the plan is.</p></div>
  <div class="li f"><span class="sq">■</span><p>Treat LP results as a guide for a decision, not as an absolute truth.</p></div>''',
        p='29', aside='Good practice when building and using LP models.'))

    s.append(slide('Common pitfalls', E6, '''  <div class="li"><span class="sq">■</span><p>Forgetting nonnegativity, or a total-budget constraint.</p></div>
  <div class="li f"><span class="sq">■</span><p>Reading the objective direction wrongly: max instead of min.</p></div>
  <div class="li f"><span class="sq">■</span><p>Ignoring units, or mixing scales across coefficients.</p></div>
  <div class="li f"><span class="sq">■</span><p>Treating a nonlinear or discrete problem as linear.</p></div>
  <div class="li f"><span class="sq">■</span><p>Not checking the results against common sense.</p></div>''',
        p='29', aside='Notes p. 29.'))

    s.append(slide('Chapter summary', E6, '''  <div style="display:grid;grid-template-columns:1fr 1fr;gap:32px">
   ''' + card('A tool for decisions', lead('LP is a basic tool for optimal decisions. It models real limits with linear equations and inequalities.', 'font-size:34px'))
        + card('Corner points', lead('With $\\mathbf x\\ge\\mathbf 0$: if an optimum exists, a feasible corner point is optimal.', 'font-size:34px'), 'red')
        + card('Valid results', lead('Results are valid only with accurate data and assumptions that hold.', 'font-size:34px'), 'gold')
        + card('Interpretation', lead('Understanding the model helps us check its results and explain them.', 'font-size:34px')) + '''
  </div>''', p='30', kind='dark', st='Introduction to Linear Programming', aside='Summary of the chapter.'))

    # ================================================================ Section 7
    s.append(opener(7, E7, ['Data', 'Formulation'], '31–33',
                    'A three-variable model with an equality constraint.'))

    s.append(slide('A meal plan for an athlete', E7, '''  <div style="display:grid;grid-template-columns:1fr 1fr;gap:60px;align-items:start">
   <div>''' + lead('A nutritionist plans the daily meals of an athlete from three foods: protein-rich, carbohydrate-rich and vitamin-rich. Each row is one serving.')
        + table(['Food', 'Cost (₺)', 'Protein (g)', 'Carb. (g)', 'Vitamins (mg)'],
                [['1:&nbsp;protein‑rich', '$4$', '$30$', '$20$', '$5$'], ['2:&nbsp;carb‑rich', '$3$', '$10$', '$40$', '$2$'], ['3:&nbsp;vitamin‑rich', '$2$', '$5$', '$10$', '$8$']],
                'font-size:28px;line-height:1.7;margin-top:24px') + '''</div>
   <div class="f">''' + tbox('Daily requirements', lead('Protein: <b>at least</b> $180$ g', 'font-size:34px') + lead('Carbohydrate: <b>exactly</b> $200$ g', 'font-size:34px;margin-top:8px')
                               + lead('Vitamins: <b>at most</b> $30$ mg', 'font-size:34px;margin-top:8px'))
        + lead('<b>Goal:</b> choose the servings of each food that meet all requirements at the least total cost.', 'margin-top:30px') + illus('s79', 'A runner beside a balanced plate of protein, carbohydrate and vegetables', 500, 'margin-top:14px') + '''</div>
  </div>''', p='31–32', aside='Data of the home exercise.'))

    s.append(slide('Formulation', E7, '''  <div style="display:grid;grid-template-columns:1fr 1fr;gap:70px;align-items:start">
   <div>''' + lead('<b>Variables.</b> $x_j$ = servings of food $j$ per day, $j=1,2,3$.')
        + lead('<b>Objective.</b> Total daily cost:', 'margin-top:24px', f=True) + M('\\min\\ z=4x_1+3x_2+2x_3', 46, 'margin-top:10px', f=True)
        + ann('each word in the requirements gives one type of row: at least $\\to\\ \\ge$, exactly $\\to\\ =$, at most $\\to\\ \\le$', 'margin-top:26px', f=True) + '''</div>
   <div class="f">''' + lead('<b>Constraints.</b>')
        + M('\\begin{aligned}30x_1+10x_2+5x_3&\\ge180 &&\\text{protein}\\\\20x_1+40x_2+10x_3&=200 &&\\text{carbohydrate}\\\\5x_1+2x_2+8x_3&\\le30 &&\\text{vitamins}\\\\x_1,x_2,x_3&\\ge0\\end{aligned}', 34, 'margin-top:12px') + '''</div>
  </div>''', p='33', aside='A minimization with a ≥, an = and a ≤ row: not in standard form.'))

    s.append(summary((E7, 'What the meal plan shows'), [
        card('Three row types', lead('“At least” gives $\\ge$, “exactly” gives $=$, “at most” gives $\\le$.', 'font-size:34px')),
        card('Variables', lead('Servings of three foods, each $\\ge 0$.', 'font-size:34px'), 'red'),
        card('Objective', lead('Minimize the daily cost $4x_1+3x_2+2x_3$.', 'font-size:34px'), 'gold'),
        card('Form', lead('A minimization with $\\ge$, $=$ and $\\le$ rows: not in standard form.', 'font-size:34px')),
    ], p='31–33', aside='Summary of the home exercise.'))
    return '\n'.join(s)
