/* ==========================================================================
   Practice questions — Module 8.

   Twelve open-ended questions on the network-flow modelling of a wireless
   network. Each is a statement and four lettered parts whose point weights
   sum to 25, and each worked solution follows Given, Find, Method,
   Solution, Check and ends in a figure: the optimal routing on the network,
   each used arc thick and labelled with its flow, each node with its energy.

   Every question states its own energy model, e_tx(d) = e_el + eps d^2 and
   e_rx = e_el, and its own small network. The data are written for the site
   and differ from the slides. Every number a question or a solution states
   is recomputed in verify/drills_m8.py, which builds each model from the raw
   data (verify/wirelesscheck.py) and solves it with SciPy (HiGHS).
   ========================================================================== */
(function(){
const P = PLOT, W = window.NET8, N = W.N;

/* ---- the machine-readable side of a question: verify/drills_m8.py ------- */
const nodesOf = G => Object.keys(G.nodes).filter(v => v !== G.sink);
const WSN = (G, obj, ans, o = {}) => ({label:o.label || obj,
  model:Object.assign({kind:'wsn', sink:G.sink, nodes:nodesOf(G), arcs:G.arcs, eel:G.eel, eps:G.eps, alpha:2, obj},
    o.E0 != null ? {E0:o.E0} : {}, o.B ? {B:o.B} : {}),
  ans, text:o.text || {}});

/* ---- the networks of the questions ----------------------------------------
   arcs: [tail, head, length]. A length 'sqrt(2)' is the square root of 2. */
/* three nodes, two relays for C (questions 1 and 2) */
const G1 = { w:640, h:420, sink:'S', eel:2, eps:4,
  nodes:{C:[110,210], A:[330,110], B:[330,320], S:[560,210]},
  arcs:[['A','S',1], ['B','S',1.5], ['C','A',1], ['C','B',1], ['C','S',2]],
  lab:{AS:[0.5,-16], BS:[0.5,16], CA:[0.5,-16], CB:[0.5,16], CS:[0.5,-16]} };
/* four nodes, two relays (questions 3 and 12) */
const G3 = { w:640, h:420, sink:'S', eel:2, eps:4,
  nodes:{C:[110,90], D:[110,330], A:[330,110], B:[330,310], S:[560,210]},
  arcs:[['A','S',1], ['B','S',1], ['C','A',1], ['C','S',2], ['D','A',1], ['D','B',1.5]],
  bend:{CS:-60}, lab:{AS:[0.5,-16], BS:[0.5,16], CA:[0.5,-16], CS:[0.62,-16], DA:[0.3,-16], DB:[0.5,16]} };
/* one spoke: C behind the relay A (questions 4, 6, 7, 9 and 10) */
const G4 = { w:640, h:420, sink:'S', eel:4, eps:2,
  nodes:{C:[90,250], A:[320,250], S:[550,250]},
  arcs:[['C','A',1], ['A','S',1], ['C','S',2]],
  bend:{CS:-170}, lab:{CA:[0.5,-18], AS:[0.5,-18], CS:[0.5,-18]} };
/* two relays, C out of range of the sink (questions 5 and 8) */
const G5 = { w:640, h:420, sink:'S', eel:2, eps:4,
  nodes:{C:[110,220], A:[330,110], B:[330,330], S:[560,220]},
  arcs:[['A','S',1], ['B','S','sqrt(2)'], ['C','A',1.5], ['C','B',1]],
  lab:{AS:[0.5,-16], BS:[0.5,16], CA:[0.5,-16], CB:[0.5,16]} };
/* four nodes on a line, range 2 (question 11) */
const G11 = { w:640, h:420, sink:'S', eel:2, eps:4,
  nodes:{C:[80,230], B:[240,230], A:[400,230], S:[560,230]},
  arcs:[['A','S',1], ['B','A',1], ['B','S',2], ['C','B',1], ['C','A',2]],
  bend:{BS:-130, CA:130}, lab:{AS:[0.5,-18], BA:[0.5,-18], BS:[0.5,-16], CB:[0.5,-18], CA:[0.5,16]} };

/* ---- figures ----------------------------------------------------------------
   The routing a solution ends on: used arcs thick and labelled with their
   flow, unused arcs dashed, each node tagged with its energy, the nodes at
   the peak ringed. */
function figSol(G, f, E, o = {}){
  const tags = Object.keys(E).map(v => { const p = G.nodes[v], up = p[1] < G.h/2 - 40;
    return {node:v, label:`E_${v}=${N(E[v])}`, dx:0, dy:o.dy && o.dy[v] != null ? o.dy[v] : up ? -42 : 58,
      color:(o.peak || []).includes(v) ? P.COL.iterate : P.COL.ink}; }).concat([{node:'S', label:'\\text{sink}', dx:0, dy:58}]);
  return W.fig(G, {f, fmax:o.fmax || 2, peak:o.peak, tags, aria:o.aria || 'The optimal routing, each used arc labelled with its flow'});
}

/* ---- the question types --------------------------------------------- */
CONTENT.DRILLTYPES.M8 = [
  { k:'energy', name:'Energy model and node energy',
    asks:'A small wireless network and an energy model are given. Compute the transmit energy of each arc, write the balance rows, and the energy of each node.',
    method:['$e^{\\text{tx}}(d)=e_{\\text{el}}+\\varepsilon d^{2}$ for each arc, and $e^{\\text{rx}}=e_{\\text{el}}$.',
            'Balance: outflow minus inflow is $1$ at each node and $-(|V|-1)$ at the sink.',
            '$E_i$ is the send cost on the arcs out plus the receive cost on the arcs in. The sink spends nothing.'],
    go:'m8-node-energy' },
  { k:'total', name:'Least total energy',
    asks:'Write the least-total-energy model and solve it, with or without a bandwidth limit.',
    method:['Give each arc the cost $e^{\\text{tx}}_{ij}+e^{\\text{rx}}$, or $e^{\\text{tx}}_{ij}$ into the sink.',
            'Send each packet along its cheapest route to the sink.',
            'When a bandwidth limit binds, the rest takes the next cheapest route.'],
    go:'m8-total' },
  { k:'minmax', name:'Min-max energy',
    asks:'Write the min-max energy model as a linear program and find the routing that minimizes the largest node energy.',
    method:['Add a variable $E$ with $E_i\\le E$ at every node, and minimize $E$.',
            'Write each $E_i$ in the split fractions of the packets.',
            'The optimum is where the rising and the falling energies meet, if every other energy stays below.'],
    go:'m8-minmax' },
  { k:'life', name:'Maximum lifetime',
    asks:'Batteries are given. Write the lifetime model, find the lifetime and the flows over it, and check every battery.',
    method:['Balance rows equal $T$; battery rows $E_i\\le E_0$; bandwidth $f_{ij}\\le T B_{ij}$.',
            'With equal batteries and no bandwidth limit, $T^{*}=E_0/E^{*}$.',
            'With unequal batteries, set the binding battery rows to equality and solve.'],
    go:'m8-life' },
  { k:'thr', name:'Maximum throughput',
    asks:'A budget a round is given. Find the largest common rate every node can deliver.',
    method:['Balance rows equal $\\lambda$; $E_i\\le E_0$; $f_{ij}\\le B_{ij}$; $\\lambda\\le1$.',
            'Without bandwidth limits, $\\lambda^{*}=\\min(1,E_0/E^{*})$.',
            'A binding bandwidth row changes the split. Solve the binding rows again.'],
    go:'m8-thr' },
  { k:'hop', name:'Minimum hop count',
    asks:'Minimize the total number of hops, with and without an energy budget.',
    method:['The hop count is $\\sum f_{ij}$. Without energy rows it is a shortest route with unit weights.',
            'Write each budget row in the split fraction and find the interval it allows.',
            'Take the end of the interval with the fewest hops.'],
    go:'m8-hop' },
  { k:'read', name:'Reading a solution',
    asks:'A solver’s output is given. Check it, find the binding rows, and use it for lifetime and throughput.',
    method:['Substitute the flows into every balance row.',
            'Compute every $E_i$ and compare it with $E^{*}$.',
            'Scale the routing: $T^{*}=E_0/E^{*}$ and $\\lambda^{*}=\\min(1,E_0/E^{*})$.'],
    go:'m8-ex-life' }
];

/* ======================================================================
   The questions.
   ====================================================================== */
CONTENT.DRILL = CONTENT.DRILL.concat([

/* ---- A. Energy model and least total energy ------------------------------ */

{ id:'D8-01', module:'M8', type:'energy', src:'CH6 s.93–96',
  checks:[WSN(G1, 'total', {z:31, f:{AS:2, BS:1, CA:1, CB:0, CS:0}, E:{A:14, B:11, C:6}})],
  stem:'A sink $S$ collects one packet a round from each of three nodes $A$, $B$, $C$. The arcs and their lengths are $(A,S)$ $1$, $(B,S)$ $1.5$, $(C,A)$ $1$, $(C,B)$ $1$, $(C,S)$ $2$. Sending a packet over distance $d$ costs $e^{\\text{tx}}(d)=2+4d^{2}$ $\\mu$J. Receiving one costs $e^{\\text{rx}}=2$ $\\mu$J.',
  parts:['(6 points) Compute the transmit energy of every arc.',
         '(6 points) Write the balance row of every node, the sink included.',
         '(7 points) Write the energy of each node and the objective of the least-total-energy model.',
         '(6 points) Solve the model by comparing the routes of the packet of $C$. Give each $E_i$ and the total.'],
  sol:'<b>Given.</b> Three nodes, one packet each a round, five arcs with their lengths, $e^{\\text{tx}}(d)=2+4d^{2}$ and $e^{\\text{rx}}=2$.<br>'
     +'<b>Find.</b> The arc energies, the balance rows, the energy rows with the objective, and the least-total routing.<br>'
     +'<b>Method.</b> A routing is a flow: one variable $f_{ij}\\ge0$ per arc. The total energy is linear in the flows, so the model is a linear program.<br>'
     +'<b>Solution — (a).</b> Substitute each length:'
     +'$$\\begin{aligned}e^{\\text{tx}}(1)&=2+4\\cdot1=6\\\\e^{\\text{tx}}(1.5)&=2+4\\cdot2.25=11\\\\e^{\\text{tx}}(2)&=2+4\\cdot4=18\\end{aligned}$$'
     +'So $e_{AS}=6$, $e_{BS}=11$, $e_{CA}=6$, $e_{CB}=6$ and $e_{CS}=18$.<br>'
     +'<b>Solution — (b).</b> Outflow minus inflow is $1$ at each node and $-3$ at the sink:'
     +'$$\\begin{aligned}A&:\\ f_{AS}-f_{CA}=1\\\\B&:\\ f_{BS}-f_{CB}=1\\\\C&:\\ f_{CA}+f_{CB}+f_{CS}=1\\\\S&:\\ -f_{AS}-f_{BS}-f_{CS}=-3\\end{aligned}$$'
     +'<b>Solution — (c).</b> Send cost on the arcs out plus receive cost on the arcs in:'
     +'$$\\begin{aligned}E_A&=6f_{AS}+2f_{CA}\\\\E_B&=11f_{BS}+2f_{CB}\\\\E_C&=6f_{CA}+6f_{CB}+18f_{CS}\\end{aligned}$$'
     +'The objective is $\\min\\ E_A+E_B+E_C$. The sink has no energy row.<br>'
     +'<b>Solution — (d).</b> $A$ and $B$ each have one arc out, so they send their own packet and any packet they receive. The packet of $C$ costs, per route:'
     +'$$\\begin{aligned}\\text{direct}&:\\ 18\\\\\\text{via }A&:\\ 6+2+6=14\\\\\\text{via }B&:\\ 6+2+11=19\\end{aligned}$$'
     +'The cheapest is via $A$, so $f_{CA}=1$, $f_{AS}=2$, $f_{BS}=1$. Then $E_A=6\\cdot2+2\\cdot1=14$, $E_B=11$, $E_C=6$ and $z^{*}=31$.<br>'
     +'<b>Check.</b> Balance: $A$: $2-1=1$, $B$: $1-0=1$, $C$: $1+0+0=1$, $S$: $-2-1-0=-3$. Total: $14+11+6=31$. Per packet: $6$ for $A$, $11$ for $B$, $14$ for $C$, also $31$.',
  err:'Charging the receive energy to the sender. The relay $A$ pays $e^{\\text{rx}}=2$ for each packet it receives.',
  figSol:()=>figSol(G1, {AS:2, BS:1, CA:1, CB:0, CS:0}, {A:14, B:11, C:6}, {peak:['A'], aria:'C relays through A; A spends 14, B 11, C 6'}) },

{ id:'D8-02', module:'M8', type:'total', src:'CH6 s.94',
  checks:[WSN(G1, 'total', {z:33, f:{AS:1.5, BS:1, CA:0.5, CB:0, CS:0.5}, E:{A:10, B:11, C:12}}, {B:{CA:0.5}, label:'bandwidth 0.5 on (C,A)'}),
          WSN(G1, 'total', {z:32.6}, {B:{CA:0.6}, label:'bandwidth 0.6 on (C,A)'})],
  stem:'A sink $S$ collects one packet a round from $A$, $B$ and $C$. The arcs and lengths are $(A,S)$ $1$, $(B,S)$ $1.5$, $(C,A)$ $1$, $(C,B)$ $1$, $(C,S)$ $2$, with $e^{\\text{tx}}(d)=2+4d^{2}$ and $e^{\\text{rx}}=2$ $\\mu$J. The arc $(C,A)$ can carry at most $B_{CA}=0.5$ packet a round. The other arcs have no limit.',
  parts:['(6 points) Write the least-total-energy LP with the bandwidth row.',
         '(6 points) Compute the energy of one packet of $C$ on each of its three routes.',
         '(7 points) Solve the LP. Give the flows, each $E_i$ and the total.',
         '(6 points) The bandwidth of $(C,A)$ rises to $0.6$. How much does the total fall?'],
  sol:'<b>Given.</b> The network, the energy model, and $f_{CA}\\le0.5$.<br>'
     +'<b>Find.</b> The LP, the route energies, the optimal flows with each $E_i$, and the effect of more bandwidth.<br>'
     +'<b>Method.</b> The arc energies are $e_{AS}=6$, $e_{BS}=11$, $e_{CA}=e_{CB}=6$ and $e_{CS}=18$. Fill the cheapest route up to its bandwidth, then the next cheapest.<br>'
     +'<b>Solution — (a).</b> Write the objective with each arc cost $e^{\\text{tx}}_{ij}+e^{\\text{rx}}$, or $e^{\\text{tx}}_{ij}$ into the sink:'
     +'$$\\min\\ 6f_{AS}+11f_{BS}+8f_{CA}+8f_{CB}+18f_{CS}$$'
     +'Subject to the balance rows $f_{AS}-f_{CA}=1$, $f_{BS}-f_{CB}=1$, $f_{CA}+f_{CB}+f_{CS}=1$, the bandwidth row $f_{CA}\\le0.5$, and $f\\ge0$.<br>'
     +'<b>Solution — (b).</b> Per packet of $C$:'
     +'$$\\begin{aligned}\\text{direct}&:\\ 18\\\\\\text{via }A&:\\ 6+2+6=14\\\\\\text{via }B&:\\ 6+2+11=19\\end{aligned}$$'
     +'<b>Solution — (c).</b> Send $0.5$ via $A$, the most the bandwidth allows. The rest, $0.5$, takes the next cheapest route, direct at $18$. So $f_{CA}=0.5$, $f_{CS}=0.5$, $f_{AS}=1.5$, $f_{BS}=1$.'
     +'$$\\begin{aligned}E_A&=6\\cdot1.5+2\\cdot0.5=9+1=10\\\\E_B&=11\\cdot1=11\\\\E_C&=6\\cdot0.5+18\\cdot0.5=3+9=12\\end{aligned}$$'
     +'The total is $10+11+12=33$.<br>'
     +'<b>Solution — (d).</b> Each packet moved from the direct route to the route via $A$ saves $18-14=4$. A rise of $0.1$ moves $0.1$ packet, so the total falls by $0.4$, to $32.6$.<br>'
     +'<b>Check.</b> Balance: $A$: $1.5-0.5=1$, $C$: $0.5+0+0.5=1$. Bandwidth: $f_{CA}=0.5$, tight. Per packet: $6+11+0.5\\cdot14+0.5\\cdot18=6+11+7+9=33$.',
  err:'Sending the overflow over $(C,B)$ because it is the other short hop. That route costs $19$, more than the direct $18$.',
  figSol:()=>figSol(G1, {AS:1.5, BS:1, CA:0.5, CB:0, CS:0.5}, {A:10, B:11, C:12}, {peak:['C'], aria:'Half of the packet of C through A, half direct'}) },

{ id:'D8-03', module:'M8', type:'energy', src:'CH6 s.94',
  checks:[WSN(G3, 'total', {z:40, f:{AS:3, BS:1, CA:1, CS:0, DA:1, DB:0}, E:{A:22, B:6, C:6, D:6}})],
  stem:'A sink $S$ collects one packet a round from $A$, $B$, $C$ and $D$. The arcs and lengths are $(A,S)$ $1$, $(B,S)$ $1$, $(C,A)$ $1$, $(C,S)$ $2$, $(D,A)$ $1$, $(D,B)$ $1.5$, with $e^{\\text{tx}}(d)=2+4d^{2}$ and $e^{\\text{rx}}=2$ $\\mu$J.',
  parts:['(6 points) Compute the transmit energy of every arc and write the balance rows of $A$, $B$, $C$, $D$.',
         '(7 points) In a given routing $C$ sends direct and $D$ sends through $B$. Check its balance rows and compute each $E_i$ and the total.',
         '(6 points) Write the least-total objective as one cost per arc.',
         '(6 points) Find the least-total routing, each $E_i$ and the total.'],
  sol:'<b>Given.</b> Four nodes, six arcs with their lengths, and the energy model.<br>'
     +'<b>Find.</b> The arc energies and balance rows, the energy of a given routing, the arc costs, and the least-total routing.<br>'
     +'<b>Method.</b> Substituting $E_i$ into $\\sum_i E_i$ gives each arc the cost $e^{\\text{tx}}_{ij}+e^{\\text{rx}}$, or $e^{\\text{tx}}_{ij}$ into the sink. Each packet then takes its cheapest route.<br>'
     +'<b>Solution — (a).</b> $e^{\\text{tx}}(1)=6$, $e^{\\text{tx}}(1.5)=11$ and $e^{\\text{tx}}(2)=18$, so $e_{AS}=e_{BS}=e_{CA}=e_{DA}=6$, $e_{DB}=11$ and $e_{CS}=18$.'
     +'$$\\begin{aligned}A&:\\ f_{AS}-f_{CA}-f_{DA}=1\\\\B&:\\ f_{BS}-f_{DB}=1\\\\C&:\\ f_{CA}+f_{CS}=1\\\\D&:\\ f_{DA}+f_{DB}=1\\end{aligned}$$'
     +'<b>Solution — (b).</b> The routing is $f_{CS}=1$, $f_{DB}=1$, $f_{BS}=2$, $f_{AS}=1$, the rest $0$. Balance: $A$: $1-0-0=1$; $B$: $2-1=1$; $C$: $0+1=1$; $D$: $0+1=1$.'
     +'$$\\begin{aligned}E_A&=6\\cdot1=6\\\\E_B&=6\\cdot2+2\\cdot1=14\\\\E_C&=18\\cdot1=18\\\\E_D&=11\\cdot1=11\\end{aligned}$$'
     +'The total is $6+14+18+11=49$.<br>'
     +'<b>Solution — (c).</b> The arcs into $A$ and $B$ add $e^{\\text{rx}}=2$:'
     +'$$\\min\\ 6f_{AS}+6f_{BS}+8f_{CA}+18f_{CS}+8f_{DA}+13f_{DB}$$'
     +'<b>Solution — (d).</b> For $C$: via $A$ costs $8+6=14$, direct $18$. For $D$: via $A$ costs $8+6=14$, via $B$ costs $13+6=19$. Both go through $A$: $f_{CA}=f_{DA}=1$, $f_{AS}=3$, $f_{BS}=1$.'
     +'$$\\begin{aligned}E_A&=6\\cdot3+2\\cdot2=22\\\\E_B&=E_C=E_D=6\\end{aligned}$$'
     +'So $z^{*}=22+6+6+6=40$, down from $49$.<br>'
     +'<b>Check.</b> Arc costs: $6\\cdot3+6\\cdot1+8\\cdot1+8\\cdot1=18+6+8+8=40$. Balance at $A$: $3-1-1=1$.',
  err:'Giving the arcs into the sink a receive cost. The sink is mains-powered and spends nothing.',
  figSol:()=>figSol(G3, {AS:3, BS:1, CA:1, CS:0, DA:1, DB:0}, {A:22, B:6, C:6, D:6}, {peak:['A'], fmax:3, dy:{C:-42, D:58, A:-42, B:58}, aria:'C and D both relay through A; A spends 22'}) },

/* ---- B. Min-max energy --------------------------------------------------- */

{ id:'D8-04', module:'M8', type:'minmax', src:'CH6 s.97–99',
  checks:[WSN(G4, 'total', {z:18, f:{CA:0, AS:1, CS:1}, E:{A:6, C:12}}, {label:'least total'}),
          WSN(G4, 'minmax', {z:9.75, f:{CA:0.375, AS:1.375, CS:0.625}, E:{A:9.75, C:9.75}}, {label:'min-max'})],
  stem:'A relay $A$ lies at distance $1$ from the sink $S$. A node $C$ lies at distance $1$ from $A$ and $2$ from $S$, on the same line. Each node makes one packet a round. The arcs are $(C,A)$, $(A,S)$, $(C,S)$, with $e^{\\text{tx}}(d)=4+2d^{2}$ and $e^{\\text{rx}}=4$ $\\mu$J.',
  parts:['(6 points) Find the least-total routing.',
         '(6 points) Write the min-max energy model as a linear program.',
         '(7 points) Solve it. Give the split of the packet of $C$, the flows and $E^{*}$.',
         '(6 points) Compare the total and the peak energy of the two routings.'],
  sol:'<b>Given.</b> $e^{\\text{tx}}(1)=4+2=6$, $e^{\\text{tx}}(2)=4+8=12$, $e^{\\text{rx}}=4$, and one packet a round from $A$ and from $C$.<br>'
     +'<b>Find.</b> The least-total routing, the min-max LP, its optimum, and a comparison.<br>'
     +'<b>Method.</b> Let $x=f_{CA}$. Then $f_{CS}=1-x$ and $f_{AS}=1+x$, and each energy is a line in $x$.'
     +'$$\\begin{aligned}E_C&=12(1-x)+6x=12-6x\\\\E_A&=6(1+x)+4x=6+10x\\end{aligned}$$'
     +'<b>Solution — (a).</b> $E_A+E_C=18+4x$ grows with $x$, so $x=0$: both nodes send direct. Then $E_A=6$, $E_C=12$ and $z^{*}=18$. Here the receive cost $4$ makes relaying dearer than the long hop.<br>'
     +'<b>Solution — (b).</b> Add the variable $E$:'
     +'$$\\begin{aligned}\\min\\ &E\\\\E_A=6f_{AS}+4f_{CA}&\\le E\\\\E_C=6f_{CA}+12f_{CS}&\\le E\\\\f_{AS}-f_{CA}=1,\\quad f_{CA}+f_{CS}&=1,\\quad f\\ge0\\end{aligned}$$'
     +'<b>Solution — (c).</b> $E_C$ falls and $E_A$ rises with $x$, so the larger one is least where they meet:'
     +'$$\\begin{aligned}12-6x&=6+10x\\\\6&=16x\\\\x&=0.375\\end{aligned}$$'
     +'So $f_{CA}=0.375$, $f_{CS}=0.625$, $f_{AS}=1.375$ and $E^{*}=6+10\\cdot0.375=9.75$.<br>'
     +'<b>Solution — (d).</b> Least total: total $18$, peak $12$ at $C$. Min-max: total $9.75+9.75=19.5$, peak $9.75$. The fair routing spends $1.5$ more in all to cut the peak by $2.25$.<br>'
     +'<b>Check.</b> $E_A=6\\cdot1.375+4\\cdot0.375=8.25+1.5=9.75$. $E_C=6\\cdot0.375+12\\cdot0.625=2.25+7.5=9.75$. Balance at $A$: $1.375-0.375=1$.',
  err:'Stopping at the least-total routing because it relays nothing. Min-max still sends $0.375$ of the packet of $C$ through $A$ to cut the peak.',
  figSol:()=>figSol(G4, {CA:0.375, AS:1.375, CS:0.625}, {A:9.75, C:9.75}, {peak:['A','C'], dy:{A:62, C:62}, aria:'C splits its packet: 0.375 through A, 0.625 direct; both nodes spend 9.75'}) },

{ id:'D8-05', module:'M8', type:'minmax', src:'CH6 s.97–99',
  checks:[WSN(G5, 'total', {z:34, f:{AS:1, BS:2, CA:0, CB:1}, E:{A:6, B:22, C:6}}, {label:'least total'}),
          WSN(G5, 'minmax', {z:12.4, f:{AS:1.8, BS:1.2, CA:0.8, CB:0.2}, E:{A:12.4, B:12.4, C:10}}, {label:'min-max'})],
  stem:'A node $C$ is out of range of the sink $S$. It can reach relay $A$ at distance $1.5$ and relay $B$ at distance $1$. Relay $A$ is at distance $1$ from $S$, relay $B$ at distance $\\sqrt2$. Each of $A$, $B$, $C$ makes one packet a round. The energy model is $e^{\\text{tx}}(d)=2+4d^{2}$ and $e^{\\text{rx}}=2$ $\\mu$J.',
  parts:['(6 points) Find the least-total routing and its peak energy.',
         '(7 points) Let $y=f_{CA}$. Write $E_A$, $E_B$, $E_C$ as functions of $y$.',
         '(7 points) Find the min-max routing and $E^{*}$.',
         '(5 points) Which energy row is slack at the min-max optimum, and why does that not change $y$?'],
  sol:'<b>Given.</b> $e_{AS}=2+4=6$, $e_{BS}=2+4\\cdot2=10$, $e_{CA}=2+4\\cdot2.25=11$, $e_{CB}=6$, $e^{\\text{rx}}=2$.<br>'
     +'<b>Find.</b> The least-total routing, the energies in $y$, the min-max routing, and the slack row.<br>'
     +'<b>Method.</b> All of the packet of $C$ goes through $A$ or $B$, so $f_{CB}=1-y$, $f_{AS}=1+y$ and $f_{BS}=2-y$.<br>'
     +'<b>Solution — (a).</b> Via $A$ the packet of $C$ costs $11+2+6=19$. Via $B$ it costs $6+2+10=18$. So $C$ sends through $B$: $E_A=6$, $E_B=10\\cdot2+2=22$, $E_C=6$, and $z^{*}=34$. The peak is $22$ at $B$.<br>'
     +'<b>Solution — (b).</b> Substitute the flows:'
     +'$$\\begin{aligned}E_A&=6(1+y)+2y=6+8y\\\\E_B&=10(2-y)+2(1-y)=22-12y\\\\E_C&=11y+6(1-y)=6+5y\\end{aligned}$$'
     +'<b>Solution — (c).</b> $E_A$ rises and $E_B$ falls, so they meet at the least peak:'
     +'$$\\begin{aligned}6+8y&=22-12y\\\\20y&=16\\\\y&=0.8\\end{aligned}$$'
     +'Then $E^{*}=6+8\\cdot0.8=12.4$, with $f_{CA}=0.8$, $f_{CB}=0.2$, $f_{AS}=1.8$, $f_{BS}=1.2$.<br>'
     +'<b>Solution — (d).</b> $E_C=6+5\\cdot0.8=10$, below $12.4$. The row $E_C\\le E$ is slack. Moving $y$ either way raises $E_A$ or $E_B$ above $12.4$, so $C$ cannot lower the peak further.<br>'
     +'<b>Check.</b> $E_A=6\\cdot1.8+2\\cdot0.8=10.8+1.6=12.4$. $E_B=10\\cdot1.2+2\\cdot0.2=12+0.4=12.4$. Balance at $B$: $1.2-0.2=1$.',
  err:'Setting every $E_i$ equal to $E$. Only the rows that bind are equal: $E_C=E$ would need $y=1.28$, outside $[0,1]$.',
  figSol:()=>figSol(G5, {AS:1.8, BS:1.2, CA:0.8, CB:0.2}, {A:12.4, B:12.4, C:10}, {peak:['A','B'], aria:'C splits its packet: 0.8 through A, 0.2 through B'}) },

/* ---- C. Lifetime ----------------------------------------------------------- */

{ id:'D8-06', module:'M8', type:'life', src:'CH6 s.100–102',
  checks:[WSN(G4, 'minmax', {z:9.75}, {label:'min-max of one round'}),
          WSN(G4, 'life', {z:4, f:{CA:1.5, AS:5.5, CS:2.5}, E:{A:39, C:39}}, {E0:39, label:'lifetime'})],
  stem:'A relay $A$ is at distance $1$ from the sink $S$. A node $C$ is at distance $1$ from $A$ and $2$ from $S$. The arcs are $(C,A)$, $(A,S)$, $(C,S)$, with $e^{\\text{tx}}(d)=4+2d^{2}$ and $e^{\\text{rx}}=4$ $\\mu$J. Each node makes one packet a round and starts with a battery of $E_0=39$ $\\mu$J. There is no bandwidth limit.',
  parts:['(6 points) Write the maximum-lifetime model.',
         '(6 points) Explain why it is linear, and what $f_{ij}$ counts.',
         '(7 points) Find the min-max energy of one round, then $T^{*}$.',
         '(6 points) Give the lifetime flows and check both batteries.'],
  sol:'<b>Given.</b> $e^{\\text{tx}}(1)=6$, $e^{\\text{tx}}(2)=12$, $e^{\\text{rx}}=4$, and $E_0=39$ for $A$ and $C$.<br>'
     +'<b>Find.</b> The model, the reason it is linear, $T^{*}$, and the lifetime flows.<br>'
     +'<b>Method.</b> With equal batteries and no bandwidth limit, $T^{*}=E_0/E^{*}$, where $E^{*}$ is the min-max energy of one round.<br>'
     +'<b>Solution — (a).</b>'
     +'$$\\begin{aligned}\\max\\ &T\\\\f_{AS}-f_{CA}&=T\\\\f_{CA}+f_{CS}&=T\\\\6f_{AS}+4f_{CA}&\\le39\\\\6f_{CA}+12f_{CS}&\\le39\\end{aligned}$$'
     +'with $f\\ge0$ and $T\\ge0$.<br>'
     +'<b>Solution — (b).</b> $T$ is a variable that appears only with constant coefficients, so every row is linear. Each $f_{ij}$ counts the packets sent on the arc over the whole lifetime.<br>'
     +'<b>Solution — (c).</b> In one round, with $x=f_{CA}$, $E_C=12-6x$ and $E_A=6+10x$. They meet at $16x=6$, so $x=0.375$ and $E^{*}=9.75$. Then'
     +'$$T^{*}=\\frac{E_0}{E^{*}}=\\frac{39}{9.75}=4$$'
     +'<b>Solution — (d).</b> Scale the one-round flows by $T^{*}=4$: $f_{CA}=1.5$, $f_{CS}=2.5$, $f_{AS}=5.5$.<br>'
     +'<b>Check.</b>'
     +'$$\\begin{aligned}E_A&=6\\cdot5.5+4\\cdot1.5=33+6=39\\\\E_C&=6\\cdot1.5+12\\cdot2.5=9+30=39\\end{aligned}$$'
     +'Both batteries empty in round $4$. Balance at $A$: $5.5-1.5=4=T^{*}$.',
  err:'Writing outflow minus inflow $=1$ in the lifetime model. Then $T$ appears in no row and the LP is unbounded.',
  figSol:()=>figSol(G4, {CA:1.5, AS:5.5, CS:2.5}, {A:39, C:39}, {peak:['A','C'], fmax:5.5, dy:{A:62, C:62}, aria:'Lifetime flows 1.5, 2.5 and 5.5; both batteries used up'}) },

{ id:'D8-07', module:'M8', type:'life', src:'CH6 s.100–102',
  checks:[WSN(G4, 'life', {z:5, f:{CA:3, AS:8, CS:2}, E:{A:60, C:42}}, {E0:{A:60, C:42}, label:'unequal batteries'})],
  stem:'This is the spoke of the last question. Relay $A$ is at distance $1$ from $S$, and node $C$ at distance $1$ from $A$ and $2$ from $S$. The energy model is $e^{\\text{tx}}(d)=4+2d^{2}$ and $e^{\\text{rx}}=4$ $\\mu$J. The batteries now differ: $A$ holds $60$ $\\mu$J and $C$ holds $42$ $\\mu$J. The min-max energy of one round is $E^{*}=9.75$.',
  parts:['(6 points) Write the lifetime model with one battery per node.',
         '(6 points) Compute $42/E^{*}$, the lifetime the equal-battery rule would give with the smaller battery.',
         '(7 points) Solve the model. Explain why both battery rows are tight.',
         '(6 points) Give the lifetime flows and check both batteries.'],
  sol:'<b>Given.</b> $e^{\\text{tx}}(1)=6$, $e^{\\text{tx}}(2)=12$, $e^{\\text{rx}}=4$, $E_{0,A}=60$, $E_{0,C}=42$.<br>'
     +'<b>Find.</b> The model, the equal-battery estimate, $T^{*}$, and the flows.<br>'
     +'<b>Method.</b> Let $a=f_{CA}$ over the lifetime. Then $f_{CS}=T-a$ and $f_{AS}=T+a$, and each battery row is a line in $T$ and $a$.<br>'
     +'<b>Solution — (a).</b>'
     +'$$\\begin{aligned}\\max\\ &T\\\\6f_{AS}+4f_{CA}&\\le60\\\\6f_{CA}+12f_{CS}&\\le42\\end{aligned}$$'
     +'with the balance rows $f_{AS}-f_{CA}=T$ and $f_{CA}+f_{CS}=T$, and $f\\ge0$.<br>'
     +'<b>Solution — (b).</b> $42/9.75=56/13\\approx4.31$ rounds. The rule assumes equal batteries, so it ignores the spare energy of $A$.<br>'
     +'<b>Solution — (c).</b> Substitute the flows:'
     +'$$\\begin{aligned}A&:\\ 6(T+a)+4a=6T+10a\\le60\\\\C&:\\ 6a+12(T-a)=12T-6a\\le42\\end{aligned}$$'
     +'If only one row were tight, moving $a$ would relieve it, and $T$ could grow. So both are tight. Row $A$ gives $a=6-0.6T$. Row $C$ then gives'
     +'$$\\begin{aligned}12T-6(6-0.6T)&=42\\\\15.6T&=78\\\\T&=5\\end{aligned}$$'
     +'and $a=6-3=3$, inside $[0,T]$. So $T^{*}=5$.<br>'
     +'<b>Solution — (d).</b> $f_{CA}=3$, $f_{CS}=5-3=2$, $f_{AS}=5+3=8$.<br>'
     +'<b>Check.</b> $E_A=6\\cdot8+4\\cdot3=48+12=60$. $E_C=6\\cdot3+12\\cdot2=18+24=42$. $T^{*}=5$ exceeds $4.31$: $C$ passes more of its load to $A$.',
  err:'Using $T^{*}=E_0/E^{*}$ with unequal batteries. That rule holds only when every node has the same battery.',
  figSol:()=>figSol(G4, {CA:3, AS:8, CS:2}, {A:60, C:42}, {peak:['A','C'], fmax:8, dy:{A:62, C:62}, aria:'Lifetime flows 3, 2 and 8; both batteries used up'}) },

/* ---- D. Throughput ----------------------------------------------------------- */

{ id:'D8-08', module:'M8', type:'thr', src:'CH6 s.103–105',
  checks:[WSN(G5, 'minmax', {z:12.4}, {label:'min-max of one round'}),
          WSN(G5, 'thr', {z:0.75, f:{AS:1.35, BS:0.9, CA:0.6, CB:0.15}, E:{A:9.3, B:9.3, C:7.5}}, {E0:9.3, label:'throughput'})],
  stem:'Node $C$ reaches the sink $S$ only through relay $A$ (distance $1.5$) or relay $B$ (distance $1$). $A$ is at distance $1$ from $S$ and $B$ at $\\sqrt2$. With $e^{\\text{tx}}(d)=2+4d^{2}$ and $e^{\\text{rx}}=2$ $\\mu$J, the min-max energy of one packet a round from each node is $E^{*}=12.4$, at $f_{CA}=0.8$. Each node now has a budget of $E_0=9.3$ $\\mu$J a round.',
  parts:['(6 points) Write the maximum-throughput model.',
         '(6 points) Explain why the least peak at rate $\\lambda$ is $12.4\\,\\lambda$.',
         '(7 points) Find $\\lambda^{*}$.',
         '(6 points) Give the flows, each $E_i$, and the packets delivered a round.'],
  sol:'<b>Given.</b> $e_{AS}=6$, $e_{BS}=10$, $e_{CA}=11$, $e_{CB}=6$, $e^{\\text{rx}}=2$, $E^{*}=12.4$ at $f_{CA}=0.8$, and $E_0=9.3$.<br>'
     +'<b>Find.</b> The model, the scaling argument, $\\lambda^{*}$, and the flows.<br>'
     +'<b>Method.</b> Every row of the model is linear and has no constant term once $\\lambda$ is fixed, so the flows scale with $\\lambda$.<br>'
     +'<b>Solution — (a).</b>'
     +'$$\\begin{aligned}\\max\\ &\\lambda\\\\f_{AS}-f_{CA}=\\lambda,\\quad f_{BS}-f_{CB}&=\\lambda,\\quad f_{CA}+f_{CB}=\\lambda\\\\6f_{AS}+2f_{CA}&\\le9.3\\\\10f_{BS}+2f_{CB}&\\le9.3\\\\11f_{CA}+6f_{CB}&\\le9.3\\\\0\\le\\lambda&\\le1,\\quad f\\ge0\\end{aligned}$$'
     +'<b>Solution — (b).</b> A routing of rate $1$ times $\\lambda$ is a routing of rate $\\lambda$, and every $E_i$ scales by $\\lambda$. So the least peak at rate $\\lambda$ is $12.4\\,\\lambda$.<br>'
     +'<b>Solution — (c).</b> The budget holds when $12.4\\,\\lambda\\le9.3$:'
     +'$$\\lambda^{*}=\\frac{9.3}{12.4}=0.75$$'
     +'This is below the cap $1$, so the cap does not bind.<br>'
     +'<b>Solution — (d).</b> Scale the min-max flows $1.8$, $1.2$, $0.8$, $0.2$ by $0.75$: $f_{AS}=1.35$, $f_{BS}=0.9$, $f_{CA}=0.6$, $f_{CB}=0.15$. The sink receives $3\\cdot0.75=2.25$ packets a round.'
     +'$$\\begin{aligned}E_A&=6\\cdot1.35+2\\cdot0.6=8.1+1.2=9.3\\\\E_B&=10\\cdot0.9+2\\cdot0.15=9+0.3=9.3\\\\E_C&=11\\cdot0.6+6\\cdot0.15=6.6+0.9=7.5\\end{aligned}$$'
     +'<b>Check.</b> Balance: $A$: $1.35-0.6=0.75$; $B$: $0.9-0.15=0.75$; $C$: $0.6+0.15=0.75$. $E_C=7.5\\le9.3$.',
  err:'Scaling the least-total routing in place of the min-max routing. Its peak is $22$, which gives only $9.3/22\\approx0.42$.',
  figSol:()=>figSol(G5, {AS:1.35, BS:0.9, CA:0.6, CB:0.15}, {A:9.3, B:9.3, C:7.5}, {peak:['A','B'], aria:'Throughput flows at rate 0.75'}) },

{ id:'D8-09', module:'M8', type:'thr', src:'CH6 s.103–105',
  checks:[WSN(G4, 'thr', {z:'12/13'}, {E0:9, label:'no bandwidth limit'}),
          WSN(G4, 'thr', {z:0.875, f:{CA:0.375, AS:1.25, CS:0.5}, E:{A:9, C:8.25}}, {E0:9, B:{CS:0.5}, label:'bandwidth 0.5 on (C,S)'})],
  stem:'Relay $A$ is at distance $1$ from the sink $S$. Node $C$ is at distance $1$ from $A$ and $2$ from $S$. The arcs are $(C,A)$, $(A,S)$, $(C,S)$, with $e^{\\text{tx}}(d)=4+2d^{2}$ and $e^{\\text{rx}}=4$ $\\mu$J. The min-max energy at one packet a round is $E^{*}=9.75$, with $f_{CS}=0.625$. Each node has a budget of $E_0=9$ $\\mu$J a round.',
  parts:['(6 points) Find $\\lambda^{*}$ with no bandwidth limit.',
         '(6 points) The long hop $(C,S)$ can carry at most $B_{CS}=0.5$ packet a round. Does the routing of (a) still fit?',
         '(7 points) Solve the throughput model with the bandwidth row.',
         '(6 points) Give the flows and each $E_i$, and name the rows that bind.'],
  sol:'<b>Given.</b> $e^{\\text{tx}}(1)=6$, $e^{\\text{tx}}(2)=12$, $e^{\\text{rx}}=4$, $E^{*}=9.75$ at $f_{CS}=0.625$, $E_0=9$, and $f_{CS}\\le0.5$.<br>'
     +'<b>Find.</b> $\\lambda^{*}$ with and without the bandwidth row, the flows, and the binding rows.<br>'
     +'<b>Method.</b> Without the bandwidth row, scale the min-max routing. With it, let $b=f_{CS}$ and $a=f_{CA}=\\lambda-b$, and solve the budget rows.<br>'
     +'<b>Solution — (a).</b> $\\lambda^{*}=\\min(1,\\,9/9.75)=12/13\\approx0.923$.<br>'
     +'<b>Solution — (b).</b> At that rate $f_{CS}=0.625\\cdot12/13=7.5/13\\approx0.577$, above $0.5$. The routing does not fit.<br>'
     +'<b>Solution — (c).</b> With $f_{AS}=\\lambda+a$, the budget rows are'
     +'$$\\begin{aligned}A&:\\ 6(\\lambda+a)+4a=16\\lambda-10b\\le9\\\\C&:\\ 6a+12b=6\\lambda+6b\\le9\\end{aligned}$$'
     +'Row $A$ allows a larger $\\lambda$ as $b$ grows, so take $b=0.5$, its bandwidth. Then row $A$ gives $16\\lambda\\le14$, so $\\lambda\\le0.875$. Row $C$ gives $6\\lambda\\le6$, so $\\lambda\\le1$. Hence $\\lambda^{*}=0.875$.<br>'
     +'<b>Solution — (d).</b> $f_{CS}=0.5$, $f_{CA}=0.875-0.5=0.375$, $f_{AS}=0.875+0.375=1.25$.'
     +'$$\\begin{aligned}E_A&=6\\cdot1.25+4\\cdot0.375=7.5+1.5=9\\\\E_C&=6\\cdot0.375+12\\cdot0.5=2.25+6=8.25\\end{aligned}$$'
     +'The budget of $A$ and the bandwidth of $(C,S)$ bind. The budget of $C$ and the cap $\\lambda\\le1$ are slack.<br>'
     +'<b>Check.</b> Balance: $A$: $1.25-0.375=0.875$, $C$: $0.375+0.5=0.875$. $0.875<12/13$: the bandwidth row costs throughput.',
  err:'Scaling the min-max split to the new rate. Once a bandwidth row binds, the split changes and must be solved again.',
  figSol:()=>figSol(G4, {CA:0.375, AS:1.25, CS:0.5}, {A:9, C:8.25}, {peak:['A'], dy:{A:62, C:62}, aria:'At rate 0.875: 0.375 through A, 0.5 on the long hop'}) },

/* ---- E. Hop count -------------------------------------------------------------- */

{ id:'D8-10', module:'M8', type:'hop', src:'CH6 s.106–108',
  checks:[WSN(G4, 'hop', {z:2, f:{CA:0, AS:1, CS:1}, E:{A:6, C:12}}, {E0:100, label:'no binding budget'}),
          WSN(G4, 'hop', {z:2.25, f:{CA:0.25, AS:1.25, CS:0.75}, E:{A:8.5, C:10.5}}, {E0:10.5, label:'budget 10.5'}),
          WSN(G4, 'hop', {status:'infeasible'}, {E0:9, label:'budget 9'})],
  stem:'Relay $A$ is at distance $1$ from the sink $S$. Node $C$ is at distance $1$ from $A$ and $2$ from $S$. The arcs are $(C,A)$, $(A,S)$, $(C,S)$, with $e^{\\text{tx}}(d)=4+2d^{2}$ and $e^{\\text{rx}}=4$ $\\mu$J. Each node makes one packet a round. The model minimizes the total hop count $\\sum f_{ij}$.',
  parts:['(6 points) With no energy budget, find the least hop count and each $E_i$.',
         '(6 points) Each node has a budget $E_0=10.5$ $\\mu$J a round. Write both budget rows in $x=f_{CA}$.',
         '(7 points) Solve the hop-count model under that budget.',
         '(6 points) Show that a budget of $E_0=9$ is infeasible.'],
  sol:'<b>Given.</b> $e^{\\text{tx}}(1)=6$, $e^{\\text{tx}}(2)=12$, $e^{\\text{rx}}=4$, and one packet a round from $A$ and $C$.<br>'
     +'<b>Find.</b> The least hop count with no budget, the budget rows, the optimum under $E_0=10.5$, and the reason $E_0=9$ fails.<br>'
     +'<b>Method.</b> With $x=f_{CA}$: $f_{CS}=1-x$, $f_{AS}=1+x$, and the hop count is $x+(1-x)+(1+x)=2+x$.<br>'
     +'<b>Solution — (a).</b> $2+x$ is least at $x=0$: both nodes send direct, $H^{*}=2$. Then $E_A=6$ and $E_C=12$. Without energy rows this is a shortest-route LP with integral supplies and no bandwidth limit, so its optimum is integral.<br>'
     +'<b>Solution — (b).</b>'
     +'$$\\begin{aligned}E_C=12-6x\\le10.5&\\ \\Rightarrow\\ x\\ge0.25\\\\E_A=6+10x\\le10.5&\\ \\Rightarrow\\ x\\le0.45\\end{aligned}$$'
     +'<b>Solution — (c).</b> $2+x$ is least at the smallest allowed $x=0.25$. So $H^{*}=2.25$, with $f_{CA}=0.25$, $f_{CS}=0.75$, $f_{AS}=1.25$, $E_C=10.5$ and $E_A=8.5$.<br>'
     +'<b>Solution — (d).</b> With $E_0=9$, row $C$ needs $12-6x\\le9$, so $x\\ge0.5$. Row $A$ needs $6+10x\\le9$, so $x\\le0.3$. No $x$ meets both. The least budget that works is the min-max energy, $9.75$.<br>'
     +'<b>Check.</b> At $x=0.25$: $E_A=6\\cdot1.25+4\\cdot0.25=7.5+1=8.5$ and $E_C=6\\cdot0.25+12\\cdot0.75=1.5+9=10.5$. Hops: $0.25+0.75+1.25=2.25$.',
  err:'Rounding $x$ up to $1$ to get whole routes. Then $H=3$ and $E_A=16$, above the budget $10.5$.',
  figSol:()=>figSol(G4, {CA:0.25, AS:1.25, CS:0.75}, {A:8.5, C:10.5}, {peak:['C'], dy:{A:62, C:62}, aria:'A quarter of the packet of C goes through A'}) },

{ id:'D8-11', module:'M8', type:'hop', src:'CH6 s.106–109',
  checks:[WSN(G11, 'hop', {z:4, f:{AS:2, BA:0, BS:1, CB:0, CA:1}, E:{A:14, B:18, C:18}}, {E0:18, label:'fewest hops, budget 18'}),
          WSN(G11, 'total', {z:42, f:{AS:3, BA:2, BS:0, CB:1, CA:0}, E:{A:22, B:14, C:6}}, {label:'least total'})],
  stem:'Four nodes lie on a line: the sink $S$ at $0$, then $A$ at $1$, $B$ at $2$ and $C$ at $3$. The range is $2$. The model assumes that a node sends only toward the sink. Each node makes one packet a round. The energy model is $e^{\\text{tx}}(d)=2+4d^{2}$ and $e^{\\text{rx}}=2$ $\\mu$J.',
  parts:['(5 points) List the arcs and their transmit energies.',
         '(7 points) With no energy rows, find the least hop count. Why is the optimum integral?',
         '(7 points) Find the least-total routing, each $E_i$, and its hop count.',
         '(6 points) Each node has a budget $E_0=18$ $\\mu$J a round. Find the routing with the fewest hops, its energies, and compare it with (c).'],
  sol:'<b>Given.</b> Positions $0,1,2,3$, range $2$, $e^{\\text{tx}}(1)=6$, $e^{\\text{tx}}(2)=18$, $e^{\\text{rx}}=2$.<br>'
     +'<b>Find.</b> The arcs, the least hop count, the least-total routing, and the fewest-hop routing under the budget.<br>'
     +'<b>Method.</b> The hop count is $\\sum f_{ij}$, a shortest route with unit weights for each packet. The total energy gives each arc the cost $e^{\\text{tx}}_{ij}+e^{\\text{rx}}$, or $e^{\\text{tx}}_{ij}$ into the sink.<br>'
     +'<b>Solution — (a).</b> Arcs of length $1$: $(A,S)$, $(B,A)$, $(C,B)$, each $6$. Arcs of length $2$: $(B,S)$, $(C,A)$, each $18$.<br>'
     +'<b>Solution — (b).</b> $A$ and $B$ reach $S$ in one hop. $C$ needs two, through $A$ or through $B$. So $H^{*}=1+1+2=4$. The matrix is an incidence matrix and the data are integral, so a corner is integral.<br>'
     +'<b>Solution — (c).</b> Cheapest route of $B$: direct $18$, or via $A$ $8+6=14$. So via $A$. Cheapest route of $C$: via $B$ $8+14=22$, or via $A$ $20+6=26$. So via $B$. The flows are $f_{CB}=1$, $f_{BA}=2$, $f_{AS}=3$.'
     +'$$\\begin{aligned}E_A&=6\\cdot3+2\\cdot2=22\\\\E_B&=6\\cdot2+2\\cdot1=14\\\\E_C&=6\\cdot1=6\\end{aligned}$$'
     +'So $z^{*}=42$, with $1+2+3=6$ hops.<br>'
     +'<b>Solution — (d).</b> For $4$ hops, $B$ sends direct. If $C$ went through $B$, $B$ would spend $18\\cdot2+2=38>18$. So $C$ goes through $A$: $f_{CA}=1$, $f_{BS}=1$, $f_{AS}=2$.'
     +'$$\\begin{aligned}E_A&=6\\cdot2+2\\cdot1=14\\\\E_B&=18\\\\E_C&=18\\end{aligned}$$'
     +'The total is $50$. Fewer hops cost $50-42=8$ more energy: the delay and the energy pull against each other.<br>'
     +'<b>Check.</b> (c): $6\\cdot3+6\\cdot2+6\\cdot1+2\\cdot2+2\\cdot1=18+12+6+4+2=42$. (d): every $E_i\\le18$, and hops $1+1+2=4$.',
  err:'Taking the fewest-hop routing as the least-energy routing. Here it costs $50$ against $42$.',
  figSol:()=>figSol(G11, {AS:2, BA:0, BS:1, CB:0, CA:1}, {A:14, B:18, C:18}, {peak:['B','C'], fmax:2, dy:{A:62, B:62, C:62}, aria:'Fewest hops: B direct, C through A'}) },

/* ---- F. Reading a solution ---------------------------------------------------- */

{ id:'D8-12', module:'M8', type:'read', src:'CH6 s.97–105',
  checks:[WSN(G3, 'minmax', {z:12, f:{AS:1.75, BS:1.75, CA:0.5, CS:0.5, DA:0.25, DB:0.75}, E:{A:12, B:12, C:12, D:9.75}}, {label:'min-max'}),
          WSN(G3, 'life', {z:5, f:{AS:8.75, BS:8.75, CA:2.5, CS:2.5, DA:1.25, DB:3.75}}, {E0:60, label:'lifetime'}),
          WSN(G3, 'thr', {z:0.75}, {E0:9, label:'throughput'})],
  stem:'A sink $S$ collects one packet a round from $A$, $B$, $C$, $D$. The arcs and lengths are $(A,S)$ $1$, $(B,S)$ $1$, $(C,A)$ $1$, $(C,S)$ $2$, $(D,A)$ $1$, $(D,B)$ $1.5$, with $e^{\\text{tx}}(d)=2+4d^{2}$ and $e^{\\text{rx}}=2$ $\\mu$J. A solver returns for the min-max model $E^{*}=12$ and $f_{AS}=1.75$, $f_{BS}=1.75$, $f_{CA}=0.5$, $f_{CS}=0.5$, $f_{DA}=0.25$, $f_{DB}=0.75$.',
  parts:['(6 points) Check every balance row.',
         '(7 points) Compute each $E_i$. Which energy rows bind?',
         '(6 points) Each node gets a battery of $60$ $\\mu$J. Find $T^{*}$ and the lifetime flows.',
         '(6 points) Each node gets a budget of $9$ $\\mu$J a round. Find $\\lambda^{*}$ and the packets delivered a round.'],
  sol:'<b>Given.</b> $e_{AS}=e_{BS}=e_{CA}=e_{DA}=6$, $e_{DB}=11$, $e_{CS}=18$, $e^{\\text{rx}}=2$, and the solver output.<br>'
     +'<b>Find.</b> A check of the balance, the energies, the lifetime and the throughput.<br>'
     +'<b>Method.</b> Substitute the flows into each row. Then scale the min-max routing: $T^{*}=E_0/E^{*}$ and $\\lambda^{*}=\\min(1,E_0/E^{*})$, since the batteries are equal and there is no bandwidth limit.<br>'
     +'<b>Solution — (a).</b>'
     +'$$\\begin{aligned}A&:\\ 1.75-0.5-0.25=1\\\\B&:\\ 1.75-0.75=1\\\\C&:\\ 0.5+0.5=1\\\\D&:\\ 0.25+0.75=1\\end{aligned}$$'
     +'<b>Solution — (b).</b>'
     +'$$\\begin{aligned}E_A&=6\\cdot1.75+2\\cdot0.75=10.5+1.5=12\\\\E_B&=6\\cdot1.75+2\\cdot0.75=10.5+1.5=12\\\\E_C&=6\\cdot0.5+18\\cdot0.5=3+9=12\\\\E_D&=6\\cdot0.25+11\\cdot0.75=1.5+8.25=9.75\\end{aligned}$$'
     +'The rows of $A$, $B$ and $C$ bind at $E^{*}=12$. The row of $D$ is slack.<br>'
     +'<b>Solution — (c).</b> $T^{*}=60/12=5$. The lifetime flows are $5$ times the round: $f_{AS}=f_{BS}=8.75$, $f_{CA}=f_{CS}=2.5$, $f_{DA}=1.25$, $f_{DB}=3.75$.<br>'
     +'<b>Solution — (d).</b> $\\lambda^{*}=\\min(1,\\,9/12)=0.75$. The sink receives $4\\cdot0.75=3$ packets a round.<br>'
     +'<b>Check.</b> Lifetime battery of $A$: $6\\cdot8.75+2\\cdot3.75=52.5+7.5=60$. Of $D$: $6\\cdot1.25+11\\cdot3.75=7.5+41.25=48.75\\le60$.',
  err:'Reading $E^{*}$ as the energy of every node. Node $D$ spends only $9.75$.',
  figSol:()=>figSol(G3, {AS:1.75, BS:1.75, CA:0.5, CS:0.5, DA:0.25, DB:0.75}, {A:12, B:12, C:12, D:9.75}, {peak:['A','B','C'], dy:{C:-42, D:58, A:-42, B:58}, aria:'The min-max routing: A, B and C at 12, D at 9.75'}) }

]);

/* ======================================================================
   The scene that carries them.
   ====================================================================== */
window.DRILL_M8 = [

{ id:'m8-drill', module:'M8', nav:'Module 8 · practice questions',
  title:'Module 8 — practice questions',
  objective:'Twelve open-ended questions with worked solutions on the network-flow modelling of a wireless network: energy, min-max, lifetime, throughput and hop count.',
  keywords:'practice questions module 8 wireless network energy model least total energy min max lifetime throughput hop count bandwidth battery budget',
  steps:0, blocks:[
  {t:'eyebrow', text:'Module 8 · Practice D8-01 … D8-12'},
  {t:'title', text:'Practice questions'},
  {t:'small', html:'Work each question before opening its solution. Write each node’s energy as a line in the split, and check every row.'},
  {t:'rule', short:true},
  {t:'drill', module:'M8'}
]}

];
})();
