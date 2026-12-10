/* Course notes — Chapter 8, Optimization in wireless networks.

   The chapter follows Module 8 in its order: the energy model, the five
   routing objectives (least total energy, min-max energy, lifetime,
   throughput, hop count), the side constraints, solvers and modelling
   languages, and how to read and reproduce a paper's model for the term
   project. Every number here is also stated on a slide and recomputed in
   verify/verify_m8.py.

   The figures are plain SVG drawn here, in the light colours of the
   optimization roles: a used arc thick in the flow colour and labelled with
   its flow, an unused arc muted and dashed. A node is a circle; an arc
   carries an arrowhead. */
(function(){

const COL = { ink:'#232B33', muted:'#616B76', flow:'#14707F' };

/* ---- a small network drawer ----------------------------------------------
   o: {W, H, nodes:{id:[x,y]}, edges:[{u, v, label, hi, dash, bend, off}],
       tags:{id:[text, dx, dy]}, aria}. Every edge is an arc. */
function gfig(o){
  const W = o.W || 640, H = o.H || 300, R = 22, f = v => v.toFixed(1);
  /* a label: a single letter is italic, anything else upright */
  const txt = (x, y, t, c, fs) => `<text x="${f(x)}" y="${f(y)}" font-size="${fs || 17}" fill="${c || COL.ink}" text-anchor="middle"`
    + ` font-family="KaTeX_Main,'Times New Roman',serif" stroke="#fff" stroke-width="4" paint-order="stroke"`
    + `${/^[A-Za-z]$/.test(t) ? ' font-style="italic"' : ''}>${t}</text>`;
  let s = '';
  (o.edges || []).forEach(e => {
    const p = o.nodes[e.u], q = o.nodes[e.v], c = e.hi ? COL.flow : e.dash ? COL.muted : COL.ink, w = e.hi ? 4.5 : 1.8;
    /* a bent arc is a quadratic curve through a control point off the chord */
    const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2 + (e.bend || 0);
    const d0 = [mx - p[0], my - p[1]], n0 = Math.hypot(...d0), d1 = [q[0] - mx, q[1] - my], n1 = Math.hypot(...d1);
    const a = [p[0] + d0[0] / n0 * R, p[1] + d0[1] / n0 * R], ux = d1[0] / n1, uy = d1[1] / n1;
    const t = [q[0] - ux * R, q[1] - uy * R], b = [t[0] - ux * 11, t[1] - uy * 11];
    s += `<path d="M${f(a[0])},${f(a[1])}Q${f(mx)},${f(my)} ${f(b[0])},${f(b[1])}" fill="none" stroke="${c}" stroke-width="${w}"${e.dash ? ' stroke-dasharray="7 6"' : ''}/>`;
    s += `<path d="M${f(t[0])},${f(t[1])}L${f(t[0] - ux*13 - uy*6)},${f(t[1] - uy*13 + ux*6)}L${f(t[0] - ux*13 + uy*6)},${f(t[1] - uy*13 - ux*6)}Z" fill="${c}"/>`;
    /* the label sits at the middle of the drawn arc */
    if(e.label != null){ const lx = (p[0] + 2 * mx + q[0]) / 4, ly = (p[1] + 2 * my + q[1]) / 4 + (e.off || -14);
      s += txt(lx, ly, e.label, e.hi ? COL.flow : COL.ink, 16); }
  });
  Object.entries(o.nodes).forEach(([id, p]) => {
    s += `<circle cx="${p[0]}" cy="${p[1]}" r="${R}" fill="#fff" stroke="${COL.ink}" stroke-width="1.8"/>` + txt(p[0], p[1] + 6, id, COL.ink, 19); });
  Object.entries(o.tags || {}).forEach(([id, t]) => { const p = o.nodes[id];
    s += txt(p[0] + (t[1] || 0), p[1] + (t[2] || 48), t[0], COL.ink, 15); });
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${o.aria}">${s}</svg>`;
}
const narrow = (s, pct) => `<div style="max-width:${pct}%;margin:0 auto">${s}</div>`;

/* ---- the spoke: S, relay A at distance 1, node D at 1 from A and 2 from S -- */
const SN = {D:[90,190], A:[320,190], S:[550,190]};
const spoke = (fl, tags, aria) => gfig({nodes:SN, aria, tags,
  edges:[['D','A'], ['A','S'], ['D','S']].map(([u, v]) => { const x = fl[u + v];
    return {u, v, bend:u + v === 'DS' ? -150 : 0, hi:x > 0, dash:!(x > 0), label:x > 0 ? String(x) : '0'}; })});

window.C8 = [

{t:'h1', num:'CHAPTER 8', text:'Optimization in wireless networks'},
{t:'p', lead:true, text:'A wireless sensor network sends data from many battery-powered nodes to one sink. This chapter writes its routing as a network flow program with energy rows.'},
{t:'p', text:'The flow program of Chapter 7 stays the core. Each objective of this chapter adds rows or a variable to it, and each one answers a different question about the same network.'},

/* ---------------------------------------------------------------- 8.1 */
{t:'h2', num:'8.1', text:'The energy model'},
{t:'p', text:'Each node makes one packet a round and must deliver it to the sink $s$. A node can send directly, or pass the packet to a neighbour that forwards it. A node that forwards packets is a <b>relay</b>.'},
{t:'p', text:'A node can reach another node only within its radio range $R$. The arcs of the network are the pairs within range.'},
{t:'p', text:'The model also keeps only the arcs that end nearer the sink than they start. This is a routing assumption, not a property of radios. It shrinks the model, but it can cut off a feasible route or a cheaper one.'},
{t:'h3', text:'Transmit and receive energy'},
{t:'p', text:'Sending one packet over distance $d$ costs the electronics energy $e_{\\text{el}}$ plus an amplifier energy that grows with $d^{\\alpha}$. The exponent $\\alpha$ is the <b>path-loss exponent</b>, between $2$ and $4$.'},
{t:'eq', tex:'e^{\\text{tx}}(d)=e_{\\text{el}}+\\varepsilon d^{\\alpha},\\qquad e^{\\text{rx}}=e_{\\text{el}}'},
{t:'p', text:'This course uses $e_{\\text{el}}=5$ $\\mu$J per packet and $\\varepsilon=10$ $\\mu$J per packet per unit distance$^{\\alpha}$. The exponent $\\alpha=2$ has no unit. The sink is mains-powered and spends nothing.'},
{t:'eq', tex:'\\begin{aligned}e^{\\text{tx}}(1)&=5+10\\cdot1=15\\\\e^{\\text{tx}}(2)&=5+10\\cdot4=45\\\\e^{\\text{rx}}&=5\\end{aligned}'},
{t:'h3', text:'The energy of a node'},
{t:'p', text:'Let $f_{ij}\\ge0$ be the packets a round on arc $(i,j)$. A node pays to send on every arc out and to receive on every arc in.'},
{t:'eq', tex:'E_i=\\sum_{j}e^{\\text{tx}}_{ij}f_{ij}+e^{\\text{rx}}\\sum_{k}f_{ki}'},
{t:'p', text:'$E_i$ is the energy node $i$ uses in a round. It is linear in the flows, so any objective built from it keeps the model linear.'},
{t:'h3', text:'Flow balance'},
{t:'p', text:'Each node sends out one packet more than it receives. The sink takes in all $|V|-1$ packets.'},
{t:'eq', tex:'\\sum_{j}f_{ij}-\\sum_{k}f_{ki}=\\begin{cases}1&i\\ne s\\\\-(|V|-1)&i=s\\end{cases}'},
{t:'p', text:'The running example is the <b>spoke</b>. The relay $A$ lies at distance $1$ from $S$. Node $D$ lies at distance $1$ from $A$ and $2$ from $S$, on the same line. Its arcs are $(D,A)$, $(A,S)$ and $(D,S)$.'},
{t:'ex', hd:'Example 8.1 &middot; Direct or relay', rows:[
 ['Given','The spoke, $e^{\\text{tx}}(1)=15$, $e^{\\text{tx}}(2)=45$, $e^{\\text{rx}}=5$.'],
 ['Find','The energy of one packet of $D$ sent direct and sent through $A$.'],
 ['Method','Add the send and receive energies along each route. The method fits because energy adds along a route.'],
 ['Solution','Direct: $e^{\\text{tx}}(2)=5+10\\cdot4=45$. Through $A$: $15+5+15=35$. The relay route saves $45-35=10$.'],
 ['Check','The relay route moves energy from $D$ to $A$: $D$ saves $45-15=30$, and $A$ spends $5+15=20$ more. The net saving is $30-20=10$.']
]},
{t:'box', kind:'err', hd:'Common error', html:'Common error: leave out the receive energy. The relay route then looks like $30$, not $35$.'},

/* ---------------------------------------------------------------- 8.2 */
{t:'h2', num:'8.2', text:'Total energy and min-max energy'},
{t:'p', text:'The first objective is the energy of the whole network in a round.'},
{t:'eq', tex:'\\min\\ \\sum_{i\\ne s}E_i\\quad\\text{s.t. balance},\\ f\\ge0'},
{t:'p', text:'On the spoke, let $x=f_{DA}$ be the part of the packet of $D$ that goes through $A$. Then $f_{DS}=1-x$ and $f_{AS}=1+x$.'},
{t:'eq', tex:'\\begin{aligned}E_D&=45(1-x)+15x=45-30x\\\\E_A&=15(1+x)+5x=15+20x\\end{aligned}'},
{t:'p', text:'The total $60-10x$ falls as $x$ grows, so $x=1$: $D$ sends through $A$. Then $E_A=35$, $E_D=15$ and $z^{*}=50$.'},
{t:'fig', svg:()=>narrow(spoke({DA:1, AS:2, DS:0}, {D:['E = 15'], A:['E = 35']}, 'Least total energy on the spoke: D relays through A, which spends 35 against 15 for D'), 70),
 cap:'The least-total routing of the spoke. The relay $A$ spends $35$, more than twice the $15$ of $D$.', short:'Least total energy on the spoke.'},
{t:'p', text:'The relay pays for its own packet and for every packet it forwards. Nodes near the sink become <b>hotspots</b>: they use more energy and drain their batteries first.'},
{t:'h3', text:'Min-max energy'},
{t:'p', text:'To spread the load, minimize the largest node energy. A maximum is not linear, so add a variable $E$ that bounds every $E_i$ and minimize it. This is the <b>epigraph form</b>.'},
{t:'eq', tex:'\\begin{aligned}\\min\\ &E\\\\E_i&\\le E\\quad\\text{for every }i\\ne s\\\\\\text{balance},&\\ f\\ge0\\end{aligned}'},
{t:'ex', hd:'Example 8.2 &middot; Min-max energy on the spoke', rows:[
 ['Given','$E_D=45-30x$ and $E_A=15+20x$ with $0\\le x\\le1$.'],
 ['Find','The split $x$ that minimizes $\\max(E_A,E_D)$, and $E^{*}$.'],
 ['Method','$E_D$ falls and $E_A$ rises with $x$. The larger of the two is least where they are equal.'],
 ['Solution','$45-30x=15+20x$ gives $30=50x$, so $x=0.6$. Then $E^{*}=15+20\\cdot0.6=27$, with $f_{DA}=0.6$, $f_{DS}=0.4$, $f_{AS}=1.6$.'],
 ['Check','$E_D=45-30\\cdot0.6=27$. At $x=0$ the peak is $45$ and at $x=1$ it is $35$, both above $27$. The total is $54$, up from $50$.']
]},
{t:'box', kind:'err', hd:'Common error', html:'Common error: minimize $\\max_i E_i$ directly. The maximum is not linear. Write it with the variable $E$ and the rows $E_i\\le E$.'},

/* ---------------------------------------------------------------- 8.3 */
{t:'h2', num:'8.3', text:'Lifetime, throughput and hop count'},
{t:'h3', text:'Maximum lifetime'},
{t:'p', text:'Each node starts with a battery $E_0$. The <b>lifetime</b> $T$ is the number of rounds until the first battery is empty. Let $f_{ij}$ now count the packets on an arc over the whole lifetime.'},
{t:'eq', tex:'\\begin{aligned}\\max\\ &T\\\\\\textstyle\\sum_j f_{ij}-\\sum_k f_{ki}&=T\\quad i\\ne s\\\\E_i&\\le E_0\\quad i\\ne s\\end{aligned}'},
{t:'p', text:'Divide every flow by $T$: $g=f/T$ is a routing of one round. With $\\tau=1/T$ the battery rows read $E_i(g)\\le E_0\\tau$, and maximizing $T$ is minimizing $\\tau$. That is the min-max model, so'},
{t:'eqbox', cap:'Lifetime', tex:'T^{*}=E_0/E^{*}', after:'This holds for equal batteries and no bandwidth limit.'},
{t:'p', text:'On the spoke with $E_0=270$, $T^{*}=270/27=10$. The lifetime flows are $10$ times the min-max flows: $f_{DA}=6$, $f_{DS}=4$, $f_{AS}=16$.'},
{t:'eq', tex:'\\begin{aligned}E_A&=15\\cdot16+5\\cdot6=240+30=270\\\\E_D&=15\\cdot6+45\\cdot4=90+180=270\\end{aligned}'},
{t:'h3', text:'Maximum throughput'},
{t:'p', text:'Now the budget $E_0$ holds for each round, and every node sends at a common rate $\\lambda\\le1$. The balance rows equal $\\lambda$, and the model maximizes $\\lambda$.'},
{t:'p', text:'A routing at rate $\\lambda$ uses $\\lambda$ times the energy of a routing at rate $1$. So the least peak at rate $\\lambda$ is $27\\lambda$, and the budget holds when $27\\lambda\\le E_0$.'},
{t:'eq', tex:'\\lambda^{*}=\\min(1,\\ E_0/E^{*})'},
{t:'p', text:'With $E_0=13.5$, $\\lambda^{*}=0.5$, and the flows are $f_{DA}=0.3$, $f_{DS}=0.2$, $f_{AS}=0.8$. A bandwidth row $f_{ij}\\le B_{ij}$ can bind first and lower $\\lambda^{*}$ further.'},
{t:'h3', text:'Minimum hop count'},
{t:'p', text:'The number of hops in a round is $\\sum f_{ij}$. Without energy rows the model is a shortest route with unit weights. With integral supplies and integral bandwidths, its optimum is integral. On the spoke both nodes send direct, and $H^{*}=2$.'},
{t:'p', text:'Direct sending costs $D$ energy $45$. A budget $E_0=30$ is a side constraint. In the split $x$ the hop count is $2+x$, and the budget rows give an interval for $x$.'},
{t:'eq', tex:'\\begin{aligned}45-30x\\le30&\\ \\Rightarrow\\ x\\ge0.5\\\\15+20x\\le30&\\ \\Rightarrow\\ x\\le0.75\\end{aligned}'},
{t:'p', text:'The fewest hops are at $x=0.5$: $H^{*}=2.5$, with $E_D=30$ and $E_A=25$. The optimum is fractional, because the energy rows are not part of an incidence matrix.'},
{t:'h3', text:'Side constraints'},
{t:'p', text:'A wireless model starts as a flow program and adds rows. Range decides the arcs, bandwidth bounds each flow, and energy rows bound each node. An energy row has coefficients such as $15$ and $45$, so the matrix is no longer totally unimodular.'},
{t:'p', text:'If each packet must follow one route, the flows must be whole numbers. Integer flows with continuous energies make a MIP, solved by branch and bound.'},
{t:'box', kind:'err', hd:'Common error', html:'Common error: expect an integral routing from a model with energy rows. Total unimodularity covers only the balance rows.'},

/* ---------------------------------------------------------------- 8.4 */
{t:'h2', num:'8.4', text:'Solvers and modelling languages'},
{t:'p', text:'A <b>solver</b> is a program that solves one class of model, such as LP or MIP. For an LP it runs the simplex method or an interior-point method. For a MIP it runs branch and bound with cutting planes. HiGHS and CBC are open source. Gurobi and CPLEX are commercial.'},
{t:'p', text:'A <b>modelling language</b> lets you write a model in algebraic form and passes it to a solver. PuLP, Pyomo, JuMP and AMPL are examples. One indexed row, such as a balance row for each node, covers any network, so a new network changes the data and not the model.'},
{t:'h3', text:'Reading the answer'},
{t:'p', text:'A solver returns a status, the variable values and the objective. Read the status first: optimal, infeasible or unbounded. Under a time limit a MIP solver may stop at a feasible point that is not proved optimal.'},
{t:'p', text:'A solver works in floating point with tolerances near $10^{-9}$. It may print $0.6000000001$ for $0.6$. Substitute the values back into the rows before you use them.'},
{t:'p', text:'For example, the throughput model on the spoke with $E_0=20$ is optimal with $\\lambda^{*}=20/27$. The hop-count model with the same budget is infeasible, since $20$ is below the min-max energy $27$.'},
{t:'box', kind:'err', hd:'Common error', html:'Common error: use the values without the status. The values of an infeasible run mean nothing.'},

/* ---------------------------------------------------------------- 8.5 */
{t:'h2', num:'8.5', text:'Reproducing a paper’s model'},
{t:'p', text:'The term project takes the model of a published paper, codes it and reproduces one of its results. The work starts with a table, not with code.'},
{t:'h3', text:'The extraction table'},
{t:'p', text:'A model has five parts: sets, parameters, variables, objective and constraints. Give every symbol one row with its name, kind, meaning, unit and value. The system-model section of a paper gives the sets and parameters. The problem statement gives the rest.'},
{t:'table', cap:'The extraction table of the lifetime model of Section 8.3, read as if it came from a paper.', short:'An extraction table.',
 head:['Symbol','Kind','Meaning','Value'],
 rows:[['$V,\\ A$','set','nodes and arcs within range','the spoke'],
       ['$e_{\\text{el}},\\ \\varepsilon,\\ \\alpha$','parameter','energy model','$5$, $10$, $2$'],
       ['$E_0$','parameter','battery, $\\mu$J','$270$'],
       ['$f_{ij}$','variable','packets on $(i,j)$ over the lifetime','solved'],
       ['$T$','variable','lifetime in rounds','solved']]},
{t:'p', text:'If the paper optimizes a symbol, it is a variable, even when the paper reports its value. If the paper uses a value without stating it, write that in the table and choose a value you can defend.'},
{t:'h3', text:'The workflow'},
{t:'p', text:'Work in six steps. Extract the table. Write the model in code. Test it on a small case you can solve by hand, such as the spoke, where the code must return $T^{*}=10$. Reproduce one number of the paper. Vary one parameter, such as $E_0$ or $\\alpha$. Report the trend and say why the model gives it.'},
{t:'p', text:'Convert every value to one set of units before you run. A battery of $0.27$ mJ is $270$ $\\mu$J. When your number differs from the paper, check units, then the data, then each row against the table.'},
{t:'box', kind:'err', hd:'Common error', html:'Common error: write a variable as a parameter. A symbol the model optimizes is a variable.'}

];
})();
