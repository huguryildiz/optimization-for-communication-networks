/* ==========================================================================
   Module 6 — Graphs and Network Algorithms.

   Two running examples carry the module. The running graph R8 (8 nodes,
   14 edges, weights are link delays in ms) is used for Dijkstra's algorithm
   and for the minimum spanning tree, so the shortest-path tree and the
   spanning tree can be compared on one drawing. The running network F7
   (7 nodes, 15 arcs, capacities in Gb/s) is used for Ford–Fulkerson and for
   the minimum cut. The worked examples use R7, T8 and F9, and the backward
   step is shown on the unit network U4. Every graph, its layout and the
   algorithms live in NET6 (build/src/76_labs_m6.js); the laboratories and
   practice questions keep their own smaller graphs there.

   Every teaching scene is a slide (DESIGN.md): one figure on the left, two to
   four cards on the right, a prediction card headed Given on each slide.
   Sections 6.1 to 6.5 each close on a code page; 6.2, 6.3 and 6.4 also hold
   a laboratory. Every number on these slides has a PASS line in
   verify/verify_m6.py, which re-runs each algorithm independently.

   Colour follows the optimization roles: a shortest route and a flow in the
   flow role, the current node ringed in the iterate role, a capacity or a
   residual capacity in the constraint role, a cut dashed in the cut role.
   A permanent label is boxed, a saturated arc thick with f/u equal. An edge
   has no arrowhead; an arc has one.
   ========================================================================== */
