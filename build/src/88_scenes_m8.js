/* ==========================================================================
   Module 8 — Optimization in Wireless Networks.

   A multi-hop wireless network sends every node's packets to a sink. The
   radio spends energy to send and to receive, so a routing is a flow with
   an energy row at every node. Section 8.1 builds the energy model, 8.2 the
   minimum-total and min-max objectives, 8.3 lifetime, throughput and hop
   count, 8.4 solvers and modelling languages, and 8.5 the term-project
   workflow: reading a paper's model and reproducing it.

   Every worked example runs on one spoke (NET8.SPOKE: sink S, relay A at
   distance 1, far node D at distance 2), with the energy model
   e_tx(d) = 5 + 10 d^2 and e_rx = 5, in uJ per packet (eps in uJ per
   packet per unit distance^alpha; alpha has no unit). The laboratory network
   (NET8.RING) is three such spokes on two rings. All data and every stated
   optimum live in build/src/77_labs_m8.js; verify/verify_m8.py rebuilds each
   model from the raw data and solves it with SciPy (HiGHS).

   Every teaching scene is a slide (DESIGN.md): one figure on the left, two
   to four cards on the right, one prediction card headed Given. Colour
   follows the optimization roles: a used arc in the flow role, thick and
   labelled with its amount; an unused arc muted and dashed; the node or arc
   a slide talks about in the iterate role; a budget line in the constraint
   role.
   ========================================================================== */
(function(){
const P = PLOT, W = window.NET8, SP = W.SPOKE, RG = W.RING, O = SP.opt, N = W.N;

/* ---- the machine-readable side of a scene: verify/verify_m8.py ---------- */
const WSN = (G, obj, ans, o = {}) => ({label:o.label || `spoke, ${obj}`,
  model:Object.assign({kind:'wsn', sink:G.sink, nodes:Object.keys(G.nodes).filter(v => v !== G.sink), arcs:G.arcs,
    eel:W.EM.eel, eps:W.EM.eps, alpha:W.EM.alpha, obj}, o.E0 != null ? {E0:o.E0} : {}),
  ans, text:o.text || {}});

/* ---- figures ---------------------------------------------------------------- */
/* the spoke with each arc labelled by its transmit energy */
const etxLab = a => `e^{\\text{tx}}=${W.etx(a[2])}`;
/* energy tags under the two non-sink nodes, and a tag under the sink */
const eTags = (E, hi) => ['D','A'].map(v => ({node:v, label:`E_${v}=${N(E[v])}`, dx:0, dy:62, color:(hi || []).includes(v) ? P.COL.iterate : P.COL.ink}))
  .concat([{node:'S', label:'\\text{sink}', dx:0, dy:62}]);
/* the spoke: o.mode 'd' distances, 'e' transmit energies, or a flow f */
function figSpoke(o = {}){
  const f = o.f, lab = o.mode === 'e' ? etxLab : o.mode === 'd' ? (a => `d=${a[2]}`) : null;
  return W.fig(SP, {f, lab:lab || undefined, hi:o.hi, peak:o.peak, fmax:2,
    tags:o.E ? eTags(o.E, o.peak) : [{node:'S', label:'\\text{sink}', dx:0, dy:62}],
    aria:o.aria || 'One spoke: node D, relay A and the sink S on one line'});
}
/* the laboratory network, arcs labelled with their distance or a flow */
const figRing = (o = {}) => W.fig(RG, Object.assign({aria:'Two rings of nodes around the sink S'}, o));
/* the energy of the six nodes of the ring network under one routing */
const T3 = f => ({AS:f.AS, BS:f.AS, CS:f.AS, DA:f.DA, EB:f.DA, FC:f.DA, DS:f.DS, ES:f.DS, FS:f.DS});
const ringE = key => W.energy(RG, T3(O[key].f));

/* a block diagram: a row of boxes joined by arrows */
function chain(labels, o = {}){
  const w = o.w || 560, n = labels.length, bw = o.bw || 150, bh = o.bh || 64, gap = (w - 20 - n*bw)/(n - 1 || 1);
  const items = [];
  if(o.rows){
    /* boxes stacked in one column, top to bottom */
    const vg = o.vgap || 34, x = (w - bw)/2;
    labels.forEach((L, i) => { const y = 14 + i*(bh + vg);
      items.push({t:'box', x, y, w:bw, h:bh, label:L, tex:/\\/.test(L), fs:o.fs || 17});
      if(i < n - 1) items.push({t:'arrow', x1:w/2, y1:y + bh, x2:w/2, y2:y + bh + vg}); });
    return P.blocks({w, h:14 + n*(bh + vg) - vg + 14, items});
  }
  labels.forEach((L, i) => { const x = 10 + i*(bw + gap);
    items.push({t:'box', x, y:(o.h || 200)/2 - bh/2, w:bw, h:bh, label:L, tex:/\\/.test(L), fs:o.fs || 17});
    if(i < n - 1) items.push({t:'arrow', x1:x + bw, y1:(o.h || 200)/2, x2:x + bw + gap, y2:(o.h || 200)/2}); });
  return P.blocks({w, h:o.h || 200, items});
}

/* ---- the recall deck's sketches (dark-theme tokens, the summary is navy) ---- */
const GL = {
  spoke:'<svg viewBox="0 0 92 44"><circle cx="12" cy="30" r="6" fill="none" stroke="#E6E2D9" stroke-width="1.6"/><circle cx="46" cy="30" r="6" fill="none" stroke="#E6E2D9" stroke-width="1.6"/><circle cx="80" cy="30" r="6" fill="none" stroke="#E6E2D9" stroke-width="1.6"/><path d="M18,30H40M52,30H74" stroke="#4FBECE" stroke-width="2.2"/><path d="M14,24Q46,0 78,24" stroke="#4FBECE" stroke-width="1.6" fill="none" stroke-dasharray="4 3"/></svg>',
  bars:'<svg viewBox="0 0 92 44"><path d="M14,40V14M34,40V26M54,40V10M74,40V30" stroke="#E6E2D9" stroke-width="8"/><path d="M6,12H86" stroke="#8FB8DC" stroke-width="1.6" stroke-dasharray="5 3"/></svg>',
  flat:'<svg viewBox="0 0 92 44"><path d="M14,40V18M34,40V18M54,40V18M74,40V18" stroke="#E6E2D9" stroke-width="8"/><path d="M6,16H86" stroke="#AC99DC" stroke-width="1.6"/></svg>',
  model:'<svg viewBox="0 0 92 44"><rect x="6" y="10" width="24" height="24" rx="2" fill="none" stroke="#E6E2D9" stroke-width="1.6"/><rect x="62" y="10" width="24" height="24" rx="2" fill="none" stroke="#E6E2D9" stroke-width="1.6"/><path d="M32,22H58" stroke="#E5B255" stroke-width="2"/></svg>'
};

const SC = [

/* ---------------------------------------------------------------- 8.0 ---- */
{ id:'m8-open', module:'M8', nav:'Module 8 opening', title:'Optimization in Wireless Networks',
  objective:'Name what the module covers.',
  keywords:'module 8 overview wireless network energy routing lifetime throughput hop count solver modelling language paper term project',
  dark:true, steps:0, blocks:[
  {t:'eyebrow', text:'Module 8 · Optimization in Wireless Networks'},
  {t:'title', level:1, text:'Optimization in Wireless Networks'},
  {t:'lede', text:'A radio spends energy to send and to receive. A flow model with an energy row at every node chooses routes for the least energy, the longest lifetime or the highest throughput.'},
  {t:'grid', cols:3, gap:'24px 28px', items:[
    [{t:'note', kind:'def', head:'8.1 · Energy model', html:'Range, transmit and receive energy, and the energy of a node.'}],
    [{t:'note', kind:'def', head:'8.2 · Total and min-max', html:'Least total energy, and the least energy of the busiest node.'}],
    [{t:'note', kind:'def', head:'8.3 · Lifetime and more', html:'Maximum lifetime, maximum throughput and minimum hop count.'}],
    [{t:'note', kind:'def', head:'8.4 · Solvers in practice', html:'Modelling languages, solvers, and how to read their answer.'}],
    [{t:'note', kind:'def', head:'8.5 · A paper’s model', html:'Extract a model from a paper, code it and reproduce one number.'}],
    [{t:'note', kind:'def', head:'Laboratory', html:'Choose the objective and watch the routes and the energy bars change.'}]
  ]}
]},

/* ---------------------------------------------------------------- 8.1 ---- */
{ id:'m8-wsn', module:'M8', nav:'A multi-hop wireless network', title:'A multi-hop wireless network',
  objective:'Describe the network the module optimizes: nodes that generate packets and a sink that collects them.',
  keywords:'wireless sensor network sink base station packet multi-hop relay round',
  src:'CH6 s.92', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 8 · Energy model'},
  {t:'title', text:'A multi-hop wireless network'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figRing({lab:()=>null, aria:'The sink S, an inner ring A, B, C and an outer ring D, E, F'}),
      caption:'Six nodes on two rings around the sink $S$. Each arc is a link a node may use to send toward the sink.'}
  ], right:[
    {t:'note', kind:'def', head:'The network', html:'Every node except the sink makes one packet each round. The packets must reach the sink $S$.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Multi-hop', html:'A node may send its packet straight to the sink, or hand it to a relay nearer the sink. The relay then sends it on.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The network has seven nodes, one of them the sink.<div class="nsep"></div>How many packets reach the sink each round?',
        ask:{key:'m8-wsn', choices:['$6$','$7$','$13$'], answer:0,
          why:'Each of the $7-1=6$ other nodes makes one packet.'}}]}
  ]}
]},

