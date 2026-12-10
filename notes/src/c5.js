/* Course notes — Chapter 5, Integer, binary and mixed-integer programming.

   The chapter follows Module 5 in its order: integer variables and why
   rounding fails, branch and bound with its terms, Balas enumeration for
   binary programs, Dakin's method with an LP at every node, and the
   modeling devices that use binary variables. The notes carry the full
   explanation that a slide card leaves out. Every number here is also stated
   on a slide and recomputed in verify/verify_m5.py.

   The figures are plain SVG drawn here, in the light colours of the
   optimization roles: a green feasible region with its integer points,
   slate constraint lines, and search trees whose pruned nodes are dashed and
   crossed and whose incumbent carries an amber star. */
(function(){

const COL = { region:'#4A7A46', constraint:'#28567E', objective:'#C08422', cut:'#8A3B6E',
              ink:'#1F2A36', muted:'#6B7682', grid:'#E3E6EA' };
const f = v => v.toFixed(1);
/* a label in the maths font, haloed so lines behind it stay readable */
const lab = (x, y, t, c, a, fs) => `<text x="${f(x)}" y="${f(y)}" font-size="${fs||14}" fill="${c||COL.ink}"`
  + ` text-anchor="${a||'middle'}" font-family="KaTeX_Main,'Times New Roman',serif"`
  + ` stroke="#fff" stroke-width="3" paint-order="stroke">${ital(String(t))}</text>`;
/* the single letters z, b and x (with a subscript digit) are set italic */
const ital = t => t.replace(/(?<![A-Za-z<\/"=])([zbx])([₁₂]?)(?![a-z"=])/g, '<tspan font-style="italic">$1</tspan>$2');
const star = (cx, cy, r) => { const p = [];
  for(let k = 0; k < 10; k++){ const q = k % 2 ? r*0.44 : r, t = -Math.PI/2 + k*Math.PI/5; p.push(f(cx + q*Math.cos(t)) + ',' + f(cy + q*Math.sin(t))); }
  return `<polygon points="${p.join(' ')}" fill="${COL.objective}" stroke="${COL.ink}" stroke-width="1"/>`; };

/* ---- a search tree ------------------------------------------------------
   nodes: [{id, parent, lines:[text, text], edge, pruned, reason, star}].
   Leaves get equal slots in order; a parent sits over its children. */
function treeFig(o){
  const W = o.W || 560, H = o.H || 320, bw = o.bw || 92, bh = 44, top = 14;
  const N = o.nodes, kids = id => N.filter(n => n.parent === id);
  const depth = n => n.parent == null ? 0 : 1 + depth(N.find(m => m.id === n.parent));
  const D = Math.max(...N.map(depth)), dy = D ? (H - top - bh - 26) / D : 0;
  const leaves = []; const walk = n => { const k = kids(n.id); if(!k.length) leaves.push(n.id); k.forEach(walk); };
  walk(N.find(n => n.parent == null));
  const X = {}, slot = (W - 20) / leaves.length;
  const place = n => { const k = kids(n.id); k.forEach(place);
    X[n.id] = k.length ? (X[k[0].id] + X[k[k.length-1].id]) / 2 : 10 + slot * (leaves.indexOf(n.id) + 0.5); };
  place(N.find(n => n.parent == null));
  const Y = n => top + depth(n) * dy;
  let s = '';
  N.filter(n => n.parent != null).forEach(n => {
    const p = N.find(m => m.id === n.parent), x1 = X[p.id], y1 = Y(p) + bh, x2 = X[n.id], y2 = Y(n);
    s += `<path d="M${f(x1)},${f(y1)}L${f(x2)},${f(y2)}" stroke="${COL.ink}" stroke-width="1.3"/>`;
    /* the label sits beside the edge, on the outer side, clear of the line */
    if(n.edge) s += lab((x1 + x2)/2 + (x2 < x1 ? -18 : x2 > x1 ? 18 : 12), (y1 + y2)/2 - 2, n.edge, COL.cut, x2 < x1 ? 'end' : 'start', 12);
  });
  N.forEach(n => {
    const x = X[n.id] - bw/2, y = Y(n);
    s += `<rect x="${f(x)}" y="${f(y)}" width="${bw}" height="${bh}" rx="6" fill="#fff" stroke="${n.pruned ? COL.muted : COL.ink}"`
      + ` stroke-width="1.4"${n.pruned ? ' stroke-dasharray="5 4"' : ''}/>`;
    n.lines.forEach((t, i) => { s += lab(X[n.id], y + (n.lines.length === 1 ? 27 : 19 + 16*i), t, n.pruned ? COL.muted : COL.ink, 'middle', 13); });
    if(n.pruned) s += `<path d="M${f(x + bw - 6)},${f(y - 6)}l12,12M${f(x + bw + 6)},${f(y - 6)}l-12,12" stroke="${COL.ink}" stroke-width="1.8"/>`;
    if(n.reason) s += lab(X[n.id], y + bh + 15, n.reason, COL.ink, 'middle', 12);
    if(n.star) s += star(x + 2, y + 2, 9);
  });
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${o.aria}">${s}</svg>`;
}

/* ---- a two-variable region with its integer points ----------------------
   o: {xr, yr, region:[[x,y],…], lines:[{a,b,label,lx,ly,anchor}], cons (for
   the dots), ring:[x,y], star:[x,y], slabel, rlabel} */
function latFig(o){
  const W = o.W || 520, H = o.H || 340, L = 50, Rm = 20, T = 30, B = 40;
  const [xa, xb] = o.xr, [ya, yb] = o.yr;
  const X = x => L + (x - xa) / (xb - xa) * (W - L - Rm), Y = y => H - B - (y - ya) / (yb - ya) * (H - B - T);
  let s = '';
  for(let x = Math.ceil(xa); x <= xb; x++) s += `<path d="M${f(X(x))},${f(Y(ya))}V${f(Y(yb))}" stroke="${COL.grid}"/>` + (x ? lab(X(x), Y(ya) + 18, x, COL.muted, 'middle', 12) : '');
  for(let y = Math.ceil(ya); y <= yb; y++) s += `<path d="M${f(X(xa))},${f(Y(y))}H${f(X(xb))}" stroke="${COL.grid}"/>` + (y ? lab(X(xa) - 8, Y(y) + 4, y, COL.muted, 'end', 12) : '');
  s += `<polygon points="${o.region.map(p => f(X(p[0])) + ',' + f(Y(p[1]))).join(' ')}" fill="${COL.region}" fill-opacity=".16"/>`;
  s += `<path d="M${f(X(xa))},${f(Y(ya))}H${f(X(xb))}M${f(X(xa))},${f(Y(ya))}V${f(Y(yb))}" stroke="${COL.ink}" stroke-width="1.3"/>`;
  o.lines.forEach(l => {
    const P = [];
    const add = (x, y) => { if(x >= xa - 1e-9 && x <= xb + 1e-9 && y >= ya - 1e-9 && y <= yb + 1e-9) P.push([x, y]); };
    if(l.a[1]){ add(xa, (l.b - l.a[0]*xa)/l.a[1]); add(xb, (l.b - l.a[0]*xb)/l.a[1]); }
    if(l.a[0]){ add((l.b - l.a[1]*ya)/l.a[0], ya); add((l.b - l.a[1]*yb)/l.a[0], yb); }
    P.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    s += `<path d="M${f(X(P[0][0]))},${f(Y(P[0][1]))}L${f(X(P[P.length-1][0]))},${f(Y(P[P.length-1][1]))}" stroke="${COL.constraint}" stroke-width="2"/>`;
    s += lab(X(l.lx), Y(l.ly), l.label, COL.constraint, l.anchor || 'start', 13);
  });
  /* integer points: filled when they meet every constraint, hollow when not */
  for(let i = Math.ceil(xa); i <= xb; i++) for(let j = Math.ceil(ya); j <= yb; j++){
    const ok = o.lines.every(l => l.a[0]*i + l.a[1]*j <= l.b + 1e-9);
    s += `<circle cx="${f(X(i))}" cy="${f(Y(j))}" r="3.8" fill="${ok ? COL.ink : '#fff'}" stroke="${COL.muted}" stroke-width="1.3"/>`;
  }
  if(o.ring){ s += `<circle cx="${f(X(o.ring[0]))}" cy="${f(Y(o.ring[1]))}" r="8" fill="none" stroke="${COL.constraint}" stroke-width="2"/>`
    + lab(X(o.ring[0]) + 12, Y(o.ring[1]) - 10, o.rlabel, COL.ink, 'start', 13); }
  if(o.star) s += star(X(o.star[0]), Y(o.star[1]), 10) + lab(X(o.star[0]) - 14, Y(o.star[1]) + 22, o.slabel, COL.ink, 'end', 13);
  s += lab(W - Rm, H - 6, '<tspan font-style="italic">x</tspan><tspan dy="4" font-size="10">1</tspan>', COL.ink, 'end', 15)
     + lab(L + 12, T - 12, '<tspan font-style="italic">x</tspan><tspan dy="4" font-size="10">2</tspan>', COL.ink, 'start', 15);
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${o.aria}">${s}</svg>`;
}
const narrow = (s, pct) => `<div style="max-width:${pct}%;margin:0 auto">${s}</div>`;
const it = (v, i) => `<tspan font-style="italic">${v}</tspan><tspan dy="3" font-size="9">${i}</tspan><tspan dy="-3"> </tspan>`;

/* the rounding model: max 2x1 + 5x2, 2x1 + 6x2 <= 15, x1 <= 3.75 */
const figRound = () => latFig({xr:[0,4.6], yr:[0,3], region:[[0,0],[3.75,0],[3.75,1.25],[0,2.5]],
  lines:[{a:[2,6], b:15, label:'2' + it('x', 1) + '+ 6' + it('x', 2) + '= 15', lx:0.25, ly:2.62},
         {a:[1,0], b:3.75, label:it('x', 1) + '= 3.75', lx:3.82, ly:2.7}],
  ring:[3.75,1.25], rlabel:'(3.75, 1.25)', star:[1,2], slabel:'(1, 2)',
  aria:'The rounding model: its region, its integer points, the relaxation optimum and the integer optimum'});

/* the channel assignment tree, best-first */
const figAsg = () => treeFig({W:620, H:300, bw:70, nodes:[
  {id:0, parent:null, lines:['root', 'b = 15']},
  {id:1, parent:0, lines:['A', 'b = 22'], pruned:true, reason:'bound'},
  {id:2, parent:0, lines:['B', 'b = 20'], pruned:true, reason:'feasible'},
  {id:3, parent:0, lines:['C', 'b = 21'], pruned:true, reason:'bound'},
  {id:4, parent:0, lines:['D', 'b = 16']},
  {id:5, parent:4, lines:['DA', 'b = 17']},
  {id:6, parent:4, lines:['DB', 'b = 22'], pruned:true, reason:'bound'},
  {id:7, parent:4, lines:['DC', 'b = 19'], pruned:true, reason:'bound'},
  {id:8, parent:5, lines:['DAB', 'b = 18'], star:true},
  {id:9, parent:5, lines:['DAC', 'b = 20'], pruned:true, reason:'bound'}],
  aria:'Best-first tree of the channel assignment, ending at D, A, B, C with cost 18'});

/* the Balas tree of Example 5.2 */
const figBal = () => treeFig({W:620, H:330, bw:76, nodes:[
  {id:0, parent:null, lines:['root', 'b = 0']},
  {id:1, parent:0, lines:['(1)', 'b = 1'], edge:it('x', 1) + '= 1'},
  {id:2, parent:0, lines:['(0)', 'b = 3'], edge:it('x', 1) + '= 0'},
  {id:3, parent:1, lines:['(1,1)', 'b = 4']},
  {id:4, parent:1, lines:['(1,0)', 'b = 6'], pruned:true, reason:'row 2'},
  {id:5, parent:3, lines:['(1,1,1)', 'b = 9'], pruned:true, reason:'feasible'},
  {id:6, parent:3, lines:['(1,1,0)', 'b = 15'], pruned:true, reason:'15 ≥ 9'},
  {id:7, parent:2, lines:['(0,1)', 'b = 3']},
  {id:8, parent:2, lines:['(0,0)', 'b = 5'], pruned:true, reason:'row 2'},
  {id:9, parent:7, lines:['(0,1,1)', 'b = 8'], star:true},
  {id:10, parent:7, lines:['(0,1,0)', 'b = 14'], pruned:true, reason:'14 ≥ 8'}],
  aria:'Balas tree of Example 5.2, ending at (0,1,1,0,0) with cost 8'});

/* the depth-first Dakin tree of Example 5.3 */
const figDak = () => treeFig({W:620, H:360, bw:96, nodes:[
  {id:0, parent:null, lines:['0: z = 27', '(3.75, 2.75)']},
  {id:1, parent:0, lines:['1: z = 25.5', '(3, 3.5)'], edge:it('x', 1) + '≤ 3'},
  {id:2, parent:1, lines:['2: z = 24', '(3, 3)'], edge:it('x', 2) + '≤ 3', pruned:true, reason:'integral'},
  {id:3, parent:1, lines:['3: z = 24.5', '(2.5, 4)'], edge:it('x', 2) + '≥ 4'},
  {id:4, parent:3, lines:['4: z = 23.5', '(2, 4.5)'], edge:it('x', 1) + '≤ 2', pruned:true, reason:'23.5 ≤ 24'},
  {id:5, parent:3, lines:['5: empty'], edge:it('x', 1) + '≥ 3', pruned:true, reason:'empty'},
  {id:6, parent:0, lines:['6: z = 26', '(4, 2)'], edge:it('x', 1) + '≥ 4', star:true}],
  aria:'Depth-first Dakin tree of Example 5.3, ending at (4, 2) with z = 26'});

window.C5 = [

{t:'h1', num:'CHAPTER 5', text:'Integer, binary and mixed-integer programming'},
{t:'p', lead:true, text:'Many network decisions are counts or yes-or-no choices. A linear program cannot express them, and rounding its answer can fail. Branch and bound finds the best whole-number plan by searching a tree of smaller problems.'},
{t:'p', text:'This chapter shows why rounding fails, builds branch and bound from its parts, and runs it in two forms: Balas enumeration for binary programs and Dakin’s method with a linear program at every node. It ends with the modeling devices that binary variables make possible.'},

/* ---------------------------------------------------------------- 5.1 */
{t:'h2', num:'5.1', text:'Integer programs and rounding'},
{t:'p', text:'An <b>integer program</b> is a linear program in which some or all variables must take integer values. A count of radios or base stations is an integer. A <b>binary variable</b> $y_j\\in\\{0,1\\}$ is a yes-or-no choice: build the link ($1$) or not ($0$).'},
{t:'p', text:'Drop the integer conditions and the result is the <b>LP relaxation</b>. Every integer plan is feasible for the relaxation, so the relaxation optimum is at least as good as the integer optimum. For a maximization it is an upper bound. For a minimization, a lower bound.'},
{t:'eqbox', cap:'The rounding model', tex:'\\begin{aligned}\\max\\ z&=2x_1+5x_2\\\\2x_1+6x_2&\\le 15\\\\x_1&\\le 3.75\\\\x_1,x_2&\\ge 0,\\ \\text{integer}\\end{aligned}',
 after:'The relaxation optimum is the corner $(3.75,1.25)$ with $z=2(3.75)+5(1.25)=13.75$.'},
{t:'p', text:'The four integer points around $(3.75,1.25)$ are $(4,1)$, $(4,2)$, $(3,2)$ and $(3,1)$. The first two break $x_1\\le3.75$. The point $(3,2)$ gives $2(3)+6(2)=18>15$. Only $(3,1)$ is feasible, with $z=11$.'},
{t:'p', text:'The best integer point is elsewhere. At $(1,2)$ the first row gives $2+12=14\\le15$, and the objective is $z=2(1)+5(2)=12$. No rounding of the relaxation optimum reaches it.'},
{t:'fig', svg:()=>narrow(figRound(),70), cap:'The rounding model. Filled dots are feasible integer plans, hollow dots are not. The ringed corner is the relaxation optimum. The star is the integer optimum $(1,2)$.', short:'The rounding model with its integer points.'},
{t:'box', kind:'err', hd:'Common error', html:'Common error: round the LP optimum and call it optimal. Here every rounding is infeasible or worse than $(1,2)$.'},
{t:'p', text:'Listing every plan is called <b>enumeration</b>. A binary program with $n$ variables has $2^n$ plans. With $20$ variables there are $2^{20}=1\\,048\\,576$. With $60$, about $1.15\\times10^{18}$. At $10^{9}$ plans a second the second list takes about $37$ years.'},

/* ---------------------------------------------------------------- 5.2 */
{t:'h2', num:'5.2', text:'Branch and bound'},
{t:'p', text:'<b>Branch and bound</b> splits the set of plans into smaller sets (branching). It gives each set an optimistic estimate (bounding) and drops every set that cannot hold a better plan. A dropped set removes all of its plans without listing them. That is why the method is also called <b>implicit enumeration</b>.'},
{t:'p', text:'The sets form a tree. The <b>root</b> holds all plans. A <b>child</b> fixes one more variable than its <b>parent</b>. A <b>leaf</b> fixes every variable. A <b>bud node</b> is a node not yet expanded and not yet ruled out.'},
{t:'h3', text:'Bounding'},
{t:'p', text:'A <b>bound</b> is a value no plan in the node can beat. For a minimization it is a lower bound on the cost. For a maximization an upper bound on the profit. The <b>incumbent</b> is the best complete plan found so far.'},
{t:'p', text:'A node whose bound is not better than the incumbent is pruned. In a minimization with incumbent $20$, a node with bound $22$ is dropped, and a node with bound $19$ stays.'},
{t:'h3', text:'Branching and node selection'},
{t:'p', text:'Branching picks a free variable and gives each child one of its values, or one part of its range. A binary variable gives two children. Three rules choose the next bud node.'},
{t:'ul', items:['<b>Depth-first:</b> the newest bud node. It reaches a complete plan early and keeps few nodes open.',
  '<b>Breadth-first:</b> the oldest bud node, level by level.',
  '<b>Best-first:</b> the bud node with the best bound. It often expands fewer nodes but keeps more open.']},
{t:'h3', text:'Pruning and fathoming'},
{t:'p', text:'A node is pruned when it is <b>infeasible</b> (no completion meets the constraints) or by <b>bound</b>. Infeasibility is tested row by row: the fixed terms, plus each free variable at its best value. For the row $-6x_1-4x_2+5x_3+3x_4\\ge1$ at the node $x_1=x_2=1$:'},
{t:'eq', tex:'-6-4+5+3=-2<1'},
{t:'p', text:'So no completion of that node meets the row. A node is <b>fathomed</b> when its bounding solution meets every constraint: that plan is the best in its subtree, so the node needs no branching. A fathomed plan that beats the incumbent replaces it.'},
{t:'h3', text:'Stopping'},
{t:'p', text:'The search stops when no bud node is left. The incumbent is then optimal, because every other plan was ruled out. A solver may stop earlier, when the <b>optimality gap</b> is small.'},
{t:'eq', tex:'\\text{gap}=\\frac{\\text{incumbent}-\\text{best bound}}{\\text{incumbent}}=\\frac{20-19}{20}=5\\%'},
{t:'p', text:'A plan accepted at a gap of $5\\%$ is good, but it is not proved optimal.'},
{t:'ex', hd:'Example 5.1 &middot; Channel assignment', rows:[
 ['Given','Radios $A$–$D$ go to channels $1$–$4$, one radio a channel. The interference costs, radio by channel, are $A$: $8,3,6,5$; $B$: $8,9,8,7$; $C$: $8,5,7,4$; $D$: $3,8,5,9$.'],
 ['Find','The assignment of least total cost.'],
 ['Method','Best-first branch and bound. Level $k$ fixes the radio on channel $k$. The bound gives each open channel its cheapest unused radio, even if radios repeat. Ties go to the first radio in the alphabet.'],
 ['Solution','The root chooses $D,A,D,C$: bound $3+3+5+4=15$. Its children $A$, $B$, $C$, $D$ have bounds $22$, $20$, $21$ and $16$. Node $B$ chooses $B,A,D,C$, a valid assignment: incumbent $20$, which prunes $A$ and $C$. Best-first expands $D$: $DA$ has $17$, $DB$ has $22$, $DC$ has $19$. Expanding $DA$ gives $DAB$ with $3+3+8+4=18$, a valid assignment and the new incumbent. The open nodes $DC$ ($19$) and $DAC$ ($20$) are not below $18$.'],
 ['Check','$D,A,B,C$ uses each radio once. Listing all $4!=24$ assignments gives the same minimum, $18$. The next best costs $20$.']
]},
{t:'fig', svg:()=>narrow(figAsg(),88), cap:'The best-first tree of Example 5.1. Each box shows the fixed radios and the bound. Crossed nodes are pruned. The star marks the optimal assignment.', short:'The channel-assignment tree.'},

/* ---------------------------------------------------------------- 5.3 */
{t:'h2', num:'5.3', text:'Balas implicit enumeration'},
{t:'p', text:'A <b>binary integer program</b> has every variable equal to $0$ or $1$. Balas’s additive algorithm searches such a program without solving any linear program. It needs the program in <b>Balas form</b>: minimize, every row of the $\\ge$ type and every cost $c_j\\ge0$. The variables are numbered so that the costs do not decrease.'},
{t:'eq', tex:'\\begin{aligned}\\max z&\\;\\to\\;\\min(-z)\\\\\\textstyle\\sum_j a_{ij}x_j\\le b_i&\\;\\to\\;\\textstyle\\sum_j(-a_{ij})x_j\\ge -b_i\\\\c_j<0&\\;\\to\\;x_j=1-x_j\'\\end{aligned}'},
{t:'p', text:'A complemented variable $x_j\'=1-x_j$ has the cost $-c_j>0$, and the constant $c_j$ moves out of the objective. After the conversion, renumber the variables by cost.'},
{t:'h3', text:'Bounds and proposals'},
{t:'p', text:'At level $N$ the variable $x_N$ is fixed. The $1$-child proposes its ones and zeros elsewhere. Its bound is the cost of its ones. The $0$-child exists because its parent was infeasible, so at least one more variable must be $1$. The cheapest choice is $x_{N+1}$.'},
{t:'eq', tex:'\\begin{aligned}x_N=1:&\\quad b=\\textstyle\\sum_{j\\le N}c_jx_j\\\\x_N=0:&\\quad b=\\textstyle\\sum_{j\\le N}c_jx_j+c_{N+1},\\ \\ x_{N+1}=1\\end{aligned}'},
{t:'h3', text:'Tests'},
{t:'p', text:'Each new node is tested in this order. <b>Bound</b>: if $b$ is not below the incumbent, prune. <b>Feasible</b>: if the proposal meets every row, it is the new incumbent. <b>Impossible</b>: if some row cannot reach $b_i$, prune.'},
{t:'eq', tex:'\\text{fixed part}+\\textstyle\\sum_{j\\ \\text{free}}\\max(a_{ij},0)<b_i'},
{t:'p', text:'The search is depth-first. Of two live children, the one with the smaller bound goes first. On a tie, the $1$-child.'},
{t:'ex', hd:'Example 5.2 &middot; A five-variable binary program', rows:[
 ['Given','$\\min z=x_1+3x_2+5x_3+11x_4+12x_5$ subject to $(1)\\ 2x_3+2x_4-2x_5\\ge-2$, $(2)\\ 6x_2-3x_4-4x_5\\ge5$, $(3)\\ -x_1-4x_2+6x_3+3x_4+2x_5\\ge-2$, $x_j\\in\\{0,1\\}$.'],
 ['Find','The cheapest plan.'],
 ['Method','The program is in Balas form: minimize, $\\ge$ rows, costs $1\\le3\\le5\\le11\\le12$. Run the additive algorithm.'],
 ['Solution','The root proposes all zeros. Row $2$ gives $0<5$. The children propose $(1,0,0,0,0)$ with $b=1$ and $(0,1,0,0,0)$ with $b=3$. Under $x_1=1$, node $(1,0)$ is impossible: with $x_2=0$ row $2$ reaches at most $0<5$. Node $(1,1,1)$ proposes $(1,1,1,0,0)$, which meets every row: incumbent $9$. Node $(1,1,0)$ is pruned, $15\\ge9$. Under $x_1=0$, node $(0,0)$ is impossible by row $2$. Node $(0,1,1)$ proposes $(0,1,1,0,0)$ with cost $8<9$: the new incumbent. Node $(0,1,0)$ is pruned, $14\\ge8$.'],
 ['Check','At $\\mathbf x^{*}=(0,1,1,0,0)$ the rows give $2\\ge-2$, $6\\ge5$ and $-4+6=2\\ge-2$. The search created $11$ nodes. Listing all $32$ plans gives the same minimum, $8$.']
]},
{t:'fig', svg:()=>narrow(figBal(),88), cap:'The Balas tree of Example 5.2. Each box shows the fixed values and the bound $b$. Crossed nodes end by a test. The star marks the optimum.', short:'The Balas tree of Example 5.2.'},

/* ---------------------------------------------------------------- 5.4 */
{t:'h2', num:'5.4', text:'Dakin’s method'},
{t:'p', text:'A <b>mixed-integer program</b> has some integer and some continuous variables. Dakin’s method solves the LP relaxation at every node. If an integer variable has a fractional value $v$, the node gets two children with one more bound each.'},
{t:'eq', tex:'x_j\\le\\lfloor v\\rfloor\\qquad\\text{or}\\qquad x_j\\ge\\lceil v\\rceil'},
{t:'p', text:'The strip $\\lfloor v\\rfloor<x_j<\\lceil v\\rceil$ holds no integer point, so no plan is lost. Each child is again a linear program, and its relaxation no longer contains the old fractional optimum.'},
{t:'ol', items:['Solve the relaxation with the bounds of the node.',
  'Prune if it is infeasible, or if $z$ is not better than the incumbent.',
  'If every integer variable is integral, record a new incumbent.',
  'Otherwise branch on the first fractional variable.']},
{t:'p', text:'Depth-first takes the $\\le$ child first. A node is solved when it is taken from the list, against the incumbent of that moment.'},
{t:'ex', hd:'Example 5.3 &middot; A link plan', rows:[
 ['Given','$\\max z=5x_1+3x_2$ subject to $6x_1+2x_2\\le28$, $2x_1+2x_2\\le13$, $x\\ge0$ and integer.'],
 ['Find','The integer optimum by Dakin’s method, depth-first.'],
 ['Method','Solve each node LP graphically at a corner of its region, then branch, bound or prune.'],
 ['Solution','Root: subtracting the rows gives $4x_1=15$, so $(3.75,2.75)$ with $z=27$. Node $1$, $x_1\\le3$: $x_2=6.5-3=3.5$, $z=25.5$. Node $2$, $x_2\\le3$: $(3,3)$, $z=24$, integral: incumbent $24$. Node $3$, $x_2\\ge4$: $x_1=6.5-4=2.5$, $z=24.5$. Node $4$, $x_1\\le2$: $(2,4.5)$, $z=23.5\\le24$, pruned. Node $5$, $x_1\\ge3$ with $x_2\\ge4$: $2(3)+2(4)=14>13$, empty. Node $6$, $x_1\\ge4$: $(4,2)$, $z=26$, integral: the new incumbent.'],
 ['Check','At $(4,2)$: $24+4=28\\le28$ and $8+4=12\\le13$. Breadth-first and best-first solve $5$ nodes and reach the same $z^{*}=26$. Of the $25$ integer plans none earns more.']
]},
{t:'fig', svg:()=>narrow(figDak(),88), cap:'The depth-first tree of Example 5.3, numbered in solve order. Each edge carries the bound it adds.', short:'The Dakin tree of Example 5.3.'},
{t:'box', kind:'err', hd:'Common error', html:'Common error: branch on a variable that is already integral. Branch only on a variable whose value is fractional.'},

/* ---------------------------------------------------------------- 5.5 */
{t:'h2', num:'5.5', text:'MIP modeling'},
{t:'p', text:'Binary variables let a linear model express choices, switches and logic. Each device below adds binaries and rows. The solver then runs branch and bound on them.'},
{t:'h3', text:'Either-or constraints'},
{t:'p', text:'A radio runs in mode A, $3x_1+2x_2\\le18$, or in mode B, $x_1+4x_2\\le16$, inside the box $x_1\\le6$, $x_2\\le5$. A binary $y$ switches one row off by adding a number $M$ to its right-hand side.'},
{t:'eq', tex:'\\begin{aligned}3x_1+2x_2&\\le 18+10y\\\\x_1+4x_2&\\le 16+10(1-y)\\end{aligned}'},
{t:'p', text:'Here $M$ is computed from the bounds: the largest left side over the box minus $b$. Both rows give $10$.'},
{t:'eq', tex:'\\begin{aligned}3(6)+2(5)-18&=10\\\\6+4(5)-16&=10\\end{aligned}'},
{t:'p', text:'A smaller $M$ cuts off plans. A far larger one weakens the relaxation. This $M$ is a number, unlike the symbolic penalty of the Big-M method.'},
{t:'h3', text:'$k$ out of $N$ constraints'},
{t:'p', text:'Give each of $N$ rows a binary $y_i$ and an $M_i$. A row with $y_i=0$ must hold. A row with $y_i=1$ is switched off.'},
{t:'eq', tex:'\\begin{aligned}f_i(\\mathbf x)&\\le b_i+M_iy_i,\\quad i=1,\\dots,N\\\\\\textstyle\\sum_{i=1}^{N}y_i&=N-k\\end{aligned}'},
{t:'p', text:'At least $k$ rows then hold. For $3$ of $5$ link-budget rows, $\\sum_iy_i=5-3=2$.'},
{t:'h3', text:'A variable with $N$ allowed values'},
{t:'p', text:'Transmit power may be $0.5$, $1$ or $2$ W and nothing in between. Write it as the values times binaries, with exactly one binary equal to $1$.'},
{t:'eq', tex:'p=0.5y_1+1y_2+2y_3,\\qquad y_1+y_2+y_3=1'},
{t:'h3', text:'Fixed charge'},
{t:'p', text:'A link costs $K$ once it carries any traffic, plus $c$ per unit. A binary $y$ says whether it is used, and its capacity $u$ ties the flow to it: $x\\le uy$. With $y=0$ the link carries nothing. With $y=1$ it carries up to $u$.'},
{t:'ex', hd:'Example 5.4 &middot; Two links with set-up costs', rows:[
 ['Given','Send $9$ units from $s$ to $t$. Link $1$ costs $20$ to set up and $3$ a unit. Link $2$ costs $32$ and $2$ a unit. Each carries at most $10$.'],
 ['Find','The cheapest plan.'],
 ['Method','A flow $x_i\\ge0$ and a binary $y_i$ for each link. Then $\\min z=20y_1+32y_2+3x_1+2x_2$ with $x_1+x_2\\ge9$, $x_1\\le10y_1$, $x_2\\le10y_2$.'],
 ['Solution','With $\\mathbf y$ fixed the rest is a small LP. $(1,0)$: $20+3(9)=47$. $(0,1)$: $32+2(9)=50$. $(1,1)$: $52+2(9)=70$. $(0,0)$ carries nothing. Open link $1$ only: $x_1=9$, $z^{*}=47$.'],
 ['Check','The relaxation gives $z=45$ with $y_1=0.9$: it pays only $90\\%$ of the set-up cost. $45\\le47$, as a relaxation bound must.']
]},
{t:'h3', text:'Logical AND and OR'},
{t:'p', text:'For binaries $d_1,d_2$, the output $d=d_1$ AND $d_2$ is written with three rows. With $n$ inputs, $d\\le d_i$ for each $i$ and $d\\ge\\sum_id_i-(n-1)$.'},
{t:'eq', tex:'d\\le d_1,\\qquad d\\le d_2,\\qquad d\\ge d_1+d_2-1'},
{t:'p', text:'The inclusive OR, $d=d_1$ OR $d_2$, is the mirror image. With $n$ inputs, $d\\ge d_i$ for each $i$ and $d\\le\\sum_id_i$.'},
{t:'eq', tex:'d\\ge d_1,\\qquad d\\ge d_2,\\qquad d\\le d_1+d_2,\\qquad d\\le1'},
{t:'box', kind:'err', hd:'Common error', html:'Common error: write $d=d_1d_2$ in the model. A product of variables is not linear. The three rows replace it.'}

];
})();
