/* ==========================================================================
   Module 5 — Integer, Binary and Mixed-Integer Programming.

   The module follows one thread: rounding a linear optimum fails (5.1), so
   branch and bound splits the problem and bounds each part (5.2, run on a
   channel-assignment example), Balas' additive algorithm does it for binary
   programs (5.3), Dakin's method does it with an LP relaxation at every
   node (5.4), and binary variables write logical rules as linear
   constraints (5.5).

   Every teaching scene is a slide (DESIGN.md): one figure on the left, two
   to four cards on the right, a prediction card headed Given on each slide.
   Every search tree drawn is also given as a table in the same scene. The
   trees are literal data here, next to their prose, and verify/verify_m5.py
   rebuilds each of them with its own implementation of the rule the slide
   teaches.

   Figures: the feasible region is a green wash, integer points are dots
   (filled when feasible, hollow when not), a branching cut is dashed in the
   cut role, the LP optimum of a node is the ringed iterate and the integer
   optimum an amber star. A tree node is a box; a pruned node is dashed,
   crossed and says why; the incumbent carries a star.
   ========================================================================== */
(function(){
const P = PLOT;
const SIGN = [{a:[-1,0], rel:'<=', b:0}, {a:[0,-1], rel:'<=', b:0}];

/* ---- numbers and points as a slide prints them ------------------------- */
const fr = s => { if(typeof s === 'number') return s; const t = String(s).split('/'); return t.length > 1 ? +t[0]/+t[1] : +t[0]; };
const num = v => String(Math.round(fr(v)*1000)/1000);
const ptT = x => `(${x.map(num).join(',\\,')})`;          /* TeX point (3.75,\,2.75) */
/* a shared check with the text fields this scene does not state switched off */
const TXT = (c, text) => Object.assign({}, c, {text:Object.assign({}, c.text || {}, text)});
const MODEL = (sense, c, cons, extra) => Object.assign({sense, c, cons: cons.map(({a, rel, b}) => ({a, rel, b}))}, extra || {});

/* ---- a tree's table, folded under the figure so the slide keeps one idea */
/* a closed node table under a tree: a checkbox and its label open it (a keyboard toggles it with Space) */
let TWN = 0;
const twin = html => { const id = `m5-tw-${++TWN}`;
  return `<div class="m5-twin m5-pop"><input type="checkbox" class="m5-tw-k" id="${id}"><label class="m5-tw-h" for="${id}">Node table (the tree as text)</label><div class="m5-tw-b">${html}</div></div>`; };
/* ---- a table twin for a tree or a list of cases ------------------------ */
const table = (head, rows, label) => `<div class="tab-scroll"${label ? ` role="region" aria-label="${label}" tabindex="0"` : ''}><table class="tableau sm m5-tab"><thead><tr>${
  head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${
  rows.map(r => `<tr>${r.map((c, i) => i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;

/* ---- the canvas of a two-variable figure ------------------------------- */
const SZ = o => Object.assign({w:560, h:440, pad:{l:52, r:30, t:24, b:44},
  xlabel:'x_1', ylabel:'x_2', xstep:1, ystep:1}, o);
/* The integer points of the box: filled where feasible, hollow where not
   (inOnly: the feasible ones alone, which leaves room for labels). */
function lattice(a, cons, xr, yr, inOnly){
  for(let i = Math.ceil(xr[0]); i <= xr[1]; i++) for(let j = Math.ceil(yr[0]); j <= yr[1]; j++){
    const ok = P.satisfies(cons.concat(SIGN), [i, j]);
    if(inOnly && !ok) continue;
    a.raw(`<circle cx="${a.sx(i).toFixed(2)}" cy="${a.sy(j).toFixed(2)}" r="4" fill="${ok ? P.COL.ink : 'none'}" stroke="${P.COL.muted}" stroke-width="1.4"/>`);
    a.dot(a.sx(i), a.sy(j), 5);
  }
}
/* One region with its integer points. o: {xr, yr, cons, extra (feasibility
   only), cuts:[{a, rel, b, label}] (branching bounds, dashed), verts, isos, c} */
function lpI(o){
  const a = P.Axes(SZ(Object.assign({xr:o.xr, yr:o.yr}, o.axes || {})));
  const all = o.cons.concat(o.extra || []);
  if(o.region !== false) a.region(all.concat(SIGN));
  lattice(a, o.cons, o.xr, o.yr);
  (o.isos || []).forEach(i => a.iso(o.c, i.z, Object.assign({label:`z=${num(i.z)}`}, i)));
  o.cons.forEach(c => a.constraint(c, c.d || {}));
  (o.cuts || []).forEach(c => a.constraint(c, {color:P.COL.cut, dash:'8 6', label:c.label, at:c.at, dx:c.dx, dy:c.dy, anchor:c.anchor}));
  (o.verts || []).forEach(v => a.vertex(v.p[0], v.p[1], v));
  if(o.raw) o.raw(a);
  return a.svg();
}

/* ======================================================================
   5.1 — the rounding model: max x1 + 5x2, x1 + 10x2 <= 20, x1 <= 2.
   LP optimum (2, 1.8), z = 11. Integer optimum (0, 2), z = 10.
   ====================================================================== */
const RND = { c:[1,5], cons:[
  {a:[1,10], rel:'<=', b:20, d:{label:'x_1+10x_2\\le 20', at:[2.75,1.725], dx:0, dy:-14, anchor:'middle'}},
  {a:[1,0], rel:'<=', b:2, d:{label:'x_1\\le 2', at:[2,2.5], dx:10}}]};
const RNDM = () => MODEL('max', RND.c, RND.cons);
const figRound = (o = {}) => lpI(Object.assign({xr:[0,3.5], yr:[0,2.7], cons:RND.cons, c:RND.c}, o));

/* ======================================================================
   5.2 — channel assignment: radios A–D to channels 1–4, cost C[p][t].
   Best-first branch and bound; the bound gives each open channel its
   cheapest radio not yet fixed (radios may repeat; no ties occur here).
   ====================================================================== */
const RAD = ['A','B','C','D'];
const ASG = [[9,5,4,5],[4,3,5,6],[3,1,3,2],[2,4,2,6]];
/* the tree in the order the nodes are created: fixed radios, the relaxed
   choice for every channel, the bound and how the node ends in the search */
const ASGT = [
  {id:0,  p:null, fix:'',    rel:'DCDC', bd:7,  st:'bud'},
  {id:1,  p:0,    fix:'A',   rel:'ACDC', bd:14, st:'bound'},
  {id:2,  p:0,    fix:'B',   rel:'BCDC', bd:9,  st:'bud'},
  {id:3,  p:0,    fix:'C',   rel:'CBDA', bd:13, st:'feasible'},
  {id:4,  p:0,    fix:'D',   rel:'DCCC', bd:8,  st:'bud'},
  {id:5,  p:4,    fix:'DA',  rel:'DACC', bd:12, st:'bound'},
  {id:6,  p:4,    fix:'DB',  rel:'DBCC', bd:10, st:'bud'},
  {id:7,  p:4,    fix:'DC',  rel:'DCAA', bd:12, st:'bound'},
  {id:8,  p:2,    fix:'BA',  rel:'BADC', bd:13, st:'bound'},
  {id:9,  p:2,    fix:'BC',  rel:'BCDA', bd:12, st:'feasible'},
  {id:10, p:2,    fix:'BD',  rel:'BDCC', bd:13, st:'bound'},
  {id:11, p:6,    fix:'DBA', rel:'DBAC', bd:11, st:'feasible'},
  {id:12, p:6,    fix:'DBC', rel:'DBCA', bd:13, st:'bound'}];
const ASGCHK = {label:'assignment tree', kind:'assign', cost:ASG, ans:{z:11, x:'DBAC'}, tree:ASGT};
/* the cost table as a table */
const asgTable = () => table(['Radio', '$1$', '$2$', '$3$', '$4$'],
  ASG.map((r, p) => [`$${RAD[p]}$`].concat(r.map(v => `$${v}$`))), 'Interference cost of each radio on each channel');
/* how a relaxed choice adds up: D C D C -> 2+1+2+2 */
const asgSum = rel => rel.split('').map((p, t) => ASG[RAD.indexOf(p)][t]).join('+');
/* a relaxed choice that uses every radio once is a complete assignment */
const asgFull = n => new Set(n.rel).size === RAD.length;
/* the state of node n once the nodes up to K exist: branched, incumbent,
   pruned against the incumbent of that moment, or still open */
const asgInc = K => ASGT.filter(n => n.id <= K && n.st === 'feasible').reduce((a, n) => a && a.bd <= n.bd ? a : n, null);
function asgState(n, K){
  const inc = asgInc(K);
  if(ASGT.some(c => c.p === n.id && c.id <= K)) return {s:'branch'};
  if(inc && inc.id === n.id) return {s:'inc'};
  if(inc && n.bd >= inc.bd) return {s:'cut', inc:inc.bd};
  return {s:'open'};
}
/* the tree drawn up to node k (creation order); the incumbent is starred */
function figAsg(k){
  const K = Math.round(k == null ? ASGT.length - 1 : k);
  return P.tree({w:760, h:520, bw:84, bh:56, nodes:ASGT.map(n => { if(n.id > K) return {id:n.id, parent:n.p, dim:true};
    const s = asgState(n, K);
    return {id:n.id, parent:n.p, lines:[n.fix ? `\\text{${n.fix}}` : '\\text{root}', `b=${n.bd}`],
      pruned:s.s === 'cut', reason:s.s === 'cut' ? `${n.bd}\\ge ${s.inc}` : null, star:s.s === 'inc'}; }),
    aria:'Branch-and-bound tree of the channel assignment'});
}
const asgRes = (n, K) => { const s = asgState(n, K), full = asgFull(n) ? 'complete, ' : '';
  return s.s === 'branch' ? 'branched' : s.s === 'inc' ? `incumbent $${n.bd}$` : s.s === 'cut' ? `${full}pruned: $${n.bd}\\ge ${s.inc}$` : 'open'; };
const asgTreeTable = upto => table(['Node', 'Fixed', 'Relaxed choice', 'Bound', 'Result'],
  ASGT.filter(n => n.id <= upto).map(n => [`$${n.id}$`, n.fix || '–', n.rel, `$${asgSum(n.rel)}=${n.bd}$`, asgRes(n, upto)]),
  'Branch-and-bound nodes of the channel assignment');

/* ---- small generic trees of section 5.2 -------------------------------- */
/* complete enumeration of x1 in {1,2,3} and x2, x3 in {0,1}: 3 + 6 + 12 nodes */
const ENUM = [{id:0, parent:null, lines:['\\text{all}']}]
  .concat([1,2,3].map(v => ({id:v, parent:0, lines:[`x_1=${v}`]})))
  .concat([1,2,3].flatMap(v => [0,1].map(y => ({id:2+2*v+y, parent:v, lines:[`x_2=${y}`]}))))
  .concat([...Array(6).keys()].flatMap(i => [0,1].map(z => ({id:10+2*i+z, parent:4+i, lines:[`${z}`]}))));
const figEnum = (o = {}) => P.tree({w:800, h:500, bw:62, bh:44, nodes:ENUM.map(n => Object.assign({}, n, (o.mark || {})[n.id] || {})),
  aria:o.aria || 'Enumeration tree of x1 in 1,2,3 and x2, x3 in 0,1'});

/* ======================================================================
   5.3 — Balas: min 3x1 + 5x2 + 6x3 + 9x4 + 10x5 + 10x6 subject to three
   >= rows. The tree in the order the nodes are created. fix: the values of
   x_1..x_N; prop: the proposed completion; bd: its cost (the bound); br: the
   rows the proposal breaks (1-based); st: bud, feasible, impossible (with
   the row that cannot be met) or bound.
   ====================================================================== */
const BAL = { c:[3,5,6,9,10,10], A:[[-2,6,-3,4,1,-2],[-5,-3,1,3,-2,1],[5,-1,4,-2,2,-1]], b:[2,-2,3] };
const BALT = [
  {id:0,  p:null, fix:'',     prop:'000000', bd:0,  br:[1,3], st:'bud'},
  {id:1,  p:0,    fix:'1',    prop:'100000', bd:3,  br:[1,2], st:'bud'},
  {id:2,  p:0,    fix:'0',    prop:'010000', bd:5,  br:[2,3], st:'bud'},
  {id:3,  p:1,    fix:'11',   prop:'110000', bd:8,  br:[2],   st:'impossible', imp:2},
  {id:4,  p:1,    fix:'10',   prop:'101000', bd:9,  br:[1,2], st:'bud'},
  {id:5,  p:4,    fix:'101',  prop:'101000', bd:9,  br:[1,2], st:'impossible', imp:1},
  {id:6,  p:4,    fix:'100',  prop:'100100', bd:12, br:[],    st:'feasible'},
  {id:7,  p:2,    fix:'01',   prop:'010000', bd:5,  br:[2,3], st:'bud'},
  {id:8,  p:2,    fix:'00',   prop:'001000', bd:6,  br:[1],   st:'bud'},
  {id:9,  p:7,    fix:'011',  prop:'011000', bd:11, br:[],    st:'feasible'},
  {id:10, p:7,    fix:'010',  prop:'010100', bd:14, br:[3],   st:'bound'},
  {id:11, p:8,    fix:'001',  prop:'001000', bd:6,  br:[1],   st:'bud'},
  {id:12, p:8,    fix:'000',  prop:'000100', bd:9,  br:[3],   st:'impossible', imp:3},
  {id:13, p:11,   fix:'0011', prop:'001100', bd:15, br:[1,3], st:'bound'},
  {id:14, p:11,   fix:'0010', prop:'001010', bd:16, br:[1],   st:'bound'}];
const BALCHK = {label:'Balas tree', kind:'balas', model:{sense:'min', c:BAL.c,
  cons:BAL.A.map((a, i) => ({a, rel:'>=', b:BAL.b[i]})), bin:true}, ans:{x:[0,1,1,0,0,0], z:11}, tree:BALT};
const balFix = f => f ? `(${f.split('').join(',')})` : '\\text{root}';
/* the incumbent after node k: the best feasible node so far */
const balInc = k => BALT.filter(n => n.id <= k && n.st === 'feasible').reduce((a, n) => a && a.bd <= n.bd ? a : n, null);
function figBal(k, o = {}){
  const K = Math.round(k), inc = balInc(K);
  return P.tree({w:760, h:500, bw:66, bh:52, fs:14, egap:5, nodes:BALT.filter(n => !o.hide || n.id <= K).map(n => n.id > K ? {id:n.id, parent:n.p, dim:true} : ({id:n.id, parent:n.p,
    /* the box shows the fixed values, so only the first split is written on its edges */
    lines:[balFix(n.fix), `b=${n.bd}`], edge:n.fix.length === 1 ? `x_1=${n.fix}` : null,
    pruned:n.st !== 'bud' && !(inc && inc.id === n.id),
    reason:n.st === 'impossible' ? `\\text{row }${n.imp}` : n.st === 'bound' ? `${n.bd}\\ge ${(balInc(n.id) || {}).bd}` : n.st === 'feasible' ? '\\text{feasible}' : null,
    star:inc && inc.id === n.id})), aria:'Balas search tree'});
}
const balRes = n => n.st === 'bud' ? 'branch' : n.st === 'feasible' ? `feasible, $z=${n.bd}$`
  : n.st === 'bound' ? `bound $${n.bd}\\ge ${balInc(n.id).bd}$` : `impossible: row $${n.imp}$`;
const balTable = upto => table(['Node', 'Fixed', 'Proposal', 'Cost', 'Rows broken', 'Result'],
  BALT.filter(n => n.id <= upto).map(n => [`$${n.id}$`, `$${balFix(n.fix)}$`, `$(${n.prop.split('').join(',')})$`, `$${n.bd}$`,
    n.br.length ? n.br.map(r => `$${r}$`).join(', ') : 'none', balRes(n)]), 'Nodes of the Balas search');

/* ======================================================================
   5.4 — Dakin: max 8x1 + 5x2, x1 + x2 <= 6, 9x1 + 5x2 <= 45, x integer.
   The trees in solve order: br = [variable, '<=' or '>=', value], z and x
   of the node's LP, pr = how the node ends, v = branching variable, k = the
   node's number, given in the order the nodes are created.
   Breadth-first solves them in that order; depth-first takes 5 last.
   ====================================================================== */
const DAK = { c:[8,5], cons:[
  {a:[1,1], rel:'<=', b:6, d:{label:'x_1+x_2\\le 6', at:[5.4,0.6], dx:12}},
  {a:[9,5], rel:'<=', b:45, d:{label:'9x_1+5x_2\\le 45', at:[1,7.2], dx:12}}]};
/* the axes of a Dakin figure: the whole of 9x1 + 5x2 = 45 is drawn; only
   the feasible integer points are dotted, so the labels stay clear of them */
const DKX = {xr:[0,7.2], yr:[0,9.5]}, DKL = [[0,5],[0,6]];
const DAKM = (x) => MODEL('max', DAK.c, DAK.cons, x);
const BFS = [
  {id:0, k:1, p:null, br:null,       z:'165/4', x:['15/4','9/4'], v:0},
  {id:1, k:2, p:0,    br:[0,'<=',3], z:'39',    x:['3','3'],      pr:'integral'},
  {id:2, k:3, p:0,    br:[0,'>=',4], z:'41',    x:['4','9/5'],    v:1},
  {id:3, k:4, p:2,    br:[1,'<=',1], z:'365/9', x:['40/9','1'],   v:0},
  {id:4, k:5, p:2,    br:[1,'>=',2], z:null,    x:null,           pr:'infeasible'},
  {id:5, k:6, p:3,    br:[0,'<=',4], z:'37',    x:['4','1'],      pr:'bound'},
  {id:6, k:7, p:3,    br:[0,'>=',5], z:'40',    x:['5','0'],      pr:'integral'}];
const DFS = [
  {id:0, k:1, p:null, br:null,       z:'165/4', x:['15/4','9/4'], v:0},
  {id:1, k:2, p:0,    br:[0,'<=',3], z:'39',    x:['3','3'],      pr:'integral'},
  {id:2, k:3, p:0,    br:[0,'>=',4], z:'41',    x:['4','9/5'],    v:1},
  {id:3, k:4, p:2,    br:[1,'<=',1], z:'365/9', x:['40/9','1'],   v:0},
  {id:4, k:6, p:3,    br:[0,'<=',4], z:'37',    x:['4','1'],      pr:'bound'},
  {id:5, k:7, p:3,    br:[0,'>=',5], z:'40',    x:['5','0'],      pr:'integral'},
  {id:6, k:5, p:2,    br:[1,'>=',2], z:null,    x:null,           pr:'infeasible'}];
const DAKCHK = (sel, tree) => ({label:`Dakin ${sel}`, kind:'dakin', select:sel, rule:'first', model:DAKM({int:true}),
  ans:{x:[5,0], z:40}, tree, text:{model:false}});
const brT = b => `x_${b[0]+1}${b[1] === '<=' ? '\\le' : '\\ge'} ${b[2]}`;
/* the incumbent after node k of a tree (k in solve order) */
const dakInc = (T, k) => T.filter(n => n.id <= k && n.pr === 'integral').reduce((a, n) => a && fr(a.z) >= fr(n.z) ? a : n, null);
function figDak(T, k, o = {}){
  const K = Math.round(k), inc = dakInc(T, K);
  return P.tree({w:o.w || 600, h:o.h || 470, bw:112, bh:58, eat:o.eat != null ? o.eat : 0.6, nodes:T.map(n => n.id > K ? {id:n.id, parent:n.p, dim:true} : ({id:n.id, parent:n.p,
    lines:n.z == null ? [`${n.k}:\\ \\text{empty}`] : [`${n.k}:\\ z=${num(n.z)}`, ptT(n.x)],
    edge:n.br ? brT(n.br) : null, pruned:!!n.pr && !(inc && inc.id === n.id), star:inc && inc.id === n.id,
    reason:n.pr === 'bound' ? `${num(n.z)}\\le ${num(dakInc(T, n.id - 1).z)}` : n.pr === 'integral' ? '\\text{integral}' : n.pr ? `\\text{${n.pr}}` : null,
    ring:o.ring !== false && n.id === K && !n.pr && K > 0})), aria:'Dakin branch-and-bound tree'});
}
const dakRes = (T, n) => n.pr === 'integral' ? `integral: incumbent $${num(n.z)}$`
  : n.pr === 'bound' ? `bound: $${num(n.z)}\\le ${num(dakInc(T, n.id - 1).z)}$` : n.pr === 'infeasible' ? 'empty'
  : `branch on $x_${n.v+1}$`;
const dakTable = (T, upto) => table(['Solved', 'Node', 'Parent', 'Added', 'LP optimum', '$z$', 'Result'],
  T.filter(n => n.id <= upto).map(n => [`$${n.id + 1}$`, `$${n.k}$`, n.p == null ? '–' : `$${T[n.p].k}$`, n.br ? `$${brT(n.br)}$` : '–',
    n.x ? `$${ptT(n.x)}$` : 'none', n.z == null ? '–' : `$${num(n.z)}$`, dakRes(T, n)]), 'Nodes of the Dakin search');
/* the region of a node: the base region faint, the node's own part shaded,
   its added bounds dashed in the cut role, its LP optimum ringed */
function figDakNode(bounds, xopt, o = {}){
  const rows = bounds.map(b => ({a:b[0] ? [0,1] : [1,0], rel:b[1], b:b[2]}));
  const a = P.Axes(SZ(DKX));
  a.region(DAK.cons.concat(SIGN), {fill:P.COL.regionWash});
  if(rows.length) a.region(DAK.cons.concat(SIGN, rows), {fill:P.COL.regionWash});
  lattice(a, DAK.cons, DKL[0], DKL[1], true);
  DAK.cons.forEach(c => a.constraint(c, c.d || {}));
  bounds.forEach((b, i) => a.constraint(rows[i], {color:P.COL.cut, dash:'8 6', ticks:true, label:brT(b),
    at:b[0] ? [6.5, b[2]] : [b[2], 9], dx:b[0] ? 0 : 8, dy:b[0] ? -10 : 0, anchor:b[0] ? 'middle' : 'start'}));
  if(xopt) a.vertex(fr(xopt[0]), fr(xopt[1]), {kind:o.opt ? 'opt' : 'current', label:ptT(xopt), dx:12, dy:-12});
  if(o.raw) o.raw(a);
  return a.svg();
}

/* ======================================================================
   5.5 — modeling with binary variables.
   Either-or: row (1) x1 + x2 <= 4 or row (2) x1 + 1.5x2 <= 6, M symbolic.
   Every plan the model allows meets row (2), so 0 <= x1 <= 6, 0 <= x2 <= 4,
   and M = 6 is large enough for both rows over that box.
   Fixed charge: two links serve 9 units; link 1 costs 20 to set up and 3 a
   unit, link 2 costs 32 and 2 a unit; each carries at most 10.
   ====================================================================== */
const EO = [{a:[1,1], rel:'<=', b:4}, {a:[1,1.5], rel:'<=', b:6}];
function figEO(){
  const a = P.Axes(SZ({xr:[0,7], yr:[0,5]}));
  a.region(EO.slice(1).concat(SIGN));
  a.region(EO.slice(0,1).concat(SIGN));
  a.constraint(EO[0], {label:'(1)\\ x_1+x_2\\le 4', at:[1.4,2.6], dx:8, dy:-6});
  a.constraint(EO[1], {label:'(2)\\ x_1+1.5x_2\\le 6', at:[3.6,1.6], dx:10, dy:-8});
  return a.svg();
}
/* the fixed-charge model: variables x1, x2, y1, y2 */
const FC = MODEL('min', [3,2,20,32], [
  {a:[1,1,0,0], rel:'>=', b:9}, {a:[1,0,-10,0], rel:'<=', b:0}, {a:[0,1,0,-10], rel:'<=', b:0},
  {a:[0,0,1,0], rel:'<=', b:1}, {a:[0,0,0,1], rel:'<=', b:1}], {int:[0,0,1,1]});
const FCCHK = {label:'fixed charge', model:FC, ans:{x:[9,0,1,0], z:47}, names:['x_1','x_2','y_1','y_2'], text:{model:false}};
const FCLP = {label:'fixed charge relaxation', model:Object.assign({}, FC, {int:null}), ans:{x:[9,0,0.9,0], z:45}, text:{model:false, x:false}};

const SC = [

/* ---------------------------------------------------------------- 5.0 ---- */
{ id:'m5-open', module:'M5', nav:'Module 5 opening', title:'Integer, Binary and Mixed-Integer Programming',
  objective:'Name what the module covers.',
  keywords:'module 5 overview integer binary mixed-integer branch and bound balas dakin',
  dark:true, steps:0, blocks:[
  {t:'eyebrow', text:'Module 5 · Integer, Binary and Mixed-Integer Programming'},
  {t:'title', level:1, text:'Integer, Binary and Mixed-Integer Programming'},
  {t:'lede', text:'Some decisions are whole numbers or yes-or-no choices. Rounding an LP answer can fail, so branch and bound searches a tree of smaller problems.'},
  /* two results of the module on the left; on the right a figure of the
     module, which playOpener() in 90_app.js draws in on arrival */
  {t:'cols', ratio:'c-6-6', vcenter:true, left:[
    {t:'stack', style:'--ts:1.6;gap:34px', items:[
    {t:'note', kind:'warn', head:'Result 1', html:'<span style="color:var(--graphite)">Rounding the LP optimum can break a constraint, or miss the best integer plan by far.</span>'},
    {t:'note', kind:'warn', head:'Result 2', html:'<span style="color:var(--graphite)">The LP relaxation bounds every node of the branch-and-bound tree. A node whose bound is no better than the incumbent is pruned.</span>'}
    ]}
  ], right:[
    {t:'fig', svg:()=>figAsg()}
  ]}
]},

/* ---------------------------------------------------------------- 5.1 ---- */
{ id:'m5-integer', module:'M5', nav:'Integer decisions', title:'Integer decision variables',
  objective:'Say when a decision variable must be an integer or binary.',
  keywords:'integer variable binary yes no count integer program feasible points lattice',
  src:'CH5 s.2', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 5 · Integer programs and rounding'},
  {t:'title', text:'Integer decision variables'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figRound({region:true}),
      caption:'With integer variables the feasible set is the filled dots inside the shaded region, not the whole region.'}
  ], right:[
    {t:'note', kind:'def', head:'Integer program', html:'A linear program in which some or all variables must take integer values. A count of radios or base stations is an integer.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Binary variable', tex:'y_j\\in\\{0,1\\}', note:'A yes-or-no choice: build the link ($1$) or not ($0$).'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A plan says to install $2.6$ base stations.<div class="nsep"></div>Is it a valid plan for an integer program?',
        ask:{key:'m5-integer', choices:['Yes','No'], answer:1,
          why:'A count must be a whole number, and $2.6$ is not.'}}]}
  ]}
]},

