/* ==========================================================================
   Module 6 — Graphs and Network Algorithms.

   Two running examples carry the module. The running graph G7 (7 nodes,
   10 edges, weights are link delays in ms) is used for Dijkstra's algorithm
   and for the minimum spanning tree, so the shortest-path tree and the
   spanning tree can be compared on one drawing. The running network N6
   (6 nodes, 8 arcs, capacities in Gb/s) is used for Ford–Fulkerson and for
   the minimum cut; its fixed path order makes one step undo flow on a
   backward residual arc. Every graph, its layout and the algorithms live in
   NET6 (build/src/76_labs_m6.js), so the slides, tables, laboratories and
   practice questions all read one source.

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
      at:L[0], off:L[1], lcolor:col.ink}, o.st ? o.st(u, v, w, i) || {} : {}); });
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
function kruskalTable(steps){
  const last = steps[steps.length - 1];
  return `<div class="tab-scroll"><table class="tableau sm g6-tab"><thead><tr><th>Order</th><th>Edge</th><th>Weight</th><th>Decision</th></tr></thead><tbody>${
    last.order.map((e, i) => `<tr><th>$${i+1}$</th><td>$\\{${e[0]},${e[1]}\\}$</td><td>$${e[2]}$</td><td>${
      i >= last.k ? 'not needed' : last.edges.some(x => same(x, e[0], e[1])) ? 'kept' : 'skipped: cycle'}</td></tr>`).join('')
  }</tbody></table></div>`;
}

/* ---- flows ---------------------------------------------------------------- */
/* the source side of a cut, as a dashed outline with its capacity */
function cutOf(G, X, cap, o = {}){
  /* a curve drawn across the cut arcs when its points are given, else a
     dotted outline around X */
  if(o.pts) return {pts:o.pts, label:o.label || `u(X,\\bar X)=${cap}`, at:o.at || [o.pts[0][0] + 10, o.pts[0][1] + 12], anchor:'start'};
  const pts = NET.outline(G.nodes, X, o.pad || 46), top = pts.reduce((a, p) => p[1] < a[1] ? p : a, pts[0]);
  return {closed:true, pts, label:o.label || `u(X,\\bar X)=${cap}`, at:o.at || [top[0] + 12, top[1] - 8], anchor:'start'};
}
/* the cuts of the running network and of the worked example, as curves */
const CUTP = {
  s:[[140,14],[118,220],[140,430]],
  sa:[[345,14],[330,170],[200,240],[120,340],[100,432]],
  sab:[[362,14],[362,140],[300,235],[385,330],[385,432]],
  x4:[[388,14],[388,220],[388,432]]
};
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
  arcs.forEach(([u, v, c], i) => { const L = G.lab[key(u, v)], both = f[i] > 0 && f[i] < c;
    const hf = H.some(h => h.i === i && h.fwd), hb = H.some(h => h.i === i && !h.fwd), sg = Math.sign(L[1] || 1);
    if(c - f[i] > 0) edges.push({u, v, dir:true, label:String(c - f[i]), at:L[0], off:both ? -sg*(Math.abs(L[1]) + 16) : L[1], bend:both ? -18*sg : 0,
      color:hf ? col.iterate : col.constraint, lcolor:hf ? col.iterate : col.constraint, width:hf ? 3.4 : 1.8});
    if(f[i] > 0) edges.push({u:v, v:u, dir:true, label:String(f[i]), at:1 - L[0], off:both ? -sg*(Math.abs(L[1]) + 16) : -L[1], bend:both ? -18*sg : 0,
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
  return `<div class="tab-scroll"><table class="tableau sm g6-tab"><thead><tr><th>Arc</th><th>$u$</th><th>$f$</th><th>State</th></tr></thead><tbody>${
    G.arcs.map(([u, v, c], i) => `<tr><th>$(${u},${v})$</th><td>$${c}$</td><td>$${f[i]}$</td><td>${f[i] === c ? 'saturated' : f[i] ? 'used' : 'empty'}</td></tr>`).join('')
  }</tbody></table></div>`;
}

/* ---- the runs of this module, computed once -------------------------------- */
const G7 = D.G7, N6 = D.N6, W6 = D.W6, M6 = D.M6, X4 = D.X4, H5 = D.H5, NEG = D.NEG;
const DJ = NET.dijkstra(nodesOf(G7), G7.edges, 'A');
const DJW = NET.dijkstra(nodesOf(W6), W6.arcs, 'A', {directed:true});
const DJN = NET.dijkstra(nodesOf(NEG), NEG.arcs, 'A', {directed:true});
const PR = NET.prim(nodesOf(G7), G7.edges, 'A');
const KR = NET.kruskal(nodesOf(G7), G7.edges);
const KM = NET.kruskal(nodesOf(M6), M6.edges);
const PATHS = [['s','a','d','c','t'], ['s','a','c','t'], ['s','b','d','t'], ['s','a','c','d','t'], ['s','a','d','t']];
const FF = NET.fordFulkerson(nodesOf(N6), N6.arcs, 's', 't', {paths:PATHS});
const FX = NET.fordFulkerson(nodesOf(X4), X4.arcs, 's', 't', {rule:'bfs'});
/* a feasible flow of value 9: the running network after three paths */
const F3 = FF.steps[3].f;

/* the machine-readable side of a scene: verify/verify_m6.py re-runs each
   model with NetworkX and hand-written Python and checks the stated answer */
const SP = (G, s, t, ans, text, dir) => ({label:'shortest route', model:{kind:'sp', nodes:nodesOf(G), arcs:G.edges || G.arcs, s, t, directed:!!dir}, ans, text:text || {}});
const MST = (G, ans, text) => ({label:'spanning tree', model:{kind:'mst', nodes:nodesOf(G), arcs:G.edges}, ans, text:text || {}});
const FLOW = (G, ans, text, rule) => ({label:'maximum flow', model:{kind:'flow', nodes:nodesOf(G), arcs:G.arcs, s:'s', t:'t', rule}, ans, text:text || {}});
const DJANS = {dist:{A:0, B:3, C:2, D:8, E:10, F:12, G:14}, path:['A','C','B','D','E','G'], len:14, order:['A','C','B','D','E','F','G']};
const WANS = {dist:{A:0, B:3, C:5, D:8, E:12, F:13}, path:['A','B','C','D','F'], len:13, order:['A','B','C','D','E','F']};
const FFANS = {value:11, reach:['a','b','s'], cap:11, paths:PATHS.map((p, i) => [p, [2,3,4,1,1][i]])};
const FXANS = {value:12, reach:['a','b','s'], cap:12, paths:[[['s','b','t'],4],[['s','a','c','t'],5],[['s','b','c','t'],3]]};

/* an edge or arc list as the slides write it: (A,B) 3, ... */
const list = (E, dir) => E.map(([u, v, w]) => dir ? `$(${u},${v})\\,${w}$` : `$\\{${u},${v}\\}\\,${w}$`).join(', ');

/* ---- figures of section 6.1 ------------------------------------------------ */
/* one graph and one digraph side by side */
function figKinds(){
  const L = {A:[40,230], B:[150,105], C:[150,355], D:[275,105], E:[275,355]};
  const nodes = {}, names = {};
  Object.entries(L).forEach(([k, p]) => { nodes[k+'1'] = p; nodes[k+'2'] = [p[0] + 325, p[1]]; names[k+'1'] = k; names[k+'2'] = k; });
  const A = H5.arcs;
  const edges = A.map(([u, v]) => ({u:u+'1', v:v+'1'})).concat(A.map(([u, v]) => ({u:u+'2', v:v+'2', dir:true})));
  return P.graph({w:640, h:440, nodes, names, edges,
    tags:[{node:'A1', label:'\\text{graph: edges}', dx:118, dy:-170}, {node:'A2', label:'\\text{digraph: arcs}', dx:118, dy:-170}],
    aria:'A graph with edges and a digraph with arcs on the same five nodes'});
}
/* a path, a chain and a cycle on the digraph H5 */
const SEQS = [['A','B','D','E'], ['A','B','C','E'], ['C','A','B','C']];
function figSeq(k){
  const col = P.COL, q = SEQS[k];
  const hop = (u, v) => q.some((x, i) => i && ((q[i-1] === u && x === v) || (q[i-1] === v && x === u)));
  const back = (u, v) => q.some((x, i) => i && q[i-1] === v && x === u);
  return draw(H5, {dir:true, nolab:true, st:(u, v) => hop(u, v) ? {color:back(u, v) ? col.iterate : col.flow, width:5, dash:back(u, v) ? '8 5' : null} : {},
    ring:[q[0]], aria:'The sequence ' + q.join(', ') + ' on the digraph'});
}
/* a spanning tree of the running graph that is not the cheapest one */
const SPAN = [['A','B'],['A','C'],['B','D'],['D','E'],['D','F'],['E','G']];
const figSpan = () => draw(G7, {st:(u, v) => SPAN.some(e => same(e, u, v)) ? {width:5} : {color:P.COL.muted, dash:'6 6'}, aria:'A spanning tree of the running graph'});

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
  {t:'grid', cols:3, gap:'24px 28px', items:[
    [{t:'note', kind:'def', head:'6.1 · Graph terms', html:'Edges and arcs, chains and paths, cycles, trees, capacities.'}],
    [{t:'note', kind:'def', head:'6.2 · Shortest route', html:'Dijkstra’s algorithm with labels and a permanent set.'}],
    [{t:'note', kind:'def', head:'6.3 · Spanning tree', html:'The greedy algorithm in the forms of Prim and Kruskal.'}],
    [{t:'note', kind:'def', head:'6.4 · Maximum flow', html:'Residual capacities and the Ford–Fulkerson method.'}],
    [{t:'note', kind:'def', head:'6.5 · Minimum cut', html:'Cuts, their capacity, and the max-flow min-cut theorem.'}],
    [{t:'note', kind:'def', head:'Running examples', html:'A small backbone with link delays, and a network with link capacities.'}]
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
      caption:'The same five nodes joined by edges, which have no direction, and by arcs, which point from one node to another.'}
  ], right:[
    {t:'note', kind:'def', head:'Graph', html:'A graph $G=(V,E)$ is a set of nodes $V$ and a set of links $E$. An edge $\\{i,j\\}$ has no direction. An arc $(i,j)$ runs from $i$ to $j$.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Network', html:'A network is a graph with numbers on its links: a delay, a cost or a capacity. Nodes can be routers, links fibres, and the flow packets.'}]},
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
      caption:'A path follows every arc forwards. The chain $A,B,C,E$ crosses the arc $(E,C)$ against its direction, drawn dashed.'}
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
    {t:'fig', frame:true, grow:true, svg:()=>figSeq(2),
      caption:'The cycle $C,A,B,C$ returns to its first node and uses each link once. It is also a directed cycle.'}
  ], right:[
    {t:'note', kind:'def', head:'Cycle', html:'A chain that returns to its first node and uses no link twice. A cycle gives a second route between its nodes.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Connected graph', html:'A graph is connected when a chain joins every pair of nodes. A network that must survive a link failure needs cycles.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The sequence $A,B,C,B,A$.<div class="nsep"></div>Is it a cycle?',
        ask:{key:'m6-cycle', choices:['Yes','No'], answer:1,
          why:'It uses the links $\\{A,B\\}$ and $\\{B,C\\}$ twice.'}}]}
  ]}
]},

