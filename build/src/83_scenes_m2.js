/* ==========================================================================
   Module 2 — Linear Programming and the Graphical Method.

   One running model carries the module: an access link that carries two
   traffic classes, video (x1) and data (x2), in units of 100 Mb/s, with
   revenue 15 and 10 per unit, demand limits 2 and 3 and a link capacity of 4.
   It is written as a linear program, drawn, solved by sliding an iso-profit
   line, explained by the corner-point principle, tested against the four
   assumptions and finally written in standard form.

   Every teaching scene is a slide (DESIGN.md): one figure on the left, two to
   four cards on the right, a prediction card headed Given on each slide.
   Sections 2.1, 2.2, 2.3, 2.4 and 2.5 each close on a code page; 2.3 also
   holds the laboratory. Every number on these slides has a PASS line in
   verify/verify_m2.py.

   Colour follows the optimization roles: the feasible region is a green
   wash, a constraint a slate line with ticks on its feasible side, the
   objective and its iso-lines amber and dashed, the current iterate a ringed
   violet dot, the optimum an amber star. Red is only an error.
   ========================================================================== */
(function(){
const P = PLOT;

/* ---- the models of this module, written once --------------------------
   A constraint is {a, rel, b} (a1 x1 + a2 x2 rel b) and may carry `d`, the
   options of its drawn line: label, the data point `at` it is written at,
   and a pixel offset. */
const SIGN = [{a:[-1,0], rel:'<=', b:0}, {a:[0,-1], rel:'<=', b:0}];
const MIX = {
  c:[15,10],
  cons:[
    {a:[1,0], rel:'<=', b:2, d:{label:'x_1\\le 2', at:[2,4.45], dx:8}},
    {a:[0,1], rel:'<=', b:3, d:{label:'x_2\\le 3', at:[3.6,3], dy:-9}},
    {a:[1,1], rel:'<=', b:4, d:{label:'x_1+x_2\\le 4', at:[3.2,0.8], dx:14}}
  ]
};
/* the five corners of the traffic-mix region, with their revenue */
const MIXC = [[0,0],[2,0],[2,2],[1,3],[0,3]];
const zMix = p => 15*p[0] + 10*p[1];

/* The machine-readable side of a scene. `checks` on a scene lists each model
   it solves and what it states: status (default optimal), x or xs (all optimal
   corners when tied), z, corners, the range of one objective coefficient.
   verify/verify_m2.py re-solves every model (via verify/extract.js) and checks
   that the model and each stated number appear in the scene's text. */
const MODEL = (sense, c, cons, extra) => Object.assign({sense, c, cons: cons.map(({a, rel, b}) => ({a, rel, b}))}, extra || {});
const MIXM = (c) => MODEL('max', c || MIX.c, MIX.cons);

/* a number as a slide prints it */
const num = v => String(Math.round(v*1000)/1000);
const pt = p => `(${num(p[0])},${num(p[1])})`;

/* The canvas of a slide figure. A figure that grows into its column is one
   Axes, because the grown height goes to the first Axes the figure draws. */
const SZ = o => Object.assign({w:560, h:440, pad:{l:52, r:30, t:24, b:44},
  xlabel:'x_1', ylabel:'x_2', xstep:1, ystep:1}, o);

/* One linear-programming figure from its data.
   o: {xr, yr, cons (drawn), extra (feasibility only), region, c, isos:[{z,…}],
       verts:[{p, kind, label, …}], edge:[p,q], arrow:{p, len, label}, raw(a)} */
function lp(o){
  const a = P.Axes(SZ(Object.assign({xr:o.xr||[0,4.8], yr:o.yr||[0,4.8]}, o.axes||{})));
  const cons = o.cons || [];
  if(o.region !== false) a.region(cons.concat(o.extra || SIGN), o.regionOpts || {});
  if(o.raw) o.raw(a);
  const box = [a.o.xr, a.o.yr];
  (o.isos||[]).forEach(i => a.iso(o.c, i.z, Object.assign({label:i.label===false ? null : (i.label || `z=${num(i.z)}`)},
    i.at ? {} : isoAt(o.c, i.z, box), i)));
  cons.forEach(c => a.constraint(c, c.d || {}));
  if(o.edge) a.edge(o.edge[0], o.edge[1]);
  if(o.arrow) a.arrow(o.arrow.p, o.c, o.arrow);
  (o.verts||[]).forEach(v => a.vertex(v.p[0], v.p[1], v));
  return a.svg();
}
/* Where an iso-line's value is written: beside its upper end. On the left
   edge it goes just above and to the right of that end; on the top edge it
   goes just below and to the left, so the line never runs through it. */
function isoAt(c, z, box){
  const seg = P.lineBox(c, z, box);
  if(!seg) return {};
  const top = seg[0][1] >= seg[1][1] ? seg[0] : seg[1];
  const onTop = Math.abs(top[1] - box[1][1]) < 1e-9;
  return onTop ? {at:top, anchor:'end', dx:-10, dy:20} : {at:top, anchor:'start', dx:10, dy:-8};
}
const legend = items => ({t:'legend', items, at:'tr'});

/* the traffic-mix region with its three constraint lines */
const figMix = (extra={}) => lp(Object.assign({cons:MIX.cons, c:MIX.c}, extra));

/* ---- figures of section 2.1 ------------------------------------------- */
/* The three parts of a model, as a block diagram. */
function figAnatomy(){
  return P.blocks({w:560, h:330, items:[
    {t:'box', x:20,  y:40,  w:200, h:70, label:'decision variables'},
    {t:'text', x:120, y:138, label:'x_1,\\dots,x_n', tex:true, fs:17},
    {t:'box', x:340, y:20,  w:200, h:70, label:'objective'},
    {t:'text', x:440, y:118, label:'\\max\\ z=\\mathbf c^{\\mathsf T}\\mathbf x', tex:true, fs:17},
    {t:'box', x:340, y:190, w:200, h:70, label:'constraints'},
    {t:'text', x:440, y:288, label:'A\\mathbf x\\le \\mathbf b,\\ \\mathbf x\\ge\\mathbf 0', tex:true, fs:17},
    {t:'arrow', x1:222, y1:60, x2:338, y2:55},
    {t:'arrow', x1:222, y1:95, x2:338, y2:220},
    {t:'text', x:120, y:250, label:'choose', fs:16},
    {t:'text', x:280, y:40, label:'score', fs:16},
    {t:'text', x:255, y:190, label:'limit', fs:16}
  ]});
}
/* A plan is a point; the two bounds fence the box it may lie in. */
function figPlans(){
  return lp({cons:MIX.cons.slice(0,2), verts:[
    {p:[1,1], label:'(1,1)'}, {p:[2,3], label:'(2,3)'},
    {p:[4,1], label:'(4,1)', color:P.COL.muted, labelColor:P.COL.muted}]});
}
/* Each plan has a value; two plans of equal value share one iso-line. */
function figValues(){
  return figMix({cons:[], region:false, isos:[{z:30, label:'z=30'}],
    verts:[{p:[1,1], label:'z=25', dx:-12, anchor:'end'}, {p:[2,0], label:'z=30', dy:-12},
           {p:[0,3], label:'z=30', dx:12}, {p:[2,2], label:'z=50'}]});
}
/* One constraint and its half-plane. */
function figCapacity(){
  return lp({cons:[MIX.cons[2]], verts:[
    {p:[1,3], label:'(1,3)', dx:-12, anchor:'end'},
    {p:[4,2], label:'(4,2)', color:P.COL.muted, labelColor:P.COL.muted}]});
}
/* A straight constraint edge beside a curved one. */
function figLinear(){
  const a = P.Axes(SZ({xr:[0,4.8], yr:[0,4.8]}));
  a.region([{a:[1,1], rel:'<=', b:4}].concat(SIGN));
  a.constraint({a:[1,1], rel:'<=', b:4}, {label:'x_1+x_2\\le 4', at:[3.2,0.8], dx:14});
  a.curve(x => x > 0.05 ? 2/x : NaN, {color:P.COL.muted, dash:'5 5', width:2});
  a.note(4.2, 2/4.2, 'x_1x_2=2', {tex:true, color:P.COL.muted, anchor:'middle', dy:-14, fs:15});
  return a.svg();
}

/* ---- figures of section 2.2 ------------------------------------------- */
/* Sketch: the line x1 + x2 = 4 and its feasible side. */
function figHalfSketch(){
  const a = P.Axes(SZ({xr:[0,4.8], yr:[0,4.8]}));
  a.raw(`<rect class="sk-area" x="${a.x0}" y="${a.y1}" width="${a.x1-a.x0}" height="${a.y0-a.y1}" fill="none"/>`);
  a.raw('<g class="sk-key">');
  a.region([{a:[1,1], rel:'<=', b:4}].concat(SIGN), {inline:true});
  a.constraint({a:[1,1], rel:'<=', b:4}, {label:'x_1+x_2=4', at:[3.2,0.8], dx:14});
  a.vertex(4, 0, {label:'(4,0)', dx:-10, dy:-12, anchor:'end'});
  a.vertex(0, 4, {label:'(0,4)', dx:12, dy:4});
  a.raw('</g>');
  a.vertex(0, 0, {label:'(0,0)', dx:12, dy:-10});
  return a.svg();
}
/* The region built one constraint at a time: frame k adds constraint k. */
function figBuild(f){
  const k = Math.round(f||0), cons = MIX.cons.slice(0, k);
  return lp({cons, verts: k === 3 ? MIXC.map(p => ({p})) : []});
}
/* Iso-profit lines: the reader moves z. */
function figIso(z){
  return figMix({isos:[{z, solid:true}],
    arrow:{p:[2.9,3.9], len:58, label:'\\text{larger } z', dx:8, dy:-4}});
}
/* Sliding the line: frames at z = 20, 40, 50 and 60. */
const SLIDE_Z = [20, 40, 50, 60];
function figSlide(f){
  const t = Math.max(0, Math.min(3, f||0)), i = Math.floor(t), u = t - i;
  const z = i >= 3 ? 60 : SLIDE_Z[i] + u*(SLIDE_Z[i+1]-SLIDE_Z[i]);
  const done = t >= 1.999;
  return figMix({isos:[{z, solid:true, label:`z=${num(Math.round(z))}`}],
    verts: done ? [{p:[2,2], kind:'opt', label:'z^{*}=50'}] : []});
}
/* The worked minimization: min 3x1 + 2x2, x1 + x2 >= 4, x1 + 3x2 >= 6. */
const MINX = { c:[3,2], cons:[
  {a:[1,1], rel:'>=', b:4, d:{label:'x_1+x_2\\ge 4', at:[0.55,3.45], dx:14}},
  {a:[1,3], rel:'>=', b:6, d:{label:'x_1+3x_2\\ge 6', at:[5.1,0.3], dy:-14, anchor:'middle'}}
]};
function figMin(solved){
  return lp({xr:[0,7], yr:[0,5], cons:MINX.cons, c:MINX.c,
    isos: solved ? [{z:8, solid:true, label:'z=8'}, {z:11, label:'z=11', opacity:.6}] : [],
    verts:[{p:[0,4], kind: solved ? 'opt' : 'plain', label: solved ? '(0,4),\\ z^{*}=8' : '(0,4)', dx:14, dy:0},
           {p:[3,1], label:'(3,1)', dx:10, dy:-12}, {p:[6,0], label:'(6,0)', dx:-6, dy:-14, anchor:'end'}]});
}

/* ---- figures of section 2.3 ------------------------------------------- */
function figCorners(){
  const lab = [['(0,0),\\ 0',12,-12],['(2,0),\\ 30',12,-12],['(2,2),\\ 50',12,-12],['(1,3),\\ 45',12,-12],['(0,3),\\ 30',12,34]];
  return figMix({verts: MIXC.map((p,i) => ({p, kind: i===2 ? 'opt' : 'plain', label:lab[i][0], dx:lab[i][1], dy:lab[i][2]}))});
}
/* All crossings of the five lines: feasible ones solid, the rest hollow. */
function figCrossings(){
  const bad = [[0,4],[4,0],[2,3]];
  return figMix({verts: MIXC.map(p => ({p})), raw: a => bad.forEach(p => {
    a.vertex(p[0], p[1], {kind:'hollow'}); })});
}
/* Multiple optima: the reader sets c1 with c2 = 10. */
function figTie(c1){
  const c = [c1, 10], z = p => c[0]*p[0] + c[1]*p[1];
  const best = Math.max(...MIXC.map(z)), opt = MIXC.filter(p => Math.abs(z(p) - best) < 1e-9);
  const tie = opt.length > 1;
  return lp({cons:MIX.cons, c, edge: tie ? opt : null,
    isos:[{z:best, solid:true, label:`z^{*}=${num(best)}`}],
    verts: opt.map(p => ({p, kind:'opt', label:pt(p), dx:12, dy:-12}))});
}
/* An unbounded region and an objective that grows along it. */
const UNB = [{a:[-1,1], rel:'<=', b:1, d:{label:'-x_1+x_2\\le 1', at:[1.1,2.1], dx:-12, anchor:'end'}},
             {a:[1,-2], rel:'<=', b:2, d:{label:'x_1-2x_2\\le 2', at:[4.6,1.3], dy:18, anchor:'end'}}];
function figUnbounded(){
  return lp({xr:[0,5], yr:[0,4], cons:UNB, c:[1,1],
    isos:[{z:3, at:[0.95,2.0], dx:-2, dy:30, label:'z=3', opacity:.6}, {z:5, at:[2.6,2.4], dx:12, dy:2, label:'z=5', opacity:.6}],
    arrow:{p:[3.3,2.45], len:70, label:'z\\to\\infty', dx:8, dy:-6},
    verts:[{p:[0,0], label:'(0,0)', dx:10, dy:-12}, {p:[2,0], label:'(2,0)', dx:10, dy:-12}, {p:[0,1], label:'(0,1)', dx:12, dy:4}]});
}
/* Two constraints with no common point in the first quadrant. */
const INF = [{a:[1,1], rel:'<=', b:2, d:{label:'x_1+x_2\\le 2', at:[1.35,0.65], dx:12}},
             {a:[1,2], rel:'>=', b:6, d:{label:'x_1+2x_2\\ge 6', at:[3.4,1.3], dx:10}}];
function figInfeasible(){
  return lp({xr:[0,6.4], yr:[0,4], cons:INF, region:false,
    raw: a => { a.note(0.4, 3.7, '\\text{no point satisfies both}', {tex:true, color:P.COL.ink, fs:16}); }});
}
/* The meal plan after x1 is eliminated, in the (x2, x3) plane. */
const DIET = [{a:[5,1], rel:'<=', b:12, d:{label:'5x_2+x_3\\le 12', at:[2.0,2], dx:-12, dy:-6, anchor:'end'}},
              {a:[8,-5.5], rel:'>=', b:20, d:{label:'8x_2-5.5x_3\\ge 20', at:[3.875,2], dx:12, dy:4}}];
function figDiet(){
  return lp({xr:[1.5,4.5], yr:[0,2.4], cons:DIET, region:false,
    axes:{xlabel:'x_2', ylabel:'x_3', xstep:0.5, ystep:0.5, xtickfmt:v=>num(v), ytickfmt:v=>num(v)},
    raw: a => { a.span(2.4, 2.5, 0.35, '', {color:P.COL.ink});
      a.note(2.45, 0.62, '\\text{gap } 0.1', {tex:true, anchor:'middle', color:P.COL.ink, fs:15}); }});
}

/* ---- figures of section 2.4 ------------------------------------------- */
function figAssume(){
  const box = (x, y, l) => ({t:'box', x, y, w:240, h:70, label:l});
  return P.blocks({w:560, h:330, items:[
    box(20,30,'proportionality'), box(300,30,'additivity'),
    box(20,200,'divisibility'), box(300,200,'certainty'),
    {t:'text', x:140, y:130, label:'c_jx_j', tex:true, fs:17},
    {t:'text', x:420, y:130, label:'z=\\textstyle\\sum_j c_jx_j', tex:true, fs:17},
    {t:'text', x:140, y:300, label:'x_j\\in\\mathbb{R}', tex:true, fs:17},
    {t:'text', x:420, y:300, label:'c,\\ A,\\ b\\ \\text{known}', tex:true, fs:17}
  ]});
}
/* Revenue of video traffic: proportional against a set-up charge. */
function figProp(){
  const a = P.Axes(SZ({xr:[0,2.4], yr:[0,36], xstep:0.5, ystep:6, xtickfmt:v=>num(v), xlabel:'x_1', ylabel:'\\text{revenue}'}));
  a.curve(x => 15*x, {color:P.COL.objective});
  a.curve(x => x < 0.02 ? NaN : 15*x - 10, {color:P.COL.muted, dash:'6 5', width:2});
  a.note(1.6, 24, '15x_1', {tex:true, color:P.COL.objective, dx:-12, dy:-10, anchor:'end'});
  a.note(1.96, 19.4, '15x_1-10', {tex:true, color:P.COL.muted, dx:10, dy:14});
  return a.svg();
}
/* Rounding fails: max x1 + 2x2, -2x1 + 2x2 <= 1, 2x1 + 2x2 <= 7. */
const RND = [{a:[-2,2], rel:'<=', b:1, d:{label:'-2x_1+2x_2\\le 1', at:[0.4,0.9], dx:-10, dy:-6, anchor:'end'}},
             {a:[2,2], rel:'<=', b:7, d:{label:'2x_1+2x_2\\le 7', at:[3.1,0.4], dx:14}}];
function figRound(){
  return lp({xr:[0,4], yr:[0,3], cons:RND, raw: a => {
    for(let i=0;i<=4;i++) for(let j=0;j<=3;j++){
      const ok = P.satisfies(RND.concat(SIGN), [i,j]);
      a.raw(`<circle cx="${a.sx(i).toFixed(2)}" cy="${a.sy(j).toFixed(2)}" r="3.4" fill="${ok ? P.COL.ink : 'none'}" stroke="${P.COL.muted}" stroke-width="1.4"/>`);
      a.dot(a.sx(i), a.sy(j), 5); } },
    verts:[{p:[1.5,2], kind:'opt', label:'(1.5,2),\\ z=5.5', dx:14, dy:-10},
           {p:[2,1], kind:'current', label:'(2,1),\\ z=4', dx:14, dy:16}]});
}
/* Sensitivity: the reader sets the video revenue c1. */
function figSens(c1){
  const c = [c1, 10], z = p => c[0]*p[0] + c[1]*p[1];
  const best = Math.max(...MIXC.map(z)), opt = MIXC.filter(p => Math.abs(z(p) - best) < 1e-9);
  return lp({cons:MIX.cons, c, edge: opt.length > 1 ? opt : null,
    isos:[{z:best, solid:true, label:`z^{*}=${num(best)}`}],
    verts: opt.map(p => ({p, kind:'opt', label:pt(p), dx:12, dy:-12}))});
}

/* ---- figures of section 2.5 ------------------------------------------- */
function figOrigin(){
  /* one path of the search, drawn as edges in the iterate role */
  return figMix({raw: a => { a.edge([0,0],[2,0],{color:P.COL.iterate, width:5}); a.edge([2,0],[2,2],{color:P.COL.iterate, width:5}); },
    verts:[{p:[0,0], kind:'current', label:'\\text{start},\\ z=0', dx:14, dy:-14},
           {p:[2,0], label:'z=30', dx:12, dy:-12}, {p:[0,3], label:'z=30', dx:14, dy:20}, {p:[2,2], label:'z=50'}]});
}
/* One half-plane written two ways: -x1 + 2x2 >= -3 is x1 - 2x2 <= 3. */
function figFlip(){
  const c = {a:[1,-2], rel:'<=', b:3, d:{label:'x_1-2x_2\\le 3', at:[4.4,0.7], dx:-4, dy:-16, anchor:'end'}};
  return lp({xr:[0,6], yr:[-2,3], cons:[c], extra:[{a:[1,-2], rel:'<=', b:3}, {a:[-1,0], rel:'<=', b:0}],
    raw: a => a.note(0.3, 2.4, '-x_1+2x_2\\ge -3', {tex:true, color:P.COL.constraint, fs:15})});
}
/* The converted example: min 4x1 - x2, x1 - 2x2 <= 3, x1 + x2 <= 5, x2 free. */
const CONV = [{a:[1,-2], rel:'<=', b:3, d:{label:'x_1-2x_2\\le 3', at:[5.6,1.3], dy:24, anchor:'end'}},
              {a:[1,1], rel:'<=', b:5, d:{label:'x_1+x_2\\le 5', at:[2.2,2.8], dx:14}}];
function figConv(){
  return lp({xr:[0,6], yr:[-2.5,6], cons:CONV, extra:CONV.concat([{a:[-1,0], rel:'<=', b:0}]),
    axes:{ystep:1}, c:[4,-1], isos:[{z:-5, solid:true, label:'z=-5', at:[0.25,6], anchor:'start', dx:14, dy:4, fixed:true}],
    verts:[{p:[0,5], kind:'opt', label:'(0,5)', dx:14, dy:4}, {p:[13/3,2/3], label:'(13/3,\\,2/3)', dx:10, dy:-12},
           {p:[0,-1.5], label:'(0,-1.5)', dx:12, dy:16}]});
}

/* ---- the recall deck's sketches (dark-theme tokens, summary is navy) ---- */
const GL = {
  region:'<svg viewBox="0 0 92 44"><polygon points="8,38 46,38 46,20 30,8 8,8" fill="rgba(130,194,123,.25)"/><path d="M46,4V40M4,8H70M20,40L62,4" stroke="#8FB8DC" stroke-width="1.6" fill="none"/></svg>',
  iso:'<svg viewBox="0 0 92 44"><path d="M4,30L40,4M24,40L64,10M48,42L88,14" stroke="#E5B255" stroke-width="1.8" stroke-dasharray="5 4" fill="none"/></svg>',
  corner:'<svg viewBox="0 0 92 44"><polygon points="8,38 56,38 56,20 36,8 8,8" fill="rgba(130,194,123,.25)" stroke="#8FB8DC" stroke-width="1.4"/><path d="M56,13l2.2,4.6 5,.6-3.7,3.4 1,5-4.5-2.5-4.5,2.5 1-5-3.7-3.4 5-.6z" fill="#E5B255"/></svg>',
  tie:'<svg viewBox="0 0 92 44"><polygon points="8,38 56,38 56,20 36,8 8,8" fill="rgba(130,194,123,.25)" stroke="#8FB8DC" stroke-width="1.4"/><path d="M36,8L56,20" stroke="#E5B255" stroke-width="5" stroke-linecap="round"/></svg>',
  unb:'<svg viewBox="0 0 92 44"><polygon points="8,40 30,40 88,14 88,4 30,4 8,20" fill="rgba(130,194,123,.25)"/><path d="M60,22l20,-10" stroke="#E5B255" stroke-width="2"/><path d="M84,10l-7,0.5 3,5z" fill="#E5B255"/></svg>',
  empty:'<svg viewBox="0 0 92 44"><path d="M8,30L40,4M52,40L88,12" stroke="#8FB8DC" stroke-width="1.8" fill="none"/><path d="M14,30l-4,-4M26,20l-4,-4M60,34l4,4M74,24l4,4" stroke="#8FB8DC" stroke-width="1.4"/></svg>',
  lin:'<svg viewBox="0 0 92 44"><path d="M6,38L86,6" stroke="#E5B255" stroke-width="2" fill="none"/><path d="M6,38C30,36 60,30 86,6" stroke="#A9B0B8" stroke-width="1.6" stroke-dasharray="4 4" fill="none"/></svg>',
  round:'<svg viewBox="0 0 92 44"><g fill="#E6E2D9"><circle cx="16" cy="34" r="2.6"/><circle cx="36" cy="34" r="2.6"/><circle cx="56" cy="34" r="2.6"/><circle cx="36" cy="18" r="2.6"/></g><circle cx="46" cy="10" r="2.6" fill="none" stroke="#A9B0B8" stroke-width="1.4"/><path d="M42,6l2.2,4.6 5,.6-3.7,3.4 1,5-4.5-2.5-4.5,2.5 1-5-3.7-3.4 5-.6z" transform="translate(0,-4) scale(.8) translate(10,4)" fill="#E5B255"/></svg>',
  std:'<svg viewBox="0 0 92 44"><path d="M6,40H88M6,40V4" stroke="#A9B0B8" stroke-width="1.4" fill="none"/><path d="M10,6L80,38" stroke="#8FB8DC" stroke-width="1.8"/><path d="M24,12l-3,5M44,21l-3,5M64,30l-3,5" stroke="#8FB8DC" stroke-width="1.4"/></svg>',
  origin:'<svg viewBox="0 0 92 44"><polygon points="8,38 56,38 56,20 36,8 8,8" fill="rgba(130,194,123,.25)"/><circle cx="8" cy="38" r="5" fill="none" stroke="#AC99DC" stroke-width="2"/><circle cx="8" cy="38" r="2.2" fill="#AC99DC"/></svg>'
};

const SC = [

/* ---------------------------------------------------------------- 2.0 ---- */
{ id:'m2-open', module:'M2', nav:'Module 2 opening', title:'Linear Programming and the Graphical Method',
  objective:'Name what the module covers.',
  keywords:'module 2 overview linear programming graphical method',
  dark:true, steps:0, blocks:[
  {t:'eyebrow', text:'Module 2 · Linear Programming and the Graphical Method'},
  {t:'title', level:1, text:'Linear Programming and the Graphical Method'},
  {t:'lede', text:'A linear program has a linear objective and linear constraints. With two variables its feasible region can be drawn, and an optimum sits at a corner.'},
  /* two results of the module on the left; on the right a figure of the
     module, which playOpener() in 90_app.js draws in on arrival */
  {t:'cols', ratio:'c-6-6', vcenter:true, left:[
    {t:'stack', style:'--ts:1.6;gap:34px', items:[
    {t:'note', kind:'warn', head:'Result 1', html:'<span style="color:var(--graphite)">If a linear program has an optimum, at least one corner point of its feasible region is optimal.</span>'},
    {t:'note', kind:'warn', head:'Result 2', html:'<span style="color:var(--graphite)">A linear program can have one optimum, many optima along an edge, no optimum because $z$ grows without limit, or no feasible point at all.</span>'}
    ]}
  ], right:[
    {t:'fig', svg:()=>figCorners()}
  ]}
]},

/* ---------------------------------------------------------------- 2.1 ---- */
{ id:'m2-elements', module:'M2', nav:'Elements of a model', title:'Elements of an optimization model',
  objective:'Name the three parts of an optimization model and the words feasible and optimal.',
  keywords:'decision variables objective constraints feasible optimal model',
  src:'CH2 s.2–3', slide:true, steps:3, blocks:[
  {t:'eyebrow', text:'Module 2 · Elements of a linear program'},
  {t:'title', text:'Elements of an optimization model'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, svg:figAnatomy,
      caption:'The variables are chosen. The objective scores a choice. The constraints limit it.'}
  ], right:[
    {t:'note', kind:'def', head:'Optimization model', html:'Choose values of the decision variables that give the best objective value while every constraint holds.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'General form', tex:'\\begin{aligned}\\max\\ z&=c_1x_1+\\dots+c_nx_n\\\\\\text{s.t.}\\ a_{i1}x_1+\\dots+a_{in}x_n&\\le b_i,\\quad i=1,\\dots,m\\\\x_j&\\ge 0\\end{aligned}'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'warn', head:'Feasible and optimal', html:'A point that satisfies every constraint is feasible. The best feasible point is optimal.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'def', head:'Given', html:'A plan breaks one constraint and meets all the others.<div class="nsep"></div>Is the plan feasible?',
        ask:{key:'m2-elements', choices:['Yes','No'], answer:1,
          why:'A feasible point must satisfy every constraint, so one broken constraint is enough.'}}]}
  ]}
]},