{ id:'m5-relax', module:'M5', nav:'The LP relaxation', title:'The LP relaxation',
  objective:'Drop the integer condition and read the relaxation as a bound.',
  keywords:'LP relaxation drop integrality bound upper bound maximization fractional optimum',
  src:'CH5 s.3', slide:true, steps:2, checks:[{label:'relaxation', model:RNDM(), ans:{x:[2,1.8], z:11}}],
  blocks:[
  {t:'eyebrow', text:'Module 5 · Integer programs and rounding'},
  {t:'title', text:'The LP relaxation'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figRound({isos:[{z:11, solid:true, label:'z=11', at:[0.6,2.08], dx:8, dy:-8}],
      verts:[{p:[2,1.8], kind:'current', label:'(2,\\,1.8)', dx:12, dy:22}]}),
      caption:'The relaxation optimum sits at a corner of the region. It is not one of the dots.'}
  ], right:[
    {t:'note', kind:'def', head:'LP relaxation', html:'The same program with the integer conditions removed. Every integer plan is feasible for it, so its optimum is at least as good.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'The model and its relaxation', tex:'\\begin{aligned}\\max\\ z&=x_1+5x_2\\\\x_1+10x_2&\\le 20\\\\x_1&\\le 2\\\\x_1,x_2&\\ge 0\\end{aligned}',
        note:'At $x_1=2$ the first row gives $x_2=(20-2)/10=1.8$. Relaxed optimum: $(2,1.8)$ with $z=2+5(1.8)=11$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A maximization whose relaxation gives $z=11$.<div class="nsep"></div>Can an integer plan reach $z=12$?',
        ask:{key:'m5-relax', choices:['Yes','No'], answer:1,
          why:'Every integer plan is feasible for the relaxation, so its $z$ is at most $11$.'}}]}
  ]}
]},

