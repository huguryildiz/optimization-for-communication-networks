/* ==========================================================================
   Module 4 — Solving General Linear Programs.

   The running model keeps the access link of Module 2 (video x1, data x2,
   revenue 15 and 10 per unit, demand limits 2 and 3) but the link must be
   used to exactly its capacity 4:
   max z = 15x1 + 10x2 with x1 <= 2, x2 <= 3, x1 + x2 = 4. The origin is not
   feasible, so Phase I starts from an artificial basis and walks
   (0,0) -> (0,3) -> (1,3), where W = 0; Phase II then moves to the optimum
   (2,2), z* = 50. The first pivot of Phase I is a tie in row -W (-1 under
   x1 and x2); this run takes x2. The Big-M method on the same model breaks
   that tie by the constant parts (-15 before -10), so it takes x1 and walks
   (0,0) -> (2,0) -> (2,2) with M kept as a symbol. Two more models carry
   the section: the minimization of Module 2 (min 3x1 + 2x2, x1 + x2 >= 4,
   x1 + 3x2 >= 6, optimum (0,4), z* = 8) and an infeasible variant
   (x1 + x2 >= 6, Phase I ends with W = 1).

   Conventions: every objective row is a maximization row. A minimization is
   solved as max(-z), its row is labelled -z, and z* is minus its RHS. Phase I
   maximizes -W, W the sum of the artificial variables; its row -W sits above
   the row z and drives the pivots. Big-M writes each entry of row 0 as
   aM + b and compares two entries by a first, then b. The most negative
   entry enters. On a tie any tied column may enter: the running model's
   Phase I takes x2, every other run takes the smallest index. Ratio ties go
   to the smallest basic index.

   Every teaching scene is a slide: one figure, two to four cards, a Given
   card with a prediction. A tableau is a real table (PLOT.TABP.html).
   `checks` carry each model, its stated answer and, for a tableau scene,
   the stated tableaux (kind:'phase'); verify/verify_m4.py rebuilds each
   tableau from its basis with exact fractions (verify/phasecheck.py).
   ========================================================================== */