{ id:'m6-tree', module:'M6', nav:'Trees and spanning trees', title:'Trees and spanning trees',
  objective:'Define a tree and a spanning tree and count its edges.',
  keywords:'tree spanning tree acyclic connected n-1 edges unique chain',
  src:'CH6 s.8–11', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 6 · Graph terms'},
  {t:'title', text:'Trees and spanning trees'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figSpan,
      caption:'The thick edges form a spanning tree of the running graph: six edges reach all seven nodes and close no cycle.'}
  ], right:[
    {t:'note', kind:'def', head:'Tree', html:'A connected graph with no cycle. Exactly one chain joins any two of its nodes.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Spanning tree', tex:'n\\ \\text{nodes}\\;\\Rightarrow\\;n-1\\ \\text{edges}',
        note:'A spanning tree uses links of the graph and reaches all its nodes. One edge fewer would disconnect it, one more would close a cycle.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The running graph has $7$ nodes and $10$ edges.<div class="nsep"></div>How many edges does a spanning tree keep?',
        ask:{key:'m6-tree', choices:['$6$','$7$','$10$'], answer:0,
          why:'$n-1=7-1=6$. A seventh edge would close a cycle.'}}]}
  ]}
]},

{ id:'m6-capacity', module:'M6', nav:'Capacities, sources and sinks', title:'Capacities, sources and sinks',
  objective:'Read a flow network: capacities, a source, a sink and conservation of flow.',
  keywords:'capacity source sink flow conservation inflow outflow arc feasible flow',
  src:'CH6 s.12', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 6 · Graph terms'},
  {t:'title', text:'Capacities, sources and sinks'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figFlow(N6, FF, 3, {path:false, aria:'A feasible flow of value 9'}),
      caption:'A feasible flow of value $9$ from $s$ to $t$. Each arc reads $f/u$. A thick arc is saturated: $f=u$.'}
  ], right:[
    {t:'note', kind:'def', head:'Capacity', html:'Arc $(i,j)$ carries a flow $f_{ij}$ with $0\\le f_{ij}\\le u_{ij}$. The source $s$ puts flow in and the sink $t$ takes it out.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Conservation at an inner node $j$', tex:'\\sum_{i:\\,(i,j)\\in E}f_{ij}=\\sum_{k:\\,(j,k)\\in E}f_{jk}',
        note:'What flows into an inner node flows out of it.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:`At node $d$, arc $(a,d)$ brings $${F3[3]}$ and arc $(b,d)$ brings $${F3[4]}$. Arc $(d,c)$ carries $${F3[5]}$.<div class="nsep"></div>What does arc $(d,t)$ carry?`,
        ask:{key:'m6-capacity', choices:['$2$','$4$','$6$'], answer:1,
          why:'Inflow $2+4=6$ must equal outflow, so $(d,t)$ carries $6-2=4$.'}}]}
  ]}
]},