{ id:'m5-ex-round', module:'M5', nav:'Worked example · rounding (1/2)', title:'Worked example: rounding the relaxation (1/2)',
  objective:'Round the relaxation optimum up and down and test each point.',
  keywords:'worked example rounding round up round down infeasible non-optimal integer point',
  src:'CH5 s.3', slide:true, steps:2, checks:[{label:'relaxation', model:RNDM(), ans:{x:[2,1.8], z:11}, text:{model:false, z:false}}],
  blocks:[
  {t:'eyebrow', text:'Module 5 · Worked example'},
  {t:'title', text:'Worked example: rounding the relaxation (1/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figRound({verts:[{p:[2,1.8], kind:'current', label:'\\text{LP}', dx:12, dy:20},
      {p:[2,2], kind:'hollow', label:'\\text{up}', dx:12, dy:-10}, {p:[2,1], label:'\\text{down: }z=7', dx:12, dy:20}]}),
      caption:'Rounding $x_2=1.8$ up gives a hollow dot outside the region. Rounding it down gives a feasible point.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'The relaxation optimum $(2,1.8)$ of the model on the left. Only $x_2$ is fractional.<div class="nsep"></div>Round $x_2$ up and down, and test each point.',
      ask:{key:'m5-ex-round', q:'Rounding $x_2=1.8$ to the nearest integer gives $(2,2)$. Is it feasible?', choices:['Yes','No'], answer:1,
        why:'$2+10(2)=22>20$.'}},
    {t:'reveal', at:1, items:[
      {t:'body', html:table(['Point', '$x_1+10x_2\\le 20$', '$x_1\\le 2$', '$z$'], [
        ['$(2,2)$ up', '$22$ ✗', '$2$ ✓', '–'], ['$(2,1)$ down', '$12$ ✓', '$2$ ✓', '$7$']], 'The two rounded points')}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'ok', head:'Solution', html:'Rounding up breaks the first row. Rounding down gives $(2,1)$ with $z=2+5(1)=7$. It is feasible, but the next slide finds a better integer plan.'}]}
  ]}
]},

{ id:'m5-ex-round-b', module:'M5', nav:'Worked example · rounding (2/2)', title:'Worked example: rounding the relaxation (2/2)',
  objective:'Find the integer optimum and compare it with the rounded point.',
  keywords:'worked example integer optimum far from LP optimum rounding fails 10',
  src:'CH5 s.3', slide:true, steps:2,
  checks:[{label:'integer program', model:MODEL('max', RND.c, RND.cons, {int:true}), ans:{x:[0,2], z:10}, text:{model:false}}],
  blocks:[
  {t:'eyebrow', text:'Module 5 · Worked example'},
  {t:'title', text:'Worked example: rounding the relaxation (2/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figRound({c:RND.c, isos:[{z:10, solid:true, label:'z=10', at:[2.6,1.48], dx:6, dy:18}],
      verts:[{p:[2,1.8], kind:'current', label:'\\text{LP}', dx:12, dy:20},
        {p:[2,1], label:'(2,1)', dx:12, dy:20}, {p:[0,2], kind:'opt', label:'(0,2)', dx:14, dy:-14}]}),
      caption:'The best integer point lies two units left of the relaxation optimum. No rounding reaches it.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'The filled dots are the feasible integer plans.<div class="nsep"></div>Which one is optimal?',
      ask:{key:'m5-ex-round-b', choices:['$(2,1)$','$(1,1)$','$(0,2)$'], answer:2,
        why:'$z(0,2)=0+10=10$, against $7$ and $6$.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Solution · integer optimum', tex:'\\begin{aligned}0+10(2)&=20\\le 20\\\\z^{*}&=0+5(2)=10\\end{aligned}',
        note:'The rounded plan $(2,1)$ gives only $7$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'err', head:'Common error', html:'Rounding the LP optimum and calling it optimal. Here rounding up is infeasible and rounding down gives $7<10$.'}]}
  ]}
]},

{ id:'m5-explode', module:'M5', nav:'Combinatorial explosion', title:'Combinatorial explosion',
  objective:'Count the plans of a binary program and see why listing them fails.',
  keywords:'combinatorial explosion enumeration 2^n binary plans count exponential',
  src:'CH5 s.4', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 5 · Integer programs and rounding'},
  {t:'title', text:'Combinatorial explosion'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>P.tree({w:560, h:420, bw:64, bh:42, nodes:[{id:0, parent:null, lines:['\\text{all}']}]
      .concat([1,2].map(i => ({id:i, parent:0, lines:[`y_1=${2-i}`]})))
      .concat([3,4,5,6].map(i => ({id:i, parent:1 + ((i-3) >> 1), lines:[`y_2=${(i+1)%2}`]})))
      .concat([7,8,9,10,11,12,13,14].map(i => ({id:i, parent:3 + ((i-7) >> 1), lines:[`${(i+1)%2}`]}))),
      aria:'All eight plans of three binary variables'}),
      caption:'Three binary variables give $2^3=8$ leaves. Each new variable doubles the count.'}
  ], right:[
    {t:'note', kind:'def', head:'Enumeration', html:'Listing every plan and keeping the best one. A binary program with $n$ variables has $2^n$ plans.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Growth', tex:'\\begin{aligned}2^{20}&=1\\,048\\,576>10^{6}\\\\2^{100}&\\approx 1.27\\times10^{30}>10^{30}\\end{aligned}',
        note:'At $10^{9}$ plans a second, $2^{100}$ plans take about $4\\times10^{13}$ years.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A network has $30$ candidate links, each built or not.<div class="nsep"></div>How many plans are there?',
        ask:{key:'m5-explode', choices:['$60$','$900$','about $10^{9}$'], answer:2,
          why:'$2^{30}=1\\,073\\,741\\,824$, about $10^{9}$.'}}]}
  ]}
]},

/* ---------------------------------------------------------------- 5.2 ---- */
{ id:'m5-bb', module:'M5', nav:'Branch and bound', title:'Branch and bound',
  objective:'Describe branch and bound as a search of a tree of subproblems.',
  keywords:'branch and bound tree subproblem split bound prune search',
  src:'CH5 s.5', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 5 · Branch and bound'},
  {t:'title', text:'Branch and bound'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figEnum(),
      caption:'The complete tree for $x_1\\in\\{1,2,3\\}$ and $x_2,x_3\\in\\{0,1\\}$. Each level fixes one more variable. A leaf shows $x_3$.'}
  ], right:[
    {t:'note', kind:'def', head:'Branch and bound', html:'Split the set of plans into smaller sets (branch). Give each set an optimistic estimate (bound). Drop every set that cannot hold a better plan.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Implicit enumeration', html:'A dropped node removes its whole subtree. The plans in it are ruled out without being listed.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The tree on the left.<div class="nsep"></div>How many complete plans does it list?',
        ask:{key:'m5-bb', choices:['$7$','$12$','$21$'], answer:1,
          why:'$3$ values of $x_1$ times $2$ of $x_2$ times $2$ of $x_3$: $3\\cdot2\\cdot2=12$.'}}]}
  ]}
]},

{ id:'m5-tree', module:'M5', nav:'Tree terms', title:'Root, nodes and leaves',
  objective:'Name the parts of a branch-and-bound tree.',
  keywords:'root node child parent leaf bud node partial solution tree terms',
  src:'CH5 s.6–7', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 5 · Branch and bound'},
  {t:'title', text:'Root, nodes and leaves'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figEnum({mark:{0:{hot:true}, 2:{ring:true}}}),
      caption:'The root (thick outline) holds every plan. The ringed node $x_1=2$ is a partial plan. Its $4$ leaves complete it.'}
  ], right:[
    {t:'note', kind:'def', head:'Terms', html:'The <b>root</b> holds all plans. A <b>child</b> fixes one more variable than its <b>parent</b>. A <b>leaf</b> fixes every variable.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Bud node', html:'A node that is not yet expanded and not yet ruled out. The search keeps a list of bud nodes.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The node $x_1=2$ of the tree.<div class="nsep"></div>How many variables does it fix?',
        ask:{key:'m5-tree', choices:['$0$','$1$','$3$'], answer:1,
          why:'Only $x_1$. The variables $x_2$ and $x_3$ are fixed below it.'}}]}
  ]}
]},

{ id:'m5-bound', module:'M5', nav:'Bounding', title:'The bounding function',
  objective:'Define an optimistic bound and use it against the incumbent.',
  keywords:'bounding function optimistic bound incumbent overestimate underestimate minimization maximization',
  src:'CH5 s.8, s.13', slide:true, steps:3, blocks:[
  {t:'eyebrow', text:'Module 5 · Branch and bound'},
  {t:'title', text:'The bounding function'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>P.tree({w:560, h:400, bw:110, bh:56, nodes:[
      {id:0, parent:null, lines:['\\text{root}', 'b=15']},
      {id:1, parent:0, lines:['\\text{node }1', 'b=20'], star:true},
      {id:2, parent:0, lines:['\\text{node }2', 'b=22'], pruned:true, reason:'22\\ge 20'},
      {id:3, parent:0, lines:['\\text{node }3', 'b=16'], ring:true}], aria:'Three nodes of a minimization with their bounds'}),
      caption:'A minimization with incumbent $20$ (star). Node $2$ cannot go below $22$, so it is dropped. Node $3$ stays.'}
  ], right:[
    {t:'note', kind:'def', head:'Bound', html:'A value no plan in the node can beat. For a minimization it is a lower bound on the cost. For a maximization an upper bound on the profit.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Incumbent', html:'The best complete plan found so far. A node whose bound is not better than the incumbent is pruned.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'err', head:'Common error', html:'Using a bound that is not optimistic. The search may then prune the node that holds the optimum.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'def', head:'Given', html:'A maximization with incumbent $40$. A node has bound $38$.<div class="nsep"></div>Is it pruned?',
        ask:{key:'m5-bound', choices:['Yes','No'], answer:0,
          why:'No plan in it earns more than $38<40$.'}}]}
  ]}
]},

{ id:'m5-branch', module:'M5', nav:'Branching', title:'Branching',
  objective:'Create the children of a node for binary and general integer variables.',
  keywords:'branching child nodes binary 0 1 general integer values order of variables',
  src:'CH5 s.9', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 5 · Branch and bound'},
  {t:'title', text:'Branching'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>P.tree({w:560, h:400, bw:90, bh:48, nodes:[
      {id:0, parent:null, lines:['\\text{node}']},
      {id:1, parent:0, lines:['y=1'], edge:'y=1'}, {id:2, parent:0, lines:['y=0'], edge:'y=0'},
      {id:3, parent:1, lines:['x_1=0']}, {id:4, parent:1, lines:['x_1=1']}, {id:5, parent:1, lines:['x_1=2']}],
      aria:'A binary split followed by a split over the values of x1'}),
      caption:'A binary variable gives two children. A general integer with three values gives three.'}
  ], right:[
    {t:'note', kind:'def', head:'Branching', html:'Pick a variable that is still free and give each child one of its values, or one part of its range.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Order of variables', html:'Branch first on a variable that appears in a tight constraint. Its children are often pruned early.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A free integer variable $0\\le x_2\\le 3$.<div class="nsep"></div>How many children does branching on its values give?',
        ask:{key:'m5-branch', choices:['$2$','$3$','$4$'], answer:2,
          why:'One child for each of $0,1,2,3$.'}}]}
  ]}
]},

{ id:'m5-select', module:'M5', nav:'Node selection', title:'Node selection',
  objective:'Compare depth-first, breadth-first and best-first node selection.',
  keywords:'node selection depth-first breadth-first best-first bound order search',
  src:'CH5 s.10–11', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 5 · Branch and bound'},
  {t:'title', text:'Node selection'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, frames:{labels:['depth-first order','breadth-first order']},
      svg:v=>{ const bfs = Math.round(v ? v.frame : 0) === 1;
        const ord = bfs ? [1,2,3,4,5,6,7] : [1,2,5,3,4,6,7];
        return P.tree({w:560, h:400, bw:70, bh:46, nodes:[0,1,2,3,4,5,6].map(i => ({id:i, parent:i ? (i-1) >> 1 : null,
          lines:[`${ord[i]}`]})), aria:(bfs ? 'Breadth' : 'Depth') + '-first visiting order of a tree of seven nodes'}); },
      caption:'Each box shows when the node is visited. Depth-first goes down one branch first. Breadth-first finishes each level first.'}
  ], right:[
    {t:'note', kind:'def', head:'Three policies', html:'<ol class="steps"><li>Depth-first: the newest bud node.</li><li>Breadth-first: the oldest bud node, level by level.</li><li>Best-first: the bud node with the best bound.</li></ol>'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Trade-off', html:'Depth-first reaches a complete plan early and keeps few nodes open. Best-first often expands fewer nodes but keeps more open.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Bud nodes with bounds $26$, $31$ and $29$ in a maximization.<div class="nsep"></div>Which does best-first expand next?',
        ask:{key:'m5-select', choices:['$26$','$29$','$31$'], answer:2,
          why:'In a maximization the best bound is the largest.'}}]}
  ]}
]},