(function(){
const P = PLOT;

/* ---- the models of this module ---------------------------------------- */
const SIGN = [{a:[-1,0], rel:'<=', b:0}, {a:[0,-1], rel:'<=', b:0}];
const RUNR = [{a:[1,0], rel:'<=', b:2}, {a:[0,1], rel:'<=', b:3}, {a:[1,1], rel:'=', b:4}];
const MINR = [{a:[1,1], rel:'>=', b:4}, {a:[1,3], rel:'>=', b:6}];
const INFR = [{a:[1,0], rel:'<=', b:2}, {a:[0,1], rel:'<=', b:3}, {a:[1,1], rel:'>=', b:6}];
const CONVR = [{a:[1,0], rel:'<=', b:2}, {a:[0,1], rel:'=', b:3}, {a:[1,1], rel:'>=', b:4}];
const MODEL = (sense, c, cons) => ({sense, c, cons:cons.map(({a, rel, b}) => ({a, rel, b}))});
const CRUN = ['x_1','x_2','s_1','s_2','a_1'], CMIN = ['x_1','x_2','s_1','s_2','a_1','a_2'],
      CINF = ['x_1','x_2','s_1','s_2','s_3','a_1'];

/* ---- the tableaux the slides print ------------------------------------
   One entry per tableau. ph:1 is Phase I (row w is -W), ph:2 Phase II (the
   artificial columns dropped), ph:'M' Big-M (row 0 is m*M + z). `e` is the
   entering column and `l` the leaving basic variable of the next pivot. */
const TRUN = [
  {ph:1, B:['s_1','s_2','a_1'], w:'-1 -1 0 0 0 | -4', z:'-15 -10 0 0 0 | 0', R:['1 0 1 0 0 | 2','0 1 0 1 0 | 3','1 1 0 0 1 | 4'], e:'x_2', l:'s_2'},
  {ph:1, B:['s_1','x_2','a_1'], w:'-1 0 0 1 0 | -1', z:'-15 0 0 10 0 | 30', R:['1 0 1 0 0 | 2','0 1 0 1 0 | 3','1 0 0 -1 1 | 1'], e:'x_1', l:'a_1'},
  {ph:1, B:['s_1','x_2','x_1'], w:'0 0 0 0 1 | 0', z:'0 0 0 -5 15 | 45', R:['0 0 1 1 -1 | 1','0 1 0 1 0 | 3','1 0 0 -1 1 | 1']},
  {ph:2, B:['s_1','x_2','x_1'], z:'0 0 0 -5 | 45', R:['0 0 1 1 | 1','0 1 0 1 | 3','1 0 0 -1 | 1'], e:'s_2', l:'s_1'},
  {ph:2, B:['s_2','x_2','x_1'], z:'0 0 5 0 | 50', R:['0 0 1 1 | 1','0 1 -1 0 | 2','1 0 1 0 | 2']}];
/* the same model by Big-M: the constant parts break the tie, so x1 enters first */
const TRUNM = [
  {ph:'M', B:['s_1','s_2','a_1'], m:'-1 -1 0 0 0 | -4', z:'-15 -10 0 0 0 | 0', R:['1 0 1 0 0 | 2','0 1 0 1 0 | 3','1 1 0 0 1 | 4'], e:'x_1', l:'s_1'},
  {ph:'M', B:['x_1','s_2','a_1'], m:'0 -1 1 0 0 | -2', z:'0 -10 15 0 0 | 30', R:['1 0 1 0 0 | 2','0 1 0 1 0 | 3','0 1 -1 0 1 | 2'], e:'x_2', l:'a_1'},
  {ph:'M', B:['x_1','s_2','x_2'], m:'0 0 0 0 1 | 0', z:'0 0 5 0 10 | 50', R:['1 0 1 0 0 | 2','0 0 1 1 -1 | 1','0 1 -1 0 1 | 2']}];
/* the minimization of Module 2, solved as max(-z) */
const TMIN = [
  {ph:1, B:['a_1','a_2'], w:'-2 -4 1 1 0 0 | -10', z:'3 2 0 0 0 0 | 0', R:['1 1 -1 0 1 0 | 4','1 3 0 -1 0 1 | 6'], e:'x_2', l:'a_2'},
  {ph:1, B:['a_1','x_2'], w:'-2/3 0 1 -1/3 0 4/3 | -2', z:'7/3 0 0 2/3 0 -2/3 | -4', R:['2/3 0 -1 1/3 1 -1/3 | 2','1/3 1 0 -1/3 0 1/3 | 2'], e:'x_1', l:'a_1'},
  {ph:1, B:['x_1','x_2'], w:'0 0 0 0 1 1 | 0', z:'0 0 7/2 -1/2 -7/2 1/2 | -11', R:['1 0 -3/2 1/2 3/2 -1/2 | 3','0 1 1/2 -1/2 -1/2 1/2 | 1']},
  {ph:2, B:['x_1','x_2'], z:'0 0 7/2 -1/2 | -11', R:['1 0 -3/2 1/2 | 3','0 1 1/2 -1/2 | 1'], e:'s_2', l:'x_1'},
  {ph:2, B:['s_2','x_2'], z:'1 0 2 0 | -8', R:['2 0 -3 1 | 6','1 1 -1 0 | 4']}];
/* the infeasible variant: x1 + x2 >= 6 cannot be met */
const TINF = [
  {ph:1, B:['s_1','s_2','a_1'], w:'-1 -1 0 0 1 0 | -6', z:'-15 -10 0 0 0 0 | 0', R:['1 0 1 0 0 0 | 2','0 1 0 1 0 0 | 3','1 1 0 0 -1 1 | 6'], e:'x_1', l:'s_1'},
  {ph:1, B:['x_1','s_2','a_1'], w:'0 -1 1 0 1 0 | -4', z:'0 -10 15 0 0 0 | 30', R:['1 0 1 0 0 0 | 2','0 1 0 1 0 0 | 3','0 1 -1 0 -1 1 | 4'], e:'x_2', l:'s_2'},
  {ph:1, B:['x_1','x_2','a_1'], w:'0 0 1 1 1 0 | -1', z:'0 0 15 10 0 0 | 60', R:['1 0 1 0 0 0 | 2','0 1 0 1 0 0 | 3','0 0 -1 -1 -1 1 | 1']}];
const TINFM = [
  {ph:'M', B:['s_1','s_2','a_1'], m:'-1 -1 0 0 1 0 | -6', z:'-15 -10 0 0 0 0 | 0', R:['1 0 1 0 0 0 | 2','0 1 0 1 0 0 | 3','1 1 0 0 -1 1 | 6'], e:'x_1', l:'s_1'},
  {ph:'M', B:['x_1','s_2','a_1'], m:'0 -1 1 0 1 0 | -4', z:'0 -10 15 0 0 0 | 30', R:['1 0 1 0 0 0 | 2','0 1 0 1 0 0 | 3','0 1 -1 0 -1 1 | 4'], e:'x_2', l:'s_2'},
  {ph:'M', B:['x_1','x_2','a_1'], m:'0 0 1 1 1 0 | -1', z:'0 0 15 10 0 0 | 60', R:['1 0 1 0 0 0 | 2','0 1 0 1 0 0 | 3','0 0 -1 -1 -1 1 | 1']}];

/* A tableau block: the table typed by md() when the slide is drawn. Phase II
   tableaux drop the artificial columns. `drop` hides the entering marks. */
const tab = (t, cols, o = {}) => ({t:'raw', html:() => RENDER.md(P.TABP.html(Object.assign({cols:t.ph === 2 ? cols.filter(c => !/^a_/.test(c)) : cols,
  zl:o.zl || 'z'}, t, o.drop ? {e:null, l:null} : {}), {label:o.label || 'Simplex tableau', cls:o.cls}))});
/* the row operations of the pivot that follows tableau t, as TeX */
const ops = (t, cols, zl) => P.TABP.opsTeX(Object.assign({cols:t.ph === 2 ? cols.filter(c => !/^a_/.test(c)) : cols, zl:zl || 'z'}, t));
/* the machine-readable record of a run of tableaux */
const RUN = (label, model, cols, tabs, ans, text) => ({label, kind:'phase', model, ans, cols, tabs, text:Object.assign({model:false}, text || {})});
const MRUN = MODEL('max', [15,10], RUNR), MMIN = MODEL('min', [3,2], MINR), MINF = MODEL('max', [15,10], INFR);

/* ---- figures ------------------------------------------------------------ */
const SZ = o => Object.assign({w:560, h:440, pad:{l:52, r:30, t:24, b:44},
  xlabel:'x_1', ylabel:'x_2', xstep:1, ystep:1}, o);
const V = (p, label, kind, x) => Object.assign({p, label, kind}, x || {});
/* a path of points in the iterate role */
function path(a, pts){ for(let i = 1; i < pts.length; i++) a.edge(pts[i-1], pts[i], {color:P.COL.iterate, width:5, opacity:.8}); }
/* the running model: two limits and the capacity line; the feasible set is
   the segment of the capacity line from (1,3) to (2,2) */
const RUND = [
  {a:[1,0], rel:'<=', b:2, d:{label:'x_1\\le 2', at:[2,4.5], dx:8}},
  {a:[0,1], rel:'<=', b:3, d:{label:'x_2\\le 3', at:[4.7,3], dy:-9, anchor:'end'}},
  {a:[1,1], rel:'=', b:4, d:{label:'x_1+x_2=4', at:[3.4,0.6], dx:14}}];
function runFig(o){
  const a = P.Axes(SZ(Object.assign({xr:[0,4.8], yr:[0,4.8]}, o.axes || {})));
  (o.draw || RUND).forEach(c => a.constraint(c, c.d || {}));
  if(o.seg !== false) a.edge([1,3], [2,2], {color:P.COL.region, width:8, opacity:.55});
  if(o.path) path(a, o.path);
  if(o.raw) o.raw(a);
  (o.verts || []).forEach(v => a.vertex(v.p[0], v.p[1], v));
  return a.svg();
}
/* the two-phase run on the running model up to point k: Phase I labels W, then z */
const RPTS = [[0,0],[0,3],[1,3],[2,2]];
function figRun(k, mode){
  const lab = mode === 'z' ? ['z=0','z=30','z=45','z^{*}=50'] : ['W=4','W=1','W=0','z^{*}=50'];
  const pts = RPTS.slice(0, k+1), off = [{dx:14, dy:-14}, {dx:14, dy:-14}, {dx:-12, dy:-16, anchor:'end'}, {dx:12, dy:16}];
  return runFig({path:pts, verts:pts.map((p, i) => V(p, lab[i], i === k ? (k === 3 ? 'opt' : 'current') : (i < 2 ? 'hollow' : null), off[i]))});
}
/* the Big-M run up to point k: it takes x1 first, so (0,0) -> (2,0) -> (2,2) */
const BPTS = [[0,0],[2,0],[2,2]];
function figBigM(k){
  const lab = ['z=-4M','z=30-2M','z^{*}=50'], pts = BPTS.slice(0, k+1);
  const off = [{dx:14, dy:-14}, {dx:12, dy:-14}, {dx:12, dy:16}];
  return runFig({path:pts, verts:pts.map((p, i) => V(p, lab[i], i === k ? (k === 2 ? 'opt' : 'current') : 'hollow', off[i]))});
}
/* the minimization of Module 2: an unbounded region away from the origin */
const MIND = [
  {a:[1,1], rel:'>=', b:4, d:{label:'x_1+x_2\\ge 4', at:[0.4,3.6], dx:12}},
  {a:[1,3], rel:'>=', b:6, d:{label:'x_1+3x_2\\ge 6', at:[6,0], dy:-30, anchor:'end'}}];
function minFig(o){
  const a = P.Axes(SZ({xr:[0,6.6], yr:[0,5.4]}));
  a.region(MINR.concat(SIGN));
  MIND.forEach(c => a.constraint(c, c.d));
  if(o.path) path(a, o.path);
  if(o.raw) o.raw(a);
  (o.verts || []).forEach(v => a.vertex(v.p[0], v.p[1], v));
  return a.svg();
}
const MPTS = [[0,0],[0,2],[3,1],[0,4]];
function figMin(k){
  const lab = ['W=10','W=2','z=11','z^{*}=8'], pts = MPTS.slice(0, k+1);
  const off = [{dx:14, dy:-14}, {dx:14, dy:10}, {dx:12, dy:-14}, {dx:14, dy:-10}];
  return minFig({path:pts, verts:pts.map((p, i) => V(p, lab[i], i === k ? (k === 3 ? 'opt' : 'current') : (i < 2 ? 'hollow' : null), off[i]))});
}
/* the infeasible variant: no point meets all three limits */
const INFD = [
  {a:[1,0], rel:'<=', b:2, d:{label:'x_1\\le 2', at:[2,0.6], dx:-10, anchor:'end'}},
  {a:[0,1], rel:'<=', b:3, d:{label:'x_2\\le 3', at:[6.5,3], dy:-10, anchor:'end'}},
  {a:[1,1], rel:'>=', b:6, d:{label:'x_1+x_2\\ge 6', at:[5.6,0.4], dx:-6, anchor:'end'}}];
function figInf(k, mode){
  const a = P.Axes(SZ({xr:[0,6.6], yr:[0,6.6]}));
  INFD.forEach(c => a.constraint(c, c.d));
  const pts = [[0,0],[2,0],[2,3]].slice(0, k+1);
  path(a, pts);
  const lab = mode === 'M' ? ['z=-6M','z=30-4M','z=60-M'] : ['W=6','W=4','W=1'];
  const off = [{dx:14, dy:-14}, {dx:12, dy:-14}, {dx:12, dy:-14}];
  pts.forEach((p, i) => a.vertex(p[0], p[1], Object.assign({kind:i === k ? 'current' : 'hollow', label:lab[i]}, off[i])));
  return a.svg();
}

/* ---- the recall deck's sketches (dark-theme tokens, summary is navy) ---- */
const GL = {
  conv:'<svg viewBox="0 0 92 44"><path d="M10,22H40M52,22H82" stroke="#E6E2D9" stroke-width="1.6"/><path d="M40,16l8,6-8,6" fill="none" stroke="#E09A6A" stroke-width="1.8"/></svg>',
  seg:'<svg viewBox="0 0 92 44"><path d="M10,40H84M10,40V4" stroke="#A9B0B8" stroke-width="1.2"/><path d="M30,12L64,26" stroke="#82C27B" stroke-width="5" stroke-linecap="round"/><circle cx="10" cy="40" r="4" fill="none" stroke="#A9B0B8" stroke-width="1.6"/></svg>',
  art:'<svg viewBox="0 0 92 44"><rect x="10" y="10" width="72" height="24" fill="none" stroke="#8FB8DC" stroke-width="1.4"/><text x="46" y="27" fill="#E6E2D9" font-size="13" text-anchor="middle" font-family="serif" font-style="italic">+ a</text></svg>',
  ph1:'<svg viewBox="0 0 92 44"><path d="M10,40V12H34L64,26" stroke="#AC99DC" stroke-width="3" fill="none"/><circle cx="10" cy="40" r="4" fill="none" stroke="#A9B0B8" stroke-width="1.6"/><circle cx="34" cy="12" r="4" fill="#AC99DC"/></svg>',
  ph2:'<svg viewBox="0 0 92 44"><path d="M30,12L64,26" stroke="#82C27B" stroke-width="5" stroke-linecap="round"/><path d="M30,12L64,26" stroke="#AC99DC" stroke-width="2"/><path d="M64,19l2.2,4.6 5,.6-3.7,3.4 1,5-4.5-2.5-4.5,2.5 1-5-3.7-3.4 5-.6z" fill="#E5B255"/></svg>',
  inf:'<svg viewBox="0 0 92 44"><path d="M10,40H84M10,40V4M40,40V4M10,16H84M44,4L84,30" stroke="#8FB8DC" stroke-width="1.4"/><circle cx="40" cy="16" r="4" fill="none" stroke="#AC99DC" stroke-width="2"/></svg>',
  bigm:'<svg viewBox="0 0 92 44"><text x="46" y="28" fill="#E6E2D9" font-size="16" text-anchor="middle" font-family="serif" font-style="italic">aM + b</text></svg>',
  sens:'<svg viewBox="0 0 92 44"><path d="M10,36L80,8" stroke="#82C27B" stroke-width="5" stroke-linecap="round"/><path d="M30,4V40M58,4V40" stroke="#8FB8DC" stroke-width="1.4" stroke-dasharray="4 3"/></svg>',
  algo:'<svg viewBox="0 0 92 44"><polygon points="8,38 56,38 56,20 36,8 8,8" fill="rgba(130,194,123,.25)" stroke="#8FB8DC" stroke-width="1.2"/><path d="M8,38H56V20" stroke="#AC99DC" stroke-width="2.6" fill="none"/><path d="M14,32Q34,26 56,20" stroke="#E5B255" stroke-width="2" fill="none" stroke-dasharray="4 3"/></svg>'
};

const EB1 = 'Module 4 · Converting a general linear program', EB2 = 'Module 4 · Phase I',
      EB3 = 'Module 4 · Phase II and infeasibility', EB4 = 'Module 4 · The Big-M method',
      EB5 = 'Module 4 · Sensitivity and linear programming in practice';

const SC = [

/* ---------------------------------------------------------------- 4.0 ---- */
{ id:'m4-open', module:'M4', nav:'Module 4 opening', title:'Solving General Linear Programs',
  objective:'Name what the module covers.',
  keywords:'module 4 overview general linear program phase I phase II big-M',
  dark:true, steps:0, blocks:[
  {t:'eyebrow', text:'Module 4 · Solving General Linear Programs'},
  {t:'title', level:1, text:'Solving General Linear Programs'},
  {t:'lede', text:'Minimization, equality and greater-than constraints take away the starting corner at the origin. Phase I or the Big-M method finds a feasible corner, or shows that none exists.'},
  /* two results of the module on the left; on the right a figure of the
     module, which playOpener() in 90_app.js draws in on arrival */
  {t:'cols', ratio:'c-6-6', vcenter:true, left:[
    {t:'stack', style:'--ts:1.6;gap:34px', items:[
    {t:'note', kind:'warn', head:'Result 1', html:'<span style="color:var(--graphite)">Phase I minimizes the sum of the artificial variables. $W=0$ gives a feasible corner, and $W>0$ proves the program infeasible.</span>'},
    {t:'note', kind:'warn', head:'Result 2', html:'<span style="color:var(--graphite)">Big-M reaches the same answer in one run. $M$ stays a symbol, and every entry $aM+b$ is compared by $a$ first.</span>'}
    ]}
  ], right:[
    {t:'fig', svg:()=>figRun(3, 'z')}
  ]}
]},

/* ---------------------------------------------------------------- 4.1 ---- */
{ id:'m4-general', module:'M4', nav:'General linear programs', title:'General linear programs',
  objective:'See why the simplex method needs a feasible starting corner.',
  keywords:'general linear program standard form origin feasible starting corner',
  src:'CH4 s.2', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:EB1},
  {t:'title', text:'General linear programs'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>minFig({verts:[V([0,0],'(0,0)\\ \\text{infeasible}','hollow',{dx:14, dy:-14})]}),
      caption:'The region of $x_1+x_2\\ge4$ and $x_1+3x_2\\ge6$ does not hold the origin. The simplex method cannot start there.'}
  ], right:[
    {t:'note', kind:'def', head:'Standard form', html:'A maximization with $\\le$ rows, $b\\ge0$ and $x\\ge0$. Its origin is a feasible corner, and the slacks are its first basis.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'General form', html:'A minimization, an equality, a $\\ge$ row or a negative $b_i$ breaks standard form. Then the origin may be infeasible, and no first basis is at hand.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The constraint $x_1+x_2\\ge4$.<div class="nsep"></div>Does the origin satisfy it?',
        ask:{key:'m4-general', choices:['Yes','No'], answer:1,
          why:'$0+0=0<4$.'}}]}
  ]}
]},