{ id:'m6-ex-terms', module:'M6', nav:'Worked example · reading a digraph', title:'Worked example: reading a digraph',
  objective:'Classify node sequences as paths, chains and cycles.',
  keywords:'worked example path chain cycle digraph spanning tree classify',
  src:'CH6 s.5–9', slide:true, steps:3, blocks:[
  {t:'eyebrow', text:'Module 6 · Worked example'},
  {t:'title', text:'Worked example: reading a digraph'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>draw(H5, {dir:true, nolab:true, aria:'A digraph with six arcs on five nodes'}),
      caption:'The digraph of the example. Read each sequence one link at a time against the arcs.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'Arcs $(A,B)$, $(B,C)$, $(C,A)$, $(B,D)$, $(D,E)$, $(E,C)$.<div class="nsep"></div>Classify $A,B,D,E$ and $A,B,C,E$ and $C,A,B,C$.',
      ask:{key:'m6-ex-terms', q:'Which one is a cycle?', choices:['$A,B,D,E$','$A,B,C,E$','$C,A,B,C$'], answer:2,
        why:'It returns to $C$ along $(C,A)$, $(A,B)$ and $(B,C)$, each used once.'}},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'ok', head:'Solution', html:'$A,B,D,E$ is a path: each arc points forwards. $A,B,C,E$ is a chain only: $(E,C)$ is crossed backwards. $C,A,B,C$ is a cycle.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Check', html:'The digraph is connected. A spanning tree needs $5-1=4$ links, for example $(A,B)$, $(B,C)$, $(B,D)$, $(D,E)$.'}]},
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
    {t:'fig', frame:true, grow:true, svg:()=>draw(G7, {aria:'The running graph with link delays'}),
      caption:'The running graph. Each edge carries its delay in ms. Find the fastest route from $A$ to $G$.'}
  ], right:[
    {t:'note', kind:'def', head:'Shortest route', html:'Each edge has a weight $w_{ij}\\ge 0$, here a delay. The length of a route is the sum of its weights. Find a route of least length from the origin to the destination.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Too many routes', html:'The number of routes grows very fast with the size of a network. Listing them all is not practical, so a method must avoid it.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The route $A,B,D,E,G$.<div class="nsep"></div>What is its length?',
        ask:{key:'m6-sp', choices:['$13$','$15$','$17$'], answer:1,
          why:'$4+5+2+4=15$.'}}]}
  ]}
]},

{ id:'m6-dijkstra', module:'M6', nav:'Dijkstra’s algorithm', title:'Dijkstra’s algorithm',
  objective:'State the steps of Dijkstra’s algorithm and its update rule.',
  keywords:'dijkstra algorithm label permanent tentative update minimum origin',
  src:'CH6 s.15–17', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 6 · Shortest route'},
  {t:'title', text:'Dijkstra’s algorithm'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figDijk(G7, DJ, 1),
      caption:'After step 1: $A$ is permanent with label $0$. Its neighbours $B$ and $C$ hold tentative labels $[4,A]$ and $[2,A]$.'}
  ], right:[
    {t:'note', kind:'def', head:'Method', html:'<ol class="steps"><li>Give the origin the label $0$ and every other node $\\infty$.</li><li>Make the tentative node with the smallest label permanent.</li><li>Update every neighbour of that node.</li><li>Repeat until the destination is permanent.</li></ol>'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Update of a neighbour $j$ of $i$', tex:'d_j\\leftarrow\\min\\big(d_j,\\;d_i+w_{ij}\\big)',
        note:'A label $[d_j,\\,p]$ is a distance and the node $p$ it came from. A permanent label is final and drawn boxed.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'After step 1, $B$ has label $4$ and $C$ has label $2$.<div class="nsep"></div>Which node becomes permanent next?',
        ask:{key:'m6-dijkstra', choices:['$B$','$C$'], answer:1,
          why:'$C$ has the smaller tentative label: $2<4$.'}}]}
  ]}
]},

{ id:'m6-dijk-run', module:'M6', nav:'Dijkstra on the running graph', title:'Dijkstra on the running graph',
  objective:'Run Dijkstra’s algorithm from A, one permanent node a step.',
  keywords:'dijkstra run table labels permanent set step update running graph 14',
  src:'CH6 s.17–22', slide:true, steps:2, checks:[SP(G7, 'A', 'G', DJANS, {path:false})],
  blocks:[
  {t:'eyebrow', text:'Module 6 · Shortest route'},
  {t:'title', text:'Dijkstra on the running graph'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, frames:{labels:DJ.map((S, k) => k ? `step $${k}$: $${S.cur}$ permanent` : 'start')},
      svg:v=>figDijk(G7, DJ, Math.round(v ? v.frame : 0), {t:'G'}),
      caption:'Each step makes one node permanent (boxed, ringed) and updates its neighbours. A tie would go to the node first in the alphabet.'}
  ], right:[
    {t:'body', html:dijTable(DJ, nodesOf(G7))},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'A label can fall', html:'At step 2, $C$ is permanent and $B$ drops from $4$ to $\\min(4,\\,2+1)=3$. The route through $C$ is shorter than the direct edge.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'After step 3, $D$ has label $[8,B]$ and $F$ has $[12,C]$. $E$ and $G$ are still $\\infty$.<div class="nsep"></div>Which node becomes permanent at step 4?',
        ask:{key:'m6-dijk-run', choices:['$D$','$E$','$F$'], answer:0,
          why:'$D$ holds the smallest tentative label, $8$.'}}]}
  ]}
]},

