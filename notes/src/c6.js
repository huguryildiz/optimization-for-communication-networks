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
   o: {W, H, nodes:{id:[x,y]}, edges:[{u, v, label, dir, hi, dash, at, off, bend}],
       tags:{id:[text, dx, dy]}, cut:{pts:[[x,y],…], label, lx, ly}, aria}
   A link with `bend` is drawn as a quadratic curve that bows `bend` px to the
   left of the direction u -> v, so the two arcs of a pair with the same bend
   bow apart. Its label sits outside the bow. */
function gfig(o){
  const W = o.W || 640, H = o.H || 440, R = o.r || 22, f = v => v.toFixed(1);
  /* a TeX-like label: a letter is italic, a number upright */
  const txt = (x, y, t, c, fs, anchor) => `<text x="${f(x)}" y="${f(y)}" font-size="${fs || 17}" fill="${c || COL.ink}" text-anchor="${anchor || 'middle'}"`
    + ` font-family="KaTeX_Main,'Times New Roman',serif" stroke="#fff" stroke-width="4" paint-order="stroke"`
    + `${/^[A-Za-z]$/.test(t) ? ' font-style="italic"' : ''}>${t}</text>`;
  /* an arrowhead with its tip at t, pointing along the unit vector (tx, ty) */
  const head = (t, tx, ty, c) => `<path d="M${f(t[0])},${f(t[1])}L${f(t[0] - tx*13 - ty*6)},${f(t[1] - ty*13 + tx*6)}L${f(t[0] - tx*13 + ty*6)},${f(t[1] - ty*13 - tx*6)}Z" fill="${c}"/>`;
  let s = '';
  (o.edges || []).forEach(e => {
    const p = o.nodes[e.u], q = o.nodes[e.v], dx = q[0] - p[0], dy = q[1] - p[1], n = Math.hypot(dx, dy);
    const ux = dx / n, uy = dy / n, c = e.hi ? COL.flow : e.dash ? COL.muted : COL.ink, w = e.hi ? 4.5 : 1.8;
    const stroke = ` stroke="${c}" stroke-width="${w}" fill="none"${e.dash ? ' stroke-dasharray="7 6"' : ''}`;
    if(e.bend){
      /* the control point sits twice the bow away from the chord's midpoint */
      const nx = -uy, ny = ux, k = [(p[0] + q[0])/2 + nx*2*e.bend, (p[1] + q[1])/2 + ny*2*e.bend];
      const sn = Math.hypot(k[0] - p[0], k[1] - p[1]), sx = (k[0] - p[0])/sn, sy = (k[1] - p[1])/sn;
      const tn = Math.hypot(q[0] - k[0], q[1] - k[1]), tx = (q[0] - k[0])/tn, ty = (q[1] - k[1])/tn;
      /* start on the circle of u, end on the circle of v, short of the head for an arc */
      const a = [p[0] + sx*R, p[1] + sy*R], t = [q[0] - tx*R, q[1] - ty*R], g = e.dir ? 11 : 0, b = [t[0] - tx*g, t[1] - ty*g];
      s += `<path d="M${f(a[0])},${f(a[1])}Q${f(k[0])},${f(k[1])} ${f(b[0])},${f(b[1])}"${stroke}/>`;
      if(e.dir) s += head(t, tx, ty, c);
      /* the label sits outside the bow, at its apex */
      if(e.label != null){ const m = Math.sign(e.bend)*(Math.abs(e.bend) + (e.off || 15));
        s += txt((p[0] + q[0])/2 + nx*m, (p[1] + q[1])/2 + ny*m + 6, e.label, e.hi ? COL.flow : COL.ink, 16); }
      return;
    }
    /* the line runs between the two circles; an arc stops short of its head */
    const a = [p[0] + ux * R, p[1] + uy * R], b = [q[0] - ux * (R + (e.dir ? 11 : 0)), q[1] - uy * (R + (e.dir ? 11 : 0))];
    s += `<path d="M${f(a[0])},${f(a[1])}L${f(b[0])},${f(b[1])}"${stroke}/>`;
    if(e.dir) s += head([q[0] - ux * R, q[1] - uy * R], ux, uy, c);
    if(e.label != null){ const k = e.at || 0.5, off = e.off || 16;
      const m = [p[0] + dx * k - uy * off, p[1] + dy * k + ux * off + 6];
      s += txt(m[0], m[1], e.label, e.hi ? COL.flow : COL.ink, 16); }
  });
  /* the cut: a dashed curve with its capacity */
  if(o.cut){ s += `<path d="M${o.cut.pts.map(p => f(p[0]) + ',' + f(p[1])).join('L')}" fill="none" stroke="${COL.cut}" stroke-width="2.4" stroke-dasharray="9 6"/>`;
    s += txt(o.cut.lx, o.cut.ly, o.cut.label, COL.cut, 16, 'start'); }
  Object.entries(o.nodes).forEach(([id, p]) => {
    /* o.blank leaves a node unnamed, for a name tagged beside it */
    s += `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${R}" fill="#fff" stroke="${COL.ink}" stroke-width="1.8"/>` + (o.blank ? '' : txt(p[0], p[1] + 6, id, COL.ink, 19)); });
  Object.entries(o.tags || {}).forEach(([id, t]) => { const p = o.nodes[id];
    s += txt(p[0] + (t[1] || 0), p[1] + (t[2] || -34), t[0], COL.ink, 15); });
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${o.aria}">${s}</svg>`;
}
const narrow = (s, pct) => `<div style="max-width:${pct}%;margin:0 auto">${s}</div>`;
const has = (set, u, v) => set.includes(u + v) || set.includes(v + u);

/* section 6.3: nine sites of a city to scale, north up, as in the module.
   The tree of least straight-line length in km, and the next link to Golbasi. */
const GEO = {Sincan:[39.9557,32.5727], Umitkoy:[39.8978,32.6966], Cayyolu:[39.8808,32.7095], Bilkent:[39.8675,32.7426],
  ODTU:[39.8882,32.7842], Golbasi:[39.7950,32.8100], Kizilay:[39.9208,32.8540], Kecioren:[39.9779,32.8679], Mamak:[39.9560,32.9230]};
const MAPN = {};
Object.entries(GEO).forEach(([n, [la, lo]]) => { MAPN[n] = [66 + 17*111.19*Math.cos(39.9*Math.PI/180)*(lo - 32.5727), 56 + 17*111.19*(39.9779 - la)]; });
const MAPE = [['Cayyolu','Umitkoy',2.19,-21],['Bilkent','Cayyolu',3.19,16],['ODTU','Bilkent',4.23,-16],['Kecioren','Mamak',5.29,-16],
  ['Kizilay','Kecioren',6.46,-16],['Kizilay','ODTU',6.97,-16],['Bilkent','Golbasi',9.91,16],['Umitkoy','Sincan',12.37,-24]];