{ id:'m5-prune', module:'M5', nav:'Pruning', title:'Pruning a node',
  objective:'Prune a node that can never become feasible or never become better.',
  keywords:'pruning infeasible node impossible constraint largest left-hand side bound incumbent',
  src:'CH5 s.12–13', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 5 · Branch and bound'},
  {t:'title', text:'Pruning a node'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>P.tree({w:560, h:400, bw:110, bh:50, nodes:[
      {id:0, parent:null, lines:['(1,?,?,?)']},
      {id:1, parent:0, lines:['(1,1,?,?)'], edge:'x_2=1', pruned:true, reason:'\\max\\text{LHS}=-5<0'},
      {id:2, parent:0, lines:['(1,0,?,?)'], edge:'x_2=0', ring:true}],
      aria:'The node with x1 and x2 equal to 1 is pruned as infeasible'}),
      caption:'With $x_1=x_2=1$ the constraint cannot reach $0$ whatever $x_3$ and $x_4$ are. That node is crossed.'}
  ], right:[
    {t:'note', kind:'def', head:'Two reasons to prune', html:'Infeasible: no completion of the node meets the constraints. Bound: no completion beats the incumbent.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Infeasibility test', tex:'\\begin{aligned}-10x_1-5x_2+6x_3+4x_4&\\ge 0\\\\-10-5+6+4&=-5<0\\end{aligned}',
        note:'Fixed terms first, then each free variable at its best value: $1$ for a positive coefficient, $0$ for a negative one.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The same constraint at the node $(1,0,?,?)$.<div class="nsep"></div>Can the node still become feasible?',
        ask:{key:'m5-prune', choices:['Yes','No'], answer:0,
          why:'The largest left-hand side is $-10+6+4=0\\ge 0$, reached with $x_3=x_4=1$.'}}]}
  ]}
]},

{ id:'m5-fathom', module:'M5', nav:'Fathoming', title:'Fathoming and the incumbent',
  objective:'Fathom a node whose bounding solution is feasible and update the incumbent.',
  keywords:'fathom fathomed node bounding solution feasible incumbent update',
  src:'CH5 s.14', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 5 · Branch and bound'},
  {t:'title', text:'Fathoming and the incumbent'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>P.tree({w:560, h:400, bw:110, bh:56, nodes:[
      {id:0, parent:null, lines:['\\text{root}', 'b=15']},
      {id:1, parent:0, lines:['\\text{node }1', 'b=20'], pruned:true, reason:'\\text{feasible}'},
      {id:2, parent:0, lines:['\\text{node }2', 'b=18'], star:true, pruned:true, reason:'\\text{feasible}'},
      {id:3, parent:0, lines:['\\text{node }3', 'b=19'], pruned:true, reason:'19\\ge 18'}],
      aria:'Two fathomed nodes and the incumbent'}),
      caption:'Nodes $1$ and $2$ end in a complete plan. The better one, cost $18$, is the incumbent (star). Node $3$ is then pruned.'}
  ], right:[
    {t:'note', kind:'def', head:'Fathomed node', html:'A node whose bounding solution meets every constraint of the original problem. That plan is the best in its subtree, so the node needs no branching.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Update', html:'A fathomed plan that beats the incumbent becomes the new incumbent. A worse one is dropped.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A minimization with incumbent $20$. A node is fathomed with cost $18$.<div class="nsep"></div>What is the incumbent now?',
        ask:{key:'m5-fathom', choices:['$18$','$19$','$20$'], answer:0,
          why:'$18<20$, so the new plan replaces the old one.'}}]}
  ]}
]},

{ id:'m5-stop', module:'M5', nav:'Stopping', title:'Stopping and the optimality gap',
  objective:'State when branch and bound stops and how a gap allows an early stop.',
  keywords:'termination rule stop no bud node optimality gap beta percent early stop beam search',
  src:'CH5 s.15, s.21–22', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 5 · Branch and bound'},
  {t:'title', text:'Stopping and the optimality gap'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>P.tree({w:560, h:400, bw:110, bh:56, nodes:[
      {id:0, parent:null, lines:['\\text{root}', 'b=15']},
      {id:1, parent:0, lines:['\\text{node }1', 'b=20'], star:true, pruned:true, reason:'\\text{feasible}'},
      {id:2, parent:0, lines:['\\text{node }2', 'b=19'], ring:true},
      {id:3, parent:0, lines:['\\text{node }3', 'b=21'], pruned:true, reason:'21\\ge 20'}],
      aria:'A minimization with incumbent 20 and one bud node of bound 19'}),
      caption:'One bud node is left, with bound $19$. The gap between the incumbent $20$ and the best bound is $5\\%$.'}
  ], right:[
    {t:'note', kind:'def', head:'Termination', html:'Stop when no bud node is left. The incumbent is then optimal, because every other plan was ruled out by a bound or by infeasibility.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Optimality gap', tex:'\\begin{aligned}\\text{gap}&=\\frac{\\text{incumbent}-\\text{best bound}}{\\text{incumbent}}\\\\&=\\frac{20-19}{20}=5\\%\\end{aligned}',
        note:'A solver may stop when the gap is below a set $\\beta\\%$. The plan is then good, not proved optimal.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A minimization stops with incumbent $50$ and best open bound $48$.<div class="nsep"></div>What is the gap?',
        ask:{key:'m5-stop', choices:['$2\\%$','$4\\%$','$8\\%$'], answer:1,
          why:'$(50-48)/50=0.04$.'}}]}
  ]}
]},

{ id:'m5-ex-assign', module:'M5', nav:'Worked example · channel assignment (1/3)', title:'Worked example: channel assignment (1/3)',
  objective:'Set up the assignment problem and compute the root bound.',
  keywords:'worked example assignment radios channels interference bound relaxation root 7 permutations 24',
  src:'CH5 s.16–17', slide:true, steps:1, checks:[ASGCHK], blocks:[
  {t:'eyebrow', text:'Module 5 · Worked example'},
  {t:'title', text:'Worked example: channel assignment (1/3)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, frames:{labels:['root','its four children']},
      svg:v=>figAsg(Math.round(v ? v.frame : 0) ? 4 : 0),
      caption:'Level $k$ fixes the radio on channel $k$. Node $D$ puts radio $D$ on channel $1$, and $b$ is its bound.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'Radios $A$–$D$ go to channels $1$–$4$, one radio a channel, at the least total interference cost:'
      + asgTable() + '<div class="nsep"></div>Bound: each open channel takes its cheapest radio not yet fixed, even if radios repeat.',
      ask:{key:'m5-ex-assign', q:'How many complete assignments are there?', choices:['$16$','$24$','$256$'], answer:1,
        why:'$4!=4\\cdot3\\cdot2\\cdot1=24$.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Root bound and its children', tex:'\\begin{aligned}\\text{root}\\ \\ D,C,D,C&:\\ 2+1+2+2=7\\\\\\text{node }A\\ \\ A,C,D,C&:\\ 9+1+2+2=14\\\\\\text{node }B\\ \\ B,C,D,C&:\\ 4+1+2+2=9\\\\\\text{node }C\\ \\ C,B,D,A&:\\ 3+3+2+5=13\\\\\\text{node }D\\ \\ D,C,C,C&:\\ 2+1+3+2=8\\end{aligned}',
        note:'Node $C$ uses each radio once: the first incumbent, $13$. Node $A$ is pruned, $14\\ge13$. Radios repeat at the root, so $7$ is only a lower bound.'}]}
  ]}
]},

{ id:'m5-ex-assign-b', module:'M5', nav:'Worked example · channel assignment (2/3)', title:'Worked example: channel assignment (2/3)',
  objective:'Expand the best bud nodes and improve the incumbent.',
  keywords:'worked example assignment incumbent best-first expand D B BCDA 12 complete assignment',
  src:'CH5 s.18–19', slide:true, steps:2, checks:[ASGCHK], blocks:[
  {t:'eyebrow', text:'Module 5 · Worked example'},
  {t:'title', text:'Worked example: channel assignment (2/3)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, frames:{labels:['children of the root','node $D$ expanded','node $B$ expanded']},
      svg:v=>figAsg([4, 7, 10][Math.round(v ? v.frame : 0)]),
      caption:'Each crossed node shows its bound against the incumbent of that moment. The star marks the incumbent.'},
    {t:'body', html:twin(asgTreeTable(10))}
  ], right:[
    {t:'eq', label:'Step 1 · expand $D$, bound $8$', tex:'DA:\\ 12,\\qquad DB:\\ 10,\\qquad DC:\\ 12',
      note:'Best-first takes the smallest bound.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 2 · expand $B$, bound $9$', tex:'\\begin{aligned}BA\\ \\ B,A,D,C&:\\ 13,\\ \\text{not below }13\\\\BC\\ \\ B,C,D,A&:\\ 4+1+2+5=12\\end{aligned}',
        note:'$B,C,D,A$ is the new incumbent, $12$. Then $BD$ ($13$), $DA$ and $DC$ ($12$) are not below $12$: pruned.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Incumbent $12$. Nodes $A$ (bound $14$), $DB$ ($10$) and $DC$ ($12$) have no children yet.<div class="nsep"></div>Which of them can still hold a cheaper assignment?',
        ask:{key:'m5-ex-assign-b', choices:['Node $A$','Node $DB$','Node $DC$'], answer:1,
          why:'Only its bound, $10$, is below the incumbent $12$.'}}]}
  ]}
]},

{ id:'m5-ex-assign-c', module:'M5', nav:'Worked example · channel assignment (3/3)', title:'Worked example: channel assignment (3/3)',
  objective:'Finish the search and prove the incumbent optimal.',
  keywords:'worked example assignment optimal DBAC 11 stop prune open nodes check',
  src:'CH5 s.19–20', slide:true, steps:2, checks:[ASGCHK], blocks:[
  {t:'eyebrow', text:'Module 5 · Worked example'},
  {t:'title', text:'Worked example: channel assignment (3/3)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figAsg(12),
      caption:'Node $DBA$ gives the assignment $D,B,A,C$ with cost $11$ (star). Every other node is branched or pruned.'},
    {t:'body', html:twin(asgTreeTable(12))}
  ], right:[
    {t:'note', kind:'ok', head:'Solution', html:'Expanding $DB$ gives $D,B,A,C$ with cost $2+3+4+2=11$: the new incumbent. $D,B,C,A$ costs $13\\ge11$. No open node is left, since $A$, $DA$ and $DC$ were pruned before. The search stops.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Check', html:'$D,B,A,C$ uses each radio once. Listing all $24$ assignments gives the same minimum, $11$. The next best costs $12$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The search created $13$ nodes.<div class="nsep"></div>Is the first incumbent $C,B,D,A$ optimal?',
        ask:{key:'m5-ex-assign-c', choices:['Yes','No'], answer:1,
          why:'Its cost $13$ is above $11$.'}}]}
  ]}
]},

/* ---------------------------------------------------------------- 5.3 ---- */
{ id:'m5-bip', module:'M5', nav:'Binary programs', title:'Binary integer programs',
  objective:'Recognize a binary integer program and the choices it models.',
  keywords:'binary integer program BIP 0 1 selection activation routing yes no',
  src:'CH5 s.23', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 5 · Balas implicit enumeration'},
  {t:'title', text:'Binary integer programs'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figBal(2, {hide:true}),
      caption:'The first split of a binary program: $x_1=1$ or $x_1=0$. Each node carries the cost $b$ of its cheapest completion.'}
  ], right:[
    {t:'note', kind:'def', head:'Binary integer program', html:'A linear program in which every variable is $0$ or $1$. It models choices: turn a relay on, select a link, route a flow over a path.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Example', tex:'\\begin{aligned}\\min\\ z&=3x_1+5x_2+6x_3+9x_4+10x_5+10x_6\\\\x_j&\\in\\{0,1\\}\\end{aligned}',
        note:'Setting every $x_j=0$ gives the smallest cost. The constraints force some of them to $1$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A binary program with $6$ variables.<div class="nsep"></div>How many plans does full enumeration list?',
        ask:{key:'m5-bip', choices:['$12$','$36$','$64$'], answer:2,
          why:'$2^6=64$.'}}]}
  ]}
]},

