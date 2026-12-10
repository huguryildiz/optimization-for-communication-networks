/* ==========================================================================
   Module 7 — Network Flow Programming.

   A network problem written as a linear program: one flow variable on each
   arc, a balance equation at each node, bounds and a unit cost on each arc.
   The running network R5 (two gateways A and B, a hub C, two cells D and E)
   carries sections 7.1 and 7.2 and is the transshipment example of 7.3.
   Section 7.3 adds a transportation problem (T23) and an assignment (A33);
   section 7.4 writes the problems of Module 6 as linear programs on the
   graphs of Module 6 (NET6), and links back to the scenes that ran the
   algorithms instead of repeating them. All data lives in NET7
   (build/src/77_labs_m7.js).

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
const P = PLOT, NET = window.NET7, D = NET.DATA, R5 = D.R5, T23 = D.T23, A33 = D.A33;
const G6 = window.NET6.DATA, W6 = G6.W6, N6 = G6.N6, G7 = G6.G7, X4 = G6.X4;
const nodesOf = G => Object.keys(G.nodes);

/* a link to the scene where an algorithm was run */
const go = (id, txt) => `<button type="button" class="m7-go" data-act="goto" data-id="${id}">${txt}</button>`;

/* ---- the machine-readable side of a scene: verify/verify_m7.py ---------- */
const MCF = (G, ans, text, label) => ({label:label || 'min-cost flow', model:{kind:'mcf', nodes:nodesOf(G), arcs:G.arcs, b:G.b}, ans, text:text || {}});
const TP = (T, ans, text) => ({label:'transportation', model:{kind:'tp', src:T.src, dst:T.dst, s:T.s, d:T.d, c:T.c, srel:'<='}, ans, text:text || {}});
const ASG = (A, ans, text) => ({label:'assignment', model:{kind:'asg', src:A.src, dst:A.dst, c:A.c}, ans, text:text || {}});
const SP = (G, s, t, ans, text) => ({label:'shortest route', model:{kind:'sp', nodes:nodesOf(G), arcs:G.arcs, s, t, directed:true}, ans, text:text || {}});
const FLOW = (G, ans, text) => ({label:'maximum flow', model:{kind:'flow', nodes:nodesOf(G), arcs:G.arcs, s:'s', t:'t'}, ans, text:text || {}});
const MST = (G, ans, text) => ({label:'spanning tree', model:{kind:'mst', nodes:nodesOf(G), arcs:G.edges}, ans, text:text || {}});

/* the R5 flow with the capacity of (C,E) cut to 3.5: non-integral data */
const R5H = Object.assign({}, R5, {arcs:R5.arcs.map(a => a[0] + a[1] === 'CE' ? ['C','E',0,3.5,2] : a)});
const F5H = {AC:5.5, AD:0.5, BC:3, BE:1, CD:5, CE:3.5, DE:0.5};

/* ---- tables --------------------------------------------------------------- */
/* a transportation table: costs in the cells, supplies at the right, demands
   below; with a plan x, the amount sent is written after the cost */
function tpTab(T, x){
  const n = T.dst.length;
  return `<div class="tab-scroll"><table class="tableau sm"><thead><tr><th></th>${T.dst.map(j => `<th>$${j}$</th>`).join('')}${T.s ? '<th>$s_i$</th>' : ''}</tr></thead><tbody>${
    T.src.map((a, i) => `<tr><th>$${a}$</th>${T.c[i].map((c, j) => `<td>${c == null ? '–' : x ? (x[i][j] ? `$${c}\\;|\\;\\mathbf{${x[i][j]}}$` : `$${c}\\;|\\;0$`) : `$${c}$`}</td>`).join('')}${
      T.s ? `<td class="tab-rhs">$${T.s[i]}$</td>` : ''}</tr>`).join('')
  }${T.d ? `<tr><th>$d_j$</th>${T.d.map(v => `<td>$${v}$</td>`).join('')}<td></td></tr>` : ''}</tbody></table></div>`;
}
/* the incidence matrix of R5 with b */
const incR5 = () => NET.incTable(R5, {zeros:true});

