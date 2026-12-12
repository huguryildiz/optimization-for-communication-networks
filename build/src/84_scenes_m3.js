/* ==========================================================================
   Module 3 — The Simplex Method.

   The running model of Module 2 carries on: max z = 15x1 + 10x2 with
   x1 <= 2, x2 <= 3, x1 + x2 <= 4. Module 2 found its optimum (2,2), z* = 50,
   by drawing. Here slack variables turn it into equations, a corner becomes a
   basic feasible solution, and the simplex method walks (0,0) -> (2,0) ->
   (2,2) by pivoting a tableau. Section 3.3 closes with a three-variable
   program, max 20x1 + 30x2 + 40x3, run pivot by pivot on its polyhedron
   (a ratio tie, a degenerate pivot, a slack entering, optimum
   (160/3, 280/3, 0) with z* = 11600/3). The special cases use small models of their
   own: a tie for entering (10x1 + 10x2), a degenerate corner
   (3x1 + x2 <= 6), an unbounded region and multiple optima.

   Every teaching scene is a slide (DESIGN.md): one figure on the left, two to
   four cards on the right, a prediction card headed Given on each slide. A
   tableau is a real table (PLOT.TAB.html), never a picture; it is not a card.
   Sections 3.1 to 3.4 each close on a code page; 3.3 also holds the
   laboratory.

   The machine-readable side: a scene that solves a model carries `checks`
   (model, stated answer, and for a tableau scene the stated tableaux in
   `tabs`). verify/verify_m3.py re-solves each model with exact fractions and
   recomputes every tableau. The tableaux on the page are drawn from the same
   `tabs` data, so the page and the check cannot drift apart.
   ========================================================================== */