{ id:'m8-range', module:'M8', nav:'Arcs within range', title:'Arcs within range',
  objective:'Build the arc set of a wireless network from the node positions and the maximum range.',
  keywords:'maximum range transmission range arc set distance directed arc nearer sink',
  src:'CH6 s.93', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 8 · Energy model'},
  {t:'title', text:'Arcs within range'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figRing({lab:a => String(a[2]), aria:'Every arc labelled with its length'}),
      caption:'Each arc carries its length $d_{ij}$. The rings have radius $1$ and $2$, and the range is $R=2$.'}
  ], right:[
    {t:'eq', label:'Arc set', tex:'\\mathcal A=\\{(i,j):\\ d_{ij}\\le R,\\ \\ j\\ \\text{nearer the sink than}\\ i\\}',
      note:'A radio reaches only nodes within its range $R$. The model also assumes each hop ends nearer the sink. This simplification can cut off a feasible or a cheaper route.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Directed arcs', html:'Packets flow toward the sink, so every link is an arc $(i,j)$. The sink only receives.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Node $D$ lies at radius $2$ behind $A$. Node $B$ is on the inner ring, $120^\\circ$ away, at distance $\\sqrt7$.<div class="nsep"></div>Is $(D,B)$ an arc?',
        ask:{key:'m8-range', choices:['Yes','No'], answer:1,
          why:'$\\sqrt7\\approx2.65$ is larger than the range $R=2$.'}}]}
  ]}
]},

{ id:'m8-energy', module:'M8', nav:'Transmit and receive energy', title:'Transmit and receive energy',
  objective:'State the energy a radio spends to send a packet over a distance and to receive one.',
  keywords:'energy model transmit energy receive energy electronics amplifier path loss exponent alpha distance',
  src:'CH6 s.93', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 8 · Energy model'},
  {t:'title', text:'Transmit and receive energy'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figSpoke({mode:'e', aria:'One spoke, each arc labelled with the energy of one packet'}),
      caption:'One spoke of the network. Each arc carries the energy, in $\\mu$J, of sending one packet along it.'}
  ], right:[
    {t:'eq', label:'Energy of one packet', tex:'e^{\\text{tx}}(d)=e_{\\text{el}}+\\varepsilon\\,d^{\\alpha},\\qquad e^{\\text{rx}}=e_{\\text{el}}',
      note:'$e_{\\text{el}}$ runs the electronics. The amplifier term $\\varepsilon\\,d^{\\alpha}$ grows with distance. The exponent $\\alpha$ is the path-loss exponent.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Course values', html:'$e_{\\text{el}}=5\\ \\mu$J per packet, $\\varepsilon=10\\ \\mu$J per packet per unit distance$^{\\alpha}$, and $\\alpha=2$, which has no unit. So $e^{\\text{tx}}(1)=15$, $e^{\\text{tx}}(2)=45$ and $e^{\\text{rx}}=5$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'With $\\alpha=2$, a hop of length $2$ costs $45$.<div class="nsep"></div>What do two hops of length $1$ cost the two senders together?',
        ask:{key:'m8-energy', choices:['$30$','$45$','$90$'], answer:0,
          why:'$2\\cdot e^{\\text{tx}}(1)=2\\cdot15=30$. The relay also pays $e^{\\text{rx}}=5$ to receive.'}}]}
  ]}
]},

{ id:'m8-node-energy', module:'M8', nav:'The energy of a node', title:'The energy of a node',
  objective:'Write the energy one node spends in a round as a linear function of the flows.',
  keywords:'node energy E_i transmit receive flows linear energy row battery',
  src:'CH6 s.94', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 8 · Energy model'},
  {t:'title', text:'The energy of a node'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figSpoke({f:O.total.f, E:O.total.E, peak:['A'], aria:'D relays its packet through A, and A sends two packets to the sink'}),
      caption:'$D$ hands its packet to $A$. Node $A$ receives one packet and sends two, its own and the one from $D$.'}
  ], right:[
    {t:'eq', label:'Energy of node $i$', tex:'E_i=\\sum_{j:\\,(i,j)}e^{\\text{tx}}_{ij}\\,f_{ij}\\;+\\;e^{\\text{rx}}\\sum_{k:\\,(k,i)}f_{ki}',
      note:'Send cost on every arc out, receive cost on every arc in. $E_i$ is linear in the flows.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'The sink', html:'The sink is mains-powered. It has no energy row.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'$f_{AS}=2$ with $e^{\\text{tx}}_{AS}=15$, and $f_{DA}=1$ with $e^{\\text{rx}}=5$.<div class="nsep"></div>What is $E_A$?',
        ask:{key:'m8-node-energy', choices:['$30$','$35$','$45$'], answer:1,
          why:'$E_A=15\\cdot2+5\\cdot1=35$.'}}]}
  ]}
]},