/* a graph of Module 6 with the arcs of a route or a flow marked */
function figRoute(G, R){
  const C = P.COL, on = a => R.some((x, i) => i && R[i-1] === a[0] && x === a[1]);
  return NET.fig(G, {lab:a => on(a) ? `${a[2]},\\ f=1` : String(a[2]),
    st:a => on(a) ? {color:C.flow, lcolor:C.flow, width:4.4} : {color:C.muted, dash:'7 6'},
    tags:[{node:R[0], label:'b=1', dx:0, dy:58}, {node:R[R.length-1], label:'b={-1}', dx:0, dy:-42}],
    aria:'The shortest route carries one unit of flow'});
}
function figFlowF(G, f, o = {}){
  const C = P.COL;
  return NET.fig(G, {lab:(a, i) => `${f[i]}/${a[2]}`,
    st:(a, i) => ({color:f[i] > 0 ? C.flow : C.muted, lcolor:f[i] > 0 ? C.flow : C.ink, width:f[i] === a[2] ? 5 : f[i] > 0 ? 3 : 1.8, dash:f[i] ? null : '7 6'}),
    cut:o.cut, aria:o.aria || 'An optimal flow, each arc reading f/u'});
}
/* the final flow of the running network of Module 6, arcs in N6 order */
const FN6 = [7,4,4,3,4,1,5,6];
const FX4 = [5,7,0,5,3,4,8];
const cutN6 = {pts:[[362,14],[362,140],[300,235],[385,330],[385,432]], label:'u(X,\\bar X)=11', at:[372,30], anchor:'start'};
const cutX4 = {pts:[[388,14],[388,220],[388,432]], label:'u(X,\\bar X)=12', at:[398,30], anchor:'start'};
/* the minimum spanning tree of the running graph G7 */
const MSTE = ['AC','BC','BD','DE','EG','FG'];
function figMST(){
  const C = P.COL, inT = a => MSTE.includes(a[0] + a[1]);
  return NET.fig(G7, {lab:a => String(a[2]), st:a => inT(a) ? {color:C.flow, width:5} : {color:C.muted, dash:'7 6'},
    ring:['A'], tags:[{node:'A', label:'\\text{root}', dx:0, dy:-42}], aria:'The minimum spanning tree found by the integer program'});
}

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
  /* the section cards on the left; on the right a figure of the module,
     which playOpener() in 90_app.js draws in on arrival */
  {t:'cols', ratio:'c-6-6', vcenter:true, left:[
    {t:'grid', cols:2, gap:'22px 26px', items:[
      [{t:'note', kind:'def', head:'7.1 · Flow programs', html:'Arc flows, unit costs, bounds and a balance equation at every node.'}],
      [{t:'note', kind:'def', head:'7.2 · Unimodularity', html:'Why a network LP returns whole numbers, and when it does not.'}],
      [{t:'note', kind:'def', head:'7.3 · Three classics', html:'Transportation, assignment and transshipment problems.'}],
      [{t:'note', kind:'def', head:'7.4 · Module 6 as LPs', html:'Shortest route, maximum flow, minimum cut and spanning tree as programs.'}],
      [{t:'note', kind:'def', head:'Laboratory', html:'Edit supplies, demands and costs and watch the optimum stay integral.'}],
      [{t:'note', kind:'def', head:'Running network', html:'Two gateways feed two cells through a hub, with costs and capacities on the links.'}]
    ]}
  ], right:[
    {t:'fig', svg:()=>figFlowF(N6, FN6, {cut:cutN6, aria:'The minimum cut of a network of six nodes'})}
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
    {t:'fig', frame:true, grow:true, svg:()=>NET.figR5('c'),
      caption:'The running network. Gateways $A$ and $B$ send $10$ units to cells $D$ and $E$. Each arc carries its cost per unit.'}
  ], right:[
    {t:'note', kind:'def', head:'Flow variable', html:'Each arc $(i,j)$ gets one variable $f_{ij}\\ge0$: the amount it carries. Sending one unit along the arc costs $c_{ij}$.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Objective', tex:'\\min\\ z=\\sum_{(i,j)}c_{ij}\\,f_{ij}', note:'The total cost of all flow. Many network problems are this program with different data.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Arc $(B,E)$ costs $7$ per unit and carries $f_{BE}=2$.<div class="nsep"></div>What does it add to $z$?',
        ask:{key:'m7-mcf', choices:['$9$','$14$','$49$'], answer:1,
          why:'$c_{BE}\\,f_{BE}=7\\cdot 2=14$.'}}]}
  ]}
]},

{ id:'m7-balance', module:'M7', nav:'Flow balance at a node', title:'Flow balance at a node',
  objective:'Write the balance equation of a source, a sink and a transshipment node.',
  keywords:'flow conservation balance supply demand source sink transshipment outflow inflow b_i',
  src:'CH6 s.57', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 7 · Flow programs'},
  {t:'title', text:'Flow balance at a node'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.figR5('plain', {ring:['C'], hi:['AC','BC','CD','CE'], aria:'The hub C with its two arcs in and its two arcs out'}),
      caption:'Node $C$ has two arcs in and two arcs out. Its supply is $b_C=0$, so what comes in goes out.'}
  ], right:[
    {t:'eq', label:'Balance at node $i$', tex:'\\sum_{j:\\,(i,j)}f_{ij}\\;-\\sum_{k:\\,(k,i)}f_{ki}=b_i',
      note:'Outflow minus inflow equals the net supply $b_i$.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Sign of $b_i$', html:'$b_i>0$ at a source, $b_i<0$ at a sink, and $b_i=0$ at a transshipment node. A balanced network has $\\sum_i b_i=0$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Node $D$ is a cell with demand $5$. Arcs $(A,D)$ and $(C,D)$ enter it, arc $(D,E)$ leaves it.<div class="nsep"></div>What is its balance equation?',
        ask:{key:'m7-balance', choices:['$f_{DE}-f_{AD}-f_{CD}=-5$','$f_{AD}+f_{CD}-f_{DE}=-5$','$f_{DE}-f_{AD}-f_{CD}=5$'], answer:0,
          why:'Outflow $f_{DE}$ minus inflow $f_{AD}+f_{CD}$ equals $b_D=-5$.'}}]}
  ]}
]},

