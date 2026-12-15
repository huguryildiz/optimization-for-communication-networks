"""Ch. 3 slides, sections 1-4: cover, contents, background, corners, slack form, one simplex step."""
from math import comb
from kit import *
import figs

S1, S2, S3, S4 = 'Background', 'Corners and Three Properties', 'From Inequalities to Equations', 'One Simplex Step'
MIX = Tab.start([15, 10], [[1, 0], [0, 1], [1, 1]], [2, 3, 4])

def cover():
    return ('<section class="slide cover" data-p="">\n <div style="flex:1;display:grid;grid-template-columns:1fr auto;align-items:center">\n  <div>\n'
            '   <p class="cv-eb">EE 512 &nbsp;•&nbsp; Optimization for Communication Networks</p>\n'
            '   <svg width="200" height="8" aria-label="Accent rule" style="display:block;margin:36px 0 52px"><rect width="200" height="8" fill="#C8102E"/></svg>\n'
            '   <p class="cv-ch">CHAPTER 3</p>\n   <p class="cv-t" style="margin-top:18px">The Simplex Method</p>\n  </div>\n  <p class="bignum">3</p>\n </div>\n'
            ' <div class="cv-band"><p><b>Dr. Huseyin Ugur Yildiz</b> &nbsp;·&nbsp; reading: Chinneck, <i>Practical Optimization: A Gentle Introduction</i>, Chapters 3–4</p></div>\n <aside>Cover of the Chapter 3 deck.</aside>\n</section>\n')

def contents():
    L = ['Background', 'Corners and Three Properties', 'From Inequalities to Equations', 'One Simplex Step']
    R = ['The Simplex Tableau', 'A Three-Variable Example', 'Special Cases']
    col = lambda xs, k0: '<div>' + ''.join(f'<p><b>{k0 + i}</b>{x}</p>' for i, x in enumerate(xs)) + '</div>'
    return slide('Contents', 'What this chapter covers', stage(
        f'<div class="toc" style="display:grid;grid-template-columns:1fr 1fr;gap:0 80px">{col(L, 1)}{col(R, 5)}</div>'),
        'Sections of Chapter 3, in the order of the notes.')

def li(t, f=False, size=38):
    return f'<p class="li{" f" if f else ""}" style="font-size:{size}px"><span class="sq">■</span><span>{t}</span></p>'

# ------------------------------------------------------------------ section 1
def sec1():
    out = [opener(1, 'Background', p='2–3')]
    out.append(slide(S1, 'Origins of the simplex method', stage(
        '<div style="display:grid;grid-template-columns:1fr 690px;gap:48px;align-items:center"><div>' +
        li('George Dantzig proposed the simplex method in 1947 for linear programs.', size=36) +
        li('The first large runs, in the late 1940s, were done by hand on desk calculators.', True, 36) +
        li('Today a computer does the same arithmetic quickly and with high accuracy.', True, 36) +
        li('The method has not changed in its core. It is still inside modern solvers.', True, 36) +
        li('It became a base of operations research and of industrial optimization software.', True, 36) + '</div>' +
        illus('simplex', 'A many-faceted solid among a cell tower, a satellite dish, a data center and routers; a red path climbs from corner to corner to a flag on the top corner', 690) + '</div>'),
        'Notes p. 2. Dantzig proposed the method in 1947; the first large hand computations followed in the late 1940s.', '2'))
    out.append(slide(S1, 'Strengths of the simplex method', stage(
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:32px">' +
        card('Corners only', lead('It visits corner points in an order. It never tries the infinitely many interior points.', style='font-size:36px')) +
        card('Fast in practice', lead('Its worst case grows exponentially with the size. It often solves practical problems quickly, and for small and medium problems it often beats interior-point solvers.', style='font-size:32px'), 'red', True) +
        card('Prices of resources', lead('Its final table gives the gain from one more unit of each resource, while the basis stays feasible: the shadow price.', style='font-size:36px'), 'gold', True) +
        card('What if the data change', lead('The same table supports sensitivity analysis: how the optimum reacts when the data change.', style='font-size:36px'), '', True) +
        '</div>'), 'Notes p. 3. Shadow prices return in Section 5.', '3'))
    pan = panel('EXTRA EXAMPLE', 'A program has <i>n</i> variables and <i>m</i> constraints of type ≤. With the <i>n</i> sign constraints there are <i>n</i> + <i>m</i> boundary lines (or planes); a corner is fixed by <i>n</i> independent ones.',
                [('a', 'Bound the number of corners when <i>n</i> = 2 and <i>m</i> = 3.', True),
                 ('b', 'Bound it when <i>n</i> = 10 and <i>m</i> = 20.', True),
                 ('c', 'At one million candidates per second, how long does checking all of (b) take?', True)])
    sol = solv('SOLUTION', [
        nstep(1, M('\\binom{n+m}{n}\\ \\text{ways to pick } n \\text{ of the } n+m', 38), 'some choices give no point or an infeasible one: an upper bound', mt=0),
        nstep(2, M('n=2,\\ m=3:\\quad \\binom{5}{2}=10', 40), 'the traffic-mix model of Ch. 2 has 5 boundary lines', mt=22),
        nstep(3, M('n=10,\\ m=20:\\quad \\binom{30}{10}=30\\,045\\,015', 40), mt=22),
        nstep(4, M('30\\,045\\,015\\,/\\,10^{6}\\ \\text{per s}\\approx 30\\ \\text{s}', 40), 'the simplex method often visits only a few corners', mt=16)])
    out.append(example(S1, 'Counting candidate corners', 'Extra example', pan, sol, 'Extra example, added. The bound C(n+m, n) is used again in Section 2.'))
    out.append(slide(S1, 'Summary', stage('<div style="display:grid;grid-template-columns:1fr 1fr;gap:32px">' +
        card('Origin', lead('Dantzig, 1947. The core steps are unchanged.', style='font-size:36px')) +
        card('Idea', lead('Move between corner points. Skip the interior.', style='font-size:36px'), 'red') +
        card('By-products', lead('Shadow prices and sensitivity come from the final table.', style='font-size:36px'), 'gold') +
        card('Corner enumeration', M('\\binom{n+m}{n}\\ \\text{grows too fast}', 44)) + '</div>'), 'Summary of Section 1.', '2–3', 'dark'))
    return out

