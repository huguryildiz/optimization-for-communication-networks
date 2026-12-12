/* ==========================================================================
   Module 1 — Introduction to Optimization.

   One running model carries the module: a ground station that downloads two
   products during one satellite pass. Images (x1, GB) take 2 min per GB and
   are worth 5 per GB; telemetry (x2, GB) takes 1 min per GB and is worth 3
   per GB. The pass lasts 10 min and the disk has 6 GB free. The model is
   written, solved, checked by verification, refined by validation and tested
   by sensitivity analysis. Section 1.4 then names the four model families.

   Every teaching scene is a slide (DESIGN.md): one figure on the left, two to
   four cards on the right, a prediction card headed Given on each slide.
   Sections 1.1 to 1.4 each close on a code page. Every number on these
   slides has a PASS line in verify/verify_m1.py.

   Colour follows the optimization roles: the feasible region is a green
   wash, a constraint a slate line with ticks on its feasible side, the
   objective amber, the current iterate a ringed violet dot, the optimum an
   amber star, a flow or a route teal. Red is only an error.
   ========================================================================== */
(function(){
const P = PLOT;

/* ---- the running model, written once ----------------------------------
   A constraint is {a, rel, b} (a1 x1 + a2 x2 rel b) and may carry `d`, the
   options of its drawn line. */
const SIGN = [{a:[-1,0], rel:'<=', b:0}, {a:[0,-1], rel:'<=', b:0}];
const TIME = {a:[2,1], rel:'<=', b:10, d:{label:'2x_1+x_2\\le 10', at:[4.15,1.7], dx:14}};
const DISK = {a:[1,1], rel:'<=', b:6,  d:{label:'x_1+x_2\\le 6', at:[1.0,5.0], dx:14}};
const PASS = { c:[5,3], cons:[TIME, DISK] };
/* the telemetry rule that validation adds */
const TELE = {a:[0,1], rel:'>=', b:3, d:{label:'x_2\\ge 3', at:[5.2,3], dy:-10}};

/* a number as a slide prints it */
const num = v => String(Math.round(v*1000)/1000);
const pt = p => `(${num(p[0])},${num(p[1])})`;

/* The canvas of a slide figure. A figure that grows into its column is one
   Axes, because the grown height goes to the first Axes the figure draws. */
const SZ = o => Object.assign({w:560, h:440, pad:{l:52, r:30, t:24, b:44},
  xlabel:'x_1', ylabel:'x_2', xstep:1, ystep:1}, o);

/* One two-variable figure from its data.
   o: {xr, yr, cons (drawn), extra (feasibility only), region, c, isos,
       verts:[{p, kind, label, …}], edge:[p,q], raw(a), axes} */
function lp(o){
  const a = P.Axes(SZ(Object.assign({xr:o.xr||[0,7.2], yr:o.yr||[0,7.2]}, o.axes||{})));
  const cons = o.cons || [];
  if(o.region !== false) a.region(cons.concat(o.extra || SIGN));
  if(o.raw) o.raw(a);
  (o.isos||[]).forEach(i => a.iso(o.c, i.z, Object.assign({label:i.label || `z=${num(i.z)}`}, i)));
  cons.forEach(c => a.constraint(c, c.d || {}));
  if(o.edge) a.edge(o.edge[0], o.edge[1]);
  (o.verts||[]).forEach(v => a.vertex(v.p[0], v.p[1], v));
  return a.svg();
}
/* the satellite-pass region with its two lines */
const figPass = (extra={}) => lp(Object.assign({cons:PASS.cons, c:PASS.c}, extra));

/* ---- 1.1 figures ------------------------------------------------------ */
/* Transmit power: C(p) = p + 4/p, with the limit p <= limit. */
function figPower(){
  const a = P.Axes(SZ({xr:[0,6], yr:[0,8], ystep:2, xlabel:'p\\ (\\text{W})', ylabel:'C(p)'}));
  a.region([{a:[1,0], rel:'<=', b:3}, {a:[-1,0], rel:'<=', b:0}, {a:[0,-1], rel:'<=', b:0}]);
  a.curve(p => p > 0.52 ? p + 4/p : NaN, {color:P.COL.objective});
  a.constraint({a:[1,0], rel:'<=', b:3}, {label:'p\\le 3', at:[3,7.3], dx:10});
  a.note(4.9, 4.9 + 4/4.9, 'C=p+4/p', {tex:true, color:P.COL.objective, dx:-6, dy:-16, anchor:'end', fs:15});
  a.vertex(2, 4, {kind:'opt', label:'(2,\\,4)', dx:0, dy:24, anchor:'middle'});
  return a.svg();
}
/* A plain timeline, drawn as blocks: a line, four marks, a label for each. */
function figTimeline(){
  const X = y => 30 + (y - 1935)*500/95;
  const mark = y => ({t:'line', d:`M${(X(y)-6).toFixed(1)},210 a6,6 0 1,0 12,0 a6,6 0 1,0 -12,0`, color:P.COL.coral});
  return P.blocks({w:560, h:420, items:[
    {t:'line', d:'M20,210 H540'},
    mark(1942), mark(1947), mark(1984), mark(2025),
    {t:'text', x:24, y:150, label:'1939–1945', anchor:'start', fs:16, color:P.COL.ink},
    {t:'text', x:24, y:174, label:'operations research', anchor:'start', fs:16},
    {t:'text', x:X(1947)+24, y:262, label:'1947', fs:16, color:P.COL.ink},
    {t:'text', x:X(1947)+24, y:286, label:'simplex method', fs:16},
    {t:'text', x:X(1984), y:150, label:'1984', fs:16, color:P.COL.ink},
    {t:'text', x:X(1984), y:174, label:'interior-point method', fs:16},
    {t:'text', x:X(2025)-30, y:262, label:'today', fs:16, color:P.COL.ink},
    {t:'text', x:X(2025)-30, y:286, label:'large solvers', fs:16},
    {t:'text', x:X(1940), y:330, label:'1940', fs:14},
    {t:'text', x:X(1980), y:330, label:'1980', fs:14},
    {t:'text', x:X(2020), y:330, label:'2020', fs:14},
    {t:'line', d:`M${X(1940)},210 v8 M${X(1980)},210 v8 M${X(2020)},210 v8`}
  ]});
}
/* A landscape with a local and a global best. */
const land = x => 3*Math.exp(-((x-2)**2)) + 5*Math.exp(-((x-6.5)**2)/1.5);
function figLandscape(){
  const a = P.Axes(SZ({xr:[0,10], yr:[0,6.5], xstep:2, ystep:1, xlabel:'\\text{decision } x', ylabel:'\\text{performance}'}));
  a.curve(land, {color:P.COL.objective});
  a.vertex(2, land(2), {kind:'current', label:'\\text{local best}', dx:0, dy:-22, anchor:'middle'});
  a.vertex(6.5, land(6.5), {kind:'opt', label:'\\text{global best}', dx:0, dy:-22, anchor:'middle'});
  a.arrow([0.5, land(0.5)+0.35], [1, 1.1], {len:52, color:P.COL.iterate, label:'\\text{climb}', dx:-60, dy:-6});
  return a.svg();
}

/* ---- 1.2 figures ------------------------------------------------------ */
/* The optimization cycle: three stations and four moves between them.
   k moves are drawn (0 to 4); move `hi` is drawn thick, in the iterate
   role, with its label in bold, so it is marked by shape as well. */
const MOVES = ['analysis', 'numerical methods', 'verification', 'validation, sensitivity'];
function figCycle(k, hi){
  const C = P.COL, f = v => v.toFixed(1), g = [];
  const S = P.labelScale();
  const box = (x, y, w, h, l1, l2) => {
    g.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${C.plate}" stroke="${C.ink}" stroke-width="1.6"/>`);
    const ys = l2 ? [y+h/2-4, y+h/2+18] : [y+h/2+6];
    [l1, l2].filter(Boolean).forEach((L, i) => g.push(`<text x="${x+w/2}" y="${ys[i]}" font-size="${17*S}" fill="${C.ink}" text-anchor="middle">${L}</text>`));
  };
  /* a curved arrow from p to q bending through c, head at q */
  const arc = (p, c, q, on, lab, lx, ly) => {
    const col = on ? C.iterate : C.ink, w = on ? 3.6 : 1.6;
    const ux = q[0]-c[0], uy = q[1]-c[1], n = Math.hypot(ux, uy), dx = ux/n, dy = uy/n;
    const e = [q[0]-dx*9, q[1]-dy*9];
    g.push(`<path d="M${f(p[0])},${f(p[1])} Q${f(c[0])},${f(c[1])} ${f(e[0])},${f(e[1])}" fill="none" stroke="${col}" stroke-width="${w}"/>`);
    g.push(`<path d="M${f(q[0])},${f(q[1])} L${f(q[0]-dx*12-dy*6)},${f(q[1]-dy*12+dx*6)} L${f(q[0]-dx*12+dy*6)},${f(q[1]-dy*12-dx*6)} Z" fill="${col}"/>`);
    lab.split('\n').forEach((L, i) => g.push(`<text x="${lx}" y="${ly+i*22}" font-size="${16*S}" fill="${on ? C.iterate : C.muted}" font-weight="${on ? 700 : 400}" text-anchor="middle" paint-order="stroke" stroke="var(--fig-halo,#FCF9F3)" stroke-width="${3.4*S}">${L}</text>`));
  };
  box(10, 185, 160, 70, 'real', 'problem');
  box(200, 185, 160, 70, 'model and', 'method');
  box(390, 185, 160, 70, 'computer', 'code');
  const A = [
    () => arc([110,183], [190,80], [262,183], hi===0, 'analysis', 190, 110),
    () => arc([300,183], [380,80], [452,183], hi===1, 'numerical\nmethods', 382, 96),
    () => arc([452,257], [380,360], [300,257], hi===2, 'verification', 382, 350),
    () => arc([262,257], [190,360], [110,257], hi===3, 'validation,\nsensitivity', 190, 336)
  ];
  A.slice(0, k).forEach(d => d());
  return `<svg viewBox="0 0 560 440" xmlns="http://www.w3.org/2000/svg" role="img" font-family="Inter,-apple-system,sans-serif" aria-label="The optimization cycle">${g.join('')}</svg>`;
}
/* Facts from the operator, each sent to the part of the model it becomes. */
function figFacts(){
  const C = P.COL;
  const rows = [
    ['choose GB of images and telemetry', 'variables', C.ink],
    ['images are worth 5 per GB', 'objective', C.objective],
    ['the pass lasts 10 minutes', 'constraint', C.constraint],
    ['the disk has 6 GB free', 'constraint', C.constraint],
    ['the dish is painted white', 'dropped', C.muted],
    ['the pass starts at 14:05', 'dropped', C.muted]
  ];
  const items = [];
  rows.forEach(([fact, part, col], i) => {
    const y = 60 + i*62;
    items.push({t:'text', x:16, y, label:fact, anchor:'start', fs:16, color:C.ink});
    items.push({t:'arrow', x1:356, y1:y-5, x2:404, y2:y-5, color:C.muted});
    items.push({t:'text', x:414, y, label:part, anchor:'start', fs:16, color:col});
  });
  return P.blocks({w:560, h:420, items});
}
/* The disk estimate s moves the disk line and the plan. */
function figDisk(s){
  const disk = {a:[1,1], rel:'<=', b:s, d:{label:`x_1+x_2\\le ${num(s)}`, at:[0.9,s-0.9], dx:14}};
  const p = [10 - s, 2*s - 10];
  return lp({cons:[TIME, disk], c:PASS.c,
    verts:[{p, kind:'opt', label:pt(p), dx:14, dy:-8}]});
}
/* Two nearly parallel lines: x1 + x2 = 4 and x1 + 1.1 x2 = b. */
function figNear(t){
  const u = Math.max(0, Math.min(1, t||0)), b = 4.2 + 0.1*u;
  const x2 = (b - 4)/0.1, x1 = 4 - x2;
  const a = P.Axes(SZ({xr:[0,4.6], yr:[0,4.6]}));
  a.constraint({a:[1,1], rel:'=', b:4}, {label:'x_1+x_2=4', at:[3.6,0.4], dx:12});
  a.constraint({a:[1,1.1], rel:'=', b}, {color:P.COL.muted, dash:'7 5', label:`x_1+1.1x_2=${num(b)}`, at:[0.25,(b-0.25)/1.1], dx:12, dy:-12});
  a.vertex(x1, x2, {kind:'current', label:pt([x1, x2]), dx:16, dy:-6});
  return a.svg();
}

/* ---- 1.3 figures ------------------------------------------------------ */
/* The written model, the coded time row as a dashed line, and the plan the
   code returned, hollow because it lies outside the written region. */
function figVerify(){
  return figPass({raw: a => a.constraint({a:[1,2], rel:'=', b:10},
      {color:P.COL.muted, dash:'7 5', label:'\\text{code: } x_1+2x_2=10', at:[1.0,4.5], dx:12, dy:-12}),
    verts:[{p:[6,0], kind:'hollow', label:'(6,0)', dx:0, dy:-18, anchor:'middle', labelColor:P.COL.ink}]});
}
/* The region the faulty code solves, with its optimum (6,0). */
const CODED = [{a:[1,2], rel:'<=', b:10, d:{label:'x_1+2x_2\\le 10', at:[1.2,4.4], dx:12, dy:-10}}, DISK];
function figCoded(){
  return lp({cons:CODED, c:PASS.c, isos:[{z:30, solid:true, label:'z=30', at:[4.3,2.83], dx:12}],
    verts:[{p:[6,0], kind:'opt', label:'(6,0)', dx:0, dy:-20, anchor:'middle'}]});
}
/* The running model with the telemetry rule drawn; the old plan ringed. */
function figValidate(){
  return figPass({cons:[TIME, DISK, TELE], region:false,
    raw: a => a.region([TIME, DISK].concat(SIGN)),
    verts:[{p:[4,2], kind:'current', label:'(4,2)', dx:16, dy:4}]});
}
/* The refined model and its optimum. */
function figRefined(){
  return figPass({cons:[TIME, DISK, TELE], c:PASS.c, isos:[{z:24, solid:true, label:'z^{*}=24', at:[1.3,5.83], dx:12, dy:-6}],
    verts:[{p:[0,3], label:'(0,3)', dx:12, dy:16}, {p:[0,6], label:'(0,6)', dx:12, dy:4},
           {p:[3,3], kind:'opt', label:'(3,3)', dx:14, dy:16}]});
}
/* Sensitivity: the reader sets the image value c1. */
const PASSC = [[0,0],[5,0],[4,2],[0,6]];
function figSens(c1){
  const c = [c1, 3], z = p => c[0]*p[0] + c[1]*p[1];
  const best = Math.max(...PASSC.map(z)), opt = PASSC.filter(p => Math.abs(z(p) - best) < 1e-9);
  return lp({cons:PASS.cons, c, edge: opt.length > 1 ? opt : null,
    isos:[{z:best, solid:true, label:`z^{*}=${num(best)}`}],
    verts: opt.map(p => ({p, kind:'opt', label:pt(p), dx:12, dy:-12}))});
}
/* z*(c1) as the best of the three plan values. */
function figScen(){
  const a = P.Axes(SZ({xr:[0,9], yr:[0,50], xstep:1, ystep:10, xlabel:'c_1', ylabel:'z^{*}'}));
  const zs = c => Math.max(18, 4*c + 6, 5*c);
  a.curve(() => 18, {color:P.COL.muted, dash:'5 5', width:1.6});
  a.curve(c => 4*c + 6, {color:P.COL.muted, dash:'5 5', width:1.6});
  a.curve(c => 5*c, {color:P.COL.muted, dash:'5 5', width:1.6});
  a.curve(zs, {color:P.COL.objective, width:3});
  a.note(0.4, 18, '(0,6)', {tex:true, color:P.COL.ink, dy:-12, fs:15});
  a.note(4.2, 4*4.2 + 6, '(4,2)', {tex:true, color:P.COL.ink, dx:-14, dy:-12, anchor:'end', fs:15});
  a.note(7.6, 38, '(5,0)', {tex:true, color:P.COL.ink, dx:-14, dy:-4, anchor:'end', fs:15});
  a.vertex(3, 18, {label:'c_1=3', dx:10, dy:24});
  a.vertex(6, 30, {label:'c_1=6', dx:12, dy:20});
  return a.svg();
}

/* ---- 1.4 figures ------------------------------------------------------ */
/* The family chart: four questions, four families and a nonlinear exit. */
function figFamilies(){
  const q = (y, l) => ({t:'box', x:16, y, w:260, h:52, label:l});
  const fam = (y, l) => ({t:'box', x:364, y, w:184, h:52, label:l});
  const yes = y => ({t:'arrow', x1:278, y1:y+26, x2:362, y2:y+26, label:'yes'});
  const no = y => ({t:'arrow', x1:146, y1:y+54, x2:146, y2:y+84});
  const noL = y => ({t:'text', x:162, y:y+75, label:'no', anchor:'start', fs:15, italic:true});
  /* rows 86 apart; the last question sends "no" to the nonlinear exit */
  return P.blocks({w:560, h:428, items:[
    q(16, 'decisions in stages?'), fam(16, 'dynamic program'), yes(16), no(16), noL(16),
    q(102, 'whole numbers needed?'), fam(102, 'integer program'), yes(102), no(102), noL(102),
    q(188, 'flow on a network?'), fam(188, 'network model'), yes(188), no(188), noL(188),
    q(274, 'all relations linear?'), fam(274, 'linear program'), yes(274), no(274), noL(274),
    {t:'box', x:16, y:360, w:260, h:52, label:'nonlinear program'}
  ]});
}
/* A small directed graph. nodes: {id:[x,y]}; arcs: [{u, v, label, at:[dx,dy], thick, color}];
   tags: [{x, y, label, color}]. Every label is TeX on a halo. */
function graph(o){
  const C = P.COL, f = v => v.toFixed(1), g = [], R = 25, W = o.w || 560;
  (o.arcs||[]).forEach(e => {
    const p = o.nodes[e.u], q = o.nodes[e.v];
    const dx = q[0]-p[0], dy = q[1]-p[1], n = Math.hypot(dx, dy), ux = dx/n, uy = dy/n;
    const s = [p[0]+ux*R, p[1]+uy*R], t = [q[0]-ux*R, q[1]-uy*R], col = e.color || C.ink;
    const w = e.thick ? 4.2 : 1.8;
    g.push(`<line x1="${f(s[0])}" y1="${f(s[1])}" x2="${f(t[0]-ux*10)}" y2="${f(t[1]-uy*10)}" stroke="${col}" stroke-width="${w}"/>`);
    g.push(`<path d="M${f(t[0])},${f(t[1])} L${f(t[0]-ux*14-uy*6.5)},${f(t[1]-uy*14+ux*6.5)} L${f(t[0]-ux*14+uy*6.5)},${f(t[1]-uy*14-ux*6.5)} Z" fill="${col}"/>`);
  });
  (o.arcs||[]).forEach(e => {
    if(!e.label) return;
    const p = o.nodes[e.u], q = o.nodes[e.v], k = e.k != null ? e.k : 0.5;
    const x = p[0] + (q[0]-p[0])*k + e.at[0], y = p[1] + (q[1]-p[1])*k + e.at[1];
    g.push(P.texName(e.label, {xMid:x, baseline:y, size:17, color:e.lcolor || e.color || C.ink, figW:W}));
  });
  Object.entries(o.nodes).forEach(([id, p]) => {
    g.push(`<circle cx="${p[0]}" cy="${p[1]}" r="${R}" fill="${C.plate}" stroke="${C.ink}" stroke-width="1.8"/>`);
    g.push(P.texName(o.names && o.names[id] || id, {xMid:p[0], baseline:p[1]+8, size:18, color:C.ink, figW:W}));
  });
  (o.tags||[]).forEach(t => g.push(P.texName(t.label, {xMid:t.x, baseline:t.y, size:16, color:t.color || C.iterate, figW:W})));
  return `<svg viewBox="0 0 ${W} ${o.h || 420}" xmlns="http://www.w3.org/2000/svg" role="img" font-family="Inter,-apple-system,sans-serif">${g.join('')}</svg>`;
}
/* The shipping network: units go from ST to LA through three European and
   two American ports. Each arc carries its maximum flow and its capacity,
   [u, v, capacity, flow]; a full arc is drawn thick. verify_m1.py checks the
   capacities, the conservation at every port and that this flow is the only
   maximum flow. */
const SHIP = {nodes:{LA:[62,232], NY:[212,140], NO:[212,334], RO:[362,72], BO:[362,226], LI:[362,382], ST:[500,226]},
  arcs:[['ST','RO',50,50], ['ST','BO',70,70], ['ST','LI',40,30], ['RO','NY',60,50], ['BO','NY',40,30],
        ['BO','NO',50,40], ['LI','NO',30,30], ['NY','LA',80,80], ['NO','LA',70,70]]};
/* where each label sits: fraction along the arc and the side offset */
const SHIPLAB = {STRO:[0.5,18], STBO:[0.5,-16], STLI:[0.5,-18], RONY:[0.5,18], BONY:[0.5,-16],
                 BONO:[0.5,16], LINO:[0.5,-16], NYLA:[0.5,18], NOLA:[0.5,-16]};
function figShip(){
  const F = P.COL.flow, names = {};
  Object.keys(SHIP.nodes).forEach(k => { names[k] = `\\text{${k}}`; });
  return P.graph({w:560, h:440, r:24, nodes:SHIP.nodes, names, aria:'Shipping network from ST to LA with flow over capacity on each arc',
    edges:SHIP.arcs.map(([u, v, c, f]) => ({u, v, dir:true, label:`${f}/${c}`, at:SHIPLAB[u+v][0], off:SHIPLAB[u+v][1],
      color:F, lcolor:P.COL.ink, width:f === c ? 4.2 : 1.8, size:16}))});
}
/* The stage graph; frame k shows the backward values of stage 3-k on. */
const DPN = {S:[50,210], A1:[200,90], A2:[200,330], B1:[360,90], B2:[360,330], T:[510,210]};
const DPNAME = {S:'S', A1:'A_1', A2:'A_2', B1:'B_1', B2:'B_2', T:'T'};
function figDP(t){
  const k = Math.round(Math.max(0, Math.min(3, t||0))), F = P.COL.flow;
  const on = (u, v) => k === 3 && ((u==='S'&&v==='A2') || (u==='A2'&&v==='B1') || (u==='B1'&&v==='T'));
  const arc = (u, v, c, kk, at) => ({u, v, label:String(c), k:kk, at, thick:on(u,v), color:on(u,v) ? F : P.COL.ink, lcolor:P.COL.ink});
  const tags = [];
  if(k >= 1){ tags.push({x:360, y:58, label:'f=4'}, {x:360, y:392, label:'f=6'}); }
  if(k >= 2){ tags.push({x:200, y:58, label:'f=9'}, {x:200, y:392, label:'f=5'}); }
  if(k >= 3){ tags.push({x:50, y:172, label:'f=9'}); }
  return graph({nodes:DPN, names:DPNAME, tags, arcs:[
    arc('S','A1',2,0.5,[-14,-10]), arc('S','A2',4,0.5,[-14,24]),
    arc('A1','B1',7,0.5,[0,-12]), arc('A2','B2',5,0.5,[0,30]),
    arc('A1','B2',3,0.22,[18,4]), arc('A2','B1',1,0.22,[18,12]),
    arc('B1','T',4,0.5,[16,-10]), arc('B2','T',6,0.5,[16,24])]});
}
/* A schedule of four jobs on five machines. JOBS[j] lists job j's
   operations in the order it visits the machines: [machine, start, end].
   Bars carry their job number; the finish time of the last job is dashed in
   the objective role. verify_m1.py checks that the schedule is feasible and
   that no schedule of these operations ends before 81. */
const JOBS = {1:[[1,7,23],[2,23,29],[3,29,46],[5,46,53],[4,55,64]],
              2:[[5,15,31],[4,31,41],[1,53,69],[3,69,74],[2,74,81]],
              3:[[4,0,18],[3,18,29],[5,31,42],[1,42,53],[2,53,61]],
              4:[[5,0,15],[1,23,41],[4,41,55],[3,55,61],[2,61,69]]};
/* The same jobs as a mixed-integer model for the checks: the start time of
   every operation, the finish time C, and one order binary for each pair of
   jobs on a machine (M is the total work, longer than any schedule). min C. */
function jobShop(J){
  const ops = [], at = {};
  Object.entries(J).forEach(([j, list]) => list.forEach(([m, s, e]) => { at[j + '_' + m] = ops.length; ops.push({j, m, p:e - s}); }));
  const jobs = Object.keys(J), nS = ops.length, M = ops.reduce((t, o) => t + o.p, 0), pairs = [];
  for(let m = 1; m <= 5; m++) for(let i = 0; i < jobs.length; i++) for(let k = i + 1; k < jobs.length; k++) pairs.push([m, jobs[i], jobs[k]]);
  const n = nS + 1 + pairs.length, C = nS, cons = [];
  const row = (terms, b) => { const a = new Array(n).fill(0); terms.forEach(([k, v]) => { a[k] += v; }); cons.push({a, rel:'<=', b}); };
  jobs.forEach(j => J[j].forEach(([m], q) => {
    const u = at[j + '_' + m], next = J[j][q + 1];
    if(next) row([[u, 1], [at[j + '_' + next[0]], -1]], -ops[u].p);   /* the job's next operation waits */
    else row([[u, 1], [C, -1]], -ops[u].p);                            /* the last operation ends by C */
  }));
  pairs.forEach(([m, i, k], q) => {
    const u = at[i + '_' + m], v = at[k + '_' + m], y = nS + 1 + q;
    row([[u, 1], [v, -1], [y, M]], M - ops[u].p);                       /* y = 1: job i first */
    row([[v, 1], [u, -1], [y, -M]], -ops[v].p);                         /* y = 0: job k first */
    row([[y, 1]], 1);
  });
  const c = new Array(n).fill(0); c[C] = 1;
  return {sense:'min', c, cons, int:c.map((_, k) => k > nS ? 1 : 0)};
}
function figGantt(){
  const C = P.COL;
  const a = P.Axes(SZ({xr:[0,88], yr:[0.4,5.6], xstep:10, ystep:1, xlabel:'\\text{time}', ylabel:'\\text{machine}'}));
  Object.entries(JOBS).forEach(([j, ops]) => ops.forEach(([m, s, e]) => {
    a.rect(s, m - 0.32, e, m + 0.32, {fill:C.plate, stroke:C.ink, width:1.6});
    a.note((s + e)/2, m, j, {tex:true, anchor:'middle', dy:3, fs:16, color:C.ink});
  }));
  /* the finish time of the last job */
  a.vline(81, {color:C.objective, dash:'7 5', width:2.2, opacity:1});
  a.note(81, 5.45, 'C_{\\max}=81', {tex:true, anchor:'end', dx:-8, dy:4, fs:16, color:C.ink});
  return a.svg();
}
/* The satellite capacity plan: the box of demand caps with the corner the
   power limit cuts off. Oblique view, x1 down to the left, x2 right, x3 up;
   the three edges at the origin lie behind the solid and are dashed. */
const CHIP = {c:[58,43,5], cons:[{a:[50,55,40], rel:'<=', b:10000}, {a:[1,0,0], rel:'<=', b:70}, {a:[0,1,0], rel:'<=', b:80}, {a:[0,0,1], rel:'<=', b:65}]};
const PRC = p => [185 + 3.1*(p[1] - 0.55*p[0]), 285 + 3.1*(0.4*p[0] - 0.08*p[1] - p[2])];
function figChip(){
  const C = P.COL, S = P.labelScale(), W = 560, f = v => v.toFixed(1), g = [], L = [];
  /* the corners: the box, and the three points where the power plane cuts it */
  const V = {O:[0,0,0], A:[70,0,0], B:[0,80,0], Cz:[0,0,65], AB:[70,80,0], AC:[70,0,65], BC:[0,80,65],
             P1:[70,80,52.5], P2:[70,3900/55,65], P3:[60,80,65]};
  const at = k => PRC(V[k]);
  /* a translucent face is drawn as an rgba wash, the form a region plate takes */
  const wash = (hex, op) => `rgba(${[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(',')},${op})`;
  const poly = (ks, fill, op) => g.push(`<polygon points="${ks.map(k => at(k).map(f).join(',')).join(' ')}" fill="${wash(fill, op)}" stroke="none"/>`);
  const line = (p, q, col, w, dash) => g.push(`<line x1="${f(p[0])}" y1="${f(p[1])}" x2="${f(q[0])}" y2="${f(q[1])}"`
    + ` stroke="${col}" stroke-width="${w}" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`);
  /* axes beyond the box, with a head and a name */
  [[[70,0,0], [86,0,0], 'x_1', [-16,18,'end']], [[0,80,0], [0,100,0], 'x_2', [10,8,'start']],
   [[0,0,65], [0,0,82], 'x_3', [10,6,'start']]].forEach(([p0, p1, nm, d]) => {
    const o = PRC(p0), q = PRC(p1), n = Math.hypot(q[0]-o[0], q[1]-o[1]), ux = (q[0]-o[0])/n, uy = (q[1]-o[1])/n;
    line(o, [q[0]-ux*8, q[1]-uy*8], C.muted, 1.4);
    g.push(`<path d="M${f(q[0])},${f(q[1])}L${f(q[0]-ux*12-uy*5)},${f(q[1]-uy*12+ux*5)}L${f(q[0]-ux*12+uy*5)},${f(q[1]-uy*12-ux*5)}Z" fill="${C.muted}"/>`);
    const pos = d[2] === 'end' ? {xRight:q[0]+d[0]} : {xLeft:q[0]+d[0]};
    L.push(P.texName(nm, Object.assign({baseline:q[1]+d[1], size:18, color:C.ink, figW:W}, pos)));
  });
  /* the faces seen from the front, the cut face of the power limit darker */
  poly(['A','AB','P1','P2','AC'], C.region, .16); poly(['B','AB','P1','P3','BC'], C.region, .16);
  poly(['Cz','AC','P2','P3','BC'], C.region, .16); poly(['P1','P2','P3'], C.constraint, .22);
  /* edges: dashed behind, solid in front, the power cut in the constraint role */
  [['O','A'], ['O','B'], ['O','Cz']].forEach(([u, v]) => line(at(u), at(v), C.muted, 1.6, '6 5'));
  [['A','AB'], ['A','AC'], ['B','AB'], ['B','BC'], ['Cz','AC'], ['Cz','BC'], ['AB','P1'], ['AC','P2'], ['BC','P3']]
    .forEach(([u, v]) => line(at(u), at(v), C.ink, 1.8));
  [['P1','P2'], ['P2','P3'], ['P3','P1']].forEach(([u, v]) => line(at(u), at(v), C.constraint, 2.6));
  /* the caps on the axes and the optimum */
  [['A', '70', 14, 22, 'mid'], ['B', '80', 0, 26, 'mid'], ['Cz', '65', -12, -8, 'end']].forEach(([k, t, dx, dy, an]) => {
    const [X, Y] = at(k), pos = an === 'end' ? {xRight:X+dx} : {xMid:X+dx};
    L.push(P.texName(t, Object.assign({baseline:Y+dy, size:16, color:C.ink, figW:W}, pos)));
  });
  const [X, Y] = at('P1'), pts = [];
  for(let i = 0; i < 10; i++){ const t = -Math.PI/2 + i*Math.PI/5, r = i % 2 ? 4.4*S : 10*S; pts.push(f(X + r*Math.cos(t)) + ',' + f(Y + r*Math.sin(t))); }
  g.push(`<polygon points="${pts.join(' ')}" fill="${C.objective}" stroke="${C.ink}" stroke-width="1.2" stroke-linejoin="round"/>`);
  L.push(P.texName('(70,80,52.5)', {xRight:X-14, baseline:Y+14, size:16, color:C.ink, figW:W}));
  return `<svg viewBox="0 0 ${W} 440" xmlns="http://www.w3.org/2000/svg" role="img" font-family="Inter,-apple-system,sans-serif"`
    + ` aria-label="The box of demand caps with one corner cut off by the power limit; the optimum (70, 80, 52.5) is on the cut">${g.join('')}${L.join('')}</svg>`;
}

/* ---- the recall deck's sketches (dark-theme tokens, summary is navy) ---- */
const GL = {
  cycle:'<svg viewBox="0 0 92 44"><rect x="4" y="16" width="20" height="12" fill="none" stroke="#E6E2D9" stroke-width="1.4"/><rect x="36" y="16" width="20" height="12" fill="none" stroke="#E6E2D9" stroke-width="1.4"/><rect x="68" y="16" width="20" height="12" fill="none" stroke="#E6E2D9" stroke-width="1.4"/><path d="M14,14Q30,0 46,14M46,14Q62,0 78,14M78,30Q62,44 46,30M46,30Q30,44 14,30" stroke="#AC99DC" stroke-width="1.6" fill="none"/></svg>',
  region:'<svg viewBox="0 0 92 44"><polygon points="8,38 48,38 40,24 8,8" fill="rgba(130,194,123,.25)"/><path d="M8,6L56,40M4,36L52,26" stroke="#8FB8DC" stroke-width="1.6" fill="none"/><path d="M40,19l2.2,4.6 5,.6-3.7,3.4 1,5-4.5-2.5-4.5,2.5 1-5-3.7-3.4 5-.6z" fill="#E5B255"/></svg>',
  hollow:'<svg viewBox="0 0 92 44"><polygon points="8,38 40,38 32,24 8,8" fill="rgba(130,194,123,.25)"/><circle cx="64" cy="38" r="4" fill="none" stroke="#A9B0B8" stroke-width="1.6"/></svg>',
  sens:'<svg viewBox="0 0 92 44"><path d="M6,30H34L62,12L86,4" stroke="#E5B255" stroke-width="2" fill="none"/><circle cx="34" cy="30" r="2.6" fill="#E6E2D9"/><circle cx="62" cy="12" r="2.6" fill="#E6E2D9"/></svg>',
  peaks:'<svg viewBox="0 0 92 44"><path d="M4,40C14,40 16,18 24,18C32,18 34,40 44,40C56,40 58,6 68,6C78,6 80,40 88,40" stroke="#E5B255" stroke-width="1.8" fill="none"/><circle cx="24" cy="18" r="3" fill="#AC99DC"/></svg>',
  near:'<svg viewBox="0 0 92 44"><path d="M6,40L86,6M6,34L86,10" stroke="#8FB8DC" stroke-width="1.6" fill="none"/></svg>',
  flow:'<svg viewBox="0 0 92 44"><circle cx="10" cy="22" r="6" fill="none" stroke="#E6E2D9" stroke-width="1.4"/><circle cx="46" cy="8" r="6" fill="none" stroke="#E6E2D9" stroke-width="1.4"/><circle cx="46" cy="36" r="6" fill="none" stroke="#E6E2D9" stroke-width="1.4"/><circle cx="82" cy="22" r="6" fill="none" stroke="#E6E2D9" stroke-width="1.4"/><path d="M16,19L40,10M16,25L40,34M52,10L76,19M52,34L76,25" stroke="#4FBECE" stroke-width="2"/></svg>',
  bits:'<svg viewBox="0 0 92 44"><path d="M6,40L86,4" stroke="#E5B255" stroke-width="2" fill="none"/><path d="M6,40H88M6,40V4" stroke="#A9B0B8" stroke-width="1.2" fill="none"/></svg>',
  stages:'<svg viewBox="0 0 92 44"><circle cx="8" cy="22" r="4" fill="#E6E2D9"/><circle cx="36" cy="8" r="4" fill="#E6E2D9"/><circle cx="36" cy="36" r="4" fill="#E6E2D9"/><circle cx="62" cy="8" r="4" fill="#E6E2D9"/><circle cx="62" cy="36" r="4" fill="#E6E2D9"/><circle cx="86" cy="22" r="4" fill="#E6E2D9"/><path d="M8,22L36,36L62,8L86,22" stroke="#4FBECE" stroke-width="2" fill="none"/></svg>'
};

const SC = [

/* ---------------------------------------------------------------- 1.0 ---- */
{ id:'m1-open', module:'M1', nav:'Module 1 opening', title:'Introduction to Optimization',
  objective:'Name what the module covers.',
  keywords:'module 1 overview optimization cycle model families',
  dark:true, steps:0, blocks:[
  {t:'eyebrow', text:'Module 1 · Introduction to Optimization'},
  {t:'title', level:1, text:'Introduction to Optimization'},
  {t:'lede', text:'An optimization model states a choice, a goal and the limits on the choice. This module builds such a model, checks it and names the families of models the course solves.'},
  /* two results of the module on the left; on the right a figure of the
     module, which playOpener() in 90_app.js draws in on arrival */
  {t:'cols', ratio:'c-6-6', vcenter:true, left:[
    {t:'stack', style:'--ts:1.6;gap:34px', items:[
    {t:'note', kind:'warn', head:'Result 1', html:'<span style="color:var(--graphite)">An optimization model states three things: the decisions, an objective to maximize or minimize, and the constraints every plan must meet.</span>'},
    {t:'note', kind:'warn', head:'Result 2', html:'<span style="color:var(--graphite)">A model is checked twice. Verification asks whether the code solves the model as written. Validation asks whether the model describes the real problem.</span>'}
    ]}
  ], right:[
    {t:'fig', svg:()=>figCycle(4)}
  ]}
]},

/* ---------------------------------------------------------------- 1.1 ---- */
{ id:'m1-what', module:'M1', nav:'Optimization problems', title:'Optimization problems',
  objective:'Say what an optimization problem asks, with one small example.',
  keywords:'optimization decision goal limit objective constraint transmit power best',
  src:'CH1 s.2–3',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 1 · Optimization and its models'},
  {t:'title', text:'Optimization problems'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figPower,
      caption:'The cost $C$ of a radio link against its transmit power $p$. The best allowed power is the lowest point of the curve inside the limit.'}
  ], right:[
    {t:'note', kind:'def', head:'Optimization', html:'Choose the values of some decisions that give the best value of a goal while every limit holds. The limits model scarce resources.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Example', tex:'\\min_{p}\\ C(p)=p+\\frac{4}{p}\\quad\\text{s.t.}\\quad p\\le 3',
        note:'$p$ is the power in watts. The term $p$ is an energy cost, and $4/p$ an error cost that falls as $p$ grows. On $0<p\\le3$, setting $C\'(p)=1-4/p^{2}=0$ gives $p=2$. The slope is negative below $2$ and positive above it, so $p=2$ is the minimum, with $C=2+2=4$. The term $4/p$ is not linear, so this is a nonlinear program.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A new rule tightens the limit to $p\\le1.5$.<div class="nsep"></div>Where is the best allowed power now?',
        ask:{key:'m1-what', choices:['$p=2$','$p=1.5$','$p=0.5$'], answer:1,
          why:'$C$ falls all the way from $p=0.5$ to $p=2$, so the best allowed point is the limit: $C(1.5)\\approx4.17$.'}}]}
  ]}
]},