{ id:'m7-bounds', module:'M7', nav:'Bounds and the arc label', title:'Bounds and the arc label',
  objective:'Read the label [l, u, c] of an arc and write its bounds.',
  keywords:'lower bound upper bound capacity arc label l u c default infinity cost',
  src:'CH6 s.58–59', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 7 · Flow programs'},
  {t:'title', text:'Bounds and the arc label'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.figR5('luc', {aria:'The running network, each arc labelled with its lower bound, capacity and cost'}),
      caption:'Each arc reads $[\\ell,u,c]$: lower bound, capacity and unit cost. Arc $(B,E)$ must carry at least one unit.'}
  ], right:[
    {t:'eq', label:'Bounds on arc $(i,j)$', tex:'\\ell_{ij}\\le f_{ij}\\le u_{ij}'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Defaults', html:'An arc with no label has $\\ell=0$, $u=\\infty$ and $c=0$. A lower bound above zero forces flow onto an arc, for example a link kept alive.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Arc $(C,E)$ has the label $[0,3,2]$.<div class="nsep"></div>Which bound does it give?',
        ask:{key:'m7-bounds', choices:['$0\\le f_{CE}\\le 3$','$0\\le f_{CE}\\le 2$','$2\\le f_{CE}\\le 3$'], answer:0,
          why:'The first two numbers are the bounds. The third, $2$, is the cost.'}}]}
  ]}
]},

{ id:'m7-incidence', module:'M7', nav:'The node–arc incidence matrix', title:'The node–arc incidence matrix',
  objective:'Write the balance equations of a network as one matrix.',
  keywords:'node arc incidence matrix plus one minus one column row redundant balance',
  src:'CH6 s.57, s.61', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 7 · Flow programs'},
  {t:'title', text:'The node–arc incidence matrix'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.figR5('plain', {hi:['CD'], ring:['C','D'], aria:'The arc (C,D) leaves C and enters D'}),
      caption:'Arc $(C,D)$ leaves $C$ and enters $D$. Its column has $+1$ in row $C$ and $-1$ in row $D$.'}
  ], right:[
    {t:'note', kind:'def', head:'Incidence matrix', html:'One row per node, one column per arc. A column holds $+1$ at the tail of its arc, $-1$ at its head, and $0$ elsewhere.'},
    {t:'body', html:incR5()},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'One row too many', html:'Every column adds to $0$, so the rows add to $0$. One balance equation follows from the others, and $\\sum_i b_i=0$ is needed.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The row of $C$ reads $-1,0,-1,0,1,1,0$.<div class="nsep"></div>Which equation is it?',
        ask:{key:'m7-incidence', choices:['$f_{CD}+f_{CE}-f_{AC}-f_{BC}=0$','$f_{AC}+f_{BC}+f_{CD}+f_{CE}=0$'], answer:0,
          why:'The two arcs out of $C$ take $+1$ and the two arcs into $C$ take $-1$.'}}]}
  ]}
]},

{ id:'m7-ex-lp', module:'M7', nav:'Worked example · writing the flow LP', title:'Worked example: writing the flow LP',
  objective:'Write the objective and the bounds of the running network.',
  keywords:'worked example formulate network flow linear program objective bounds running network',
  src:'CH6 s.59–60', slide:true, steps:3, blocks:[
  {t:'eyebrow', text:'Module 7 · Worked example'},
  {t:'title', text:'Worked example: writing the flow LP'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.figR5('luc', {aria:'The labelled running network'}),
      caption:'The labelled network is the whole model. Each label gives one cost and up to two bounds.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'The network with its labels $[\\ell,u,c]$ and $b_A=6$, $b_B=4$, $b_C=0$, $b_D=-5$, $b_E=-5$.<div class="nsep"></div>Write the objective and the bounds.',
      ask:{key:'m7-ex-lp', q:'How many flow variables does the model have?', choices:['$5$','$7$','$10$'], answer:1,
        why:'One variable per arc, and the network has $7$ arcs.'}},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Method', html:'<ol class="steps"><li>One variable $f_{ij}$ per arc.</li><li>Objective: each cost times its flow.</li><li>Bounds: every label that differs from $[0,\\infty,\\cdot]$.</li></ol>'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Solution · objective', tex:'\\begin{aligned}\\min\\ z={}&2f_{AC}+5f_{AD}+f_{BC}+7f_{BE}\\\\&+2f_{CD}+2f_{CE}+2f_{DE}\\end{aligned}'}]},
    {t:'reveal', at:3, items:[
      {t:'eq', label:'Solution · bounds', tex:'f_{AD}\\le 4,\\quad f_{BE}\\ge 1,\\quad f_{CD}\\le 5,\\quad f_{CE}\\le 3,\\quad f\\ge 0'}]}
  ]}
]},

