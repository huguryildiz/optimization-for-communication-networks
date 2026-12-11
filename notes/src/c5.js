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
  /* the star's label sits below left unless o.sat = [dx, dy, anchor] moves it */
  const sat = o.sat || [-14, 22, 'end'];
  if(o.star) s += star(X(o.star[0]), Y(o.star[1]), 10) + lab(X(o.star[0]) + sat[0], Y(o.star[1]) + sat[1], o.slabel, COL.ink, sat[2], 13);
  s += lab(W - Rm, H - 6, '<tspan font-style="italic">x</tspan><tspan dy="4" font-size="10">1</tspan>', COL.ink, 'end', 15)
     + lab(L + 12, T - 12, '<tspan font-style="italic">x</tspan><tspan dy="4" font-size="10">2</tspan>', COL.ink, 'start', 15);
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${o.aria}">${s}</svg>`;
}
const narrow = (s, pct) => `<div style="max-width:${pct}%;margin:0 auto">${s}</div>`;
const it = (v, i) => `<tspan font-style="italic">${v}</tspan><tspan dy="3" font-size="9">${i}</tspan><tspan dy="-3"> </tspan>`;

/* the rounding model: max x1 + 5x2, x1 + 10x2 <= 20, x1 <= 2 */
const figRound = () => latFig({xr:[0,3.5], yr:[0,2.6], region:[[0,0],[2,0],[2,1.8],[0,2]],
  lines:[{a:[1,10], b:20, label:it('x', 1) + '+ 10' + it('x', 2) + '= 20', lx:2.18, ly:1.42},
         {a:[1,0], b:2, label:it('x', 1) + '= 2', lx:2.07, ly:2.45}],
  ring:[2,1.8], rlabel:'(2, 1.8)', star:[0,2], slabel:'(0, 2)', sat:[14, -12, 'start'],
  aria:'The rounding model: its region, its integer points, the relaxation optimum and the integer optimum'});

/* the channel assignment tree, best-first; a crossed node is not below the final incumbent 11 */
const figAsg = () => treeFig({W:700, H:300, bw:58, nodes:[
  {id:0, parent:null, lines:['root', 'b = 7']},
  {id:1, parent:0, lines:['A', 'b = 14'], pruned:true, reason:'14 ≥ 11'},
  {id:2, parent:0, lines:['B', 'b = 9']},
  {id:3, parent:0, lines:['C', 'b = 13'], pruned:true, reason:'13 ≥ 11'},
  {id:4, parent:0, lines:['D', 'b = 8']},
  {id:8, parent:2, lines:['BA', 'b = 13'], pruned:true, reason:'13 ≥ 11'},
  {id:9, parent:2, lines:['BC', 'b = 12'], pruned:true, reason:'12 ≥ 11'},
  {id:10, parent:2, lines:['BD', 'b = 13'], pruned:true, reason:'13 ≥ 11'},
  {id:5, parent:4, lines:['DA', 'b = 12'], pruned:true, reason:'12 ≥ 11'},
  {id:6, parent:4, lines:['DB', 'b = 10']},
  {id:7, parent:4, lines:['DC', 'b = 12'], pruned:true, reason:'12 ≥ 11'},
  {id:11, parent:6, lines:['DBA', 'b = 11'], star:true},
  {id:12, parent:6, lines:['DBC', 'b = 13'], pruned:true, reason:'13 ≥ 11'}],
  aria:'Best-first tree of the channel assignment, ending at D, B, A, C with cost 11'});