{ id:'m4-min', module:'M4', nav:'Minimization', title:'Minimization as maximization',
  objective:'Turn a minimization into a maximization and recover the optimal value.',
  keywords:'minimization maximization multiply by minus one objective negate recover z',
  src:'CH4 s.3', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:EB1},
  {t:'title', text:'Minimization as maximization'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>minFig({raw:a => { a.iso([3,2], 8, {label:'z=8', at:[0.3,3.55], dx:10});
        a.iso([3,2], 14, {label:'z=14', at:[4.4,0.4], dx:10}); a.arrow([4.2,1.2],[-3,-2], {len:70, label:'\\text{min } z', dx:-10, dy:-8, anchor:'end'}); },
      verts:[V([0,4],'(0,4)','opt',{dx:14, dy:-10})]}),
      caption:'Lowering $z=3x_1+2x_2$ is the same move as raising $-z$. The plan $(0,4)$ is best for both, with $z^{*}=8$.'}
  ], right:[
    {t:'eq', label:'Conversion', tex:'\\min\\ z=12x_1+5x_2-7x_3\\;\\Longleftrightarrow\\;\\max\\ (-z)=-12x_1-5x_2+7x_3',
      note:'Multiply every objective coefficient by $-1$. The constraints and the optimal $\\mathbf x^{*}$ do not change.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Recovering $z^{*}$', html:'The tableau row is labelled $-z$, and its RHS is $-z$. So $z^{*}$ is minus the final RHS of that row.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A run of $\\max(-z)$ ends with RHS $-8$ in row $-z$.<div class="nsep"></div>What is the minimum $z^{*}$?',
        ask:{key:'m4-min', choices:['$-8$','$8$'], answer:1,
          why:'$-z^{*}=-8$, so $z^{*}=8$.'}}]}
  ]}
]},

{ id:'m4-equality', module:'M4', nav:'Equality constraints', title:'Equality constraints',
  objective:'See that an equality row has no slack and removes the origin.',
  keywords:'equality constraint no slack origin infeasible line segment feasible region',
  src:'CH4 s.4–5', slide:true, steps:2, checks:[{label:'running model', model:MRUN, ans:{x:[2,2], z:50}, text:{x:false, z:false}}], blocks:[
  {t:'eyebrow', text:EB1},
  {t:'title', text:'Equality constraints'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>runFig({verts:[V([0,0],'(0,0)\\ \\text{infeasible}','hollow',{dx:14, dy:-14}), V([1,3],'(1,3)',null,{dx:-12, dy:-16, anchor:'end'}), V([2,2],'(2,2)',null,{dx:12, dy:16})]}),
      caption:'With the link used to exactly its capacity, the feasible set is the thick segment from $(1,3)$ to $(2,2)$. The origin is off it.'}
  ], right:[
    {t:'eq', label:'Running model', tex:'\\begin{aligned}\\max\\ z&=15x_1+10x_2\\\\x_1&\\le 2\\\\x_2&\\le 3\\\\x_1+x_2&=4\\end{aligned}'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'No slack', html:'An equality leaves no unused part to measure, so it gets no slack. Its row then has no basic variable at the start.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'At the origin the equality row reads $0+0=4$.<div class="nsep"></div>By how much is it violated?',
        ask:{key:'m4-equality', choices:['$0$','$2$','$4$'], answer:2,
          why:'The left side is $0$ and the right side is $4$.'}}]}
  ]}
]},

{ id:'m4-geq', module:'M4', nav:'Greater-than constraints', title:'Greater-than constraints and surplus variables',
  objective:'Turn a greater-than row into an equation with a surplus and an artificial variable.',
  keywords:'greater than constraint surplus variable subtract artificial variable',
  src:'CH4 s.15', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:EB1},
  {t:'title', text:'Greater-than constraints and surplus variables'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>{ const a = P.Axes(SZ({xr:[0,6.6], yr:[0,5.6]}));
        const g = {a:[3,5], rel:'>=', b:20};
        a.region([g].concat(SIGN)); a.constraint(g, {label:'3x_1+5x_2\\ge 20', at:[0.4,3.76], dx:12});
        a.vertex(4, 3, {kind:'current', label:'s_1=7', dx:12, dy:-12});
        a.vertex(0, 0, {kind:'hollow', label:'s_1=-20', dx:14, dy:-14});
        return a.svg(); },
      caption:'At $(4,3)$ the row exceeds $20$ by $s_1=7$. At the origin the surplus would be $-20$, which is not allowed.'}
  ], right:[
    {t:'eq', label:'Surplus variable', tex:'3x_1+5x_2\\ge 20\\;\\Longleftrightarrow\\;3x_1+5x_2-s_1=20,\\ \\ s_1\\ge0',
      note:'A surplus is the amount above the limit. It is subtracted, and it must stay at least $0$.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Artificial variable', tex:'3x_1+5x_2-s_1+a_1=20',
        note:'With $x=0$ the surplus would be $-20$, so it cannot start as the basic variable. The artificial $a_1$ starts at $20$ instead.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A model has two $\\le$ rows and one $\\ge$ row.<div class="nsep"></div>How many variables are added?',
        ask:{key:'m4-geq', choices:['$3$','$4$','$5$'], answer:1,
          why:'Two slacks, one surplus and one artificial: $4$.'}}]}
  ]}
]},

{ id:'m4-negrhs', module:'M4', nav:'Negative right-hand sides', title:'Negative right-hand sides',
  objective:'Multiply a row with a negative right-hand side by −1 and flip its sign.',
  keywords:'negative right-hand side multiply minus one flip inequality direction',
  src:'CH4 s.16', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:EB1},
  {t:'title', text:'Negative right-hand sides'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>{ const a = P.Axes(SZ({xr:[0,7.4], yr:[0,5.6]}));
        const g = {a:[3,-2], rel:'>=', b:12};
        a.region([g].concat(SIGN)); a.constraint(g, {label:'-3x_1+2x_2\\le -12', at:[6.9,4.35], dx:-12, anchor:'end'});
        a.vertex(0, 0, {kind:'hollow', label:'(0,0)\\ \\text{infeasible}', dx:14, dy:-14});
        a.vertex(6, 3, {label:'(6,3)', dx:12, dy:4});
        return a.svg(); },
      caption:'The row $-3x_1+2x_2\\le-12$ keeps only the points where $3x_1-2x_2$ is at least $12$. The origin is not one of them.'}
  ], right:[
    {t:'eq', label:'Multiply by $-1$', tex:'-3x_1+2x_2\\le -12\\;\\Longleftrightarrow\\;3x_1-2x_2\\ge 12'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Flip the sign', html:'Multiplying by a negative number reverses the inequality. A $\\le$ row becomes $\\ge$, which then takes a surplus and an artificial.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A slack added to $-3x_1+2x_2\\le-12$ at the origin.<div class="nsep"></div>What value would the slack take?',
        ask:{key:'m4-negrhs', choices:['$12$','$-12$'], answer:1,
          why:'$s=-12-(0+0)=-12<0$, so the slack cannot start the basis.'}}]}
  ]}
]},

{ id:'m4-ex-convert', module:'M4', nav:'Worked example · converting a model', title:'Worked example: converting a model',
  objective:'Write a minimization with ≥, = and ≤ rows in the form Phase I needs.',
  keywords:'worked example conversion minimization surplus slack artificial phase I objective equation form',
  src:'CH4 s.17', slide:true, steps:3, checks:[{label:'model', model:MODEL('min', [15,10], CONVR), ans:{x:[1,3], z:45}, text:{x:false, z:false}}], blocks:[
  {t:'eyebrow', text:EB1},
  {t:'title', text:'Worked example: converting a model'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>{ const a = P.Axes(SZ({xr:[0,4.8], yr:[0,4.8]}));
        [{a:[1,0], rel:'<=', b:2, d:{label:'x_1\\le 2', at:[2,4.5], dx:8}}, {a:[0,1], rel:'=', b:3, d:{label:'x_2=3', at:[4.7,3], dy:-10, anchor:'end'}},
         {a:[1,1], rel:'>=', b:4, d:{label:'x_1+x_2\\ge 4', at:[3.4,0.6], dx:14}}].forEach(c => a.constraint(c, c.d));
        a.edge([1,3], [2,3], {color:P.COL.region, width:8, opacity:.55});
        a.vertex(0, 0, {kind:'hollow', label:'(0,0)', dx:14, dy:-14});
        return a.svg(); },
      caption:'The feasible set is the segment of $x_2=3$ from $x_1=1$ to $x_1=2$. The origin breaks two of the rows.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'$\\min z=15x_1+10x_2$ with $x_1\\le2$, $x_2=3$, $x_1+x_2\\ge4$, $x\\ge0$.<div class="nsep"></div>How many artificial variables are needed?',
      ask:{key:'m4-ex-convert', choices:['$1$','$2$','$3$'], answer:1,
        why:'One for the equality and one for the $\\ge$ row. The $\\le$ row has a slack.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Solution · equation form', tex:'\\begin{aligned}\\max\\ (-z)&=-15x_1-10x_2\\\\x_1+s_1&=2\\\\x_2+a_1&=3\\\\x_1+x_2-s_2+a_2&=4\\end{aligned}'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Solution · Phase I objective', tex:'\\min\\ W=a_1+a_2\\;\\Longleftrightarrow\\;\\max\\ (-W)=-a_1-a_2',
        note:'The first basis is $\\{s_1,a_1,a_2\\}$, at the origin, with $W=3+4=7$.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'err', head:'Common error', html:'Common error: give the $\\ge$ row a slack with $+1$. The row then says $x_1+x_2\\le4$, the opposite limit. The surplus is subtracted, and at the origin it is $-4$, so it cannot start the basis.'}]}
  ]}
]},