{ id:'m2-variables', module:'M2', nav:'Decision variables', title:'Decision variables',
  objective:'Define a decision variable and its bounds on the running example.',
  keywords:'decision variable bound non-negativity plan point access link video data',
  src:'CH2 s.4, s.9', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 2 · Elements of a linear program'},
  {t:'title', text:'Decision variables'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figPlans,
      caption:'Each plan is a point. The two bounds keep it inside the shaded box, so $(4,1)$ is outside.'}
  ], right:[
    {t:'note', kind:'def', head:'Decision variable', html:'A quantity the model is free to choose. An access link carries video, $x_1$, and data, $x_2$, in units of $100$ Mb/s.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Bounds', tex:'0\\le x_1\\le 2,\\qquad 0\\le x_2\\le 3',
        note:'Demand limits each class. The lower bound $0$ rules out negative traffic.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The plan $(x_1,x_2)=(4,1)$.<div class="nsep"></div>Does it respect the bounds?',
        ask:{key:'m2-variables', choices:['Yes','No'], answer:1,
          why:'$x_1=4$ is above its bound $2$.'}}]}
  ]}
]},

{ id:'m2-objective', module:'M2', nav:'Objective function', title:'The objective function',
  objective:'Write the objective of the running example and evaluate it at plans.',
  keywords:'objective function coefficient revenue maximize minimize value plan',
  src:'CH2 s.5, s.10', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 2 · Elements of a linear program'},
  {t:'title', text:'The objective function'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figValues,
      caption:'The revenue of four plans. Plans $(2,0)$ and $(0,3)$ earn the same and lie on one dashed line.'}
  ], right:[
    {t:'note', kind:'def', head:'Objective', html:'The quantity to maximize or minimize. The coefficient $c_j$ is the gain from one unit of $x_j$.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Revenue', tex:'\\max\\ z=15x_1+10x_2',
        note:'One unit of video earns $15$, one unit of data earns $10$ (revenue units per hour).'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Plan $(2,0)$ and plan $(0,3)$.<div class="nsep"></div>Which earns more?',
        ask:{key:'m2-objective', choices:['$(2,0)$','$(0,3)$','The same'], answer:2,
          why:'$15(2)+10(0)=30$ and $15(0)+10(3)=30$.'}}]}
  ]}
]},

