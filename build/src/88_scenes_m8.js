/* ==========================================================================
   Module 8 — Optimization in Wireless Networks.

   A multi-hop wireless network sends every node's packets to a sink. The
   radio spends energy to send and to receive, so a routing is a flow with
   an energy row at every node. Section 8.1 builds the energy model, 8.2 the
   minimum-total and min-max objectives, 8.3 lifetime, throughput and hop
   count, 8.4 solvers and modelling languages, and 8.5 the term-project
   workflow: reading a paper's model and reproducing it.

   Every teaching scene runs on the lecture network NET8.W19: the sink 1 and
   three rings of six nodes, an arc between every pair within range 1.5, and
   the energy model e_tx = 50 + 0.01 d^2, e_rx = 50, in nJ per packet. The
   symmetry of the rings makes every optimum derivable by hand: a lower
   bound from the ring-1 nodes, which alone reach the sink, and a routing
   that meets it. All data and every stated optimum live in
   build/src/77_labs_m8.js; verify/verify_m8.py rebuilds each model from the
   raw data and solves it with SciPy (HiGHS). The laboratory keeps its own
   small network (NET8.RING) inside the size limits of the teaching solver.

   Every teaching scene is a slide (DESIGN.md): one figure on the left, two
   to four cards on the right, one prediction card headed Given. Colour
   follows the optimization roles: an arc that carries flow in the flow
   role, thick and labelled with its amount; a link without flow muted; the
   node or arc a slide talks about in the iterate role; a capacity or a
   budget in the constraint role.
   ========================================================================== */
(function(){
const P = PLOT, W = window.NET8, G = W.W19, O = G.OPT, N = W.N;

/* ---- the machine-readable side of a scene: verify/verify_m8.py ---------- */
/* a bandwidth table keyed as wirelesscheck.py reads it: tail and head joined */
const BK = tab => { const o = {}; Object.keys(tab).forEach(k => { o[k.replace('-', '')] = tab[k]; }); return o; };
const WSN = (obj, z, o = {}) => ({label:o.label || `19-node network, ${obj}`,
  model:Object.assign({kind:'wsn', sink:'1', nodes:G.V.filter(v => v !== 1).map(String),
    arcs:G.ARCS.map(a => [String(a[0]), String(a[1]), a[2]]), eel:G.EM.eel, eps:G.EM.eps, alpha:G.EM.alpha, obj,
    B:BK(o.B || G.B1)}, o.E0 != null ? {E0:o.E0} : {}),
  ans:{z}, text:o.text || {}});

/* ---- figures ---------------------------------------------------------------- */
const net = o => W.fig19(o);
/* flows scaled by a factor (the lifetime flows are the balanced flows times T) */
const scale = (f, t) => { const o = {}; Object.keys(f).forEach(k => { o[k] = f[k]*t; }); return o; };
/* a label on one arc of each kind only: the caption says the rest carry the same */
const only = (keys, txt) => k => keys.includes(k) ? txt(k) : null;
const RING1 = [2, 3, 4, 5, 6, 7];
/* energies over the lifetime, in mJ */
const lifeE = () => { const E = G.energy(G.BAL), o = {}; Object.keys(E).forEach(k => { o[k] = E[k]*O.life/1e6; }); return o; };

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
  /* the section cards on the left; on the right a figure of the module,
     which playOpener() in 90_app.js draws in on arrival */
  {t:'cols', ratio:'c-6-6', vcenter:true, left:[
    {t:'grid', cols:2, gap:'22px 26px', items:[
      [{t:'note', kind:'def', head:'8.1 · Energy model', html:'Range, transmit and receive energy, and the energy of a node.'}],
      [{t:'note', kind:'def', head:'8.2 · Total and min-max', html:'Least total energy, and the least energy of the busiest node.'}],
      [{t:'note', kind:'def', head:'8.3 · Lifetime and more', html:'Maximum lifetime, maximum throughput and minimum hop count.'}],
      [{t:'note', kind:'def', head:'8.4 · Solvers in practice', html:'Modelling languages, solvers, and how to read their answer.'}],
      [{t:'note', kind:'def', head:'8.5 · A paper’s model', html:'Extract a model from a paper, code it and reproduce one number.'}],
      [{t:'note', kind:'def', head:'Laboratory', html:'Choose the objective and watch the routes and the energy bars change.'}]
    ]}
  ], right:[
    {t:'fig', svg:()=>net({f:G.BAL, aria:'One routing of least total energy on the 19-node network'})}
  ]}
]},

/* ---------------------------------------------------------------- 8.1 ---- */
{ id:'m8-wsn', module:'M8', nav:'A multi-hop wireless network', title:'A multi-hop wireless network',
  objective:'Describe the network the module optimizes: nodes that generate packets and a sink that collects them.',
  keywords:'wireless sensor network sink base station packet multi-hop relay round three rings 19 nodes',
  src:'CH6 s.92', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 8 · Energy model'},
  {t:'title', text:'A multi-hop wireless network'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>net({aria:'The sink 1 at the centre. Ring 1 holds nodes 2 to 7, ring 2 nodes 8 to 13, ring 3 nodes 14 to 19'}),
      caption:'The sink $1$ sits at the centre. Rings $1$, $2$ and $3$ hold nodes $2$–$7$, $8$–$13$ and $14$–$19$. A line joins two nodes in range of each other.'}
  ], right:[
    {t:'note', kind:'def', head:'The network', html:'Every node except the sink makes one packet each round. The packets must reach the sink $1$.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Multi-hop', html:'Only the ring-1 nodes reach the sink. A node farther out hands its packet to a relay nearer the sink, which sends it on.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The network has $19$ nodes, one of them the sink.<div class="nsep"></div>How many packets reach the sink each round?',
        ask:{key:'m8-wsn', choices:['$18$','$19$','$36$'], answer:0,
          why:'Each of the $19-1=18$ other nodes makes one packet.'}}]}
  ]}
]},