{ id:'m6-dijk-route', module:'M6', nav:'Recovering the route', title:'Recovering the route',
  objective:'Read the shortest route backwards along the predecessors.',
  keywords:'backtrack predecessor route recover shortest path tree length 14',
  src:'CH6 s.23', slide:true, steps:3, checks:[SP(G7, 'A', 'G', DJANS)],
  blocks:[
  {t:'eyebrow', text:'Module 6 · Shortest route'},
  {t:'title', text:'Recovering the route'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figDijk(G7, DJ, DJ.length - 1, {t:'G', noring:true}),
      caption:'All labels are permanent. The thick edges join each node to its predecessor. The shortest route to $G$ is drawn in the flow colour.'}
  ], right:[
    {t:'note', kind:'def', head:'Backtracking', html:'Start at the destination and follow the predecessors back to the origin. The route is $A\\to C\\to B\\to D\\to E\\to G$.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Solution · route and length', tex:'\\begin{aligned}G&\\leftarrow E\\leftarrow D\\leftarrow B\\leftarrow C\\leftarrow A\\\\d_G&=2+1+5+2+4=14\\end{aligned}'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'err', head:'Common error', html:'Reading the route from the order in which nodes became permanent. That order is $A,C,B,D,E,F,G$, and $F$ is not on the route.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'def', head:'Given', html:'$G$ has the permanent label $[14,E]$.<div class="nsep"></div>What is the predecessor of $D$?',
        ask:{key:'m6-dijk-route', choices:['$B$','$C$','$E$'], answer:0,
          why:'$D$ was made permanent with the label $[8,B]$.'}}]}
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

{ id:'m6-ex-sp', module:'M6', nav:'Worked example · a shortest route', title:'Worked example: a shortest route',
  objective:'Run Dijkstra’s algorithm by hand on a directed graph.',
  keywords:'worked example dijkstra directed arcs delay table labels',
  src:'CH6 s.24–25', slide:true, steps:2, checks:[SP(W6, 'A', 'F', WANS, {path:false}, true)],
  blocks:[
  {t:'eyebrow', text:'Module 6 · Worked example'},
  {t:'title', text:'Worked example: a shortest route'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, frames:{labels:DJW.map((S, k) => k ? `step $${k}$: $${S.cur}$ permanent` : 'start')},
      svg:v=>figDijk(W6, DJW, Math.round(v ? v.frame : 0), {dir:true}),
      caption:'Links are one-way arcs, so a node updates only the heads of its outgoing arcs.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:`Arcs with delays in ms: ${list(W6.arcs, true)}.<div class="nsep"></div>Find the shortest route from $A$ to $F$.`,
      ask:{key:'m6-ex-sp', q:'Which node is permanent right after $A$?', choices:['$B$','$C$'], answer:0,
        why:'$B$ has label $3$ and $C$ has $6$.'}},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Method', html:'Every delay is non-negative, so Dijkstra applies. A label is $[d,\\,p]$. A node updates only along its outgoing arcs.'}]},
    {t:'reveal', at:2, items:[
      {t:'body', html:dijTable(DJW, nodesOf(W6))}]}
  ]}
]},

{ id:'m6-ex-sp-b', module:'M6', nav:'Worked example · the route and its check', title:'Worked example: the route and its check',
  objective:'Recover the route, check it and see the effect of a slower link.',
  keywords:'worked example backtrack check route 13 delay change',
  src:'CH6 s.24–25', slide:true, steps:3, checks:[SP(W6, 'A', 'F', WANS, {}, true),
    {label:'slower (D,F)', model:{kind:'sp', nodes:nodesOf(W6), arcs:W6.arcs.map(a => a[0]==='D' && a[1]==='F' ? ['D','F',9] : a), s:'A', t:'F', directed:true},
     ans:{len:15, path:['A','B','C','D','E','F']}, text:{path:false}}],
  blocks:[
  {t:'eyebrow', text:'Module 6 · Worked example'},
  {t:'title', text:'Worked example: the route and its check'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figDijk(W6, DJW, DJW.length - 1, {dir:true, t:'F', noring:true}),
      caption:'The route $A\\to B\\to C\\to D\\to F$ in the flow colour. It uses the arc $(B,C)$, not the direct arc $(A,C)$.'}
  ], right:[
    {t:'eq', label:'Solution · backtracking from $F$', tex:'\\begin{aligned}F&\\leftarrow D\\leftarrow C\\leftarrow B\\leftarrow A\\\\d_F&=3+2+3+5=13\\end{aligned}'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Check', html:'The only other arc into $F$ comes from $E$: $d_E+3=12+3=15>13$. Into $C$, the direct arc gives $6>5=d_C$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'err', head:'Common error', html:'Freezing the first label of $C$, $6$. A tentative label can still fall: $B$ lowers it to $3+2=5$.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'def', head:'Given', html:'The delay of arc $(D,F)$ rises from $5$ to $9$.<div class="nsep"></div>What is the new shortest delay to $F$?',
        ask:{key:'m6-ex-sp-b', choices:['$13$','$15$','$17$'], answer:1,
          why:'Through $E$: $d_E+3=12+3=15$, less than $d_D+9=8+9=17$.'}}]}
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
    {t:'fig', frame:true, grow:true, svg:()=>draw(G7, {aria:'The running graph with edge costs'}),
      caption:'The running graph again. Now each weight is the cost of building that link. Every site must be reached.'}
  ], right:[
    {t:'note', kind:'def', head:'Minimum spanning tree', html:'Choose $n-1$ edges that join all $n$ nodes with the least total weight. The edges chosen form a tree.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Not a shortest route', html:'The tree has the least total weight. It does not give the shortest route between two chosen nodes.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A backbone must link $7$ sites. Each link costs its weight, and every weight is positive.<div class="nsep"></div>How many links does the cheapest design use?',
        ask:{key:'m6-mst', choices:['$6$','$7$'], answer:0,
          why:'A cheapest design keeps no cycle, so it is a spanning tree with $7-1=6$ edges.'}}]}
  ]}
]},

{ id:'m6-prim', module:'M6', nav:'The greedy algorithm', title:'The greedy algorithm',
  objective:'State the greedy (Prim) algorithm for a minimum spanning tree.',
  keywords:'greedy prim algorithm cheapest edge leaving tree solved unsolved',
  src:'CH6 s.29–30', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 6 · Spanning tree'},
  {t:'title', text:'The greedy algorithm'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figTree(G7, PR[1], {prim:true}),
      caption:'Step 1 from $A$: the cheapest edge leaving the tree is $\\{A,C\\}$, weight $2$. Dashed nodes are not yet in the tree.'}
  ], right:[
    {t:'note', kind:'def', head:'Prim’s algorithm', html:'<ol class="steps"><li>Start with any one node as the tree.</li><li>Find the cheapest edge with one end in the tree and one outside.</li><li>Add that edge and its outside node.</li><li>Stop when all $n$ nodes are in the tree.</li></ol>'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Greedy', html:'Each step takes the best choice at hand and never undoes it. For this problem that is enough to reach a minimum spanning tree.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The tree holds $A$ alone. Its edges are $\\{A,B\\}$ of weight $4$ and $\\{A,C\\}$ of weight $2$.<div class="nsep"></div>Which edge is added first?',
        ask:{key:'m6-prim', choices:['$\\{A,B\\}$','$\\{A,C\\}$'], answer:1,
          why:'$\\{A,C\\}$ is cheaper: $2<4$.'}}]}
  ]}
]},