{ id:'m7-ex-lp-b', module:'M7', nav:'Worked example · the balance equations', title:'Worked example: the balance equations',
  objective:'Write one balance equation per node and check them against the matrix.',
  keywords:'worked example balance equations conservation supply demand check incidence',
  src:'CH6 s.60', slide:true, steps:3, blocks:[
  {t:'eyebrow', text:'Module 7 · Worked example'},
  {t:'title', text:'Worked example: the balance equations'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.figR5('plain', {aria:'The running network with the supply of each node'}),
      caption:'Each node gives one equation: outflow minus inflow equals $b_i$.'}
  ], right:[
    {t:'eq', label:'Solution · balance', tex:'\\begin{aligned}A&:\\ f_{AC}+f_{AD}=6\\\\B&:\\ f_{BC}+f_{BE}=4\\\\C&:\\ f_{CD}+f_{CE}-f_{AC}-f_{BC}=0\\\\D&:\\ f_{DE}-f_{AD}-f_{CD}=-5\\\\E&:\\ -f_{BE}-f_{CE}-f_{DE}=-5\\end{aligned}'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Check', html:'Add the five equations. Every $f_{ij}$ appears once with $+$ and once with $-$, so the left side is $0$. The right side is $6+4+0-5-5=0$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'err', head:'Common error', html:'Mixing the sign rule between nodes. Write outflow minus inflow at every node, so a sink always has a negative $b_i$.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'def', head:'Given', html:'Gateway $A$ could send up to $6$ units instead of exactly $6$.<div class="nsep"></div>How does row $A$ change?',
        ask:{key:'m7-ex-lp-b', choices:['$f_{AC}+f_{AD}\\le 6$','$f_{AC}+f_{AD}\\ge 6$'], answer:0,
          why:'An upper limit on what leaves a source makes its balance row an inequality, $\\le 6$.'}}]}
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
    {t:'fig', frame:true, grow:true, svg:()=>NET.figR5('plain', {hi:['AD','CD'], ring:['C','D'], aria:'Rows C and D and arcs (A,D) and (C,D) form a 2 by 2 submatrix'}),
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
    {t:'fig', frame:true, grow:true, svg:()=>NET.bip(T23, {cost:true, aria:'A transportation network: two sources, three sinks'}),
      caption:'A transportation network. Each arc $x_{ij}$ appears in one supply row and one demand row.'}
  ], right:[
    {t:'note', kind:'def', head:'Incidence matrix', html:'<ol class="steps"><li>A column with one nonzero: expand the determinant along it.</li><li>A column with none: the determinant is $0$.</li><li>Every column with $+1$ and $-1$: the rows add to $0$, so the determinant is $0$.</li></ol>'},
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
  src:'CH6 s.61, s.70', slide:true, steps:2, checks:[MCF(R5, {z:R5.z, flow:R5.opt}, {flow:false})],
  blocks:[
  {t:'eyebrow', text:'Module 7 · Unimodularity'},
  {t:'title', text:'Integral data, integral corners'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.figR5('f', {aria:'The optimal flow of the running network'}),
      caption:'The optimal flow of the running network, of cost $43$. Every amount is a whole number. Thick arcs are at capacity.'}
  ], right:[
    {t:'eq', key:true, result:true, label:'Key result · integrality', tex:'A\\ \\text{TU},\\ \\ \\mathbf b,\\boldsymbol\\ell,\\mathbf u\\ \\text{integral}\\;\\Rightarrow\\;\\text{every corner is integral}',
      note:'The simplex method stops at a corner, so the LP returns whole numbers. The costs need not be integral.'},
    {t:'reveal', at:1, items:[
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
  objective:'See a fractional optimum when one capacity is not an integer.',
  keywords:'worked example fractional capacity non-integral data unimodular optimum half',
  src:'CH6 s.61', slide:true, steps:3, checks:[MCF(R5H, {z:'41.5', flow:F5H}, {}, 'capacity of (C,E) set to 3.5')],
  blocks:[
  {t:'eyebrow', text:'Module 7 · Worked example'},
  {t:'title', text:'Worked example: fractional data'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.figR5('f', {f:F5H, aria:'The optimal flow when the capacity of (C,E) is 3.5'}),
      caption:'The same network with $u_{CE}=3.5$. Three arcs now carry half units.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'The running network with the capacity of $(C,E)$ raised from $3$ to $3.5$.<div class="nsep"></div>Find the optimal flow. Is it integral?',
      ask:{key:'m7-ex-tu', q:'Is the matrix still TU?', choices:['Yes','No'], answer:0,
        why:'Only a right side changed. The matrix is the same incidence matrix.'}},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'ok', head:'Solution', html:'The LP fills $(C,E)$: $f_{CE}=3.5$. Then $f_{AC}=5.5$, $f_{AD}=0.5$, $f_{DE}=0.5$, while $f_{BC}=3$, $f_{BE}=1$, $f_{CD}=5$ stay. Cost $z^{*}=41.5$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Check', html:'At $E$: $f_{BE}+f_{CE}+f_{DE}=1+3.5+0.5=5$. At $D$: $f_{AD}+f_{CD}-f_{DE}=0.5+5-0.5=5$. At $A$: $5.5+0.5=6$.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'err', head:'Common error', html:'Stating that a network LP always has an integral optimum. TU gives integral corners only when $\\mathbf b$, $\\boldsymbol\\ell$ and $\\mathbf u$ are integral.'}]}
  ]}
]},

/* ---------------------------------------------------------------- 7.3 ---- */
{ id:'m7-transport', module:'M7', nav:'The transportation problem', title:'The transportation problem',
  objective:'Write the transportation problem with supply and demand rows.',
  keywords:'transportation problem supply demand sources sinks shipping cost compact form',
  src:'CH6 s.62–67', slide:true, steps:3, blocks:[
  {t:'eyebrow', text:'Module 7 · Three classics'},
  {t:'title', text:'The transportation problem'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.bip(T23, {cost:true, aria:'Two warehouses, three sites, a unit cost on each arc'}),
      caption:'Two warehouses supply three sites. Every arc runs from a source to a sink and carries its unit cost.'}
  ], right:[
    {t:'note', kind:'def', head:'Transportation problem', html:'Source $i$ holds $s_i$ units and sink $j$ needs $d_j$. Find the amounts $x_{ij}$ that meet every demand at least cost.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Model', tex:'\\begin{aligned}\\min\\ z&=\\sum_{i}\\sum_{j}c_{ij}x_{ij}\\\\\\sum_{j}x_{ij}&\\le s_i\\quad\\text{for each source } i\\\\\\sum_{i}x_{ij}&=d_j\\quad\\text{for each sink } j\\end{aligned}'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'warn', head:'Supply check', html:'A plan needs $\\sum_i s_i\\ge\\sum_j d_j$. This is not enough: a sink with no arc from a source with spare supply stays short.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'def', head:'Given', html:'The supplies are $7$ and $5$. The demands are $4$, $3$ and $5$.<div class="nsep"></div>How must each supply row hold?',
        ask:{key:'m7-transport', choices:['With equality','With slack'], answer:0,
          why:'Total supply $12$ equals total demand $12$, so every unit leaves its warehouse.'}}]}
  ]}
]},

