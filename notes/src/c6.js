/* Course notes — Chapter 6, Graphs and network algorithms.

   The chapter follows Module 6 in its order: graph terms, Dijkstra's
   algorithm, the minimum spanning tree by Prim and Kruskal, maximum flow by
   Ford–Fulkerson on residual capacities, and the max-flow min-cut theorem.
   The notes carry the full explanation that a slide card leaves out. Every
   number here is also stated on a slide and recomputed in verify/verify_m6.py.

   The figures are plain SVG drawn here, in the light colours of the
   optimization roles: a route, a tree or a flow in the flow colour, a
   capacity in the constraint colour, a cut dashed in the cut colour. A node
   is a circle; an arc carries an arrowhead and an edge does not. */
(function(){

const COL = { ink:'#232B33', muted:'#616B76', flow:'#14707F', cut:'#8B3A62', constraint:'#28567E' };

/* ---- a small graph drawer ----------------------------------------------
   o: {W, H, nodes:{id:[x,y]}, edges:[{u, v, label, dir, hi, dash, at, off}],
       tags:{id:[text, dx, dy]}, cut:{pts:[[x,y],…], label, lx, ly}, aria} */
function gfig(o){
  const W = o.W || 640, H = o.H || 440, R = 22, f = v => v.toFixed(1);
  /* a TeX-like label: a letter is italic, a number upright */
  const txt = (x, y, t, c, fs, anchor) => `<text x="${f(x)}" y="${f(y)}" font-size="${fs || 17}" fill="${c || COL.ink}" text-anchor="${anchor || 'middle'}"`
    + ` font-family="KaTeX_Main,'Times New Roman',serif" stroke="#fff" stroke-width="4" paint-order="stroke"`
    + `${/^[A-Za-z]$/.test(t) ? ' font-style="italic"' : ''}>${t}</text>`;
  let s = '';
  (o.edges || []).forEach(e => {
    const p = o.nodes[e.u], q = o.nodes[e.v], dx = q[0] - p[0], dy = q[1] - p[1], n = Math.hypot(dx, dy);
    const ux = dx / n, uy = dy / n, c = e.hi ? COL.flow : e.dash ? COL.muted : COL.ink, w = e.hi ? 4.5 : 1.8;
    /* the line runs between the two circles; an arc stops short of its head */
    const a = [p[0] + ux * R, p[1] + uy * R], b = [q[0] - ux * (R + (e.dir ? 11 : 0)), q[1] - uy * (R + (e.dir ? 11 : 0))];
    s += `<path d="M${f(a[0])},${f(a[1])}L${f(b[0])},${f(b[1])}" stroke="${c}" stroke-width="${w}"${e.dash ? ' stroke-dasharray="7 6"' : ''}/>`;
    if(e.dir){ const t = [q[0] - ux * R, q[1] - uy * R];
      s += `<path d="M${f(t[0])},${f(t[1])}L${f(t[0] - ux*13 - uy*6)},${f(t[1] - uy*13 + ux*6)}L${f(t[0] - ux*13 + uy*6)},${f(t[1] - uy*13 - ux*6)}Z" fill="${c}"/>`; }
    if(e.label != null){ const k = e.at || 0.5, off = e.off || 16;
      const m = [p[0] + dx * k - uy * off, p[1] + dy * k + ux * off + 6];
      s += txt(m[0], m[1], e.label, e.hi ? COL.flow : COL.ink, 16); }
  });
  /* the cut: a dashed curve with its capacity */
  if(o.cut){ s += `<path d="M${o.cut.pts.map(p => f(p[0]) + ',' + f(p[1])).join('L')}" fill="none" stroke="${COL.cut}" stroke-width="2.4" stroke-dasharray="9 6"/>`;
    s += txt(o.cut.lx, o.cut.ly, o.cut.label, COL.cut, 16, 'start'); }
  Object.entries(o.nodes).forEach(([id, p]) => {
    s += `<circle cx="${p[0]}" cy="${p[1]}" r="${R}" fill="#fff" stroke="${COL.ink}" stroke-width="1.8"/>` + txt(p[0], p[1] + 6, id, COL.ink, 19); });
  Object.entries(o.tags || {}).forEach(([id, t]) => { const p = o.nodes[id];
    s += txt(p[0] + (t[1] || 0), p[1] + (t[2] || -34), t[0], COL.ink, 15); });
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${o.aria}">${s}</svg>`;
}
const narrow = (s, pct) => `<div style="max-width:${pct}%;margin:0 auto">${s}</div>`;

/* ---- the running graph and the running network ---------------------------- */
const G7N = {A:[55,220], B:[200,85], C:[200,355], D:[345,220], E:[490,85], F:[490,355], G:[600,220]};
const G7E = [['A','B',4],['A','C',2],['B','C',1],['B','D',5],['C','D',8],['C','F',10],['D','E',2],['D','F',6],['E','G',4],['F','G',3]];
const N6N = {s:[55,220], a:[225,90], b:[225,350], c:[435,90], d:[435,350], t:[600,220]};
const N6A = [['s','a',8],['s','b',5],['a','c',4],['a','d',3],['b','d',4],['d','c',2],['c','t',5],['d','t',8]];
const N6F = {sa:7, sb:4, ac:4, ad:3, bd:4, dc:1, ct:5, dt:6};
const OFF = {AB:-16, AC:16, BC:16, BD:-16, CD:16, CF:18, DE:-16, DF:16, EG:-16, FG:16,
             sa:-18, sb:18, ac:-18, ad:-20, bd:18, dc:24, ct:-18, dt:18};
const has = (set, u, v) => set.includes(u + v) || set.includes(v + u);

const figGraph = () => gfig({nodes:G7N, edges:G7E.map(([u, v, w]) => ({u, v, label:String(w), off:OFF[u+v]})),
  aria:'The running graph: seven nodes and ten weighted edges'});
const SPT = ['AC', 'CB', 'BD', 'DE', 'CF', 'EG'], ROUTE = ['AC', 'CB', 'BD', 'DE', 'EG'];
const figSP = () => gfig({nodes:G7N, edges:G7E.map(([u, v, w]) => ({u, v, label:String(w), off:OFF[u+v],
    hi:has(ROUTE, u, v), dash:!has(SPT, u, v)})),
  tags:{A:['0',0,-34], B:['3, C',0,-34], C:['2, A',0,48], D:['8, B',58,6], E:['10, D',0,-34], F:['12, C',0,48], G:['14, E',4,-34]},
  aria:'Shortest routes from A. The route to G is drawn thick'});
const MSTE = ['BC', 'AC', 'DE', 'FG', 'EG', 'BD'];
const figTree = () => gfig({nodes:G7N, edges:G7E.map(([u, v, w]) => ({u, v, label:String(w), off:OFF[u+v],
    hi:has(MSTE, u, v), dash:!has(MSTE, u, v)})), aria:'The minimum spanning tree of the running graph'});
const figNet = () => gfig({nodes:N6N, edges:N6A.map(([u, v, c]) => ({u, v, dir:true, label:String(c), off:OFF[u+v], at:u+v === 'ad' ? 0.62 : 0.5})),
  aria:'The running network: six nodes and eight arcs with capacities'});
const figFlow = () => gfig({nodes:N6N, edges:N6A.map(([u, v, c]) => ({u, v, dir:true, label:`${N6F[u+v]}/${c}`, off:OFF[u+v],
    at:u+v === 'ad' ? 0.62 : 0.5, hi:N6F[u+v] === c})),
  cut:{pts:[[362,14],[362,140],[300,235],[385,330],[385,432]], label:'capacity 11', lx:372, ly:30},
  aria:'The maximum flow of the running network and its minimum cut'});

window.C6 = [

{t:'h1', num:'CHAPTER 6', text:'Graphs and network algorithms'},
{t:'p', lead:true, text:'A communication network is a set of nodes joined by links. Three questions recur: the fastest route, the cheapest design that connects every node, and the most traffic that can cross the network.'},
{t:'p', text:'Each question has an algorithm that solves it exactly by hand on a small graph. This chapter runs each one step by step. Chapter 7 uses them inside larger models.'},

/* ---------------------------------------------------------------- 6.1 */
{t:'h2', num:'6.1', text:'Graph terms'},
{t:'p', text:'A <b>graph</b> $G=(V,E)$ has a set of nodes $V$ and a set of links $E$. A link with no direction is an <b>edge</b> $\\{i,j\\}$. A link with a direction is an <b>arc</b> $(i,j)$, from $i$ to $j$.'},
{t:'p', text:'A graph whose links are arcs is a <b>directed</b> graph. A one-way fibre or a downlink is an arc. A two-way link is an edge.'},
{t:'p', text:'A <b>chain</b> is a sequence of nodes in which each pair of neighbours is joined by a link, in any direction. A <b>path</b> is a chain that follows every arc in its own direction. A <b>cycle</b> is a chain that returns to its start and uses no link twice.'},
{t:'p', text:'A graph is <b>connected</b> when a chain joins every pair of nodes. A <b>tree</b> is a connected graph with no cycle. A tree on $n$ nodes has exactly $n-1$ edges.'},
{t:'p', text:'A <b>spanning tree</b> of $G$ is a tree that uses only links of $G$ and reaches every node. Figure 6.1 shows the running graph of the chapter, with link delays in ms.'},
{t:'fig', svg:()=>narrow(figGraph(), 70), cap:'The running graph: seven nodes, ten edges. Each number is the delay of the edge in ms.', short:'The running graph.'},
{t:'p', text:'A <b>network</b> adds a capacity $u_{ij}$ to each arc, the most it can carry. A <b>flow</b> puts an amount $f_{ij}$ on each arc, with two rules.'},
{t:'eq', tex:'\\begin{aligned}0&\\le f_{ij}\\le u_{ij}\\quad\\text{for every arc}\\\\\\sum_{i}f_{ij}&=\\sum_{k}f_{jk}\\quad\\text{at every node }j\\ne s,t\\end{aligned}'},
{t:'p', text:'The second rule is <b>conservation</b>: what flows into an inner node flows out of it. The <b>source</b> $s$ puts flow in and the <b>sink</b> $t$ takes it out. The <b>value</b> $v$ of a flow is the total that leaves $s$.'},
{t:'fig', svg:()=>narrow(figNet(), 70), cap:'The running network: six nodes, eight arcs. Each number is the capacity of the arc in Gb/s.', short:'The running network.'},
{t:'box', kind:'err', hd:'Common error', html:'Common error: call a chain that runs against an arc a path. A path follows every arc in its own direction.'},

/* ---------------------------------------------------------------- 6.2 */
{t:'h2', num:'6.2', text:'Shortest routes: Dijkstra’s algorithm'},
{t:'p', text:'Each edge has a weight $w_{ij}\\ge0$, here a delay. The length of a route is the sum of its weights. The task is a route of least length from an origin to every other node.'},
{t:'p', text:'Listing all routes is not practical, because their number grows very fast with the network. Dijkstra’s algorithm builds the answer one node at a time.'},
{t:'p', text:'Every node carries a <b>label</b> $[d_j,p_j]$: the length $d_j$ of the best route found so far, and the node $p_j$ before $j$ on it. A label is <b>tentative</b> until it is made <b>permanent</b>.'},
{t:'ol', items:[
 'Give the origin the tentative label $0$. Give every other node $d_j=\\infty$.',
 'Make permanent the tentative node $i$ with the smallest $d_i$. A tie goes to the first name.',
 'For each neighbour $j$ of $i$ that is not permanent, update its label.',
 'Repeat until every node is permanent.']},
{t:'eq', tex:'d_j\\leftarrow\\min\\big(d_j,\\;d_i+w_{ij}\\big)'},
{t:'p', text:'The smallest tentative label is final. Any other route to that node leaves the permanent set through a node with a label at least as large. The weights after it are not negative.'},
{t:'table', cap:'Dijkstra’s algorithm from $A$ on the running graph. A boxed label is made permanent in that row. Brackets mark a tentative label.', short:'Dijkstra on the running graph.',
 head:['Step','Permanent','$A$','$B$','$C$','$D$','$E$','$F$','$G$'],
 rows:[['$1$','$A$','$\\boxed{0}$','$[4,A]$','$[2,A]$','$\\infty$','$\\infty$','$\\infty$','$\\infty$'],
       ['$2$','$C$','','$[3,C]$','$\\boxed{2,A}$','$[10,C]$','$\\infty$','$[12,C]$','$\\infty$'],
       ['$3$','$B$','','$\\boxed{3,C}$','','$[8,B]$','$\\infty$','$[12,C]$','$\\infty$'],
       ['$4$','$D$','','','','$\\boxed{8,B}$','$[10,D]$','$[12,C]$','$\\infty$'],
       ['$5$','$E$','','','','','$\\boxed{10,D}$','$[12,C]$','$[14,E]$'],
       ['$6$','$F$','','','','','','$\\boxed{12,C}$','$[14,E]$'],
       ['$7$','$G$','','','','','','','$\\boxed{14,E}$']]},
{t:'p', text:'Read the route backwards along the predecessors: $G\\leftarrow E\\leftarrow D\\leftarrow B\\leftarrow C\\leftarrow A$. The route is $A\\to C\\to B\\to D\\to E\\to G$.'},
{t:'eq', tex:'d_G=2+1+5+2+4=14'},
{t:'fig', svg:()=>narrow(figSP(), 70), cap:'The final labels. The predecessors form the shortest-path tree. The route to $G$ is drawn thick, and dashed edges are on no shortest route.', short:'Shortest routes from $A$.'},
{t:'p', text:'Each of the $n$ steps searches the tentative labels for the smallest. With a plain list that costs about $n^2$ operations. With a heap of labels the count stays near $m+n\\log n$ for $m$ links.'},
{t:'p', text:'The weights must be non-negative. Take arcs $A\\to B$ with $2$, $A\\to C$ with $3$ and $C\\to B$ with $-2$. Dijkstra makes $B$ permanent with $2$, but $A\\to C\\to B$ has length $3+(-2)=1$.'},
{t:'ex', hd:'Example 6.1 &middot; A directed network', rows:[
 ['Given','Arcs with delays: $(A,B)\\,3$, $(A,C)\\,6$, $(B,C)\\,2$, $(B,D)\\,7$, $(C,D)\\,3$, $(C,E)\\,8$, $(D,E)\\,4$, $(D,F)\\,5$, $(E,F)\\,3$.'],
 ['Find','The shortest route from $A$ to $F$.'],
 ['Method','Dijkstra’s algorithm, updating only the heads of arcs that leave the new permanent node. All delays are non-negative.'],
 ['Solution','$A$ labels $B$ with $3$ and $C$ with $6$. $B$ becomes permanent. $C$ gets $3+2=5<6$ and $D$ gets $3+7=10$. $C$ becomes permanent with $5$. $D$ gets $5+3=8$ and $E$ gets $13$. $D$ becomes permanent with $8$. $E$ gets $8+4=12$ and $F$ gets $8+5=13$. $E$ becomes permanent with $12$, and $12+3=15>13$. The route is $A\\to B\\to C\\to D\\to F$, length $3+2+3+5=13$.'],
 ['Check','The only other arc into $F$ comes from $E$: $d_E+3=12+3=15>13$. Into $C$, the direct arc gives $6>5=d_C$.']
]},
{t:'box', kind:'err', hd:'Common error', html:'Common error: make a node permanent as soon as it gets a label. Only the smallest tentative label is final.'},

/* ---------------------------------------------------------------- 6.3 */
{t:'h2', num:'6.3', text:'Minimum spanning tree'},
{t:'p', text:'A designer must connect every node at least total cost. A design with a cycle can drop one link of the cycle and stay connected, so a cheapest design is a spanning tree. On $7$ nodes it has $6$ edges.'},
{t:'p', text:'A <b>minimum spanning tree</b> is a spanning tree of least total weight. Two greedy algorithms find one.'},
{t:'h3', text:'Prim’s algorithm'},
{t:'p', text:'Prim grows one tree from a start node. At each step it adds the cheapest edge with exactly one end in the tree. An edge with both ends in the tree would close a cycle.'},
{t:'p', text:'On the running graph from $A$, the edges added are $\\{A,C\\}\\,2$, $\\{B,C\\}\\,1$, $\\{B,D\\}\\,5$, $\\{D,E\\}\\,2$, $\\{E,G\\}\\,4$ and $\\{F,G\\}\\,3$. At the fourth step the tree is $\\{A,B,C,D\\}$, and the edges that leave it weigh $10$, $2$ and $6$.'},
{t:'h3', text:'Kruskal’s algorithm'},
{t:'p', text:'Kruskal sorts all edges by weight. It keeps each edge unless it closes a cycle with the edges already kept, and stops at $n-1$ edges.'},
{t:'table', cap:'Kruskal’s algorithm on the running graph. Edges after the seventh are not needed.', short:'Kruskal on the running graph.',
 head:['Order','Edge','Weight','Decision'],
 rows:[['$1$','$\\{B,C\\}$','$1$','kept'],['$2$','$\\{A,C\\}$','$2$','kept'],['$3$','$\\{D,E\\}$','$2$','kept'],['$4$','$\\{F,G\\}$','$3$','kept'],
       ['$5$','$\\{A,B\\}$','$4$','skipped: cycle'],['$6$','$\\{E,G\\}$','$4$','kept'],['$7$','$\\{B,D\\}$','$5$','kept']]},
{t:'eq', tex:'1+2+2+3+4+5=17'},
{t:'fig', svg:()=>narrow(figTree(), 70), cap:'The minimum spanning tree of the running graph, of weight $17$. Dashed edges are not in the tree.', short:'The minimum spanning tree.'},
{t:'p', text:'Both algorithms rest on the <b>cut property</b>. Split the nodes into two groups. The cheapest edge between the groups belongs to some minimum spanning tree. Between $\\{A,B,C\\}$ and the rest, the edges weigh $5$, $8$ and $10$, so $\\{B,D\\}$ is in the tree.'},
{t:'p', text:'A minimum spanning tree is not a shortest-path tree. In the spanning tree the route from $A$ to $F$ is $A,C,B,D,E,G,F$ with length $2+1+5+2+4+3=17$. The shortest route has length $12$.'},
{t:'ex', hd:'Example 6.2 &middot; A tie between two trees', rows:[
 ['Given','Six sites and link costs $\\{A,B\\}\\,3$, $\\{A,C\\}\\,1$, $\\{B,C\\}\\,3$, $\\{B,D\\}\\,4$, $\\{C,D\\}\\,2$, $\\{C,E\\}\\,5$, $\\{D,E\\}\\,3$, $\\{D,F\\}\\,6$, $\\{E,F\\}\\,2$.'],
 ['Find','A cheapest set of links that reaches all six sites.'],
 ['Method','Kruskal, with a tie in weight taken in name order. Stop at $6-1=5$ edges.'],
 ['Solution','$\\{A,C\\}\\,1$, $\\{C,D\\}\\,2$ and $\\{E,F\\}\\,2$ are kept. $\\{A,B\\}\\,3$ is kept. $\\{B,C\\}\\,3$ closes $A,B,C$ and is skipped. $\\{D,E\\}\\,3$ joins the two parts and is the fifth edge. The weight is $1+2+2+3+3=11$.'],
 ['Check','$B$ can also join through $\\{B,C\\}$ at the same cost $3$, so a second tree has weight $11$. Every minimum spanning tree has the same total weight.']
]},
{t:'box', kind:'err', hd:'Common error', html:'Common error: in Prim, add the cheapest edge out of the last node added. Prim takes the cheapest edge out of the whole tree.'},

/* ---------------------------------------------------------------- 6.4 */
{t:'h2', num:'6.4', text:'Maximum flow: Ford–Fulkerson'},
{t:'p', text:'The maximum-flow problem asks for the largest value $v$ that the network can carry from $s$ to $t$. All flow leaves $s$ on its out-arcs, so in the running network $v\\le8+5=13$.'},
{t:'p', text:'An arc with flow can take more flow forwards, or give some back. The <b>residual capacity</b> says how much.'},
{t:'eq', tex:'r_{ij}=u_{ij}-f_{ij}\\qquad r_{ji}=f_{ij}'},
{t:'p', text:'The first is the room left on the arc. The second belongs to a <b>backward arc</b> $(j,i)$: sending flow along it cancels flow on $(i,j)$. The <b>residual graph</b> holds every arc with positive residual capacity.'},
{t:'p', text:'An <b>augmenting path</b> is a path from $s$ to $t$ in the residual graph. Its <b>bottleneck</b> $\\delta$ is the smallest residual on it. Ford–Fulkerson repeats three moves.'},
{t:'ol', items:[
 'Find an augmenting path in the residual graph.',
 'Push $\\delta$ along it: add $\\delta$ on a forward arc, subtract $\\delta$ on an arc used backwards.',
 'Stop when no augmenting path is left.']},
{t:'table', cap:'Ford–Fulkerson on the running network. The residuals are read just before each push.', short:'Ford–Fulkerson on the running network.',
 head:['Step','Augmenting path','Residuals on it','$\\delta$','Value'],
 rows:[['$1$','$s\\to a\\to d\\to c\\to t$','$8,\\,3,\\,2,\\,5$','$2$','$2$'],
       ['$2$','$s\\to a\\to c\\to t$','$6,\\,4,\\,3$','$3$','$5$'],
       ['$3$','$s\\to b\\to d\\to t$','$5,\\,4,\\,8$','$4$','$9$'],
       ['$4$','$s\\to a\\to c\\to d\\to t$','$3,\\,1,\\,2,\\,4$','$1$','$10$'],
       ['$5$','$s\\to a\\to d\\to t$','$2,\\,1,\\,3$','$1$','$11$']]},
{t:'p', text:'Path 4 runs from $c$ to $d$ against the arc $(d,c)$. Its residual $2$ is the flow on $(d,c)$, and the push lowers $f_{dc}$ from $2$ to $1$. The unit that went $d\\to c\\to t$ now goes $d\\to t$, which makes room on $(c,t)$.'},
{t:'p', text:'Without backward arcs the search stops too early. After paths 1 to 3, forward arcs alone reach $10$ and stop, one short of the maximum.'},
{t:'p', text:'At the end the flow leaves $s$ as $7+4=11$ and reaches $t$ as $5+6=11$. Conservation holds at each inner node.'},
{t:'eq', tex:'\\begin{aligned}a&:\\ 7=4+3\\\\b&:\\ 4=4\\\\c&:\\ 4+1=5\\\\d&:\\ 3+4=1+6\\end{aligned}'},
{t:'ex', hd:'Example 6.3 &middot; Fewest arcs first', rows:[
 ['Given','Arcs with capacities $(s,a)\\,6$, $(s,b)\\,8$, $(a,b)\\,3$, $(a,c)\\,5$, $(b,c)\\,3$, $(b,t)\\,4$, $(c,t)\\,9$.'],
 ['Find','A maximum flow from $s$ to $t$.'],
 ['Method','Ford–Fulkerson, taking the augmenting path with the fewest arcs, and a tie in alphabetical order.'],
 ['Solution','$s\\to b\\to t$ has two arcs: residuals $8,4$, so $\\delta=4$. $s\\to a\\to c\\to t$: $6,5,9$, so $\\delta=5$. $s\\to b\\to c\\to t$: $4,3,4$, so $\\delta=3$. The value is $4+5+3=12$.'],
 ['Check','At the end $r_{sa}=1$, $r_{sb}=1$ and $r_{ab}=3$, but every residual arc out of $a$ or $b$ towards $c$ or $t$ is $0$. No augmenting path is left.']
]},
{t:'box', kind:'err', hd:'Common error', html:'Common error: search only forward arcs. A backward arc can carry an augmenting path that forward arcs cannot.'},

/* ---------------------------------------------------------------- 6.5 */
{t:'h2', num:'6.5', text:'Minimum cut'},
{t:'p', text:'A <b>cut</b> $(X,\\bar X)$ splits the nodes into a set $X$ that holds $s$ and its complement $\\bar X$ that holds $t$. Its <b>capacity</b> adds the arcs from $X$ to $\\bar X$ only.'},
{t:'eq', tex:'u(X,\\bar X)=\\sum_{i\\in X,\\;j\\in\\bar X}u_{ij}'},
{t:'p', text:'An arc from $\\bar X$ back into $X$ adds nothing. In the running network, $X=\\{s,a\\}$ gives $u_{sb}+u_{ac}+u_{ad}=5+4+3=12$.'},
{t:'p', text:'Every unit of flow from $s$ to $t$ crosses every cut. So no flow exceeds the capacity of any cut. The <b>max-flow min-cut theorem</b> says the two meet.'},
{t:'eqbox', cap:'Max-flow min-cut theorem', tex:'\\max\\ v=\\min\\ u(X,\\bar X)', after:'The largest flow value equals the smallest cut capacity.'},
{t:'p', text:'Ford–Fulkerson finds the minimum cut as well. At the end, let $X$ be the set of nodes reachable from $s$ along positive residuals. Every arc out of $X$ is saturated and every arc into $X$ is empty, so the flow value equals $u(X,\\bar X)$.'},
{t:'p', text:'In the running network $X=\\{s,a,b\\}$. The arcs out of it are $(a,c)$, $(a,d)$ and $(b,d)$.'},
{t:'eq', tex:'u(X,\\bar X)=4+3+4=11'},
{t:'fig', svg:()=>narrow(figFlow(), 70), cap:'The maximum flow of the running network. Each arc reads $f/u$. A thick arc is saturated. The dashed curve is the minimum cut $X=\\{s,a,b\\}$ of capacity $11$.', short:'The maximum flow and the minimum cut.'},
{t:'ex', hd:'Example 6.4 &middot; The cut of Example 6.3', rows:[
 ['Given','The final flow of Example 6.3, of value $12$.'],
 ['Find','The minimum cut, and a check that it equals the flow.'],
 ['Method','Mark every node reachable from $s$ along positive residuals, then add the capacities of the arcs that leave the marked set.'],
 ['Solution','$r_{sa}=1$ and $r_{sb}=1$ reach $a$ and $b$. Nothing else is reachable. $X=\\{s,a,b\\}$, and the arcs out of it are $(a,c)$, $(b,c)$ and $(b,t)$: $5+3+4=12$.'],
 ['Check','The cut capacity equals the flow value $12$, so both are optimal.']
]},
{t:'box', kind:'err', hd:'Common error', html:'Common error: add the arcs into $X$ to the cut capacity. Only arcs from $X$ to $\\bar X$ count.'}

];
})();