(function(){
const P = PLOT;

/* ---- the models of this module ---------------------------------------- */
const SIGN = [{a:[-1,0], rel:'<=', b:0}, {a:[0,-1], rel:'<=', b:0}];
const MIXR = [{a:[1,0], rel:'<=', b:2}, {a:[0,1], rel:'<=', b:3}, {a:[1,1], rel:'<=', b:4}];
/* the drawn lines of the traffic mix, with their labels */
const MIXD = [
  {a:[1,0], rel:'<=', b:2, d:{label:'x_1\\le 2', at:[2,4.45], dx:8}},
  {a:[0,1], rel:'<=', b:3, d:{label:'x_2\\le 3', at:[3.6,3], dy:-9}},
  {a:[1,1], rel:'<=', b:4, d:{label:'x_1+x_2\\le 4', at:[3.2,0.8], dx:14}}
];
const DEGR = [{a:[1,0], rel:'<=', b:2}, {a:[0,1], rel:'<=', b:3}, {a:[3,1], rel:'<=', b:6}];
const UNBR = [{a:[-1,1], rel:'<=', b:1}, {a:[1,-2], rel:'<=', b:2}];
const MODEL = (c, cons) => ({sense:'max', c, cons:cons.map(({a, rel, b}) => ({a, rel, b}))});
const COLS3 = ['x_1','x_2','s_1','s_2','s_3'], COLS2 = ['x_1','x_2','s_1','s_2'];

/* ---- the tableaux the slides print ------------------------------------
   One entry per tableau, row 0 first. `e` is the entering column and `l`
   the leaving basic variable of the pivot that follows it. */
const TMIX = [
  {B:['s_1','s_2','s_3'], z:'-15 -10 0 0 0 | 0', R:['1 0 1 0 0 | 2','0 1 0 1 0 | 3','1 1 0 0 1 | 4'], e:'x_1', l:'s_1'},
  {B:['x_1','s_2','s_3'], z:'0 -10 15 0 0 | 30', R:['1 0 1 0 0 | 2','0 1 0 1 0 | 3','0 1 -1 0 1 | 2'], e:'x_2', l:'s_3'},
  {B:['x_1','s_2','x_2'], z:'0 0 5 0 10 | 50', R:['1 0 1 0 0 | 2','0 0 1 1 -1 | 1','0 1 -1 0 1 | 2']}];
/* the same model with x2 entering first */
const TMIX2 = [
  {B:['s_1','s_2','s_3'], z:'-15 -10 0 0 0 | 0', R:['1 0 1 0 0 | 2','0 1 0 1 0 | 3','1 1 0 0 1 | 4'], e:'x_2', l:'s_2'},
  {B:['s_1','x_2','s_3'], z:'-15 0 0 10 0 | 30', R:['1 0 1 0 0 | 2','0 1 0 1 0 | 3','1 0 0 -1 1 | 1'], e:'x_1', l:'s_3'},
  {B:['s_1','x_2','x_1'], z:'0 0 0 -5 15 | 45', R:['0 0 1 1 -1 | 1','0 1 0 1 0 | 3','1 0 0 -1 1 | 1'], e:'s_2', l:'s_1'},
  {B:['s_2','x_2','x_1'], z:'0 0 5 0 10 | 50', R:['0 0 1 1 -1 | 1','0 1 -1 0 1 | 2','1 0 1 0 0 | 2']}];
/* max 10x1 + 10x2 on the traffic-mix region, then the alternative optimum */
const TTIE = [
  {B:['s_1','s_2','s_3'], z:'-10 -10 0 0 0 | 0', R:['1 0 1 0 0 | 2','0 1 0 1 0 | 3','1 1 0 0 1 | 4'], e:'x_1', l:'s_1'},
  {B:['x_1','s_2','s_3'], z:'0 -10 10 0 0 | 20', R:['1 0 1 0 0 | 2','0 1 0 1 0 | 3','0 1 -1 0 1 | 2'], e:'x_2', l:'s_3'},
  {B:['x_1','s_2','x_2'], z:'0 0 0 0 10 | 40', R:['1 0 1 0 0 | 2','0 0 1 1 -1 | 1','0 1 -1 0 1 | 2'], e:'s_1', l:'s_2'},
  {B:['x_1','s_1','x_2'], z:'0 0 0 0 10 | 40', R:['1 0 0 -1 1 | 1','0 0 1 1 -1 | 1','0 1 0 1 0 | 3']}];
/* the degenerate corner: 3x1 + x2 <= 6 replaces the capacity row */
const TDEG = [
  {B:['s_1','s_2','s_3'], z:'-15 -10 0 0 0 | 0', R:['1 0 1 0 0 | 2','0 1 0 1 0 | 3','3 1 0 0 1 | 6'], e:'x_1', l:'s_1'},
  {B:['x_1','s_2','s_3'], z:'0 -10 15 0 0 | 30', R:['1 0 1 0 0 | 2','0 1 0 1 0 | 3','0 1 -3 0 1 | 0'], e:'x_2', l:'s_3'},
  {B:['x_1','s_2','x_2'], z:'0 0 -15 0 10 | 30', R:['1 0 1 0 0 | 2','0 0 3 1 -1 | 3','0 1 -3 0 1 | 0'], e:'s_1', l:'s_2'},
  {B:['x_1','s_1','x_2'], z:'0 0 0 5 5 | 45', R:['1 0 0 -1/3 1/3 | 1','0 0 1 1/3 -1/3 | 1','0 1 0 1 0 | 3']}];
/* the unbounded model: max x1 + x2, -x1 + x2 <= 1, x1 - 2x2 <= 2 */
const TUNB = [
  {B:['s_1','s_2'], z:'-1 -1 0 0 | 0', R:['-1 1 1 0 | 1','1 -2 0 1 | 2'], e:'x_1', l:'s_2'},
  {B:['s_1','x_1'], z:'0 -3 0 1 | 2', R:['0 -1 1 1 | 3','1 -2 0 1 | 2'], e:'x_2'}];

/* ---- the three-variable program ------------------------------------------
   max 20x1 + 30x2 + 40x3 with three <= rows. Its run takes four pivots: a tie
   in the first ratio test leaves s2 basic at 0, so the second pivot is
   degenerate, and a slack enters in the fourth. */
const R3 = [{a:[1,2,3], rel:'<=', b:240}, {a:[1,1,2], rel:'<=', b:160}, {a:[2,1,1], rel:'<=', b:200}];
const COLS6 = ['x_1','x_2','x_3','s_1','s_2','s_3'];
const T3 = [
  {B:['s_1','s_2','s_3'], z:'-20 -30 -40 0 0 0 | 0', R:['1 2 3 1 0 0 | 240','1 1 2 0 1 0 | 160','2 1 1 0 0 1 | 200'], e:'x_3', l:'s_1'},
  {B:['x_3','s_2','s_3'], z:'-20/3 -10/3 0 40/3 0 0 | 3200', R:['1/3 2/3 1 1/3 0 0 | 80','1/3 -1/3 0 -2/3 1 0 | 0','5/3 1/3 0 -1/3 0 1 | 120'], e:'x_1', l:'s_2'},
  {B:['x_3','x_1','s_3'], z:'0 -10 0 0 20 0 | 3200', R:['0 1 1 1 -1 0 | 80','1 -1 0 -2 3 0 | 0','0 2 0 3 -5 1 | 120'], e:'x_2', l:'s_3'},
  {B:['x_3','x_1','x_2'], z:'0 0 0 15 -5 5 | 3800', R:['0 0 1 -1/2 3/2 -1/2 | 20','1 0 0 -1/2 1/2 1/2 | 60','0 1 0 3/2 -5/2 1/2 | 60'], e:'s_2', l:'x_3'},
  {B:['s_2','x_1','x_2'], z:'0 0 10/3 40/3 0 10/3 | 11600/3', R:['0 0 2/3 -1/3 1 -1/3 | 40/3','1 0 -1/3 -1/3 0 2/3 | 160/3','0 1 5/3 2/3 0 -1/3 | 280/3']}];
const ANS3 = {x:['160/3','280/3',0], z:'11600/3'};
/* its seven corners, its eleven edges, the faces seen from the viewing
   direction, and the corner of each tableau (the degenerate pivot keeps V2).
   verify_m3.py enumerates the corners and edges again from R3. */
const V3D = {V1:['60','60','20'], V2:['0','0','80'], V3:['160/3','280/3','0'], V4:['0','120','0'],
             V5:['80','0','40'], V6:['100','0','0'], V7:['0','0','0']};
const E3D = [['V7','V2'],['V7','V4'],['V7','V6'],['V2','V4'],['V2','V1'],['V2','V5'],
             ['V4','V3'],['V3','V1'],['V3','V6'],['V1','V5'],['V5','V6']];
const F3D = [['V7','V6','V5','V2'], ['V2','V4','V3','V1'], ['V2','V1','V5'], ['V3','V6','V5','V1']];
const PATH3 = ['V7','V2','V2','V1','V3'];
/* the record of the polyhedron that verify_m3.py reads */
const POLY3 = {label:'polyhedron', model:{sense:'max', c:[20,30,40], cons:R3}, ans:ANS3,
  text:{model:false, x:false, z:false}, verts:V3D, edges:E3D, path:PATH3};

/* A tableau block: the table typed by md() when the slide is drawn. `drop`
   hides the entering marks, for a tableau shown before its choice is made. */
const tab = (t, o = {}) => ({t:'raw', html:() => RENDER.md(P.TAB.html(Object.assign({cols:o.cols || COLS3}, t,
  o.drop ? {e:null, l:null} : {}), {label:o.label || 'Simplex tableau', cls:o.cls}))});
/* the row operations of the pivot that follows tableau t, as TeX */
const ops = (t, cols) => P.TAB.opsTeX(Object.assign({cols:cols || COLS3}, t));
/* the machine-readable record of a run of tableaux */
const RUN = (label, c, cons, tabs, ans, cols, text) => ({label, model:MODEL(c, cons), ans,
  cols:cols || COLS3, tabs, text:Object.assign({model:false}, text || {})});

/* ---- figures ------------------------------------------------------------ */
const SZ = o => Object.assign({w:560, h:440, pad:{l:52, r:30, t:24, b:44},
  xlabel:'x_1', ylabel:'x_2', xstep:1, ystep:1}, o);
/* One region figure. o: {xr, yr, rows (feasibility), draw (lines drawn),
   verts:[{p, kind, label,…}], path:[[x,y],…], path2 (dashed), raw(a)} */
function lp(o){
  const a = P.Axes(SZ(Object.assign({xr:o.xr||[0,4.8], yr:o.yr||[0,4.8]}, o.axes||{})));
  const rows = o.rows || MIXR;
  a.region(rows.concat(SIGN));
  (o.draw || MIXD).forEach(c => a.constraint(c, c.d || {}));
  /* a path of corners in the iterate role: solid, or dashed for a second path */
  const path = (pts, dash) => { for(let i = 1; i < pts.length; i++){
    if(dash){ const f = v=>v.toFixed(2);
      a.raw(`<line x1="${f(a.sx(pts[i-1][0]))}" y1="${f(a.sy(pts[i-1][1]))}" x2="${f(a.sx(pts[i][0]))}" y2="${f(a.sy(pts[i][1]))}"
        stroke="${P.COL.iterate}" stroke-width="4" stroke-dasharray="9 7" stroke-linecap="round" opacity=".85"/>`);
      a.obstacle([a.sx(pts[i-1][0]), a.sy(pts[i-1][1])], [a.sx(pts[i][0]), a.sy(pts[i][1])], 3); }
    else a.edge(pts[i-1], pts[i], {color:P.COL.iterate, width:5, opacity:.8}); } };
  if(o.path) path(o.path, false);
  if(o.path2) path(o.path2, true);
  if(o.edge) a.edge(o.edge[0], o.edge[1]);
  if(o.raw) o.raw(a);
  (o.verts||[]).forEach(v => a.vertex(v.p[0], v.p[1], v));
  return a.svg();
}
/* a traffic-mix figure with a given path and the current corner */
const V = (p, label, kind, x) => Object.assign({p, label, kind}, x || {});

/* 3.1 — the five corners and the edges that join them */
function figCorners(){
  return lp({verts:[V([0,0],'(0,0)'), V([2,0],'(2,0)'), V([2,2],'(2,2)','current'), V([1,3],'(1,3)'), V([0,3],'(0,3)', null, {dx:14, dy:20})],
    raw: a => { a.edge([2,0],[2,2],{color:P.COL.iterate, width:5, opacity:.8}); a.edge([2,2],[1,3],{color:P.COL.iterate, width:5, opacity:.8}); }});
}
/* the search: frame k shows the first k moves */
function figSearch(f){
  const k = Math.round(f||0), pts = [[0,0],[2,0],[2,2]].slice(0, k+1), zs = [0,30,50];
  return lp({path:pts, verts:pts.map((p,i) => i === pts.length-1
    ? V(p, k === 2 ? 'z^{*}=50' : `z=${zs[i]}`, k === 2 ? 'opt' : 'current')
    : V(p, `z=${zs[i]}`))});
}
/* a slack is the unused part of a limit, drawn at the plan (1,1) */
function figSlack(){
  return lp({raw: a => {
    const f = v=>v.toFixed(2), seg = (p, q) => a.raw(`<line x1="${f(a.sx(p[0]))}" y1="${f(a.sy(p[1]))}" x2="${f(a.sx(q[0]))}" y2="${f(a.sy(q[1]))}"
      stroke="${P.COL.ink}" stroke-width="2.2" stroke-dasharray="5 4"/>`);
    seg([1,1],[2,1]); seg([1,1],[1,3]);
    a.note(1.5, 1, 's_1=1', {tex:true, anchor:'middle', dy:24, color:P.COL.ink, fs:16});
    a.note(1, 2, 's_3=2', {tex:true, anchor:'end', dx:-10, color:P.COL.ink, fs:16}); },
    verts:[V([1,1],'(1,1)','current',{dx:-12, dy:16, anchor:'end'})]});
}
/* each edge of the region is one variable at zero */
function figZeroEdges(){
  const draw = [
    {a:[1,0], rel:'<=', b:2, d:{label:'s_1=0', at:[2,4.45], dx:8}},
    {a:[0,1], rel:'<=', b:3, d:{label:'s_2=0', at:[3.6,3], dy:-9}},
    {a:[1,1], rel:'<=', b:4, d:{label:'s_3=0', at:[3.2,0.8], dx:14}}];
  return lp({draw, raw: a => { a.note(0, 1.8, 'x_1=0', {tex:true, dx:10, color:P.COL.ink, fs:16});
    a.note(1.1, 0, 'x_2=0', {tex:true, dy:-12, color:P.COL.ink, fs:16}); }});
}
/* a corner is two variables at zero: (2,2) has s1 = s3 = 0 */
function figBasic(){
  return lp({verts:[V([2,2],'s_1=s_3=0','current'), V([0,0],'x_1=x_2=0',null,{dx:14, dy:-14})]});
}
/* every crossing of two of the five lines; the infeasible ones are hollow */
function figCross(){
  return lp({xr:[0,4.8], yr:[0,4.8], verts:[
    V([0,0],null), V([2,0],null), V([2,2],null), V([1,3],null), V([0,3],null),
    V([2,3],'(2,3)','hollow',{dx:12, dy:-12}), V([4,0],'(4,0)','hollow',{dx:-10, dy:-14, anchor:'end'}),
    V([0,4],'(0,4)','hollow',{dx:14, dy:4})]});
}
/* 3.2 — the two directions out of the origin, with their rates */
function figRates(){
  return lp({raw: a => { a.arrow([0,0],[1,0],{len:120, label:'+15\\text{ per unit}', dx:-30, dy:-16});
    a.arrow([0,0],[0,1],{len:120, label:'+10\\text{ per unit}', dx:10, dy:4}); },
    verts:[V([0,0],'z=0','current',{dx:14, dy:-30})]});
}
/* the whole first move along each edge, with its gain */
function figGain(){
  return lp({path:[[0,0],[2,0]], path2:[[0,0],[0,3]],
    verts:[V([0,0],'z=0','current',{dx:14, dy:-14}), V([2,0],'z=30',null,{dx:12, dy:-12}), V([0,3],'z=30',null,{dx:14, dy:20})]});
}
/* x1 grows from the origin: s1 hits 0 at 2, s3 would hit 0 at 4 */
function figRay(){
  return lp({path:[[0,0],[2,0]], raw: a => a.arrow([2,0],[1,0],{len:60, color:P.COL.iterate}),
    verts:[V([0,0],'x_1=0','current',{dx:14, dy:-30}), V([2,0],'s_1=0',null,{dx:12, dy:-14}),
           V([4,0],'s_3=0','hollow',{dx:-10, dy:-14, anchor:'end'})]});
}
/* x2 grows from (2,0): s3 hits 0 at x2 = 2, s2 would at x2 = 3 */
function figRay2(){
  return lp({path:[[0,0],[2,0],[2,2]], verts:[V([2,0],'z=30',null,{dx:12, dy:-12}),
    V([2,2],'s_3=0','current'), V([2,3],'s_2=0','hollow',{dx:12, dy:-12})]});
}
/* 3.3 — the traffic-mix path up to corner k */
function figIter(k, opt){
  const pts = [[0,0],[2,0],[2,2]].slice(0, k+1), zs = [0,30,50];
  return lp({path:pts, verts:pts.map((p,i) => i === k
    ? V(p, opt ? 'z^{*}=50' : `z=${zs[i]}`, opt ? 'opt' : 'current')
    : V(p, `z=${zs[i]}`))});
}
/* the capacity grown to 5: the optimum moves to (2,3) */
function figShadow(){
  const draw = MIXD.slice(0,2).concat([{a:[1,1], rel:'<=', b:5, d:{label:'x_1+x_2\\le 5', at:[3.8,1.2], dx:12}}]);
  return lp({rows:[MIXR[0], MIXR[1], {a:[1,1], rel:'<=', b:5}], draw,
    raw: a => a.constraint({a:[1,1], rel:'<=', b:4}, {dash:'6 5', color:P.COL.muted, ticks:false}),
    verts:[V([2,2],'z=50',null,{dx:12, dy:14}), V([2,3],'z^{*}=60','opt')]});
}
/* the x2-first path: four corners, three pivots */
function figPath2(){
  return lp({path:[[0,0],[0,3],[1,3],[2,2]], verts:[V([0,0],'z=0',null,{dx:14, dy:-14}), V([0,3],'z=30',null,{dx:14, dy:20}),
    V([1,3],'z=45',null,{dx:6, dy:-14}), V([2,2],'z^{*}=50','opt')]});
}
/* 3.4 — a tie for entering: two paths to the same optimum */
function figTie(){
  return lp({path:[[0,0],[2,0],[2,2]], path2:[[0,0],[0,3],[1,3]],
    verts:[V([0,0],'z=0',null,{dx:14, dy:-14}), V([2,0],'z=20',null,{dx:12, dy:-12}), V([0,3],'z=30',null,{dx:14, dy:20}),
           V([2,2],'z^{*}=40','opt'), V([1,3],'z^{*}=40','opt',{dx:6, dy:-16})]});
}
/* the degenerate corner (2,0): three lines meet there */
const DEGD = [
  {a:[1,0], rel:'<=', b:2, d:{label:'x_1\\le 2', at:[2,4.45], dx:8}},
  {a:[0,1], rel:'<=', b:3, d:{label:'x_2\\le 3', at:[3.6,3], dy:-9}},
  {a:[3,1], rel:'<=', b:6, d:{label:'3x_1+x_2\\le 6', at:[0.4,4.8], dx:14}}];
function figDeg(k){
  const pts = [[0,0],[2,0],[2,0],[1,3]].slice(0, (k == null ? 1 : k) + 1);
  const last = pts[pts.length-1], fin = k === 3;
  return lp({rows:DEGR, draw:DEGD, path:pts,
    verts:[V([0,0],'z=0',null,{dx:14, dy:-14}), V(last, fin ? 'z^{*}=45' : (last[0] === 2 ? 'z=30' : 'z=0'), fin ? 'opt' : 'current', {dx:-12, dy:-14, anchor:'end'})]
      .concat(fin ? [V([2,0],'z=30',null,{dx:-12, dy:-14, anchor:'end'})] : [])});
}
/* a cycle of degenerate bases: the basis changes and z does not */
function figCycle(){
  const R = 108, cx = 280, cy = 168, n = 6, it = [];
  const at = k => [cx + R*1.55*Math.cos(-Math.PI/2 + 2*Math.PI*k/n), cy + R*Math.sin(-Math.PI/2 + 2*Math.PI*k/n)];
  for(let k = 0; k < n; k++){ const [x, y] = at(k);
    it.push({t:'box', x:x-38, y:y-22, w:76, h:44, label:`B_${k+1}`, tex:true, fs:17}); }
  for(let k = 0; k < n; k++){ const [x1, y1] = at(k), [x2, y2] = at((k+1)%n), L = Math.hypot(x2-x1, y2-y1),
      ux = (x2-x1)/L, uy = (y2-y1)/L, sx = 46*Math.abs(ux) + 26*Math.abs(uy), f = v => +v.toFixed(1);
    it.push({t:'arrow', x1:f(x1+ux*sx), y1:f(y1+uy*sx), x2:f(x2-ux*sx), y2:f(y2-uy*sx)}); }
  it.push({t:'text', x:cx, y:cy-6, label:'z=30\\ \\text{at every basis}', tex:true, fs:16, anchor:'middle'});
  it.push({t:'text', x:cx, y:cy+22, label:'\\text{same corner}', tex:true, fs:15, anchor:'middle'});
  return P.blocks({w:560, h:340, items:it});
}
/* the unbounded region and the ray the simplex method finds */
const UNBD = [{a:[-1,1], rel:'<=', b:1, d:{label:'-x_1+x_2\\le 1', at:[1.1,2.1], dx:-12, anchor:'end'}},
              {a:[1,-2], rel:'<=', b:2, d:{label:'x_1-2x_2\\le 2', at:[4.6,1.3], dy:18, anchor:'end'}}];
function figUnb(){
  return lp({xr:[0,5], yr:[0,4], rows:UNBR, draw:UNBD, path:[[0,0],[2,0]],
    raw: a => a.arrow([2,0],[2,1],{len:110, label:'z\\to\\infty', dx:10, dy:-4}),
    verts:[V([0,0],'z=0',null,{dx:12, dy:-14}), V([2,0],'z=2','current',{dx:-8, dy:-16, anchor:'end'})]});
}
/* multiple optima: the whole edge from (2,2) to (1,3) is optimal */
function figMult(){
  return lp({edge:[[2,2],[1,3]], path:[[0,0],[2,0],[2,2]],
    verts:[V([2,2],'(2,2)','opt'), V([1,3],'(1,3)','opt',{dx:6, dy:-16}), V([0,0],'z=0',null,{dx:14, dy:-14})]});
}

/* 3.3 — the polyhedron of the three-variable program in a fixed oblique
   projection: x1 runs down to the right, x2 to the right and x3 up. The
   faces seen from the front are a green wash, the one edge behind them is
   dashed. k is the tableau the search is at (0 to 4): the path so far is
   drawn in the iterate role, the current corner ringed, the optimum a star. */
const fr3 = s => { const t = String(s).split('/'); return t[1] ? +t[0]/+t[1] : +t[0]; };
const PR3 = p => [110 + 2.7*(0.5*p[0] + 0.9*p[1]), 300 + 2.7*(0.35*p[0] - 0.28*p[1] - p[2])];
/* where each corner name sits: [dx, dy, anchor] */
const LAB3 = {V1:[0,38,'mid'], V2:[-16,8,'end'], V3:[16,8,'start'], V4:[-4,-18,'mid'],
              V5:[-16,40,'mid'], V6:[-14,24,'end'], V7:[-16,8,'end']};
function fig3(k){
  const C = P.COL, S = P.labelScale(), W = 560, f = v => v.toFixed(1), g = [], L = [];
  const at = id => PR3(V3D[id].map(fr3));
  const line = (p, q, col, w, dash) => g.push(`<line x1="${f(p[0])}" y1="${f(p[1])}" x2="${f(q[0])}" y2="${f(q[1])}"`
    + ` stroke="${col}" stroke-width="${w}" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`);
  /* the three axes, from the corner on each axis out past the polyhedron
     (inside it they are edges), with a head and a name */
  [[[100,0,0], [118,0,0], 'x_1', [14,22]], [[0,120,0], [0,145,0], 'x_2', [12,8]], [[0,0,80], [0,0,100], 'x_3', [12,10]]].forEach(([from, tip, nm, d]) => {
    const o = PR3(from), q = PR3(tip), n = Math.hypot(q[0]-o[0], q[1]-o[1]), ux = (q[0]-o[0])/n, uy = (q[1]-o[1])/n;
    line(o, [q[0]-ux*8, q[1]-uy*8], C.muted, 1.4);
    g.push(`<path d="M${f(q[0])},${f(q[1])}L${f(q[0]-ux*12-uy*5)},${f(q[1]-uy*12+ux*5)}L${f(q[0]-ux*12+uy*5)},${f(q[1]-uy*12-ux*5)}Z" fill="${C.muted}"/>`);
    L.push(P.texName(nm, {xLeft:q[0]+d[0], baseline:q[1]+d[1], size:18, color:C.ink, figW:W}));
  });
  /* the faces seen from the front, then the edges: the edge behind them dashed */
  F3D.forEach(fc => g.push(`<polygon points="${fc.map(id => at(id).map(f).join(',')).join(' ')}" fill="${C.regionWash}" stroke="none"/>`));
  E3D.forEach(([u, v]) => { const back = u === 'V7' && v === 'V4';
    line(at(u), at(v), back ? C.muted : C.constraint, back ? 1.6 : 2.2, back ? '6 5' : null); });
  /* the path of the search up to tableau k */
  const path = PATH3.slice(0, k + 1);
  for(let i = 1; i < path.length; i++) if(path[i] !== path[i-1]) line(at(path[i-1]), at(path[i]), C.iterate, 5.5);
  /* the corners: the current one ringed, the optimum a star once it is reached */
  Object.keys(V3D).forEach(id => {
    const [X, Y] = at(id), cur = id === path[path.length-1], opt = cur && k === 4;
    if(opt){ const pts = [];
      for(let i = 0; i < 10; i++){ const t = -Math.PI/2 + i*Math.PI/5, r = i % 2 ? 4.4*S : 10*S; pts.push(f(X + r*Math.cos(t)) + ',' + f(Y + r*Math.sin(t))); }
      g.push(`<polygon points="${pts.join(' ')}" fill="${C.objective}" stroke="${C.ink}" stroke-width="1.2" stroke-linejoin="round"/>`); }
    else if(cur) g.push(`<circle cx="${f(X)}" cy="${f(Y)}" r="${f(10*S)}" fill="none" stroke="${C.iterate}" stroke-width="2.6"/>`
      + `<circle cx="${f(X)}" cy="${f(Y)}" r="${f(4.8*S)}" fill="${C.iterate}"/>`);
    else g.push(`<circle cx="${f(X)}" cy="${f(Y)}" r="${f(4.6*S)}" fill="${C.ink}" stroke="${C.plate}" stroke-width="1.3"/>`);
    const [dx, dy, an] = LAB3[id], nm = id.replace('V', 'V_{') + '}';
    const pos = an === 'end' ? {xRight:X+dx} : an === 'mid' ? {xMid:X+dx} : {xLeft:X+dx};
    L.push(P.texName(nm, Object.assign({baseline:Y+dy, size:17, color:cur ? (opt ? C.ink : C.iterate) : C.ink, figW:W}, pos)));
  });
  return `<svg viewBox="0 0 ${W} 440" xmlns="http://www.w3.org/2000/svg" role="img" font-family="Inter,-apple-system,sans-serif"`
    + ` aria-label="The feasible polyhedron of the three-variable program with corners V1 to V7; the search is at ${path[path.length-1]}">${g.join('')}${L.join('')}</svg>`;
}

/* ---- the recall deck's sketches (dark-theme tokens, summary is navy) ---- */
const GL = {
  slack:'<svg viewBox="0 0 92 44"><path d="M10,38H82M10,38V6M66,6V40" stroke="#8FB8DC" stroke-width="1.6" fill="none"/><path d="M34,22H66" stroke="#E6E2D9" stroke-width="1.6" stroke-dasharray="4 3"/><circle cx="34" cy="22" r="3.6" fill="#AC99DC"/></svg>',
  basis:'<svg viewBox="0 0 92 44"><polygon points="8,38 56,38 56,20 36,8 8,8" fill="rgba(130,194,123,.25)" stroke="#8FB8DC" stroke-width="1.4"/><circle cx="56" cy="20" r="6" fill="none" stroke="#AC99DC" stroke-width="2"/><circle cx="56" cy="20" r="2.4" fill="#AC99DC"/></svg>',
  path:'<svg viewBox="0 0 92 44"><polygon points="8,38 56,38 56,20 36,8 8,8" fill="rgba(130,194,123,.25)"/><path d="M8,38H56V20" stroke="#AC99DC" stroke-width="3" fill="none"/></svg>',
  ratio:'<svg viewBox="0 0 92 44"><path d="M8,30H84" stroke="#A9B0B8" stroke-width="1.4"/><path d="M8,30H50" stroke="#AC99DC" stroke-width="3"/><path d="M50,14V40M74,14V40" stroke="#8FB8DC" stroke-width="1.6"/></svg>',
  table:'<svg viewBox="0 0 92 44"><rect x="6" y="4" width="80" height="36" fill="none" stroke="#A9B0B8" stroke-width="1.2"/><path d="M6,13H86M22,4V40M70,4V40" stroke="#A9B0B8" stroke-width="1.2"/><circle cx="38" cy="22" r="6" fill="none" stroke="#AC99DC" stroke-width="2"/></svg>',
  stop:'<svg viewBox="0 0 92 44"><polygon points="8,38 56,38 56,20 36,8 8,8" fill="rgba(130,194,123,.25)" stroke="#8FB8DC" stroke-width="1.4"/><path d="M56,13l2.2,4.6 5,.6-3.7,3.4 1,5-4.5-2.5-4.5,2.5 1-5-3.7-3.4 5-.6z" fill="#E5B255"/></svg>',
  deg:'<svg viewBox="0 0 92 44"><path d="M20,40L60,4M40,40V4M14,40H84" stroke="#8FB8DC" stroke-width="1.6"/><circle cx="40" cy="22" r="5" fill="none" stroke="#AC99DC" stroke-width="2"/></svg>',
  unb:'<svg viewBox="0 0 92 44"><polygon points="8,40 30,40 88,14 88,4 30,4 8,20" fill="rgba(130,194,123,.25)"/><path d="M30,40l44,-22" stroke="#E5B255" stroke-width="2"/><path d="M80,15l-8,-1 3,6z" fill="#E5B255"/></svg>',
  tie:'<svg viewBox="0 0 92 44"><polygon points="8,38 56,38 56,20 36,8 8,8" fill="rgba(130,194,123,.25)" stroke="#8FB8DC" stroke-width="1.4"/><path d="M36,8L56,20" stroke="#E5B255" stroke-width="5" stroke-linecap="round"/></svg>'
};

const EB1 = 'Module 3 · Corners and basic feasible solutions', EB2 = 'Module 3 · Entering variable and minimum-ratio test',
      EB3 = 'Module 3 · The simplex tableau', EB4 = 'Module 3 · Ties, degeneracy and unboundedness';

const SC = [

/* ---------------------------------------------------------------- 3.0 ---- */
{ id:'m3-open', module:'M3', nav:'Module 3 opening', title:'The Simplex Method',
  objective:'Name what the module covers.',
  keywords:'module 3 overview simplex method',
  dark:true, steps:0, blocks:[
  {t:'eyebrow', text:'Module 3 · The Simplex Method'},
  {t:'title', level:1, text:'The Simplex Method'},
  {t:'lede', text:'The simplex method starts at a corner of the feasible region and moves to a better neighbouring corner until no neighbour is better.'},
  /* two results of the module on the left; on the right a figure of the
     module, which playOpener() in 90_app.js draws in on arrival */
  {t:'cols', ratio:'c-6-6', vcenter:true, left:[
    {t:'stack', style:'--ts:1.6;gap:34px', items:[
    {t:'note', kind:'warn', head:'Result 1', html:'<span style="color:var(--graphite)">The simplex method moves from a feasible corner to an adjacent corner with a larger $z$. It stops when no adjacent corner is better.</span>'},
    {t:'note', kind:'warn', head:'Result 2', html:'<span style="color:var(--graphite)">The minimum-ratio test picks the leaving variable, so every pivot keeps the solution feasible.</span>'}
    ]}
  ], right:[
    {t:'fig', svg:()=>figIter(2, true)}
  ]}
]},

/* ---------------------------------------------------------------- 3.1 ---- */
{ id:'m3-corners', module:'M3', nav:'Corner points', title:'Corner points and adjacent corners',
  objective:'Define corner points, feasible corners and adjacent corners.',
  keywords:'corner point feasible corner adjacent corner edge vertex',
  src:'CH3 s.4–5', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:EB1},
  {t:'title', text:'Corner points and adjacent corners'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figCorners,
      caption:'The two thick edges join $(2,2)$ to its adjacent corners $(2,0)$ and $(1,3)$.'}
  ], right:[
    {t:'note', kind:'def', head:'Corner point', html:'A point where two constraint lines cross. A corner that satisfies every constraint is a feasible corner.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Adjacent corners', html:'Two feasible corners are adjacent when one edge of the region joins them. They share one active constraint line.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The corners $(0,0)$ and $(2,2)$ of the traffic-mix region.<div class="nsep"></div>Are they adjacent?',
        ask:{key:'m3-corners', choices:['Yes','No'], answer:1,
          why:'No edge joins them. They share no constraint line.'}}]}
  ]}
]},