{ id:'m8-balance', module:'M8', nav:'Flow balance with packet sources', title:'Flow balance with packet sources',
  objective:'Write the balance row of a packet-making node and of the sink.',
  keywords:'flow balance conservation packet source sink minus n minus one supply',
  src:'CH6 s.94', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 8 · Energy model'},
  {t:'title', text:'Flow balance with packet sources'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figSpoke({f:O.total.f, hi:['DA'], aria:'The packet of D enters A and leaves A again'}),
      caption:'What leaves $A$ is what enters it plus its own packet: $f_{AS}-f_{DA}=2-1=1$.'}
  ], right:[
    {t:'eq', label:'Balance at node $i$', tex:'\\sum_{j:\\,(i,j)}f_{ij}-\\sum_{k:\\,(k,i)}f_{ki}=\\begin{cases}1&i\\ne s\\\\-(|V|-1)&i=s\\end{cases}',
      note:'Outflow minus inflow, as in Module 7. A node is a source of one packet a round, and the sink collects all of them.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'One row too many', html:'The rows add to zero, so the sink row follows from the others. A model may keep it or drop it.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The ring network has $|V|=7$ nodes.<div class="nsep"></div>What is the right side of the sink row?',
        ask:{key:'m8-balance', choices:['$-6$','$-7$','$6$'], answer:0,
          why:'$-(|V|-1)=-(7-1)=-6$: six packets arrive and none leave.'}}]}
  ]}
]},

{ id:'m8-ex-energy', module:'M8', nav:'Worked example · direct or relay', title:'Worked example: direct or relay',
  objective:'Compare the energy of sending one packet straight to the sink and through a relay.',
  keywords:'worked example direct hop relay energy per packet comparison path loss',
  src:'CH6 s.93–94', slide:true, steps:3, blocks:[
  {t:'eyebrow', text:'Module 8 · Worked example'},
  {t:'title', text:'Worked example: direct or relay'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figSpoke({mode:'e', hi:['DS'], aria:'The long hop from D to the sink, and the two short hops through A'}),
      caption:'The long hop $(D,S)$ against the two short hops $(D,A)$ and $(A,S)$. The arcs carry $e^{\\text{tx}}$.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'$e^{\\text{tx}}(d)=5+10d^{2}$, $e^{\\text{rx}}=5$, $d_{DS}=2$, $d_{DA}=d_{AS}=1$.<div class="nsep"></div>Find the network energy of one packet from $D$ on each route.',
      ask:{key:'m8-ex-energy', q:'Which route uses less energy in total?', choices:['Direct','Through $A$'], answer:1,
        why:'The amplifier term grows with $d^{2}$, so two short hops cost less than one long one.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Solution · both routes', tex:'\\begin{aligned}\\text{direct}&:\\ e^{\\text{tx}}(2)=5+10\\cdot4=45\\\\\\text{relay}&:\\ e^{\\text{tx}}(1)+e^{\\text{rx}}+e^{\\text{tx}}(1)=15+5+15=35\\end{aligned}'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'ok', head:'Result', html:'The relay saves $45-35=10$ for the network. But $A$ now pays $20$ more, and $D$ pays $30$ less.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'err', head:'Common error', html:'Forgetting the receive cost at the relay. Without it the relay route seems to cost $30$.'}]}
  ]}
]},

/* ---------------------------------------------------------------- 8.2 ---- */
{ id:'m8-total', module:'M8', nav:'Minimum total energy', title:'Minimum total energy',
  objective:'Write the routing that spends the least energy over the whole network as a linear program.',
  keywords:'minimum total energy objective linear program flow balance energy rows bandwidth',
  src:'CH6 s.94', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 8 · Total and min-max energy'},
  {t:'title', text:'Minimum total energy'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figSpoke({mode:'d', aria:'The spoke with the length of each arc'}),
      caption:'The spoke: three arcs and two nodes that spend energy. Each arc carries its length.'}
  ], right:[
    {t:'eq', label:'Model', tex:'\\begin{aligned}\\min\\ &\\textstyle\\sum_{i\\ne s}E_i\\\\\\text{balance}&:\\ \\text{out}_i-\\text{in}_i=1\\quad i\\ne s\\\\\\text{energy}&:\\ E_i=\\textstyle\\sum_j e^{\\text{tx}}_{ij}f_{ij}+e^{\\text{rx}}\\sum_k f_{ki}\\\\&\\ \\ f_{ij}\\le B_{ij},\\quad f_{ij}\\ge0\\end{aligned}',
      note:'$B_{ij}$ is the bandwidth of the arc, in packets a round.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'A minimum-cost flow', html:'Substitute each $E_i$ into the objective. Each arc gets the cost $e^{\\text{tx}}_{ij}+e^{\\text{rx}}$, or $e^{\\text{tx}}_{ij}$ into the sink.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The spoke has three arcs and two nodes that spend energy.<div class="nsep"></div>How many variables does the model have?',
        ask:{key:'m8-total', choices:['$3$','$5$','$6$'], answer:1,
          why:'Three flows $f_{DA}$, $f_{DS}$, $f_{AS}$ and two energies $E_A$, $E_D$.'}}]}
  ]}
]},

{ id:'m8-ex-total', module:'M8', nav:'Worked example · least total energy', title:'Worked example: least total energy',
  objective:'Solve the minimum-total-energy routing of the spoke by hand.',
  keywords:'worked example minimum total energy spoke relay fraction x hotspot',
  src:'CH6 s.94–96', slide:true, steps:3, checks:[WSN(SP, 'total', {z:O.total.z, f:O.total.f, E:O.total.E}, {text:{f:false}})],
  blocks:[
  {t:'eyebrow', text:'Module 8 · Worked example'},
  {t:'title', text:'Worked example: least total energy'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figSpoke({f:O.total.f, E:O.total.E, peak:['A'], aria:'The optimal routing: D relays through A, and A spends the most'}),
      caption:'The optimum sends the packet of $D$ through $A$. Node $A$ is ringed: it spends the most.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'The spoke, each node making one packet.<div class="nsep"></div>Find the routing of least total energy.',
      ask:{key:'m8-ex-total', q:'Which node spends more at the optimum?', choices:['$A$','$D$'], answer:0,
        why:'$A$ sends its own packet and the one from $D$, and pays to receive.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Method · one unknown', tex:'\\begin{aligned}f_{DA}&=x,\\quad f_{DS}=1-x,\\quad f_{AS}=1+x\\\\E_D&=45(1-x)+15x=45-30x\\\\E_A&=15(1+x)+5x=15+20x\\end{aligned}'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'ok', head:'Solution', html:'$E_A+E_D=60-10x$ falls as $x$ grows, so $x=1$. Then $E_A=35$, $E_D=15$ and $z^{*}=50$.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'err', head:'Common error', html:'Reading a low total as a fair routing. Here $A$ spends $35$, more than twice the $15$ of $D$.'}]}
  ]}
]},

{ id:'m8-hotspot', module:'M8', nav:'Energy hotspots', title:'Energy hotspots',
  objective:'See why the least-total routing drains the relays next to the sink first.',
  keywords:'hotspot energy imbalance relay near sink battery first node dies total energy',
  src:'CH6 s.96', slide:true, steps:2, checks:[WSN(RG, 'total', {z:150}, {label:'ring network, total'})],
  blocks:[
  {t:'eyebrow', text:'Module 8 · Total and min-max energy'},
  {t:'title', text:'Energy hotspots'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>{ const E = ringE('total'); return W.bars(E, {peak:['A','B','C'], aria:'Energy of each node under the least-total routing'}); },
      caption:'Least-total routing on the two-ring network. The inner nodes $A$, $B$, $C$ each spend $35$, the outer nodes $15$.'}
  ], right:[
    {t:'note', kind:'def', head:'Hotspot', html:'A hotspot is a node that spends far more than the others. Near the sink, every relay carries the traffic of the nodes behind it.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Battery failure', html:'A node with an empty battery stops relaying. The nodes behind it then lose their route to the sink.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Every node starts with the same battery. The total energy is $150$ a round.<div class="nsep"></div>Which nodes run out first?',
        ask:{key:'m8-hotspot', choices:['The inner ring','The outer ring','All at once'], answer:0,
          why:'They spend $35$ a round against $15$ on the outer ring.'}}]}
  ]}
]},