{ id:'m6-prim-run', module:'M6', nav:'Prim on the running graph', title:'Prim on the running graph',
  objective:'Grow a minimum spanning tree from A, one edge a step.',
  keywords:'prim run greedy table tree nodes candidate edges total weight 17',
  src:'CH6 s.30–36', slide:true, steps:2, checks:[MST(G7, {weight:17, edges:[['A','C'],['B','C'],['B','D'],['D','E'],['E','G'],['F','G']], count:1})],
  blocks:[
  {t:'eyebrow', text:'Module 6 · Spanning tree'},
  {t:'title', text:'Prim on the running graph'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, frames:{labels:PR.map((S, k) => k ? `step $${k}$: $\\{${S.add[0]},${S.add[1]}\\}$` : 'start at $A$')},
      svg:v=>figTree(G7, PR[Math.round(v ? v.frame : 0)], {prim:true}),
      caption:'Each step adds the cheapest edge leaving the tree, drawn in the iterate colour. On a tie, the edge whose name comes first is taken.'}
  ], right:[
    {t:'body', html:primTable(PR)},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Solution · total weight', tex:'2+1+5+2+4+3=17'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The tree holds $A,C,B,D$.<div class="nsep"></div>Which edge is added next?',
        ask:{key:'m6-prim-run', choices:['$\\{D,E\\}$','$\\{D,F\\}$','$\\{C,F\\}$'], answer:0,
          why:'The edges leaving the tree weigh $10$, $2$ and $6$. The cheapest is $\\{D,E\\}$.'}}]}
  ]}
]},

{ id:'m6-kruskal', module:'M6', nav:'Kruskal’s algorithm', title:'Kruskal’s algorithm',
  objective:'Build the same tree by taking edges in order of weight.',
  keywords:'kruskal sorted edges cycle skip forest greedy same tree 17',
  src:'CH6 s.29', slide:true, steps:2, checks:[MST(G7, {weight:17, edges:[['A','C'],['B','C'],['B','D'],['D','E'],['E','G'],['F','G']]}, {weight:false})],
  blocks:[
  {t:'eyebrow', text:'Module 6 · Spanning tree'},
  {t:'title', text:'Kruskal’s algorithm'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, frames:{labels:KR.map((S, k) => k ? `edge $${k}$: $\\{${S.add[0]},${S.add[1]}\\}$ ${S.ok ? 'kept' : 'skipped'}` : 'sorted, none kept')},
      svg:v=>figTree(G7, KR[Math.round(v ? v.frame : 0)]),
      caption:'Edges are taken in order of weight. $\\{A,B\\}$ is skipped, drawn dashed, because $A$ and $B$ are already joined through $C$.'}
  ], right:[
    {t:'note', kind:'def', head:'Kruskal’s algorithm', html:'<ol class="steps"><li>Sort the edges by weight.</li><li>Take the next edge. Keep it unless it closes a cycle with the edges kept.</li><li>Stop when $n-1$ edges are kept.</li></ol>'},
    {t:'reveal', at:1, items:[
      {t:'body', html:kruskalTable(KR)}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Kept so far: $\\{B,C\\}$, $\\{A,C\\}$, $\\{D,E\\}$, $\\{F,G\\}$. Next is $\\{A,B\\}$, weight $4$.<div class="nsep"></div>Is it kept?',
        ask:{key:'m6-kruskal', choices:['Yes','No'], answer:1,
          why:'$A$ and $B$ are already joined through $C$, so $\\{A,B\\}$ would close a cycle.'}}]}
  ]}
]},

{ id:'m6-mst-cut', module:'M6', nav:'The cut property', title:'The cut property',
  objective:'See why the greedy choice is safe, and what a tie does.',
  keywords:'cut property greedy correct cheapest crossing edge tie several trees',
  src:'CH6 s.31, s.36', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 6 · Spanning tree'},
  {t:'title', text:'The cut property'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>{ const col = P.COL, X = ['A','B','C'];
      const cross = (u, v) => X.includes(u) !== X.includes(v);
      return draw(G7, {st:(u, v) => same(['B','D'], u, v) ? {color:col.iterate, width:5} : cross(u, v) ? {width:3} : {color:col.muted},
        cut:cutOf(G7, X, 0, {label:'\\{A,B,C\\}', pad:44}), aria:'The nodes A, B, C split from the rest. The edges crossing the split'}); },
      caption:'The nodes split into $\\{A,B,C\\}$ and the rest. Three edges cross the split. The cheapest, $\\{B,D\\}$, is in the iterate colour.'}
  ], right:[
    {t:'note', kind:'def', head:'Cut property', html:'Split the nodes into two groups. A cheapest edge between the groups belongs to some minimum spanning tree. Prim adds exactly such an edge at every step.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Ties', html:'When two edges tie for cheapest, either can be taken. The trees can differ, but their total weight is the same.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The groups $\\{A,B,C\\}$ and $\\{D,E,F,G\\}$.<div class="nsep"></div>Which edge must a minimum spanning tree use?',
        ask:{key:'m6-mst-cut', choices:['$\\{B,D\\}$','$\\{C,D\\}$','$\\{C,F\\}$'], answer:0,
          why:'It is the cheapest edge between the groups: $5<8<10$.'}}]}
  ]}
]},

{ id:'m6-mst-sp', module:'M6', nav:'Spanning tree or shortest routes', title:'Spanning tree or shortest routes',
  objective:'Compare the shortest-path tree and the minimum spanning tree of one graph.',
  keywords:'shortest path tree minimum spanning tree compare total weight 24 17 route',
  src:'CH6 s.28', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 6 · Spanning tree'},
  {t:'title', text:'Spanning tree or shortest routes'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, frames:{labels:['shortest-path tree from $A$','minimum spanning tree']},
      svg:v=>Math.round(v ? v.frame : 0) ? figTree(G7, PR[PR.length - 1], {prim:true, nodim:true})
        : figDijk(G7, DJ, DJ.length - 1, {noring:true}),
      caption:'Two trees on one graph. The first holds a shortest route from $A$ to every node. The second has the least total weight.'}
  ], right:[
    {t:'eq', label:'Total weight', tex:'\\begin{aligned}\\text{shortest-path tree}&:\\ 2+1+5+2+10+4=24\\\\\\text{spanning tree}&:\\ 2+1+5+2+4+3=17\\end{aligned}'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Different goals', html:'The shortest-path tree serves one origin. The spanning tree serves the cost of the whole design.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'In the minimum spanning tree, the route from $A$ to $F$ is $A,C,B,D,E,G,F$.<div class="nsep"></div>How long is it?',
        ask:{key:'m6-mst-sp', choices:['$12$','$17$'], answer:1,
          why:'$2+1+5+2+4+3=17$, against the shortest route of length $12$.'}}]}
  ]}
]},