(function(){
const P = PLOT, NET = window.NET6, D = NET.DATA;
const key = (u, v) => u + v;

/* ---- drawing a graph of the module ----------------------------------------
   G: a graph of NET6.DATA. o: {dir (arcs), E (edge list in place of G's),
   lab(u,v,w,i) (label text), nolab, st(u,v,w,i) (style of one edge), more
   (extra edges), tags, ring, dim, cut, names, w, h, aria} */
function draw(G, o = {}){
  const E = o.E || G.edges || G.arcs, col = P.COL;
  const edges = E.map(([u, v, w], i) => { const L = (G.lab || {})[key(u, v)] || [0.5, 16];
    return Object.assign({u, v, dir:!!o.dir, label:o.nolab ? null : o.lab ? o.lab(u, v, w, i) : String(w),
      at:L[0], off:L[1], bend:L[2] || 0, lcolor:col.ink}, o.st ? o.st(u, v, w, i) || {} : {}); });
  return P.graph({w:o.w || G.w, h:o.h || G.h, nodes:G.nodes, names:o.names, edges:edges.concat(o.more || []),
    tags:o.tags, ring:o.ring, dim:o.dim, cut:o.cut, aria:o.aria});
}
const nodesOf = G => Object.keys(G.nodes);

/* ---- Dijkstra: the figure of one step and the table of the run ---------- */
const labTeX = (S, x) => { const d = S.d[x], p = S.pred[x];
  return d === Infinity ? '\\infty' : `${d}${p ? ',\\,' + p : ''}`; };
function dijTags(G, S){
  const col = P.COL;
  return nodesOf(G).map(x => { const t = (G.tag || {})[x] || [0, -40];
    const L = S.d[x] === Infinity ? '\\infty' : S.perm.includes(x) ? `\\boxed{${labTeX(S, x)}}` : `[${labTeX(S, x)}]`;
    return {node:x, label:L, dx:t[0], dy:t[1], color:S.perm.includes(x) ? col.ink : col.muted}; });
}
/* step k of a run; the route to t is drawn in the flow role at the last step */
function figDijk(G, steps, k, o = {}){
  const col = P.COL, S = steps[Math.max(0, Math.min(steps.length - 1, k))], last = k >= steps.length - 1;
  const R = last && o.t ? NET.route(S.pred, o.t) : [];
  const onR = (u, v) => R.some((x, i) => i && ((R[i-1] === u && x === v) || (!o.dir && R[i-1] === v && x === u)));
  const inT = (u, v) => S.perm.includes(u) && S.perm.includes(v) && (S.pred[v] === u || (!o.dir && S.pred[u] === v));
  return draw(G, {dir:o.dir, st:(u, v) => ({color:onR(u, v) ? col.flow : col.ink, width:onR(u, v) ? 5 : inT(u, v) ? 3.6 : 1.8}),
    tags:dijTags(G, S), ring:S.cur && !o.noring ? [S.cur] : [], aria:o.aria || 'Dijkstra labels after step ' + k});
}
/* the table of a run: one row a step, one column a node. A label made
   permanent in that row is boxed; a node already permanent is left blank. */
function dijTable(steps, nodes){
  const cell = (S, x, k) => {
    if(k && steps[k-1].perm.includes(x)) return '';
    if(S.d[x] === Infinity) return '$\\infty$';
    return S.cur === x ? `$\\boxed{${labTeX(S, x)}}$` : `$[${labTeX(S, x)}]$`; };
  return `<div class="tab-scroll"><table class="tableau sm g6-tab"><thead><tr><th>Step</th><th>Permanent</th>${
    nodes.map(x => `<th>$${x}$</th>`).join('')}</tr></thead><tbody>${
    steps.map((S, k) => `<tr><th>$${k}$</th><td>${S.cur ? '$' + S.cur + '$' : '–'}</td>${nodes.map(x => `<td>${cell(S, x, k)}</td>`).join('')}</tr>`).join('')
  }</tbody></table></div>`;
}

/* ---- spanning trees ------------------------------------------------------- */
const same = (e, u, v) => NET.ename(e[0], e[1]) === NET.ename(u, v);
function figTree(G, S, o = {}){
  const col = P.COL;
  const isAdd = (u, v) => S.add && same(S.add, u, v), rej = (u, v) => S.ok === false && isAdd(u, v);
  const inT = (u, v) => S.edges.some(e => same(e, u, v));
  const on = o.prim ? S.tree : nodesOf(G).filter(x => S.edges.some(e => e[0] === x || e[1] === x));
  return draw(G, {st:(u, v) => ({color:isAdd(u, v) && !rej(u, v) ? col.iterate : rej(u, v) ? col.muted : col.ink,
      width:inT(u, v) ? 5 : 1.8, dash:rej(u, v) ? '7 6' : null}),
    dim:o.nodim ? [] : nodesOf(G).filter(x => !on.includes(x)), cut:o.cut, aria:o.aria || 'Spanning-tree edges chosen so far'});
}
const total = E => E.reduce((s, e) => s + e[2], 0);
function primTable(steps){
  return `<div class="tab-scroll"><table class="tableau sm g6-tab"><thead><tr><th>Step</th><th>Tree nodes</th><th>Edges leaving the tree</th><th>Added</th><th>Total</th></tr></thead><tbody>${
    steps.slice(1).map((S, k) => `<tr><th>$${k+1}$</th><td>$${steps[k].tree.join(',')}$</td><td>$${S.cand.map(e => e[0] + e[1] + '\\,' + e[2]).join(',\\ ')}$</td><td>$\\{${S.add[0]},${S.add[1]}\\}$</td><td>$${total(S.edges)}$</td></tr>`).join('')
  }</tbody></table></div>`;
}
/* a table whose rows run on in a second group of columns when there are
   more than eight; head holds the cells of one group */
function pairTable(head, rows){
  const n = rows.length > 8 ? Math.ceil(rows.length / 2) : rows.length, two = n < rows.length;
  const H = head.map(h => `<th>${h}</th>`).join('');
  return `<div class="tab-scroll"><table class="tableau sm g6-tab"><thead><tr>${H}${two ? H : ''}</tr></thead><tbody>${
    rows.slice(0, n).map((r, i) => `<tr>${r}${two ? rows[n + i] || head.map(() => '<td></td>').join('') : ''}</tr>`).join('')
  }</tbody></table></div>`;
}
function kruskalTable(steps){
  const last = steps[steps.length - 1];
  return pairTable(['Order', 'Edge', 'Weight', 'Decision'], last.order.map((e, i) => `<th>$${i+1}$</th><td>$\\{${e[0]},${e[1]}\\}$</td><td>$${e[2]}$</td><td>${
      i >= last.k ? 'not needed' : last.edges.some(x => same(x, e[0], e[1])) ? 'kept' : 'skipped: cycle'}</td>`));
}

/* the nine sites of the city to scale: small dots, each name tagged beside
   its dot. road: the tree on road lengths, else the straight-line tree.
   The dashed link is the one where the other tree differs. */
function figMap(road){
  const G = D.ANK, col = P.COL, names = {};
  nodesOf(G).forEach(x => { names[x] = ''; });
  const L = G.lab || {}, edge = (u, v, w, x) => Object.assign({u, v, label:w == null ? null : w.toFixed(2),
    at:(L[u + v] || [0.5])[0], off:(L[u + v] || [0.5, 16])[1], color:col.ink, lcolor:col.ink, width:4}, x || {});
  const tree = (road ? G.road : G.edges).map(([u, v, w]) => edge(u, v, w));
  /* the straight-line tree shows its next link to Golbasi, the road tree the link it replaced */
  const other = road ? edge('Bilkent', 'Golbasi', null, {color:col.muted, width:1.8, dash:'7 6'})
    : edge(G.alt[0], G.alt[1], G.alt[2], {color:col.muted, lcolor:col.muted, width:1.8, dash:'7 6'});
  const tags = nodesOf(G).map(x => ({node:x, label:`\\text{${x}}`, dx:G.tag[x][0], dy:G.tag[x][1], size:16}));
  return P.graph({w:G.w, h:G.h, r:9, nodes:G.nodes, names, edges:[other].concat(tree), tags,
    aria:road ? 'Nine city sites joined by the tree on road lengths, each link labelled in km'
      : 'Nine city sites joined by the tree of least straight-line length, each link labelled in km'});
}
/* a row of the table comparing the two lengths of each road-tree link */
const roadRows = () => D.ANK.road.map(([u, v, w]) => { const s = D.ANK.edges.concat([D.ANK.alt]).find(e => same(e, u, v));
  return `<tr><td>${u}–${v}</td><td>$${s[2].toFixed(2)}$</td><td>$${w.toFixed(2)}$</td></tr>`; }).join('');

/* ---- flows ---------------------------------------------------------------- */
/* the source side of a cut, as a dashed outline with its capacity */
function cutOf(G, X, cap, o = {}){
  /* a curve drawn across the cut arcs when its points are given, else a
     dotted outline around X */
  if(o.pts) return {pts:o.pts, label:o.label || `u(X,\\bar X)=${cap}`, at:o.at || [o.pts[0][0] + 10, o.pts[0][1] + 12], anchor:'start'};
  const pts = NET.outline(G.nodes, X, o.pad || 46), top = pts.reduce((a, p) => p[1] < a[1] ? p : a, pts[0]);
  return {closed:true, pts, label:o.label || `u(X,\\bar X)=${cap}`, at:o.at || [top[0] + 12, top[1] - 8], anchor:'start'};
}
/* the flow after step k: f/u on each arc, saturated arcs thick, the path of
   step k in the iterate role (dashed where it runs against an arc) */
function figFlow(G, run, k, o = {}){
  const col = P.COL, S = run.steps[Math.max(0, Math.min(run.steps.length - 1, k))], f = S.f;
  const hop = i => o.path !== false && S.hops.find(h => h.i === i);
  return draw(G, {dir:true, lab:(u, v, c, i) => o.caps ? String(c) : `${f[i]}/${c}`,
    st:(u, v, c, i) => { const h = hop(i), sat = !o.caps && f[i] === c;
      return {color:h ? col.iterate : !o.caps && f[i] > 0 ? col.flow : col.ink, lcolor:h ? col.iterate : !o.caps && f[i] > 0 ? col.flow : col.ink,
        width:sat ? 5 : h ? 3.4 : 1.8, dash:h && !h.fwd ? '8 5' : null}; },
    cut:o.cut, aria:o.aria || 'Flow on each arc after step ' + k});
}
/* the residual graph after step k; o.hi highlights the hops of step o.hi */
function figRes(G, run, k, o = {}){
  const col = P.COL, f = run.steps[k].f, arcs = G.arcs, H = o.hi != null ? run.steps[o.hi].hops : [];
  const edges = [];
  arcs.forEach(([u, v, c], i) => { const L = G.lab[key(u, v)], both = f[i] > 0 && f[i] < c, gap = Math.abs(L[1]) - 2;
    const hf = H.some(h => h.i === i && h.fwd), hb = H.some(h => h.i === i && !h.fwd), sg = Math.sign(L[1] || 1);
    if(c - f[i] > 0) edges.push({u, v, dir:true, label:String(c - f[i]), at:L[0], off:both ? -sg*gap : L[1], bend:both ? -24*sg : 0,
      color:hf ? col.iterate : col.constraint, lcolor:hf ? col.iterate : col.constraint, width:hf ? 3.4 : 1.8});
    if(f[i] > 0) edges.push({u:v, v:u, dir:true, label:String(f[i]), at:1 - L[0], off:both ? -sg*gap : -L[1], bend:both ? -24*sg : 0,
      color:hb ? col.iterate : col.constraint, lcolor:hb ? col.iterate : col.constraint, width:hb ? 3.4 : 1.8, dash:'8 5'}); });
  return P.graph({w:G.w, h:G.h, nodes:G.nodes, edges, cut:o.cut, aria:o.aria || 'Residual graph after step ' + k});
}
const pathTeX = p => p.join('\\to ');
function ffTable(G, run){
  const arcs = G.arcs;
  return `<div class="tab-scroll"><table class="tableau sm g6-tab"><thead><tr><th>Step</th><th>Augmenting path</th><th>Residuals on it</th><th>$\\delta$</th><th>Value</th></tr></thead><tbody>${
    run.steps.slice(1).map((S, k) => { const r = S.hops.map(h => h.fwd ? arcs[h.i][2] - S.f[h.i] + S.delta : S.f[h.i] + S.delta);
      return `<tr><th>$${k+1}$</th><td>$${pathTeX(S.path)}$</td><td>$${r.join(',\\,')}$</td><td>$${S.delta}$</td><td>$${S.value}$</td></tr>`; }).join('')
  }</tbody></table></div>`;
}
function arcTable(G, f){
  return pairTable(['Arc', '$f/u$', 'State'], G.arcs.map(([u, v, c], i) =>
    `<th>$(${u},${v})$</th><td>$${f[i]}/${c}$</td><td>${f[i] === c ? 'saturated' : f[i] ? 'used' : 'empty'}</td>`));
}

/* ---- the runs of this module, computed once -------------------------------- */
const R8 = D.R8, R7 = D.R7, T8 = D.T8, F7 = D.F7, F9 = D.F9, U4 = D.U4, GRID = D.GRID, K5G = D.K5G, K5D = D.K5D, NEG = D.NEG;
const DJ = NET.dijkstra(nodesOf(R8), R8.edges, 'A');
const DJW = NET.dijkstra(nodesOf(R7), R7.edges, 'A');
const DJN = NET.dijkstra(nodesOf(NEG), NEG.arcs, 'A', {directed:true});
/* Prim from E. Two ties in weight occur: the run takes {C,D} before {B,D},
   then {B,D} before {A,C} */
const PR = NET.prim(nodesOf(R8), R8.edges, 'E', {prefer:['CD','BD']});
const KR = NET.kruskal(nodesOf(R8), R8.edges);
const PT = NET.prim(nodesOf(T8), T8.edges, 'A');
const seq = s => s.split('');
/* the augmenting paths of the running network and of the worked example */
const PATHS = ['ADEG', 'ABEG', 'ACFG', 'ADFG', 'ADFEG'].map(seq);
const FF = NET.fordFulkerson(nodesOf(F7), F7.arcs, 'A', 'G', {paths:PATHS});
const PATHS9 = ['ABDGT', 'ABEGT', 'ABEHT', 'ACEHT', 'ACFHT'].map(seq);
const FX = NET.fordFulkerson(nodesOf(F9), F9.arcs, 'A', 'T', {paths:PATHS9});
/* a feasible flow of value 11: the running network after three paths */
const F3 = FF.steps[3].f;
const arcAt = (G, u, v) => G.arcs.findIndex(a => a[0] === u && a[1] === v);

/* the machine-readable side of a scene: verify/verify_m6.py re-runs each
   model with NetworkX and hand-written Python and checks the stated answer */
const SP = (G, s, t, ans, text, dir) => ({label:'shortest route', model:{kind:'sp', nodes:nodesOf(G), arcs:G.edges || G.arcs, s, t, directed:!!dir}, ans, text:text || {}});
const MST = (G, ans, text) => ({label:'spanning tree', model:{kind:'mst', nodes:nodesOf(G), arcs:G.edges}, ans, text:text || {}});
const FLOW = (G, s, t, ans, text, rule) => ({label:'maximum flow', model:{kind:'flow', nodes:nodesOf(G), arcs:G.arcs, s, t, rule}, ans, text:text || {}});
const DJANS = {dist:{A:0, B:3, C:2, D:4, E:7, F:9, G:7, H:12}, path:['A','C','D','G','F','H'], len:12, order:['A','C','B','D','E','G','F','H']};
const WANS = {dist:{A:0, B:3, C:2, D:8, E:10, F:13, G:14}, path:['A','C','B','D','E','F','G'], len:14, order:['A','C','B','D','E','F','G']};
const FFANS = {value:14, reach:['A','B','C','D','F'], cap:14, paths:PATHS.map((p, i) => [p, [4,3,4,2,1][i]])};
const FXANS = {value:9, reach:['A','B','C','D','E','F','G','H'], cap:9, paths:PATHS9.map((p, i) => [p, [3,1,2,2,1][i]])};

/* an edge or arc list as the slides write it: (A,B) 3, ... */
const list = (E, dir) => E.map(([u, v, w]) => dir ? `$(${u},${v})\\,${w}$` : `$\\{${u},${v}\\}\\,${w}$`).join(', ');

/* ---- figures of section 6.1 ------------------------------------------------ */
/* the graph and the digraph of the section side by side, each squeezed
   into half the frame */
function figKinds(){
  const nodes = {}, names = {};
  [[K5G, '1', 25], [K5D, '2', 340]].forEach(([G, k, x0]) => Object.entries(G.nodes).forEach(([id, p]) => {
    nodes[id+k] = [x0 + p[0]*0.46, 70 + p[1]*0.75]; names[id+k] = id; }));
  const edges = K5G.edges.map(([u, v]) => ({u:u+'1', v:v+'1'})).concat(K5D.arcs.map(([u, v]) => ({u:u+'2', v:v+'2', dir:true})));
  return P.graph({w:640, h:440, nodes, names, edges,
    tags:[{node:'B1', label:'\\text{graph: edges}', dx:0, dy:-70}, {node:'B2', label:'\\text{digraph: arcs}', dx:0, dy:-92}],
    aria:'A graph with seven edges and a digraph with seven arcs on five nodes'});
}
/* the links a sequence of nodes uses; o.twice marks a link used twice */
function figWalk(G, q, o = {}){
  const col = P.COL;
  const uses = (u, v) => q.filter((x, i) => i && ((q[i-1] === u && x === v) || (q[i-1] === v && x === u))).length;
  const back = (u, v) => o.dir && q.some((x, i) => i && q[i-1] === v && x === u);
  return draw(G, {dir:o.dir, nolab:true, st:(u, v) => { const n = uses(u, v);
      return !n ? {} : n > 1 || back(u, v) ? {color:col.iterate, width:5, dash:'8 5'} : {color:col.flow, width:5}; },
    ring:[q[0]], aria:'The sequence ' + q.join(', ') + (o.dir ? ' on the digraph' : ' on the graph')});
}
/* a path and a chain on the digraph; a cycle and a sequence that is not one
   on the graph */
const SEQS = [['A','B','D','E'], ['A','B','C','E']];
const CYCS = [['A','B','C','E','D','A'], ['A','B','C','D','E','C','B','A']];
const figSeq = k => figWalk(K5D, SEQS[k], {dir:true});
const figCyc = k => figWalk(K5G, CYCS[k]);
/* two trees, then two spanning trees of the grid */
const ST = [['AB','BC','BE','DE','EF'], ['AB','BC','AD','CF','EF']];
function figTrees(k){
  if(!k){
    const nodes = {s0:[160,220], s1:[75,120], s2:[245,120], s3:[75,320], s4:[245,320],
                   t0:[400,90], t1:[560,90], t2:[400,220], t3:[560,220], t4:[400,350], t5:[560,350]}, names = {};
    Object.keys(nodes).forEach(id => { names[id] = '\\,'; });
    const pairs = [['s0','s1'],['s0','s2'],['s0','s3'],['s0','s4'],['t0','t1'],['t1','t3'],['t2','t3'],['t2','t4'],['t3','t5']];
    return P.graph({w:640, h:440, nodes, names, r:18, edges:pairs.map(([u, v]) => ({u, v})), aria:'Two trees: a star on five nodes and a tree on six nodes'});
  }
  const T = ST[k-1];
  return draw(GRID, {nolab:true, st:(u, v) => T.includes(NET.ename(u, v)) ? {width:5} : {color:P.COL.muted, dash:'6 6'},
    aria:'A spanning tree of the grid of six sites'});
}

/* ---- the unit network of the backward step -------------------------------
   Every link of U4 carries one unit in either direction. g is the net flow
   on each link in its listed direction; the residual from u to v is c-g and
   from v to u is c+g. */
const UPATHS = [['A','C','D','B'], ['A','D','C','B']];
function u4Flow(k){
  const g = U4.edges.map(() => 0);
  UPATHS.slice(0, k).forEach(p => p.slice(1).forEach((y, i) => { const x = p[i];
    U4.edges.forEach(([u, v], j) => { if(u === x && v === y) g[j] += 1; if(u === y && v === x) g[j] -= 1; }); }));
  return g;
}
/* frames 0 to 2: the residual at each end of a link, the path of the frame
   in the iterate role; frame 3: the final flow */
function figU4(k){
  const col = P.COL, g = u4Flow(Math.min(k, 2)), edges = [];
  if(k < 3){
    const p = k ? UPATHS[k-1] : [];
    const on = (u, v) => p.some((x, i) => i && ((p[i-1] === u && x === v) || (p[i-1] === v && x === u)));
    U4.edges.forEach(([u, v, c], j) => {
      edges.push({u, v, color:on(u, v) ? col.iterate : col.ink, width:on(u, v) ? 3.4 : 1.8});
      edges.push({u, v, label:String(c - g[j]), at:0.2, off:-14, color:'none', lcolor:col.constraint});
      edges.push({u, v, label:String(c + g[j]), at:0.8, off:-14, color:'none', lcolor:col.constraint}); });
  } else U4.edges.forEach(([u, v], j) => { const f = g[j];
    edges.push(f ? {u:f > 0 ? u : v, v:f > 0 ? v : u, dir:true, label:String(Math.abs(f)), off:-16, color:col.flow, lcolor:col.flow, width:3.4}
                 : {u, v, label:'0', off:16, color:col.muted, dash:'7 6'}); });
  return P.graph({w:U4.w, h:U4.h, nodes:U4.nodes, edges,
    aria:k < 3 ? 'Residual capacities at both ends of each link after ' + k + ' paths' : 'The final flow of value 2. The middle link carries nothing'});
}

/* ---- figures of section 6.4 ------------------------------------------------ */
/* one arc with its flow, and the two residual arcs it gives */
function figResPair(){
  const col = P.COL;
  return P.graph({w:640, h:400, nodes:{i1:[60,220], j1:[260,220], i2:[380,220], j2:[580,220]}, names:{i1:'i', j1:'j', i2:'i', j2:'j'},
    edges:[{u:'i1', v:'j1', dir:true, label:'3/5', off:-18, color:col.flow, lcolor:col.flow},
           {u:'i2', v:'j2', dir:true, label:'r_{ij}=2', off:-30, bend:-30, color:col.constraint},
           {u:'j2', v:'i2', dir:true, label:'r_{ji}=3', off:-30, bend:-30, color:col.constraint, dash:'8 5'}],
    tags:[{node:'i1', label:'\\text{flow } f/u', dx:100, dy:-110}, {node:'i2', label:'\\text{residual}', dx:100, dy:-110}],
    aria:'An arc carrying 3 of 5, and its residual arcs 2 forward and 3 backward'});
}

/* ---- the recall deck's sketches (dark-theme tokens, summary is navy) ---- */
const GL = {
  path:'<svg viewBox="0 0 92 44"><path d="M10,34L36,10L62,34L84,12" stroke="#4FBECE" stroke-width="3" fill="none"/><g fill="#1A2634" stroke="#E6E2D9" stroke-width="1.4"><circle cx="10" cy="34" r="5"/><circle cx="36" cy="10" r="5"/><circle cx="62" cy="34" r="5"/><circle cx="84" cy="12" r="5"/></g></svg>',
  tree:'<svg viewBox="0 0 92 44"><path d="M46,8L20,24M46,8L72,24M20,24L10,38M20,24L32,38M72,24L82,38" stroke="#E6E2D9" stroke-width="2.4" fill="none"/></svg>',
  label:'<svg viewBox="0 0 92 44"><rect x="22" y="10" width="48" height="24" rx="3" fill="none" stroke="#E6E2D9" stroke-width="1.6"/><path d="M34,22h24" stroke="#AC99DC" stroke-width="2"/></svg>',
  flow:'<svg viewBox="0 0 92 44"><path d="M8,22H74" stroke="#4FBECE" stroke-width="4"/><path d="M84,22l-11,-6v12z" fill="#4FBECE"/></svg>',
  res:'<svg viewBox="0 0 92 44"><path d="M10,16Q46,4 76,16" stroke="#8FB8DC" stroke-width="2" fill="none"/><path d="M82,28Q46,40 16,28" stroke="#8FB8DC" stroke-width="2" stroke-dasharray="5 4" fill="none"/></svg>',
  cut:'<svg viewBox="0 0 92 44"><path d="M46,4C30,16 62,28 46,40" stroke="#D98CB3" stroke-width="2.4" stroke-dasharray="6 4" fill="none"/><path d="M8,22H84" stroke="#E6E2D9" stroke-width="1.6"/></svg>'
};

const SC = [

/* ---------------------------------------------------------------- 6.0 ---- */
{ id:'m6-open', module:'M6', nav:'Module 6 opening', title:'Graphs and Network Algorithms',
  objective:'Name what the module covers.',
  keywords:'module 6 overview graph network shortest route spanning tree maximum flow minimum cut',
  dark:true, steps:0, blocks:[
  {t:'eyebrow', text:'Module 6 · Graphs and Network Algorithms'},
  {t:'title', level:1, text:'Graphs and Network Algorithms'},
  {t:'lede', text:'A graph models nodes and the links between them. Fast algorithms find shortest routes, cheapest spanning trees and maximum flows on it.'},
  /* two results of the module on the left; on the right a figure of the
     module, which playOpener() in 90_app.js draws in on arrival */
  {t:'cols', ratio:'c-6-6', vcenter:true, left:[
    {t:'stack', style:'--ts:1.6;gap:34px', items:[
    {t:'note', kind:'warn', head:'Result 1', html:'<span style="color:var(--graphite)">Dijkstra’s algorithm finds every shortest route from one node when no weight is negative.</span>'},
    {t:'note', kind:'warn', head:'Result 2', html:'<span style="color:var(--graphite)">The maximum flow from $s$ to $t$ equals the capacity of the minimum cut that separates them.</span>'}
    ]}
  ], right:[
    {t:'fig', svg:()=>figDijk(R8, DJ, DJ.length - 1, {t:'H', noring:true})}
  ]}
]},

/* ---------------------------------------------------------------- 6.1 ---- */
{ id:'m6-graph', module:'M6', nav:'Graphs and networks', title:'Graphs and networks',
  objective:'Define a graph, an edge, an arc and a network.',
  keywords:'graph node edge arc digraph directed network router link',
  src:'CH6 s.2–4', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 6 · Graph terms'},
  {t:'title', text:'Graphs and networks'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figKinds,
      caption:'Five nodes joined by seven edges, which have no direction, and five nodes joined by seven arcs, which point from one node to another.'}
  ], right:[
    {t:'note', kind:'def', head:'Graph', html:'A graph $G=(V,E)$ is a set of nodes $V$ and a set of links $E$. An edge $\\{i,j\\}$ has no direction. An arc $(i,j)$ runs from $i$ to $j$.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Network', html:'A network is a graph with numbers on its links: a delay, a cost or a capacity. One picture fits many systems.'
        + '<div class="tab-scroll"><table class="tableau sm"><thead><tr><th>Nodes</th><th>Links</th><th>Flow</th></tr></thead><tbody>'
        + '<tr><td>routers</td><td>fibres</td><td>packets</td></tr>'
        + '<tr><td>cities</td><td>highways</td><td>vehicles</td></tr>'
        + '<tr><td>switching centers</td><td>telephone lines</td><td>calls</td></tr>'
        + '<tr><td>pipe junctions</td><td>pipes</td><td>water</td></tr>'
        + '</tbody></table></div>'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A fibre carries traffic only from router $1$ to router $2$.<div class="nsep"></div>How is it drawn?',
        ask:{key:'m6-graph', choices:['An edge $\\{1,2\\}$','An arc $(1,2)$','An arc $(2,1)$'], answer:1,
          why:'The traffic has one direction, from $1$ to $2$, so the link is the arc $(1,2)$.'}}]}
  ]}
]},

