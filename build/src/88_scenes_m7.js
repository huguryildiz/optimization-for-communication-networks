/* ==========================================================================
   Module 7 — Network Flow Programming.

   A network problem written as a linear program: one flow variable on each
   arc, a balance equation at each node, bounds and a unit cost on each arc.
   Section 7.1 runs on the flow network F4 (four nodes, five arcs and three
   arcs with one end outside the network), which section 7.2 also solves.
   Section 7.3 uses a transportation problem (TP3), an assignment (A44) and
   a transshipment network (TS8). Section 7.4 writes the shortest route, the
   maximum flow, the minimum cut and the spanning tree as programs on one
   5 by 5 grid (GRID). All data lives in NET7 (build/src/77_labs_m7.js).

   Every teaching scene is a slide (DESIGN.md): one figure on the left, two
   to four cards on the right, one prediction card headed Given. Every number
   on these slides has a PASS line in verify/verify_m7.py, which solves each
   model with SciPy (HiGHS), NetworkX and full enumeration.

   Colour follows the optimization roles: a used arc in the flow role, thick
   and labelled with its amount; an unused arc muted and dashed; the part of
   a figure the slide talks about in the iterate role; a cut dashed in the
   cut role.
   ========================================================================== */
(function(){
const P = PLOT, NET = window.NET7, D = NET.DATA, F4 = D.F4, TP3 = D.TP3, A44 = D.A44, TS8 = D.TS8, GR = D.GRID;
const nodesOf = G => Object.keys(G.nodes);

/* ---- the machine-readable side of a scene: verify/verify_m7.py ---------- */
/* F4 as a min-cost flow: its outside arcs join one outside node O */
const F4O = arcs => ({nodes:nodesOf(F4).concat('O'), arcs:arcs.concat(F4.ext.map(e => e[1] === 'in' ? ['O', e[0], e[2], e[3], e[4]] : [e[0], 'O', e[2], e[3], e[4]])),
  b:{A:0, B:0, C:0, D:0, O:0}});
/* the lower bound of (B,D) raised to 4.5 */
/* the optimal flow of F4O, inner arcs then outside arcs. The figure draws it, so the prose check is off */
const F4F = o => Object.assign({}, o.opt, {OA:o.xopt.A, CO:o.xopt.C, DO:o.xopt.D});
const F4H = F4.arcs.map(a => a[0] + a[1] === 'BD' ? ['B','D',4.5,null,3.7] : a);
const MCF = (G, ans, text, label) => ({label:label || 'min-cost flow', model:Object.assign({kind:'mcf'}, G), ans, text:text || {}});
const TP = (T, ans, text) => ({label:'transportation', model:{kind:'tp', src:T.src, dst:T.dst, s:T.s, d:T.d, c:T.c, srel:'<='}, ans, text:text || {}});
const ASG = (A, ans, text) => ({label:'assignment', model:{kind:'asg', src:A.src, dst:A.dst, c:A.c}, ans, text:text || {}});
/* the grid: the shortest route on W1, and the maximum flow on W2 written as a
   circulation (a return arc from 25 to 1 of cost -1, so z* = -F*) */
const SPG = ans => ({label:'shortest route on the grid', model:{kind:'sp', nodes:nodesOf(GR), arcs:GR.W1, s:'1', t:'25', directed:false}, ans, text:{}});
const MFG = () => ({label:'maximum flow on the grid as a circulation', model:{kind:'mcf', nodes:nodesOf(GR),
  arcs:GR.W2.map(e => [e[0], e[1], 0, e[2], 0]).concat(GR.W2.map(e => [e[1], e[0], 0, e[2], 0]), [['25', '1', 0, null, -1]]),
  b:Object.fromEntries(nodesOf(GR).map(v => [v, 0]))}, ans:{z:-GR.value}, text:{z:false}});

/* ---- tables --------------------------------------------------------------- */
/* a transportation table: costs in the cells, a dash where no link exists,
   supplies at the right, demands below; with a plan x, cost | amount */
function tpTab(T, x){
  return `<div class="tab-scroll"><table class="tableau sm"><thead><tr><th></th>${T.dst.map(j => `<th>$${j}$</th>`).join('')}${T.s ? '<th>$s_i$</th>' : ''}</tr></thead><tbody>${
    T.src.map((a, i) => `<tr><th>$${a}$</th>${T.c[i].map((c, j) => `<td>${c == null ? '–' : x ? (x[i][j] ? `$${c}\\;|\\;\\mathbf{${x[i][j]}}$` : `$${c}\\;|\\;0$`) : `$${c}$`}</td>`).join('')}${
      T.s ? `<td class="tab-rhs">$${T.s[i]}$</td>` : ''}</tr>`).join('')
  }${T.d ? `<tr><th>$d_j$</th>${T.d.map(v => `<td>$${v}$</td>`).join('')}<td></td></tr>` : ''}</tbody></table></div>`;
}
/* the incidence matrix of the five inner arcs of F4, with the range of b_i
   that the outside arcs allow */
const incF4 = () => NET.matTable(nodesOf(F4), F4.arcs.map(NET.arcName), NET.incidence(nodesOf(F4), F4.arcs),
  {corner:'Node', zeros:true, rel:['\\in','=','\\in','='], b:['[0,12]','0','[-4,0]','-8'], bhead:'$b_i$'});
/* every allowed assignment of A44 with its cost, cheapest first */
const ASGROWS = [[[1,2,3,0],43],[[3,1,2,0],43],[[1,2,0,3],44],[[2,1,3,0],46],[[2,1,0,3],47],[[1,0,2,3],48],[[3,1,0,2],49],[[1,0,3,2],53]];
/* the interference costs of the assignment as a 4 by 4 table, a dash for a pair not allowed */
const costTab = () => `<div class="tab-scroll"><table class="tableau sm"><thead><tr><th></th>${
  A44.dst.map(d => `<th>$${d}$</th>`).join('')}</tr></thead><tbody>${A44.c.map((r, i) => `<tr><th>$${A44.src[i]}$</th>${
  r.map(v => `<td>${v == null ? '$\\text{–}$' : `$${v}$`}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const asgTab = () => {
  /* one allowed assignment as five cells: the channel of A..D and its cost */
  const cells = ([p, z]) => p.map(j => `<td>$${j + 1}$</td>`).join('') +
    `<td>$${p.map((j, i) => A44.c[i][j]).join('+')}=${z === 43 ? `\\mathbf{${z}}` : z}$</td>`;
  const head = '<th>$A$</th><th>$B$</th><th>$C$</th><th>$D$</th><th>Cost</th>';
  /* the eight rows in two halves side by side, cheapest first down each half */
  return `<div class="tab-scroll"><table class="tableau sm"><thead><tr>${head}${head}</tr></thead><tbody>${
    [0,1,2,3].map(r => `<tr>${cells(ASGROWS[r])}${cells(ASGROWS[r + 4])}</tr>`).join('')}</tbody></table></div>`;
};
/* the Dijkstra labels of the grid as a 5 by 5 table, the route in bold */
const distTab = () => `<div class="tab-scroll"><table class="tableau sm"><tbody>${[0,1,2,3,4].map(r => `<tr>${[0,1,2,3,4].map(c => {
  const k = 5*r + c + 1, d = GR.dist[k - 1], on = GR.route.includes(String(k));
  return `<td>$${on ? `\\mathbf{${k}{:}\\,${d}}` : `${k}{:}\\,${d}`}$</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;

/* ---- the cut drawn on the grid around node 1 ------------------------------ */
const cutG = {pts:[[182,4],[182,70],[120,103],[6,108]], label:'u(X,\\bar X)=9', at:[192,25], anchor:'start'};

/* ---- the recall deck's sketches (dark-theme tokens, the summary is navy) ---- */
const GL = {
  node:'<svg viewBox="0 0 92 44"><circle cx="46" cy="22" r="9" fill="none" stroke="#E6E2D9" stroke-width="1.6"/><path d="M8,12L35,19M8,32L35,25M57,22H86" stroke="#4FBECE" stroke-width="2.4"/></svg>',
  mat:'<svg viewBox="0 0 92 44"><path d="M22,6v32M70,6v32" stroke="#E6E2D9" stroke-width="1.6"/><path d="M32,14h8M52,14h8M32,30h8M52,30h8" stroke="#AC99DC" stroke-width="2"/></svg>',
  bip:'<svg viewBox="0 0 92 44"><path d="M14,10L78,10M14,10L78,34M14,34L78,22" stroke="#4FBECE" stroke-width="2"/></svg>',
  side:'<svg viewBox="0 0 92 44"><path d="M10,22Q46,0 82,22M10,22Q46,44 82,22" stroke="#4FBECE" stroke-width="2" fill="none"/><path d="M40,4L52,40" stroke="#D98CB3" stroke-width="2" stroke-dasharray="5 4"/></svg>',
  cut:'<svg viewBox="0 0 92 44"><path d="M46,4C30,16 62,28 46,40" stroke="#D98CB3" stroke-width="2.4" stroke-dasharray="6 4" fill="none"/><path d="M8,22H84" stroke="#E6E2D9" stroke-width="1.6"/></svg>'
};

const SC = [

/* ---------------------------------------------------------------- 7.0 ---- */
{ id:'m7-open', module:'M7', nav:'Module 7 opening', title:'Network Flow Programming',
  objective:'Name what the module covers.',
  keywords:'module 7 overview network flow linear program unimodularity transportation assignment transshipment',
  dark:true, steps:0, blocks:[
  {t:'eyebrow', text:'Module 7 · Network Flow Programming'},
  {t:'title', level:1, text:'Network Flow Programming'},
  {t:'lede', text:'A network problem becomes a linear program with one flow variable on each arc. With integral data, its optimal corner is integral.'},
  /* two results of the module on the left; on the right a figure of the
     module, which playOpener() in 90_app.js draws in on arrival */
  {t:'cols', ratio:'c-6-6', vcenter:true, left:[
    {t:'stack', style:'--ts:1.6;gap:34px', items:[
    {t:'note', kind:'warn', head:'Result 1', html:'<span style="color:var(--graphite)">A network flow program has one variable per arc and one balance row per node. Its constraint matrix is totally unimodular.</span>'},
    {t:'note', kind:'warn', head:'Result 2', html:'<span style="color:var(--graphite)">With integral supplies, demands and bounds, every corner is integral, so the LP optimum needs no integer variables.</span>'}
    ]}
  ], right:[
    {t:'fig', svg:()=>NET.figTS8('f', {aria:'An optimal flow through a network of eight nodes'})}
  ]}
]},

/* ---------------------------------------------------------------- 7.1 ---- */
{ id:'m7-mcf', module:'M7', nav:'The minimum-cost flow problem', title:'The minimum-cost flow problem',
  objective:'Write a network problem with one flow variable per arc and a total cost.',
  keywords:'minimum cost flow arc variable unit cost objective network linear program',
  src:'CH6 s.56, s.58', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 7 · Flow programs'},
  {t:'title', text:'The minimum-cost flow problem'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.figF4('c', {aria:'A flow network of four nodes, each arc with its unit cost'}),
      caption:'An access network. Traffic enters at $A$, and $D$ delivers $8$ units. Each arc carries its cost per unit.'}
  ], right:[
    {t:'note', kind:'def', head:'Flow variable', html:'Each arc $(i,j)$ gets one variable $f_{ij}\\ge0$: the amount it carries. Sending one unit along the arc costs $c_{ij}$.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Objective', tex:'\\min\\ z=\\sum_{(i,j)}c_{ij}\\,f_{ij}', note:'The total cost of all flow. Many network problems are this program with different data.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Arc $(B,D)$ costs $3.7$ per unit and carries $f_{BD}=4$.<div class="nsep"></div>What does it add to $z$?',
        ask:{key:'m7-mcf', choices:['$7.7$','$14.8$','$37$'], answer:1,
          why:'$c_{BD}\\,f_{BD}=3.7\\cdot 4=14.8$.'}}]}
  ]}
]},

{ id:'m7-balance', module:'M7', nav:'Flow balance at a node', title:'Flow balance at a node',
  objective:'Write the balance equation of a source, a sink and a transshipment node.',
  keywords:'flow conservation balance supply demand source sink transshipment outflow inflow b_i',
  src:'CH6 s.57', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 7 · Flow programs'},
  {t:'title', text:'Flow balance at a node'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.figF4('plain', {ring:['D'], hi:['AD','BD','CD'], xhi:['D'], aria:'Node D with three arcs in and one arc out of the network'}),
      caption:'Three arcs enter $D$. The dashed arc takes $8$ units out of the network at $D$.'}
  ], right:[
    {t:'eq', label:'Balance at node $i$', tex:'\\sum_{j:\\,(i,j)}f_{ij}\\;-\\sum_{k:\\,(k,i)}f_{ki}=b_i',
      note:'Outflow minus inflow, over the arcs inside the network, equals the net supply $b_i$.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Sign of $b_i$', html:'$b_i>0$ at a source, $b_i<0$ at a sink, and $b_i=0$ at a transshipment node. An arc that brings flow in from outside sets $b_i>0$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Arcs $(A,D)$, $(B,D)$ and $(C,D)$ enter $D$. Exactly $8$ units leave the network at $D$.<div class="nsep"></div>What is its balance equation?',
        ask:{key:'m7-balance', choices:['$-f_{AD}-f_{BD}-f_{CD}=-8$','$f_{AD}+f_{BD}+f_{CD}=-8$','$-f_{AD}-f_{BD}-f_{CD}=8$'], answer:0,
          why:'No inner arc leaves $D$, so outflow is $0$. Inflow is $f_{AD}+f_{BD}+f_{CD}$, and $b_D=-8$.'}}]}
  ]}
]},

