/* ==========================================================================
   Practice questions — Module 2.

   Twelve open-ended questions on linear-programming models and their
   graphical solution. Each is a statement and four lettered parts whose
   point weights sum to 25, and each worked solution follows Given, Find,
   Method, Solution, Check and ends in a figure: the feasible region with
   the optimal corner, or the segment or empty set the model gives.

   Four question types: graphical solution of a two-variable program,
   special cases (unbounded, infeasible, multiple optima), conversion to
   standard form, and formulation of a network model from a description.
   Every statement and number is written for the site. Every number a
   question or a solution states is recomputed independently, with exact
   fractions and with HiGHS, in verify/drills_m2.py.
   ========================================================================== */
(function(){
const P = PLOT;
const SIGN = [{a:[-1,0], rel:'<=', b:0}, {a:[0,-1], rel:'<=', b:0}];

/* The machine-readable side of a question. `checks` lists each model the
   solution solves, with what the solution states about it: status (default
   optimal), x or xs (all optimal corners when tied), z, corners, and the range
   of one objective coefficient. verify/drills_m2.py re-solves every model and
   checks that the model and each stated number appear in the question's text. */
const L = (a, rel, b) => ({a, rel, b});
const MAX = (c, ...cons) => ({sense:'max', c, cons});
const MIN = (c, ...cons) => ({sense:'min', c, cons});

/* One solution figure from its data, called when the solution is drawn so it
   takes the palette in force. o: {xr, yr, cons:[{a,rel,b,label}], c, z,
   opt:[p] (one corner, or two for an optimal edge), pts:[p] (other corners),
   seg (draw the feasible set of an equality as a segment), region:false} */
function drFig(o){
  const a = P.Axes({w:660, h:400, xr:o.xr, yr:o.yr, xlabel:o.xl||'x_1', ylabel:o.yl||'x_2',
    xstep:o.xs||null, ystep:o.ys||null, xtarget:7, ytarget:5, pad:{l:54, r:28, t:24, b:44}});
  const cons = o.cons.map(c => ({a:c.a, rel:c.rel, b:c.b}));
  if(o.region !== false) a.region(cons.concat(o.extra || SIGN));
  if(o.seg) a.edge(o.seg[0], o.seg[1], {color:P.COL.region, width:7, opacity:.55});
  if(o.c && o.z != null) a.iso(o.c, o.z, {solid:true, label:o.zl || `z^{*}=${o.z}`});
  o.cons.forEach(c => a.constraint(c, {label:c.label, at:c.at, anchor:c.anchor, dx:c.dx, dy:c.dy, fixed:c.fixed}));
  if(o.opt && o.opt.length === 2) a.edge(o.opt[0], o.opt[1]);
  (o.pts||[]).forEach(p => a.vertex(p[0], p[1], {label:p[2]}));
  (o.opt||[]).forEach(p => a.vertex(p[0], p[1], {kind:'opt', label:p[2]}));
  if(o.ray) a.arrow(o.ray.p, o.ray.d, {len:80, label:o.ray.label});
  if(o.note) a.note(o.note[0], o.note[1], o.note[2], {tex:true, color:P.COL.ink, fs:15});
  return a.svg();
}

/* ---- the question types --------------------------------------------- */
CONTENT.DRILLTYPES.M2 = [
  { k:'graph', name:'Graphical solution of a two-variable program',
    asks:'A program in $x_1$ and $x_2$ is given. Draw its feasible region, list its corners, find the optimum, and say how a change of one coefficient moves it.',
    method:['Draw each constraint line from its two intercepts and mark the feasible side with a test point, usually the origin.',
            'Find every corner by solving the two lines that meet there, and drop crossings that break a constraint.',
            'Evaluate $z$ at every corner, or slide an iso-profit line. A coefficient range follows from comparing the iso-line slope with the slopes of the two edges at the optimal corner.'],
    go:'m2-slide' },
  { k:'cases', name:'Unbounded, infeasible and multiple optima',
    asks:'A program whose region is open, empty, or has an edge parallel to the objective. Classify it, prove the claim, and repair or extend the model.',
    method:['An unbounded maximization has a ray of feasible points along which $z$ grows. Write the ray and its $z$.',
            'An infeasible program has two constraints whose feasible sides do not meet. Combine them into one false inequality.',
            'Multiple optima appear when the objective is parallel to the optimal edge. Every point of the edge gives $z^{*}$.'],
    go:'m2-unbounded' },
  { k:'form', name:'Conversion to standard form',
    asks:'A minimization, or a model with $\\ge$ constraints or free variables, is given. Write it in standard form and solve one of the two forms.',
    method:['Replace $\\min z$ by $\\max(-z)$.',
            'Multiply a $\\ge$ constraint by $-1$ and reverse the sign. Standard form needs every $b_i\\ge0$ afterwards.',
            'Split a free variable into $x_j^{+}-x_j^{-}$ with both parts non-negative.'],
    go:'m2-convert' },
  { k:'model', name:'Formulating a network model',
    asks:'A short description of a link, a router or a radio is given. Define the variables, write the objective and constraints, then solve or test the model.',
    method:['Name each variable with its unit: what is chosen, and how it is counted.',
            'Write one constraint for each limit in the text: a capacity, a demand, a minimum service level, a balance.',
            'With two variables, solve graphically and say which constraints are binding at the optimum.'],
    go:'m2-ex-mix' }
];

/* ======================================================================
   The questions.
   ====================================================================== */
CONTENT.DRILL = CONTENT.DRILL.concat([

/* ---- A. Graphical solution ----------------------------------------- */

{ id:'D2-01', module:'M2', type:'graph', src:'CH2 s.12–16',
  checks:[
    {label:'(a)–(c)', model:MAX([4,3], L([2,1],'<=',10), L([1,3],'<=',15), L([1,0],'<=',4)),
     ans:{x:[3,4], z:24, corners:[[0,0],[4,0],[4,2],[3,4],[0,5]], range:{j:0, lo:1, hi:6}}},
    {label:'(d)', model:MAX([4,3], L([2,1],'<=',10), L([1,3],'<=',15), L([1,0],'<=',2)),
     ans:{x:[2,'13/3'], z:21, corners:[[0,0],[2,0],[2,'13/3'],[0,5]]}}],
  stem:'Consider the linear program $\\max z=4x_1+3x_2$ subject to $2x_1+x_2\\le10$, $x_1+3x_2\\le15$, $x_1\\le4$, $x_1,x_2\\ge0$.',
  parts:['(8 points) Draw the feasible region and list all of its corner points.',
         '(7 points) Find the optimal solution and the optimal value of $z$.',
         '(6 points) Keep $c_2=3$. For which values of $c_1$ does the corner found in (b) stay optimal?',
         '(4 points) The bound $x_1\\le4$ is tightened to $x_1\\le2$. Find the new optimum.'],
  sol:'<b>Given.</b> $\\max z=4x_1+3x_2$, $2x_1+x_2\\le10$, $x_1+3x_2\\le15$, $x_1\\le4$, $x\\ge0$.<br>'
     +'<b>Find.</b> The corners, the optimum, the range of $c_1$ and the optimum with $x_1\\le2$.<br>'
     +'<b>Method.</b> Two variables, so the region can be drawn. By the corner-point principle the optimum is at a corner, so evaluating $z$ at every corner is enough.<br>'
     +'<b>Solution — (a).</b> The intercepts are $(5,0)$ and $(0,10)$ for the first line and $(15,0)$ and $(0,5)$ for the second. The origin satisfies every constraint, so each feasible side contains the origin. The inner corner is where the first two lines meet:'
     +'$$\\begin{aligned}x_1&=15-3x_2\\\\2(15-3x_2)+x_2&=10\\\\30-5x_2&=10\\;\\Rightarrow\\;x_2=4,\\ x_1=3\\end{aligned}$$'
     +'The line $x_1=4$ meets $2x_1+x_2=10$ at $x_2=10-8=2$. The corners are $(0,0)$, $(4,0)$, $(4,2)$, $(3,4)$ and $(0,5)$.<br>'
     +'<b>Solution — (b).</b> $$\\begin{array}{c|ccccc}\\mathbf x&(0,0)&(4,0)&(4,2)&(3,4)&(0,5)\\\\\\hline z&0&16&22&24&15\\end{array}$$'
     +'The optimum is $\\mathbf x^{*}=(3,4)$ with $z^{*}=4(3)+3(4)=24$.<br>'
     +'<b>Solution — (c).</b> The edges at $(3,4)$ lie on $2x_1+x_2=10$, slope $-2$, and on $x_1+3x_2=15$, slope $-1/3$. The iso-line $c_1x_1+3x_2=z$ has slope $-c_1/3$. The corner stays optimal while that slope lies between the two:'
     +'$$\\begin{aligned}-2&\\le-\\frac{c_1}{3}\\le-\\frac13\\\\6&\\ge c_1\\ge1\\end{aligned}$$'
     +'Multiplying by $-3$ reverses both inequalities. So $1\\le c_1\\le6$.<br>'
     +'<b>Solution — (d).</b> The corners $(3,4)$, $(4,2)$ and $(4,0)$ now break $x_1\\le2$. The line $x_1=2$ meets $x_1+3x_2=15$ at $x_2=13/3$, and $2(2)+13/3=25/3\\le10$, so the point is feasible. The corners are $(0,0)$, $(2,0)$, $(2,13/3)$ and $(0,5)$, with $z=0,\\ 8,\\ 21,\\ 15$. The new optimum is $(2,13/3)$ with $z^{*}=8+13=21$.<br>'
     +'<b>Check.</b> At $(3,4)$: $2(3)+4=10\\le10$, $3+12=15\\le15$, $3\\le4$. At $c_1=6$ the corners $(3,4)$ and $(4,2)$ both give $30$. At $c_1=1$ the corners $(3,4)$ and $(0,5)$ both give $15$: the ends of the range are ties, as they should be.',
  err:'Writing the slope of $2x_1+x_2=10$ as $-1/2$. Solve for $x_2$ first: $x_2=10-2x_1$, so the slope is $-2$.',
  figSol:()=>drFig({xr:[0,6.2], yr:[0,6.2], xs:1, ys:1, c:[4,3], z:24,
    cons:[{a:[2,1], rel:'<=', b:10, label:'2x_1+x_2\\le 10'}, {a:[1,3], rel:'<=', b:15, label:'x_1+3x_2\\le 15'}, {a:[1,0], rel:'<=', b:4, label:'x_1\\le 4'}],
    pts:[[0,0],[4,0],[4,2],[0,5]], opt:[[3,4,'(3,4)']]}) },

{ id:'D2-02', module:'M2', type:'graph', src:'CH2 s.12–17',
  checks:[
    {label:'(a)–(b)', model:MIN([5,4], L([1,1],'>=',6), L([2,1],'>=',8), L([1,3],'>=',9)),
     ans:{x:[2,4], z:26, corners:[[0,8],[2,4],[4.5,1.5],[9,0]]}},
    {label:'(c)', model:MAX([5,4], L([1,1],'>=',6), L([2,1],'>=',8), L([1,3],'>=',9)), ans:{status:'unbounded'}},
    {label:'(d)', model:MIN([8,4], L([1,1],'>=',6), L([2,1],'>=',8), L([1,3],'>=',9)), ans:{xs:[[0,8],[2,4]], z:32}}],
  stem:'A relay network must carry a mix of two traffic types at minimum energy cost. The model is $\\min z=5x_1+4x_2$ subject to $x_1+x_2\\ge6$, $2x_1+x_2\\ge8$, $x_1+3x_2\\ge9$, $x_1,x_2\\ge0$.',
  parts:['(8 points) Draw the feasible region and list all of its corner points.',
         '(7 points) Find the minimum cost and the plan that gives it.',
         '(4 points) Does the same region give a finite maximum of $z$? Explain.',
         '(6 points) The cost coefficient of $x_1$ rises from $5$ to $8$. Find the new optimum. Is it unique?'],
  sol:'<b>Given.</b> $\\min z=5x_1+4x_2$, $x_1+x_2\\ge6$, $2x_1+x_2\\ge8$, $x_1+3x_2\\ge9$, $x\\ge0$.<br>'
     +'<b>Find.</b> The corners, the minimum, whether a maximum exists, and the optimum when $c_1=8$.<br>'
     +'<b>Method.</b> Every constraint is of the $\\ge$ type, so the origin is infeasible and the region lies away from it. The minimum is at a corner, and the iso-cost line moves towards the origin.<br>'
     +'<b>Solution — (a).</b> The corners are the crossings of neighbouring lines and the axes:'
     +'$$\\begin{aligned}x_1+x_2=6,\\ 2x_1+x_2=8&\\;\\Rightarrow\\;x_1=2,\\ x_2=4\\\\x_1+x_2=6,\\ x_1+3x_2=9&\\;\\Rightarrow\\;2x_2=3,\\ x_2=1.5,\\ x_1=4.5\\end{aligned}$$'
     +'The line $2x_1+x_2=8$ meets the $x_2$-axis at $(0,8)$, and $x_1+3x_2=9$ meets the $x_1$-axis at $(9,0)$. Both satisfy the other constraints. The corners are $(0,8)$, $(2,4)$, $(4.5,1.5)$ and $(9,0)$.<br>'
     +'<b>Solution — (b).</b> $$\\begin{array}{c|cccc}\\mathbf x&(0,8)&(2,4)&(4.5,1.5)&(9,0)\\\\\\hline z&32&26&28.5&45\\end{array}$$'
     +'The minimum is $z^{*}=5(2)+4(4)=26$ at $\\mathbf x^{*}=(2,4)$.<br>'
     +'<b>Solution — (c).</b> No. The region has no upper edge: the ray $(9+t,\\,0)$, $t\\ge0$, stays feasible and gives $z=45+5t$, which grows without limit. A maximization over this region is unbounded.<br>'
     +'<b>Solution — (d).</b> With $z=8x_1+4x_2$ the corner values are $32$, $32$, $42$ and $72$. The minimum $z^{*}=32$ is reached at both $(0,8)$ and $(2,4)$. The iso-cost line $8x_1+4x_2=32$ is the line $2x_1+x_2=8$ itself, so every point of the edge between the two corners is optimal. The optimum is not unique.<br>'
     +'<b>Check.</b> At $(2,4)$: $6\\ge6$, $8\\ge8$, $2+12=14\\ge9$. The point $(1,6)$ on the optimal edge of (d) gives $8+24=32$ as well.',
  err:'Sliding the iso-cost line away from the origin for a minimization. Lower cost lies towards the origin, so the last contact on that side is optimal.',
  figSol:()=>drFig({xr:[0,10], yr:[0,9], xs:1, ys:1, c:[5,4], z:26,
    cons:[{a:[1,1], rel:'>=', b:6, label:'x_1+x_2\\ge 6'}, {a:[2,1], rel:'>=', b:8, label:'2x_1+x_2\\ge 8'}, {a:[1,3], rel:'>=', b:9, label:'x_1+3x_2\\ge 9'}],
    pts:[[0,8],[4.5,1.5],[9,0]], opt:[[2,4,'(2,4)']]}) },

{ id:'D2-03', module:'M2', type:'cases', src:'CH2 s.17',
  checks:[
    {label:'(a)–(b)', model:MAX([2,4], L([1,2],'<=',8), L([3,1],'<=',9), L([0,1],'<=',3.5)),
     ans:{xs:[[2,3],[1,3.5]], z:16, corners:[[0,0],[3,0],[2,3],[1,3.5],[0,3.5]]}},
    {label:'(d)', model:MAX([2,5], L([1,2],'<=',8), L([3,1],'<=',9), L([0,1],'<=',3.5)), ans:{x:[1,3.5], z:19.5}}],
  stem:'Consider $\\max z=2x_1+4x_2$ subject to $x_1+2x_2\\le8$, $3x_1+x_2\\le9$, $x_2\\le3.5$, $x_1,x_2\\ge0$.',
  parts:['(8 points) Draw the feasible region and list all of its corner points.',
         '(8 points) Find the optimal value $z^{*}$ and every corner that attains it.',
         '(4 points) Give one optimal point that is not a corner.',
         '(5 points) The coefficient of $x_2$ changes from $4$ to $5$. Find the new optimum.'],
  sol:'<b>Given.</b> $\\max z=2x_1+4x_2$, $x_1+2x_2\\le8$, $3x_1+x_2\\le9$, $x_2\\le3.5$, $x\\ge0$.<br>'
     +'<b>Find.</b> The corners, $z^{*}$ with its optimal corners, a non-corner optimum, and the optimum when $c_2=5$.<br>'
     +'<b>Method.</b> Evaluate $z$ at every corner. Compare the objective with the edges: $2x_1+4x_2$ is twice $x_1+2x_2$, so a tie along that edge is expected.<br>'
     +'<b>Solution — (a).</b> The first two lines meet where $x_1=8-2x_2$:'
     +'$$\\begin{aligned}3(8-2x_2)+x_2&=9\\\\24-5x_2&=9\\;\\Rightarrow\\;x_2=3,\\ x_1=2\\end{aligned}$$'
     +'The line $x_2=3.5$ meets $x_1+2x_2=8$ at $x_1=1$. The corners are $(0,0)$, $(3,0)$, $(2,3)$, $(1,3.5)$ and $(0,3.5)$.<br>'
     +'<b>Solution — (b).</b> $$\\begin{array}{c|ccccc}\\mathbf x&(0,0)&(3,0)&(2,3)&(1,3.5)&(0,3.5)\\\\\\hline z&0&6&16&16&14\\end{array}$$'
     +'$z^{*}=16$, attained at $(2,3)$ and at $(1,3.5)$. Both lie on $x_1+2x_2=8$, and $z=2(x_1+2x_2)=16$ along that edge.<br>'
     +'<b>Solution — (c).</b> The midpoint of the edge, $(1.5,3.25)$, gives $2(1.5)+4(3.25)=3+13=16$.<br>'
     +'<b>Solution — (d).</b> With $z=2x_1+5x_2$: $z(2,3)=19$, $z(1,3.5)=19.5$, $z(0,3.5)=17.5$, $z(3,0)=6$. The unique optimum is $(1,3.5)$ with $z^{*}=19.5$.<br>'
     +'<b>Check.</b> $(1.5,3.25)$ is feasible: $1.5+6.5=8\\le8$, $4.5+3.25=7.75\\le9$, $3.25\\le3.5$. In (d) the iso-line slope is $-2/5$, flatter than the edge slope $-1/2$, so the line tilts off the edge towards its upper end $(1,3.5)$.',
  err:'Reporting only the corner a solver returns. When two corners tie, the whole edge between them is optimal.',
  figSol:()=>drFig({xr:[0,4.6], yr:[0,4.6], xs:1, ys:1, c:[2,4], z:16,
    cons:[{a:[1,2], rel:'<=', b:8, label:'x_1+2x_2\\le 8'}, {a:[3,1], rel:'<=', b:9, label:'3x_1+x_2\\le 9'}, {a:[0,1], rel:'<=', b:3.5, label:'x_2\\le 3.5'}],
    pts:[[0,0],[3,0],[0,3.5]], opt:[[2,3,'(2,3)'],[1,3.5,'(1,3.5)']]}) },

{ id:'D2-04', module:'M2', type:'cases', src:'CH2 s.16',
  checks:[
    {label:'(a)–(b)', model:MAX([1,2], L([-1,1],'<=',2), L([1,-2],'<=',4)), ans:{status:'unbounded', corners:[[0,0],[4,0],[0,2]]}},
    {label:'(c)', model:MIN([1,2], L([-1,1],'<=',2), L([1,-2],'<=',4)), ans:{x:[0,0], z:0}},
    {label:'(d)', model:MAX([1,2], L([-1,1],'<=',2), L([1,-2],'<=',4), L([1,1],'<=',10)),
     ans:{x:[4,6], z:16, corners:[[0,0],[4,0],[8,2],[4,6],[0,2]]}}],
  stem:'Consider $\\max z=x_1+2x_2$ subject to $-x_1+x_2\\le2$, $x_1-2x_2\\le4$, $x_1,x_2\\ge0$.',
  parts:['(8 points) Draw the feasible region and list its corner points.',
         '(7 points) Show that the program is unbounded by giving a ray of feasible points along which $z$ grows.',
         '(5 points) Over the same region, minimize $z=x_1+2x_2$.',
         '(5 points) A capacity limit $x_1+x_2\\le10$ is added. Find the new maximum.'],
  sol:'<b>Given.</b> $\\max z=x_1+2x_2$, $-x_1+x_2\\le2$, $x_1-2x_2\\le4$, $x\\ge0$.<br>'
     +'<b>Find.</b> The corners, a ray that proves unboundedness, the minimum, and the maximum with $x_1+x_2\\le10$.<br>'
     +'<b>Method.</b> The two lines are not parallel and their feasible sides overlap in a wedge that opens upwards and to the right. Look for a direction that stays inside both constraints.<br>'
     +'<b>Solution — (a).</b> The line $-x_1+x_2=2$ meets the $x_2$-axis at $(0,2)$. The line $x_1-2x_2=4$ meets the $x_1$-axis at $(4,0)$. The corners are $(0,0)$, $(4,0)$ and $(0,2)$. The region is open above.<br>'
     +'<b>Solution — (b).</b> A direction $\\mathbf d=(d_1,d_2)\\ge0$ keeps a point feasible when $-d_1+d_2\\le0$ and $d_1-2d_2\\le0$, that is $d_2\\le d_1\\le2d_2$. Take $\\mathbf d=(3,2)$:'
     +'$$\\begin{aligned}\\mathbf x(t)&=(3t,\\,2t),\\quad t\\ge0\\\\-3t+2t&=-t\\le2,\\qquad 3t-4t=-t\\le4\\\\z&=3t+4t=7t\\to\\infty\\end{aligned}$$'
     +'Every $\\mathbf x(t)$ is feasible and $z$ grows without limit, so the program is unbounded.<br>'
     +'<b>Solution — (c).</b> On the region $z=x_1+2x_2\\ge0$, and the origin gives $z=0$. The minimum is $z^{*}=0$ at $(0,0)$.<br>'
     +'<b>Solution — (d).</b> The new line closes the region. Its crossings are'
     +'$$\\begin{aligned}x_1+x_2=10,\\ -x_1+x_2=2&\\;\\Rightarrow\\;x_2=6,\\ x_1=4\\\\x_1+x_2=10,\\ x_1-2x_2=4&\\;\\Rightarrow\\;3x_2=6,\\ x_2=2,\\ x_1=8\\end{aligned}$$'
     +'The corners are $(0,0)$, $(4,0)$, $(8,2)$, $(4,6)$ and $(0,2)$, with $z=0,\\ 4,\\ 12,\\ 16,\\ 4$. The maximum is $z^{*}=16$ at $(4,6)$.<br>'
     +'<b>Check.</b> At $(4,6)$: $-4+6=2\\le2$, $4-12=-8\\le4$, $4+6=10\\le10$. A solver reports Unbounded for the model of (b) and $z^{*}=16$ once the capacity is added.',
  err:'Concluding that an open region means an unbounded program. Part (c) has the same open region and a finite minimum.',
  figSol:()=>drFig({xr:[0,10], yr:[0,8], xs:2, ys:2, c:[1,2], z:16,
    cons:[{a:[-1,1], rel:'<=', b:2, label:'-x_1+x_2\\le 2', at:[5.6,7.6], anchor:'end', dx:-12, fixed:true}, {a:[1,-2], rel:'<=', b:4, label:'x_1-2x_2\\le 4'}, {a:[1,1], rel:'<=', b:10, label:'x_1+x_2\\le 10'}],
    pts:[[0,0],[4,0],[8,2],[0,2]], opt:[[4,6,'(4,6)']]}) },

{ id:'D2-05', module:'M2', type:'cases', src:'CH2 s.6, s.31–33',
  checks:[
    {label:'(a)–(b)', model:MAX([3,1], L([2,3],'>=',12), L([1,1],'<=',3)), ans:{status:'infeasible'}},
    {label:'(c)–(d)', model:MAX([3,1], L([2,3],'>=',12), L([1,1],'<=',4)), ans:{x:[0,4], z:4, corners:[[0,4]]},
     text:{cons:false}}],
  stem:'A link must carry at least $12$ units of weighted traffic, $2x_1+3x_2\\ge12$, while its two queues share a buffer, $x_1+x_2\\le3$. The aim is $\\max z=3x_1+x_2$ with $x_1,x_2\\ge0$.',
  parts:['(8 points) Draw both constraints and show that their feasible sides do not meet.',
         '(8 points) Prove algebraically that the program is infeasible.',
         '(5 points) The buffer limit $3$ is replaced by $b$. Find the smallest $b$ that makes the program feasible.',
         '(4 points) With that $b$, describe the feasible region and give the optimum.'],
  sol:'<b>Given.</b> $\\max z=3x_1+x_2$, $2x_1+3x_2\\ge12$, $x_1+x_2\\le3$, $x\\ge0$.<br>'
     +'<b>Find.</b> A drawing, a proof of infeasibility, the least buffer $b$, and the optimum at that $b$.<br>'
     +'<b>Method.</b> Bound $2x_1+3x_2$ from above using $x_1+x_2\\le3$ and $x_1\\ge0$. If the bound is below $12$, no point satisfies both.<br>'
     +'<b>Solution — (a).</b> The line $2x_1+3x_2=12$ has intercepts $(6,0)$ and $(0,4)$, and its feasible side is away from the origin. The line $x_1+x_2=3$ has intercepts $(3,0)$ and $(0,3)$, and its feasible side contains the origin. In the first quadrant the second line lies entirely below the first, so the two feasible sides do not meet.<br>'
     +'<b>Solution — (b).</b> For any $x_1\\ge0$:'
     +'$$\\begin{aligned}2x_1+3x_2&=3(x_1+x_2)-x_1\\\\&\\le3(x_1+x_2)\\le3(3)=9\\\\&<12\\end{aligned}$$'
     +'So $2x_1+3x_2\\ge12$ fails at every point with $x_1+x_2\\le3$. The program is infeasible.<br>'
     +'<b>Solution — (c).</b> With $x_1+x_2\\le b$ the same chain gives $2x_1+3x_2\\le3b$. Feasibility needs $3b\\ge12$, so $b\\ge4$. At $b=4$ the point $(0,4)$ gives $12\\ge12$ and $4\\le4$. The smallest value is $b=4$.<br>'
     +'<b>Solution — (d).</b> At $b=4$ the chain is tight only when $x_1=0$ and $x_1+x_2=4$. The region is the single point $(0,4)$, so it is also the optimum: $z^{*}=3(0)+4=4$.<br>'
     +'<b>Check.</b> A solver reports Infeasible for the model as given. With $b=4$ it returns $(0,4)$ and $z^{*}=4$.',
  err:'Shading each half-plane on its own and taking the overlap of the two shadings outside the first quadrant. The sign constraints $x\\ge0$ belong to the model too.',
  figSol:()=>drFig({xr:[0,7], yr:[0,5], xs:1, ys:1, region:false,
    cons:[{a:[2,3], rel:'>=', b:12, label:'2x_1+3x_2\\ge 12'}, {a:[1,1], rel:'<=', b:3, label:'x_1+x_2\\le 3'}],
    note:[3.4,4.6,'\\text{no common point}']}) },

{ id:'D2-06', module:'M2', type:'graph', src:'CH2 s.12–16',
  checks:[
    {label:'(a)–(c)', model:MAX([5,3], L([1,1],'<=',7), L([2,1],'<=',11), L([0,1],'<=',5), L([1,0],'<=',5)),
     ans:{x:[4,3], z:29, corners:[[0,0],[5,0],[5,1],[4,3],[2,5],[0,5]]}},
    {label:'(d)', model:MAX([5,6], L([1,1],'<=',7), L([2,1],'<=',11), L([0,1],'<=',5), L([1,0],'<=',5)), ans:{x:[2,5], z:40}}],
  stem:'A router splits traffic over two paths. The model is $\\max z=5x_1+3x_2$ subject to $x_1+x_2\\le7$, $2x_1+x_2\\le11$, $x_2\\le5$, $x_1\\le5$, $x_1,x_2\\ge0$.',
  parts:['(9 points) Draw the feasible region and list all six corner points.',
         '(6 points) Find the optimal plan and $z^{*}$.',
         '(5 points) Which constraints are binding at the optimum? Give the unused amount of each other constraint.',
         '(5 points) The coefficient of $x_2$ rises from $3$ to $6$. Find the new optimum.'],
  sol:'<b>Given.</b> $\\max z=5x_1+3x_2$, $x_1+x_2\\le7$, $2x_1+x_2\\le11$, $x_2\\le5$, $x_1\\le5$, $x\\ge0$.<br>'
     +'<b>Find.</b> The six corners, the optimum, the binding constraints with the unused amounts, and the optimum when $c_2=6$.<br>'
     +'<b>Method.</b> List the corners by walking around the region and solving each pair of neighbouring lines. A constraint is binding when it holds with equality at the optimum.<br>'
     +'<b>Solution — (a).</b> The crossings of neighbouring lines are'
     +'$$\\begin{aligned}x_1=5,\\ 2x_1+x_2=11&\\;\\Rightarrow\\;x_2=1\\\\x_1+x_2=7,\\ 2x_1+x_2=11&\\;\\Rightarrow\\;x_1=4,\\ x_2=3\\\\x_2=5,\\ x_1+x_2=7&\\;\\Rightarrow\\;x_1=2\\end{aligned}$$'
     +'The corners are $(0,0)$, $(5,0)$, $(5,1)$, $(4,3)$, $(2,5)$ and $(0,5)$.<br>'
     +'<b>Solution — (b).</b> $$\\begin{array}{c|cccccc}\\mathbf x&(0,0)&(5,0)&(5,1)&(4,3)&(2,5)&(0,5)\\\\\\hline z&0&25&28&29&25&15\\end{array}$$'
     +'The optimum is $\\mathbf x^{*}=(4,3)$ with $z^{*}=20+9=29$.<br>'
     +'<b>Solution — (c).</b> At $(4,3)$: $x_1+x_2=7$ and $2x_1+x_2=11$ hold with equality, so both are binding. The bound $x_2\\le5$ has $5-3=2$ unused, and $x_1\\le5$ has $5-4=1$ unused.<br>'
     +'<b>Solution — (d).</b> With $z=5x_1+6x_2$ the corner values are $0$, $25$, $31$, $38$, $40$ and $30$. The new optimum is $(2,5)$ with $z^{*}=10+30=40$.<br>'
     +'<b>Check.</b> At $(2,5)$: $7\\le7$, $9\\le11$, $5\\le5$, $2\\le5$. In (d) the iso-line slope $-5/6$ is flatter than the edge $x_1+x_2=7$ of slope $-1$, so the optimum moves up that edge to $(2,5)$.',
  err:'Missing the corner $(5,1)$. The bound $x_1\\le5$ and the line $2x_1+x_2=11$ both cut the region, so the corner list has six entries, not five.',
  figSol:()=>drFig({xr:[0,6.4], yr:[0,6.4], xs:1, ys:1, c:[5,3], z:29,
    cons:[{a:[1,1], rel:'<=', b:7, label:'x_1+x_2\\le 7'}, {a:[2,1], rel:'<=', b:11, label:'2x_1+x_2\\le 11'},
          {a:[0,1], rel:'<=', b:5, label:'x_2\\le 5'}, {a:[1,0], rel:'<=', b:5, label:'x_1\\le 5'}],
    pts:[[0,0],[5,0],[5,1],[2,5],[0,5]], opt:[[4,3,'(4,3)']]}) },

/* ---- B. Standard form ------------------------------------------------ */

{ id:'D2-07', module:'M2', type:'form', src:'CH2 s.24',
  checks:[
    {label:'(b)', model:MIN([2,-3], L([1,-1],'>=',-2), L([1,1],'<=',6)), ans:{x:[2,4], z:-8, corners:[[0,0],[6,0],[2,4],[0,2]]}},
    {label:'(a), (c)', model:MAX([-2,3], L([-1,1],'<=',2), L([1,1],'<=',6)), ans:{x:[2,4], z:8}}],
  stem:'Consider $\\min z=2x_1-3x_2$ subject to $x_1-x_2\\ge-2$, $x_1+x_2\\le6$, $x_1,x_2\\ge0$.',
  parts:['(7 points) Write the program in standard form.',
         '(8 points) Solve the original program graphically.',
         '(5 points) Give the optimal value of the standard form and relate it to $z^{*}$.',
         '(5 points) Is the origin a feasible corner of the standard form? Explain why this matters.'],
  sol:'<b>Given.</b> $\\min z=2x_1-3x_2$, $x_1-x_2\\ge-2$, $x_1+x_2\\le6$, $x\\ge0$.<br>'
     +'<b>Find.</b> The standard form, the graphical optimum, the optimal value of the standard form, and whether the origin is feasible.<br>'
     +'<b>Method.</b> Apply the moves one at a time: maximize $-z$, then multiply the $\\ge$ row by $-1$. Then solve the two-variable program by its corners.<br>'
     +'<b>Solution — (a).</b> Maximize $w=-z$. Multiply $x_1-x_2\\ge-2$ by $-1$ and reverse the sign:'
     +'$$\\begin{aligned}\\max\\ w&=-2x_1+3x_2\\\\-x_1+x_2&\\le2\\\\x_1+x_2&\\le6\\\\x_1,\\,x_2&\\ge0\\end{aligned}$$'
     +'Both right-hand sides are non-negative, so this is standard form.<br>'
     +'<b>Solution — (b).</b> The lines $-x_1+x_2=2$ and $x_1+x_2=6$ meet where $2x_2=8$, so $x_2=4$ and $x_1=2$. The corners are $(0,0)$, $(6,0)$, $(2,4)$ and $(0,2)$:'
     +'$$\\begin{array}{c|cccc}\\mathbf x&(0,0)&(6,0)&(2,4)&(0,2)\\\\\\hline z&0&12&-8&-6\\end{array}$$'
     +'The minimum is $z^{*}=2(2)-3(4)=-8$ at $(2,4)$.<br>'
     +'<b>Solution — (c).</b> The standard form has the same feasible plans and $w=-z$. Its optimum is the same plan $(2,4)$ with $w^{*}=8=-z^{*}$.<br>'
     +'<b>Solution — (d).</b> Yes. Every $b_i\\ge0$, so $A\\mathbf 0=\\mathbf 0\\le\\mathbf b$. The simplex method can start at the origin without any extra phase.<br>'
     +'<b>Check.</b> At $(2,4)$: $2-4=-2\\ge-2$ and $6\\le6$. A solver gives $z^{*}=-8$ for the original and $w^{*}=8$ for the standard form.',
  err:'Reporting $z^{*}=8$. The standard form maximizes $w=-z$, so the minimum of the original is $-8$.',
  figSol:()=>drFig({xr:[0,6.6], yr:[0,6.6], xs:1, ys:1, c:[2,-3], z:-8,
    cons:[{a:[-1,1], rel:'<=', b:2, label:'-x_1+x_2\\le 2'}, {a:[1,1], rel:'<=', b:6, label:'x_1+x_2\\le 6'}],
    pts:[[0,0],[6,0],[0,2]], opt:[[2,4,'(2,4)']]}) },

/* ---- C. Formulating a network model ---------------------------------- */

{ id:'D2-08', module:'M2', type:'model', src:'CH2 s.9–10',
  checks:[
    {label:'(b)–(c)', model:MAX([3,8], L([1,4],'<=',40), L([2,2],'<=',32), L([0,1],'>=',6)),
     ans:{x:[8,8], z:88, corners:[[0,6],[10,6],[8,8],[0,10]]}}],
  stem:'A wireless access point admits voice calls and video streams. A call uses $1$ unit of airtime and a stream $4$ units, and $40$ units are available. Each call or stream needs $2$ units of processing, and the processor offers $32$ units. At least $6$ streams must be admitted. A call earns $3$ and a stream $8$.',
  parts:['(4 points) Define the decision variables with their units.',
         '(9 points) Write the objective and all constraints.',
         '(8 points) Solve the model graphically.',
         '(4 points) Which resources are fully used at the optimum?'],
  sol:'<b>Given.</b> Airtime $1$ and $4$ per call and stream, $40$ available. Processing $2$ each, $32$ available. At least $6$ streams. Revenue $3$ and $8$.<br>'
     +'<b>Find.</b> The variables, the model, the optimal admission plan and the fully used resources.<br>'
     +'<b>Method.</b> One variable per thing to choose, one constraint per limit in the text. Two variables, so solve by the corners.<br>'
     +'<b>Solution — (a).</b> $x_1$ is the number of voice calls admitted, $x_2$ the number of video streams.<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}\\max\\ z&=3x_1+8x_2\\\\x_1+4x_2&\\le40\\quad\\text{(airtime)}\\\\2x_1+2x_2&\\le32\\quad\\text{(processing)}\\\\x_2&\\ge6\\quad\\text{(minimum streams)}\\\\x_1,\\,x_2&\\ge0\\end{aligned}$$'
     +'Dividing the processing row by $2$ gives $x_1+x_2\\le16$.<br>'
     +'<b>Solution — (c).</b> The airtime and processing lines meet where $(x_1+4x_2)-(x_1+x_2)=40-16$, so $3x_2=24$, $x_2=8$, $x_1=8$. The line $x_2=6$ meets $x_1+x_2=16$ at $x_1=10$, and the airtime line meets the $x_2$-axis at $x_2=10$:'
     +'$$\\begin{array}{c|cccc}\\mathbf x&(0,6)&(10,6)&(8,8)&(0,10)\\\\\\hline z&48&78&88&80\\end{array}$$'
     +'The optimum is $8$ calls and $8$ streams, with $z^{*}=24+64=88$.<br>'
     +'<b>Solution — (d).</b> At $(8,8)$: airtime $8+32=40$ and processing $2(8+8)=32$ are both fully used. The stream minimum has $8-6=2$ to spare.<br>'
     +'<b>Check.</b> The optimum is a whole number of calls and streams, so the divisibility assumption costs nothing here. A solver returns $(8,8)$ and $z^{*}=88$.',
  err:'Writing the minimum as $x_2\\le6$. “At least $6$” is a lower limit, $x_2\\ge6$.',
  figSol:()=>drFig({xr:[0,18], yr:[0,12], xs:2, ys:2, c:[3,8], z:88,
    cons:[{a:[1,4], rel:'<=', b:40, label:'x_1+4x_2\\le 40'}, {a:[1,1], rel:'<=', b:16, label:'x_1+x_2\\le 16'}, {a:[0,1], rel:'>=', b:6, label:'x_2\\ge 6'}],
    pts:[[0,6],[10,6],[0,10]], opt:[[8,8,'(8,8)']]}) },

{ id:'D2-09', module:'M2', type:'model', src:'CH2 s.9–10',
  checks:[
    {label:'(b)–(c)', model:MIN([3,5], L([1,1],'=',10), L([1,0],'<=',7), L([0,1],'<=',8)), ans:{x:[7,3], z:36, corners:[[2,8],[7,3]]}},
    {label:'(d)', model:MIN([3,5], L([1,1],'=',10), L([1,0],'<=',5), L([0,1],'<=',8)), ans:{x:[5,5], z:40}}],
  stem:'A source must send exactly $10$ units of traffic to a sink over two paths. Path 1 costs $3$ per unit and carries at most $7$ units. Path 2 costs $5$ per unit and carries at most $8$ units.',
  parts:['(4 points) Define the decision variables.',
         '(8 points) Write the minimum-cost model.',
         '(8 points) Draw the feasible set and solve the model.',
         '(5 points) The capacity of path 1 falls to $5$. Give the new plan and cost.'],
  sol:'<b>Given.</b> Demand $10$, costs $3$ and $5$ per unit, capacities $7$ and $8$.<br>'
     +'<b>Find.</b> The variables, the model, the optimal split and the split when path 1 carries at most $5$.<br>'
     +'<b>Method.</b> An exact demand is an equality, so the feasible set is a segment of the line $x_1+x_2=10$. The optimum is at an end of that segment.<br>'
     +'<b>Solution — (a).</b> $x_1$ and $x_2$ are the units sent on path 1 and path 2.<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}\\min\\ z&=3x_1+5x_2\\\\x_1+x_2&=10\\\\x_1&\\le7,\\quad x_2\\le8\\\\x_1,\\,x_2&\\ge0\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> On the line, $x_2=10-x_1$. The bound $x_2\\le8$ gives $x_1\\ge2$, and $x_1\\le7$. The feasible set is the segment from $(2,8)$ to $(7,3)$. Along it'
     +'$$\\begin{aligned}z&=3x_1+5(10-x_1)\\\\&=50-2x_1\\end{aligned}$$'
     +'This falls as $x_1$ grows, so the optimum is $x_1=7$, $x_2=3$, with $z^{*}=21+15=36$.<br>'
     +'<b>Solution — (d).</b> Now $x_1\\le5$, so the plan is $(5,5)$ and $z^{*}=50-2(5)=40$.<br>'
     +'<b>Check.</b> At $(7,3)$: $7+3=10$, $7\\le7$, $3\\le8$, and $z=21+15=36$. The other end $(2,8)$ costs $6+40=46$.',
  err:'Writing the demand as $x_1+x_2\\ge10$ and then searching a two-dimensional region. The text says exactly $10$, so it is an equality.',
  figSol:()=>drFig({xr:[0,11], yr:[0,11], xs:2, ys:2, region:false, seg:[[2,8],[7,3]], c:[3,5], z:36,
    cons:[{a:[1,1], rel:'=', b:10, label:'x_1+x_2=10'}, {a:[1,0], rel:'<=', b:7, label:'x_1\\le 7'}, {a:[0,1], rel:'<=', b:8, label:'x_2\\le 8'}],
    pts:[[2,8,'(2,8)']], opt:[[7,3,'(7,3)']]}) },

{ id:'D2-10', module:'M2', type:'model', src:'CH2 s.9–10',
  checks:[
    {label:'(b)–(c)', model:MIN([2,3], L([1,1],'>=',30), L([1,0],'<=',20), L([0,1],'>=',5), L([1,2],'<=',50)),
     ans:{x:[20,10], z:70, corners:[[20,10],[20,15],[10,20]]}},
    {label:'(d)', model:MIN([2,3], L([1,1],'>=',30), L([1,0],'<=',24), L([0,1],'>=',5), L([1,2],'<=',50)), ans:{x:[24,6], z:66}}],
  stem:'A sensor node sends at least $30$ packets an hour over two radios. Radio A spends $2$ mJ a packet and Radio B $3$ mJ. Radio A carries at most $20$ packets an hour, and Radio B at least $5$ to keep its link alive. A delay budget allows at most $50$ units, where a packet costs $1$ unit on A and $2$ on B.',
  parts:['(4 points) Define the decision variables.',
         '(8 points) Write the minimum-energy model.',
         '(8 points) Solve it graphically.',
         '(5 points) Radio A may now carry $24$ packets an hour. Find the new plan and the energy it saves.'],
  sol:'<b>Given.</b> At least $30$ packets. Energy $2$ and $3$ mJ. Limits $x_1\\le20$ and $x_2\\ge5$. Delay $x_1+2x_2\\le50$.<br>'
     +'<b>Find.</b> The variables, the model, the optimal plan and the saving when Radio A carries up to $24$.<br>'
     +'<b>Method.</b> Write the model, list the corners of its region, and compare the energy at each.<br>'
     +'<b>Solution — (a).</b> $x_1$ and $x_2$ are the packets an hour sent on Radio A and Radio B.<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}\\min\\ z&=2x_1+3x_2\\\\x_1+x_2&\\ge30\\\\x_1&\\le20,\\quad x_2\\ge5\\\\x_1+2x_2&\\le50\\\\x_1,\\,x_2&\\ge0\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> The corners are'
     +'$$\\begin{aligned}x_1=20,\\ x_1+x_2=30&\\;\\Rightarrow\\;(20,10)\\\\x_1=20,\\ x_1+2x_2=50&\\;\\Rightarrow\\;(20,15)\\\\x_1+x_2=30,\\ x_1+2x_2=50&\\;\\Rightarrow\\;x_2=20,\\ (10,20)\\end{aligned}$$'
     +'The energies are $70$, $85$ and $80$ mJ. The optimum is $(20,10)$ with $z^{*}=40+30=70$ mJ. The bound $x_2\\ge5$ is not binding.<br>'
     +'<b>Solution — (d).</b> With $x_1\\le24$ the corner $(24,6)$ replaces $(20,10)$: $24+6=30$, $6\\ge5$ and $24+12=36\\le50$. Its energy is $48+18=66$ mJ, a saving of $70-66=4$ mJ an hour.<br>'
     +'<b>Check.</b> At $(20,10)$: $30\\ge30$, $20\\le20$, $10\\ge5$, $40\\le50$. Every extra packet moved from B to A saves $3-2=1$ mJ, and (d) moves four.',
  err:'Treating “at least $5$ on Radio B” as $x_2\\le5$. A lower limit is written with $\\ge$.',
  figSol:()=>drFig({xr:[0,30], yr:[0,26], xs:5, ys:5, c:[2,3], z:70,
    cons:[{a:[1,1], rel:'>=', b:30, label:'x_1+x_2\\ge 30'}, {a:[1,0], rel:'<=', b:20, label:'x_1\\le 20'},
          {a:[0,1], rel:'>=', b:5, label:'x_2\\ge 5'}, {a:[1,2], rel:'<=', b:50, label:'x_1+2x_2\\le 50'}],
    pts:[[20,15],[10,20]], opt:[[20,10,'(20,10)']]}) },

{ id:'D2-11', module:'M2', type:'model', src:'CH2 s.9–10, s.24',
  checks:[
    {label:'(b)–(c)', model:MAX([4,6,3], L([1,1,1],'<=',100), L([0,1,0],'<=',40), L([1,0,0],'>=',20)),
     ans:{x:[60,40,0], z:480}, text:{x:false}}],
  stem:'A gateway shares $100$ Mb/s among voice ($x_1$), video ($x_2$) and file transfer ($x_3$), in Mb/s. Each Mb/s earns $4$, $6$ and $3$. The video licence allows at most $40$ Mb/s, and the service agreement needs at least $20$ Mb/s of voice.',
  parts:['(4 points) Define the decision variables and their units.',
         '(9 points) Write the linear program.',
         '(7 points) Find the optimal allocation by reasoning about the revenues, and check it.',
         '(5 points) Can the program be written in standard form? Convert what can be converted and explain what cannot.'],
  sol:'<b>Given.</b> Capacity $100$ Mb/s. Revenues $4$, $6$, $3$ per Mb/s. Video at most $40$. Voice at least $20$.<br>'
     +'<b>Find.</b> The variables, the model, the optimum and the standard form.<br>'
     +'<b>Method.</b> Three variables, so no drawing. Give capacity to the highest revenue first, within its limits, then to the next.<br>'
     +'<b>Solution — (a).</b> $x_1$, $x_2$ and $x_3$ are the rates given to voice, video and file transfer, in Mb/s.<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}\\max\\ z&=4x_1+6x_2+3x_3\\\\x_1+x_2+x_3&\\le100\\\\x_2&\\le40\\\\x_1&\\ge20\\\\x_1,\\,x_2,\\,x_3&\\ge0\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> Video earns most, so $x_2=40$, its limit. Voice earns more than file transfer, so the remaining $60$ Mb/s go to voice: $x_1=60$, $x_3=0$. This also meets $x_1\\ge20$.'
     +'$$\\begin{aligned}z^{*}&=4(60)+6(40)+3(0)\\\\&=240+240=480\\end{aligned}$$<br>'
     +'<b>Solution — (d).</b> The objective is already a maximization and the first two rows are $\\le$ rows with $b_i\\ge0$. The row $x_1\\ge20$ becomes $-x_1\\le-20$, whose right-hand side is negative. So the three conversion moves of this module do not give standard form, and the origin is infeasible: it gives no voice. Here the substitution $x_1=20+u$ with $u\\ge0$ would remove the bound. Module 4 gives a method for every such program.<br>'
     +'<b>Check.</b> Moving $1$ Mb/s from voice to file transfer loses $4-3=1$, and video is at its limit. A solver returns $(60,40,0)$ and $z^{*}=480$.',
  err:'Forcing standard form by writing $x_1\\le-20$. Multiplying by $-1$ changes both sides: $-x_1\\le-20$, not $x_1\\le-20$.',
  figSol:()=>drFig({xr:[0,110], yr:[0,110], xs:20, ys:20, xl:'x_1', yl:'x_2', extra:SIGN.concat([{a:[-1,0], rel:'<=', b:-20}]),
    cons:[{a:[1,1], rel:'<=', b:100, label:'x_1+x_2\\le 100\\ (x_3=0)'}, {a:[0,1], rel:'<=', b:40, label:'x_2\\le 40'}, {a:[1,0], rel:'>=', b:20, label:'x_1\\ge 20'}],
    c:[4,6], z:480, zl:'z^{*}=480', pts:[[20,0],[20,40],[100,0]], opt:[[60,40,'(60,40)']]}) },

{ id:'D2-12', module:'M2', type:'graph', src:'CH2 s.22–23',
  checks:[
    {label:'(a)–(b)', model:MAX([3,4], L([1,2],'<=',10), L([3,2],'<=',18)),
     ans:{x:[4,3], z:24, corners:[[0,0],[6,0],[4,3],[0,5]], range:{j:0, lo:2, hi:6}}, text:{obj:false}},
    {label:'(c)', model:MAX([7,4], L([1,2],'<=',10), L([3,2],'<=',18)), ans:{x:[6,0], z:42}, text:{obj:false}},
    {label:'(d)', model:MAX([2,4], L([1,2],'<=',10), L([3,2],'<=',18)), ans:{xs:[[4,3],[0,5]], z:20}}],
  stem:'Consider $\\max z=c_1x_1+4x_2$ subject to $x_1+2x_2\\le10$, $3x_1+2x_2\\le18$, $x_1,x_2\\ge0$.',
  parts:['(10 points) Let $c_1=3$. Draw the region, list its corners and find the optimum.',
         '(8 points) Find the range of $c_1$ for which the corner of (a) stays optimal.',
         '(4 points) Let $c_1=7$. Find the optimum.',
         '(3 points) What happens at $c_1=2$?'],
  sol:'<b>Given.</b> $\\max z=c_1x_1+4x_2$, $x_1+2x_2\\le10$, $3x_1+2x_2\\le18$, $x\\ge0$.<br>'
     +'<b>Find.</b> The optimum for $c_1=3$, its range of optimality, the optimum for $c_1=7$, and the case $c_1=2$.<br>'
     +'<b>Method.</b> Corners first. The range then follows from the slopes of the two edges at the optimal corner.<br>'
     +'<b>Solution — (a).</b> Subtracting the first line from the second gives $2x_1=8$, so $x_1=4$ and $x_2=3$. The corners are $(0,0)$, $(6,0)$, $(4,3)$ and $(0,5)$, with $z=0,\\ 18,\\ 24,\\ 20$ for $c_1=3$. The optimum is $(4,3)$ with $z^{*}=12+12=24$.<br>'
     +'<b>Solution — (b).</b> At $(4,3)$ the edges have slopes $-1/2$ (on $x_1+2x_2=10$) and $-3/2$ (on $3x_1+2x_2=18$). The iso-line slope is $-c_1/4$:'
     +'$$\\begin{aligned}-\\frac32&\\le-\\frac{c_1}{4}\\le-\\frac12\\\\6&\\ge c_1\\ge2\\end{aligned}$$'
     +'Multiplying by $-4$ reverses both inequalities. So $2\\le c_1\\le6$.<br>'
     +'<b>Solution — (c).</b> $c_1=7$ lies above the range. The corner values are $z(6,0)=42$, $z(4,3)=40$, $z(0,5)=20$. The optimum moves to $(6,0)$ with $z^{*}=42$.<br>'
     +'<b>Solution — (d).</b> At $c_1=2$ the objective $2x_1+4x_2=2(x_1+2x_2)$ is parallel to the edge $x_1+2x_2=10$. Both $(4,3)$ and $(0,5)$ give $z=20$, and so does every point between them: multiple optima.<br>'
     +'<b>Check.</b> At $(4,3)$: $4+6=10$ and $12+6=18$, both binding. At $c_1=6$ the corners $(4,3)$ and $(6,0)$ both give $36$, the other end of the range.',
  err:'Forgetting to reverse the inequalities when multiplying by $-4$. That gives the empty range $6\\le c_1\\le2$.',
  figSol:()=>drFig({xr:[0,7.4], yr:[0,6.4], xs:1, ys:1, c:[3,4], z:24,
    cons:[{a:[1,2], rel:'<=', b:10, label:'x_1+2x_2\\le 10'}, {a:[3,2], rel:'<=', b:18, label:'3x_1+2x_2\\le 18'}],
    pts:[[0,0],[6,0],[0,5]], opt:[[4,3,'(4,3)']]}) }

]);

/* ======================================================================
   The scene that carries them.
   ====================================================================== */
window.DRILL_M2 = [

{ id:'m2-drill', module:'M2', nav:'Module 2 · practice questions',
  title:'Module 2 — practice questions',
  objective:'Twelve open-ended questions with worked solutions on linear-programming models and the graphical method.',
  keywords:'practice questions module 2 linear program graphical corner optimum unbounded infeasible standard form formulation',
  steps:0, blocks:[
  {t:'eyebrow', text:'Module 2 · Practice D2-01 … D2-12'},
  {t:'title', text:'Practice questions'},
  {t:'small', html:'Work each question before opening its solution. Draw the region first. Evaluate $z$ at every corner, and check the answer against every constraint.'},
  {t:'rule', short:true},
  {t:'drill', module:'M2'}
]}

];
})();