{ id:'m2-constraints', module:'M2', nav:'Constraints', title:'Constraints',
  objective:'Write a linear constraint and test a plan against it.',
  keywords:'constraint capacity inequality half-plane infeasible sign constraint',
  src:'CH2 s.6, s.27', slide:true, steps:3, blocks:[
  {t:'eyebrow', text:'Module 2 · Elements of a linear program'},
  {t:'title', text:'Constraints'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figCapacity,
      caption:'The capacity constraint keeps a plan on the shaded side of its line. The ticks point to that side.'}
  ], right:[
    {t:'note', kind:'def', head:'Constraint', html:'A limit every plan must respect. A linear constraint reads $a_{i1}x_1+a_{i2}x_2\\le b_i$.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Link capacity', tex:'x_1+x_2\\le 4', note:'The link carries at most $4$ units in total.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'err', head:'Common error', html:'Dropping $x_1,x_2\\ge 0$. A solver may then return negative traffic.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'def', head:'Given', html:'The plan $(4,2)$, with $x_1\\le 2$ and $x_1+x_2\\le 4$.<div class="nsep"></div>Which constraint does it break?',
        ask:{key:'m2-constraints', choices:['$x_1\\le 2$ only','$x_1+x_2\\le 4$ only','Both'], answer:2,
          why:'$4>2$ and $4+2=6>4$.'}}]}
  ]}
]},

{ id:'m2-linear', module:'M2', nav:'Linear programs', title:'Linear programs',
  objective:'Tell a linear expression from a nonlinear one.',
  keywords:'linear program programming planning linear nonlinear product term scale',
  src:'CH2 s.7–8', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 2 · Elements of a linear program'},
  {t:'title', text:'Linear programs'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figLinear,
      caption:'A linear constraint has a straight edge. A product such as $x_1x_2$ gives a curved one.'}
  ], right:[
    {t:'note', kind:'def', head:'Linear program', html:'The objective and every constraint are sums of constants times variables. Here “programming” means planning, not coding.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Linear or not', tex:'\\begin{aligned}&15x_1+10x_2 &&\\text{linear}\\\\&5x_1x_2 &&\\text{not linear}\\\\&x_1^{2}+x_2 &&\\text{not linear}\\end{aligned}',
        note:'Linear programs with millions of variables are solved every day.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The constraint $2x_1+3x_2\\le 12$.<div class="nsep"></div>Is it linear?',
        ask:{key:'m2-linear', choices:['Yes','No'], answer:0,
          why:'Each variable appears alone, multiplied by a constant.'}}]}
  ]}
]},

