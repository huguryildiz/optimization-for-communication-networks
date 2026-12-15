"""Ch. 2 deck, part 3: Sections 4 (assumptions), 5 (standard form), 6 (solvers and practice), 7 (meal plan)."""
from lib import *
import vis
from s1 import MIX, MIXC, mix_fig

E4, E5, E6, E7 = 'Assumptions of Linear Programming', 'Standard Form', 'Solvers and Good Practice', 'Home Exercise: A Meal Plan'




def codesvg(code, label, fs=25, lh=38, pad=30, w=1094):
    """Monospace code drawn as an image with simple colouring; every token sits at its own column."""
    cw = fs * 0.602                                       # Menlo advance width
    lines = code.split('\n')
    h = len(lines) * lh + 2 * 22
    KW = {'import', 'if', 'print'}
    rx = re.compile(r'(#.*$)|("[^"]*")|([A-Za-z_][A-Za-z_0-9]*)|(\s+)|(.)')
    out = [f'<rect x="0" y="0" width="{w}" height="{h}" fill="#F5F7FC"/><rect x="0" y="0" width="10" height="{h}" fill="{NAVY}"/>']
    for i, ln in enumerate(lines):
        y = 22 + i * lh + lh * 0.7
        col = 0
        for m in rx.finditer(ln):
            tok = m.group(0)
            if m.group(4) is None:
                if m.group(1):
                    st, fill = 'font-style:italic', MUTED
                elif m.group(2):
                    st, fill = '', '#1B7F4B'
                elif m.group(3) and tok in KW:
                    st, fill = 'font-weight:700', NAVY
                else:
                    st, fill = '', INK
                x = pad + 10 + col * cw
                out.append(f'<text x="{x:.1f}" y="{y:.1f}" style="font-family:Menlo,Consolas,monospace;font-size:{fs}px;fill:{fill};{st}">{html.escape(tok)}</text>')
            col += len(tok)
    return (f'<svg width="{w}" height="{h}" viewBox="0 0 {w} {h}" aria-label="{html.escape(label)}" style="flex:none;display:block">'
            + ''.join(out) + '</svg>')