{ id:'m5-balas-form', module:'M5', nav:'Balas standard form', title:'The form Balas needs',
  objective:'Bring a binary program into the form the Balas algorithm requires.',
  keywords:'balas additive algorithm standard form minimization greater equal rows nonnegative costs order complement',
  src:'CH5 s.23–24', slide:true, steps:3, blocks:[
  {t:'eyebrow', text:'Module 5 · Balas implicit enumeration'},
  {t:'title', text:'The form Balas needs'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>P.blocks({w:560, h:360, items:[
      {t:'box', x:30, y:20, w:220, h:64, label:'\\min\\ \\textstyle\\sum_j c_jx_j', tex:true},
      {t:'box', x:310, y:20, w:220, h:64, label:'\\textstyle\\sum_j a_{ij}x_j\\ge b_i', tex:true},
      {t:'box', x:30, y:200, w:220, h:64, label:'c_j\\ge 0', tex:true},
      {t:'box', x:310, y:200, w:220, h:64, label:'c_1\\le c_2\\le\\dots\\le c_n', tex:true},
      {t:'text', x:140, y:130, label:'\\text{minimize}', tex:true, fs:16},
      {t:'text', x:420, y:130, label:'\\text{rows }\\ge', tex:true, fs:16},
      {t:'text', x:140, y:310, label:'\\text{no negative cost}', tex:true, fs:16},
      {t:'text', x:420, y:310, label:'\\text{cheapest first}', tex:true, fs:16}]}),
      caption:'The four conditions, with every $x_j\\in\\{0,1\\}$. Equality rows are not allowed.'}
  ], right:[
    {t:'note', kind:'def', head:'Requirements', html:'Minimize, every row of the $\\ge$ type, every cost $c_j\\ge0$, and the variables numbered so that the costs do not decrease.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Conversions', tex:'\\begin{aligned}\\max z&\\;\\to\\;\\min(-z)\\\\\\textstyle\\sum_j a_{ij}x_j\\le b_i&\\;\\to\\;\\textstyle\\sum_j(-a_{ij})x_j\\ge -b_i\\\\c_j<0&\\;\\to\\;x_j=1-x_j\'\\end{aligned}',
        note:'A complemented variable $x_j\'=1-x_j$ has cost $-c_j>0$. The constant $c_j$ moves out of the objective.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'err', head:'Common error', html:'Forgetting to renumber after the conversion. The variable with the smallest cost must come first.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'def', head:'Given', html:'The term $-4x_3$ in a minimization.<div class="nsep"></div>What does $x_3=1-x_3\'$ make of it?',
        ask:{key:'m5-balas-form', choices:['$4x_3\'-4$','$-4x_3\'+4$','$4x_3\'+4$'], answer:0,
          why:'$-4(1-x_3\')=-4+4x_3\'$.'}}]}
  ]}
]},

{ id:'m5-balas-bound', module:'M5', nav:'Balas bounds', title:'Branching and bounding in Balas',
  objective:'Compute the bound and the proposed completion of a 1-child and a 0-child.',
  keywords:'balas branching bound proposed completion cumulative cost next cheapest variable',
  src:'CH5 s.25', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 5 · Balas implicit enumeration'},
  {t:'title', text:'Branching and bounding in Balas'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figBal(2, {hide:true}),
      caption:'With costs $3,5,6,9,10,10$: the child $x_1=1$ costs at least $3$. The child $x_1=0$ needs some other variable, at least $c_2=5$.'}
  ], right:[
    {t:'note', kind:'def', head:'Branching', html:'At level $N$ the variable $x_N$ is fixed: one child takes $x_N=1$, the other $x_N=0$. The variables are fixed in their order.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Bound and proposed completion', tex:'\\begin{aligned}x_N=1:&\\quad b=\\textstyle\\sum_{j\\le N}c_jx_j,\\ \\ \\text{rest }0\\\\x_N=0:&\\quad b=\\textstyle\\sum_{j\\le N}c_jx_j+c_{N+1},\\ \\ x_{N+1}=1\\end{aligned}',
        note:'A $0$-child exists because its parent was infeasible, so at least one more variable must be $1$. The cheapest is $x_{N+1}$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Costs $3,5,6,9,10,10$. The node fixes $(1,0)$.<div class="nsep"></div>What is its bound?',
        ask:{key:'m5-balas-bound', choices:['$3$','$8$','$9$'], answer:2,
          why:'$x_2=0$, so $x_3=1$ is proposed: $3+6=9$.'}}]}
  ]}
]},

{ id:'m5-balas-test', module:'M5', nav:'Balas tests', title:'Fathoming tests in Balas',
  objective:'Apply the three tests that end a Balas node, and the order of the search.',
  keywords:'balas fathom feasible impossible largest left-hand side bound incumbent depth-first',
  src:'CH5 s.25, s.28', slide:true, steps:3, blocks:[
  {t:'eyebrow', text:'Module 5 · Balas implicit enumeration'},
  {t:'title', text:'Fathoming tests in Balas'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figBal(4, {hide:true}),
      caption:'Node $3$ fixes $(1,1)$. Row $2$ can then reach at most $-5-3+1+3+1=-3<-2$, so the node is impossible.'}
  ], right:[
    {t:'note', kind:'def', head:'Three tests, in order', html:'<ol class="steps"><li>Bound: $b$ not below the incumbent. Prune.</li><li>Feasible: the proposal meets every row. New incumbent.</li><li>Impossible: some row cannot reach $b_i$. Prune.</li></ol>'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Impossibility test', tex:'\\text{fixed part}+\\textstyle\\sum_{j\\ \\text{free}}\\max(a_{ij},0)<b_i',
        note:'Each free variable is set to help the row: $1$ if its coefficient is positive, $0$ if negative.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'warn', head:'Order of the search', html:'Depth-first. Of two live children, the one with the smaller bound goes first. On a tie, the $1$-child.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'def', head:'Given', html:'Row $3$ is $5x_1-x_2+4x_3-2x_4+2x_5-x_6\\ge3$. The node fixes $(1,1)$.<div class="nsep"></div>Can row $3$ still hold?',
        ask:{key:'m5-balas-test', choices:['Yes','No'], answer:0,
          why:'The largest left side is $5-1+4+2=10\\ge3$.'}}]}
  ]}
]},

{ id:'m5-ex-balas', module:'M5', nav:'Worked example · Balas enumeration (1/4)', title:'Worked example: Balas enumeration (1/4)',
  objective:'Check the form, test the root and create its two children.',
  keywords:'worked example balas root proposal rows broken children bound 3 5',
  src:'CH5 s.26–27', slide:true, steps:2, checks:[TXT(BALCHK, {z:false, x:false})], blocks:[
  {t:'eyebrow', text:'Module 5 · Worked example'},
  {t:'title', text:'Worked example: Balas enumeration (1/4)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, frames:{labels:['root','its two children']},
      svg:v=>figBal(Math.round(v ? v.frame : 0) ? 2 : 0),
      caption:'The root proposes all zeros, cost $0$. Rows $1$ and $3$ fail, so the root is branched on $x_1$.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'$\\min z=3x_1+5x_2+6x_3+9x_4+10x_5+10x_6$, $x_j\\in\\{0,1\\}$, subject to<br>$(1)\\ -2x_1+6x_2-3x_3+4x_4+x_5-2x_6\\ge 2$<br>$(2)\\ -5x_1-3x_2+x_3+3x_4-2x_5+x_6\\ge -2$<br>$(3)\\ 5x_1-x_2+4x_3-2x_4+2x_5-x_6\\ge 3$',
      ask:{key:'m5-ex-balas', q:'Is the program already in Balas form?', choices:['Yes','No'], answer:0,
        why:'Minimize, $\\ge$ rows, costs $3\\le5\\le6\\le9\\le10\\le10$.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 1 · root', tex:'\\begin{aligned}\\mathbf x=(0,0,0,0,0,0):&\\ \\ (1)\\ 0<2,\\ (2)\\ 0\\ge-2,\\ (3)\\ 0<3\\\\b&=0,\\ \\text{rows 1 and 3 broken}\\end{aligned}'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Step 2 · children', tex:'\\begin{aligned}x_1=1:&\\ \\ (1,0,0,0,0,0),\\ b=3,\\ \\text{rows }-2,\\,-5,\\,5\\\\x_1=0:&\\ \\ (0,1,0,0,0,0),\\ b=5,\\ \\text{rows }6,\\,-3,\\,-1\\end{aligned}',
        note:'The first child breaks rows $1$ and $2$, the second rows $2$ and $3$. Neither node is impossible. The $1$-child has the smaller bound, so it goes first.'}]}
  ]}
]},

{ id:'m5-ex-balas-b', module:'M5', nav:'Worked example · Balas enumeration (2/4)', title:'Worked example: Balas enumeration (2/4)',
  objective:'Search the branch x1 = 1 and find the first incumbent.',
  keywords:'worked example balas first incumbent 12 impossible row 2 row 1',
  src:'CH5 s.28–29', slide:true, steps:2, checks:[TXT(BALCHK, {model:false, z:false, x:false})], blocks:[
  {t:'eyebrow', text:'Module 5 · Worked example'},
  {t:'title', text:'Worked example: Balas enumeration (2/4)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, frames:{labels:['node 1 expanded','node 4 expanded']},
      svg:v=>figBal(Math.round(v ? v.frame : 0) ? 6 : 4),
      caption:'Under $x_1=1$, node $6$ proposes $(1,0,0,1,0,0)$. It meets every row, so it is the first incumbent, $z=12$.'},
    {t:'body', html:twin(balTable(6))}
  ], right:[
    {t:'eq', label:'Step 1 · nodes 3 and 4', tex:'\\begin{aligned}3\\ (1,1)&:\\ \\text{row }2\\le-5-3+1+3+1=-3<-2\\\\4\\ (1,0)&:\\ b=3+6=9,\\ \\text{rows }1,2\\text{ fail}\\end{aligned}',
      note:'Node $3$ cannot meet row $2$: impossible. Node $4$ proposes $(1,0,1,0,0,0)$, which fails two rows, so it is branched.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 2 · nodes 5 and 6', tex:'\\begin{aligned}5\\ (1,0,1)&:\\ \\text{row }1\\le-2-3+4+1=0<2\\\\6\\ (1,0,0)&:\\ b=3+9=12,\\ \\ 2\\ge2,\\ -2\\ge-2,\\ 3\\ge3\\end{aligned}',
        note:'Node $5$ is impossible. Node $6$ proposes $(1,0,0,1,0,0)$, which meets every row: the incumbent $12$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Node $6$ proposes $(1,0,0,1,0,0)$.<div class="nsep"></div>What is row $3$ there?',
        ask:{key:'m5-ex-balas-b', choices:['$1$','$3$','$5$'], answer:1,
          why:'$5-2=3\\ge3$, so row $3$ holds with no slack.'}}]}
  ]}
]},

{ id:'m5-ex-balas-c', module:'M5', nav:'Worked example · Balas enumeration (3/4)', title:'Worked example: Balas enumeration (3/4)',
  objective:'Search the branch x1 = 0 and improve the incumbent.',
  keywords:'worked example balas improved incumbent 11 bound 14 prune branch x1 = 0',
  src:'CH5 s.30–31', slide:true, steps:2, checks:[TXT(BALCHK, {model:false, z:false, x:false})], blocks:[
  {t:'eyebrow', text:'Module 5 · Worked example'},
  {t:'title', text:'Worked example: Balas enumeration (3/4)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, frames:{labels:['node 2 expanded','node 7 expanded']},
      svg:v=>figBal(Math.round(v ? v.frame : 0) ? 10 : 8),
      caption:'Node $9$ proposes $(0,1,1,0,0,0)$ with cost $11<12$: the new incumbent (star). Node $6$ is no longer the best.'},
    {t:'body', html:twin(balTable(10))}
  ], right:[
    {t:'eq', label:'Step 1 · nodes 7 and 8', tex:'\\begin{aligned}7\\ (0,1)&:\\ (0,1,0,0,0,0),\\ b=5\\\\8\\ (0,0)&:\\ (0,0,1,0,0,0),\\ b=6\\end{aligned}',
      note:'Both break a row and neither is impossible. Node $7$ has the smaller bound, so it goes first.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 2 · nodes 9 and 10', tex:'\\begin{aligned}9\\ (0,1,1)&:\\ b=5+6=11,\\ \\ 3\\ge2,\\ -2\\ge-2,\\ 3\\ge3\\\\10\\ (0,1,0)&:\\ b=5+9=14\\ge11\\end{aligned}',
        note:'Node $9$ proposes $(0,1,1,0,0,0)$ and meets every row: incumbent $11$. Node $10$ proposes $(0,1,0,1,0,0)$, and its bound is pruned.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Node $10$ fixes $(0,1,0)$ with bound $14$.<div class="nsep"></div>Why is it not expanded?',
        ask:{key:'m5-ex-balas-c', choices:['It is impossible','$14\\ge11$'], answer:1,
          why:'No plan in it costs less than $14$, and the incumbent is $11$.'}}]}
  ]}
]},

{ id:'m5-ex-balas-d', module:'M5', nav:'Worked example · Balas enumeration (4/4)', title:'Worked example: Balas enumeration (4/4)',
  objective:'Close the last branch, stop and check the optimum.',
  keywords:'worked example balas optimum 11 stop impossible row 3 bounds 15 16 enumeration 64 check',
  src:'CH5 s.32–33', slide:true, steps:2, checks:[TXT(BALCHK, {model:false})], blocks:[
  {t:'eyebrow', text:'Module 5 · Worked example'},
  {t:'title', text:'Worked example: Balas enumeration (4/4)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, frames:{labels:['node 8 expanded','node 11 expanded']},
      svg:v=>figBal(Math.round(v ? v.frame : 0) ? 14 : 12),
      caption:'The last branch ends in an impossible node and two nodes pruned by bound. No bud node is left.'},
    {t:'body', html:twin(balTable(14))}
  ], right:[
    {t:'eq', label:'Step 1 · nodes 11 and 12', tex:'\\begin{aligned}11\\ (0,0,1)&:\\ b=6,\\ \\text{row }1=-3<2,\\ \\text{can reach }-3+4+1=2\\\\12\\ (0,0,0)&:\\ b=9,\\ \\text{row }3\\le2<3\\end{aligned}',
      note:'Node $11$ proposes $(0,0,1,0,0,0)$. It breaks row $1$ but is not impossible, so it is branched. Node $12$ is impossible.'},
    {t:'eq', label:'Step 2 · nodes 13 and 14', tex:'b=6+9=15\\ge11,\\qquad b=6+10=16\\ge11',
      note:'Both bounds reach the incumbent $11$. Both nodes are pruned.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Check', html:'$\\mathbf x^{*}=(0,1,1,0,0,0)$, $z^{*}=5+6=11$, after $15$ nodes. Rows: $6-3=3\\ge2,\\ -3+1=-2\\ge-2,\\ -1+4=3\\ge3$. Listing all $64$ plans gives the same minimum, $11$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Node $12$ fixes $(0,0,0)$.<div class="nsep"></div>What is the largest value row $3$ can reach there?',
        ask:{key:'m5-ex-balas-d', choices:['$0$','$2$','$3$'], answer:1,
          why:'Only $x_5=1$ helps: $2(1)=2<3$.'}}]}
  ]}
]},