{ id:'m2-ex-mix', module:'M2', nav:'Worked example · traffic-mix model (1/2)', title:'Worked example: the traffic-mix model (1/2)',
  objective:'Formulate the running example as a linear program.',
  keywords:'worked example formulation traffic mix model link video data revenue',
  src:'CH2 s.9–10', slide:true, steps:2, checks:[{label:'model', model:MIXM(), ans:{}}],
  blocks:[
  {t:'eyebrow', text:'Module 2 · Worked example'},
  {t:'title', text:'Worked example: the traffic-mix model (1/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figMix(),
      caption:'The three constraint lines and the sign constraints fence the shaded set of allowed plans.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'Video demand is at most $2$ units, data demand at most $3$, link capacity $4$. Revenue is $15$ per video unit and $10$ per data unit.<div class="nsep"></div>Write the linear program.',
      ask:{key:'m2-ex-mix', q:'How many constraints besides $x_1,x_2\\ge0$?', choices:['$2$','$3$','$4$'], answer:1,
        why:'One for each limit: video demand, data demand and capacity.'}},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Method', html:'<ol class="steps"><li>Name each variable and its unit.</li><li>Write the objective as gain per unit times amount.</li><li>Write one constraint per limit, then $x\\ge 0$.</li></ol>'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Solution · the model', tex:'\\begin{aligned}\\max\\ z&=15x_1+10x_2\\\\\\text{s.t.}\\quad x_1&\\le 2\\\\x_2&\\le 3\\\\x_1+x_2&\\le 4\\\\x_1,\\,x_2&\\ge 0\\end{aligned}'}]}
  ]}
]},

{ id:'m2-ex-mix-b', module:'M2', nav:'Worked example · traffic-mix model (2/2)', title:'Worked example: the traffic-mix model (2/2)',
  objective:'Find a plan by common sense and use it to test the model.',
  keywords:'worked example common sense plan revenue 50 check intuition',
  src:'CH2 s.11', slide:true, steps:2, checks:[{label:'plan', model:MIXM(), ans:{x:[2,2], z:50}, text:{model:false}}],
  blocks:[
  {t:'eyebrow', text:'Module 2 · Worked example'},
  {t:'title', text:'Worked example: the traffic-mix model (2/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figMix({verts:[{p:[2,0], label:'\\text{fill video}', dx:12, dy:-12}, {p:[2,2], kind:'current', label:'(2,2)'}]}),
      caption:'Fill the higher-revenue class first, then use the spare capacity for data. The plan ends at $(2,2)$.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'Video earns more per unit than data.<div class="nsep"></div>After $x_1=2$, how much data fits on the link?',
      ask:{key:'m2-ex-mix-b', choices:['$1$','$2$','$3$'], answer:1,
        why:'The capacity leaves $4-2=2$ units, below the data limit $3$.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Solution', tex:'\\begin{aligned}x_1&=2,\\quad x_2=4-2=2\\\\z&=15(2)+10(2)=50\\end{aligned}'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Check', html:'$2\\le2$, $2\\le3$ and $2+2\\le4$ all hold. A solver must find $z^{*}\\ge 50$, or the model or its data is wrong.'}]}
  ]}
]},

/* ---------------------------------------------------------------- 2.2 ---- */
{ id:'m2-halfplane', module:'M2', nav:'A constraint as a half-plane', title:'A constraint as a half-plane',
  objective:'Draw a constraint line from its intercepts and find its feasible side.',
  keywords:'half-plane constraint line intercept test point origin sketch',
  src:'CH2 s.12', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 2 · Feasible region and iso-profit lines'},
  {t:'title', text:'A constraint as a half-plane'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, sketch:{label:'Draw $x_1+x_2=4$ and mark its feasible side.'}, svg:figHalfSketch,
      caption:'Draw the line through its two intercepts, then shade the side that holds the constraint.'}
  ], right:[
    {t:'note', kind:'def', head:'Half-plane', html:'The points that satisfy one linear inequality form a half-plane. Its edge is the line where the constraint holds with equality.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Method · two intercepts', tex:'\\begin{aligned}x_2=0&\\;\\Rightarrow\\;x_1=4\\\\x_1=0&\\;\\Rightarrow\\;x_2=4\\end{aligned}',
        note:'Join $(4,0)$ and $(0,4)$. The origin gives $0+0\\le4$, so its side is feasible.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The constraint $x_1+3x_2\\ge 6$.<div class="nsep"></div>Is the origin on its feasible side?',
        ask:{key:'m2-halfplane', choices:['Yes','No'], answer:1,
          why:'$0+3(0)=0$ is not at least $6$, so the feasible side is away from the origin.'}}]}
  ]}
]},

{ id:'m2-region', module:'M2', nav:'The feasible region', title:'The feasible region',
  objective:'Build the feasible region as the intersection of half-planes.',
  keywords:'feasible region intersection half-planes polygon convex corner shaded',
  src:'CH2 s.12', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 2 · Feasible region and iso-profit lines'},
  {t:'title', text:'The feasible region'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, frames:{labels:['$x_1,x_2\\ge0$','$+\\;x_1\\le 2$','$+\\;x_2\\le 3$','$+\\;x_1+x_2\\le 4$']},
      svg:v=>figBuild(v ? v.frame : 0),
      caption:'Each constraint cuts away part of the plane. The shaded polygon that is left is the feasible region.'}
  ], right:[
    {t:'note', kind:'def', head:'Feasible region', html:'The set of points that satisfy every constraint. It is the intersection of the half-planes.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Convex polygon', html:'Straight edges give a polygon with no dents. The traffic-mix region has five corners.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The point $(1.5,2.5)$.<div class="nsep"></div>Is it feasible?',
        ask:{key:'m2-region', choices:['Yes','No'], answer:0,
          why:'$1.5\\le2$, $2.5\\le3$ and $1.5+2.5=4\\le4$. It lies on the capacity edge.'}}]}
  ]}
]},

{ id:'m2-iso', module:'M2', nav:'Iso-profit lines', title:'Iso-profit lines',
  objective:'Draw the lines of equal objective value and find their slope.',
  keywords:'iso-profit line level line slope parallel objective value move',
  src:'CH2 s.13–14', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 2 · Feasible region and iso-profit lines'},
  {t:'title', text:'Iso-profit lines'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true,
      live:{controls:[{k:'z', label:'$z$', min:0, max:70, step:2, v:30}]},
      svg:v=>figIso(v ? v.z : 30),
      caption:'Move $z$. Every line keeps the same slope and moves up and to the right as $z$ grows.'}
  ], right:[
    {t:'note', kind:'def', head:'Iso-profit line', html:'The line of all plans with the same revenue $z$. For a minimization it is called an iso-cost line.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Slope', tex:'\\begin{aligned}15x_1+10x_2&=z\\\\x_2&=\\frac{z}{10}-1.5\\,x_1\\end{aligned}',
        note:'The slope is $-15/10=-1.5$ for every $z$, so the lines are parallel.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The iso-profit line for $z=30$.<div class="nsep"></div>Where does it cross the $x_2$-axis?',
        ask:{key:'m2-iso', choices:['$x_2=2$','$x_2=3$','$x_2=4.5$'], answer:1,
          why:'Put $x_1=0$: $10x_2=30$, so $x_2=3$.'}}]}
  ]}
]},

{ id:'m2-slide', module:'M2', nav:'Sliding to the optimum', title:'Sliding to the optimum',
  objective:'Slide an iso-profit line to its last contact with the region.',
  keywords:'graphical method slide iso-profit last contact optimum 50 corner',
  src:'CH2 s.15', slide:true, steps:2, checks:[{label:'optimum', model:MIXM(), ans:{x:[2,2], z:50}, text:{model:false}}],
  blocks:[
  {t:'eyebrow', text:'Module 2 · Feasible region and iso-profit lines'},
  {t:'title', text:'Sliding to the optimum'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, frames:{labels:['$z=20$','$z=40$','$z=50$: last contact','$z=60$: no feasible point']},
      svg:v=>figSlide(v ? v.frame : 0),
      caption:'Push the line in the direction of larger $z$. It leaves the region at the corner $(2,2)$.'}
  ], right:[
    {t:'note', kind:'def', head:'Graphical method', html:'<ol class="steps"><li>Draw the feasible region.</li><li>Draw one iso-profit line.</li><li>Slide it towards better $z$ until it is about to leave the region.</li><li>The last point touched is optimal.</li></ol>'},
    {t:'reveal', at:1, items:[
      {t:'eq', key:true, result:true, label:'Key result · the optimum', tex:'\\mathbf x^{*}=(2,2),\\qquad z^{*}=15(2)+10(2)=50',
        note:'It agrees with the common-sense plan.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A model asks to minimize cost.<div class="nsep"></div>Which way do you slide the iso-cost line?',
        ask:{key:'m2-slide', choices:['Towards larger $z$','Towards smaller $z$'], answer:1,
          why:'For a minimization the better direction is the one that lowers $z$.'}}]}
  ]}
]},

{ id:'m2-ex-graph', module:'M2', nav:'Worked example · a minimization (1/3)', title:'Worked example: a graphical minimization (1/3)',
  objective:'Draw the two constraint lines of a minimization and find the side of each that is allowed.',
  keywords:'worked example minimization graphical intercepts half-plane origin test region',
  src:'CH2 s.12–16', slide:true, steps:3, checks:[{label:'min', model:MODEL('min', MINX.c, MINX.cons), ans:{x:[0,4], z:8, corners:[[0,4],[3,1],[6,0]]}}],
  blocks:[
  {t:'eyebrow', text:'Module 2 · Worked example'},
  {t:'title', text:'Worked example: a graphical minimization (1/3)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figMin(false),
      caption:'Both constraints are of the $\\ge$ type, so the region lies away from the origin and has no upper edge.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'$\\min z=3x_1+2x_2$ subject to $x_1+x_2\\ge4$, $x_1+3x_2\\ge6$, $x_1,x_2\\ge0$.<div class="nsep"></div>Find the optimal plan.',
      ask:{key:'m2-ex-graph', q:'Predict the cheapest corner.', choices:['$(0,4)$','$(3,1)$','$(6,0)$'], answer:0,
        why:'Its cost is $8$, against $11$ and $18$.'}},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Method', html:'<ol class="steps"><li>Draw each line and find its allowed side.</li><li>Find the corners and compare their costs.</li></ol>'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Step 1 · intercepts', tex:'\\begin{aligned}x_1+x_2=4&:\\ \\ (4,0),\\ (0,4)\\\\x_1+3x_2=6&:\\ \\ (6,0),\\ (0,2)\\end{aligned}',
        note:'Set $x_2=0$ for the $x_1$-axis and $x_1=0$ for the $x_2$-axis. For example, $x_1=0$ in the second line gives $3x_2=6$, so $x_2=2$.'}]},
    {t:'reveal', at:3, items:[
      {t:'eq', label:'Step 2 · test the origin', tex:'(0,0):\\quad 0\\not\\ge4,\\quad 0\\not\\ge6',
        note:'The origin breaks both rows, so each allowed side is away from the origin.'}]}
  ]}
]},