{ id:'m1-history', module:'M1', nav:'Origins of optimization', title:'Origins of optimization',
  objective:'Place the main methods of the course in time.',
  keywords:'history operations research world war simplex Dantzig 1947 interior point 1984 programming planning',
  src:'CH1 s.4–9', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 1 · Optimization and its models'},
  {t:'title', text:'Origins of optimization'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figTimeline,
      caption:'Methods for planning with limited resources grew with the computer. The simplex method is the subject of Module 3.'}
  ], right:[
    {t:'note', kind:'def', head:'Operations research', html:'Planning the supply of fuel, vehicles and people in the Second World War grew into the field of operations research.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Linear programming', html:'Dantzig published the simplex method in $1947$. Interior-point methods followed in $1984$. Both solve very large linear programs today.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The name “linear programming” dates from the $1940$s.<div class="nsep"></div>What does “programming” mean in it?',
        ask:{key:'m1-history', choices:['writing computer code','planning'], answer:1,
          why:'The word is older than computer programming. A linear program is a plan written with linear relations.'}}]}
  ]}
]},

{ id:'m1-heuristic', module:'M1', nav:'Heuristic methods', title:'Heuristic methods',
  objective:'Tell a heuristic from an exact method.',
  keywords:'heuristic genetic algorithm swarm local optimum global optimum nature inspired guarantee',
  src:'CH1 s.8', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 1 · Optimization and its models'},
  {t:'title', text:'Heuristic methods'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figLandscape,
      caption:'A method that only climbs stops at the first peak it reaches. The higher peak to the right is never seen.'}
  ], right:[
    {t:'note', kind:'def', head:'Heuristic', html:'A rule that finds a good plan quickly, with no proof that the plan is the best one.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Nature-inspired methods', html:'Genetic algorithms copy evolution. Swarm methods copy groups of animals. Both can stop at a local best and give no guarantee of a global one.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A genetic algorithm returns a plan after one hour of search.<div class="nsep"></div>Is that plan guaranteed to be optimal?',
        ask:{key:'m1-heuristic', choices:['Yes','No'], answer:1,
          why:'A heuristic gives no proof. An exact method, such as the simplex method for a linear program, does.'}}]}
  ]}
]},