/* ---------------------------------------------------------------- 5.4 ---- */
{ id:'m5-mip', module:'M5', nav:'Mixed-integer programs', title:'Mixed-integer programs',
  objective:'Define a mixed-integer program and the bound its LP relaxation gives.',
  keywords:'mixed-integer program MIP MILP continuous integer variables relaxation bound',
  src:'CH5 s.34, s.41', slide:true, steps:2, checks:[{label:'relaxation', model:DAKM(), ans:{x:[3.75,2.25], z:41.25}}],
  blocks:[
  {t:'eyebrow', text:'Module 5 · Dakin’s method'},
  {t:'title', text:'Mixed-integer programs'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figDakNode([], ['15/4','9/4']),
      caption:'The link-plan region. The relaxation optimum $(3.75,2.25)$ is ringed. The filled dots are the integer plans.'}
  ], right:[
    {t:'note', kind:'def', head:'Mixed-integer program', html:'A linear program in which some variables must be integers and the others are continuous. With all variables integer it is a pure integer program.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Link plan', tex:'\\begin{aligned}\\max\\ z&=8x_1+5x_2\\\\x_1+x_2&\\le 6\\\\9x_1+5x_2&\\le 45\\\\x_1,x_2&\\ge0,\\ \\text{integer}\\end{aligned}',
        note:'$x_1$ wideband and $x_2$ narrowband links share $6$ channels and a power budget of $45$. The relaxation gives $z=41.25$ at $(3.75,2.25)$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The relaxation of a maximization gives $z=41.25$.<div class="nsep"></div>What does that say about the integer optimum?',
        ask:{key:'m5-mip', choices:['$z^{*}\\le41.25$','$z^{*}=41.25$','$z^{*}\\ge41.25$'], answer:0,
          why:'Every integer plan is in the relaxed region, so none earns more than $41.25$.'}}]}
  ]}
]},

{ id:'m5-dakin', module:'M5', nav:'Dakin branching', title:'Dakin’s branching rule',
  objective:'Split a node on a fractional variable with two bounds.',
  keywords:'dakin branching floor ceiling fractional variable split region strip removed',
  src:'CH5 s.41–43', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 5 · Dakin’s method'},
  {t:'title', text:'Dakin’s branching rule'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>{
      const a = P.Axes(SZ(DKX));
      a.region(DAK.cons.concat(SIGN, [{a:[1,0], rel:'<=', b:3}]));
      a.region(DAK.cons.concat(SIGN, [{a:[1,0], rel:'>=', b:4}]));
      lattice(a, DAK.cons, DKL[0], DKL[1], true);
      DAK.cons.forEach(c => a.constraint(c, c.d || {}));
      a.constraint({a:[1,0], rel:'<=', b:3}, {color:P.COL.cut, dash:'8 6', label:'x_1\\le 3', at:[3,9], dx:-10, anchor:'end'});
      a.constraint({a:[1,0], rel:'>=', b:4}, {color:P.COL.cut, dash:'8 6', label:'x_1\\ge 4', at:[4,9], dx:10});
      a.vertex(3.75, 2.25, {kind:'hollow', label:'(3.75,\\,2.25)', dx:12, dy:-16});
      return a.svg(); },
      caption:'Branching on $x_1=3.75$ removes the strip $3<x_1<4$. It holds no integer point, so no plan is lost.'}
  ], right:[
    {t:'note', kind:'def', head:'Dakin branching', html:'Solve the relaxation. If an integer variable has a fractional value $v$, create two children with one more bound each.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'The two children', tex:'x_j\\le\\lfloor v\\rfloor\\qquad\\text{or}\\qquad x_j\\ge\\lceil v\\rceil',
        note:'Each child is again a linear program. Its relaxation no longer contains the old fractional optimum.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'At a node the relaxation gives $x_2=1.8$.<div class="nsep"></div>Which two bounds does Dakin add?',
        ask:{key:'m5-dakin', choices:['$x_2\\le1$ or $x_2\\ge2$','$x_2\\le1.8$ or $x_2\\ge1.8$','$x_2=1$ or $x_2=2$'], answer:0,
          why:'$\\lfloor1.8\\rfloor=1$ and $\\lceil1.8\\rceil=2$.'}}]}
  ]}
]},

{ id:'m5-dakin-rules', module:'M5', nav:'Dakin rules', title:'One node of Dakin’s method',
  objective:'Process one node: solve, prune or branch, and pick the next node.',
  keywords:'dakin node solve relaxation prune infeasible bound integral branch first fractional variable breadth-first order',
  src:'CH5 s.43', slide:true, steps:3, blocks:[
  {t:'eyebrow', text:'Module 5 · Dakin’s method'},
  {t:'title', text:'One node of Dakin’s method'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figDak(BFS, 2, {ring:false}),
      caption:'Node $2$, $x_1\\le3$, is integral: the first incumbent, $39$. Node $3$, $x_1\\ge4$, gives $z=41$ at $(4,1.8)$.'}
  ], right:[
    {t:'note', kind:'def', head:'At each node', html:'<ol class="steps"><li>Solve the relaxation with the node’s bounds.</li><li>Prune if it is infeasible, or if $z$ is not better than the incumbent.</li><li>If every integer variable is integral, record a new incumbent.</li><li>Otherwise branch on the first fractional variable.</li></ol>'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Order', html:'Nodes are numbered as they are created. Breadth-first solves them in that order. A node is solved against the incumbent of that moment.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'err', head:'Common error', html:'Branching on an integral variable. Branch only on a variable whose value is fractional.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'def', head:'Given', html:'Node $3$ gives $(4,1.8)$ with $z=41>39$.<div class="nsep"></div>On which variable does it branch?',
        ask:{key:'m5-dakin-rules', choices:['$x_1$','$x_2$'], answer:1,
          why:'$x_1=4$ is integral and $x_2=1.8$ is not.'}}]}
  ]}
]},

{ id:'m5-ex-dakin', module:'M5', nav:'Worked example · Dakin’s method (1/4)', title:'Worked example: Dakin’s method (1/4)',
  objective:'Solve the root relaxation graphically and choose the branching variable.',
  keywords:'worked example dakin root relaxation graphical corner 3.75 2.25 41.25',
  src:'CH5 s.41', slide:true, steps:2, checks:[{label:'root', model:DAKM(), ans:{x:[3.75,2.25], z:41.25,
    corners:[[0,0],[5,0],[3.75,2.25],[0,6]]}, text:{corners:false}}],
  blocks:[
  {t:'eyebrow', text:'Module 5 · Worked example'},
  {t:'title', text:'Worked example: Dakin’s method (1/4)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figDakNode([], ['15/4','9/4'], {raw:a => a.iso(DAK.c, 41.25, {solid:true, label:'z=41.25', at:[0.6,7.29], dx:10})}),
      caption:'The iso-profit line $8x_1+5x_2=41.25$ last touches the region where the two constraint lines cross.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'The link plan: $\\max z=8x_1+5x_2$, $x_1+x_2\\le6$, $9x_1+5x_2\\le45$, $x\\ge0$ and integer. Use Dakin with breadth-first selection.',
      ask:{key:'m5-ex-dakin', q:'Which corner is optimal for the relaxation?', choices:['$(5,0)$','$(3.75,2.25)$','$(0,6)$'], answer:1,
        why:'Its $z=41.25$ beats $40$ and $30$.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step · the crossing', tex:'\\begin{aligned}(9x_1+5x_2)-5(x_1+x_2)&=45-30\\\\4x_1=15\\;\\Rightarrow\\;x_1&=3.75\\\\x_2&=6-3.75=2.25\\end{aligned}'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Solution · root', tex:'\\begin{aligned}z&=8(3.75)+5(2.25)=41.25\\\\\\text{branch: }&x_1\\le3\\ \\text{or}\\ x_1\\ge4\\end{aligned}',
        note:'$x_1$ is the first fractional variable. No integer plan earns more than $41.25$.'}]}
  ]}
]},

{ id:'m5-ex-dakin-b', module:'M5', nav:'Worked example · Dakin’s method (2/4)', title:'Worked example: Dakin’s method (2/4)',
  objective:'Grow the Dakin tree breadth-first to the integer optimum.',
  keywords:'worked example dakin tree breadth-first incumbent 39 40 bound infeasible integral',
  src:'CH5 s.42–43', slide:true, steps:1, checks:[DAKCHK('bfs', BFS)], blocks:[
  {t:'eyebrow', text:'Module 5 · Worked example'},
  {t:'title', text:'Worked example: Dakin’s method (2/4)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, frames:{labels:BFS.map(n => `node $${n.k}$`)},
      svg:v=>figDak(BFS, v ? v.frame : 0, {h:440}),
      caption:'Nodes are numbered in the order they are created, which is also the order they are solved. The incumbent carries the star.'},
    {t:'body', html:twin(dakTable(BFS, 6))}
  ], right:[
    {t:'eq', label:'Step · nodes 2 to 7', tex:'\\begin{aligned}2&:\\ (3,3),\\ z=39\\ \\ \\text{integral}\\\\3&:\\ (4,1.8),\\ z=41\\\\4&:\\ (4.444,1),\\ z=40.556\\\\6&:\\ (4,1),\\ z=37\\le39\\\\7&:\\ (5,0),\\ z^{*}=40\\end{aligned}',
      note:'Node $2$ is the first incumbent. Node $3$ branches on $x_2$, node $4$ on $x_1$. Node $5$ is empty. Node $6$ is pruned.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Given', html:'Node $6$ gives $(4,1)$, an integer plan with $z=37$. The incumbent is $39$.<div class="nsep"></div>Does node $6$ become the incumbent?',
        ask:{key:'m5-ex-dakin-b', choices:['Yes','No'], answer:1,
          why:'It is integral, but $37\\le39$: it is pruned by bound.'}}]}
  ]}
]},

{ id:'m5-ex-dakin-c', module:'M5', nav:'Worked example · Dakin’s method (3/4)', title:'Worked example: Dakin’s method (3/4)',
  objective:'Draw the region of each node and read its relaxation from the figure.',
  keywords:'worked example dakin node region branching bounds subproblem drawn 39 41 40.556 empty',
  src:'CH5 s.42', slide:true, steps:2, checks:[TXT(DAKCHK('bfs', BFS), {model:false, z:false, x:false})], blocks:[
  {t:'eyebrow', text:'Module 5 · Worked example'},
  {t:'title', text:'Worked example: Dakin’s method (3/4)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, frames:{labels:['node 2: $x_1\\le3$','node 3: $x_1\\ge4$','node 4: $x_2\\le1$','node 7: $x_1\\ge5$']},
      svg:v=>{ const f = Math.round(v ? v.frame : 0);
        const S = [[[[0,'<=',3]], ['3','3']], [[[0,'>=',4]], ['4','9/5']],
                   [[[0,'>=',4],[1,'<=',1]], ['40/9','1']], [[[1,'<=',1],[0,'>=',5]], ['5','0']]][f];
        return figDakNode(S[0], S[1], {opt:f === 3}); },
      caption:'Each node keeps the darker part of the region. Its relaxation optimum is the ringed corner of that part.'}
  ], right:[
    {t:'eq', label:'Nodes 2 and 3', tex:'\\begin{aligned}x_1\\le3:&\\ \\ x_2=6-3=3,\\ z=24+15=39\\\\x_1\\ge4:&\\ \\ x_2=(45-36)/5=1.8,\\ z=32+9=41\\end{aligned}'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Nodes 4 and 7', tex:'\\begin{aligned}x_2\\le1:&\\ \\ x_1=(45-5)/9\\approx4.444,\\ z=320/9+5\\approx40.556\\\\x_1\\ge5:&\\ \\ x_1=45/9=5,\\ x_2=0,\\ z=40\\end{aligned}'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Node $5$ adds $x_2\\ge2$ to $x_1\\ge4$.<div class="nsep"></div>Is its region empty?',
        ask:{key:'m5-ex-dakin-c', choices:['Yes','No'], answer:0,
          why:'$x_1\\ge4$, $x_2\\ge2$ gives $9(4)+5(2)=46>45$.'}}]}
  ]}
]},

