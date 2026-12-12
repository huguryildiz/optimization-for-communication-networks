/* Course notes — Chapter 8, Optimization in wireless networks.

   The chapter follows Module 8 in its order: the 19-node network and its
   energy model, the five routing objectives (least total energy, min-max
   energy, lifetime, throughput, hop count), the side constraints, solvers
   and modelling languages, and how to read and reproduce a paper's model for
   the term project. Every optimum is the one the slides state. The notes add
   the steps the slides leave out: each link length, each lower bound and the
   routing that meets it, with their intermediate numbers.

   The network is rebuilt here from its definition: the sink 1 at the origin,
   rings of six nodes at radius 1.2, 2.2 and 3.2, and a link between every
   pair within range 1.5. The figures are plain SVG in the light colours of
   the optimization roles: a link as a thin muted line, an arc with flow
   thick in the flow colour and labelled with its amount, the route or node a
   passage talks about in the iterate colour, a bandwidth in the constraint
   colour. */
(function(){

const COL = { ink:'#232B33', muted:'#616B76', flow:'#14707F', iterate:'#6A5A92', constraint:'#28567E' };

/* ---- a small network drawer ----------------------------------------------
   o: {W, H, R (node radius), fs (node label size), nodes:{id:[x,y]},
       links:[[u, v, label, side]] (undirected, thin, no arrowhead; an optional
       label on the left of u->v, or on the right when side is -1),
       edges:[{u, v, label, hi, dash, col, w, bend, off, perp}],
       ring:[id] (nodes circled a second time), tags:{id:[text, dx, dy]}, aria}.
   Every edge is an arc. A label sits off the chord by `perp` along its
   normal when `perp` is given, else `off` above the middle. */
function gfig(o){
  const W = o.W || 640, H = o.H || 300, R = o.R || 22, FS = o.fs || 19, f = v => v.toFixed(1);
  /* a label: a single letter is italic, anything else upright */
  const txt = (x, y, t, c, fs) => `<text x="${f(x)}" y="${f(y)}" font-size="${fs || 17}" fill="${c || COL.ink}" text-anchor="middle"`
    + ` font-family="KaTeX_Main,'Times New Roman',serif" stroke="#fff" stroke-width="4" paint-order="stroke"`
    + `${/^[A-Za-z]$/.test(t) ? ' font-style="italic"' : ''}>${t}</text>`;
  let s = '', labs = '';
  /* the links first, from circle edge to circle edge */
  (o.links || []).forEach(([u, v, lab, side]) => { const p = o.nodes[u], q = o.nodes[v], d = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const ux = (q[0] - p[0]) / d, uy = (q[1] - p[1]) / d;
    s += `<path d="M${f(p[0] + ux*R)},${f(p[1] + uy*R)}L${f(q[0] - ux*R)},${f(q[1] - uy*R)}" stroke="${COL.muted}" stroke-width="1.3" fill="none"/>`;
    /* a link label sits beside the middle of the link, along its normal */
    const sg = side || 1;
    if(lab) labs += txt((p[0] + q[0]) / 2 + uy * 15 * sg, (p[1] + q[1]) / 2 - ux * 15 * sg + 5, lab, COL.ink, 15); });
  /* then the arcs */
  (o.edges || []).forEach(e => {
    const p = o.nodes[e.u], q = o.nodes[e.v], c = e.col || (e.hi ? COL.flow : e.dash ? COL.muted : COL.ink), w = e.w || (e.hi ? 4.5 : 1.8);
    /* a bent arc is a quadratic curve through a control point off the chord */
    const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2 + (e.bend || 0);
    const d0 = [mx - p[0], my - p[1]], n0 = Math.hypot(...d0), d1 = [q[0] - mx, q[1] - my], n1 = Math.hypot(...d1);
    const a = [p[0] + d0[0] / n0 * R, p[1] + d0[1] / n0 * R], ux = d1[0] / n1, uy = d1[1] / n1;
    const t = [q[0] - ux * R, q[1] - uy * R], b = [t[0] - ux * 11, t[1] - uy * 11];
    s += `<path d="M${f(a[0])},${f(a[1])}Q${f(mx)},${f(my)} ${f(b[0])},${f(b[1])}" fill="none" stroke="${c}" stroke-width="${w}"${e.dash ? ' stroke-dasharray="7 6"' : ''}/>`;
    s += `<path d="M${f(t[0])},${f(t[1])}L${f(t[0] - ux*13 - uy*6)},${f(t[1] - uy*13 + ux*6)}L${f(t[0] - ux*13 + uy*6)},${f(t[1] - uy*13 - ux*6)}Z" fill="${c}"/>`;
    if(e.label == null) return;
    /* the label sits at the middle of the drawn arc, off the chord along its normal or above it */
    const lx = (p[0] + 2 * mx + q[0]) / 4, ly = (p[1] + 2 * my + q[1]) / 4, fs = e.fs || 16;
    if(e.perp != null){ const cx = q[0] - p[0], cy = q[1] - p[1], cn = Math.hypot(cx, cy);
      labs += txt(lx - cy / cn * e.perp, ly + cx / cn * e.perp + fs * 0.34, e.label, c, fs); }
    else labs += txt(lx, ly + (e.off || -14), e.label, e.hi ? COL.flow : COL.ink, fs);
  });
  /* the nodes, a second circle on a ringed node, then the labels on top */
  const ring = new Set((o.ring || []).map(String));
  Object.entries(o.nodes).forEach(([id, p]) => {
    if(ring.has(id)) s += `<circle cx="${p[0]}" cy="${p[1]}" r="${R + 4.5}" fill="none" stroke="${COL.iterate}" stroke-width="2.4"/>`;
    s += `<circle cx="${p[0]}" cy="${p[1]}" r="${R}" fill="#fff" stroke="${COL.ink}" stroke-width="1.8"/>` + txt(p[0], p[1] + FS * 0.33, id, COL.ink, FS); });
  Object.entries(o.tags || {}).forEach(([id, t]) => { const p = o.nodes[id];
    labs += txt(p[0] + (t[1] || 0), p[1] + (t[2] || 48), t[0], COL.ink, 15); });
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${o.aria}">${s}${labs}</svg>`;
}
const narrow = (s, pct) => `<div style="max-width:${pct}%;margin:0 auto">${s}</div>`;

/* ---- the 19-node network ---------------------------------------------------
   The sink 1 at the origin; ring 1 (nodes 2-7) at radius 1.2 and angles
   0, 60, ...; ring 2 (8-13) at 2.2 and 30, 90, ...; ring 3 (14-19) at 3.2 and
   15, 75, .... A link joins every pair within range 1.5: 30 links, 60 arcs. */
const POL = {1:[0, 0]};
for(let k = 0; k < 6; k++){ POL[2 + k] = [1.2, 60*k]; POL[8 + k] = [2.2, 30 + 60*k]; POL[14 + k] = [3.2, 15 + 60*k]; }
/* position in distance units */
const XY = v => [POL[v][0]*Math.cos(POL[v][1]*Math.PI/180), POL[v][0]*Math.sin(POL[v][1]*Math.PI/180)];
const V19 = Array.from({length:19}, (_, k) => k + 1);
const ringOf = v => v === 1 ? 0 : v <= 7 ? 1 : v <= 13 ? 2 : 3;
/* the links, each pair once with the smaller id first */
const LINKS = [];
V19.forEach(i => V19.forEach(j => { if(i < j){ const p = XY(i), q = XY(j);
  if(Math.hypot(p[0] - q[0], p[1] - q[1]) <= 1.5 + 1e-9) LINKS.push([i, j]); } }));
/* the neighbours of v on the ring one step nearer the sink */
const up = v => LINKS.filter(l => l.includes(v)).map(l => l[0] === v ? l[1] : l[0]).filter(u => ringOf(u) === ringOf(v) - 1);
/* the balanced routing: ring 3 to its partner, each ring-2 node one packet
   to each ring-1 neighbour, each ring-1 node three packets to the sink */
const BAL = {};
V19.forEach(v => { const r = ringOf(v);
  if(r === 3) BAL[`${v}-${up(v)[0]}`] = 1;
  if(r === 2) up(v).forEach(u => { BAL[`${v}-${u}`] = 1; });
  if(r === 1) BAL[`${v}-1`] = 3; });
/* the hotspot routing: each ring-2 node sends both packets to its even ring-1 neighbour */
const HOT = {};
V19.forEach(v => { const r = ringOf(v);
  if(r === 3) HOT[`${v}-${up(v)[0]}`] = 1;
  if(r === 2) HOT[`${v}-${up(v).find(u => u % 2 === 0)}`] = 2;
  if(r === 1) HOT[`${v}-1`] = v % 2 === 0 ? 5 : 1; });

/* The network drawn at scale. o: {f (arc 'i-j' -> packets), lab (arc key ->
   label, default the flow), col (arc key -> colour), ln (link 'i-j' ->
   label, or [label, -1] for the other side, on a plain link), ring, aria}. A link with flow in either direction
   is drawn as its arc only. */
function net19(o){
  const W = 600, H = 600, k = (W / 2 - 30) / 3.2, f = o.f || {}, nodes = {};
  V19.forEach(v => { const p = XY(v); nodes[v] = [Math.round(W/2 + k*p[0]), Math.round(H/2 - k*p[1])]; });
  const used = key => (f[key] || 0) > 0, links = [], edges = [];
  LINKS.forEach(([i, j]) => {
    const fw = `${i}-${j}`, bw = `${j}-${i}`;
    if(!used(fw) && !used(bw)){ const l = o.ln && o.ln[fw];
      links.push([String(i), String(j)].concat(Array.isArray(l) ? l : [l])); return; }
    [[i, j, fw], [j, i, bw]].forEach(([u, v, key]) => { if(!used(key)) return;
      const c = (o.col && o.col(key)) || COL.flow;
      edges.push({u:String(u), v:String(v), col:c, w:c === COL.flow ? 3 : 3.6,
        label:o.lab ? o.lab(key) : String(f[key]), perp:(typeof o.perp === 'function' ? o.perp(key) : o.perp) || -13, fs:15}); });
  });
  return gfig({W, H, R:16, fs:16, nodes, links, edges, ring:o.ring, aria:o.aria});
}

/* the five figures */
const ROUTE = ['14-8', '8-2', '2-1'];
const figNet = () => net19({ln:{'1-2':'1.2', '3-4':['1.2', -1], '2-8':['1.307', -1], '8-14':'1.216'},
  aria:'The sink 1 at the centre and three rings of six nodes around it, joined by 30 links. One link of each length is labelled.'});
const figRoute = () => net19({f:{'14-8':1, '8-2':1, '2-1':1}, ring:[8, 2],
  lab:k => ({'14-8':'50.0148', '8-2':'50.0171', '2-1':'50.0144'})[k], col:() => COL.iterate, perp:k => k === '8-2' ? -42 : -17,
  aria:'The route 14, 8, 2, 1. Each arc carries the energy of sending one packet along it. The relays 8 and 2 are circled.'});
const figBal = () => net19({f:BAL, col:k => k === '8-2' || k === '13-2' || k === '2-1' ? COL.iterate : null, ring:[2],
  aria:'The balanced routing. Ring 3 sends to ring 2, each ring-2 node sends one packet to each ring-1 neighbour, and ring 1 sends three to the sink.'});
const figHot = () => net19({f:HOT, ring:[2, 4, 6],
  aria:'The hotspot routing. Each ring-2 node sends both its packets to node 2, 4 or 6. Those send five packets each to the sink, and nodes 3, 5 and 7 send one.'});
const figThr = () => net19({f:{'2-1':1, '3-1':1, '4-1':1, '5-1':1, '6-1':1, '7-1':1}, ring:[3, 4, 5], col:() => COL.constraint,
  lab:k => String(({'2-1':1, '3-1':2, '4-1':2, '5-1':2, '6-1':1, '7-1':1})[k]),
  aria:'The six arcs into the sink with their bandwidth. It is 1 from nodes 2, 6 and 7, and 2 from nodes 3, 4 and 5, which are circled.'});

window.C8 = [

{t:'h1', num:'CHAPTER 8', text:'Optimization in wireless networks'},
{t:'p', lead:true, text:'A wireless sensor network sends data from many battery-powered nodes to one sink. This chapter writes its routing as a network flow program with energy rows.'},
{t:'p', text:'The flow program of Chapter 7 stays the core. Each objective of this chapter adds rows or a variable to it. Each one answers a different question about the same network.'},

/* ---------------------------------------------------------------- 8.1 */
{t:'h2', num:'8.1', text:'The energy model of a multi-hop network'},
{t:'p', text:'Each node except the sink makes one packet in every <b>round</b>, a period in which every node reports once. The packet must reach the sink.'},
{t:'p', text:'A node can send its packet to the sink directly, or pass it to a neighbour that forwards it. A node that forwards packets is a <b>relay</b>. Routing through relays is <b>multi-hop</b> routing.'},
{t:'h3', text:'The network'},
{t:'p', text:'The running example has $19$ nodes. The sink $1$ sits at the centre, and three rings of six nodes surround it. Table 8.1 gives their positions.'},
{t:'table', cap:'The three rings of the network. The sink $1$ is at the centre.', short:'The rings of the network.',
 head:['Ring','Nodes','Radius','Angles'],
 rows:[['$1$','$2$ to $7$','$1.2$','$0^{\\circ},\\ 60^{\\circ},\\ \\dots,\\ 300^{\\circ}$'],
       ['$2$','$8$ to $13$','$2.2$','$30^{\\circ},\\ 90^{\\circ},\\ \\dots,\\ 330^{\\circ}$'],
       ['$3$','$14$ to $19$','$3.2$','$15^{\\circ},\\ 75^{\\circ},\\ \\dots,\\ 315^{\\circ}$']]},
{t:'p', text:'A radio reaches only the nodes within its range $R_{\\max}$. Let $d_{ij}$ be the distance between nodes $i$ and $j$. The arc set holds every ordered pair within range.'},
{t:'eq', tex:'\\mathcal A=\\{(i,j):\\ i\\ne j,\\ d_{ij}\\le R_{\\max}\\},\\qquad R_{\\max}=1.5'},
{t:'p', text:'The law of cosines gives each distance from the two radii and the angle between the nodes. Node $2$ at $0^{\\circ}$ and node $8$ at $30^{\\circ}$ are $30^{\\circ}$ apart.'},
{t:'eq', tex:'\\begin{aligned}d_{2,8}^{2}&=1.2^{2}+2.2^{2}-2\\cdot1.2\\cdot2.2\\cos30^{\\circ}\\\\&=6.28-4.5726\\\\&=1.7074\\end{aligned}'},
{t:'p', text:'So $d_{2,8}=1.307$. Node $8$ at $30^{\\circ}$ and node $14$ at $15^{\\circ}$ are $15^{\\circ}$ apart.'},
{t:'eq', tex:'\\begin{aligned}d_{8,14}^{2}&=2.2^{2}+3.2^{2}-2\\cdot2.2\\cdot3.2\\cos15^{\\circ}\\\\&=15.08-13.6002\\\\&=1.4798\\end{aligned}'},
{t:'p', text:'So $d_{8,14}=1.216$. Only three link lengths are within range, and Figure 8.1 labels one link of each.'},
{t:'ul', items:[
 'Length $1.2$: the sink to each ring-$1$ node, and each pair of neighbouring ring-$1$ nodes. That gives $6+6=12$ links.',
 'Length $1.307$: each ring-$2$ node to its two ring-$1$ neighbours. That gives $12$ links.',
 'Length $1.216$: each ring-$3$ node to its one ring-$2$ partner. That gives $6$ links.']},
{t:'p', text:'Every other pair is more than $1.5$ apart. The network has $12+12+6=30$ links. Each link gives two arcs, $(i,j)$ and $(j,i)$, so $|\\mathcal A|=60$.'},
{t:'fig', svg:()=>narrow(figNet(), 64),
 cap:'The network. Rings $1$, $2$ and $3$ hold nodes $2$–$7$, $8$–$13$ and $14$–$19$. A line joins two nodes within range, and one link of each length is labelled.', short:'The 19-node network.'},
{t:'p', text:'Only the ring-$1$ nodes reach the sink. Every packet from rings $2$ and $3$ needs at least one relay.'},
{t:'h3', text:'Transmit and receive energy'},
{t:'p', text:'Sending one packet over distance $d$ costs the electronics energy $e_{\\text{el}}$ plus an amplifier energy that grows with $d^{\\alpha}$. Receiving a packet costs the electronics energy alone.'},
{t:'eq', tex:'e^{\\text{tx}}_{ij}=e_{\\text{el}}+\\varepsilon\\,d_{ij}^{\\alpha},\\qquad e^{\\text{rx}}=e_{\\text{el}}'},
{t:'p', text:'The exponent $\\alpha$ is the <b>path-loss exponent</b>, between $2$ and $4$. The constant $\\varepsilon$ scales the amplifier term.'},
{t:'p', text:'This chapter uses $e_{\\text{el}}=50$ nJ per packet and $\\varepsilon=0.01$ nJ per packet per unit distance squared. The exponent $\\alpha=2$ has no unit. The sink is mains-powered and spends nothing.'},
{t:'p', text:'The three link lengths give three transmit energies. Each one is $50$ plus $0.01$ times the squared length.'},
{t:'eq', tex:'\\begin{aligned}e^{\\text{tx}}(1.2)&=50+0.01\\cdot1.44=50.0144\\\\e^{\\text{tx}}(1.307)&=50+0.01\\cdot1.7074=50.0171\\\\e^{\\text{tx}}(1.216)&=50+0.01\\cdot1.4798=50.0148\\end{aligned}'},
{t:'p', text:'The amplifier adds less than $0.02$ nJ to each send. The electronics, at $50$ nJ a send or a receive, make up almost all of every cost.'},
{t:'p', text:'The energy of one packet adds the sends and the receives along its route. Figure 8.2 follows the packet of node $14$ on the route $14\\to8\\to2\\to1$.'},
{t:'fig', svg:()=>narrow(figRoute(), 64),
 cap:'The route $14\\to8\\to2\\to1$. Each arc carries $e^{\\text{tx}}_{ij}$, the energy in nJ of sending one packet along it. The relays $8$ and $2$ are circled.', short:'The route of one packet from node 14.'},
{t:'ex', hd:'Example 8.1 &middot; The energy of one packet', rows:[
 ['Given','The route $14\\to8\\to2\\to1$ with $d_{14,8}^{2}=1.4798$, $d_{8,2}^{2}=1.7074$, $d_{2,1}^{2}=1.44$. Also $e_{\\text{el}}=50$ nJ and $\\varepsilon=0.01$ nJ.'],
 ['Find','The energy the network spends to deliver the packet of node $14$.'],
 ['Method','Energy adds along a route, so count one send on each arc and one receive at each relay. The sink receives for free.'],
 ['Step 1','Each send pays the electronics and the amplifier, $e^{\\text{tx}}_{ij}=e_{\\text{el}}+\\varepsilon\\,d_{ij}^{2}$. Values are to four decimals. $$\\begin{aligned}e^{\\text{tx}}_{14,8}&=50+0.01(1.4798)=50.0148\\\\e^{\\text{tx}}_{8,2}&=50+0.01(1.7074)=50.0171\\\\e^{\\text{tx}}_{2,1}&=50+0.01(1.44)=50.0144\\end{aligned}$$'],
 ['Step 2','The relays $8$ and $2$ each receive the packet once, at $e^{\\text{rx}}=50$ nJ. The sink pays nothing to receive. $$\\begin{aligned}E&=50.0148+50.0171+50.0144+2\\cdot50\\\\&=150.0463+100=250.0463\\end{aligned}$$'],
 ['Solution','The packet costs $250.0463$ nJ.'],
 ['Check','Split the cost into electronics and amplifier. $$\\begin{aligned}\\text{electronics}&=3\\cdot50+2\\cdot50=250\\\\\\text{amplifier}&=0.01\\,(1.4798+1.7074+1.44)\\\\&=0.01\\cdot4.6272=0.0463\\end{aligned}$$ Again $250+0.0463=250.0463$ nJ.']
]},
{t:'box', kind:'err', hd:'Common error', html:'Common error: leave out the receive cost at the relays. The three sends alone give only $150.0463$ nJ.'},
{t:'p', text:'The same count holds for any packet. A packet from ring $k$ crosses $k$ arcs and is received by $k-1$ relays. Its electronics cost is'},
{t:'eq', tex:'50k+50\\,(k-1)=100k-50\\ \\text{nJ}'},
{t:'p', text:'The amplifier adds less than $0.02$ nJ a hop, so it is left out of the rule. A packet from ring $1$, $2$ or $3$ costs about $50$, $150$ or $250$ nJ. Each extra hop adds about $100$ nJ.'},
{t:'h3', text:'The energy of a node'},
{t:'p', text:'Let $f_{ij}\\ge0$ be the packets a round on arc $(i,j)$. A node pays to send on every arc out and to receive on every arc in.'},
{t:'eq', tex:'E_i=\\sum_{j:\\,(i,j)\\in\\mathcal A}e^{\\text{tx}}_{ij}f_{ij}+e^{\\text{rx}}\\sum_{k:\\,(k,i)\\in\\mathcal A}f_{ki}'},
{t:'p', text:'$E_i$ is the energy node $i$ uses in a round. It is linear in the flows, so any objective built from it keeps the model linear. The sink has no energy row.'},
{t:'h3', text:'Flow balance'},
{t:'p', text:'Each node sends out one packet more than it receives. The sink $s=1$ takes in all $|V|-1=18$ packets.'},
{t:'eq', tex:'\\sum_{j}f_{ij}-\\sum_{k}f_{ki}=\\begin{cases}1&i\\ne s\\\\-(|V|-1)&i=s\\end{cases}'},
{t:'p', text:'The rows add to zero, so the sink row follows from the others. A model may keep it or drop it.'},
{t:'p', text:'Figure 8.3 shows the <b>balanced routing</b>. Each ring-$3$ node sends its packet to its ring-$2$ partner. Each ring-$2$ node sends one packet to each ring-$1$ neighbour. Each ring-$1$ node sends three packets to the sink.'},
{t:'fig', svg:()=>narrow(figBal(), 64),
 cap:'The balanced routing, each arc labelled with its packets a round. Node $2$ receives one packet from $8$ and one from $13$, and sends three to the sink.', short:'The balanced routing.'},
{t:'p', text:'Node $2$ receives two packets and sends three: its own and the two it relays. Its balance row holds.'},
{t:'eq', tex:'f_{2,1}-(f_{8,2}+f_{13,2})=3-2=1'},
{t:'p', text:'Its energy is three sends over the $1.2$ link and two receives.'},
{t:'eq', tex:'\\begin{aligned}E_2&=3\\cdot50.0144+2\\cdot50\\\\&=150.0432+100\\\\&=250.0432\\ \\text{nJ}\\end{aligned}'},
{t:'p', text:'By symmetry every ring-$1$ node spends $250.0432$ nJ in this routing.'},

/* ---------------------------------------------------------------- 8.2 */
{t:'h2', num:'8.2', text:'Minimum total energy and min-max energy'},
{t:'p', text:'The first objective is the energy of the whole network in a round. The <b>bandwidth</b> $B_{ij}$ is the most packets arc $(i,j)$ carries in a round.'},
{t:'eq', tex:'\\begin{aligned}\\min\\ &\\textstyle\\sum_{i\\ne s}E_i\\\\\\text{s.t. }&\\text{balance at every node}\\\\&f_{ij}\\le B_{ij},\\quad f_{ij}\\ge0\\end{aligned}'},
{t:'p', text:'Here every $B_{ij}$ lies between $11$ and $25$ packets a round. The model has $60$ flows and $18$ energies, so $60+18=78$ variables.'},
{t:'p', text:'Substitute each $E_i$ into the objective. Each arc then has one cost: $e^{\\text{tx}}_{ij}+e^{\\text{rx}}$, or $e^{\\text{tx}}_{ij}$ alone on an arc into the sink. The model is a minimum-cost flow.'},
{t:'p', text:'With no binding bandwidth, a minimum-cost flow sends each packet on its cheapest route. Example 8.2 finds that route and its cost.'},
{t:'ex', hd:'Example 8.2 &middot; Least total energy', rows:[
 ['Given','The network, one packet per node, and every $B_{ij}$ at least $11$.'],
 ['Find','The least total energy $z^{*}$ in a round.'],
 ['Method','Send each packet on its cheapest route and add the costs. This fits because the model is a minimum-cost flow whose bandwidths do not bind.'],
 ['Step 1','With no binding bandwidth, each packet takes its cheapest route. Each extra hop adds $100$ nJ of electronics, and the amplifier adds less than $0.02$ nJ a hop. So the cheapest route has the fewest hops: $k$ sends and $k-1$ receives. $$\\text{ring }k:\\quad 50k+50(k-1)=100k-50\\ \\text{nJ}$$'],
 ['Step 2','Each ring holds six nodes, and each node sends one packet. $$\\begin{aligned}6(50)+6(150)+6(250)&=6(50+150+250)\\\\&=6(450)=2700\\end{aligned}$$'],
 ['Step 3','The squared lengths of a cheapest route add to $1.44$ on ring $1$, $1.7074+1.44=3.1474$ on ring $2$, and $1.4798+3.1474=4.6272$ on ring $3$. Six packets at $\\varepsilon=0.01$ give the factor $0.06$. $$\\begin{aligned}0.06\\,(1.44+3.1474+4.6272)&=0.06\\cdot9.2146\\\\&=0.553\\end{aligned}$$'],
 ['Solution','$$z^{*}=2700+0.553=2700.553\\ \\text{nJ}$$ That is about $2.701$ $\\mu$J. The amplifier adds only $0.02\\%$.'],
 ['Check','Charge the balanced routing node by node. A ring-$2$ node spends $2\\cdot50.01707+50=150.0341$, and a ring-$3$ node $50.0148$. The total is $6\\,(250.0432+150.0341+50.0148)=6\\cdot450.0921=2700.553$ nJ. In any least-total routing no arc carries more than $5$ packets a round, below every $B_{ij}$.']
]},
{t:'box', kind:'err', hd:'Common error', html:'Common error: charge the sink a receive cost. It adds $18\\cdot50=900$ nJ that no node spends.'},
{t:'h3', text:'Energy hotspots'},
{t:'p', text:'The least-total routing is not unique. A ring-$2$ node may split its two packets between its two ring-$1$ neighbours. Both routes have the same length, so the split costs nothing.'},
{t:'p', text:'In the <b>hotspot routing</b> of Figure 8.4, each ring-$2$ node sends both packets to its even-numbered ring-$1$ neighbour. Nodes $2$, $4$ and $6$ then each receive four packets.'},
{t:'fig', svg:()=>narrow(figHot(), 64),
 cap:'The hotspot routing, also of least total energy. Nodes $2$, $4$ and $6$, circled, relay four packets each, and nodes $3$, $5$ and $7$ relay none.', short:'The hotspot routing.'},
{t:'p', text:'Node $2$ receives two packets from node $8$ and two from node $13$. It sends five to the sink.'},
{t:'eq', tex:'\\begin{aligned}E_2&=5\\cdot50.0144+4\\cdot50\\\\&=250.072+200\\\\&=450.072\\ \\text{nJ}\\end{aligned}'},
{t:'p', text:'Node $3$ relays nothing. It sends its own packet only, so $E_3=50.0144$ nJ. Table 8.2 sets the two routings side by side.'},
{t:'table', cap:'Energy of each node in one round, in nJ, under two routings of least total energy.', short:'Node energy under two least-total routings.',
 head:['Nodes','Hotspot routing','Balanced routing'],
 rows:[['$2$, $4$, $6$','$450.072$','$250.0432$'],
       ['$3$, $5$, $7$','$50.0144$','$250.0432$'],
       ['ring $2$','$150.0341$','$150.0341$'],
       ['ring $3$','$50.0148$','$50.0148$']]},
{t:'p', text:'Both routings have the total $2700.553$ nJ. Yet the busiest node spends $450.072$ nJ in one and $250.0432$ nJ in the other.'},
{t:'p', text:'A <b>hotspot</b> is a node that spends far more than the others. With equal batteries it runs out first. The total ignores how the load is split, so a solver may return either routing.'},
{t:'h3', text:'Min-max energy'},
{t:'p', text:'To spread the load, minimize the largest node energy. A maximum is not linear, so add a variable $E$ that bounds every $E_i$ and minimize it. This is the <b>epigraph form</b>.'},
{t:'eq', tex:'\\begin{aligned}\\min\\ &E\\\\E_i&\\le E\\quad\\text{for every }i\\ne s\\\\\\text{balance},&\\ \\ f_{ij}\\le B_{ij},\\ \\ f\\ge0\\end{aligned}'},
{t:'p', text:'At the optimum $E$ sits on the largest $E_i$. If $E$ were above every $E_i$, the solver could lower it and keep every row.'},
{t:'box', kind:'err', hd:'Common error', html:'Common error: minimize $\\max_i E_i$ directly. The maximum is not linear. Write it with the variable $E$ and the rows $E_i\\le E$.'},
{t:'ex', hd:'Example 8.3 &middot; Min-max energy', rows:[
 ['Given','The network, with every $B_{ij}$ at least $11$.'],
 ['Find','The least possible $\\max_i E_i$, written $E^{*}$.'],
 ['Method','Find a lower bound on the peak, then a routing that meets it. This fits because only the ring-$1$ nodes reach the sink, so they carry every packet.'],
 ['Solution','Ring $1$ makes all $18$ sends into the sink. Each send costs at least $50.0144$, the cost over the shortest link. Ring $1$ also receives the $12$ packets of rings $2$ and $3$.'
   + '$$\\begin{aligned}\\textstyle\\sum_{i=2}^{7}E_i&\\ge18\\cdot50.0144+12\\cdot50\\\\&=900.2592+600\\\\&=1500.2592\\end{aligned}$$'
   + 'The largest of six numbers is at least their average.'
   + '$$\\max_i E_i\\ge\\frac{1500.2592}{6}=250.0432$$'
   + 'The balanced routing puts every ring-$1$ node at $250.0432$, so it meets the bound. Hence $E^{*}=250.0432$ nJ, about $0.250$ $\\mu$J.'],
 ['Check','In the balanced routing a ring-$2$ node spends $150.0341$ and a ring-$3$ node $50.0148$. Both are below $250.0432$, so the peak is $250.0432$.']
]},
{t:'box', kind:'err', hd:'Common error', html:'Common error: divide by all $18$ nodes. Only the six ring-$1$ nodes share the relaying, so the bound divides by $6$.'},
{t:'p', text:'The balanced routing also has the least total, $2700.553$ nJ. On this network, spreading the load costs no extra energy.'},

/* ---------------------------------------------------------------- 8.3 */
{t:'h2', num:'8.3', text:'Lifetime, throughput and hop count'},
{t:'h3', text:'Maximum lifetime'},
{t:'p', text:'Each node starts with a battery $E_0$. The <b>lifetime</b> $T$ is the number of rounds until the first battery is empty. Let $f_{ij}$ now count the packets on an arc over the whole lifetime.'},
{t:'eq', tex:'\\begin{aligned}\\max\\ &T\\\\\\textstyle\\sum_j f_{ij}-\\sum_k f_{ki}&=T\\quad i\\ne s\\\\E_i&\\le E_0\\quad i\\ne s\\\\f_{ij}&\\le T\\,B_{ij}\\end{aligned}'},
{t:'p', text:'Over $T$ rounds a node makes $T$ packets, so the balance rows equal $T$. The bandwidth row allows $B_{ij}$ packets in each of the $T$ rounds. Every row is linear in $f$ and $T$.'},
{t:'p', text:'Divide every flow by $T$. Then $g_{ij}=f_{ij}/T$ is a routing of one round.'},
{t:'eq', tex:'g_{ij}=\\frac{f_{ij}}{T},\\qquad \\textstyle\\sum_j g_{ij}-\\sum_k g_{ki}=1'},
{t:'p', text:'The energy is linear in the flows, so $E_i(f)=T\\,E_i(g)$. Put $\\tau=1/T$ and divide the battery row by $T$.'},
{t:'eq', tex:'T\\,E_i(g)\\le E_0\\ \\Longleftrightarrow\\ E_i(g)\\le E_0\\,\\tau'},
{t:'p', text:'The bandwidth row divides the same way.'},
{t:'eq', tex:'f_{ij}\\le T\\,B_{ij}\\ \\Longleftrightarrow\\ g_{ij}\\le B_{ij}'},
{t:'p', text:'Maximizing $T$ is minimizing $\\tau$. With $E=E_0\\tau$ this is the min-max model with the same bandwidths, so'},
{t:'eqbox', cap:'Lifetime', tex:'T^{*}=E_0/E^{*}', after:'This holds when every node has the same battery $E_0$.'},
{t:'ex', hd:'Example 8.4 &middot; Lifetime', rows:[
 ['Given','$E_0=1$ mJ for every node, and $f_{ij}\\le T\\,B_{ij}$ with every $B_{ij}$ at least $11$. From Example 8.3, $E^{*}=250.0432$ nJ.'],
 ['Find','The lifetime $T^{*}$ and the lifetime flows.'],
 ['Method','Use $T^{*}=E_0/E^{*}$ with both energies in nJ. The lifetime flows are the min-max flows times $T^{*}$.'],
 ['Step 1','The energies of a round are in nJ, so the battery is written in nJ too. $$E_0=1\\ \\text{mJ}=10^{6}\\ \\text{nJ}$$'],
 ['Step 2','Divide the battery by the min-max energy of one round. $T^{*}$ counts rounds. $$T^{*}=\\frac{E_0}{E^{*}}=\\frac{10^{6}}{250.0432}=3999.309$$'],
 ['Step 3','Each round repeats the balanced routing $g_{ij}$, so the lifetime flows are $T^{*}$ times it. $$f_{ij}=T^{*}g_{ij},\\qquad f_{2,1}=3T^{*}=3(3999.309)\\approx11998$$'],
 ['Solution','$T^{*}=3999.309$ rounds. Each sink arc carries about $11998$ packets, and each other arc of the balanced routing about $3999$.'],
 ['Check','A ring-$1$ battery is exactly empty: $E_2=T^{*}\\cdot250.0432=10^{6}$ nJ. Over the lifetime a ring-$2$ node spends about $600.03$ $\\mu$J and a ring-$3$ node $200.02$ $\\mu$J. The bandwidth holds: $f_{2,1}=3T^{*}\\le11\\,T^{*}\\le T^{*}B_{2,1}$.']
]},
{t:'p', text:'The six ring-$1$ batteries empty together, in every optimal routing. In the balanced routing the other nodes carry less and keep part of their charge.'},
{t:'box', kind:'err', hd:'Common error', html:'Common error: mix units. A battery of $1$ mJ against energies in nJ gives $T^{*}=0.004$, not $3999.309$.'},
{t:'h3', text:'Maximum throughput'},
{t:'p', text:'Now $E_0$ is a budget for each round, and every node sends at a common rate $\\lambda$ packets a round. One common rate keeps any node from being starved.'},
{t:'eq', tex:'\\begin{aligned}\\max\\ &\\lambda\\\\\\textstyle\\sum_j f_{ij}-\\sum_k f_{ki}&=\\lambda\\quad i\\ne s\\\\E_i&\\le E_0,\\quad f_{ij}\\le B_{ij}\\\\0\\le\\lambda&\\le1\\end{aligned}'},
{t:'p', text:'The sink receives $(|V|-1)\\lambda=18\\lambda$ packets a round. The example uses $E_0=150$ nJ a round and bandwidths of $1$ or $2$ packets a round.'},
{t:'fig', svg:()=>narrow(figThr(), 64),
 cap:'The six arcs into the sink, each labelled with its bandwidth $B_{i,1}$ in packets a round. Nodes $3$, $4$ and $5$, circled, are held by the energy budget.', short:'The bandwidth of the sink arcs.'},
{t:'p', text:'Each limit alone gives a bound. The sink arcs carry at most $3\\cdot1+3\\cdot2=9$ packets a round.'},
{t:'eq', tex:'18\\lambda\\le9\\ \\Rightarrow\\ \\lambda\\le0.5'},
{t:'p', text:'With the budget alone, the best routing at rate $\\lambda$ is the min-max routing scaled by $\\lambda$. Its peak is $250.0432\\,\\lambda$.'},
{t:'eq', tex:'250.0432\\,\\lambda\\le150\\ \\Rightarrow\\ \\lambda\\le0.5999'},
{t:'ex', hd:'Example 8.5 &middot; Throughput', rows:[
 ['Given','$E_0=150$ nJ a round. The sink arcs have $B_{2,1}=B_{6,1}=B_{7,1}=1$ and $B_{3,1}=B_{4,1}=B_{5,1}=2$.'],
 ['Find','An upper bound on $\\lambda$ from both limits together.'],
 ['Method','Bound what nodes $3$, $4$, $5$ can send within the budget. Then add up what all six sink arcs deliver.'],
 ['Solution','Take a node $k$ among $3$, $4$, $5$. Every send costs at least $50$ nJ, and $\\text{in}_k=\\text{out}_k-\\lambda$ by its balance row.'
   + '$$\\begin{aligned}E_k&\\ge50\\,\\text{out}_k+50\\,\\text{in}_k\\\\&=100\\,\\text{out}_k-50\\lambda\\end{aligned}$$'
   + 'The budget $E_k\\le150$ then bounds what node $k$ sends.'
   + '$$100\\,\\text{out}_k-50\\lambda\\le150\\ \\Rightarrow\\ \\text{out}_k\\le1.5+0.5\\lambda$$'
   + 'Nodes $2$, $6$, $7$ deliver at most $1$ each. Nodes $3$, $4$, $5$ deliver at most $\\text{out}_k$ each.'
   + '$$\\begin{aligned}18\\lambda&\\le3+3\\,(1.5+0.5\\lambda)\\\\&=7.5+1.5\\lambda\\end{aligned}$$'
   + '$$16.5\\lambda\\le7.5\\ \\Rightarrow\\ \\lambda\\le5/11\\approx0.4545$$'],
 ['Check','The solver gives $\\lambda^{*}=0.4545$, a little below $5/11$ because each send also pays the amplifier. The sink then receives $18\\cdot0.4545=8.181$ packets a round. Nodes $3$, $4$, $5$ spend the full $150$ nJ.']
]},
{t:'box', kind:'err', hd:'Common error', html:'Common error: trust one limit alone. Bandwidth alone allows $\\lambda=0.5$, and the budget alone $0.5999$. Together they give $0.4545$.'},
{t:'h3', text:'Minimum hop count'},
{t:'p', text:'The number of hops in a round is $\\sum f_{ij}$. A packet that crosses $k$ arcs adds $k$ to it. The total hop count is a measure of delay.'},
{t:'eq', tex:'\\begin{aligned}\\min\\ &\\textstyle\\sum_{(i,j)\\in\\mathcal A}f_{ij}\\\\\\textstyle\\sum_j f_{ij}-\\sum_k f_{ki}&=1\\quad i\\ne s\\\\E_i&\\le E_0,\\quad f_{ij}\\le B_{ij}\\end{aligned}'},
{t:'p', text:'Without the energy rows this is a shortest-route program with every arc weight $1$. With integral supplies and integral bandwidths, its optimum is integral, as in Chapter 7.'},
{t:'ex', hd:'Example 8.6 &middot; Hop count with a budget', rows:[
 ['Given','$E_0=350$ nJ a round, and every $B_{ij}$ between $3$ and $5$.'],
 ['Find','The least hop count $H^{*}$.'],
 ['Method','Find a lower bound on the hops, then a routing that meets it and every row. A ring-$k$ packet needs at least $k$ hops.'],
 ['Solution','Six packets start on each ring.'
   + '$$H\\ge6\\cdot1+6\\cdot2+6\\cdot3=36$$'
   + 'The balanced routing uses exactly $k$ hops for each ring-$k$ packet. Its peak energy is $250.0432\\le350$, and its largest flow is $3\\le B_{ij}$. So $H^{*}=36$, an average of $36/18=2$ hops per packet.'],
 ['Check','Count the arcs of the balanced routing. The six sink arcs carry $3$ each, the twelve ring-$2$ arcs $1$ each, and the six ring-$3$ arcs $1$ each: $18+12+6=36$.']
]},
{t:'p', text:'The budget does not bind here, and it does not fix the load either. Another routing with $36$ hops puts node $6$ at the budget, $350$ nJ.'},
{t:'box', kind:'err', hd:'Common error', html:'Common error: read the load from the hop count. Two routings with $36$ hops can load node $6$ with $250.0432$ or $350$ nJ.'},
{t:'h3', text:'Side constraints'},
{t:'p', text:'A wireless model starts as a flow program and adds rows. Range decides the arcs, bandwidth bounds each flow, and energy rows bound each node.'},
{t:'p', text:'An energy row has coefficients such as $50.0144$ and $50$, so the matrix is no longer totally unimodular. Integral data then no longer guarantee integral flows.'},
{t:'p', text:'On this network the balanced routing is one hop-count optimum with whole flows. The model does not guarantee that a solver returns it.'},
{t:'p', text:'If each packet must follow one route, the flows must be whole numbers. Integer flows with continuous energies make a MIP, solved by branch and bound.'},
{t:'box', kind:'err', hd:'Common error', html:'Common error: expect an integral routing from a model with energy rows. Total unimodularity covers the balance and bandwidth rows only.'},

/* ---------------------------------------------------------------- 8.4 */
{t:'h2', num:'8.4', text:'Solvers and modelling languages in practice'},
{t:'p', text:'A <b>solver</b> is a program that solves one class of model, such as LP or MIP. For an LP it runs the simplex method or an interior-point method. For a MIP it runs branch and bound with cutting planes. HiGHS and CBC are open source. Gurobi and CPLEX are commercial.'},
{t:'p', text:'A <b>modelling language</b> lets you write a model in algebraic form and passes it to a solver. PuLP, Pyomo, JuMP and AMPL are examples. One indexed row, such as a balance row for each node, covers any network, so a new network changes the data and not the model.'},
{t:'h3', text:'Reading the answer'},
{t:'p', text:'A solver returns a status, the variable values and the objective. Read the status first: optimal, infeasible or unbounded. Under a time limit a MIP solver may stop at a feasible point that is not proved optimal.'},
{t:'p', text:'Take $E_0=100$ nJ a round. The throughput model is then optimal, because $\\lambda=0$ with no flow is always feasible. The hop-count model is infeasible, because ring $1$ cannot carry every packet.'},
{t:'eq', tex:'\\textstyle\\sum_{i=2}^{7}E_i\\ge1500.2592>6\\cdot100=600'},
{t:'box', kind:'err', hd:'Common error', html:'Common error: use the values without the status. The values of an infeasible run mean nothing.'},
{t:'h3', text:'Tolerances and units'},
{t:'p', text:'A solver works in floating point with feasibility and optimality tolerances near $10^{-7}$. A value that small is hard to tell from round-off. Substitute the values back into the rows before you use them.'},
{t:'p', text:'The tolerance also decides the units. In joules one send costs about $5\\cdot10^{-8}$ J, the same size as the tolerances. Some solvers, or a solver with its scaling turned off, then stop at a routing that is not optimal.'},
{t:'p', text:'Write energies in nJ. A send then costs about $50$, far above any tolerance, and the solver returns $E^{*}=250.0432$.'},

/* ---------------------------------------------------------------- 8.5 */
{t:'h2', num:'8.5', text:'Reproducing a paper’s model'},
{t:'p', text:'The term project takes the model of a published paper, codes it and reproduces one of its results. The work starts with a table, not with code.'},
{t:'h3', text:'The extraction table'},
{t:'p', text:'A model has five parts: sets, parameters, variables, objective and constraints. Give every symbol one row with its name, kind, meaning, unit and value. The system-model section of a paper gives the sets and parameters. The problem statement gives the rest.'},
{t:'p', text:'Table 8.3 reads the lifetime model of Section 8.3 as if it came from a paper, with the $19$-node network as its data.'},
{t:'table', cap:'The extraction table of the lifetime model on the $19$-node network.', short:'An extraction table.',
 head:['Symbol','Kind','Meaning','Unit','Value'],
 rows:[['$V,\\ \\mathcal A$','set','nodes, arcs within range','none','$19$ nodes, $60$ arcs'],
       ['$d_{ij}$','parameter','arc length','distance','$1.2$ to $1.307$'],
       ['$R_{\\max}$','parameter','range','distance','$1.5$'],
       ['$e_{\\text{el}}$','parameter','electronics energy','nJ per packet','$50$'],
       ['$\\varepsilon$','parameter','amplifier constant','nJ per distance$^{2}$','$0.01$'],
       ['$\\alpha$','parameter','path-loss exponent','none','$2$'],
       ['$E_0$','parameter','battery','nJ','$10^{6}$'],
       ['$B_{ij}$','parameter','bandwidth','packets a round','$11$ to $25$'],
       ['$f_{ij}$','variable','packets on $(i,j)$ over the lifetime','packets','solved'],
       ['$T$','variable','lifetime','rounds','solved']]},
{t:'p', text:'If the paper optimizes a symbol, it is a variable, even when the paper reports its value. If the paper uses a value without stating it, mark it as missing. Then choose a value you can defend and report it.'},
{t:'box', kind:'err', hd:'Common error', html:'Common error: write a variable as a parameter. A symbol the model optimizes is a variable.'},
{t:'h3', text:'The workflow'},
{t:'p', text:'Work in six steps. Pick a paper. Extract the table. Write the model in code. Reproduce one number of the paper. Vary one parameter, such as $E_0$ or $\\alpha$. Report the trend and say why the model gives it.'},
{t:'p', text:'Before step four, test the code on a case you can solve by hand. On this network the code must return $E^{*}=250.0432$ nJ and $T^{*}=3999.309$ rounds.'},
{t:'p', text:'Convert every value to one set of units before you run. A battery of $1$ mJ becomes $10^{6}$ nJ in code that counts energy in nJ.'},
{t:'eq', tex:'1\\ \\text{mJ}=10^{3}\\ \\mu\\text{J}=10^{6}\\ \\text{nJ}'},
{t:'p', text:'When your number differs from the paper, check units, then the data, then each row against the table.'},
{t:'h3', text:'The rubric'},
{t:'p', text:'The term project is $50\\%$ of the course grade. Table 8.4 gives its six criteria and their weights out of $100$.'},
{t:'table', cap:'The term-project rubric.', short:'The term-project rubric.',
 head:['Criterion','Weight','Full marks when'],
 rows:[['Extraction table','$15$','Every symbol has a row with its kind, meaning, unit and value. A missing value is marked, and its assumption is stated.'],
       ['Code','$20$','The PuLP model matches the table row by row. It runs as handed in.'],
       ['Reproduced result','$25$','One reported number comes back from the paper’s data. A gap is traced to a row, a value or a unit.'],
       ['Checks','$10$','A small case is solved by hand. The units are one set, and every row holds at the solution.'],
       ['Extension','$15$','One parameter is varied. The trend is shown, and the model gives its reason.'],
       ['Report and talk','$15$','The report states the model, the results and any gap. The talk fits its time.'],
       ['Total','$100$','']]},
{t:'p', text:'Each criterion gets full, half or no marks. Half marks go to work that is done but not checked.'},
{t:'box', kind:'err', hd:'Common error', html:'Common error: report a new result before the paper’s number is reproduced. The reproduced number shows that the code is the paper’s model.'}

];
})();