{ id:'m8-minmax', module:'M8', nav:'Min-max energy', title:'Min-max energy',
  objective:'Turn the minimum of the largest node energy into a linear program with one added variable.',
  keywords:'min max bottleneck energy epigraph form auxiliary variable linear program transformation',
  src:'CH6 s.97', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 8 · Total and min-max energy'},
  {t:'title', text:'Min-max energy'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>W.bars(ringE('minmax'), {peak:['A','B','C','D','E','F'], aria:'Energy of each node under min-max routing: all equal'}),
      caption:'Min-max routing on the two-ring network. Every node spends $27$, so no node is a hotspot.'}
  ], right:[
    {t:'note', kind:'def', head:'The goal', html:'Make the busiest node as idle as possible: $\\min\\ \\max_i E_i$. The function $\\max_i E_i$ is not linear.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Epigraph form', tex:'\\min\\ \\max_i E_i\\quad\\Longleftrightarrow\\quad\\begin{aligned}\\min\\ &E\\\\E_i&\\le E\\quad i\\ne s\\end{aligned}',
        note:'$E$ is a new variable, an upper bound on every $E_i$. At the optimum it sits on the largest $E_i$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'At a feasible point $E_A=30$, $E_D=20$ and $E=40$.<div class="nsep"></div>Can the solver lower $E$?',
        ask:{key:'m8-minmax', choices:['Yes, to $30$','No'], answer:0,
          why:'Both rows $E_A\\le E$ and $E_D\\le E$ still hold at $E=30$.'}}]}
  ]}
]},

{ id:'m8-ex-minmax', module:'M8', nav:'Worked example · min-max energy', title:'Worked example: min-max energy',
  objective:'Solve the min-max routing of the spoke and compare it with the least-total routing.',
  keywords:'worked example min max energy split fraction 0.6 equal energy bottleneck 27',
  src:'CH6 s.97–99', slide:true, steps:3, checks:[WSN(SP, 'minmax', {z:O.minmax.z, f:O.minmax.f, E:O.minmax.E}, {text:{f:false}})],
  blocks:[
  {t:'eyebrow', text:'Module 8 · Worked example'},
  {t:'title', text:'Worked example: min-max energy'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figSpoke({f:O.minmax.f, E:O.minmax.E, peak:['A','D'], aria:'D splits its packet: 0.6 through A and 0.4 direct; both nodes spend 27'}),
      caption:'$D$ splits its packet: $0.6$ through $A$ and $0.4$ straight to the sink. Both nodes spend $27$.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'The spoke, with $E_D=45-30x$ and $E_A=15+20x$ from the last example.<div class="nsep"></div>Find the routing that minimizes $\\max(E_A,E_D)$.',
      ask:{key:'m8-ex-minmax', q:'At the optimum, how do $E_A$ and $E_D$ compare?', choices:['Equal','$E_A$ larger'], answer:0,
        why:'$E_D$ falls and $E_A$ rises with $x$, so the maximum is least where they meet.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Solution · the two rows meet', tex:'\\begin{aligned}45-30x&=15+20x\\\\30&=50x\\\\x&=0.6\\end{aligned}'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'ok', head:'Solution', html:'$E^{*}=15+20\\cdot0.6=27$. The total is $54$, up from $50$, while the peak falls from $35$ to $27$.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'err', head:'Common error', html:'Rounding the split to a whole route. Either $x=0$ or $x=1$ gives a peak of $45$ or $35$.'}]}
  ]}
]},

/* ---------------------------------------------------------------- 8.3 ---- */
{ id:'m8-life', module:'M8', nav:'Maximum lifetime', title:'Maximum lifetime',
  objective:'Write the routing that keeps every battery alive for the most rounds.',
  keywords:'maximum lifetime rounds battery E0 first node dies flow over lifetime T variable',
  src:'CH6 s.100', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 8 · Lifetime, throughput, hop count'},
  {t:'title', text:'Maximum lifetime'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figSpoke({f:O.life.f, aria:'Packets sent over the whole lifetime on each arc'}),
      caption:'The flows now count packets over the whole lifetime, not in one round. With $E_0=270$, the spoke lasts $10$ rounds.'}
  ], right:[
    {t:'note', kind:'def', head:'Lifetime', html:'The lifetime $T$ is the number of rounds until the first node empties its battery $E_0$.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Model', tex:'\\begin{aligned}\\max\\ &T\\\\\\text{out}_i-\\text{in}_i&=T\\quad i\\ne s\\\\E_i&\\le E_0\\quad i\\ne s\\\\f_{ij}&\\le T\\,B_{ij}\\end{aligned}',
        note:'Over $T$ rounds a node makes $T$ packets. $T$ multiplies only variables by constants, so the model stays linear.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The flow $f_{DA}=6$ in the figure.<div class="nsep"></div>What does it count?',
        ask:{key:'m8-life', choices:['Packets in one round','Packets over the lifetime'], answer:1,
          why:'The balance row gives each node $T$ packets in all, here $T=10$.'}}]}
  ]}
]},

{ id:'m8-life-lp', module:'M8', nav:'Lifetime and min-max', title:'Lifetime and min-max',
  objective:'Show by the substitution g = f/T that the maximum lifetime equals the battery divided by the min-max energy.',
  keywords:'substitution one over T per round flow g tau equivalence lifetime min max E0 over E star',
  src:'CH6 s.100–102', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 8 · Lifetime, throughput, hop count'},
  {t:'title', text:'Lifetime and min-max'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figSpoke({f:O.minmax.f, E:O.minmax.E, peak:['A','D'], aria:'The per-round flows of the lifetime optimum are the min-max flows'}),
      caption:'Divide the lifetime flows $6$, $4$, $16$ by $T=10$. The result is the min-max routing of one round.'}
  ], right:[
    {t:'eq', label:'Step 1 · per-round flows', tex:'g_{ij}=\\frac{f_{ij}}{T},\\qquad \\text{out}_i(g)-\\text{in}_i(g)=1',
      note:'Dividing the balance rows by $T$ gives the rows of one round.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 2 · put $\\tau=1/T$', tex:'T\\,E_i(g)\\le E_0\\ \\Longleftrightarrow\\ E_i(g)\\le E_0\\,\\tau',
        note:'Maximizing $T$ is minimizing $\\tau$, and $E=E_0\\tau$ is the min-max bound. So $T^{*}=E_0/E^{*}$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The min-max energy of the spoke is $E^{*}=27$ and each battery holds $E_0=270$.<div class="nsep"></div>What is the lifetime?',
        ask:{key:'m8-life-lp', choices:['$10$ rounds','$27$ rounds','$270$ rounds'], answer:0,
          why:'$T^{*}=E_0/E^{*}=270/27=10$.'}}]}
  ]}
]},