def codehtml(code):
    """Code lines joined by <br>; indent and comment gaps kept with no-break spaces."""
    out = []
    for ln in code.split('\n'):
        ln = re.sub(r' {2,}#', '  #', ln)
        ln = re.sub(r'^( +)', lambda m: '\u00a0' * len(m.group(1)), ln)
        out.append(html.escape(ln).replace('  ', '\u00a0\u00a0') or '\u00a0')
    return '<br>'.join(out)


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
        f.svg(f=True)), p='21', aside='The next example shows rounding failing.'))

    s.append(example('Rounding an LP solution', E4, 'Extra example',
                     'Maximize $z=x_1+2x_2$ subject to<br>$-2x_1+2x_2\\le1$<br>$2x_1+2x_2\\le7$<br>$x_1,x_2\\ge0$.',
                     [('a', 'The LP optimum is where both lines cross. Find it.', True), ('b', 'Round it to whole numbers. Is the result feasible?', True),
                      ('c', 'Find the best whole-number plan.', True)],
                     'SOLUTION', [
                         nstep(1, '\\begin{aligned}(-2x_1+2x_2)+(2x_1+2x_2)&=1+7\\\\4x_2=8\\ \\Rightarrow\\ x_2&=2\\\\2x_1+2(2)=7\\ \\Rightarrow\\ x_1&=1.5\\end{aligned}', 'add the two lines, then substitute; $z=1.5+4=5.5$, against $0$, $3.5$, $1$ at the corners $(0,0)$, $(3.5,0)$, $(0,0.5)$', 34, top=0),
                         nstep(2, '\\begin{aligned}(1,2)&:\\ -2+4=2&gt;1\\ \\times\\\\(2,2)&:\\ 4+4=8&gt;7\\ \\times\\end{aligned}'.replace('&gt;', '>'), 'both roundings break a row', 34, top=16),
                         nstep(3, '(2,1):\\ z=2+2=\\R{4}', 'feasible whole points $(0,0),(1,0),(1,1),(2,0),(2,1),(3,0)$ give $z=0,1,3,2,4,3$', 36, top=16),
                     ], p='21', extra_panel=vis.rounding().replace('width="544" height="222"', 'width="330" height="135"'), aside='Neither rounding of the LP point gives the best integer plan.'))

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

    s.append(example('When does the plan change?', E4, 'Extra example',
                     'In the traffic-mix model the video revenue falls from $15$ to $8$. The data revenue stays $10$.',
                     [('a', 'Evaluate $z=8x_1+10x_2$ at the five corners.', True), ('b', 'Which corner is optimal now? Explain with the range $c_1\\ge10$.', True)],
                     'SOLUTION', [
                         nstep(1, '\\begin{array}{c|ccccc}\\mathbf x&(0,0)&(2,0)&(2,2)&(1,3)&(0,3)\\\\\\hline z&0&16&36&\\R{38}&30\\end{array}', 'e.g. $z(1,3)=8(1)+10(3)=38$', 36, top=0),
                         nstep(2, '\\mathbf x^{*}=(1,3),\\quad z^{*}=\\R{38}', '$c_1=8&lt;10$: the line is now flatter than the edge, so it last touches at $(1,3)$'.replace('&lt;', '<'), 44, top=30),
                     ], p='23', aside='For 0 < c1 < 10 the optimum is (1,3); the plan jumps from (2,2) to (1,3) as c1 crosses 10.'))

    s.append(example('Which assumption fails?', E4, 'Extra example',
                     'For each situation, name the LP assumption that fails.',
                     [('a', 'A plan must install a whole number of radios.', True), ('b', 'Each video unit costs $15$, plus a one-time set-up fee.', True),
                      ('c', 'Two services share a cache, so carrying both costs less than the sum.', True), ('d', 'The demand for data is a forecast.', True)],
                     'SOLUTION', [
                         nstep(1, None, None, html_=lead('(a) <b>Real-valued variables</b>: a fraction of a radio has no meaning.', 'font-size:34px'), top=0),
                         nstep(2, None, None, html_=lead('(b) <b>Proportionality</b>: the fee does not grow with $x_1$.', 'font-size:34px')),
                         nstep(3, None, None, html_=lead('(c) <b>Additivity</b>: the joint saving is an interaction term.', 'font-size:34px')),
                         nstep(4, None, None, html_=lead('(d) <b>Exact data</b>: the coefficient is an estimate. Use sensitivity analysis.', 'font-size:34px')),
                     ], p='19–23', aside='Remedies: integer programming for (a) and for a set-up fee as an on/off variable (b); nonlinear or integer models for (c); sensitivity analysis for (d).'))

    s.append(summary((E4, 'When is an LP valid?'), [
        card('Additivity', lead('Total effect = sum of the separate effects. No cross terms.', 'font-size:34px')),
        card('Proportionality', lead('Each effect grows in step with its variable. No set-up charges.', 'font-size:34px'), 'red'),
        card('Real-valued variables', lead('Fractions allowed. Rounding can break a constraint.', 'font-size:34px'), 'gold'),
        card('Exact data', lead('Data are estimates in practice. Sensitivity analysis tests the plan.', 'font-size:34px')),
    ], p='19–23', aside='Summary of Section 4.'))

    # ================================================================ Section 5
    s.append(opener(5, E5, ['Four conditions', 'Matrix form', 'The origin', 'Nonnegativity', 'Conversions'], '24–27',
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

    s.append(slide('Why the condition $b_i\\ge 0$ matters', E5, '''  <div style="display:grid;grid-template-columns:1fr 1fr;gap:70px;align-items:start">
   <div>''' + lead('Take a $\\le$ constraint with a negative right-hand side:')
        + M('x_1-x_2\\le-1', 50, 'margin-top:14px')
        + lead('At the origin:', 'margin-top:24px', f=True) + M('0-0=0\\not\\le-1', 50, 'margin-top:8px', f=True)
        + lead('The origin is infeasible, so it cannot be the starting corner.', 'margin-top:20px', f=True) + '''</div>
   <div class="f">''' + tbox('Result', lead('The origin is feasible for $A\\mathbf x\\le\\mathbf b$ exactly when every $b_i\\ge0$.', 'font-size:34px'))
        + lead('This is why standard form asks for $\\mathbf b\\ge\\mathbf 0$. Chapter 4 starts the search in other ways.', 'margin-top:28px') + '''</div>
  </div>''', p='24, 26', aside='A ≥ constraint with a positive right-hand side becomes a ≤ constraint with a negative one.'))

    s.append(slide('Nonnegativity and realism', E5, '''  <div style="display:grid;grid-template-columns:1fr 1fr;gap:70px;align-items:start">
   <div>''' + lead('Always include $x_j\\ge0$ when a negative value has no meaning.')
        + lead('When a variable measures a physical amount, such as production or traffic, a negative value has no meaning.', 'margin-top:16px')
        + lead('Explicit bounds keep a solver from returning such values. They also make feasibility easy to check.', 'margin-top:16px', f=True) + '''</div>
   <div class="f">''' + lead('Some models need signed variables, such as a change in flow. Write a free variable as a difference:')
        + M('x_j=x_j^{+}-x_j^{-},\\qquad x_j^{+},\\,x_j^{-}\\ge0', 44, 'margin-top:16px')
        + ann('every real number is a difference of two nonnegative numbers', 'margin-top:8px') + '''</div>
  </div>''', p='27', aside='The split keeps the model in standard form.'))

    s.append(slide('Converting a model to standard form', E5, '''  <div style="display:grid;grid-template-columns:1fr 1fr;gap:70px;align-items:start">
   <div>''' + M('\\begin{aligned}\\min\\ z&\\ \\to\\ \\max\\ (-z)\\\\\\mathbf a^{\\mathsf T}\\mathbf x\\ge b&\\ \\to\\ -\\mathbf a^{\\mathsf T}\\mathbf x\\le -b\\\\x_j\\ \\text{free}&\\ \\to\\ x_j=x_j^{+}-x_j^{-},\\ x_j^{\\pm}\\ge0\\end{aligned}', 44)
        + ann('the plan that makes $z$ smallest makes $-z$ largest', 'margin-top:18px') + '''</div>
   <div>''' + tbox('Common error', lead('Multiplying a constraint by $-1$ without reversing the inequality.', 'font-size:32px'), f=True)
        + tbox('Limit', lead('A $\\ge$ row with $b&gt;0$ turns into a $\\le$ row with a negative right-hand side. Chapter 4 handles it.'.replace('&gt;', '>'), 'font-size:32px'), f=True, style='margin-top:30px') + '''</div>
  </div>''', p='24, 27', aside='Three moves bring most models close to standard form.'))

    G = 'Minimize $z=4x_1-x_2$ subject to $-x_1+2x_2\\ge-3$, $\\ x_1+x_2\\le5$, $\\ x_1\\ge0$, $\\ x_2$ free.'
    s.append(example('Converting a model', E5, 'Extra example · part (a)', G,
                     [('a', 'Write the model in standard form.', True), ('b', 'Solve both forms and compare.', False)],
                     'SOLUTION (a)', [
                         nstep(1, '\\min\\ z=4x_1-x_2\\ \\to\\ \\max\\ w=-4x_1+x_2', 'standard form maximizes; $w=-z$', 40, top=0),
                         nstep(2, '-x_1+2x_2\\ge-3\\ \\to\\ x_1-2x_2\\le3', 'multiply by $-1$ and reverse the inequality; now $b=3\\ge0$', 40),
                         nstep(3, 'x_2=x_2^{+}-x_2^{-},\\quad x_2^{+},x_2^{-}\\ge0', 'split the free variable', 40),
                         nstep(4, '\\begin{aligned}\\max\\ w&=-4x_1+x_2^{+}-x_2^{-}\\\\x_1-2x_2^{+}+2x_2^{-}&\\le3,\\ \\ x_1+x_2^{+}-x_2^{-}\\le5\\end{aligned}', 'substitute and expand; all three variables $\\ge0$', 36),
                     ], p='24, 27', aside='The standard form has three variables.'))
    f = Fig((0, 6), (-2.5, 6), ystep=1, label='Original model with x2 free: region between x1 − 2x2 = 3 and x1 + x2 = 5 with x1 ≥ 0; optimum (0,5) with z = −5')
    CONV = [(1, -2, '<=', 3), (1, 1, '<=', 5), (-1, 0, '<=', 0)]
    f.region(CONV, signs=False)
    f.line(1, -2, 3, label='x_1 − 2x_2 = 3', at=(2.0, -0.5), dx=0, dy=30, anchor='middle', rot=True)
    f.line(1, 1, 5, label='x_1 + x_2 = 5', at=(2.4, 2.6), dx=14, dy=-8)
    f.dot(0, 5, 'opt', '(0, 5)', dx=18, dy=-2)
    s.append(example('Converting a model', E5, 'Extra example · part (b)', G,
                     [('a', 'Write the model in standard form.', False), ('b', 'Solve both forms and compare.', True)],
                     'SOLUTION (b)', [
                         nstep(5, 'x_1=0,\\ x_2^{+}=5,\\ x_2^{-}=0,\\quad w^{*}=5', 'a solver on the standard form', 40, top=0),
                         nstep(6, 'x_2=5-0=5,\\quad z^{*}=-w^{*}=\\R{-5}', 'map back to the original variables', 40),
                         nstep(7, '\\begin{aligned}z=4x_1-x_2&\\ge4x_1-(5-x_1) &&x_2\\le5-x_1\\\\&=5x_1-5\\ge-5 &&x_1\\ge0\\end{aligned}', 'check: $(0,5)$ also meets row 1, $0+10=10\\ge-3$', 36),
                     ], p='24, 27', aside='Common error: forgetting to flip the objective back. The minimum is −5, not 5.'))
    s.append(slide('Converting a model', E5, two(
        lead('The original model in the $(x_1,x_2)$ plane. $x_2$ may be negative, so the region reaches below the $x_1$-axis.')
        + lead('Its corners are $(0,5)$, $(0,-1.5)$ and the crossing of the two lines:', 'margin-top:14px', f=True) + M('\\begin{aligned}(5-x_2)-2x_2=3\\ \\Rightarrow\\ x_2&=2/3\\\\x_1=5-2/3&=13/3\\end{aligned}', 36, 'margin-top:6px', f=True)
        + M('\\begin{aligned}z(0,5)&=-5,\\quad z(0,-1.5)=1.5\\\\z(13/3,\\,2/3)&=52/3-2/3=50/3\\end{aligned}', 38, 'margin-top:12px', f=True)
        + lead('The smallest is $z^{*}=-5$ at $(0,5)$, as the standard form gave.', 'margin-top:16px', f=True),
        f.svg()), p='24, 27', kind='tint', st='Extra example · the picture', aside='Both forms give the same plan.'))

    s.append(example('Is it in standard form?', E5, 'Extra example',
                     'Check the four conditions for each model.',
                     [('a', '$\\max z=3x_1+2x_2$, $\\ x_1+x_2\\le10$, $\\ x_1\\le6$, $\\ 2x_1+x_2\\le14$, $\\ x_1,x_2\\ge0$', True),
                      ('b', '$\\min z=3x_1+2x_2$, $\\ x_1+x_2\\ge4$, $\\ x_1,x_2\\ge0$', True),
                      ('c', '$\\max z=x_1+x_2$, $\\ x_1-x_2\\le-1$, $\\ x_1,x_2\\ge0$', True)],
                     'SOLUTION', [
                         nstep(1, None, None, html_=lead('(a) <b>Yes.</b> Maximize, all rows $\\le$, $\\mathbf b=(10,6,14)\\ge\\mathbf 0$, $\\mathbf x\\ge\\mathbf0$.', 'font-size:34px'), top=0),
                         nstep(2, None, None, html_=lead('(b) <b>No.</b> It minimizes, and the row is $\\ge$. Converted: $\\max -3x_1-2x_2$, $-x_1-x_2\\le-4$, $x_1,x_2\\ge0$, which still has $b&lt;0$.'.replace('&lt;', '<'), 'font-size:34px')),
                         nstep(3, None, None, html_=lead('(c) <b>No.</b> The right-hand side $-1$ is negative.', 'font-size:34px')),
                     ], p='24', aside='Model (a) is the spectrum model of Sections 1 and 3.'))

    s.append(summary((E5, 'Standard form'), [
        card('Definition', M('\\max\\ \\mathbf c^{\\mathsf T}\\mathbf x,\\ A\\mathbf x\\le\\mathbf b,\\ \\mathbf x\\ge\\mathbf 0,\\ \\mathbf b\\ge\\mathbf 0', 38)),
        card('Starting corner', lead('With $\\mathbf b\\ge\\mathbf 0$ the origin is a feasible corner.', 'font-size:34px'), 'red'),
        card('Nonnegativity', lead('State the sign of each variable. A free variable becomes $x_j^{+}-x_j^{-}$.', 'font-size:34px'), 'gold'),
        card('Conversions', lead('$\\min z\\to\\max(-z)$; multiply a $\\ge$ row by $-1$ and reverse it.', 'font-size:34px')),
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

    code = '''import pulp

prob = pulp.LpProblem("traffic_mix", pulp.LpMaximize)
x1 = pulp.LpVariable("x1", lowBound=0)    # video
x2 = pulp.LpVariable("x2", lowBound=0)    # data

prob += 15*x1 + 10*x2                    # revenue
prob += x1 <= 2                          # video demand
prob += x2 <= 3                          # data demand
prob += x1 + x2 <= 4                     # link capacity

prob.solve(pulp.HiGHS(msg=False, threads=1))
print(pulp.LpStatus[prob.status])           # read the status first
if prob.status == pulp.LpStatusOptimal:
    print(x1.value(), x2.value(), pulp.value(prob.objective))'''
    s.append(slide('The traffic-mix model in Python', E6, '''  <div style="display:grid;grid-template-columns:1fr 520px;gap:50px;align-items:start">
   ''' + codesvg(code, 'Python code for the traffic-mix model') + '''
   <div class="f">''' + tbox('Output', '<pre style="margin:0;font:400 28px/1.4 Menlo,Consolas,monospace;color:#23264A">Optimal<br>2.0 2.0 50.0</pre>')
        + lead('Each line of the model is one line of code: variables with their bounds, objective, constraints.', 'margin-top:30px')
        + lead('Always read the <b>status</b> first: Optimal, Infeasible or Unbounded.', 'margin-top:18px') + '''</div>
  </div>''', p='28', aside='The solver confirms the graphical result (2, 2), z = 50.'))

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
        p='29', aside='The next two examples show the first and third pitfalls.'))

    s.append(example('A forgotten sign constraint', E6, 'Extra example',
                     'Minimize $z=3x_1+2x_2$ subject to $x_1+x_2\\ge4$ and $x_1+3x_2\\ge6$. The modeller forgets $x_1,x_2\\ge0$.',
                     [('a', 'Show that $z$ can be made as small as we like.', True), ('b', 'What did the full model give?', True)],
                     'SOLUTION', [
                         nstep(1, '\\mathbf x(t)=(4-t,\\ t),\\quad t\\ge 1', 'a ray along the first line; $x_1&lt;0$ once $t&gt;4$'.replace('&lt;', '<').replace('&gt;', '>'), 42, top=0),
                         nstep(2, '\\begin{aligned}x_1+x_2&=4\\ \\checkmark\\\\x_1+3x_2&=4+2t\\ge6\\ \\checkmark\\end{aligned}', 'both rows hold for $t\\ge1$', 40),
                         nstep(3, 'z=3(4-t)+2t=12-t\\to-\\infty', 'the solver reports Unbounded', 42),
                         nstep(4, '\\text{with } \\mathbf x\\ge\\mathbf 0:\\ \\ \\mathbf x^{*}=(0,4),\\ z^{*}=8', 'the graphical minimization of Section 3', 40),
                     ], p='29', aside='Negative amounts make the cost fall without limit.'))

    s.append(example('Mixed units', E6, 'Extra example',
                     'In the traffic-mix model, $x_1,x_2$ are in units of $100$ Mb/s. The link capacity is typed as $400$ (Mb/s) instead of $4$.',
                     [('a', 'Solve the wrong model.', True), ('b', 'How does common sense catch the error?', True)],
                     'SOLUTION', [
                         nstep(1, 'x_1+x_2\\le2+3=5<400', 'the capacity row is never tight; the demands $2$ and $3$ are the only limits', 42, top=0),
                         nstep(2, '\\mathbf x=(2,3),\\quad z=15(2)+10(3)=60', 'the solver result', 42),
                         nstep(3, '(2,3):\\ x_1+x_2=5\\ \\text{units}=500\\ \\text{Mb/s}&gt;400\\ \\text{Mb/s}'.replace('&gt;', '>'), 'the plan overloads the real link', 34),
                         nstep(4, None, None, html_=lead('Write every row in one unit. With $x_1+x_2\\le4$ the answer is $z^{*}=50$.', 'font-size:34px')),
                     ], p='29', extra_panel=vis.units(), aside='A revenue above the common-sense plan is a warning sign here.'))

    s.append(slide('Chapter summary', E6, '''  <div style="display:grid;grid-template-columns:1fr 1fr;gap:32px">
   ''' + card('A tool for decisions', lead('LP is a basic tool for optimal decisions. It models real limits with linear equations and inequalities.', 'font-size:34px'))
        + card('Corner points', lead('With $\\mathbf x\\ge\\mathbf 0$: if an optimum exists, a feasible corner point is optimal.', 'font-size:34px'), 'red')
        + card('Valid results', lead('Results are valid only with accurate data and assumptions that hold.', 'font-size:34px'), 'gold')
        + card('Interpretation', lead('Understanding the model helps us check its results and explain them.', 'font-size:34px')) + '''
  </div>''', p='30', kind='dark', st='Introduction to Linear Programming', aside='Summary of the chapter.'))

    # ================================================================ Section 7
    s.append(opener(7, E7, ['Data', 'Formulation', 'Solution', 'Check'], '31–33',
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

    G = 'Minimize $z=4x_1+3x_2+2x_3$ subject to protein $30x_1+10x_2+5x_3\\ge180$, carbohydrate $20x_1+40x_2+10x_3=200$, vitamins $5x_1+2x_2+8x_3\\le30$, $x_1,x_2,x_3\\ge0$.'
    s.append(example('Solving the meal plan', E7, 'Example · step 1', G,
                     [('a', 'Use the equality to remove $x_1$.', True), ('b', 'Rewrite the protein and vitamin rows.', False), ('c', 'Find the cheapest plan.', False)],
                     'SOLUTION (a)', [
                         nstep(1, '\\begin{aligned}20x_1&=200-40x_2-10x_3\\\\x_1&=10-2x_2-0.5x_3\\end{aligned}', 'move the $x_2,x_3$ terms of the carbohydrate row right, divide by $20$', 42, top=0),
                         nstep(2, '\\begin{aligned}30(10-2x_2-0.5x_3)+10x_2+5x_3&\\ge180\\\\300-60x_2-15x_3+10x_2+5x_3&\\ge180\\\\300-50x_2-10x_3&\\ge180\\end{aligned}', 'substitute into protein, expand, collect; $x_1\\ge0$ needs $2x_2+0.5x_3\\le10$', 36),
                     ], p='33', label='EXAMPLE', aside='The equality ties x1 to x2 and x3.'))
    s.append(example('Solving the meal plan', E7, 'Example · step 2', G,
                     [('a', 'Use the equality to remove $x_1$.', False), ('b', 'Rewrite the protein and vitamin rows.', True), ('c', 'Find the cheapest plan.', False)],
                     'SOLUTION (b)', [
                         nstep(3, '\\begin{aligned}5(10-2x_2-0.5x_3)+2x_2+8x_3&\\le30\\\\50-10x_2-2.5x_3+2x_2+8x_3&\\le30\\\\50-8x_2+5.5x_3&\\le30\\end{aligned}', 'substitute into vitamins, expand, collect', 36, top=0),
                         nstep(4, '\\begin{aligned}50x_2+10x_3\\le120&\\ \\Rightarrow\\ 5x_2+x_3\\le12\\\\-8x_2+5.5x_3\\le-20&\\ \\Rightarrow\\ 8x_2-5.5x_3\\ge20\\end{aligned}', 'protein: move terms, divide by $10$; vitamins: subtract $50$, multiply by $-1$ and reverse', 38),
                     ], p='33', label='EXAMPLE', aside='Common error: multiplying the vitamin row by −1 without reversing ≤.'))

    DI = [(5, 1, '<=', 12), (8, -5.5, '>=', 20)]
    f = Fig((1.8, 3.4), (0, 1.6), xstep=0.4, ystep=0.4, xlabel='x_2', ylabel='x_3', label='In the (x2, x3) plane the protein side lies left of 5x2 + x3 = 12 and the vitamin side right of 8x2 − 5.5x3 = 20; they do not meet where x3 ≥ 0',
            fmt=lambda v: f'{v:.1f}')
    f.region([DI[0]], fill=PALE)
    f.region([DI[1]], fill='#F6E3A1')
    f.line(5, 1, 12, label='5x_2 + x_3 = 12', at=(2.13, 1.35), dx=14, dy=0)
    f.line(8, -5.5, 20, label='8x_2 − 5.5x_3 = 20', at=(3.19, 1.0), dx=-14, dy=0, anchor='end')
    f.dot(2.4, 0, label='2.4', dx=-10, dy=-14, anchor='end')
    f.dot(2.5, 0, label='2.5', dx=36, dy=-12)
    s.append(example('Solving the meal plan', E7, 'Example · step 3', G,
                     [('a', 'Use the equality to remove $x_1$.', False), ('b', 'Rewrite the protein and vitamin rows.', False), ('c', 'Find the cheapest plan.', True)],
                     'SOLUTION (c)', [
                         nstep(5, '\\begin{aligned}x_2&\\le2.4-0.2\\,x_3\\le2.4\\\\x_2&\\ge2.5+0.6875\\,x_3\\ge2.5\\end{aligned}', 'divide by $5$ and by $8$; both steps use $x_3\\ge0$', 38, top=0),
                         nstep(6, '2.5>2.4\\ \\Rightarrow\\ \\text{no feasible plan}', 'the model is <b>infeasible</b>: no meal plan meets all three requirements', 40, top=22),
                     ], p='33', label='EXAMPLE', aside='A solver reports the status Infeasible for this model.'))
    s.append(slide('Why no meal plan exists', E7, two(
        lead('After $x_1$ is removed, each requirement keeps one side of a line in the $(x_2,x_3)$ plane.')
        + lead('Protein keeps the side <b>left</b> of $5x_2+x_3=12$.', 'margin-top:18px', f=True)
        + lead('Vitamins keep the side <b>right</b> of $8x_2-5.5x_3=20$.', 'margin-top:14px', f=True)
        + lead('At $x_3=0$ the gap is $2.4&lt;x_2&lt;2.5$. For $x_3&gt;0$ the lines move further apart, so the two sides never meet.'.replace('&lt;', '<').replace('&gt;', '>'), 'margin-top:18px', f=True),
        f.svg()), p='33', kind='tint', st='Example · the picture', aside='The empty overlap is the graphical sign of an infeasible model.'))

    s.append(example('A relaxed protein requirement', E7, 'Example · check',
                     'Lower the protein need from $180$ g to $175$ g. All other data stay the same.',
                     [('a', 'Repeat steps 2–5 and find the feasible plans.', True), ('b', 'Find the cost and check every requirement.', True)],
                     'SOLUTION', [
                         nstep(1, '300-50x_2-10x_3\\ge175\\ \\Rightarrow\\ x_2\\le2.5-0.2\\,x_3', 'the protein row with $175$', 36, top=0),
                         nstep(2, '\\begin{aligned}2.5+0.6875\\,x_3&\\le2.5-0.2\\,x_3\\\\0.8875\\,x_3&\\le0\\ \\Rightarrow\\ x_3=0,\\ \\ x_2=2.5\\end{aligned}', 'the lower bound on $x_2$ may not exceed the upper one; with $x_3\\ge0$ only $x_3=0$ is left', 34, top=16),
                         nstep(3, '\\begin{aligned}x_1&=10-2(2.5)-0=5\\\\z^{*}&=4(5)+3(2.5)=\\R{27.5}\\end{aligned}', 'the only feasible plan, so it is optimal', 34, top=16),
                         nstep(4, '175\\ge175,\\ \\ 200=200,\\ \\ 30\\le30\\ \\checkmark', 'protein $150+25$, carbohydrate $100+100$, vitamins $25+5$', 34, top=16),
                     ], p='33', label='EXAMPLE', aside='Relaxing protein to 175 g makes exactly one plan feasible: (5, 2.5, 0).'))

    s.append(summary((E7, 'What the meal plan shows'), [
        card('Three row types', lead('“At least” gives $\\ge$, “exactly” gives $=$, “at most” gives $\\le$.', 'font-size:34px')),
        card('Use an equality', lead('Solve it for one variable and substitute. The model loses one variable.', 'font-size:34px'), 'red'),
        card('Infeasible data', lead('With $180$ g of protein no plan exists. A solver reports Infeasible.', 'font-size:34px'), 'gold'),
        card('Small change, new answer', lead('With $175$ g the only plan is $(5,\\,2.5,\\,0)$, cost $27.5$.', 'font-size:34px')),
    ], p='31–33', aside='Summary of the home exercise.'))
    return '\n'.join(s)