{ id:'m7-ex-transport', module:'M7', nav:'Worked example · a transportation plan', title:'Worked example: a transportation plan',
  objective:'Formulate and solve a balanced transportation problem.',
  keywords:'worked example transportation plan cost 63 balanced supply demand',
  src:'CH6 s.64–68', slide:true, steps:2, checks:[TP(T23, {z:T23.z, x:T23.x})],
  blocks:[
  {t:'eyebrow', text:'Module 7 · Worked example'},
  {t:'title', text:'Worked example: a transportation plan'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.bip(T23, {x:T23.x, aria:'The optimal plan: four arcs used'}),
      caption:'The optimal plan. Four arcs are used, thick and labelled with their amount. Dashed arcs carry nothing.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'Costs, supplies and demands in the table. Each cell shows cost $|$ amount.<div class="nsep"></div>Find a least-cost plan.',
      ask:{key:'m7-ex-transport', q:'How many variables does the LP have?', choices:['$5$','$6$','$12$'], answer:1,
        why:'One $x_{ij}$ per arc: $2\\cdot 3=6$.'}},
    {t:'body', html:tpTab(T23, T23.x)},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'ok', head:'Solution', html:'$x_{A1}=4$, $x_{A3}=3$, $x_{B2}=3$, $x_{B3}=2$, the rest $0$. The cost is $4\\cdot4+8\\cdot3+3\\cdot3+7\\cdot2=63$. Rows give $4+3=7$ and $3+2=5$, and every amount is whole.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'err', head:'Common error', html:'Serving each site from its cheapest warehouse. Site $3$ would take $5$ from $B$, but $B$ holds $5$ and site $2$ also needs $B$.'}]}
  ]}
]},

{ id:'m7-ex-transport-b', module:'M7', nav:'Worked example · the cycle test', title:'Worked example: the cycle test',
  objective:'Check a transportation plan by moving one unit around a cycle.',
  keywords:'worked example cycle test stepping stone empty cell cost change optimality check',
  src:'CH6 s.68', slide:true, steps:3, blocks:[
  {t:'eyebrow', text:'Module 7 · Worked example'},
  {t:'title', text:'Worked example: the cycle test'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, frames:{labels:['use $x_{A2}$','use $x_{B1}$']},
      svg:v=>{ const k = Math.round(v ? v.frame : 0);
        return NET.bip(T23, {x:T23.x, hi:k ? [[1,0],[1,2],[0,2],[0,0]] : [[0,1],[0,2],[1,2],[1,1]], aria:'A cycle through one unused arc'}); },
      caption:'One unit moved onto an unused arc must come off two used arcs and onto one more. The four arcs of the cycle are in the iterate colour.'}
  ], right:[
    {t:'note', kind:'def', head:'Cycle test', html:'Put one unit on an unused arc and keep every row and column total. The cost change is the alternating sum of four costs.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Solution · both unused arcs', tex:'\\begin{aligned}A2&:\\ +c_{A2}-c_{A3}+c_{B3}-c_{B2}=6-8+7-3=2\\\\B1&:\\ +c_{B1}-c_{B3}+c_{A3}-c_{A1}=5-7+8-4=2\\end{aligned}'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'ok', head:'Result', html:'Both changes are positive. No move lowers the cost, so the plan with $z^{*}=63$ is optimal, and it is the only optimal plan.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'def', head:'Given', html:'A cycle cost of $-1$ is found for an unused arc.<div class="nsep"></div>What does it say?',
        ask:{key:'m7-ex-transport-b', choices:['The plan is optimal','The plan can be improved'], answer:1,
          why:'Each unit moved around that cycle lowers the cost by $1$.'}}]}
  ]}
]},

{ id:'m7-assign', module:'M7', nav:'The assignment problem', title:'The assignment problem',
  objective:'Write the assignment problem as a transportation problem with unit supplies.',
  keywords:'assignment problem one to one binary person task channel transmitter not allowed relaxation',
  src:'CH6 s.69–73', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 7 · Three classics'},
  {t:'title', text:'The assignment problem'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.bip(A33, {cost:true, aria:'Three transmitters and three channels. One pair has no arc'}),
      caption:'Three transmitters and three channels, with the interference cost of each pair. Transmitter $A$ cannot use channel $3$, so that arc is absent.'}
  ], right:[
    {t:'eq', label:'Model', tex:'\\begin{aligned}\\min\\ z&=\\sum_{i}\\sum_{j}c_{ij}x_{ij}\\\\\\sum_{j}x_{ij}&=1\\quad\\text{for each } i\\\\\\sum_{i}x_{ij}&=1\\quad\\text{for each } j\\end{aligned}',
      note:'$x_{ij}=1$ assigns $i$ to $j$. It is a transportation problem with every supply and demand equal to $1$.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'No integer program needed', html:'Replace $x_{ij}\\in\\{0,1\\}$ by $0\\le x_{ij}\\le1$. The matrix is TU and the data are integral, so the LP corner is already $0$ or $1$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Transmitter $A$ may not use channel $3$.<div class="nsep"></div>How is that written in the model?',
        ask:{key:'m7-assign', choices:['Leave out the variable $x_{A3}$','Set $c_{A3}=0$'], answer:0,
          why:'With no arc from $A$ to $3$, no plan can use it.'}}]}
  ]}
]},