{ id:'m8-ex-life', module:'M8', nav:'Worked example · lifetime', title:'Worked example: lifetime',
  objective:'Solve the maximum-lifetime model of the spoke and check every battery.',
  keywords:'worked example maximum lifetime T 10 rounds battery 270 flows check',
  src:'CH6 s.100–102', slide:true, steps:3, checks:[WSN(SP, 'life', {z:O.life.z, f:O.life.f, E:O.life.E}, {E0:O.life.E0})],
  blocks:[
  {t:'eyebrow', text:'Module 8 · Worked example'},
  {t:'title', text:'Worked example: lifetime'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figSpoke({f:O.life.f, E:O.life.E, peak:['A','D'], aria:'Lifetime flows: 6 through A, 4 direct, 16 from A to the sink; both batteries empty together'}),
      caption:'Over the lifetime $D$ sends $6$ packets through $A$ and $4$ direct. Both batteries empty in the same round.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'The spoke, $E_0=270$ for $A$ and $D$, no bandwidth limit.<div class="nsep"></div>Find $T^{*}$ and the lifetime flows.',
      ask:{key:'m8-ex-life', q:'Which rows are tight at the optimum?', choices:['Only $E_A\\le E_0$','Both battery rows'], answer:1,
        why:'With one battery slack, $T$ could still grow by shifting load.'}},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'ok', head:'Solution', html:'$T^{*}=270/27=10$. Scale the min-max flows by $10$: $f_{DA}=6$, $f_{DS}=4$, $f_{AS}=16$.'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Check · both batteries', tex:'\\begin{aligned}E_A&=15\\cdot16+5\\cdot6=240+30=270\\\\E_D&=15\\cdot6+45\\cdot4=90+180=270\\end{aligned}'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'err', head:'Common error', html:'Writing $\\text{out}_i-\\text{in}_i=1$ in the lifetime model. Over $T$ rounds each node makes $T$ packets, so the right side is $T$.'}]}
  ]}
]},

{ id:'m8-thr', module:'M8', nav:'Maximum throughput', title:'Maximum throughput',
  objective:'Write the model that finds the largest common packet rate every node can deliver within its energy budget.',
  keywords:'maximum throughput common rate lambda energy budget per round fairness delivered packets',
  src:'CH6 s.103', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 8 · Lifetime, throughput, hop count'},
  {t:'title', text:'Maximum throughput'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figSpoke({f:O.thr.f, aria:'The throughput optimum: each node delivers half a packet a round'}),
      caption:'With a budget of $13.5$ a round, each node can deliver $\\lambda=0.5$ packet a round.'}
  ], right:[
    {t:'note', kind:'def', head:'Common rate', html:'Every node sends at the same rate $\\lambda$, in packets a round. One common rate keeps any node from being starved.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Model', tex:'\\begin{aligned}\\max\\ &\\lambda\\\\\\text{out}_i-\\text{in}_i&=\\lambda\\quad i\\ne s\\\\E_i&\\le E_0,\\quad f_{ij}\\le B_{ij}\\\\0\\le\\lambda&\\le1\\end{aligned}',
        note:'$E_0$ is now a budget for one round. The sink receives $(|V|-1)\\lambda$ packets a round.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The spoke delivers $\\lambda=0.5$ from each of its two nodes.<div class="nsep"></div>How many packets reach the sink a round?',
        ask:{key:'m8-thr', choices:['$0.5$','$1$','$2$'], answer:1,
          why:'$(|V|-1)\\lambda=2\\cdot0.5=1$.'}}]}
  ]}
]},

{ id:'m8-ex-thr', module:'M8', nav:'Worked example · throughput', title:'Worked example: throughput',
  objective:'Solve the maximum-throughput model of the spoke with an energy budget of 13.5 a round.',
  keywords:'worked example maximum throughput lambda 0.5 budget 13.5 scaling min max',
  src:'CH6 s.103–105', slide:true, steps:3, checks:[WSN(SP, 'thr', {z:O.thr.z, f:O.thr.f, E:O.thr.E}, {E0:O.thr.E0})],
  blocks:[
  {t:'eyebrow', text:'Module 8 · Worked example'},
  {t:'title', text:'Worked example: throughput'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figSpoke({f:O.thr.f, E:O.thr.E, peak:['A','D'], aria:'Throughput flows 0.3, 0.2 and 0.8, with both nodes at the budget'}),
      caption:'At $\\lambda=0.5$ both nodes reach the budget $13.5$. The flows are the min-max flows times $0.5$.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'The spoke, a budget $E_0=13.5$ a round for $A$ and $D$, no bandwidth limit.<div class="nsep"></div>Find $\\lambda^{*}$ and the flows.',
      ask:{key:'m8-ex-thr', q:'Is the cap $\\lambda\\le1$ tight?', choices:['Yes','No'], answer:1,
        why:'A rate of $1$ needs $27$ a round, above the budget.'}},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'ok', head:'Solution', html:'At rate $\\lambda$ the least peak is $27\\lambda$. So $27\\lambda\\le13.5$ gives $\\lambda^{*}=0.5$, with $f_{DA}=0.3$, $f_{DS}=0.2$, $f_{AS}=0.8$.'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Check · both budgets', tex:'\\begin{aligned}E_A&=15\\cdot0.8+5\\cdot0.3=12+1.5=13.5\\\\E_D&=15\\cdot0.3+45\\cdot0.2=4.5+9=13.5\\end{aligned}'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'err', head:'Common error', html:'Leaving out the cap $\\lambda\\le1$. With a large budget the rate would exceed the one packet a node makes.'}]}
  ]}
]},

{ id:'m8-hop', module:'M8', nav:'Minimum hop count', title:'Minimum hop count',
  objective:'Write the minimum hop count as a flow model and relate it to the shortest route.',
  keywords:'minimum hop count delay sum of flows shortest route unit weight integral',
  src:'CH6 s.106', slide:true, steps:2, checks:[WSN(SP, 'hop', {z:O.hop0.z, f:O.hop0.f}, {E0:100, label:'spoke, hop count, no binding budget', text:{f:false}})],
  blocks:[
  {t:'eyebrow', text:'Module 8 · Lifetime, throughput, hop count'},
  {t:'title', text:'Minimum hop count'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figSpoke({f:O.hop0.f, E:O.hop0.E, peak:['D'], aria:'Fewest hops: each node sends straight to the sink'}),
      caption:'With no binding budget, each node sends straight to the sink: $2$ hops in all. $D$ spends $45$.'}
  ], right:[
    {t:'eq', label:'Model', tex:'\\begin{aligned}\\min\\ &\\textstyle\\sum_{(i,j)}f_{ij}\\\\\\text{out}_i-\\text{in}_i&=1\\quad i\\ne s\\\\E_i&\\le E_0,\\quad f_{ij}\\le B_{ij}\\end{aligned}',
      note:'A packet that crosses $k$ arcs adds $k$ to $\\sum f_{ij}$. The objective is the total hop count, a measure of delay.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Shortest route', html:'Without the energy rows this is a shortest-route LP with every arc weight $1$. With integral supplies and integral bandwidths, the optimum is integral, as in Module 7.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'In the spoke, $D$ sends direct and $A$ sends direct.<div class="nsep"></div>What is the hop count?',
        ask:{key:'m8-hop', choices:['$2$','$3$'], answer:0,
          why:'$f_{DS}+f_{AS}=1+1=2$.'}}]}
  ]}
]},