/* the Balas tree of Example 5.2 */
const figBal = () => treeFig({W:760, H:360, bw:66, nodes:[
  {id:0, parent:null, lines:['root', 'b = 0']},
  {id:1, parent:0, lines:['(1)', 'b = 3'], edge:it('x', 1) + '= 1'},
  {id:2, parent:0, lines:['(0)', 'b = 5'], edge:it('x', 1) + '= 0'},
  {id:3, parent:1, lines:['(1,1)', 'b = 8'], pruned:true, reason:'row 2'},
  {id:4, parent:1, lines:['(1,0)', 'b = 9']},
  {id:5, parent:4, lines:['(1,0,1)', 'b = 9'], pruned:true, reason:'row 1'},
  {id:6, parent:4, lines:['(1,0,0)', 'b = 12'], pruned:true, reason:'feasible'},
  {id:7, parent:2, lines:['(0,1)', 'b = 5']},
  {id:8, parent:2, lines:['(0,0)', 'b = 6']},
  {id:9, parent:7, lines:['(0,1,1)', 'b = 11'], star:true},
  {id:10, parent:7, lines:['(0,1,0)', 'b = 14'], pruned:true, reason:'14 ≥ 11'},
  {id:11, parent:8, lines:['(0,0,1)', 'b = 6']},
  {id:12, parent:8, lines:['(0,0,0)', 'b = 9'], pruned:true, reason:'row 3'},
  {id:13, parent:11, lines:['(0,0,1,1)', 'b = 15'], pruned:true, reason:'15 ≥ 11'},
  {id:14, parent:11, lines:['(0,0,1,0)', 'b = 16'], pruned:true, reason:'16 ≥ 11'}],
  aria:'Balas tree of Example 5.2, ending at (0,1,1,0,0,0) with cost 11'});

/* the Dakin tree of Example 5.3, numbered as the nodes are created */
const figDak = () => treeFig({W:620, H:360, bw:100, nodes:[
  {id:0, parent:null, lines:['1: z = 41.25', '(3.75, 2.25)']},
  {id:1, parent:0, lines:['2: z = 39', '(3, 3)'], edge:it('x', 1) + '≤ 3', pruned:true, reason:'integral'},
  {id:2, parent:0, lines:['3: z = 41', '(4, 1.8)'], edge:it('x', 1) + '≥ 4'},
  {id:3, parent:2, lines:['4: z = 40.556', '(4.444, 1)'], edge:it('x', 2) + '≤ 1'},
  {id:4, parent:2, lines:['5: empty'], edge:it('x', 2) + '≥ 2', pruned:true, reason:'empty'},
  {id:5, parent:3, lines:['6: z = 37', '(4, 1)'], edge:it('x', 1) + '≤ 4', pruned:true, reason:'37 ≤ 39'},
  {id:6, parent:3, lines:['7: z = 40', '(5, 0)'], edge:it('x', 1) + '≥ 5', star:true}],
  aria:'Dakin tree of Example 5.3, ending at (5, 0) with z = 40'});