{ id:'m7-ex-assign', module:'M7', nav:'Worked example · an assignment', title:'Worked example: an assignment',
  objective:'Solve a three-by-three assignment and check it by listing every assignment.',
  keywords:'worked example assignment permutation enumeration greedy conflict cost 15',
  src:'CH6 s.72–74', slide:true, steps:3, checks:[ASG(A33, {z:A33.z, perm:A33.perm})],
  blocks:[
  {t:'eyebrow', text:'Module 7 · Worked example'},
  {t:'title', text:'Worked example: an assignment'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.bip(A33, {x:[[0,1,0],[1,0,0],[0,0,1]], aria:'The optimal assignment: A to 2, B to 1, C to 3'}),
      caption:'The optimal assignment: $A\\to2$, $B\\to1$, $C\\to3$. Each used arc carries exactly one unit.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'Costs $A$: $6,4,\\text{–}$. $B$: $5,9,7$. $C$: $8,5,6$.<div class="nsep"></div>Find an assignment of least cost.',
      ask:{key:'m7-ex-assign', q:'How many complete assignments are allowed?', choices:['$4$','$6$'], answer:0,
        why:'$3!=6$ in all, and the two that use $A\\to3$ are not allowed.'}},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'ok', head:'Solution', html:'The LP returns $x_{A2}=x_{B1}=x_{C3}=1$, with cost $4+5+6=15$.'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Check · every allowed assignment', tex:'\\begin{aligned}A1,B2,C3&:\\ 6+9+6=21\\\\A1,B3,C2&:\\ 6+7+5=18\\\\A2,B1,C3&:\\ 4+5+6=15\\\\A2,B3,C1&:\\ 4+7+8=19\\end{aligned}'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'err', head:'Common error', html:'Giving each transmitter its cheapest channel. $A$ and $C$ would both take channel $2$, which breaks the row of channel $2$.'}]}
  ]}
]},

{ id:'m7-transship', module:'M7', nav:'The transshipment problem', title:'The transshipment problem',
  objective:'Write a network in which flow may pass through intermediate nodes.',
  keywords:'transshipment problem intermediate node hub capacity balance minimum cost',
  src:'CH6 s.75–76', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 7 · Three classics'},
  {t:'title', text:'The transshipment problem'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.figR5('c', {ring:['C'], aria:'The running network: the hub C passes flow on'}),
      caption:'The running network is a transshipment network. Flow may pass through $C$ and through $D$ on its way to $E$.'}
  ], right:[
    {t:'note', kind:'def', head:'Transshipment', html:'A transportation problem in which flow may pass through other nodes on the way. Arcs may carry a capacity.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Model', tex:'\\begin{aligned}\\min\\ z&=\\sum_{(i,j)}c_{ij}f_{ij}\\\\\\sum_{j}f_{ij}-\\sum_{k}f_{ki}&=b_i\\quad\\text{for each node } i\\\\0\\le f_{ij}&\\le u_{ij}\\end{aligned}'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Cell $D$ has $b_D=-5$ and an arc out, $(D,E)$.<div class="nsep"></div>What kind of node is $D$?',
        ask:{key:'m7-transship', choices:['A pure sink','A sink that also passes flow on'], answer:1,
          why:'It keeps $5$ units and may forward more to $E$ along $(D,E)$.'}}]}
  ]}
]},

{ id:'m7-ex-transship', module:'M7', nav:'Worked example · the running network', title:'Worked example: the running network',
  objective:'Solve the running network and check the flow at every node.',
  keywords:'worked example transshipment optimal flow 43 conservation capacity lower bound check',
  src:'CH6 s.77', slide:true, steps:3, checks:[MCF(R5, {z:R5.z, flow:R5.opt})],
  blocks:[
  {t:'eyebrow', text:'Module 7 · Worked example'},
  {t:'title', text:'Worked example: the running network'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>NET.figR5('f', {aria:'The optimal flow of the running network'}),
      caption:'The optimal flow. Arcs $(C,D)$ and $(C,E)$ are full and drawn thickest. Every arc is used.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'The LP of the running network.<div class="nsep"></div>Find the flow of least cost.',
      ask:{key:'m7-ex-transship', q:'Which arc must carry at least $1$ unit?', choices:['$(B,E)$','$(D,E)$'], answer:0,
        why:'Its label is $[1,\\infty,7]$: a lower bound of $1$.'}},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'ok', head:'Solution', html:'$f_{AC}=5$, $f_{AD}=1$, $f_{BC}=3$, $f_{BE}=1$, $f_{CD}=5$, $f_{CE}=3$, $f_{DE}=1$. Cost $z^{*}=10+5+3+7+10+6+2=43$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Check', html:'$C$: in $5+3$, out $5+3$. $D$: in $1+5$, out $1$, net $-5$. $E$: in $1+3+1=5$. All bounds hold.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'err', head:'Common error', html:'Dropping the lower bound of $(B,E)$. Without it the LP sends nothing on $(B,E)$ and reaches $42$, a plan the network does not allow.'}]}
  ]}
]},

