/* Course notes — front matter and Chapter 0.

   The front matter lives here because `c0.js` is the first chapter file the
   builder finds. The contents lists every chapter of the course, but a row is
   kept only when its chapter file exists: `notes/build.js` hands the keys it
   found to this file as `window.NOTES_KEYS`.

   Chapter 0 carries the opening module (M0) in its order: why a network is
   optimized, what a model is, where the model families are met, the course
   path, and how the course is used. The notes carry the full explanation
   that a slide card leaves out. The figure is plain SVG drawn here, from the
   same small linear program as the opening slide. */
(function(){

/* ---- the chapter keys that exist; with no list, assume all of them ------ */
const HAVE = new Set(window.NOTES_KEYS || []);
const has = k => !window.NOTES_KEYS || HAVE.has(k);

/* ---- the opening linear program, drawn for the page ---------------------
   maximize z = 3x1 + 2x2 subject to x1 + x2 <= 4, x1 + 3x2 <= 6, x1 <= 3.5,
   x1, x2 >= 0. Its corners are (0,0), (3.5,0), (3.5,0.5), (3,1) and (0,2),
   and z is largest at (3.5,0.5), where z = 11.5. */
const COL = { region:'#4A7A46', objective:'#C08422', iterate:'#6A5A92',
              ink:'#1F2A36', muted:'#6B7682', rule:'#C9CED4' };
function figRegion(){
  const W = 560, H = 360, ox = 64, oy = 312, k = 64;           /* origin in px, px per unit */
  const P = (x, y) => [ox + k*x, oy - k*y];
  const pt = ([x, y]) => P(x, y).map(v => v.toFixed(1)).join(',');
  const corners = [[0,0],[3.5,0],[3.5,0.5],[3,1],[0,2]];
  /* a straight line a1 x1 + a2 x2 = b, drawn across the plotted box */
  const line = (a1, a2, b, x0, x1) => {
    const y = x => (b - a1*x)/a2;
    const [X0, Y0] = P(x0, y(x0)), [X1, Y1] = P(x1, y(x1));
    return `M${X0.toFixed(1)},${Y0.toFixed(1)}L${X1.toFixed(1)},${Y1.toFixed(1)}`;
  };
  /* a variable name x1, x2 or z is set italic, with its index lowered */
  const vars = t => String(t).replace(/\b([xz])(\d)?\b/g, (m, n, d) => `<tspan font-style="italic">${n}</tspan>`
    + (d ? `<tspan dy="4" font-size="10">${d}</tspan><tspan dy="-4">\u200a</tspan>` : ''));
  const lab = (x, y, t, o) => `<text x="${x}" y="${y}" font-size="${(o&&o.fs)||15}" fill="${(o&&o.c)||COL.ink}"`
    + ` text-anchor="${(o&&o.a)||'start'}" font-family="KaTeX_Main,'Times New Roman',serif">${vars(t)}</text>`;
  const [cx, cy] = P(3.5, 0.5);
  /* axis ticks at whole units */
  let ticks = '';
  for(let i=1;i<=6;i++){ const [x] = P(i,0); ticks += `<path d="M${x},${oy}v5" stroke="${COL.muted}"/>`
    + lab(x, oy+21, i, {a:'middle', fs:13, c:COL.muted}); }
  for(let i=1;i<=3;i++){ const [, y] = P(0,i); ticks += `<path d="M${ox},${y}h-5" stroke="${COL.muted}"/>`
    + lab(ox-10, y+5, i, {a:'end', fs:13, c:COL.muted}); }
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img"
    aria-label="A feasible region with three constraint lines, two iso-profit lines and the optimal corner marked">
    <defs><clipPath id="c0box"><rect x="${ox}" y="16" width="${W-ox-16}" height="${oy-16}"/></clipPath></defs>
    <g clip-path="url(#c0box)" fill="none" stroke-width="1.4">
      <path d="${line(1,1,4,0,6)}" stroke="${COL.muted}" stroke-dasharray="4 4"/>
      <path d="${line(1,3,6,0,7)}" stroke="${COL.muted}" stroke-dasharray="4 4"/>
      <path d="M${P(3.5,0)[0]},${oy}V16" stroke="${COL.muted}" stroke-dasharray="4 4"/>
    </g>
    <polygon points="${corners.map(pt).join(' ')}" fill="${COL.region}" fill-opacity=".16" stroke="${COL.region}" stroke-width="2.2"/>
    <g clip-path="url(#c0box)" fill="none">
      <path d="${line(3,2,6,0,3)}" stroke="${COL.objective}" stroke-width="2" stroke-dasharray="8 6"/>
      <path d="${line(3,2,11.5,2.2,4.6)}" stroke="${COL.objective}" stroke-width="2.4"/>
    </g>
    <path d="M${ox},${oy}H${W-12}M${ox},${oy}V12" stroke="${COL.ink}" stroke-width="1.3" fill="none"/>
    ${ticks}
    ${corners.map(c => { const [x, y] = P(c[0], c[1]); return `<circle cx="${x}" cy="${y}" r="3.6" fill="${COL.region}"/>`; }).join('')}
    <circle cx="${cx}" cy="${cy}" r="10" fill="none" stroke="${COL.iterate}" stroke-width="2.4"/>
    <circle cx="${cx}" cy="${cy}" r="4.6" fill="${COL.iterate}"/>
    ${lab(W-16, oy+21, 'x1', {a:'end', fs:17})}
    ${lab(ox+10, 26, 'x2', {fs:17})}
    ${lab(cx+16, cy-14, '(3.5, 0.5)', {fs:14, c:COL.iterate})}
    ${lab(P(2.05,0.22)[0], P(2.05,0.22)[1], 'z = 6', {fs:14, c:COL.objective})}
    ${lab(P(2.35,2.8)[0], P(2.35,2.8)[1], 'z = 11.5', {fs:14, c:COL.objective})}
    ${lab(P(0.35,3.95)[0], P(0.35,3.95)[1], 'x1 + x2 = 4', {fs:13, c:COL.muted})}
    ${lab(P(4.9,0.62)[0], P(4.9,0.62)[1], 'x1 + 3 x2 = 6', {fs:13, c:COL.muted})}
    ${lab(P(3.6,2.9)[0], P(3.6,2.9)[1], 'x1 = 3.5', {fs:13, c:COL.muted})}
  </svg>`;
}
/* A figure drawn for a column is set narrower than the text, so its labels
   keep a readable size on the page. */
const narrow = (s, pct) => `<div style="max-width:${pct}%;margin:0 auto">${s}</div>`;

/* ---- the contents: every chapter of the course, kept if its file exists -- */
const CHAPTERS = [
 ['0','Why optimize a network?','Network decisions as goals and limits. Decision variables, objective and constraints. The model families of the course and where networks meet them. The course path and how to use the course.'],
 ['1','Introduction to optimization','The modeling cycle: a design question written as a model, solved, verified and validated. Sensitivity of the answer to the data.'],
 ['2','Linear programming and the graphical method','Linear models and their assumptions. The feasible region, iso-profit lines and the corner-point principle. Multiple optima, unbounded and infeasible models.'],
 ['3','The simplex method','Slack variables, basic and nonbasic variables. The tableau, the entering variable, the minimum-ratio test and the pivot. Ties, degeneracy and unboundedness in the tableau.'],
 ['4','Solving general linear programs','Minimization, equality and $\\ge$ constraints, negative right-hand sides. Artificial variables, Phase I and the Big-M method. Detecting infeasibility.'],
 ['5','Integer, binary and mixed-integer programming','Why rounding fails. Branch and bound: relaxations, bounds, branching and pruning. The Balas and Dakin methods. Binary variables in mixed-integer models.'],
 ['6','Graphs and network algorithms','Graphs, arcs and edges. Shortest paths, minimum spanning trees and maximum flow with augmenting paths. Cuts and the max-flow min-cut theorem.'],
 ['7','Network flow programming','Flow conservation and capacity constraints. Transportation, assignment and transshipment models. Total unimodularity and integral solutions.'],
 ['8','Optimization in wireless networks','Energy, lifetime and throughput models for wireless sensor networks, built on network flows. Reading a model from a paper.'],
 ['A','Summary of formulas','The rules and results the course carries forward, in course order and without derivations.']
];
/* the cover line names the chapters that exist, from the list above */
const nums = CHAPTERS.map(c => c[0]).filter(k => /^\d+$/.test(k) && has(k));
const apps = CHAPTERS.map(c => c[0]).filter(k => /^[A-Z]$/.test(k) && has(k));
const span = nums.length > 1 ? 'Chapters ' + nums[0] + '&ndash;' + nums[nums.length-1]
           : nums.length ? 'Chapter ' + nums[0] : '';
const foot = [span].concat(apps.map(a => 'Appendix ' + a)).filter(Boolean).join(' &middot; ');

window.C0 = [

/* ---------------- cover and contents ---------------- */
{t:'cover', kicker:'Linear &middot; Integer &middot; Network &middot; Wireless', text:'Optimization for Communication Networks',
 sub:'Lecture Notes', foot:foot},
{t:'page'},

{t:'h1', text:'Contents', rule:false},
{t:'toc', items:CHAPTERS.filter(c => has(c[0])).map(c => [c[0], c[1], c[2], ''])},

{t:'h3', text:'Course conventions'},
{t:'p', text:'These notes are written for graduate students in electrical and electronics engineering. They assume calculus and linear algebra. Each topic is explained in plain words before it is written in symbols. Worked examples use five headings: Given, Find, Method, Solution and Check.'},
{t:'p', text:'A linear program is in <b>canonical form</b> when it maximizes $\\mathbf{c}^{\\mathsf T}\\mathbf{x}$ subject to $A\\mathbf{x}\\le\\mathbf{b}$ and $\\mathbf{x}\\ge\\mathbf{0}$. A model in any other form is converted to it, and the notes say how at each use.'},
{t:'p', text:'Decision variables are non-negative unless a bound says otherwise. In a simplex tableau the objective row holds the reduced costs. For a maximization, the tableau is optimal when no entry of that row is negative.'},
{t:'p', text:'A graph is written $G=(V,E)$. An <b>arc</b> $(i,j)$ is directed from $i$ to $j$. An <b>edge</b> $\\{i,j\\}$ has no direction. In the Big-M method, $M$ stays a symbol that is larger than any other number in the problem.'},
{t:'p', text:'A <b>PO</b> marker points to the matching chapter of Chinneck, <i>Practical Optimization: A Gentle Introduction</i>, free at <a href="https://www.optimization101.org/">optimization101.org</a>. Its chapter numbers differ from the chapter numbers of the course.'},

{t:'page'},

/* ================= CHAPTER 0 ================= */
{t:'h1', num:'CHAPTER 0', text:'Why optimize a network?'},
{t:'p', lead:true, text:'A network has a limited number of links, a limited amount of energy and a limited capacity on each link. Optimization chooses how to use them as well as the rules allow.'},
{t:'p', text:'The course writes such choices as mathematical models and solves them. This chapter introduces the three parts of every model, the families of models the course meets, and the order in which it meets them.'},

/* ---------------------------------------------------------------- 0.1 */
{t:'h2', num:'0.1', text:'Network optimization'},
{t:'p', text:'Every network decision has a goal and some limits. A goal says what makes one decision better than another. A limit says what a decision is not allowed to do.'},
{t:'p', text:'Optimization finds the best decision that respects every limit. Three examples show the pattern.'},
{t:'ul', items:[
 '<b>A goal.</b> Use as little energy as possible, carry as much data as possible, or keep the network alive as long as possible.',
 '<b>Some limits.</b> A link carries a limited rate. A battery holds a limited charge. Every packet must reach its destination.',
 '<b>A choice.</b> How much data each link carries, which links to build, and which route each flow takes.'
]},
{t:'p', text:'A good decision on a small network can often be found by trial. A network with hundreds of nodes has far too many choices for trial to work. A model makes the search systematic, and a solver makes it fast.'},
{t:'box', kind:'err', hd:'Common error', html:'Common error: optimize the goal and check the limits afterwards. A decision that breaks one limit is not a decision at all, however good its goal value is.'},

/* ---------------------------------------------------------------- 0.2 */
{t:'h2', num:'0.2', text:'A model in three parts'},
{t:'p', text:'An optimization model writes the choice, the goal and the limits as mathematics. Each part has a name that the course uses in every chapter.'},
{t:'ul', items:[
 '<b>Decision variables.</b> The vector $\\mathbf{x}$ holds the quantities the model is free to choose. Its entry $x_j$ is one of them.',
 '<b>Objective.</b> The function $z=\\mathbf{c}^{\\mathsf T}\\mathbf{x}$ gives each choice a score. The model makes $z$ as large or as small as possible.',
 '<b>Constraints.</b> Each row of $A\\mathbf{x}\\le\\mathbf{b}$ is one limit. The matrix $A$ has one row for each constraint and one column for each variable.'
]},
{t:'p', text:'Put together, the three parts give the canonical form of a linear program. The word <i>linear</i> means that the objective and every constraint are sums of variables times constants.'},
{t:'eqbox', cap:'Canonical form', tex:'\\begin{aligned}\\max_{\\mathbf{x}}\\;& z=\\mathbf{c}^{\\mathsf T}\\mathbf{x}\\\\ \\text{subject to}\\;& A\\mathbf{x}\\le\\mathbf{b}\\\\ & \\mathbf{x}\\ge\\mathbf{0}\\end{aligned}',
 after:'With $n$ variables and $m$ constraints, $\\mathbf{c}$ and $\\mathbf{x}$ have $n$ entries, $\\mathbf{b}$ has $m$ entries and $A$ is $m\\times n$.'},
{t:'p', text:'A choice $\\mathbf{x}$ that meets every constraint is <b>feasible</b>. The set of all feasible choices is the <b>feasible region</b>. A feasible choice with the best objective value is <b>optimal</b>, and its value is written $z^{*}$.'},

{t:'ex', hd:'Example 0.1 &middot; A two-variable linear program', rows:[
 ['Given','Maximize $z=3x_1+2x_2$ subject to $x_1+x_2\\le4$, $x_1+3x_2\\le6$, $x_1\\le3.5$ and $x_1,x_2\\ge0$.'],
 ['Find','The optimal choice $(x_1,x_2)$ and the optimal value $z^{*}$.'],
 ['Method','With two variables the feasible region can be drawn. Its optimum lies at a corner, so it is enough to evaluate $z$ at every corner. Chapter 2 shows why.'],
 ['Step 1','A corner where two lines cross holds both with equality. $$\\begin{aligned}x_1=3.5,\\ x_1+x_2=4&\\ \\Rightarrow\\ (3.5,0.5)\\\\(x_1+3x_2)-(x_1+x_2)=6-4&\\ \\Rightarrow\\ x_2=1,\\ x_1=3\\\\x_1=0,\\ x_1+3x_2=6&\\ \\Rightarrow\\ (0,2)\\end{aligned}$$'],
 ['Step 2','With the origin and $(3.5,0)$ on the axes, the corners are $(0,0)$, $(3.5,0)$, $(3.5,0.5)$, $(3,1)$ and $(0,2)$. Evaluate $z=3x_1+2x_2$ at each corner. $$\\begin{aligned}z(3.5,0)&=10.5,\\quad z(3.5,0.5)=10.5+1=11.5\\\\z(3,1)&=9+2=11,\\quad z(0,2)=4,\\quad z(0,0)=0\\end{aligned}$$'],
 ['Solution','The largest is $z^{*}=11.5$ at $(3.5,0.5)$.'],
 ['Check','At $(3.5,0.5)$: $x_1+x_2=4\\le4$, $x_1+3x_2=5\\le6$ and $x_1=3.5\\le3.5$. Every constraint holds, so the point is feasible.']
]},
{t:'p', text:'The corner $(3.5,0.5)$ comes from two constraints met with equality. Solve $x_1=3.5$ and $x_1+x_2=4$ together.'},
{t:'eq', tex:'x_2=4-x_1=4-3.5=0.5'},
{t:'p', text:'Then the objective at that corner follows by substitution.'},
{t:'eq', tex:'z=3(3.5)+2(0.5)=10.5+1=11.5'},
{t:'fig', svg:()=>narrow(figRegion(),74), cap:'The feasible region of Example 0.1 (shaded), bounded by three constraint lines and the two axes. The dashed line is $z=6$ and the solid line is $z=11.5$. The solid line touches the region only at the optimal corner $(3.5,0.5)$.', short:'The feasible region of Example 0.1.'},
{t:'p', text:'Every line $3x_1+2x_2=z$ has the same slope, so raising $z$ moves the line parallel to itself. The last feasible point the line touches is the optimum.'},
{t:'box', kind:'err', hd:'Common error', html:'Common error: test only the corner where the most constraints meet. Every corner of the region is a candidate, and here the optimum is a corner on just two constraints.'},

/* ---------------------------------------------------------------- 0.3 */
{t:'h2', num:'0.3', text:'Model families in networks'},
{t:'p', text:'The course meets four families of models. Each family is defined by the kind of variable it allows or by the structure it exploits.'},
{t:'table', cap:'The four model families of the course and a network problem from each.', short:'Model families and network problems.', head:['Family','What changes','A network problem'], rows:[
 ['Linear programs','Continuous variables, linear objective and constraints.','Share a fixed link capacity among several flows.'],
 ['Integer programs','Some or all variables must be whole numbers, often $0$ or $1$.','Decide which base stations to switch on, or which links to build.'],
 ['Network algorithms','The model is a graph, solved directly on its nodes and arcs.','Find the shortest route, the cheapest tree that connects every node, or the largest flow.'],
 ['Wireless network models','Flow models with the energy of each radio added.','Route sensor data to a sink with the least energy, or so that the first battery runs out as late as possible.']
]},
{t:'p', text:'An integer program is harder than the linear program with the same constraints. The linear program, called its <b>relaxation</b>, drops the whole-number requirement. Chapter 5 uses the relaxation to bound the integer optimum.'},
{t:'p', text:'Many network problems are linear programs with a special structure. Chapter 7 shows that for such problems the linear optimum is already integral when the data are integral.'},

/* ---------------------------------------------------------------- 0.4 */
{t:'h2', num:'0.4', text:'The course path'},
{t:'p', text:'Each chapter uses the results of the chapters before it. The table lists what each chapter takes, what it adds and what it hands on.'},
{t:'table', cap:'The course path: what each chapter uses, adds and leads to.', short:'The course path.', head:['Chapter','Uses','Adds'], rows:[
 ['1 &middot; Introduction to optimization','A design question with a goal, some choices and some limits.','Decision variables, an objective and constraints, and the modeling cycle.'],
 ['2 &middot; Linear programming','The variables, objective and constraints of Chapter 1.','A two-variable model drawn, and its optimum found at a corner of the feasible region.'],
 ['3 &middot; The simplex method','The corner-point principle of Chapter 2.','A walk from corner to corner with a tableau, until no move improves the objective.'],
 ['4 &middot; General linear programs','The tableau and the pivot of Chapter 3.','A start when the origin is not feasible, and a test for infeasible models.'],
 ['5 &middot; Integer programming','The linear relaxation, solved with Chapters 3 and 4.','A tree of relaxations, and yes-or-no decisions as binary variables.'],
 ['6 &middot; Network algorithms','The idea of a step-by-step algorithm from Chapter 3.','Shortest paths, spanning trees and maximum flow, solved on the graph.'],
 ['7 &middot; Network flow programming','The graphs of Chapter 6 and the linear programs of Chapter 2.','Flow conservation as constraints, and integral optima from the structure.'],
 ['8 &middot; Wireless networks','The flow models of Chapter 7.','The energy of each radio, and models for energy, lifetime and throughput.']
]},
{t:'p', text:'The path closes in the term project. There a published model is built again, solved and compared with its paper.'},

/* ---------------------------------------------------------------- 0.5 */
{t:'h2', num:'0.5', text:'Using the course'},
{t:'p', text:'The course has one interactive artifact and a set of printed editions. They share their numbering, so a section number or a question number means the same thing everywhere.'},
{t:'ul', items:[
 '<b>Scenes.</b> The artifact shows one idea a scene. The arrow keys and the space bar move through it, one state at a time.',
 '<b>Laboratories.</b> Each laboratory solves its problem live, in the page. Every control has a keyboard alternative.',
 '<b>Code pages.</b> A code page runs short Python programs in the browser. Each program states a model in PuLP and solves it with HiGHS.',
 '<b>Practice questions.</b> Every chapter from Chapter 1 on has open questions with worked solutions. A solution stays hidden until it is asked for.',
 '<b>Printed editions.</b> These lecture notes, a student workbook with the questions alone, and a formula reference.'
]},
{t:'p', text:'The artifact is one file and works offline. It keeps progress only on the device that opened it.'},
{t:'box', kind:'note', hd:'Reading a model', html:'Read every model in the same order: the variables first, then the objective, then each constraint. Say in words what each constraint forbids before solving anything.'}

];
})();