{ id:'m6-chain', module:'M6', nav:'Chains and paths', title:'Chains and paths',
  objective:'Tell a chain from a path in a digraph.',
  keywords:'chain path direction digraph route reachable sequence',
  src:'CH6 s.5, s.7', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 6 · Graph terms'},
  {t:'title', text:'Chains and paths'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, frames:{labels:['$A,B,D,E$: a path','$A,B,C,E$: a chain']},
      svg:v=>figSeq(Math.round(v ? v.frame : 0)),
      caption:'A path follows every arc forwards. The chain $A,B,C,E$ crosses the arcs $(C,B)$ and $(E,C)$ against their direction, drawn dashed.'}
  ], right:[
    {t:'note', kind:'def', head:'Chain', html:'A sequence of nodes in which each neighbouring pair is joined by a link. The direction of an arc does not matter.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Path', html:'A chain that traverses every arc in its own direction. A route for traffic must be a path.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The arcs $(D,E)$ and $(E,C)$.<div class="nsep"></div>Is the sequence $C,E,D$ a path?',
        ask:{key:'m6-chain', choices:['Yes','No'], answer:1,
          why:'Both arcs are traversed against their direction. $C,E,D$ is a chain only.'}}]}
  ]}
]},

{ id:'m6-cycle', module:'M6', nav:'Cycles and connectivity', title:'Cycles and connectivity',
  objective:'Define a cycle and a connected graph.',
  keywords:'cycle loop connected graph connectivity redundancy reliability',
  src:'CH6 s.6–7', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 6 · Graph terms'},
  {t:'title', text:'Cycles and connectivity'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, frames:{labels:['$A,B,C,E,D,A$: a cycle','$A,B,C,D,E,C,B,A$: not a cycle']},
      svg:v=>figCyc(Math.round(v ? v.frame : 0)),
      caption:'The cycle $A,B,C,E,D,A$ returns to $A$ and uses each link once. The second sequence uses $\\{A,B\\}$ and $\\{B,C\\}$ twice, drawn dashed.'}
  ], right:[
    {t:'note', kind:'def', head:'Cycle', html:'A chain that returns to its first node and uses no link twice. A cycle gives a second route between its nodes.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Connected graph', html:'A graph is connected when a chain joins every pair of nodes. A network that must survive a link failure needs cycles.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The sequence $A,D,C,B,A$ on this graph.<div class="nsep"></div>Is it a cycle?',
        ask:{key:'m6-cycle', choices:['Yes','No'], answer:0,
          why:'It returns to $A$ and uses $\\{A,D\\}$, $\\{D,C\\}$, $\\{C,B\\}$ and $\\{B,A\\}$ once each.'}}]}
  ]}
]},

{ id:'m6-tree', module:'M6', nav:'Trees and spanning trees', title:'Trees and spanning trees',
  objective:'Define a tree and a spanning tree and count its edges.',
  keywords:'tree spanning tree acyclic connected n-1 edges unique chain grid',
  src:'CH6 s.8–9', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 6 · Graph terms'},
  {t:'title', text:'Trees and spanning trees'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, frames:{labels:['two trees','a spanning tree of the grid','a second spanning tree']},
      svg:v=>figTrees(Math.round(v ? v.frame : 0)),
      caption:'Two trees, then two spanning trees of one grid of six sites. Each spanning tree keeps five of the seven links, drawn thick.'}
  ], right:[
    {t:'note', kind:'def', head:'Tree', html:'A connected graph with no cycle. Exactly one chain joins any two of its nodes.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Spanning tree', tex:'n\\ \\text{nodes}\\;\\Rightarrow\\;n-1\\ \\text{edges}',
        note:'A spanning tree uses links of the graph and reaches all its nodes. One edge fewer would disconnect it, one more would close a cycle.<div class="nsep"></div>Why $n-1$: a tree with $n\\ge2$ nodes has a leaf, a node with one edge. Removing the leaf and its edge leaves a tree on $n-1$ nodes. One node has zero edges, so the count follows by induction.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The grid has $6$ nodes and $7$ edges.<div class="nsep"></div>How many edges does a spanning tree keep?',
        ask:{key:'m6-tree', choices:['$5$','$6$','$7$'], answer:0,
          why:'$n-1=6-1=5$. A sixth edge would close a cycle.'}}]}
  ]}
]},

{ id:'m6-capacity', module:'M6', nav:'Capacities, sources and sinks', title:'Capacities, sources and sinks',
  objective:'Read a flow network: capacities, a source, a sink and conservation of flow.',
  keywords:'capacity source sink flow conservation inflow outflow arc feasible flow',
  src:'CH6 s.12', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 6 · Graph terms'},
  {t:'title', text:'Capacities, sources and sinks'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figFlow(F7, FF, 3, {path:false, aria:'A feasible flow of value 11'}),
      caption:'A feasible flow of value $11$ from $A$ to $G$. Each arc reads $f/u$. A thick arc is saturated: $f=u$.'}
  ], right:[
    {t:'note', kind:'def', head:'Capacity', html:'Arc $(i,j)$ carries a flow $f_{ij}$ with $0\\le f_{ij}\\le u_{ij}$. The source, here $A$, puts flow in. The sink, here $G$, takes it out.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Conservation at an inner node $j$', tex:'\\sum_{i:\\,(i,j)\\in E}f_{ij}=\\sum_{k:\\,(j,k)\\in E}f_{jk}',
        note:'What flows into an inner node flows out of it.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:`At node $E$, arc $(B,E)$ brings $${F3[arcAt(F7, 'B', 'E')]}$ and arc $(D,E)$ brings $${F3[arcAt(F7, 'D', 'E')]}$. Arcs $(E,B)$, $(E,F)$ and $(F,E)$ carry nothing.<div class="nsep"></div>What does arc $(E,G)$ carry?`,
        ask:{key:'m6-capacity', choices:['$4$','$7$','$10$'], answer:1,
          why:'Inflow $3+4=7$ must equal outflow, so $(E,G)$ carries $7$.'}}]}
  ]}
]},

{ id:'m6-ex-terms', module:'M6', nav:'Worked example · reading a digraph', title:'Worked example: reading a digraph',
  objective:'Classify node sequences as paths, chains and cycles.',
  keywords:'worked example path chain cycle digraph spanning tree classify',
  src:'CH6 s.5–9', slide:true, steps:3, blocks:[
  {t:'eyebrow', text:'Module 6 · Worked example'},
  {t:'title', text:'Worked example: reading a digraph'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>draw(K5D, {dir:true, nolab:true, aria:'A digraph with seven arcs on five nodes'}),
      caption:'The digraph of the example. Read each sequence one link at a time against the arcs.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'Arcs $(A,B)$, $(C,B)$, $(B,D)$, $(B,E)$, $(D,A)$, $(D,E)$, $(E,C)$.<div class="nsep"></div>Classify $A,B,D,E$ and $A,B,C,E$ and $A,B,C,E,D,A$.',
      ask:{key:'m6-ex-terms', q:'Which one is a path?', choices:['$A,B,D,E$','$A,B,C,E$','$A,B,C,E,D,A$'], answer:0,
        why:'It follows $(A,B)$, $(B,D)$ and $(D,E)$, each in its own direction.'}},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'ok', head:'Solution', html:'$A,B,D,E$ is a path. $A,B,C,E$ is a chain only: it crosses $(C,B)$ and $(E,C)$ backwards. $A,B,C,E,D,A$ is a cycle: it returns to $A$ and uses five different links.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Check', html:'The digraph is connected. A spanning tree needs $5-1=4$ links, for example $(A,B)$, $(B,D)$, $(B,E)$, $(E,C)$.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'err', head:'Common error', html:'Calling $A,B,C,E$ a path because every link exists. A path must follow each arc in its direction.'}]}
  ]}
]},