{ id:'m7-bounds', module:'M7', nav:'Bounds and the arc label', title:'Bounds and the arc label',
  objective:'Read the label [l, u, c] of an arc and write its bounds.',
  keywords:'lower bound upper bound capacity arc label l u c default infinity cost',
  src:'CH6 s.58–59', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 7 · Flow programs'},
  {t:'title', text:'Bounds and the arc label'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.figF4('luc', {aria:'The flow network, each arc labelled with its lower bound, capacity and cost'}),
      caption:'Each arc reads $[\\ell,u,c]$: lower bound, capacity and unit cost. Arc $(B,D)$ must carry at least $4$ units.'}
  ], right:[
    {t:'eq', label:'Bounds on arc $(i,j)$', tex:'\\ell_{ij}\\le f_{ij}\\le u_{ij}'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Defaults', html:'A missing value takes $\\ell=0$, $u=\\infty$ or $c=0$. A link of capacity $25$ and cost $6$ reads $[0,25,6]$. A lower bound above zero forces flow onto an arc.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Arc $(A,D)$ has the label $[0,3,2.5]$.<div class="nsep"></div>Which bound does it give?',
        ask:{key:'m7-bounds', choices:['$0\\le f_{AD}\\le 3$','$0\\le f_{AD}\\le 2.5$','$2.5\\le f_{AD}\\le 3$'], answer:0,
          why:'The first two numbers are the bounds. The third, $2.5$, is the cost.'}}]}
  ]}
]},

{ id:'m7-incidence', module:'M7', nav:'The node–arc incidence matrix', title:'The node–arc incidence matrix',
  objective:'Write the balance equations of a network as one matrix.',
  keywords:'node arc incidence matrix plus one minus one column row redundant balance',
  src:'CH6 s.57, s.60', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 7 · Flow programs'},
  {t:'title', text:'The node–arc incidence matrix'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.figF4('plain', {hi:['CD'], ring:['C','D'], aria:'The arc (C,D) leaves C and enters D'}),
      caption:'Arc $(C,D)$ leaves $C$ and enters $D$. Its column has $+1$ in row $C$ and $-1$ in row $D$.'}
  ], right:[
    {t:'note', kind:'def', head:'Incidence matrix', html:'One row per node, one column per inner arc. A column holds $+1$ at the tail of its arc, $-1$ at its head, and $0$ elsewhere.'},
    {t:'body', html:incF4()},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Outside arcs set $b_i$', html:'The arc into $A$ carries $0$ to $12$ units, so $b_A\\in[0,12]$. The arc out of $C$ gives $b_C\\in[-4,0]$, and $D$ has $b_D=-8$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The row of $C$ reads $0,-1,0,0,1$.<div class="nsep"></div>Which quantity does it give?',
        ask:{key:'m7-incidence', choices:['$f_{CD}-f_{AC}$','$f_{AC}-f_{CD}$'], answer:0,
          why:'Arc $(C,D)$ leaves $C$ and takes $+1$. Arc $(A,C)$ enters $C$ and takes $-1$.'}}]}
  ]}
]},

{ id:'m7-ex-lp', module:'M7', nav:'Worked example · the flow LP (1/3)', title:'Worked example: the flow LP (1/3)',
  objective:'Write the objective and the bounds of the flow network.',
  keywords:'worked example formulate network flow linear program objective bounds outside arc substitution',
  src:'CH6 s.59–60', slide:true, steps:3, blocks:[
  {t:'eyebrow', text:'Module 7 · Worked example'},
  {t:'title', text:'Worked example: the flow LP (1/3)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.figF4('luc', {aria:'The labelled flow network'}),
      caption:'The labelled network is the whole model. $f_{\\to A}$ enters at $A$. $f_{C\\to}$ and $f_{D\\to}$ leave at $C$ and $D$.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'The network with its labels $[\\ell,u,c]$. Entering traffic costs $5$ a unit. Traffic sold at $C$ earns $6$ a unit.<div class="nsep"></div>Write the objective and the bounds.',
      ask:{key:'m7-ex-lp', q:'How many flow variables does the model need?', choices:['$5$','$8$'], answer:0,
        why:'One per inner arc. The balance rows give the three outside flows from them.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Method · cost of every arc', tex:'\\min\\ z=5f_{\\to A}-6f_{C\\to}+2.5f_{AD}+3.7f_{BD}+0.5f_{CD}'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Solution · objective in the inner flows', tex:'\\begin{aligned}f_{\\to A}&=f_{AB}+f_{AC}+f_{AD}\\\\f_{C\\to}&=f_{AC}-f_{CD}\\\\z&=5f_{AB}-f_{AC}+7.5f_{AD}+3.7f_{BD}+6.5f_{CD}\\end{aligned}',
        note:'Balance at $A$ and at $C$ gives the two outside flows. Substitute them and collect each $f_{ij}$.'}]},
    {t:'reveal', at:3, items:[
      {t:'eq', label:'Solution · bounds', tex:'f_{AC}\\le 6,\\quad f_{AD}\\le 3,\\quad f_{BD}\\ge 4,\\quad f\\ge 0'}]}
  ]}
]},