{ id:'m8-range', module:'M8', nav:'Arcs within range', title:'Arcs within range',
  objective:'Build the arc set of a wireless network from the node positions and the maximum range.',
  keywords:'maximum range transmission range arc set distance directed arc two-way link 60 arcs',
  src:'CH6 s.92', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 8 · Energy model'},
  {t:'title', text:'Arcs within range'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>net({links:{'1-2':'1.2', '2-3':'1.2', '2-8':'1.307', '8-14':'1.216'},
      aria:'One link of each length is labelled. Links to the sink and within ring 1 are 1.2 long. Ring 1 to ring 2 is 1.307, ring 2 to ring 3 is 1.216'}),
      caption:'The rings have radius $1.2$, $2.2$ and $3.2$. Only three link lengths occur, labelled once each: $1.2$, $1.307$ and $1.216$.'}
  ], right:[
    {t:'eq', label:'Arc set', tex:'\\mathcal A=\\{(i,j):\\ i\\ne j,\\ \\ d_{ij}\\le R_{\\max}\\},\\qquad R_{\\max}=1.5',
      note:'A radio reaches only the nodes within its range $R_{\\max}$. Every other pair of nodes is more than $1.5$ apart.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Law of cosines', tex:'\\begin{aligned}d_{2,8}^{2}&=1.2^{2}+2.2^{2}-2\\cdot1.2\\cdot2.2\\cos30^{\\circ}=1.7074\\\\d_{8,14}^{2}&=2.2^{2}+3.2^{2}-2\\cdot2.2\\cdot3.2\\cos15^{\\circ}=1.4798\\end{aligned}',
        note:'Two radii and the angle between the nodes give the distance. So $d_{2,8}=1.307$ and $d_{8,14}=1.216$.'},
      {t:'note', kind:'warn', head:'Two arcs a link', html:'A link in range gives two arcs, $(i,j)$ and $(j,i)$. The $30$ links give $60$ arcs.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Node $9$ on ring $2$ is $2.2$ from the sink $1$.<div class="nsep"></div>Is $(9,1)$ an arc?',
        ask:{key:'m8-range', choices:['Yes','No'], answer:1,
          why:'$2.2$ is larger than the range $R_{\\max}=1.5$.'}}]}
  ]}
]},

{ id:'m8-energy', module:'M8', nav:'Transmit and receive energy', title:'Transmit and receive energy',
  objective:'State the energy a radio spends to send a packet over a distance and to receive one.',
  keywords:'energy model transmit energy receive energy electronics amplifier path loss exponent distance nJ',
  src:'CH6 s.92', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 8 · Energy model'},
  {t:'title', text:'Transmit and receive energy'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>net({f:{'14-8':1, '8-2':1, '2-1':1}, hi:['14-8', '8-2', '2-1'],
      lab:k => ({'14-8':'50.0148', '8-2':'50.0171', '2-1':'50.0144'})[k],
      aria:'The route 14, 8, 2, 1, each arc labelled with the energy of sending one packet along it'}),
      caption:'The route $14\\to8\\to2\\to1$. Each arc carries $e^{\\text{tx}}_{ij}$, the energy in nJ of sending one packet along it.'}
  ], right:[
    {t:'eq', label:'Energy of one packet', tex:'e^{\\text{tx}}_{ij}=e_{\\text{el}}+\\varepsilon\\,d_{ij}^{\\alpha},\\qquad e^{\\text{rx}}=e_{\\text{el}}',
      note:'$e_{\\text{el}}$ runs the electronics. The amplifier term $\\varepsilon\\,d^{\\alpha}$ grows with distance. The exponent $\\alpha$ is the path-loss exponent.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Values', html:'$e_{\\text{el}}=50$ nJ, $\\varepsilon=0.01$ nJ per unit distance squared, and $\\alpha=2$. Over $d=1.2$, $e^{\\text{tx}}=50+0.01\\cdot1.44=50.0144$ nJ.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A hop of length $d=1.2$ with $\\varepsilon=0.01$ nJ and $\\alpha=2$.<div class="nsep"></div>What is its amplifier term $\\varepsilon d^{2}$?',
        ask:{key:'m8-energy', choices:['$0.0144$ nJ','$1.44$ nJ','$50$ nJ'], answer:0,
          why:'$0.01\\cdot1.2^{2}=0.0144$ nJ, far below the $50$ nJ of the electronics.'}}]}
  ]}
]},

{ id:'m8-node-energy', module:'M8', nav:'The energy of a node', title:'The energy of a node',
  objective:'Write the energy one node spends in a round as a linear function of the flows.',
  keywords:'node energy E_i transmit receive flows linear energy row battery',
  src:'CH6 s.93', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 8 · Energy model'},
  {t:'title', text:'The energy of a node'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>net({f:G.BAL, hi:['8-2', '13-2', '2-1'], peak:[2],
      aria:'One routing: node 2 receives one packet from node 8 and one from node 13, and sends three to the sink'}),
      caption:'In this routing node $2$ receives one packet from $8$ and one from $13$. It sends three to the sink: its own and the two it relays.'}
  ], right:[
    {t:'eq', label:'Energy of node $i$', tex:'E_i=\\sum_{j:\\,(i,j)}e^{\\text{tx}}_{ij}\\,f_{ij}\\;+\\;e^{\\text{rx}}\\sum_{k:\\,(k,i)}f_{ki}',
      note:'Send cost on every arc out, receive cost on every arc in. $E_i$ is linear in the flows.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'The sink', html:'The sink is mains-powered. It has no energy row.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'$f_{2,1}=3$ with $e^{\\text{tx}}_{2,1}=50.0144$, and $f_{8,2}=f_{13,2}=1$ with $e^{\\text{rx}}=50$.<div class="nsep"></div>What is $E_2$ in nJ?',
        ask:{key:'m8-node-energy', choices:['$150.0432$','$250.0432$','$350.0432$'], answer:1,
          why:'$E_2=3\\cdot50.0144+2\\cdot50=150.0432+100=250.0432$.'}}]}
  ]}
]},

{ id:'m8-balance', module:'M8', nav:'Flow balance with packet sources', title:'Flow balance with packet sources',
  objective:'Write the balance row of a packet-making node and of the sink.',
  keywords:'flow balance conservation packet source sink minus n minus one supply',
  src:'CH6 s.93', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 8 · Energy model'},
  {t:'title', text:'Flow balance with packet sources'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>net({f:G.BAL, hi:['8-2', '13-2', '2-1'], aria:'Two packets enter node 2 and three leave it'}),
      caption:'What leaves node $2$ is what enters it plus its own packet: $f_{2,1}-(f_{8,2}+f_{13,2})=3-2=1$.'}
  ], right:[
    {t:'eq', label:'Balance at node $i$', tex:'\\sum_{j:\\,(i,j)}f_{ij}-\\sum_{k:\\,(k,i)}f_{ki}=\\begin{cases}1&i\\ne s\\\\-(|V|-1)&i=s\\end{cases}',
      note:'Outflow minus inflow, as in Module 7. A node is a source of one packet a round, and the sink $s$ collects all of them.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'One row too many', html:'The rows add to zero, so the sink row follows from the others. A model may keep it or drop it.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The network has $|V|=19$ nodes.<div class="nsep"></div>What is the right side of the sink row?',
        ask:{key:'m8-balance', choices:['$-18$','$-19$','$18$'], answer:0,
          why:'$-(|V|-1)=-(19-1)=-18$: eighteen packets arrive, in net.'}}]}
  ]}
]},