{ id:'m8-ex-hop', module:'M8', nav:'Worked example · hop count with a budget', title:'Worked example: hop count with a budget',
  objective:'Solve the minimum hop count of the spoke when an energy budget forces part of the traffic through the relay.',
  keywords:'worked example minimum hop count energy budget 30 fractional flow 2.5 hops side constraint',
  src:'CH6 s.106–108', slide:true, steps:3, checks:[WSN(SP, 'hop', {z:O.hop.z, f:O.hop.f, E:O.hop.E}, {E0:O.hop.E0, text:{f:false}})],
  blocks:[
  {t:'eyebrow', text:'Module 8 · Worked example'},
  {t:'title', text:'Worked example: hop count with a budget'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figSpoke({f:O.hop.f, E:O.hop.E, peak:['D'], aria:'Under the budget 30, D sends half its packet through A'}),
      caption:'Under the budget $E_0=30$, $D$ sends half its packet through $A$. $D$ sits at the budget.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'The spoke, a budget $E_0=30$ a round, with $f_{DA}=x$.<div class="nsep"></div>Find the least hop count.',
      ask:{key:'m8-ex-hop', q:'Can $D$ still send all its packet direct?', choices:['Yes','No'], answer:1,
        why:'The direct hop costs $D$ $45$, above the budget $30$.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Method · the two budget rows', tex:'\\begin{aligned}E_D=45-30x\\le30&\\ \\Rightarrow\\ x\\ge0.5\\\\E_A=15+20x\\le30&\\ \\Rightarrow\\ x\\le0.75\\end{aligned}'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'ok', head:'Solution', html:'The hop count is $x+(1-x)+(1+x)=2+x$, least at $x=0.5$. So $H^{*}=2.5$, with $E_D=30$ and $E_A=25$.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'err', head:'Common error', html:'Expecting whole routes because the model looks like a shortest route. The budget row is a side constraint, and the optimum is fractional.'}]}
  ]}
]},

{ id:'m8-side', module:'M8', nav:'Side constraints', title:'Side constraints in wireless models',
  objective:'List the side constraints of wireless routing models and say what each does to integrality.',
  keywords:'side constraints range bandwidth energy budget unsplittable binary MIP integrality unimodular',
  src:'CH6 s.94, s.109', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 8 · Lifetime, throughput, hop count'},
  {t:'title', text:'Side constraints in wireless models'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>chain(['flow balance', '+ energy rows: not TU', '+ bandwidth', '+ unsplittable: a MIP'], {rows:true, bw:320, bh:58, vgap:30, w:560}),
      caption:'A wireless model starts as a flow program and adds rows. Energy rows break total unimodularity; unsplittable packets need integers.'}
  ], right:[
    {t:'note', kind:'def', head:'Rows a model adds', html:'Range decides the arcs. Bandwidth bounds each flow. Energy rows bound each node’s energy.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Integrality', html:'An energy row has coefficients such as $15$ and $45$, so the matrix is not TU. Integral data no longer give integral flows.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Each packet must follow one route, so $f_{ij}$ must be whole.<div class="nsep"></div>Which kind of model is it now?',
        ask:{key:'m8-side', choices:['A linear program','A mixed-integer program'], answer:1,
          why:'Integer flows plus continuous energies give a MIP, solved by branch and bound.'}}]}
  ]}
]},

/* ---------------------------------------------------------------- 8.4 ---- */
{ id:'m8-solvers', module:'M8', nav:'Solvers', title:'Solvers',
  objective:'Name what an LP or MIP solver does and which solvers are in common use.',
  keywords:'solver HiGHS CBC Gurobi CPLEX simplex interior point branch and cut open source commercial',
  src:'Syllabus week 13', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 8 · Solvers in practice'},
  {t:'title', text:'Solvers'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>chain(['model', 'solver', 'answer'], {bw:140, h:220}),
      caption:'A solver takes a model in a standard form and returns a status, the variable values and the objective.'}
  ], right:[
    {t:'note', kind:'def', head:'Solver', html:'A solver is a program that solves a model of one class: LP, MIP or another. It runs the algorithms of this course at scale.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Inside a solver', html:'LP: the simplex method or an interior-point method. MIP: branch and bound with cutting planes. HiGHS and CBC are open source. Gurobi and CPLEX are commercial.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The unsplittable routing model has integer flows.<div class="nsep"></div>Which method will the solver run?',
        ask:{key:'m8-solvers', choices:['The simplex method alone','Branch and bound'], answer:1,
          why:'Integer variables need branch and bound. Each node of the tree solves an LP.'}}]}
  ]}
]},

{ id:'m8-modelling', module:'M8', nav:'Modelling languages', title:'Modelling languages',
  objective:'See how a modelling language states sets, parameters, variables, objective and constraints apart from the data.',
  keywords:'modelling language PuLP Pyomo JuMP AMPL algebraic model sets parameters indexed constraints data',
  src:'Syllabus week 13', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 8 · Solvers in practice'},
  {t:'title', text:'Modelling languages'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>chain(['\\text{sets}\\ V,\\ \\mathcal A', '\\text{parameters}\\ d_{ij},\\ E_0', '\\text{variables}\\ f_{ij}', 'objective, rows'], {rows:true, bw:320, bh:56, vgap:28, w:560}),
      caption:'A modelling language writes the model in the order of the mathematics. The data fill the sets and parameters.'}
  ], right:[
    {t:'note', kind:'def', head:'Modelling language', html:'A modelling language lets you write a model in algebraic form and passes it to a solver. PuLP, Pyomo, JuMP and AMPL are examples.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Model and data', html:'One indexed row, such as a balance row for each node, covers any network. A new network changes the data, not the model.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The spoke model is run on the two-ring network.<div class="nsep"></div>What must change in the code?',
        ask:{key:'m8-modelling', choices:['The sets and parameters','The rows of the model'], answer:0,
          why:'The rows are written once over the sets. Only the nodes, arcs and distances change.'}}]}
  ]}
]},

{ id:'m8-status', module:'M8', nav:'Reading a solver’s answer', title:'Reading a solver’s answer',
  objective:'Read the status a solver returns and recognize round-off in its values.',
  keywords:'solver status optimal infeasible unbounded time limit solution found sol_status tolerance round-off',
  src:'Syllabus week 13', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 8 · Solvers in practice'},
  {t:'title', text:'Reading a solver’s answer'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>chain(['status', 'values', 'check'], {bw:140, h:220}),
      caption:'Read the status first. Use the values only when the status says they are optimal, then check them against the rows.'}
  ], right:[
    {t:'note', kind:'def', head:'Status', html:'Optimal, infeasible or unbounded, as in Modules 3 and 4. Under a time limit a MIP solver may stop with a feasible point that is not proved optimal.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Tolerances', html:'A solver works in floating point with tolerances near $10^{-9}$. It may print $0.6000000001$ for $0.6$, or $-10^{-12}$ for $0$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The budget $E_0=20$ is below the min-max energy $27$ of the spoke.<div class="nsep"></div>What status does the throughput model return?',
        ask:{key:'m8-status', choices:['Infeasible','Optimal'], answer:1,
          why:'$\\lambda=0$ is always feasible, and $\\lambda^{*}=20/27$. The hop-count model with $E_0=20$ is infeasible.'}}]}
  ]}
]},