/* ---------------------------------------------------------------- 7.4 ---- */
{ id:'m7-sp-lp', module:'M7', nav:'The shortest route as an LP', title:'The shortest route as an LP',
  objective:'Write the shortest-route problem as a minimum-cost flow of one unit.',
  keywords:'shortest route linear program one unit flow source sink dijkstra minimum cost',
  src:'CH6 s.78–80', slide:true, steps:2,
  checks:[SP(W6, 'A', 'F', {len:13, path:['A','B','C','D','F']}, {path:false})],
  blocks:[
  {t:'eyebrow', text:'Module 7 · Module 6 as LPs'},
  {t:'title', text:'The shortest route as an LP'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figRoute(W6, ['A','B','C','D','F']),
      caption:'One unit leaves $A$ and enters $F$. The arcs that carry it form the shortest route, of length $13$.'}
  ], right:[
    {t:'eq', label:'Model', tex:'\\begin{aligned}\\min\\ z&=\\sum_{(i,j)}w_{ij}f_{ij}\\\\\\sum_{j}f_{vj}-\\sum_{i}f_{iv}&=\\begin{cases}1&v=A\\\\-1&v=F\\\\0&\\text{otherwise}\\end{cases}\\end{aligned}'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'ok', head:'Solution', html:`$f=1$ on $A\\to B\\to C\\to D\\to F$, $z^{*}=3+2+3+5=13$. Dijkstra’s algorithm finds the same route.`}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The constraint matrix is an incidence matrix, and the right side holds $1$, $-1$ and $0$.<div class="nsep"></div>Can an optimal corner send $1/2$ on two routes?',
        ask:{key:'m7-sp-lp', choices:['Yes','No'], answer:1,
          why:'The matrix is TU and the data are integral, so every corner is integral.'}}]}
  ]}
]},

{ id:'m7-mf-lp', module:'M7', nav:'The maximum flow as an LP', title:'The maximum flow as an LP',
  objective:'Write the maximum-flow problem as an LP with a flow value F.',
  keywords:'maximum flow linear program value F capacity balance ford fulkerson',
  src:'CH6 s.85–87', slide:true, steps:2, checks:[FLOW(N6, {value:11}, {})],
  blocks:[
  {t:'eyebrow', text:'Module 7 · Module 6 as LPs'},
  {t:'title', text:'The maximum flow as an LP'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figFlowF(N6, FN6, {aria:'An optimal flow of value 11 on a network of six nodes'}),
      caption:'An optimal flow on a network of six nodes. Each arc reads $f/u$; thick arcs are saturated.'}
  ], right:[
    {t:'eq', label:'Model', tex:'\\begin{aligned}\\max\\ &F\\\\\\sum_{j}f_{vj}-\\sum_{i}f_{iv}&=\\begin{cases}F&v=s\\\\-F&v=t\\\\0&\\text{otherwise}\\end{cases}\\\\0\\le f_{ij}&\\le u_{ij}\\end{aligned}'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'ok', head:'Solution', html:`$F^{*}=11$, the value Ford–Fulkerson reaches on this network. The LP may return another flow of the same value.`}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'$F$ is a variable, and it moves to the left side of the balance rows.<div class="nsep"></div>What is the column of $F$?',
        ask:{key:'m7-mf-lp', choices:['$-1$ at $s$, $+1$ at $t$','$+1$ at $s$ and at $t$'], answer:0,
          why:'Row $s$ reads $\\text{out}-\\text{in}-F=0$ and row $t$ reads $\\text{out}-\\text{in}+F=0$.'}}]}
  ]}
]},

{ id:'m7-ex-mf', module:'M7', nav:'Worked example · a maximum flow LP', title:'Worked example: a maximum flow LP',
  objective:'Write the maximum-flow LP of a small network and check its value with a cut.',
  keywords:'worked example maximum flow linear program cut certificate 12 balance rows',
  src:'CH6 s.86', slide:true, steps:3, checks:[FLOW(X4, {value:12, reach:['a','b','s'], cap:12}, {})],
  blocks:[
  {t:'eyebrow', text:'Module 7 · Worked example'},
  {t:'title', text:'Worked example: a maximum flow LP'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figFlowF(X4, FX4, {cut:cutX4, aria:'An optimal flow of value 12 and the cut that proves it'}),
      caption:'An optimal flow of value $12$, and the cut $X=\\{s,a,b\\}$ whose arcs out are all full.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'Arcs $(s,a)\\,6$, $(s,b)\\,8$, $(a,b)\\,3$, $(a,c)\\,5$, $(b,c)\\,3$, $(b,t)\\,4$, $(c,t)\\,9$.<div class="nsep"></div>Write the LP and find $F^{*}$.',
      ask:{key:'m7-ex-mf', q:'How many variables does the LP have?', choices:['$7$','$8$','$12$'], answer:1,
        why:'Seven arc flows and the value $F$.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Solution · balance rows', tex:'\\begin{aligned}s&:\\ f_{sa}+f_{sb}=F\\\\a&:\\ f_{ab}+f_{ac}-f_{sa}=0\\\\b&:\\ f_{bc}+f_{bt}-f_{sb}-f_{ab}=0\\\\c&:\\ f_{ct}-f_{ac}-f_{bc}=0\\end{aligned}'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'ok', head:'Solution', html:'$F^{*}=12$, for example $f_{sa}=5$, $f_{sb}=7$, $f_{ac}=5$, $f_{bc}=3$, $f_{bt}=4$, $f_{ct}=8$.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'def', head:'Check', html:'The cut $X=\\{s,a,b\\}$ holds $u_{ac}+u_{bc}+u_{bt}=5+3+4=12$. No flow exceeds a cut, so $12$ is the maximum.'}]}
  ]}
]},