/* ---------------------------------------------------------------- 4.2 ---- */
{ id:'m4-artificial', module:'M4', nav:'Artificial variables', title:'Artificial variables',
  objective:'Add an artificial variable to give each equality or ≥ row a starting basic variable.',
  keywords:'artificial variable starting basis violation equality row must reach zero',
  src:'CH4 s.5', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:EB2},
  {t:'title', text:'Artificial variables'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>runFig({verts:[V([0,0],'a_1=4','hollow',{dx:14, dy:-14}), V([0,3],'a_1=1','hollow',{dx:14, dy:-14}), V([1,3],'a_1=0',null,{dx:-12, dy:-16, anchor:'end'})]}),
      caption:'The artificial $a_1=4-x_1-x_2$ measures how far a point is from the capacity line. It is $0$ only on the line.'}
  ], right:[
    {t:'eq', label:'Equation form', tex:'\\begin{aligned}x_1+s_1&=2\\\\x_2+s_2&=3\\\\x_1+x_2+a_1&=4\\end{aligned}'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Artificial variable', html:'A variable with no meaning in the model, added so the row has a basic variable. A point is feasible only when every artificial is $0$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The first basis is $\\{s_1,s_2,a_1\\}$ at the origin.<div class="nsep"></div>What is $a_1$ there?',
        ask:{key:'m4-artificial', choices:['$0$','$3$','$4$'], answer:2,
          why:'$a_1=4-0-0=4$.'}}]}
  ]}
]},

{ id:'m4-phase1', module:'M4', nav:'The Phase I problem', title:'The Phase I problem',
  objective:'State the Phase I objective and its stopping rule.',
  keywords:'phase I objective minimize sum of artificial variables W max -W stop',
  src:'CH4 s.6, s.9', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:EB2},
  {t:'title', text:'The Phase I problem'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, frames:{labels:['start: $W=4$','first pivot: $W=1$','second pivot: $W=0$']},
      svg:v=>figRun(Math.round(v ? v.frame : 0), 'W'),
      caption:'Phase I moves through basic solutions that break the capacity line, until $W=0$ at $(1,3)$.'}
  ], right:[
    {t:'eq', label:'Phase I objective', tex:'\\min\\ W=a_1+a_2+\\dots\\;\\Longleftrightarrow\\;\\max\\ (-W)',
      note:'$W$ is the total violation. The row $-W$ goes on top of the tableau, above row $z$.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Stopping rule', html:'Pivot on row $-W$ with the usual rules. $W=a_1+a_2+\\dots\\ge0$, and a feasible point has every $a_i=0$, so $W=0$ there. At the optimum, $W=0$ gives a feasible corner. A minimum $W>0$ proves that none exists.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Phase I stops with $W=0$ at $(1,3)$.<div class="nsep"></div>Is $(1,3)$ feasible for the running model?',
        ask:{key:'m4-phase1', choices:['Yes','No'], answer:0,
          why:'$1\\le2$, $3\\le3$ and $1+3=4$.'}}]}
  ]}
]},

{ id:'m4-proper', module:'M4', nav:'The Phase I tableau', title:'First Phase I tableau',
  objective:'Bring row −W to proper form by clearing the artificial columns.',
  keywords:'phase I tableau proper form subtract artificial rows row -W row z',
  src:'CH4 s.7–8', slide:true, steps:2, checks:[RUN('start', MRUN, CRUN, TRUN.slice(0,1), {x:[2,2], z:50}, {x:false, z:false})], blocks:[
  {t:'eyebrow', text:EB2},
  {t:'title', text:'The first Phase I tableau'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figRun(0, 'W'),
      caption:'The first tableau describes the origin, with $s_1=2$, $s_2=3$ and $a_1=4$. So $W=4$.'}
  ], right:[
    {t:'eq', label:'Step · proper form', tex:'\\begin{aligned}-W+a_1&=0\\\\R_W&\\leftarrow R_W-R_3\\end{aligned}',
      note:'$a_1$ is basic, so its column must be $0$ in row $-W$. Subtract its row.'},
    tab(TRUN[0], CRUN, {drop:true}),
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Two rows on top', html:'Row $-W$ drives Phase I. Row $z$ is carried along, so Phase II can start from it without a new computation.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Row $-W$ reads $-1,\\ -1$ under $x_1,\\ x_2$.<div class="nsep"></div>Which variable may enter first?',
        ask:{key:'m4-proper', choices:['$x_1$','$x_2$','either'], answer:2,
          why:'The two entries tie at $-1$, so either may enter. This run takes $x_2$.'}}]}
  ]}
]},

{ id:'m4-p1-iter1', module:'M4', nav:'Phase I · first pivot', title:'Phase I: the first pivot',
  objective:'Run the first Phase I pivot of the running model.',
  keywords:'phase I first pivot tie x2 enters s2 leaves ratio test W 1',
  src:'CH4 s.10', slide:true, steps:2, checks:[RUN('pivot 1', MRUN, CRUN, TRUN.slice(0,2), {x:[2,2], z:50}, {x:false, z:false})], blocks:[
  {t:'eyebrow', text:EB2},
  {t:'title', text:'Phase I: the first pivot'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figRun(1, 'W'),
      caption:'$x_2$ grows until $s_2$ reaches $0$ at $x_2=3$. The point $(0,3)$ is still off the capacity line, with $W=1$.'}
  ], right:[
    tab(TRUN[0], CRUN),
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step · row operations', tex:ops(TRUN[0], CRUN),
        note:'Row $-W$ ties at $-1$, and this run takes $x_2$. The ratios are $3/1=3$ for $s_2$ and $4/1=4$ for $a_1$, so $s_2$ leaves.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'After this pivot $a_1=1$.<div class="nsep"></div>Is the new basic solution feasible?',
        ask:{key:'m4-p1-iter1', choices:['Yes','No'], answer:1,
          why:'An artificial is positive: $x_1+x_2=3\\ne4$.'}}]}
  ]}
]},

{ id:'m4-p1-iter2', module:'M4', nav:'Phase I · second pivot', title:'Phase I: the second pivot',
  objective:'Finish Phase I and read the first feasible corner.',
  keywords:'phase I second pivot x1 enters a1 leaves W 0 feasible corner',
  src:'CH4 s.10, s.12', slide:true, steps:2, checks:[RUN('Phase I', MRUN, CRUN, TRUN.slice(0,3), {x:[2,2], z:50}, {x:false, z:false})], blocks:[
  {t:'eyebrow', text:EB2},
  {t:'title', text:'Phase I: the second pivot'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figRun(2, 'W'),
      caption:'$x_1$ enters and $a_1$ leaves at $x_1=1$. The corner $(1,3)$ lies on the capacity line: Phase I is done.'}
  ], right:[
    tab(TRUN[1], CRUN),
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step · row operations', tex:ops(TRUN[1], CRUN),
        note:'The ratios are $2/1=2$ for $s_1$ and $1/1=1$ for $a_1$. Afterwards row $-W$ has no negative entry and RHS $0$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Row $z$ now has RHS $45$.<div class="nsep"></div>What is $z$ at $(1,3)$?',
        ask:{key:'m4-p1-iter2', choices:['$30$','$45$','$50$'], answer:1,
          why:'$15(1)+10(3)=45$.'}}]}
  ]}
]},

/* ---------------------------------------------------------------- 4.3 ---- */
{ id:'m4-phase2', module:'M4', nav:'Phase II', title:'Phase II',
  objective:'Drop the Phase I row and the artificial columns, and continue with row z.',
  keywords:'phase II drop artificial columns remove -W row continue simplex',
  src:'CH4 s.9, s.11', slide:true, steps:2, checks:[RUN('start of Phase II', MRUN, CRUN, TRUN.slice(0,4), {x:[2,2], z:50}, {x:false, z:false})], blocks:[
  {t:'eyebrow', text:EB3},
  {t:'title', text:'Phase II'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figRun(2, 'z'),
      caption:'Phase II starts at the feasible corner $(1,3)$, $z=45$, and moves only along the feasible segment.'}
  ], right:[
    tab(TRUN[3], CRUN, {drop:true}),
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Dropped rows and columns', html:'Row $-W$ and every artificial column go. If an artificial is still basic at $0$, pivot it out first, or drop its row when the row is redundant.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Row $z$ reads $0,\\ 0,\\ 0,\\ -5$.<div class="nsep"></div>Is $(1,3)$ optimal?',
        ask:{key:'m4-phase2', choices:['Yes','No'], answer:1,
          why:'$-5$ under $s_2$ is negative, so $z$ can still grow.'}}]}
  ]}
]},

{ id:'m4-p2-iter', module:'M4', nav:'Phase II · the pivot', title:'Phase II: the pivot to the optimum',
  objective:'Run the Phase II pivot of the running model and read the optimum.',
  keywords:'phase II pivot s2 enters s1 leaves optimum (2,2) z 50',
  src:'CH4 s.11–12', slide:true, steps:2, checks:[RUN('two-phase run', MRUN, CRUN, TRUN, {x:[2,2], z:50})], blocks:[
  {t:'eyebrow', text:EB3},
  {t:'title', text:'Phase II: the pivot to the optimum'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, frames:{labels:['end of Phase I: $(1,3)$','Phase II pivot: $(2,2)$']},
      svg:v=>figRun(2 + Math.round(v ? v.frame : 0), 'z'),
      caption:'Raising $s_2$ frees the limit $x_2\\le3$. The plan slides down the capacity line to $(2,2)$, where $x_1\\le2$ stops it.'}
  ], right:[
    {t:'eq', label:'Step · row operations', tex:ops(TRUN[3], CRUN),
      note:'$s_2$ enters with $-5$. The ratios are $1/1=1$ for $s_1$ and $3/1=3$ for $x_2$, so $s_1$ leaves on the pivot $1$.'},
    tab(TRUN[4], CRUN),
    {t:'reveal', at:1, items:[
      {t:'note', kind:'ok', head:'Solution', html:'Row $z$ has no negative entry. $\\mathbf x^{*}=(2,2)$, $s_2=1$ and $z^{*}=45+5(1)=50$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The optimal tableau has $s_2=1$.<div class="nsep"></div>Which limit has unused room?',
        ask:{key:'m4-p2-iter', choices:['$x_1\\le2$','$x_2\\le3$'], answer:1,
          why:'$x_2=2$, one unit below its limit $3$.'}}]}
  ]}
]},