/* ---------------------------------------------------------------- 8.5 ---- */
{ id:'m8-paper', module:'M8', nav:'Reading a paper’s model', title:'Reading a paper’s model',
  objective:'Read the model in a research paper and sort its parts into sets, parameters, variables, objective and constraints.',
  keywords:'term project research paper model extraction table sets parameters variables objective constraints notation',
  src:'Syllabus week 14', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 8 · A paper’s model'},
  {t:'title', text:'Reading a paper’s model'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>chain(['sets', 'parameters', 'variables', 'objective', 'constraints'], {rows:true, bw:240, bh:50, vgap:24, w:560}),
      caption:'Five parts make a model. Find each one in the paper before you write any code.'}
  ], right:[
    {t:'note', kind:'def', head:'Extraction table', html:'One row per symbol: its name, its kind, its meaning, its unit and its value. Every symbol of the model gets a row.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Sections of a paper', html:'The system model section gives sets and parameters. The problem statement gives variables, objective and constraints. The results section gives the values used.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A paper writes $\\max\\ T$ and uses $E_0$ without stating its value.<div class="nsep"></div>What do you write in the table?',
        ask:{key:'m8-paper', choices:['Leave $E_0$ out','Mark $E_0$ as missing'], answer:1,
          why:'A missing value must be found or assumed, and the assumption reported.'}}]}
  ]}
]},

{ id:'m8-ex-paper', module:'M8', nav:'Worked example · an extraction table', title:'Worked example: an extraction table',
  objective:'Fill the extraction table of the maximum-lifetime model.',
  keywords:'worked example extraction table lifetime model symbols kind meaning unit value',
  src:'Syllabus week 14', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 8 · Worked example'},
  {t:'title', text:'Worked example: an extraction table'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figSpoke({mode:'d', aria:'The spoke, as the network of the model being read'}),
      caption:'Read the lifetime model of Section 8.3 as if it came from a paper. The spoke is its network.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'The lifetime model: $\\max T$, balance rows equal to $T$, $E_i\\le E_0$.<div class="nsep"></div>Fill the extraction table.',
      ask:{key:'m8-ex-paper', q:'What kind of symbol is $T$?', choices:['A parameter','A variable'], answer:1,
        why:'The solver chooses $T$, and it is the objective.'}},
    {t:'reveal', at:1, items:[
      {t:'body', html:'<div class="tab-scroll"><table class="tableau sm"><thead><tr><th>Symbol</th><th>Kind</th><th>Meaning</th><th>Value</th></tr></thead><tbody>'
        + '<tr><th>$V,\\ \\mathcal A$</th><td>sets</td><td>nodes, arcs</td><td>$3$, $3$</td></tr>'
        + '<tr><th>$d_{ij}$</th><td>parameter</td><td>arc length</td><td>$1$, $1$, $2$</td></tr>'
        + '<tr><th>$e_{\\text{el}},\\ \\varepsilon,\\ \\alpha$</th><td>parameters</td><td>energy model</td><td>$5$, $10$, $2$</td></tr>'
        + '<tr><th>$E_0$</th><td>parameter</td><td>battery, $\\mu$J</td><td>$270$</td></tr>'
        + '<tr><th>$f_{ij},\\ T$</th><td>variables</td><td>packets, rounds</td><td>solver</td></tr>'
        + '</tbody></table></div>'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'err', head:'Common error', html:'Writing a variable as a parameter. If the paper optimizes a symbol, it is a variable, even when the paper reports its value.'}]}
  ]}
]},

{ id:'m8-reproduce', module:'M8', nav:'Reproducing a paper’s model', title:'Reproducing a paper’s model',
  objective:'Follow the steps that take a paper’s model to a reproduced number and one new result.',
  keywords:'term project workflow reproduce reported number vary parameter report PuLP code',
  src:'Syllabus week 14', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 8 · A paper’s model'},
  {t:'title', text:'Reproducing a paper’s model'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>chain(['1. pick a paper', '2. extraction table', '3. code in PuLP', '4. reproduce one number', '5. vary one parameter', '6. report'], {rows:true, bw:330, bh:46, vgap:20, w:560, fs:16}),
      caption:'Six steps from a paper to a report. Step 4 is the test that the code is the paper’s model.'}
  ], right:[
    {t:'note', kind:'def', head:'Reproduce', html:'To reproduce a result is to get the paper’s number from your own code and the paper’s data.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Then extend', html:'Change one parameter, such as $E_0$ or $\\alpha$, and solve again. Report the trend, and say why the model gives it.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Your code gives $T^{*}=9.6$ where the paper reports $10$.<div class="nsep"></div>What comes next?',
        ask:{key:'m8-reproduce', choices:['Report $9.6$ as a new result','Find the difference first'], answer:1,
          why:'A gap means the code and the paper differ in a row, a value or a unit.'}}]}
  ]}
]},

{ id:'m8-reproduce-b', module:'M8', nav:'Checks before you report', title:'Checks before you report',
  objective:'Check a reproduced model on a small case, its units and its constraints before reporting.',
  keywords:'term project checks small case hand solution units constraint check sensitivity report',
  src:'Syllabus week 14', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 8 · A paper’s model'},
  {t:'title', text:'Checks before you report'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figSpoke({f:O.life.f, E:O.life.E, peak:['A','D'], aria:'A small case with a known answer: the spoke lasts 10 rounds'}),
      caption:'A small case you can solve by hand. The code must return $T^{*}=10$ here before it runs on the paper’s network.'}
  ], right:[
    {t:'note', kind:'def', head:'Small case first', html:'Run the code on a network you can solve by hand, such as the spoke. Its answer is known, so an error shows at once.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Units and rows', html:'Convert every value to one set of units. Then substitute the solution into every row, as a Check step does.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The code gives $T^{*}=10$ on the spoke with $E_0=270$, but the paper states $E_0=0.27$ mJ.<div class="nsep"></div>What is $E_0$ in $\\mu$J?',
        ask:{key:'m8-reproduce-b', choices:['$0.27$','$270$'], answer:1,
          why:'$1\\ \\text{mJ}=1000\\ \\mu\\text{J}$, so $0.27\\ \\text{mJ}=270\\ \\mu\\text{J}$.'}}]}
  ]}
]},

/* ---------------------------------------------------------------- 8.6 ---- */
{ id:'m8-quick', module:'M8', nav:'Quick check', title:'Quick check',
  objective:'Check the module ideas with six short predictions.',
  keywords:'quick check predict energy relay min max lifetime throughput hop count solver',
  budget:'a set of six prediction cards. The questions carry no figure',
  slide:true, steps:0, blocks:[
  {t:'eyebrow', text:'Module 8 · Quick check'},
  {t:'title', text:'Quick check'},
  {t:'grid', cols:3, gap:'22px 20px', style:'flex:1;grid-auto-rows:1fr;padding-bottom:8px', items:[
    [{t:'note', kind:'def', head:'Path loss', html:'With $\\alpha=2$, doubling a hop’s length multiplies its amplifier term by',
      ask:{key:'m8-qc0', choices:['$2$','$4$'], answer:1,
        why:'$\\varepsilon(2d)^{2}=4\\,\\varepsilon d^{2}$.'}}],
    [{t:'note', kind:'def', head:'Relay', html:'A relay that forwards one packet over a hop of length $1$ spends',
      ask:{key:'m8-qc1', choices:['$15$','$20$'], answer:1,
        why:'$e^{\\text{rx}}+e^{\\text{tx}}(1)=5+15=20$.'}}],
    [{t:'note', kind:'def', head:'Min-max', html:'The rows $E_i\\le E$ with $\\min E$ make min-max',
      ask:{key:'m8-qc2', choices:['a linear program','a nonlinear program'], answer:0,
        why:'Every row and the objective are linear in $f$, $E_i$ and $E$.'}}],
    [{t:'note', kind:'def', head:'Lifetime', html:'Doubling every battery $E_0$ changes the lifetime $T^{*}$ by a factor',
      ask:{key:'m8-qc3', choices:['$2$','$4$'], answer:0,
        why:'$T^{*}=E_0/E^{*}$ is linear in $E_0$.'}}],
    [{t:'note', kind:'def', head:'Hop count', html:'With no energy rows, the minimum hop count is',
      ask:{key:'m8-qc4', choices:['a shortest route','a min-max problem'], answer:0,
        why:'Every arc has weight $1$. Each node takes its fewest-hop route.'}},],
    [{t:'note', kind:'def', head:'Status', html:'A MIP stopped by a time limit with a feasible point is',
      ask:{key:'m8-qc5', choices:['proved optimal','not proved optimal'], answer:1,
        why:'The bound may still be below the incumbent. The gap is not closed.'}}]
  ]}
]},