{ id:'m8-ex-energy', module:'M8', nav:'Worked example · the energy of one packet (1/2)', title:'Worked example: the energy of one packet (1/2)',
  objective:'Add up the energy the network spends to carry one packet from ring 3 to the sink.',
  keywords:'worked example energy per packet route three hops electronics amplifier receive cost',
  src:'CH6 s.92–93', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 8 · Worked example'},
  {t:'title', text:'Worked example: the energy of one packet (1/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>net({f:{'14-8':1, '8-2':1, '2-1':1}, hi:['14-8', '8-2', '2-1'], peak:[8, 2],
      lab:k => ({'14-8':'50.0148', '8-2':'50.0171', '2-1':'50.0144'})[k],
      aria:'The packet of node 14 crosses three arcs. The relays 8 and 2 each receive it once'}),
      caption:'The packet of node $14$ crosses three arcs. The relays $8$ and $2$, ringed, each receive it once.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'$d_{14,8}^{2}=1.4798$, $d_{8,2}^{2}=1.7074$, $d_{2,1}^{2}=1.44$, $e_{\\text{el}}=50$ nJ, $\\varepsilon=0.01$ nJ.<div class="nsep"></div>Find the network energy of the packet.',
      ask:{key:'m8-ex-energy', q:'Which term makes up most of it?', choices:['The electronics','The amplifier'], answer:0,
        why:'Each hop pays $50$ nJ to the electronics and less than $0.02$ nJ to the amplifier.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 1 · the three sends', tex:'\\begin{aligned}e^{\\text{tx}}_{14,8}&=50+0.01(1.4798)=50.0148\\\\e^{\\text{tx}}_{8,2}&=50+0.01(1.7074)=50.0171\\\\e^{\\text{tx}}_{2,1}&=50+0.01(1.44)=50.0144\\end{aligned}',
        note:'Each send pays the electronics and the amplifier: $e^{\\text{tx}}_{ij}=e_{\\text{el}}+\\varepsilon\\,d_{ij}^{2}$. Values to four decimals.'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Step 2 · add the two receives', tex:'\\begin{aligned}E&=50.0148+50.0171+50.0144+2\\cdot50\\\\&=150.0463+100=250.0463\\end{aligned}',
        note:'The relays $8$ and $2$ each receive the packet once, at $e^{\\text{rx}}=50$ nJ. The sink pays nothing to receive.'}]}
  ]}
]},

{ id:'m8-ex-energy-b', module:'M8', nav:'Worked example · the energy of one packet (2/2)', title:'Worked example: the energy of one packet (2/2)',
  objective:'Turn the energy of one packet into a rule for a packet from any ring.',
  keywords:'worked example energy per packet ring k sends receives 100k-50 rule',
  src:'CH6 s.92–93', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 8 · Worked example'},
  {t:'title', text:'Worked example: the energy of one packet (2/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>net({f:{'14-8':1, '8-2':1, '2-1':1}, hi:['14-8', '8-2', '2-1'], peak:[8, 2],
      lab:k => ({'14-8':'50.0148', '8-2':'50.0171', '2-1':'50.0144'})[k],
      aria:'The packet of node 14 crosses three arcs. The relays 8 and 2 each receive it once'}),
      caption:'A packet from ring $3$ makes three sends and two receives.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'A packet from ring $k$ crosses $k$ arcs: $k$ sends and $k-1$ receives.<div class="nsep"></div>About how much does a ring-2 packet cost?',
      ask:{key:'m8-ex-energy-b', choices:['$100$ nJ','$150$ nJ','$200$ nJ'], answer:1,
        why:'Two sends and one receive: $3\\cdot50=150$ nJ, plus a small amplifier term.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 3 · a packet from ring $k$', tex:'50k+50(k-1)=100k-50',
        note:'The amplifier adds less than $0.02$ nJ a hop, so it is left out of the rule. Ring $1$ gives $50$, ring $2$ gives $150$, ring $3$ gives $250$ nJ.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'err', head:'Common error', html:'Forgetting the receive cost at the relays. The three sends alone give only $150.0463$ nJ.'}]}
  ]}
]},

/* ---------------------------------------------------------------- 8.2 ---- */
{ id:'m8-total', module:'M8', nav:'Minimum total energy', title:'Minimum total energy',
  objective:'Write the routing that spends the least energy over the whole network as a linear program.',
  keywords:'minimum total energy objective linear program flow balance energy rows bandwidth',
  src:'CH6 s.93', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 8 · Total and min-max energy'},
  {t:'title', text:'Minimum total energy'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>net({aria:'The network of 19 nodes and 30 two-way links'}),
      caption:'The network: $60$ arcs and $18$ nodes that spend energy. The sink spends nothing.'}
  ], right:[
    {t:'eq', label:'Model', tex:'\\begin{aligned}\\min\\ &\\textstyle\\sum_{i\\ne s}E_i\\\\\\text{balance}&:\\ \\text{out}_i-\\text{in}_i=1\\quad i\\ne s\\\\\\text{energy}&:\\ E_i=\\textstyle\\sum_j e^{\\text{tx}}_{ij}f_{ij}+e^{\\text{rx}}\\sum_k f_{ki}\\\\&\\ \\ f_{ij}\\le B_{ij},\\quad f_{ij}\\ge0\\end{aligned}',
      note:'$B_{ij}$ is the bandwidth of the arc, in packets a round.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'A minimum-cost flow', html:'Substitute each $E_i$ into the objective. Each arc gets the cost $e^{\\text{tx}}_{ij}+e^{\\text{rx}}$, or $e^{\\text{tx}}_{ij}$ into the sink.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The network has $60$ arcs and $18$ nodes that spend energy.<div class="nsep"></div>How many variables does the model have?',
        ask:{key:'m8-total', choices:['$60$','$78$','$79$'], answer:1,
          why:'$60$ flows $f_{ij}$ and $18$ energies $E_i$: $60+18=78$.'}}]}
  ]}
]},

