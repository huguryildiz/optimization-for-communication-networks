/* ==========================================================================
   Practice questions — Module 3.

   Twelve open-ended questions on the simplex method. Each is a statement and
   four lettered parts whose point weights sum to 25. Each worked solution
   follows Given, Find, Method, Solution, Check: every tableau is written out
   as a table, with the entering variable and why, the ratio of every row,
   the leaving variable, the pivot element and the row operations. It ends in
   a figure: the path on the feasible region for two variables, the final
   tableau for three.

   Four question types: a full simplex run with two variables, a full run
   with three, reading a tableau, and the special cases (degeneracy,
   unboundedness, multiple optima, ties). Every statement and number is
   written for the site.

   The machine-readable side: `checks` on each question holds the model, the
   stated answer and the stated tableaux (`tabs`). The printed tableaux are
   drawn from the same `tabs`, so the page cannot drift from the data.
   verify/drills_m3.py recomputes every tableau with exact fractions and
   re-solves every model with HiGHS.
   ========================================================================== */
(function(){
const P = PLOT, TB = PLOT.TAB;
const SIGN = [{a:[-1,0], rel:'<=', b:0}, {a:[0,-1], rel:'<=', b:0}];
const C2 = ['x_1','x_2','s_1','s_2'], C3 = ['x_1','x_2','s_1','s_2','s_3'], C33 = ['x_1','x_2','x_3','s_1','s_2','s_3'];
const MODEL = (c, cons) => ({sense:'max', c, cons:cons.map(({a, rel, b}) => ({a, rel, b}))});
const L = (a, b) => ({a, rel:'<=', b});

/* ---- tableau text ------------------------------------------------------
   A table with its marks, built from the same data the checks carry. The
   strings keep `$…$` sources; md() typesets them when the solution opens. */
const tbl = (cols, t, o) => TB.html(Object.assign({cols}, t), Object.assign({cls:'sm'}, o || {}));
const bare = (cols, t) => tbl(cols, Object.assign({}, t, {e:null, l:null}));
/* one iteration: the marked tableau, the entering reason, every ratio, the
   leaving variable, the pivot element and the row operations */
function iter(cols, t, why){
  const s = Object.assign({cols}, t), Q = TB.parse(s), j = cols.indexOf(t.e), r = t.B.indexOf(t.l);
  const rs = TB.ratios(s);
  const ratios = rs.map((x, i) => `$${t.B[i]}$: ${x ? '$' + TB.ratioTeX(x) + '$' : 'no limit'}`).join(', ');
  return tbl(cols, t) + `$${t.e}$ enters: ${why || '$' + TB.tex(Q.z[j]) + '$ is the most negative entry of row $0$'}. `
    + `Ratios: ${ratios}. $${t.l}$ leaves, and the pivot element is $${TB.tex(Q.R[r][j])}$.`
    + `$$${TB.opsTeX(s)}$$`;
}
/* the record a question carries for verify/drills_m3.py */
const RUN = (label, c, cons, cols, tabs, ans, text) => ({label, model:MODEL(c, cons), ans, cols, tabs, text:text || {}});

/* ---- solution figures -------------------------------------------------- */
/* o: {xr, yr, cons:[{a,rel,b,label}], path:[[x,y],…], path2, opt:[p] or two
   for an edge, pts:[p] (other corners), ray:{p,d,label}} */
function drFig(o){
  const a = P.Axes({w:660, h:400, xr:o.xr, yr:o.yr, xlabel:'x_1', ylabel:'x_2',
    xstep:1, ystep:1, pad:{l:54, r:28, t:24, b:44}});
  a.region(o.cons.map(c => ({a:c.a, rel:c.rel, b:c.b})).concat(SIGN));
  o.cons.forEach(c => a.constraint(c, {label:c.label}));
  const f = v => v.toFixed(2);
  const path = (pts, dash) => { for(let i = 1; i < pts.length; i++){
    if(dash){ a.raw(`<line x1="${f(a.sx(pts[i-1][0]))}" y1="${f(a.sy(pts[i-1][1]))}" x2="${f(a.sx(pts[i][0]))}" y2="${f(a.sy(pts[i][1]))}"
      stroke="${P.COL.iterate}" stroke-width="4" stroke-dasharray="9 7" stroke-linecap="round" opacity=".85"/>`);
      a.obstacle([a.sx(pts[i-1][0]), a.sy(pts[i-1][1])], [a.sx(pts[i][0]), a.sy(pts[i][1])], 3); }
    else a.edge(pts[i-1], pts[i], {color:P.COL.iterate, width:5, opacity:.8}); } };
  if(o.path) path(o.path);
  if(o.path2) path(o.path2, true);
  if(o.opt && o.opt.length === 2) a.edge(o.opt[0], o.opt[1]);
  if(o.ray) a.arrow(o.ray.p, o.ray.d, {len:90, label:o.ray.label});
  (o.pts || []).forEach(p => a.vertex(p[0], p[1], {label:p[2]}));
  (o.opt || []).forEach(p => a.vertex(p[0], p[1], {kind:'opt', label:p[2]}));
  return a.svg();
}
/* a final tableau as the solution figure, typeset when drawn */
const finFig = (cols, t) => () => RENDER.md(bare(cols, t));

/* ---- the tableaux of each question ------------------------------------- */
const T01 = [
  {B:['s_1','s_2','s_3'], z:'-2 -3 0 0 0 | 0', R:['1 1 1 0 0 | 6','1 3 0 1 0 | 12','1 0 0 0 1 | 5'], e:'x_2', l:'s_2'},
  {B:['s_1','x_2','s_3'], z:'-1 0 0 1 0 | 12', R:['2/3 0 1 -1/3 0 | 2','1/3 1 0 1/3 0 | 4','1 0 0 0 1 | 5'], e:'x_1', l:'s_1'},
  {B:['x_1','x_2','s_3'], z:'0 0 3/2 1/2 0 | 15', R:['1 0 3/2 -1/2 0 | 3','0 1 -1/2 1/2 0 | 3','0 0 -3/2 1/2 1 | 2']}];
const T02 = [
  {B:['s_1','s_2','s_3'], z:'-8 -7 0 0 0 | 0', R:['1 1 1 0 0 | 5','2 1 0 1 0 | 7','1 0 0 0 1 | 3'], e:'x_1', l:'s_3'},
  {B:['s_1','s_2','x_1'], z:'0 -7 0 0 8 | 24', R:['0 1 1 0 -1 | 2','0 1 0 1 -2 | 1','1 0 0 0 1 | 3'], e:'x_2', l:'s_2'},
  {B:['s_1','x_2','x_1'], z:'0 0 0 7 -6 | 31', R:['0 0 1 -1 1 | 1','0 1 0 1 -2 | 1','1 0 0 0 1 | 3'], e:'s_3', l:'s_1'},
  {B:['s_3','x_2','x_1'], z:'0 0 6 1 0 | 37', R:['0 0 1 -1 1 | 1','0 1 2 -1 0 | 3','1 0 -1 1 0 | 2']}];
const T03 = [
  {B:['s_1','s_2','s_3'], z:'-3 -4 0 0 0 | 0', R:['1 1 1 0 0 | 5','1 2 0 1 0 | 8','1 0 0 0 1 | 4'], e:'x_2', l:'s_2'},
  {B:['s_1','x_2','s_3'], z:'-1 0 0 2 0 | 16', R:['1/2 0 1 -1/2 0 | 1','1/2 1 0 1/2 0 | 4','1 0 0 0 1 | 4'], e:'x_1', l:'s_1'},
  {B:['x_1','x_2','s_3'], z:'0 0 2 1 0 | 18', R:['1 0 2 -1 0 | 2','0 1 -1 1 0 | 3','0 0 -2 1 1 | 2']}];
const T04 = [
  {B:['s_1','s_2','s_3'], z:'-3 -6 -2 0 0 0 | 0', R:['3 1 2 1 0 0 | 5','1 2 1 0 1 0 | 15','2 1 0 0 0 1 | 4'], e:'x_2', l:'s_3'},
  {B:['s_1','s_2','x_2'], z:'9 0 -2 0 0 6 | 24', R:['1 0 2 1 0 -1 | 1','-3 0 1 0 1 -2 | 7','2 1 0 0 0 1 | 4'], e:'x_3', l:'s_1'},
  {B:['x_3','s_2','x_2'], z:'10 0 0 1 0 5 | 25', R:['1/2 0 1 1/2 0 -1/2 | 1/2','-7/2 0 0 -1/2 1 -3/2 | 13/2','2 1 0 0 0 1 | 4']}];
const T05 = [
  {B:['s_1','s_2','s_3'], z:'-4 -3 -5 0 0 0 | 0', R:['1 0 1 1 0 0 | 5','1 2 2 0 1 0 | 17','2 0 1 0 0 1 | 6'], e:'x_3', l:'s_1'},
  {B:['x_3','s_2','s_3'], z:'1 -3 0 5 0 0 | 25', R:['1 0 1 1 0 0 | 5','-1 2 0 -2 1 0 | 7','1 0 0 -1 0 1 | 1'], e:'x_2', l:'s_2'},
  {B:['x_3','x_2','s_3'], z:'-1/2 0 0 2 3/2 0 | 71/2', R:['1 0 1 1 0 0 | 5','-1/2 1 0 -1 1/2 0 | 7/2','1 0 0 -1 0 1 | 1'], e:'x_1', l:'s_3'},
  {B:['x_3','x_2','x_1'], z:'0 0 0 3/2 3/2 1/2 | 36', R:['0 0 1 2 0 -1 | 4','0 1 0 -3/2 1/2 1/2 | 4','1 0 0 -1 0 1 | 1']}];
const T06 = [
  {B:['s_1','s_2','s_3'], z:'-5 -8 -3 0 0 0 | 0', R:['1 2 1 1 0 0 | 6','1 3 1 0 1 0 | 16','0 2 0 0 0 1 | 4'], e:'x_2', l:'s_3'},
  {B:['s_1','s_2','x_2'], z:'-5 0 -3 0 0 4 | 16', R:['1 0 1 1 0 -1 | 2','1 0 1 0 1 -3/2 | 10','0 1 0 0 0 1/2 | 2'], e:'x_1', l:'s_1'},
  {B:['x_1','s_2','x_2'], z:'0 0 2 5 0 -1 | 26', R:['1 0 1 1 0 -1 | 2','0 0 0 -1 1 -1/2 | 8','0 1 0 0 0 1/2 | 2'], e:'s_3', l:'x_2'},
  {B:['x_1','s_2','s_3'], z:'0 2 2 5 0 0 | 30', R:['1 2 1 1 0 0 | 6','0 1 0 -1 1 0 | 10','0 2 0 0 0 1 | 4']}];
const T07 = [
  {B:['x_2','x_1','s_3'], z:'0 0 7 4 5 0 | 38', R:['0 1 2 1 0 0 | 7','1 0 1 0 1 0 | 2','0 0 -1 -2 0 1 | 10']}];
const T08 = [
  {B:['s_1','s_2'], z:'-3 -5 0 0 | 0', R:['1 1 1 0 | 4','1 3 0 1 | 6'], e:'x_2', l:'s_2'},
  {B:['s_1','x_2'], z:'-4/3 0 0 5/3 | 10', R:['2/3 0 1 -1/3 | 2','1/3 1 0 1/3 | 2'], e:'x_1', l:'s_1'},
  {B:['x_1','x_2'], z:'0 0 2 1 | 14', R:['1 0 3/2 -1/2 | 3','0 1 -1/2 1/2 | 1']}];
const T09 = [
  {B:['s_1','s_2','s_3'], z:'-3 -2 0 0 0 | 0', R:['1 0 1 0 0 | 2','2 1 0 1 0 | 4','1 1 0 0 1 | 3'], e:'x_1', l:'s_1'},
  {B:['x_1','s_2','s_3'], z:'0 -2 3 0 0 | 6', R:['1 0 1 0 0 | 2','0 1 -2 1 0 | 0','0 1 -1 0 1 | 1'], e:'x_2', l:'s_2'},
  {B:['x_1','x_2','s_3'], z:'0 0 -1 2 0 | 6', R:['1 0 1 0 0 | 2','0 1 -2 1 0 | 0','0 0 1 -1 1 | 1'], e:'s_1', l:'s_3'},
  {B:['x_1','x_2','s_1'], z:'0 0 0 1 1 | 7', R:['1 0 0 1 -1 | 1','0 1 0 -1 2 | 2','0 0 1 -1 1 | 1']}];
const T09b = [
  {B:['s_1','s_2','s_3'], z:'-3 -2 0 0 0 | 0', R:['1 0 1 0 0 | 2','2 1 0 1 0 | 4','1 1 0 0 1 | 3'], e:'x_1', l:'s_2'},
  {B:['s_1','x_1','s_3'], z:'0 -1/2 0 3/2 0 | 6', R:['0 -1/2 1 -1/2 0 | 0','1 1/2 0 1/2 0 | 2','0 1/2 0 -1/2 1 | 1'], e:'x_2', l:'s_3'},
  {B:['s_1','x_1','x_2'], z:'0 0 0 1 1 | 7', R:['0 0 1 -1 1 | 1','1 0 0 1 -1 | 1','0 1 0 -1 2 | 2']}];
const T10 = [
  {B:['s_1','s_2','s_3'], z:'-1 -3 0 0 0 | 0', R:['-1 1 1 0 0 | 2','1 -2 0 1 0 | 4','-2 1 0 0 1 | 1'], e:'x_2', l:'s_3'},
  {B:['s_1','s_2','x_2'], z:'-7 0 0 0 3 | 3', R:['1 0 1 0 -1 | 1','-3 0 0 1 2 | 6','-2 1 0 0 1 | 1'], e:'x_1', l:'s_1'},
  {B:['x_1','s_2','x_2'], z:'0 0 7 0 -4 | 10', R:['1 0 1 0 -1 | 1','0 0 3 1 -1 | 9','0 1 2 0 -1 | 3'], e:'s_3'}];
const T11 = [
  {B:['s_1','s_2','s_3'], z:'-2 -4 0 0 0 | 0', R:['1 2 1 0 0 | 8','1 0 0 1 0 | 4','0 1 0 0 1 | 3'], e:'x_2', l:'s_3'},
  {B:['s_1','s_2','x_2'], z:'-2 0 0 0 4 | 12', R:['1 0 1 0 -2 | 2','1 0 0 1 0 | 4','0 1 0 0 1 | 3'], e:'x_1', l:'s_1'},
  {B:['x_1','s_2','x_2'], z:'0 0 2 0 0 | 16', R:['1 0 1 0 -2 | 2','0 0 -1 1 2 | 2','0 1 0 0 1 | 3'], e:'s_3', l:'s_2'},
  {B:['x_1','s_3','x_2'], z:'0 0 2 0 0 | 16', R:['1 0 0 1 0 | 4','0 0 -1/2 1/2 1 | 1','0 1 1/2 -1/2 0 | 2']}];
const T12a = [
  {B:['s_1','s_2','s_3'], z:'-3 -3 0 0 0 | 0', R:['2 1 1 0 0 | 8','1 2 0 1 0 | 7','0 1 0 0 1 | 3'], e:'x_1', l:'s_1'},
  {B:['x_1','s_2','s_3'], z:'0 -3/2 3/2 0 0 | 12', R:['1 1/2 1/2 0 0 | 4','0 3/2 -1/2 1 0 | 3','0 1 0 0 1 | 3'], e:'x_2', l:'s_2'},
  {B:['x_1','x_2','s_3'], z:'0 0 1 1 0 | 15', R:['1 0 2/3 -1/3 0 | 3','0 1 -1/3 2/3 0 | 2','0 0 1/3 -2/3 1 | 1']}];
const T12b = [
  {B:['s_1','s_2','s_3'], z:'-3 -3 0 0 0 | 0', R:['2 1 1 0 0 | 8','1 2 0 1 0 | 7','0 1 0 0 1 | 3'], e:'x_2', l:'s_3'},
  {B:['s_1','s_2','x_2'], z:'-3 0 0 0 3 | 9', R:['2 0 1 0 -1 | 5','1 0 0 1 -2 | 1','0 1 0 0 1 | 3'], e:'x_1', l:'s_2'},
  {B:['s_1','x_1','x_2'], z:'0 0 0 3 -3 | 12', R:['0 0 1 -2 3 | 3','1 0 0 1 -2 | 1','0 1 0 0 1 | 3'], e:'s_3', l:'s_1'},
  {B:['s_3','x_1','x_2'], z:'0 0 1 1 0 | 15', R:['0 0 1/3 -2/3 1 | 1','1 0 2/3 -1/3 0 | 3','0 1 -1/3 2/3 0 | 2']}];

/* the models */
const M01 = [L([1,1],6), L([1,3],12), L([1,0],5)];
const M02 = [L([1,1],5), L([2,1],7), L([1,0],3)];
const M03 = [L([1,1],5), L([1,2],8), L([1,0],4)];
const M04 = [L([3,1,2],5), L([1,2,1],15), L([2,1,0],4)];
const M05 = [L([1,0,1],5), L([1,2,2],17), L([2,0,1],6)];
const M06 = [L([1,2,1],6), L([1,3,1],16), L([0,2,0],4)];
const M07 = [L([0,1,2],7), L([1,0,1],2), L([0,2,3],24)];
const M08 = [L([1,1],4), L([1,3],6)];
const M09 = [L([1,0],2), L([2,1],4), L([1,1],3)];
const M10 = [L([-1,1],2), L([1,-2],4), L([-2,1],1)];
const M11 = [L([1,2],8), L([1,0],4), L([0,1],3)];
const M12 = [L([2,1],8), L([1,2],7), L([0,1],3)];

/* ---- the question types ----------------------------------------------- */
CONTENT.DRILLTYPES.M3 = [
  { k:'run2', name:'A simplex run with two variables',
    asks:'A program in $x_1$ and $x_2$ is given. Add slack variables, solve it by the tableau, and draw the path of corners the method visits.',
    method:['Add one slack per $\\le$ row and write row $0$ as $z-c_1x_1-c_2x_2=0$.',
            'Enter the most negative entry of row $0$. Take ratios only over positive entries, and pivot on the smallest.',
            'Stop when row $0$ has no negative entry. Read every basic variable from its RHS, and $z^{*}$ from row $0$.'],
    go:'m3-iter1' },
  { k:'run3', name:'A simplex run with three variables',
    asks:'A program in three variables is given. Solve it by the tableau and read the optimal plan, the slacks and the binding constraints.',
    method:['Write the first tableau: the slacks form the starting basis at the origin.',
            'Repeat the pivot: entering column, ratio test, pivot row divided by the pivot, other rows cleared.',
            'A variable that entered may leave again later. Only the final tableau decides the plan.'],
    go:'m3-optimal' },
  { k:'read', name:'Reading a tableau',
    asks:'A tableau is given in the middle or at the end of a run. Read the basic feasible solution, decide the next pivot or optimality, and interpret row $0$.',
    method:['A basic variable equals the RHS of its row, a nonbasic one is $0$, and the RHS of row $0$ is $z$.',
            'An entry of row $0$ under a slack is the gain in $z^{*}$ from one more unit of that resource, while the basis stays feasible.',
            'An entry under a nonbasic decision variable is the loss in $z$ per unit forced into the plan.'],
    go:'m3-reading' },
  { k:'cases', name:'Ties, degeneracy, unboundedness and multiple optima',
    asks:'A run meets a tie, a zero ratio, a column with no positive entry or a zero in the final row $0$. Name the case, finish the run, and explain it on the figure.',
    method:['A tie in the ratio test leaves a basic variable at $0$: the next pivot may not move the corner.',
            'An entering column with no positive entry means the program is unbounded. Write the ray it gives.',
            'A $0$ under a nonbasic column of an optimal tableau signals another optimal corner when its ratio test allows a positive step. Pivot it in to find it.'],
    go:'m3-degenerate' }
];

/* ======================================================================
   The questions.
   ====================================================================== */
CONTENT.DRILL = CONTENT.DRILL.concat([

/* ---- A. Simplex runs with two variables -------------------------------- */

{ id:'D3-01', module:'M3', type:'run2', src:'CH3 s.20–28',
  checks:[RUN('run', [2,3], M01, C3, T01, {x:[3,3], z:15, corners:[[0,0],[5,0],[5,1],[3,3],[0,4]]})],
  stem:'A base station serves best-effort traffic $x_1$ and streaming traffic $x_2$, in units of $10$ Mb/s. The revenue model is $\\max z=2x_1+3x_2$ subject to $x_1+x_2\\le 6$ (airtime), $x_1+3x_2\\le 12$ (backhaul) and $x_1\\le 5$ (best-effort demand), with $x_1,x_2\\ge0$.',
  parts:['(6 points) Add slack variables and write the first simplex tableau. Which basic feasible solution does it describe?',
         '(10 points) Solve the program with the simplex method, entering the most negative entry of row $0$. Show every tableau, the ratio test and the row operations.',
         '(5 points) Read the optimal plan, $z^{*}$ and every slack. Which constraints are binding?',
         '(4 points) Draw the feasible region and mark the corners the method visits.'],
  sol:'<b>Given.</b> $\\max z=2x_1+3x_2$, $x_1+x_2\\le6$, $x_1+3x_2\\le12$, $x_1\\le5$, $x\\ge0$.<br>'
     +'<b>Find.</b> The first tableau, the simplex run, the optimal plan with its slacks, and the path.<br>'
     +'<b>Method.</b> The program is in standard form, so the origin is a basic feasible solution. The tableau method moves from it to better adjacent corners until row $0$ has no negative entry.<br>'
     +'<b>Solution — (a).</b> One slack per constraint gives $x_1+x_2+s_1=6$, $x_1+3x_2+s_2=12$, $x_1+s_3=5$. Row $0$ is $z-2x_1-3x_2=0$.'
     + bare(C3, T01[0]) + 'The basis is $\\{s_1,s_2,s_3\\}$. It describes the origin, $x_1=x_2=0$, with $s=(6,12,5)$ and $z=0$.<br>'
     +'<b>Solution — (b).</b> Iteration 1. ' + iter(C3, T01[0])
     +'The corner is now $(0,4)$ with $z=12$. Iteration 2. ' + iter(C3, T01[1], '$-1$ is the only negative entry of row $0$')
     +'The final tableau has no negative entry in row $0$, so it is optimal.' + bare(C3, T01[2]) + '<br>'
     +'<b>Solution — (c).</b> $\\mathbf x^{*}=(3,3)$ and $z^{*}=15$. The slacks are $s_1=0$, $s_2=0$ and $s_3=2$. The airtime and backhaul limits are binding. Best-effort demand has $2$ units unused.<br>'
     +'<b>Solution — (d).</b> The region has the corners $(0,0)$, $(5,0)$, $(5,1)$, $(3,3)$ and $(0,4)$. The method visits $(0,0)\\to(0,4)\\to(3,3)$.<br>'
     +'<b>Check.</b> At $(3,3)$: $3+3=6\\le6$, $3+9=12\\le12$, $3\\le5$. The corner values are $z=0$, $10$, $13$, $15$ and $12$, so $(3,3)$ is the best corner.',
  err:'Taking the ratio of row $3$ in iteration 1. Its entry in the $x_2$ column is $0$, so it puts no limit on $x_2$.',
  figSol:()=>drFig({xr:[0,6.4], yr:[0,6.4], cons:[{a:[1,1], rel:'<=', b:6, label:'x_1+x_2\\le 6'}, {a:[1,3], rel:'<=', b:12, label:'x_1+3x_2\\le 12'}, {a:[1,0], rel:'<=', b:5, label:'x_1\\le 5'}],
    path:[[0,0],[0,4],[3,3]], pts:[[0,0,'z=0'],[0,4],[5,0],[5,1]], opt:[[3,3,'(3,3),\\ z^{*}=15']]}) },

{ id:'D3-02', module:'M3', type:'run2', src:'CH3 s.20–28',
  checks:[RUN('run', [8,7], M02, C3, T02, {x:[2,3], z:37, corners:[[0,0],[3,0],[3,1],[2,3],[0,5]]})],
  stem:'A relay forwards control traffic $x_1$ and data traffic $x_2$. The model is $\\max z=8x_1+7x_2$ subject to $x_1+x_2\\le 5$, $2x_1+x_2\\le 7$ and $x_1\\le 3$, with $x_1,x_2\\ge0$.',
  parts:['(5 points) Write the first tableau and carry out the first pivot.',
         '(10 points) Finish the simplex run. Show every tableau, the ratio test and the row operations.',
         '(5 points) At the third pivot a slack variable enters. Say which one and what the move does on the figure.',
         '(5 points) Draw the region and the path, and give $z$ at every corner the method visits.'],
  sol:'<b>Given.</b> $\\max z=8x_1+7x_2$, $x_1+x_2\\le5$, $2x_1+x_2\\le7$, $x_1\\le3$, $x\\ge0$.<br>'
     +'<b>Find.</b> The full simplex run, the meaning of the slack that enters, and the path.<br>'
     +'<b>Method.</b> Add slacks $s_1,s_2,s_3$ and start at the origin. Pivot with the most-negative rule until row $0$ has no negative entry.<br>'
     +'<b>Solution — (a).</b> Iteration 1. ' + iter(C3, T02[0])
     +'The corner is $(3,0)$ with $z=24$.<br>'
     +'<b>Solution — (b).</b> Iteration 2. ' + iter(C3, T02[1], '$-7$ is the only negative entry of row $0$')
     +'The corner is $(3,1)$ with $z=31$. Iteration 3. ' + iter(C3, T02[2], '$-6$ is the only negative entry of row $0$')
     +'Row $0$ has no negative entry, so this tableau is optimal: $\\mathbf x^{*}=(2,3)$, $s_3=1$ and $z^{*}=37$.' + bare(C3, T02[3]) + '<br>'
     +'<b>Solution — (c).</b> $s_3$ enters. It is the slack of $x_1\\le3$. Raising it from $0$ pulls $x_1$ below $3$, so the move leaves the line $x_1=3$. It runs along $2x_1+x_2=7$ from $(3,1)$ to $(2,3)$.<br>'
     +'<b>Solution — (d).</b> The path is $(0,0)\\to(3,0)\\to(3,1)\\to(2,3)$ with $z=0$, $24$, $31$ and $37$. The fifth corner is $(0,5)$, with $z=35$.<br>'
     +'<b>Check.</b> At $(2,3)$: $2+3=5\\le5$, $4+3=7\\le7$, $2\\le3$. $z=8(2)+7(3)=37$, which is more than $35$ at $(0,5)$.',
  err:'Refusing to let a slack enter. Any nonbasic column with a negative entry in row $0$ may enter, a slack included.',
  figSol:()=>drFig({xr:[0,6.4], yr:[0,6.4], cons:[{a:[1,1], rel:'<=', b:5, label:'x_1+x_2\\le 5'}, {a:[2,1], rel:'<=', b:7, label:'2x_1+x_2\\le 7'}, {a:[1,0], rel:'<=', b:3, label:'x_1\\le 3'}],
    path:[[0,0],[3,0],[3,1],[2,3]], pts:[[0,0,'z=0'],[3,0,'z=24'],[3,1,'z=31'],[0,5]], opt:[[2,3,'(2,3),\\ z^{*}=37']]}) },

{ id:'D3-03', module:'M3', type:'run2', src:'CH3 s.3, s.20–28',
  checks:[RUN('run', [3,4], M03, C3, T03, {x:[2,3], z:18, corners:[[0,0],[4,0],[4,1],[2,3],[0,4]]}, {corners:false}),
    {label:'b2 = 9', model:MODEL([3,4], [L([1,1],5), L([1,2],9), L([1,0],4)]), ans:{x:[1,4], z:19}, text:{model:false}},
    {label:'b1 = 6', model:MODEL([3,4], [L([1,1],6), L([1,2],8), L([1,0],4)]), ans:{x:[4,2], z:20}, text:{model:false}}],
  stem:'A wireless link carries voice $x_1$ and video $x_2$. The model is $\\max z=3x_1+4x_2$ subject to $x_1+x_2\\le 5$ (channels), $x_1+2x_2\\le 8$ (power) and $x_1\\le 4$ (voice demand), with $x_1,x_2\\ge0$.',
  parts:['(10 points) Solve the program with the simplex method. Show every tableau, the ratio test and the row operations.',
         '(5 points) Read $\\mathbf x^{*}$, $z^{*}$ and the slacks from the final tableau.',
         '(6 points) Use row $0$ to predict $z^{*}$ for a power limit of $9$, and for a channel limit of $6$. Check both by solving again.',
         '(4 points) Why does one more unit of voice demand add nothing?'],
  sol:'<b>Given.</b> $\\max z=3x_1+4x_2$, $x_1+x_2\\le5$, $x_1+2x_2\\le8$, $x_1\\le4$, $x\\ge0$.<br>'
     +'<b>Find.</b> The simplex run, the optimal plan, and the value of one more unit of each limit.<br>'
     +'<b>Method.</b> Pivot from the origin with the most-negative rule. In the final tableau, read row $0$ under slack $s_i$. That entry is the gain in $z^{*}$ per unit of $b_i$, while the basis stays feasible.<br>'
     +'<b>Solution — (a).</b> Iteration 1. ' + iter(C3, T03[0])
     +'The corner is $(0,4)$ with $z=16$. Iteration 2. ' + iter(C3, T03[1], '$-1$ is the only negative entry of row $0$')
     +'Row $0$ has no negative entry, so the tableau is optimal.' + bare(C3, T03[2]) + '<br>'
     +'<b>Solution — (b).</b> $\\mathbf x^{*}=(2,3)$ and $z^{*}=18$. The slacks are $s_1=0$, $s_2=0$ and $s_3=2$.<br>'
     +'<b>Solution — (c).</b> Row $0$ has $2$ under $s_1$ and $1$ under $s_2$. Power $8\\to9$ predicts $z^{*}=18+1=19$. Solving $x_1+x_2=5$ with $x_1+2x_2=9$ gives $x_2=4$, $x_1=1$, and $z=3+16=19$. Channels $5\\to6$ predicts $z^{*}=18+2=20$. Solving $x_1+x_2=6$ with $x_1+2x_2=8$ gives $(4,2)$ and $z=12+8=20$.<br>'
     +'<b>Solution — (d).</b> Row $0$ has $0$ under $s_3$. Voice demand already has $2$ units unused, so one more unit changes nothing.<br>'
     +'<b>Check.</b> At $(2,3)$: $5\\le5$, $8\\le8$, $2\\le4$. The new plans are feasible too: $(1,4)$ gives $5\\le5$ and $9\\le9$, and $(4,2)$ gives $6\\le6$, $8\\le8$ and $4\\le4$.',
  err:'Reading the shadow price from the RHS column. It is the entry of row $0$ under the slack of that constraint.',
  figSol:()=>drFig({xr:[0,6.4], yr:[0,5.4], cons:[{a:[1,1], rel:'<=', b:5, label:'x_1+x_2\\le 5'}, {a:[1,2], rel:'<=', b:8, label:'x_1+2x_2\\le 8'}, {a:[1,0], rel:'<=', b:4, label:'x_1\\le 4'}],
    path:[[0,0],[0,4],[2,3]], pts:[[0,0,'z=0'],[0,4],[4,0],[4,1]], opt:[[2,3,'(2,3),\\ z^{*}=18']]}) },

/* ---- B. Simplex runs with three variables ------------------------------ */

{ id:'D3-04', module:'M3', type:'run3', src:'CH3 s.29–31',
  checks:[RUN('run', [3,6,2], M04, C33, T04, {x:[0,4,'1/2'], z:25}, {x:false})],
  stem:'Three services share a gateway: $x_1$, $x_2$ and $x_3$ in units of $1$ Mb/s. The model is $\\max z=3x_1+6x_2+2x_3$ subject to $3x_1+x_2+2x_3\\le 5$, $x_1+2x_2+x_3\\le 15$ and $2x_1+x_2\\le 4$, with $x_1,x_2,x_3\\ge0$.',
  parts:['(5 points) Write the first tableau and name the entering and leaving variables of the first pivot.',
         '(10 points) Finish the simplex run. Show every tableau, the ratio test and the row operations.',
         '(5 points) Read the optimal plan, $z^{*}$ and the slacks.',
         '(5 points) Row $0$ has $10$ under $x_1$. Predict $z$ when $x_1$ is forced to $1/4$ and the basis is kept, then check it.'],
  sol:'<b>Given.</b> $\\max z=3x_1+6x_2+2x_3$ subject to $3x_1+x_2+2x_3\\le5$, $x_1+2x_2+x_3\\le15$, $2x_1+x_2\\le4$, $x\\ge0$.<br>'
     +'<b>Find.</b> The simplex run, the optimal plan and the cost of forcing $x_1$ into the plan.<br>'
     +'<b>Method.</b> Three variables cannot be drawn, so the tableau does the work. Add $s_1,s_2,s_3$ and start at the origin.<br>'
     +'<b>Solution — (a).</b> Iteration 1. ' + iter(C33, T04[0])
     +'<b>Solution — (b).</b> After the first pivot $z=24$. Iteration 2. ' + iter(C33, T04[1], '$-2$ is the only negative entry of row $0$')
     +'Row $0$ has no negative entry, so the tableau is optimal.' + bare(C33, T04[2]) + '<br>'
     +'<b>Solution — (c).</b> $\\mathbf x^{*}=(0,4,1/2)$ and $z^{*}=25$. The slacks are $s_1=0$, $s_2=13/2$ and $s_3=0$.<br>'
     +'<b>Solution — (d).</b> Each unit of $x_1$ lowers $z$ by $10$, so $x_1=1/4$ gives $z=25-10/4=22.5$. The rows give $x_3=1/2-(1/2)(1/4)=3/8$ and $x_2=4-2(1/4)=7/2$. Then $z=3(1/4)+6(7/2)+2(3/8)=0.75+21+0.75=22.5$.<br>'
     +'<b>Check.</b> At $(0,4,1/2)$: $0+4+1=5\\le5$, $0+8+1/2=8.5\\le15$, $0+4=4\\le4$. $z=24+1=25$.',
  err:'Choosing $x_1$ for its coefficient $3$ in the objective. The entering rule reads row $0$ of the current tableau, where $x_1$ has $9$ after the first pivot.',
  figSol:finFig(C33, T04[2]) },

{ id:'D3-05', module:'M3', type:'run3', src:'CH3 s.29–31',
  checks:[RUN('run', [4,3,5], M05, C33, T05, {x:[1,4,4], z:36})],
  stem:'A sensor network schedules three report types $x_1$, $x_2$ and $x_3$ per minute. The model is $\\max z=4x_1+3x_2+5x_3$ subject to $x_1+x_3\\le 5$, $x_1+2x_2+2x_3\\le 17$ and $2x_1+x_3\\le 6$, with $x_1,x_2,x_3\\ge0$.',
  parts:['(4 points) Write the first tableau.',
         '(12 points) Solve with the simplex method. Show every tableau, the ratio test and the row operations.',
         '(5 points) Read the optimal plan and $z^{*}$, and check them in every constraint.',
         '(4 points) After the first pivot, row $0$ has $+1$ under $x_1$. Explain why $x_1$ still enters at the last pivot.'],
  sol:'<b>Given.</b> $\\max z=4x_1+3x_2+5x_3$ subject to $x_1+x_3\\le5$, $x_1+2x_2+2x_3\\le17$, $2x_1+x_3\\le6$, $x\\ge0$.<br>'
     +'<b>Find.</b> The simplex run, the optimal plan and the role of $x_1$.<br>'
     +'<b>Method.</b> Add $s_1,s_2,s_3$ and pivot from the origin with the most-negative rule.<br>'
     +'<b>Solution — (a).</b> Row $0$ is $z-4x_1-3x_2-5x_3=0$.' + bare(C33, T05[0]) + '<br>'
     +'<b>Solution — (b).</b> Iteration 1. ' + iter(C33, T05[0])
     +'Now $z=25$. Iteration 2. ' + iter(C33, T05[1], '$-3$ is the only negative entry of row $0$')
     +'Now $z=71/2$. Iteration 3. ' + iter(C33, T05[2], '$-1/2$ is the only negative entry of row $0$')
     +'Row $0$ has no negative entry, so the tableau is optimal.' + bare(C33, T05[3]) + '<br>'
     +'<b>Solution — (c).</b> $\\mathbf x^{*}=(1,4,4)$ and $z^{*}=36$. All three slacks are $0$.<br>'
     +'<b>Solution — (d).</b> Row $0$ changes at every pivot. At pivot 2 the new row $2$ has $-1/2$ under $x_1$, and the row operation is $R_0\\leftarrow R_0+3R_2$. So the entry becomes $1+3(-1/2)=-1/2$. The entry is a reduced cost of the current basis, not a fixed number.<br>'
     +'<b>Check.</b> $1+4=5\\le5$, $1+8+8=17\\le17$, $2+4=6\\le6$. $z=4+12+20=36$.',
  err:'Dropping a variable for good because its entry in row $0$ was positive once. Every pivot changes row $0$.',
  figSol:finFig(C33, T05[3]) },

/* ---- C. Reading a tableau ------------------------------------------------ */

{ id:'D3-06', module:'M3', type:'read', src:'CH3 s.21–28',
  checks:[RUN('run', [5,8,3], M06, C33, T06, {x:[6,0,0], z:30})],
  stem:'For $\\max z=5x_1+8x_2+3x_3$ subject to $x_1+2x_2+x_3\\le 6$, $x_1+3x_2+x_3\\le 16$ and $2x_2\\le 4$, with $x\\ge0$, one pivot gives the tableau below.' + bare(C33, T06[1]),
  parts:['(5 points) Read the basic feasible solution and $z$. Which variable entered and which left at the first pivot?',
         '(8 points) Carry out the next pivot. Show the ratio test and the row operations.',
         '(8 points) Finish the run.',
         '(4 points) The variable $x_2$ entered first. Explain why it is $0$ at the optimum.'],
  sol:'<b>Given.</b> The tableau after one pivot of $\\max z=5x_1+8x_2+3x_3$ with $x_1+2x_2+x_3\\le6$, $x_1+3x_2+x_3\\le16$, $2x_2\\le4$.<br>'
     +'<b>Find.</b> The current solution, the remaining pivots and the role of $x_2$.<br>'
     +'<b>Method.</b> Read basic variables from the RHS column. Continue with the most-negative rule.<br>'
     +'<b>Solution — (a).</b> The basis is $\\{s_1,s_2,x_2\\}$: $s_1=2$, $s_2=10$, $x_2=2$, and $x_1=x_3=s_3=0$. So $\\mathbf x=(0,2,0)$ and $z=16$. $x_2$ entered and $s_3$ left: the first ratios were $6/2=3$, $16/3$ and $4/2=2$.<br>'
     +'<b>Solution — (b).</b> Iteration 2. ' + iter(C33, T06[1])
     +'Now $\\mathbf x=(2,2,0)$ and $z=26$.<br>'
     +'<b>Solution — (c).</b> Iteration 3. ' + iter(C33, T06[2], '$-1$ is the only negative entry of row $0$')
     +'Row $0$ has no negative entry, so the tableau is optimal: $\\mathbf x^{*}=(6,0,0)$, $s_2=10$, $s_3=4$ and $z^{*}=30$.' + bare(C33, T06[3]) + '<br>'
     +'<b>Solution — (d).</b> The last pivot entered $s_3$, the slack of $2x_2\\le4$. Its ratio test chose the $x_2$ row, so $x_2$ left. Each unit of $x_2$ uses $2$ units of the first resource, which $x_1$ uses better.<br>'
     +'<b>Check.</b> $6+0+0=6\\le6$, $6\\le16$, $0\\le4$. $z=5(6)=30$. Row $0$ has $2$ under $x_2$, so putting $x_2$ back lowers $z$.',
  err:'Believing that a variable which has entered stays in the basis. Any basic variable can leave at a later pivot.',
  figSol:finFig(C33, T06[3]) },

{ id:'D3-07', module:'M3', type:'read', src:'CH3 s.3, s.27',
  checks:[RUN('final', [5,4,6], M07, C33, T07, {x:[2,7,0], z:38}),
    {label:'b1 = 8', model:MODEL([5,4,6], [L([0,1,2],8), L([1,0,1],2), L([0,2,3],24)]), ans:{x:[2,8,0], z:42}, text:{model:false}},
    {label:'b2 = 3', model:MODEL([5,4,6], [L([0,1,2],7), L([1,0,1],3), L([0,2,3],24)]), ans:{x:[3,7,0], z:43}, text:{model:false}}],
  stem:'A relay plans three services. The model is $\\max z=5x_1+4x_2+6x_3$ subject to $x_2+2x_3\\le 7$ (airtime), $x_1+x_3\\le 2$ (buffer) and $2x_2+3x_3\\le 24$ (power), with $x\\ge0$. The final simplex tableau is below.' + bare(C33, T07[0]),
  parts:['(6 points) Read the optimal plan, $z^{*}$ and every slack. Why is the tableau optimal?',
         '(5 points) Which constraints are binding? Name the basic and the nonbasic variables.',
         '(8 points) Predict $z^{*}$ when the airtime limit grows from $7$ to $8$, and when the buffer grows from $2$ to $3$. Check both by solving again.',
         '(6 points) Row $0$ has $7$ under $x_3$. Predict $z$ when $x_3$ is forced to $1$ and the basis is kept, then check it.'],
  sol:'<b>Given.</b> The final tableau of $\\max z=5x_1+4x_2+6x_3$ with $x_2+2x_3\\le7$, $x_1+x_3\\le2$, $2x_2+3x_3\\le24$.<br>'
     +'<b>Find.</b> The plan, the binding constraints, two shadow prices and the reduced cost of $x_3$.<br>'
     +'<b>Method.</b> A basic variable equals its RHS. Row $0$ gives $z^{*}$, the shadow prices under the slacks and the reduced costs under the decision variables.<br>'
     +'<b>Solution — (a).</b> The basis is $\\{x_2,x_1,s_3\\}$: $x_2=7$, $x_1=2$, $s_3=10$. Nonbasic $x_3=s_1=s_2=0$. So $\\mathbf x^{*}=(2,7,0)$ and $z^{*}=38$. Row $0$ reads $0,0,7,4,5,0$, with no negative entry, so the tableau is optimal.<br>'
     +'<b>Solution — (b).</b> $s_1=s_2=0$, so airtime and buffer are binding. Power has $s_3=10$ unused. Basic: $x_1,x_2,s_3$. Nonbasic: $x_3,s_1,s_2$.<br>'
     +'<b>Solution — (c).</b> Airtime: row $0$ has $4$ under $s_1$, so $z^{*}=38+4=42$. Solving again gives $\\mathbf x=(2,8,0)$ and $z=10+32=42$, with power $16\\le24$. Buffer: $5$ under $s_2$ gives $z^{*}=38+5=43$. Solving again gives $\\mathbf x=(3,7,0)$ and $z=15+28=43$.<br>'
     +'<b>Solution — (d).</b> Each unit of $x_3$ costs $7$, so $z=38-7=31$. The rows give $x_2=7-2(1)=5$ and $x_1=2-1=1$. Then $z=5(1)+4(5)+6(1)=31$.<br>'
     +'<b>Check.</b> At $(2,7,0)$: $7+0=7\\le7$, $2+0=2\\le2$, $14+0=14\\le24$, so $s_3=24-14=10$. $z=10+28=38$.',
  err:'Reading the $10$ in the RHS column as a shadow price. It is the value of the basic slack $s_3$: unused power.',
  figSol:finFig(C33, T07[0]) },

{ id:'D3-08', module:'M3', type:'run2', src:'CH3 s.12–15, s.20–28',
  checks:[RUN('run', [3,5], M08, C2, T08, {x:[3,1], z:14, corners:[[0,0],[4,0],[3,1],[0,2]]})],
  stem:'A small link carries two classes. The model is $\\max z=3x_1+5x_2$ subject to $x_1+x_2\\le 4$ and $x_1+3x_2\\le 6$, with $x_1,x_2\\ge0$.',
  parts:['(4 points) Add slacks. How many variables must be set to $0$ to fix a basic solution?',
         '(8 points) List every basic solution and say whether it is feasible.',
         '(9 points) Solve with the simplex method. Show every tableau, the ratio test and the row operations.',
         '(4 points) Match each tableau of (c) to a basic solution of (b), and draw the path.'],
  sol:'<b>Given.</b> $\\max z=3x_1+5x_2$, $x_1+x_2\\le4$, $x_1+3x_2\\le6$, $x\\ge0$.<br>'
     +'<b>Find.</b> The degrees of freedom, all basic solutions, the simplex run and the path.<br>'
     +'<b>Method.</b> Two equations in four variables leave $\\mathrm{df}=4-2=2$. Setting each pair to $0$ gives one basic solution.<br>'
     +'<b>Solution — (a).</b> $x_1+x_2+s_1=4$ and $x_1+3x_2+s_2=6$. Two variables are set to $0$.<br>'
     +'<b>Solution — (b).</b> The six pairs give: $x_1,x_2$ nonbasic: $(0,0)$, $s=(4,6)$, feasible. $x_1,s_1$: $x_2=4$, $s_2=-6$, infeasible. $x_1,s_2$: $(0,2)$, $s_1=2$, feasible. $x_2,s_1$: $(4,0)$, $s_2=2$, feasible. $x_2,s_2$: $x_1=6$, $s_1=-2$, infeasible. $s_1,s_2$: $(3,1)$, feasible. Four of six are feasible.<br>'
     +'<b>Solution — (c).</b> Iteration 1. ' + iter(C2, T08[0])
     +'Iteration 2. ' + iter(C2, T08[1], '$-4/3$ is the only negative entry of row $0$')
     +'Row $0$ has no negative entry, so the tableau is optimal: $\\mathbf x^{*}=(3,1)$, $z^{*}=14$.' + bare(C2, T08[2]) + '<br>'
     +'<b>Solution — (d).</b> The three tableaux are the basic solutions with nonbasic $\\{x_1,x_2\\}$, $\\{x_1,s_2\\}$ and $\\{s_1,s_2\\}$. The path is $(0,0)\\to(0,2)\\to(3,1)$, with $z=0$, $10$ and $14$.<br>'
     +'<b>Check.</b> At $(3,1)$: $3+1=4\\le4$, $3+3=6\\le6$. The other feasible corner $(4,0)$ gives $z=12<14$.',
  err:'Calling every basic solution a corner of the region. Two of the six have a negative variable and lie outside it.',
  figSol:()=>drFig({xr:[0,6.4], yr:[0,4.4], cons:[{a:[1,1], rel:'<=', b:4, label:'x_1+x_2\\le 4'}, {a:[1,3], rel:'<=', b:6, label:'x_1+3x_2\\le 6'}],
    path:[[0,0],[0,2],[3,1]], pts:[[0,0,'z=0'],[0,2,'z=10'],[4,0]], opt:[[3,1,'(3,1),\\ z^{*}=14']]}) },

/* ---- D. Special cases --------------------------------------------------- */

{ id:'D3-09', module:'M3', type:'cases', src:'CH3 s.34',
  checks:[RUN('run', [3,2], M09, C3, T09, {x:[1,2], z:7, corners:[[0,0],[2,0],[1,2],[0,3]]}),
    RUN('other tie', [3,2], M09, C3, T09b, {x:[1,2], z:7}, {model:false})],
  stem:'A scheduler shares a channel between two users. The model is $\\max z=3x_1+2x_2$ subject to $x_1\\le 2$, $2x_1+x_2\\le 4$ and $x_1+x_2\\le 3$, with $x_1,x_2\\ge0$.',
  parts:['(6 points) Carry out the first pivot. Show that the ratio test has a tie, and break it in favour of the smaller index.',
         '(9 points) Finish the run. Point out the pivot that does not move the corner.',
         '(5 points) Explain the tie on the figure.',
         '(5 points) Redo the run breaking the first tie the other way. Compare the number of pivots.'],
  sol:'<b>Given.</b> $\\max z=3x_1+2x_2$, $x_1\\le2$, $2x_1+x_2\\le4$, $x_1+x_2\\le3$, $x\\ge0$.<br>'
     +'<b>Find.</b> The run with its degenerate pivot, its picture, and the run with the other tie-break.<br>'
     +'<b>Method.</b> Pivot with the most-negative rule. On a ratio tie, the row whose basic variable has the smaller index leaves.<br>'
     +'<b>Solution — (a).</b> Iteration 1. ' + iter(C3, T09[0], '$-3$ is the most negative entry of row $0$')
     +'The ratios of $s_1$ and $s_2$ tie at $2$. $s_1$ has the smaller index, so it leaves. $s_2$ stays basic with the value $0$: the solution is degenerate.<br>'
     +'<b>Solution — (b).</b> Iteration 2. ' + iter(C3, T09[1], '$-2$ is the only negative entry of row $0$')
     +'The ratio was $0$, so $z$ stays $6$ and the corner stays $(2,0)$. Only the basis changed. Iteration 3. ' + iter(C3, T09[2], '$-1$ is the only negative entry of row $0$')
     +'Row $0$ has no negative entry: $\\mathbf x^{*}=(1,2)$ and $z^{*}=7$.' + bare(C3, T09[3]) + '<br>'
     +'<b>Solution — (c).</b> Three lines pass through $(2,0)$: $x_2=0$, $x_1=2$ and $2x_1+x_2=4$. Two lines fix a corner, so one of the three slacks is basic at $0$.<br>'
     +'<b>Solution — (d).</b> With $s_2$ leaving first: ' + iter(C3, T09b[0], '$-3$ is the most negative entry of row $0$')
     +'Then ' + iter(C3, T09b[1], '$-1/2$ is the only negative entry of row $0$')
     +'This path needs two pivots, not three, and has no degenerate pivot. Both end at $(1,2)$ with $z^{*}=7$.<br>'
     +'<b>Check.</b> At $(1,2)$: $1\\le2$, $2+2=4\\le4$, $1+2=3\\le3$. $z=3+4=7$. The other corners $(0,0)$, $(2,0)$ and $(0,3)$ give $z=0$, $6$ and $6$.',
  err:'Taking the zero ratio of a degenerate row as “no limit”. A positive entry with RHS $0$ gives the ratio $0$, and it wins.',
  figSol:()=>drFig({xr:[0,4.4], yr:[0,4.4], cons:[{a:[1,0], rel:'<=', b:2, label:'x_1\\le 2'}, {a:[2,1], rel:'<=', b:4, label:'2x_1+x_2\\le 4'}, {a:[1,1], rel:'<=', b:3, label:'x_1+x_2\\le 3'}],
    path:[[0,0],[2,0],[1,2]], pts:[[0,0,'z=0'],[2,0],[0,3]], opt:[[1,2,'(1,2),\\ z^{*}=7']]}) },

{ id:'D3-10', module:'M3', type:'cases', src:'CH3 s.35',
  checks:[RUN('run', [1,3], M10, C3, T10, {status:'unbounded'}),
    {label:'repaired', model:MODEL([1,3], M10.concat([L([1,1],10)])), ans:{x:[4,6], z:22}, text:{model:false}}],
  stem:'A traffic model reads $\\max z=x_1+3x_2$ subject to $-x_1+x_2\\le 2$, $x_1-2x_2\\le 4$ and $-2x_1+x_2\\le 1$, with $x_1,x_2\\ge0$.',
  parts:['(10 points) Run the simplex method until it stops. Show every tableau, the ratio test and the row operations.',
         '(5 points) Explain from the last tableau why the program is unbounded.',
         '(6 points) Write the ray of feasible points the tableau gives, and $z$ along it. Check that the ray is feasible.',
         '(4 points) A total limit $x_1+x_2\\le 10$ is added. Find the new optimum.'],
  sol:'<b>Given.</b> $\\max z=x_1+3x_2$, $-x_1+x_2\\le2$, $x_1-2x_2\\le4$, $-2x_1+x_2\\le1$, $x\\ge0$.<br>'
     +'<b>Find.</b> The run, the reason it stops, the ray, and the optimum with the extra limit.<br>'
     +'<b>Method.</b> Pivot with the most-negative rule. If the entering column has no positive entry, the ratio test finds no row and the program is unbounded.<br>'
     +'<b>Solution — (a).</b> Iteration 1. ' + iter(C3, T10[0])
     +'The corner is $(0,1)$ with $z=3$. Iteration 2. ' + iter(C3, T10[1], '$-7$ is the only negative entry of row $0$')
     +'The corner is $(1,3)$ with $z=10$. Iteration 3: $s_3$ enters with $-4$.' + tbl(C3, T10[2]) + '<br>'
     +'<b>Solution — (b).</b> The $s_3$ column is $(-1,-1,-1)$. No entry is positive, so no basic variable reaches $0$ as $s_3$ grows. $z$ grows by $4$ per unit for ever.<br>'
     +'<b>Solution — (c).</b> Keep $s_1=0$ and let $s_3=t\\ge0$. The three rows and row $0$ give the values below.'
     +'$$\\begin{aligned}x_1&=1+t\\\\s_2&=9+t\\\\x_2&=3+t\\\\z&=10+4t\\end{aligned}$$'
     +'So the ray is $(1+t,\\,3+t)$. Substitute it into each constraint.'
     +'$$\\begin{aligned}-(1+t)+(3+t)&=2\\le2\\\\(1+t)-2(3+t)&=-5-t\\le4\\\\-2(1+t)+(3+t)&=1-t\\le1\\end{aligned}$$'
     +'All three hold for every $t\\ge0$.<br>'
     +'<b>Solution — (d).</b> The ray meets $x_1+x_2=10$ where $4+2t=10$, so $t=3$ and the point is $(4,6)$. There $z=4+18=22$, and solving the new model gives the optimum $\\mathbf x^{*}=(4,6)$, $z^{*}=22$.<br>'
     +'<b>Check.</b> At $(4,6)$: $-4+6=2\\le2$, $4-12=-8\\le4$, $-8+6=-2\\le1$, $4+6=10\\le10$.',
  err:'Reporting “infeasible” when the ratio test fails. The region is not empty: it runs on without end in the direction that improves $z$.',
  figSol:()=>drFig({xr:[0,6], yr:[0,7], cons:[{a:[-1,1], rel:'<=', b:2, label:'-x_1+x_2\\le 2'}, {a:[1,-2], rel:'<=', b:4, label:'x_1-2x_2\\le 4'}, {a:[-2,1], rel:'<=', b:1, label:'-2x_1+x_2\\le 1'}],
    path:[[0,0],[0,1],[1,3]], pts:[[0,0],[0,1],[1,3,'z=10']], ray:{p:[1,3], d:[1,1], label:'z\\to\\infty'}}) },

{ id:'D3-11', module:'M3', type:'cases', src:'CH3 s.36',
  checks:[RUN('run', [2,4], M11, C3, T11, {xs:[[2,3],[4,2]], z:16, corners:[[0,0],[4,0],[4,2],[2,3],[0,3]]})],
  stem:'An access point serves data $x_1$ and video $x_2$. The model is $\\max z=2x_1+4x_2$ subject to $x_1+2x_2\\le 8$, $x_1\\le 4$ and $x_2\\le 3$, with $x_1,x_2\\ge0$.',
  parts:['(9 points) Solve with the simplex method. Show every tableau, the ratio test and the row operations.',
         '(5 points) Show from the final tableau that the optimum is not unique.',
         '(7 points) Pivot once more to find a second optimal corner.',
         '(4 points) Describe every optimal plan and draw it.'],
  sol:'<b>Given.</b> $\\max z=2x_1+4x_2$, $x_1+2x_2\\le8$, $x_1\\le4$, $x_2\\le3$, $x\\ge0$.<br>'
     +'<b>Find.</b> One optimal tableau, a second optimal corner and the set of all optimal plans.<br>'
     +'<b>Method.</b> Pivot with the most-negative rule. In an optimal tableau, a $0$ in row $0$ under a nonbasic column means that column can enter without changing $z$.<br>'
     +'<b>Solution — (a).</b> Iteration 1. ' + iter(C3, T11[0])
     +'The corner is $(0,3)$ with $z=12$. Iteration 2. ' + iter(C3, T11[1], '$-2$ is the only negative entry of row $0$')
     +'Row $0$ has no negative entry: $\\mathbf x=(2,3)$, $z^{*}=16$.<br>'
     +'<b>Solution — (b).</b> Row $0$ reads $0,0,2,0,0$. The nonbasic $s_3$ has a $0$, so entering it keeps $z=16$.<br>'
     +'<b>Solution — (c).</b> Iteration 3. ' + iter(C3, T11[2], '$s_3$ has $0$ in row $0$, so the move keeps $z$')
     +'The new corner is $(4,2)$ with $z=8+8=16$.' + bare(C3, T11[3]) + '<br>'
     +'<b>Solution — (d).</b> Every point of the edge from $(2,3)$ to $(4,2)$ is optimal: $(2+2\\lambda,\\,3-\\lambda)$ for $0\\le\\lambda\\le1$, with $z=16$. The objective $2x_1+4x_2$ is twice $x_1+2x_2$, so it is parallel to that edge.<br>'
     +'<b>Check.</b> $(2,3)$: $8\\le8$, $2\\le4$, $3\\le3$. $(4,2)$: $8\\le8$, $4\\le4$, $2\\le3$. Both give $z=16$. The other corners $(0,0)$, $(4,0)$ and $(0,3)$ give $0$, $8$ and $12$.',
  err:'Stopping at the first optimal tableau and reporting a unique optimum. Look for a $0$ under a nonbasic column first.',
  figSol:()=>drFig({xr:[0,5.4], yr:[0,4.4], cons:[{a:[1,2], rel:'<=', b:8, label:'x_1+2x_2\\le 8'}, {a:[1,0], rel:'<=', b:4, label:'x_1\\le 4'}, {a:[0,1], rel:'<=', b:3, label:'x_2\\le 3'}],
    path:[[0,0],[0,3],[2,3]], pts:[[0,0,'z=0'],[0,3,'z=12']], opt:[[2,3,'(2,3)'],[4,2,'(4,2)']]}) },

{ id:'D3-12', module:'M3', type:'cases', src:'CH3 s.33',
  checks:[RUN('x1 first', [3,3], M12, C3, T12a, {x:[3,2], z:15, corners:[[0,0],[4,0],[3,2],[1,3],[0,3]]}),
    RUN('x2 first', [3,3], M12, C3, T12b, {x:[3,2], z:15}, {model:false})],
  stem:'A router shares two queues. The model is $\\max z=3x_1+3x_2$ subject to $2x_1+x_2\\le 8$, $x_1+2x_2\\le 7$ and $x_2\\le 3$, with $x_1,x_2\\ge0$.',
  parts:['(4 points) Write the first tableau and show the tie for the entering variable.',
         '(8 points) Solve with $x_1$ entering first. Show every tableau, the ratio test and the row operations.',
         '(9 points) Solve again with $x_2$ entering first.',
         '(4 points) Compare the two runs and draw both paths.'],
  sol:'<b>Given.</b> $\\max z=3x_1+3x_2$, $2x_1+x_2\\le8$, $x_1+2x_2\\le7$, $x_2\\le3$, $x\\ge0$.<br>'
     +'<b>Find.</b> Both runs and their comparison.<br>'
     +'<b>Method.</b> On a tie for entering, either column may enter. Each run then follows the most-negative rule.<br>'
     +'<b>Solution — (a).</b> Row $0$ is $z-3x_1-3x_2=0$: $x_1$ and $x_2$ tie at $-3$.' + bare(C3, T12a[0]) + '<br>'
     +'<b>Solution — (b).</b> Iteration 1. ' + iter(C3, T12a[0], '$x_1$ and $x_2$ tie at $-3$; take the smaller index')
     +'Iteration 2. ' + iter(C3, T12a[1], '$-3/2$ is the only negative entry of row $0$')
     +'Optimal: $\\mathbf x^{*}=(3,2)$, $z^{*}=15$.' + bare(C3, T12a[2]) + '<br>'
     +'<b>Solution — (c).</b> Iteration 1. ' + iter(C3, T12b[0], 'it ties at $-3$ and is chosen this time')
     +'Iteration 2. ' + iter(C3, T12b[1], '$-3$ is the only negative entry of row $0$')
     +'Iteration 3. ' + iter(C3, T12b[2], '$-3$ is the only negative entry of row $0$')
     +'Optimal again: $\\mathbf x^{*}=(3,2)$, $z^{*}=15$.' + bare(C3, T12b[3]) + '<br>'
     +'<b>Solution — (d).</b> The $x_1$ run visits $(0,0)\\to(4,0)\\to(3,2)$ in two pivots. The $x_2$ run visits $(0,0)\\to(0,3)\\to(1,3)\\to(3,2)$ in three. Both give $z^{*}=15$.<br>'
     +'<b>Check.</b> At $(3,2)$: $6+2=8\\le8$, $3+4=7\\le7$, $2\\le3$. $z=9+6=15$. The corners give $z=0$, $12$, $15$, $12$ and $9$.',
  err:'Expecting the two choices to give different optima. A tie only changes the path and the number of pivots.',
  figSol:()=>drFig({xr:[0,5.4], yr:[0,4.4], cons:[{a:[2,1], rel:'<=', b:8, label:'2x_1+x_2\\le 8'}, {a:[1,2], rel:'<=', b:7, label:'x_1+2x_2\\le 7'}, {a:[0,1], rel:'<=', b:3, label:'x_2\\le 3'}],
    path:[[0,0],[4,0],[3,2]], path2:[[0,0],[0,3],[1,3],[3,2]], pts:[[0,0,'z=0'],[4,0],[0,3,'z=9'],[1,3,'z=12']], opt:[[3,2,'(3,2),\\ z^{*}=15']]}) }

]);

/* ======================================================================
   The scene that carries them.
   ====================================================================== */
window.DRILL_M3 = [

{ id:'m3-drill', module:'M3', nav:'Module 3 · practice questions',
  title:'Module 3 — practice questions',
  objective:'Twelve open-ended questions with worked solutions on the simplex tableau.',
  keywords:'practice questions module 3 simplex tableau pivot ratio test degenerate unbounded multiple optima',
  steps:0, blocks:[
  {t:'eyebrow', text:'Module 3 · Practice D3-01 … D3-12'},
  {t:'title', text:'Practice questions'},
  {t:'small', html:'Work each question before opening its solution. Write every tableau, take ratios only over positive entries, and check the answer in every constraint.'},
  {t:'rule', short:true},
  {t:'drill', module:'M3'}
]}

];
})();