{ id:'m3-properties', module:'M3', nav:'Three properties', title:'Three properties of linear programs',
  objective:'State the three facts the simplex method rests on.',
  keywords:'three properties corner optimum adjacent finite corners termination',
  src:'CH3 s.6, s.9', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:EB1},
  {t:'title', text:'Three properties of linear programs'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figIter(2, true),
      caption:'$(2,2)$ beats both of its adjacent corners, $z=30$ at $(2,0)$ and $z=45$ at $(1,3)$. So it is optimal.'}
  ], right:[
    {t:'note', kind:'def', head:'Three properties', html:'<ol class="steps"><li>If an optimum exists, some feasible corner is optimal.</li><li>A feasible corner no worse than its adjacent corners is optimal.</li><li>There are only finitely many corners.</li></ol>'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'ok', head:'Properties 2 and 3', html:'If $P$ beat $V$, the direction $V\\to P$ is a non-negative mix of the edge directions at $V$. So $z$ rises along one edge: to a better neighbour, or without end.<div class="nsep"></div>A corner is fixed by $n$ of the $m$ boundary lines, so there are at most $\\binom{m}{n}$.'},
      {t:'note', kind:'warn', head:'Consequence', html:'A search that moves only between adjacent corners, always improving $z$, stops after finitely many moves.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'At $(1,3)$, $z=45$. Its adjacent corners give $z=30$ and $z=50$.<div class="nsep"></div>Is $(1,3)$ optimal?',
        ask:{key:'m3-properties', choices:['Yes','No'], answer:1,
          why:'The adjacent corner $(2,2)$ gives $50>45$.'}}]}
  ]}
]},