{ id:'m8-ex-total', module:'M8', nav:'Worked example · least total energy (1/2)', title:'Worked example: least total energy (1/2)',
  objective:'Find the electronics part of the least total energy by sending every packet on its cheapest route.',
  keywords:'worked example minimum total energy shortest route fewest hops electronics 2700',
  src:'CH6 s.93–95', slide:true, steps:2, checks:[WSN('total', O.total, {text:{z:false}})],
  blocks:[
  {t:'eyebrow', text:'Module 8 · Worked example'},
  {t:'title', text:'Worked example: least total energy (1/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>net({f:G.BAL, aria:'One routing of least total energy: every packet takes a route with the fewest hops'}),
      caption:'One routing of least total energy. A packet from ring $k$ crosses $k$ arcs. Each arc carries its flow in packets.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'One packet per node, and every $B_{ij}$ at least $11$ packets a round.<div class="nsep"></div>Find the least total energy.',
      ask:{key:'m8-ex-total', q:'Does a bandwidth limit change the answer?', choices:['Yes','No'], answer:1,
        why:'No arc needs more than $5$ packets a round, below every $B_{ij}$.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 1 · each packet on its cheapest route', tex:'\\text{ring }k:\\quad 50k+50(k-1)=100k-50\\ \\text{nJ}',
        note:'With no binding bandwidth, each packet takes its cheapest route. Each extra hop adds $100$ nJ of electronics, and the amplifier part of a route is below $0.05$ nJ. So the cheapest route has the fewest hops: $k$ sends and $k-1$ receives.'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Step 2 · the electronics', tex:'\\begin{aligned}6(50)+6(150)+6(250)&=6(50+150+250)\\\\&=6(450)=2700\\end{aligned}',
        note:'Each ring holds six nodes, and each node sends one packet.'}]}
  ]}
]},

{ id:'m8-ex-total-b', module:'M8', nav:'Worked example · least total energy (2/2)', title:'Worked example: least total energy (2/2)',
  objective:'Add the amplifier part and read the least total energy.',
  keywords:'worked example minimum total energy amplifier 0.553 2700.553 sink receive',
  src:'CH6 s.93–95', slide:true, steps:3, checks:[WSN('total', O.total)],
  blocks:[
  {t:'eyebrow', text:'Module 8 · Worked example'},
  {t:'title', text:'Worked example: least total energy (2/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>net({f:G.BAL, aria:'One routing of least total energy: every packet takes a route with the fewest hops'}),
      caption:'The six nodes of a ring sit alike, so their cheapest routes have the same $d^{2}$ sum.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'The cheapest route from ring $1$, $2$, $3$ has $d^{2}$ sum $1.44$, $3.1474$, $4.6272$. Six packets start in each ring.<div class="nsep"></div>Which factor multiplies these sums?',
      ask:{key:'m8-ex-total-b', choices:['$0.01$','$0.06$'], answer:1,
        why:'$\\varepsilon=0.01$ for each of the $6$ packets: $6\\cdot0.01=0.06$.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 3 · the amplifier', tex:'\\begin{aligned}0.06(1.44+3.1474+4.6272)&=0.06(9.2146)\\\\&=0.553\\end{aligned}',
        note:'The ring-3 sum is the route of the previous example: $1.4798+1.7074+1.44=4.6272$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'ok', head:'Solution', html:'$z^{*}=2700+0.553=2700.553$ nJ, about $2.701\\ \\mu$J. The amplifier adds only $0.02\\%$.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'err', head:'Common error', html:'Charging the sink a receive cost. It adds $18\\cdot50=900$ nJ that no node spends.'}]}
  ]}
]},

{ id:'m8-hotspot', module:'M8', nav:'Energy hotspots', title:'Energy hotspots',
  objective:'See that least total energy does not control how much a single relay spends.',
  keywords:'hotspot energy imbalance relay near sink battery first node dies total energy many optima',
  src:'CH6 s.95', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 8 · Total and min-max energy'},
  {t:'title', text:'Energy hotspots'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>W.bars19(G.energy(G.HOT), {peak:[2, 4, 6], ystep:100,
      aria:'Energy of each node under one routing of least total energy. Nodes 2, 4 and 6 spend 450 nJ, and nodes 3, 5 and 7 spend 50 nJ'}),
      caption:'Another routing of least total energy. Each ring-2 node sends both its packets through node $2$, $4$ or $6$. Values in nJ, rounded.'}
  ], right:[
    {t:'note', kind:'def', head:'Hotspot', html:'A hotspot is a node that spends far more than the others. Here nodes $2$, $4$ and $6$ spend $450.072$ nJ a round, and nodes $3$, $5$ and $7$ spend $50.0144$.<div class="nsep"></div>Node $2$ sends $5$ packets and receives $4$, so $E_2=5\\cdot50.0144+4\\cdot50=450.072$.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Many optima', html:'A ring-2 node may split its packets between its two ring-1 neighbours at no extra cost. The total ignores the split, so a solver may return any of these routings.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Every node starts with the same battery, and this routing repeats each round.<div class="nsep"></div>Which nodes run out first?',
        ask:{key:'m8-hotspot', choices:['Nodes $2,4,6$','Nodes $3,5,7$','The ring-3 nodes'], answer:0,
          why:'They spend $450.072$ nJ a round, the most of any node.'}}]}
  ]}
]},

{ id:'m8-minmax', module:'M8', nav:'Min-max energy', title:'Min-max energy',
  objective:'Turn the minimum of the largest node energy into a linear program with one added variable.',
  keywords:'min max bottleneck energy epigraph form auxiliary variable linear program transformation',
  src:'CH6 s.96', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 8 · Total and min-max energy'},
  {t:'title', text:'Min-max energy'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>W.bars19(G.energy(G.BAL), {peak:RING1, ystep:100,
      aria:'Energy of each node under the balanced routing: every ring-1 node spends 250 nJ'}),
      caption:'The balanced routing: each ring-2 node sends one packet to each ring-1 neighbour. Every ring-1 node spends the same.'}
  ], right:[
    {t:'note', kind:'def', head:'The goal', html:'Make the busiest node as idle as possible: $\\min\\ \\max_i E_i$. The function $\\max_i E_i$ is not linear.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Epigraph form', tex:'\\min\\ \\max_i E_i\\quad\\Longleftrightarrow\\quad\\begin{aligned}\\min\\ &E\\\\E_i&\\le E\\quad i\\ne s\\end{aligned}',
        note:'$E$ is a new variable, an upper bound on every $E_i$. At the optimum it sits on the largest $E_i$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'In the hotspot routing the largest $E_i$ is $450.072$. The solver holds $E=500$.<div class="nsep"></div>Can it lower $E$ without changing the flows?',
        ask:{key:'m8-minmax', choices:['Yes, to $450.072$','No'], answer:0,
          why:'Every row $E_i\\le E$ still holds at $E=450.072$.'}}]}
  ]}
]},