{ id:'m7-ex-lp-b', module:'M7', nav:'Worked example · the flow LP (2/3)', title:'Worked example: the flow LP (2/3)',
  objective:'Write one balance row per node, with the range each outside arc allows.',
  keywords:'worked example balance rows conservation range outside arc check incidence',
  src:'CH6 s.60', slide:true, steps:3, blocks:[
  {t:'eyebrow', text:'Module 7 · Worked example'},
  {t:'title', text:'Worked example: the flow LP (2/3)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.figF4('luc', {xhi:['A','C','D'], aria:'The flow network with its three outside arcs marked'}),
      caption:'Each node gives one row: outflow minus inflow over the inner arcs. An outside arc turns its row into a range.'}
  ], right:[
    {t:'eq', label:'Solution · balance rows', tex:'\\begin{aligned}A&:\\ 0\\le f_{AB}+f_{AC}+f_{AD}\\le 12\\\\B&:\\ f_{BD}-f_{AB}=0\\\\C&:\\ -4\\le f_{CD}-f_{AC}\\le 0\\\\D&:\\ -f_{AD}-f_{BD}-f_{CD}=-8\\end{aligned}'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Check', html:'Add rows $A$ to $D$. Every inner flow appears once with $+$ and once with $-$. What remains is $f_{\\to A}-f_{C\\to}-8=0$: what enters leaves.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'err', head:'Common error', html:'Writing row $C$ as $f_{AC}-f_{CD}\\le 4$ only. The outside arc also has the lower bound $0$, so row $C$ needs both limits.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'def', head:'Given', html:'The arc out of $C$ has the label $[0,4,-6]$.<div class="nsep"></div>Where does it come from in row $C$?',
        ask:{key:'m7-ex-lp-b', choices:['From $0\\le f_{C\\to}\\le 4$','From the cost $-6$'], answer:0,
          why:'Balance at $C$ gives $f_{CD}-f_{AC}=-f_{C\\to}$, and $0\\le f_{C\\to}\\le 4$.'}}]}
  ]}
]},

{ id:'m7-ex-lp-c', module:'M7', nav:'Worked example · the flow LP (3/3)', title:'Worked example: the flow LP (3/3)',
  objective:'Solve the flow network by comparing the cost of each route to D.',
  keywords:'worked example least cost flow route cost per unit 54.8 lower bound sell outside arc',
  src:'CH6 s.59–60', slide:true, steps:3,
  checks:[MCF(F4O(F4.arcs), {z:F4.z, flow:F4F(F4)}, {flow:false}, 'the flow network')],
  blocks:[
  {t:'eyebrow', text:'Module 7 · Worked example'},
  {t:'title', text:'Worked example: the flow LP (3/3)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.figF4('f', {aria:'The least-cost flow of the network'}),
      caption:'The least-cost flow. Thick arcs carry flow, and the dashed arc $(A,D)$ carries none.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'Find the least-cost flow of the network.',
      ask:{key:'m7-ex-lp-c', q:'Which route to $D$ is cheapest per unit?', choices:['$A\\to B\\to D$','$A\\to D$','$A\\to C\\to D$'], answer:2,
        why:'It costs $5+0+0.5=5.5$, against $8.7$ and $7.5$.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Method · cost of one unit, by route', tex:'\\begin{aligned}A\\to B\\to D&:\\ 5+0+3.7=8.7\\\\A\\to D&:\\ 5+2.5=7.5\\\\A\\to C\\to D&:\\ 5+0+0.5=5.5\\\\A\\to C,\\ \\text{sold}&:\\ 5+0-6=-1\\end{aligned}'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Solution', tex:'\\begin{aligned}z^{*}&=4(8.7)+4(5.5)+2(-1)\\\\&=34.8+22-2=54.8\\end{aligned}',
        note:'The bound $f_{BD}\\ge4$ sends $4$ units via $B$. The other $4$ take the cheapest route, $f_{CD}=4$. Arc $(A,C)$ has room for $2$ more, sold at $C$.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'err', head:'Common error', html:'Reading $-6$ as a gain of $6$ per unit sold. Each unit sold first enters at $A$ for $5$, so it gains only $1$.'}]}
  ]}
]},

/* ---------------------------------------------------------------- 7.2 ---- */
{ id:'m7-tu', module:'M7', nav:'Total unimodularity', title:'Total unimodularity',
  objective:'Define a totally unimodular matrix and test one square submatrix.',
  keywords:'totally unimodular determinant square submatrix zero plus minus one',
  src:'CH6 s.61', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 7 · Unimodularity'},
  {t:'title', text:'Total unimodularity'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.figF4('plain', {hi:['AD','CD'], ring:['C','D'], aria:'Rows C and D and arcs (A,D) and (C,D) form a 2 by 2 submatrix'}),
      caption:'Rows $C$ and $D$ with columns $(A,D)$ and $(C,D)$ give a $2\\times2$ submatrix of the incidence matrix.'}
  ], right:[
    {t:'note', kind:'def', head:'Totally unimodular', html:'A matrix is totally unimodular (TU) when every square submatrix has determinant $0$, $+1$ or $-1$. Every entry is then $0$, $+1$ or $-1$.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'One $2\\times2$ submatrix', tex:'\\det\\begin{pmatrix}0&1\\\\-1&-1\\end{pmatrix}=0\\cdot(-1)-1\\cdot(-1)=1'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A constraint row reads $4x_1+x_2\\le 2$.<div class="nsep"></div>Can the matrix that holds it be TU?',
        ask:{key:'m7-tu', choices:['Yes','No'], answer:1,
          why:'The entry $4$ is a $1\\times1$ submatrix with determinant $4$.'}}]}
  ]}
]},

{ id:'m7-tu-net', module:'M7', nav:'Network matrices are TU', title:'Network matrices are TU',
  objective:'See why an incidence matrix and a transportation matrix are totally unimodular.',
  keywords:'incidence matrix totally unimodular proof column one plus one minus transportation bipartite',
  src:'CH6 s.61', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 7 · Unimodularity'},
  {t:'title', text:'Network matrices are TU'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.bip(TP3, {cost:true, aria:'A transportation network: three sources, three sinks, seven links'}),
      caption:'A transportation network. Each arc $x_{ij}$ appears in one supply row and one demand row.'}
  ], right:[
    {t:'note', kind:'def', head:'Incidence matrix', html:'<ol class="steps"><li>A column with one nonzero: expand the determinant along it.</li><li>A column with none: the determinant is $0$.</li><li>Every column with $+1$ and $-1$: the rows add to $0$, so the determinant is $0$.</li></ol>Repeating this on the smaller submatrix is an induction on the size. Multiplying a row or a column by $-1$ only changes the sign of a determinant, so TU is kept.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Transportation and assignment', html:'Their matrices have two $1$s in each column, one in a supply row and one in a demand row. Multiplying the demand rows by $-1$ gives an incidence matrix, so they are TU.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Bounds $f_{ij}\\le u_{ij}$ add rows of an identity matrix under a TU matrix.<div class="nsep"></div>Is the stacked matrix TU?',
        ask:{key:'m7-tu-net', choices:['Yes','No'], answer:0,
          why:'An identity row has a single $1$. Expanding along it leaves a submatrix of the TU part.'}}]}
  ]}
]},

{ id:'m7-integral', module:'M7', nav:'Integral data, integral corners', title:'Integral data, integral corners',
  objective:'State when a network LP has an integral optimal corner.',
  keywords:'integrality theorem totally unimodular integral data corner simplex integer solution',
  src:'CH6 s.61, s.70', slide:true, steps:2, checks:[MCF(F4O(F4.arcs), {z:F4.z, flow:F4F(F4)}, {flow:false}, 'the flow network')],
  blocks:[
  {t:'eyebrow', text:'Module 7 · Unimodularity'},
  {t:'title', text:'Integral data, integral corners'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.figF4('f', {aria:'The least-cost flow of the network'}),
      caption:'The least-cost flow, of cost $54.8$. Every flow is a whole number, though three costs are not.'}
  ], right:[
    {t:'eq', key:true, result:true, label:'Key result · integrality', tex:'A\\ \\text{TU},\\ \\ \\mathbf b,\\boldsymbol\\ell,\\mathbf u\\ \\text{integral}\\;\\Rightarrow\\;\\text{every corner is integral}',
      note:'The simplex method stops at a corner, so the LP returns whole numbers. The costs need not be integral.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Why', tex:'Bf_B=b-\\textstyle\\sum_{\\text{fixed arcs}}A_{ij}f_{ij},\\qquad \\det B=\\pm1',
        note:'A corner sets some arcs at an integral bound and solves independent balance rows for the rest. $A_{ij}$ is the column of arc $(i,j)$. $B$ is a nonsingular submatrix of $A$, so $\\det B=\\pm1$. The right side is integral, so Cramer’s rule gives integers.'},
      {t:'note', kind:'warn', head:'Conditions', html:'Both parts are needed. Fractional data or one side constraint can give a fractional corner. With a tie, a point between two corners is also optimal.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'An assignment is solved as an LP with $0\\le x_{ij}\\le 1$ in place of $x_{ij}\\in\\{0,1\\}$.<div class="nsep"></div>Can the simplex method return $x_{ij}=1/2$?',
        ask:{key:'m7-integral', choices:['Yes','No'], answer:1,
          why:'The matrix is TU and every right side and bound is integral, so every corner is $0$ or $1$.'}}]}
  ]}
]},