window.C5 = [

{t:'h1', num:'CHAPTER 5', text:'Integer, binary and mixed-integer programming'},
{t:'p', lead:true, text:'Many network decisions are counts or yes-or-no choices. A linear program cannot express them, and rounding its answer can fail. Branch and bound finds the best whole-number plan by searching a tree of smaller problems.'},
{t:'p', text:'This chapter shows why rounding fails, builds branch and bound from its parts, and runs it in two forms: Balas enumeration for binary programs and Dakin’s method with a linear program at every node. It ends with the modeling devices that binary variables make possible.'},

/* ---------------------------------------------------------------- 5.1 */
{t:'h2', num:'5.1', text:'Integer programs and rounding'},
{t:'p', text:'An <b>integer program</b> is a linear program in which some or all variables must take integer values. A count of radios or base stations is an integer. A <b>binary variable</b> $y_j\\in\\{0,1\\}$ is a yes-or-no choice: build the link ($1$) or not ($0$).'},
{t:'p', text:'Drop the integer conditions and the result is the <b>LP relaxation</b>. Every integer plan is feasible for the relaxation, so the relaxation optimum is at least as good as the integer optimum. For a maximization it is an upper bound. For a minimization, a lower bound.'},
{t:'eqbox', cap:'The rounding model', tex:'\\begin{aligned}\\max\\ z&=x_1+5x_2\\\\x_1+10x_2&\\le 20\\\\x_1&\\le 2\\\\x_1,x_2&\\ge 0,\\ \\text{integer}\\end{aligned}',
 after:'At $x_1=2$ the first row gives $x_2=(20-2)/10=1.8$. The relaxation optimum is the corner $(2,1.8)$ with $z=2+5(1.8)=11$.'},
{t:'p', text:'Only $x_2$ is fractional, so there are two roundings. Rounding up gives $(2,2)$, and $2+10(2)=22>20$ breaks the first row. Rounding down gives $(2,1)$, which is feasible with $z=2+5(1)=7$.'},
{t:'p', text:'The best integer point is elsewhere. At $(0,2)$ the first row gives $0+10(2)=20\\le20$, and the objective is $z=0+5(2)=10$. No rounding of the relaxation optimum reaches it.'},
{t:'fig', svg:()=>narrow(figRound(),70), cap:'The rounding model. Filled dots are feasible integer plans, hollow dots are not. The ringed corner is the relaxation optimum. The star is the integer optimum $(0,2)$.', short:'The rounding model with its integer points.'},
{t:'box', kind:'err', hd:'Common error', html:'Common error: round the LP optimum and call it optimal. Here rounding up is infeasible and rounding down gives $7<10$.'},
{t:'p', text:'Listing every plan is called <b>enumeration</b>. A binary program with $n$ variables has $2^n$ plans. With $20$ variables there are $2^{20}=1\\,048\\,576$, over one million. With $100$, about $1.27\\times10^{30}$. At $10^{9}$ plans a second the second list takes about $4\\times10^{13}$ years.'},

/* ---------------------------------------------------------------- 5.2 */
{t:'h2', num:'5.2', text:'Branch and bound'},
{t:'p', text:'<b>Branch and bound</b> splits the set of plans into smaller sets (branching). It gives each set an optimistic estimate (bounding) and drops every set that cannot hold a better plan. A dropped set removes all of its plans without listing them. That is why the method is also called <b>implicit enumeration</b>.'},
{t:'p', text:'The sets form a tree. The <b>root</b> holds all plans. A <b>child</b> fixes one more variable than its <b>parent</b>. A <b>leaf</b> fixes every variable. A <b>bud node</b> is a node not yet expanded and not yet ruled out.'},
{t:'p', text:'Take $x_1\\in\\{1,2,3\\}$ and $x_2,x_3\\in\\{0,1\\}$. The first level has $3$ nodes, one for each value of $x_1$. The second has $3\\cdot2=6$ and the third $6\\cdot2=12$. The $12$ leaves are the complete plans.'},
{t:'h3', text:'Bounding'},
{t:'p', text:'A <b>bound</b> is a value no plan in the node can beat. For a minimization it is a lower bound on the cost. For a maximization an upper bound on the profit. The <b>incumbent</b> is the best complete plan found so far.'},
{t:'p', text:'A node whose bound is not better than the incumbent is pruned. In a minimization with incumbent $20$, a node with bound $22$ is dropped, and a node with bound $19$ stays.'},
{t:'h3', text:'Branching and node selection'},
{t:'p', text:'Branching picks a free variable and gives each child one of its values, or one part of its range. A binary variable gives two children. Three rules choose the next bud node.'},
{t:'ul', items:['<b>Depth-first:</b> the newest bud node. It reaches a complete plan early and keeps few nodes open.',
  '<b>Breadth-first:</b> the oldest bud node, level by level.',
  '<b>Best-first:</b> the bud node with the best bound. It often expands fewer nodes but keeps more open.']},
{t:'h3', text:'Pruning and fathoming'},
{t:'p', text:'A node is pruned when it is <b>infeasible</b> (no completion meets the constraints) or by <b>bound</b>. Infeasibility is tested row by row: the fixed terms, plus each free variable at its best value. For the row $-10x_1-5x_2+6x_3+4x_4\\ge0$ at the node $x_1=x_2=1$:'},
{t:'eq', tex:'-10-5+6+4=-5<0'},
{t:'p', text:'So no completion of that node meets the row. A node is <b>fathomed</b> when its bounding solution meets every constraint: that plan is the best in its subtree, so the node needs no branching. A fathomed plan that beats the incumbent replaces it.'},
{t:'h3', text:'Stopping'},
{t:'p', text:'The search stops when no bud node is left. The incumbent is then optimal, because every other plan was ruled out. A solver may stop earlier, when the <b>optimality gap</b> is small.'},
{t:'eq', tex:'\\text{gap}=\\frac{\\text{incumbent}-\\text{best bound}}{\\text{incumbent}}=\\frac{20-19}{20}=5\\%'},
{t:'p', text:'A plan accepted at a gap of $5\\%$ is good, but it is not proved optimal.'},
{t:'ex', hd:'Example 5.1 &middot; Channel assignment', rows:[
 ['Given','Radios $A$–$D$ go to channels $1$–$4$, one radio a channel. The interference costs, radio by channel, are $A$: $9,5,4,5$; $B$: $4,3,5,6$; $C$: $3,1,3,2$; $D$: $2,4,2,6$.'],
 ['Find','The assignment of least total cost.'],
 ['Method','Best-first branch and bound. Level $k$ fixes the radio on channel $k$. The bound gives each open channel its cheapest radio not yet fixed, even if radios repeat.'],
 ['Step 1','The root chooses the cheapest radio on every channel. $$\\text{root}\\ \\ D,C,D,C:\\ 2+1+2+2=7$$ Its four children fix channel $1$. $$\\begin{aligned}A\\ \\ A,C,D,C&:\\ 9+1+2+2=14\\\\B\\ \\ B,C,D,C&:\\ 4+1+2+2=9\\\\C\\ \\ C,B,D,A&:\\ 3+3+2+5=13\\\\D\\ \\ D,C,C,C&:\\ 2+1+3+2=8\\end{aligned}$$ Radios repeat at the root, so $7$ is only a lower bound. Node $C$ uses each radio once: the first incumbent, $13$. Node $A$ is pruned, $14\\ge13$.'],
 ['Step 2','Expand $D$, the smallest bound $8$. $$\\begin{aligned}DA\\ \\ D,A,C,C&:\\ 2+5+3+2=12\\\\DB\\ \\ D,B,C,C&:\\ 2+3+3+2=10\\\\DC\\ \\ D,C,A,A&:\\ 2+1+4+5=12\\end{aligned}$$'],
 ['Step 3','Expand $B$, bound $9$. $$\\begin{aligned}BA\\ \\ B,A,D,C&:\\ 4+5+2+2=13\\\\BC\\ \\ B,C,D,A&:\\ 4+1+2+5=12\\\\BD\\ \\ B,D,C,C&:\\ 4+4+3+2=13\\end{aligned}$$ $B,A,D,C$ costs $13$, not below $13$. $B,C,D,A$ costs $12$: the new incumbent. $BD$ ($13$), $DA$ and $DC$ ($12$) are not below $12$: pruned.'],
 ['Step 4','Expand $DB$, the only open node below $12$. $$\\begin{aligned}DBA\\ \\ D,B,A,C&:\\ 2+3+4+2=11\\\\DBC\\ \\ D,B,C,A&:\\ 2+3+3+5=13\\end{aligned}$$ $D,B,A,C$ is the new incumbent, $11$. $D,B,C,A$ costs $13\\ge11$. No open node is left, since $A$, $DA$ and $DC$ were pruned before. The search stops.'],
 ['Solution','The assignment $D,B,A,C$ with cost $11$. The search created $13$ nodes.'],
 ['Check','$D,B,A,C$ uses each radio once. Listing all $4!=24$ assignments gives the same minimum, $11$. The next best costs $12$.']
]},
{t:'fig', svg:()=>narrow(figAsg(),96), cap:'The best-first tree of Example 5.1. Each box shows the fixed radios and the bound. A crossed node is not below the final incumbent $11$. The star marks the optimal assignment.', short:'The channel-assignment tree.'},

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
{t:'ex', hd:'Example 5.2 &middot; A six-variable binary program', rows:[
 ['Given','$\\min z=3x_1+5x_2+6x_3+9x_4+10x_5+10x_6$ subject to $(1)\\ -2x_1+6x_2-3x_3+4x_4+x_5-2x_6\\ge2$, $(2)\\ -5x_1-3x_2+x_3+3x_4-2x_5+x_6\\ge-2$, $(3)\\ 5x_1-x_2+4x_3-2x_4+2x_5-x_6\\ge3$, $x_j\\in\\{0,1\\}$.'],
 ['Find','The cheapest plan.'],
 ['Method','The program is in Balas form: minimize, $\\ge$ rows, costs $3\\le5\\le6\\le9\\le10\\le10$. Run the additive algorithm.'],
 ['Step 1','The root proposes all zeros. $$\\begin{aligned}\\mathbf x=(0,0,0,0,0,0):&\\ \\ (1)\\ 0<2,\\ (2)\\ 0\\ge-2,\\ (3)\\ 0<3\\\\b&=0,\\ \\text{rows 1 and 3 broken}\\end{aligned}$$'],
 ['Step 2','Branch on $x_1$. $$\\begin{aligned}x_1=1:&\\ \\ (1,0,0,0,0,0),\\ b=3,\\ \\text{rows }-2,\\,-5,\\,5\\\\x_1=0:&\\ \\ (0,1,0,0,0,0),\\ b=5,\\ \\text{rows }6,\\,-3,\\,-1\\end{aligned}$$ The first child breaks rows $1$ and $2$, the second rows $2$ and $3$. Neither node is impossible. The $1$-child has the smaller bound, so it goes first.'],
 ['Step 3','Search under $x_1=1$. $$\\begin{aligned}(1,1)&:\\ \\text{row }2\\le-5-3+1+3+1=-3<-2\\\\(1,0)&:\\ b=3+6=9,\\ \\text{rows }1,2\\text{ fail}\\\\(1,0,1)&:\\ \\text{row }1\\le-2-3+4+1=0<2\\\\(1,0,0)&:\\ b=3+9=12,\\ \\ 2\\ge2,\\ -2\\ge-2,\\ 3\\ge3\\end{aligned}$$ Nodes $(1,1)$ and $(1,0,1)$ are impossible. Node $(1,0)$ proposes $(1,0,1,0,0,0)$ and is branched. Node $(1,0,0)$ proposes $(1,0,0,1,0,0)$, which meets every row: incumbent $12$.'],
 ['Step 4','Search under $x_1=0$. $$\\begin{aligned}(0,1)&:\\ (0,1,0,0,0,0),\\ b=5\\\\(0,0)&:\\ (0,0,1,0,0,0),\\ b=6\\\\(0,1,1)&:\\ b=5+6=11,\\ \\ 3\\ge2,\\ -2\\ge-2,\\ 3\\ge3\\\\(0,1,0)&:\\ b=5+9=14\\ge11\\end{aligned}$$ Nodes $(0,1)$ and $(0,0)$ break a row but are not impossible. Node $(0,1)$ goes first. Node $(0,1,1)$ proposes $(0,1,1,0,0,0)$ and meets every row: incumbent $11$. Node $(0,1,0)$ proposes $(0,1,0,1,0,0)$ and is pruned.'],
 ['Step 5','Finish the branch $(0,0)$. $$\\begin{aligned}(0,0,1)&:\\ b=6,\\ \\text{row }1=-3<2,\\ \\text{can reach }-3+4+1=2\\\\(0,0,0)&:\\ b=9,\\ \\text{row }3\\le2<3\\end{aligned}$$ Node $(0,0,1)$ proposes $(0,0,1,0,0,0)$ and is branched. Node $(0,0,0)$ is impossible. The children of $(0,0,1)$ have $b=6+9=15\\ge11$ and $b=6+10=16\\ge11$: pruned.'],
 ['Solution','$\\mathbf x^{*}=(0,1,1,0,0,0)$ and $z^{*}=5+6=11$, after $15$ nodes.'],
 ['Check','At $\\mathbf x^{*}=(0,1,1,0,0,0)$ the rows give $6-3=3\\ge2$, $-3+1=-2\\ge-2$ and $-1+4=3\\ge3$. Listing all $64$ plans gives the same minimum, $11$.']
]},
{t:'fig', svg:()=>narrow(figBal(),96), cap:'The Balas tree of Example 5.2. Each box shows the fixed values and the bound $b$. Crossed nodes end by a test. The star marks the optimum.', short:'The Balas tree of Example 5.2.'},

/* ---------------------------------------------------------------- 5.4 */
{t:'h2', num:'5.4', text:'Dakin’s method'},
{t:'p', text:'A <b>mixed-integer program</b> has some integer and some continuous variables. Dakin’s method solves the LP relaxation at every node. If an integer variable has a fractional value $v$, the node gets two children with one more bound each.'},
{t:'eq', tex:'x_j\\le\\lfloor v\\rfloor\\qquad\\text{or}\\qquad x_j\\ge\\lceil v\\rceil'},
{t:'p', text:'The strip $\\lfloor v\\rfloor<x_j<\\lceil v\\rceil$ holds no integer point, so no plan is lost. Each child is again a linear program, and its relaxation no longer contains the old fractional optimum.'},
{t:'ol', items:['Solve the relaxation with the bounds of the node.',
  'Prune if it is infeasible, or if $z$ is not better than the incumbent.',
  'If every integer variable is integral, record a new incumbent.',
  'Otherwise branch on the first fractional variable.']},
{t:'p', text:'Number the nodes in the order they are created. Breadth-first solves them in that order. Depth-first takes the newest node, the $\\le$ child first. A node is solved when it is taken from the list, against the incumbent of that moment.'},
{t:'ex', hd:'Example 5.3 &middot; A link plan', rows:[
 ['Given','$\\max z=8x_1+5x_2$ subject to $x_1+x_2\\le6$, $9x_1+5x_2\\le45$, $x\\ge0$ and integer.'],
 ['Find','The integer optimum by Dakin’s method, breadth-first.'],
 ['Method','Solve each node LP graphically at a corner of its region, then branch, bound or prune.'],
 ['Step 1','Node $1$ is the relaxation. Its optimum is the crossing of the two rows. $$\\begin{aligned}(9x_1+5x_2)-5(x_1+x_2)&=45-30\\\\4x_1=15\\ \\Rightarrow\\ x_1&=3.75\\\\x_2&=6-3.75=2.25\\\\z&=8(3.75)+5(2.25)=41.25\\end{aligned}$$ $x_1$ is the first fractional variable, so branch on $x_1\\le3$ or $x_1\\ge4$. No integer plan earns more than $41.25$.'],
 ['Step 2','Nodes $2$ and $3$. $$\\begin{aligned}x_1\\le3:&\\ \\ x_2=6-3=3,\\ z=24+15=39\\\\x_1\\ge4:&\\ \\ x_2=(45-36)/5=1.8,\\ z=32+9=41\\end{aligned}$$ Node $2$ gives $(3,3)$, integral: the first incumbent, $39$. Node $3$ gives $(4,1.8)$: branch on $x_2$.'],
 ['Step 3','Nodes $4$ and $5$. Node $4$ adds $x_2\\le1$. $$x_1=(45-5)/9\\approx4.444,\\quad z=320/9+5\\approx40.556$$ So node $4$ branches on $x_1$. Node $5$ adds $x_2\\ge2$ to $x_1\\ge4$, and $9(4)+5(2)=46>45$. Its region is empty.'],
 ['Step 4','Nodes $6$ and $7$. $$\\begin{aligned}x_1\\le4:&\\ \\ (4,1),\\ z=37\\le39\\\\x_1\\ge5:&\\ \\ x_1=45/9=5,\\ x_2=0,\\ z=40\\end{aligned}$$ Node $6$ is integral but pruned by bound. Node $7$ is integral and beats $39$: the new incumbent.'],
 ['Solution','The integer optimum is $(5,0)$ with $z^{*}=40$, after $7$ nodes.'],
 ['Check','At $(5,0)$: $5\\le6$ and $45\\le45$. Depth-first solves the same $7$ nodes in the order $1,2,3,4,6,7,5$. Best-first keeps the order $1$ to $7$. Of the $25$ integer plans none earns more than $40$.']
]},
{t:'fig', svg:()=>narrow(figDak(),88), cap:'The tree of Example 5.3, numbered as the nodes are created. Each edge carries the bound it adds.', short:'The Dakin tree of Example 5.3.'},
{t:'box', kind:'err', hd:'Common error', html:'Common error: branch on a variable that is already integral. Branch only on a variable whose value is fractional.'},

/* ---------------------------------------------------------------- 5.5 */
{t:'h2', num:'5.5', text:'MIP modeling'},
{t:'p', text:'Binary variables let a linear model express choices, switches and logic. Each device below adds binaries and rows. The solver then runs branch and bound on them.'},
{t:'h3', text:'Either-or constraints'},
{t:'p', text:'A radio runs in mode $1$, $x_1+x_2\\le4$, or in mode $2$, $x_1+1.5x_2\\le6$. A binary $y$ switches one row off by adding a large number $M$ to its right-hand side.'},
{t:'eq', tex:'\\begin{aligned}x_1+x_2&\\le 4+My\\\\x_1+1.5x_2&\\le 6+M(1-y)\\end{aligned}'},
{t:'p', text:'With $y=0$ row $1$ is in force and row $2$ holds for every plan. With $y=1$ it is the other way round. Here region $1$ lies inside region $2$, so the union of the two is region $2$. With other rows the union need not be convex.'},
{t:'p', text:'A solver needs $M$ as a number. Every plan here has $x_1\\le6$ and $x_2\\le4$. The largest left side over that box minus the right-hand side gives the same value for both rows.'},
{t:'eq', tex:'\\begin{aligned}6+4-4&=6\\\\6+1.5(4)-6&=6\\end{aligned}'},
{t:'p', text:'An $M$ that is too small cuts off plans. With $M=1$ and $y=1$, row $1$ becomes $x_1+x_2\\le5$ and removes the plan $(6,0)$. A far larger $M$ weakens the relaxation. This $M$ is a number, unlike the symbolic penalty of the Big-M method.'},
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
 ['Method','A flow $x_i\\ge0$ and a binary $y_i$ for each link. The cost is the set-up cost times $y_i$ plus the unit cost times $x_i$. Add the demand row, and $x_i\\le10y_i$ with $M=10$, the capacity.'],
 ['Step 1','The model. $$\\begin{aligned}\\min\\ z&=20y_1+32y_2+3x_1+2x_2\\\\x_1+x_2&\\ge 9\\\\x_1\\le10y_1,\\ \\ x_2&\\le10y_2\\\\x_i\\ge0,\\ \\ y_i&\\in\\{0,1\\}\\end{aligned}$$'],
 ['Step 2','With $\\mathbf y$ fixed the rest is a small LP. Send all $9$ units on the cheaper open link. $$\\begin{aligned}(1,0):&\\ \\ 20+3(9)=47\\\\(0,1):&\\ \\ 32+2(9)=50\\\\(1,1):&\\ \\ 52+2(9)=70\\end{aligned}$$ The choice $(0,0)$ carries nothing.'],
 ['Solution','Open link $1$ only: $x_1=9$, $x_2=0$, $\\mathbf y=(1,0)$, $z^{*}=47$. The cheaper unit cost of link $2$ does not pay back its set-up cost.'],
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