{ id:'m1-ex-model', module:'M1', nav:'Worked example · one satellite pass (1/2)', title:'Worked example: one satellite pass (1/2)',
  objective:'Write the running example as an optimization model.',
  keywords:'worked example formulation satellite pass ground station images telemetry time disk model',
  checks:[{label:'model', model:{sense:'max', c:[5,3], cons:[{a:[2,1], rel:'<=', b:10}, {a:[1,1], rel:'<=', b:6}]}, ans:{x:[4,2], z:26}, text:{x:false, z:false}}],
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 1 · Worked example'},
  {t:'title', text:'Worked example: one satellite pass (1/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figPass(),
      caption:'Each line is one limit. A plan in the shaded area meets both limits and downloads no negative amount.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'A ground station has a $10$-minute pass and $6$ GB of free disk. Images take $2$ min per GB and are worth $5$ per GB. Telemetry takes $1$ min per GB and is worth $3$ per GB.<div class="nsep"></div>Write the model.',
      ask:{key:'m1-ex-model', q:'How many limits besides $x_1,x_2\\ge0$?', choices:['$1$','$2$','$3$'], answer:1,
        why:'One for the contact time and one for the disk.'}},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Method', html:'<ol class="steps"><li>Name each decision and its unit: $x_1$ GB of images, $x_2$ GB of telemetry.</li><li>Write the goal as value per GB times GB.</li><li>Write one constraint per limit, then $x\\ge0$.</li></ol>'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Solution · the model', tex:'\\begin{aligned}\\max\\ z&=5x_1+3x_2\\\\\\text{s.t.}\\quad 2x_1+x_2&\\le 10\\quad\\text{(time)}\\\\x_1+x_2&\\le 6\\quad\\text{(disk)}\\\\x_1,\\,x_2&\\ge 0\\end{aligned}'}]}
  ]}
]},