const figMap = () => gfig({W:640, H:460, r:8, blank:true, nodes:MAPN,
  edges:[{u:'ODTU', v:'Golbasi', dash:true, label:'10.59', at:0.45, off:-16}].concat(MAPE.map(([u, v, w, off]) => ({u, v, hi:true, label:w.toFixed(2), off}))),
  tags:{Sincan:['Sincan',0,-18], Umitkoy:['Umitkoy',52,-6], Cayyolu:['Cayyolu',-38,32], Bilkent:['Bilkent',-24,36], ODTU:['ODTU',40,24],
        Golbasi:['Golbasi',0,34], Kizilay:['Kizilay',46,6], Kecioren:['Kecioren',-62,6], Mamak:['Mamak',0,32]},
  aria:'Nine city sites joined by the tree of least straight-line length, each link labelled in km'});

/* ---- the graphs of the chapter ----------------------------------------------
   The same data and layouts as the module (NET6.DATA), drawn by gfig. */
/* section 6.1: a graph and a digraph on five routers */
const K5N = {A:[60,190], B:[290,60], C:[480,180], D:[250,380], E:[580,360]};
const K5E = [['A','B'],['A','C'],['A','D'],['B','C'],['C','D'],['C','E'],['D','E']];
const K5DN = {A:[70,90], B:[320,90], C:[570,90], D:[170,350], E:[460,350]};
const K5DA = [['A','B'],['C','B'],['B','D'],['B','E'],['D','A'],['D','E'],['E','C']];
/* section 6.1: a grid of six sites */
const GRN = {A:[110,110], B:[320,110], C:[530,110], D:[110,330], E:[320,330], F:[530,330]};
const GRE = ['AB','BC','AD','BE','CF','DE','EF'];
/* sections 6.2 and 6.3: the running graph, delays in ms */
const R8N = {A:[50,220], B:[180,85], C:[190,360], D:[310,220], E:[350,385], F:[450,85], G:[480,300], H:[600,200]};
const R8E = [['A','B',3],['A','C',2],['A','D',5],['B','D',2],['B','F',13],['C','D',2],['C','E',5],['D','E',4],
             ['D','F',6],['D','G',3],['E','G',6],['F','G',2],['F','H',3],['G','H',6]];
const R8L = {AB:[0.5,-16], AC:[0.5,16], AD:[0.45,-14], BD:[0.5,-16], BF:[0.5,-16], CD:[0.5,-16], CE:[0.5,16], DE:[0.5,-16],
             DF:[0.5,-16], DG:[0.5,-16], EG:[0.5,16], FG:[0.5,-16], FH:[0.5,-16], GH:[0.5,16]};
/* sections 6.4 and 6.5: the running network, capacities in Gb/s */
const F7N = {A:[50,220], B:[190,80], C:[190,370], D:[330,220], E:[470,80], F:[470,370], G:[600,220]};
const F7A = [['A','B',5],['A','C',4],['A','D',8],['B','D',1],['B','E',3],['E','B',2],['D','C',3],['C','F',5],
             ['D','E',4],['D','F',6],['E','F',1],['F','E',1],['E','G',10],['F','G',6],['G','F',1]];
const F7L = {AB:[0.5,-18], AC:[0.5,18], AD:[0.4,-16], BD:[0.5,18], DC:[0.5,-18], CF:[0.5,18], DE:[0.5,-18], DF:[0.5,18], EG:[0.5,-18]};
const F7B = {BE:16, EB:16, EF:16, FE:16, FG:14, GF:14};
/* how far a bent arc's label sits beyond its bow: wider for the f/u labels */
const F7O = {BE:15, EB:15, EF:24, FE:24, FG:22, GF:22};
const F7F = {AB:3, AC:4, AD:7, BD:0, BE:3, EB:0, DC:0, CF:4, DE:4, DF:3, EF:0, FE:1, EG:8, FG:6, GF:0};
/* section 6.4: four nodes, each link one unit in either direction */
const U4N = {A:[70,220], C:[320,80], D:[320,360], B:[570,220]};

const r8edge = (u, v, w, x) => Object.assign({u, v, label:String(w), at:R8L[u+v][0], off:R8L[u+v][1]}, x || {});
const f7arc = (u, v, label, x) => Object.assign({u, v, dir:true, label},
  F7B[u+v] ? {bend:F7B[u+v], off:F7O[u+v]} : {at:F7L[u+v][0], off:F7L[u+v][1]}, x || {});

const figK5G = () => gfig({nodes:K5N, edges:K5E.map(([u, v]) => ({u, v})), aria:'A graph on five routers with seven edges'});
const figK5D = () => gfig({nodes:K5DN, edges:K5DA.map(([u, v]) => ({u, v, dir:true})), aria:'A digraph on five routers with seven arcs'});
const figGrid = keep => gfig({nodes:GRN, edges:GRE.map(e => ({u:e[0], v:e[1], hi:keep.includes(e), dash:!keep.includes(e)})),
  aria:'A spanning tree of the grid of six sites'});
const figR8 = () => gfig({nodes:R8N, edges:R8E.map(([u, v, w]) => r8edge(u, v, w)),
  aria:'The running graph: eight routers and fourteen weighted edges'});
const SPT = ['AB', 'AC', 'CD', 'CE', 'DG', 'GF', 'FH'], ROUTE = ['AC', 'CD', 'DG', 'GF', 'FH'];
const figSP = () => gfig({nodes:R8N, edges:R8E.map(([u, v, w]) => r8edge(u, v, w, {hi:has(ROUTE, u, v), dash:!has(SPT, u, v)})),
  tags:{A:['0',0,-36], B:['3, A',0,-34], C:['2, A',0,50], D:['4, C',0,-34], E:['7, C',0,50], F:['9, G',0,-34], G:['7, D',30,52], H:['12, F',0,-34]},
  aria:'Shortest routes from A. The route to H is drawn thick'});
const MSTE = ['AC', 'BD', 'CD', 'DE', 'DG', 'FG', 'FH'];
const figTree = () => gfig({nodes:R8N, edges:R8E.map(([u, v, w]) => r8edge(u, v, w, {hi:has(MSTE, u, v), dash:!has(MSTE, u, v)})),
  aria:'The minimum spanning tree of the running graph'});