{ id:'m3-search', module:'M3', nav:'The simplex idea', title:'The simplex idea',
  objective:'Describe the simplex method as a walk between adjacent corners.',
  keywords:'simplex idea start origin move adjacent corner improve stop phase',
  src:'CH3 s.7–8', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:EB1},
  {t:'title', text:'The simplex idea'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, frames:{labels:['start at $(0,0)$','move to $(2,0)$','move to $(2,2)$: stop']},
      svg:v=>figSearch(v ? v.frame : 0),
      caption:'Start at the origin. Each move follows an edge to a better corner. At $(2,2)$ no adjacent corner is better.'}
  ], right:[
    {t:'note', kind:'def', head:'Method', html:'<ol class="steps"><li>Start at a feasible corner. In standard form the origin is one.</li><li>Move to an adjacent corner with a larger $z$.</li><li>Stop when no adjacent corner is better.</li></ol>'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Two tasks', html:'Finding a first feasible corner is Phase I, treated in Module 4. Moving to better corners is Phase II, the subject here.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The walk $(0,0)\\to(2,0)\\to(2,2)$ with $z=15x_1+10x_2$.<div class="nsep"></div>How much does $z$ grow on the second move?',
        ask:{key:'m3-search', choices:['$20$','$30$','$50$'], answer:0,
          why:'$z$ goes from $30$ to $50$, a gain of $20$.'}}]}
  ]}
]},

{ id:'m3-slack', module:'M3', nav:'Slack variables', title:'Slack variables',
  objective:'Turn each inequality into an equation with a slack variable.',
  keywords:'slack variable unused capacity inequality equation non-negative',
  src:'CH3 s.10–11', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:EB1},
  {t:'title', text:'Slack variables'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figSlack,
      caption:'At the plan $(1,1)$ one unit of video demand is unused, $s_1=1$, and two units of link capacity, $s_3=2$.'}
  ], right:[
    {t:'note', kind:'def', head:'Slack variable', html:'The unused part of a $\\le$ limit. Adding it turns the inequality into an equation, and the slack must be at least $0$.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Link capacity', tex:'x_1+x_2\\le 4\\quad\\Longleftrightarrow\\quad x_1+x_2+s_3=4,\\ \\ s_3\\ge 0'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The plan $(1,1)$ and the data limit $x_2+s_2=3$.<div class="nsep"></div>What is $s_2$?',
        ask:{key:'m3-slack', choices:['$1$','$2$','$3$'], answer:1,
          why:'$s_2=3-x_2=3-1=2$.'}}]}
  ]}
]},

{ id:'m3-equations', module:'M3', nav:'The model as equations', title:'The model as equations',
  objective:'Write the running model with slack variables and read each edge as one variable at zero.',
  keywords:'augmented model equation form slack variables edges zero',
  src:'CH3 s.10–14', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:EB1},
  {t:'title', text:'The model as equations'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figZeroEdges,
      caption:'Each edge of the region is the line where one of the five variables is $0$.'}
  ], right:[
    {t:'eq', label:'Equation form', tex:'\\begin{aligned}\\max\\ z&=15x_1+10x_2\\\\x_1+s_1&=2\\\\x_2+s_2&=3\\\\x_1+x_2+s_3&=4\\\\x_1,x_2,s_1,s_2,s_3&\\ge 0\\end{aligned}'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Reading an edge', html:'On the line $x_1=2$ the video limit is used up, so $s_1=0$. Each slack is $0$ exactly on its own line.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A plan on the edge $x_1+x_2=4$.<div class="nsep"></div>Which variable is $0$ there?',
        ask:{key:'m3-equations', choices:['$s_1$','$s_2$','$s_3$'], answer:2,
          why:'$s_3=4-x_1-x_2=0$ on that line.'}}]}
  ]}
]},

{ id:'m3-basic', module:'M3', nav:'Basic and nonbasic variables', title:'Basic and nonbasic variables',
  objective:'Count the degrees of freedom and split the variables into basic and nonbasic.',
  keywords:'basic variable nonbasic variable degrees of freedom basis corner',
  src:'CH3 s.12–15', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:EB1},
  {t:'title', text:'Basic and nonbasic variables'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figBasic,
      caption:'Setting two variables to $0$ picks two lines, and their crossing is a corner: $s_1=s_3=0$ gives $(2,2)$.'}
  ], right:[
    {t:'eq', label:'Degrees of freedom', tex:'\\mathrm{df}=\\underbrace{5}_{\\text{variables}}-\\underbrace{3}_{\\text{equations}}=2',
      note:'The simplex method sets $\\mathrm{df}$ variables to $0$ and solves the equations for the rest.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Basis', html:'The variables set to $0$ are nonbasic. The others are basic: one for each equation. This split is the basis.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'At $(2,2)$ the nonbasic variables are $s_1$ and $s_3$.<div class="nsep"></div>What is the basic variable $s_2$?',
        ask:{key:'m3-basic', choices:['$0$','$1$','$3$'], answer:1,
          why:'$s_2=3-x_2=3-2=1$.'}}]}
  ]}
]},

{ id:'m3-bfs', module:'M3', nav:'Basic feasible solutions', title:'Basic feasible solutions',
  objective:'Tell a basic feasible solution from a basic solution that is not feasible.',
  keywords:'basic solution basic feasible solution BFS infeasible crossing negative',
  src:'CH3 s.12', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:EB1},
  {t:'title', text:'Basic feasible solutions'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figCross,
      caption:'Every crossing is a basic solution. The five filled ones are feasible. The three hollow ones make some variable negative.'}
  ], right:[
    {t:'note', kind:'def', head:'Basic feasible solution', html:'A basic solution whose variables are all at least $0$. It is a feasible corner.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'A basic solution that is not feasible', tex:'\\begin{aligned}s_1=s_2=0&\\;\\Rightarrow\\;x_1=2,\\ x_2=3\\\\s_3&=4-2-3=-1<0\\end{aligned}'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Set $x_2=0$ and $s_3=0$.<div class="nsep"></div>Is the basic solution feasible?',
        ask:{key:'m3-bfs', choices:['Yes','No'], answer:1,
          why:'$x_1=4$, so $s_1=2-4=-2<0$.'}}]}
  ]}
]},

{ id:'m3-ex-bfs', module:'M3', nav:'Worked example · listing basic solutions', title:'Worked example: listing basic solutions',
  objective:'List every basic solution of the running model and keep the feasible ones.',
  keywords:'worked example basic solutions list pairs nonbasic feasible corners ten',
  src:'CH3 s.12–14', slide:true, steps:2, checks:[{label:'corners', model:MODEL([15,10], MIXR),
    ans:{x:[2,2], z:50, corners:[[0,0],[0,3],[1,3],[2,0],[2,2]]}, text:{model:false}}], blocks:[
  {t:'eyebrow', text:EB1},
  {t:'title', text:'Worked example: listing basic solutions'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figCross,
      caption:'The eight crossings of the table. The five feasible ones are the corners $(0,0)$, $(2,0)$, $(2,2)$, $(1,3)$ and $(0,3)$.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'The traffic-mix equations. Choose two nonbasic variables in every way.<div class="nsep"></div>How many choices are there?',
      ask:{key:'m3-ex-bfs', choices:['$5$','$8$','$10$'], answer:2,
        why:'Two of five variables: $\\binom{5}{2}=10$ choices.'}},
    {t:'reveal', at:1, items:[
      {t:'raw', html:()=>RENDER.md(`<div class="tab-scroll"><table class="tableau sm"><thead><tr><th>Nonbasic</th><th>Point</th><th>Verdict</th><th>Nonbasic</th><th>Point</th><th>Verdict</th></tr></thead><tbody>
        <tr><td>$x_1,x_2$</td><td>$(0,0)$</td><td>feasible</td><td>$x_2,s_3$</td><td>$(4,0)$</td><td>$s_1=-2$</td></tr>
        <tr><td>$x_1,s_1$</td><td colspan="2">no point: parallel</td><td>$s_1,s_2$</td><td>$(2,3)$</td><td>$s_3=-1$</td></tr>
        <tr><td>$x_1,s_2$</td><td>$(0,3)$</td><td>feasible</td><td>$s_1,s_3$</td><td>$(2,2)$</td><td>feasible</td></tr>
        <tr><td>$x_1,s_3$</td><td>$(0,4)$</td><td>$s_2=-1$</td><td>$s_2,s_3$</td><td>$(1,3)$</td><td>feasible</td></tr>
        <tr><td>$x_2,s_1$</td><td>$(2,0)$</td><td>feasible</td><td>$x_2,s_2$</td><td colspan="2">no point: parallel</td></tr></tbody></table></div>`)}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'ok', head:'Solution', html:'Eight choices give a point and five are feasible. The corner $(2,2)$ is the best, with $z=50$ there. Listing grows fast, so the simplex method visits only a few.'}]}
  ]}
]},

/* ---------------------------------------------------------------- 3.2 ---- */
{ id:'m3-enter', module:'M3', nav:'The entering variable', title:'The entering variable',
  objective:'Pick the nonbasic variable that raises z fastest.',
  keywords:'entering variable rate objective coefficient most negative reduced cost',
  src:'CH3 s.16–17', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:EB2},
  {t:'title', text:'The entering variable'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figRates,
      caption:'From the origin, $z$ grows by $15$ per unit along the $x_1$ edge and by $10$ per unit along the $x_2$ edge.'}
  ], right:[
    {t:'note', kind:'def', head:'Entering variable', html:'The nonbasic variable that is raised from $0$. It enters the basis. The usual rule picks the largest rate of gain in $z$.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Rate at the origin', tex:'z=15x_1+10x_2\\quad\\Rightarrow\\quad x_1\\ \\text{enters, rate }15',
        note:'Raising $x_1$ frees the constraint $x_1\\ge0$. The move runs along the $x_1$-axis.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'At the origin, $z=2x_1+7x_2$.<div class="nsep"></div>Which variable enters?',
        ask:{key:'m3-enter', choices:['$x_1$','$x_2$'], answer:1,
          why:'Its rate $7$ is larger than $2$.'}}]}
  ]}
]},

{ id:'m3-rate', module:'M3', nav:'Rate, not total gain', title:'The rate, not the total gain',
  objective:'See that the entering rule compares rates, not the total gain of a move.',
  keywords:'rate total gain entering rule greedy not total common error',
  src:'CH3 s.16–17', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:EB2},
  {t:'title', text:'The rate, not the total gain'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figGain,
      caption:'The $x_1$ move (solid) stops at $2$ and gains $30$. The $x_2$ move (dashed) runs to $3$ and also gains $30$.'}
  ], right:[
    {t:'eq', label:'Gain of each first move', tex:'\\begin{aligned}x_1\\ \\text{enters:}\\quad 15\\times2&=30\\\\x_2\\ \\text{enters:}\\quad 10\\times3&=30\\end{aligned}'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'err', head:'Common error', html:'Reading the rule as “the largest total gain”. It picks the largest rate, $15$. Here the two total gains are equal, so they could not decide.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Either choice leads to an optimum.<div class="nsep"></div>Does the choice change $z^{*}$?',
        ask:{key:'m3-rate', choices:['Yes','No'], answer:1,
          why:'Both paths end at $z^{*}=50$. Only the number of moves can differ.'}}]}
  ]}
]},