{ id:'m8-ex-minmax', module:'M8', nav:'Worked example · min-max energy', title:'Worked example: min-max energy',
  objective:'Find the min-max energy of the network from a lower bound on the ring-1 nodes and a routing that meets it.',
  keywords:'worked example min max energy lower bound ring 1 relays balanced routing 250.0432',
  src:'CH6 s.96–98', slide:true, steps:3, checks:[WSN('minmax', O.minmax)],
  blocks:[
  {t:'eyebrow', text:'Module 8 · Worked example'},
  {t:'title', text:'Worked example: min-max energy'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>net({f:G.BAL, peak:RING1, aria:'The balanced routing, with the six ring-1 nodes ringed'}),
      caption:'The balanced routing. The six ring-1 nodes, ringed, are the only nodes that reach the sink.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'The network, with every $B_{ij}$ at least $11$.<div class="nsep"></div>Find the least possible $\\max_i E_i$.',
      ask:{key:'m8-ex-minmax', q:'Which nodes set the peak?', choices:['The ring-1 nodes','The ring-3 nodes'], answer:0,
        why:'They alone send to the sink, so they carry every packet.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Method · a lower bound from ring 1', tex:'\\begin{aligned}\\textstyle\\sum_{i=2}^{7}E_i&\\ge18\\cdot50.0144+12\\cdot50=1500.2592\\\\\\max_i E_i&\\ge1500.2592/6=250.0432\\end{aligned}',
        note:'Ring $1$ sends all $18$ packets to the sink, each send costing at least $50.0144$. It receives the $12$ packets of rings $2$ and $3$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'ok', head:'Solution', html:'The balanced routing meets the bound: $E_i=3\\cdot50.0144+2\\cdot50=250.0432$ at each ring-1 node. So $E^{*}=250.0432$ nJ, about $0.250\\ \\mu$J. Its total is still $2700.553$.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'err', head:'Common error', html:'Dividing by all $18$ nodes. Only the six ring-1 nodes share the relaying, so the bound divides the sum by six.'}]}
  ]}
]},

/* ---------------------------------------------------------------- 8.3 ---- */
{ id:'m8-life', module:'M8', nav:'Maximum lifetime', title:'Maximum lifetime',
  objective:'Write the routing that keeps every battery alive for the most rounds.',
  keywords:'maximum lifetime rounds battery E0 first node dies flow over lifetime T variable',
  src:'CH6 s.99', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 8 · Lifetime, throughput, hop count'},
  {t:'title', text:'Maximum lifetime'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>net({f:scale(G.BAL, O.life), lab:only(['14-8', '8-2', '2-1'], k => String(Math.round(G.BAL[k]*O.life))),
      aria:'Packets sent over the whole lifetime: 3999 on a ring-3 arc and on a ring-2 arc, 11998 on a sink arc'}),
      caption:'The flows now count packets over the whole lifetime of $3999.309$ rounds. One arc of each kind is labelled: arcs of a kind carry the same.'}
  ], right:[
    {t:'note', kind:'def', head:'Lifetime', html:'The lifetime $T$ is the number of rounds until the first node empties its battery $E_0$.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Model', tex:'\\begin{aligned}\\max\\ &T\\\\\\text{out}_i-\\text{in}_i&=T\\quad i\\ne s\\\\E_i&\\le E_0\\quad i\\ne s\\\\f_{ij}&\\le T\\,B_{ij}\\end{aligned}',
        note:'Over $T$ rounds a node makes $T$ packets. $T$ multiplies only variables by constants, so the model stays linear.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The flow $f_{2,1}=11998$ in the figure.<div class="nsep"></div>What does it count?',
        ask:{key:'m8-life', choices:['Packets in one round','Packets over the lifetime'], answer:1,
          why:'Node $2$ sends $3$ packets a round for about $3999$ rounds.'}}]}
  ]}
]},

{ id:'m8-life-lp', module:'M8', nav:'Lifetime and min-max', title:'Lifetime and min-max',
  objective:'Show by the substitution g = f/T that the maximum lifetime equals the battery divided by the min-max energy.',
  keywords:'substitution one over T per round flow g tau equivalence lifetime min max E0 over E star',
  src:'CH6 s.99–101', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 8 · Lifetime, throughput, hop count'},
  {t:'title', text:'Lifetime and min-max'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>net({f:G.BAL, peak:RING1, aria:'The per-round flows of the lifetime optimum are the balanced min-max flows'}),
      caption:'Divide the lifetime flows by $T$. The result is the min-max routing of one round.'}
  ], right:[
    {t:'eq', label:'Step 1 · per-round flows', tex:'g_{ij}=\\frac{f_{ij}}{T},\\qquad \\text{out}_i(g)-\\text{in}_i(g)=1',
      note:'Dividing the balance rows by $T$ gives the rows of one round. Dividing $f_{ij}\\le T\\,B_{ij}$ by $T$ gives $g_{ij}\\le B_{ij}$, the same bandwidth rows.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 2 · put $\\tau=1/T$', tex:'T\\,E_i(g)\\le E_0\\ \\Longleftrightarrow\\ E_i(g)\\le E_0\\,\\tau',
        note:'Maximizing $T$ is minimizing $\\tau$, and $E=E_0\\tau$ is the min-max bound. So $T^{*}=E_0/E^{*}$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The min-max energy is $E^{*}=250.0432$ nJ, and each battery holds $E_0=1$ mJ $=10^{6}$ nJ.<div class="nsep"></div>How many full rounds does the network complete?',
        ask:{key:'m8-life-lp', choices:['$250$','$3999$','$4000$'], answer:1,
          why:'$T^{*}=10^{6}/250.0432=3999.309$, so the batteries run out during round $4000$.'}}]}
  ]}
]},

{ id:'m8-ex-life', module:'M8', nav:'Worked example · lifetime (1/2)', title:'Worked example: lifetime (1/2)',
  objective:'Find the maximum lifetime of the network from its min-max energy.',
  keywords:'worked example maximum lifetime T 3999 rounds battery 1 mJ units min-max energy',
  src:'CH6 s.99–101', slide:true, steps:2, checks:[WSN('life', O.life, {E0:O.E0life})],
  blocks:[
  {t:'eyebrow', text:'Module 8 · Worked example'},
  {t:'title', text:'Worked example: lifetime (1/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>W.bars19(lifeE(), {peak:RING1, E0:1, E0lab:'1', unit:'\\text{mJ}', ystep:0.2, dec:1,
      aria:'Energy over the lifetime: the ring-1 nodes reach the battery 1 mJ, ring 2 about 0.6 mJ, ring 3 about 0.2 mJ'}),
      caption:'Energy over the lifetime, in mJ. The ring-1 nodes empty their batteries together. Values rounded.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'$E_0=1$ mJ for every node, and $f_{ij}\\le T\\,B_{ij}$ with every $B_{ij}$ at least $11$.<div class="nsep"></div>Find $T^{*}$ and the lifetime flows.',
      ask:{key:'m8-ex-life', q:'Which battery rows are tight in every optimal routing?', choices:['The six ring-1 rows','All $18$ rows'], answer:0,
        why:'The ring-1 nodes carry all the relaying. The others can stay below $E_0$.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 1 · one unit', tex:'E_0=1\\ \\text{mJ}=10^{6}\\ \\text{nJ}',
        note:'The energies of a round are in nJ, so the battery is written in nJ too.'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Step 2 · the lifetime', tex:'T^{*}=E_0/E^{*}=10^{6}/250.0432=3999.309',
        note:'Lifetime and min-max gave $T^{*}=E_0/E^{*}$, where $E^{*}=250.0432$ nJ is the min-max energy of one round. $T^{*}$ counts rounds.'}]}
  ]}
]},