const figNet = () => gfig({nodes:F7N, edges:F7A.map(([u, v, c]) => f7arc(u, v, String(c))),
  aria:'The running network: seven nodes and fifteen arcs with capacities'});
const figFlow = () => gfig({nodes:F7N, edges:F7A.map(([u, v, c]) => f7arc(u, v, `${F7F[u+v]}/${c}`, {hi:F7F[u+v] === c})),
  cut:{pts:[[405,8],[410,105],[440,150],[500,165],[545,210],[610,300],[630,425]], label:'capacity 14', lx:416, ly:22},
  aria:'The maximum flow of the running network and its minimum cut'});
/* the unit network after the first path, and its final flow */
const figU4 = k => gfig({nodes:U4N, edges:k === 1
  ? [{u:'A', v:'C', dir:true, hi:true, label:'1', off:-16}, {u:'C', v:'D', dir:true, hi:true, label:'1'}, {u:'D', v:'B', dir:true, hi:true, label:'1'},
     {u:'A', v:'D'}, {u:'C', v:'B'}]
  : [{u:'A', v:'C', dir:true, hi:true, label:'1', off:-16}, {u:'C', v:'B', dir:true, hi:true, label:'1', off:-16}, {u:'A', v:'D', dir:true, hi:true, label:'1'},
     {u:'D', v:'B', dir:true, hi:true, label:'1'}, {u:'C', v:'D', dash:true, label:'0'}],
  aria:k === 1 ? 'The first path A, C, D, B with one unit' : 'The final flow of value 2. The middle link carries nothing'});

