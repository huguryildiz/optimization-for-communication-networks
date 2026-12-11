/* ==========================================================================
   Practice questions — Module 7.

   Twelve open-ended questions on network flow programming. Each is a
   statement and four lettered parts whose point weights sum to 25, and each
   worked solution follows Given, Find, Method, Solution, Check and ends in
   a figure: the optimal plan on a bipartite network, the optimal flow on
   the arcs, the shortest route or the minimum cut.

   Six question types: transportation, assignment, transshipment and
   minimum-cost flow, the incidence matrix with unimodularity, the problems
   of Module 6 written as linear programs, and side constraints. Every
   number a question or a solution states is recomputed independently, by
   SciPy (HiGHS), NetworkX and full enumeration, in verify/drills_m7.py.
   ========================================================================== */
(function(){
const P = PLOT, NET = window.NET7, INF = null;

/* ---- the machine-readable side of a question: verify/drills_m7.py ------- */
const nodesOf = G => Object.keys(G.nodes);
const MCF = (G, ans, text, label) => ({label:label || 'min-cost flow', model:{kind:'mcf', nodes:nodesOf(G), arcs:G.arcs, b:G.b}, ans, text:text || {}});
const TP = (T, ans, text, label) => ({label:label || 'transportation', model:{kind:'tp', src:T.src, dst:T.dst, s:T.s, d:T.d, c:T.c, srel:'<='}, ans, text:text || {}});
const ASG = (A, ans, text, label) => ({label:label || 'assignment', model:{kind:'asg', src:A.src, dst:A.dst, c:A.c}, ans, text:text || {}});
const SP = (G, ans, text) => ({label:'shortest route', model:{kind:'sp', nodes:nodesOf(G), arcs:G.arcs.map(a => [a[0], a[1], a[2]]), s:'s', t:'t', directed:true}, ans, text:text || {}});
const FLOW = (G, ans, text, rule) => ({label:'maximum flow', model:{kind:'flow', nodes:nodesOf(G), arcs:G.arcs.map(a => [a[0], a[1], a[2]]), s:'s', t:'t', rule}, ans, text:text || {}});
/* one arc of a flow network: [tail, head, lower, upper (null = inf), cost] */
const A5 = s => s.split(' ').map(t => { const [k, u, c] = t.split(':'); return [k[0], k[1], 0, u === '-' ? INF : +u, +c]; });
/* one arc of a graph: 'sa4' -> ['s','a',4] */
const E3 = s => s.split(' ').map(t => [t[0], t[1], +t.slice(2)]);

/* ---- the data of the questions ------------------------------------------ */
const T1 = {src:['A','B'], dst:['1','2','3'], s:[6,8], d:[5,4,5], c:[[4,7,3],[6,5,4]]};
const T2 = {src:['A','B'], dst:['1','2','3'], s:[9,7], d:[4,5,4], c:[[6,3,4],[7,2,8]]};
const T2D = {src:['A','B'], dst:['1','2','3','4'], s:[9,7], d:[4,5,4,3], c:[[6,3,4,0],[7,2,8,0]]};
const T3 = {src:['A','B'], dst:['1','2','3'], s:[5,6], d:[4,3,4], c:[[4,3,INF],[5,6,4]]};
const A4 = {src:['A','B','C'], dst:['1','2','3'], c:[[7,5,8],[INF,6,4],[6,9,5]]};
const T5 = {src:['A','B','C'], dst:['1','2'], s:[1,1,1], d:[1,1], c:[[6,8],[5,4],[7,6]]};
const T5B = Object.assign({}, T5, {c:[[6,8],[5,6],[7,6]]});
/* four nodes: a gateway, a relay and two cells */
const N4 = {A:[80,220], B:[320,80], C:[320,360], D:[560,220]};
const L4 = {AB:[0.5,-18], AC:[0.5,18], BC:[0.5,18], BD:[0.5,-18], CD:[0.5,18]};
const G6 = {w:640, h:440, nodes:N4, lab:L4, arcs:A5('AB:-:1 AC:3:4 BC:4:2 BD:-:3 CD:-:2'), b:{A:8, B:0, C:-5, D:-3},
  tag:{A:[0,-42], B:[0,-42], C:[0,58], D:[0,-42]}};
const G6B = Object.assign({}, G6, {arcs:A5('AB:-:1 AC:3:4 BC:5:2 BD:-:3 CD:-:2')});
/* two gateways, a hub and two cells */
const N5 = {A:[80,100], B:[80,350], C:[310,225], D:[530,100], E:[530,350]};
const L5 = {AC:[0.45,-18], AD:[0.5,-18], BC:[0.45,18], BE:[0.5,18], CD:[0.55,-18], CE:[0.55,18]};
const G7 = {w:640, h:440, nodes:N5, lab:L5, arcs:A5('AC:-:1 AD:-:6 BC:-:2 BE:2:3 CD:5:2 CE:-:4'), b:{A:5, B:4, C:0, D:-6, E:-3},
  tag:{A:[0,-42], B:[0,58], C:[0,-46], D:[0,-42], E:[0,58]}};
const G7B = Object.assign({}, G7, {arcs:A5('AC:-:1 AD:-:6 BC:-:2 BE:2:3 CD:6:2 CE:-:4')});
const G8 = {w:640, h:440, nodes:N4, lab:L4, arcs:A5('AB:2:1 AC:-:3 BC:-:1 BD:-:4 CD:-:2'), b:{A:3, B:0, C:0, D:-3},
  tag:{A:[0,-42], B:[0,-42], C:[0,58], D:[0,-42]}};
/* s-t graphs for 7.4 */
const NS = {s:[70,220], a:[260,90], b:[260,350], c:[450,280], t:[600,130]};
const G9 = {w:660, h:440, nodes:NS, arcs:E3('sa4 sb1 ba2 ac3 bc6 at7 ct2'),
  lab:{sa:[0.5,-16], sb:[0.5,16], ba:[0.5,16], ac:[0.4,16], bc:[0.5,16], at:[0.5,-16], ct:[0.5,16]}, tag:{b:[-62,8]}};
const NF = {s:[70,220], a:[250,90], b:[250,350], c:[450,90], t:[610,220]};
const LF = {sa:[0.5,-16], sb:[0.5,16], ab:[0.5,16], ac:[0.72,-16], bc:[0.3,16], bt:[0.7,16], ct:[0.25,-16]};
const G10 = {w:680, h:440, nodes:NF, lab:LF, arcs:E3('sa6 sb5 ab2 ac3 bc4 bt4 ct7')};
const G11 = {w:680, h:440, nodes:NF, lab:LF, arcs:E3('sa5 sb7 ab3 ac6 bc2 bt5 ct6')};
const F10 = [5,5,2,3,3,4,6], F11 = [5,6,0,5,1,5,6];
/* the side-constraint example: two links from s to t */
const S12 = {nodes:{s:[90,165], t:[550,165]}, cost:[2,5], power:[3,1]};

/* ---- tables -------------------------------------------------------------- */
/* a transportation table: cost | amount in each cell, supplies and demands */
function tpTab(T, x){
  return `<div class="tab-scroll"><table class="tableau sm"><thead><tr><th></th>${T.dst.map(j => `<th>$${j}$</th>`).join('')}<th>$s_i$</th></tr></thead><tbody>${
    T.src.map((a, i) => `<tr><th>$${a}$</th>${T.c[i].map((c, j) => `<td>${c == null ? '–' : x ? `$${c}\\;|\\;${x[i][j] ? `\\mathbf{${x[i][j]}}` : '0'}$` : `$${c}$`}</td>`).join('')}<td class="tab-rhs">$${T.s[i]}$</td></tr>`).join('')
  }<tr><th>$d_j$</th>${T.d.map(v => `<td>$${v}$</td>`).join('')}<td></td></tr></tbody></table></div>`;
}
/* rows of a small table, first column as a row head */
const tab = (head, rows) => `<div class="tab-scroll"><table class="tableau sm"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${
  rows.map(r => `<tr><th>${r[0]}</th>${r.slice(1).map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const flowTab = (G, f) => tab(['Arc', '$[\\ell,u,c]$', '$f$'], G.arcs.map(a => [`$(${a[0]},${a[1]})$`, `$${NET.luc(a)}$`, `$${f[a[0] + a[1]]}$`]));

/* ---- figures --------------------------------------------------------------- */
/* a flow network with its optimal flow: used arcs thick, saturated thicker */
function figF(G, f, aria){
  const C = P.COL;
  return NET.fig(G, {lab:a => { const v = f[a[0] + a[1]]; return a[3] == null ? String(v) : `${v}/${a[3]}`; },
    st:a => { const v = f[a[0] + a[1]], sat = a[3] != null && v === a[3];
      return {color:v > 0 ? C.flow : C.muted, lcolor:v > 0 ? C.flow : C.ink, width:sat ? 5 : v > 0 ? 3.4 : 1.8, dash:v > 0 ? null : '7 6'}; },
    tags:nodesOf(G).map(x => ({node:x, label:`b_${x}=${NET.neg(G.b[x])}`, dx:G.tag[x][0], dy:G.tag[x][1], color:C.ink})),
    aria:aria || 'The optimal flow on each arc'});
}
/* an s-t graph with the flow f/u on each arc and an optional cut */
function figFU(G, f, cut){
  const C = P.COL;
  return NET.fig(G, {lab:(a, i) => `${f[i]}/${a[2]}`,
    st:(a, i) => ({color:f[i] > 0 ? C.flow : C.muted, lcolor:f[i] > 0 ? C.flow : C.ink, width:f[i] === a[2] ? 5 : f[i] > 0 ? 3 : 1.8, dash:f[i] ? null : '7 6'}),
    cut, aria:'A maximum flow, each arc reading f/u, and the minimum cut'});
}
/* the shortest route as one unit of flow, with the final labels */
function figSP(G, R, d){
  const C = P.COL, on = a => R.some((x, i) => i && R[i-1] === a[0] && x === a[1]);
  return NET.fig(G, {lab:a => String(a[2]),
    st:a => on(a) ? {color:C.flow, lcolor:C.flow, width:4.4} : {color:C.muted, dash:'7 6'},
    tags:nodesOf(G).map(x => { const t = (G.tag || {})[x] || [0, G.nodes[x][1] < G.h / 2 ? -42 : 58];
      return {node:x, label:`\\boxed{${d[x]}}`, dx:t[0], dy:t[1], color:C.ink}; }),
    aria:'The shortest route carries one unit. Each node shows its distance from s'});
}
/* the two links of the side-constraint question */
function figS(x){
  const C = P.COL, G = S12;
  const L = (k, bend, off) => ({u:'s', v:'t', dir:true, bend, at:0.5, off,
    label:`\\text{link ${k+1}: cost ${G.cost[k]}, power ${G.power[k]}},\\ x_${k+1}=${x[k]}`, color:C.flow, lcolor:C.flow, width:3.4});
  return P.graph({w:640, h:330, nodes:G.nodes, edges:[L(0, -95, -16), L(1, 95, 24)],
    tags:[{node:'s', label:'b_s=2', dx:0, dy:58}, {node:'t', label:'b_t={-2}', dx:0, dy:58}],
    aria:'Two units split over two links: one and a half and one half'});
}
const cutLine = (pts, cap, at) => ({pts, label:`u(X,\\bar X)=${cap}`, at, anchor:'start'});

/* ---- the question types --------------------------------------------- */
CONTENT.DRILLTYPES.M7 = [
  { k:'tp', name:'Transportation problems',
    asks:'Supplies, demands and unit costs are given. Write the linear program, build a starting plan, and improve it with cycle costs until it is optimal.',
    method:['A balanced problem has total supply equal to total demand. Otherwise add a dummy site with zero costs that takes the spare supply.',
            'Least-cost start: fill the cheapest open cell with as much as its row and column allow. Then cross out the row or column that is used up.',
            'For each empty cell, move one unit around the cycle through used cells. A negative cycle cost means the plan can be improved.'],
    go:'m7-transport' },
  { k:'asg', name:'Assignment problems',
    asks:'A cost table of agents and tasks is given. Write the assignment program, find the optimum, and say why its LP relaxation is integral.',
    method:['One variable $x_{ij}\\in\\{0,1\\}$ for each allowed pair. Each agent row and each task column sums to one.',
            'The constraint matrix is a transportation matrix, so it is totally unimodular. The LP relaxation $0\\le x_{ij}\\le 1$ has 0/1 corners.',
            'For a small table, list every allowed assignment and its cost.'],
    go:'m7-assign' },
  { k:'tsh', name:'Transshipment and minimum-cost flow',
    asks:'A network with supplies, demands, arc bounds and unit costs is given. Write the flow program and find its optimal flow.',
    method:['One flow variable on each arc. At every node, outflow minus inflow equals the supply $b_i$.',
            'Send each unit along its cheapest route. When an arc of that route is full, the next unit takes the next cheapest route.',
            'Check every balance and every bound, and add up the cost.'],
    go:'m7-transship' },
  { k:'inc', name:'Incidence matrix and unimodularity',
    asks:'A small network is given. Write its node–arc incidence matrix and its balance equations, and use total unimodularity to argue integrality.',
    method:['Column $(i,j)$ has $+1$ in row $i$, $-1$ in row $j$ and zeros elsewhere.',
            'A matrix is totally unimodular when every square submatrix has determinant $0$, $1$ or $-1$.',
            'With integral supplies and bounds, every corner of the flow polytope is then integral.'],
    go:'m7-incidence' },
  { k:'clp', name:'Module 6 problems as linear programs',
    asks:'A shortest-route, maximum-flow or minimum-cut problem is given. Write it as a linear program and solve it.',
    method:['Shortest route: send one unit from $s$ to $t$ at least cost.',
            'Maximum flow: maximize the value $v$ that leaves $s$ and enters $t$, with $0\\le f_{ij}\\le u_{ij}$.',
            'Minimum cut: $y_i=1$ for a node on the source side, and $x_{ij}\\ge y_i-y_j$ marks an arc that crosses the cut.'],
    go:'m7-sp-lp' },
  { k:'tu', name:'Side constraints and integrality',
    asks:'A flow program gets one extra constraint. Solve the LP and the integer program and explain why they differ.',
    method:['Solve the program without the side constraint and note that the optimum is integral.',
            'Add the side constraint, find the corners of the new feasible set, and evaluate the cost at each.',
            'Find a square submatrix with determinant outside $\\{0,1,-1\\}$.'],
    go:'m7-side' }
];

/* ======================================================================
   The questions.
   ====================================================================== */
CONTENT.DRILL = CONTENT.DRILL.concat([

/* ---- A. Transportation --------------------------------------------------- */

{ id:'D7-01', module:'M7', type:'tp', src:'CH6 s.63–68',
  checks:[TP(T1, {z:59, x:[[5,0,1],[0,4,4]]})],
  stem:'Two warehouses $A$ and $B$ hold $6$ and $8$ spare routers. Three sites $1$, $2$, $3$ need $5$, $4$ and $5$. The cost of moving one router, in units of 10 currency units, is $c_{A1}=4$, $c_{A2}=7$, $c_{A3}=3$, $c_{B1}=6$, $c_{B2}=5$, $c_{B3}=4$.',
  parts:['(6 points) Write the transportation problem as a linear program.',
         '(7 points) Build a starting plan by the least-cost rule and give its cost.',
         '(7 points) Compute the cycle cost of every empty cell. Improve the plan until it is optimal.',
         '(5 points) Explain why the optimum is integral without rounding.'],
  sol:'<b>Given.</b> Supplies $s_A=6$, $s_B=8$, demands $d_1=5$, $d_2=4$, $d_3=5$, and the six unit costs. Total supply and total demand are both $14$, so the problem is balanced.<br>'
     +'<b>Find.</b> The LP, a least-cost starting plan, the optimal plan with its cost, and the reason it is integral.<br>'
     +'<b>Method.</b> A transportation problem is a minimum-cost flow on a bipartite network. A start by the least-cost rule is improved by cycle costs, as in Module 7.3.<br>'
     +'<b>Solution — (a).</b> Let $x_{ij}\\ge 0$ be the routers sent from $i$ to $j$.'
     +'$$\\min\\ z=4x_{A1}+7x_{A2}+3x_{A3}+6x_{B1}+5x_{B2}+4x_{B3}$$'
     +'The supply rows are $x_{A1}+x_{A2}+x_{A3}=6$ and $x_{B1}+x_{B2}+x_{B3}=8$. The demand rows are $x_{A1}+x_{B1}=5$, $x_{A2}+x_{B2}=4$ and $x_{A3}+x_{B3}=5$.<br>'
     +'<b>Solution — (b).</b> The cheapest cell is $A3$ with cost $3$. Send $\\min(6,5)=5$, which uses up site $3$. $A$ has $1$ left. The next cheapest open cell is $A1$ with cost $4$. Send $1$, which uses up $A$. Site $1$ still needs $4$. Row $B$ fills the rest: $x_{B1}=4$, $x_{B2}=4$.'
     +tpTab(T1, [[1,0,5],[4,4,0]])
     +'$$z=4(1)+3(5)+6(4)+5(4)=63$$'
     +'<b>Solution — (c).</b> Each empty cell closes one cycle with three used cells. Moving one unit onto the empty cell changes the cost by:'
     +'$$\\begin{aligned}A2&:\\ c_{A2}-c_{B2}+c_{B1}-c_{A1}=7-5+6-4=4\\\\B3&:\\ c_{B3}-c_{A3}+c_{A1}-c_{B1}=4-3+4-6=-1\\end{aligned}$$'
     +'$B3$ has a negative cycle cost. On its cycle the cells that lose a unit are $A3$ with $5$ and $B1$ with $4$, so move $\\theta=\\min(5,4)=4$. The new plan is $x_{A1}=5$, $x_{A3}=1$, $x_{B2}=4$, $x_{B3}=4$, with cost $63-4(1)=59$.'
     +tpTab(T1, [[5,0,1],[0,4,4]])
     +'The new cycle costs are positive, so the plan is optimal and unique:'
     +'$$\\begin{aligned}A2&:\\ 7-5+4-3=3\\\\B1&:\\ 6-4+3-4=1\\end{aligned}$$'
     +'<b>Solution — (d).</b> The constraint matrix is a transportation matrix, which is totally unimodular. The supplies and demands are integers. So every corner of the feasible set is integral, and the simplex method ends at an integral corner.<br>'
     +'<b>Check.</b> Rows: $5+0+1=6$ and $0+4+4=8$. Columns: $5$, $4$ and $1+4=5$. Cost: $4(5)+3(1)+5(4)+4(4)=20+3+20+16=59$.',
  err:'Taking the cycle through any three cells. The cycle must turn only at used cells, alternating $+$ and $-$ along a row and then a column.',
  figSol:()=>NET.bip(T1, {x:[[5,0,1],[0,4,4]], aria:'The optimal plan: A sends 5 to site 1 and 1 to site 3. B sends 4 to sites 2 and 3'}) },

{ id:'D7-02', module:'M7', type:'tp', src:'CH6 s.63–69',
  checks:[TP(T2, {z:50, x:[[4,0,4],[0,5,0]]})],
  stem:'Two depots $A$ and $B$ hold $9$ and $7$ antenna units. Three towers $1$, $2$, $3$ need $4$, $5$ and $4$. The unit costs are $c_{A1}=6$, $c_{A2}=3$, $c_{A3}=4$, $c_{B1}=7$, $c_{B2}=2$, $c_{B3}=8$.',
  parts:['(6 points) The problem is not balanced. Add a dummy tower and write the linear program.',
         '(7 points) Build a least-cost starting plan. Use the dummy cells first, and break a tie in favour of row $A$.',
         '(7 points) Compute the cycle costs and find the optimal plan and its cost.',
         '(5 points) How many units stay at each depot?'],
  sol:'<b>Given.</b> $s_A=9$, $s_B=7$, demands $4$, $5$, $4$, and the six unit costs. Supply is $16$ and demand is $13$.<br>'
     +'<b>Find.</b> A balanced model, a starting plan, the optimal plan with its cost, and the spare stock at each depot.<br>'
     +'<b>Method.</b> A dummy tower $4$ with demand $16-13=3$ and zero costs takes the spare supply. The balanced problem is then solved with cycle costs.<br>'
     +'<b>Solution — (a).</b> With $x_{A4}$ and $x_{B4}$ for the dummy tower:'
     +'$$\\min\\ z=6x_{A1}+3x_{A2}+4x_{A3}+7x_{B1}+2x_{B2}+8x_{B3}$$'
     +'Supply rows: $x_{A1}+x_{A2}+x_{A3}+x_{A4}=9$ and $x_{B1}+x_{B2}+x_{B3}+x_{B4}=7$. Demand rows: $x_{A1}+x_{B1}=4$, $x_{A2}+x_{B2}=5$, $x_{A3}+x_{B3}=4$, $x_{A4}+x_{B4}=3$. The dummy variables have cost $0$.<br>'
     +'<b>Solution — (b).</b> The dummy cells tie at $0$, so $x_{A4}=3$. $A$ has $6$ left. Next is $B2$ with cost $2$: $x_{B2}=5$, and $B$ has $2$ left. Column $2$ is used up. Next is $A3$ with cost $4$: $x_{A3}=4$, and $A$ has $2$ left. Then $A1$: $x_{A1}=2$. Finally $x_{B1}=2$.'
     +tpTab(T2D, [[2,0,4,3],[2,5,0,0]])
     +'$$z=6(2)+4(4)+0(3)+7(2)+2(5)=52$$'
     +'<b>Solution — (c).</b> The cycle costs of the empty cells are:'
     +'$$\\begin{aligned}A2&:\\ 3-2+7-6=2\\\\B3&:\\ 8-4+6-7=3\\\\B4&:\\ 0-0+6-7=-1\\end{aligned}$$'
     +'$B4$ is negative. The cells that lose a unit are $A4$ with $3$ and $B1$ with $2$, so $\\theta=2$. The new plan is $x_{A1}=4$, $x_{A3}=4$, $x_{A4}=1$, $x_{B2}=5$, $x_{B4}=2$, with cost $52-2(1)=50$.'
     +tpTab(T2D, [[4,0,4,1],[0,5,0,2]])
     +'The new cycle costs are all positive, so the plan is optimal:'
     +'$$\\begin{aligned}A2&:\\ 3-2+0-0=1\\\\B1&:\\ 7-6+0-0=1\\\\B3&:\\ 8-4+0-0=4\\end{aligned}$$'
     +'<b>Solution — (d).</b> The dummy amounts are the stock left behind: $1$ unit stays at $A$ and $2$ units stay at $B$.<br>'
     +'<b>Check.</b> $A$ ships $4+4=8\\le 9$ and $B$ ships $5\\le 7$. The towers get $4$, $5$ and $4$. Cost: $6(4)+4(4)+2(5)=24+16+10=50$.',
  err:'Giving the dummy column a large cost. Units that stay at a depot cost nothing to move, so the dummy cost is $0$.',
  figSol:()=>NET.bip(T2, {x:[[4,0,4],[0,5,0]], aria:'The optimal plan: A sends 4 to towers 1 and 3. B sends 5 to tower 2'}) },

{ id:'D7-03', module:'M7', type:'tp', src:'CH6 s.63–68',
  checks:[TP(T3, {z:43, x:[[2,3,0],[2,0,4]]}),
          TP(Object.assign({}, T3, {s:[8,3]}), {status:'infeasible'}, {}, '(d) supplies 8 and 3')],
  stem:'Two hubs $A$ and $B$ have $5$ and $6$ free channels. Three districts $1$, $2$, $3$ need $4$, $3$ and $4$. Hub $A$ cannot reach district $3$. The other unit costs are $c_{A1}=4$, $c_{A2}=3$, $c_{B1}=5$, $c_{B2}=6$, $c_{B3}=4$.',
  parts:['(6 points) Write the linear program. How do you treat the missing link?',
         '(8 points) Build a least-cost starting plan, breaking ties in favour of row $A$.',
         '(6 points) Show that this plan is optimal and give its cost.',
         '(5 points) The supplies change to $s_A=8$ and $s_B=3$. Show that no plan exists.'],
  sol:'<b>Given.</b> $s_A=5$, $s_B=6$, demands $4$, $3$, $4$, five allowed pairs and their costs. Supply and demand are both $11$.<br>'
     +'<b>Find.</b> The LP, a starting plan, the proof of optimality, and the reason the changed problem has no plan.<br>'
     +'<b>Method.</b> A forbidden pair has no variable. Cycle costs are computed for the allowed empty cells only.<br>'
     +'<b>Solution — (a).</b> There is no variable $x_{A3}$, so the program has five variables.'
     +'$$\\min\\ z=4x_{A1}+3x_{A2}+5x_{B1}+6x_{B2}+4x_{B3}$$'
     +'Rows: $x_{A1}+x_{A2}=5$, $x_{B1}+x_{B2}+x_{B3}=6$, $x_{A1}+x_{B1}=4$, $x_{A2}+x_{B2}=3$, $x_{B3}=4$.<br>'
     +'<b>Solution — (b).</b> The cheapest cell is $A2$: $x_{A2}=3$, and $A$ has $2$ left. $A1$ and $B3$ tie at $4$, so row $A$ goes first: $x_{A1}=2$. Then $x_{B3}=4$ and $x_{B1}=2$.'
     +tpTab(T3, [[2,3,0],[2,0,4]])
     +'$$z=4(2)+3(3)+5(2)+4(4)=43$$'
     +'<b>Solution — (c).</b> The only allowed empty cell is $B2$. Its cycle runs $B2,A2,A1,B1$:'
     +'$$c_{B2}-c_{A2}+c_{A1}-c_{B1}=6-3+4-5=2$$'
     +'The cycle cost is positive, so no move lowers the cost. The plan $x_{A1}=2$, $x_{A2}=3$, $x_{B1}=2$, $x_{B3}=4$ is optimal with $z^{*}=43$.<br>'
     +'<b>Solution — (d).</b> District $3$ can be served only from $B$, so $x_{B3}=4$. But then $x_{B3}\\le s_B=3$ fails. No plan meets both rows.<br>'
     +'<b>Check.</b> Rows: $2+3=5$ and $2+4=6$. Columns: $2+2=4$, $3$, $4$. In (d), total supply is still $11$: balance alone does not make a problem feasible.',
  err:'Giving the missing link a cost of $0$. A forbidden pair has no variable at all. A zero cost would make it the most attractive cell.',
  figSol:()=>NET.bip(T3, {x:[[2,3,0],[2,0,4]], aria:'The optimal plan. Hub A has no link to district 3'}) },

/* ---- B. Assignment ------------------------------------------------------ */

{ id:'D7-04', module:'M7', type:'asg', src:'CH6 s.72–74',
  checks:[ASG(A4, {z:15, perm:[1,2,0]})],
  stem:'Three transmitters $A$, $B$, $C$ must each get one of three channels $1$, $2$, $3$. The interference cost of each pair is $c_{A1}=7$, $c_{A2}=5$, $c_{A3}=8$, $c_{B2}=6$, $c_{B3}=4$, $c_{C1}=6$, $c_{C2}=9$, $c_{C3}=5$. Transmitter $B$ cannot use channel $1$.',
  parts:['(6 points) Write the assignment program.',
         '(8 points) List every allowed assignment with its cost, and give the optimum.',
         '(6 points) Explain why the LP relaxation $0\\le x_{ij}\\le 1$ gives the same answer.',
         '(5 points) Only $c_{C1}$ changes. For which values does the optimum stay optimal?'],
  sol:'<b>Given.</b> Eight allowed pairs and their costs. $B1$ is not allowed.<br>'
     +'<b>Find.</b> The program, the list of assignments, the reason the relaxation is integral, and the range of $c_{C1}$.<br>'
     +'<b>Method.</b> An assignment problem is a transportation problem with every supply and demand equal to $1$. A $3\\times 3$ table has at most $3!=6$ assignments, so they can be listed.<br>'
     +'<b>Solution — (a).</b> Let $x_{ij}=1$ when transmitter $i$ gets channel $j$.'
     +'$$\\min\\ z=7x_{A1}+5x_{A2}+8x_{A3}+6x_{B2}+4x_{B3}+6x_{C1}+9x_{C2}+5x_{C3}$$'
     +'Transmitter rows: $x_{A1}+x_{A2}+x_{A3}=1$, $x_{B2}+x_{B3}=1$, $x_{C1}+x_{C2}+x_{C3}=1$. Channel rows: $x_{A1}+x_{C1}=1$, $x_{A2}+x_{B2}+x_{C2}=1$, $x_{A3}+x_{B3}+x_{C3}=1$. Every $x_{ij}\\in\\{0,1\\}$.<br>'
     +'<b>Solution — (b).</b> $B$ takes channel $2$ or $3$. That leaves four assignments.'
     +tab(['$A$', '$B$', '$C$', 'Cost'], [['$2$', '$3$', '$1$', '$5+4+6=15$'], ['$1$', '$2$', '$3$', '$7+6+5=18$'], ['$1$', '$3$', '$2$', '$7+4+9=20$'], ['$3$', '$2$', '$1$', '$8+6+6=20$']])
     +'The optimum is $x_{A2}=1$, $x_{B3}=1$, $x_{C1}=1$ with $z^{*}=15$.<br>'
     +'<b>Solution — (c).</b> The rows form a transportation matrix, which is totally unimodular. The right-hand sides are all $1$. So every corner of the relaxation is integral, and the bounds make it 0/1.<br>'
     +'<b>Solution — (d).</b> The optimum uses $C1$, with cost $9+c_{C1}$. The best assignment without $C1$ costs $18$. The optimum stays when'
     +'$$\\begin{aligned}9+c_{C1}&<18\\\\c_{C1}&<9\\end{aligned}$$'
     +'At $c_{C1}=9$ the two assignments tie at $18$.<br>'
     +'<b>Check.</b> Each transmitter has one channel and each channel one transmitter: $A\\to 2$, $B\\to 3$, $C\\to 1$. The cost is $5+4+6=15$.',
  err:'Picking the cheapest entry in each row. $B3$ and $C3$ are both cheap, but only one transmitter can use channel $3$.',
  figSol:()=>NET.bip(Object.assign({}, A4, {s:null, d:null}), {x:[[0,1,0],[0,0,1],[1,0,0]], xfmt:() => null, aria:'The optimal assignment: A to 2, B to 3, C to 1'}) },

{ id:'D7-05', module:'M7', type:'asg', src:'CH6 s.72–74',
  checks:[TP(T5, {z:10, x:[[1,0],[0,1],[0,0]]}, {}, 'three transmitters, two channels'),
          TP(T5B, {z:11, x:[[0,0],[1,0],[0,1]]}, {}, '(d) c_B2 = 6')],
  stem:'Two channels $1$ and $2$ must each be given to one of three transmitters $A$, $B$, $C$. A transmitter gets at most one channel. The costs are $c_{A1}=6$, $c_{A2}=8$, $c_{B1}=5$, $c_{B2}=4$, $c_{C1}=7$, $c_{C2}=6$.',
  parts:['(7 points) Write the program. Which constraints are equalities?',
         '(6 points) List every allowed assignment with its cost.',
         '(6 points) Give the optimum. Write the program as a square assignment with a dummy channel.',
         '(6 points) The cost $c_{B2}$ rises to $6$. Find the new optimum.'],
  sol:'<b>Given.</b> Three transmitters, two channels, six costs.<br>'
     +'<b>Find.</b> The program, the list of assignments, the optimum, the square form, and the optimum after the change.<br>'
     +'<b>Method.</b> Each channel must be used, so its row is an equality. A transmitter may stay idle, so its row is $\\le 1$.<br>'
     +'<b>Solution — (a).</b>'
     +'$$\\min\\ z=6x_{A1}+8x_{A2}+5x_{B1}+4x_{B2}+7x_{C1}+6x_{C2}$$'
     +'Channel rows, equalities: $x_{A1}+x_{B1}+x_{C1}=1$ and $x_{A2}+x_{B2}+x_{C2}=1$. Transmitter rows: $x_{A1}+x_{A2}\\le 1$, $x_{B1}+x_{B2}\\le 1$, $x_{C1}+x_{C2}\\le 1$. Every $x_{ij}\\in\\{0,1\\}$.<br>'
     +'<b>Solution — (b).</b> Two different transmitters take the two channels: $3\\cdot 2=6$ assignments.'
     +tab(['Channel 1', 'Channel 2', 'Cost'], [['$A$', '$B$', '$6+4=10$'], ['$A$', '$C$', '$6+6=12$'], ['$B$', '$A$', '$5+8=13$'], ['$B$', '$C$', '$5+6=11$'], ['$C$', '$A$', '$7+8=15$'], ['$C$', '$B$', '$7+4=11$']])
     +'<b>Solution — (c).</b> The optimum is $x_{A1}=1$, $x_{B2}=1$ with $z^{*}=10$, and $C$ stays idle. In square form a dummy channel $3$ with costs $c_{A3}=c_{B3}=c_{C3}=0$ is added. Every row is then an equality. The transmitter on the dummy channel is the idle one, here $C$.<br>'
     +'<b>Solution — (d).</b> With $c_{B2}=6$, the cost of each assignment that uses $B2$ rises by $2$: $A1,B2$ costs $12$ and $C1,B2$ costs $13$. The others keep $12$, $13$, $11$ and $15$. The new optimum is $x_{B1}=1$, $x_{C2}=1$ with cost $5+6=11$.<br>'
     +'<b>Check.</b> In (c), $10<11$, the next best. In (d), $11<12$, and the plan gives each channel one transmitter.',
  err:'Writing the transmitter rows as equalities. Three transmitters cannot all get one of only two channels, so the program would be infeasible.',
  figSol:()=>NET.bip(Object.assign({}, T5, {s:null, d:null}), {x:[[1,0],[0,1],[0,0]], xfmt:() => null, aria:'The optimal assignment: A to channel 1, B to channel 2, C idle'}) },

/* ---- C. Transshipment and minimum-cost flow ------------------------------- */

{ id:'D7-06', module:'M7', type:'tsh', src:'CH6 s.56–58, s.75–77',
  checks:[MCF(G6, {z:28, flow:{AB:7, AC:1, BC:4, BD:3, CD:0}}),
          MCF(G6B, {z:27, flow:{AB:8, AC:0, BC:5, BD:3, CD:0}}, {}, '(d) u_BC = 5')],
  stem:'A gateway $A$ sends $8$ units of traffic. Cell $C$ needs $5$ and cell $D$ needs $3$. Relay $B$ only forwards. Each arc has bounds and a unit cost $[\\ell,u,c]$: $(A,B)\\,[0,\\infty,1]$, $(A,C)\\,[0,3,4]$, $(B,C)\\,[0,4,2]$, $(B,D)\\,[0,\\infty,3]$, $(C,D)\\,[0,\\infty,2]$.',
  parts:['(7 points) Write the minimum-cost flow program.',
         '(8 points) Find the optimal flow and its cost by comparing route costs.',
         '(5 points) Explain why the optimal flow is integral.',
         '(5 points) The capacity of $(B,C)$ rises to $5$. Find the new optimum.'],
  sol:'<b>Given.</b> Supplies $b_A=8$, $b_B=0$, $b_C=-5$, $b_D=-3$, and five arcs with bounds and costs.<br>'
     +'<b>Find.</b> The program, the optimal flow and cost, the reason it is integral, and the effect of $u_{BC}=5$.<br>'
     +'<b>Method.</b> A flow program has one variable per arc and one balance equation per node. Here each unit takes its cheapest route with room left.<br>'
     +'<b>Solution — (a).</b>'
     +'$$\\min\\ z=f_{AB}+4f_{AC}+2f_{BC}+3f_{BD}+2f_{CD}$$'
     +'The balance at each node is outflow minus inflow:'
     +'$$\\begin{aligned}A&:\\ f_{AB}+f_{AC}=8\\\\B&:\\ f_{BC}+f_{BD}-f_{AB}=0\\\\C&:\\ f_{CD}-f_{AC}-f_{BC}=-5\\\\D&:\\ -f_{BD}-f_{CD}=-3\\end{aligned}$$'
     +'Bounds: $0\\le f_{AC}\\le 3$, $0\\le f_{BC}\\le 4$, and the other flows are $\\ge 0$.<br>'
     +'<b>Solution — (b).</b> Routes to $D$: $A\\to B\\to D$ costs $1+3=4$, $A\\to B\\to C\\to D$ costs $5$, $A\\to C\\to D$ costs $6$. All $3$ units take $A\\to B\\to D$. Routes to $C$: $A\\to B\\to C$ costs $1+2=3$ and $A\\to C$ costs $4$. $(B,C)$ holds $4$ units, so $4$ go via $B$ and $1$ goes direct.'
     +flowTab(G6, {AB:7, AC:1, BC:4, BD:3, CD:0})
     +'The flow is $f_{AB}=7$, $f_{AC}=1$, $f_{BC}=4$, $f_{BD}=3$, $f_{CD}=0$.'
     +'$$z=1(7)+4(1)+2(4)+3(3)=28$$'
     +'<b>Solution — (c).</b> The balance rows form the incidence matrix, which is totally unimodular. The supplies and the capacities $3$ and $4$ are integers, so every corner is integral.<br>'
     +'<b>Solution — (d).</b> One more unit fits on $(B,C)$. It leaves $(A,C)$ at cost $4$ and takes $A\\to B\\to C$ at cost $3$. The new flow is $f_{AB}=8$, $f_{BC}=5$, $f_{BD}=3$ with $z^{*}=28-1=27$.<br>'
     +'<b>Check.</b> $B$: $4+3-7=0$. $C$: $0-1-4=-5$. $D$: $-3-0=-3$. $(B,C)$ is at its capacity $4$, which is why one unit pays the dearer direct arc.',
  err:'Sending every unit for $C$ along $A\\to B\\to C$. That route is cheapest, but $(B,C)$ holds only $4$.',
  figSol:()=>figF(G6, {AB:7, AC:1, BC:4, BD:3, CD:0}) },

{ id:'D7-07', module:'M7', type:'tsh', src:'CH6 s.75–77',
  checks:[MCF(G7, {z:34, flow:{AC:4, AD:1, BC:2, BE:2, CD:5, CE:1}}),
          MCF(G7B, {z:31, flow:{AC:5, AD:0, BC:2, BE:2, CD:6, CE:1}}, {}, '(d) u_CD = 6')],
  stem:'Two gateways $A$ and $B$ supply $5$ and $4$ units. Cells $D$ and $E$ need $6$ and $3$. Hub $C$ only forwards. The arcs $[\\ell,u,c]$ are $(A,C)\\,[0,\\infty,1]$, $(A,D)\\,[0,\\infty,6]$, $(B,C)\\,[0,\\infty,2]$, $(B,E)\\,[0,2,3]$, $(C,D)\\,[0,5,2]$, $(C,E)\\,[0,\\infty,4]$.',
  parts:['(7 points) Write the transshipment program. What is the balance at $C$?',
         '(8 points) Find the optimal flow and its cost.',
         '(5 points) $(A,D)$ is the dearest arc. Why does it carry flow?',
         '(5 points) The capacity of $(C,D)$ rises to $6$. Find the new optimum.'],
  sol:'<b>Given.</b> $b_A=5$, $b_B=4$, $b_C=0$, $b_D=-6$, $b_E=-3$, and six arcs.<br>'
     +'<b>Find.</b> The program, the optimal flow and cost, the role of $(A,D)$, and the effect of $u_{CD}=6$.<br>'
     +'<b>Method.</b> A transshipment node has supply $0$: what enters it leaves it. Compare route costs and respect the two capacities.<br>'
     +'<b>Solution — (a).</b>'
     +'$$\\min\\ z=f_{AC}+6f_{AD}+2f_{BC}+3f_{BE}+2f_{CD}+4f_{CE}$$'
     +'$$\\begin{aligned}A&:\\ f_{AC}+f_{AD}=5\\\\B&:\\ f_{BC}+f_{BE}=4\\\\C&:\\ f_{CD}+f_{CE}-f_{AC}-f_{BC}=0\\\\D&:\\ -f_{AD}-f_{CD}=-6\\\\E&:\\ -f_{BE}-f_{CE}=-3\\end{aligned}$$'
     +'Bounds: $0\\le f_{BE}\\le 2$, $0\\le f_{CD}\\le 5$, the other flows $\\ge 0$.<br>'
     +'<b>Solution — (b).</b> To $E$, $B\\to E$ costs $3$, so it carries its full $2$. The third unit for $E$ costs $4$ more after $C$. To $D$, $A\\to C\\to D$ costs $3$, the cheapest, but $(C,D)$ holds $5$. The sixth unit for $D$ must use $(A,D)$. $B$ sends its other $2$ units to $C$ at cost $2$. So $C$ receives $4$ from $A$ and $2$ from $B$, and sends $5$ to $D$ and $1$ to $E$.'
     +flowTab(G7, {AC:4, AD:1, BC:2, BE:2, CD:5, CE:1})
     +'The flow is $f_{AC}=4$, $f_{AD}=1$, $f_{BC}=2$, $f_{BE}=2$, $f_{CD}=5$, $f_{CE}=1$.'
     +'$$z=1(4)+6(1)+2(2)+3(2)+2(5)+4(1)=34$$'
     +'<b>Solution — (c).</b> $D$ can be reached only through $(A,D)$ and $(C,D)$. $(C,D)$ is full at $5$, so the sixth unit has no other way in.<br>'
     +'<b>Solution — (d).</b> With $u_{CD}=6$, all six units for $D$ pass through $C$. $A$ sends its $5$ units to $C$. The flow is $f_{AC}=5$, $f_{BC}=2$, $f_{BE}=2$, $f_{CD}=6$, $f_{CE}=1$, with'
     +'$$z^{*}=5+4+6+12+4=31$$'
     +'<b>Check.</b> In (b), $C$: $5+1-4-2=0$, $D$: $-1-5=-6$, $E$: $-2-1=-3$. In (d), the unit moved from $A\\to D$ at cost $6$ to $A\\to C\\to D$ at cost $3$, and $34-3=31$.',
  err:'Leaving the hub out of the balance equations. A transshipment node gets the equation outflow $-$ inflow $=0$.',
  figSol:()=>figF(G7, {AC:4, AD:1, BC:2, BE:2, CD:5, CE:1}) },

/* ---- D. Incidence matrix and unimodularity ------------------------------- */

{ id:'D7-08', module:'M7', type:'inc', src:'CH6 s.57–61',
  checks:[MCF(G8, {z:13, flow:{AB:2, AC:1, BC:2, BD:0, CD:3}})],
  stem:'A source $A$ sends $3$ units to a sink $D$ through $B$ and $C$. The arcs $[\\ell,u,c]$ are $(A,B)\\,[0,2,1]$, $(A,C)\\,[0,\\infty,3]$, $(B,C)\\,[0,\\infty,1]$, $(B,D)\\,[0,\\infty,4]$, $(C,D)\\,[0,\\infty,2]$.',
  parts:['(7 points) Write the node–arc incidence matrix and the balance equations $Nf=b$.',
         '(6 points) Show that one balance equation is redundant.',
         '(6 points) Find the determinant of the submatrix with rows $A,B,C$ and columns $(A,B),(A,C),(B,C)$. Does it break total unimodularity?',
         '(6 points) Find the optimal flow and its cost.'],
  sol:'<b>Given.</b> Four nodes, five arcs with costs, $b_A=3$, $b_D=-3$, $b_B=b_C=0$.<br>'
     +'<b>Find.</b> The matrix $N$, the redundant row, one determinant, and the optimal flow.<br>'
     +'<b>Method.</b> Column $(i,j)$ of $N$ has $+1$ in row $i$ and $-1$ in row $j$. A matrix is totally unimodular when every square submatrix has determinant $0$, $1$ or $-1$.<br>'
     +'<b>Solution — (a).</b> The balance equations are $Nf=b$ with'
     +NET.incTable(G8, {zeros:true})
     +'<b>Solution — (b).</b> Every column has one $+1$ and one $-1$. So the four rows add up to the zero row, and their right-hand sides add up to $3+0+0-3=0$. Any one equation follows from the other three.<br>'
     +'<b>Solution — (c).</b> Expand along the first row:'
     +'$$\\det\\begin{pmatrix}1&1&0\\\\-1&0&1\\\\0&-1&-1\\end{pmatrix}=1\\,(0+1)-1\\,(1-0)=0$$'
     +'A zero determinant is allowed. The three arcs form a cycle $A,B,C$, and a cycle always gives determinant $0$. The incidence matrix of a directed network is totally unimodular.<br>'
     +'<b>Solution — (d).</b> Routes from $A$ to $D$: $A\\to B\\to C\\to D$ costs $1+1+2=4$, $A\\to B\\to D$ and $A\\to C\\to D$ cost $5$. $(A,B)$ holds $2$, so $2$ units take the $4$-route and $1$ unit takes $A\\to C\\to D$. The flow is $f_{AB}=2$, $f_{AC}=1$, $f_{BC}=2$, $f_{CD}=3$, $f_{BD}=0$.'
     +'$$z^{*}=1(2)+3(1)+1(2)+2(3)=13$$'
     +'<b>Check.</b> Each row of $Nf$: $A$: $2+1=3$, $B$: $-2+2+0=0$, $C$: $-1-2+3=0$, $D$: $-0-3=-3$.',
  err:'Writing $-1$ in the tail row. The arc $(i,j)$ leaves $i$, so its $+1$ is in row $i$.',
  figSol:()=>figF(G8, {AB:2, AC:1, BC:2, BD:0, CD:3}) },

/* ---- E. Module 6 problems as linear programs ------------------------------ */

{ id:'D7-09', module:'M7', type:'clp', src:'CH6 s.79–80',
  checks:[SP(G9, {len:8, path:['s','b','a','c','t'], dist:{s:0, a:3, b:1, c:6, t:8}})],
  stem:'A sensor at $s$ reports to a sink $t$. The delay of arc $(i,j)$ is $c_{ij}$: $c_{sa}=4$, $c_{sb}=1$, $c_{ba}=2$, $c_{ac}=3$, $c_{bc}=6$, $c_{at}=7$, $c_{ct}=2$.',
  parts:['(7 points) Write the shortest route from $s$ to $t$ as a minimum-cost flow program.',
         '(6 points) Why does the LP return a route and not a split of the unit?',
         '(7 points) Solve it by listing the routes. Give the route and its delay.',
         '(5 points) Give the shortest delay from $s$ to every node, and check them against the arcs.'],
  sol:'<b>Given.</b> Five nodes and seven arcs with delays. Origin $s$, destination $t$.<br>'
     +'<b>Find.</b> The program, the reason it is integral, the shortest route, and the distance to every node.<br>'
     +'<b>Method.</b> A shortest route is a flow of one unit from $s$ to $t$ at least cost. Module 6 solved the same problem with Dijkstra’s algorithm.<br>'
     +'<b>Solution — (a).</b> One variable $f_{ij}\\ge 0$ per arc, $b_s=1$, $b_t=-1$, and $b_a=b_b=b_c=0$.'
     +'$$\\min\\ z=4f_{sa}+f_{sb}+2f_{ba}+3f_{ac}+6f_{bc}+7f_{at}+2f_{ct}$$'
     +'$$\\begin{aligned}s&:\\ f_{sa}+f_{sb}=1\\\\a&:\\ f_{ac}+f_{at}-f_{sa}-f_{ba}=0\\\\b&:\\ f_{ba}+f_{bc}-f_{sb}=0\\\\c&:\\ f_{ct}-f_{ac}-f_{bc}=0\\\\t&:\\ -f_{at}-f_{ct}=-1\\end{aligned}$$'
     +'<b>Solution — (b).</b> The rows form an incidence matrix, which is totally unimodular. The supplies are $1$, $0$ and $-1$, so every corner is integral. An integral flow of one unit is a single route.<br>'
     +'<b>Solution — (c).</b> The routes from $s$ to $t$ are:'
     +tab(['Route', 'Delay'], [['$s\\to a\\to t$', '$4+7=11$'], ['$s\\to a\\to c\\to t$', '$4+3+2=9$'], ['$s\\to b\\to a\\to t$', '$1+2+7=10$'], ['$s\\to b\\to a\\to c\\to t$', '$1+2+3+2=8$'], ['$s\\to b\\to c\\to t$', '$1+6+2=9$']])
     +'The shortest route is $s\\to b\\to a\\to c\\to t$ with delay $8$.<br>'
     +'<b>Solution — (d).</b> The distances are $d_s=0$, $d_b=1$, $d_a=1+2=3$, $d_c=3+3=6$, $d_t=6+2=8$. Each one is the smallest over the arcs that enter the node:'
     +'$$\\begin{aligned}d_a&=\\min(0+4,\\ 1+2)=3\\\\d_c&=\\min(3+3,\\ 1+6)=6\\\\d_t&=\\min(3+7,\\ 6+2)=8\\end{aligned}$$'
     +'<b>Check.</b> The route uses $(s,b)$, $(b,a)$, $(a,c)$, $(c,t)$, so $z=1+2+3+2=8=d_t$. Every node on it has inflow $1$ and outflow $1$.',
  err:'Giving every node a supply of $1$. Only $s$ sends and only $t$ receives. The other nodes have $b_i=0$.',
  figSol:()=>figSP(G9, ['s','b','a','c','t'], {s:0, a:3, b:1, c:6, t:8}) },

{ id:'D7-10', module:'M7', type:'clp', src:'CH6 s.85–87',
  checks:[FLOW(G10, {value:10, reach:['a','s'], cap:10, cutcount:1,
    paths:[[['s','b','t'],4], [['s','a','c','t'],3], [['s','b','c','t'],1], [['s','a','b','c','t'],2]]}, {}, 'bfs')],
  stem:'A backhaul network carries traffic from $s$ to $t$. The capacity of arc $(i,j)$ is $u_{ij}$: $u_{sa}=6$, $u_{sb}=5$, $u_{ab}=2$, $u_{ac}=3$, $u_{bc}=4$, $u_{bt}=4$, $u_{ct}=7$.',
  parts:['(7 points) Write the maximum flow problem as a linear program.',
         '(8 points) Find a maximum flow with shortest augmenting paths, as in Module 6.',
         '(5 points) Find the minimum cut and compare it with the flow value.',
         '(5 points) Explain why the LP optimum is integral.'],
  sol:'<b>Given.</b> Five nodes, seven arcs with integer capacities, source $s$, sink $t$.<br>'
     +'<b>Find.</b> The LP, a maximum flow, the minimum cut, and the reason the LP is integral.<br>'
     +'<b>Method.</b> The value $v$ is a variable. Node $s$ has supply $v$, node $t$ has supply $-v$, and the LP maximizes $v$. Module 6 solved it with Ford–Fulkerson.<br>'
     +'<b>Solution — (a).</b>'
     +'$$\\max\\ v$$'
     +'$$\\begin{aligned}s&:\\ f_{sa}+f_{sb}=v\\\\a&:\\ f_{ab}+f_{ac}-f_{sa}=0\\\\b&:\\ f_{bc}+f_{bt}-f_{sb}-f_{ab}=0\\\\c&:\\ f_{ct}-f_{ac}-f_{bc}=0\\\\t&:\\ -f_{bt}-f_{ct}=-v\\end{aligned}$$'
     +'Bounds: $0\\le f_{ij}\\le u_{ij}$ on every arc.<br>'
     +'<b>Solution — (b).</b> Each step takes a path with the fewest arcs and positive residual room.'
     +tab(['Step', 'Path', 'Residuals', '$\\delta$', 'Value'], [['$1$', '$s\\to b\\to t$', '$5,\\,4$', '$4$', '$4$'], ['$2$', '$s\\to a\\to c\\to t$', '$6,\\,3,\\,7$', '$3$', '$7$'],
       ['$3$', '$s\\to b\\to c\\to t$', '$1,\\,4,\\,4$', '$1$', '$8$'], ['$4$', '$s\\to a\\to b\\to c\\to t$', '$3,\\,2,\\,3,\\,3$', '$2$', '$10$']])
     +'After step 4, $(s,b)$, $(a,b)$ and $(a,c)$ are full, and $t$ cannot be reached. The maximum flow value is $10$.<br>'
     +'<b>Solution — (c).</b> From $s$, only $a$ has residual room: $6-5=1$. So $X=\\{s,a\\}$ and the arcs out of $X$ are $(s,b)$, $(a,b)$, $(a,c)$.'
     +'$$u(X,\\bar X)=5+2+3=10$$'
     +'The cut equals the flow value, so both are optimal.<br>'
     +'<b>Solution — (d).</b> The balance rows, with the column of $v$, form an incidence matrix: $v$ acts as an arc from $t$ back to $s$. That matrix is totally unimodular, and the capacities are integers, so an optimal corner is integral.<br>'
     +'<b>Check.</b> $a$: in $5$, out $2+3=5$. $b$: in $5+2=7$, out $3+4=7$. $c$: in $3+3=6$, out $6$. $t$: in $4+6=10$.',
  err:'Making the flow value a fixed supply. In a maximum flow the value $v$ is a variable, and it is the objective.',
  figSol:()=>figFU(G10, F10, cutLine([[330,14],[330,200],[150,320],[150,432]], 10, [340,30])) },

{ id:'D7-11', module:'M7', type:'clp', src:'CH6 s.88–90',
  checks:[FLOW(G11, {value:11, reach:['a','b','c','s'], cap:11, cutcount:1})],
  stem:'A relay network from $s$ to $t$ has the arc capacities $u_{ij}$: $u_{sa}=5$, $u_{sb}=7$, $u_{ab}=3$, $u_{ac}=6$, $u_{bc}=2$, $u_{bt}=5$, $u_{ct}=6$.',
  parts:['(7 points) Write the minimum cut as an integer program with node variables $y_i$ and arc variables $x_{ij}$.',
         '(7 points) List all eight cuts and their capacities.',
         '(6 points) Give a flow whose value equals the minimum cut.',
         '(5 points) The bounds $x_{ij}\\in\\{0,1\\}$ are relaxed to $0\\le x_{ij}\\le 1$. What is the LP optimum?'],
  sol:'<b>Given.</b> Five nodes and seven arcs with capacities. Source $s$, sink $t$.<br>'
     +'<b>Find.</b> The cut program, every cut, a matching flow, and the relaxed optimum.<br>'
     +'<b>Method.</b> $y_i=1$ puts node $i$ on the source side. An arc from the source side to the sink side has $y_i-y_j=1$ and must have $x_{ij}=1$.<br>'
     +'<b>Solution — (a).</b>'
     +'$$\\min\\ 5x_{sa}+7x_{sb}+3x_{ab}+6x_{ac}+2x_{bc}+5x_{bt}+6x_{ct}$$'
     +'Subject to $x_{ij}\\ge y_i-y_j$ for every arc, $y_s=1$, $y_t=0$, and $x_{ij},y_i\\in\\{0,1\\}$.<br>'
     +'<b>Solution — (b).</b> A cut keeps $s$, drops $t$, and puts any subset of $\\{a,b,c\\}$ with $s$.'
     +tab(['$X$', 'Arcs out of $X$', '$u(X,\\bar X)$'], [['$\\{s\\}$', '$sa,\\,sb$', '$5+7=12$'], ['$\\{s,a\\}$', '$sb,\\,ab,\\,ac$', '$7+3+6=16$'],
       ['$\\{s,b\\}$', '$sa,\\,bc,\\,bt$', '$5+2+5=12$'], ['$\\{s,c\\}$', '$sa,\\,sb,\\,ct$', '$5+7+6=18$'], ['$\\{s,a,b\\}$', '$ac,\\,bc,\\,bt$', '$6+2+5=13$'],
       ['$\\{s,a,c\\}$', '$sb,\\,ab,\\,ct$', '$7+3+6=16$'], ['$\\{s,b,c\\}$', '$sa,\\,bt,\\,ct$', '$5+5+6=16$'], ['$\\{s,a,b,c\\}$', '$bt,\\,ct$', '$5+6=11$']])
     +'The minimum cut is $X=\\{s,a,b,c\\}$ with capacity $11$.<br>'
     +'<b>Solution — (c).</b> The flow $f_{sa}=5$, $f_{sb}=6$, $f_{ab}=0$, $f_{ac}=5$, $f_{bc}=1$, $f_{bt}=5$, $f_{ct}=6$ meets every capacity. Its value is $5+6=11$. No flow can exceed a cut, so it is a maximum flow.<br>'
     +'<b>Solution — (d).</b> The constraints $x_{ij}\\ge y_i-y_j$ form a totally unimodular matrix, and the data are integers. The relaxed LP has an integral optimum, so its value is also $11$.<br>'
     +'<b>Check.</b> $a$: in $5$, out $0+5$. $b$: in $6+0$, out $1+5$. $c$: in $5+1$, out $6$. The arcs of the cut, $(b,t)$ and $(c,t)$, are both full.',
  err:'Adding the arcs that enter $X$ to the cut capacity. Only arcs from $X$ to $\\bar X$ count.',
  figSol:()=>figFU(G11, F11, Object.assign(cutLine([[562,14],[562,432]], 11, [552,30]), {anchor:'end'})) },

/* ---- F. Side constraints --------------------------------------------------- */

{ id:'D7-12', module:'M7', type:'tu', src:'CH6 s.91',
  checks:[{label:'without the power budget', model:{sense:'min', c:[2,5], cons:[{a:[1,1], rel:'=', b:2}]}, ans:{x:[2,0], z:4}, text:{}},
          {label:'with the power budget', model:{sense:'min', c:[2,5], cons:[{a:[1,1], rel:'=', b:2}, {a:[3,1], rel:'<=', b:5}]}, ans:{x:['1.5','0.5'], z:'5.5'}, text:{}},
          {label:'whole units', model:{sense:'min', c:[2,5], cons:[{a:[1,1], rel:'=', b:2}, {a:[3,1], rel:'<=', b:5}], int:true}, ans:{x:[1,1], z:7}, text:{}}],
  stem:'Two units of traffic go from $s$ to $t$ over two links. Link $1$ costs $2$ per unit and uses $3$ units of power. Link $2$ costs $5$ per unit and uses $1$. The flows are $x_1,x_2\\ge 0$.',
  parts:['(6 points) Without a power limit, find the least-cost flow.',
         '(7 points) A power budget $3x_1+x_2\\le 5$ is added. Solve the LP.',
         '(6 points) The units cannot be split. Find the integer optimum.',
         '(6 points) Explain why the integrality guarantee is lost.'],
  sol:'<b>Given.</b> $\\min\\ z=2x_1+5x_2$ with $x_1+x_2=2$ and $x_1,x_2\\ge 0$. The side constraint is $3x_1+x_2\\le 5$.<br>'
     +'<b>Find.</b> The optimum without the budget, with it, with whole units, and the reason the LP is fractional.<br>'
     +'<b>Method.</b> Substitute $x_2=2-x_1$ from the balance row. Each program then has one variable, $x_1$.<br>'
     +'<b>Solution — (a).</b> The cost is $2x_1+5(2-x_1)=10-3x_1$, which falls as $x_1$ grows. The largest value is $x_1=2$. The optimum is $(x_1,x_2)=(2,0)$ with $z^{*}=4$.<br>'
     +'<b>Solution — (b).</b> The budget becomes'
     +'$$\\begin{aligned}3x_1+(2-x_1)&\\le 5\\\\2x_1&\\le 3\\\\x_1&\\le 1.5\\end{aligned}$$'
     +'The cost $10-3x_1$ is least at $x_1=1.5$. The optimum is $(1.5,0.5)$ with $z^{*}=10-4.5=5.5$.<br>'
     +'<b>Solution — (c).</b> With whole units, $x_1\\in\\{0,1\\}$, since $x_1=2$ breaks the budget: $6>5$. $x_1=1$ gives $(1,1)$ with cost $2+5=7$. $x_1=0$ gives $(0,2)$ with cost $10$. The integer optimum is $(1,1)$ with $z^{*}=7$.<br>'
     +'<b>Solution — (d).</b> The constraint matrix has rows $(1,1)$ and $(3,1)$. Its determinant is'
     +'$$\\det\\begin{pmatrix}1&1\\\\3&1\\end{pmatrix}=1-3=-2$$'
     +'So the matrix is not totally unimodular. The data are integers, but the corner $(1.5,0.5)$ is not.<br>'
     +'<b>Check.</b> At $(1.5,0.5)$: $1.5+0.5=2$ and $3(1.5)+0.5=5$, so the budget is tight. Rounding $x_1$ up to $2$ breaks the budget.',
  err:'Rounding the LP optimum to the nearest integer point. $(2,0)$ breaks the budget, and $(1,1)$ must be checked against every other integer point.',
  figSol:()=>figS(['1.5','0.5']) }

]);

/* ======================================================================
   The scene that carries them.
   ====================================================================== */
window.DRILL_M7 = [

{ id:'m7-drill', module:'M7', nav:'Module 7 · practice questions',
  title:'Module 7 — practice questions',
  objective:'Twelve open-ended questions with worked solutions on network flow programs, total unimodularity, and transportation, assignment and transshipment problems.',
  keywords:'practice questions module 7 network flow program transportation assignment transshipment incidence matrix unimodular shortest route maximum flow minimum cut side constraint',
  steps:0, blocks:[
  {t:'eyebrow', text:'Module 7 · Practice D7-01 … D7-12'},
  {t:'title', text:'Practice questions'},
  {t:'small', html:'Work each question before opening its solution. Write the balance at every node, and check the answer against every bound.'},
  {t:'rule', short:true},
  {t:'drill', module:'M7'}
]}

];
})();