{ id:'m8-ex-life-b', module:'M8', nav:'Worked example · lifetime (2/2)', title:'Worked example: lifetime (2/2)',
  objective:'Find the lifetime flows and check every battery and bandwidth.',
  keywords:'worked example maximum lifetime flows T times balanced routing check battery bandwidth units',
  src:'CH6 s.99–101', slide:true, steps:3, checks:[WSN('life', O.life, {E0:O.E0life})],
  blocks:[
  {t:'eyebrow', text:'Module 8 · Worked example'},
  {t:'title', text:'Worked example: lifetime (2/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>W.bars19(lifeE(), {peak:RING1, E0:1, E0lab:'1', unit:'\\text{mJ}', ystep:0.2, dec:1,
      aria:'Energy over the lifetime: the ring-1 nodes reach the battery 1 mJ, ring 2 about 0.6 mJ, ring 3 about 0.2 mJ'}),
      caption:'Energy over the lifetime, in mJ. The ring-1 nodes empty their batteries together. Values rounded.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'In the balanced routing node $2$ sends $3$ packets a round to the sink.<div class="nsep"></div>About how many does it send over the lifetime?',
      ask:{key:'m8-ex-life-b', choices:['$3$','About $12000$'], answer:1,
        why:'$3$ packets a round for $3999.309$ rounds.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 3 · the lifetime flows', tex:'f_{ij}=T^{*}g_{ij},\\qquad f_{2,1}=3T^{*}=3(3999.309)\\approx11998',
        note:'$g_{ij}$ is the balanced routing of one round. Each round repeats it.'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Check · a ring-1 battery and a bandwidth', tex:'\\begin{aligned}E_2&=T^{*}\\cdot250.0432=10^{6}\\ \\text{nJ}\\\\f_{2,1}&=3T^{*}\\le11\\,T^{*}\\le T^{*}B_{2,1}\\end{aligned}'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'err', head:'Common error', html:'Mixing units. A battery of $1$ mJ against energies in nJ gives $T^{*}=0.004$, not $3999.309$.'}]}
  ]}
]},

{ id:'m8-thr', module:'M8', nav:'Maximum throughput', title:'Maximum throughput',
  objective:'Write the model that finds the largest common packet rate every node can deliver within its energy budget.',
  keywords:'maximum throughput common rate lambda energy budget per round fairness delivered packets bandwidth',
  src:'CH6 s.102', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 8 · Lifetime, throughput, hop count'},
  {t:'title', text:'Maximum throughput'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>net({cap:{'2-1':'1', '3-1':'2', '4-1':'2', '5-1':'2', '6-1':'1', '7-1':'1'},
      aria:'The six arcs into the sink, each labelled with its bandwidth: 1 from nodes 2, 6, 7 and 2 from nodes 3, 4, 5'}),
      caption:'In the throughput example $B_{ij}$ is $1$ or $2$ packets a round. The six arcs into the sink carry their bandwidth.'}
  ], right:[
    {t:'note', kind:'def', head:'Common rate', html:'Every node sends at the same rate $\\lambda$, in packets a round. One common rate keeps any node from being starved.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Model', tex:'\\begin{aligned}\\max\\ &\\lambda\\\\\\text{out}_i-\\text{in}_i&=\\lambda\\quad i\\ne s\\\\E_i&\\le E_0,\\quad f_{ij}\\le B_{ij}\\\\0\\le\\lambda&\\le1\\end{aligned}',
        note:'$E_0$ is now a budget for one round. The sink receives $(|V|-1)\\lambda$ packets a round.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Each of the $18$ nodes sends $\\lambda=0.5$ packet a round.<div class="nsep"></div>How many packets reach the sink a round?',
        ask:{key:'m8-thr', choices:['$0.5$','$9$','$18$'], answer:1,
          why:'$(|V|-1)\\lambda=18\\cdot0.5=9$.'}}]}
  ]}
]},

{ id:'m8-ex-thr', module:'M8', nav:'Worked example · throughput', title:'Worked example: throughput',
  objective:'Bound the common rate of the network by its sink bandwidth and its energy budget, and compare with the solver.',
  keywords:'worked example maximum throughput lambda 0.4545 budget 150 bandwidth bound 5/11 8.181',
  src:'CH6 s.102–104', slide:true, steps:3, checks:[WSN('thr', O.thr, {E0:O.E0thr, B:G.B2})],
  blocks:[
  {t:'eyebrow', text:'Module 8 · Worked example'},
  {t:'title', text:'Worked example: throughput'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>net({cap:{'2-1':'1', '3-1':'2', '4-1':'2', '5-1':'2', '6-1':'1', '7-1':'1'}, peak:[3, 4, 5],
      aria:'The sink arcs with their bandwidth. Nodes 3, 4 and 5 are ringed because they reach the energy budget'}),
      caption:'Nodes $2$, $6$, $7$ deliver at most $1$ packet a round. Nodes $3$, $4$, $5$, ringed, are held by the budget instead.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'$E_0=150$ nJ a round, and $B_{ij}$ is $1$ or $2$.<div class="nsep"></div>Find an upper bound on $\\lambda$.',
      ask:{key:'m8-ex-thr', q:'Is the cap $\\lambda\\le1$ tight?', choices:['Yes','No'], answer:1,
        why:'The six sink arcs take at most $9$ packets a round, so $18\\lambda\\le9$.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Method · bandwidth and budget together', tex:'\\begin{aligned}E_k&\\ge50\\,\\text{out}_k+50\\,\\text{in}_k=100\\,\\text{out}_k-50\\lambda\\\\\\text{out}_k&\\le1.5+0.5\\lambda\\quad k=3,4,5\\\\18\\lambda&\\le3+3\\,(1.5+0.5\\lambda)\\ \\Rightarrow\\ \\lambda\\le5/11\\end{aligned}',
        note:'Every send costs at least $50$ nJ, and $\\text{in}_k=\\text{out}_k-\\lambda$. With $E_k\\le150$ this gives the second line. Nodes $2$, $6$, $7$ add at most $1$ each.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'ok', head:'Solution', html:'$5/11\\approx0.4545$. The solver gives $\\lambda^{*}=0.4545$, slightly lower because of the amplifier. The sink receives $(|V|-1)\\lambda^{*}=8.181$ packets a round.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'err', head:'Common error', html:'Trusting one limit alone. Bandwidth alone allows $\\lambda=0.5$, and the budget alone about $0.6$. Together they give less than either.'}]}
  ]}
]},