/* ---------------------------------------------------------------- 6.2 ---- */
{ id:'m6-sp', module:'M6', nav:'The shortest-route problem', title:'The shortest-route problem',
  objective:'State the shortest-route problem on a weighted graph.',
  keywords:'shortest route path problem weight delay length origin destination',
  src:'CH6 s.13–14', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 6 · Shortest route'},
  {t:'title', text:'The shortest-route problem'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>draw(R8, {aria:'The running graph with link delays'}),
      caption:'The running graph. Each edge carries its delay in ms. Find the fastest route from $A$ to $H$.'}
  ], right:[
    {t:'note', kind:'def', head:'Shortest route', html:'Each edge has a weight $w_{ij}\\ge 0$, here a delay. The length of a route is the sum of its weights. Find a route of least length from the origin to the destination.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Too many routes', html:'The number of routes grows very fast with the size of a network. Listing them all is not practical, so a method must avoid it.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The route $A,D,F,H$.<div class="nsep"></div>What is its length?',
        ask:{key:'m6-sp', choices:['$12$','$14$','$16$'], answer:1,
          why:'$5+6+3=14$.'}}]}
  ]}
]},

{ id:'m6-dijkstra', module:'M6', nav:'Dijkstra’s algorithm', title:'Dijkstra’s algorithm',
  objective:'State the steps of Dijkstra’s algorithm and its update rule.',
  keywords:'dijkstra algorithm label permanent tentative update minimum origin',
  src:'CH6 s.15–17', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 6 · Shortest route'},
  {t:'title', text:'Dijkstra’s algorithm'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figDijk(R8, DJ, 1),
      caption:'After step 1: $A$ is permanent with label $0$. Its neighbours $B$, $C$ and $D$ hold tentative labels $[3,A]$, $[2,A]$ and $[5,A]$.'}
  ], right:[
    {t:'note', kind:'def', head:'Method', html:'<ol class="steps"><li>Give the origin the label $0$ and every other node $\\infty$.</li><li>Make the tentative node with the smallest label permanent.</li><li>Update every neighbour of that node.</li><li>Repeat until the destination is permanent.</li></ol>'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Update of a neighbour $j$ of $i$', tex:'d_j\\leftarrow\\min\\big(d_j,\\;d_i+w_{ij}\\big)',
        note:'A label $[d_j,\\,p]$ is a distance and the node $p$ it came from. A permanent label is final and drawn boxed.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'After step 1, $B$ has label $3$, $C$ has $2$ and $D$ has $5$.<div class="nsep"></div>Which node becomes permanent next?',
        ask:{key:'m6-dijkstra', choices:['$B$','$C$','$D$'], answer:1,
          why:'$C$ has the smallest tentative label: $2<3<5$.'}}]}
  ]}
]},

{ id:'m6-dijk-run', module:'M6', nav:'Dijkstra on the running graph', title:'Dijkstra on the running graph',
  objective:'Run Dijkstra’s algorithm from A, one permanent node a step.',
  keywords:'dijkstra run table labels permanent set step update tie running graph 12',
  src:'CH6 s.17–22', slide:true, steps:2, checks:[SP(R8, 'A', 'H', DJANS, {path:false})],
  blocks:[
  {t:'eyebrow', text:'Module 6 · Shortest route'},
  {t:'title', text:'Dijkstra on the running graph'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, frames:{labels:DJ.map((S, k) => k ? `step $${k}$: $${S.cur}$ permanent` : 'start')},
      svg:v=>figDijk(R8, DJ, Math.round(v ? v.frame : 0), {t:'H'}),
      caption:'Each step makes one node permanent (boxed, ringed) and updates its neighbours. At step 5, $E$ and $G$ tie at $7$ and the tie goes to $E$.'}
  ], right:[
    {t:'body', html:dijTable(DJ, nodesOf(R8))},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'A label can fall', html:'At step 2, $C$ is permanent and $D$ drops from $5$ to $\\min(5,\\,2+2)=4$. The route through $C$ is shorter than the direct edge.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'After step 4, $E$ has $[7,C]$, $G$ has $[7,D]$ and $F$ has $[10,D]$.<div class="nsep"></div>Which node becomes permanent at step 5?',
        ask:{key:'m6-dijk-run', choices:['$E$','$F$','$G$'], answer:0,
          why:'$E$ and $G$ tie at $7$, below $F$. The tie goes to $E$, and taking $G$ first gives the same final labels.'}}]}
  ]}
]},

{ id:'m6-dijk-route', module:'M6', nav:'Recovering the route', title:'Recovering the route',
  objective:'Read the shortest route backwards along the predecessors.',
  keywords:'backtrack predecessor route recover shortest path tree length 12',
  src:'CH6 s.22–23', slide:true, steps:3, checks:[SP(R8, 'A', 'H', DJANS)],
  blocks:[
  {t:'eyebrow', text:'Module 6 · Shortest route'},
  {t:'title', text:'Recovering the route'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figDijk(R8, DJ, DJ.length - 1, {t:'H', noring:true}),
      caption:'All labels are permanent. The thick edges join each node to its predecessor. The shortest route to $H$ is drawn in the flow colour.'}
  ], right:[
    {t:'note', kind:'def', head:'Backtracking', html:'Start at the destination and follow the predecessors back to the origin. The route is $A\\to C\\to D\\to G\\to F\\to H$.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Solution · route and length', tex:'\\begin{aligned}H&\\leftarrow F\\leftarrow G\\leftarrow D\\leftarrow C\\leftarrow A\\\\d_H&=2+2+3+2+3=12\\end{aligned}'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'err', head:'Common error', html:'Reading the route from the order in which nodes became permanent. That order is $A,C,B,D,E,G,F,H$, and neither $B$ nor $E$ is on the route.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'def', head:'Given', html:'$H$ has the permanent label $[12,F]$.<div class="nsep"></div>What is the predecessor of $G$?',
        ask:{key:'m6-dijk-route', choices:['$D$','$E$','$F$'], answer:0,
          why:'$G$ was made permanent with the label $[7,D]$.'}}]}
  ]}
]},

{ id:'m6-dijk-neg', module:'M6', nav:'Non-negative weights', title:'Non-negative weights',
  objective:'See why a permanent label is final, and why a negative weight breaks it.',
  keywords:'negative weight dijkstra correctness permanent final label condition',
  src:'CH6 s.15', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 6 · Shortest route'},
  {t:'title', text:'Non-negative weights'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figDijk(NEG, DJN, DJN.length - 1, {dir:true, noring:true, aria:'A digraph with one negative arc weight'}),
      caption:'Dijkstra makes $B$ permanent with label $2$ before it reaches $C$. The route $A\\to C\\to B$ is shorter, so the label is wrong.'}
  ], right:[
    {t:'note', kind:'def', head:'The smallest label is final', html:'Let $i$ hold the smallest tentative label $d_i$. Any other route to $i$ leaves the permanent set through a node whose label is at least $d_i$. With $w_{ij}\\ge0$ it cannot end shorter.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'err', head:'Common error', html:'Running Dijkstra with a negative weight. Here $B$ is made permanent at $2$, but $A\\to C\\to B$ has length $3+(-2)=1$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Arc $(C,B)$ has weight $-2$.<div class="nsep"></div>What is the true shortest distance from $A$ to $B$?',
        ask:{key:'m6-dijk-neg', choices:['$1$','$2$','$3$'], answer:0,
          why:'$A\\to C\\to B$ gives $3+(-2)=1$, less than $2$.'}}]}
  ]}
]},

{ id:'m6-dijk-cost', module:'M6', nav:'Cost of the algorithm', title:'Cost of the algorithm',
  objective:'Count the work of Dijkstra’s algorithm.',
  keywords:'complexity operations n squared heap m n log n running time faster',
  src:'CH6 s.15, s.26–27', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 6 · Shortest route'},
  {t:'title', text:'Cost of the algorithm'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>{
      const a = P.Axes({w:560, h:440, pad:{l:58, r:30, t:24, b:44}, xr:[0,200], yr:[0,40], xstep:50, ystep:10,
        xlabel:'n', ylabel:'\\text{operations}\\ (\\times 1000)'});
      a.curve(n => n*n/1000, {color:P.COL.ink});
      a.curve(n => (3*n + n*Math.log2(Math.max(n, 1)))/1000, {color:P.COL.muted, dash:'7 5'});
      a.note(150, 22.5, 'n^2', {tex:true, color:P.COL.ink, dx:-12, dy:-8, anchor:'end'});
      a.note(150, 1.6, 'm+n\\log_2 n,\\ m=3n', {tex:true, color:P.COL.muted, dx:0, dy:-16, anchor:'middle'});
      return a.svg(); },
      caption:'Operations for a graph with $m=3n$ links. A plain list of labels costs about $n^2$. A heap of labels keeps the count near $m+n\\log n$.'}
  ], right:[
    {t:'note', kind:'def', head:'Operation count', html:'Each of the $n$ steps searches the tentative labels for the smallest. With a plain list that is about $n^2$ operations. With a Fibonacci heap it is $O(m+n\\log n)$ for $m$ links.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Faster methods', html:'For directed graphs with non-negative real weights, a deterministic method with $O(m\\log^{2/3}n)$ time was published in 2025. On sparse graphs it beats $O(m+n\\log n)$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'With a plain list, $n$ grows from $100$ to $200$.<div class="nsep"></div>About how much more work is done?',
        ask:{key:'m6-dijk-cost', choices:['$2$ times','$4$ times','$8$ times'], answer:1,
          why:'The work grows as $n^2$, so doubling $n$ multiplies it by $2^2=4$.'}}]}
  ]}
]},

{ id:'m6-ex-sp', module:'M6', nav:'Worked example · a shortest route (1/2)', title:'Worked example: a shortest route (1/2)',
  objective:'Run Dijkstra’s algorithm by hand on a second graph.',
  keywords:'worked example dijkstra edges delay table labels 14',
  src:'CH6 s.24–25', slide:true, steps:2, checks:[SP(R7, 'A', 'G', WANS, {path:false})],
  blocks:[
  {t:'eyebrow', text:'Module 6 · Worked example'},
  {t:'title', text:'Worked example: a shortest route (1/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, frames:{labels:DJW.map((S, k) => k ? `step $${k}$: $${S.cur}$ permanent` : 'start')},
      svg:v=>figDijk(R7, DJW, Math.round(v ? v.frame : 0)),
      caption:'Each step makes one node permanent and updates its neighbours that are not yet permanent.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:`Edges with delays in ms: ${list(R7.edges)}.<div class="nsep"></div>Find the shortest route from $A$ to $G$.`,
      ask:{key:'m6-ex-sp', q:'Which node is permanent right after $A$?', choices:['$B$','$C$'], answer:1,
        why:'$C$ has label $2$ and $B$ has $4$.'}},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Method', html:'Every delay is non-negative, so Dijkstra applies. A label is $[d,\\,p]$. A tie goes to the node first in the alphabet.'}]},
    {t:'reveal', at:2, items:[
      {t:'body', html:dijTable(DJW, nodesOf(R7))}]}
  ]}
]},