# ------------------------------------------------------------------ section 2
def sec2():
    out = [opener(2, 'Corners and Three Properties', p='4–9')]
    out.append(slide(S2, 'The running model: the traffic mix', stage(
        '<div style="display:grid;grid-template-columns:1fr 760px;gap:50px;align-items:center"><div>' +
        lead('An access link carries video, ' + m('x_1') + ', and data, ' + m('x_2') + ', in units of 100 Mb/s.', style='font-size:36px') +
        lead('Each unit earns revenue: 15 for video, 10 for data.', style='font-size:36px;margin-top:18px') +
        M('\\begin{aligned}\\max\\ z&=15x_1+10x_2\\\\ x_1&\\le 2 &&\\text{video demand}\\\\ x_2&\\le 3 &&\\text{data demand}\\\\ x_1+x_2&\\le 4 &&\\text{link capacity}\\\\ x_1,\\,x_2&\\ge 0\\end{aligned}', 44, 'f') +
        ann('Chapter 2 found the optimum (2, 2), z = 50, by drawing.', 'margin-top:18px', True) +
        '</div>' + figs.walk([(0, 0)], [0], False, w=760, h=640, aria='The traffic-mix region with its three constraint lines') + '</div>'),
        'Notes pp. 4–8 use this model. The data are those of Chapter 2; the story is the traffic mix.', '4'))
    out.append(slide(S2, 'Five kinds of points', stage(
        '<div style="display:grid;grid-template-columns:1fr 760px;gap:44px;align-items:center"><div>' +
        tbox('Solution', '<p>Any point of the plane. It may break some constraints.</p>', sm=True) +
        tbox('Feasible solution', '<p>A point that meets every constraint.</p>', f=True, style='margin-top:16px', sm=True) +
        tbox('Corner point', '<p>A point where two or more boundary lines cross.</p>', f=True, style='margin-top:16px', sm=True) +
        tbox('Feasible corner', '<p>A corner that meets every constraint.</p>', f=True, style='margin-top:16px', sm=True) +
        tbox('Adjacent corners', '<p>Two feasible corners joined by one edge of the region.</p>', True, True, 'margin-top:16px', sm=True) +
        '</div>' + figs.classify() + '</div>'),
        'Notes pp. 4–5. The two thick edges join (2,2) to its adjacent corners (2,0) and (1,3).', '4–5'))
    out.append(slide(S2, 'Three properties of linear programs', stage(
        tbox('Property 1', '<p>If an optimal solution exists and the region has a corner, some feasible corner is optimal.</p>') +
        tbox('Property 2', '<p>A feasible corner is optimal if no edge leaving it, to a corner or without end, improves z.</p>', f=True, style='margin-top:14px') +
        tbox('Property 3', '<p>There are only finitely many corners.</p>', f=True, style='margin-top:14px') +
        tbox('Consequence', '<p>Search the corners along improving edges. If every move raises z strictly, the search ends.</p>', True, True, 'margin-top:14px'),
        'justify-content:flex-start'), 'Notes p. 6. The next three slides give the reason for each property.', '6'))
    out.append(slide(S2, 'Property 1: an optimal corner', stage(
        '<div style="display:grid;grid-template-columns:1fr 640px;gap:40px;align-items:start"><div>' +
        lead('Take two points A and B. Every point between them has the form', style='font-size:36px') +
        nstep(1, M('P=(1-t)A+tB,\\qquad 0\\le t\\le 1', 44), f=False, mt=14) +
        nstep(2, M('z(P)=(1-t)\\,z(A)+t\\,z(B)', 44), 'z is linear, so it mixes the two end values with the same weights') +
        nstep(3, M('z(P)\\le\\max\\{z(A),\\,z(B)\\}', 44), 'a weighted average is never above the larger value') +
        nstep(4, lead('In a bounded region every point is a weighted average of corners, so some corner is at least as good as any point. This proves Property 1 for bounded regions.', style='font-size:34px')) +
        '</div><div class="f">' + card('Check on the edge x₁ = 2', M('\\begin{aligned}A&=(2,0),\\ z=30\\\\B&=(2,2),\\ z=50\\\\P&=(2,1)\\ (t=\\tfrac12)\\\\z(P)&=15(2)+10(1)=40\\\\&=\\tfrac12(30)+\\tfrac12(50)\\end{aligned}', 40)) + '</div></div>',
        'justify-content:flex-start'),
        'Notes pp. 6 and 9. For an unbounded region the property needs the region to have a corner. An optimum may also be reached at non-corner points (Section 7), but some corner is always among the optima when an optimum exists.', '6, 9'))
    out.append(slide(S2, 'Objective lines and corner points', stage(
        '<div style="display:grid;grid-template-columns:1fr 760px;gap:44px;align-items:center"><div>' +
        lead('The lines of equal revenue, z = 15x₁ + 10x₂ = const, are parallel.', style='font-size:36px') +
        lead('Sliding the line in the direction of larger z, it leaves the region last at a corner.', style='font-size:36px;margin-top:22px', f=True) +
        lead('For this objective an interior point can always be improved: a small step in the direction (15, 10) stays feasible and raises z.', style='font-size:36px;margin-top:22px', f=True) +
        ann('So the simplex method ignores the interior and works with the finitely many corners.', 'margin-top:22px', True) +
        '</div>' + figs.iso() + '</div>'),
        'Notes p. 9. The iso-profit picture of Chapter 2, seen again.', '9'))
    out.append(slide(S2, 'Property 2 at the corner (2, 2)', stage(
        lead('At (2, 2) the lines x₁ = 2 and x₁ + x₂ = 4 are active (they hold with equality). Write x₁ and x₂ through the unused amounts on these two lines:', style='font-size:34px') +
        nstep(1, M('u=2-x_1\\ge 0,\\qquad v=4-x_1-x_2\\ge 0', 42), 'u and v are 0 at (2,2) and grow when we leave the two lines', mt=18) +
        nstep(2, M('x_1=2-u,\\qquad x_2=4-x_1-v=2+u-v', 42), 'solve the two definitions for x₁ and x₂') +
        nstep(3, M('z=15(2-u)+10(2+u-v)=50-5u-10v', 42), 'substitute into z = 15x₁ + 10x₂') +
        nstep(4, M('u\\ge0,\\ v\\ge0\\ \\Rightarrow\\ z\\le 50\\ \\text{for every feasible point}', 42), 'raising u moves along one edge, raising v along the other; both lower z') +
        ann('In general every feasible direction from a corner combines its edge directions; if no edge improves z, no direction does.', 'margin-top:18px', True),
        'justify-content:flex-start'),
        'Notes p. 6. This is the same calculation that row 0 of the optimal tableau does in Section 5 (u is the slack s1, v the slack s3).', '6'))
    out.append(slide(S2, 'Property 3: finitely many corners, and termination', stage(
        nstep(1, M('\\text{a corner}=\\text{the crossing of } n \\text{ of the } n+m \\text{ boundaries}', 42), 'n variables, m constraints, plus the n sign constraints', f=False, mt=0) +
        nstep(2, M('\\#\\text{corners}\\le\\binom{n+m}{n}<\\infty', 44)) +
        nstep(3, M('\\text{traffic mix: } \\binom{5}{2}=10\\ \\text{pairs},\\ 8\\ \\text{crossings},\\ 5\\ \\text{feasible corners}', 40)) +
        nstep(4, lead('If every move raises z strictly, no corner is visited twice and the search stops after finitely many moves.', style='font-size:34px'),
              'two pairs are parallel lines (x₁ = 0 and 2, x₂ = 0 and 3); a move that leaves z unchanged is handled in Section 7'),
        'justify-content:flex-start'), 'Notes p. 6. Termination needs strict improvement or an anti-cycling rule (Section 7).', '6'))
    out.append(slide(S2, 'The two phases of the simplex method', stage(
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:40px">' +
        card('Phase 1', lead('Find a first feasible corner.', style='font-size:36px') +
             M('\\max\\ c^{\\mathsf T}x,\\ Ax\\le b,\\ x\\ge0,\\ b\\ge 0', 40) +
             lead('In this form the origin is feasible: 0 ≤ b holds row by row.', style='font-size:34px;margin-top:10px') +
             ann('If some right-hand side is negative, the origin is not feasible. Chapter 4 shows what to do then.', 'margin-top:12px')) +
        card('Phase 2', lead('Move along an edge that raises z.', style='font-size:36px') +
             lead('If an improving edge has no end, z is unbounded: stop.', style='font-size:36px;margin-top:14px') +
             lead('Stop when no edge raises z. That corner is the optimum x*, with value z*.', style='font-size:36px;margin-top:14px'), 'red', True) +
        '</div>'), 'Notes p. 7. The origin is feasible when every right-hand side is nonnegative.', '7'))
    out.append(slide(S2, 'The simplex walk on the traffic mix', stage(
        '<div style="display:grid;grid-template-columns:1fr 760px;gap:44px;align-items:center"><div>' +
        nstep(1, lead('Start at (0, 0), where z = 0.', style='font-size:36px'), f=False, mt=0) +
        nstep(2, lead('Move to (2, 0): z = 30.', style='font-size:36px'), mt=24) +
        nstep(3, lead('Move to (2, 2): z = 50.', style='font-size:36px'), mt=24) +
        nstep(4, lead('Neighbors of (2, 2): (2, 0) with 30, (1, 3) with 45.', style='font-size:36px'), mt=24) +
        nstep(5, lead('Both are worse, so (2, 2) is optimal: z* = 50.', style='font-size:36px'), 'Property 2', mt=24) +
        '</div>' + figs.walk([(0, 0), (2, 0), (2, 2)], [0, 30, 50], True, [((1, 3), 'z = 45'), ((0, 3), 'z = 30')]) + '</div>'),
        'Notes p. 8. The corners (1,3) and (0,3) are never visited.', '8'))
    # extra examples
    pan = panel('EXTRA EXAMPLE', given('The traffic-mix region:', lp(None, MIXC)),
                [('a', 'Classify (1, 1), (3, 1), (2, 3) and (1, 3).', True), ('b', 'Are (0, 0) and (2, 2) adjacent?', False)])
    sol = solv('SOLUTION (a)', [
        nstep(1, lead('(1, 1): 1 ≤ 2, 1 ≤ 3, 2 ≤ 4. A feasible solution, on no boundary line: not a corner.', style='font-size:32px'), f=False, mt=0),
        nstep(2, lead('(3, 1): 3 > 2. An infeasible solution, on one boundary line only: not a corner.', style='font-size:32px'), mt=26),
        nstep(3, lead('(2, 3): on x₁ = 2 and x₂ = 3, so a corner. But 2 + 3 = 5 > 4: an infeasible corner.', style='font-size:32px'), mt=26),
        nstep(4, lead('(1, 3): on x₂ = 3 and x₁ + x₂ = 4, and 1 ≤ 2. A feasible corner.', style='font-size:32px'), mt=26)])
    out.append(example(S2, 'Classifying points', 'Extra example · part (a)', pan, sol, 'Extra example, added.'))
    pan = panel('EXTRA EXAMPLE', given('The traffic-mix region:', lp(None, MIXC)),
                [('a', 'Classify (1, 1), (3, 1), (2, 3) and (1, 3).', False), ('b', 'Are (0, 0) and (2, 2) adjacent?', True)])
    sol = solv('SOLUTION (b)', [
        nstep(5, lead('Active lines at (0, 0): x₁ = 0 and x₂ = 0.', style='font-size:34px'), f=False, mt=0),
        nstep(6, lead('Active lines at (2, 2): x₁ = 2 and x₁ + x₂ = 4.', style='font-size:34px'), mt=26),
        nstep(7, lead('They share no active line, so no edge joins them. <b>Not adjacent.</b>', style='font-size:34px'), mt=26),
        nstep(8, lead('In this two-variable region adjacent corners share one active line: (2, 2) and (2, 0) share x₁ = 2.', style='font-size:34px'), mt=26)])
    out.append(example(S2, 'Classifying points', 'Extra example · part (b)', pan, sol, 'Extra example, added.'))
    pan = panel('EXTRA EXAMPLE', given('Keep the traffic-mix region, but let data earn more:', lp('z = 10x_1 + 15x_2', MIXC)),
                [('a', 'Walk from (0, 0) along edges, always to the best adjacent corner.', True), ('b', 'Show that the last corner is optimal.', True)])
    sol = solv('SOLUTION', [
        figs.walk_other(w=520, h=390),
        nstep(1, lead('(0, 0) → (0, 3): z = 45, better than (2, 0) with 20.', style='font-size:30px'), mt=10),
        nstep(2, lead('(0, 3) → (1, 3): z = 10 + 45 = 55.', style='font-size:30px'), mt=12),
        nstep(3, lead('Neighbors of (1, 3): (0, 3) with 45 and (2, 2) with 50. Both are worse: z* = 55.', style='font-size:30px'), mt=12)])
    out.append(example(S2, 'A corner walk with another objective', 'Extra example', pan, sol, 'Extra example, added. Checked by a solver: optimum (1,3), z = 55.'))
    out.append(slide(S2, 'Summary', stage('<div style="display:grid;grid-template-columns:1fr 1fr;gap:28px">' +
        card('Feasible corner', lead('A crossing of boundary lines that meets every constraint.', style='font-size:34px')) +
        card('Property 1', lead('If an optimum exists and the region has a corner, some corner is optimal.', style='font-size:34px'), 'red') +
        card('Property 2', M('z=50-5u-10v\\le 50', 44), 'gold') +
        card('Property 3', M('\\#\\text{corners}\\le\\binom{n+m}{n}', 44)) + '</div>'), 'Summary of Section 2.', '4–9', 'dark'))
    return out