{ id:'m7-cut-lp', module:'M7', nav:'The minimum cut as a program', title:'The minimum cut as a program',
  objective:'Write the minimum cut with a side variable per node and a cut variable per arc.',
  keywords:'minimum cut integer program binary node side arc cut variable relaxation unimodular',
  src:'CH6 s.88–90', slide:true, steps:2, checks:[FLOW(N6, {value:11, reach:['a','b','s'], cap:11}, {value:false})],
  blocks:[
  {t:'eyebrow', text:'Module 7 · Module 6 as LPs'},
  {t:'title', text:'The minimum cut as a program'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figFlowF(N6, FN6, {cut:cutN6, aria:'The minimum cut of a network of six nodes'}),
      caption:'The minimum cut $X=\\{s,a,b\\}$ of the same network. Its three arcs out add to $4+3+4=11$.'}
  ], right:[
    {t:'eq', label:'Model', tex:'\\begin{aligned}\\min\\ z&=\\sum_{(i,j)}u_{ij}x_{ij}\\\\x_{ij}&\\ge y_i-y_j\\\\y_s=1,\\ y_t&=0,\\quad x,y\\in\\{0,1\\}\\end{aligned}',
      note:'$y_v=1$ puts node $v$ on the side of $s$. An arc from that side to the other must have $x_{ij}=1$.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'ok', head:'Solution', html:`$y_s=y_a=y_b=1$, and $x=1$ on $(a,c)$, $(a,d)$, $(b,d)$. $z^{*}=11$, equal to the maximum flow. The relaxed LP gives the same answer.`}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'$y_c=1$ and $y_t=0$.<div class="nsep"></div>What must $x_{ct}$ be?',
        ask:{key:'m7-cut-lp', choices:['$0$','$1$'], answer:1,
          why:'$x_{ct}\\ge y_c-y_t=1$, and $x_{ct}\\le1$.'}}]}
  ]}
]},

{ id:'m7-mst-milp', module:'M7', nav:'The spanning tree as a MILP', title:'The spanning tree as a MILP',
  objective:'Write the minimum spanning tree as a mixed-integer program with ordering variables.',
  keywords:'minimum spanning tree integer program arborescence root ordering variables MTZ subtour',
  src:'CH6 s.81–84', slide:true, steps:2, checks:[MST(G7, {weight:17, edges:[['A','C'],['B','C'],['B','D'],['D','E'],['E','G'],['F','G']]})],
  blocks:[
  {t:'eyebrow', text:'Module 7 · Module 6 as LPs'},
  {t:'title', text:'The spanning tree as a MILP'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figMST,
      caption:'The tree the program chooses on a graph of seven sites, rooted at $A$. Its weight is $17$.'}
  ], right:[
    {t:'note', kind:'def', head:'Variables', html:'Each edge $\\{i,j\\}$ gives two arcs. $x_{ij}=1$ makes $i$ the parent of $j$. An order number $o_i$ is given to each node.'},
    {t:'note', kind:'warn', head:'A slower route to the tree', html:`Prim’s algorithm finds the same tree directly. The program shows how a tree is modelled.`},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Constraints, root $r$, $n$ nodes', tex:'\\begin{aligned}\\textstyle\\sum_{i}x_{iv}&=1\\quad v\\ne r,\\qquad \\textstyle\\sum_{i}x_{ir}=0\\\\o_i-o_j+n\\,x_{ij}&\\le n-1\\quad i,j\\ne r\\\\2\\le o_i&\\le n,\\quad x_{ij}\\in\\{0,1\\}\\end{aligned}',
        note:'Each node but the root has one parent, and the root has none. The order rule forbids a cycle among the other nodes.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The order rule has the coefficient $n=7$.<div class="nsep"></div>Does total unimodularity make the LP relaxation integral?',
        ask:{key:'m7-mst-milp', choices:['Yes','No'], answer:1,
          why:'An entry $7$ is not $0$ or $\\pm1$. The program is a MILP, solved by branch and bound.'}}]}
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
    [{t:'note', kind:'def', head:'Assignment', html:'A $4\\times4$ assignment LP with $0\\le x_{ij}\\le 1$ has',
      ask:{key:'m7-qc4', choices:['$16$ variables','$8$ variables'], answer:0,
        why:'One $x_{ij}$ for each of the $4\\cdot4=16$ pairs.'}}],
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
{ id:'m7-code-classic', module:'M7', nav:'Code · Module 6 as LPs', title:'Network problems as programs in code',
  objective:'Solve the shortest route, maximum flow, minimum cut and spanning tree as programs in PuLP.',
  keywords:'code python pulp shortest route maximum flow minimum cut spanning tree MTZ',
  slide:true, steps:0, budget:'a code page: the program prints its own result', blocks:[
  {t:'eyebrow', text:'Module 7 · Network problems in code'},
  {t:'title', text:'Network problems as programs in code'},
  {t:'raw', html:()=>CODEBANK.page('m7-code-classic')}
]}

];
window.SCENES_M7 = SC;
})();