{ id:'m7-side', module:'M7', nav:'Side constraints', title:'Side constraints',
  objective:'See how one side constraint removes the integrality guarantee.',
  keywords:'side constraint delay budget energy bandwidth fractional optimum wireless general linear program',
  src:'CH6 s.91', slide:true, steps:3,
  checks:[{label:'two links with a delay budget', model:{sense:'min', c:[1,3], cons:[{a:[1,1], rel:'=', b:1}, {a:[4,1], rel:'<=', b:2}]},
    ans:{x:['1/3','2/3'], z:'7/3'}, text:{}}],
  blocks:[
  {t:'eyebrow', text:'Module 7 · Unimodularity'},
  {t:'title', text:'Side constraints'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.figSide({x:['1/3','2/3'], aria:'One unit split over two links: one third and two thirds'}),
      caption:'One unit must go from $s$ to $t$. The cheap link is slow. A delay budget of $2$ splits the unit over both links.'}
  ], right:[
    {t:'eq', label:'Model with a side constraint', tex:'\\begin{aligned}\\min\\ z&=x_1+3x_2\\\\x_1+x_2&=1\\\\4x_1+x_2&\\le 2\\end{aligned}'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'ok', head:'Solution', html:'The budget row gives $4x_1+(1-x_1)\\le 2$, so $x_1\\le 1/3$. The cost is $3-2x_1$, so $x_1$ takes its largest value. The optimum is $(x_1,x_2)=(1/3,2/3)$ with $z^{*}=7/3$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'warn', head:'In wireless networks', html:'Energy budgets, bandwidth and delay limits are side constraints. The model is then a general LP, or a MIP when the flows must be whole.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'def', head:'Given', html:'The traffic cannot be split, so $x_1,x_2\\in\\{0,1\\}$.<div class="nsep"></div>What is the least cost?',
        ask:{key:'m7-side', choices:['$7/3$','$3$','$1$'], answer:1,
          why:'$x_1=1$ breaks the budget, $4>2$. Only $x_2=1$ is left, with cost $3$.'}}]}
  ]}
]},

{ id:'m7-ex-tu', module:'M7', nav:'Worked example · fractional data', title:'Worked example: fractional data',
  objective:'See a fractional optimum when one bound is not an integer.',
  keywords:'worked example fractional lower bound non-integral data unimodular optimum half',
  src:'CH6 s.61', slide:true, steps:3,
  checks:[MCF(F4O(F4H), {z:F4.half.z, flow:F4F(F4.half)}, {flow:false}, 'lower bound of (B,D) set to 4.5')],
  blocks:[
  {t:'eyebrow', text:'Module 7 · Worked example'},
  {t:'title', text:'Worked example: fractional data'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.figF4('f', {f:F4.half.opt, x:F4.half.xopt, aria:'The least-cost flow when arc (B,D) must carry at least 4.5'}),
      caption:'The same network with $\\ell_{BD}=4.5$. Five flows now end in a half.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'The lower bound $\\ell_{BD}$ is raised from $4$ to $4.5$.<div class="nsep"></div>Find the least-cost flow. Is it integral?',
      ask:{key:'m7-ex-tu', q:'Is the matrix still TU?', choices:['Yes','No'], answer:0,
        why:'Only a bound changed. The matrix is the same incidence matrix.'}},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'ok', head:'Solution', html:'The route costs do not change. The route via $C$ costs $5.5$, the direct arc $7.5$, the route via $B$ $8.7$. So $B$ carries only its bound, $f_{AB}=f_{BD}=4.5$. The route via $C$ carries the rest, $f_{CD}=8-4.5=3.5$. A unit sold at $C$ costs $5$ at $A$ and earns $6$, so $f_{AC}=6$ and $f_{C\\to}=6-3.5=2.5$.'},
      {t:'eq', tex:'z^{*}=4.5(8.7)+3.5(5.5)+2.5(-1)=39.15+19.25-2.5=55.9'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Check', html:'At $D$: $0+4.5+3.5=8$. At $C$: $6-3.5=2.5\\le4$. At $A$: $4.5+6+0=10.5\\le12$.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'err', head:'Common error', html:'Expecting an integral optimum from TU alone. The data $\\mathbf b$, $\\boldsymbol\\ell$, $\\mathbf u$ must be integral too.'}]}
  ]}
]},

/* ---------------------------------------------------------------- 7.3 ---- */
{ id:'m7-transport', module:'M7', nav:'The transportation problem', title:'The transportation problem',
  objective:'Write the transportation problem with supply and demand rows.',
  keywords:'transportation problem supply demand sources sinks shipping cost compact form spare supply',
  src:'CH6 s.62–67', slide:true, steps:3, blocks:[
  {t:'eyebrow', text:'Module 7 · Three classics'},
  {t:'title', text:'The transportation problem'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.bip(TP3, {cost:true, aria:'Three gateways, three cells, a unit cost on each of seven links'}),
      caption:'Three gateways serve three cells. Every arc runs from a source to a sink and carries its unit cost. Gateway $A$ has no link to $F$, and $C$ none to $D$.'}
  ], right:[
    {t:'note', kind:'def', head:'Transportation problem', html:'Source $i$ holds $s_i$ units and sink $j$ needs $d_j$. Find the amounts $x_{ij}$ that meet every demand at least cost.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Model', tex:'\\begin{aligned}\\min\\ z&=\\sum_{i}\\sum_{j}c_{ij}x_{ij}\\\\\\sum_{j}x_{ij}&\\le s_i\\quad\\text{for each source } i\\\\\\sum_{i}x_{ij}&=d_j\\quad\\text{for each sink } j\\end{aligned}'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'warn', head:'Supply check', html:'A plan needs $\\sum_i s_i\\ge\\sum_j d_j$. Here $11\\ge9$. This is not enough: a sink with no arc from a source with spare supply stays short.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'def', head:'Given', html:'The supplies are $5$, $3$ and $3$. The demands are $3$, $3$ and $3$.<div class="nsep"></div>How must each supply row hold?',
        ask:{key:'m7-transport', choices:['With equality','As $\\le$, with slack'], answer:1,
          why:'Total supply $11$ exceeds total demand $9$, so $2$ units stay at the gateways.'}}]}
  ]}
]},

{ id:'m7-ex-transport', module:'M7', nav:'Worked example · a transportation plan (1/3)', title:'Worked example: a transportation plan (1/3)',
  objective:'Write the linear program of a transportation problem with spare supply.',
  keywords:'worked example transportation model variables supply rows demand rows spare supply',
  src:'CH6 s.64–68', slide:true, steps:3, checks:[TP(TP3, {z:TP3.z}, {z:false})],
  blocks:[
  {t:'eyebrow', text:'Module 7 · Worked example'},
  {t:'title', text:'Worked example: a transportation plan (1/3)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.bip(TP3, {cost:true, aria:'Three gateways, three cells and the cost of each link'}),
      caption:'Each link carries its cost per unit. $A$ has no link to $F$, and $C$ has none to $D$.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'Gateways $A$, $B$, $C$ hold $5$, $3$, $3$ units. Cells $D$, $E$, $F$ need $3$ each.<div class="nsep"></div>Write the LP.',
      ask:{key:'m7-ex-transport', q:'How many variables does the LP have?', choices:['$7$','$9$'], answer:0,
        why:'One $x_{ij}$ per link. Two of the $3\\cdot3=9$ pairs have no link.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 1 · the cost', tex:'\\min\\ z=3x_{AD}+x_{AE}+4x_{BD}+2x_{BE}+4x_{BF}+3x_{CE}+3x_{CF}',
        note:'One term per link: cost per unit times the amount on that link.'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Step 2 · supply and demand rows', tex:'\\begin{aligned}x_{AD}+x_{AE}&\\le5 &\\quad x_{AD}+x_{BD}&=3\\\\x_{BD}+x_{BE}+x_{BF}&\\le3 &\\quad x_{AE}+x_{BE}+x_{CE}&=3\\\\x_{CE}+x_{CF}&\\le3 &\\quad x_{BF}+x_{CF}&=3\\end{aligned}',
        note:'Supply $5+3+3=11$ is more than demand $9$, so a supply row is $\\le$. A demand row is $=$. All $x_{ij}\\ge0$.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'err', head:'Common error', html:'Writing the supply rows as equalities. Supply $11$ cannot equal demand $9$, so no plan is feasible.'}]}
  ]}
]},

{ id:'m7-ex-transport-plan', module:'M7', nav:'Worked example · a transportation plan (2/3)', title:'Worked example: a transportation plan (2/3)',
  objective:'Build a plan by filling the cheapest open link first and find its cost.',
  keywords:'worked example transportation least cost first plan cost 22 spare supply',
  src:'CH6 s.64–68', slide:true, steps:2, checks:[TP(TP3, {z:TP3.z}, {})],
  blocks:[
  {t:'eyebrow', text:'Module 7 · Worked example'},
  {t:'title', text:'Worked example: a transportation plan (2/3)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.bip(TP3, {x:TP3.x, aria:'The plan: four links used'}),
      caption:'The plan. Four links are used, thick and labelled with their amount. Dashed links carry nothing.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'The costs per unit are $1$ on $AE$, $2$ on $BE$, $3$ on $AD$, $CE$, $CF$, and $4$ on $BD$, $BF$.<div class="nsep"></div>Which link is filled first?',
      ask:{key:'m7-ex-transport-plan', choices:['$AE$','$AD$','$CF$'], answer:0,
        why:'$AE$ has the lowest cost, $1$ per unit.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 3 · cheapest open link first', tex:'\\begin{aligned}AE\\ (1)&:\\ x_{AE}=\\min(5,3)=3\\\\AD\\ (3)&:\\ x_{AD}=\\min(5-3,3)=2\\\\CF\\ (3)&:\\ x_{CF}=\\min(3,3)=3\\\\BD\\ (4)&:\\ x_{BD}=\\min(3,3-2)=1\\end{aligned}',
        note:'Take the links in order of cost. Each gets the smaller of what its gateway has left and what its cell still needs. $BE$, $CE$ and $BF$ get $0$: their cell is already full.'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Solution · the cost', tex:'z=3(2)+1(3)+4(1)+3(3)=22',
        note:'Plan $x_{AD}=2$, $x_{AE}=3$, $x_{BD}=1$, $x_{CF}=3$. Gateway $B$ keeps $3-1=2$ units. The next part shows that no plan is cheaper.'}]}
  ]}
]},