{ id:'m5-ex-dakin-d', module:'M5', nav:'Worked example · Dakin’s method (4/4)', title:'Worked example: Dakin’s method (4/4)',
  objective:'Run the same example depth-first and best-first and compare the order.',
  keywords:'worked example dakin depth-first best-first order node selection comparison check enumeration',
  src:'CH5 s.10–11, s.43', slide:true, steps:1, checks:[DAKCHK('dfs', DFS), DAKCHK('best', BFS)], blocks:[
  {t:'eyebrow', text:'Module 5 · Worked example'},
  {t:'title', text:'Worked example: Dakin’s method (4/4)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figDak(DFS, 6, {ring:false}),
      caption:'Depth-first keeps the node numbers but solves node $5$ last. It finds $40$ at node $7$ while node $5$ is still open.'},
    {t:'body', html:twin(dakTable(DFS, 6))}
  ], right:[
    {t:'note', kind:'ok', head:'Check', html:'Depth-first solves the nodes in the order $1,2,3,4,6,7,5$. Best-first keeps the order $1$ to $7$. All three solve $7$ nodes and end at $(5,0)$, $z^{*}=40$. Of the $25$ integer plans, none earns more.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Given', html:'Depth-first has incumbent $40$. Node $5$ is still open, and its parent has $z=41$.<div class="nsep"></div>Can node $5$ be pruned without solving it?',
        ask:{key:'m5-ex-dakin-d', choices:['Yes','No'], answer:1,
          why:'Its parent bound $41$ is above $40$. Only its own relaxation, which is empty, rules it out.'}}]}
  ]}
]},

/* ---------------------------------------------------------------- 5.5 ---- */
{ id:'m5-eitheror', module:'M5', nav:'Either-or constraints', title:'Either-or constraints',
  objective:'Let a binary variable choose which of two constraints holds.',
  keywords:'either or constraint binary y big M switch off constraint mode union region',
  src:'CH5 s.35', slide:true, steps:3, checks:[{label:'M for row 1', kind:'bigm', a:[1,1], b:4, box:[6,4], M:6},
    {label:'M for row 2', kind:'bigm', a:[1,1.5], b:6, box:[6,4], M:6}], blocks:[
  {t:'eyebrow', text:'Module 5 · MIP modeling'},
  {t:'title', text:'Either-or constraints'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figEO,
      caption:'A radio runs in mode $1$ or mode $2$. The allowed plans are the union of the two shaded regions. Here region $1$ lies inside region $2$.'}
  ], right:[
    {t:'note', kind:'def', head:'Switching a constraint off', html:'Adding a large enough $M$ to the right-hand side makes a $\\le$ row hold for every plan considered. A binary $y$ decides which row is switched off.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Model', tex:'\\begin{aligned}x_1+x_2&\\le 4+My\\\\x_1+1.5x_2&\\le 6+M(1-y)\\end{aligned}',
        note:'$y=0$ keeps row $1$ in force, $y=1$ keeps row $2$. Here $M$ is at least the largest amount by which a left side can exceed its right side.'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Size of M', tex:'\\begin{aligned}6+4-4&=6\\\\6+1.5(4)-6&=6\\end{aligned}',
        note:'A solver needs a number. Region $1$ lies inside region $2$, so every plan has $x_1\\le6$ and $x_2\\le4$. The largest left side over that box minus $b$ gives $M=6$ for both rows.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'def', head:'Given', html:'In the model above, $y=1$.<div class="nsep"></div>Which constraint must the plan meet?',
        ask:{key:'m5-eitheror', choices:['$x_1+x_2\\le4$','$x_1+1.5x_2\\le6$','Both'], answer:1,
          why:'$y=1$ adds $M$ to the first row, which then holds for every plan.'}}]}
  ]}
]},

{ id:'m5-kofn', module:'M5', nav:'k out of N constraints', title:'$k$ out of $N$ constraints',
  objective:'Require that k of N constraints hold, using N binary variables.',
  keywords:'k out of N constraints binary switch sum of y robustness redundancy',
  src:'CH5 s.36', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 5 · MIP modeling'},
  {t:'title', text:'$k$ out of $N$ constraints'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>P.blocks({w:560, h:360, items:[
      {t:'box', x:40, y:30, w:260, h:60, label:'f_1(\\mathbf x)\\le b_1+M_1y_1', tex:true},
      {t:'box', x:40, y:150, w:260, h:60, label:'f_2(\\mathbf x)\\le b_2+M_2y_2', tex:true},
      {t:'box', x:40, y:270, w:260, h:60, label:'f_3(\\mathbf x)\\le b_3+M_3y_3', tex:true},
      {t:'arrow', x1:302, y1:60, x2:380, y2:170}, {t:'arrow', x1:302, y1:180, x2:380, y2:180}, {t:'arrow', x1:302, y1:300, x2:380, y2:190},
      {t:'box', x:384, y:150, w:150, h:60, label:'\\textstyle\\sum y_i=1', tex:true},
      {t:'text', x:459, y:250, label:'\\text{one row off}', tex:true, fs:16}]}),
      caption:'Three rows, each with its own switch. Fixing the sum of the switches at $1$ keeps at least two rows in force.'}
  ], right:[
    {t:'note', kind:'def', head:'$k$ out of $N$', html:'Give each of the $N$ rows a binary $y_i$ and an $M_i$. A row with $y_i=0$ must hold. A row with $y_i=1$ is switched off.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Model', tex:'\\begin{aligned}f_i(\\mathbf x)&\\le b_i+M_iy_i,\\quad i=1,\\dots,N\\\\\\textstyle\\sum_{i=1}^{N}y_i&=N-k\\end{aligned}',
        note:'Exactly $N-k$ rows are switched off, so at least $k$ hold. A switched-off row may still happen to hold.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'At least $3$ of $5$ link-budget rows must hold.<div class="nsep"></div>What is $\\sum_i y_i$?',
        ask:{key:'m5-kofn', choices:['$2$','$3$','$5$'], answer:0,
          why:'$N-k=5-3=2$ rows may be switched off.'}}]}
  ]}
]},

{ id:'m5-discrete', module:'M5', nav:'N discrete values', title:'A variable with $N$ allowed values',
  objective:'Restrict a quantity to a list of values with binary variables.',
  keywords:'discrete values power levels binary expansion sum y equals one capacity steps',
  src:'CH5 s.37', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 5 · MIP modeling'},
  {t:'title', text:'A variable with $N$ allowed values'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>{
      const a = P.Axes(SZ({xr:[0,2.5], yr:[0,1.4], xstep:0.5, ystep:1, xlabel:'p\\ (\\text{W})', ylabel:'\\text{allowed}',
        xtickfmt:v=>num(v), ytickfmt:v=>v ? '1' : '0'}));
      [[0.5,'y_1'],[1,'y_2'],[2,'y_3']].forEach(([p, y]) => { a.edge([p,0],[p,1],{color:P.COL.iterate, width:3, opacity:1});
        a.vertex(p, 1, {kind:'current', label:`${y}=1`, dx:0, dy:-18, anchor:'middle'}); });
      return a.svg(); },
      caption:'Transmit power may be $0.5$, $1$ or $2$ W and nothing in between. Each value has its own binary.'}
  ], right:[
    {t:'note', kind:'def', head:'Discrete values', html:'A quantity that may take only the values $v_1,\\dots,v_N$ is written as a sum of those values, each times a binary. Exactly one binary is $1$.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Model', tex:'\\begin{aligned}p&=0.5y_1+1y_2+2y_3\\\\y_1+y_2+y_3&=1,\\quad y_i\\in\\{0,1\\}\\end{aligned}',
        note:'In general $f(\\mathbf x)=\\sum_i v_iy_i$ with $\\sum_i y_i=1$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The solver returns $\\mathbf y=(0,0,1)$.<div class="nsep"></div>What is the power?',
        ask:{key:'m5-discrete', choices:['$0.5$ W','$1$ W','$2$ W'], answer:2,
          why:'$p=0.5(0)+1(0)+2(1)=2$.'}}]}
  ]}
]},

{ id:'m5-fixed', module:'M5', nav:'Fixed charge', title:'Fixed charge',
  objective:'Model a set-up cost that is paid only when a quantity is positive.',
  keywords:'fixed charge set-up cost binary activation x <= M y link activation cost jump',
  src:'CH5 s.38', slide:true, steps:3, blocks:[
  {t:'eyebrow', text:'Module 5 · MIP modeling'},
  {t:'title', text:'Fixed charge'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>{
      const a = P.Axes(SZ({xr:[0,10.5], yr:[0,55], xstep:2, ystep:10, xlabel:'x', ylabel:'\\text{cost}'}));
      a.curve(x => x < 0.02 ? NaN : 20 + 3*x, {color:P.COL.objective});
      a.vertex(0, 0, {label:'0', dx:12, dy:-8});
      a.vertex(0, 20, {kind:'hollow', label:'20', dx:12, dy:6});
      a.note(6, 38, '20+3x', {tex:true, color:P.COL.objective, dx:-12, dy:-10, anchor:'end'});
      return a.svg(); },
      caption:'The cost is $0$ at $x=0$ and jumps to $20$ as soon as $x>0$. A linear term alone cannot draw the jump.'}
  ], right:[
    {t:'note', kind:'def', head:'Fixed charge', html:'A cost $K$ paid once a link carries any traffic, plus $c$ per unit. A binary $y$ says whether the link is used.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Model', tex:'\\begin{aligned}\\min\\ &20y+3x\\\\x&\\le 10y,\\quad y\\in\\{0,1\\}\\end{aligned}',
        note:'$x>0$ forces $y=1$. Here $M=10$ is the capacity of the link, the largest $x$ can be.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'warn', head:'No upper link', html:'Nothing forces $y=0$ when $x=0$. The minimization does it: $y=1$ would only add $20$.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'def', head:'Given', html:'The link carries $x=4$ units.<div class="nsep"></div>What does it cost?',
        ask:{key:'m5-fixed', choices:['$12$','$24$','$32$'], answer:2,
          why:'$y=1$, so $20+3(4)=32$.'}}]}
  ]}
]},

{ id:'m5-and', module:'M5', nav:'Logical AND', title:'Logical AND',
  objective:'Write d = d1 AND d2 for binary variables as linear constraints.',
  keywords:'logical and binary product minimum linear constraints truth table',
  src:'CH5 s.39', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 5 · MIP modeling'},
  {t:'title', text:'Logical AND'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>P.blocks({w:560, h:300, items:[
      {t:'text', x:60, y:95, label:'d_1', tex:true, fs:20}, {t:'text', x:60, y:205, label:'d_2', tex:true, fs:20},
      {t:'arrow', x1:90, y1:90, x2:210, y2:120}, {t:'arrow', x1:90, y1:200, x2:210, y2:170},
      {t:'box', x:214, y:100, w:150, h:90, label:'\\text{AND}', tex:true},
      {t:'arrow', x1:366, y1:145, x2:470, y2:145}, {t:'text', x:500, y:150, label:'d', tex:true, fs:20},
      {t:'text', x:289, y:260, label:'d=\\min(d_1,d_2)=d_1d_2', tex:true, fs:17}]}),
      caption:'Both inputs must be $1$ for the output to be $1$. For binaries the minimum equals the product.'}
  ], right:[
    {t:'eq', label:'Model', tex:'\\begin{aligned}d&\\le d_1,\\qquad d\\le d_2\\\\d&\\ge d_1+d_2-1\\end{aligned}',
      note:'With $n$ inputs: $d\\le d_i$ for each $i$, and $d\\ge\\sum_i d_i-(n-1)$.'},
    {t:'body', html:table(['$d_1$','$d_2$','Bounds on $d$','$d$'], [['$0$','$0$','$-1\\le d\\le0$','$0$'],['$0$','$1$','$0\\le d\\le0$','$0$'],
      ['$1$','$0$','$0\\le d\\le0$','$0$'],['$1$','$1$','$1\\le d\\le1$','$1$']], 'Truth table of AND')},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'err', head:'Common error', html:'Writing the product $d=d_1d_2$ in the model. It is not linear. The three constraints replace it.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Three inputs, all equal to $1$.<div class="nsep"></div>What lower bound does the last constraint give?',
        ask:{key:'m5-and', choices:['$d\\ge1$','$d\\ge2$','$d\\ge3$'], answer:0,
          why:'$d\\ge3-(3-1)=1$.'}}]}
  ]}
]},

{ id:'m5-or', module:'M5', nav:'Logical OR', title:'Logical OR',
  objective:'Write d = d1 OR d2 for binary variables as linear constraints.',
  keywords:'logical or binary maximum linear constraints truth table inclusive',
  src:'CH5 s.40', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 5 · MIP modeling'},
  {t:'title', text:'Logical OR'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>P.blocks({w:560, h:300, items:[
      {t:'text', x:60, y:95, label:'d_1', tex:true, fs:20}, {t:'text', x:60, y:205, label:'d_2', tex:true, fs:20},
      {t:'arrow', x1:90, y1:90, x2:210, y2:120}, {t:'arrow', x1:90, y1:200, x2:210, y2:170},
      {t:'box', x:214, y:100, w:150, h:90, label:'\\text{OR}', tex:true},
      {t:'arrow', x1:366, y1:145, x2:470, y2:145}, {t:'text', x:500, y:150, label:'d', tex:true, fs:20},
      {t:'text', x:289, y:260, label:'d=\\max(d_1,d_2)', tex:true, fs:17}]}),
      caption:'One input equal to $1$ is enough for the output to be $1$.'}
  ], right:[
    {t:'eq', label:'Model', tex:'\\begin{aligned}d&\\ge d_1,\\qquad d\\ge d_2\\\\d&\\le d_1+d_2,\\qquad d\\le1\\end{aligned}',
      note:'With $n$ inputs: $d\\ge d_i$ for each $i$, and $d\\le\\sum_i d_i$.'},
    {t:'body', html:table(['$d_1$','$d_2$','Bounds on $d$','$d$'], [['$0$','$0$','$0\\le d\\le0$','$0$'],['$0$','$1$','$1\\le d\\le1$','$1$'],
      ['$1$','$0$','$1\\le d\\le1$','$1$'],['$1$','$1$','$1\\le d\\le1$','$1$']], 'Truth table of OR')},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Inclusive', html:'This is the inclusive OR: both inputs may be $1$. An exclusive choice needs $d_1+d_2\\le1$ as well.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A relay is on ($d=1$) if link $1$ or link $2$ uses it. Both links are off.<div class="nsep"></div>What is $d$?',
        ask:{key:'m5-or', choices:['$0$','$1$','Either'], answer:0,
          why:'$d\\le d_1+d_2=0$.'}}]}
  ]}
]},