{ id:'m6-ex-sp-b', module:'M6', nav:'Worked example · a shortest route (2/2)', title:'Worked example: a shortest route (2/2)',
  objective:'Recover the route, check it and see the effect of a slower link.',
  keywords:'worked example backtrack check route 14 delay change',
  src:'CH6 s.24–25', slide:true, steps:3, checks:[SP(R7, 'A', 'G', WANS),
    {label:'slower {F,G}', model:{kind:'sp', nodes:nodesOf(R7), arcs:R7.edges.map(a => a[0]==='F' && a[1]==='G' ? ['F','G',3] : a), s:'A', t:'G', directed:false},
     ans:{len:15, path:['A','C','B','D','E','G']}, text:{path:false}}],
  blocks:[
  {t:'eyebrow', text:'Module 6 · Worked example'},
  {t:'title', text:'Worked example: a shortest route (2/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figDijk(R7, DJW, DJW.length - 1, {t:'G', noring:true}),
      caption:'The route $A\\to C\\to B\\to D\\to E\\to F\\to G$ in the flow colour. It reaches $B$ through $C$, not by the direct edge $\\{A,B\\}$.'}
  ], right:[
    {t:'eq', label:'Solution · backtracking from $G$', tex:'\\begin{aligned}G&\\leftarrow F\\leftarrow E\\leftarrow D\\leftarrow B\\leftarrow C\\leftarrow A\\\\d_G&=2+1+5+2+3+1=14\\end{aligned}'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Check', html:'The other neighbour of $G$ is $E$: $d_E+5=10+5=15>14$. Into $B$, the direct edge gives $4>3=d_B$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'err', head:'Common error', html:'Freezing the first label of $E$, $12$. A tentative label can still fall: $D$ lowers it to $8+2=10$.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'def', head:'Given', html:'The delay of edge $\\{F,G\\}$ rises from $1$ to $3$.<div class="nsep"></div>What is the new shortest delay to $G$?',
        ask:{key:'m6-ex-sp-b', choices:['$14$','$15$','$16$'], answer:1,
          why:'Through $E$: $d_E+5=10+5=15$, less than $d_F+3=13+3=16$.'}}]}
  ]}
]},

/* ---------------------------------------------------------------- 6.3 ---- */
{ id:'m6-mst', module:'M6', nav:'The minimum spanning tree problem', title:'The minimum spanning tree problem',
  objective:'State the minimum spanning tree problem and how it differs from a shortest route.',
  keywords:'minimum spanning tree problem connect all nodes least total weight backbone design',
  src:'CH6 s.28', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 6 · Spanning tree'},
  {t:'title', text:'The minimum spanning tree problem'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>draw(R8, {aria:'The running graph with edge costs'}),
      caption:'The running graph again. Now each weight is the cost of building that link. Every site must be reached.'}
  ], right:[
    {t:'note', kind:'def', head:'Minimum spanning tree', html:'Choose $n-1$ edges that join all $n$ nodes with the least total weight. The edges chosen form a tree.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Not a shortest route', html:'The tree has the least total weight. It does not give the shortest route between two chosen nodes.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A backbone must link $8$ sites. Each link costs its weight, and every weight is positive.<div class="nsep"></div>How many links does the cheapest design use?',
        ask:{key:'m6-mst', choices:['$7$','$8$'], answer:0,
          why:'A cheapest design keeps no cycle, so it is a spanning tree with $8-1=7$ edges.'}}]}
  ]}
]},

{ id:'m6-prim', module:'M6', nav:'The greedy algorithm', title:'The greedy algorithm',
  objective:'State the greedy (Prim) algorithm for a minimum spanning tree.',
  keywords:'greedy prim algorithm cheapest edge leaving tree solved unsolved',
  src:'CH6 s.29–30', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 6 · Spanning tree'},
  {t:'title', text:'The greedy algorithm'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figTree(R8, PR[1], {prim:true}),
      caption:'Step 1 from $E$: the cheapest edge leaving the tree is $\\{D,E\\}$, weight $4$. Dashed nodes are not yet in the tree.'}
  ], right:[
    {t:'note', kind:'def', head:'Prim’s algorithm', html:'<ol class="steps"><li>Start with any one node as the tree.</li><li>Find the cheapest edge with one end in the tree and one outside.</li><li>Add that edge and its outside node.</li><li>Stop when all $n$ nodes are in the tree.</li></ol>'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Greedy', html:'Each step takes the best choice at hand and never undoes it. For this problem that is enough to reach a minimum spanning tree.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The tree holds $E$ alone. Its edges are $\\{C,E\\}$ of weight $5$, $\\{D,E\\}$ of weight $4$ and $\\{E,G\\}$ of weight $6$.<div class="nsep"></div>Which edge is added first?',
        ask:{key:'m6-prim', choices:['$\\{C,E\\}$','$\\{D,E\\}$','$\\{E,G\\}$'], answer:1,
          why:'$\\{D,E\\}$ is the cheapest: $4<5<6$.'}}]}
  ]}
]},

{ id:'m6-prim-run', module:'M6', nav:'Prim on the running graph', title:'Prim on the running graph',
  objective:'Grow a minimum spanning tree from E, one edge a step.',
  keywords:'prim run greedy table tree nodes candidate edges tie total weight 18',
  src:'CH6 s.30–36', slide:true, steps:2, checks:[MST(R8, {weight:18, edges:[['D','E'],['C','D'],['B','D'],['A','C'],['D','G'],['F','G'],['F','H']], count:1})],
  blocks:[
  {t:'eyebrow', text:'Module 6 · Spanning tree'},
  {t:'title', text:'Prim on the running graph'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, frames:{labels:PR.map((S, k) => k ? `step $${k}$: $\\{${S.add[0]},${S.add[1]}\\}$` : 'start at $E$')},
      svg:v=>figTree(R8, PR[Math.round(v ? v.frame : 0)], {prim:true}),
      caption:'Each step adds the cheapest edge leaving the tree, drawn in the iterate colour. At steps 2 and 3 two edges tie at $2$, and either may be taken.'}
  ], right:[
    {t:'body', html:primTable(PR)},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Solution · total weight', tex:'4+2+2+2+3+2+3=18'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The tree holds $E,D,C,B,A$.<div class="nsep"></div>Which edge is added next?',
        ask:{key:'m6-prim-run', choices:['$\\{D,G\\}$','$\\{D,F\\}$','$\\{E,G\\}$'], answer:0,
          why:'The edges leaving the tree weigh $3$, $6$, $6$ and $13$. The cheapest is $\\{D,G\\}$.'}}]}
  ]}
]},

{ id:'m6-kruskal', module:'M6', nav:'Kruskal’s algorithm', title:'Kruskal’s algorithm',
  objective:'Build the same tree by taking edges in order of weight.',
  keywords:'kruskal sorted edges cycle skip forest greedy same tree 18',
  src:'CH6 s.29', slide:true, steps:2, checks:[MST(R8, {weight:18, edges:[['A','C'],['B','D'],['C','D'],['F','G'],['D','G'],['F','H'],['D','E']]}, {weight:false})],
  blocks:[
  {t:'eyebrow', text:'Module 6 · Spanning tree'},
  {t:'title', text:'Kruskal’s algorithm'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, frames:{labels:KR.map((S, k) => k ? `edge $${k}$: $\\{${S.add[0]},${S.add[1]}\\}$ ${S.ok ? 'kept' : 'skipped'}` : 'sorted, none kept')},
      svg:v=>figTree(R8, KR[Math.round(v ? v.frame : 0)]),
      caption:'Edges are taken in order of weight. $\\{A,B\\}$ is skipped, drawn dashed, because $A$ and $B$ are already joined through $C$ and $D$.'}
  ], right:[
    {t:'note', kind:'def', head:'Kruskal’s algorithm', html:'<ol class="steps"><li>Sort the edges by weight.</li><li>Take the next edge. Keep it unless it closes a cycle with the edges kept.</li><li>Stop when $n-1$ edges are kept.</li></ol>'},
    {t:'reveal', at:1, items:[
      {t:'body', html:kruskalTable(KR)}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Kept so far: $\\{A,C\\}$, $\\{B,D\\}$, $\\{C,D\\}$, $\\{F,G\\}$. Next is $\\{A,B\\}$, weight $3$.<div class="nsep"></div>Is it kept?',
        ask:{key:'m6-kruskal', choices:['Yes','No'], answer:1,
          why:'$A$ and $B$ are already joined through $C$ and $D$, so $\\{A,B\\}$ would close a cycle.'}}]}
  ]}
]},

{ id:'m6-mst-cut', module:'M6', nav:'The cut property', title:'The cut property',
  objective:'See why the greedy choice is safe, and what a tie does.',
  keywords:'cut property greedy correct cheapest crossing edge tie unique tree',
  src:'CH6 s.31, s.36', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 6 · Spanning tree'},
  {t:'title', text:'The cut property'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>{ const col = P.COL, X = ['A','B','C','D'];
      const cross = (u, v) => X.includes(u) !== X.includes(v);
      return draw(R8, {st:(u, v) => same(['D','G'], u, v) ? {color:col.iterate, width:5} : cross(u, v) ? {width:3} : {color:col.muted},
        cut:cutOf(R8, X, 0, {label:'\\{A,B,C,D\\}', pad:40}), aria:'The nodes A, B, C, D split from the rest. The edges crossing the split'}); },
      caption:'The nodes split into $\\{A,B,C,D\\}$ and the rest. Five edges cross the split. The cheapest, $\\{D,G\\}$, is in the iterate colour.'}
  ], right:[
    {t:'note', kind:'def', head:'Cut property', html:'Split the nodes into two groups. A cheapest edge between the groups belongs to some minimum spanning tree. Prim adds exactly such an edge at every step.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Why', tex:'w(T+e-f)=w(T)+w_e-w_f\\le w(T)',
        note:'Let $T$ be a minimum tree without the cheapest crossing edge $e$. Adding $e$ closes one cycle, which crosses back on an edge $f$. Removing $f$ breaks it, so $T+e-f$ is a spanning tree. Since $w_e\\le w_f$, it is also minimum.'},
      {t:'note', kind:'warn', head:'Ties', html:'When two edges tie for cheapest, either can be taken first. Trees can then differ, but their total weight is the same. Here $\\{B,D\\}$ and $\\{C,D\\}$ tie at $2$, and both end in the tree. This graph has only one minimum spanning tree.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The groups $\\{A,B,C,D\\}$ and $\\{E,F,G,H\\}$.<div class="nsep"></div>Which crossing edge does the cut property put in the tree?',
        ask:{key:'m6-mst-cut', choices:['$\\{D,G\\}$','$\\{C,E\\}$','$\\{D,F\\}$'], answer:0,
          why:'It is the cheapest edge between the groups: $3<4<5<6<13$.'}}]}
  ]}
]},

{ id:'m6-mst-sp', module:'M6', nav:'Spanning tree or shortest routes', title:'Spanning tree or shortest routes',
  objective:'Compare the shortest-path tree and the minimum spanning tree of one graph.',
  keywords:'shortest path tree minimum spanning tree compare total weight 20 18 route',
  src:'CH6 s.28', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 6 · Spanning tree'},
  {t:'title', text:'Spanning tree or shortest routes'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, frames:{labels:['shortest-path tree from $A$','minimum spanning tree']},
      svg:v=>Math.round(v ? v.frame : 0) ? figTree(R8, PR[PR.length - 1], {prim:true, nodim:true})
        : figDijk(R8, DJ, DJ.length - 1, {noring:true}),
      caption:'Two trees on one graph. The first holds a shortest route from $A$ to every node. The second has the least total weight.'}
  ], right:[
    {t:'eq', label:'Total weight', tex:'\\begin{aligned}\\text{shortest-path tree}&:\\ 3+2+2+5+3+2+3=20\\\\\\text{spanning tree}&:\\ 4+2+2+2+3+2+3=18\\end{aligned}'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Different goals', html:'The shortest-path tree serves one origin. The spanning tree serves the cost of the whole design.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'In the minimum spanning tree, the route from $A$ to $E$ is $A,C,D,E$.<div class="nsep"></div>How long is it?',
        ask:{key:'m6-mst-sp', choices:['$7$','$8$'], answer:1,
          why:'$2+2+4=8$, against the shortest route of length $7$.'}}]}
  ]}
]},