{ id:'m8-synth', module:'M8', nav:'Summary', title:'Module 8 summary',
  objective:'Collect the results this module carries forward.',
  keywords:'summary wireless energy model total min max lifetime throughput hop solver paper recall',
  dark:true, steps:0, blocks:[
  {t:'eyebrow', text:'Module 8 · Summary'},
  {t:'title', text:'Module 8 summary'},
  {t:'raw', html:()=>RECALL.deck('m8', [
    {q:'What does a packet cost to send and to receive?', glyph:GL.spoke,
     a:'$e^{\\text{tx}}(d)=e_{\\text{el}}+\\varepsilon d^{\\alpha}$ to send over distance $d$, and $e^{\\text{rx}}=e_{\\text{el}}$ to receive. Here $15$ over $d=1$, $45$ over $d=2$, and $5$.'},
    {q:'What is the energy of a node?', glyph:GL.spoke,
     a:'$E_i=\\sum_j e^{\\text{tx}}_{ij}f_{ij}+e^{\\text{rx}}\\sum_k f_{ki}$: linear in the flows. The sink has no energy row.'},
    {q:'What does the balance row say?', glyph:GL.spoke,
     a:'Outflow minus inflow is $1$ at each node and $-(|V|-1)$ at the sink, or $T$ and $\\lambda$ in the lifetime and throughput models.'},
    {q:'What does least total energy do to the relays?', glyph:GL.bars,
     a:'It routes outer traffic through the relays near the sink. They become hotspots: $35$ against $15$ on the spoke.'},
    {q:'How is min-max energy made linear?', glyph:GL.flat,
     a:'Add a variable $E$ with $E_i\\le E$ for every node and minimize $E$. On the spoke $E^{*}=27$, at the split $x=0.6$.'},
    {q:'How are lifetime and min-max related?', glyph:GL.flat,
     a:'With $g=f/T$ and $\\tau=1/T$ the lifetime model becomes min-max, so $T^{*}=E_0/E^{*}$. On the spoke $270/27=10$ rounds.'},
    {q:'What is the throughput model?', glyph:GL.bars,
     a:'Maximize a common rate $\\lambda\\le1$ with $E_i\\le E_0$ a round. Without bandwidth limits $\\lambda^{*}=\\min(1,E_0/E^{*})$.'},
    {q:'When is a minimum hop count fractional?', glyph:GL.bars,
     a:'With no energy rows and integral bandwidths it is a shortest route, and its optimum is integral. A budget row is a side constraint: on the spoke $E_0=30$ gives $H^{*}=2.5$.'},
    {q:'What does a solver return?', glyph:GL.model,
     a:'A status and values. Use the values only when the status is optimal, and allow for round-off near $10^{-9}$.'},
    {q:'How is a paper’s model reproduced?', glyph:GL.model,
     a:'Extract the table of sets, parameters, variables, objective and constraints. Code it, test a small case, reproduce one number, then vary one parameter.'}
  ], {cols:2})}
]},

/* ---------------------------------------------------------------- lab ---- */
{ id:'m8-lab-wireless', module:'M8', nav:'Laboratory {lab} · Wireless routing', title:'Laboratory {lab} · Wireless routing',
  objective:'Choose the objective, the path-loss exponent and the energy budget, and see the routed flows and the per-node energy change.',
  keywords:'laboratory wireless routing objective total min max lifetime throughput hop count energy bars two rings',
  slide:true, steps:0, blocks:[
  {t:'eyebrow', text:'Module 8 · Lifetime, throughput, hop count'},
  {t:'title', text:'Laboratory {lab} · Wireless routing'},
  {t:'lab', id:'W8'}
]},

/* ---------------------------------------------------------------- code ---- */
{ id:'m8-code-energy', module:'M8', nav:'Code · Energy model', title:'The energy model in code',
  objective:'Build the arc set and the energy of each node in Python and solve one routing.',
  keywords:'code python pulp energy model arc set range node energy',
  slide:true, steps:0, budget:'a code page: the program prints its own result', blocks:[
  {t:'eyebrow', text:'Module 8 · Energy model in code'},
  {t:'title', text:'The energy model in code'},
  {t:'raw', html:()=>CODEBANK.page('m8-code-energy')}
]},
{ id:'m8-code-minmax', module:'M8', nav:'Code · Total and min-max', title:'Total and min-max energy in code',
  objective:'Solve the minimum-total and min-max energy routings in PuLP.',
  keywords:'code python pulp minimum total energy min max epigraph two rings',
  slide:true, steps:0, budget:'a code page: the program prints its own result', blocks:[
  {t:'eyebrow', text:'Module 8 · Total and min-max in code'},
  {t:'title', text:'Total and min-max energy in code'},
  {t:'raw', html:()=>CODEBANK.page('m8-code-minmax')}
]},
{ id:'m8-code-life', module:'M8', nav:'Code · Lifetime, throughput, hop count', title:'Lifetime, throughput and hop count in code',
  objective:'Solve the lifetime, throughput and hop-count models in PuLP.',
  keywords:'code python pulp maximum lifetime throughput lambda hop count budget',
  slide:true, steps:0, budget:'a code page: the program prints its own result', blocks:[
  {t:'eyebrow', text:'Module 8 · Lifetime, throughput, hop count in code'},
  {t:'title', text:'Lifetime, throughput and hop count in code'},
  {t:'raw', html:()=>CODEBANK.page('m8-code-life')}
]},
{ id:'m8-code-practice', module:'M8', nav:'Code · Solvers in practice', title:'Solvers in practice in code',
  objective:'Read solver status, round-off and time limits in PuLP.',
  keywords:'code python pulp status infeasible time limit sol_status round off unsplittable',
  slide:true, steps:0, budget:'a code page: the program prints its own result', blocks:[
  {t:'eyebrow', text:'Module 8 · Solvers in practice in code'},
  {t:'title', text:'Solvers in practice in code'},
  {t:'raw', html:()=>CODEBANK.page('m8-code-practice')}
]},
{ id:'m8-code-reproduce', module:'M8', nav:'Code · Reproducing a model', title:'Reproducing a model in code',
  objective:'Code a model from its extraction table, reproduce one number and vary one parameter.',
  keywords:'code python pulp reproduce extraction table sweep parameter lifetime',
  slide:true, steps:0, budget:'a code page: the program prints its own result', blocks:[
  {t:'eyebrow', text:'Module 8 · Reproducing a model in code'},
  {t:'title', text:'Reproducing a model in code'},
  {t:'raw', html:()=>CODEBANK.page('m8-code-reproduce')}
]}

];
window.SCENES_M8 = SC;
})();