{ id:'m5-ex-fixed', module:'M5', nav:'Worked example · two links (1/2)', title:'Worked example: two links with set-up costs (1/2)',
  objective:'Write a fixed-charge model of two links from a description.',
  keywords:'worked example fixed charge two links set-up cost demand capacity formulation',
  src:'CH5 s.38', slide:true, steps:2, checks:[{label:'fixed charge model', model:FC, ans:{x:[9,0,1,0], z:47}, text:{model:false, z:false, x:false}}], blocks:[
  {t:'eyebrow', text:'Module 5 · Worked example'},
  {t:'title', text:'Worked example: two links with set-up costs (1/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>P.graph({w:560, h:360, r:30, nodes:{s:[90,180], t:[470,180]},
      names:{s:'s', t:'t'}, edges:[{u:'s', v:'t', dir:true, bend:-90, label:'20+3x_1', off:18},
        {u:'s', v:'t', dir:true, bend:90, label:'32+2x_2', off:18}],
      tags:[{node:'t', label:'9\\ \\text{units}', dx:0, dy:62}], aria:'Two links from s to t with their set-up and unit costs'}),
      caption:'Each link carries at most $10$ units. Its label is the set-up cost plus the cost of its units.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'Send $9$ units from $s$ to $t$. Link $1$ costs $20$ to set up and $3$ a unit. Link $2$ costs $32$ and $2$ a unit. Each carries at most $10$.',
      ask:{key:'m5-ex-fixed', q:'Which link has the lower cost per unit?', choices:['Link $1$','Link $2$'], answer:1,
        why:'$2<3$; its set-up cost is higher.'}},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Method', html:'<ol class="steps"><li>A flow $x_i\\ge0$ and a binary $y_i$ for each link.</li><li>Cost: set-up times $y_i$ plus unit cost times $x_i$.</li><li>Demand row, and $x_i\\le10y_i$ with $M=10$, the capacity.</li></ol>'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Solution · the model', tex:'\\begin{aligned}\\min\\ z&=20y_1+32y_2+3x_1+2x_2\\\\x_1+x_2&\\ge 9\\\\x_1\\le10y_1,\\ \\ x_2&\\le10y_2\\\\x_i\\ge0,\\ \\ y_i&\\in\\{0,1\\}\\end{aligned}'}]}
  ]}
]},

{ id:'m5-ex-fixed-b', module:'M5', nav:'Worked example · two links (2/2)', title:'Worked example: two links with set-up costs (2/2)',
  objective:'Solve the fixed-charge model by its binary choices and compare with the relaxation.',
  keywords:'worked example fixed charge solve enumerate y 47 relaxation 45 fractional y 0.9',
  src:'CH5 s.38', slide:true, steps:3, checks:[FCCHK, FCLP], blocks:[
  {t:'eyebrow', text:'Module 5 · Worked example'},
  {t:'title', text:'Worked example: two links with set-up costs (2/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>P.tree({w:560, h:360, bw:110, bh:56, nodes:[
      {id:0, parent:null, lines:['\\text{choose }\\mathbf y']},
      {id:1, parent:0, lines:['(1,0)', 'z=47'], star:true},
      {id:2, parent:0, lines:['(0,1)', 'z=50'], pruned:true, reason:'50>47'},
      {id:3, parent:0, lines:['(1,1)', 'z=70'], pruned:true, reason:'70>47'},
      {id:4, parent:0, lines:['(0,0)', '\\text{empty}'], pruned:true, reason:'\\text{infeasible}'}],
      aria:'The four choices of the two binaries and their costs'}),
      caption:'With $\\mathbf y$ fixed the rest is a small LP. Only link $1$ open is cheapest.'}
  ], right:[
    {t:'eq', label:'Step · each choice of y', tex:'\\begin{aligned}(1,0):&\\ \\ 20+3(9)=47\\\\(0,1):&\\ \\ 32+2(9)=50\\\\(1,1):&\\ \\ 52+2(9)=70\\end{aligned}'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'ok', head:'Solution', html:'Open link $1$ only: $x_1=9$, $x_2=0$, $\\mathbf y=(1,0)$, $z^{*}=47$. The cheaper unit cost of link $2$ does not pay back its set-up cost.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Check', html:'The LP relaxation gives $z=45$ with $y_1=0.9$: it pays only $90\\%$ of the set-up cost. $45\\le47$, as a relaxation bound must.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'def', head:'Given', html:'The demand rises from $9$ to $11$.<div class="nsep"></div>How many links must be open?',
        ask:{key:'m5-ex-fixed-b', choices:['$1$','$2$'], answer:1,
          why:'Each link carries at most $10<11$.'}}]}
  ]}
]},

/* ---------------------------------------------------------------- 5.6 ---- */
{ id:'m5-quick', module:'M5', nav:'Quick check', title:'Quick check',
  objective:'Check the module ideas with six short predictions.',
  keywords:'quick check predict relaxation bound dakin branch balas bound best-first either-or fixed charge',
  budget:'a set of six prediction cards. The questions carry no figure',
  slide:true, steps:0, blocks:[
  {t:'eyebrow', text:'Module 5 · Quick check'},
  {t:'title', text:'Quick check'},
  {t:'grid', cols:3, gap:'22px 20px', style:'flex:1;grid-auto-rows:1fr;padding-bottom:8px', items:[
    [{t:'note', kind:'def', head:'Relaxation', html:'The relaxation of a minimization gives $z=12.4$. The integer optimum is',
      ask:{key:'m5-qc0', choices:['at most $12.4$','at least $12.4$'], answer:1,
        why:'Every integer plan is feasible for the relaxation, so it costs at least $12.4$.'}}],
    [{t:'note', kind:'def', head:'Dakin', html:'A node gives $x_3=2.7$. Its two children add',
      ask:{key:'m5-qc1', choices:['$x_3\\le2$ and $x_3\\ge3$','$x_3\\le2.7$ and $x_3\\ge2.7$'], answer:0,
        why:'$\\lfloor2.7\\rfloor=2$ and $\\lceil2.7\\rceil=3$.'}}],
    [{t:'note', kind:'def', head:'Balas', html:'Costs $2,4,7$. The bound of the node $(1,0)$ is',
      ask:{key:'m5-qc2', choices:['$2$','$6$','$9$'], answer:2,
        why:'$x_2=0$ proposes $x_3=1$: $2+7=9$.'}}],
    [{t:'note', kind:'def', head:'Best-first', html:'A minimization has bud nodes with bounds $14$, $11$ and $17$. Best-first expands',
      ask:{key:'m5-qc3', choices:['$11$','$14$','$17$'], answer:0,
        why:'In a minimization the best bound is the smallest.'}}],
    [{t:'note', kind:'def', head:'Either-or', html:'$f_1\\le b_1+My$ and $f_2\\le b_2+M(1-y)$ with $y=0$. In force is',
      ask:{key:'m5-qc4', choices:['row $1$','row $2$'], answer:0,
        why:'$y=0$ leaves row $1$ unchanged and adds $M$ to row $2$.'}}],
    [{t:'note', kind:'def', head:'Fixed charge', html:'$x\\le10y$ with $y\\in\\{0,1\\}$ and $x=3$. Then',
      ask:{key:'m5-qc5', choices:['$y=0$','$y=1$'], answer:1,
        why:'$3\\le10y$ fails for $y=0$.'}}]
  ]}
]},

{ id:'m5-synth', module:'M5', nav:'Summary', title:'Module 5 summary',
  objective:'Collect the results this module carries forward.',
  keywords:'summary integer programming branch and bound balas dakin modeling recall',
  dark:true, steps:0, blocks:[
  {t:'eyebrow', text:'Module 5 · Summary'},
  {t:'title', text:'Module 5 summary'},
  {t:'raw', html:()=>RECALL.deck('m5', [
    {q:'Why not round the LP optimum?', a:'A rounded point can break a constraint, and the best integer plan can lie far from the LP optimum.'},
    {q:'What does the LP relaxation give?', a:'A bound: for a maximization its optimum is at least the integer optimum, for a minimization at most.'},
    {q:'What are the parts of branch and bound?', a:'Branching splits a node into children, bounding gives each an optimistic value, and pruning drops nodes that cannot hold a better plan.'},
    {q:'When is a node pruned?', a:'When it is infeasible, when its bound is not better than the incumbent, or when it is fathomed by a feasible bounding solution.'},
    {q:'How do the node-selection policies differ?', a:'Depth-first takes the newest node, breadth-first the oldest, best-first the one with the best bound.'},
    {q:'What form does Balas need?', a:'<b>Balas form.</b> Minimize, $\\ge$ rows, binary variables, costs $c_j\\ge0$ in non-decreasing order.'},
    {q:'How does Balas bound a node?', a:'A $1$-child costs its ones. A $0$-child adds $c_{N+1}$, the next cheapest variable. The node is fathomed when that proposal is feasible.'},
    {q:'How does Dakin branch?', a:'On a fractional integer variable $x_j=v$: one child adds $x_j\\le\\lfloor v\\rfloor$, the other $x_j\\ge\\lceil v\\rceil$.'},
    {q:'How is an either-or choice modeled?', a:'With a binary $y$: $f_1\\le b_1+My$ and $f_2\\le b_2+M(1-y)$, $M$ taken from the bounds of the variables.'},
    {q:'How is a set-up cost modeled?', a:'<b>Fixed charge.</b> Cost $Ky+cx$ with $x\\le My$: any positive $x$ forces $y=1$.'}
  ], {cols:2})}
]},

/* ---------------------------------------------------------------- labs ---- */
{ id:'m5-lab-balas', module:'M5', nav:'Laboratory {lab} · Balas enumeration', title:'Laboratory {lab} · Balas enumeration',
  objective:'Step through the Balas algorithm one node at a time.',
  keywords:'laboratory balas additive algorithm binary step node bound proposal impossible incumbent tree',
  slide:true, steps:0, blocks:[
  {t:'eyebrow', text:'Module 5 · Balas implicit enumeration'},
  {t:'title', text:'Laboratory {lab} · Balas enumeration'},
  {t:'lab', id:'B5'}
]},
{ id:'m5-lab-dakin', module:'M5', nav:'Laboratory {lab} · Branch-and-bound explorer', title:'Laboratory {lab} · Branch-and-bound explorer',
  objective:'Grow a Dakin tree node by node under a chosen node-selection policy.',
  keywords:'laboratory dakin branch and bound explorer depth-first breadth-first best-first incumbent bound tree region',
  slide:true, steps:0, blocks:[
  {t:'eyebrow', text:'Module 5 · Dakin’s method'},
  {t:'title', text:'Laboratory {lab} · Branch-and-bound explorer'},
  {t:'lab', id:'D5'}
]},

/* ---------------------------------------------------------------- code ---- */
{ id:'m5-code-round', module:'M5', nav:'Code · Rounding and integer programs', title:'Integer programs in code',
  objective:'Solve the relaxation and the integer program in PuLP and compare them.',
  keywords:'code python pulp integer variable cat Integer relaxation rounding',
  slide:true, steps:0, budget:'a code page: the program prints its own result', blocks:[
  {t:'eyebrow', text:'Module 5 · Integer programs in code'},
  {t:'title', text:'Integer programs in code'},
  {t:'raw', html:()=>CODEBANK.page('m5-code-round')}
]},
{ id:'m5-code-bb', module:'M5', nav:'Code · Branch and bound', title:'Branch and bound in code',
  objective:'Solve the channel assignment and check the bound of the root.',
  keywords:'code python pulp assignment binary channels radios bound',
  slide:true, steps:0, budget:'a code page: the program prints its own result', blocks:[
  {t:'eyebrow', text:'Module 5 · Branch and bound in code'},
  {t:'title', text:'Branch and bound in code'},
  {t:'raw', html:()=>CODEBANK.page('m5-code-bb')}
]},
{ id:'m5-code-balas', module:'M5', nav:'Code · Binary programs', title:'Binary programs in code',
  objective:'Solve the Balas example in PuLP and by enumeration.',
  keywords:'code python pulp binary program balas enumeration',
  slide:true, steps:0, budget:'a code page: the program prints its own result', blocks:[
  {t:'eyebrow', text:'Module 5 · Binary programs in code'},
  {t:'title', text:'Binary programs in code'},
  {t:'raw', html:()=>CODEBANK.page('m5-code-balas')}
]},
{ id:'m5-code-dakin', module:'M5', nav:'Code · Dakin’s method', title:'Dakin’s method in code',
  objective:'Solve the relaxation of one Dakin node at a time in PuLP.',
  keywords:'code python pulp dakin node bounds relaxation branch',
  slide:true, steps:0, budget:'a code page: the program prints its own result', blocks:[
  {t:'eyebrow', text:'Module 5 · Dakin’s method in code'},
  {t:'title', text:'Dakin’s method in code'},
  {t:'raw', html:()=>CODEBANK.page('m5-code-dakin')}
]},
{ id:'m5-code-model', module:'M5', nav:'Code · MIP modeling', title:'MIP modeling in code',
  objective:'Write fixed-charge, either-or, k-out-of-N and discrete-value constraints in PuLP.',
  keywords:'code python pulp fixed charge either or big M binary logical and k out of N discrete values power levels',
  slide:true, steps:0, budget:'a code page: the program prints its own result', blocks:[
  {t:'eyebrow', text:'Module 5 · MIP modeling in code'},
  {t:'title', text:'MIP modeling in code'},
  {t:'raw', html:()=>CODEBANK.page('m5-code-model')}
]}

];
window.SCENES_M5 = SC;
})();