{ id:'m4-ex-min', module:'M4', nav:'Worked example · a minimization (1/4)', title:'Worked example: a minimization (1/4)',
  objective:'Set up the first Phase I tableau of the minimization of Module 2.',
  keywords:'worked example minimization phase I two artificials max -z proper form row W',
  src:'CH4 s.6–10', slide:true, steps:2, checks:[RUN('Phase I', MMIN, CMIN, TMIN.slice(0,3), {x:[0,4], z:8}, {model:true, x:false, z:false})], blocks:[
  {t:'eyebrow', text:EB3},
  {t:'title', text:'Worked example: a minimization (1/4)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figMin(0),
      caption:'Phase I starts at the origin. The origin violates both $\\ge$ constraints, so both artificials are positive.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'$\\min z=3x_1+2x_2$ with $x_1+x_2\\ge4$, $x_1+3x_2\\ge6$, $x\\ge0$. Both rows take a surplus and an artificial.<div class="nsep"></div>What is $W$ at the origin?',
      ask:{key:'m4-ex-min', choices:['$4$','$6$','$10$'], answer:2,
        why:'$W=a_1+a_2=4+6=10$.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 1 · the two objective rows', tex:'\\begin{aligned}\\max\\ (-z)&=-3x_1-2x_2\\\\-W+a_1+a_2&=0\\\\-W-2x_1-4x_2+s_1+s_2&=-10\\end{aligned}',
        note:'Phase II maximizes $-z$. Row $-W$ must hold $0$ under the basic $a_1$ and $a_2$, so subtract both constraint rows from it: $R_W\\leftarrow R_W-R_1-R_2$.'}]},
    {t:'reveal', at:2, items:[ tab(TMIN[0], CMIN, {zl:'-z', drop:true}) ]}
  ]}
]},

{ id:'m4-ex-min-p1', module:'M4', nav:'Worked example · a minimization (2/4)', title:'Worked example: a minimization (2/4)',
  objective:'Make the first Phase I pivot of the minimization.',
  keywords:'worked example minimization phase I first pivot x2 enters a2 leaves W 2',
  src:'CH4 s.6–10', slide:true, steps:2, checks:[RUN('Phase I', MMIN, CMIN, TMIN.slice(0,3), {x:[0,4], z:8}, {x:false, z:false})], blocks:[
  {t:'eyebrow', text:EB3},
  {t:'title', text:'Worked example: a minimization (2/4)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figMin(1),
      caption:'The first pivot moves from the origin to $(0,2)$. $W$ falls from $10$ to $2$.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'Row $-W$ holds $-2$ under $x_1$ and $-4$ under $x_2$, so $x_2$ enters.<div class="nsep"></div>Which basic variable leaves?',
      ask:{key:'m4-ex-min-p1', choices:['$a_1$','$a_2$'], answer:1,
        why:'The ratios are $4/1=4$ and $6/3=2$. The smaller is in row $a_2$.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 2 · first pivot', tex:ops(TMIN[0], CMIN, '-z'),
        note:'$x_2$ enters: $-4$ is the most negative entry of row $-W$. Ratios $4/1=4$ and $6/3=2$, so $a_2$ leaves on the pivot $3$.'}]},
    {t:'reveal', at:2, items:[ tab(TMIN[1], CMIN, {zl:'-z', drop:true}) ]}
  ]}
]},

{ id:'m4-ex-min-p1b', module:'M4', nav:'Worked example · a minimization (3/4)', title:'Worked example: a minimization (3/4)',
  objective:'Make the second Phase I pivot and reach the first feasible corner.',
  keywords:'worked example minimization phase I second pivot x1 enters a1 leaves W 0 feasible corner',
  src:'CH4 s.6–10', slide:true, steps:2, checks:[RUN('Phase I', MMIN, CMIN, TMIN.slice(0,3), {x:[0,4], z:8}, {x:false, z:false})], blocks:[
  {t:'eyebrow', text:EB3},
  {t:'title', text:'Worked example: a minimization (3/4)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figMin(2),
      caption:'Phase I goes $(0,0)\\to(0,2)\\to(3,1)$. Then $W=0$: $(3,1)$ is the first feasible corner, with $z=3(3)+2(1)=11$. Phase II starts here.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'After the first pivot, $x_1$ enters.<div class="nsep"></div>What is $W$ after this pivot?',
      ask:{key:'m4-ex-min-p1b', choices:['$0$','$1$','$2$'], answer:0,
        why:'$a_1$ leaves, and $a_2$ is already nonbasic, so $W=a_1+a_2=0$.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 3 · second pivot', tex:ops(TMIN[1], CMIN, '-z'),
        note:'Row $-W$ holds $-\\tfrac{2}{3}$ under $x_1$ and $-\\tfrac{1}{3}$ under $s_2$. The more negative, $x_1$, enters. Ratios $2\\div\\tfrac{2}{3}=3$ and $2\\div\\tfrac{1}{3}=6$, so $a_1$ leaves on the pivot $\\tfrac{2}{3}$.'}]},
    {t:'reveal', at:2, items:[ tab(TMIN[2], CMIN, {zl:'-z'}) ]}
  ]}
]},

{ id:'m4-ex-min-b', module:'M4', nav:'Worked example · a minimization (4/4)', title:'Worked example: a minimization (4/4)',
  objective:'Finish the minimization by Phase II and recover the minimum.',
  keywords:'worked example minimization phase II surplus enters recover z star 8',
  src:'CH4 s.11', slide:true, steps:3, checks:[RUN('two-phase run', MMIN, CMIN, TMIN, {x:[0,4], z:8})], blocks:[
  {t:'eyebrow', text:EB3},
  {t:'title', text:'Worked example: a minimization (4/4)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figMin(3),
      caption:'Phase II moves along $x_1+x_2=4$ from $(3,1)$ to $(0,4)$, the optimum Module 2 found by drawing.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'The Phase II row $-z$ reads $0,\\ 0,\\ \\tfrac{7}{2},\\ -\\tfrac{1}{2}$ under $x_1,x_2,s_1,s_2$.<div class="nsep"></div>Which variable enters?',
      ask:{key:'m4-ex-min-b', choices:['$s_1$','$s_2$'], answer:1,
        why:'Only $-\\tfrac{1}{2}$ under $s_2$ is negative.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step · row operations', tex:ops(TMIN[3], CMIN, '-z'),
        note:'Only row $x_1$ has a positive entry: $3\\div\\tfrac{1}{2}=6$. $x_1$ leaves.'}]},
    {t:'reveal', at:2, items:[ tab(TMIN[4], CMIN, {zl:'-z'}) ]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'ok', head:'Solution', html:'Row $-z$ is optimal with RHS $-8$. So $\\mathbf x^{*}=(0,4)$ and $z^{*}=8$. Check: $0+4=4\\ge4$ and $0+12=12\\ge6$.'}]}
  ]}
]},

{ id:'m4-infeasible', module:'M4', nav:'Detecting infeasibility', title:'Detecting infeasibility',
  objective:'Read an infeasible program from a Phase I optimum with W greater than zero.',
  keywords:'infeasible program phase I optimum W positive artificial stays basic contradictory constraints',
  src:'CH4 s.13', slide:true, steps:2, checks:[{label:'infeasible variant', model:MINF, ans:{status:'infeasible'}, text:{model:false}}], blocks:[
  {t:'eyebrow', text:EB3},
  {t:'title', text:'Detecting infeasibility'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figInf(2, 'W'),
      caption:'With $x_1\\le2$ and $x_2\\le3$ the sum $x_1+x_2$ is at most $5$. The row $x_1+x_2\\ge6$ can never be met.'}
  ], right:[
    {t:'note', kind:'def', head:'Infeasible', html:'Phase I reaches its optimum with $W>0$. Then no point meets every constraint, and Phase II never starts.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Reading $W$', html:'Only the optimal value of $W$ decides. A positive $W$ in the middle of Phase I says nothing yet.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Phase I ends with $a_1=1$ basic and no negative entry in row $-W$.<div class="nsep"></div>What does this prove?',
        ask:{key:'m4-infeasible', choices:['infeasible','unbounded'], answer:0,
          why:'$W^{*}=1>0$: the constraints cannot all hold.'}}]}
  ]}
]},

{ id:'m4-ex-infeas', module:'M4', nav:'Worked example · an infeasible program (1/3)', title:'Worked example: an infeasible program (1/3)',
  objective:'Set up the first Phase I tableau of an infeasible program.',
  keywords:'worked example infeasible phase I W 6 proper form artificial',
  src:'CH4 s.13', slide:true, steps:2, checks:[RUN('Phase I', MINF, CINF, TINF, {status:'infeasible', W:1}, {model:true})], blocks:[
  {t:'eyebrow', text:EB3},
  {t:'title', text:'Worked example: an infeasible program (1/3)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figInf(0, 'W'),
      caption:'Phase I reaches $(2,3)$ and stops there. The plan falls short of $x_1+x_2\\ge6$ by $W=1$.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'$\\max z=15x_1+10x_2$ with $x_1\\le2$, $x_2\\le3$, $x_1+x_2\\ge6$. The $\\ge$ row takes a surplus and an artificial.<div class="nsep"></div>What is $W$ at the origin?',
      ask:{key:'m4-ex-infeas', choices:['$1$','$5$','$6$'], answer:2,
        why:'$W=a_1=6-0-0=6$.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 1 · the row $-W$', tex:'\\begin{aligned}-W+a_1&=0\\\\-W-x_1-x_2+s_3&=-6\\end{aligned}',
        note:'Row $-W$ must hold $0$ under the basic $a_1$. Subtract row $3$, the row of $a_1$: $R_W\\leftarrow R_W-R_3$.'}]},
    {t:'reveal', at:2, items:[ tab(TINF[0], CINF, {drop:true}) ]}
  ]}
]},