{ id:'m2-ex-graph-corner', module:'M2', nav:'Worked example · a minimization (2/3)', title:'Worked example: a graphical minimization (2/3)',
  objective:'Find the three corners of the minimization region.',
  keywords:'worked example minimization corners intersection axis corner inner corner',
  src:'CH2 s.12–16', slide:true, steps:2, checks:[{label:'min', model:MODEL('min', MINX.c, MINX.cons), ans:{x:[0,4], z:8, corners:[[0,4],[3,1],[6,0]]}, text:{model:false, z:false}}],
  blocks:[
  {t:'eyebrow', text:'Module 2 · Worked example'},
  {t:'title', text:'Worked example: a graphical minimization (2/3)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figMin(false),
      caption:'The region has three corners: one on each axis and one where the two lines cross.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'The intercepts $(4,0)$, $(0,4)$ of the first line and $(6,0)$, $(0,2)$ of the second.<div class="nsep"></div>Is $(0,2)$ a corner of the region?',
      ask:{key:'m2-ex-graph-corner', choices:['Yes','No'], answer:1,
        why:'At $(0,2)$, $x_1+x_2=2<4$: the first row is broken.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 3 · corners on the axes', tex:'\\begin{aligned}x_1=0&:\\ \\ x_2\\ge4\\ \\text{and}\\ x_2\\ge2\\ \\Rightarrow\\ (0,4)\\\\x_2=0&:\\ \\ x_1\\ge4\\ \\text{and}\\ x_1\\ge6\\ \\Rightarrow\\ (6,0)\\end{aligned}',
        note:'On an axis both rows must hold, so the larger lower bound is the one that counts. The intercepts $(0,2)$ and $(4,0)$ break one row each.'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Step 4 · the inner corner', tex:'\\begin{aligned}(x_1+3x_2)-(x_1+x_2)&=6-4\\\\2x_2&=2\\;\\Rightarrow\\;x_2=1\\\\x_1&=4-1=3\\end{aligned}',
        note:'Both lines hold with equality at the crossing. Subtract the first equation from the second to remove $x_1$. The crossing is $(3,1)$.'}]}
  ]}
]},

{ id:'m2-ex-graph-b', module:'M2', nav:'Worked example · a minimization (3/3)', title:'Worked example: a graphical minimization (3/3)',
  objective:'Compare the cost at the corners, finish the minimization and check the answer.',
  keywords:'worked example minimization cost 8 corner check unbounded region finite minimum',
  src:'CH2 s.12–16', slide:true, steps:3, checks:[{label:'min', model:MODEL('min', MINX.c, MINX.cons), ans:{x:[0,4], z:8, corners:[[0,4],[3,1],[6,0]]}, text:{model:false}}],
  blocks:[
  {t:'eyebrow', text:'Module 2 · Worked example'},
  {t:'title', text:'Worked example: a graphical minimization (3/3)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figMin(true),
      caption:'The iso-cost line moves down towards the origin and last touches the region at $(0,4)$.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'The corners $(0,4)$, $(3,1)$ and $(6,0)$.<div class="nsep"></div>What is the cost at $(3,1)$?',
      ask:{key:'m2-ex-graph-b', choices:['$9$','$11$','$13$'], answer:1,
        why:'$3(3)+2(1)=11$.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 5 · cost at each corner', tex:'\\begin{aligned}z(0,4)&=3(0)+2(4)=8\\\\z(3,1)&=3(3)+2(1)=11\\\\z(6,0)&=3(6)+2(0)=18\\end{aligned}',
        note:'The region has no upper edge, but the costs $3$ and $2$ are positive and $x\\ge0$, so $z\\ge0$. A finite minimum exists, and it sits at a corner.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'ok', head:'Solution', html:'The smallest cost is at $(0,4)$: $\\mathbf x^{*}=(0,4)$ and $z^{*}=8$.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'def', head:'Check', html:'At $(0,4)$: $0+4=4\\ge4$ and $0+12=12\\ge6$. The line $3x_1+2x_2=8$ is steeper than the edge $x_1+x_2=4$, so it touches only at $(0,4)$.'}]}
  ]}
]},

/* ---------------------------------------------------------------- 2.3 ---- */
{ id:'m2-corner', module:'M2', nav:'The corner-point principle', title:'The corner-point principle',
  objective:'State the corner-point principle with its condition.',
  keywords:'corner point vertex principle optimum exists simplex basis',
  src:'CH2 s.16', slide:true, steps:3, blocks:[
  {t:'eyebrow', text:'Module 2 · The corner-point principle'},
  {t:'title', text:'The corner-point principle'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figCorners,
      caption:'The five corners of the traffic-mix region with their revenue. The best one carries the star.'}
  ], right:[
    {t:'note', kind:'def', head:'Corner point', html:'A point of the feasible region where two constraint lines cross. It is also called a vertex.'},
    {t:'reveal', at:1, items:[
      {t:'eq', key:true, result:true, label:'Key result · corner-point principle', tex:'\\text{an optimum exists}\\;\\Rightarrow\\;\\text{some corner point is optimal}',
        note:'Why: from an optimum that is not a corner, follow the iso-line, where $z$ stays the same, to an edge. On that edge $z$ cannot rise or fall, since the point is optimal. With $x\\ge0$ an edge is not a whole line, so one way leads to a corner.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'warn', head:'Condition', html:'The principle needs an optimum to exist. An infeasible or an unbounded program has none.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'def', head:'Given', html:'The traffic-mix region.<div class="nsep"></div>How many corner points does it have?',
        ask:{key:'m2-corner', choices:['$4$','$5$','$6$'], answer:1,
          why:'$(0,0)$, $(2,0)$, $(2,2)$, $(1,3)$ and $(0,3)$.'}}]}
  ]}
]},

{ id:'m2-corner-search', module:'M2', nav:'Corner-point enumeration', title:'Corner-point enumeration',
  objective:'Find every corner by solving pairs of lines and keep the feasible ones.',
  keywords:'corner enumeration crossings pairs of lines feasible infeasible evaluate table',
  src:'CH2 s.18', slide:true, steps:2, checks:[{label:'table', model:MIXM(), ans:{x:[2,2], z:50, corners:MIXC}, text:{model:false}}],
  blocks:[
  {t:'eyebrow', text:'Module 2 · The corner-point principle'},
  {t:'title', text:'Corner-point enumeration'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figCrossings,
      caption:'Five lines cross at eight points. Five are feasible (filled). Three break a constraint (hollow).'}
  ], right:[
    {t:'note', kind:'def', head:'Method', html:'<ol class="steps"><li>Solve each pair of lines for its crossing.</li><li>Drop the crossings that break a constraint.</li><li>Evaluate $z$ at the rest and keep the best.</li></ol>'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Corner table', tex:'\\begin{array}{c|ccccc}\\mathbf x&' + MIXC.map(pt).join('&') + '\\\\\\hline z&' + MIXC.map(p => num(zMix(p))).join('&') + '\\end{array}',
        note:'The best entry is $z=50$ at $(2,2)$. Large programs have far too many corners to list, so the simplex method visits only a few.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The lines $x_2=0$ and $x_1+x_2=4$ cross at $(4,0)$.<div class="nsep"></div>Is $(4,0)$ a corner point?',
        ask:{key:'m2-corner-search', choices:['Yes','No'], answer:1,
          why:'It breaks $x_1\\le2$, so it is not in the region.'}}]}
  ]}
]},

{ id:'m2-multiple', module:'M2', nav:'Multiple optima', title:'Multiple optima',
  objective:'Recognize multiple optima when the objective is parallel to an edge.',
  keywords:'multiple optima alternative optimal edge parallel slope tie slider',
  src:'CH2 s.17', slide:true, steps:2, checks:[{label:'tie', model:MIXM([10,10]), ans:{xs:[[1,3],[2,2]], z:40}, text:{model:false}}],
  blocks:[
  {t:'eyebrow', text:'Module 2 · The corner-point principle'},
  {t:'title', text:'Multiple optima'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true,
      live:{controls:[{k:'c1', label:'$c_1$', min:2, max:20, step:1, v:10}]},
      svg:v=>figTie(v ? v.c1 : 10),
      caption:'Move $c_1$ in $z=c_1x_1+10x_2$. At $c_1=10$ the iso-profit line lies along a whole edge.'}
  ], right:[
    {t:'note', kind:'def', head:'Multiple optima', html:'When the iso-profit line is parallel to an edge of the region, every point of that edge can be optimal.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Tie on the edge', tex:'\\begin{aligned}z(1,3)&=10(1)+10(3)=40\\\\z(2,2)&=10(2)+10(2)=40\\end{aligned}',
        note:'Every point between them, such as $(1.5,2.5)$, also gives $40$. A solver reports only one corner.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The objective $z=c_1x_1+10x_2$.<div class="nsep"></div>For which $c_1$ is the whole edge from $(1,3)$ to $(2,2)$ optimal?',
        ask:{key:'m2-multiple', choices:['$5$','$10$','$15$'], answer:1,
          why:'The edge lies on $x_1+x_2=4$, slope $-1$. The iso-line slope $-c_1/10$ equals $-1$ at $c_1=10$.'}}]}
  ]}
]},

{ id:'m2-unbounded', module:'M2', nav:'Unbounded programs', title:'Unbounded linear programs',
  objective:'Recognize an unbounded program and tell it from an unbounded region.',
  keywords:'unbounded linear program ray direction region missing constraint',
  src:'CH2 s.16', slide:true, steps:2, checks:[{label:'max', model:MODEL('max', [1,1], UNB), ans:{status:'unbounded'}, text:{model:false}},
    {label:'min', model:MODEL('min', [1,1], UNB), ans:{x:[0,0], z:0}, text:{model:false, x:false}}],
  blocks:[
  {t:'eyebrow', text:'Module 2 · The corner-point principle'},
  {t:'title', text:'Unbounded linear programs'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figUnbounded,
      caption:'The region runs on without end, and $z=x_1+x_2$ grows along it. No iso-profit line is the last one.'}
  ], right:[
    {t:'note', kind:'def', head:'Unbounded program', html:'A maximization is unbounded when feasible points give arbitrarily large $z$. It has no optimum.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'A ray of plans', tex:'\\begin{aligned}\\mathbf x(t)&=(2+2t,\\;t),\\quad t\\ge0\\\\z&=x_1+x_2=2+3t\\to\\infty\\end{aligned}',
        note:'Every $\\mathbf x(t)$ meets both constraints with $x_1-2x_2=2$. A real model is usually missing a constraint.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The same region, but minimize $z=x_1+x_2$.<div class="nsep"></div>Is this program unbounded?',
        ask:{key:'m2-unbounded', choices:['Yes','No'], answer:1,
          why:'$z\\ge0$ on the region, and the origin gives $z=0$. An unbounded region does not force an unbounded program.'}}]}
  ]}
]},

{ id:'m2-infeasible', module:'M2', nav:'Infeasible programs', title:'Infeasible linear programs',
  objective:'Recognize an infeasible program and show that no point fits.',
  keywords:'infeasible linear program empty region conflicting constraints',
  src:'CH2 s.6', slide:true, steps:2, checks:[{label:'model', model:MODEL('max', [1,1], INF), ans:{status:'infeasible'}, text:{obj:false}}],
  blocks:[
  {t:'eyebrow', text:'Module 2 · The corner-point principle'},
  {t:'title', text:'Infeasible linear programs'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figInfeasible,
      caption:'The ticks of the two lines point away from each other. Their feasible sides do not meet when $x\\ge 0$.'}
  ], right:[
    {t:'note', kind:'def', head:'Infeasible program', html:'A program is infeasible when no point satisfies all constraints. Its feasible region is empty.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'No common point', tex:'\\begin{aligned}x_1+2x_2&\\le 2x_1+2x_2\\\\&=2(x_1+x_2)\\le 4<6\\end{aligned}',
        note:'The first step uses $x_1\\ge0$. So $x_1+2x_2\\ge6$ fails at every point with $x_1+x_2\\le2$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Change the second constraint to $x_1+2x_2\\ge 4$.<div class="nsep"></div>Is the program feasible now?',
        ask:{key:'m2-infeasible', choices:['Yes','No'], answer:0,
          why:'The point $(0,2)$ gives $0+2\\le2$ and $0+4\\ge4$.'}}]}
  ]}
]},