{ id:'m1-ex-model-b', module:'M1', nav:'Worked example · one satellite pass (2/2)', title:'Worked example: one satellite pass (2/2)',
  objective:'Compare a common-sense plan with the plan a solver returns.',
  keywords:'worked example solver plan common sense images first value 26 25',
  checks:[{label:'solver plan', model:{sense:'max', c:[5,3], cons:[{a:[2,1], rel:'<=', b:10}, {a:[1,1], rel:'<=', b:6}]}, ans:{x:[4,2], z:26}, text:{model:false}}],
  slide:true, steps:3, blocks:[
  {t:'eyebrow', text:'Module 1 · Worked example'},
  {t:'title', text:'Worked example: one satellite pass (2/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figPass({verts:[{p:[5,0], kind:'current', label:'\\text{images first}', dx:-8, dy:-24, anchor:'end'},
        {p:[4,2], kind:'opt', label:'(4,2)', dx:14, dy:-8}]}),
      caption:'Filling the pass with images first ends at $(5,0)$. The solver returns $(4,2)$, which also uses all of the disk.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'Plan A fills the pass with images first. Plan B is the solver’s plan $(4,2)$.<div class="nsep"></div>Which plan is worth more?',
      ask:{key:'m1-ex-model-b', choices:['Plan A','Plan B','The same'], answer:1,
        why:'$z_A=5(5)=25$ and $z_B=5(4)+3(2)=26$.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step · the two plans', tex:'\\begin{aligned}\\text{A: } x_1&=10/2=5,\\ x_2=0,\\ z=25\\\\\\text{B: } z&=5(4)+3(2)=26\\end{aligned}'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'warn', head:'Reading the plan', html:'Plan A leaves $1$ GB of disk unused. One GB less of images frees $2$ minutes for $2$ GB of telemetry, worth $6$ instead of $5$.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'err', head:'Common error', html:'Trusting a common-sense plan without a model. Here it loses $1$ unit of value on every pass.'}]}
  ]}
]},