# ------------------------------------------------------------------ section 3
def sec3():
    out = [opener(3, 'From Inequalities to Equations', p='10–15')]
    out.append(slide(S3, 'Slack variables', stage(
        '<div style="display:grid;grid-template-columns:1fr 760px;gap:44px;align-items:center"><div>' +
        tbox('Slack variable', '<p>The unused part of a ≤ limit. Adding it turns the inequality into an equation.</p>') +
        nstep(1, M('x_1\\le 2\\quad\\Longleftrightarrow\\quad x_1+s_1=2,\\ \\ s_1\\ge0', 42), 's₁ ≥ 0 is what keeps x₁ ≤ 2', mt=30) +
        nstep(2, M('s_1=2-x_1', 42), 'at the plan (1, 1): s₁ = 1, one unit of video demand unused') +
        nstep(3, lead('Equations can be handled by row operations instead of by drawing.', style='font-size:34px')) +
        '</div>' + figs.slack() + '</div>'), 'Notes p. 10.', '10'))
    out.append(slide(S3, 'The traffic mix as equations', stage(
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:50px;align-items:center"><div>' +
        M('\\max\\ z=15x_1+10x_2', 46) + M('\\begin{array}{rrrrrcl} x_1 & & +\\,s_1 & & & = & 2\\\\ & x_2 & & +\\,s_2 & & = & 3\\\\ x_1 & +\\,x_2 & & & +\\,s_3 & = & 4\\end{array}', 46, 'f') + M('x_1,x_2,s_1,s_2,s_3\\ge0', 44, 'f') +
        '</div><div>' + card('Two kinds of variables', lead('Original: x₁, x₂, the decisions.', style='font-size:34px') + lead('Slack: s₁, s₂, s₃, one per constraint.', style='font-size:34px;margin-top:12px')) +
        card('One slack per row', lead('Each slack appears in its own row only, with coefficient 1.', style='font-size:34px'), 'red', True, 'margin-top:28px') +
        '</div></div>'), 'Notes p. 11. Laid out so the slack columns form an identity block.', '11'))
    out.append(slide(S3, 'Each variable at zero is one line', stage(
        '<div style="display:grid;grid-template-columns:1fr 760px;gap:44px;align-items:center"><div>' +
        lead('x₁ = 0: on the boundary of x₁ ≥ 0.', style='font-size:34px') +
        lead('x₂ = 0: on the boundary of x₂ ≥ 0.', style='font-size:34px;margin-top:14px') +
        lead('s₁ = 0: on the line x₁ = 2.', style='font-size:34px;margin-top:14px', f=True) +
        lead('s₂ = 0: on the line x₂ = 3.', style='font-size:34px;margin-top:14px', f=True) +
        lead('s₃ = 0: on the line x₁ + x₂ = 4.', style='font-size:34px;margin-top:14px', f=True) +
        ann('A variable is 0 exactly on its own boundary line.', 'margin-top:22px', True) +
        '</div>' + figs.zero_lines() + '</div>'), 'Notes p. 14.', '14'))
    out.append(slide(S3, 'Augmented, basic and basic feasible solutions', stage(
        tbox('Augmented solution', '<p>The values of all variables, original and slack: (x₁, x₂, s₁, s₂, s₃) = (2, 2, 0, 1, 0).</p>') +
        tbox('Basic solution', '<p>Set two variables to 0 so that the equations fix the other three uniquely: a crossing of boundary lines. Example: (2, 3, 0, 0, −1).</p>', f=True, style='margin-top:20px') +
        tbox('Basic feasible solution (BFS)', '<p>A basic solution with every variable ≥ 0: a feasible corner. Example: (0, 3, 2, 0, 1).</p>', f=True, style='margin-top:20px') +
        ann('(2, 3, 0, 0, −1) is not feasible: s₃ = −1 < 0, so x₁ + x₂ = 5 breaks the capacity.', 'margin-top:20px', True),
        'justify-content:flex-start'), 'Notes p. 12, with the five variables of the traffic mix in the order x1, x2, s1, s2, s3.', '12'))
    out.append(slide(S3, 'Degrees of freedom', stage(
        nstep(1, M('\\mathrm{df}=\\#\\text{variables}-\\#\\text{independent equations}', 44), f=False, mt=0) +
        nstep(2, M('\\text{traffic mix: }\\ \\mathrm{df}=\\underbrace{5}_{x_1,x_2,s_1,s_2,s_3}-\\underbrace{3}_{\\text{equations}}=2', 46)) +
        nstep(3, lead('Set df = 2 variables to 0. If their two boundary lines cross, they fix one point.', style='font-size:36px')) +
        nstep(4, lead('Solve the 3 equations for the other 3 variables.', style='font-size:36px')),
        'justify-content:flex-start'), 'Notes p. 13–14.', '13–14'))
    out.append(slide(S3, 'Basic and nonbasic variables', stage(
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:34px">' +
        card('Nonbasic', lead('Held at 0 by the method. Its boundary is active (binding).', style='font-size:34px') + lead('There are df of them.', style='font-size:34px;margin-top:10px')) +
        card('Basic', lead('Solved from the equations, one per equation. Usually positive; it may be 0 at a degenerate corner (Section 7).', style='font-size:34px'), 'red') +
        card('Basis', lead('The set of basic variables; their columns must be independent. It fixes the corner and z.', style='font-size:34px'), 'gold', True) +
        card('One move', lead('One nonbasic variable becomes basic and one basic variable becomes nonbasic. A positive step reaches an adjacent corner.', style='font-size:34px'), '', True) +
        '</div>'), 'Notes p. 12 and 15. A basic variable can be 0 (degeneracy, Section 7), so basic does not mean nonzero.', '12, 15'))
    pan = panel('EXTRA EXAMPLE', given('The traffic mix as equations:', lp(None, ['x_1 + s_1 = 2', 'x_2 + s_2 = 3', 'x_1 + x_2 + s_3 = 4'])),
                [('a', 'Find the slacks at the plans (1, 2) and (2, 2).', True), ('b', 'Which constraints are binding at (2, 2)?', True)])
    sol = solv('SOLUTION', [
        nstep(1, M('\\begin{array}{c|ccc} \\text{plan} & s_1=2-x_1 & s_2=3-x_2 & s_3=4-x_1-x_2\\\\ \\hline (1,2) & 1 & 1 & 1\\\\ (2,2) & 0 & 1 & 0 \\end{array}', 36), 'at (1, 2) x₁, x₂ and all slacks are positive: an interior point, no line active', f=False, mt=0),
        nstep(2, lead('At (2, 2), s₁ = s₃ = 0: video demand and link capacity are binding. One unit of data demand is unused.', style='font-size:32px'))])
    out.append(example(S3, 'Reading slacks', 'Extra example', pan, sol, 'Extra example, added.'))
    pan = panel('EXTRA EXAMPLE', 'In the traffic mix, make s₁ and s₃ nonbasic (set them to 0).',
                [('a', 'Solve for the basic variables x₁, x₂, s₂.', True), ('b', 'Is this basic solution feasible? What is z?', True)])
    sol = solv('SOLUTION', [
        nstep(1, M('x_1+0=2\\ \\Rightarrow\\ x_1=2', 42), 'row 1 with s₁ = 0', f=False, mt=0),
        nstep(2, M('2+x_2+0=4\\ \\Rightarrow\\ x_2=2', 42), 'row 3 with s₃ = 0 and x₁ = 2'),
        nstep(3, M('2+s_2=3\\ \\Rightarrow\\ s_2=1', 42), 'row 2'),
        nstep(4, M('(2,2,0,1,0)\\ge0\\ \\checkmark,\\quad z=15(2)+10(2)=50', 42), 'a BFS: the corner (2, 2)')])
    out.append(example(S3, 'Solving one basis', 'Extra example', pan, sol, 'Extra example, added.'))
    rows = [('x₁, x₂', '(0, 0)', 'feasible, z = 0'), ('x₁, s₁', '—', 'no point: x₁ = 0 and x₁ = 2 are parallel'),
            ('x₁, s₂', '(0, 3)', 'feasible, z = 30'), ('x₁, s₃', '(0, 4)', 's₂ = −1: infeasible'),
            ('x₂, s₁', '(2, 0)', 'feasible, z = 30'), ('x₂, s₂', '—', 'no point: x₂ = 0 and x₂ = 3 are parallel'),
            ('x₂, s₃', '(4, 0)', 's₁ = −2: infeasible'), ('s₁, s₂', '(2, 3)', 's₃ = −1: infeasible'),
            ('s₁, s₃', '(2, 2)', 'feasible, z = 50'), ('s₂, s₃', '(1, 3)', 'feasible, z = 45')]
    tbl = ('<table class="tbl" style="font-size:28px;line-height:1.5;background:#FFFFFF"><tr><th>Nonbasic</th><th>Point (x₁, x₂)</th><th>Verdict</th></tr>' +
           ''.join(f'<tr><td>{a}</td><td>{b}</td><td>{c}</td></tr>' for a, b, c in rows) + '</table>')
    out.append(slide(S3, 'Every basic solution of the traffic mix', stage(
        '<div style="display:grid;grid-template-columns:1fr 640px;gap:40px;align-items:center"><div>' + tbl + '</div>' +
        '<div>' + figs.cross(640, 540) + ann('C(5, 2) = 10 choices; 8 give a point; 5 are feasible corners; the best is (2, 2) with z = 50.', 'margin-top:8px') + '</div></div>'),
        'Extra example, added. Notes p. 12 lists three of these.', '12'))
    pan = panel('EXTRA EXAMPLE', 'The three-variable program of Section 6 has three ≤ constraints and three slacks.',
                [('a', 'Find df.', True), ('b', 'How many ways are there to choose the nonbasic variables?', True)])
    sol = solv('SOLUTION', [
        nstep(1, M('\\mathrm{df}=\\underbrace{6}_{x_1,x_2,x_3,s_1,s_2,s_3}-\\underbrace{3}_{\\text{equations}}=3', 44), f=False, mt=0),
        nstep(2, M('\\binom{6}{3}=\\frac{6\\cdot5\\cdot4}{3\\cdot2\\cdot1}=20', 44), 'choose 3 of the 6 variables to set to 0'),
        nstep(3, lead('10 of these 20 are feasible, and they give only 7 distinct corners (Section 6).', style='font-size:32px'))])
    out.append(example(S3, 'Counting bases in three variables', 'Extra example', pan, sol, 'Extra example, added. The seven corners are listed in Section 6; the corner (0,0,80) is given by four different feasible bases.'))
    out.append(slide(S3, 'Summary', stage('<div style="display:grid;grid-template-columns:1fr 1fr;gap:28px">' +
        card('Slack', M('a_i^{\\mathsf T}x+s_i=b_i,\\ s_i\\ge0', 44)) +
        card('Degrees of freedom', M('\\mathrm{df}=5-3=2', 44), 'red') +
        card('Basis', lead('df nonbasic variables at 0; the basic ones, with independent columns, solved from the equations.', style='font-size:34px'), 'gold') +
        card('BFS', lead('A basic solution with every variable ≥ 0 is a feasible corner.', style='font-size:34px')) + '</div>'), 'Summary of Section 3.', '10–15', 'dark'))
    return out