{ id:'m7-ex-transport-b', module:'M7', nav:'Worked example · a transportation plan (3/3)', title:'Worked example: a transportation plan (3/3)',
  objective:'Check a transportation plan by moving one unit onto each unused link.',
  keywords:'worked example cycle test stepping stone unused link cost change tie second optimal plan',
  src:'CH6 s.68', slide:true, steps:3, blocks:[
  {t:'eyebrow', text:'Module 7 · Worked example'},
  {t:'title', text:'Worked example: a transportation plan (3/3)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, frames:{labels:['use $x_{BE}$','use $x_{BF}$','use $x_{CE}$']},
      svg:v=>{ const k = Math.round(v ? v.frame : 0);
        const H = [[[1,1],[0,1],[0,0],[1,0]], [[1,2],[2,2]], [[2,1],[0,1],[0,0],[1,0],[1,2],[2,2]]][k];
        return NET.bip(TP3, {x:TP3.x, hi:H, aria:'The links a unit moves along when an unused link is used'}); },
      caption:'A unit put on an unused link must come off another link into the same sink. The links that change are in the iterate colour.'}
  ], right:[
    {t:'note', kind:'def', head:'Cycle test', html:'Put one unit on an unused link. Keep every demand met and every supply within its limit. Add the costs with $+$ for a unit on and $-$ for a unit off.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Solution · the three unused links', tex:'\\begin{aligned}BE&:\\ +2-1+3-4=0\\\\BF&:\\ +4-3=1\\\\CE&:\\ +3-1+3-4+4-3=2\\end{aligned}',
        note:'$BE$ takes a unit off $AE$, so $A$ moves it to $D$ and $B$ sends one less to $D$. $BF$ uses the spare supply of $B$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'ok', head:'Result', html:'No move lowers the cost, so $z^{*}=22$ is optimal. The move onto $BE$ costs $0$. It gives a second optimal plan: $x_{AD}=3$, $x_{AE}=2$, $x_{BE}=1$, $x_{CF}=3$.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'def', head:'Given', html:'A cycle cost of $0$ is found for an unused link.<div class="nsep"></div>What does it say?',
        ask:{key:'m7-ex-transport-b', choices:['The plan can be improved','Another plan costs the same'], answer:1,
          why:'Moving units around that cycle leaves the cost at $22$, so the optimum is not unique.'}}]}
  ]}
]},

{ id:'m7-assign', module:'M7', nav:'The assignment problem', title:'The assignment problem',
  objective:'Write the assignment problem as a transportation problem with unit supplies.',
  keywords:'assignment problem one to one binary transmitter channel not allowed relaxation',
  src:'CH6 s.69–73', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 7 · Three classics'},
  {t:'title', text:'The assignment problem'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.bip(A44, {h:360, aria:'Four transmitters and four channels, twelve allowed pairs'}),
      caption:'Four transmitters and four channels. Four pairs are not allowed, so those arcs are absent. The table gives the interference cost of each pair.'},
    {t:'body', html:costTab()}
  ], right:[
    {t:'eq', label:'Model', tex:'\\begin{aligned}\\min\\ z&=\\sum_{i}\\sum_{j}c_{ij}x_{ij}\\\\\\sum_{j}x_{ij}&=1\\quad\\text{for each } i\\\\\\sum_{i}x_{ij}&=1\\quad\\text{for each } j\\end{aligned}',
      note:'$x_{ij}=1$ assigns $i$ to $j$. It is a transportation problem with every supply and demand equal to $1$.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'No integer program needed', html:'Replace $x_{ij}\\in\\{0,1\\}$ by $0\\le x_{ij}\\le1$. The matrix is TU and the data are integral, so the LP corner is already $0$ or $1$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Transmitter $A$ may not use channel $1$.<div class="nsep"></div>How is that written in the model?',
        ask:{key:'m7-assign', choices:['Leave out the variable $x_{A1}$','Set $c_{A1}=0$'], answer:0,
          why:'With no arc from $A$ to $1$, no plan can use it.'}}]}
  ]}
]},

{ id:'m7-ex-assign', module:'M7', nav:'Worked example · an assignment (1/2)', title:'Worked example: an assignment (1/2)',
  objective:'Write the rows of a four-by-four assignment and list every allowed assignment with its cost.',
  keywords:'worked example assignment rows permutation enumeration allowed pairs cost',
  src:'CH6 s.72–74', slide:true, steps:2, checks:[ASG(A44, {z:A44.z})],
  blocks:[
  {t:'eyebrow', text:'Module 7 · Worked example'},
  {t:'title', text:'Worked example: an assignment (1/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.bip(A44, {h:380, aria:'Four transmitters, four channels and an arc for each allowed pair'}),
      caption:'Each arc is an allowed pair. Four pairs are not allowed, so they have no arc and no variable.'},
    {t:'reveal', at:2, items:[
      {t:'body', html:asgTab()}]}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'Costs $A$: $\\text{–},9,7,13$. $B$: $16,13,8,\\text{–}$. $C$: $10,\\text{–},6,15$. $D$: $11,\\text{–},13,17$.<div class="nsep"></div>Find an assignment of least cost.',
      ask:{key:'m7-ex-assign', q:'How many variables does the LP have?', choices:['$12$','$16$'], answer:0,
        why:'One $x_{ij}$ per allowed pair: $16-4=12$.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 1 · one row per transmitter and per channel', tex:'\\begin{aligned}A&:\\ x_{A2}+x_{A3}+x_{A4}=1 & 1&:\\ x_{B1}+x_{C1}+x_{D1}=1\\\\B&:\\ x_{B1}+x_{B2}+x_{B3}=1 & 2&:\\ x_{A2}+x_{B2}=1\\\\C&:\\ x_{C1}+x_{C3}+x_{C4}=1 & 3&:\\ x_{A3}+x_{B3}+x_{C3}+x_{D3}=1\\\\D&:\\ x_{D1}+x_{D3}+x_{D4}=1 & 4&:\\ x_{A4}+x_{C4}+x_{D4}=1\\end{aligned}',
        note:'A pair that is not allowed has no variable. The objective adds $c_{ij}x_{ij}$ over the $12$ allowed pairs.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Step 2 · list the allowed assignments', html:'Only $A$ and $B$ may use channel $2$, so one of them takes it. Try each channel for the other three in turn. Eight of the $4!=24$ assignments use only allowed pairs. The table gives each with its cost.'}]}
  ]}
]},

{ id:'m7-ex-assign-b', module:'M7', nav:'Worked example · an assignment (2/2)', title:'Worked example: an assignment (2/2)',
  objective:'Read the least-cost assignments from the list and check them against the LP.',
  keywords:'worked example assignment two optima cost 43 LP relaxation integral greedy conflict',
  src:'CH6 s.72–74', slide:true, steps:3, checks:[ASG(A44, {z:A44.z})],
  blocks:[
  {t:'eyebrow', text:'Module 7 · Worked example'},
  {t:'title', text:'Worked example: an assignment (2/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.bip(A44, {h:380, x:[[0,0,0,1],[0,1,0,0],[0,0,1,0],[1,0,0,0]], xfmt:() => null, aria:'An optimal assignment: A to 4, B to 2, C to 3, D to 1'}),
      caption:'An optimal assignment: $A\\to4$, $B\\to2$, $C\\to3$, $D\\to1$. Each used arc carries exactly one unit.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'Each transmitter takes its cheapest channel: $A\\to3$, $B\\to3$, $C\\to3$, $D\\to1$.<div class="nsep"></div>Is that an assignment?',
      ask:{key:'m7-ex-assign-b', choices:['Yes','No'], answer:1,
        why:'$A$, $B$ and $C$ all take channel $3$, which breaks the row of channel $3$.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Solution · two optima', tex:'\\begin{aligned}A4,\\ B2,\\ C3,\\ D1&:\\ 13+13+6+11=43\\\\A2,\\ B3,\\ C4,\\ D1&:\\ 9+8+15+11=43\\end{aligned}',
        note:'These are the two cheapest rows of the list. Every other allowed assignment costs $44$ or more.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Check · the LP', html:'An LP solver returns $x_{A4}=x_{B2}=x_{C3}=x_{D1}=1$ and $z^{*}=43$: the first optimum. The matrix is TU, so the LP corner is already $0$ or $1$.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'err', head:'Common error', html:'Giving each transmitter its cheapest channel. Two transmitters may then share a channel.'}]}
  ]}
]},

{ id:'m7-transship', module:'M7', nav:'The transshipment problem', title:'The transshipment problem',
  objective:'Write a network in which flow may pass through intermediate nodes.',
  keywords:'transshipment problem intermediate node router capacity balance minimum cost',
  src:'CH6 s.75–76', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 7 · Three classics'},
  {t:'title', text:'The transshipment problem'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.figTS8('uc', {ring:['D','E'], aria:'Three sources, two routers and three sinks. Each arc carries its capacity and cost'}),
      caption:'Sources $A$, $B$, $C$ feed sinks $F$, $G$, $H$ through routers $D$ and $E$. Each arc reads capacity, cost.'}
  ], right:[
    {t:'note', kind:'def', head:'Transshipment', html:'A transportation problem in which flow may pass through other nodes on the way. Arcs may carry a capacity.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Model', tex:'\\begin{aligned}\\min\\ z&=\\sum_{(i,j)}c_{ij}f_{ij}\\\\\\sum_{j}f_{ij}-\\sum_{k}f_{ki}&=b_i\\quad\\text{for each node } i\\\\0\\le f_{ij}&\\le u_{ij}\\end{aligned}'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Router $D$ has $b_D=0$, arcs in from $A$ and $B$, and arcs out to $F$ and $G$.<div class="nsep"></div>What kind of node is $D$?',
        ask:{key:'m7-transship', choices:['A sink','A node that only forwards flow'], answer:1,
          why:'With $b_D=0$, every unit that enters $D$ must leave it.'}}]}
  ]}
]},

