/* Course notes — Chapter 7, Network flow programming.

   The chapter follows Module 7 in its order: the minimum-cost flow program,
   total unimodularity and the integrality it gives, the transportation,
   assignment and transshipment problems, and the problems of Chapter 6
   written as programs on one 5 by 5 grid. The notes carry the full
   explanation that a slide card leaves out. Every number here is also stated
   on a slide and recomputed in verify/verify_m7.py.

   The figures are plain SVG drawn here, in the light colours of the
   optimization roles: a used arc in the flow colour, an unused arc muted and
   dashed. A node is a circle; an arc carries an arrowhead, an edge none. */
(function(){

const COL = { ink:'#232B33', muted:'#616B76', flow:'#14707F', cut:'#8B3A62', constraint:'#28567E' };

/* ---- a small network drawer ----------------------------------------------
   o: {W, H, R, nodes:{id:[x,y]}, edges:[{u, v, label, hi, dash, at, off, nodir}],
       stubs:[{from:[x,y], to:[x,y], label, lx, ly, hi}], tags:{id:[text, dx, dy]},
       fs, aria}. An edge is an arc unless nodir is set. A stub is an arc with
   one end outside the network, drawn dashed. */
function gfig(o){
  const W = o.W || 640, H = o.H || 440, R = o.R || 22, f = v => v.toFixed(1), FS = o.fs || 16;
  /* a TeX-like label: a single letter is italic, anything else upright */
  const txt = (x, y, t, c, fs, anchor) => `<text x="${f(x)}" y="${f(y)}" font-size="${fs || 17}" fill="${c || COL.ink}" text-anchor="${anchor || 'middle'}"`
    + ` font-family="KaTeX_Main,'Times New Roman',serif" stroke="#fff" stroke-width="4" paint-order="stroke"`
    + `${/^[A-Za-z]$/.test(t) ? ' font-style="italic"' : ''}>${t}</text>`;
  /* an arrowhead with its tip at t, pointing along (ux, uy) */
  const head = (t, ux, uy, c) => `<path d="M${f(t[0])},${f(t[1])}L${f(t[0] - ux*13 - uy*6)},${f(t[1] - uy*13 + ux*6)}L${f(t[0] - ux*13 + uy*6)},${f(t[1] - uy*13 - ux*6)}Z" fill="${c}"/>`;
  let s = '';
  (o.edges || []).forEach(e => {
    const p = o.nodes[e.u], q = o.nodes[e.v], dx = q[0] - p[0], dy = q[1] - p[1], n = Math.hypot(dx, dy);
    const ux = dx / n, uy = dy / n, c = e.hi ? COL.flow : e.dash ? COL.muted : COL.ink, w = e.hi ? 4.5 : 1.8;
    /* the line runs from the tail circle to just short of the arrowhead */
    const a = [p[0] + ux * R, p[1] + uy * R], gap = e.nodir ? R : R + 11, b = [q[0] - ux * gap, q[1] - uy * gap], t = [q[0] - ux * R, q[1] - uy * R];
    s += `<path d="M${f(a[0])},${f(a[1])}L${f(b[0])},${f(b[1])}" stroke="${c}" stroke-width="${w}"${e.dash ? ' stroke-dasharray="7 6"' : ''}/>`;
    if(!e.nodir) s += head(t, ux, uy, c);
    if(e.label != null){ const k = e.at || 0.5, off = e.off || 16;
      const m = [p[0] + dx * k - uy * off, p[1] + dy * k + ux * off + 6];
      s += txt(m[0], m[1], e.label, e.hi ? COL.flow : COL.ink, FS); }
  });
  (o.stubs || []).forEach(e => {
    const dx = e.to[0] - e.from[0], dy = e.to[1] - e.from[1], n = Math.hypot(dx, dy), ux = dx / n, uy = dy / n, c = e.hi ? COL.flow : COL.ink;
    s += `<path d="M${f(e.from[0])},${f(e.from[1])}L${f(e.to[0] - ux*11)},${f(e.to[1] - uy*11)}" stroke="${c}" stroke-width="${e.hi ? 3 : 1.8}" stroke-dasharray="7 5"/>` + head(e.to, ux, uy, c);
    if(e.label != null) s += txt(e.lx, e.ly, e.label, c, FS);
  });
  Object.entries(o.nodes).forEach(([id, p]) => {
    s += `<circle cx="${p[0]}" cy="${p[1]}" r="${R}" fill="#fff" stroke="${COL.ink}" stroke-width="1.8"/>` + txt(p[0], p[1] + 6, id, COL.ink, R < 20 ? 16 : 19); });
  Object.entries(o.tags || {}).forEach(([id, t]) => { const p = o.nodes[id];
    s += txt(p[0] + (t[1] || 0), p[1] + (t[2] || -34), t[0], COL.ink, 15); });
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${o.aria}">${s}</svg>`;
}
const narrow = (s, pct) => `<div style="max-width:${pct}%;margin:0 auto">${s}</div>`;
const inf = u => u == null ? '∞' : String(u);

/* ---- the flow network of 7.1 and 7.2 ------------------------------------- */
const F4N = {A:[150,135], B:[150,370], C:[470,135], D:[470,370]};
/* arcs: tail, head, lower, upper (null = infinity), cost */
const F4A = [['A','B',0,null,0],['A','C',0,6,0],['A','D',0,3,2.5],['B','D',4,null,3.7],['C','D',0,null,0.5]];
const F4F = {AB:4, AC:6, AD:0, BD:4, CD:4};
const OFF = {AB:16, AC:-18, AD:-20, BD:18, CD:-16};
/* the wide [l, u, c] labels sit further out, so no label crosses its arc */
const OFFW = {AB:50, AC:-18, AD:-40, BD:18, CD:-50};
/* the three outside arcs: drawn end points, label, label point */
const F4S = (lab) => [
  {from:[150,26], to:[150,111], label:lab[0], lx:225, ly:70},
  {from:[492,123], to:[606,58], label:lab[1], lx:520, ly:42},
  {from:[492,382], to:[610,440], label:lab[2], lx:585, ly:378}];
const figNet = () => gfig({H:460, nodes:F4N, edges:F4A.map(([u, v, l, h, c]) => ({u, v, label:`[${l}, ${inf(h)}, ${c}]`, off:OFFW[u+v], at:u+v === 'AD' ? 0.55 : 0.5})),
  stubs:F4S(['[0, 12, 5]', '[0, 4, −6]', '[8, 8, 0]']),
  aria:'The flow network: four nodes and five arcs, each labelled with its lower bound, capacity and cost, and three arcs with one end outside'});
const figOpt = () => gfig({H:460, nodes:F4N, edges:F4A.map(([u, v]) => ({u, v, label:String(F4F[u+v]), off:OFF[u+v], at:u+v === 'AD' ? 0.55 : 0.5, hi:F4F[u+v] > 0, dash:!F4F[u+v]})),
  stubs:F4S(['10', '2', '8']).map(s => Object.assign(s, {hi:true})),
  aria:'The least-cost flow of the network, of cost 54.8'});

/* the incidence matrix of the five inner arcs, with the range of each b_i */
const NODES = Object.keys(F4N);
const BR = {A:'$[0,12]$', B:'$0$', C:'$[-4,0]$', D:'$-8$'};
const INC = NODES.map(v => [`$${v}$`].concat(F4A.map(a => `$${(a[0] === v) - (a[1] === v)}$`), [BR[v]]));

/* ---- the 5 by 5 grid of 7.4 --------------------------------------------- */
const GN = {};
for(let k = 1; k <= 25; k++) GN[k] = [70 + 125*((k - 1) % 5), 50 + 125*Math.floor((k - 1)/5)];
/* the 40 links from a row table H (k to k+1) and a column table V (k to k+5) */
const links = (Hr, Vc) => { const E = [];
  for(let r = 0; r < 5; r++) for(let c = 0; c < 4; c++) E.push([5*r + c + 1, 5*r + c + 2, Hr[r][c]]);
  for(let c = 0; c < 5; c++) for(let r = 0; r < 4; r++) E.push([5*r + c + 1, 5*r + c + 6, Vc[c][r]]);
  return E; };
const W1 = links([[2,5,3,6],[1,7,9,1],[9,3,6,3],[5,6,9,6],[9,9,7,4]], [[6,8,9,9],[4,9,7,8],[7,4,6,8],[8,6,8,5],[5,3,4,5]]);
const W2 = links([[6,7,2,2],[9,1,7,2],[9,1,4,7],[1,3,7,9],[9,3,2,4]], [[3,4,7,9],[1,2,2,5],[9,7,1,3],[6,4,1,2],[1,2,4,5]]);
const ROUTE = [1,2,3,4,9,10,15,20,25];
const TREE = ['1-2','1-6','2-7','3-4','4-5','5-10','6-11','7-8','7-12','9-10','9-14','10-15','12-13','12-17',
  '13-18','14-19','15-20','16-17','16-21','18-23','19-24','22-23','23-24','24-25'];
const onRoute = (u, v) => ROUTE.some((x, i) => i && ((ROUTE[i-1] === u && x === v) || (ROUTE[i-1] === v && x === u)));
const figRoute = () => gfig({W:640, H:610, R:18, fs:15, nodes:GN, edges:W1.map(([u, v, w]) => {
    const horiz = GN[u][1] === GN[v][1], on = onRoute(u, v);
    return {u, v, label:String(w), off:horiz ? -12 : 14, hi:on, dash:!on, nodir:!on}; }),
  aria:'The grid with link delays. The shortest route from node 1 to node 25 is marked'});
const figTree = () => gfig({W:640, H:610, R:18, fs:15, nodes:GN, edges:W2.map(([u, v, w]) => {
    const horiz = GN[u][1] === GN[v][1], on = TREE.includes(`${u}-${v}`);
    return {u, v, label:String(w), off:horiz ? -12 : 14, hi:on, dash:!on, nodir:true}; }),
  aria:'The grid with the second weight set. A minimum spanning tree of weight 63 is marked'});

window.C7 = [

{t:'h1', num:'CHAPTER 7', text:'Network flow programming'},
{t:'p', lead:true, text:'Every problem of Chapter 6 moves something across a network. This chapter writes all of them in one form: a linear program with one flow variable on each arc.'},
{t:'p', text:'The form has a useful property. With integral data, its optimal corner is integral, so the simplex method returns whole units without any integer constraint.'},

/* ---------------------------------------------------------------- 7.1 */
{t:'h2', num:'7.1', text:'Network flow linear programs'},
{t:'p', text:'A network has nodes and arcs. Each node $i$ has a <b>supply</b> $b_i$. A node with $b_i>0$ sends flow, a node with $b_i<0$ receives it, and a node with $b_i=0$ only forwards it.'},
{t:'p', text:'Each arc $(i,j)$ carries a flow $f_{ij}$. It has a lower bound $\\ell_{ij}$, a capacity $u_{ij}$ and a unit cost $c_{ij}$, written $[\\ell,u,c]$. A missing value takes $\\ell=0$, $u=\\infty$ or $c=0$. The <b>minimum-cost flow program</b> is'},
{t:'eq', tex:'\\begin{aligned}\\min\\ z&=\\sum_{(i,j)}c_{ij}f_{ij}\\\\\\sum_{j}f_{ij}-\\sum_{k}f_{ki}&=b_i\\quad\\text{at every node }i\\\\\\ell_{ij}\\le f_{ij}&\\le u_{ij}\\quad\\text{on every arc}\\end{aligned}'},
{t:'p', text:'The middle line is the <b>balance equation</b>: outflow minus inflow equals the supply. A feasible flow exists only when the supplies add up to zero.'},
{t:'h3', text:'Arcs with one end outside'},
{t:'p', text:'Figure 7.1 shows an access network. Traffic enters at node $A$ from a backbone, at most $12$ units, each costing $5$. Node $C$ may sell up to $4$ units to a neighbouring operator, which earns $6$ a unit. Node $D$ must deliver exactly $8$ units.'},
{t:'fig', svg:()=>narrow(figNet(), 70), cap:'The flow network. Each arc reads $[\\ell,u,c]$. The three dashed arcs have one end outside the network.', short:'The flow network.'},
{t:'p', text:'Each of these needs an arc with only one end in the network. Write $f_{\\to A}$ for the flow entering $A$, and $f_{C\\to}$ and $f_{D\\to}$ for the flows leaving $C$ and $D$. Their labels are $[0,12,5]$, $[0,4,-6]$ and $[8,8,0]$. The cost $-6$ is a gain.'},
{t:'p', text:'Write the balance equation over the five inner arcs only. An outside arc then sets the supply of its node, within its own bounds.'},
{t:'eq', tex:'\\begin{aligned}A&:\\ 0\\le f_{AB}+f_{AC}+f_{AD}\\le 12\\\\B&:\\ f_{BD}-f_{AB}=0\\\\C&:\\ -4\\le f_{CD}-f_{AC}\\le 0\\\\D&:\\ -f_{AD}-f_{BD}-f_{CD}=-8\\end{aligned}'},
{t:'p', text:'Row $C$ comes from the balance $f_{CD}+f_{C\\to}-f_{AC}=0$. It gives $f_{CD}-f_{AC}=-f_{C\\to}$, and $0\\le f_{C\\to}\\le4$. The inner arcs add the bounds $f_{AC}\\le6$, $f_{AD}\\le3$ and $f_{BD}\\ge4$.'},
{t:'p', text:'The objective adds the cost of every arc. Substitute the two outside flows from the balance at $A$ and at $C$, and collect each inner flow.'},
{t:'eq', tex:'\\begin{aligned}z&=5f_{\\to A}-6f_{C\\to}+2.5f_{AD}+3.7f_{BD}+0.5f_{CD}\\\\&=5(f_{AB}+f_{AC}+f_{AD})-6(f_{AC}-f_{CD})+2.5f_{AD}+3.7f_{BD}+0.5f_{CD}\\\\&=5f_{AB}-f_{AC}+7.5f_{AD}+3.7f_{BD}+6.5f_{CD}\\end{aligned}'},
{t:'h3', text:'The incidence matrix'},
{t:'p', text:'The balance equations have one row per node and one column per arc. Column $(i,j)$ holds $+1$ in row $i$, $-1$ in row $j$ and zeros elsewhere. This is the <b>node–arc incidence matrix</b> $N$, and the equations are $Nf=b$.'},
{t:'table', cap:'The incidence matrix of the five inner arcs, with the value or range of each $b_i$ in the last column.', short:'The incidence matrix.',
 head:['Node'].concat(F4A.map(a => `$(${a[0]},${a[1]})$`), ['$b_i$']), rows:INC},
{t:'p', text:'Each column has one $+1$ and one $-1$, so the rows add up to zero. Adding the four balance rows therefore leaves $f_{\\to A}-f_{C\\to}-8=0$: what enters the network also leaves it.'},
{t:'h3', text:'The least-cost flow'},
{t:'p', text:'A unit for $D$ can take three routes. Its cost is the sum of the arc costs along the route, the entry cost $5$ included.'},
{t:'eq', tex:'\\begin{aligned}A\\to B\\to D&:\\ 5+0+3.7=8.7\\\\A\\to D&:\\ 5+2.5=7.5\\\\A\\to C\\to D&:\\ 5+0+0.5=5.5\\\\A\\to C,\\ \\text{sold}&:\\ 5+0-6=-1\\end{aligned}'},
{t:'p', text:'The lower bound $f_{BD}\\ge4$ forces $4$ units onto the dearest route. The other $4$ units take the cheapest route, so $f_{CD}=4$. Arc $(A,C)$ then has room for $6-4=2$ more units, and each one sold at $C$ lowers the cost by $1$.'},
{t:'p', text:'Sending a unit for $D$ along $(A,D)$ instead would free room on $(A,C)$ for one more sale. It costs $7.5-5.5=2$ and saves $1$, so it does not pay.'},
{t:'eq', tex:'z^{*}=4(8.7)+4(5.5)+2(-1)=34.8+22-2=54.8'},
{t:'box', kind:'err', hd:'Common error', html:'Common error: read the cost $-6$ as a gain of $6$ per unit sold. Each unit sold first enters at $A$ for $5$, so it gains only $1$.'},

/* ---------------------------------------------------------------- 7.2 */
{t:'h2', num:'7.2', text:'Total unimodularity'},
{t:'p', text:'A matrix is <b>totally unimodular</b> (TU) when every square submatrix has determinant $0$, $1$ or $-1$. The incidence matrix of any directed network is TU.'},
{t:'p', text:'To see why, take a square submatrix. If a column has no nonzero, the determinant is $0$. If a column has one, expand along it and repeat on a smaller submatrix. Otherwise every column has $+1$ and $-1$, the rows add to $0$, and the determinant is $0$.'},
{t:'p', text:'This is an induction on the size of the submatrix. Multiplying a row or a column by $-1$ changes only the sign of a determinant, so TU is kept.'},
{t:'p', text:'Rows $C$ and $D$ with columns $(A,D)$ and $(C,D)$ give one $2\\times2$ submatrix of the matrix above.'},
{t:'eq', tex:'\\det\\begin{pmatrix}0&1\\\\-1&-1\\end{pmatrix}=0\\cdot(-1)-1\\cdot(-1)=1'},
{t:'p', text:'A corner of the set $\\{f: Nf=b,\\ \\ell\\le f\\le u\\}$ fixes some arcs at an integral bound and solves independent balance rows for the others.'},
{t:'eq', tex:'Bf_B=b-\\textstyle\\sum_{\\text{fixed arcs}}N_{ij}f_{ij}'},
{t:'p', text:'Here $B$ is a nonsingular square submatrix of $N$, so $\\det B=\\pm1$. By Cramer’s rule each entry of $f_B$ is an integer divided by $\\pm1$, so it is an integer when the right side is.'},
{t:'eqbox', cap:'Integrality', tex:'N\\ \\text{TU and}\\ b,\\ell,u\\ \\text{integral}\\ \\Rightarrow\\ \\text{every corner is integral}', after:'The simplex method ends at a corner, so it returns an integral flow.'},
{t:'p', text:'The guarantee needs both halves. The costs play no part. The flow network has the costs $2.5$, $3.7$ and $0.5$, and its unique optimum in Figure 7.2 is still integral.'},
{t:'fig', svg:()=>narrow(figOpt(), 70), cap:'The unique least-cost flow of the network, of cost $54.8$. Arc $(A,C)$ is full and $(B,D)$ is at its lower bound.', short:'The least-cost flow.'},
{t:'p', text:'Now raise the lower bound of $(B,D)$ to $4.5$. The matrix is still TU, but the data are not integral. The route costs do not change, so $B$ carries only its bound, $f_{AB}=f_{BD}=4.5$. The route via $C$ carries the rest, $f_{CD}=8-4.5=3.5$. A unit sold at $C$ costs $5$ at $A$ and earns $6$, so $f_{AC}=6$ and $f_{C\\to}=6-3.5=2.5$.'},
{t:'eq', tex:'z^{*}=4.5(8.7)+3.5(5.5)+2.5(-1)=39.15+19.25-2.5=55.9'},
{t:'p', text:'Every row still holds. At $D$: $0+4.5+3.5=8$. At $C$: $6-3.5=2.5\\le4$. At $A$: $4.5+6+0=10.5\\le12$. Five flows end in a half, so TU alone does not give an integral optimum.'},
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
{t:'p', text:'Total supply must be at least total demand. That condition is needed but not enough: a sink that only one source can reach may still be short. With equal totals, every supply row becomes an equality.'},
{t:'p', text:'Three gateways $A$, $B$, $C$ have $5$, $3$ and $3$ units to spare. Three cells $D$, $E$, $F$ need $3$ units each. Gateway $A$ has no link to $F$, and $C$ none to $D$, so the model has $7$ variables.'},
{t:'table', cap:'Three gateways and three cells. Each cell holds the unit cost and the amount sent in an optimal plan. A dash marks a missing link.', short:'A transportation problem.',
 head:['','$D$','$E$','$F$','$s_i$'],
 rows:[['$A$','$3\\;|\\;\\mathbf{2}$','$1\\;|\\;\\mathbf{3}$','–','$5$'],['$B$','$4\\;|\\;\\mathbf{1}$','$2\\;|\\;0$','$4\\;|\\;0$','$3$'],['$C$','–','$3\\;|\\;0$','$3\\;|\\;\\mathbf{3}$','$3$'],['$d_j$','$3$','$3$','$3$','']]},
{t:'p', text:'Total supply $11$ exceeds total demand $9$, so the supply rows stay as $\\le$ and $2$ units are left over. Written as equalities, they would make the model infeasible. The cost has one term per link, and each gateway and each cell gives one row.'},
{t:'eq', tex:'\\begin{aligned}\\min\\ z&=3x_{AD}+x_{AE}+4x_{BD}+2x_{BE}+4x_{BF}+3x_{CE}+3x_{CF}\\\\x_{AD}+x_{AE}&\\le5 &\\quad x_{AD}+x_{BD}&=3\\\\x_{BD}+x_{BE}+x_{BF}&\\le3 &\\quad x_{AE}+x_{BE}+x_{CE}&=3\\\\x_{CE}+x_{CF}&\\le3 &\\quad x_{BF}+x_{CF}&=3\\end{aligned}'},
{t:'p', text:'A first plan takes the links in order of cost. Each link gets the smaller of what its gateway has left and what its cell still needs.'},
{t:'eq', tex:'\\begin{aligned}AE\\ (1)&:\\ x_{AE}=\\min(5,3)=3\\\\AD\\ (3)&:\\ x_{AD}=\\min(5-3,3)=2\\\\CF\\ (3)&:\\ x_{CF}=\\min(3,3)=3\\\\BD\\ (4)&:\\ x_{BD}=\\min(3,3-2)=1\\end{aligned}'},
{t:'p', text:'$BE$, $CE$ and $BF$ get $0$, because their cell is already full. Gateway $B$ keeps $3-1=2$ units. This is the plan of the table.'},
{t:'eq', tex:'z=3(2)+1(3)+4(1)+3(3)=22'},
{t:'p', text:'To test the plan, put one unit on an unused link and keep every demand met and every supply within its limit. The change in cost is the <b>cycle cost</b>. A negative cycle cost means the plan can improve.'},
{t:'eq', tex:'\\begin{aligned}BE&:\\ +c_{BE}-c_{AE}+c_{AD}-c_{BD}=2-1+3-4=0\\\\BF&:\\ +c_{BF}-c_{CF}=4-3=1\\\\CE&:\\ +c_{CE}-c_{AE}+c_{AD}-c_{BD}+c_{BF}-c_{CF}=3-1+3-4+4-3=2\\end{aligned}'},
{t:'p', text:'The move onto $BF$ uses the $2$ spare units of $B$, so it needs no fourth link. No cycle cost is negative, so the plan is optimal with $z^{*}=22$.'},
{t:'p', text:'The cycle cost of $BE$ is $0$. Moving one unit around that cycle gives a second optimal plan: $x_{AD}=3$, $x_{AE}=2$, $x_{BE}=1$, $x_{CF}=3$, also of cost $22$. Every point between the two plans is optimal too.'},
{t:'h3', text:'Assignment'},
{t:'p', text:'An <b>assignment problem</b> gives each of $n$ agents exactly one of $n$ tasks. It is a transportation problem with every supply and demand equal to $1$, and $x_{ij}\\in\\{0,1\\}$.'},
{t:'p', text:'Because the matrix is TU and the right sides are $1$, the LP relaxation $0\\le x_{ij}\\le1$ already has 0/1 corners. No integer constraint is needed.'},
{t:'ex', hd:'Example 7.1 &middot; Four transmitters, four channels', rows:[
 ['Given','Interference costs, rows $A$ to $D$ and channels $1$ to $4$: $A$: $\\text{–},9,7,13$. $B$: $16,13,8,\\text{–}$. $C$: $10,\\text{–},6,15$. $D$: $11,\\text{–},13,17$. A dash is a pair that is not allowed.'],
 ['Find','The assignment of least total cost.'],
 ['Method','There are $4!=24$ assignments. Keep those that use only allowed pairs and list their costs.'],
 ['Step 1','Each transmitter and each channel gives one row. A pair that is not allowed has no variable, so the LP has $16-4=12$ variables. $$\\begin{aligned}A&:\\ x_{A2}+x_{A3}+x_{A4}=1 & 1&:\\ x_{B1}+x_{C1}+x_{D1}=1\\\\B&:\\ x_{B1}+x_{B2}+x_{B3}=1 & 2&:\\ x_{A2}+x_{B2}=1\\\\C&:\\ x_{C1}+x_{C3}+x_{C4}=1 & 3&:\\ x_{A3}+x_{B3}+x_{C3}+x_{D3}=1\\\\D&:\\ x_{D1}+x_{D3}+x_{D4}=1 & 4&:\\ x_{A4}+x_{C4}+x_{D4}=1\\end{aligned}$$'],
 ['Step 2','Only $A$ and $B$ may use channel $2$, so one of them takes it. Try each channel for the other three in turn. Eight assignments use only allowed pairs. Each line gives the channels of $A$, $B$, $C$, $D$. $$\\begin{aligned}2,3,1,4&:\\ 9+8+10+17=44 & 3,2,1,4&:\\ 7+13+10+17=47\\\\3,2,4,1&:\\ 7+13+15+11=46 & 2,1,3,4&:\\ 9+16+6+17=48\\\\4,2,1,3&:\\ 13+13+10+13=49 & 2,1,4,3&:\\ 9+16+15+13=53\\end{aligned}$$'],
 ['Solution','The other two assignments reach the least cost. $$\\begin{aligned}A4,\\ B2,\\ C3,\\ D1&:\\ 13+13+6+11=43\\\\A2,\\ B3,\\ C4,\\ D1&:\\ 9+8+15+11=43\\end{aligned}$$ The others cost $44$, $46$, $47$, $48$, $49$ and $53$.'],
 ['Check','The LP with $0\\le x_{ij}\\le1$ also returns $43$, with every $x_{ij}$ equal to $0$ or $1$. The cheapest pair of $A$, $B$ and $C$ is channel $3$ for all three, so the greedy choice breaks a channel row.']
]},
{t:'h3', text:'Transshipment'},
{t:'p', text:'A <b>transshipment problem</b> lets flow pass through intermediate nodes with $b_i=0$. It is the general minimum-cost flow program of Section 7.1 with zero lower bounds.'},
{t:'p', text:'Sources $A$, $B$, $C$ supply $20$, $25$ and $15$. Sinks $F$, $G$, $H$ need $10$, $20$ and $30$. Routers $D$ and $E$ only forward. Each arc has a capacity and a unit cost: $(A,B)$ $5,1$, $(A,D)$ $20,3$, $(A,F)$ $25,6$, $(B,D)$ $10,2$, $(B,E)$ $15,3$ and $(C,E)$ $10,2$.'},
{t:'p', text:'The other arcs are $(C,H)$ $25,5$, $(D,F)$ $15,2$, $(D,G)$ $20,3$, $(E,G)$ $15,2$, $(E,H)$ $20,3$ and $(G,F)$ $20,1$. Supply $20+25+15=60$ equals demand $10+20+30=60$, so every supply leaves its source.'},
{t:'p', text:'Each node gives one balance row: outflow minus inflow equals $b_i$. That is the supply at a source, $0$ at a router and minus the demand at a sink.'},
{t:'eq', tex:'\\begin{aligned}A&:\\ f_{AB}+f_{AD}+f_{AF}=20 &\\quad D&:\\ f_{DF}+f_{DG}-f_{AD}-f_{BD}=0\\\\B&:\\ f_{BD}+f_{BE}-f_{AB}=25 &\\quad E&:\\ f_{EG}+f_{EH}-f_{BE}-f_{CE}=0\\\\C&:\\ f_{CE}+f_{CH}=15 &\\quad F&:\\ -f_{AF}-f_{DF}-f_{GF}=-10\\\\G&:\\ f_{GF}-f_{DG}-f_{EG}=-20 &\\quad H&:\\ -f_{CH}-f_{EH}=-30\\end{aligned}'},
{t:'p', text:'With $0\\le f_{ij}\\le u_{ij}$ on every arc, the LP returns $f_{AD}=20$, $f_{BD}=10$, $f_{BE}=15$, $f_{CH}=15$, $f_{DF}=10$, $f_{DG}=20$ and $f_{EH}=15$. The cost adds unit cost times flow on each arc.'},
{t:'eq', tex:'\\begin{aligned}z^{*}&=3(20)+2(10)+3(15)+5(15)+2(10)+3(20)+3(15)\\\\&=60+20+45+75+20+60+45=325\\end{aligned}'},
{t:'p', text:'The rows hold. $D$ takes in $20+10$ and sends out $10+20$. $E$ takes in $15$ and sends out $15$. $H$ receives $15+15=30$.'},
{t:'p', text:'The route $C\\to E\\to H$ costs $2+3=5$, the same as $(C,H)$. Arc $(E,H)$ has room for $5$ more units, so up to $5$ units of $C$ may take that route at the same cost $325$.'},
{t:'p', text:'Node prices show that no flow costs less. Give the nodes $A$ to $H$ the prices $\\pi=(4,3,1,0,-1,-2,-3,-4)$. Multiply each balance row by the price of its node and add the rows. Arc $(i,j)$ appears in rows $i$ and $j$.'},
{t:'eq', tex:'\\begin{aligned}\\textstyle\\sum_v\\pi_v(\\text{out}_v-\\text{in}_v)&=\\textstyle\\sum_{(i,j)}(\\pi_i-\\pi_j)f_{ij}=\\sum_v\\pi_vb_v\\\\&=4(20)+3(25)+1(15)-2(-10)-3(-20)-4(-30)=370\\end{aligned}'},
{t:'p', text:'Subtract this sum from $z$. The bracket below is $0$ on every arc except $-1$ on $AD$, $BD$, $BE$ and $2$ on $GF$.'},
{t:'eq', tex:'\\begin{aligned}z&=370+\\textstyle\\sum_{(i,j)}(c_{ij}-\\pi_i+\\pi_j)f_{ij}\\\\&=370-f_{AD}-f_{BD}-f_{BE}+2f_{GF}\\\\&\\ge370-20-10-15=325\\end{aligned}'},
{t:'p', text:'The bound uses $f_{ij}\\le u_{ij}$ on the three full arcs and $f_{GF}\\ge0$. The flow above reaches $325$, so it is optimal.'},
{t:'box', kind:'err', hd:'Common error', html:'Common error: leave the intermediate node out of the model. A transshipment node gets the balance equation outflow $-$ inflow $=0$.'},

/* ---------------------------------------------------------------- 7.4 */
{t:'h2', num:'7.4', text:'Network problems as linear programs'},
{t:'p', text:'Each algorithm of Chapter 6 solves a special network LP. The algorithm is faster, but the LP form lets a model add side constraints. This section writes all four problems on one grid of $25$ routers, numbered row by row. Each link is a pair of opposite arcs with the same weight.'},
{t:'h3', text:'Shortest route'},
{t:'p', text:'Send one unit from $s$ to $t$ at least cost. Set $b_s=1$, $b_t=-1$, $b_i=0$ elsewhere, and use the arc weights as costs.'},
{t:'eq', tex:'\\min\\ \\sum_{(i,j)}w_{ij}f_{ij}\\quad\\text{s.t.}\\quad Nf=b,\\ f\\ge0'},
{t:'fig', svg:()=>narrow(figRoute(), 62), cap:'The grid with link delays in ms. The shortest route from node $1$ to node $25$ is marked.', short:'The shortest route on the grid.'},
{t:'p', text:'The matrix is TU and $b$ is integral, so an optimal corner sends the whole unit along one route. From node $1$ to node $25$ the LP returns $1\\to2\\to3\\to4\\to9\\to10\\to15\\to20\\to25$. No other route ties.'},
{t:'eq', tex:'z^{*}=2+5+3+8+1+3+4+5=31'},
{t:'p', text:'Dijkstra’s labels check it. Each label is the least neighbour label plus the link delay, for example $d_{20}=\\min(d_{15}+4,\\ d_{19}+6,\\ d_{25}+5)=22+4=26$, and $d_{25}=\\min(26+5,\\ 35+4)=31$.'},
{t:'h3', text:'Maximum flow'},
{t:'p', text:'Make the flow value $v$ a variable. Node $s$ has supply $v$ and node $t$ has supply $-v$, and the LP maximizes $v$.'},
{t:'eq', tex:'\\begin{aligned}\\max\\ v&\\\\\\sum_{j}f_{ij}-\\sum_{k}f_{ki}&=\\begin{cases}v&i=s\\\\-v&i=t\\\\0&\\text{otherwise}\\end{cases}\\\\0\\le f_{ij}&\\le u_{ij}\\end{aligned}'},
{t:'p', text:'Read the second weight set of Figure 7.4 as capacities in Gb/s. The LP from node $1$ to node $25$ has $80$ arc flows and $v$. A flow of value $9$ can be built one route at a time. Each route carries the least capacity left on its arcs. Each line below gives the route, the amount it carries and an arc it fills.'},
{t:'eq', tex:'\\begin{aligned}1,2,3,4,5,10,15,20,25&:\\ \\ 1\\ \\ (5,10)\\\\1,2,3,8,13,14,15,20,25&:\\ \\ 3\\ \\ (15,20)\\\\1,2,3,8,13,14,19,20,25&:\\ \\ 1\\ \\ (13,14)\\\\1,2,7,8,13,18,19,24,25&:\\ \\ 1\\ \\ (1,2)\\\\1,6,11,12,17,18,19,24,25&:\\ \\ 1\\ \\ (19,24)\\\\1,6,11,12,17,22,23,24,25&:\\ \\ 1\\ \\ (12,17)\\\\1,6,11,16,17,22,23,24,25&:\\ \\ 1\\ \\ (1,6)\\end{aligned}'},
{t:'p', text:'The routes carry $1+3+1+1+1+1+1=9$. Arcs $(1,2)$ and $(1,6)$ are then full, so no route can leave node $1$. The LP gives $v^{*}=9$, and many flows reach this value.'},
{t:'h3', text:'Minimum cut'},
{t:'p', text:'Give each node a variable $y_i$, equal to $1$ on the source side and $0$ on the sink side. An arc variable $x_{ij}$ equals $1$ when the arc crosses from the source side to the sink side.'},
{t:'eq', tex:'\\begin{aligned}\\min\\ &\\sum_{(i,j)}u_{ij}x_{ij}\\\\x_{ij}&\\ge y_i-y_j\\\\y_s&=1,\\quad y_t=0\\end{aligned}'},
{t:'p', text:'Every flow is at most every cut, as Chapter 6 showed, so this minimum is an upper bound on the maximum flow. Its constraint matrix is TU. Its relaxation with $0\\le x,y\\le1$ is integral. On the grid it gives capacity $9$, equal to the maximum flow.'},
{t:'p', text:'Three cuts reach $9$. The cut $X=\\{1\\}$ holds $u_{1,2}+u_{1,6}=6+3=9$. The cut around $\\{24,25\\}$ holds $2+2+5=9$, and the cut around $\\{25\\}$ holds $5+4=9$.'},
{t:'h3', text:'Minimum spanning tree'},
{t:'p', text:'A spanning tree is not a flow, so its program needs binary variables. Pick a root $r$ and turn each edge $\\{i,j\\}$ into two arcs $(i,j)$ and $(j,i)$. Let $x_{ij}=1$ when $i$ is the parent of $j$ in the tree.'},
{t:'p', text:'Every node except the root has exactly one parent, and the root has none. A node $i\\ne r$ also gets an order number $o_i$ between $2$ and $n$.'},
{t:'eq', tex:'\\begin{aligned}\\textstyle\\sum_{i}x_{iv}&=1\\quad v\\ne r\\\\\\textstyle\\sum_{i}x_{ir}&=0\\\\o_i-o_j+n\\,x_{ij}&\\le n-1\\quad i,j\\ne r\\\\2\\le o_i&\\le n,\\quad x_{ij}\\in\\{0,1\\}\\end{aligned}'},
{t:'p', text:'The parent rows choose exactly $n-1$ arcs. If $x_{ij}=1$, the order row forces $o_j\\ge o_i+1$. So the order grows along every chosen arc, and no cycle can close among the nodes other than the root.'},
{t:'p', text:'Add these rows around a cycle of $k$ chosen arcs. Every $o$ cancels, and the sum reads $0\\ge k$, which is impossible. If $x_{ij}=0$, the row is slack, since $2\\le o\\le n$ gives $o_i-o_j\\le n-2$.'},
{t:'p', text:'Without the parent rows, choosing no arc at all is feasible and costs $0$. With them, every node is reached from the root along its chain of parents.'},
{t:'fig', svg:()=>narrow(figTree(), 62), cap:'The grid with the second weight set. A minimum spanning tree of weight $63$ is marked.', short:'A minimum spanning tree of the grid.'},
{t:'p', text:'On the grid, rooted at node $1$, this MILP picks the $24$ arcs of a tree of weight $63$. Two trees reach $63$, since link $\\{21,22\\}$ may replace $\\{16,21\\}$, both of weight $9$. The coefficient $n=25$ is not $0$ or $\\pm1$, so the integer constraints stay.'},
{t:'box', kind:'err', hd:'Common error', html:'Common error: fix the flow value of a maximum-flow LP as a supply. The value $v$ is a variable, and it is the objective.'}

];
})();