# ------------------------------------------------------------------ section 4
def sec4():
    out = [opener(4, 'One Simplex Step', p='16–19')]
    out.append(slide(S4, 'Improving a basic feasible solution', stage(
        nstep(1, lead('<b>Entering variable.</b> Pick a nonbasic variable whose increase raises z.', style='font-size:38px'), f=False, mt=0) +
        nstep(2, lead('<b>Step length.</b> Increase it until some basic variable reaches 0. If none ever does, z is unbounded.', style='font-size:38px')) +
        nstep(3, lead('<b>Leaving variable.</b> That basic variable becomes nonbasic.', style='font-size:38px')) +
        nstep(4, lead('<b>Swap.</b> A positive step reaches an adjacent corner with a larger z; a zero step changes only the basis. Repeat while a nonbasic variable has a positive rate of gain.', style='font-size:38px')),
        'justify-content:flex-start'), 'Notes p. 16. Phase 2 starts from the corner found in Phase 1.', '16'))
    out.append(slide(S4, 'Selecting the entering variable', stage(
        '<div style="display:grid;grid-template-columns:1fr 760px;gap:44px;align-items:center"><div>' +
        nstep(1, M('z=15x_1+10x_2', 46), 'at the origin both x₁ and x₂ are nonbasic', f=False, mt=0) +
        nstep(2, M('\\frac{\\partial z}{\\partial x_1}=15>\\frac{\\partial z}{\\partial x_2}=10', 46), 'z grows 15 per unit of x₁, 10 per unit of x₂') +
        nstep(3, lead('x₁ enters. The constraint x₁ ≥ 0 stops being active, and the move runs along the x₁-axis.', style='font-size:34px')) +
        '</div>' + figs.ray() + '</div>'), 'Notes p. 17. The usual rule picks the largest rate of gain.', '17'))
    pan = panel('EXAMPLE', 'At the origin of the traffic mix, compare the two possible first moves.',
                [('a', 'Find the total gain in z of each move.', True), ('b', 'Does the entering rule compare these totals?', True)])
    sol = solv('SOLUTION', [
        nstep(1, M('x_1\\ \\text{enters: stops at } x_1=2,\\quad \\Delta z=15\\times2=30', 40), f=False, mt=0),
        nstep(2, M('x_2\\ \\text{enters: stops at } x_2=3,\\quad \\Delta z=10\\times3=30', 40)),
        nstep(3, lead('The rule compares the rates, 15 against 10, not the totals. Here the totals are equal.', style='font-size:32px')),
        nstep(4, lead('Common error: reading the rule as “largest total gain”. Either choice still reaches z* = 50.', style='font-size:32px'))])
    out.append(example(S4, 'Rate, not total gain', 'Example', pan, sol, 'Notes p. 17, with both first moves worked out.', '17'))
    out.append(slide(S4, 'Step length of the entering variable', stage(
        lead('x₁ grows from 0 while x₂ stays nonbasic at 0. Each basic variable must stay ≥ 0:', style='font-size:36px') +
        nstep(1, M('s_1=2-x_1\\ge0\\ \\Rightarrow\\ x_1\\le 2', 44), 'row 1', mt=20) +
        nstep(2, M('s_2=3-0\\cdot x_1=3\\ \\Rightarrow\\ \\text{no limit}', 44), 'row 2 has coefficient 0 in the x₁ column') +
        nstep(3, M('s_3=4-x_1\\ge0\\ \\Rightarrow\\ x_1\\le 4', 44), 'row 3') +
        nstep(4, M('x_1=\\min\\{2,\\,4\\}=2,\\quad s_1\\ \\text{leaves},\\quad z=15\\times2=30', 44), 's₁ reaches 0 first: the new corner is (2, 0)'),
        'justify-content:flex-start'), 'Notes p. 18.', '18'))
    out.append(slide(S4, 'The minimum-ratio test (MRT)', stage(
        lead('Let q be the entering column. Raise its variable from 0 to t, other nonbasic variables at 0. Use the coefficients of column q in the current equations and their current right-hand sides (RHS). Row i gives:', style='font-size:34px') +
        nstep(1, M('\\text{basic}_i=b_i-a_{iq}\\,t\\ge0', 44), 'b₁ = 2, a₁q = 1 gives s₁ = 2 − t', mt=16) +
        nstep(2, M('a_{iq}>0:\\ t\\le \\frac{b_i}{a_{iq}};\\qquad a_{iq}\\le0:\\ \\text{no limit}', 44), 'a zero or negative entry lets the basic variable stay or grow') +
        nstep(3, M('\\theta=\\min_{i:\\,a_{iq}>0}\\ \\frac{b_i}{a_{iq}}', 50), 'the row that attains θ leaves the basis') +
        nstep(4, lead('Common error: taking a ratio over a zero or negative entry. A ratio of 0 over a positive entry does count.', style='font-size:32px')),
        'justify-content:flex-start'), 'Notes pp. 18–19. The smallest nonnegative ratio wins, and 0 is allowed.', '18–19'))
    pan = panel('EXTRA EXAMPLE', 'An entering column and the right-hand sides of three rows are given.',
                [('a', 'Column (2, 0, −1), RHS (6, 4, 3).', True), ('b', 'Column (4, −1, 2), RHS (8, 3, 6).', True), ('c', 'Column (1, 2, −1), RHS (0, 5, 2).', True)])
    sol = solv('SOLUTION', [
        nstep(1, M('(a)\\ \\ \\tfrac{6}{2}=3,\\ \\ \\text{rows 2, 3: entries } 0,\\,-1 \\Rightarrow \\text{no limit}', 38), 'row 1 leaves, θ = 3', f=False, mt=0),
        nstep(2, M('(b)\\ \\ \\tfrac{8}{4}=2,\\ \\ \\text{row 2: no limit},\\ \\ \\tfrac{6}{2}=3', 38), 'row 1 leaves, θ = 2'),
        nstep(3, M('(c)\\ \\ \\tfrac{0}{1}=0,\\ \\ \\tfrac{5}{2},\\ \\ \\text{row 3: no limit}', 38), 'row 1 leaves with θ = 0: z does not change (Section 7)')])
    out.append(example(S4, 'Minimum-ratio drills', 'Extra example', pan, sol, 'Extra example, added.'))
    pan = panel('EXTRA EXAMPLE', 'The search is at (2, 0) with basis {x₁, s₂, s₃}. The nonbasic variables are x₂ and s₁.',
                [('a', 'Write z through the nonbasic variables.', True), ('b', 'Choose the entering variable.', False), ('c', 'Run the ratio test and give the new corner.', False)])
    sol = solv('SOLUTION (a)', [
        nstep(1, M('x_1=2-s_1', 44), 'row 1: x₁ + s₁ = 2', f=False, mt=0),
        nstep(2, M('z=15(2-s_1)+10x_2', 44), 'substitute into z'),
        nstep(3, M('z=30+10x_2-15s_1', 44), 'raising x₂ adds 10 per unit; raising s₁ costs 15')])
    out.append(example(S4, 'The second move', 'Extra example · part (a)', pan, sol, 'Extra example, added; the move of notes pp. 24–26 done by algebra.'))
    pan = panel('EXTRA EXAMPLE', 'The search is at (2, 0) with basis {x₁, s₂, s₃}. The nonbasic variables are x₂ and s₁.',
                [('a', 'Write z through the nonbasic variables.', False), ('b', 'Choose the entering variable.', True), ('c', 'Run the ratio test and give the new corner.', True)])
    sol = solv('SOLUTION (b), (c)', [
        figs.ray2(500, 360),
        nstep(4, lead('Only x₂ has a positive rate, +10: x₂ enters.', style='font-size:30px'), mt=6),
        nstep(5, M('s_2=3-x_2\\Rightarrow x_2\\le 3;\\quad s_3=2-x_2\\Rightarrow x_2\\le 2', 34), 's₃ = 4 − x₁ − x₂ = 2 + s₁ − x₂ with s₁ = 0; x₁ sets no limit', mt=12),
        nstep(6, M('x_2=2,\\ s_3\\ \\text{leaves};\\ \\ (2,2),\\ z=30+10(2)=50', 34), mt=12)])
    out.append(example(S4, 'The second move', 'Extra example · parts (b) and (c)', pan, sol, 'Extra example, added. Check at (2,2): 2 ≤ 2, 2 ≤ 3, 2 + 2 = 4 ≤ 4.'))
    out.append(slide(S4, 'Swapping basic and nonbasic variables', stage(
        '<div style="display:grid;grid-template-columns:1fr 760px;gap:44px;align-items:center"><div>' +
        M('\\begin{aligned}(0,0):&\\ \\{s_1,s_2,s_3\\}\\\\ (2,0):&\\ \\{x_1,s_2,s_3\\}\\\\ (2,2):&\\ \\{x_1,s_2,x_2\\}\\end{aligned}', 48) +
        lead('Move 1: x₁ enters, s₁ leaves.', style='font-size:36px;margin-top:20px', f=True) +
        lead('Move 2: x₂ enters, s₃ leaves.', style='font-size:36px;margin-top:12px', f=True) +
        ann('Each pivot swaps one basic and one nonbasic variable. Here each swap reaches an adjacent corner.', 'margin-top:18px', True) +
        '</div>' + figs.walk([(0, 0), (2, 0), (2, 2)], [0, 30, 50], True) + '</div>'), 'Notes p. 15 and 17.', '15, 17'))
    out.append(slide(S4, 'Summary', stage('<div style="display:grid;grid-template-columns:1fr 1fr;gap:28px">' +
        card('Entering', lead('A nonbasic variable with a positive rate of gain; usually the largest rate.', style='font-size:34px')) +
        card('Minimum-ratio test', M('\\theta=\\min_{a_{iq}>0} b_i/a_{iq}', 44), 'red') +
        card('Zero or negative entry', lead('That row sets no limit. No positive entry at all: no limit at all (Section 7).', style='font-size:34px'), 'gold') +
        card('Gain of one move', M('\\Delta z=(\\text{rate})\\times\\theta', 44)) + '</div>'), 'Summary of Section 4.', '16–19', 'dark'))
    return out