/* ---------------------------------------------------------------- 1.2 ---- */
{ id:'m1-process', module:'M1', nav:'The optimization process', title:'The optimization process',
  objective:'Name the stations and the moves of the optimization process.',
  keywords:'optimization process real problem model algorithm computer implementation analysis numerical methods',
  src:'CH1 s.10', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 1 · The optimization cycle'},
  {t:'title', text:'The optimization process'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, frames:{labels:['three stations','$+$ analysis','$+$ numerical methods','$+$ verification','$+$ validation and sensitivity']},
      svg:v=>figCycle(Math.round(v ? v.frame : 0), Math.round(v ? v.frame : 0) - 1),
      caption:'Work moves from the real problem to a model and into code. Two checks carry the answer back.'}
  ], right:[
    {t:'note', kind:'def', head:'Optimization process', html:'<ol class="steps"><li>Start from a real problem.</li><li>Write a simplified model of it and choose a method.</li><li>Run the method on a computer.</li><li>Check, interpret and use the answer.</li></ol>'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Model', html:'A model keeps only what decides the answer. It is always simpler than the real problem.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The satellite model and a solver are ready.<div class="nsep"></div>Which move puts them into a computer?',
        ask:{key:'m1-process', choices:['analysis','numerical methods','validation'], answer:1,
          why:'Numerical methods turn the model and its algorithm into working code.'}}]}
  ]}
]},

{ id:'m1-cycle', module:'M1', nav:'The optimization cycle', title:'The optimization cycle',
  objective:'See why the process loops, and tell the two checks apart.',
  keywords:'optimization cycle loop verification validation iterate refine',
  src:'CH1 s.12', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 1 · The optimization cycle'},
  {t:'title', text:'The optimization cycle'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figCycle(4, 3),
      caption:'A failed check sends the work back. The thick arrow marks the step that most often restarts the loop.'}
  ], right:[
    {t:'note', kind:'def', head:'Cycle', html:'The process repeats. When a check fails, the model, its data or the code is changed and the loop runs again.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Two checks', html:'<div class="cmp"><div><span class="cmp-h">Verification</span>Does the code solve the model as written?</div><div><span class="cmp-h">Validation</span>Does the model describe the real problem?</div></div>'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The solver’s plan breaks a rule that the operator knows. The model does not contain that rule.<div class="nsep"></div>Which check finds this?',
        ask:{key:'m1-cycle', choices:['verification','validation'], answer:1,
          why:'The code solved the model correctly. The model itself misses a real rule.'}}]}
  ]}
]},

{ id:'m1-analysis', module:'M1', nav:'The analysis phase', title:'The analysis phase',
  objective:'Turn the facts of a problem into variables, an objective and constraints.',
  keywords:'analysis phase facts variables objective constraints simplify drop details experts',
  src:'CH1 s.13', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 1 · The optimization cycle'},
  {t:'title', text:'The analysis phase'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figFacts,
      caption:'Each fact from the operator becomes a part of the model or is dropped. A dropped fact does not change the plan.'}
  ], right:[
    {t:'note', kind:'def', head:'Analysis', html:'Find the decisions, the goal and the limits. Drop every detail that cannot change the answer.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Domain experts', html:'The people who run the system know which limits are real. Ask them before writing a constraint.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The operator adds: “at least $3$ GB of telemetry must come down every pass.”<div class="nsep"></div>Which part of the model is it?',
        ask:{key:'m1-analysis', choices:['a variable','the objective','a constraint'], answer:2,
          why:'It limits the plan. It is the constraint $x_2\\ge3$.'}}]}
  ]}
]},

{ id:'m1-data', module:'M1', nav:'Models with real data', title:'Models with real data',
  objective:'See how an estimated number moves the optimal plan.',
  keywords:'real data estimate uncertainty disk capacity parameter plan changes',
  src:'CH1 s.11',
  checks:[{label:'s=5.5', model:{sense:'max', c:[5,3], cons:[{a:[2,1], rel:'<=', b:10}, {a:[1,1], rel:'<=', b:5.5}]}, ans:{x:[4.5,1], z:25.5}, text:{model:false, z:false}}, {label:'s=6', model:{sense:'max', c:[5,3], cons:[{a:[2,1], rel:'<=', b:10}, {a:[1,1], rel:'<=', b:6}]}, ans:{x:[4,2], z:26}, text:{model:false, z:false}}, {label:'s=6.5', model:{sense:'max', c:[5,3], cons:[{a:[2,1], rel:'<=', b:10}, {a:[1,1], rel:'<=', b:6.5}]}, ans:{x:[3.5,3], z:26.5}, text:{model:false, z:false}}],
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 1 · The optimization cycle'},
  {t:'title', text:'Models with real data'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true,
      live:{controls:[{k:'s', label:'$s$ (GB)', min:5, max:7, step:0.25, v:6}]},
      svg:v=>figDisk(v ? v.s : 6),
      caption:'Move the free-disk estimate $s$. The disk line and the optimal plan move with it.'}
  ], right:[
    {t:'note', kind:'def', head:'Estimated data', html:'Values, times and capacities are estimates. A wrong estimate gives a wrong plan, however good the solver is.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Plan for a disk of $s$ GB', tex:'\\begin{aligned}(2x_1+x_2)-(x_1+x_2)&=10-s\\\\x_1=10-s,\\quad x_2&=2s-10\\end{aligned}',
        note:'The plan uses all the time and all the disk. This holds for $5\\le s\\le10$, and then $z^{*}=20+s$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The free disk is $6.5$ GB, not $6$.<div class="nsep"></div>What is the new plan?',
        ask:{key:'m1-data', choices:['$(4,2)$','$(3.5,3)$','$(4.5,1)$'], answer:1,
          why:'$x_1=10-6.5=3.5$ and $x_2=2(6.5)-10=3$.'}}]}
  ]}
]},