{ id:'m3-ratio', module:'M3', nav:'Step length', title:'Step length of the entering variable',
  objective:'Find how far the entering variable grows before a basic variable reaches zero.',
  keywords:'leaving variable how far basic variable reaches zero binding constraint',
  src:'CH3 s.18', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:EB2},
  {t:'title', text:'Step length of the entering variable'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figRay,
      caption:'As $x_1$ grows, $s_1$ reaches $0$ at $x_1=2$. The point $x_1=4$, where $s_3$ would reach $0$, is outside the region.'}
  ], right:[
    {t:'eq', label:'Basic variables as $x_1$ grows', tex:'\\begin{aligned}s_1&=2-x_1\\ge0&&\\Rightarrow x_1\\le 2\\\\s_2&=3&&\\text{no limit}\\\\s_3&=4-x_1\\ge0&&\\Rightarrow x_1\\le 4\\end{aligned}',
      note:'$x_2$ stays nonbasic at $0$. Every basic variable must stay at least $0$.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Leaving variable', html:'The basic variable that reaches $0$ first, here $s_1$. It leaves the basis and becomes nonbasic.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Suppose $x_1$ were raised to $3$.<div class="nsep"></div>Which basic variable goes negative?',
        ask:{key:'m3-ratio', choices:['$s_1$','$s_2$','$s_3$'], answer:0,
          why:'$s_1=2-3=-1$, while $s_3=4-3=1$.'}}]}
  ]}
]},

{ id:'m3-mrt', module:'M3', nav:'Minimum-ratio test', title:'Minimum-ratio test',
  objective:'State the minimum-ratio test and its rule for zero and negative entries.',
  keywords:'minimum ratio test MRT pivot column positive entries zero negative no limit',
  src:'CH3 s.18–19', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:EB2},
  {t:'title', text:'Minimum-ratio test'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figRay,
      caption:'The ratios $2/1=2$ and $4/1=4$ are the two stopping points on the $x_1$-axis. The smaller one wins.'}
  ], right:[
    {t:'eq', label:'Minimum-ratio test', tex:'\\theta=\\min_{i\\,:\\,a_{iq}>0}\\ \\frac{b_i}{a_{iq}}',
      note:'$q$ is the entering column and $b_i$ the current right-hand side of row $i$. The row that attains $\\theta$ leaves.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'err', head:'Common error', html:'Taking a ratio over a zero or negative entry. Such a row puts no limit on the entering variable. A ratio of $0$ over a positive entry does count.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'An entering column $(2,0,-1)$ with right-hand sides $(6,4,3)$.<div class="nsep"></div>Which row leaves?',
        ask:{key:'m3-mrt', choices:['Row $1$','Row $2$','Row $3$'], answer:0,
          why:'Only row $1$ has a positive entry: $6/2=3$.'}}]}
  ]}
]},

{ id:'m3-ex-mrt', module:'M3', nav:'Worked example · the second move', title:'Worked example: the second move',
  objective:'Run the entering rule and the ratio test at the corner (2,0).',
  keywords:'worked example second move corner ratio test x2 enters s3 leaves',
  src:'CH3 s.16–19', slide:true, steps:3, checks:[{label:'move', model:MODEL([15,10], MIXR), ans:{x:[2,2], z:50}, text:{model:false}}], blocks:[
  {t:'eyebrow', text:EB2},
  {t:'title', text:'Worked example: the second move'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figRay2,
      caption:'From $(2,0)$ the move goes up. $s_3$ reaches $0$ at $x_2=2$, before $s_2$ would at $x_2=3$.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'At $(2,0)$ the basis is $\\{x_1,s_2,s_3\\}$ and $z=30+10x_2-15s_1$.<div class="nsep"></div>Which variable enters?',
      ask:{key:'m3-ex-mrt', choices:['$x_2$','$s_1$'], answer:0,
        why:'Only $x_2$ has a positive rate, $+10$. Raising $s_1$ lowers $z$.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step · ratio test', tex:'\\begin{aligned}x_1&=2&&\\text{no limit}\\\\s_2&=3-x_2&&\\Rightarrow x_2\\le 3\\\\s_3&=2-x_2&&\\Rightarrow x_2\\le 2\\end{aligned}'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'ok', head:'Solution', html:'$s_3$ leaves at $x_2=2$. The new corner is $(2,2)$ with $z=30+10(2)=50$.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'def', head:'Check', html:'At $(2,2)$: $2\\le2$, $2\\le3$ and $2+2=4\\le4$. The slacks are $s_1=0$, $s_2=1$, $s_3=0$.'}]}
  ]}
]},

{ id:'m3-swap', module:'M3', nav:'Swapping the basis', title:'Swapping basic and nonbasic variables',
  objective:'See one move as one swap between the basic and nonbasic sets.',
  keywords:'swap basis entering leaving adjacent corner one variable changes',
  src:'CH3 s.15, s.18', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:EB2},
  {t:'title', text:'Swapping basic and nonbasic variables'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figIter(2, false),
      caption:'Each move swaps one pair of variables. Two moves take the basis from the origin to $(2,2)$.'}
  ], right:[
    {t:'eq', label:'Bases along the path', tex:'\\begin{aligned}(0,0):&\\ \\{s_1,s_2,s_3\\}\\\\(2,0):&\\ \\{x_1,s_2,s_3\\}\\\\(2,2):&\\ \\{x_1,s_2,x_2\\}\\end{aligned}'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'One swap', html:'The entering variable joins the basis and the leaving variable drops out. Adjacent corners differ in exactly this one pair.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The move from $(2,0)$ to $(2,2)$.<div class="nsep"></div>Which variable left the basis?',
        ask:{key:'m3-swap', choices:['$s_1$','$s_2$','$s_3$'], answer:2,
          why:'$s_3$ was basic at $(2,0)$ and is nonbasic at $(2,2)$.'}}]}
  ]}
]},

/* ---------------------------------------------------------------- 3.3 ---- */
{ id:'m3-tableau', module:'M3', nav:'The simplex tableau', title:'The simplex tableau',
  objective:'Write the running model as its first tableau.',
  keywords:'simplex tableau row 0 objective row reduced costs RHS basic column',
  src:'CH3 s.20–21', slide:true, steps:2, checks:[RUN('start', [15,10], MIXR, TMIX.slice(0,1), {x:[2,2], z:50}, null, {x:false})], blocks:[
  {t:'eyebrow', text:EB3},
  {t:'title', text:'The simplex tableau'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figIter(0, false),
      caption:'The first tableau describes the origin: $x_1=x_2=0$, the slacks hold the whole capacity, and $z=0$.'}
  ], right:[
    {t:'eq', label:'Row $0$', tex:'z-15x_1-10x_2=0',
      note:'The objective is moved to the left. Row $0$ then holds the reduced costs $\\bar c_j$.'},
    tab(TMIX[0], {drop:true}),
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Reading the table', html:'Each row is one equation. A column holds the coefficients of one variable. RHS holds the right-hand sides.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The first tableau of the traffic mix.<div class="nsep"></div>What is the RHS of row $0$?',
        ask:{key:'m3-tableau', choices:['$0$','$15$','$50$'], answer:0,
          why:'At the origin $z=15(0)+10(0)=0$.'}}]}
  ]}
]},

{ id:'m3-proper', module:'M3', nav:'Proper form', title:'Proper form',
  objective:'Read the basic feasible solution from a tableau in proper form.',
  keywords:'proper form unit column basic variable read solution RHS',
  src:'CH3 s.21', slide:true, steps:2, checks:[RUN('start', [15,10], MIXR, TMIX.slice(0,1), {x:[2,2], z:50}, null, {x:false, z:false})], blocks:[
  {t:'eyebrow', text:EB3},
  {t:'title', text:'Proper form'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figIter(0, false),
      caption:'Read off the tableau: $x_1=x_2=0$, $s_1=2$, $s_2=3$, $s_3=4$. This is the corner $(0,0)$.'}
  ], right:[
    {t:'note', kind:'def', head:'Proper form', html:'Each row has one basic variable. Its column is $1$ in that row and $0$ in every other row, row $0$ included.'},
    tab(TMIX[0], {drop:true}),
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Reading the solution', html:'A basic variable equals the RHS of its row. A nonbasic variable is $0$. Row $0$ gives $z$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The tableau above.<div class="nsep"></div>What is $s_3$?',
        ask:{key:'m3-proper', choices:['$0$','$2$','$4$'], answer:2,
          why:'$s_3$ is basic in row $3$, whose RHS is $4$.'}}]}
  ]}
]},

{ id:'m3-iter1', module:'M3', nav:'First iteration (1/2)', title:'First iteration (1/2)',
  objective:'Pick the entering column, run the ratio test and mark the pivot element.',
  keywords:'first iteration pivot column pivot row pivot element most negative ratio',
  src:'CH3 s.22–23', slide:true, steps:2, checks:[RUN('iteration 1', [15,10], MIXR, TMIX.slice(0,1), {x:[2,2], z:50}, null, {x:false, z:false})], blocks:[
  {t:'eyebrow', text:EB3},
  {t:'title', text:'First iteration (1/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figRay,
      caption:'The pivot chooses the move: $x_1$ grows along the axis until $s_1$ reaches $0$ at $x_1=2$.'}
  ], right:[
    {t:'note', kind:'def', head:'Method', html:'<ol class="steps"><li>Entering: the most negative entry of row $0$, here $-15$ under $x_1$.</li><li>Ratio test over the positive entries of that column.</li><li>The pivot is where the column meets the leaving row.</li></ol>'},
    tab(TMIX[0]),
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Result', html:'The ratios are $2$ and $4$, and row $2$ has no limit. $s_1$ leaves, and the pivot element is $1$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Suppose the entering column were $x_2$ instead.<div class="nsep"></div>Which variable would leave?',
        ask:{key:'m3-iter1', choices:['$s_1$','$s_2$','$s_3$'], answer:1,
          why:'The ratios are $3/1=3$ and $4/1=4$, and row $1$ has no limit.'}}]}
  ]}
]},

{ id:'m3-iter1-b', module:'M3', nav:'First iteration (2/2)', title:'First iteration (2/2)',
  objective:'Pivot on the chosen element with row operations and read the new corner.',
  keywords:'row operations pivot Gauss-Jordan new tableau corner (2,0) z 30',
  src:'CH3 s.22–24', slide:true, steps:2, checks:[RUN('iteration 1', [15,10], MIXR, TMIX.slice(0,2), {x:[2,2], z:50}, null, {x:false, z:false})], blocks:[
  {t:'eyebrow', text:EB3},
  {t:'title', text:'First iteration (2/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figIter(1, false),
      caption:'After the pivot the tableau describes the corner $(2,0)$ with $z=30$.'}
  ], right:[
    {t:'eq', label:'Step · row operations', tex:ops(TMIX[0]),
      note:'Divide the pivot row by the pivot element. Then clear the pivot column in every other row.'},
    {t:'reveal', at:1, items:[ tab(TMIX[1], {drop:true}) ]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The new tableau.<div class="nsep"></div>Is it optimal?',
        ask:{key:'m3-iter1-b', choices:['Yes','No'], answer:1,
          why:'Row $0$ still has $-10$ under $x_2$.'}}]}
  ]}
]},

{ id:'m3-iter2', module:'M3', nav:'Second iteration', title:'Second iteration',
  objective:'Run the second pivot of the traffic-mix tableau.',
  keywords:'second iteration x2 enters s3 leaves ratio 3 2 row operations',
  src:'CH3 s.24–26', slide:true, steps:2, checks:[RUN('iteration 2', [15,10], MIXR, TMIX.slice(0,3), {x:[2,2], z:50})], blocks:[
  {t:'eyebrow', text:EB3},
  {t:'title', text:'Second iteration'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figRay2,
      caption:'$x_2$ enters at $(2,0)$. $s_3$ reaches $0$ at $x_2=2$, so the move ends at $(2,2)$.'}
  ], right:[
    tab(TMIX[1]),
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step · row operations', tex:ops(TMIX[1]),
        note:'$x_2$ enters with $-10$. The ratios are $3$ and $2$, so $s_3$ leaves and the pivot is $1$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The pivot row is row $3$, with RHS $2$.<div class="nsep"></div>What is the new $z$?',
        ask:{key:'m3-iter2', choices:['$40$','$50$','$60$'], answer:1,
          why:'Row $0$ gains $10\\times2=20$: $30+20=50$.'}}]}
  ]}
]},