{ id:'m4-ex-infeas-p1', module:'M4', nav:'Worked example · an infeasible program (2/3)', title:'Worked example: an infeasible program (2/3)',
  objective:'Make the first Phase I pivot of the infeasible program.',
  keywords:'worked example infeasible phase I first pivot tie x1 enters s1 leaves W 4',
  src:'CH4 s.13', slide:true, steps:2, checks:[RUN('Phase I', MINF, CINF, TINF, {status:'infeasible', W:1})], blocks:[
  {t:'eyebrow', text:EB3},
  {t:'title', text:'Worked example: an infeasible program (2/3)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figInf(1, 'W'),
      caption:'The first pivot moves from the origin to $(2,0)$. $W$ falls from $6$ to $4$.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'Row $-W$ holds $-1$ under both $x_1$ and $x_2$.<div class="nsep"></div>Which variable enters in this run?',
      ask:{key:'m4-ex-infeas-p1', choices:['$x_1$','$x_2$'], answer:0,
        why:'A tie goes to the smaller index, $x_1$.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 2 · first pivot', tex:ops(TINF[0], CINF),
        note:'$x_1$ enters. Ratios $2/1=2$ for $s_1$ and $6/1=6$ for $a_1$, so $s_1$ leaves on the pivot $1$.'}]},
    {t:'reveal', at:2, items:[ tab(TINF[1], CINF, {drop:true}) ]}
  ]}
]},

{ id:'m4-ex-infeas-b', module:'M4', nav:'Worked example · an infeasible program (3/3)', title:'Worked example: an infeasible program (3/3)',
  objective:'Make the second Phase I pivot and read the shortfall.',
  keywords:'worked example infeasible phase I second pivot W 1 shortfall x1 + x2 6',
  src:'CH4 s.13', slide:true, steps:3, checks:[RUN('Phase I', MINF, CINF, TINF, {status:'infeasible', W:1})], blocks:[
  {t:'eyebrow', text:EB3},
  {t:'title', text:'Worked example: an infeasible program (3/3)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figInf(2, 'W'),
      caption:'Phase I reaches $(2,3)$ and stops there. The plan falls short of $x_1+x_2\\ge6$ by $W=1$.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'$x_2$ enters: its $-1$ is the only negative entry of row $-W$.<div class="nsep"></div>Which basic variable leaves?',
      ask:{key:'m4-ex-infeas-b', choices:['$s_2$','$a_1$'], answer:0,
        why:'The ratios are $3/1=3$ for $s_2$ and $4/1=4$ for $a_1$.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 3 · second pivot', tex:ops(TINF[1], CINF),
        note:'$x_2$ enters and $s_2$ leaves, on the pivot $1$.'}]},
    {t:'reveal', at:2, items:[ tab(TINF[2], CINF) ]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'ok', head:'Solution', html:'No entry of row $-W$ is negative, so $W^{*}=1>0$: infeasible.'}]}
  ]}
]},

/* ---------------------------------------------------------------- 4.4 ---- */
{ id:'m4-bigm', module:'M4', nav:'The Big-M method', title:'The Big-M method',
  objective:'Put the artificial variables into the objective with a symbolic penalty M.',
  keywords:'big-M method penalty artificial objective symbolic M lexicographic',
  src:'CH4 s.14', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:EB4},
  {t:'title', text:'The Big-M method'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figBigM(2),
      caption:'While $a_1>0$ the value carries $-M$. The run visits $(0,0)$, $(2,0)$ and $(2,2)$, the same optimum as two-phase.'}
  ], right:[
    {t:'eq', label:'Penalized objective', tex:'\\max\\ z=15x_1+10x_2-Ma_1',
      note:'$M$ is a penalty larger than any other number in the problem. A positive $a_1$ costs so much that the method drives it to $0$.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'$M$ as a symbol', html:'Each entry of row $0$ is written $aM+b$. Compare two entries by $a$ first, and by $b$ only when the $a$ parts are equal.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Two entries of row $0$: $-M-5$ and $-2M-4$.<div class="nsep"></div>Which is more negative?',
        ask:{key:'m4-bigm', choices:['$-M-5$','$-2M-4$'], answer:1,
          why:'The $M$ parts decide: $-2<-1$.'}}]}
  ]}
]},

{ id:'m4-bigm-row', module:'M4', nav:'The Big-M row 0', title:'Row 0 of the Big-M tableau',
  objective:'Bring row 0 of the Big-M tableau to proper form.',
  keywords:'big-M row 0 proper form subtract M times artificial row',
  src:'CH4 s.14', slide:true, steps:2, checks:[RUN('start', MRUN, CRUN, TRUNM.slice(0,1), {x:[2,2], z:50}, {x:false, z:false})], blocks:[
  {t:'eyebrow', text:EB4},
  {t:'title', text:'Row 0 of the Big-M tableau'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figBigM(0),
      caption:'At the origin $a_1=4$, so the penalized value is $z=0-4M=-4M$.'}
  ], right:[
    {t:'eq', label:'Step · proper form', tex:'\\begin{aligned}z-15x_1-10x_2+Ma_1&=0\\\\R_0&\\leftarrow R_0-MR_3\\end{aligned}',
      note:'$a_1$ is basic, so its entry $M$ in row $0$ must be cleared.'},
    tab(TRUNM[0], CRUN, {drop:true}),
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'A tie in the $M$ parts', html:'The $M$ parts are the row $-W$ of Phase I, and here they tie at $-1$. The constant parts then decide, so Big-M takes $x_1$ where the two-phase run took $x_2$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Row $0$ reads $-M-15$ under $x_1$ and $-M-10$ under $x_2$.<div class="nsep"></div>Which variable enters?',
        ask:{key:'m4-bigm-row', choices:['$x_1$','$x_2$'], answer:0,
          why:'The $M$ parts tie, so the constants decide: $-15<-10$.'}}]}
  ]}
]},

{ id:'m4-bigm-run', module:'M4', nav:'The Big-M run (1/2)', title:'The Big-M run (1/2)',
  objective:'Make the first pivot of the Big-M method on the running model with M kept symbolic.',
  keywords:'big-M run first pivot symbolic M x1 enters s1 leaves 30-2M',
  src:'CH4 s.14', slide:true, steps:2, checks:[RUN('Big-M run', MRUN, CRUN, TRUNM, {x:[2,2], z:50}, {x:false, z:false})], blocks:[
  {t:'eyebrow', text:EB4},
  {t:'title', text:'The Big-M run (1/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figBigM(1),
      caption:'The first pivot moves from the origin to $(2,0)$. The value of $z$ is now $30-2M$.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'Row $0$ holds $-M-15$ under $x_1$ and $-M-10$ under $x_2$.<div class="nsep"></div>Which variable enters?',
      ask:{key:'m4-bigm-run', choices:['$x_1$','$x_2$'], answer:0,
        why:'For every $M$, $-M-15<-M-10$. The constant parts break the tie of the $M$ parts.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 1 · first pivot', tex:ops(TRUNM[0], CRUN),
        note:'$x_1$ enters. Ratios $2/1=2$ for $s_1$ and $4/1=4$ for $a_1$, so $s_1$ leaves on the pivot $1$.'}]},
    {t:'reveal', at:2, items:[ tab(TRUNM[1], CRUN, {drop:true}) ]}
  ]}
]},

{ id:'m4-bigm-run-b', module:'M4', nav:'The Big-M run (2/2)', title:'The Big-M run (2/2)',
  objective:'Make the second Big-M pivot and read the optimum.',
  keywords:'big-M run second pivot x2 enters a1 leaves M drops out z 50 shadow price',
  src:'CH4 s.14', slide:true, steps:3, checks:[RUN('Big-M run', MRUN, CRUN, TRUNM, {x:[2,2], z:50})], blocks:[
  {t:'eyebrow', text:EB4},
  {t:'title', text:'The Big-M run (2/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figBigM(2),
      caption:'Two pivots, one fewer than two-phase. Once $a_1$ leaves, $M$ drops out of the value of $z$.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'After the first pivot row $0$ has RHS $30-2M$, with $a_1=2$.<div class="nsep"></div>Why does $-2M$ appear?',
      ask:{key:'m4-bigm-run-b', choices:['$a_1=2$ costs $2M$','$M$ is negative'], answer:0,
        why:'$z=15(2)+10(0)-M(2)=30-2M$.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 2 · second pivot', tex:ops(TRUNM[1], CRUN),
        note:'$x_2$ enters with $-M-10$, the only negative entry. Ratios $3/1=3$ for $s_2$ and $2/1=2$ for $a_1$, so $a_1$ leaves on the pivot $1$.'}]},
    {t:'reveal', at:2, items:[ tab(TRUNM[2], CRUN) ]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'ok', head:'Solution', html:'No entry is negative: $\\mathbf x^{*}=(2,2)$ and $z^{*}=50$. The column $a_1$ holds $M+10$, positive, so $a_1$ never returns.'}]}
  ]}
]},

{ id:'m4-bigm-infeas', module:'M4', nav:'Big-M and infeasibility', title:'Big-M and infeasibility',
  objective:'Detect an infeasible program in a Big-M run.',
  keywords:'big-M infeasible artificial positive optimal tableau z minus M numerical large M',
  src:'CH4 s.14, s.18', slide:true, steps:2, checks:[RUN('Big-M run', MINF, CINF, TINFM, {status:'infeasible', W:1})], blocks:[
  {t:'eyebrow', text:EB4},
  {t:'title', text:'Big-M and infeasibility'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figInf(2, 'M'),
      caption:'The Big-M run on $x_1+x_2\\ge6$ stops at $(2,3)$ with $a_1=1$. Its value $60-M$ still carries the penalty.'}
  ], right:[
    tab(TINFM[2], CINF),
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Infeasible in Big-M', html:'The tableau is optimal, yet $a_1=1$ is basic. The penalty is $MW$ with $W=\\sum a_i\\ge0$, and a feasible point has $W=0$. So a positive artificial at the optimum means the program is infeasible.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'err', head:'Common error', html:'Common error: put a number such as $M=1000$ into the tableau. A number too small gives a wrong optimum, and a very large one loses digits to round-off.'}]}
  ]}
]},

