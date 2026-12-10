/* Course notes — Chapter 7, Network flow programming.

   The chapter follows Module 7 in its order: the minimum-cost flow program,
   total unimodularity and the integrality it gives, the transportation,
   assignment and transshipment problems, and the problems of Chapter 6
   written as linear programs. The notes carry the full explanation that a
   slide card leaves out. Every number here is also stated on a slide and
   recomputed in verify/verify_m7.py.

   The figures are plain SVG drawn here, in the light colours of the
   optimization roles: a used arc in the flow colour, an unused arc muted and
   dashed. A node is a circle; an arc carries an arrowhead. */
(function(){

const COL = { ink:'#232B33', muted:'#616B76', flow:'#14707F', cut:'#8B3A62', constraint:'#28567E' };

/* ---- a small network drawer ----------------------------------------------
   o: {W, H, nodes:{id:[x,y]}, edges:[{u, v, label, hi, dash, at, off}],
       tags:{id:[text, dx, dy]}, aria}. Every edge is an arc. */
function gfig(o){
  const W = o.W || 640, H = o.H || 440, R = 22, f = v => v.toFixed(1);
  /* a TeX-like label: a single letter is italic, anything else upright */
  const txt = (x, y, t, c, fs, anchor) => `<text x="${f(x)}" y="${f(y)}" font-size="${fs || 17}" fill="${c || COL.ink}" text-anchor="${anchor || 'middle'}"`
    + ` font-family="KaTeX_Main,'Times New Roman',serif" stroke="#fff" stroke-width="4" paint-order="stroke"`
    + `${/^[A-Za-z]$/.test(t) ? ' font-style="italic"' : ''}>${t}</text>`;
  let s = '';
  (o.edges || []).forEach(e => {
    const p = o.nodes[e.u], q = o.nodes[e.v], dx = q[0] - p[0], dy = q[1] - p[1], n = Math.hypot(dx, dy);
    const ux = dx / n, uy = dy / n, c = e.hi ? COL.flow : e.dash ? COL.muted : COL.ink, w = e.hi ? 4.5 : 1.8;
    /* the line runs from the tail circle to just short of the arrowhead */
    const a = [p[0] + ux * R, p[1] + uy * R], b = [q[0] - ux * (R + 11), q[1] - uy * (R + 11)], t = [q[0] - ux * R, q[1] - uy * R];
    s += `<path d="M${f(a[0])},${f(a[1])}L${f(b[0])},${f(b[1])}" stroke="${c}" stroke-width="${w}"${e.dash ? ' stroke-dasharray="7 6"' : ''}/>`;
    s += `<path d="M${f(t[0])},${f(t[1])}L${f(t[0] - ux*13 - uy*6)},${f(t[1] - uy*13 + ux*6)}L${f(t[0] - ux*13 + uy*6)},${f(t[1] - uy*13 - ux*6)}Z" fill="${c}"/>`;
    if(e.label != null){ const k = e.at || 0.5, off = e.off || 16;
      const m = [p[0] + dx * k - uy * off, p[1] + dy * k + ux * off + 6];
      s += txt(m[0], m[1], e.label, e.hi ? COL.flow : COL.ink, 16); }
  });
  Object.entries(o.nodes).forEach(([id, p]) => {
    s += `<circle cx="${p[0]}" cy="${p[1]}" r="${R}" fill="#fff" stroke="${COL.ink}" stroke-width="1.8"/>` + txt(p[0], p[1] + 6, id, COL.ink, 19); });
  Object.entries(o.tags || {}).forEach(([id, t]) => { const p = o.nodes[id];
    s += txt(p[0] + (t[1] || 0), p[1] + (t[2] || -34), t[0], COL.ink, 15); });
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${o.aria}">${s}</svg>`;
}
const narrow = (s, pct) => `<div style="max-width:${pct}%;margin:0 auto">${s}</div>`;

/* ---- the running network R5 ---------------------------------------------- */
const R5N = {A:[80,100], B:[80,350], C:[310,225], D:[530,100], E:[530,350]};
/* arcs: tail, head, lower, upper (null = infinity), cost */
const R5A = [['A','C',0,null,2],['A','D',0,4,5],['B','C',0,null,1],['B','E',1,null,7],['C','D',0,5,2],['C','E',0,3,2],['D','E',0,null,2]];
const R5B = {A:6, B:4, C:0, D:-5, E:-5};
const R5F = {AC:5, AD:1, BC:3, BE:1, CD:5, CE:3, DE:1};
const OFF = {AC:-18, AD:-18, BC:18, BE:18, CD:-18, CE:18, DE:-18};
const TAG = {A:['b = 6',0,-34], B:['b = 4',0,48], C:['b = 0',0,-34], D:['b = −5',0,-34], E:['b = −5',0,48]};
const inf = u => u == null ? '∞' : String(u);

const figNet = () => gfig({nodes:R5N, edges:R5A.map(([u, v, l, h, c]) => ({u, v, label:`[${l}, ${inf(h)}, ${c}]`, off:OFF[u+v]})),
  tags:TAG, aria:'The running network: two gateways, a hub and two cells, each arc labelled with its lower bound, capacity and cost'});
const figOpt = () => gfig({nodes:R5N, edges:R5A.map(([u, v]) => ({u, v, label:String(R5F[u+v]), off:OFF[u+v], hi:true})),
  tags:TAG, aria:'The optimal flow of the running network, of cost 43'});

/* the incidence matrix of R5 as table rows */
const NODES = Object.keys(R5N);
const INC = NODES.map(v => [`$${v}$`].concat(R5A.map(a => `$${(a[0] === v) - (a[1] === v)}$`), [`$${R5B[v]}$`]));

window.C7 = [

{t:'h1', num:'CHAPTER 7', text:'Network flow programming'},
{t:'p', lead:true, text:'Every problem of Chapter 6 moves something across a network. This chapter writes all of them in one form: a linear program with one flow variable on each arc.'},
{t:'p', text:'The form has a useful property. With integral data, its optimal corner is integral, so the simplex method returns whole units without any integer constraint.'},

/* ---------------------------------------------------------------- 7.1 */
{t:'h2', num:'7.1', text:'The minimum-cost flow program'},
{t:'p', text:'A network has nodes and arcs. Each node $i$ has a <b>supply</b> $b_i$. A node with $b_i>0$ sends flow, a node with $b_i<0$ receives it, and a node with $b_i=0$ only forwards it.'},
{t:'p', text:'Each arc $(i,j)$ carries a flow $f_{ij}$. It has a lower bound $\\ell_{ij}$, a capacity $u_{ij}$ and a unit cost $c_{ij}$, written $[\\ell,u,c]$. The <b>minimum-cost flow program</b> is'},
{t:'eq', tex:'\\begin{aligned}\\min\\ z&=\\sum_{(i,j)}c_{ij}f_{ij}\\\\\\sum_{j}f_{ij}-\\sum_{k}f_{ki}&=b_i\\quad\\text{at every node }i\\\\\\ell_{ij}\\le f_{ij}&\\le u_{ij}\\quad\\text{on every arc}\\end{aligned}'},
{t:'p', text:'The middle line is the <b>balance equation</b>: outflow minus inflow equals the supply. A feasible flow exists only when the supplies add up to zero. A model with more supply than demand adds a dummy sink to take the rest.'},
{t:'p', text:'Figure 7.1 shows the running network. Gateways $A$ and $B$ supply $6$ and $4$ units, hub $C$ forwards, and cells $D$ and $E$ need $5$ each.'},
{t:'fig', svg:()=>narrow(figNet(), 70), cap:'The running network. Each arc reads $[\\ell,u,c]$, and each node shows its supply $b$.', short:'The running network.'},
{t:'p', text:'The lower bound $\\ell_{BE}=1$ forces at least one unit onto $(B,E)$, for example to keep a backup link alive. The capacities $u_{AD}=4$, $u_{CD}=5$ and $u_{CE}=3$ limit three links.'},
{t:'h3', text:'The incidence matrix'},
{t:'p', text:'The balance equations have one row per node and one column per arc. Column $(i,j)$ holds $+1$ in row $i$, $-1$ in row $j$ and zeros elsewhere. This is the <b>node–arc incidence matrix</b> $N$, and the equations are $Nf=b$.'},
{t:'table', cap:'The incidence matrix of the running network, with the supplies $b$ in the last column.', short:'The incidence matrix.',
 head:['Node'].concat(R5A.map(a => `$(${a[0]},${a[1]})$`), ['$b$']), rows:INC},
{t:'p', text:'Each column has one $+1$ and one $-1$, so the rows add up to zero. One balance equation is therefore redundant, and $N$ has rank $n-1$ for a connected network on $n$ nodes.'},
{t:'box', kind:'err', hd:'Common error', html:'Common error: write $+1$ where an arc enters a node. The arc $(i,j)$ leaves $i$, so $+1$ goes in row $i$.'},

/* ---------------------------------------------------------------- 7.2 */
{t:'h2', num:'7.2', text:'Total unimodularity'},
{t:'p', text:'A matrix is <b>totally unimodular</b> (TU) when every square submatrix has determinant $0$, $1$ or $-1$. The incidence matrix of any directed network is TU.'},
{t:'p', text:'A corner of the set $\\{f: Nf=b,\\ \\ell\\le f\\le u\\}$ fixes some arcs at a bound and solves a square system for the others.'},
{t:'eq', tex:'Bf_B=b-\\textstyle\\sum_{\\text{fixed arcs}}N_{ij}f_{ij}'},
{t:'p', text:'Here $B$ is a nonsingular square submatrix of $N$, so $\\det B=\\pm1$. By Cramer’s rule each entry of $f_B$ is an integer divided by $\\pm1$, so it is an integer when the right side is.'},
{t:'eqbox', cap:'Integrality', tex:'N\\ \\text{TU and}\\ b,\\ell,u\\ \\text{integral}\\ \\Rightarrow\\ \\text{every corner is integral}', after:'The simplex method ends at a corner, so it returns an integral flow.'},
{t:'p', text:'The guarantee needs both halves. With integral data, the running network has the integral optimum of Figure 7.2.'},
{t:'fig', svg:()=>narrow(figOpt(), 70), cap:'The unique optimal flow of the running network, of cost $43$. The arcs $(C,D)$ and $(C,E)$ are at capacity and $(B,E)$ is at its lower bound.', short:'The optimal flow.'},
{t:'eq', tex:'z^{*}=2(5)+5(1)+1(3)+7(1)+2(5)+2(3)+2(1)=43'},
{t:'p', text:'If $u_{CE}$ becomes $3.5$, the matrix is still TU but the data are not integral. The optimum is then fractional: $f_{CE}=3.5$, $f_{AC}=5.5$, $f_{AD}=0.5$, $f_{DE}=0.5$, with $f_{BC}=3$, $f_{BE}=1$, $f_{CD}=5$ and $z^{*}=41.5$.'},
{t:'h3', text:'Side constraints'},
{t:'p', text:'A <b>side constraint</b> is any row that is not a balance equation, such as an energy, delay or bandwidth budget. It can break total unimodularity.'},
{t:'p', text:'Take one unit from $s$ to $t$ over two links. Link $1$ costs $1$ and has delay $4$. Link $2$ costs $3$ and has delay $1$. The delay budget is $2$.'},
{t:'eq', tex:'\\begin{aligned}\\min\\ z&=x_1+3x_2\\\\x_1+x_2&=1\\\\4x_1+x_2&\\le 2\\end{aligned}'},
{t:'p', text:'Substitute $x_2=1-x_1$. The budget gives $3x_1\\le1$, so $x_1\\le1/3$, and the cost $3-2x_1$ is least at $x_1=1/3$. The optimum $(1/3,2/3)$ costs $7/3$. The submatrix with rows $(1,1)$ and $(4,1)$ has determinant $-3$.'},
{t:'p', text:'If the unit cannot be split, $x_1=1$ breaks the budget, and the only choice is $x_2=1$ with cost $3$. The model is then a MIP.'},
{t:'box', kind:'err', hd:'Common error', html:'Common error: claim an integral optimum for any network model. The claim needs a TU matrix and integral data. One side constraint can remove it.'},

/* ---------------------------------------------------------------- 7.3 */
{t:'h2', num:'7.3', text:'Transportation, assignment and transshipment'},
{t:'p', text:'Three classic models are minimum-cost flows on special networks. Each one inherits the integrality of Section 7.2.'},
{t:'h3', text:'Transportation'},
{t:'p', text:'In a <b>transportation problem</b>, every arc goes from a source $i$ with supply $s_i$ to a sink $j$ with demand $d_j$. The variable $x_{ij}$ is the amount sent, at unit cost $c_{ij}$.'},
{t:'eq', tex:'\\begin{aligned}\\min\\ z&=\\sum_{i,j}c_{ij}x_{ij}\\\\\\sum_{j}x_{ij}&\\le s_i\\quad\\text{for each source}\\\\\\sum_{i}x_{ij}&=d_j\\quad\\text{for each sink}\\end{aligned}'},
{t:'p', text:'Total supply must be at least total demand. That condition is needed but not enough: a sink that only one source can reach may still be short. A balanced problem has equal totals, and every supply row becomes an equality.'},
{t:'table', cap:'Two warehouses and three sites. Each cell holds the unit cost and the amount sent in the optimal plan.', short:'A transportation problem.',
 head:['','$1$','$2$','$3$','$s_i$'],
 rows:[['$A$','$4\\;|\\;\\mathbf{4}$','$6\\;|\\;0$','$8\\;|\\;\\mathbf{3}$','$7$'],['$B$','$5\\;|\\;0$','$3\\;|\\;\\mathbf{3}$','$7\\;|\\;\\mathbf{2}$','$5$'],['$d_j$','$4$','$3$','$5$','']]},
{t:'p', text:'A starting plan fills the cheapest open cell first. Here that gives $x_{B2}=3$, then $x_{A1}=4$, $x_{B3}=2$ and $x_{A3}=3$. Its cost is'},
{t:'eq', tex:'z=4(4)+8(3)+3(3)+7(2)=63'},
{t:'p', text:'To test the plan, move one unit onto an empty cell around a cycle of used cells. The change in cost is the <b>cycle cost</b>. A negative cycle cost means the plan can improve.'},
{t:'eq', tex:'\\begin{aligned}A2&:\\ c_{A2}-c_{B2}+c_{B3}-c_{A3}=6-3+7-8=2\\\\B1&:\\ c_{B1}-c_{A1}+c_{A3}-c_{B3}=5-4+8-7=2\\end{aligned}'},
{t:'p', text:'Both are positive, so the plan is optimal and unique, with $z^{*}=63$.'},
{t:'h3', text:'Assignment'},
{t:'p', text:'An <b>assignment problem</b> gives each of $n$ agents exactly one of $n$ tasks. It is a transportation problem with every supply and demand equal to $1$, and $x_{ij}\\in\\{0,1\\}$.'},
{t:'p', text:'Because the matrix is TU and the right sides are $1$, the LP relaxation $0\\le x_{ij}\\le1$ already has 0/1 corners. No integer constraint is needed.'},
{t:'ex', hd:'Example 7.1 &middot; Three transmitters, three channels', rows:[
 ['Given','Costs $c_{A1}=6$, $c_{A2}=4$, $c_{B1}=5$, $c_{B2}=9$, $c_{B3}=7$, $c_{C1}=8$, $c_{C2}=5$, $c_{C3}=6$. Transmitter $A$ cannot use channel $3$.'],
 ['Find','The assignment of least total cost.'],
 ['Method','A $3\\times3$ table has at most $3!=6$ assignments. Two of them use $A3$, so four are allowed. List them.'],
 ['Solution','$A1,B2,C3$ costs $6+9+6=21$. $A1,B3,C2$ costs $6+7+5=18$. $A2,B1,C3$ costs $4+5+6=15$. $A2,B3,C1$ costs $4+7+8=19$. The optimum is $A\\to2$, $B\\to1$, $C\\to3$ with cost $15$.'],
 ['Check','Each transmitter has one channel and each channel one transmitter. The cheapest entry in each row, $A2$, $B1$ and $C2$, cannot all be used, since $A2$ and $C2$ share channel $2$.']
]},
{t:'h3', text:'Transshipment'},
{t:'p', text:'A <b>transshipment problem</b> lets flow pass through intermediate nodes with $b_i=0$. It is the general minimum-cost flow program of Section 7.1, and the running network is one.'},
{t:'p', text:'Its optimum costs $43$. Without the lower bound on $(B,E)$ the cost falls to $42$.'},
{t:'box', kind:'err', hd:'Common error', html:'Common error: leave the intermediate node out of the model. A transshipment node gets the balance equation outflow $-$ inflow $=0$.'},

/* ---------------------------------------------------------------- 7.4 */
{t:'h2', num:'7.4', text:'Chapter 6 problems as linear programs'},
{t:'p', text:'Each algorithm of Chapter 6 solves a special network LP. The algorithm is faster, but the LP form lets a model add side constraints.'},
{t:'h3', text:'Shortest route'},
{t:'p', text:'Send one unit from $s$ to $t$ at least cost. Set $b_s=1$, $b_t=-1$, $b_i=0$ elsewhere, and use the arc weights as costs.'},
{t:'eq', tex:'\\min\\ \\sum_{(i,j)}w_{ij}f_{ij}\\quad\\text{s.t.}\\quad Nf=b,\\ f\\ge0'},
{t:'p', text:'The matrix is TU and $b$ is integral, so an optimal corner sends the whole unit along one route. On the graph of Example 6.1, with each edge written as two arcs, the LP returns $A\\to C\\to B\\to D\\to E\\to F\\to G$ with length $2+1+5+2+3+1=14$, as Dijkstra did.'},
{t:'h3', text:'Maximum flow'},
{t:'p', text:'Make the flow value $v$ a variable. Node $s$ has supply $v$ and node $t$ has supply $-v$, and the LP maximizes $v$.'},
{t:'eq', tex:'\\begin{aligned}\\max\\ v&\\\\\\sum_{j}f_{ij}-\\sum_{k}f_{ki}&=\\begin{cases}v&i=s\\\\-v&i=t\\\\0&\\text{otherwise}\\end{cases}\\\\0\\le f_{ij}&\\le u_{ij}\\end{aligned}'},
{t:'p', text:'On the running network of Chapter 6 the LP gives $v^{*}=14$, the value Ford–Fulkerson found.'},
{t:'h3', text:'Minimum cut'},
{t:'p', text:'Give each node a variable $y_i$, equal to $1$ on the source side and $0$ on the sink side. An arc variable $x_{ij}$ equals $1$ when the arc crosses from the source side to the sink side.'},
{t:'eq', tex:'\\begin{aligned}\\min\\ &\\sum_{(i,j)}u_{ij}x_{ij}\\\\x_{ij}&\\ge y_i-y_j\\\\y_s&=1,\\quad y_t=0\\end{aligned}'},
{t:'p', text:'This program is the dual of the maximum-flow LP, and its constraint matrix is TU. Its relaxation with $0\\le x,y\\le1$ is integral and gives the cut $X=\\{A,B,C,D,F\\}$ of capacity $14$ on the running network of Chapter 6.'},
{t:'h3', text:'Minimum spanning tree'},
{t:'p', text:'A spanning tree is not a flow, so its program needs binary variables. Pick a root $r$ and turn each edge $\\{i,j\\}$ into two arcs $(i,j)$ and $(j,i)$. Let $x_{ij}=1$ when $i$ is the parent of $j$ in the tree.'},
{t:'p', text:'Every node except the root has exactly one parent, and the root has none. A node $i\\ne r$ also gets an order number $o_i$ between $2$ and $n$.'},
{t:'eq', tex:'\\begin{aligned}\\textstyle\\sum_{i}x_{iv}&=1\\quad v\\ne r\\\\\\textstyle\\sum_{i}x_{ir}&=0\\\\o_i-o_j+n\\,x_{ij}&\\le n-1\\quad i,j\\ne r\\\\2\\le o_i&\\le n,\\quad x_{ij}\\in\\{0,1\\}\\end{aligned}'},
{t:'p', text:'The parent rows choose exactly $n-1$ arcs. If $x_{ij}=1$, the order row forces $o_j\\ge o_i+1$. So the order grows along every chosen arc, and no cycle can close among the nodes other than the root.'},
{t:'p', text:'Without the parent rows, choosing no arc at all is feasible and costs $0$. With them, every node is reached from the root along its chain of parents.'},
{t:'p', text:'On the running graph of Chapter 6, rooted at $A$, this MILP picks the $7$ arcs of the tree of weight $18$. Its LP relaxation is not integral in general, so the integer constraints stay.'},
{t:'box', kind:'err', hd:'Common error', html:'Common error: fix the flow value of a maximum-flow LP as a supply. The value $v$ is a variable, and it is the objective.'}

];
})();