{ id:'m3-optimal', module:'M3', nav:'The optimal tableau', title:'The optimal tableau',
  objective:'Recognize an optimal tableau and read the optimal solution from it.',
  keywords:'optimal tableau stop no negative row 0 read solution x* z* 50',
  src:'CH3 s.27–28', slide:true, steps:2, checks:[RUN('final', [15,10], MIXR, TMIX, {x:[2,2], z:50}, null, {model:false})], blocks:[
  {t:'eyebrow', text:EB3},
  {t:'title', text:'The optimal tableau'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figIter(2, true),
      caption:'Two pivots took the search from $(0,0)$ to $(2,2)$, the optimum found by drawing in Module 2.'}
  ], right:[
    tab(TMIX[2]),
    {t:'reveal', at:1, items:[
      {t:'eq', key:true, result:true, label:'Key result · optimality test', tex:'\\begin{aligned}z&=z^{*}-\\textstyle\\sum_{j\\ \\text{nonbasic}}\\bar c_j x_j\\\\\\bar c_j\\ge 0\\ \\text{for every } j&\\;\\Rightarrow\\;z\\le z^{*}\\end{aligned}',
        note:'Row $0$ reads $z+5s_1+10s_3=50$, so $z=50-5s_1-10s_3$. A move raises a nonbasic variable from $0$, and that cannot raise $z$. Here $\\mathbf x^{*}=(2,2)$ and $z^{*}=50$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The optimal tableau.<div class="nsep"></div>Which constraint has unused capacity?',
        ask:{key:'m3-optimal', choices:['$x_1\\le2$','$x_2\\le3$','$x_1+x_2\\le4$'], answer:1,
          why:'Its slack $s_2=1$ is basic and positive.'}}]}
  ]}
]},

{ id:'m3-reading', module:'M3', nav:'Reading row 0', title:'Reading row 0 of the optimal tableau',
  objective:'Read the gain of one more unit of a resource from row 0.',
  keywords:'shadow price row 0 slack column value extra unit capacity sensitivity',
  src:'CH3 s.3, s.27', slide:true, steps:2, checks:[{label:'capacity 5', model:MODEL([15,10], [MIXR[0], MIXR[1], {a:[1,1], rel:'<=', b:5}]),
    ans:{x:[2,3], z:60}, text:{model:false}},
    {label:'video 3', model:MODEL([15,10], [{a:[1,0], rel:'<=', b:3}, MIXR[1], MIXR[2]]),
    ans:{x:[3,1], z:55}, text:{model:false}}], blocks:[
  {t:'eyebrow', text:EB3},
  {t:'title', text:'Reading row 0 of the optimal tableau'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figShadow,
      caption:'With capacity $5$ the optimum moves from $(2,2)$ to $(2,3)$, and $z^{*}$ grows from $50$ to $60$.'}
  ], right:[
    {t:'note', kind:'def', head:'Shadow price', html:'The entry of row $0$ under a slack column. It is the gain in $z^{*}$ from one more unit of that resource.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Capacity $4\\to5$', tex:'\\begin{aligned}z&=50-5s_1-10s_3\\\\s_3&=-1,\\ s_1=0\\\\z&=50+10=60\\ \\text{at }(2,3)\\end{aligned}',
        note:'Row $0$ gives $z$ from the nonbasic variables. One more unit of capacity is the slack $s_3$ taking $-1$, so $z$ rises by the entry $10$. The rule holds while the same basis stays feasible. Module 4 gives the range.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Row $0$ has $5$ under $s_1$. Video demand grows from $2$ to $3$.<div class="nsep"></div>What is the new $z^{*}$?',
        ask:{key:'m3-reading', choices:['$50$','$55$','$65$'], answer:1,
          why:'$50+5=55$, at the corner $(3,1)$.'}}]}
  ]}
]},

{ id:'m3-ex-path', module:'M3', nav:'Worked example · another path (1/3)', title:'Worked example: another entering choice (1/3)',
  objective:'Run the simplex method with x2 entering first: the first pivot.',
  keywords:'worked example another path x2 first pivot s2 leaves (0,3) z 30',
  src:'CH3 s.33', slide:true, steps:2, checks:[RUN('x2 first', [15,10], MIXR, TMIX2, {x:[2,2], z:50}, null, {z:false})], blocks:[
  {t:'eyebrow', text:EB3},
  {t:'title', text:'Worked example: another entering choice (1/3)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figPath2,
      caption:'With $x_2$ first, the walk is $(0,0)\\to(0,3)\\to(1,3)\\to(2,2)$: three pivots instead of two.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'The traffic mix, with $x_2$ entering first.<div class="nsep"></div>Where does the first pivot go?',
      ask:{key:'m3-ex-path', choices:['$(0,3)$','$(0,4)$','$(1,3)$'], answer:0,
        why:'The ratios are $3$ for $s_2$ and $4$ for $s_3$, so $x_2=3$.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 1 · first pivot', tex:ops(TMIX2[0]),
        note:'Any column with a negative entry in row $0$ may enter. This run takes $x_2$. Ratios $3/1=3$ for $s_2$ and $4/1=4$ for $s_3$, so $s_2$ leaves on the pivot $1$.'}]},
    {t:'reveal', at:2, items:[ tab(TMIX2[1], {drop:true}) ]}
  ]}
]},

{ id:'m3-ex-path-b', module:'M3', nav:'Worked example · another path (2/3)', title:'Worked example: another entering choice (2/3)',
  objective:'The second pivot of the run with x2 first.',
  keywords:'worked example another path second pivot x1 enters s3 leaves (1,3) z 45',
  src:'CH3 s.33', slide:true, steps:2, checks:[RUN('x2 first', [15,10], MIXR, TMIX2, {x:[2,2], z:50}, null, {x:false, z:false})], blocks:[
  {t:'eyebrow', text:EB3},
  {t:'title', text:'Worked example: another entering choice (2/3)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figPath2,
      caption:'The second pivot moves from $(0,3)$ to $(1,3)$. The value rises from $30$ to $45$.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'At $(0,3)$ row $0$ holds $-15$ under $x_1$, its only negative entry.<div class="nsep"></div>Which basic variable leaves?',
      ask:{key:'m3-ex-path-b', choices:['$s_1$','$s_3$'], answer:1,
        why:'The ratios are $2/1=2$ for $s_1$ and $1/1=1$ for $s_3$.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 2 · second pivot', tex:ops(TMIX2[1]),
        note:'$x_1$ enters. Row $x_2$ has $0$ under $x_1$, so it gives no bound. Ratios $2/1=2$ for $s_1$ and $1/1=1$ for $s_3$, so $s_3$ leaves on the pivot $1$.'}]},
    {t:'reveal', at:2, items:[ tab(TMIX2[2], {drop:true}) ]}
  ]}
]},

{ id:'m3-ex-path-c', module:'M3', nav:'Worked example · another path (3/3)', title:'Worked example: another entering choice (3/3)',
  objective:'The third pivot, in which a slack variable enters, and a check against the two-pivot path.',
  keywords:'worked example another path third pivot slack enters s2 s1 leaves (2,2) z 50 same optimum',
  src:'CH3 s.33', slide:true, steps:2, checks:[RUN('x2 first', [15,10], MIXR, TMIX2, {x:[2,2], z:50})], blocks:[
  {t:'eyebrow', text:EB3},
  {t:'title', text:'Worked example: another entering choice (3/3)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figPath2,
      caption:'The third pivot reaches $(2,2)$. Row $0$ then has no negative entry: $z^{*}=50$, the same optimum as on the two-pivot path.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'At $(1,3)$ row $0$ holds $-5$ under the slack $s_2$.<div class="nsep"></div>May it enter?',
      ask:{key:'m3-ex-path-c', choices:['Yes','No'], answer:0,
        why:'Any nonbasic variable with a negative entry may enter. Here $x_2$ may then fall below $3$.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 3 · third pivot', tex:ops(TMIX2[2]),
        note:'$s_2$ enters. Ratios $1/1=1$ for $s_1$ and $3/1=3$ for $x_2$, so $s_1$ leaves. Row $x_1$ has $-1$, so it gives no bound.'}]},
    {t:'reveal', at:2, items:[ tab(TMIX2[3]) ]}
  ]}
]},

/* ---- the three-variable program: one scene per pivot ---------------------- */
{ id:'m3-ex-three', module:'M3', nav:'Worked example · three variables (1/6)', title:'Worked example: three variables (1/6)',
  objective:'Set up the first tableau of a three-variable program and run its first ratio test.',
  keywords:'worked example three variables polyhedron first tableau x3 enters ratio tie 80',
  src:'CH3 s.29', slide:true, steps:3, checks:[RUN('three variables', [20,30,40], R3, T3.slice(0,1), ANS3, COLS6, {model:true, x:false, z:false})], blocks:[
  {t:'eyebrow', text:EB3},
  {t:'title', text:'Worked example: three variables (1/6)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>fig3(0),
      caption:'The feasible region is now a solid with seven corners, $V_1$ to $V_7$. The search starts at the origin $V_7$, where $z=0$.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'Maximize $z=20x_1+30x_2+40x_3$ subject to $x_1+2x_2+3x_3\\le240$, $x_1+x_2+2x_3\\le160$, $2x_1+x_2+x_3\\le200$, $x_1,x_2,x_3\\ge0$.<div class="nsep"></div>Find the optimum with the tableau. Which variable enters first?',
      ask:{key:'m3-ex-three', choices:['$x_1$','$x_2$','$x_3$'], answer:2,
        why:'Row $0$ reads $-20$, $-30$, $-40$. The most negative entry is under $x_3$.'}},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Method', html:'Add slacks $s_1,s_2,s_3$ and start at the origin with the slacks basic. Pivot until row $0$ has no negative entry.'}]},
    {t:'reveal', at:2, items:[ tab(T3[0], {cols:COLS6}) ]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'warn', head:'Tie in the ratio test', html:'Rows $s_1$ and $s_2$ both give $80$. Take the upper row: $s_1$ leaves, and the pivot is $3$. Then $s_2$ stays basic with the value $0$.'}]}
  ]}
]},

{ id:'m3-ex-three-b', module:'M3', nav:'Worked example · three variables (2/6)', title:'Worked example: three variables (2/6)',
  objective:'Pivot on the tied row and read the degenerate corner it gives.',
  keywords:'three variables first pivot row operations degenerate basic variable zero ratio 0',
  src:'CH3 s.29–30', slide:true, steps:2, checks:[RUN('three variables', [20,30,40], R3, T3.slice(0,2), ANS3, COLS6, {x:false, z:false})], blocks:[
  {t:'eyebrow', text:EB3},
  {t:'title', text:'Worked example: three variables (2/6)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>fig3(1),
      caption:'$x_3$ grows along its axis until $s_1$ and $s_2$ reach $0$ together, at $V_2=(0,0,80)$ with $z=40\\times80=3200$.'}
  ], right:[
    {t:'eq', label:'Step 1 · row operations', tex:ops(T3[0], COLS6),
      note:'Divide row $1$ by the pivot $3$. Then clear the $x_3$ column in every other row.'},
    {t:'note', kind:'def', head:'Given', html:'After this pivot $s_2$ is still basic.<div class="nsep"></div>What is its value?',
      ask:{key:'m3-ex-three-b', choices:['$0$','$80$','$160$'], answer:0,
        why:'$x_3=80$ and row $2$ gives $s_2=160-2(80)=0$, because rows $1$ and $2$ tied.'}},
    {t:'reveal', at:1, items:[ tab(T3[1], {cols:COLS6}) ]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'warn', head:'Degenerate solution', html:'A basic feasible solution with a basic variable at $0$ is degenerate. Next $x_1$ enters with $-\\tfrac{20}{3}$, and row $s_2$ wins with the ratio $0$.'}]}
  ]}
]},