{ id:'m7-ex-transship', module:'M7', nav:'Worked example · a transshipment network (1/3)', title:'Worked example: a transshipment network (1/3)',
  objective:'Write the balance row of every node of a transshipment network.',
  keywords:'worked example transshipment balance rows sources routers sinks capacity bounds',
  src:'CH6 s.77', slide:true, steps:2, checks:[MCF({nodes:nodesOf(TS8), arcs:TS8.arcs, b:TS8.b}, {z:TS8.z}, {z:false}, 'transshipment')],
  blocks:[
  {t:'eyebrow', text:'Module 7 · Worked example'},
  {t:'title', text:'Worked example: a transshipment network (1/3)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.figTS8('uc', {ring:['D','E'], aria:'Three sources, two routers and three sinks. Each arc carries its capacity and cost'}),
      caption:'Each arc carries its capacity and its cost per unit. The routers $D$ and $E$ are ringed.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'Supplies $20$, $25$, $15$ at $A$, $B$, $C$. Demands $10$, $20$, $30$ at $F$, $G$, $H$. Capacities and costs on the arcs.<div class="nsep"></div>Find the flow of least cost.',
      ask:{key:'m7-ex-transship', q:'Must every supply leave its source?', choices:['Yes','No'], answer:0,
        why:'Supply $20+25+15=60$ equals demand $10+20+30=60$.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 1 · sources and routers', tex:'\\begin{aligned}A&:\\ f_{AB}+f_{AD}+f_{AF}=20\\\\B&:\\ f_{BD}+f_{BE}-f_{AB}=25\\\\C&:\\ f_{CE}+f_{CH}=15\\\\D&:\\ f_{DF}+f_{DG}-f_{AD}-f_{BD}=0\\\\E&:\\ f_{EG}+f_{EH}-f_{BE}-f_{CE}=0\\end{aligned}',
        note:'Outflow minus inflow $=b_i$: the supply at a source, $0$ at a router, minus the demand at a sink.'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Step 2 · sinks and bounds', tex:'\\begin{aligned}F&:\\ -f_{AF}-f_{DF}-f_{GF}=-10\\\\G&:\\ f_{GF}-f_{DG}-f_{EG}=-20\\\\H&:\\ -f_{CH}-f_{EH}=-30\\\\0&\\le f_{ij}\\le u_{ij}\\end{aligned}'}]}
  ]}
]},

{ id:'m7-ex-transship-b', module:'M7', nav:'Worked example · a transshipment network (2/3)', title:'Worked example: a transshipment network (2/3)',
  objective:'Read the least-cost flow, add up its cost and check the flow at every node.',
  keywords:'worked example transshipment optimal flow 325 conservation capacity tie check',
  src:'CH6 s.77', slide:true, steps:3, checks:[MCF({nodes:nodesOf(TS8), arcs:TS8.arcs, b:TS8.b}, {z:TS8.z}, {}, 'transshipment')],
  blocks:[
  {t:'eyebrow', text:'Module 7 · Worked example'},
  {t:'title', text:'Worked example: a transshipment network (2/3)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.figTS8('f', {aria:'An optimal flow of the transshipment network'}),
      caption:'An optimal flow. Seven arcs carry flow, labelled with their amount. Dashed arcs carry none.'},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Check', html:'$D$: in $20+10$, out $10+20$. $E$: in $15$, out $15$. $H$: in $15+15=30$. Route $C\\to E\\to H$ costs $2+3=5$, the same as $(C,H)$, so up to $5$ units may move there at cost $325$.'}]}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'Arc $(C,H)$ costs $5$. Route $C\\to E\\to H$ costs $2+3$.<div class="nsep"></div>Which is cheaper per unit?',
      ask:{key:'m7-ex-transship-b', choices:['$(C,H)$','$C\\to E\\to H$','They cost the same'], answer:2,
        why:'$2+3=5$. Units may move between them without changing the cost.'}},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'ok', head:'Solution', html:'The least-cost flow is $f_{AD}=20$, $f_{BD}=10$, $f_{BE}=15$, $f_{CH}=15$, $f_{DF}=10$, $f_{DG}=20$, $f_{EH}=15$.'},
      {t:'eq', tex:'\\begin{aligned}z^{*}&=3(20)+2(10)+3(15)+5(15)+2(10)+3(20)+3(15)\\\\&=60+20+45+75+20+60+45=325\\end{aligned}'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'err', head:'Common error', html:'Leaving the routers out of the model. A router gets the balance row outflow $-$ inflow $=0$.'}]}
  ]}
]},

{ id:'m7-ex-transship-c', module:'M7', nav:'Worked example · a transshipment network (3/3)', title:'Worked example: a transshipment network (3/3)',
  objective:'Show with node prices that no flow costs less than 325.',
  keywords:'worked example transshipment lower bound node price balance row optimal 325 370',
  src:'CH6 s.77', slide:true, steps:3, blocks:[
  {t:'eyebrow', text:'Module 7 · Worked example'},
  {t:'title', text:'Worked example: a transshipment network (3/3)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.figTS8('f', {aria:'The optimal flow of the transshipment network'}),
      caption:'The flow of the last scene. Arcs $AD$, $BD$ and $BE$ are full.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'Node prices for $A$ to $H$: $\\pi=(4,3,1,0,-1,-2,-3,-4)$.<div class="nsep"></div>What is $\\sum_v\\pi_v b_v$?',
      ask:{key:'m7-ex-transship-c', choices:['$370$','$325$','$0$'], answer:0,
        why:'$4(20)+3(25)+1(15)-2(-10)-3(-20)-4(-30)=370$.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 1', tex:'\\sum_v\\pi_v(\\text{out}_v-\\text{in}_v)=\\sum_{(i,j)}(\\pi_i-\\pi_j)f_{ij}=370',
        note:'Arc $(i,j)$ appears in rows $i$ and $j$.'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Step 2', tex:'z=370+\\sum_{(i,j)}(w_{ij}-\\pi_i+\\pi_j)f_{ij}',
        note:'Subtract Step 1 from $z$. The bracket is $0$ except $-1$ on $AD$, $BD$, $BE$ and $2$ on $GF$.'}]},
    {t:'reveal', at:3, items:[
      {t:'eq', label:'Step 3', tex:'\\begin{aligned}z&=370-f_{AD}-f_{BD}-f_{BE}+2f_{GF}\\\\&\\ge370-20-10-15=325\\end{aligned}',
        note:'Use $f\\le$ capacity and $f_{GF}\\ge0$. The flow shown reaches $325$, so it is optimal.'}]}
  ]}
]},

/* ---------------------------------------------------------------- 7.4 ---- */
{ id:'m7-sp-lp', module:'M7', nav:'The shortest route as an LP', title:'The shortest route as an LP',
  objective:'Write the shortest-route problem as a minimum-cost flow of one unit.',
  keywords:'shortest route linear program one unit flow source sink grid dijkstra minimum cost',
  src:'CH6 s.78–80', slide:true, steps:2, checks:[SPG({len:GR.len, path:GR.route})],
  blocks:[
  {t:'eyebrow', text:'Module 7 · Network problems as LPs'},
  {t:'title', text:'The shortest route as an LP'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.figGrid({set:'W1', route:GR.route,
      tags:[{node:'1', label:'b=1', dx:-2, dy:-30}, {node:'25', label:'b={-1}', dx:0, dy:52}], aria:'One unit leaves node 1 and enters node 25 along the shortest route'}),
      caption:'A grid of $25$ routers. Each line is a pair of opposite arcs with the same delay. One unit leaves $1$ and enters $25$.'}
  ], right:[
    {t:'eq', label:'Model', tex:'\\begin{aligned}\\min\\ z&=\\sum_{(i,j)}w_{ij}f_{ij}\\\\\\sum_{j}f_{vj}-\\sum_{i}f_{iv}&=\\begin{cases}1&v=1\\\\-1&v=25\\\\0&\\text{otherwise}\\end{cases}\\end{aligned}'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Solution', tex:'z^{*}=2+5+3+8+1+3+4+5=31',
        note:'$f=1$ on $1\\to2\\to3\\to4\\to9\\to10\\to15\\to20\\to25$. No other route has length $31$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The constraint matrix is an incidence matrix, and the right side holds $1$, $-1$ and $0$.<div class="nsep"></div>Can an optimal corner send $1/2$ on two routes?',
        ask:{key:'m7-sp-lp', choices:['Yes','No'], answer:1,
          why:'The matrix is TU and the data are integral, so every corner is integral.'}}]}
  ]}
]},