{ id:'m1-numerics', module:'M1', nav:'Numerical implementation', title:'Numerical implementation',
  objective:'See how nearly parallel constraints magnify small data errors.',
  keywords:'numerical methods floating point tolerance ill conditioned nearly parallel lines solver accuracy',
  src:'CH1 s.14',
  checks:[{label:'b=4.2', model:{sense:'min', c:[0,0], cons:[{a:[1,1], rel:'=', b:4}, {a:[1,1.1], rel:'=', b:4.2}]}, ans:{x:[2,2], z:0}, text:{obj:false, z:false}}, {label:'b=4.3', model:{sense:'min', c:[0,0], cons:[{a:[1,1], rel:'=', b:4}, {a:[1,1.1], rel:'=', b:4.3}]}, ans:{x:[1,3], z:0}, text:{obj:false, z:false}}],
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 1 · The optimization cycle'},
  {t:'title', text:'Numerical implementation'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, frames:{labels:['$x_1+1.1x_2=4.2$','$x_1+1.1x_2=4.3$']},
      svg:v=>figNear(v ? v.frame : 0),
      caption:'The lines $x_1+x_2=4$ and $x_1+1.1x_2=4.2$ are almost parallel. A change of $0.1$ in one right-hand side moves their crossing from $(2,2)$ to $(1,3)$.'}
  ], right:[
    {t:'note', kind:'def', head:'Numerical methods', html:'A computer stores a number with about $16$ significant digits. A solver treats a tiny value as zero, using a small tolerance.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step · the crossing', tex:'\\begin{aligned}(x_1+1.1x_2)-(x_1+x_2)&=4.2-4\\\\0.1\\,x_2=0.2\\;\\Rightarrow\\;x_2&=2,\\ x_1=2\\end{aligned}',
        note:'With $4.3$ the same steps give $0.1x_2=0.3$, so $(1,3)$. Dividing by $0.1$ multiplies a data error by $10$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Two constraint lines of a model are almost parallel.<div class="nsep"></div>A small error in their data moves the crossing',
        ask:{key:'m1-numerics', choices:['a little','a lot'], answer:1,
          why:'The crossing comes from dividing by a small difference, which magnifies any error.'}}]}
  ]}
]},

/* ---------------------------------------------------------------- 1.3 ---- */
{ id:'m1-verify', module:'M1', nav:'Verification', title:'Verification',
  objective:'Check that code solves the model as it is written.',
  keywords:'verification code implementation test substitute constraints debugging benchmark',
  src:'CH1 s.15',
  checks:[{label:'coded model', model:{sense:'max', c:[5,3], cons:[{a:[1,2], rel:'<=', b:10}, {a:[1,1], rel:'<=', b:6}]}, ans:{x:[6,0], z:30}, text:{model:false, z:false}}],
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 1 · Verification, validation and sensitivity'},
  {t:'title', text:'Verification'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figVerify,
      caption:'The written model is shaded. The code returned $(6,0)$, which lies outside it, so the code and the model differ.'}
  ], right:[
    {t:'note', kind:'def', head:'Verification', html:'Check that the code solves the model as written. Compare its output with the model, or with a case solved by hand.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'A simple test', html:'Substitute the returned plan into every constraint of the written model. One broken constraint proves the code is wrong.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The code returns $(6,0)$ for the satellite model.<div class="nsep"></div>Does it meet the time limit $2x_1+x_2\\le10$?',
        ask:{key:'m1-verify', choices:['Yes','No'], answer:1,
          why:'$2(6)+0=12>10$.'}}]}
  ]}
]},

{ id:'m1-ex-verify', module:'M1', nav:'Worked example · a coding error', title:'Worked example: a coding error',
  objective:'Find a coding error by substituting the returned plan.',
  keywords:'worked example verification coding error swapped coefficients substitute plan 6 0',
  checks:[{label:'coded model', model:{sense:'max', c:[5,3], cons:[{a:[1,2], rel:'<=', b:10}, {a:[1,1], rel:'<=', b:6}]}, ans:{x:[6,0], z:30}, text:{model:false}}, {label:'fixed model', model:{sense:'max', c:[5,3], cons:[{a:[2,1], rel:'<=', b:10}, {a:[1,1], rel:'<=', b:6}]}, ans:{x:[4,2], z:26}, text:{model:false}}],
  slide:true, steps:3, blocks:[
  {t:'eyebrow', text:'Module 1 · Worked example'},
  {t:'title', text:'Worked example: a coding error'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figCoded,
      caption:'The model the code actually solved. Its time row has the two coefficients swapped, so its optimum is $(6,0)$.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'The code returns $(6,0)$ with $z=30$ for the satellite model.<div class="nsep"></div>Find the error.',
      ask:{key:'m1-ex-verify', q:'Which row of the written model does $(6,0)$ break?', choices:['time','disk'], answer:0,
        why:'Time gives $12>10$. Disk gives $6\\le6$, which holds.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step · substitute $(6,0)$', tex:'\\begin{aligned}\\text{time: } 2(6)+0&=12>10\\\\\\text{disk: } 6+0&=6\\le 6\\end{aligned}'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'ok', head:'Solution', html:'The code wrote the time row as $x_1+2x_2\\le10$. With $2x_1+x_2\\le10$ it returns $(4,2)$ and $z^{*}=26$.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'def', head:'Check', html:'The new plan meets both rows: $2(4)+2=10\\le10$ and $4+2=6\\le6$. It matches the plan found by hand.'}]}
  ]}
]},

{ id:'m1-validate', module:'M1', nav:'Validation', title:'Validation',
  objective:'Check that the model describes the real problem.',
  keywords:'validation realism model refine operator rule missing constraint',
  src:'CH1 s.16', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 1 · Verification, validation and sensitivity'},
  {t:'title', text:'Validation'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figValidate,
      caption:'The plan $(4,2)$ meets the model but not the operator’s rule $x_2\\ge3$. The model must change.'}
  ], right:[
    {t:'note', kind:'def', head:'Validation', html:'Check that the model describes the real problem. Compare its plan with what the people who run the system know to be possible.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Refine and repeat', html:'If a plan is unrealistic, change the model or its data and solve again.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The plan sends $2$ GB of telemetry. The operator needs at least $3$ GB every pass.<div class="nsep"></div>Which check has failed?',
        ask:{key:'m1-validate', choices:['verification','validation'], answer:1,
          why:'The code solved the model correctly. The model lacks a real rule.'}}]}
  ]}
]},

{ id:'m1-ex-validate', module:'M1', nav:'Worked example · refining the model', title:'Worked example: refining the model',
  objective:'Add a missing rule and solve the refined model.',
  keywords:'worked example validation refine telemetry rule new plan 3 3 value 24',
  checks:[{label:'refined model', model:{sense:'max', c:[5,3], cons:[{a:[2,1], rel:'<=', b:10}, {a:[1,1], rel:'<=', b:6}, {a:[0,1], rel:'>=', b:3}]}, ans:{x:[3,3], z:24}}],
  slide:true, steps:3, blocks:[
  {t:'eyebrow', text:'Module 1 · Worked example'},
  {t:'title', text:'Worked example: refining the model'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figRefined,
      caption:'The rule $x_2\\ge3$ cuts away the lower part of the region. The new optimum is $(3,3)$.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'Add the rule “at least $3$ GB of telemetry” to the satellite model.<div class="nsep"></div>Find the new plan.',
      ask:{key:'m1-ex-validate', q:'Predict the telemetry in the new plan.', choices:['$2$ GB','$3$ GB','$6$ GB'], answer:1,
        why:'The solver returns $(3,3)$. Telemetry stays at its minimum, because images earn more per GB of disk.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Solution · the refined model', tex:'\\begin{aligned}\\max\\ z&=5x_1+3x_2\\\\\\text{s.t.}\\quad 2x_1+x_2&\\le 10,\\quad x_1+x_2\\le 6\\\\x_2&\\ge 3,\\quad x_1\\ge 0\\end{aligned}'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'ok', head:'Solution', html:'The solver returns $(3,3)$ with $z^{*}=5(3)+3(3)=24$. The rule costs $26-24=2$ units of value.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'def', head:'Check', html:'Time $2(3)+3=9\\le10$, disk $3+3=6\\le6$, telemetry $3\\ge3$. Every row of the refined model holds.'}]}
  ]}
]},

{ id:'m1-sens', module:'M1', nav:'Sensitivity analysis', title:'Sensitivity analysis',
  objective:'See how far an estimate may move before the plan changes.',
  keywords:'sensitivity analysis coefficient range stable plan image value slider',
  src:'CH1 s.16–17',
  checks:[{label:'image value', model:{sense:'max', c:[5,3], cons:[{a:[2,1], rel:'<=', b:10}, {a:[1,1], rel:'<=', b:6}]}, ans:{x:[4,2], z:26, range:{j:0, lo:3, hi:6}}, text:{model:false, z:false}}, {label:'c1=5.5', model:{sense:'max', c:[5.5,3], cons:[{a:[2,1], rel:'<=', b:10}, {a:[1,1], rel:'<=', b:6}]}, ans:{x:[4,2], z:28}, text:{model:false}}],
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 1 · Verification, validation and sensitivity'},
  {t:'title', text:'Sensitivity analysis'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true,
      live:{controls:[{k:'c1', label:'$c_1$', min:1, max:9, step:0.5, v:5}]},
      svg:v=>figSens(v ? v.c1 : 5),
      caption:'Move the image value $c_1$. The plan stays at $(4,2)$ for every $c_1$ from $3$ to $6$.'}
  ], right:[
    {t:'note', kind:'def', head:'Sensitivity analysis', html:'Change one input and solve again. It shows how wrong an estimate may be before the plan changes.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Stable range of $c_1$', tex:'\\begin{aligned}-2&\\le-\\frac{c_1}{3}\\le-1\\\\3&\\le c_1\\le6\\end{aligned}',
        note:'The iso-line $c_1x_1+3x_2=z$ has slope $-c_1/3$. The edges $2x_1+x_2=10$ and $x_1+x_2=6$ meet at $(4,2)$ with slopes $-2$ and $-1$. The plan stays while the iso-line slope lies between them. Only the value $z^{*}=4c_1+6$ changes.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The image value is $5.5$, not $5$.<div class="nsep"></div>Does the plan change?',
        ask:{key:'m1-sens', choices:['Yes','No'], answer:1,
          why:'$5.5$ lies between $3$ and $6$. The plan stays $(4,2)$ with $z^{*}=4(5.5)+6=28$.'}}]}
  ]}
]},