{ id:'m6-ex-mst', module:'M6', nav:'Worked example · a spanning tree (1/2)', title:'Worked example: a spanning tree (1/2)',
  objective:'Find a minimum spanning tree with Prim’s algorithm.',
  keywords:'worked example prim cheapest edge leaving tree total weight 23',
  src:'CH6 s.37–38', slide:true, steps:2, checks:[MST(T8, {weight:23, edges:[['A','B'],['B','C'],['C','E'],['D','E'],['E','F'],['F','G'],['G','H']], count:1}, {weight:false})],
  blocks:[
  {t:'eyebrow', text:'Module 6 · Worked example'},
  {t:'title', text:'Worked example: a spanning tree (1/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, frames:{labels:PT.map((S, k) => k ? `step $${k}$: $\\{${S.add[0]},${S.add[1]}\\}$` : 'start at $A$')},
      svg:v=>figTree(T8, PT[Math.round(v ? v.frame : 0)], {prim:true}),
      caption:'Prim from $A$ on eight sites. Each frame adds the cheapest link leaving the tree.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:`Links and their costs: ${list(T8.edges)}.<div class="nsep"></div>Find a cheapest set of links that reaches all eight sites.`,
      ask:{key:'m6-ex-mst', q:'Which edge is added first?', choices:['$\\{A,B\\}$','$\\{A,C\\}$'], answer:0,
        why:'$\\{A,B\\}$ is cheaper: $4<7$.'}},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Method', html:'Prim from $A$: add the cheapest edge with one end in the tree, and stop at $8-1=7$ edges.'}]},
    {t:'reveal', at:2, items:[
      {t:'body', html:primTable(PT)}]}
  ]}
]},

{ id:'m6-ex-mst-b', module:'M6', nav:'Worked example · a spanning tree (2/2)', title:'Worked example: a spanning tree (2/2)',
  objective:'Total the tree, check it with Kruskal and see the effect of a cheaper link.',
  keywords:'worked example kruskal check same tree 23 cheaper link 22',
  src:'CH6 s.37–38', slide:true, steps:3, checks:[MST(T8, {weight:23, count:1}),
    {label:'cheaper {D,F}', model:{kind:'mst', nodes:nodesOf(T8), arcs:T8.edges.map(a => a[0]==='D' && a[1]==='F' ? ['D','F',3] : a)}, ans:{weight:22}, text:{}}],
  blocks:[
  {t:'eyebrow', text:'Module 6 · Worked example'},
  {t:'title', text:'Worked example: a spanning tree (2/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figTree(T8, PT[PT.length - 1], {prim:true, nodim:true}),
      caption:'The tree found by Prim: seven thick edges, total weight $23$.'}
  ], right:[
    {t:'eq', label:'Solution · total weight', tex:'4+3+5+2+4+3+2=23'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Check', html:'Kruskal keeps $\\{D,E\\}$, $\\{G,H\\}$, $\\{B,C\\}$, $\\{F,G\\}$, $\\{A,B\\}$, $\\{E,F\\}$ and $\\{C,E\\}$ in that order. These are the same seven edges, of weight $23$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'err', head:'Common error', html:'Adding $\\{A,C\\}$ because it touches $A$. Once $A$, $B$ and $C$ are in the tree, $\\{A,C\\}$ joins two tree nodes and would close a cycle.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'def', head:'Given', html:'The cost of $\\{D,F\\}$ falls from $8$ to $3$.<div class="nsep"></div>What is the new total weight?',
        ask:{key:'m6-ex-mst-b', choices:['$21$','$22$','$23$'], answer:1,
          why:'$\\{D,F\\}$ now closes the cycle $D,E,F$ with $\\{E,F\\}$ of weight $4$. Swapping them gives $23-4+3=22$.'}}]}
  ]}
]},

{ id:'m6-mst-map', module:'M6', nav:'A spanning tree on a city map', title:'A spanning tree on a city map',
  objective:'Join nine sites of a city by the tree of least straight-line length.',
  keywords:'minimum spanning tree city map sites latitude longitude km straight line kruskal degrees 50.61',
  src:'CH6 s.10', slide:true, steps:3, blocks:[
  {t:'eyebrow', text:'Module 6 · Spanning tree'},
  {t:'title', text:'A spanning tree on a city map'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figMap(false),
      caption:'Nine sites drawn to scale, north up. The eight thick links form the tree of least total length, in km. The dashed link is the next shortest way to reach Golbasi.'}
  ], right:[
    {t:'note', kind:'def', head:'Straight-line length', html:'Any two of the nine sites can be joined by a link. A link costs its straight-line length, computed from the latitude and longitude of its ends.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Solution · total length in km', tex:'\\begin{aligned}&2.19+3.19+4.23+5.29+6.46\\\\&+6.97+9.91+12.37=50.61\\end{aligned}',
        note:'Kruskal sorts all $36$ pairs by length. The first eight links that close no cycle form the tree.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'err', head:'Common error', html:'Measuring length in degrees of latitude and longitude. Here a degree of longitude is about $85$ km, but a degree of latitude is about $111$ km. In degrees, Golbasi joins ODTU, since $0.0967^\\circ<0.0990^\\circ$. In km, that link is longer: $10.59>9.91$.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'def', head:'Given', html:'The link from Bilkent to Golbasi cannot be built.<div class="nsep"></div>What is the least total length now, in km?',
        ask:{key:'m6-mst-map', choices:['$50.61$','$51.29$','$51.61$'], answer:1,
          why:'Golbasi joins by its next shortest link, to ODTU: $50.61-9.91+10.59=51.29$.'}}]}
  ]}
]},

{ id:'m6-mst-road', module:'M6', nav:'The same sites by road', title:'The same sites by road',
  objective:'See how road lengths change the length and one link of the tree.',
  keywords:'road network length minimum spanning tree detour longer than straight line 69.87',
  src:'CH6 s.11', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 6 · Spanning tree'},
  {t:'title', text:'The same sites by road'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figMap(true),
      caption:'The same nine sites. Each thick line stands for the road route between its ends, labelled with its road length in km. The road tree joins Golbasi to ODTU, not to Bilkent. The dashed link is the straight-line tree’s link.'}
  ], right:[
    {t:'note', kind:'def', head:'Road length', html:'A link laid along roads is as long as the drive between its ends. The eight road lengths are given. Here a road is $1.1$ to $1.9$ times as long as the straight line.'
      + '<div class="tab-scroll"><table class="tableau sm"><thead><tr><th>Link</th><th>Straight line, km</th><th>Road, km</th></tr></thead><tbody>'
      + roadRows() + '</tbody></table></div>'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Solution · total road length in km', tex:'\\begin{aligned}&2.73+5.53+6.29+7.46+7.74\\\\&+9.52+14.66+15.94=69.87\\end{aligned}'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The straight-line tree is $50.61$ km long and the road tree $69.87$ km.<div class="nsep"></div>About how many times as long is the road tree?',
        ask:{key:'m6-mst-road', choices:['$1.18$','$1.38$','$1.58$'], answer:1,
          why:'$69.87/50.61\\approx1.38$, so the road design is about $38$ per cent longer.'}}]}
  ]}
]},

/* ---------------------------------------------------------------- 6.4 ---- */
{ id:'m6-maxflow', module:'M6', nav:'The maximum-flow problem', title:'The maximum-flow problem',
  objective:'State the maximum-flow problem and the value of a flow.',
  keywords:'maximum flow problem source sink capacity value throughput bottleneck',
  src:'CH6 s.39–40', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 6 · Maximum flow'},
  {t:'title', text:'The maximum-flow problem'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figFlow(F7, FF, 0, {caps:true, path:false, aria:'The running network with arc capacities'}),
      caption:'The running network. Each arc carries its capacity in Gb/s, and a link used both ways has two arcs. How much traffic can go from $A$ to $G$?'}
  ], right:[
    {t:'note', kind:'def', head:'Maximum flow', html:'Send as much flow as possible from the source $A$ to the sink $G$. Every arc keeps $0\\le f_{ij}\\le u_{ij}$, and every inner node conserves flow.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Value of a flow', tex:'v=\\sum_{j}f_{sj}-\\sum_{i}f_{is}=\\sum_{i}f_{it}-\\sum_{j}f_{tj}', note:'The net flow out of the source $s$ equals the net flow into the sink $t$. Here the arc $(G,F)$ leaves the sink.<div class="nsep"></div>Why equal: add the balance rows of all nodes. Each arc enters one row and leaves another, so the sum is $0$. The inner rows are $0$, so the source row equals minus the sink row.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The arcs out of $A$ have capacities $5$, $4$ and $8$. No arc enters $A$.<div class="nsep"></div>What upper bound on the flow do these three arcs give?',
        ask:{key:'m6-maxflow', choices:['$8$','$14$','$17$'], answer:2,
          why:'All flow leaves $A$ on these three arcs, so $v\\le 5+4+8=17$.'}}]}
  ]}
]},

{ id:'m6-residual', module:'M6', nav:'Residual capacities', title:'Residual capacities',
  objective:'Compute the forward and backward residual capacity of an arc.',
  keywords:'residual capacity forward backward cancel flow residual graph',
  src:'CH6 s.40–41', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 6 · Maximum flow'},
  {t:'title', text:'Residual capacities'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figResPair,
      caption:'An arc with flow $3$ of $5$ gives two residual arcs: $2$ more forwards, and $3$ that can be sent back.'}
  ], right:[
    {t:'note', kind:'def', head:'Residual capacity', html:'How much more can move between two nodes, given the current flow. All residual arcs together form the residual graph.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Arc $(i,j)$ with flow $f_{ij}$', tex:'\\begin{aligned}r_{ij}&=u_{ij}-f_{ij}\\\\r_{ji}&=f_{ij}\\end{aligned}',
        note:'Sending flow along the backward arc $(j,i)$ cancels part of $f_{ij}$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Arc $(A,D)$ has $u=8$ and carries $f=7$.<div class="nsep"></div>What are $r_{AD}$ and $r_{DA}$?',
        ask:{key:'m6-residual', choices:['$1$ and $7$','$7$ and $1$','$1$ and $0$'], answer:0,
          why:'$r_{AD}=8-7=1$ and $r_{DA}=f_{AD}=7$.'}}]}
  ]}
]},

{ id:'m6-ff', module:'M6', nav:'The Ford–Fulkerson method', title:'The Ford–Fulkerson method',
  objective:'State the Ford–Fulkerson method and the bottleneck of a path.',
  keywords:'ford fulkerson augmenting path bottleneck residual update repeat',
  src:'CH6 s.41–42', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 6 · Maximum flow'},
  {t:'title', text:'The Ford–Fulkerson method'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figFlow(F7, FF, 1),
      caption:'Path 1, $A\\to D\\to E\\to G$, in the iterate colour. Its bottleneck is the arc $(D,E)$, now saturated at $4$ of $4$.'}
  ], right:[
    {t:'note', kind:'def', head:'Method', html:'<ol class="steps"><li>Start with $f=0$ on every arc.</li><li>Find an augmenting path: a source-to-sink path with every residual positive.</li><li>Push its bottleneck $\\delta$ along it.</li><li>Update the residuals. Stop when no augmenting path is left.</li></ol>'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Bottleneck', tex:'\\delta=\\min_{(i,j)\\ \\text{on the path}}r_{ij}'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The first path is $A\\to D\\to E\\to G$ with residuals $8,4,10$.<div class="nsep"></div>What is $\\delta$?',
        ask:{key:'m6-ff', choices:['$4$','$8$','$10$'], answer:0,
          why:'The smallest residual on the path is $r_{DE}=4$. After the push, $(D,E)$ carries $4$ of $4$.'}}]}
  ]}
]},

{ id:'m6-ff-run', module:'M6', nav:'Ford–Fulkerson on the running network', title:'Ford–Fulkerson on the running network',
  objective:'Run Ford–Fulkerson path by path to the maximum flow.',
  keywords:'ford fulkerson run augmenting paths table bottleneck value 14',
  src:'CH6 s.42–48', slide:true, steps:1, checks:[FLOW(F7, 'A', 'G', FFANS, {cut:false})],
  blocks:[
  {t:'eyebrow', text:'Module 6 · Maximum flow'},
  {t:'title', text:'Ford–Fulkerson on the running network'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, frames:{labels:FF.steps.map((S, k) => k ? `path $${k}$, $\\delta=${S.delta}$` : 'start, $f=0$')},
      svg:v=>figFlow(F7, FF, Math.round(v ? v.frame : 0)),
      caption:'Each frame pushes one augmenting path. A thick arc is saturated. After path 5 no augmenting path is left.'}
  ], right:[
    {t:'body', html:ffTable(F7, FF)},
    {t:'note', kind:'warn', head:'Path order', html:'Any augmenting path may be taken. Path 5 runs $D\\to F\\to E$: the arc $(F,E)$ carries the last unit to $G$.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Given', html:'Path 2 is $A\\to B\\to E\\to G$. After path 1 its residuals are $5$, $3$ and $6$.<div class="nsep"></div>How much does path 2 add?',
        ask:{key:'m6-ff-run', choices:['$3$','$5$','$6$'], answer:0,
          why:'$\\delta=\\min(5,3,6)=3$.'}}]}
  ]}
]},