/* ---------------------------------------------------------------- 4.5 ---- */
{ id:'m4-sens', module:'M4', nav:'Sensitivity analysis', title:'Sensitivity analysis',
  objective:'Read shadow prices and reduced costs from the optimal tableau.',
  keywords:'sensitivity analysis shadow price reduced cost optimal tableau basis stays',
  src:'CH4 s.19', slide:true, steps:2, checks:[{label:'b3 = 5', model:MODEL('max', [15,10], [RUNR[0], RUNR[1], {a:[1,1], rel:'=', b:5}]), ans:{x:[2,3], z:60}, text:{model:false}}], blocks:[
  {t:'eyebrow', text:EB5},
  {t:'title', text:'Sensitivity analysis'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figRun(3, 'z'),
      caption:'At $(2,2)$ the limit $x_1\\le2$ and the capacity line are tight. Only these two rows have a price.'}
  ], right:[
    {t:'note', kind:'def', head:'Shadow price', html:'The gain in $z^{*}$ from one more unit of $b_i$, while the optimal basis stays feasible. A row with unused room has price $0$.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Prices of the running model', tex:'\\begin{aligned}x_1\\le2&:\\ 5\\ \\ (\\text{row }z,\\ \\text{column }s_1)\\\\x_2\\le3&:\\ 0\\ \\ (s_2=1\\text{ is basic})\\\\x_1+x_2=4&:\\ 10\\ \\ (\\text{Big-M column }a_1:\\ M+10)\\end{aligned}',
        note:'With $a_1=0$, row $z$ reads $z=50-5s_1$. One more unit of $b_1$ is $s_1=-1$, so $z$ rises by $5$. The same reading gives $z^{*}=50+10=60$ at $(2,3)$ for a capacity of $5$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The limit $x_2\\le3$ grows to $4$.<div class="nsep"></div>What is the new $z^{*}$?',
        ask:{key:'m4-sens', choices:['$50$','$60$'], answer:0,
          why:'Its shadow price is $0$: $x_2=2$ never reached $3$.'}}]}
  ]}
]},

{ id:'m4-sens-rhs', module:'M4', nav:'Range of a right-hand side', title:'Range of a right-hand side',
  objective:'Find how far one right-hand side can move before the optimal basis changes.',
  keywords:'right-hand side range allowable increase decrease basis feasible B inverse column',
  src:'CH4 s.19', slide:true, steps:2, checks:[{label:'b1 = 1', model:MODEL('max', [15,10], [{a:[1,0], rel:'<=', b:1}, RUNR[1], RUNR[2]]), ans:{x:[1,3], z:45}, text:{model:false, x:false}},
    {label:'b1 = 4', model:MODEL('max', [15,10], [{a:[1,0], rel:'<=', b:4}, RUNR[1], RUNR[2]]), ans:{x:[4,0], z:60}, text:{model:false, x:false}}], blocks:[
  {t:'eyebrow', text:EB5},
  {t:'title', text:'Range of a right-hand side'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>{ const a = P.Axes(SZ({xr:[0,4.8], yr:[0,4.8]}));
        a.constraint({a:[1,1], rel:'=', b:4}, {label:'x_1+x_2=4', at:[4.7,0.6], dy:-14, anchor:'end'});
        a.constraint({a:[0,1], rel:'<=', b:3}, {label:'x_2\\le 3', at:[4.7,3], dy:-10, anchor:'end'});
        [1,2,4].forEach(b => a.constraint({a:[1,0], rel:'<=', b}, {dash:'6 5', ticks:false, color:P.COL.muted}));
        a.edge([1,3], [4,0], {color:P.COL.iterate, width:5, opacity:.6});
        a.vertex(1, 3, {label:'b_1=1', dx:-12, dy:-14, anchor:'end'}); a.vertex(2, 2, {kind:'opt', label:'b_1=2', dx:12, dy:-12});
        a.vertex(4, 0, {label:'b_1=4', dx:-10, dy:-14, anchor:'end'});
        return a.svg(); },
      caption:'As $b_1$ moves from $1$ to $4$, the optimum slides along the capacity line. The same basis stays optimal on that whole range.'}
  ], right:[
    {t:'eq', label:'Step · RHS with $b_1=2+\\Delta$', tex:'\\begin{aligned}s_2&=1+\\Delta\\ge0&&\\Rightarrow\\Delta\\ge-1\\\\x_2&=2-\\Delta\\ge0&&\\Rightarrow\\Delta\\le2\\\\x_1&=2+\\Delta\\ge0&&\\Rightarrow\\Delta\\ge-2\\end{aligned}',
      note:'The final tableau is $B^{-1}$ times the data, where $B$ holds the basic columns. A change $\\Delta$ in $b_1$ adds $\\Delta B^{-1}e_1$. The original column $s_1$ is $e_1$, so this is the final column $s_1$: $1,\\ -1,\\ 1$.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'ok', head:'Range', html:'$-1\\le\\Delta\\le2$, so $1\\le b_1\\le4$. Inside it $z^{*}=50+5\\Delta$: $b_1=1$ gives $45$ and $b_1=4$ gives $60$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'$b_1$ moves from $2$ to $3$.<div class="nsep"></div>What is $z^{*}$?',
        ask:{key:'m4-sens-rhs', choices:['$52$','$55$','$60$'], answer:1,
          why:'$\\Delta=1$ is inside the range: $50+5(1)=55$.'}}]}
  ]}
]},

{ id:'m4-sens-obj', module:'M4', nav:'Range of a cost coefficient', title:'Range of an objective coefficient',
  objective:'Find the range of an objective coefficient over which the optimal plan stays the same.',
  keywords:'objective coefficient range reduced cost optimal plan stays iso-line parallel',
  src:'CH4 s.19', slide:true, steps:2, checks:[{label:'c1 range', model:MRUN, ans:{x:[2,2], z:50, range:{j:0, lo:10, hi:null}}, text:{model:false, z:false}},
    {label:'c1 = 12', model:MODEL('max', [12,10], RUNR), ans:{x:[2,2], z:44}, text:{model:false}}], blocks:[
  {t:'eyebrow', text:EB5},
  {t:'title', text:'Range of an objective coefficient'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>runFig({raw:a => { a.iso([15,10], 50, {label:'c_1=15', at:[3.2,0.2], dx:8}); a.iso([10,10], 40, {label:'c_1=10', at:[0.2,3.8], dy:-10}); },
      verts:[V([2,2],'(2,2)','opt',{dx:14, dy:-12}), V([1,3],'(1,3)',null,{dx:-12, dy:-16, anchor:'end'})]}),
      caption:'At $c_1=10$ the objective lines run parallel to the capacity line, and both ends of the segment tie. Above $10$, $(2,2)$ wins.'}
  ], right:[
    {t:'eq', label:'Step · row $z$ with $c_1=15+\\delta$', tex:'\\bar c_{s_1}=5+\\delta\\cdot 1\\ge 0\\;\\Rightarrow\\;\\delta\\ge-5',
      note:'Row $z$ first gets $-\\delta$ under $x_1$. Clearing it adds $\\delta$ times the row of $x_1$. That row holds $1$ under $s_1$ and $0$ under $a_1$. So $\\bar c_{s_1}$ moves and $\\bar c_{a_1}=M+10$ stays. A larger $c_1$ only raises $\\bar c_{s_1}$, so $c_1$ has no upper bound.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'ok', head:'Range', html:'$(2,2)$ stays optimal for every $c_1\\ge10$. $z^{*}$ changes with $c_1$, but the plan does not.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'$c_1$ drops from $15$ to $12$.<div class="nsep"></div>Is $(2,2)$ still optimal?',
        ask:{key:'m4-sens-obj', choices:['Yes','No'], answer:0,
          why:'$12\\ge10$. The new value is $z^{*}=12(2)+10(2)=44$.'}}]}
  ]}
]},

{ id:'m4-algos', module:'M4', nav:'LP algorithms', title:'Linear programming algorithms',
  objective:'Name the main algorithms solvers use for linear programs.',
  keywords:'revised simplex dual simplex network simplex interior point barrier algorithm',
  src:'CH4 s.20–21', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:EB5},
  {t:'title', text:'Linear programming algorithms'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>{ const a = P.Axes(SZ({xr:[0,4.8], yr:[0,4.8]}));
        const R = [{a:[1,0], rel:'<=', b:2}, {a:[0,1], rel:'<=', b:3}, {a:[1,1], rel:'<=', b:4}];
        a.region(R.concat(SIGN)); R.forEach(c => a.constraint(c, {}));
        path(a, [[0,0],[2,0],[2,2]]);
        const f = v => v.toFixed(2), pts = [[0.35,0.4],[0.95,0.75],[1.45,1.15],[1.78,1.55],[1.96,1.88]].map(p => [a.sx(p[0]), a.sy(p[1])]);
        a.raw(`<path d="M${pts.map(p => f(p[0]) + ',' + f(p[1])).join('L')}" fill="none" stroke="${P.COL.objective}" stroke-width="3" stroke-dasharray="8 6" stroke-linecap="round"/>`);
        pts.forEach((p, i) => { if(i) a.obstacle(pts[i-1], p, 3); });
        a.note(0.9, 0.75, '\\text{interior}', {tex:true, anchor:'end', dx:-6, dy:-10, color:P.COL.ink, fs:15});
        a.note(1, 0, '\\text{simplex}', {tex:true, anchor:'middle', dy:-14, color:P.COL.ink, fs:15});
        a.vertex(2, 2, {kind:'opt', label:'(2,2)', dx:12, dy:-12});
        return a.svg(); },
      caption:'The simplex method walks along edges from corner to corner (solid). An interior-point method cuts through the inside of the region (dashed).'}
  ], right:[
    {t:'note', kind:'def', head:'Simplex variants', html:'Revised simplex keeps $B^{-1}$, not the whole tableau. Dual simplex keeps row $0$ optimal and repairs feasibility. Network simplex works on graphs.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Interior point', html:'An interior-point method takes a few expensive steps through the inside of the region. It suits very large models.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A model is solved again after one right-hand side changes.<div class="nsep"></div>Which method can restart from the old basis?',
        ask:{key:'m4-algos', choices:['dual simplex','interior point'], answer:0,
          why:'The old basis keeps row $0$ optimal. Dual simplex repairs the right-hand side from there.'}}]}
  ]}
]},