{ id:'m8-hop', module:'M8', nav:'Minimum hop count', title:'Minimum hop count',
  objective:'Write the minimum hop count as a flow model and relate it to the shortest route.',
  keywords:'minimum hop count delay sum of flows shortest route unit weight integral',
  src:'CH6 s.105', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 8 · Lifetime, throughput, hop count'},
  {t:'title', text:'Minimum hop count'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>net({f:G.BAL, aria:'A routing with the fewest hops: a ring-k packet crosses k arcs'}),
      caption:'Fewest hops: a packet from ring $k$ crosses $k$ arcs. Each arc carries its flow in packets.'}
  ], right:[
    {t:'eq', label:'Model', tex:'\\begin{aligned}\\min\\ &\\textstyle\\sum_{(i,j)}f_{ij}\\\\\\text{out}_i-\\text{in}_i&=1\\quad i\\ne s\\\\E_i&\\le E_0,\\quad f_{ij}\\le B_{ij}\\end{aligned}',
      note:'A packet that crosses $k$ arcs adds $k$ to $\\sum f_{ij}$. The objective is the total hop count, a measure of delay.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Shortest route', html:'Without the energy rows this is a shortest-route LP with every arc weight $1$. With integral supplies and integral bandwidths, the optimum is integral, as in Module 7.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Six nodes on each ring, each packet on a fewest-hop route.<div class="nsep"></div>What is the hop count?',
        ask:{key:'m8-hop', choices:['$18$','$36$','$54$'], answer:1,
          why:'$6\\cdot1+6\\cdot2+6\\cdot3=36$.'}}]}
  ]}
]},

{ id:'m8-ex-hop', module:'M8', nav:'Worked example · hop count with a budget', title:'Worked example: hop count with a budget',
  objective:'Solve the minimum hop count of the network under an energy budget and see that the budget does not fix the load.',
  keywords:'worked example minimum hop count energy budget 350 hotspot 36 hops average 2',
  src:'CH6 s.105–107', slide:true, steps:3, checks:[WSN('hop', O.hop, {E0:O.E0hop, B:G.B3})],
  blocks:[
  {t:'eyebrow', text:'Module 8 · Worked example'},
  {t:'title', text:'Worked example: hop count with a budget'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>W.bars19(G.energy(G.BAL), {E0:O.E0hop, ystep:100,
      aria:'Energy of each node under the balanced routing, all below the budget 350 nJ'}),
      caption:'The balanced routing has the fewest hops. Every node stays below the budget $E_0=350$ nJ. Values in nJ, rounded.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'$E_0=350$ nJ a round, and every $B_{ij}$ at least $3$.<div class="nsep"></div>Find the least hop count.',
      ask:{key:'m8-ex-hop', q:'Does the budget raise the hop count?', choices:['Yes','No'], answer:1,
        why:'A routing with the fewest hops already keeps every node at or below $250.0432$ nJ.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Method · bound, then meet it', tex:'\\begin{aligned}H&\\ge6\\cdot1+6\\cdot2+6\\cdot3=36\\\\E_i&\\le250.0432\\le350,\\quad f_{ij}\\le3\\le B_{ij}\\end{aligned}',
        note:'A packet from ring $k$ needs at least $k$ hops. The balanced routing meets that bound and every row.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'ok', head:'Solution', html:'$H^{*}=36$ hops, an average of $36/18=2$ hops per packet.'}]},
    {t:'reveal', at:3, items:[
      {t:'note', kind:'err', head:'Common error', html:'Reading the load from the hop count. Another routing with $36$ hops puts node $6$ at the budget $350$ nJ.'}]}
  ]}
]},

{ id:'m8-side', module:'M8', nav:'Side constraints', title:'Side constraints in wireless models',
  objective:'List the side constraints of wireless routing models and say what each does to integrality.',
  keywords:'side constraints range bandwidth energy budget unsplittable binary MIP integrality unimodular',
  src:'CH6 s.93, s.108', slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Module 8 · Lifetime, throughput, hop count'},
  {t:'title', text:'Side constraints in wireless models'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>chain(['flow balance', '+ energy rows: not TU', '+ bandwidth', '+ unsplittable: a MIP'], {rows:true, bw:320, bh:58, vgap:30, w:560}),
      caption:'A wireless model starts as a flow program and adds rows. Energy rows break total unimodularity. Unsplittable packets need integers.'}
  ], right:[
    {t:'note', kind:'def', head:'Rows a model adds', html:'Range decides the arcs. Bandwidth bounds each flow. Energy rows bound each node’s energy.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Integrality', html:'An energy row has coefficients such as $50.0144$ and $50$, so the matrix is not TU. Integral data no longer guarantee integral flows.'}]},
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
      {t:'note', kind:'def', head:'Given', html:'The model of the $19$-node network is run on a network of $37$ nodes.<div class="nsep"></div>What must change in the code?',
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
      {t:'note', kind:'warn', head:'Tolerances', html:'A solver works in floating point with tolerances near $10^{-7}$. A send costs about $5\\cdot10^{-8}$ J, the same size. Some solvers then stop at a routing that is not optimal, so write energies in nJ.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The budget $E_0=100$ nJ is below the min-max energy $250.0432$ nJ.<div class="nsep"></div>What status does the throughput model return?',
        ask:{key:'m8-status', choices:['Infeasible','Optimal'], answer:1,
          why:'$\\lambda=0$ with no flow is always feasible. The hop-count model with $E_0=100$ is infeasible.'}}]}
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
    {t:'fig', frame:true, grow:true, svg:()=>net({aria:'The 19-node network, as the network of the model being read'}),
      caption:'Read the lifetime model of Section 8.3 as if it came from a paper. The $19$-node network is its network.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'The lifetime model: $\\max T$, balance rows equal to $T$, $E_i\\le E_0$.<div class="nsep"></div>Fill the extraction table.',
      ask:{key:'m8-ex-paper', q:'What kind of symbol is $T$?', choices:['A parameter','A variable'], answer:1,
        why:'The solver chooses $T$, and it is the objective.'}},
    {t:'reveal', at:1, items:[
      {t:'body', html:'<div class="tab-scroll"><table class="tableau sm"><thead><tr><th>Symbol</th><th>Kind</th><th>Meaning</th><th>Value</th></tr></thead><tbody>'
        + '<tr><th>$V,\\ \\mathcal A$</th><td>sets</td><td>nodes, arcs</td><td>$19$, $60$</td></tr>'
        + '<tr><th>$d_{ij},\\ R_{\\max}$</th><td>parameters</td><td>arc length, range</td><td>$1.2$ to $1.307$, $1.5$</td></tr>'
        + '<tr><th>$e_{\\text{el}},\\ \\varepsilon$</th><td>parameters</td><td>nJ a packet, nJ per unit distance squared</td><td>$50$, $0.01$</td></tr>'
        + '<tr><th>$\\alpha$</th><td>parameter</td><td>path-loss exponent, no unit</td><td>$2$</td></tr>'
        + '<tr><th>$E_0,\\ B_{ij}$</th><td>parameters</td><td>battery in nJ, bandwidth</td><td>$10^{6}$, $11$ to $25$</td></tr>'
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
      {t:'note', kind:'def', head:'Given', html:'Your code gives $T^{*}=3155$ rounds where the paper reports $3999$.<div class="nsep"></div>What comes next?',
        ask:{key:'m8-reproduce', choices:['Report $3155$ as a new result','Find the difference first'], answer:1,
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
    {t:'fig', frame:true, grow:true, svg:()=>W.bars19(G.energy(G.BAL), {peak:RING1, ystep:100, aria:'A case with a known answer: the balanced routing puts every ring-1 node at 250 nJ'}),
      caption:'A case you can solve by hand: every ring-1 node at $250.0432$ nJ. The code must return this before you trust its other numbers.'}
  ], right:[
    {t:'note', kind:'def', head:'Small case first', html:'Run the code on a case you can solve by hand, such as the min-max energy of the rings. Its answer is known, so an error shows at once.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Units and rows', html:'Convert every value to one set of units. Then substitute the solution into every row, as a Check step does.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The paper states $E_0=1$ mJ, and your code counts energy in nJ.<div class="nsep"></div>What value of $E_0$ goes into the code?',
        ask:{key:'m8-reproduce-b', choices:['$1$','$10^{3}$','$10^{6}$'], answer:2,
          why:'$1\\ \\text{mJ}=10^{3}\\ \\mu\\text{J}=10^{6}\\ \\text{nJ}$.'}}]}
  ]}
]},