{ id:'m7-ex-sp', module:'M7', nav:'Worked example · shortest distances', title:'Worked example: shortest distances',
  objective:'Check the shortest route by labelling every node with its distance from node 1.',
  keywords:'worked example shortest distance label dijkstra neighbour delay check route 31',
  src:'CH6 s.78–80', slide:true, steps:3, blocks:[
  {t:'eyebrow', text:'Module 7 · Worked example'},
  {t:'title', text:'Worked example: shortest distances'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.figGrid({set:'W1', route:GR.route, aria:'The shortest route from node 1 to node 25 and the delay of every link'}),
      caption:'The shortest route from node $1$ to node $25$, with the delay of every link.'},
    {t:'reveal', at:1, items:[
      {t:'body', html:distTab()}]}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'The grid delays and a route of length $31$.<div class="nsep"></div>Show that no route is shorter.',
      ask:{key:'m7-ex-sp', q:'Which neighbour sets $d_{25}$?', choices:['Node $20$','Node $24$'], answer:0,
        why:'$d_{20}+5=26+5=31$ is less than $d_{24}+4=35+4=39$.'}},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Method · labels $k{:}\\,d_k$', html:'$d_k$ is the shortest distance from node $1$ to node $k$. Start with $d_1=0$. Each other label is the least neighbour label plus the link delay. Route nodes are in bold in the table.'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Solution · the last two labels', tex:'\\begin{aligned}d_{20}&=\\min(22+4,\\ 31+6)=26\\\\d_{25}&=\\min(26+5,\\ 35+4)=31\\end{aligned}',
        note:'Check: $d_{25}$ equals the route length $31$, so no route is shorter.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'err', head:'Common error', html:'Keeping the first route that reaches node $25$. The route through $6$, $7$, $8$, $9$, $14$, $19$ and $24$ costs $46$.'}]}
  ]}
]},

{ id:'m7-mf-lp', module:'M7', nav:'The maximum flow as an LP', title:'The maximum flow as an LP',
  objective:'Write the maximum-flow problem as an LP with a flow value F.',
  keywords:'maximum flow linear program value F capacity balance grid ford fulkerson',
  src:'CH6 s.85–87', slide:true, steps:2, checks:[MFG()],
  blocks:[
  {t:'eyebrow', text:'Module 7 · Network problems as LPs'},
  {t:'title', text:'The maximum flow as an LP'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.figGrid({set:'W2', flow:GR.flow, aria:'An optimal flow of value 9 from node 1 to node 25 on the grid'}),
      caption:'The grid with link capacities in Gb/s, each line two opposite arcs. A flow arc reads $f/u$, and thick arcs are full.'}
  ], right:[
    {t:'eq', label:'Model', tex:'\\begin{aligned}\\max\\ &F\\\\\\sum_{j}f_{vj}-\\sum_{i}f_{iv}&=\\begin{cases}F&v=1\\\\-F&v=25\\\\0&\\text{otherwise}\\end{cases}\\\\0\\le f_{ij}&\\le u_{ij}\\end{aligned}'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'ok', head:'Solution', html:'$F^{*}=9$. The flow drawn sends $6$ along $(1,2)$ and $3$ along $(1,6)$. Many other flows also reach $9$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'$F$ is a variable, and it moves to the left side of the balance rows.<div class="nsep"></div>What is the column of $F$?',
        ask:{key:'m7-mf-lp', choices:['$-1$ at $1$, $+1$ at $25$','$+1$ at $1$ and at $25$'], answer:0,
          why:'Row $1$ reads $\\text{out}-\\text{in}-F=0$ and row $25$ reads $\\text{out}-\\text{in}+F=0$.'}}]}
  ]}
]},

{ id:'m7-ex-mf', module:'M7', nav:'Worked example · a maximum flow LP (1/2)', title:'Worked example: a maximum flow LP (1/2)',
  objective:'Write the maximum-flow LP of the grid.',
  keywords:'worked example maximum flow linear program variables balance rows grid',
  src:'CH6 s.86–87', slide:true, steps:1, blocks:[
  {t:'eyebrow', text:'Module 7 · Worked example'},
  {t:'title', text:'Worked example: a maximum flow LP (1/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.figGrid({set:'W2', flow:GR.flow, cut:cutG, lab:{'1-6':{at:0.3}}, aria:'An optimal flow of value 9 and the cut that proves it'}),
      caption:'An optimal flow of value $9$, and the cut $X=\\{1\\}$. Both arcs out of node $1$ are full.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'The grid of $40$ links with capacities $u_{ij}$, each link two opposite arcs.<div class="nsep"></div>Write the LP.',
      ask:{key:'m7-ex-mf', q:'How many variables does the LP have?', choices:['$41$','$81$'], answer:1,
        why:'Two arcs per link give $80$ arc flows, and $F$ is one more.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Solution · balance rows at $1$, $2$ and $25$', tex:'\\begin{aligned}1&:\\ f_{1,2}+f_{1,6}-f_{2,1}-f_{6,1}=F\\\\2&:\\ f_{2,1}+f_{2,3}+f_{2,7}-f_{1,2}-f_{3,2}-f_{7,2}=0\\\\25&:\\ f_{25,20}+f_{25,24}-f_{20,25}-f_{24,25}=-F\\end{aligned}'}]},
  ]}
]},

{ id:'m7-ex-mf-b', module:'M7', nav:'Worked example · a maximum flow LP (2/2)', title:'Worked example: a maximum flow LP (2/2)',
  objective:'Build a flow of value 9 route by route and prove with a cut that no flow is larger.',
  keywords:'worked example maximum flow route bottleneck augmenting cut certificate 9 grid',
  src:'CH6 s.86–87', slide:true, steps:3, blocks:[
  {t:'eyebrow', text:'Module 7 · Worked example'},
  {t:'title', text:'Worked example: a maximum flow LP (2/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.figGrid({set:'W2', flow:GR.flow, cut:cutG, lab:{'1-6':{at:0.3}}, aria:'An optimal flow of value 9 and the cut that proves it'}),
      caption:'The flow of the seven routes, of value $9$, and the cut $X=\\{1\\}$.'},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'def', head:'Check', html:'The cut $X=\\{1\\}$ holds $u_{1,2}+u_{1,6}=6+3=9$. No flow exceeds a cut, so $9$ is the maximum.'}]}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'Send flow one route at a time. A route carries the least capacity left on its arcs.<div class="nsep"></div>What does the route $1,2,3,4,5,10,15,20,25$ carry first?',
      ask:{key:'m7-ex-mf-b', choices:['$1$','$2$','$5$'], answer:0,
        why:'Arc $(5,10)$ has capacity $1$, the least on the route.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 1 · seven routes', tex:'\\begin{aligned}1,2,3,4,5,10,15,20,25&:\\ \\ 1\\ \\ (5,10)\\\\1,2,3,8,13,14,15,20,25&:\\ \\ 3\\ \\ (15,20)\\\\1,2,3,8,13,14,19,20,25&:\\ \\ 1\\ \\ (13,14)\\\\1,2,7,8,13,18,19,24,25&:\\ \\ 1\\ \\ (1,2)\\\\1,6,11,12,17,18,19,24,25&:\\ \\ 1\\ \\ (19,24)\\\\1,6,11,12,17,22,23,24,25&:\\ \\ 1\\ \\ (12,17)\\\\1,6,11,16,17,22,23,24,25&:\\ \\ 1\\ \\ (1,6)\\end{aligned}',
        note:'Each line gives the route, the amount it carries and an arc it fills.'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Solution', tex:'F^{*}=1+3+1+1+1+1+1=9',
        note:'Arcs $(1,2)$ and $(1,6)$ are now full, so no route can leave node $1$.'}]},
  ]}
]},

{ id:'m7-cut-lp', module:'M7', nav:'The minimum cut as a program', title:'The minimum cut as a program',
  objective:'Write the minimum cut with a side variable per node and a cut variable per arc.',
  keywords:'minimum cut integer program binary node side arc cut variable relaxation unimodular grid',
  src:'CH6 s.88–90', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 7 · Network problems as LPs'},
  {t:'title', text:'The minimum cut as a program'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.figGrid({set:'W2', cut:cutG, lab:{'1-6':{at:0.3}}, ring:['1'], aria:'A minimum cut around node 1 on the grid'}),
      caption:'A minimum cut of the grid, $X=\\{1\\}$. Its two arcs out add to $6+3=9$.'}
  ], right:[
    {t:'eq', label:'Model', tex:'\\begin{aligned}\\min\\ z&=\\sum_{(i,j)}u_{ij}x_{ij}\\\\x_{ij}&\\ge y_i-y_j\\\\y_1=1,\\ y_{25}&=0,\\quad x,y\\in\\{0,1\\}\\end{aligned}',
      note:'$y_v=1$ puts node $v$ on the side of node $1$. An arc from that side to the other must have $x_{ij}=1$.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'ok', head:'Solution', html:'$y_1=1$, every other $y_v=0$, and $x=1$ on $(1,2)$ and $(1,6)$. $z^{*}=9$, equal to the maximum flow. Two more cuts tie: arcs $(20,25),(24,25)$, and arcs $(19,24),(23,24),(20,25)$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'$y_1=1$ and $y_2=0$.<div class="nsep"></div>What must $x_{1,2}$ be?',
        ask:{key:'m7-cut-lp', choices:['$0$','$1$'], answer:1,
          why:'$x_{1,2}\\ge y_1-y_2=1$, and $x_{1,2}\\le1$.'}}]}
  ]}
]},