{ id:'m4-practice', module:'M4', nav:'Solvers in practice', title:'Solvers in practice',
  objective:'Describe what a solver does before, during and after the simplex iterations.',
  keywords:'presolve scaling warm start crash basis IIS infeasible subset modeling language',
  src:'CH4 s.18, s.22–23', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:EB5},
  {t:'title', text:'Solvers in practice'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>{ const it = [], W = 132, H = 54, xs = [12, 216, 420], ys = [40, 150, 260];
        const box = (x, y, L) => it.push({t:'box', x, y, w:W, h:H, label:L, tex:true, fs:16});
        box(xs[0], ys[0], '\\text{model}'); box(xs[1], ys[0], '\\text{presolve}'); box(xs[2], ys[0], '\\text{scale}');
        box(xs[2], ys[1], '\\text{simplex or IPM}'); box(xs[1], ys[1], '\\text{postsolve}'); box(xs[0], ys[1], '\\text{report}');
        box(xs[2], ys[2], '\\text{IIS}');
        it.push({t:'arrow', x1:xs[0]+W, y1:ys[0]+H/2, x2:xs[1], y2:ys[0]+H/2});
        it.push({t:'arrow', x1:xs[1]+W, y1:ys[0]+H/2, x2:xs[2], y2:ys[0]+H/2});
        it.push({t:'arrow', x1:xs[2]+W/2, y1:ys[0]+H, x2:xs[2]+W/2, y2:ys[1]});
        it.push({t:'arrow', x1:xs[2], y1:ys[1]+H/2, x2:xs[1]+W, y2:ys[1]+H/2});
        it.push({t:'arrow', x1:xs[1], y1:ys[1]+H/2, x2:xs[0]+W, y2:ys[1]+H/2});
        it.push({t:'arrow', x1:xs[2]+W/2, y1:ys[1]+H, x2:xs[2]+W/2, y2:ys[2]});
        it.push({t:'text', x:xs[2]+W/2 - 12, y:ys[2]-8, label:'\\text{if infeasible}', tex:true, fs:15, anchor:'end'});
        return P.blocks({w:570, h:330, items:it}); },
      caption:'A solver reduces and scales the model, runs simplex or an interior-point method (IPM), then maps the answer back. An infeasible model gets an IIS.'}
  ], right:[
    {t:'note', kind:'def', head:'Around the iterations', html:'Presolve removes redundant rows and fixed variables. Scaling evens out coefficient sizes. A warm start reuses an earlier basis.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Irreducible infeasible subset', html:'An IIS is a set of constraints that cannot hold together, while removing any one of them makes the rest feasible. It need not be the shortest such set.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The infeasible variant has rows $x_1\\le2$, $x_2\\le3$, $x_1+x_2\\ge6$.<div class="nsep"></div>How many rows form its IIS?',
        ask:{key:'m4-practice', choices:['$2$','$3$'], answer:1,
          why:'Any two of the rows can hold together. Only all three conflict.'}}]}
  ]}
]},

/* ---------------------------------------------------------------- 4.6 ---- */
{ id:'m4-quick', module:'M4', nav:'Quick check', title:'Quick check',
  objective:'Check the module ideas with six short predictions.',
  keywords:'quick check predict surplus artificial phase I infeasible big-M negative right-hand side',
  budget:'a set of six prediction cards. The questions carry no figure',
  slide:true, steps:0, blocks:[
  {t:'eyebrow', text:'Module 4 · Quick check'},
  {t:'title', text:'Quick check'},
  {t:'grid', cols:3, gap:'22px 20px', style:'flex:1;grid-auto-rows:1fr;padding-bottom:8px', items:[
    [{t:'note', kind:'def', head:'A $\\ge$ row', html:'The row $x_1+4x_2\\ge8$ gets, in equation form,',
      ask:{key:'m4-qc0', choices:['a slack','a surplus and an artificial'], answer:1,
        why:'The surplus is subtracted. The artificial gives the row a basic variable.'}}],
    [{t:'note', kind:'def', head:'Minimization', html:'$\\min z=2x_1-x_2$ is solved as',
      ask:{key:'m4-qc1', choices:['$\\max\\,(-z)=-2x_1+x_2$','$\\max\\,(-z)=2x_1-x_2$'], answer:0,
        why:'Every coefficient changes sign.'}}],
    [{t:'note', kind:'def', head:'End of Phase I', html:'Phase I is optimal with $W=0$ and no artificial basic. Next,',
      ask:{key:'m4-qc2', choices:['Phase II starts','the program is infeasible'], answer:0,
        why:'$W=0$ means a feasible corner was found.'}}],
    [{t:'note', kind:'def', head:'Infeasible', html:'Phase I is optimal with $W=3$. The program is',
      ask:{key:'m4-qc3', choices:['infeasible','unbounded'], answer:0,
        why:'Some artificial stays positive at the best Phase I point.'}}],
    [{t:'note', kind:'def', head:'Big-M entering', html:'Row $0$ holds $-2M+5$ and $-M-10$. The entering column is the one with',
      ask:{key:'m4-qc4', choices:['$-2M+5$','$-M-10$'], answer:0,
        why:'The $M$ part decides: $-2<-1$.'}}],
    [{t:'note', kind:'def', head:'Negative RHS', html:'$x_1-3x_2\\le-6$ becomes',
      ask:{key:'m4-qc5', choices:['$-x_1+3x_2\\ge6$','$-x_1+3x_2\\le6$'], answer:0,
        why:'Multiplying by $-1$ flips the inequality.'}}]
  ]}
]},

{ id:'m4-synth', module:'M4', nav:'Summary', title:'Module 4 summary',
  objective:'Collect the results this module carries forward.',
  keywords:'summary phase I phase II big-M infeasible sensitivity recall',
  dark:true, steps:0, blocks:[
  {t:'eyebrow', text:'Module 4 · Summary'},
  {t:'title', text:'Module 4 summary'},
  {t:'raw', html:()=>RECALL.deck('m4', [
    {q:'How is a minimization solved?', glyph:GL.conv,
     a:'As $\\max(-z)$, with every objective coefficient negated. The plan is the same, and $z^{*}$ is minus the final RHS of row $-z$.'},
    {q:'What does a $\\ge$ row get?', glyph:GL.conv,
     a:'A surplus, subtracted, and an artificial variable. An equality row gets only an artificial. A $\\le$ row gets a slack.'},
    {q:'What does a negative right-hand side need?', glyph:GL.conv,
     a:'Multiply the row by $-1$ and reverse its inequality. Then convert it like any other row.'},
    {q:'Why add artificial variables?', glyph:GL.art,
     a:'To give each equality and $\\ge$ row a basic variable at the start. A point is feasible only when every artificial is $0$.'},
    {q:'What does Phase I solve?', glyph:GL.ph1,
     a:'$\\min W$, the sum of the artificials, as $\\max(-W)$. Row $-W$ is made proper by subtracting the artificial rows.'},
    {q:'How does Phase I end?', glyph:GL.inf,
     a:'At its optimum. $W=0$ gives a feasible corner. $W>0$ proves the program infeasible.'},
    {q:'How does Phase II start?', glyph:GL.ph2,
     a:'Drop row $-W$ and the artificial columns, keep row $z$ and the basis, and pivot as usual.'},
    {q:'How is $M$ handled in Big-M?', glyph:GL.bigm,
     a:'As a symbol: every entry is $aM+b$, compared by $a$ first, then $b$. A positive artificial in an optimal tableau means infeasible.'},
    {q:'What is a right-hand-side range?', glyph:GL.sens,
     a:'The values of $b_i$ for which the optimal basis stays feasible. Inside it $z^{*}$ changes by the shadow price per unit.'},
    {q:'Which algorithms do solvers use?', glyph:GL.algo,
     a:'Revised and dual simplex, network simplex, and interior-point methods, with presolve and scaling around them.'}
  ], {cols:2})}
]},

/* ---------------------------------------------------------------- lab ---- */
{ id:'m4-lab-phase', module:'M4', nav:'Laboratory {lab} · Phase I, Phase II and Big-M', title:'Laboratory {lab} · Phase I, Phase II and Big-M',
  objective:'Run Phase I and Phase II, or the Big-M method, one pivot at a time, and watch the basic solutions on the figure.',
  keywords:'laboratory two-phase big-M stepper artificial phase I phase II infeasible minimization negative right-hand side',
  slide:true, steps:0, blocks:[
  {t:'eyebrow', text:EB4},
  {t:'title', text:'Laboratory {lab} · Phase I, Phase II and Big-M'},
  {t:'lab', id:'P4'}
]},

/* ---------------------------------------------------------------- code ---- */
{ id:'m4-code-convert', module:'M4', nav:'Code · Conversions', title:'Conversions in code',
  objective:'Solve converted models in PuLP and compare them with the original form.',
  keywords:'code python pulp minimization equality greater than negative right-hand side',
  slide:true, steps:0, budget:'a code page: the program prints its own result', blocks:[
  {t:'eyebrow', text:'Module 4 · Conversions in code'},
  {t:'title', text:'Conversions in code'},
  {t:'raw', html:()=>CODEBANK.page('m4-code-convert')}
]},
{ id:'m4-code-phase1', module:'M4', nav:'Code · Phase I', title:'Phase I in code',
  objective:'State the Phase I problem in PuLP and follow its tableau with exact fractions.',
  keywords:'code python pulp phase I artificial variables W',
  slide:true, steps:0, budget:'a code page: the program prints its own result', blocks:[
  {t:'eyebrow', text:'Module 4 · Phase I in code'},
  {t:'title', text:'Phase I in code'},
  {t:'raw', html:()=>CODEBANK.page('m4-code-phase1')}
]},
{ id:'m4-code-phase2', module:'M4', nav:'Code · Phase II', title:'Phase II and infeasibility in code',
  objective:'Finish two-phase runs in code and read an infeasible status.',
  keywords:'code python pulp phase II infeasible status',
  slide:true, steps:0, budget:'a code page: the program prints its own result', blocks:[
  {t:'eyebrow', text:'Module 4 · Phase II and infeasibility in code'},
  {t:'title', text:'Phase II and infeasibility in code'},
  {t:'raw', html:()=>CODEBANK.page('m4-code-phase2')}
]},
{ id:'m4-code-bigm', module:'M4', nav:'Code · Big-M', title:'The Big-M method in code',
  objective:'Keep M symbolic in code and see what a numeric M does.',
  keywords:'code python big-M symbolic pairs numeric M wrong optimum',
  slide:true, steps:0, budget:'a code page: the program prints its own result', blocks:[
  {t:'eyebrow', text:'Module 4 · The Big-M method in code'},
  {t:'title', text:'The Big-M method in code'},
  {t:'raw', html:()=>CODEBANK.page('m4-code-bigm')}
]},
{ id:'m4-code-sens', module:'M4', nav:'Code · Sensitivity', title:'Sensitivity in code',
  objective:'Measure shadow prices and ranges by solving the model again.',
  keywords:'code python pulp sensitivity shadow price range right-hand side objective coefficient',
  slide:true, steps:0, budget:'a code page: the program prints its own result', blocks:[
  {t:'eyebrow', text:'Module 4 · Sensitivity in code'},
  {t:'title', text:'Sensitivity in code'},
  {t:'raw', html:()=>CODEBANK.page('m4-code-sens')}
]}

];
window.SCENES_M4 = SC;
})();