{ id:'m2-ex-diet', module:'M2', nav:'Worked example · a meal plan (1/3)', title:'Worked example: a meal plan (1/3)',
  objective:'Use the equality of a three-variable model to remove one variable from the protein row.',
  keywords:'worked example meal plan diet protein carbohydrate vitamin equality eliminate substitute',
  src:'CH2 s.31–33', slide:true, steps:2, checks:[{label:'protein 180', model:MODEL('min', [4,3,2], [{a:[30,10,5], rel:'>=', b:180}, {a:[20,40,10], rel:'=', b:200}, {a:[5,2,8], rel:'<=', b:30}]),
    ans:{status:'infeasible'}, text:{obj:false}}],
  blocks:[
  {t:'eyebrow', text:'Module 2 · Worked example'},
  {t:'title', text:'Worked example: a meal plan (1/3)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figDiet,
      caption:'After $x_1$ is removed, the two remaining limits on $x_2$ leave a gap at $x_3=0$ that only grows with $x_3$.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'Servings $x_1,x_2,x_3\\ge0$ cost $4,3,2$. Protein $30x_1+10x_2+5x_3\\ge180$, carbohydrate $20x_1+40x_2+10x_3=200$, vitamins $5x_1+2x_2+8x_3\\le30$.<div class="nsep"></div>Find the cheapest plan.',
      ask:{key:'m2-ex-diet', q:'Predict the outcome.', choices:['A plan near $x_1=5$','No feasible plan'], answer:1,
        why:'The next steps show that the protein and vitamin limits cannot both hold.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 1 · use the equality', tex:'\\begin{aligned}20x_1&=200-40x_2-10x_3\\\\x_1&=10-2x_2-0.5x_3\\end{aligned}',
        note:'Move the $x_2$ and $x_3$ terms of the carbohydrate row to the right, then divide by $20$.'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Step 2 · substitute into protein', tex:'\\begin{aligned}30(10-2x_2-0.5x_3)+10x_2+5x_3&\\ge180\\\\300-60x_2-15x_3+10x_2+5x_3&\\ge180\\\\300-50x_2-10x_3&\\ge180\\end{aligned}',
        note:'Replace $x_1$, expand the product, then collect the $x_2$ and $x_3$ terms.'}]}
  ]}
]},

{ id:'m2-ex-diet-rows', module:'M2', nav:'Worked example · a meal plan (2/3)', title:'Worked example: a meal plan (2/3)',
  objective:'Substitute into the vitamin row and bring both rows to a simple form.',
  keywords:'worked example meal plan vitamin row substitute multiply by minus one reverse inequality',
  src:'CH2 s.31–33', slide:true, steps:2, checks:[{label:'protein 180', model:MODEL('min', [4,3,2], [{a:[30,10,5], rel:'>=', b:180}, {a:[20,40,10], rel:'=', b:200}, {a:[5,2,8], rel:'<=', b:30}]),
    ans:{status:'infeasible'}, text:{model:false}}],
  blocks:[
  {t:'eyebrow', text:'Module 2 · Worked example'},
  {t:'title', text:'Worked example: a meal plan (2/3)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figDiet,
      caption:'The protein row and the vitamin row, each written in $x_2$ and $x_3$ only.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'$x_1=10-2x_2-0.5x_3$ and the vitamin row $5x_1+2x_2+8x_3\\le30$.<div class="nsep"></div>A row is multiplied by $-1$. What happens to $\\le$?',
      ask:{key:'m2-ex-diet-rows', choices:['It stays $\\le$','It becomes $\\ge$'], answer:1,
        why:'Multiplying both sides by a negative number reverses the inequality.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 3 · substitute into vitamins', tex:'\\begin{aligned}5(10-2x_2-0.5x_3)+2x_2+8x_3&\\le30\\\\50-10x_2-2.5x_3+2x_2+8x_3&\\le30\\\\50-8x_2+5.5x_3&\\le30\\end{aligned}',
        note:'The same three moves as for protein: replace, expand, collect.'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Step 4 · move the constants', tex:'\\begin{aligned}50x_2+10x_3\\le120&\\;\\Rightarrow\\;5x_2+x_3\\le12\\\\-8x_2+5.5x_3\\le-20&\\;\\Rightarrow\\;8x_2-5.5x_3\\ge20\\end{aligned}',
        note:'Protein: subtract $180$, add $50x_2+10x_3$, divide by $10$. Vitamins: subtract $50$, then multiply by $-1$.'}]}
  ]}
]},

{ id:'m2-ex-diet-b', module:'M2', nav:'Worked example · a meal plan (3/3)', title:'Worked example: a meal plan (3/3)',
  objective:'Show that the meal plan is infeasible and check it.',
  keywords:'worked example meal plan infeasible bounds x2 2.4 2.5 check solver',
  src:'CH2 s.31–33', slide:true, steps:2, checks:[{label:'protein 175', model:MODEL('min', [4,3,2], [{a:[30,10,5], rel:'>=', b:175}, {a:[20,40,10], rel:'=', b:200}, {a:[5,2,8], rel:'<=', b:30}]),
    ans:{x:[5,2.5,0]}, text:{model:false, x:false}}],
  blocks:[
  {t:'eyebrow', text:'Module 2 · Worked example'},
  {t:'title', text:'Worked example: a meal plan (3/3)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figDiet,
      caption:'Protein needs a point left of the first line. Vitamins need a point right of the second. No point is both.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'$5x_2+x_3\\le12$ and $8x_2-5.5x_3\\ge20$, with $x_2,x_3\\ge0$.<div class="nsep"></div>At $x_3=0$, which range must $x_2$ lie in?',
      ask:{key:'m2-ex-diet-b', choices:['$x_2\\le2.4$ and $x_2\\ge2.5$','$2.4\\le x_2\\le2.5$'], answer:0,
        why:'$5x_2\\le12$ gives $x_2\\le2.4$, and $8x_2\\ge20$ gives $x_2\\ge2.5$.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Solution · two bounds on $x_2$', tex:'\\begin{aligned}x_2&\\le 2.4-0.2\\,x_3\\le 2.4\\\\x_2&\\ge 2.5+0.6875\\,x_3\\ge 2.5\\end{aligned}',
        note:'Divide the first row by $5$ and the second by $8$. Both use $x_3\\ge0$. Since $2.5>2.4$, no plan meets all three requirements: the model is infeasible.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Check', html:'A solver reports the status Infeasible. With a protein need of $175$ g instead, the gap closes. At $x_1=5$, $x_2=2.5$, $x_3=0$: protein $150+25=175\\ge175$, carbohydrate $100+100=200$, vitamins $25+5=30\\le30$.'}]}
  ]}
]},

/* ---------------------------------------------------------------- 2.4 ---- */
{ id:'m2-assume', module:'M2', nav:'Assumptions of LP', title:'Assumptions of linear programming',
  objective:'Name the four assumptions behind a linear program.',
  keywords:'assumptions proportionality additivity divisibility certainty linear model',
  src:'CH2 s.19', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 2 · Assumptions of linear programming'},
  {t:'title', text:'Assumptions of linear programming'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, svg:figAssume,
      caption:'A linear program approximates the real system. These four properties must hold, at least nearly.'}
  ], right:[
    {t:'note', kind:'def', head:'Four assumptions', html:'<ol class="steps"><li><b>Proportionality.</b> Each term grows in step with its variable.</li><li><b>Additivity.</b> The terms add up, with no cross terms.</li><li><b>Divisibility.</b> Variables may take fractional values.</li><li><b>Certainty.</b> Every coefficient is known.</li></ol>'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'A failed assumption', html:'If one of them fails, the answer is only an approximation. Integer programs, in Module 5, handle choices that cannot be split.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A plan must install a whole number of radios.<div class="nsep"></div>Which assumption fails?',
        ask:{key:'m2-assume', choices:['Proportionality','Divisibility','Certainty'], answer:1,
          why:'A fraction of a radio has no meaning, so the variable cannot be split.'}}]}
  ]}
]},

{ id:'m2-additive', module:'M2', nav:'Proportionality and additivity', title:'Proportionality and additivity',
  objective:'Tell a proportional, additive model from one that is not.',
  keywords:'proportionality additivity set-up charge cross term interaction economies of scale',
  src:'CH2 s.20', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 2 · Assumptions of linear programming'},
  {t:'title', text:'Proportionality and additivity'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figProp,
      caption:'Revenue $15x_1$ is a straight line through the origin. A fixed charge of $10$ shifts it down, so doubling $x_1$ no longer doubles it.'}
  ], right:[
    {t:'note', kind:'def', head:'Two properties', html:'<div class="cmp"><div><b>Proportionality.</b> Doubling $x_j$ doubles $c_jx_j$. No set-up charges, no volume discounts.</div><div><b>Additivity.</b> The total is the sum of the terms. No cross terms such as $5x_1x_2$.</div></div>'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'err', head:'Common error', html:'Writing a joint discount as a product $x_1x_2$. The model is then no longer linear.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'An objective contains the term $5x_1x_2$.<div class="nsep"></div>Which assumption fails?',
        ask:{key:'m2-additive', choices:['Proportionality','Additivity'], answer:1,
          why:'The term ties two variables together, so the effects no longer simply add.'}}]}
  ]}
]},

{ id:'m2-divisible', module:'M2', nav:'Divisibility', title:'Divisibility and rounding',
  objective:'See why rounding an LP optimum can fail.',
  keywords:'divisibility real-valued variables rounding integer infeasible lattice points',
  src:'CH2 s.21', slide:true, steps:2, checks:[{label:'LP', model:MODEL('max', [1,2], RND), ans:{x:[1.5,2], z:5.5}},
    {label:'integer', model:MODEL('max', [1,2], RND, {int:true}), ans:{x:[2,1], z:4}}],
  blocks:[
  {t:'eyebrow', text:'Module 2 · Assumptions of linear programming'},
  {t:'title', text:'Divisibility and rounding'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figRound,
      caption:'Filled dots are feasible whole-number plans, hollow ones are not. Both neighbours of the LP optimum above it are hollow.'}
  ], right:[
    {t:'note', kind:'def', head:'Divisibility', html:'A linear program lets every variable take any real value. $1.5$ units of traffic is fine, but $1.5$ radios is not.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Example', tex:'\\begin{aligned}\\max\\ z&=x_1+2x_2\\\\-2x_1+2x_2&\\le1,\\quad 2x_1+2x_2\\le7\\\\\\text{LP: }(1.5,2),\\ z&=5.5\\\\\\text{integer: }(2,1),\\ z&=4\\end{aligned}',
        note:'Rounding gives $(1,2)$ or $(2,2)$. The first breaks $-2x_1+2x_2\\le1$, the second breaks $2x_1+2x_2\\le7$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'An LP optimum is fractional and the variables must be whole numbers.<div class="nsep"></div>Is the rounded point always feasible?',
        ask:{key:'m2-divisible', choices:['Yes','No'], answer:1,
          why:'Here both roundings break a constraint. Module 5 solves such programs exactly.'}}]}
  ]}
]},