{ id:'m3-ex-three-c', module:'M3', nav:'Worked example · three variables (3/6)', title:'Worked example: three variables (3/6)',
  objective:'Run a pivot with step length zero: the basis changes and the corner stays.',
  keywords:'three variables degenerate pivot step length zero basis changes z 3200 x2 enters',
  src:'CH3 s.30', slide:true, steps:2, checks:[RUN('three variables', [20,30,40], R3, T3.slice(0,3), ANS3, COLS6, {x:false, z:false})], blocks:[
  {t:'eyebrow', text:EB3},
  {t:'title', text:'Worked example: three variables (3/6)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>fig3(2),
      caption:'$x_1$ enters at the value $0$. The basis changes, but the search stays at $V_2$ with $z=3200$.'}
  ], right:[
    {t:'eq', label:'Step 2 · row operations', tex:ops(T3[1], COLS6),
      note:'The pivot is $\\tfrac13$. The step length is $0$, so $z$ stays $3200$.'},
    {t:'reveal', at:1, items:[ tab(T3[2], {cols:COLS6}) ]},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'err', head:'Common error', html:'Common error: skip a row whose RHS is $0$. Its ratio $0$ is valid when the entry is positive, and it wins.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'$x_2$ enters with $-10$. The ratios are $80$ and $60$, and row $x_1$ has no limit.<div class="nsep"></div>What is the new $z$?',
        ask:{key:'m3-ex-three-c', choices:['$3200$','$3800$','$4000$'], answer:1,
          why:'$z$ grows by $10\\times60=600$: $3200+600=3800$.'}}]}
  ]}
]},

{ id:'m3-ex-three-d', module:'M3', nav:'Worked example · three variables (4/6)', title:'Worked example: three variables (4/6)',
  objective:'Pivot to the corner V1 and see a slack variable enter the basis.',
  keywords:'three variables third pivot s3 leaves z 3800 slack enters s2 ratio 40/3',
  src:'CH3 s.30–31', slide:true, steps:2, checks:[RUN('three variables', [20,30,40], R3, T3.slice(0,4), ANS3, COLS6, {x:false, z:false})], blocks:[
  {t:'eyebrow', text:EB3},
  {t:'title', text:'Worked example: three variables (4/6)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>fig3(3),
      caption:'$x_2$ enters and the search leaves $V_2$ for $V_1=(60,60,20)$, where $z=3800$.'}
  ], right:[
    {t:'eq', label:'Step 3 · row operations', tex:ops(T3[2], COLS6),
      note:'$s_3$ leaves with the ratio $60$, and the pivot is $2$.'},
    {t:'reveal', at:2, items:[ tab(T3[3], {cols:COLS6}) ]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'warn', head:'A slack enters', html:'Row $0$ has $-5$ under $s_2$, so $s_2$ enters. Its ratios are $\\tfrac{40}{3}<120$, so $x_3$ leaves.'}]},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Given', html:'After step $3$, row $0$ is negative only under the slack $s_2$.<div class="nsep"></div>May a slack variable enter the basis?',
        ask:{key:'m3-ex-three-d', choices:['Yes','No'], answer:0,
          why:'Any nonbasic column with a negative entry in row $0$ may enter, a slack included.'}}]}
  ]}
]},

{ id:'m3-ex-three-e', module:'M3', nav:'Worked example · three variables (5/6)', title:'Worked example: three variables (5/6)',
  objective:'Run the last pivot and read the optimal plan, the slacks and z* from the tableau.',
  keywords:'three variables optimal tableau 160/3 280/3 11600/3 slack 40/3 V3',
  src:'CH3 s.31', slide:true, steps:2, checks:[RUN('three variables', [20,30,40], R3, T3, ANS3, COLS6, {x:false, z:false})], blocks:[
  {t:'eyebrow', text:EB3},
  {t:'title', text:'Worked example: three variables (5/6)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>fig3(4),
      caption:'The last pivot moves the search to $V_3$. Row $0$ has no negative entry, so $V_3$ is optimal.'}
  ], right:[
    {t:'eq', label:'Step 4 · row operations', tex:ops(T3[3], COLS6),
      note:'The pivot is $\\tfrac32$. $z$ grows by $5\\times\\tfrac{40}{3}=\\tfrac{200}{3}$.'},
    tab(T3[4], {cols:COLS6}),
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Given', html:'The optimal tableau above.<div class="nsep"></div>Which constraint has unused capacity?',
        ask:{key:'m3-ex-three-e', choices:['the first','the second','the third'], answer:1,
          why:'Its slack $s_2=\\tfrac{40}{3}$ is basic and positive. The other slacks are $0$.'}}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'ok', head:'Solution', html:'$\\mathbf x^{*}=(\\tfrac{160}{3},\\tfrac{280}{3},0)$ and $z^{*}=\\tfrac{11600}{3}$. The slacks are $s_1=0$, $s_2=\\tfrac{40}{3}$, $s_3=0$.'}]}
  ]}
]},

{ id:'m3-ex-three-f', module:'M3', nav:'Worked example · three variables (6/6)', title:'Worked example: three variables (6/6)',
  objective:'Follow the four pivots on the polyhedron and check the optimum in every constraint.',
  keywords:'three variables polyhedron corners V1 V7 path degenerate check optimum',
  src:'CH3 s.32', slide:true, steps:2, checks:[POLY3], blocks:[
  {t:'eyebrow', text:EB3},
  {t:'title', text:'Worked example: three variables (6/6)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>fig3(4),
      caption:'The search visits $V_7$, $V_2$ twice, $V_1$ and $V_3$. It never needs $V_4=(0,120,0)$, $V_5=(80,0,40)$ or $V_6=(100,0,0)$.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'Four pivots took the search from $V_7$ to the optimum $V_3$.<div class="nsep"></div>How many corners did it never visit?',
      ask:{key:'m3-ex-three-f', choices:['$2$','$3$','$4$'], answer:1,
        why:'Seven corners, and the search visited four of them: $7-4=3$.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Check · substitute $\\mathbf x^{*}$', tex:'\\begin{aligned}\\tfrac{160}{3}+2\\cdot\\tfrac{280}{3}&=240\\le240\\\\\\tfrac{160}{3}+\\tfrac{280}{3}&=\\tfrac{440}{3}\\le160\\\\2\\cdot\\tfrac{160}{3}+\\tfrac{280}{3}&=200\\le200\\\\20\\cdot\\tfrac{160}{3}+30\\cdot\\tfrac{280}{3}&=\\tfrac{11600}{3}\\end{aligned}',
        note:'The second row has room $160-\\tfrac{440}{3}=\\tfrac{40}{3}$, the value of $s_2$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'err', head:'Common error', html:'Common error: stop when a pivot leaves $z$ unchanged. A degenerate pivot keeps $z$, and the search goes on while row $0$ has a negative entry.'}]}
  ]}
]},

/* ---------------------------------------------------------------- 3.4 ---- */
{ id:'m3-tie', module:'M3', nav:'Tie for the entering variable', title:'Tie for the entering variable',
  objective:'Break a tie for the entering variable and see that z* does not depend on it.',
  keywords:'tie entering variable equal most negative arbitrary choice same optimum',
  src:'CH3 s.33', slide:true, steps:2, checks:[RUN('tie', [10,10], MIXR, TTIE.slice(0,3), {xs:[[1,3],[2,2]], z:40})], blocks:[
  {t:'eyebrow', text:EB4},
  {t:'title', text:'Tie for the entering variable'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figTie,
      caption:'With $z=10x_1+10x_2$ both columns tie at $-10$. The $x_1$ path (solid) and the $x_2$ path (dashed) both reach $z^{*}=40$.'}
  ], right:[
    {t:'note', kind:'def', head:'Tie for entering', html:'Two columns share the most negative entry of row $0$. Either may enter. A common rule takes the smaller index.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Two choices', tex:'\\begin{aligned}x_1\\text{ first}&:\\ (0,0)\\to(2,0)\\to(2,2)\\\\x_2\\text{ first}&:\\ (0,0)\\to(0,3)\\to(1,3)\\end{aligned}',
        note:'Both end at $z^{*}=40$. The number of pivots may differ in other models.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Row $0$ reads $-10$, $-10$ at the origin.<div class="nsep"></div>Does the choice change $z^{*}$?',
        ask:{key:'m3-tie', choices:['Yes','No'], answer:1,
          why:'Every path that ends at an optimal tableau gives the same $z^{*}$.'}}]}
  ]}
]},

{ id:'m3-degenerate', module:'M3', nav:'Degeneracy', title:'Tie for leaving: degeneracy',
  objective:'Recognize a tie in the ratio test and the degenerate corner it creates.',
  keywords:'tie leaving variable degeneracy degenerate basic variable zero three lines',
  src:'CH3 s.34', slide:true, steps:2, checks:[RUN('degenerate', [15,10], DEGR, TDEG.slice(0,2), {x:[1,3], z:45}, null, {x:false, z:false})], blocks:[
  {t:'eyebrow', text:EB4},
  {t:'title', text:'Tie for leaving: degeneracy'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figDeg(1),
      caption:'Three lines meet at $(2,0)$: $x_2=0$, $x_1=2$ and $3x_1+x_2=6$. Two of them are enough to fix the corner.'}
  ], right:[
    tab(TDEG[0]),
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Degenerate solution', html:'The ratios tie at $2$. $s_1$ leaves, and $s_3$ stays basic with the value $0$. A basic variable at $0$ makes the solution degenerate.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'After this pivot, $s_3$ is basic.<div class="nsep"></div>What is its value?',
        ask:{key:'m3-degenerate', choices:['$0$','$2$','$6$'], answer:0,
          why:'$s_3=6-3(2)-0=0$.'}}]}
  ]}
]},

{ id:'m3-ex-degen', module:'M3', nav:'Worked example · a degenerate pivot (1/2)', title:'Worked example: a degenerate pivot (1/2)',
  objective:'Run a pivot with ratio zero and see the basis change while the corner stays.',
  keywords:'worked example degenerate pivot ratio zero basis changes corner stays z 30',
  src:'CH3 s.34', slide:true, steps:2, checks:[RUN('degenerate', [15,10], DEGR, TDEG, {x:[1,3], z:45}, null, {x:false, z:false})], blocks:[
  {t:'eyebrow', text:EB4},
  {t:'title', text:'Worked example: a degenerate pivot (1/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figDeg(2),
      caption:'The pivot changes the basis but not the corner: the search stays at $(2,0)$ with $z=30$.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'At $(2,0)$, $x_2$ enters. Row $3$ has RHS $0$ and entry $1$.<div class="nsep"></div>What is its ratio?',
      ask:{key:'m3-ex-degen', choices:['$0$','$1$','no limit'], answer:0,
        why:'$0/1=0$, a positive entry, so the ratio counts and wins.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 1 · the degenerate pivot', tex:ops(TDEG[1]),
        note:'$x_2$ enters with $-10$. Ratios $3/1=3$ for $s_2$ and $0/1=0$ for $s_3$, so $s_3$ leaves on the pivot $1$. The step length is $0$, so $z$ stays $30$.'}]},
    {t:'reveal', at:2, items:[ tab(TDEG[2], {drop:true}) ]}
  ]}
]},

{ id:'m3-ex-degen-b', module:'M3', nav:'Worked example · a degenerate pivot (2/2)', title:'Worked example: a degenerate pivot (2/2)',
  objective:'Make the pivot that leaves the degenerate corner and reach the optimum.',
  keywords:'worked example degenerate pivot s1 enters s2 leaves pivot 3 (1,3) z 45',
  src:'CH3 s.34', slide:true, steps:3, checks:[RUN('degenerate', [15,10], DEGR, TDEG, {x:[1,3], z:45})], blocks:[
  {t:'eyebrow', text:EB4},
  {t:'title', text:'Worked example: a degenerate pivot (2/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figDeg(3),
      caption:'The next pivot leaves $(2,0)$ and reaches the optimum $(1,3)$, with $z^{*}=45$.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'Row $0$ now holds $-15$ under $s_1$, its only negative entry.<div class="nsep"></div>Which basic variable leaves?',
      ask:{key:'m3-ex-degen-b', choices:['$x_1$','$s_2$'], answer:1,
        why:'The ratios are $2/1=2$ for $x_1$ and $3/3=1$ for $s_2$.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 2 · leave the corner', tex:ops(TDEG[2]),
        note:'$s_1$ enters. Row $x_2$ has $-3$, so it gives no bound. Ratios $2/1=2$ for $x_1$ and $3/3=1$ for $s_2$, so $s_2$ leaves on the pivot $3$. $z$ rises by $15(1)$ to $45$.'}]},
    {t:'reveal', at:2, items:[ tab(TDEG[3]) ]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'def', head:'Check', html:'At $(1,3)$: $1\\le2$, $3\\le3$ and $3+3=6\\le6$. $z=15(1)+10(3)=45$.'}]}
  ]}
]},