{ id:'m7-mst-milp', module:'M7', nav:'The spanning tree as a MILP', title:'The spanning tree as a MILP',
  objective:'Write the minimum spanning tree as a mixed-integer program with ordering variables.',
  keywords:'minimum spanning tree integer program arborescence root ordering variables MTZ subtour grid',
  src:'CH6 s.81–84', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 7 · Network problems as LPs'},
  {t:'title', text:'The spanning tree as a MILP'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.figGrid({set:'W2', tree:GR.tree, ring:['1'], aria:'A minimum spanning tree of the grid, rooted at node 1'}),
      caption:'A tree the program chooses, rooted at $1$, of weight $63$. Link $\\{21,22\\}$ of weight $9$ may replace $\\{16,21\\}$.'}
  ], right:[
    {t:'note', kind:'def', head:'Variables', html:'Each link $\\{i,j\\}$ gives two arcs. $x_{ij}=1$ makes $i$ the parent of $j$. Each node gets an order number $o_i$.'},
    {t:'note', kind:'warn', head:'A slower route to the tree', html:`Prim’s algorithm finds a tree of the same weight directly. The program shows how a tree is modelled.`},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Constraints, root $r$, $n$ nodes', tex:'\\begin{aligned}\\textstyle\\sum_{i}x_{iv}&=1\\quad v\\ne r,\\qquad \\textstyle\\sum_{i}x_{ir}=0\\\\o_i-o_j+n\\,x_{ij}&\\le n-1\\quad i,j\\ne r\\\\2\\le o_i&\\le n,\\quad x_{ij}\\in\\{0,1\\}\\end{aligned}',
        note:'Each node but the root has one parent, and the root has none. If $x_{ij}=1$, the order row gives $o_j\\ge o_i+1$. Around a cycle of $k$ arcs these rows add to $0\\ge k$, which is impossible. If $x_{ij}=0$, the row is slack, since $o_i-o_j\\le n-2$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The order rule has the coefficient $n=25$.<div class="nsep"></div>Does total unimodularity make the LP relaxation integral?',
        ask:{key:'m7-mst-milp', choices:['Yes','No'], answer:1,
          why:'An entry $25$ is not $0$ or $\\pm1$. The program is a MILP, solved by branch and bound.'}}]}
  ]}
]},

/* ---------------------------------------------------------------- 7.5 ---- */
{ id:'m7-quick', module:'M7', nav:'Quick check', title:'Quick check',
  objective:'Check the module ideas with six short predictions.',
  keywords:'quick check predict balance incidence unimodular transportation assignment side constraint',
  budget:'a set of six prediction cards. The questions carry no figure',
  slide:true, steps:0, blocks:[
  {t:'eyebrow', text:'Module 7 · Quick check'},
  {t:'title', text:'Quick check'},
  {t:'grid', cols:3, gap:'22px 20px', style:'flex:1;grid-auto-rows:1fr;padding-bottom:8px', items:[
    [{t:'note', kind:'def', head:'Sink', html:'A sink that receives $8$ units has',
      ask:{key:'m7-qc0', choices:['$b_i=-8$','$b_i=8$'], answer:0,
        why:'Outflow minus inflow is $0-8=-8$.'}}],
    [{t:'note', kind:'def', head:'Incidence column', html:'The column of an arc in the incidence matrix holds',
      ask:{key:'m7-qc1', choices:['one $+1$ and one $-1$','two $+1$'], answer:0,
        why:'$+1$ at its tail, where flow leaves, and $-1$ at its head.'}}],
    [{t:'note', kind:'def', head:'Integrality', html:'A TU matrix with $u_{ij}=2.5$ on one arc. The optimal corner is',
      ask:{key:'m7-qc2', choices:['always integral','possibly fractional'], answer:1,
        why:'Integral corners need integral $\\mathbf b$, $\\boldsymbol\\ell$ and $\\mathbf u$.'}}],
    [{t:'note', kind:'def', head:'Supply check', html:'Total supply is at least total demand. A feasible plan',
      ask:{key:'m7-qc3', choices:['always exists','may still not exist'], answer:1,
        why:'A missing arc can cut a sink off from the spare supply.'}}],
    [{t:'note', kind:'def', head:'Assignment', html:'A $4\\times4$ assignment LP with four pairs not allowed has',
      ask:{key:'m7-qc4', choices:['$12$ variables','$16$ variables'], answer:0,
        why:'One $x_{ij}$ for each allowed pair: $16-4=12$.'}}],
    [{t:'note', kind:'def', head:'Side constraint', html:'One delay row $4x_1+x_2\\le2$ is added to a flow LP. Integrality is',
      ask:{key:'m7-qc5', choices:['kept','no longer guaranteed'], answer:1,
        why:'The entry $4$ breaks total unimodularity.'}}]
  ]}
]},

{ id:'m7-synth', module:'M7', nav:'Summary', title:'Module 7 summary',
  objective:'Collect the results this module carries forward.',
  keywords:'summary network flow balance incidence unimodular transportation assignment transshipment recall',
  dark:true, steps:0, blocks:[
  {t:'eyebrow', text:'Module 7 · Summary'},
  {t:'title', text:'Module 7 summary'},
  {t:'raw', html:()=>RECALL.deck('m7', [
    {q:'What is the minimum-cost flow program?', glyph:GL.node,
     a:'One variable $f_{ij}$ per arc, $\\min\\sum c_{ij}f_{ij}$, a balance row per node and $\\ell_{ij}\\le f_{ij}\\le u_{ij}$ on every arc.'},
    {q:'How is a balance row written?', glyph:GL.node,
     a:'Outflow minus inflow equals $b_i$: positive at a source, negative at a sink, zero at a transshipment node.'},
    {q:'What is the node–arc incidence matrix?', glyph:GL.mat,
     a:'One row per node and one column per arc, with $+1$ at the tail and $-1$ at the head. Its rows add to zero.'},
    {q:'When is a matrix totally unimodular?', glyph:GL.mat,
     a:'<b>TU.</b> Every square submatrix has determinant $0$, $+1$ or $-1$. Incidence and transportation matrices are TU.'},
    {q:'When is the LP optimum of a network integral?', glyph:GL.mat,
     a:'When the matrix is TU and $\\mathbf b$, $\\boldsymbol\\ell$, $\\mathbf u$ are integral: every corner is integral, and the simplex method returns a corner.'},
    {q:'What can a side constraint do?', glyph:GL.side,
     a:'It can break total unimodularity. The optimum can then be fractional, as in the split $(1/3,2/3)$ under a delay budget.'},
    {q:'How is a transportation problem written?', glyph:GL.bip,
     a:'$\\min\\sum c_{ij}x_{ij}$ with $\\sum_j x_{ij}\\le s_i$ at each source and $\\sum_i x_{ij}=d_j$ at each sink.'},
    {q:'How is an assignment solved without an integer program?', glyph:GL.bip,
     a:'As a transportation problem with all supplies and demands $1$ and $0\\le x_{ij}\\le1$. Its corners are $0$ or $1$.'},
    {q:'How are shortest route and maximum flow written as LPs?', glyph:GL.node,
     a:'Shortest route: send one unit from $s$ to $t$ at least cost. Maximum flow: maximize $F$ with $b_s=F$, $b_t=-F$.'},
    {q:'Which network models need integer variables?', glyph:GL.cut,
     a:'The minimum cut can be relaxed to an LP. The spanning tree with ordering variables is a true MILP.'}
  ], {cols:2})}
]},

/* ---------------------------------------------------------------- lab ---- */
{ id:'m7-lab-transport', module:'M7', nav:'Laboratory {lab} · Transportation builder', title:'Laboratory {lab} · Transportation builder',
  objective:'Edit supplies, demands and costs, and see the constraint matrix and the integral optimum.',
  keywords:'laboratory transportation assignment builder supply demand cost constraint matrix integral optimum',
  slide:true, steps:0, blocks:[
  {t:'eyebrow', text:'Module 7 · Three classics'},
  {t:'title', text:'Laboratory {lab} · Transportation builder'},
  {t:'lab', id:'T7'}
]},

/* ---------------------------------------------------------------- code ---- */
{ id:'m7-code-flowlp', module:'M7', nav:'Code · Flow programs', title:'Flow programs in code',
  objective:'Write a minimum-cost flow program in PuLP from its arc labels and its incidence matrix.',
  keywords:'code python pulp minimum cost flow incidence matrix bounds balance',
  slide:true, steps:0, budget:'a code page: the program prints its own result', blocks:[
  {t:'eyebrow', text:'Module 7 · Flow programs in code'},
  {t:'title', text:'Flow programs in code'},
  {t:'raw', html:()=>CODEBANK.page('m7-code-flowlp')}
]},
{ id:'m7-code-tu', module:'M7', nav:'Code · Unimodularity', title:'Unimodularity in code',
  objective:'Test a matrix for total unimodularity and see a side constraint give a fractional optimum.',
  keywords:'code python totally unimodular determinant submatrix fractional side constraint',
  slide:true, steps:0, budget:'a code page: the program prints its own result', blocks:[
  {t:'eyebrow', text:'Module 7 · Unimodularity in code'},
  {t:'title', text:'Unimodularity in code'},
  {t:'raw', html:()=>CODEBANK.page('m7-code-tu')}
]},
{ id:'m7-code-transport', module:'M7', nav:'Code · Three classics', title:'Transportation, assignment and transshipment in code',
  objective:'Solve the transportation, assignment and transshipment examples in PuLP.',
  keywords:'code python pulp transportation assignment transshipment relaxation integral',
  slide:true, steps:0, budget:'a code page: the program prints its own result', blocks:[
  {t:'eyebrow', text:'Module 7 · Three classics in code'},
  {t:'title', text:'Transportation, assignment and transshipment in code'},
  {t:'raw', html:()=>CODEBANK.page('m7-code-transport')}
]},
{ id:'m7-code-classic', module:'M7', nav:'Code · Network problems as LPs', title:'Network problems as programs in code',
  objective:'Solve the shortest route, maximum flow, minimum cut and spanning tree of the grid as programs in PuLP.',
  keywords:'code python pulp shortest route maximum flow minimum cut spanning tree MTZ grid',
  slide:true, steps:0, budget:'a code page: the program prints its own result', blocks:[
  {t:'eyebrow', text:'Module 7 · Network problems in code'},
  {t:'title', text:'Network problems as programs in code'},
  {t:'raw', html:()=>CODEBANK.page('m7-code-classic')}
]}

];
window.SCENES_M7 = SC;
})();