{ id:'m2-certainty', module:'M2', nav:'Certainty and sensitivity', title:'Certainty and sensitivity',
  objective:'See how far a coefficient may move before the optimal corner changes.',
  keywords:'certainty data accuracy sensitivity analysis coefficient range slider revenue',
  src:'CH2 s.22–23', slide:true, steps:2, checks:[{label:'c1 = 14', model:MIXM([14,10]), ans:{x:[2,2], z:48, range:{j:0, lo:10, hi:null}}, text:{model:false}}],
  blocks:[
  {t:'eyebrow', text:'Module 2 · Assumptions of linear programming'},
  {t:'title', text:'Certainty and sensitivity'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true,
      live:{controls:[{k:'c1', label:'$c_1$', min:2, max:30, step:1, v:14}]},
      svg:v=>figSens(v ? v.c1 : 14),
      caption:'Move the video revenue $c_1$. The optimal corner stays at $(2,2)$ for every $c_1\\ge10$.'}
  ], right:[
    {t:'note', kind:'def', head:'Certainty', html:'A linear program treats every coefficient as exact. In practice revenue, cost and capacity are estimates.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Range of $c_1$', tex:'\\begin{aligned}c_1x_1+10x_2=z&\\ \\Rightarrow\\ \\text{slope}=-\\frac{c_1}{10}\\\\x_1+x_2=4&\\ \\Rightarrow\\ \\text{slope}=-1\\\\-\\frac{c_1}{10}&\\le -1\\ \\Rightarrow\\ c_1\\ge 10\\end{aligned}',
        note:'The corner $(2,2)$ stays optimal while the iso-line is at least as steep as the edge $x_1+x_2=4$. Sensitivity analysis finds such ranges.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The video revenue falls from $15$ to $14$.<div class="nsep"></div>Does the optimal plan change?',
        ask:{key:'m2-certainty', choices:['Yes','No'], answer:1,
          why:'$14\\ge10$, so $(2,2)$ stays optimal. Only the value drops, to $z^{*}=14(2)+10(2)=48$.'}}]}
  ]}
]},

/* ---------------------------------------------------------------- 2.5 ---- */
{ id:'m2-standard', module:'M2', nav:'Standard form', title:'Standard form',
  objective:'State the standard form of a linear program.',
  keywords:'standard form maximize less than or equal non-negative right-hand side canonical',
  src:'CH2 s.24', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 2 · Standard form'},
  {t:'title', text:'Standard form'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figMix({verts:[{p:[0,0], kind:'current', label:'\\mathbf x=\\mathbf 0', dx:14, dy:-14}]}),
      caption:'The traffic-mix model is already in standard form. Its origin is a feasible corner.'}
  ], right:[
    {t:'note', kind:'def', head:'Standard form', html:'<ol class="steps"><li>The objective is maximized.</li><li>Every constraint is of the $\\le$ type.</li><li>Every right-hand side $b_i$ is at least $0$.</li><li>Every variable is at least $0$.</li></ol>'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Matrix form', tex:'\\max\\ z=\\mathbf c^{\\mathsf T}\\mathbf x\\ \\ \\text{s.t.}\\ \\ A\\mathbf x\\le\\mathbf b,\\ \\ \\mathbf x\\ge\\mathbf 0,\\ \\ \\mathbf b\\ge\\mathbf 0',
        note:'It is the canonical form of this course with the extra condition $\\mathbf b\\ge\\mathbf 0$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The constraint $x_1-x_2\\le -1$.<div class="nsep"></div>Is it in standard form?',
        ask:{key:'m2-standard', choices:['Yes','No'], answer:1,
          why:'Its right-hand side $-1$ is negative.'}}]}
  ]}
]},

{ id:'m2-standard-ex', module:'M2', nav:'The model as data', title:'The traffic-mix model as data',
  objective:'Read c, A and b of a model in standard form.',
  keywords:'standard form data matrix A vector b c functional constraints m n resource',
  src:'CH2 s.25', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 2 · Standard form'},
  {t:'title', text:'The traffic-mix model as data'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figMix(),
      caption:'Each line is one row of $A\\mathbf x\\le\\mathbf b$. The axes are the sign constraints.'}
  ], right:[
    {t:'eq', label:'Data', tex:'\\mathbf c=\\begin{bmatrix}15\\\\10\\end{bmatrix},\\quad A=\\begin{bmatrix}1&0\\\\0&1\\\\1&1\\end{bmatrix},\\quad \\mathbf b=\\begin{bmatrix}2\\\\3\\\\4\\end{bmatrix}',
      note:'$m=3$ constraints and $n=2$ variables, so $A$ is $3\\times2$.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Reading $A$', html:'Entry $a_{ij}$ is how much of resource $i$ one unit of $x_j$ uses. $b_i$ is how much of resource $i$ there is.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A third traffic class $x_3$ is added. It also uses the link.<div class="nsep"></div>What is the size of $A$ now?',
        ask:{key:'m2-standard-ex', choices:['$3\\times3$','$3\\times2$','$4\\times3$'], answer:0,
          why:'Still three constraints, now three variables. The third column of the capacity row is $1$.'}}]}
  ]}
]},

{ id:'m2-origin', module:'M2', nav:'Starting at the origin', title:'Starting at the origin',
  objective:'See why standard form gives a feasible starting corner.',
  keywords:'origin feasible corner starting point simplex adjacent corner move improve',
  src:'CH2 s.26–27', slide:true, steps:2, checks:[{label:'path end', model:MIXM(), ans:{x:[2,2], z:50}, text:{model:false}}],
  blocks:[
  {t:'eyebrow', text:'Module 2 · Standard form'},
  {t:'title', text:'Starting at the origin'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figOrigin,
      caption:'A search starts at the origin and moves along edges, here to $(2,0)$ and then to $(2,2)$. The simplex method works this way.'}
  ], right:[
    {t:'note', kind:'def', head:'Starting corner', html:'With $\\mathbf b\\ge\\mathbf 0$ the origin is feasible, because $A\\mathbf 0=\\mathbf 0\\le\\mathbf b$. It is a corner, so a search can start there.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Moving between corners', html:'Each move goes to a neighbouring corner with a larger $z$. The search stops at a corner with no better neighbour.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The path $(0,0)\\to(2,0)\\to(2,2)$.<div class="nsep"></div>What is $z=15x_1+10x_2$ at each corner?',
        ask:{key:'m2-origin', choices:['$0,\\ 30,\\ 50$','$0,\\ 20,\\ 40$','$0,\\ 30,\\ 45$'], answer:0,
          why:'$15(2)=30$, then $15(2)+10(2)=50$.'}}]}
  ]}
]},

{ id:'m2-convert', module:'M2', nav:'Converting to standard form', title:'Converting to standard form',
  objective:'Apply the three moves that bring a model to standard form.',
  keywords:'convert minimization maximization multiply by -1 free variable split negative right-hand side',
  src:'CH2 s.24, s.27', slide:true, steps:3, blocks:[
  {t:'eyebrow', text:'Module 2 · Standard form'},
  {t:'title', text:'Converting to standard form'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figFlip,
      caption:'The two inequalities describe the same half-plane. Multiplying by $-1$ reverses the sign and keeps the set.'}
  ], right:[
    {t:'eq', label:'Three moves', tex:'\\begin{aligned}\\min z&\\;\\to\\;\\max\\,(-z)\\\\\\mathbf a^{\\mathsf T}\\mathbf x\\ge b&\\;\\to\\;-\\mathbf a^{\\mathsf T}\\mathbf x\\le -b\\\\x_j\\ \\text{free}&\\;\\to\\;x_j=x_j^{+}-x_j^{-},\\ \\ x_j^{\\pm}\\ge0\\end{aligned}'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'err', head:'Common error', html:'Multiplying a constraint by $-1$ without reversing the inequality.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'warn', head:'A limit of the form', html:'A $\\ge$ constraint with $b_i>0$ turns into one with $b_i<0$. The three moves cannot put it in standard form. Module 4 handles it.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'def', head:'Given', html:'The objective $\\min z=2x_1-x_2$.<div class="nsep"></div>Which objective is maximized instead?',
        ask:{key:'m2-convert', choices:['$-2x_1+x_2$','$2x_1+x_2$','$-2x_1-x_2$'], answer:0,
          why:'$\\max(-z)=\\max(-2x_1+x_2)$ has the same optimal plan.'}}]}
  ]}
]},

{ id:'m2-ex-convert', module:'M2', nav:'Worked example · converting a model (1/2)', title:'Worked example: converting a model (1/2)',
  objective:'Convert a minimization with a $\\ge$ row and a free variable to standard form, one move at a time.',
  keywords:'worked example convert standard form free variable minimization negate objective flip inequality',
  src:'CH2 s.24', slide:true, steps:3, checks:[{label:'original', model:MODEL('min', [4,-1], [{a:[-1,2], rel:'>=', b:-3}, {a:[1,1], rel:'<=', b:5}], {free:[1]}), ans:{x:[0,5], z:-5}}],
  blocks:[
  {t:'eyebrow', text:'Module 2 · Worked example'},
  {t:'title', text:'Worked example: converting a model (1/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figConv,
      caption:'The original model, with $x_2$ free to go below zero. Its optimum is $(0,5)$ with $z^{*}=-5$.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'$\\min z=4x_1-x_2$ subject to $-x_1+2x_2\\ge-3$, $x_1+x_2\\le5$, $x_1\\ge0$, $x_2$ free.<div class="nsep"></div>Write it in standard form.',
      ask:{key:'m2-ex-convert', q:'How many variables does the standard form have?', choices:['$2$','$3$','$4$'], answer:1,
        why:'$x_1$, and $x_2$ split into $x_2^{+}$ and $x_2^{-}$.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 1 · minimize to maximize', tex:'\\min\\ z=4x_1-x_2\\;\\Longleftrightarrow\\;\\max\\ w=-z=-4x_1+x_2',
        note:'Standard form maximizes. The plan that makes $z$ smallest makes $-z$ largest, so the optimal plan does not change.'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Step 2 · turn $\\ge$ into $\\le$', tex:'-x_1+2x_2\\ge-3\\;\\Longleftrightarrow\\;x_1-2x_2\\le3',
        note:'Multiply both sides by $-1$. A negative factor reverses the inequality.'}]},
    {t:'reveal', at:3, items:[
      {t:'eq', label:'Step 3 · split the free variable', tex:'x_2=x_2^{+}-x_2^{-},\\qquad x_2^{+},\\,x_2^{-}\\ge0',
        note:'Any real number is a difference of two non-negative numbers. Now every variable has a sign constraint.'}]}
  ]}
]},

