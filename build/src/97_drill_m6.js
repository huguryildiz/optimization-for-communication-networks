/* ==========================================================================
   Practice questions — Module 6.

   Twelve open-ended questions on graph algorithms. Each is a statement and
   four lettered parts whose point weights sum to 25, and each worked
   solution follows Given, Find, Method, Solution, Check and ends in a
   figure: the shortest-path tree, the spanning tree, the residual graph or
   the final flow with its minimum cut.

   Four question types: a Dijkstra table by hand, a minimum spanning tree by
   Kruskal or Prim, a maximum flow by augmenting paths on residual
   capacities, and a minimum cut checked against the maximum flow.
   The step tables are generated from the data with NET6
   (build/src/76_labs_m6.js). Every number a question or a solution states is
   recomputed independently, by hand-written algorithms and by NetworkX, in
   verify/drills_m6.py.
   ========================================================================== */
(function(){
const P = PLOT, NET = window.NET6;

/* ---- data -------------------------------------------------------------- */
/* 'AB3 AC7' -> [['A','B',3], ['A','C',7]] */
const E = s => s.split(' ').map(t => [t[0], t[1], +t.slice(2)]);
const names = G => Object.keys(G.nodes);
/* a graph: positions, edge list, canvas, and label placements {uv:[at, off]} */
const graph = (nodes, edges, o = {}) => Object.assign({nodes, edges, w:650, h:390, lab:{}}, o);
const L6 = {s:[60,190], a:[230,80], b:[230,300], c:[420,80], d:[420,300], t:[590,190]};
const U6 = {A:[60,190], B:[230,80], C:[230,300], D:[420,80], E:[420,300], F:[590,190]};

/* The machine-readable side of a question, read by verify/drills_m6.py. */
const SP = (G, s, t, ans, dir, text) => ({label:'shortest route', model:{kind:'sp', nodes:names(G), arcs:G.edges, s, t, directed:!!dir}, ans, text:text || {}});
const MST = (G, ans, text) => ({label:'spanning tree', model:{kind:'mst', nodes:names(G), arcs:G.edges}, ans, text:text || {}});
const FLOW = (G, ans, rule, text) => ({label:'maximum flow', model:{kind:'flow', nodes:names(G), arcs:G.edges, s:'s', t:'t', rule}, ans, text:text || {}});
const mod = (G, k, w) => Object.assign({}, G, {edges:G.edges.map(e => e[0] + e[1] === k ? [e[0], e[1], w] : e)});

/* ---- tables -------------------------------------------------------------- */
const tab = (head, rows) => `<div class="tab-scroll"><table class="tableau sm g6-tab"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${
  rows.map(r => `<tr><th>${r[0]}</th>${r.slice(1).map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const lab = (S, x) => S.d[x] === Infinity ? '\\infty' : `${S.d[x]}${S.pred[x] ? ',\\,' + S.pred[x] : ''}`;
/* Dijkstra: one row a step; the label made permanent in that row is boxed */
function dijTab(G, s, dir){
  const steps = NET.dijkstra(names(G), G.edges, s, {directed:dir}), N = names(G);
  return tab(['Step', 'Permanent'].concat(N.map(x => `$${x}$`)), steps.slice(1).map((S, k) => [`$${k+1}$`, `$${S.cur}$`].concat(N.map(x =>
    steps[k].perm.includes(x) ? '' : S.cur === x ? `$\\boxed{${lab(S, x)}}$` : S.d[x] === Infinity ? '$\\infty$' : `$[${lab(S, x)}]$`))));
}
/* Kruskal: every edge in sorted order and the decision taken on it */
function kruTab(G){
  const steps = NET.kruskal(names(G), G.edges), last = steps[steps.length - 1];
  const kept = e => last.edges.some(x => NET.ename(x[0], x[1]) === NET.ename(e[0], e[1]));
  return tab(['Order', 'Edge', 'Weight', 'Decision'], last.order.map((e, i) => [`$${i+1}$`, `$\\{${e[0]},${e[1]}\\}$`, `$${e[2]}$`,
    i >= last.k ? 'not needed' : kept(e) ? 'kept' : 'skipped: cycle']));
}
/* Prim: the tree before each step, the edges leaving it and the one added */
function primTab(G, s){
  const steps = NET.prim(names(G), G.edges, s);
  return tab(['Step', 'Tree nodes', 'Edges leaving the tree', 'Added'], steps.slice(1).map((S, k) => [`$${k+1}$`, `$${steps[k].tree.join(',')}$`,
    `$${S.cand.map(e => e[0] + e[1] + '\\,' + e[2]).join(',\\ ')}$`, `$\\{${S.add[0]},${S.add[1]}\\}\\ ${S.add[2]}$`]));
}
const pathTeX = p => p.join('\\to ');
/* Ford–Fulkerson: path, residuals on it before the push, bottleneck, value */
function ffTab(G, run){
  return tab(['Step', 'Augmenting path', 'Residuals on it', '$\\delta$', 'Value'], run.steps.slice(1).map((S, k) => {
    const r = S.hops.map(h => h.fwd ? G.edges[h.i][2] - S.f[h.i] + S.delta : S.f[h.i] + S.delta);
    return [`$${k+1}$`, `$${pathTeX(S.path)}$`, `$${r.join(',\\,')}$`, `$${S.delta}$`, `$${S.value}$`]; }));
}
/* the final flow on every arc */
function arcTab(G, f){
  return tab(['Arc', '$u$', '$f$', 'State'], G.edges.map(([u, v, c], i) => [`$(${u},${v})$`, `$${c}$`, `$${f[i]}$`,
    f[i] === c ? 'saturated' : f[i] ? 'used' : 'empty']));
}

/* ---- figures --------------------------------------------------------------- */
/* one edge list for PLOT.graph; st(u, v, w, i) styles an edge, lb gives its label */
function edges(G, o){
  const C = P.COL;
  return G.edges.map(([u, v, w], i) => { const L = G.lab[u + v] || [0.5, 16];
    return Object.assign({u, v, dir:!!o.dir, label:o.lb ? o.lb(u, v, w, i) : String(w), at:L[0], off:L[1], lcolor:C.ink}, o.st ? o.st(u, v, w, i) : {}); });
}
/* a tag above a node in the top half, below one in the bottom half */
const tagAt = (G, x, label, color) => ({node:x, label, dx:(G.tagdx || {})[x] || 0, dy:G.nodes[x][1] < G.h / 2 ? -42 : 58, color});
/* the shortest-path tree with final labels, the route to t in the flow role */
function figSP(G, s, t, dir){
  const C = P.COL, steps = NET.dijkstra(names(G), G.edges, s, {directed:dir}), S = steps[steps.length - 1], R = NET.route(S.pred, t);
  const onR = (u, v) => R.some((x, i) => i && ((R[i-1] === u && x === v) || (!dir && R[i-1] === v && x === u)));
  const inT = (u, v) => S.pred[v] === u || (!dir && S.pred[u] === v);
  return P.graph({w:G.w, h:G.h, nodes:G.nodes, edges:edges(G, {dir, st:(u, v) => ({color:onR(u, v) ? C.flow : C.ink,
      width:onR(u, v) ? 5 : inT(u, v) ? 3.4 : 1.8, dash:inT(u, v) || onR(u, v) ? null : '7 6'})}),
    tags:names(G).map(x => tagAt(G, x, `\\boxed{${lab(S, x)}}`, C.ink)), aria:`Shortest routes from ${s}; the route to ${t} is highlighted`});
}
/* the spanning tree thick, the other edges thin and dashed */
function figTree(G, T){
  const C = P.COL, inT = (u, v) => T.some(e => NET.ename(e[0], e[1]) === NET.ename(u, v));
  return P.graph({w:G.w, h:G.h, nodes:G.nodes, edges:edges(G, {st:(u, v) => ({color:inT(u, v) ? C.flow : C.muted,
      lcolor:inT(u, v) ? C.ink : C.muted, width:inT(u, v) ? 5 : 1.8, dash:inT(u, v) ? null : '7 6'})}), aria:'Minimum spanning tree'});
}
/* the flow f/u on each arc, saturated arcs thick, and the cut as a dashed curve */
function figFlow(G, f, cut){
  const C = P.COL;
  return P.graph({w:G.w, h:G.h, nodes:G.nodes, edges:edges(G, {dir:true, lb:(u, v, c, i) => `${f[i]}/${c}`,
      st:(u, v, c, i) => ({color:f[i] > 0 ? C.flow : C.ink, lcolor:f[i] > 0 ? C.flow : C.ink, width:f[i] === c ? 5 : 1.8})}),
    cut, aria:'Final flow on each arc and the minimum cut'});
}
/* the residual graph: room u - f forward (solid), f backward (dashed) */
function figRes(G, f, hi){
  const C = P.COL, out = [];
  G.edges.forEach(([u, v, c], i) => { const L = G.lab[u + v] || [0.5, 16], both = f[i] > 0 && f[i] < c, sg = Math.sign(L[1] || 1);
    const on = (a, b) => hi && hi.some((x, k) => k && hi[k-1] === a && x === b);
    if(c - f[i] > 0) out.push({u, v, dir:true, label:String(c - f[i]), at:L[0], off:both ? -sg*(Math.abs(L[1]) + 16) : L[1], bend:both ? -18*sg : 0,
      color:on(u, v) ? C.iterate : C.constraint, lcolor:on(u, v) ? C.iterate : C.constraint, width:on(u, v) ? 3.4 : 1.8});
    if(f[i] > 0) out.push({u:v, v:u, dir:true, label:String(f[i]), at:1 - L[0], off:both ? -sg*(Math.abs(L[1]) + 16) : -L[1], bend:both ? -18*sg : 0,
      color:on(v, u) ? C.iterate : C.constraint, lcolor:on(v, u) ? C.iterate : C.constraint, width:on(v, u) ? 3.4 : 1.8, dash:'8 5'}); });
  return P.graph({w:G.w, h:G.h, nodes:G.nodes, edges:out, aria:'Residual graph'});
}
const cutLine = (pts, cap, at) => ({pts, label:`u(X,\\bar X)=${cap}`, at:at || [pts[0][0] + 10, pts[0][1] + 12], anchor:'start'});

/* ---- the graphs of the questions --------------------------------------------- */
const Q1 = graph(U6, E('AB3 AC7 BC2 BD6 CD3 CE5 DE1 DF7 EF4'), {lab:{CD:[0.3, 16]}});
const Q2 = graph(U6, E('AB5 AC3 BD2 CB1 CD6 CE7 DE1 DF8 EF4'), {lab:{CD:[0.3, 16]}});
const Q3 = graph({A:[55,190], B:[200,80], D:[200,300], C:[370,80], E:[370,300], F:[530,80], G:[610,260]},
  E('AB2 AD6 BC4 BD3 BE9 CE2 CF7 DE5 EF3 EG8 FG2'), {w:660, lab:{BE:[0.35, 16], EF:[0.65, 16]}});
const Q4 = graph({A:[55,190], B:[200,80], C:[200,300], D:[370,80], E:[370,300], F:[530,80], G:[610,260]},
  E('AB7 AC4 BC5 BD3 CD6 CE8 DE2 DF9 EF6 EG5 FG1'), {w:660, lab:{CD:[0.3, 16], EF:[0.3, 16]}});
const Q5 = graph({A:[60,190], B:[240,70], C:[240,190], D:[240,310], E:[440,130], F:[590,270]},
  E('AB6 AC3 AD8 BC4 BE7 CD5 CE9 DE2 DF6 EF4'), {lab:{AB:[0.5, -16], AD:[0.5, 16], CE:[0.5, 16], DE:[0.4, -16]}});
const Q6 = graph({A:[60,190], B:[240,80], C:[240,300], D:[440,80], E:[440,300]}, E('AB2 AC3 BC4 BD4 CD5 CE6 DE6'), {w:520, lab:{CD:[0.3, 16]}});
const Q7 = graph(L6, E('sa8 sb7 ac4 ad3 bc2 bd4 ct7 dt8'), {lab:{ac:[0.7, 16], bd:[0.7, 16], ad:[0.25, 16], bc:[0.25, -16]}});
const Q8 = graph({s:[60,190], a:[330,70], b:[330,310], t:[600,190]}, E('sa5 sb4 ab3 at3 bt6'));
const Q9 = graph(L6, E('sa9 sb5 ab3 ac4 bd6 cd2 ct7 dt5'), {lab:{ac:[0.74, 16], bd:[0.74, 16], cd:[0.3, 16], dt:[0.75, 16]}});
const Q10 = graph(L6, E('sa10 sb6 ac4 ad5 bd3 cd2 ct8 dt6'), {lab:{ac:[0.74, 25], ad:[0.3, -25], cd:[0.3, 16], dt:[0.75, 25]}});
const Q11 = graph({s:[60,190], a:[250,80], b:[250,300], c:[440,260], t:[610,190]}, E('sa7 sb4 ab2 ac3 bc5 at4 ct6'), {w:670, lab:{ct:[0.3, 16]}});
const Q12 = graph(L6, E('sa9 sb7 ab2 ac5 bd6 cd3 ct6 dt8'), {lab:{ac:[0.7, 16], bd:[0.7, 16]}});

/* runs used in the solutions */
const R7 = NET.fordFulkerson(names(Q7), Q7.edges, 's', 't', {rule:'bfs'});
const P8 = [['s','a','b','t'], ['s','a','t'], ['s','b','t'], ['s','b','a','t']];
const R8 = NET.fordFulkerson(names(Q8), Q8.edges, 's', 't', {paths:P8});
const R9 = NET.fordFulkerson(names(Q9), Q9.edges, 's', 't', {rule:'dfs'});
const R10 = NET.fordFulkerson(names(Q10), Q10.edges, 's', 't', {rule:'bfs'});
const R11 = NET.fordFulkerson(names(Q11), Q11.edges, 's', 't', {rule:'bfs'});
const R12 = NET.fordFulkerson(names(Q12), Q12.edges, 's', 't', {rule:'bfs'});
const F10 = R10.f;

/* ---- the question types --------------------------------------------- */
CONTENT.DRILLTYPES.M6 = [
  { k:'dijk', name:'Shortest routes by Dijkstra’s algorithm',
    asks:'A graph with non-negative weights is given. Run Dijkstra’s algorithm by hand in a label table, read the shortest route back, and say how a change of one weight moves it.',
    method:['Give the origin the tentative label $0$ and every other node $\\infty$. The origin is made permanent first.',
            'At each step make the tentative node with the smallest label permanent, then update each neighbour $j$ with $d_j\\leftarrow\\min(d_j,\\,d_i+w_{ij})$.',
            'Read the route backwards from the destination along the predecessors.'],
    go:'m6-dijkstra' },
  { k:'mst', name:'Minimum spanning tree by Kruskal or Prim',
    asks:'A graph of link costs is given. Build a minimum spanning tree with Kruskal’s or Prim’s algorithm, give its weight, and test a change of one cost.',
    method:['Kruskal: sort the edges by weight and keep each edge that closes no cycle, until $n-1$ edges are kept.',
            'Prim: grow one tree from a start node, adding the cheapest edge with exactly one end in the tree.',
            'An edge outside the tree enters it only when it is cheaper than the heaviest tree edge on the cycle it closes.'],
    go:'m6-kruskal' },
  { k:'aug', name:'Maximum flow by augmenting paths',
    asks:'A network with arc capacities is given. Find a maximum flow by Ford–Fulkerson, writing the residual capacities on every augmenting path.',
    method:['Find a path from $s$ to $t$ on arcs with positive residual capacity: $u_{ij}-f_{ij}$ forwards, $f_{ij}$ backwards.',
            'Push the bottleneck $\\delta$, the smallest residual on the path, and update the flow.',
            'Stop when no augmenting path is left.'],
    go:'m6-ff' },
  { k:'cut', name:'Minimum cut and the max-flow min-cut theorem',
    asks:'A network and a flow are given, or a flow must be found. Find the minimum cut and show that its capacity equals the maximum flow.',
    method:['A cut $(X,\\bar X)$ has $s\\in X$ and $t\\in\\bar X$. Its capacity $u(X,\\bar X)$ adds the arcs from $X$ to $\\bar X$ only.',
            'At the end of Ford–Fulkerson, $X$ is the set of nodes reachable from $s$ along positive residuals.',
            'Every arc out of $X$ is saturated and every arc into $X$ is empty, so the flow value equals $u(X,\\bar X)$.'],
    go:'m6-mincut' }
];

/* ======================================================================
   The questions.
   ====================================================================== */
CONTENT.DRILL = CONTENT.DRILL.concat([

/* ---- A. Dijkstra ------------------------------------------------------ */

{ id:'D6-01', module:'M6', type:'dijk', src:'CH6 s.17–23',
  checks:[SP(Q1, 'A', 'F', {dist:{A:0, B:3, C:5, D:8, E:9, F:13}, path:['A','B','C','D','E','F'], len:13, order:['A','B','C','D','E','F']}),
          SP(mod(Q1, 'CE', 2), 'A', 'F', {len:11, path:['A','B','C','E','F']})],
  stem:'A metro fibre network links six switching sites. Each link is an edge with a delay in ms: $\\{A,B\\}\\,3$, $\\{A,C\\}\\,7$, $\\{B,C\\}\\,2$, $\\{B,D\\}\\,6$, $\\{C,D\\}\\,3$, $\\{C,E\\}\\,5$, $\\{D,E\\}\\,1$, $\\{D,F\\}\\,7$, $\\{E,F\\}\\,4$.',
  parts:['(9 points) Run Dijkstra’s algorithm from $A$. Give the label table, one row a step.',
         '(6 points) Give the shortest route from $A$ to $F$ and its delay.',
         '(5 points) Which edges are on no shortest route from $A$?',
         '(5 points) The delay of $\\{C,E\\}$ falls from $5$ to $2$. Find the new shortest route to $F$ and its delay.'],
  sol:'<b>Given.</b> An undirected graph on $A,\\dots,F$ with the nine delays above, all non-negative. Origin $A$, destination $F$.<br>'
     +'<b>Find.</b> The label table, the route to $F$, the unused edges, and the route after $w_{CE}=2$.<br>'
     +'<b>Method.</b> Every weight is non-negative, so Dijkstra’s algorithm applies. A label $[d,p]$ holds the best delay found so far and the node before. The smallest tentative label is final, because any other route must pass a node with a label at least as large.<br>'
     +'<b>Solution — (a).</b> Step 1 makes $A$ permanent and labels $B$ with $0+3=3$ and $C$ with $0+7=7$. Step 2 makes $B$ permanent, since $3<7$. Through $B$, $C$ gets $3+2=5<7$ and $D$ gets $3+6=9$. Step 3 makes $C$ permanent with $5$. Through $C$, $D$ gets $5+3=8<9$ and $E$ gets $5+5=10$. Step 4 makes $D$ permanent with $8$. Through $D$, $E$ gets $8+1=9<10$ and $F$ gets $8+7=15$. Step 5 makes $E$ permanent with $9$, and $F$ gets $9+4=13<15$. Step 6 makes $F$ permanent with $13$.'
     +dijTab(Q1, 'A')
     +'<b>Solution — (b).</b> Back from $F$: $F\\leftarrow E\\leftarrow D\\leftarrow C\\leftarrow B\\leftarrow A$. The route is $A\\to B\\to C\\to D\\to E\\to F$, with delay $3+2+3+1+4=13$ ms.<br>'
     +'<b>Solution — (c).</b> The predecessors give the tree edges $\\{A,B\\}$, $\\{B,C\\}$, $\\{C,D\\}$, $\\{D,E\\}$ and $\\{E,F\\}$. The edges $\\{A,C\\}$, $\\{B,D\\}$, $\\{C,E\\}$ and $\\{D,F\\}$ are on no shortest route from $A$.<br>'
     +'<b>Solution — (d).</b> Steps 1 to 3 are unchanged: $B=3$, $C=5$. Through $C$, $E$ now gets $5+2=7$ and $D$ gets $8$. Step 4 makes $E$ permanent with $7<8$, and $F$ gets $7+4=11$. Through $E$, $D$ would get $7+1=8$, which is not smaller than $8$. Step 5 makes $D$ permanent with $8$. Through $D$, $F$ would get $15>11$. The new route is $A\\to B\\to C\\to E\\to F$ with delay $3+2+2+4=11$ ms.<br>'
     +'<b>Check.</b> The other routes to $F$ in the original graph: $A\\to B\\to C\\to E\\to F$ gives $3+2+5+4=14$, $A\\to B\\to D\\to F$ gives $3+6+7=16$, $A\\to C\\to D\\to E\\to F$ gives $7+3+1+4=15$. All exceed $13$.',
  err:'Making a node permanent as soon as it gets a label. $C$ is first labelled $7$, but the route through $B$ gives $5$. Only the smallest tentative label is final.',
  figSol:()=>figSP(Q1, 'A', 'F') },

{ id:'D6-02', module:'M6', type:'dijk', src:'CH6 s.24–25',
  checks:[SP(Q2, 'A', 'F', {dist:{A:0, B:4, C:3, D:6, E:7, F:11}, path:['A','C','B','D','E','F'], len:11, order:['A','C','B','D','E','F']}, true),
          {label:'(d) without (C,B)', model:{kind:'sp', nodes:names(Q2), arcs:Q2.edges.filter(e => e[0] + e[1] !== 'CB'), s:'A', t:'F', directed:true},
           ans:{len:12, path:['A','B','D','E','F']}, text:{}}],
  stem:'A data-centre fabric has one-way links. Each arc carries a delay in µs: $(A,B)\\,5$, $(A,C)\\,3$, $(B,D)\\,2$, $(C,B)\\,1$, $(C,D)\\,6$, $(C,E)\\,7$, $(D,E)\\,1$, $(D,F)\\,8$, $(E,F)\\,4$.',
  parts:['(9 points) Run Dijkstra’s algorithm from $A$ on the arcs. Give the label table.',
         '(6 points) Give the shortest route from $A$ to $F$ and its delay.',
         '(5 points) The arc $(A,B)$ goes straight to $B$. Why is it not on the shortest route to $B$?',
         '(5 points) The arc $(C,B)$ fails. Find the new shortest route to $F$ and its delay.'],
  sol:'<b>Given.</b> A directed network on $A,\\dots,F$ with nine arcs and non-negative delays. Origin $A$, destination $F$.<br>'
     +'<b>Find.</b> The label table, the route to $F$, the reason $(A,B)$ is unused, and the route without $(C,B)$.<br>'
     +'<b>Method.</b> Dijkstra’s algorithm on a directed network updates only the heads of arcs that leave the new permanent node. All delays are non-negative, so it applies.<br>'
     +'<b>Solution — (a).</b> Step 1 makes $A$ permanent: $B$ gets $5$ and $C$ gets $3$. Step 2 makes $C$ permanent, since $3<5$. Along its arcs, $B$ gets $3+1=4<5$, $D$ gets $3+6=9$ and $E$ gets $3+7=10$. Step 3 makes $B$ permanent with $4$. $D$ gets $4+2=6<9$. Step 4 makes $D$ permanent with $6$. $E$ gets $6+1=7<10$ and $F$ gets $6+8=14$. Step 5 makes $E$ permanent with $7$. $F$ gets $7+4=11<14$. Step 6 makes $F$ permanent with $11$.'
     +dijTab(Q2, 'A', true)
     +'<b>Solution — (b).</b> Back from $F$: $F\\leftarrow E\\leftarrow D\\leftarrow B\\leftarrow C\\leftarrow A$. The route is $A\\to C\\to B\\to D\\to E\\to F$, with delay $3+1+2+1+4=11$ µs.<br>'
     +'<b>Solution — (c).</b> The detour through $C$ reaches $B$ in $3+1=4$ µs, less than the direct $5$. A direct arc is not always the shortest route.<br>'
     +'<b>Solution — (d).</b> Without $(C,B)$, step 2 makes $C$ permanent with $3$, and $D$ gets $9$, $E$ gets $10$. Step 3 makes $B$ permanent with $5$. $D$ gets $5+2=7<9$. Step 4 makes $D$ permanent with $7$. $E$ gets $7+1=8<10$ and $F$ gets $7+8=15$. Step 5 makes $E$ permanent with $8$. $F$ gets $8+4=12<15$. The new route is $A\\to B\\to D\\to E\\to F$ with delay $5+2+1+4=12$ µs.<br>'
     +'<b>Check.</b> Each label equals the smallest of its in-arcs: $d_F=\\min(d_D+8,\\,d_E+4)=\\min(14,\\,11)=11$, $d_E=\\min(d_C+7,\\,d_D+1)=\\min(10,\\,7)=7$, $d_D=\\min(d_B+2,\\,d_C+6)=\\min(6,\\,9)=6$.',
  err:'Following an arc against its direction. $(D,E)$ leads from $D$ to $E$ only, so $D$ cannot be reached from $E$ along it.',
  figSol:()=>figSP(Q2, 'A', 'F', true) },

{ id:'D6-03', module:'M6', type:'dijk', src:'CH6 s.17–23',
  checks:[SP(Q3, 'A', 'G', {dist:{A:0, B:2, C:6, D:5, E:8, F:11, G:13}, path:['A','B','C','E','F','G'], len:13, order:['A','B','D','C','E','F','G']})],
  stem:'A campus backbone joins seven buildings. Each edge carries a delay in ms: $\\{A,B\\}\\,2$, $\\{A,D\\}\\,6$, $\\{B,C\\}\\,4$, $\\{B,D\\}\\,3$, $\\{B,E\\}\\,9$, $\\{C,E\\}\\,2$, $\\{C,F\\}\\,7$, $\\{D,E\\}\\,5$, $\\{E,F\\}\\,3$, $\\{E,G\\}\\,8$, $\\{F,G\\}\\,2$.',
  parts:['(9 points) Run Dijkstra’s algorithm from $A$. Give the label table.',
         '(6 points) Give the shortest route from $A$ to $G$ and its delay.',
         '(5 points) List the edges of the shortest-path tree from $A$ and their total weight.',
         '(5 points) Only the delay of $\\{D,E\\}$ changes. For which values does $D$ become the predecessor of $E$?'],
  sol:'<b>Given.</b> An undirected graph on $A,\\dots,G$ with eleven non-negative delays. Origin $A$, destination $G$.<br>'
     +'<b>Find.</b> The label table, the route to $G$, the shortest-path tree and its weight, and the range of $w_{DE}$.<br>'
     +'<b>Method.</b> Dijkstra’s algorithm from $A$. The predecessors of all nodes form the shortest-path tree.<br>'
     +'<b>Solution — (a).</b> Step 1 makes $A$ permanent: $B$ gets $2$, $D$ gets $6$. Step 2 makes $B$ permanent. $C$ gets $2+4=6$, $D$ gets $2+3=5<6$, $E$ gets $2+9=11$. Step 3 makes $D$ permanent with $5<6$. $E$ gets $5+5=10<11$. Step 4 makes $C$ permanent with $6$. $E$ gets $6+2=8<10$ and $F$ gets $6+7=13$. Step 5 makes $E$ permanent with $8$. $F$ gets $8+3=11<13$ and $G$ gets $8+8=16$. Step 6 makes $F$ permanent with $11$. $G$ gets $11+2=13<16$. Step 7 makes $G$ permanent with $13$.'
     +dijTab(Q3, 'A')
     +'<b>Solution — (b).</b> Back from $G$: $G\\leftarrow F\\leftarrow E\\leftarrow C\\leftarrow B\\leftarrow A$. The route is $A\\to B\\to C\\to E\\to F\\to G$, with delay $2+4+2+3+2=13$ ms.<br>'
     +'<b>Solution — (c).</b> The predecessors give $\\{A,B\\}$, $\\{B,C\\}$, $\\{B,D\\}$, $\\{C,E\\}$, $\\{E,F\\}$, $\\{F,G\\}$. Their total weight is $2+4+3+2+3+2=16$.<br>'
     +'<b>Solution — (d).</b> The other labels do not depend on $w_{DE}$ before $E$ is reached: $d_D=5$ and the route through $C$ gives $8$. $D$ becomes the predecessor when'
     +'$$\\begin{aligned}d_D+w_{DE}&<d_C+w_{CE}\\\\5+w_{DE}&<8\\\\w_{DE}&<3\\end{aligned}$$'
     +'At $w_{DE}=3$ the two routes tie at $8$.<br>'
     +'<b>Check.</b> The route $A\\to B\\to D\\to E\\to F\\to G$ gives $2+3+5+3+2=15>13$, and $A\\to B\\to C\\to F\\to G$ gives $2+4+7+2=15>13$.',
  err:'Taking the edge of least weight out of the current node. The next permanent node is the one with the smallest total label, not the one behind the cheapest edge.',
  figSol:()=>figSP(Q3, 'A', 'G') },

/* ---- B. Minimum spanning tree ------------------------------------------ */

{ id:'D6-04', module:'M6', type:'mst', src:'CH6 s.30–38',
  checks:[MST(Q4, {weight:20, edges:[['F','G'],['D','E'],['B','D'],['A','C'],['B','C'],['E','G']], count:1}),
          MST(mod(Q4, 'CD', 4), {weight:19, count:1})],
  stem:'Seven base stations are to be joined by fibre. The cost of each possible link, in units of 10k: $\\{A,B\\}\\,7$, $\\{A,C\\}\\,4$, $\\{B,C\\}\\,5$, $\\{B,D\\}\\,3$, $\\{C,D\\}\\,6$, $\\{C,E\\}\\,8$, $\\{D,E\\}\\,2$, $\\{D,F\\}\\,9$, $\\{E,F\\}\\,6$, $\\{E,G\\}\\,5$, $\\{F,G\\}\\,1$.',
  parts:['(9 points) Run Kruskal’s algorithm. Give every edge in order with the decision taken.',
         '(6 points) Give the minimum spanning tree and its cost.',
         '(5 points) Which cycle would $\\{C,D\\}$ close, and why is it rejected?',
         '(5 points) For which costs of $\\{C,D\\}$ does it enter the tree? Give the tree cost at $w_{CD}=4$.'],
  sol:'<b>Given.</b> An undirected graph on seven nodes with eleven edge costs.<br>'
     +'<b>Find.</b> The Kruskal run, the tree and its cost, the cycle of $\\{C,D\\}$, and the range of $w_{CD}$.<br>'
     +'<b>Method.</b> Kruskal’s algorithm takes the edges cheapest first and keeps an edge unless it closes a cycle. A tree on $7$ nodes has $7-1=6$ edges, so it stops at six. A tie in cost is taken in name order.<br>'
     +'<b>Solution — (a).</b> $\\{F,G\\}\\,1$, $\\{D,E\\}\\,2$, $\\{B,D\\}\\,3$ and $\\{A,C\\}\\,4$ join separate parts and are kept. $\\{B,C\\}\\,5$ joins $\\{A,C\\}$ to $\\{B,D,E\\}$ and is kept. $\\{E,G\\}\\,5$ joins that part to $\\{F,G\\}$ and is kept. Six edges are kept, so the run stops.'
     +kruTab(Q4)
     +'<b>Solution — (b).</b> The tree is $\\{F,G\\}$, $\\{D,E\\}$, $\\{B,D\\}$, $\\{A,C\\}$, $\\{B,C\\}$, $\\{E,G\\}$, with cost $1+2+3+4+5+5=20$.<br>'
     +'<b>Solution — (c).</b> In the tree, $C$ and $D$ are joined by $C\\to B\\to D$. Adding $\\{C,D\\}$ closes the cycle $C,B,D,C$. Its cost $6$ is the largest on that cycle, since $5<6$ and $3<6$, so it is never cheaper to use it.<br>'
     +'<b>Solution — (d).</b> $\\{C,D\\}$ enters when it is cheaper than the heaviest tree edge on its cycle, $\\{B,C\\}$ with cost $5$. So $w_{CD}<5$. At $w_{CD}=5$ there is a tie. At $w_{CD}=4$ it replaces $\\{B,C\\}$:'
     +'$$20-5+4=19$$'
     +'<b>Check.</b> The tree has $6$ edges, reaches all seven nodes, and has no cycle. Each edge left out closes a cycle on which it is the heaviest: $\\{E,F\\}\\,6$ closes $E,G,F$ with $5$ and $1$.',
  err:'Rejecting an edge because it touches a node already in the tree. Kruskal rejects an edge only when both ends are already in the same part.',
  figSol:()=>figTree(Q4, [['F','G'],['D','E'],['B','D'],['A','C'],['B','C'],['E','G']]) },

{ id:'D6-05', module:'M6', type:'mst', src:'CH6 s.30–36',
  checks:[MST(Q5, {weight:18, edges:[['A','C'],['B','C'],['C','D'],['D','E'],['E','F']], count:1}),
          MST(Object.assign({}, Q5, {edges:Q5.edges.concat([['B','F',3]])}), {weight:16, edges:[['A','C'],['B','C'],['B','F'],['D','E'],['E','F']]})],
  stem:'Six radio masts must be linked into one backhaul network. Link costs: $\\{A,B\\}\\,6$, $\\{A,C\\}\\,3$, $\\{A,D\\}\\,8$, $\\{B,C\\}\\,4$, $\\{B,E\\}\\,7$, $\\{C,D\\}\\,5$, $\\{C,E\\}\\,9$, $\\{D,E\\}\\,2$, $\\{D,F\\}\\,6$, $\\{E,F\\}\\,4$.',
  parts:['(9 points) Run Prim’s algorithm from $A$. At each step list the edges that leave the tree.',
         '(6 points) Give the tree and its cost.',
         '(5 points) Run Kruskal’s algorithm. Does it give the same tree?',
         '(5 points) A new link $\\{B,F\\}$ with cost $3$ is offered. Find the new minimum tree and its cost.'],
  sol:'<b>Given.</b> An undirected graph on $A,\\dots,F$ with ten link costs. Prim starts at $A$.<br>'
     +'<b>Find.</b> The Prim run, the tree and its cost, a Kruskal check, and the tree with $\\{B,F\\}$.<br>'
     +'<b>Method.</b> Prim grows one tree and adds the cheapest edge with exactly one end in it. An edge with both ends in the tree would close a cycle, so it is not a candidate.<br>'
     +'<b>Solution — (a).</b> From $\\{A\\}$ the candidates are $6$, $3$, $8$. Add $\\{A,C\\}\\,3$. From $\\{A,C\\}$ the cheapest is $\\{B,C\\}\\,4$. From $\\{A,B,C\\}$ the cheapest is $\\{C,D\\}\\,5$. From $\\{A,B,C,D\\}$ it is $\\{D,E\\}\\,2$. From $\\{A,B,C,D,E\\}$ the candidates are $\\{D,F\\}\\,6$ and $\\{E,F\\}\\,4$. Add $\\{E,F\\}$.'
     +primTab(Q5, 'A')
     +'<b>Solution — (b).</b> The tree is $\\{A,C\\}$, $\\{B,C\\}$, $\\{C,D\\}$, $\\{D,E\\}$, $\\{E,F\\}$, with cost $3+4+5+2+4=18$.<br>'
     +'<b>Solution — (c).</b> Kruskal keeps $\\{D,E\\}\\,2$, $\\{A,C\\}\\,3$, $\\{B,C\\}\\,4$, $\\{E,F\\}\\,4$, then $\\{C,D\\}\\,5$, which joins $\\{A,B,C\\}$ to $\\{D,E,F\\}$. The tree is the same, found in another order.<br>'
     +'<b>Solution — (d).</b> In the tree, $B$ and $F$ are joined by $B\\to C\\to D\\to E\\to F$ with costs $4$, $5$, $2$, $4$. The heaviest is $\\{C,D\\}\\,5>3$, so $\\{B,F\\}$ replaces it:'
     +'$$18-5+3=16$$'
     +'The new tree is $\\{A,C\\}$, $\\{B,C\\}$, $\\{B,F\\}$, $\\{D,E\\}$, $\\{E,F\\}$.<br>'
     +'<b>Check.</b> Kruskal with $\\{B,F\\}$: $\\{D,E\\}\\,2$, $\\{A,C\\}\\,3$, $\\{B,F\\}\\,3$, $\\{B,C\\}\\,4$, $\\{E,F\\}\\,4$ are all kept, with total $2+3+3+4+4=16$.',
  err:'Adding the cheapest edge out of the last node added. Prim takes the cheapest edge out of the whole tree.',
  figSol:()=>figTree(Q5, [['A','C'],['B','C'],['C','D'],['D','E'],['E','F']]) },

{ id:'D6-06', module:'M6', type:'mst', src:'CH6 s.37–38',
  checks:[MST(Q6, {weight:15, edges:[['A','B'],['A','C'],['B','D'],['C','E']], count:2}),
          MST(mod(Q6, 'DE', 7), {weight:15, count:1}, {weight:false})],
  stem:'Five sensor gateways are to be wired together. Wiring costs: $\\{A,B\\}\\,2$, $\\{A,C\\}\\,3$, $\\{B,C\\}\\,4$, $\\{B,D\\}\\,4$, $\\{C,D\\}\\,5$, $\\{C,E\\}\\,6$, $\\{D,E\\}\\,6$.',
  parts:['(8 points) Run Kruskal’s algorithm, taking a tie in name order. Give the tree and its cost.',
         '(6 points) Give a second minimum spanning tree.',
         '(6 points) How many minimum spanning trees are there? Explain.',
         '(5 points) The cost of $\\{D,E\\}$ rises to $7$. How many minimum spanning trees are there now, and what do they cost?'],
  sol:'<b>Given.</b> An undirected graph on $A,\\dots,E$ with seven wiring costs, two of them tied at $4$ and two at $6$.<br>'
     +'<b>Find.</b> A minimum tree, a second one, their number, and the number after the change.<br>'
     +'<b>Method.</b> Kruskal with ties in name order. Two minimum trees differ only where a tie lets one edge replace another of equal cost.<br>'
     +'<b>Solution — (a).</b> $\\{A,B\\}\\,2$ and $\\{A,C\\}\\,3$ are kept. $\\{B,C\\}\\,4$ closes $A,B,C$ and is skipped. $\\{B,D\\}\\,4$ is kept. $\\{C,D\\}\\,5$ closes $B,D,C,A$ and is skipped. $\\{C,E\\}\\,6$ is kept, which gives $5-1=4$ edges.'
     +kruTab(Q6)
     +'The tree is $\\{A,B\\}$, $\\{A,C\\}$, $\\{B,D\\}$, $\\{C,E\\}$, with cost $2+3+4+6=15$.<br>'
     +'<b>Solution — (b).</b> Replace $\\{C,E\\}$ by $\\{D,E\\}$, also of cost $6$: $\\{A,B\\}$, $\\{A,C\\}$, $\\{B,D\\}$, $\\{D,E\\}$, cost $2+3+4+6=15$.<br>'
     +'<b>Solution — (c).</b> Two. $E$ has only the edges $\\{C,E\\}$ and $\\{D,E\\}$, both of cost $6$, and a tree uses exactly one of them. The rest is forced: $\\{A,B\\}$ and $\\{A,C\\}$ are the two cheapest edges, and $D$ is reached most cheaply by $\\{B,D\\}\\,4$, since $\\{B,C\\}$ would close a cycle.<br>'
     +'<b>Solution — (d).</b> With $w_{DE}=7$ the edge $\\{C,E\\}\\,6$ is strictly cheaper, so only the tree of (a) remains. There is one minimum tree, still of cost $15$.<br>'
     +'<b>Check.</b> Both trees have $4$ edges and reach all five nodes. Every minimum spanning tree of one graph has the same total: $15$ in both.',
  err:'Reporting the tree as unique because Kruskal returned one. A tie in cost can give another tree of the same total.',
  figSol:()=>figTree(Q6, [['A','B'],['A','C'],['B','D'],['C','E']]) },

/* ---- C. Maximum flow by augmenting paths ---------------------------------- */

{ id:'D6-07', module:'M6', type:'aug', src:'CH6 s.42–51',
  checks:[FLOW(Q7, {value:13, paths:[[['s','a','c','t'],4],[['s','a','d','t'],3],[['s','b','c','t'],2],[['s','b','d','t'],4]], reach:['a','b','s'], cap:13}, 'bfs'),
          FLOW(mod(Q7, 'sa', 10), {value:13}, undefined)],
  stem:'A content network sends video from a server $s$ to a viewer cluster $t$ through four routers. Arc capacities in Gb/s: $(s,a)\\,8$, $(s,b)\\,7$, $(a,c)\\,4$, $(a,d)\\,3$, $(b,c)\\,2$, $(b,d)\\,4$, $(c,t)\\,7$, $(d,t)\\,8$.',
  parts:['(9 points) Find a maximum flow by Ford–Fulkerson. Take the augmenting path with the fewest arcs, a tie in alphabetical order, and give the residuals on each path.',
         '(6 points) Give the flow on every arc and check conservation at $a$, $b$, $c$ and $d$.',
         '(5 points) Show that no augmenting path is left.',
         '(5 points) The capacity of $(s,a)$ is raised to $10$. Does the maximum flow change?'],
  sol:'<b>Given.</b> A network on $s,a,b,c,d,t$ with eight arc capacities.<br>'
     +'<b>Find.</b> The augmenting paths, the final flow, proof that it is maximum, and the effect of $u_{sa}=10$.<br>'
     +'<b>Method.</b> Ford–Fulkerson. On a path, a forward arc offers $r_{ij}=u_{ij}-f_{ij}$ and a backward arc offers $f_{ji}$. The path adds its bottleneck $\\delta$, the smallest residual on it.<br>'
     +'<b>Solution — (a).</b> No path has two arcs, so all four paths of three arcs are taken in alphabetical order. Path 1, $s\\to a\\to c\\to t$: residuals $8,4,7$, so $\\delta=4$. Path 2, $s\\to a\\to d\\to t$: $r_{sa}=8-4=4$, then $3$ and $8$, so $\\delta=3$. Path 3, $s\\to b\\to c\\to t$: $7$, $2$, and $r_{ct}=7-4=3$, so $\\delta=2$. Path 4, $s\\to b\\to d\\to t$: $r_{sb}=7-2=5$, $4$, $r_{dt}=8-3=5$, so $\\delta=4$.'
     +ffTab(Q7, R7)
     +'The value is $4+3+2+4=13$.<br>'
     +'<b>Solution — (b).</b>'
     +arcTab(Q7, R7.f)
     +'$$\\begin{aligned}a&:\\ 7=4+3\\\\b&:\\ 6=2+4\\\\c&:\\ 4+2=6\\\\d&:\\ 3+4=7\\end{aligned}$$'
     +'<b>Solution — (c).</b> From $s$, the residuals $r_{sa}=1$ and $r_{sb}=1$ reach $a$ and $b$. Every arc out of $a$ and $b$ is saturated: $(a,c)$, $(a,d)$, $(b,c)$, $(b,d)$. No arc carries flow into $a$ or $b$ from $c$ or $d$, so no backward step leaves them either. $t$ cannot be reached.<br>'
     +'<b>Solution — (d).</b> No. The reachable set $X=\\{s,a,b\\}$ gives the cut'
     +'$$u(X,\\bar X)=u_{ac}+u_{ad}+u_{bc}+u_{bd}=4+3+2+4=13$$'
     +'The arc $(s,a)$ is not in this cut, so raising $u_{sa}$ leaves the cut at $13$. The maximum flow stays $13$.<br>'
     +'<b>Check.</b> The flow leaves $s$ as $7+6=13$ and reaches $t$ as $6+7=13$. No arc carries more than its capacity.',
  err:'Taking the largest capacity on the path as $\\delta$. The path can carry only what its narrowest arc allows: the smallest residual.',
  figSol:()=>figFlow(Q7, R7.f, cutLine([[316,14],[316,376]], 13)) },

{ id:'D6-08', module:'M6', type:'aug', src:'CH6 s.44–47',
  checks:[FLOW(Q8, {value:9, paths:[[['s','a','b','t'],3],[['s','a','t'],2],[['s','b','t'],3],[['s','b','a','t'],1]], cutcount:2})],
  stem:'A relay network carries data from $s$ to $t$. Arc capacities in Mb/s: $(s,a)\\,5$, $(s,b)\\,4$, $(a,b)\\,3$, $(a,t)\\,3$, $(b,t)\\,6$. The paths are pushed in a fixed order: first $s\\to a\\to b\\to t$, then $s\\to a\\to t$, then $s\\to b\\to t$.',
  parts:['(8 points) Push the three paths in order. Give the residuals on each and its bottleneck.',
         '(6 points) Show that after these paths no path of forward arcs is left.',
         '(6 points) Draw the residual graph and find an augmenting path that uses a backward arc. Push it.',
         '(5 points) Show that the final flow is maximum.'],
  sol:'<b>Given.</b> A network on $s,a,b,t$ with five arcs, and three paths in a fixed order.<br>'
     +'<b>Find.</b> The three pushes, why forward arcs stop, a path with a backward arc, and proof of maximality.<br>'
     +'<b>Method.</b> Ford–Fulkerson on residual capacities. A backward residual $r_{ji}=f_{ij}$ lets a later path cancel flow that an earlier path sent the wrong way.<br>'
     +'<b>Solution — (a).</b> $s\\to a\\to b\\to t$: residuals $5,3,6$, so $\\delta=3$. $s\\to a\\to t$: $r_{sa}=5-3=2$ and $3$, so $\\delta=2$. $s\\to b\\to t$: $4$ and $r_{bt}=6-3=3$, so $\\delta=3$. The value is $3+2+3=8$.<br>'
     +'<b>Solution — (b).</b> $(s,a)$ carries $3+2=5$ and is saturated. $(b,t)$ carries $3+3=6$ and is saturated. From $s$, only $(s,b)$ has room, $4-3=1$. From $b$, the only forward arc $(b,t)$ is full. So no path of forward arcs reaches $t$.<br>'
     +'<b>Solution — (c).</b> $(a,b)$ carries $3$, so the residual graph has a backward arc $(b,a)$ with $r_{ba}=3$. The path $s\\to b\\to a\\to t$ has residuals $1$, $3$ and $r_{at}=3-2=1$, so $\\delta=1$. Pushing it lowers $f_{ab}$ from $3$ to $2$. The value becomes $9$.'
     +ffTab(Q8, R8)
     +'<b>Solution — (d).</b> The cut $X=\\{s\\}$ has capacity $u_{sa}+u_{sb}=5+4=9$. No flow exceeds any cut, and the flow has value $9$, so it is maximum. The cut $X=\\{s,a,b\\}$ also has $u_{at}+u_{bt}=3+6=9$: this network has two minimum cuts.<br>'
     +'<b>Check.</b> The final flow: $f_{sa}=5$, $f_{sb}=4$, $f_{ab}=2$, $f_{at}=3$, $f_{bt}=6$. At $a$: $5=2+3$. At $b$: $4+2=6$. The value reaches $t$ as $3+6=9$.',
  err:'Stopping when no forward path is left. A backward arc can still carry an augmenting path, so the search must use the residual graph.',
  figSol:()=>figRes(Q8, R8.steps[3].f, ['s','b','a','t']) },

{ id:'D6-09', module:'M6', type:'aug', src:'CH6 s.42–48',
  checks:[FLOW(Q9, {value:9, paths:[[['s','a','b','d','t'],3],[['s','a','c','d','t'],2],[['s','a','c','t'],2],[['s','b','d','c','t'],2]], reach:['a','b','d','s'], cap:9}, 'dfs'),
          FLOW(mod(Q9, 'dt', 7), {value:10, cutcount:1}, undefined)],
  stem:'A backhaul network has the arc capacities, in Gb/s, $(s,a)\\,9$, $(s,b)\\,5$, $(a,b)\\,3$, $(a,c)\\,4$, $(b,d)\\,6$, $(c,d)\\,2$, $(c,t)\\,7$, $(d,t)\\,5$. Augmenting paths are found depth-first from $s$, visiting neighbours in alphabetical order and a forward arc before a backward one.',
  parts:['(9 points) Run Ford–Fulkerson with this rule. Give each path, its residuals and its bottleneck.',
         '(6 points) The last path uses the arc $(c,d)$ backwards. What does that do to $f_{cd}$?',
         '(5 points) Give the maximum flow and the set $X$ of nodes reachable from $s$ at the end.',
         '(5 points) The capacity of $(d,t)$ is raised to $7$. Find the new maximum flow.'],
  sol:'<b>Given.</b> A network on $s,a,b,c,d,t$ with eight arcs, and a depth-first search rule.<br>'
     +'<b>Find.</b> The augmenting paths, the effect of the backward step, the maximum flow with its cut, and the flow after $u_{dt}=7$.<br>'
     +'<b>Method.</b> Ford–Fulkerson. The search goes as deep as it can, trying $a$ before $b$, and backs up from a dead end.<br>'
     +'<b>Solution — (a).</b> Path 1 runs $s\\to a\\to b\\to d\\to t$ with residuals $9,3,6,5$, so $\\delta=3$. Path 2: from $a$, $(a,b)$ is full, so $s\\to a\\to c\\to d\\to t$ with $6,4,2,2$, so $\\delta=2$. Path 3: $(c,d)$ and $(d,t)$ are full, so $s\\to a\\to c\\to t$ with $4,2,7$, so $\\delta=2$. Path 4: $a$ is a dead end, so the search takes $s\\to b\\to d$, and from $d$ the backward arc $(d,c)$ with $r_{dc}=f_{cd}=2$, then $(c,t)$: residuals $5,3,2,5$, so $\\delta=2$.'
     +ffTab(Q9, R9)
     +'<b>Solution — (b).</b> A backward step cancels flow: $f_{cd}$ falls from $2$ to $0$. The $2$ units that went $c\\to d\\to t$ now go $c\\to t$, and $d$ sends $2$ more units from $b$ to $t$.<br>'
     +'<b>Solution — (c).</b> The value is $3+2+2+2=9$. At the end $r_{sa}=2$, $r_{sb}=3$ and $r_{bd}=1$, so $s$ reaches $a$, $b$ and $d$. $(a,c)$ and $(d,t)$ are full and $f_{cd}=0$, so $c$ and $t$ are not reached. $X=\\{s,a,b,d\\}$, and'
     +'$$u(X,\\bar X)=u_{ac}+u_{dt}=4+5=9$$'
     +'<b>Solution — (d).</b> The cut above rises to $4+7=11$. The cut $X=\\{s,a,b\\}$ has $u_{ac}+u_{bd}=4+6=10$, and no cut is smaller. The new maximum flow is $10$.<br>'
     +'<b>Check.</b> Final flow: $f_{sa}=7$, $f_{sb}=2$, $f_{ab}=3$, $f_{ac}=4$, $f_{bd}=5$, $f_{cd}=0$, $f_{ct}=4$, $f_{dt}=5$. At $a$: $7=3+4$. At $b$: $2+3=5$. At $c$: $4=0+4$. At $d$: $5=5$.',
  err:'Thinking a backward step sends flow from $d$ to $c$. It removes flow from the arc $(c,d)$. No arc from $d$ to $c$ exists.',
  figSol:()=>figFlow(Q9, R9.f, cutLine([[325,14],[330,170],[500,200],[520,376]], 9)) },

/* ---- D. Minimum cut ---------------------------------------------------------- */

{ id:'D6-10', module:'M6', type:'cut', src:'CH6 s.52–55',
  checks:[FLOW(Q10, {value:10, reach:['a','b','d','s'], cap:10, cutcount:1}, 'bfs')],
  stem:`An access network has the arc capacities, in Gb/s, $(s,a)\\,10$, $(s,b)\\,6$, $(a,c)\\,4$, $(a,d)\\,5$, $(b,d)\\,3$, $(c,d)\\,2$, $(c,t)\\,8$, $(d,t)\\,6$. An operator proposes the flow $f_{sa}=${F10[0]}$, $f_{sb}=${F10[1]}$, $f_{ac}=${F10[2]}$, $f_{ad}=${F10[3]}$, $f_{bd}=${F10[4]}$, $f_{cd}=${F10[5]}$, $f_{ct}=${F10[6]}$, $f_{dt}=${F10[7]}$.`,
  parts:['(7 points) Show that the flow is feasible and give its value.',
         '(7 points) Build the residual graph and find the set $X$ of nodes reachable from $s$.',
         '(6 points) Give the arcs of the cut $(X,\\bar X)$ and its capacity.',
         '(5 points) Explain why the flow is maximum and the cut is minimum.'],
  sol:'<b>Given.</b> A network on six nodes with eight arcs, and a proposed flow.<br>'
     +'<b>Find.</b> Feasibility and value, the reachable set $X$, the cut and its capacity, and the conclusion.<br>'
     +'<b>Method.</b> A flow is feasible when $0\\le f_{ij}\\le u_{ij}$ on every arc and inflow equals outflow at every inner node. The residual graph then gives the reachable set, and the max-flow min-cut theorem closes the argument.<br>'
     +'<b>Solution — (a).</b> Every flow lies between $0$ and its capacity. Conservation:'
     +'$$\\begin{aligned}a&:\\ 9=4+5\\\\b&:\\ 1=1\\\\c&:\\ 4=0+4\\\\d&:\\ 5+1+0=6\\end{aligned}$$'
     +'The value is $f_{sa}+f_{sb}=9+1=10$.<br>'
     +'<b>Solution — (b).</b> Forward residuals: $r_{sa}=1$, $r_{sb}=5$, $r_{bd}=2$, $r_{cd}=2$, $r_{ct}=4$. $(a,c)$, $(a,d)$ and $(d,t)$ are full. Backward residuals: $f_{sa}=9$ on $(a,s)$, $1$ on $(b,s)$, $4$ on $(c,a)$, $5$ on $(d,a)$, $1$ on $(d,b)$, $4$ on $(t,c)$, $6$ on $(t,d)$. From $s$ we reach $a$ and $b$, and from $b$ we reach $d$. From $a$ and $d$ every residual arc leads back into $\\{s,a,b,d\\}$. So $X=\\{s,a,b,d\\}$.<br>'
     +'<b>Solution — (c).</b> The arcs from $X$ to $\\bar X=\\{c,t\\}$ are $(a,c)$ and $(d,t)$. The arc $(c,d)$ runs into $X$ and does not count.'
     +'$$u(X,\\bar X)=u_{ac}+u_{dt}=4+6=10$$'
     +'<b>Solution — (d).</b> No flow exceeds the capacity of any cut. This flow has value $10$ and this cut has capacity $10$, so neither can be improved: the flow is maximum and the cut is minimum. Each arc out of $X$ is saturated and the arc into $X$, $(c,d)$, is empty, as the theorem requires.<br>'
     +'<b>Check.</b> Two other cuts: $X=\\{s\\}$ gives $10+6=16$, and $X=\\{s,a,b\\}$ gives $u_{ac}+u_{ad}+u_{bd}=4+5+3=12$. Both exceed $10$.',
  err:'Adding the capacity of $(c,d)$ to the cut. Only arcs from $X$ to $\\bar X$ count. An arc into $X$ adds nothing.',
  figSol:()=>figFlow(Q10, F10, cutLine([[325,14],[330,170],[500,200],[520,376]], 10)) },

{ id:'D6-11', module:'M6', type:'cut', src:'CH6 s.52–55',
  checks:[FLOW(Q11, {value:10, reach:['a','b','c','s'], cap:10, cutcount:1, paths:[[['s','a','t'],4],[['s','a','c','t'],3],[['s','b','c','t'],3]]}, 'bfs')],
  stem:'A small network has three relays $a$, $b$, $c$. Arc capacities in Mb/s: $(s,a)\\,7$, $(s,b)\\,4$, $(a,b)\\,2$, $(a,c)\\,3$, $(b,c)\\,5$, $(a,t)\\,4$, $(c,t)\\,6$.',
  parts:['(9 points) List every cut $(X,\\bar X)$ with $s\\in X$ and $t\\notin X$, and its capacity.',
         '(5 points) Give the minimum cut. What does it say about the maximum flow?',
         '(6 points) Find a flow of that value by augmenting paths with the fewest arcs.',
         '(5 points) Which arcs are saturated, and why must they be?'],
  sol:'<b>Given.</b> A network on $s,a,b,c,t$ with seven arcs.<br>'
     +'<b>Find.</b> All eight cuts, the minimum one, a flow that reaches it, and the saturated arcs.<br>'
     +'<b>Method.</b> With three inner nodes, $X$ is $s$ plus any of the $2^3=8$ subsets of $\\{a,b,c\\}$. The capacity counts the arcs from $X$ to $\\bar X$ only.<br>'
     +'<b>Solution — (a).</b>'
     +'$$\\begin{array}{l|l|c}X&\\text{arcs out of }X&u(X,\\bar X)\\\\\\hline \\{s\\}&sa,\\,sb&7+4=11\\\\\\{s,a\\}&sb,\\,ab,\\,ac,\\,at&4+2+3+4=13\\\\\\{s,b\\}&sa,\\,bc&7+5=12\\\\\\{s,c\\}&sa,\\,sb,\\,ct&7+4+6=17\\\\\\{s,a,b\\}&ac,\\,at,\\,bc&3+4+5=12\\\\\\{s,a,c\\}&sb,\\,ab,\\,at,\\,ct&4+2+4+6=16\\\\\\{s,b,c\\}&sa,\\,ct&7+6=13\\\\\\{s,a,b,c\\}&at,\\,ct&4+6=10\\end{array}$$'
     +'<b>Solution — (b).</b> The minimum is $X=\\{s,a,b,c\\}$ with capacity $10$, and it is the only cut of capacity $10$. No flow can exceed $10$.<br>'
     +'<b>Solution — (c).</b> Path 1, $s\\to a\\to t$: residuals $7,4$, so $\\delta=4$. Path 2, $s\\to a\\to c\\to t$: $3,3,6$, so $\\delta=3$. Path 3, $s\\to b\\to c\\to t$: $4,5,3$, so $\\delta=3$. The value is $4+3+3=10$.'
     +ffTab(Q11, R11)
     +'<b>Solution — (d).</b> $(a,t)$ carries $4$ and $(c,t)$ carries $3+3=6$: both are saturated. They are the arcs of the minimum cut. A flow of value $10$ must send $10$ units across that cut, which holds exactly $10$, so every cut arc is full. $(a,c)$ at $3$ and $(s,a)$ at $7$ are full as well, but they are not arcs of the minimum cut.<br>'
     +'<b>Check.</b> The flow is $f_{sa}=7$, $f_{sb}=3$, $f_{ab}=0$, $f_{ac}=3$, $f_{bc}=3$, $f_{at}=4$, $f_{ct}=6$. At $a$: $7=0+3+4$. At $b$: $3=3$. At $c$: $3+3=6$.',
  err:'Counting the arc $(b,c)$ in the cut $\\{s,b\\}$ but forgetting $(s,a)$. Every arc that starts in $X$ and ends outside it counts, including arcs out of $s$.',
  figSol:()=>figFlow(Q11, R11.f, cutLine([[550,14],[550,376]], 10, [560, 30])) },

{ id:'D6-12', module:'M6', type:'cut', src:'CH6 s.52–55',
  checks:[FLOW(Q12, {value:11, reach:['a','b','s'], cap:11, cutcount:1, paths:[[['s','a','c','t'],5],[['s','b','d','t'],6]]}, 'bfs'),
          FLOW(mod(Q12, 'ct', 11), {value:11}, undefined, {value:false}),
          FLOW(mod(Q12, 'ac', 6), {value:12}, undefined),
          FLOW(mod(Q12, 'bd', 10), {value:13}, undefined)],
  stem:'An operator can upgrade one link of a network to carry more traffic from $s$ to $t$. Arc capacities in Gb/s: $(s,a)\\,9$, $(s,b)\\,7$, $(a,b)\\,2$, $(a,c)\\,5$, $(b,d)\\,6$, $(c,d)\\,3$, $(c,t)\\,6$, $(d,t)\\,8$.',
  parts:['(7 points) Find the maximum flow by augmenting paths with the fewest arcs.',
         '(6 points) Find the minimum cut from the final residual graph.',
         '(6 points) The capacity of $(c,t)$ is raised by $5$. Then, instead, $(a,c)$ is raised by $1$. Give the maximum flow in each case.',
         '(6 points) The capacity of $(b,d)$ is raised from $6$ to $10$. Find the new maximum flow and the cut that limits it.'],
  sol:'<b>Given.</b> A network on $s,a,b,c,d,t$ with eight arc capacities.<br>'
     +'<b>Find.</b> The maximum flow, the minimum cut, and the effect of three upgrades.<br>'
     +'<b>Method.</b> Ford–Fulkerson, then the reachable set. An upgrade raises the maximum flow only if it raises every minimum cut, and only until another cut becomes the smallest.<br>'
     +'<b>Solution — (a).</b> Path 1, $s\\to a\\to c\\to t$: residuals $9,5,6$, so $\\delta=5$. Path 2, $s\\to b\\to d\\to t$: $7,6,8$, so $\\delta=6$. Then $(a,c)$ and $(b,d)$ are full. The arc $(a,b)$ leads to $b$, whose only arc out is full. The value is $5+6=11$.'
     +ffTab(Q12, R12)
     +'<b>Solution — (b).</b> From $s$: $r_{sa}=4$ and $r_{sb}=1$ reach $a$ and $b$, and $r_{ab}=2$ keeps us inside. $(a,c)$ and $(b,d)$ have no room. So $X=\\{s,a,b\\}$ and'
     +'$$u(X,\\bar X)=u_{ac}+u_{bd}=5+6=11$$'
     +'<b>Solution — (c).</b> $(c,t)$ is not in the minimum cut, so the cut stays $11$: the maximum flow is unchanged. Raising $(a,c)$ to $6$ lifts the cut to $6+6=12$. The next cut, $X=\\{s,a,b,d\\}$ with $u_{ac}+u_{dt}=6+8=14$, is larger, so the maximum flow becomes $12$.<br>'
     +'<b>Solution — (d).</b> The cut $\\{s,a,b\\}$ rises to $5+10=15$. The cut $X=\\{s,a,b,d\\}$ does not contain $(b,d)$: its arcs are $(a,c)$ and $(d,t)$, with'
     +'$$u_{ac}+u_{dt}=5+8=13$$'
     +'No other cut is smaller, so the new maximum flow is $13$. Only $2$ of the $4$ extra units can be used.<br>'
     +'<b>Check.</b> For (d), the paths $s\\to a\\to c\\to t$ with $5$, $s\\to b\\to d\\to t$ with $7$ and $s\\to a\\to b\\to d\\to t$ with $1$ give $5+7+1=13$, and $(d,t)$ then carries $8$ of $8$.',
  err:'Upgrading the arc with the largest flow. Only an arc of the minimum cut can raise the maximum flow, and only up to the next-smallest cut.',
  figSol:()=>figFlow(Q12, R12.f, cutLine([[316,14],[316,376]], 11)) }

]);

/* ======================================================================
   The scene that carries them.
   ====================================================================== */
window.DRILL_M6 = [

{ id:'m6-drill', module:'M6', nav:'Module 6 · practice questions',
  title:'Module 6 — practice questions',
  objective:'Twelve open-ended questions with worked solutions on shortest routes, spanning trees, maximum flows and minimum cuts.',
  keywords:'practice questions module 6 dijkstra shortest route kruskal prim spanning tree ford fulkerson maximum flow minimum cut residual',
  steps:0, blocks:[
  {t:'eyebrow', text:'Module 6 · Practice D6-01 … D6-12'},
  {t:'title', text:'Practice questions'},
  {t:'small', html:'Work each question before opening its solution. Write every label or residual as you update it, and check the answer against the data.'},
  {t:'rule', short:true},
  {t:'drill', module:'M6'}
]}

];
})();