window.C6 = [

{t:'h1', num:'CHAPTER 6', text:'Graphs and network algorithms'},
{t:'p', lead:true, text:'A communication network is a set of nodes joined by links. Three questions recur: the fastest route, the cheapest design that connects every node, and the most traffic that can cross the network.'},
{t:'p', text:'Each question has an algorithm that solves it exactly by hand on a small graph. This chapter runs each one step by step. Chapter 7 uses them inside larger models.'},

/* ---------------------------------------------------------------- 6.1 */
{t:'h2', num:'6.1', text:'Graph terms'},
{t:'p', text:'A <b>graph</b> $G=(V,E)$ has a set of nodes $V$ and a set of links $E$. A link with no direction is an <b>edge</b> $\\{i,j\\}$. A link with a direction is an <b>arc</b> $(i,j)$, from $i$ to $j$.'},
{t:'p', text:'A graph whose links are arcs is a <b>directed graph</b>, or digraph. A one-way fibre or a downlink is an arc. A two-way link is an edge.'},
{t:'p', text:'Figure 6.1 shows a graph and Figure 6.2 a digraph, each on five routers. The graph has seven edges and the digraph has seven arcs.'},
{t:'figrow', n:2, items:[
 {svg:figK5G, cap:'A graph on five routers. Its seven links are edges, with no direction.', short:'A graph on five routers.'},
 {svg:figK5D, cap:'A digraph on five routers. Its seven links are arcs, each with a direction.', short:'A digraph on five routers.'}]},
{t:'p', text:'A <b>chain</b> is a sequence of nodes in which each pair of neighbours is joined by a link, in any direction. A <b>path</b> is a chain that follows every arc in its own direction. A <b>cycle</b> is a chain that returns to its start and uses no link twice.'},
{t:'p', text:'In the digraph, $A\\to B\\to D\\to E$ is a path, because $(A,B)$, $(B,D)$ and $(D,E)$ are all arcs. The sequence $A,B,C,E$ is a chain but not a path. It crosses $(C,B)$ and $(E,C)$ against their direction.'},
{t:'p', text:'In the graph, $A,B,C,E$ and $A,D,C,E$ are chains. The sequence $A,B,C,E,D,A$ is a cycle. The sequence $A,B,C,D,E,C,B,A$ also returns to $A$, but it is not a cycle: it uses $\\{A,B\\}$ and $\\{B,C\\}$ twice.'},
{t:'p', text:'A graph is <b>connected</b> when a chain joins every pair of nodes. A <b>tree</b> is a connected graph with no cycle. A tree on $n$ nodes has exactly $n-1$ edges.'},
{t:'p', text:'To see this, note that a tree with $n\\ge2$ nodes has a leaf, a node with one edge. Removing the leaf and its edge leaves a tree on $n-1$ nodes.'},
{t:'p', text:'A single node has zero edges. Each added leaf adds one node and one edge, so $n$ nodes carry $n-1$ edges.'},
{t:'p', text:'A <b>spanning tree</b> of $G$ is a tree that uses only links of $G$ and reaches every node. Figures 6.3 and 6.4 show two spanning trees of a grid of six sites.'},
{t:'figrow', n:2, items:[
 {svg:()=>figGrid(['AB','BC','BE','DE','EF']), cap:'A spanning tree of the grid. It keeps five of the seven edges and drops $\\{A,D\\}$ and $\\{C,F\\}$.', short:'A first spanning tree of the grid.'},
 {svg:()=>figGrid(['AB','BC','AD','CF','EF']), cap:'A second spanning tree of the same grid. It drops $\\{B,E\\}$ and $\\{D,E\\}$.', short:'A second spanning tree of the grid.'}]},
{t:'p', text:'The grid has $7$ edges, and each spanning tree keeps $6-1=5$ of them. A graph usually has many spanning trees.'},
{t:'p', text:'Five edges alone do not make a spanning tree. The set $\\{A,B\\}$, $\\{B,C\\}$, $\\{A,D\\}$, $\\{B,E\\}$, $\\{D,E\\}$ closes the cycle $A,B,E,D,A$ and leaves $F$ unreached.'},
{t:'p', text:'Figure 6.5 shows the running graph of the chapter: eight routers and fourteen edges. Each number is the delay of the edge in ms.'},
{t:'fig', svg:()=>narrow(figR8(), 70), cap:'The running graph: eight nodes, fourteen edges. Each number is the delay of the edge in ms.', short:'The running graph.'},
{t:'p', text:'A <b>network</b> adds a capacity $u_{ij}$ to each arc, the most it can carry. A <b>flow</b> puts an amount $f_{ij}$ on each arc, with two rules.'},
{t:'eq', tex:'\\begin{aligned}0&\\le f_{ij}\\le u_{ij}\\quad\\text{for every arc}\\\\\\sum_{i}f_{ij}&=\\sum_{k}f_{jk}\\quad\\text{at every node }j\\ne s,t\\end{aligned}'},
{t:'p', text:'The second rule is <b>conservation</b>: what flows into an inner node flows out of it. The <b>source</b> $s$ puts flow in and the <b>sink</b> $t$ takes it out. The <b>value</b> $v$ of a flow is the net flow out of $s$: what leaves $s$ minus what enters it.'},
{t:'p', text:'This equals the net flow into $t$. Add the balance rows of all nodes. Each arc enters one row and leaves another, so the sum is $0$. The inner rows are $0$, so the source row equals minus the sink row.'},
{t:'p', text:'Figure 6.6 shows the running network, with source $A$ and sink $G$. The links $B$–$E$, $E$–$F$ and $F$–$G$ carry one arc in each direction, each with its own capacity.'},
{t:'fig', svg:()=>narrow(figNet(), 70), cap:'The running network: seven nodes, fifteen arcs. Each number is the capacity of the arc in Gb/s. A curved pair is two arcs between the same nodes.', short:'The running network.'},
{t:'box', kind:'err', hd:'Common error', html:'Common error: call a chain that runs against an arc a path. A path follows every arc in its own direction.'},

/* ---------------------------------------------------------------- 6.2 */
{t:'h2', num:'6.2', text:'Shortest route: Dijkstra’s algorithm'},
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
{t:'p', text:'Table 6.1 runs the algorithm from $A$ on the running graph. Each row makes one node permanent and then updates its neighbours.'},
{t:'table', cap:'Dijkstra’s algorithm from $A$ on the running graph. A boxed label is made permanent in that row. Brackets mark a tentative label after the update.', short:'Dijkstra on the running graph.',
 head:['Step','Permanent','$A$','$B$','$C$','$D$','$E$','$F$','$G$','$H$'],
 rows:[['$1$','$A$','$\\boxed{0}$','$[3,A]$','$[2,A]$','$[5,A]$','$\\infty$','$\\infty$','$\\infty$','$\\infty$'],
       ['$2$','$C$','','$[3,A]$','$\\boxed{2,A}$','$[4,C]$','$[7,C]$','$\\infty$','$\\infty$','$\\infty$'],
       ['$3$','$B$','','$\\boxed{3,A}$','','$[4,C]$','$[7,C]$','$[16,B]$','$\\infty$','$\\infty$'],
       ['$4$','$D$','','','','$\\boxed{4,C}$','$[7,C]$','$[10,D]$','$[7,D]$','$\\infty$'],
       ['$5$','$E$','','','','','$\\boxed{7,C}$','$[10,D]$','$[7,D]$','$\\infty$'],
       ['$6$','$G$','','','','','','$[9,G]$','$\\boxed{7,D}$','$[13,G]$'],
       ['$7$','$F$','','','','','','$\\boxed{9,G}$','','$[12,F]$'],
       ['$8$','$H$','','','','','','','','$\\boxed{12,F}$']]},
{t:'p', text:'Each update compares the old label with the route through the new permanent node.'},
{t:'ul', items:[
 'Step 2, through $C$: $D$ falls from $5$ to $2+2=4$, and $E$ gets $2+5=7$.',
 'Step 3, through $B$: $D$ would get $3+2=5>4$ and keeps $4$. $F$ gets $3+13=16$.',
 'Step 4, through $D$: $E$ would get $4+4=8>7$. $F$ falls to $4+6=10$, and $G$ gets $4+3=7$.',
 'Step 5: $E$ and $G$ tie at $7$, and the tie goes to $E$. Through $E$, $G$ would get $7+6=13>7$.',
 'Step 6, through $G$: $F$ falls to $7+2=9$, and $H$ gets $7+6=13$.',
 'Step 7, through $F$: $H$ falls to $9+3=12$.']},
{t:'p', text:'Read the route backwards along the predecessors: $H\\leftarrow F\\leftarrow G\\leftarrow D\\leftarrow C\\leftarrow A$. The route is $A\\to C\\to D\\to G\\to F\\to H$.'},
{t:'eq', tex:'d_H=2+2+3+2+3=12'},
{t:'p', text:'Figure 6.7 shows the final labels. The predecessors form the <b>shortest-path tree</b> from $A$: one shortest route to every node.'},
{t:'fig', svg:()=>narrow(figSP(), 70), cap:'The final labels $d_j,\\,p_j$. Solid edges form the shortest-path tree. The route to $H$ is drawn thick, and dashed edges are on no shortest route.', short:'Shortest routes from $A$.'},
{t:'p', text:'The shortest-path tree uses $\\{A,B\\}$, $\\{A,C\\}$, $\\{C,D\\}$, $\\{C,E\\}$, $\\{D,G\\}$, $\\{F,G\\}$ and $\\{F,H\\}$. Its total weight is $3+2+2+5+3+2+3=20$.'},
{t:'p', text:'Each of the $n$ steps searches the tentative labels for the smallest. With a plain list that costs about $n^2$ operations. With a heap of labels the count stays near $m+n\\log n$ for $m$ links.'},
{t:'p', text:'The weights must be non-negative. Take arcs $A\\to B$ with $2$, $A\\to C$ with $3$ and $C\\to B$ with $-2$. Dijkstra makes $B$ permanent with $2$, but $A\\to C\\to B$ has length $3+(-2)=1$.'},
{t:'ex', hd:'Example 6.1 &middot; A seven-router backbone', rows:[
 ['Given','Edges with delays in ms: $\\{A,B\\}\\,4$, $\\{A,C\\}\\,2$, $\\{B,C\\}\\,1$, $\\{B,D\\}\\,5$, $\\{C,D\\}\\,8$, $\\{C,E\\}\\,10$, $\\{D,E\\}\\,2$, $\\{D,F\\}\\,6$, $\\{E,F\\}\\,3$, $\\{E,G\\}\\,5$, $\\{F,G\\}\\,1$.'],
 ['Find','The shortest route from $A$ to $G$.'],
 ['Method','Dijkstra’s algorithm from $A$. It fits because every delay is non-negative, so each permanent label is final.'],
 ['Step 1','$A$ is permanent with $0$. Each neighbour gets the delay of its edge, with predecessor $A$. $$\\begin{aligned}d_B&=4\\\\d_C&=2\\end{aligned}$$'],
 ['Step 2','$C$ has the smallest tentative label, so it becomes permanent with $2$. Its neighbours are updated through $C$. $$\\begin{aligned}d_B&=\\min\\{4,\\,2+1\\}=3\\\\d_D&=2+8=10\\\\d_E&=2+10=12\\end{aligned}$$'],
 ['Step 3','$B$ becomes permanent with $3$. $$d_D=\\min\\{10,\\,3+5\\}=8$$'],
 ['Step 4','$D$ becomes permanent with $8$. $$\\begin{aligned}d_E&=\\min\\{12,\\,8+2\\}=10\\\\d_F&=8+6=14\\end{aligned}$$'],
 ['Step 5','$E$ becomes permanent with $10$. $$\\begin{aligned}d_F&=\\min\\{14,\\,10+3\\}=13\\\\d_G&=10+5=15\\end{aligned}$$'],
 ['Step 6','$F$ becomes permanent with $13$. Then $G$ becomes permanent with the label below. $$d_G=\\min\\{15,\\,13+1\\}=14$$'],
 ['Solution','Read the predecessors back from $G$. $$\\begin{aligned}G&\\leftarrow F\\leftarrow E\\leftarrow D\\leftarrow B\\leftarrow C\\leftarrow A\\\\d_G&=2+1+5+2+3+1=14\\end{aligned}$$ The route is $A\\to C\\to B\\to D\\to E\\to F\\to G$.'],
 ['Check','$G$ has two links. Through $F$ the length is $13+1=14$, and through $E$ it is $10+5=15$. If $\\{F,G\\}$ rises from $1$ to $3$, the route through $F$ costs $13+3=16$. Then $G$ keeps $15$, by $A\\to C\\to B\\to D\\to E\\to G$.']
]},
{t:'box', kind:'err', hd:'Common error', html:'Common error: make a node permanent as soon as it gets a label. Only the smallest tentative label is final.'},

/* ---------------------------------------------------------------- 6.3 */
{t:'h2', num:'6.3', text:'Minimum spanning tree'},
{t:'p', text:'A designer must connect every node at least total cost. A design with a cycle can drop one link of the cycle and stay connected, so a cheapest design is a spanning tree. On $8$ nodes it has $7$ edges.'},
{t:'p', text:'A <b>minimum spanning tree</b> is a spanning tree of least total weight. Two greedy algorithms find one.'},
{t:'h3', text:'Prim’s algorithm'},
{t:'p', text:'Prim grows one tree from a start node. At each step it adds the cheapest edge with exactly one end in the tree. An edge with both ends in the tree would close a cycle.'},
{t:'p', text:'Table 6.2 runs Prim from $E$ on the running graph. The third column lists every edge that leaves the tree, cheapest first.'},
{t:'table', cap:'Prim’s algorithm from $E$ on the running graph. The edge added at each step is the first one listed.', short:'Prim on the running graph.',
 head:['Step','Tree','Edges leaving the tree','Added'],
 rows:[['$1$','$E$','$\\{D,E\\}\\,4$, $\\{C,E\\}\\,5$, $\\{E,G\\}\\,6$','$\\{D,E\\}\\,4$'],
       ['$2$','$D,E$','$\\{C,D\\}\\,2$, $\\{B,D\\}\\,2$, $\\{D,G\\}\\,3$, $\\{A,D\\}\\,5$, $\\{C,E\\}\\,5$, $\\{D,F\\}\\,6$, $\\{E,G\\}\\,6$','$\\{C,D\\}\\,2$'],
       ['$3$','$C,D,E$','$\\{B,D\\}\\,2$, $\\{A,C\\}\\,2$, $\\{D,G\\}\\,3$, $\\{A,D\\}\\,5$, $\\{D,F\\}\\,6$, $\\{E,G\\}\\,6$','$\\{B,D\\}\\,2$'],
       ['$4$','$B,C,D,E$','$\\{A,C\\}\\,2$, $\\{A,B\\}\\,3$, $\\{D,G\\}\\,3$, $\\{A,D\\}\\,5$, $\\{D,F\\}\\,6$, $\\{E,G\\}\\,6$, $\\{B,F\\}\\,13$','$\\{A,C\\}\\,2$'],
       ['$5$','$A,B,C,D,E$','$\\{D,G\\}\\,3$, $\\{D,F\\}\\,6$, $\\{E,G\\}\\,6$, $\\{B,F\\}\\,13$','$\\{D,G\\}\\,3$'],
       ['$6$','$A,B,C,D,E,G$','$\\{F,G\\}\\,2$, $\\{D,F\\}\\,6$, $\\{G,H\\}\\,6$, $\\{B,F\\}\\,13$','$\\{F,G\\}\\,2$'],
       ['$7$','$A,\\dots,G$','$\\{F,H\\}\\,3$, $\\{G,H\\}\\,6$','$\\{F,H\\}\\,3$']]},
{t:'p', text:'Two steps meet a tie. At step 2, $\\{B,D\\}$ and $\\{C,D\\}$ both weigh $2$, and $\\{C,D\\}$ is taken. At step 3, $\\{A,C\\}$ and $\\{B,D\\}$ tie, and $\\{B,D\\}$ is taken.'},
{t:'p', text:'Either choice at a tie gives a tree of the same weight. Here the other choices give the same tree, with its edges added in another order.'},
{t:'eq', tex:'4+2+2+2+3+2+3=18'},
{t:'h3', text:'Kruskal’s algorithm'},
{t:'p', text:'Kruskal sorts all edges by weight, a tie in name order. It keeps each edge unless it closes a cycle with the edges already kept, and stops at $n-1$ edges.'},
{t:'table', cap:'Kruskal’s algorithm on the running graph. Edges after the eighth are not needed.', short:'Kruskal on the running graph.',
 head:['Order','Edge','Weight','Decision'],
 rows:[['$1$','$\\{A,C\\}$','$2$','kept'],['$2$','$\\{B,D\\}$','$2$','kept'],['$3$','$\\{C,D\\}$','$2$','kept'],['$4$','$\\{F,G\\}$','$2$','kept'],
       ['$5$','$\\{A,B\\}$','$3$','skipped: cycle $A,B,D,C,A$'],['$6$','$\\{D,G\\}$','$3$','kept'],['$7$','$\\{F,H\\}$','$3$','kept'],['$8$','$\\{D,E\\}$','$4$','kept']]},
{t:'p', text:'The seven kept edges are the tree Prim found. Their weights add to the same total.'},
{t:'eq', tex:'2+2+2+2+3+3+4=18'},
{t:'fig', svg:()=>narrow(figTree(), 70), cap:'The minimum spanning tree of the running graph, of weight $18$. Dashed edges are not in the tree.', short:'The minimum spanning tree.'},
{t:'p', text:'Both algorithms rest on the <b>cut property</b>. Split the nodes into two groups. The cheapest edge between the groups belongs to some minimum spanning tree.'},
{t:'p', text:'The proof exchanges one edge. Take a minimum tree $T$ without the cheapest crossing edge $e$. If $e$ is already in $T$, there is nothing to show. Otherwise adding $e$ closes one cycle, and the cycle crosses back on another edge $f$. Removing $f$ breaks that cycle and keeps every node connected, so $T+e-f$ is a spanning tree.'},
{t:'eq', tex:'w(T+e-f)=w(T)+w_e-w_f\\le w(T)'},
{t:'p', text:'So $T+e-f$ is also a minimum tree, and it holds $e$.'},
{t:'p', text:'Between $\\{A,B,C,D\\}$ and $\\{E,F,G,H\\}$ the edges weigh $13$, $5$, $4$, $6$ and $3$. So $\\{D,G\\}$, of weight $3$, is in the tree.'},
{t:'p', text:'A minimum spanning tree is not a shortest-path tree. In the spanning tree the route from $A$ to $E$ is $A,C,D,E$, of length $2+2+4=8$. The shortest route $A\\to C\\to E$ has length $7$.'},
{t:'p', text:'The other way round, the shortest-path tree from $A$ weighs $20$. That is more than the $18$ of the minimum spanning tree.'},
{t:'ex', hd:'Example 6.2 &middot; Prim on eight sites', rows:[
 ['Given','Eight sites and link costs $\\{A,B\\}\\,4$, $\\{A,C\\}\\,7$, $\\{B,C\\}\\,3$, $\\{B,D\\}\\,6$, $\\{C,E\\}\\,5$, $\\{D,E\\}\\,2$, $\\{D,F\\}\\,8$, $\\{E,F\\}\\,4$, $\\{E,G\\}\\,9$, $\\{F,G\\}\\,3$, $\\{F,H\\}\\,7$, $\\{G,H\\}\\,2$.'],
 ['Find','A cheapest set of links that reaches all eight sites.'],
 ['Method','Prim from $A$, adding the cheapest link that leaves the tree. A cheapest connected design is a spanning tree, so it fits. No tie occurs in this run.'],
 ['Step 1','The edges leaving $\\{A\\}$ are $AB\\,4$ and $AC\\,7$. Add $\\{A,B\\}$. The total is $4$.'],
 ['Step 2','The edges leaving $\\{A,B\\}$ are $BC\\,3$, $BD\\,6$ and $AC\\,7$. Add $\\{B,C\\}$. The total is $7$.'],
 ['Step 3','The edges leaving $\\{A,B,C\\}$ are $CE\\,5$ and $BD\\,6$. $AC$ now joins two tree nodes, so it is out. Add $\\{C,E\\}$. The total is $12$.'],
 ['Step 4','The edges leaving the tree are $DE\\,2$, $EF\\,4$, $BD\\,6$ and $EG\\,9$. Add $\\{D,E\\}$. The total is $14$.'],
 ['Step 5','The edges leaving the tree are $EF\\,4$, $DF\\,8$ and $EG\\,9$. Add $\\{E,F\\}$. The total is $18$.'],
 ['Step 6','The edges leaving the tree are $FG\\,3$, $FH\\,7$ and $EG\\,9$. Add $\\{F,G\\}$. The total is $21$.'],
 ['Step 7','The edges leaving the tree are $GH\\,2$ and $FH\\,7$. Add $\\{G,H\\}$. The total is $23$.'],
 ['Solution','The seven edges reach all eight sites. $$4+3+5+2+4+3+2=23$$'],
 ['Check','Kruskal takes $\\{D,E\\}\\,2$, $\\{G,H\\}\\,2$, $\\{B,C\\}\\,3$, $\\{F,G\\}\\,3$, $\\{A,B\\}\\,4$, $\\{E,F\\}\\,4$ and $\\{C,E\\}\\,5$: the same seven links. If $\\{D,F\\}$ falls from $8$ to $3$, it closes the cycle $D,E,F$ and replaces $\\{E,F\\}\\,4$. The cost becomes $23-4+3=22$.']
]},
{t:'box', kind:'err', hd:'Common error', html:'Common error: in Prim, add the cheapest edge out of the last node added. Prim takes the cheapest edge out of the whole tree.'},
{t:'h3', text:'A tree on a city map'},
{t:'p', text:'Figure 6.9 joins nine sites of a city. A link costs its straight-line length in km, computed from latitude and longitude on a sphere of radius $6371$ km.'},
{t:'fig', svg:()=>narrow(figMap(), 70), cap:'Nine sites drawn to scale, north up. The thick links form the tree of least total length, in km. The dashed link is the next shortest way to reach Golbasi.', short:'A spanning tree on a city map.'},
{t:'p', text:'Kruskal sorts all $36$ pairs by length. The first eight links that close no cycle form the tree. Its length is the sum of the eight links.'},
{t:'eq', tex:'\\begin{aligned}&2.19+3.19+4.23+5.29\\\\&+6.46+6.97+9.91+12.37=50.61\\end{aligned}'},
{t:'p', text:'Length must be measured in km, not in degrees. At this latitude a degree of longitude is about $85$ km, and a degree of latitude about $111$ km.'},
{t:'p', text:'In degrees, Golbasi is nearer to ODTU: $0.0967^\\circ$ against $0.0990^\\circ$ to Bilkent. In km the order reverses, $10.59>9.91$. The tree built in degrees is $51.29$ km long.'},
{t:'p', text:'Along roads every link is longer, here by a factor of $1.1$ to $1.9$. The road tree, on given road lengths, keeps seven of the same links and joins Golbasi to ODTU. It is $69.87$ km long.'},

/* ---------------------------------------------------------------- 6.4 */
{t:'h2', num:'6.4', text:'Maximum flow: Ford–Fulkerson'},
{t:'p', text:'The maximum-flow problem asks for the largest value $v$ that the network can carry from source to sink. In the running network all flow leaves $A$ on its out-arcs, so $v\\le5+4+8=17$.'},
{t:'p', text:'An arc with flow can take more flow forwards, or give some back. The <b>residual capacity</b> $r_{ij}$ says how much more can go from $i$ to $j$.'},
{t:'eq', tex:'r_{ij}=u_{ij}-f_{ij}+f_{ji}'},
{t:'p', text:'The first part, $u_{ij}-f_{ij}$, is the room left on the arc $(i,j)$. The second part, $f_{ji}$, is flow on the opposite arc that a push from $i$ to $j$ can cancel. Where an arc is absent, its $u$ and $f$ are $0$.'},
{t:'p', text:'The <b>residual graph</b> holds every pair $(i,j)$ with $r_{ij}>0$. A pair that exists only because of $f_{ji}$ is a <b>backward arc</b>.'},
{t:'p', text:'An <b>augmenting path</b> is a path from source to sink in the residual graph. Its <b>bottleneck</b> $\\delta$ is the smallest residual on it. Ford–Fulkerson repeats three moves.'},
{t:'ol', items:[
 'Find an augmenting path in the residual graph.',
 'Push $\\delta$ along it. On each step from $i$ to $j$, first cancel flow on $(j,i)$, then add the rest to $(i,j)$.',
 'Stop when no augmenting path is left.']},
{t:'p', text:'Table 6.4 runs Ford–Fulkerson on the running network along five paths, in a fixed order. The residuals are read just before each push.'},
{t:'table', cap:'Ford–Fulkerson on the running network, from $A$ to $G$.', short:'Ford–Fulkerson on the running network.',
 head:['Step','Augmenting path','Residuals on it','$\\delta$','Value'],
 rows:[['$1$','$A\\to D\\to E\\to G$','$8,\\,4,\\,10$','$4$','$4$'],
       ['$2$','$A\\to B\\to E\\to G$','$5,\\,3,\\,6$','$3$','$7$'],
       ['$3$','$A\\to C\\to F\\to G$','$4,\\,5,\\,6$','$4$','$11$'],
       ['$4$','$A\\to D\\to F\\to G$','$4,\\,6,\\,2$','$2$','$13$'],
       ['$5$','$A\\to D\\to F\\to E\\to G$','$2,\\,4,\\,1,\\,3$','$1$','$14$']]},
{t:'p', text:'Each push fills one arc. Path 1 fills $(D,E)$ at $4$. Path 2 fills $(B,E)$ at $3$. Path 3 fills $(A,C)$ at $4$.'},
{t:'p', text:'Path 4 finds $r_{FG}=6-4=2$ and fills $(F,G)$. Path 5 reaches $E$ through the arc $(F,E)$ of capacity $1$ and fills it.'},
{t:'p', text:'After path 5, $A$ still reaches $B$ with $r_{AB}=2$ and $D$ with $r_{AD}=1$. From these it reaches $C$ and $F$. Every pair from these nodes into $E$ or $G$ has residual $0$, so no augmenting path is left.'},
{t:'p', text:'The final flow is $f_{AB}=3$, $f_{AC}=4$, $f_{AD}=7$, $f_{BE}=3$, $f_{CF}=4$, $f_{DE}=4$, $f_{DF}=3$, $f_{FE}=1$, $f_{FG}=6$ and $f_{EG}=8$. Every other arc carries $0$.'},
{t:'p', text:'The flow leaves $A$ as $3+4+7=14$ and reaches $G$ as $8+6=14$. Conservation holds at each inner node, inflow on the left and outflow on the right.'},
{t:'eq', tex:'\\begin{aligned}B&:\\ 3=3\\\\C&:\\ 4=4\\\\D&:\\ 7=4+3\\\\E&:\\ 3+4+1=8\\\\F&:\\ 4+3=1+6\\end{aligned}'},
{t:'p', text:'Another order of paths can split the $14$ units differently over the arcs. Every maximum flow still has the value $14$.'},
{t:'h3', text:'Cancelling flow'},
{t:'p', text:'A backward arc lets a later path undo flow that an earlier path placed badly. Figures 6.9 and 6.10 show it on four nodes with source $A$ and sink $B$. Each link carries $1$ unit in either direction.'},
{t:'p', text:'Path 1 is $A\\to C\\to D\\to B$ with $\\delta=1$. Afterwards $r_{CD}=1-1+0=0$, but $r_{DC}=1-0+1=2$. That is the own capacity of $(D,C)$ plus the unit on $(C,D)$ that can be cancelled.'},
{t:'p', text:'Path 2 is $A\\to D\\to C\\to B$, with residuals $1$, $2$ and $1$, so $\\delta=1$. The step from $D$ to $C$ first cancels the unit on $(C,D)$.'},
{t:'figrow', n:2, items:[
 {svg:()=>figU4(1), cap:'After the first path: one unit on $A\\to C\\to D\\to B$.', short:'The first augmenting path.'},
 {svg:()=>figU4(2), cap:'After the second path: one unit on $A\\to C\\to B$ and one on $A\\to D\\to B$. The link $C$–$D$ carries nothing.', short:'The final flow of value $2$.'}]},
{t:'p', text:'The final flow has value $2$, and the link $C$–$D$ carries nothing. Suppose instead that $C$–$D$ were the one arc $(C,D)$. Path 2 would then rest only on the backward residual $r_{DC}=f_{CD}=1$.'},
{t:'p', text:'A search that ignores backward arcs would stop after path 1 at value $1$. From $D$, the only forward arc $(D,B)$ is already full.'},
{t:'ex', hd:'Example 6.3 &middot; A nine-node network', rows:[
 ['Given','Arcs with capacities in Gb/s: $(A,B)\\,6$, $(A,C)\\,7$, $(B,D)\\,4$, $(B,E)\\,5$, $(C,E)\\,3$, $(C,F)\\,4$, $(D,G)\\,3$, $(E,G)\\,5$, $(E,H)\\,4$, $(F,H)\\,3$, $(G,T)\\,4$, $(H,T)\\,5$.'],
 ['Find','A maximum flow from $A$ to $T$.'],
 ['Method','Ford–Fulkerson along five augmenting paths, reading the residuals before each push. It fits because every capacity is an integer, so each $\\delta$ is an integer too.'],
 ['Step 1','Path $A\\to B\\to D\\to G\\to T$ has residuals $6,4,3,4$. So $\\delta=3$, and the value is $3$.'],
 ['Step 2','Path $A\\to B\\to E\\to G\\to T$ has residuals $3,5,5,1$. So $\\delta=1$, and the value is $4$.'],
 ['Step 3','Path $A\\to B\\to E\\to H\\to T$ has residuals $2,4,4,5$. So $\\delta=2$, and the value is $6$.'],
 ['Step 4','Path $A\\to C\\to E\\to H\\to T$ has residuals $7,3,2,3$. So $\\delta=2$, and the value is $8$.'],
 ['Step 5','Path $A\\to C\\to F\\to H\\to T$ has residuals $5,4,3,1$. So $\\delta=1$, and the value is $9$.'],
 ['Solution','No augmenting path is left. $$v=3+1+2+2+1=9$$ The final flows are $f_{AB}=6$, $f_{AC}=3$, $f_{BD}=3$, $f_{BE}=3$, $f_{CE}=2$, $f_{CF}=1$, $f_{DG}=3$, $f_{EG}=1$, $f_{EH}=4$, $f_{FH}=1$, $f_{GT}=4$ and $f_{HT}=5$.'],
 ['Check','Both arcs into $T$ are full, and $4+5=9$. Each inner node passes on what it gets, inflow on the left. $$\\begin{aligned}B&:\\ 6=3+3\\\\C&:\\ 3=2+1\\\\E&:\\ 3+2=1+4\\\\G&:\\ 3+1=4\\\\H&:\\ 4+1=5\\end{aligned}$$ $D$ and $F$ pass on $3$ and $1$.']
]},
{t:'box', kind:'err', hd:'Common error', html:'Common error: search only forward arcs. A backward arc can carry an augmenting path that forward arcs cannot.'},

/* ---------------------------------------------------------------- 6.5 */
{t:'h2', num:'6.5', text:'Minimum cut'},
{t:'p', text:'A <b>cut</b> $(X,\\bar X)$ splits the nodes into a set $X$ that holds the source and its complement $\\bar X$ that holds the sink. Its <b>capacity</b> adds the arcs from $X$ to $\\bar X$ only.'},
{t:'eq', tex:'u(X,\\bar X)=\\sum_{i\\in X,\\;j\\in\\bar X}u_{ij}'},
{t:'p', text:'An arc from $\\bar X$ back into $X$ adds nothing. In the running network, $X=\\{A,B\\}$ has the arcs $(A,C)$, $(A,D)$, $(B,D)$ and $(B,E)$ leaving it. The arc $(E,B)$ points into $X$.'},
{t:'eq', tex:'u(\\{A,B\\},\\bar X)=4+8+1+3=16'},
{t:'p', text:'Every unit of flow from source to sink crosses every cut. To see it, add the balance rows of the nodes in $X$. Arcs inside $X$ cancel, and the source row gives $v$.'},
{t:'eq', tex:'v=\\textstyle\\sum_{\\text{out of }X}f_{ij}-\\sum_{\\text{into }X}f_{ij}\\le u(X,\\bar X)'},
{t:'p', text:'So no flow exceeds the capacity of any cut. The <b>max-flow min-cut theorem</b> says the two meet.'},
{t:'eqbox', cap:'Max-flow min-cut theorem', tex:'\\max\\ v=\\min\\ u(X,\\bar X)', after:'The largest flow value equals the smallest cut capacity.'},
{t:'p', text:'Ford–Fulkerson finds the minimum cut as well. At the end, let $X$ be the set of nodes reachable from the source along positive residuals. No augmenting path is left, so the sink is not in $X$ and $X$ is a cut. No residual leaves $X$. So every arc out of $X$ is full and every arc into $X$ is empty, and the inequality above holds with equality.'},
{t:'p', text:'In the running network $X=\\{A,B,C,D,F\\}$. The arcs out of it are $(B,E)$, $(D,E)$, $(F,E)$ and $(F,G)$. The arcs into it, $(E,B)$, $(E,F)$ and $(G,F)$, carry $0$.'},
{t:'eq', tex:'u(X,\\bar X)=3+4+1+6=14'},
{t:'fig', svg:()=>narrow(figFlow(), 70), cap:'The maximum flow of the running network. Each arc reads $f/u$. A thick arc is full. The dashed curve is the minimum cut $X=\\{A,B,C,D,F\\}$ of capacity $14$.', short:'The maximum flow and the minimum cut.'},
{t:'p', text:'Table 6.5 compares this cut with three others. The network has $2^5=32$ cuts, and only $X=\\{A,B,C,D,F\\}$ reaches $14$.'},
{t:'table', cap:'Four cuts of the running network and their capacities.', short:'Cuts of the running network.',
 head:['$X$','Arcs from $X$ to $\\bar X$','Capacity'],
 rows:[['$\\{A,B\\}$','$(A,C)\\,4$, $(A,D)\\,8$, $(B,D)\\,1$, $(B,E)\\,3$','$16$'],
       ['$\\{A,B,C,D\\}$','$(B,E)\\,3$, $(C,F)\\,5$, $(D,E)\\,4$, $(D,F)\\,6$','$18$'],
       ['$\\{A,B,C,D,E\\}$','$(C,F)\\,5$, $(D,F)\\,6$, $(E,F)\\,1$, $(E,G)\\,10$','$22$'],
       ['$\\{A,B,C,D,F\\}$','$(B,E)\\,3$, $(D,E)\\,4$, $(F,E)\\,1$, $(F,G)\\,6$','$14$']]},
{t:'ex', hd:'Example 6.4 &middot; The cut of Example 6.3', rows:[
 ['Given','The final flow of Example 6.3, of value $9$.'],
 ['Find','The minimum cut, and a check that it equals the flow.'],
 ['Method','Mark every node reachable from $A$ along positive residuals. Then add the capacities of the arcs that leave the marked set.'],
 ['Step 1','$(A,B)$ is full, but $r_{AC}=4$ reaches $C$.'],
 ['Step 2','From $C$, $r_{CE}=1$ reaches $E$ and $r_{CF}=3$ reaches $F$.'],
 ['Step 3','From $E$, $r_{EG}=4$ reaches $G$. The backward residual $r_{EB}=f_{BE}=3$ reaches $B$.'],
 ['Step 4','From $B$, $r_{BD}=1$ reaches $D$. From $F$, $r_{FH}=2$ reaches $H$. Only $T$ is left out.'],
 ['Solution','$X=\\{A,B,C,D,E,F,G,H\\}$. Only the arcs $(G,T)$ and $(H,T)$ leave it, and both are full. $$u(X,\\bar X)=4+5=9$$'],
 ['Check','The cut capacity equals the flow value $9$, so both are optimal. The cut $X=\\{A\\}$ holds $6+7=13$, more than $9$. Raising $(E,H)$ from $4$ to $5$ leaves the minimum cut at $9$, so the maximum stays $9$. Raising $(H,T)$ from $5$ to $6$ lets $A\\to C\\to F\\to H\\to T$ carry one more unit, with residuals $4,3,2,1$. The maximum becomes $10$.']
]},
{t:'box', kind:'err', hd:'Common error', html:'Common error: add the arcs into $X$ to the cut capacity. Only arcs from $X$ to $\\bar X$ count.'}

];
})();