{ id:'m1-ex-sens', module:'M1', nav:'Worked example · scenario analysis (1/2)', title:'Worked example: scenario analysis (1/2)',
  objective:'Write the value of each corner plan as a function of an uncertain input and find where the best plan changes.',
  keywords:'worked example scenario analysis what if image value corner values range plan changes',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 1 · Worked example'},
  {t:'title', text:'Worked example: scenario analysis (1/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figScen,
      caption:'The best value $z^{*}$ against $c_1$. Each dashed line is the value of one plan. The solid line follows the best of them.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'The image value $c_1$ lies somewhere between $2$ and $7$.<div class="nsep"></div>Find the best plan in each scenario.',
      ask:{key:'m1-ex-sens', q:'Predict the plan for $c_1=7$.', choices:['$(4,2)$','$(5,0)$','$(0,6)$'], answer:1,
        why:'$z(5,0)=35$ beats $z(4,2)=4(7)+6=34$.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 1 · value of each corner', tex:'\\begin{aligned}z(0,6)&=c_1(0)+3(6)=18\\\\z(4,2)&=c_1(4)+3(2)=4c_1+6\\\\z(5,0)&=c_1(5)+3(0)=5c_1\\end{aligned}',
        note:'The best plan is one of the corners $(0,6)$, $(4,2)$, $(5,0)$. The origin gives $0$. Only the value of an image changes, so each plan value is a line in $c_1$.'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Step 2 · where the plan changes', tex:'\\begin{aligned}4c_1+6\\ge 18&\\iff c_1\\ge 3\\\\4c_1+6\\ge 5c_1&\\iff c_1\\le 6\\end{aligned}',
        note:'$(4,2)$ beats $(0,6)$ for $c_1\\ge3$ and beats $(5,0)$ for $c_1\\le6$.'}]}
  ]}
]},

{ id:'m1-ex-sens-b', module:'M1', nav:'Worked example · scenario analysis (2/2)', title:'Worked example: scenario analysis (2/2)',
  objective:'Solve the model for four values of an uncertain input.',
  keywords:'worked example scenario analysis four scenarios best plan table',
  checks:[{label:'c1=2', model:{sense:'max', c:[2,3], cons:[{a:[2,1], rel:'<=', b:10}, {a:[1,1], rel:'<=', b:6}]}, ans:{x:[0,6], z:18}, text:{model:false}}, {label:'c1=4', model:{sense:'max', c:[4,3], cons:[{a:[2,1], rel:'<=', b:10}, {a:[1,1], rel:'<=', b:6}]}, ans:{x:[4,2], z:22}, text:{model:false}}, {label:'c1=5', model:{sense:'max', c:[5,3], cons:[{a:[2,1], rel:'<=', b:10}, {a:[1,1], rel:'<=', b:6}]}, ans:{x:[4,2], z:26}, text:{model:false}}, {label:'c1=7', model:{sense:'max', c:[7,3], cons:[{a:[2,1], rel:'<=', b:10}, {a:[1,1], rel:'<=', b:6}]}, ans:{x:[5,0], z:35}, text:{model:false}}],
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 1 · Worked example'},
  {t:'title', text:'Worked example: scenario analysis (2/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figScen,
      caption:'The best value $z^{*}$ against $c_1$. The plan changes at $c_1=3$ and at $c_1=6$.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'$z(0,6)=18$, $z(4,2)=4c_1+6$ and $z(5,0)=5c_1$.<div class="nsep"></div>Which plan is best at $c_1=5$?',
      ask:{key:'m1-ex-sens-b', choices:['$(0,6)$','$(4,2)$','$(5,0)$'], answer:1,
        why:'$4(5)+6=26$ beats $5(5)=25$ and $18$.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Solution · four scenarios', tex:'\\begin{array}{c|cccc}c_1&2&4&5&7\\\\\\hline z(0,6)&18&18&18&18\\\\z(4,2)&14&22&26&34\\\\z(5,0)&10&20&25&35\\\\\\hline \\text{plan}&(0,6)&(4,2)&(4,2)&(5,0)\\\\z^{*}&{18}&{22}&{26}&{35}\\end{array}',
        note:'Put each $c_1$ into the three lines of Step 1. In each column the largest value wins.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'err', head:'Common error', html:'Solving once with the best guess and reporting one plan. Report the range of data over which the plan holds.'}]}
  ]}
]},

/* ---------------------------------------------------------------- 1.4 ---- */
{ id:'m1-families', module:'M1', nav:'Families of models', title:'Families of models',
  objective:'Sort a model into one of four families with four questions.',
  keywords:'model families linear program network model integer program dynamic program classify',
  src:'CH1 s.18–24', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 1 · Model families'},
  {t:'title', text:'Families of models'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figFamilies,
      caption:'Four questions, from the top, sort a model. Failing the linearity test makes it a nonlinear program, outside the linear methods here.'}
  ], right:[
    {t:'note', kind:'def', head:'Four families', html:'Linear, network, integer and dynamic programs. They overlap: a network-flow model is also a linear program.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Choosing a solver', html:'The family decides which solver to use and how large a model it can handle in practice.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Choose how many GB of images and telemetry to download in one pass.<div class="nsep"></div>Which family is it?',
        ask:{key:'m1-families', choices:['linear program','integer program','dynamic program'], answer:0,
          why:'There is one stage, the amounts can be fractions, no flow crosses a network, and every relation is linear.'}}]}
  ]}
]},

{ id:'m1-lp', module:'M1', nav:'Linear programs', title:'Linear programs',
  objective:'Recognize a linear program in three variables.',
  keywords:'linear program linear relation constants times variables satellite bandwidth power simplex interior point',
  src:'CH1 s.18–19',
  checks:[{label:'satellite capacity', model:Object.assign({sense:'max'}, CHIP), ans:{x:[70,80,52.5], z:7762.5}, text:{}}],
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 1 · Model families'},
  {t:'title', text:'Linear programs'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figChip,
      caption:'The demand caps form a box. The power limit cuts off one corner. A solver returns $(70,80,52.5)$ with $z^{*}=7762.5$.'}
  ], right:[
    {t:'note', kind:'def', head:'Linear program', html:'The objective and every constraint are sums of constants times variables. The variables may take any real value.'},
    {t:'eq', label:'Example · satellite bandwidth', tex:'\\begin{aligned}\\max\\ z&=58x_1+43x_2+5x_3\\\\\\text{s.t.}\\quad 50x_1+55x_2+40x_3&\\le 10\\,000\\\\x_1\\le70,\\quad x_2&\\le80,\\quad x_3\\le65\\\\x_1,\\,x_2,\\,x_3&\\ge0\\end{aligned}',
      note:'An operator leases MHz to TV $x_1$, internet $x_2$ and IoT $x_3$, worth $58$, $43$, $5$ per MHz a day. Each MHz needs $50$, $55$, $40$ W of the $10\\,000$ W on board.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Check · value per watt', tex:'\\begin{aligned}1.16&>0.78>0.125\\ \\text{per W}\\\\x_3=2100/40&=52.5,\\ \\ z^{*}=7762.5\\end{aligned}',
        note:'TV and internet fill their caps first, $3500+4400$ W. IoT takes the rest.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Every service at its demand cap: $(70,80,65)$.<div class="nsep"></div>Does this plan meet the power limit?',
        ask:{key:'m1-lp', choices:['Yes','No'], answer:1,
          why:'$50(70)+55(80)+40(65)=10\\,500>10\\,000$.'}}]}
  ]}
]},

{ id:'m1-network', module:'M1', nav:'Network models', title:'Network models',
  objective:'Read a network model: nodes, arcs, capacities and conservation of flow.',
  keywords:'network model nodes arcs flow capacity conservation maximum flow shipping ports Stuttgart Los Angeles',
  src:'CH1 s.20–21',
  checks:[{label:'maximum flow', model:{kind:'flow', nodes:Object.keys(SHIP.nodes), arcs:SHIP.arcs.map(([u, v, c]) => [u, v, c]), s:'ST', t:'LA'},
    ans:{value:150}, text:{}, flow:SHIP.arcs.map(([u, v, c, f]) => [u, v, f])}],
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 1 · Model families'},
  {t:'title', text:'Network models'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figShip,
      caption:'Each arc shows flow/capacity in units. Thick arcs are full. A flow of $150$ units goes from ST to LA.'}
  ], right:[
    {t:'note', kind:'def', head:'Network model', html:'Nodes joined by arcs, with a flow on each arc. Arc $(i,j)$ carries at most its capacity $u_{ij}$. Here units go by rail from Stuttgart to three ports, by sea to New York or New Orleans, then by road to Los Angeles.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Conservation at BO', tex:'f_{\\text{ST,BO}}=f_{\\text{BO,NY}}+f_{\\text{BO,NO}},\\qquad 70=30+40',
        note:'What enters a node leaves it. Shortest path, maximum flow and spanning tree problems are network models.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The two arcs into LA have capacities $80$ and $70$.<div class="nsep"></div>Can more than $150$ units reach LA?',
        ask:{key:'m1-network', choices:['Yes','No'], answer:1,
          why:'Every unit reaches LA on one of these arcs, and together they carry at most $80+70=150$.'}}]}
  ]}
]},

{ id:'m1-ip', module:'M1', nav:'Integer programs', title:'Integer programs',
  objective:'Recognize an integer program in a scheduling problem and the growth of its number of plans.',
  keywords:'integer program binary yes no job scheduling machines makespan order combinatorial explosion branch and bound',
  src:'CH1 s.22–23',
  checks:[{label:'job shop', model:jobShop(JOBS), ans:{z:81}, text:{model:false}, jobs:JOBS}],
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 1 · Model families'},
  {t:'title', text:'Integer programs'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figGantt,
      caption:'Four jobs on five machines. Each job visits every machine once, in its own order, without interruption. A machine runs one job at a time. The number in a bar is its job. All jobs end by time $81$, and no schedule ends sooner.'}
  ], right:[
    {t:'note', kind:'def', head:'Integer program', html:'Some variables must be whole numbers, often $0$ or $1$ for a yes-or-no choice. In the schedule, each pair of jobs on a machine needs one: which job goes first.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Combinatorial explosion', html:'With $n$ yes-or-no choices there are $2^{n}$ plans. At $10^{9}$ plans a second, $2^{50}$ plans take about $13$ days. Module 5 searches them with branch and bound.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Four jobs share one machine.<div class="nsep"></div>In how many orders can they run on it?',
        ask:{key:'m1-ip', choices:['$4$','$16$','$24$'], answer:2,
          why:'$4!=4\\cdot3\\cdot2\\cdot1=24$. Five machines give $24^{5}\\approx8\\times10^{6}$ order choices.'}}]}
  ]}
]},