{ id:'m6-ff-back', module:'M6', nav:'Undoing flow on a backward arc', title:'Undoing flow on a backward arc',
  objective:'See how a backward residual cancels earlier flow.',
  keywords:'backward arc residual undo cancel flow reroute unit capacity link 2',
  src:'CH6 s.49', slide:true, steps:3,
  checks:[{label:'unit links', model:{kind:'flow', nodes:nodesOf(U4), arcs:U4.edges.flatMap(([u, v, c]) => [[u, v, c], [v, u, c]]), s:'A', t:'B'}, ans:{value:2}, text:{}}],
  blocks:[
  {t:'eyebrow', text:'Module 6 · Maximum flow'},
  {t:'title', text:'Undoing flow on a backward arc'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, frames:{labels:['start: one unit each way','after path 1','after path 2','the final flow']},
      svg:v=>figU4(Math.round(v ? v.frame : 0)),
      caption:'Each link carries one unit either way. A number sits at the end where its residual starts. The path of the frame is in the iterate colour.'}
  ], right:[
    {t:'note', kind:'def', head:'Backward step', html:'Path 1 is $A\\to C\\to D\\to B$. Path 2, $A\\to D\\to C\\to B$, crosses the link $\\{C,D\\}$ the other way and cancels that unit.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Residuals of the link $\\{C,D\\}$', tex:'\\begin{aligned}\\text{start}&:\\ r_{CD}=1,\\ r_{DC}=1\\\\\\text{path 1}&:\\ r_{CD}=0,\\ r_{DC}=1+1=2\\\\\\text{path 2}&:\\ r_{CD}=1,\\ r_{DC}=2-1=1\\end{aligned}',
        note:'After path 1, $r_{DC}$ holds the link’s own unit plus the unit that path 1 can give back.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'err', head:'Common error', html:'Leaving one unit on the middle link in each direction. The two crossings cancel, so the link carries $0$ and the flow is $2$.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'def', head:'Given', html:'Path 2 sends one unit from $D$ to $C$ over the link that path 1 crossed from $C$ to $D$.<div class="nsep"></div>What does the link carry at the end?',
        ask:{key:'m6-ff-back', choices:['$0$','$1$','$2$'], answer:0,
          why:'The second crossing cancels the first: $1-1=0$.'}}]}
  ]}
]},

{ id:'m6-ff-final', module:'M6', nav:'The maximum flow', title:'The maximum flow',
  objective:'Read the final flow and check conservation at every node.',
  keywords:'final flow conservation saturated value 14 check node balance',
  src:'CH6 s.47–48', slide:true, steps:2, checks:[FLOW(F7, 'A', 'G', {value:14}, {})],
  blocks:[
  {t:'eyebrow', text:'Module 6 · Maximum flow'},
  {t:'title', text:'The maximum flow'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figFlow(F7, FF, FF.steps.length - 1, {path:false, aria:'The maximum flow of value 14'}),
      caption:'No augmenting path is left. Each arc reads $f/u$, and thick arcs are saturated.'}
  ], right:[
    {t:'body', html:arcTable(F7, FF.f)},
    {t:'eq', label:'Check · conservation', tex:'\\begin{aligned}B&:\\ 3=3 &\\quad C&:\\ 4=4 &\\quad D&:\\ 7=4+3\\\\E&:\\ 3+4+1=8 &\\quad F&:\\ 4+3=6+1\\end{aligned}'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'ok', head:'Solution', html:'The maximum flow is $14$. It leaves $A$ as $3+4+7$ and reaches $G$ as $8+6$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The flow leaves $A$ with $3$ on $(A,B)$, $4$ on $(A,C)$ and $7$ on $(A,D)$.<div class="nsep"></div>What is its value?',
        ask:{key:'m6-ff-final', choices:['$14$','$17$'], answer:0,
          why:'$3+4+7=14$. The capacity $5+4+8=17$ is not reached.'}}]}
  ]}
]},

{ id:'m6-ex-flow', module:'M6', nav:'Worked example · a maximum flow (1/2)', title:'Worked example: a maximum flow (1/2)',
  objective:'Find a maximum flow by hand, path by path.',
  keywords:'worked example maximum flow augmenting path bottleneck diamond 9',
  src:'CH6 s.50–51', slide:true, steps:2, checks:[FLOW(F9, 'A', 'T', FXANS, {cut:false})],
  blocks:[
  {t:'eyebrow', text:'Module 6 · Worked example'},
  {t:'title', text:'Worked example: a maximum flow (1/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, frames:{labels:FX.steps.map((S, k) => k ? `path $${k}$, $\\delta=${S.delta}$` : 'start, $f=0$')},
      svg:v=>figFlow(F9, FX, Math.round(v ? v.frame : 0)),
      caption:'Each frame pushes one augmenting path from $A$ to $T$. Every path here has four arcs.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:`Arcs with capacities: ${list(F9.arcs, true)}.<div class="nsep"></div>Find a maximum flow from $A$ to $T$.`,
      ask:{key:'m6-ex-flow', q:'How much does the first path, $A\\to B\\to D\\to G\\to T$, carry?', choices:['$3$','$4$','$6$'], answer:0,
        why:'Its residuals are $6,4,3,4$, so $\\delta=3$.'}},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Method', html:'Ford–Fulkerson. The run takes the paths from the top of the drawing down, and stops when no augmenting path is left.'}]},
    {t:'reveal', at:2, items:[
      {t:'body', html:ffTable(F9, FX)}]}
  ]}
]},

{ id:'m6-ex-flow-b', module:'M6', nav:'Worked example · a maximum flow (2/2)', title:'Worked example: a maximum flow (2/2)',
  objective:'Check the final flow and see the effect of a larger capacity.',
  keywords:'worked example final flow check conservation 9 capacity change cut',
  src:'CH6 s.50–51, s.55', slide:true, steps:3, checks:[FLOW(F9, 'A', 'T', {value:9}),
    {label:'larger (E,H)', model:{kind:'flow', nodes:nodesOf(F9), arcs:F9.arcs.map(a => a[0]==='E' && a[1]==='H' ? ['E','H',5] : a), s:'A', t:'T'}, ans:{value:9}, text:{}}],
  blocks:[
  {t:'eyebrow', text:'Module 6 · Worked example'},
  {t:'title', text:'Worked example: a maximum flow (2/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figFlow(F9, FX, FX.steps.length - 1, {path:false, aria:'The maximum flow of value 9'}),
      caption:'The final flow. Thick arcs are saturated: $(A,B)$, $(D,G)$, $(E,H)$, $(G,T)$ and $(H,T)$.'}
  ], right:[
    {t:'eq', label:'Solution · value', tex:'v=6+3=4+5=9'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Check', html:'Conservation: at $B$, $6=3+3$. At $C$, $3=2+1$. At $E$, $3+2=1+4$. At $G$, $3+1=4$. At $H$, $4+1=5$. $D$ and $F$ pass on $3$ and $1$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'err', head:'Common error', html:'Adding the capacities along a path instead of taking its bottleneck. A path carries only its smallest residual.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'def', head:'Given', html:'The capacity of $(E,H)$ rises from $4$ to $5$.<div class="nsep"></div>What is the new maximum flow?',
        ask:{key:'m6-ex-flow-b', choices:['$9$','$10$','$13$'], answer:0,
          why:'The cut through $(G,T)$ and $(H,T)$ still holds $4+5=9$.'}}]}
  ]}
]},

/* ---------------------------------------------------------------- 6.5 ---- */
{ id:'m6-cut', module:'M6', nav:'Cuts and their capacity', title:'Cuts and their capacity',
  objective:'Define a cut and compute its capacity.',
  keywords:'cut capacity source side sink side arcs crossing forward only',
  src:'CH6 s.52–53', slide:true, steps:3, blocks:[
  {t:'eyebrow', text:'Module 6 · Minimum cut'},
  {t:'title', text:'Cuts and their capacity'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, frames:{labels:['$X=\\{A,B\\}$','$X=\\{A,B,C,D\\}$','$X=\\{A,B,C,D,E\\}$']},
      svg:v=>{ const k = Math.round(v ? v.frame : 0), X = [['A','B'], ['A','B','C','D'], ['A','B','C','D','E']][k], cap = [16, 18, 22][k];
        return figFlow(F7, FF, 0, {caps:true, path:false, cut:cutOf(F7, X, cap, {pad:40}), aria:'A cut of the running network'}); },
      caption:'Three cuts of the running network. The dashed outline holds $X$. Its capacity counts the arcs that leave $X$.'}
  ], right:[
    {t:'note', kind:'def', head:'Cut', html:'A cut splits the nodes into a set $X$ that holds the source and the rest $\\bar X$ that holds the sink. Every source-to-sink path crosses it.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Capacity of a cut', tex:'u(X,\\bar X)=\\sum_{i\\in X,\\;j\\in\\bar X}u_{ij}'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'err', head:'Common error', html:'Counting an arc that runs from $\\bar X$ back into $X$. For $X=\\{A,B\\}$, the arc $(E,B)$ points into $X$ and is not counted.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'def', head:'Given', html:'Take $X=\\{A,B\\}$.<div class="nsep"></div>What is its capacity?',
        ask:{key:'m6-cut', choices:['$14$','$16$','$18$'], answer:1,
          why:'Arcs $(A,C)$, $(A,D)$, $(B,D)$ and $(B,E)$ leave $X$: $4+8+1+3=16$.'}}]}
  ]}
]},

{ id:'m6-mincut', module:'M6', nav:'The max-flow min-cut theorem', title:'The max-flow min-cut theorem',
  objective:'State the theorem and find a minimum cut from the final residual graph.',
  keywords:'max flow min cut theorem reachable residual saturated 14 duality',
  src:'CH6 s.52, s.54', slide:true, steps:2, checks:[FLOW(F7, 'A', 'G', {value:14, reach:['A','B','C','D','F'], cap:14, cutcount:1})],
  blocks:[
  {t:'eyebrow', text:'Module 6 · Minimum cut'},
  {t:'title', text:'The max-flow min-cut theorem'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figFlow(F7, FF, FF.steps.length - 1, {path:false, cut:cutOf(F7, FF.reach, FF.cap, {pts:[[400,14],[445,105],[490,140],[540,200],[580,260],[600,432]], at:[416,32]}), aria:'The maximum flow and the minimum cut'}),
      caption:'The maximum flow with the minimum cut. The four arcs leaving $X$ are saturated, and their capacities add to the flow value.'}
  ], right:[
    {t:'eq', key:true, result:true, label:'Key result · max-flow min-cut', tex:'\\max\\ v=\\min\\ u(X,\\bar X)',
      note:'$X$ holds the source, not the sink. Add the balance rows of $X$: the source row gives $v$, the others $0$, and arcs inside $X$ cancel.'},
    {t:'eq', label:'Step 1 · any flow, any cut', tex:'v=\\textstyle\\sum_{\\text{out of }X}f_{ij}-\\sum_{\\text{into }X}f_{ij}\\le u(X,\\bar X)'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 2 · at the end', tex:'v=\\textstyle\\sum_{\\text{out of }X}u_{ij}-0=u(X,\\bar X)=3+4+1+6=14',
        note:'Let $X$ be the nodes reachable from $A$ along positive residuals: $X=\\{A,B,C,D,F\\}$. No augmenting route is left, so $G\\notin X$. No residual leaves $X$, so arcs out are full and arcs in are empty.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A network has a cut of capacity $9$.<div class="nsep"></div>Can its maximum flow be $10$?',
        ask:{key:'m6-mincut', choices:['Yes','No'], answer:1,
          why:'No flow exceeds the capacity of any cut, so the flow is at most $9$.'}}]}
  ]}
]},