{ id:'m8-project', module:'M8', nav:'Term-project rubric', title:'Term-project rubric',
  objective:'State how the term project is graded, criterion by criterion.',
  keywords:'term project rubric grading criteria weight extraction table code reproduce checks extension report presentation',
  src:'Syllabus C', budget:'a reference slide of six criteria. There is nothing to draw',
  slide:true, steps:0, blocks:[
  {t:'eyebrow', text:'Module 8 · A paper’s model'},
  {t:'title', text:'Term-project rubric'},
  {t:'lede', text:'The project is $50\\%$ of the course grade. Six criteria add up to $100$. Each gets full, half or no marks. Half marks go to work that is done but not checked.'},
  {t:'grid', cols:3, gap:'26px 24px', style:'flex:1;min-height:0;grid-auto-rows:1fr;', items:[
    [{t:'note', kind:'def', head:'Extraction table · $15$', html:'Every symbol has a row with its kind, meaning, unit and value. A missing value is marked, and its assumption is stated.'}],
    [{t:'note', kind:'ok', head:'Code · $20$', html:'The PuLP model matches the table row by row. It runs as handed in.'}],
    [{t:'note', kind:'warn', head:'Reproduced result · $25$', html:'One reported number comes back from the paper’s data. A gap is traced to a row, a value or a unit.'}],
    [{t:'note', kind:'def', head:'Checks · $10$', html:'A small case is solved by hand. The units are one set, and every row holds at the solution.'}],
    [{t:'note', kind:'ok', head:'Extension · $15$', html:'One parameter is varied. The trend is shown, and the model gives its reason.'}],
    [{t:'note', kind:'warn', head:'Report and talk · $15$', html:'The report states the model, the results and any gap. The talk fits its time.'}]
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
    [{t:'note', kind:'def', head:'Relay', html:'A ring-1 node that receives one packet and sends it to the sink spends, in nJ,',
      ask:{key:'m8-qc1', choices:['$50.0144$','$100.0144$'], answer:1,
        why:'$e^{\\text{rx}}+e^{\\text{tx}}_{i,1}=50+50.0144=100.0144$.'}}],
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
     a:'$e^{\\text{tx}}_{ij}=e_{\\text{el}}+\\varepsilon d_{ij}^{\\alpha}$ to send, and $e^{\\text{rx}}=e_{\\text{el}}$ to receive. Here $50.0144$ nJ over $d=1.2$, and $50$ nJ: the electronics dominate.'},
    {q:'What is the energy of a node?', glyph:GL.spoke,
     a:'$E_i=\\sum_j e^{\\text{tx}}_{ij}f_{ij}+e^{\\text{rx}}\\sum_k f_{ki}$: linear in the flows. The sink has no energy row.'},
    {q:'What does the balance row say?', glyph:GL.spoke,
     a:'Outflow minus inflow is $1$ at each node and $-(|V|-1)$ at the sink, or $T$ and $\\lambda$ in the lifetime and throughput models.'},
    {q:'What does least total energy do to the relays?', glyph:GL.bars,
     a:'It sends each packet on its cheapest route, $2700.553$ nJ in all. It ignores the load of a relay: $450.072$ against $50.0144$ nJ is still optimal.'},
    {q:'How is min-max energy made linear?', glyph:GL.flat,
     a:'Add a variable $E$ with $E_i\\le E$ for every node and minimize $E$. On the rings $E^{*}=1500.2592/6=250.0432$ nJ.'},
    {q:'How are lifetime and min-max related?', glyph:GL.flat,
     a:'With $g=f/T$ and $\\tau=1/T$ the lifetime model becomes min-max, so $T^{*}=E_0/E^{*}$. On the rings $10^{6}/250.0432=3999.309$ rounds.'},
    {q:'What is the throughput model?', glyph:GL.bars,
     a:'Maximize a common rate $\\lambda\\le1$ with $E_i\\le E_0$ a round. Bandwidth and budget together give $\\lambda^{*}=0.4545$ on the rings.'},
    {q:'When is a minimum hop count fractional?', glyph:GL.bars,
     a:'With no energy rows and integral bandwidths it is a shortest route, and its optimum is integral. A budget row is a side constraint that can make it fractional.'},
    {q:'What does a solver return?', glyph:GL.model,
     a:'A status and values. Use the values only when the status is optimal. Keep costs well above the tolerance, for example energies in nJ.'},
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