{ id:'m6-ex-mst', module:'M6', nav:'Worked example · a spanning tree', title:'Worked example: a spanning tree',
  objective:'Find a minimum spanning tree with Kruskal’s algorithm.',
  keywords:'worked example kruskal sorted edges cycle total weight 11',
  src:'CH6 s.37–38', slide:true, steps:2, checks:[MST(M6, {weight:11, edges:[['A','C'],['C','D'],['E','F'],['A','B'],['D','E']], count:2}, {weight:false})],
  blocks:[
  {t:'eyebrow', text:'Module 6 · Worked example'},
  {t:'title', text:'Worked example: a spanning tree'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, frames:{labels:KM.map((S, k) => k ? `edge $${k}$: $\\{${S.add[0]},${S.add[1]}\\}$ ${S.ok ? 'kept' : 'skipped'}` : 'sorted, none kept')},
      svg:v=>figTree(M6, KM[Math.round(v ? v.frame : 0)]),
      caption:'Kruskal on six sites. Each frame examines the next edge in order of weight.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:`Links and their costs: ${list(M6.edges)}.<div class="nsep"></div>Find a cheapest set of links that reaches all six sites.`,
      ask:{key:'m6-ex-mst', q:'Which edge is examined first?', choices:['$\\{A,C\\}$','$\\{C,D\\}$','$\\{E,F\\}$'], answer:0,
        why:'It has the smallest weight, $1$.'}},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Method', html:'Kruskal: sort the edges, keep each one that closes no cycle, stop at $6-1=5$ edges. A tie in weight is taken in name order.'}]},
    {t:'reveal', at:2, items:[
      {t:'body', html:kruskalTable(KM)}]}
  ]}
]},

{ id:'m6-ex-mst-b', module:'M6', nav:'Worked example · the tree and its tie', title:'Worked example: the tree and its tie',
  objective:'Total the tree, check it with Prim and find the second optimal tree.',
  keywords:'worked example tie two minimum spanning trees same weight 11 prim check',
  src:'CH6 s.37–38', slide:true, steps:3, checks:[MST(M6, {weight:11, count:2})],
  blocks:[
  {t:'eyebrow', text:'Module 6 · Worked example'},
  {t:'title', text:'Worked example: the tree and its tie'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figTree(M6, KM[KM.length - 1], {nodim:true}),
      caption:'The tree found by Kruskal: five thick edges, total weight $11$.'}
  ], right:[
    {t:'eq', label:'Solution · total weight', tex:'1+2+2+3+3=11'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Check', html:'Prim from $A$ adds $\\{A,C\\}$, $\\{C,D\\}$, $\\{A,B\\}$, $\\{D,E\\}$, $\\{E,F\\}$: the same five edges and the same weight $11$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'warn', head:'Tie', html:'$\\{B,C\\}$ also weighs $3$. Keeping it instead of $\\{A,B\\}$ gives a second minimum spanning tree of weight $11$.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'def', head:'Given', html:'Prim is run again, starting from $F$.<div class="nsep"></div>What total weight does it find?',
        ask:{key:'m6-ex-mst-b', choices:['$11$','$12$'], answer:0,
          why:'Every minimum spanning tree has the same total weight.'}}]}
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
    {t:'fig', frame:true, grow:true, svg:()=>figFlow(N6, FF, 0, {caps:true, path:false, aria:'The running network with arc capacities'}),
      caption:'The running network. Each arc carries its capacity in Gb/s. How much traffic can go from $s$ to $t$?'}
  ], right:[
    {t:'note', kind:'def', head:'Maximum flow', html:'Send as much flow as possible from $s$ to $t$. Every arc keeps $0\\le f_{ij}\\le u_{ij}$, and every inner node conserves flow.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Value of a flow', tex:'v=\\sum_{j}f_{sj}=\\sum_{i}f_{it}', note:'Everything that leaves $s$ arrives at $t$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The arcs out of $s$ have capacities $8$ and $5$.<div class="nsep"></div>Which number is an upper bound on the flow?',
        ask:{key:'m6-maxflow', choices:['$5$','$8$','$13$'], answer:2,
          why:'All flow leaves $s$ on these two arcs, so $v\\le 8+5=13$.'}}]}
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
      {t:'note', kind:'def', head:'Given', html:'Arc $(a,c)$ has $u=4$ and carries $f=3$.<div class="nsep"></div>What are $r_{ac}$ and $r_{ca}$?',
        ask:{key:'m6-residual', choices:['$1$ and $3$','$3$ and $1$','$1$ and $0$'], answer:0,
          why:'$r_{ac}=4-3=1$ and $r_{ca}=f_{ac}=3$.'}}]}
  ]}
]},

{ id:'m6-ff', module:'M6', nav:'The Ford–Fulkerson method', title:'The Ford–Fulkerson method',
  objective:'State the Ford–Fulkerson method and the bottleneck of a path.',
  keywords:'ford fulkerson augmenting path bottleneck residual update repeat',
  src:'CH6 s.41–42', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 6 · Maximum flow'},
  {t:'title', text:'The Ford–Fulkerson method'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figFlow(N6, FF, 1),
      caption:'Path 1, $s\\to a\\to d\\to c\\to t$, in the iterate colour. Its bottleneck is the arc $(d,c)$, now saturated.'}
  ], right:[
    {t:'note', kind:'def', head:'Method', html:'<ol class="steps"><li>Start with $f=0$ on every arc.</li><li>Find an augmenting path: an $s$–$t$ path with every residual positive.</li><li>Push its bottleneck $\\delta$ along it.</li><li>Update the residuals. Stop when no augmenting path is left.</li></ol>'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Bottleneck', tex:'\\delta=\\min_{(i,j)\\ \\text{on the path}}r_{ij}'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The first path is $s\\to a\\to d\\to c\\to t$ with residuals $8,3,2,5$.<div class="nsep"></div>What is $\\delta$?',
        ask:{key:'m6-ff', choices:['$2$','$3$','$5$'], answer:0,
          why:'The smallest residual on the path is $r_{dc}=2$.'}}]}
  ]}
]},