{ id:'m1-dp', module:'M1', nav:'Dynamic programming', title:'Dynamic programming',
  objective:'Solve a staged decision backwards, one stage at a time.',
  keywords:'dynamic programming stages backward recursion shortest route greedy sequence of decisions',
  src:'CH1 s.24',
  checks:[{label:'cheapest route', model:{sense:'min', c:[2,4,7,3,1,5,4,6], cons:[{a:[1,1,0,0,0,0,0,0], rel:'=', b:1}, {a:[-1,0,1,1,0,0,0,0], rel:'=', b:0}, {a:[0,-1,0,0,1,1,0,0], rel:'=', b:0}, {a:[0,0,-1,0,-1,0,1,0], rel:'=', b:0}, {a:[0,0,0,-1,0,-1,0,1], rel:'=', b:0}]}, ans:{x:[0,1,0,0,1,0,1,0], z:9}, text:{model:false, x:false}}],
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 1 · Model families'},
  {t:'title', text:'Dynamic programming'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, frames:{labels:['the stages','$f$ at stage $B$','$f$ at stage $A$','$f(S)$ and the best route']},
      svg:v=>figDP(v ? v.frame : 0),
      caption:'A packet goes from $S$ to $T$ in three hops. Each label $f$ is the cheapest cost from that node to $T$.'}
  ], right:[
    {t:'note', kind:'def', head:'Dynamic programming', html:'Split a sequence of decisions into stages. Solve the last stage first, then work backwards.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step · backward recursion', tex:'\\begin{aligned}f(i)&=\\min_{j}\\,\\{c_{ij}+f(j)\\}\\\\f(A_1)&=\\min\\{7+4,\\,3+6\\}=9\\\\f(A_2)&=\\min\\{1+4,\\,5+6\\}=5\\\\f(S)&=\\min\\{2+9,\\,4+5\\}=9\\end{aligned}'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Always take the cheapest next arc, starting at $S$.<div class="nsep"></div>What does that route cost?',
        ask:{key:'m1-dp', choices:['$9$','$11$','$13$'], answer:1,
          why:'$2+3+6=11$, more than the best route $S,A_2,B_1,T$ of cost $9$.'}}]}
  ]}
]},

{ id:'m1-ex-classify', module:'M1', nav:'Worked example · classifying models', title:'Worked example: classifying models',
  objective:'Assign four network tasks to their model families.',
  keywords:'worked example classify linear integer network dynamic program families',
  slide:true, steps:3, blocks:[
  {t:'eyebrow', text:'Module 1 · Worked example'},
  {t:'title', text:'Worked example: classifying models'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figFamilies,
      caption:'Run each task through the four questions, from the top.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'(A) Share $10$ Gb/s among three services, each with a fixed revenue per Gb/s, for the most revenue. (B) Choose which of $8$ links to build. (C) Send packets from a source to a sink over links of given capacity. (D) Each year, keep or replace a router.<div class="nsep"></div>Name the family of each.',
      ask:{key:'m1-ex-classify', q:'Which family is (B)?', choices:['linear program','integer program','dynamic program'], answer:1,
        why:'Each link is built or not, a yes-or-no choice.'}},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'ok', head:'Solution', html:'(A) linear program. (B) integer program, with $2^{8}=256$ plans. (C) network model. (D) dynamic program.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Check', html:'Only (D) has decisions in stages. Only (B) needs whole numbers. Only (C) moves flow over arcs, and it is also a linear program. In (A) every relation is linear.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'err', head:'Common error', html:'Treating a yes-or-no choice as a fraction, such as building $0.4$ of a link.'}]}
  ]}
]},

/* ---------------------------------------------------------------- 1.5 ---- */
{ id:'m1-quick', module:'M1', nav:'Quick check', title:'Quick check',
  objective:'Check the module ideas with six short predictions.',
  keywords:'quick check verification validation sensitivity count plans dynamic program numerics',
  budget:'a set of six prediction cards. The questions carry no figure',
  slide:true, steps:0, blocks:[
  {t:'eyebrow', text:'Module 1 · Quick check'},
  {t:'title', text:'Quick check'},
  {t:'grid', cols:3, gap:'22px 20px', style:'flex:1;grid-auto-rows:1fr;padding-bottom:8px', items:[
    [{t:'note', kind:'def', head:'Verification', html:'Verification compares',
      ask:{key:'m1-qc0', choices:['the code with the model','the model with the real system'], answer:0,
        why:'Validation is the check against the real system.'}}],
    [{t:'note', kind:'def', head:'Validation', html:'A plan meets the model’s disk row, but the real disk is smaller. The fault is in',
      ask:{key:'m1-qc1', choices:['the code','the model data'], answer:1,
        why:'The code respects the row. The number in the row is wrong.'}}],
    [{t:'note', kind:'def', head:'Sensitivity', html:'With an image value $c_1=6.5$, the satellite plan is',
      ask:{key:'m1-qc2', choices:['$(4,2)$','$(5,0)$'], answer:1,
        why:'$6.5>6$: $z(5,0)=32.5$ beats $z(4,2)=32$.'}}],
    [{t:'note', kind:'def', head:'Counting plans', html:'A model has $12$ yes-or-no decisions. The number of plans is',
      ask:{key:'m1-qc3', choices:['$24$','$144$','$4096$'], answer:2,
        why:'$2^{12}=4096$.'}}],
    [{t:'note', kind:'def', head:'Stages', html:'Decisions are made in stages, and each depends on the state the last one left. The natural family is',
      ask:{key:'m1-qc4', choices:['a linear program','a dynamic program'], answer:1,
        why:'Dynamic programming solves such a sequence backwards, stage by stage.'}}],
    [{t:'note', kind:'def', head:'Numerics', html:'Two constraint lines are almost parallel. Their crossing is',
      ask:{key:'m1-qc5', choices:['robust to data errors','sensitive to data errors'], answer:1,
        why:'Solving for it divides by a small difference.'}}]
  ]}
]},

{ id:'m1-synth', module:'M1', nav:'Summary', title:'Module 1 summary',
  objective:'Collect the results this module carries forward.',
  keywords:'summary optimization cycle verification validation sensitivity model families recall',
  dark:true, steps:0, blocks:[
  {t:'eyebrow', text:'Module 1 · Summary'},
  {t:'title', text:'Module 1 summary'},
  {t:'raw', html:()=>RECALL.deck('m1', [
    {q:'What does an optimization model state?', glyph:GL.region,
     a:'Decisions to choose, an objective to maximize or minimize, and constraints every plan must meet.'},
    {q:'What is a heuristic?', glyph:GL.peaks,
     a:'<b>Heuristic.</b> A rule that finds a good plan quickly, with no proof that it is optimal. It can stop at a local best.'},
    {q:'What are the moves of the optimization cycle?', glyph:GL.cycle,
     a:'Analysis, numerical methods, verification, and validation with sensitivity analysis. A failed check restarts the loop.'},
    {q:'What is verification?', glyph:GL.hollow,
     a:'<b>Verification.</b> Checking that the code solves the model as written, for example by substituting its plan into every constraint.'},
    {q:'What is validation?', glyph:GL.cycle,
     a:'<b>Validation.</b> Checking that the model describes the real problem. A missing rule or a wrong number is fixed and the model solved again.'},
    {q:'What does sensitivity analysis report?', glyph:GL.sens,
     a:'How a result changes when one input changes, and the range of that input over which the plan stays the same.'},
    {q:'Why do nearly parallel constraints matter?', glyph:GL.near,
     a:'Their crossing moves a lot for a small change in the data, so data errors are magnified.'},
    {q:'Linear or integer program: what is the difference?', glyph:GL.bits,
     a:'Both have linear relations. An integer program also asks for whole numbers, and $n$ yes-or-no choices give $2^{n}$ plans.'},
    {q:'What is a network model?', glyph:GL.flow,
     a:'<b>Network model.</b> Flows on arcs between nodes, each arc within its capacity and flow conserved at every inner node.'},
    {q:'How does dynamic programming solve a staged decision?', glyph:GL.stages,
     a:'Backwards: $f(i)=\\min_j\\{c_{ij}+f(j)\\}$, from the last stage to the first.'}
  ], {cols:2})}
]},

/* ---------------------------------------------------------------- code ---- */
{ id:'m1-code-model', module:'M1', nav:'Code · A first model', title:'A first model in code',
  objective:'State the satellite-pass model in PuLP, solve it and read the result.',
  keywords:'code python pulp highs first model satellite pass solve status',
  slide:true, steps:0, budget:'a code page: the program prints its own result', blocks:[
  {t:'eyebrow', text:'Module 1 · A first model in code'},
  {t:'title', text:'A first model in code'},
  {t:'raw', html:()=>CODEBANK.page('m1-code-model')}
]},
{ id:'m1-code-cycle', module:'M1', nav:'Code · The optimization cycle', title:'The optimization cycle in code',
  objective:'Solve the model for several data estimates and see the effect of nearly parallel rows.',
  keywords:'code python pulp data estimate numerics tolerance cycle',
  slide:true, steps:0, budget:'a code page: the program prints its own result', blocks:[
  {t:'eyebrow', text:'Module 1 · The optimization cycle in code'},
  {t:'title', text:'The optimization cycle in code'},
  {t:'raw', html:()=>CODEBANK.page('m1-code-cycle')}
]},
{ id:'m1-code-check', module:'M1', nav:'Code · Checking a model', title:'Checking a model in code',
  objective:'Verify a returned plan, refine the model and run a what-if loop.',
  keywords:'code python pulp verification validation sensitivity what if loop',
  slide:true, steps:0, budget:'a code page: the program prints its own result', blocks:[
  {t:'eyebrow', text:'Module 1 · Checking a model in code'},
  {t:'title', text:'Checking a model in code'},
  {t:'raw', html:()=>CODEBANK.page('m1-code-check')}
]},
{ id:'m1-code-families', module:'M1', nav:'Code · Model families', title:'Model families in code',
  objective:'Solve a linear program, a network model, an integer program and a staged decision in PuLP.',
  keywords:'code python pulp linear program satellite bandwidth maximum flow job scheduling binary dynamic programming shortest route',
  slide:true, steps:0, budget:'a code page: the program prints its own result', blocks:[
  {t:'eyebrow', text:'Module 1 · Model families in code'},
  {t:'title', text:'Model families in code'},
  {t:'raw', html:()=>CODEBANK.page('m1-code-families')}
]}

];
window.SCENES_M1 = SC;
})();