{ id:'m2-ex-convert-b', module:'M2', nav:'Worked example · converting a model (2/2)', title:'Worked example: converting a model (2/2)',
  objective:'Assemble the standard form and check that both forms give the same plan.',
  keywords:'worked example standard form substitute check same plan flip objective back',
  src:'CH2 s.24', slide:true, steps:3, checks:[{label:'original', model:MODEL('min', [4,-1], [{a:[-1,2], rel:'>=', b:-3}, {a:[1,1], rel:'<=', b:5}], {free:[1]}), ans:{x:[0,5], z:-5}, text:{model:false}},
    {label:'standard form', model:MODEL('max', [-4,1,-1], [{a:[1,-2,2], rel:'<=', b:3}, {a:[1,1,-1], rel:'<=', b:5}]), ans:{x:[0,5,0], z:5}, text:{model:false, x:false}}],
  blocks:[
  {t:'eyebrow', text:'Module 2 · Worked example'},
  {t:'title', text:'Worked example: converting a model (2/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figConv,
      caption:'The original model, with $x_2$ free to go below zero. Its optimum is $(0,5)$ with $z^{*}=-5$.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'$w=-4x_1+x_2$, the rows $x_1-2x_2\\le3$ and $x_1+x_2\\le5$, and $x_2=x_2^{+}-x_2^{-}$.<div class="nsep"></div>Which coefficient does $x_2^{-}$ take in $w$?',
      ask:{key:'m2-ex-convert-b', choices:['$+1$','$-1$'], answer:1,
        why:'$x_2$ has coefficient $+1$, and $x_2^{-}$ enters $x_2$ with a minus sign.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Solution · substitute $x_2$', tex:'\\begin{aligned}w&=-4x_1+(x_2^{+}-x_2^{-})=-4x_1+x_2^{+}-x_2^{-}\\\\x_1-2(x_2^{+}-x_2^{-})&=x_1-2x_2^{+}+2x_2^{-}\\le3\\\\x_1+(x_2^{+}-x_2^{-})&=x_1+x_2^{+}-x_2^{-}\\le5\\end{aligned}',
        note:'Replace $x_2$ and expand. All three variables are $\\ge0$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Check', html:'The standard form gives $x_1=0$, $x_2^{+}=5$, $x_2^{-}=0$, so $x_2=5-0=5$. Rows: $0-10\\le3$ and $0+5\\le5$. Then $w^{*}=-4(0)+5-0=5$ and $z^{*}=-w^{*}=-5$. It is optimal: row $2$ gives $x_2\\le5-x_1$, so $z=4x_1-x_2\\ge5x_1-5\\ge-5$.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'err', head:'Common error', html:'Forgetting to flip the objective back. The minimum cost is $z^{*}=-5$, not $5$.'}]}
  ]}
]},

/* ---------------------------------------------------------------- 2.6 ---- */
{ id:'m2-quick', module:'M2', nav:'Quick check', title:'Quick check',
  objective:'Check the module ideas with six short predictions.',
  keywords:'quick check predict slope corner multiple optima unbounded rounding standard form',
  budget:'a set of six prediction cards. The questions carry no figure',
  slide:true, steps:0, blocks:[
  {t:'eyebrow', text:'Module 2 · Quick check'},
  {t:'title', text:'Quick check'},
  {t:'grid', cols:3, gap:'22px 20px', style:'flex:1;grid-auto-rows:1fr;padding-bottom:8px', items:[
    [{t:'note', kind:'def', head:'Slope', html:'The iso-profit lines of $z=12x_1+4x_2$ have slope',
      ask:{key:'m2-qc0', choices:['$-3$','$-1/3$','$3$'], answer:0,
        why:'$x_2=z/4-3x_1$, so the slope is $-12/4=-3$.'}}],
    [{t:'note', kind:'def', head:'Bounded region', html:'A non-empty, bounded feasible region always has',
      ask:{key:'m2-qc1', choices:['an optimal corner','a unique optimum'], answer:0,
        why:'An optimum then exists, so a corner is optimal. A tie can give more than one.'}}],
    [{t:'note', kind:'def', head:'Parallel edge', html:'The iso-profit line is parallel to the last edge it touches. The program has',
      ask:{key:'m2-qc2', choices:['one optimum','infinitely many optima'], answer:1,
        why:'Every point of that edge gives the same best $z$.'}}],
    [{t:'note', kind:'def', head:'Unbounded region', html:'Minimize $z=x_1+x_2$ with $x_1,x_2\\ge0$ over an unbounded region that contains the origin. Then',
      ask:{key:'m2-qc3', choices:['$z^{*}=0$','the program is unbounded'], answer:0,
        why:'$z\\ge0$ everywhere, and the origin gives $0$.'}}],
    [{t:'note', kind:'def', head:'Rounding', html:'An LP says to build $2.6$ base stations. Rounding to $3$',
      ask:{key:'m2-qc4', choices:['is always feasible','may break a constraint'], answer:1,
        why:'The rounded point need not lie in the feasible region.'}}],
    [{t:'note', kind:'def', head:'Standard form', html:'In standard form, $\\min z=x_1-3x_2$ becomes',
      ask:{key:'m2-qc5', choices:['$\\max\\,(-x_1+3x_2)$','$\\max\\,(x_1-3x_2)$'], answer:0,
        why:'Minimizing $z$ is maximizing $-z$.'}}]
  ]}
]},

{ id:'m2-synth', module:'M2', nav:'Summary', title:'Module 2 summary',
  objective:'Collect the results this module carries forward.',
  keywords:'summary linear programming graphical method corner standard form recall',
  dark:true, steps:0, blocks:[
  {t:'eyebrow', text:'Module 2 · Summary'},
  {t:'title', text:'Module 2 summary'},
  {t:'raw', html:()=>RECALL.deck('m2', [
    {q:'What are the parts of a linear program?', glyph:GL.lin,
     a:'Decision variables, a linear objective to maximize or minimize, and linear constraints, including $\\mathbf x\\ge\\mathbf 0$.'},
    {q:'What is the feasible region?', glyph:GL.region,
     a:'The set of points that satisfy every constraint: the intersection of half-planes, a convex polygon in two variables.'},
    {q:'What is an iso-profit line?', glyph:GL.iso,
     a:'All points with one value of $z$. For $z=c_1x_1+c_2x_2$ the lines are parallel, with slope $-c_1/c_2$.'},
    {q:'How does the graphical method find the optimum?', glyph:GL.corner,
     a:'Slide the iso-profit line towards better $z$. The last point of the region it touches is optimal.'},
    {q:'What does the corner-point principle say?', glyph:GL.corner,
     a:'<b>Corner-point principle.</b> If a linear program has an optimum, at least one corner point is optimal.'},
    {q:'When are there multiple optima?', glyph:GL.tie,
     a:'When the iso-profit line is parallel to the optimal edge. Every point of that edge gives the same $z^{*}$.'},
    {q:'Unbounded or infeasible: what is the difference?', glyph:GL.unb,
     a:'<b>Unbounded:</b> $z$ improves without limit. <b>Infeasible:</b> the region is empty. Neither has an optimum.'},
    {q:'Which four assumptions does a linear program make?', glyph:GL.round,
     a:'Proportionality, additivity, divisibility and certainty. Rounding a fractional optimum can break a constraint.'},
    {q:'What is standard form?', glyph:GL.std,
     a:'<b>Standard form:</b> maximize, every constraint $\\le$, every $b_i\\ge0$, every $x_j\\ge0$. A free variable is $x_j^{+}-x_j^{-}$.'},
    {q:'Why does standard form help the simplex method?', glyph:GL.origin,
     a:'With $\\mathbf b\\ge\\mathbf 0$ the origin is a feasible corner. Module 3 starts there and moves to better neighbours.'}
  ], {cols:2})}
]},

/* ---------------------------------------------------------------- lab ---- */
{ id:'m2-lab-graph', module:'M2', nav:'Laboratory {lab} · Graphical LP', title:'Laboratory {lab} · Graphical LP',
  objective:'Move the constraints and the objective, and watch the optimal corner follow.',
  keywords:'laboratory graphical linear program drag constraint objective slope corner multiple optima unbounded infeasible',
  slide:true, steps:0, blocks:[
  {t:'eyebrow', text:'Module 2 · The corner-point principle'},
  {t:'title', text:'Laboratory {lab} · Graphical LP'},
  {t:'lab', id:'G2'}
]},

/* ---------------------------------------------------------------- code ---- */
{ id:'m2-code-model', module:'M2', nav:'Code · Writing the model', title:'Writing the model in code',
  objective:'State the traffic-mix model in PuLP, solve it and read the result.',
  keywords:'code python pulp highs model traffic mix solve status infeasible meal plan',
  slide:true, steps:0, budget:'a code page: the program prints its own result', blocks:[
  {t:'eyebrow', text:'Module 2 · Writing the model in code'},
  {t:'title', text:'Writing the model in code'},
  {t:'raw', html:()=>CODEBANK.page('m2-code-model')}
]},
{ id:'m2-code-graph', module:'M2', nav:'Code · The graphical method', title:'The graphical method in code',
  objective:'Solve the section models in PuLP and test iso-profit lines against the region.',
  keywords:'code python pulp iso-profit line minimization graphical',
  slide:true, steps:0, budget:'a code page: the program prints its own result', blocks:[
  {t:'eyebrow', text:'Module 2 · The graphical method in code'},
  {t:'title', text:'The graphical method in code'},
  {t:'raw', html:()=>CODEBANK.page('m2-code-graph')}
]},
{ id:'m2-code-corner', module:'M2', nav:'Code · Corners and special cases', title:'Corners and special cases in code',
  objective:'Solve programs with multiple optima, no bound and no feasible point.',
  keywords:'code python pulp corner multiple optima unbounded infeasible status',
  slide:true, steps:0, budget:'a code page: the program prints its own result', blocks:[
  {t:'eyebrow', text:'Module 2 · Corners and special cases in code'},
  {t:'title', text:'Corners and special cases in code'},
  {t:'raw', html:()=>CODEBANK.page('m2-code-corner')}
]},
{ id:'m2-code-assume', module:'M2', nav:'Code · Assumptions', title:'The assumptions in code',
  objective:'Test sensitivity and rounding on small programs.',
  keywords:'code python pulp sensitivity rounding integer divisibility',
  slide:true, steps:0, budget:'a code page: the program prints its own result', blocks:[
  {t:'eyebrow', text:'Module 2 · The assumptions in code'},
  {t:'title', text:'The assumptions in code'},
  {t:'raw', html:()=>CODEBANK.page('m2-code-assume')}
]},
{ id:'m2-code-standard', module:'M2', nav:'Code · Standard form', title:'Standard form in code',
  objective:'Solve a model and its standard form and compare the answers.',
  keywords:'code python pulp standard form free variable convert minimization',
  slide:true, steps:0, budget:'a code page: the program prints its own result', blocks:[
  {t:'eyebrow', text:'Module 2 · Standard form in code'},
  {t:'title', text:'Standard form in code'},
  {t:'raw', html:()=>CODEBANK.page('m2-code-standard')}
]}

];
window.SCENES_M2 = SC;
})();