{ id:'m6-ex-cut', module:'M6', nav:'Worked example · a minimum cut', title:'Worked example: a minimum cut',
  objective:'Find a minimum cut from a final residual graph and confirm the theorem.',
  keywords:'worked example minimum cut reachable set residual 9 theorem check',
  src:'CH6 s.53–55', slide:true, steps:3, checks:[FLOW(F9, 'A', 'T', {value:9, reach:['A','B','C','D','E','F','G','H'], cap:9, cutcount:1}, {})],
  blocks:[
  {t:'eyebrow', text:'Module 6 · Worked example'},
  {t:'title', text:'Worked example: a minimum cut'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figRes(F9, FX, FX.steps.length - 1, {cut:cutOf(F9, FX.reach, FX.cap, {pad:36, at:[505,60]}), aria:'Final residual graph with the minimum cut'}),
      caption:'The final residual graph of the worked example. From $A$ every node but $T$ can be reached. The dashed outline is the minimum cut.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'The flow of value $9$ found by Ford–Fulkerson.<div class="nsep"></div>Find a minimum cut and confirm the theorem.',
      ask:{key:'m6-ex-cut', q:'Which nodes are reachable from $A$ in the final residual graph?', choices:['$\\{A\\}$','$\\{A,C,E,F\\}$','all but $T$'], answer:2,
        why:'The arc $(A,C)$ still has room $4$. From $C$ the residual graph reaches $E$ and $F$, then $G$ and $H$. Backward arcs reach $B$ and $D$.'}},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'ok', head:'Solution', html:'$X=\\{A,B,C,D,E,F,G,H\\}$. Only the arcs $(G,T)$ and $(H,T)$ leave it, both saturated: $u(X,\\bar X)=4+5=9$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Check', html:'The cut equals the flow value $9$, so both are optimal. A larger cut, $X=\\{A\\}$, holds $6+7=13$.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'err', head:'Common error', html:'Taking every saturated arc as the cut. The arcs $(A,B)$, $(D,G)$ and $(E,H)$ are saturated but do not cross the minimum cut.'}]}
  ]}
]},

/* ---------------------------------------------------------------- 6.6 ---- */
{ id:'m6-quick', module:'M6', nav:'Quick check', title:'Quick check',
  objective:'Check the module ideas with six short predictions.',
  keywords:'quick check predict tree edges dijkstra negative spanning tree weight bottleneck cut',
  budget:'a set of six prediction cards. The questions carry no figure',
  checks:[{label:'tree edges', model:{kind:'calc', op:'tree', args:[10], tex:['A tree on $10$ nodes']}, ans:{value:9, tex:'$9$ edges'}},
          {label:'bottleneck', model:{kind:'calc', op:'min', args:[5,2,7], tex:['residuals $5$, $2$ and $7$']}, ans:{value:2, tex:'the smallest residual, $2$'}},
          {label:'flow equals cut', model:{kind:'calc', op:'eq', args:[15,15], tex:['A flow of value $15$ and a cut of capacity $15$']}, ans:{value:true, tex:'a flow that equals a cut is maximum'}}],
  slide:true, steps:0, blocks:[
  {t:'eyebrow', text:'Module 6 · Quick check'},
  {t:'title', text:'Quick check'},
  {t:'grid', cols:3, gap:'22px 20px', style:'flex:1;grid-auto-rows:1fr;padding-bottom:8px', items:[
    [{t:'note', kind:'def', head:'Tree', html:'A tree on $10$ nodes has',
      ask:{key:'m6-qc0', choices:['$9$ edges','$10$ edges'], answer:0,
        why:'A tree on $n$ nodes has $n-1$ edges.'}}],
    [{t:'note', kind:'def', head:'Dijkstra', html:'Dijkstra’s algorithm finds shortest routes when every weight is',
      ask:{key:'m6-qc1', choices:['non-negative','any real number'], answer:0,
        why:'A negative weight can shorten a route to a node already permanent.'}}],
    [{t:'note', kind:'def', head:'Next permanent node', html:'The next node made permanent is the tentative node with',
      ask:{key:'m6-qc2', choices:['the smallest label','the cheapest edge'], answer:0,
        why:'No route through another tentative node can beat the smallest label.'}}],
    [{t:'note', kind:'def', head:'Two spanning trees', html:'Two minimum spanning trees of one graph have',
      ask:{key:'m6-qc3', choices:['the same total weight','possibly different weights'], answer:0,
        why:'Both are minimal, so their total weights are equal.'}}],
    [{t:'note', kind:'def', head:'Bottleneck', html:'An augmenting path has residuals $5$, $2$ and $7$. It adds',
      ask:{key:'m6-qc4', choices:['$2$','$7$','$14$'], answer:0,
        why:'The bottleneck is the smallest residual, $2$.'}}],
    [{t:'note', kind:'def', head:'Flow and cut', html:'A flow of value $15$ and a cut of capacity $15$. The flow is',
      ask:{key:'m6-qc5', choices:['maximum','not known to be maximum'], answer:0,
        why:'No flow exceeds any cut, so a flow that equals a cut is maximum.'}}]
  ]}
]},

{ id:'m6-synth', module:'M6', nav:'Summary', title:'Module 6 summary',
  objective:'Collect the results this module carries forward.',
  keywords:'summary graph path tree dijkstra spanning tree ford fulkerson max flow min cut recall',
  dark:true, steps:0, blocks:[
  {t:'eyebrow', text:'Module 6 · Summary'},
  {t:'title', text:'Module 6 summary'},
  {t:'raw', html:()=>RECALL.deck('m6', [
    {q:'Chain or path: what is the difference?', glyph:GL.path,
     a:'A chain joins nodes link by link in any direction. A path follows every arc in its own direction.'},
    {q:'What is a tree, and how many edges does it have?', glyph:GL.tree,
     a:'<b>Tree.</b> A connected graph with no cycle. On $n$ nodes it has $n-1$ edges.'},
    {q:'How does Dijkstra’s algorithm choose its next node?', glyph:GL.label,
     a:'It makes the tentative node with the smallest label permanent, then sets $d_j\\leftarrow\\min(d_j,\\,d_i+w_{ij})$ for each neighbour.'},
    {q:'When is Dijkstra’s algorithm correct?', glyph:GL.label,
     a:'When every weight is non-negative. A negative weight can make a permanent label wrong.'},
    {q:'How is the shortest route read off?', glyph:GL.path,
     a:'Backwards from the destination along the predecessors, not in the order nodes became permanent.'},
    {q:'How does the greedy algorithm build a minimum spanning tree?', glyph:GL.tree,
     a:'Prim adds the cheapest edge leaving the tree. Kruskal keeps edges in order of weight unless one closes a cycle.'},
    {q:'What does a tie in edge weights change?', glyph:GL.tree,
     a:'Several minimum spanning trees may exist. They all have the same total weight.'},
    {q:'What are the residual capacities of arc $(i,j)$?', glyph:GL.res,
     a:'$r_{ij}=u_{ij}-f_{ij}$ forwards and $r_{ji}=f_{ij}$ backwards. A backward step cancels flow.'},
    {q:'What does Ford–Fulkerson repeat?', glyph:GL.flow,
     a:'Find an $s$–$t$ path with positive residuals, push its bottleneck $\\delta$, update the residuals. Stop when no such path is left.'},
    {q:'What does the max-flow min-cut theorem say?', glyph:GL.cut,
     a:'<b>Max-flow min-cut.</b> The maximum flow equals the minimum cut capacity. The nodes reachable from $s$ in the final residual graph form a minimum cut.'}
  ], {cols:2})}
]},

/* ---------------------------------------------------------------- labs ---- */
{ id:'m6-lab-sp', module:'M6', nav:'Laboratory {lab} · Dijkstra', title:'Laboratory {lab} · Dijkstra',
  objective:'Step through Dijkstra’s algorithm and change link delays.',
  keywords:'laboratory dijkstra step labels permanent route delay weight',
  slide:true, steps:0, blocks:[
  {t:'eyebrow', text:'Module 6 · Shortest route'},
  {t:'title', text:'Laboratory {lab} · Dijkstra'},
  {t:'lab', id:'D6'}
]},
{ id:'m6-lab-mst', module:'M6', nav:'Laboratory {lab} · Spanning tree', title:'Laboratory {lab} · Spanning tree',
  objective:'Step through Prim’s and Kruskal’s algorithms and change link costs.',
  keywords:'laboratory prim kruskal spanning tree step cycle weight',
  slide:true, steps:0, blocks:[
  {t:'eyebrow', text:'Module 6 · Spanning tree'},
  {t:'title', text:'Laboratory {lab} · Spanning tree'},
  {t:'lab', id:'P6'}
]},
{ id:'m6-lab-flow', module:'M6', nav:'Laboratory {lab} · Maximum flow', title:'Laboratory {lab} · Maximum flow',
  objective:'Step through Ford–Fulkerson, see the residual graph and the minimum cut.',
  keywords:'laboratory ford fulkerson augmenting path residual graph minimum cut capacity',
  slide:true, steps:0, blocks:[
  {t:'eyebrow', text:'Module 6 · Maximum flow'},
  {t:'title', text:'Laboratory {lab} · Maximum flow'},
  {t:'lab', id:'F6'}
]},

/* ---------------------------------------------------------------- code ---- */
{ id:'m6-code-terms', module:'M6', nav:'Code · Graph terms', title:'Graph terms in code',
  objective:'Build graphs in NetworkX and test paths, cycles, trees and conservation.',
  keywords:'code python networkx graph digraph path cycle tree conservation',
  slide:true, steps:0, budget:'a code page: the program prints its own result', blocks:[
  {t:'eyebrow', text:'Module 6 · Graph terms in code'},
  {t:'title', text:'Graph terms in code'},
  {t:'raw', html:()=>CODEBANK.page('m6-code-terms')}
]},
{ id:'m6-code-sp', module:'M6', nav:'Code · Shortest route', title:'Shortest routes in code',
  objective:'Run Dijkstra by hand in Python and compare it with NetworkX.',
  keywords:'code python dijkstra heapq networkx shortest path negative weight',
  slide:true, steps:0, budget:'a code page: the program prints its own result', blocks:[
  {t:'eyebrow', text:'Module 6 · Shortest routes in code'},
  {t:'title', text:'Shortest routes in code'},
  {t:'raw', html:()=>CODEBANK.page('m6-code-sp')}
]},
{ id:'m6-code-mst', module:'M6', nav:'Code · Spanning tree', title:'Spanning trees in code',
  objective:'Run Prim and Kruskal in Python and compare them with NetworkX.',
  keywords:'code python prim kruskal minimum spanning tree networkx',
  slide:true, steps:0, budget:'a code page: the program prints its own result', blocks:[
  {t:'eyebrow', text:'Module 6 · Spanning trees in code'},
  {t:'title', text:'Spanning trees in code'},
  {t:'raw', html:()=>CODEBANK.page('m6-code-mst')}
]},
{ id:'m6-code-flow', module:'M6', nav:'Code · Maximum flow', title:'Maximum flow in code',
  objective:'Run Ford–Fulkerson in Python and compare it with NetworkX.',
  keywords:'code python ford fulkerson augmenting path maximum flow networkx',
  slide:true, steps:0, budget:'a code page: the program prints its own result', blocks:[
  {t:'eyebrow', text:'Module 6 · Maximum flow in code'},
  {t:'title', text:'Maximum flow in code'},
  {t:'raw', html:()=>CODEBANK.page('m6-code-flow')}
]},
{ id:'m6-code-cut', module:'M6', nav:'Code · Minimum cut', title:'Minimum cuts in code',
  objective:'Find a minimum cut from the residual graph and list every cut.',
  keywords:'code python minimum cut residual reachable networkx enumerate cuts',
  slide:true, steps:0, budget:'a code page: the program prints its own result', blocks:[
  {t:'eyebrow', text:'Module 6 · Minimum cuts in code'},
  {t:'title', text:'Minimum cuts in code'},
  {t:'raw', html:()=>CODEBANK.page('m6-code-cut')}
]}

];
window.SCENES_M6 = SC;
})();