{ id:'m6-ff-run', module:'M6', nav:'Ford–Fulkerson on the running network', title:'Ford–Fulkerson on the running network',
  objective:'Run Ford–Fulkerson path by path to the maximum flow.',
  keywords:'ford fulkerson run augmenting paths table bottleneck value 11',
  src:'CH6 s.42–48', slide:true, steps:1, checks:[FLOW(N6, FFANS, {cut:false})],
  blocks:[
  {t:'eyebrow', text:'Module 6 · Maximum flow'},
  {t:'title', text:'Ford–Fulkerson on the running network'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, frames:{labels:FF.steps.map((S, k) => k ? `path $${k}$, $\\delta=${S.delta}$` : 'start, $f=0$')},
      svg:v=>figFlow(N6, FF, Math.round(v ? v.frame : 0)),
      caption:'Each frame pushes one augmenting path. Path 4 runs against the arc $(d,c)$, drawn dashed. A thick arc is saturated.'}
  ], right:[
    {t:'body', html:ffTable(N6, FF)},
    {t:'note', kind:'warn', head:'Path order', html:'Any augmenting path may be taken. This order shows every case, including a backward step.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Given', html:'Path 2 is $s\\to a\\to c\\to t$. After path 1 its residuals are $6$, $4$ and $3$.<div class="nsep"></div>How much does path 2 add?',
        ask:{key:'m6-ff-run', choices:['$3$','$4$','$6$'], answer:0,
          why:'$\\delta=\\min(6,4,3)=3$.'}}]}
  ]}
]},

{ id:'m6-ff-back', module:'M6', nav:'Undoing flow on a backward arc', title:'Undoing flow on a backward arc',
  objective:'See how a backward residual arc reroutes flow.',
  keywords:'backward arc residual undo cancel flow reroute stuck forward only 10',
  src:'CH6 s.49', slide:true, steps:3, blocks:[
  {t:'eyebrow', text:'Module 6 · Maximum flow'},
  {t:'title', text:'Undoing flow on a backward arc'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figRes(N6, FF, 3, {hi:4, aria:'Residual graph before path 4'}),
      caption:'The residual graph before path 4. Solid arcs are forward residuals, dashed arcs backward ones. Path 4 is in the iterate colour.'}
  ], right:[
    {t:'note', kind:'def', head:'Backward step', html:'Path 4, $s\\to a\\to c\\to d\\to t$, uses the residual arc $(c,d)$. It exists because arc $(d,c)$ carries $2$.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Effect of $\\delta=1$', tex:'\\begin{aligned}f_{ac}&:\\ 3\\to 4\\\\f_{dc}&:\\ 2\\to 1\\\\f_{dt}&:\\ 4\\to 5\\end{aligned}',
        note:'One unit that went $d\\to c$ now goes $a\\to c$, and frees room at $d$ for $d\\to t$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'err', head:'Common error', html:'Searching only forward arcs. After paths 1 to 3, forward arcs alone reach $10$ and stop, one short of the maximum.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'def', head:'Given', html:'One unit is pushed along the residual arc $(c,d)$.<div class="nsep"></div>What happens to the flow on arc $(d,c)$?',
        ask:{key:'m6-ff-back', choices:['It rises by $1$','It falls by $1$'], answer:1,
          why:'A backward step cancels flow: $f_{dc}$ falls from $2$ to $1$.'}}]}
  ]}
]},

{ id:'m6-ff-final', module:'M6', nav:'The maximum flow', title:'The maximum flow',
  objective:'Read the final flow and check conservation at every node.',
  keywords:'final flow conservation saturated value 11 check node balance',
  src:'CH6 s.47–48', slide:true, steps:2, checks:[FLOW(N6, {value:11}, {})],
  blocks:[
  {t:'eyebrow', text:'Module 6 · Maximum flow'},
  {t:'title', text:'The maximum flow'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figFlow(N6, FF, FF.steps.length - 1, {path:false, aria:'The maximum flow of value 11'}),
      caption:'No augmenting path is left. Each arc reads $f/u$, and thick arcs are saturated.'}
  ], right:[
    {t:'body', html:arcTable(N6, FF.f)},
    {t:'eq', label:'Check · conservation', tex:'\\begin{aligned}a&:\\ 7=4+3 &\\quad b&:\\ 4=4\\\\c&:\\ 4+1=5 &\\quad d&:\\ 3+4=1+6\\end{aligned}'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'ok', head:'Solution', html:'The maximum flow is $11$. It leaves $s$ as $7+4$ and reaches $t$ as $5+6$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The flow leaves $s$ with $7$ on $(s,a)$ and $4$ on $(s,b)$.<div class="nsep"></div>What is its value?',
        ask:{key:'m6-ff-final', choices:['$11$','$13$'], answer:0,
          why:'$7+4=11$. The capacity $8+5=13$ is not reached.'}}]}
  ]}
]},

{ id:'m6-ex-flow', module:'M6', nav:'Worked example · a maximum flow', title:'Worked example: a maximum flow',
  objective:'Find a maximum flow by hand, taking the path with fewest arcs first.',
  keywords:'worked example maximum flow augmenting path fewest arcs breadth first 12',
  src:'CH6 s.50–51', slide:true, steps:2, checks:[FLOW(X4, FXANS, {cut:false}, 'bfs')],
  blocks:[
  {t:'eyebrow', text:'Module 6 · Worked example'},
  {t:'title', text:'Worked example: a maximum flow'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, frames:{labels:FX.steps.map((S, k) => k ? `path $${k}$, $\\delta=${S.delta}$` : 'start, $f=0$')},
      svg:v=>figFlow(X4, FX, Math.round(v ? v.frame : 0)),
      caption:'Each frame pushes the augmenting path with the fewest arcs.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:`Arcs with capacities: ${list(X4.arcs, true)}.<div class="nsep"></div>Find a maximum flow from $s$ to $t$.`,
      ask:{key:'m6-ex-flow', q:'Which path has the fewest arcs?', choices:['$s\\to b\\to t$','$s\\to a\\to c\\to t$'], answer:0,
        why:'It has two arcs. Every other path from $s$ to $t$ has three or more.'}},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Method', html:'Ford–Fulkerson. Take the augmenting path with the fewest arcs, and break a tie in alphabetical order.'}]},
    {t:'reveal', at:2, items:[
      {t:'body', html:ffTable(X4, FX)}]}
  ]}
]},