{ id:'m3-cycling', module:'M3', nav:'Cycling', title:'Cycling and Bland’s rule',
  objective:'Explain cycling and the smallest-index rule that prevents it.',
  keywords:'cycling degenerate pivots repeat basis Bland rule smallest index anti-cycling perturbation',
  src:'CH3 s.34', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:EB4},
  {t:'title', text:'Cycling and Bland’s rule'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figCycle,
      caption:'A run of degenerate pivots can return to a basis it has already visited. Then the method repeats the loop for ever.'}
  ], right:[
    {t:'note', kind:'def', head:'Cycling', html:'Degenerate pivots leave $z$ unchanged. A sequence of them can lead back to an earlier basis.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Bland’s rule', html:'Enter the negative column with the smallest index. On a ratio tie, the row whose basic variable has the smallest index leaves. With this rule no basis repeats.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Each pivot enters a column with a negative row-0 entry. The run leaves $z=30$ unchanged.<div class="nsep"></div>Are these pivots degenerate?',
        ask:{key:'m3-cycling', choices:['Yes','No'], answer:0,
          why:'$z$ changes by the reduced cost times the ratio. With a negative reduced cost, only a ratio of $0$ keeps $z$.'}}]}
  ]}
]},

{ id:'m3-unbounded', module:'M3', nav:'Unbounded programs', title:'Unbounded programs in the tableau',
  objective:'Detect an unbounded program from an entering column with no positive entry.',
  keywords:'unbounded entering column no positive entry ratio test fails ray',
  src:'CH3 s.35', slide:true, steps:2, checks:[RUN('unbounded', [1,1], UNBR, TUNB, {status:'unbounded'}, COLS2, {model:true})], blocks:[
  {t:'eyebrow', text:EB4},
  {t:'title', text:'Unbounded programs in the tableau'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figUnb,
      caption:'$\\max z=x_1+x_2$ with $-x_1+x_2\\le 1$ and $x_1-2x_2\\le 2$. From $(2,0)$ the region runs on without end.'}
  ], right:[
    tab(TUNB[1], {cols:COLS2}),
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step · along the column', tex:'\\begin{aligned}s_1&=3+x_2\\ge0\\\\x_1&=2+2x_2\\ge0\\\\z&=2+3x_2\\to\\infty\\end{aligned}',
        note:'$x_2$ enters with $-3$, but its column $(-1,-2)$ has no positive entry. No row limits it.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'An entering column has entries $(0,-2,0)$.<div class="nsep"></div>What does the ratio test give?',
        ask:{key:'m3-unbounded', choices:['Row $2$ leaves','No row: unbounded'], answer:1,
          why:'No entry is positive, so no basic variable ever reaches $0$.'}}]}
  ]}
]},

{ id:'m3-multiple', module:'M3', nav:'Multiple optima', title:'Multiple optima in the tableau',
  objective:'Find another optimal corner from a zero entry of row 0.',
  keywords:'multiple optima alternative optimum zero reduced cost nonbasic optimal edge',
  src:'CH3 s.36', slide:true, steps:2, checks:[RUN('alternative', [10,10], MIXR, TTIE.slice(2), {xs:[[1,3],[2,2]], z:40})], blocks:[
  {t:'eyebrow', text:EB4},
  {t:'title', text:'Multiple optima in the tableau'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figMult,
      caption:'For $z=10x_1+10x_2$ the whole edge from $(2,2)$ to $(1,3)$ is optimal, with $z^{*}=40$.'}
  ], right:[
    tab(TTIE[2]),
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Zero in row $0$', html:'The tableau is optimal, but nonbasic $s_1$ has $0$ in row $0$. Entering it changes the corner and leaves $z$ at $40$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'$s_1$ enters. The ratios are $2$ for $x_1$ and $1$ for $s_2$.<div class="nsep"></div>Which corner comes next?',
        ask:{key:'m3-multiple', choices:['$(1,3)$','$(0,3)$','$(2,0)$'], answer:0,
          why:'$s_2$ leaves at $s_1=1$: $x_1=2-1=1$ and $x_2=2+1=3$.'}}]}
  ]}
]},

/* ---------------------------------------------------------------- 3.5 ---- */
{ id:'m3-quick', module:'M3', nav:'Quick check', title:'Quick check',
  objective:'Check the module ideas with six short predictions.',
  keywords:'quick check predict entering leaving ratio degenerate unbounded optimal',
  budget:'a set of six prediction cards. The questions carry no figure',
  slide:true, steps:0, blocks:[
  {t:'eyebrow', text:'Module 3 · Quick check'},
  {t:'title', text:'Quick check'},
  {t:'grid', cols:3, gap:'22px 20px', style:'flex:1;grid-auto-rows:1fr;padding-bottom:8px', items:[
    [{t:'note', kind:'def', head:'Basic variables', html:'A model has $4$ constraints and $3$ decision variables, each with a slack. The number of basic variables is',
      ask:{key:'m3-qc0', choices:['$3$','$4$','$7$'], answer:1,
        why:'One basic variable per equation: $4$.'}}],
    [{t:'note', kind:'def', head:'Entering', html:'Row $0$ reads $-2,\\ 3,\\ -6,\\ 0$. The entering column is',
      ask:{key:'m3-qc1', choices:['column $1$','column $3$'], answer:1,
        why:'$-6$ is the most negative entry.'}}],
    [{t:'note', kind:'def', head:'Ratio test', html:'Column $(4,-1,2)$, RHS $(8,3,6)$. The leaving row is',
      ask:{key:'m3-qc2', choices:['row $1$','row $3$','a tie'], answer:0,
        why:'$8/4=2$ is less than $6/2=3$. Row $2$ has a negative entry and no limit.'}}],
    [{t:'note', kind:'def', head:'Stop', html:'Row $0$ reads $0,\\ 2,\\ 0,\\ 1$ and $x_3$ is nonbasic with entry $0$. The tableau is',
      ask:{key:'m3-qc3', choices:['not optimal','optimal, maybe not unique'], answer:1,
        why:'No entry is negative. A zero under a nonbasic column signals another optimum.'}}],
    [{t:'note', kind:'def', head:'Degenerate', html:'A pivot has minimum ratio $0$. After it, $z$',
      ask:{key:'m3-qc4', choices:['grows','stays the same'], answer:1,
        why:'The entering variable stays at $0$, so nothing moves.'}}],
    [{t:'note', kind:'def', head:'Unbounded', html:'The entering column has no positive entry. The program is',
      ask:{key:'m3-qc5', choices:['infeasible','unbounded'], answer:1,
        why:'The entering variable can grow for ever while $z$ improves.'}}]
  ]}
]},

{ id:'m3-synth', module:'M3', nav:'Summary', title:'Module 3 summary',
  objective:'Collect the results this module carries forward.',
  keywords:'summary simplex method tableau ratio test degeneracy unbounded recall',
  dark:true, steps:0, blocks:[
  {t:'eyebrow', text:'Module 3 · Summary'},
  {t:'title', text:'Module 3 summary'},
  {t:'raw', html:()=>RECALL.deck('m3', [
    {q:'What does a slack variable measure?', glyph:GL.slack,
     a:'The unused part of a $\\le$ limit: $\\mathbf a_i^{\\mathsf T}\\mathbf x+s_i=b_i$ with $s_i\\ge0$. It is $0$ on the constraint line.'},
    {q:'What are basic and nonbasic variables?', glyph:GL.basis,
     a:'Nonbasic variables are held at $0$. The basic ones, one per equation, are solved from the equations.'},
    {q:'What is a basic feasible solution?', glyph:GL.basis,
     a:'A basic solution with every variable at least $0$. It is a feasible corner of the region.'},
    {q:'How does the simplex method search?', glyph:GL.path,
     a:'From a feasible corner it moves to an adjacent corner with a larger $z$, and stops when no adjacent corner is better.'},
    {q:'Which variable enters?', glyph:GL.table,
     a:'A column with a negative entry in row $0$. The usual rule takes the most negative: the fastest rate, not the largest total gain.'},
    {q:'Which variable leaves?', glyph:GL.ratio,
     a:'<b>Minimum-ratio test.</b> Over rows with a positive entry in the entering column, the smallest $b_i/a_{iq}$. A zero ratio counts.'},
    {q:'When is a tableau optimal?', glyph:GL.stop,
     a:'For a maximization, when no entry of row $0$ is negative. The basic variables equal their RHS and $z^{*}$ is the RHS of row $0$.'},
    {q:'What is degeneracy?', glyph:GL.deg,
     a:'A basic variable at $0$, from a tie in the ratio test. A degenerate pivot changes the basis but not the corner. Bland’s rule prevents cycling.'},
    {q:'How does the tableau show an unbounded program?', glyph:GL.unb,
     a:'An entering column with no positive entry. No row limits the move, so $z$ grows without limit.'},
    {q:'How does the tableau show multiple optima?', glyph:GL.tie,
     a:'An optimal tableau with $0$ in row $0$ under a nonbasic column. If its ratio test allows a positive step, entering it reaches another optimal corner.'}
  ], {cols:2})}
]},

/* ---------------------------------------------------------------- lab ---- */
{ id:'m3-lab-simplex', module:'M3', nav:'Laboratory {lab} · Simplex stepper', title:'Laboratory {lab} · Simplex stepper',
  objective:'Choose the entering variable, let the ratio test choose the leaving one, pivot, and follow the path.',
  keywords:'laboratory simplex stepper tableau pivot entering leaving ratio test path degenerate unbounded multiple optima',
  slide:true, steps:0, blocks:[
  {t:'eyebrow', text:EB3},
  {t:'title', text:'Laboratory {lab} · Simplex stepper'},
  {t:'lab', id:'S3'}
]},

/* ---------------------------------------------------------------- code ---- */
{ id:'m3-code-bfs', module:'M3', nav:'Code · Basic solutions', title:'Basic solutions in code',
  objective:'Read slacks from a PuLP solution and list the basic solutions of the running model.',
  keywords:'code python pulp slack basic solutions corners',
  slide:true, steps:0, budget:'a code page: the program prints its own result', blocks:[
  {t:'eyebrow', text:'Module 3 · Basic solutions in code'},
  {t:'title', text:'Basic solutions in code'},
  {t:'raw', html:()=>CODEBANK.page('m3-code-bfs')}
]},
{ id:'m3-code-ratio', module:'M3', nav:'Code · One move', title:'One simplex move in code',
  objective:'Compute the entering variable and the ratio test with NumPy, and compare with PuLP.',
  keywords:'code python numpy ratio test entering variable pulp',
  slide:true, steps:0, budget:'a code page: the program prints its own result', blocks:[
  {t:'eyebrow', text:'Module 3 · One simplex move in code'},
  {t:'title', text:'One simplex move in code'},
  {t:'raw', html:()=>CODEBANK.page('m3-code-ratio')}
]},
{ id:'m3-code-tableau', module:'M3', nav:'Code · The tableau', title:'The simplex tableau in code',
  objective:'Pivot a tableau with exact fractions and check the result with PuLP.',
  keywords:'code python tableau pivot fractions shadow price pulp',
  slide:true, steps:0, budget:'a code page: the program prints its own result', blocks:[
  {t:'eyebrow', text:'Module 3 · The simplex tableau in code'},
  {t:'title', text:'The simplex tableau in code'},
  {t:'raw', html:()=>CODEBANK.page('m3-code-tableau')}
]},
{ id:'m3-code-special', module:'M3', nav:'Code · Special cases', title:'Special cases in code',
  objective:'Solve the degenerate, unbounded and multiple-optima models and read the status.',
  keywords:'code python pulp degenerate unbounded multiple optima status',
  slide:true, steps:0, budget:'a code page: the program prints its own result', blocks:[
  {t:'eyebrow', text:'Module 3 · Special cases in code'},
  {t:'title', text:'Special cases in code'},
  {t:'raw', html:()=>CODEBANK.page('m3-code-special')}
]}

];
window.SCENES_M3 = SC;
})();