{ id:'m6-ex-flow-b', module:'M6', nav:'Worked example · the flow and its check', title:'Worked example: the flow and its check',
  objective:'Check the final flow and see the effect of a larger capacity.',
  keywords:'worked example final flow check conservation 12 capacity change 14',
  src:'CH6 s.50–51', slide:true, steps:3, checks:[FLOW(X4, {value:12}),
    {label:'larger (b,t)', model:{kind:'flow', nodes:nodesOf(X4), arcs:X4.arcs.map(a => a[0]==='b' && a[1]==='t' ? ['b','t',6] : a), s:'s', t:'t'}, ans:{value:14}, text:{}}],
  blocks:[
  {t:'eyebrow', text:'Module 6 · Worked example'},
  {t:'title', text:'Worked example: the flow and its check'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figFlow(X4, FX, FX.steps.length - 1, {path:false, aria:'The maximum flow of value 12'}),
      caption:'The final flow. Arc $(a,b)$ is not used.'}
  ], right:[
    {t:'eq', label:'Solution · value', tex:'v=4+5+3=12'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Check', html:'Conservation: at $a$, $5=5$. At $b$, $7=3+4$. At $c$, $5+3=8$. The outflow of $s$ is $5+7=12$, the inflow of $t$ is $4+8=12$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'err', head:'Common error', html:'Adding the capacities along a path instead of taking its bottleneck. A path carries only its smallest residual.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'def', head:'Given', html:'The capacity of $(b,t)$ rises from $4$ to $6$.<div class="nsep"></div>What is the new maximum flow?',
        ask:{key:'m6-ex-flow-b', choices:['$12$','$14$','$16$'], answer:1,
          why:'The arcs out of $\\{s,a,b\\}$ now hold $5+3+6=14$, and the arcs out of $s$ hold $6+8=14$.'}}]}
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
    {t:'fig', frame:true, grow:true, frames:{labels:['$X=\\{s\\}$','$X=\\{s,a\\}$','$X=\\{s,a,b\\}$']},
      svg:v=>{ const k = Math.round(v ? v.frame : 0), X = [['s'], ['s','a'], ['s','a','b']][k], cap = [13, 12, 11][k];
        return figFlow(N6, FF, 0, {caps:true, path:false, cut:cutOf(N6, X, cap, {pts:[CUTP.s, CUTP.sa, CUTP.sab][k]}), aria:'A cut of the running network'}); },
      caption:'Three cuts of the running network. The dashed curve separates $X$, on its left, from $\\bar X$. Its capacity counts the arcs that leave $X$.'}
  ], right:[
    {t:'note', kind:'def', head:'Cut', html:'A cut splits the nodes into a set $X$ that holds $s$ and the rest $\\bar X$ that holds $t$. Every path from $s$ to $t$ crosses it.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Capacity of a cut', tex:'u(X,\\bar X)=\\sum_{i\\in X,\\;j\\in\\bar X}u_{ij}'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'err', head:'Common error', html:'Counting an arc that runs from $\\bar X$ back into $X$. It cannot carry flow towards $t$ across the cut.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'def', head:'Given', html:'Take $X=\\{s,a\\}$.<div class="nsep"></div>What is its capacity?',
        ask:{key:'m6-cut', choices:['$12$','$13$','$15$'], answer:0,
          why:'Arcs $(s,b)$, $(a,c)$ and $(a,d)$ leave $X$: $5+4+3=12$.'}}]}
  ]}
]},

{ id:'m6-mincut', module:'M6', nav:'The max-flow min-cut theorem', title:'The max-flow min-cut theorem',
  objective:'State the theorem and find a minimum cut from the final residual graph.',
  keywords:'max flow min cut theorem reachable residual saturated 11 duality',
  src:'CH6 s.52, s.54', slide:true, steps:2, checks:[FLOW(N6, {value:11, reach:['a','b','s'], cap:11, cutcount:1})],
  blocks:[
  {t:'eyebrow', text:'Module 6 · Minimum cut'},
  {t:'title', text:'The max-flow min-cut theorem'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figFlow(N6, FF, FF.steps.length - 1, {path:false, cut:cutOf(N6, FF.reach, FF.cap, {pts:CUTP.sab}), aria:'The maximum flow and the minimum cut'}),
      caption:'The maximum flow with the minimum cut. The three arcs leaving $X$ are saturated, and their capacities add to the flow value.'}
  ], right:[
    {t:'eq', key:true, result:true, label:'Key result · max-flow min-cut', tex:'\\max\\ v=\\min\\ u(X,\\bar X)',
      note:'Every unit of flow crosses every cut, so no flow exceeds any cut. At the end of Ford–Fulkerson the two are equal.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Finding the minimum cut', html:'<ol class="steps"><li>Run Ford–Fulkerson to the end.</li><li>Mark every node reachable from $s$ along positive residuals: $X=\\{s,a,b\\}$.</li><li>Add the capacities of the arcs leaving $X$: $4+3+4=11$.</li></ol>'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A network has a cut of capacity $9$.<div class="nsep"></div>Can its maximum flow be $10$?',
        ask:{key:'m6-mincut', choices:['Yes','No'], answer:1,
          why:'No flow exceeds the capacity of any cut, so the flow is at most $9$.'}}]}
  ]}
]},

{ id:'m6-ex-cut', module:'M6', nav:'Worked example · a minimum cut', title:'Worked example: a minimum cut',
  objective:'Find a minimum cut from a final residual graph and confirm the theorem.',
  keywords:'worked example minimum cut reachable set residual 12 theorem check',
  src:'CH6 s.53–55', slide:true, steps:3, checks:[FLOW(X4, {value:12, reach:['a','b','s'], cap:12, cutcount:1}, {}, 'bfs')],
  blocks:[
  {t:'eyebrow', text:'Module 6 · Worked example'},
  {t:'title', text:'Worked example: a minimum cut'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figRes(X4, FX, FX.steps.length - 1, {cut:cutOf(X4, FX.reach, FX.cap, {pts:CUTP.x4}), aria:'Final residual graph with the minimum cut'}),
      caption:'The final residual graph of the worked example. From $s$ only $a$ and $b$ can be reached. The dashed curve is the minimum cut.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'The flow of value $12$ found by Ford–Fulkerson.<div class="nsep"></div>Find a minimum cut and confirm the theorem.',
      ask:{key:'m6-ex-cut', q:'Which nodes are reachable from $s$ in the final residual graph?', choices:['$\\{s\\}$','$\\{s,a,b\\}$','$\\{s,a,b,c\\}$'], answer:1,
        why:'$r_{sa}=1$, $r_{sb}=1$ and $r_{ab}=3$, but every residual arc out of $a$ or $b$ towards $c$ or $t$ is $0$.'}},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'ok', head:'Solution', html:'$X=\\{s,a,b\\}$. The arcs $(a,c)$, $(b,c)$ and $(b,t)$ leave it, all saturated: $u(X,\\bar X)=5+3+4=12$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Check', html:'The cut equals the flow value $12$, so both are optimal. A larger cut, $X=\\{s\\}$, holds $6+8=14$.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'err', head:'Common error', html:'Taking every saturated arc as the cut. Arc $(s,a)$ is not saturated, and a set of saturated arcs need not separate $s$ from $t$.'}]}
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
