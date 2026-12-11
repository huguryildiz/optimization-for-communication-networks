/* ==========================================================================
   Module 7 laboratory, and the network data and drawings the module shares.

   NET7 holds the data of the module and pure helpers: the node–arc
   incidence matrix, the transportation constraint matrix, HTML tables of
   both, and the figures drawn with PLOT.graph. The scenes, the practice
   questions and the laboratory all read it, so a number lives in one place.
   No answer is computed here at load time: every optimum the pages state is
   a literal in the data, and verify/verify_m7.py re-solves each one with
   SciPy (HiGHS), NetworkX and full enumeration. The JavaScript is never
   ported into the checks.

   The data of the teaching slides:
     F4   a flow network of four nodes A, B, C, D and five arcs, each with
          [lower bound, capacity, unit cost]. Three more arcs have one end
          outside the network: traffic enters at A and leaves at C and D.
          Sections 7.1 and 7.2. Unique optimum z* = 54.8.
     TP3  a transportation problem: gateways A, B, C hold 5, 3, 3 units,
          cells D, E, F need 3 each, seven links. Optimum z* = 22, reached
          by two plans.
     A44  an assignment of four transmitters A..D to four channels 1..4,
          four pairs not allowed. Optimum z* = 43, reached by two assignments.
     TS8  a transshipment network of eight nodes, each arc with a capacity
          and a unit cost. Optimum z* = 325.
     GRID a 5 by 5 grid of nodes 1..25 with two weight sets: W1 for the
          shortest route (1 to 25: 31), W2 for the spanning tree (63) and,
          read as capacities, the maximum flow and the minimum cut (9).
     SIDE two parallel links with a delay budget: the side row that makes
          the optimum fractional, (1/3, 2/3), z* = 7/3.

   T7 · Transportation builder. Three sources and three sinks. The reader
   edits every supply, demand and unit cost in number fields (keyboard
   only, no drag). The constraint matrix is shown as a table, the model is
   solved live with LP.solve (build/src/41_lp.js, scale:false), and the
   optimal plan is drawn on the network and given as a table. A verdict
   card says whether every x is an integer and why. Size: 9 variables and
   6 rows, inside the solver's limits (30 variables, 30 rows).
   Accessibility: every control is a number field or a button; the figure
   has a table twin; a used arc is thick and labelled with its amount, so
   state is never colour alone; nothing animates.
   ========================================================================== */
window.NET7 = (function(){
  const INF = null;                      /* an upper bound of infinity */

  /* ---- the grid: node k sits in row floor((k-1)/5), column (k-1) % 5 ----- */
  const gx = c => 70 + 150*c, gy = r => 56 + 90*r;
  const GN = {};
  for(let k = 1; k <= 25; k++) GN[String(k)] = [gx((k - 1) % 5), gy(Math.floor((k - 1)/5))];
  /* the 40 links of the grid from a row table H (H[r][c]: k to k+1) and a
     column table V (V[c][r]: k to k+5); each link is [u, v, weight] */
  const gridEdges = (H, V) => {
    const E = [];
    for(let r = 0; r < 5; r++) for(let c = 0; c < 4; c++) E.push([String(5*r + c + 1), String(5*r + c + 2), H[r][c]]);
    for(let c = 0; c < 5; c++) for(let r = 0; r < 4; r++) E.push([String(5*r + c + 1), String(5*r + c + 6), V[c][r]]);
    return E;
  };

  /* ---- the data -------------------------------------------------------- */
  const DATA = {
    /* the flow network of 7.1. arcs: [tail, head, lower, upper (null = inf), cost];
       ext: an arc with one end outside the network, [node, 'in' | 'out',
       lower, upper, cost, far end of the drawn stub] */
    F4: { w:640, h:460,
      nodes:{A:[150,135], B:[150,370], C:[470,135], D:[470,370]},
      arcs:[['A','B',0,INF,0],['A','C',0,6,0],['A','D',0,3,2.5],['B','D',4,INF,3.7],['C','D',0,INF,0.5]],
      ext:[['A','in',0,12,5,[150,26]], ['C','out',0,4,-6,[606,58]], ['D','out',8,8,0,[610,440]]],
      /* the unique optimum: inner arcs, then the outside arcs by node */
      opt:{AB:4, AC:6, AD:0, BD:4, CD:4}, xopt:{A:10, C:2, D:8}, z:'54.8',
      /* the same network with the lower bound of (B,D) raised to 4.5 */
      half:{opt:{AB:4.5, AC:6, AD:0, BD:4.5, CD:3.5}, xopt:{A:10.5, C:2.5, D:8}, z:'55.9'},
      /* label placement of each arc: fraction along it, signed offset */
      lab:{AB:[0.5,16], AC:[0.5,-18], AD:[0.55,-20], BD:[0.5,18], CD:[0.5,-16]},
      /* where the label of each outside arc sits, from its node */
      xlab:{A:[66,-70], C:[50,-100], D:[112,2]} },
    /* a transportation problem: 3 gateways, 3 cells, null = no link */
    TP3: { src:['A','B','C'], dst:['D','E','F'], s:[5,3,3], d:[3,3,3], c:[[3,1,INF],[4,2,4],[INF,3,3]],
      /* the two optimal plans */
      x:[[2,3,0],[1,0,0],[0,0,3]], x2:[[3,2,0],[0,1,0],[0,0,3]], z:22 },
    /* an assignment: 4 transmitters to 4 channels, null = not allowed;
       two optimal assignments, as the channel index of each transmitter */
    A44: { src:['A','B','C','D'], dst:['1','2','3','4'], c:[[INF,9,7,13],[16,13,8,INF],[10,INF,6,15],[11,INF,13,17]],
      perm:[3,1,2,0], perm2:[1,2,3,0], z:43 },
    /* a transshipment network: arcs [tail, head, lower, capacity, cost] */
    TS8: { w:720, h:450,
      nodes:{A:[110,80], B:[110,235], C:[110,390], D:[350,158], E:[350,312], F:[590,80], G:[590,235], H:[590,390]},
      arcs:[['A','B',0,5,1],['A','D',0,20,3],['A','F',0,25,6],['B','D',0,10,2],['B','E',0,15,3],['C','E',0,10,2],
            ['C','H',0,25,5],['D','F',0,15,2],['D','G',0,20,3],['E','G',0,15,2],['E','H',0,20,3],['G','F',0,20,1]],
      b:{A:20, B:25, C:15, D:0, E:0, F:-10, G:-20, H:-30},
      /* an optimal flow; C may also send up to 5 units along C, E, H at the same cost */
      opt:{AB:0, AD:20, AF:0, BD:10, BE:15, CE:0, CH:15, DF:10, DG:20, EG:0, EH:15, GF:0}, z:325,
      lab:{AB:[0.5,16], AD:[0.5,-16], AF:[0.5,-16], BD:[0.5,-16], BE:[0.5,-16], CE:[0.5,16], CH:[0.5,16],
           DF:[0.5,-16], DG:[0.5,-16], EG:[0.5,16], EH:[0.5,16], GF:[0.5,16]},
      tag:{A:[-70,6], B:[-70,6], C:[-70,6], D:[0,-40], E:[0,58], F:[72,6], G:[72,6], H:[72,6]} },
    /* the grid of section 7.4: two weight sets on the same 40 links */
    GRID: { w:740, h:480, nodes:GN,
      W1:gridEdges([[2,5,3,6],[1,7,9,1],[9,3,6,3],[5,6,9,6],[9,9,7,4]], [[6,8,9,9],[4,9,7,8],[7,4,6,8],[8,6,8,5],[5,3,4,5]]),
      W2:gridEdges([[6,7,2,2],[9,1,7,2],[9,1,4,7],[1,3,7,9],[9,3,2,4]], [[3,4,7,9],[1,2,2,5],[9,7,1,3],[6,4,1,2],[1,2,4,5]]),
      /* the unique shortest route from 1 to 25 on W1, length 31 */
      route:['1','2','3','4','9','10','15','20','25'], len:31,
      /* its Dijkstra labels, node 1 to 25 */
      dist:[0,2,7,10,16,6,6,13,18,19,14,15,17,23,22,23,22,23,31,26,32,30,31,35,31],
      /* a minimum spanning tree on W2, weight 63; link 16-21 may be swapped for 21-22 */
      tree:['1-2','1-6','2-7','3-4','4-5','5-10','6-11','7-8','7-12','9-10','9-14','10-15','12-13','12-17',
            '13-18','14-19','15-20','16-17','16-21','18-23','19-24','22-23','23-24','24-25'], weight:63,
      /* a maximum flow from 1 to 25 on W2 read as capacities, value 9;
         every flow runs from the lower node number to the higher */
      flow:{'1-2':6,'2-3':5,'3-4':1,'4-5':1,'1-6':3,'2-7':1,'3-8':4,'5-10':1,'7-8':1,'6-11':3,'8-13':5,'10-15':1,
            '11-12':2,'13-14':4,'14-15':3,'11-16':1,'12-17':2,'13-18':1,'14-19':1,'15-20':4,'16-17':1,'17-18':1,
            '18-19':2,'19-20':1,'17-22':2,'19-24':2,'20-25':5,'22-23':2,'23-24':2,'24-25':4}, value:9 },
    /* two parallel links from s to t, one unit to send, a delay budget of 2 */
    SIDE: { w:640, h:330, nodes:{s:[90,165], t:[550,165]}, cost:[1,3], delay:[4,1], budget:2,
      x:['1/3','2/3'], z:'7/3', zint:3 }
  };

  /* ---- matrices -------------------------------------------------------- */
  /* node–arc incidence: +1 where the arc leaves the node, -1 where it enters */
  function incidence(nodes, arcs){
    return nodes.map(v => arcs.map(a => (a[0] === v ? 1 : 0) - (a[1] === v ? 1 : 0)));
  }
  /* the transportation matrix: m supply rows then n demand rows over x_ij */
  function tpMatrix(m, n){
    const rows = [];
    for(let i = 0; i < m; i++) rows.push(Array.from({length:m*n}, (_, k) => +(Math.floor(k/n) === i)));
    for(let j = 0; j < n; j++) rows.push(Array.from({length:m*n}, (_, k) => +(k % n === j)));
    return rows;
  }
  /* a matrix as an HTML table: row heads, column heads (TeX), entries, and
     optional relation and right-hand side columns. Zero entries are blank. */
  function matTable(rh, ch, M, o = {}){
    const cell = v => v === 0 ? (o.zeros ? '$0$' : '') : `$${v}$`;
    const hasR = !!o.rel;
    return `<div class="tab-scroll"><table class="tableau sm${o.cls ? ' ' + o.cls : ''}"><thead><tr><th>${o.corner || ''}</th>${
      ch.map(h => `<th>$${h}$</th>`).join('')}${hasR ? `<th></th><th>${o.bhead || '$b$'}</th>` : ''}</tr></thead><tbody>${
      M.map((r, i) => `<tr><th>$${rh[i]}$</th>${r.map(v => `<td>${cell(v)}</td>`).join('')}${
        hasR ? `<td class="tab-rhs">$${o.rel[i]}$</td><td>$${o.b[i]}$</td>` : ''}</tr>`).join('')
    }</tbody></table></div>`;
  }
  const arcName = a => `(${a[0]},${a[1]})`;
  /* the incidence matrix of a network with its right-hand side b */
  function incTable(G, o = {}){
    const nodes = Object.keys(G.nodes);
    return matTable(nodes, G.arcs.map(arcName), incidence(nodes, G.arcs),
      Object.assign({corner:'Node', rel:nodes.map(() => '='), b:nodes.map(v => G.b[v])}, o));
  }

  /* ---- labels ----------------------------------------------------------- */
  const inf = u => u == null ? '\\infty' : String(u);
  const luc = a => `[${a[2]},${inf(a[3])},${a[4]}]`;
  const neg = v => v < 0 ? `{-${-v}}` : String(v);

  /* ---- drawings ----------------------------------------------------------
     A network of the module on PLOT.graph. G: {w, h, nodes, arcs | edges,
     lab}. o: {dir, lab(a, i) label text, st(a, i) style, tags, ring, dim, cut,
     more (extra edges), names, nodes, h, r (node radius), extra (svg drawn
     under the labels), aria}. An arc has an arrowhead, an edge has none. */
  function fig(G, o = {}){
    const C = PLOT.COL, E = G.arcs || G.edges, dir = o.dir != null ? o.dir : !!G.arcs;
    const edges = E.map((a, i) => { const L = (G.lab || {})[a[0] + a[1]] || [0.5, 16];
      return Object.assign({u:a[0], v:a[1], dir, label:o.lab ? o.lab(a, i) : null, at:L[0], off:L[1], lcolor:C.ink},
        o.st ? o.st(a, i) || {} : {}); });
    return PLOT.graph({w:o.w || G.w, h:o.h || G.h, r:o.r, nodes:o.nodes || G.nodes, names:o.names, edges:edges.concat(o.more || []),
      tags:o.tags, ring:o.ring, dim:o.dim, cut:o.cut, extra:o.extra, aria:o.aria || 'A network'});
  }

  /* a dashed stub from p to q with an arrowhead at q: an arc with one end
     outside the network. The end on a node stops at its circle. */
  function stub(p, q, atNode, col, width){
    const R = 25, dx = q[0] - p[0], dy = q[1] - p[1], n = Math.hypot(dx, dy), ux = dx/n, uy = dy/n;
    const a = atNode === 'p' ? [p[0] + ux*R, p[1] + uy*R] : p, t = atNode === 'q' ? [q[0] - ux*R, q[1] - uy*R] : q;
    const hl = 14, hw = 6.5, e = [t[0] - ux*hl*0.8, t[1] - uy*hl*0.8], f = v => v.toFixed(1);
    return `<path d="M${f(a[0])},${f(a[1])}L${f(e[0])},${f(e[1])}" fill="none" stroke="${col}" stroke-width="${width}" stroke-dasharray="7 5"/>`
      + `<path d="M${f(t[0])},${f(t[1])}L${f(t[0]-ux*hl-uy*hw)},${f(t[1]-uy*hl+ux*hw)}L${f(t[0]-ux*hl+uy*hw)},${f(t[1]-uy*hl-ux*hw)}Z" fill="${col}"/>`;
  }
  /* the flow network F4. mode: 'luc' arc labels, 'c' costs, 'f' a flow
     (o.f inner arcs, o.x outside arcs; the optimum by default), 'plain' no
     labels. o.hi: inner arcs in the iterate role; o.ring: ringed nodes;
     o.xhi: outside arcs (by node) in the iterate role. */
  function figF4(mode, o = {}){
    const G = DATA.F4, C = PLOT.COL, f = o.f || G.opt, xf = o.x || G.xopt;
    const lab = mode === 'c' ? a => String(a[4]) : mode === 'luc' ? luc : mode === 'f' ? a => String(f[a[0] + a[1]]) : null;
    const st = a => { const k = a[0] + a[1], h = (o.hi || []).includes(k), on = mode === 'f' && f[k] > 0;
      return {color:h ? C.iterate : on ? C.flow : mode === 'f' ? C.muted : C.ink,
        lcolor:h ? C.iterate : on ? C.flow : C.ink, width:h ? 3.6 : on ? 3.4 : 1.8, dash:mode === 'f' && !on ? '7 6' : null}; };
    /* the three outside arcs: a dashed stub each, labelled by a tag at its node */
    const xl = e => mode === 'f' ? `${e[1] === 'in' ? `f_{\\to ${e[0]}}` : `f_{${e[0]}\\to}`}=${xf[e[0]]}`
      : mode === 'c' ? String(e[4]) : mode === 'luc' ? `[${e[2]},${e[3]},${e[4]}]` : null;
    let extra = '';
    const tags = [];
    G.ext.forEach(e => { const p = G.nodes[e[0]], h = (o.xhi || []).includes(e[0]);
      const col = h ? C.iterate : mode === 'f' ? C.flow : C.ink, w = h ? 3.2 : mode === 'f' ? 3 : 1.8;
      extra += e[1] === 'in' ? stub(e[5], p, 'q', col, w) : stub(p, e[5], 'p', col, w);
      const t = xl(e), L = G.xlab[e[0]];
      if(t) tags.push({node:e[0], label:t, dx:L[0], dy:L[1], color:h ? C.iterate : mode === 'f' ? C.flow : C.ink}); });
    return fig(G, {lab, st, extra, tags, ring:o.ring, aria:o.aria || 'A flow network of four nodes'});
  }

  /* the transshipment network TS8. mode: 'uc' capacity and cost on each arc,
     'f' the optimal flow (o.f), 'plain' no labels */
  function figTS8(mode, o = {}){
    const G = DATA.TS8, C = PLOT.COL, f = o.f || G.opt;
    const lab = mode === 'uc' ? a => `${a[3]},\\,${a[4]}` : mode === 'f' ? a => f[a[0] + a[1]] ? String(f[a[0] + a[1]]) : null : null;
    const st = a => { const k = a[0] + a[1], on = mode === 'f' && f[k] > 0, h = (o.hi || []).includes(k);
      return {color:h ? C.iterate : on ? C.flow : mode === 'f' ? C.muted : C.ink, lcolor:h ? C.iterate : on ? C.flow : C.ink,
        width:h ? 3.6 : on ? 3.4 : 1.8, dash:mode === 'f' && !on ? '7 6' : null}; };
    const tags = Object.keys(G.nodes).map(x => ({node:x, label:`b_${x}=${neg(G.b[x])}`, dx:G.tag[x][0], dy:G.tag[x][1],
      color:(o.ring || []).includes(x) ? C.iterate : C.ink}));
    return fig(G, {lab, st, tags, ring:o.ring, aria:o.aria || 'A transshipment network of eight nodes'});
  }

  /* the 5 by 5 grid. o: {set:'W1' | 'W2', route (node list, drawn as arcs),
     tree (link names 'u-v'), flow ({'u-v': f}, capacities read from the
     set), cut, tags, lab ({'u-v': {at, off}} moves one label), aria}. A link with no role is an edge: each link stands
     for two opposite arcs of the same weight. */
  function figGrid(o = {}){
    const G = DATA.GRID, C = PLOT.COL, E = G[o.set || 'W1'];
    const onRoute = (u, v) => o.route ? o.route.findIndex((x, i) => i && ((o.route[i-1] === u && x === v) || (o.route[i-1] === v && x === u))) : -1;
    const edges = E.map(([u, v, w]) => {
      const key = `${u}-${v}`, horiz = G.nodes[u][1] === G.nodes[v][1];
      const base = {u, v, at:0.5, off:horiz ? -13 : 13, size:16};
      const ri = onRoute(u, v);
      if(ri > 0){ const a = o.route[ri-1], b = o.route[ri];
        return Object.assign(base, {u:a, v:b, dir:true, label:String(w), color:C.flow, lcolor:C.flow, width:4.2,
          off:horiz ? (a === u ? -13 : 13) : (a === u ? 13 : -13)}); }
      if(o.tree) return Object.assign(base, o.tree.includes(key)
        ? {label:String(w), color:C.flow, lcolor:C.flow, width:4.4} : {label:String(w), color:C.muted, dash:'6 5'});
      if(o.flow){ const fv = o.flow[key] || 0;
        return Object.assign(base, fv ? {dir:true, label:`${fv}/${w}`, color:C.flow, lcolor:C.flow, width:fv === w ? 4.4 : 2.8}
          : {label:String(w), color:C.muted, dash:'6 5'}); }
      return Object.assign(base, {label:String(w), color:o.route ? C.muted : C.ink, dash:o.route ? '6 5' : null});
    });
    /* a label moved off the path of a cut curve */
    edges.forEach((e, k) => Object.assign(e, (o.lab || {})[`${E[k][0]}-${E[k][1]}`] || {}));
    return PLOT.graph({w:G.w, h:G.h, r:20, nodes:G.nodes, edges, tags:o.tags, cut:o.cut, ring:o.ring,
      aria:o.aria || 'A grid of 25 nodes'});
  }

  /* a bipartite network: sources on the left, sinks on the right.
     T: {src, dst, s?, d?, c}. o: {x (plan, labels the used arcs), cost (label
     every arc with its cost), hi:[[i,j]], aria, h} */
  function bip(T, o = {}){
    const C = PLOT.COL, m = T.src.length, n = T.dst.length, w = 640, h = o.h || 440;
    const ys = k => (K => K === 1 ? [h/2] : Array.from({length:K}, (_, i) => 80 + i*(h - 160)/(K - 1)));
    const nodes = {}, names = {};
    ys()(m).forEach((y, i) => { nodes['s' + i] = [120, Math.round(y)]; names['s' + i] = T.src[i]; });
    ys()(n).forEach((y, j) => { nodes['d' + j] = [520, Math.round(y)]; names['d' + j] = T.dst[j]; });
    const edges = [];
    T.c.forEach((row, i) => row.forEach((c, j) => {
      if(c == null) return;                                    /* a pair that is not allowed has no arc */
      const x = o.x ? o.x[i][j] : null, used = x != null && x > 1e-9, hi = (o.hi || []).some(p => p[0] === i && p[1] === j);
      const lab = o.cost ? String(c) : used ? (o.xfmt ? o.xfmt(x) : String(x)) : null;
      /* A label sits a fixed distance from its source, a little over half
         the gap between two sources: the arcs of one source fan out there
         and no other source's arc passes. It goes above its
         arc, except on the lowest arc of the fan, where it goes below. */
      const p = nodes['s' + i], q = nodes['d' + j], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const last = row.reduce((k, v, jj) => v == null ? k : jj, -1) === j;
      edges.push({u:'s' + i, v:'d' + j, dir:true, label:lab, at:(o.dist || (m > 1 ? 0.55*(h - 160)/(m - 1) : 110))/len, off:last ? 13 : -13,
        color:hi ? C.iterate : used ? C.flow : o.x ? C.muted : C.ink, lcolor:hi ? C.iterate : used ? C.flow : C.ink,
        width:hi ? 3.6 : used ? 3.6 : 1.8, dash:o.x && !used ? '7 6' : null});
    }));
    const tags = [];
    if(T.s) T.s.forEach((v, i) => tags.push({node:'s' + i, label:`s_${T.src[i]}=${v}`, dx:-66, dy:6}));
    if(T.d) T.d.forEach((v, j) => tags.push({node:'d' + j, label:`d_${T.dst[j]}=${v}`, dx:66, dy:6}));
    return PLOT.graph({w, h, nodes, names, edges, tags, aria:o.aria || 'Sources on the left, sinks on the right'});
  }

  /* the two parallel links of the side-constraint example */
  function figSide(o = {}){
    const G = DATA.SIDE, C = PLOT.COL, x = o.x;
    const L = (k, bend, off) => ({u:'s', v:'t', dir:true, bend, at:0.5, off,
      label:`\\text{link ${k+1}: cost ${G.cost[k]}, delay ${G.delay[k]}}${x ? `,\\ x_${k+1}=${x[k]}` : ''}`,
      color:x ? C.flow : C.ink, lcolor:x ? C.flow : C.ink, width:x ? 3.4 : 1.8});
    return PLOT.graph({w:G.w, h:G.h, nodes:G.nodes, edges:[L(0, -95, -16), L(1, 95, 24)],
      tags:[{node:'s', label:'b_s=1', dx:0, dy:58}, {node:'t', label:'b_t={-1}', dx:0, dy:58}],
      aria:o.aria || 'Two parallel links from s to t'});
  }

  return { INF, DATA, incidence, tpMatrix, matTable, incTable, arcName, luc, inf, neg, fig, figF4, figTS8, figGrid, bip, figSide };
})();


Object.assign(LABS, (function(){
  const M = LABS.KIT.M, fmt = LABS.KIT.F, GH = LABS.KIT.GH;
  const NET = window.NET7;
  const PHONE = () => APP.state.layout === 'phone';
  const SRC = ['A','B','C'], DST = ['1','2','3'];
  const N = v => fmt(v, 3);

  /* The three starting cases. `c` and `rows` are the LP the laboratory
     solves at the start; `ans` is its stated answer. verify/ re-solves each
     case from c and rows (exposed as LABS.T7.cases). */
  const mk = (s, d, C, name, ans) => ({ name, s, d, C, sense:'min', c:[].concat(...C),
    rows:NET.tpMatrix(3, 3).map((a, r) => ({a, rel:r < 3 ? '<=' : '=', b:r < 3 ? s[r] : d[r - 3]})), ans });
  const COST = [[5,7,6],[4,3,8],[9,6,4]];
  const CASES = {
    tp: mk([8,6,5], [6,5,4], COST, 'Transportation', {x:[5,0,0,1,5,0,0,0,4], z:60}),
    as: mk([1,1,1], [1,1,1], [[6,4,9],[5,9,7],[8,5,6]], 'Assignment', {x:[0,1,0,1,0,0,0,0,1], z:15}),
    sh: mk([4,5,5], [6,5,4], COST, 'Short supply', {status:'infeasible'})
  };

  const sum = a => a.reduce((p, q) => p + q, 0);
  const isInt = v => Math.abs(v - Math.round(v)) < 1e-7;

  /* solve the current state with the teaching solver */
  function solve(st){
    const rows = NET.tpMatrix(3, 3);
    const res = LP.solve({sense:'min', c:[].concat(...st.C), A:rows,
      rel:rows.map((_, r) => r < 3 ? '<=' : '='), b:st.s.concat(st.d)}, {scale:false, trace:false});
    const x = res.status === 'optimal' ? [0, 1, 2].map(i => res.x.slice(3*i, 3*i + 3).map(v => Math.abs(v) < 1e-9 ? 0 : v)) : null;
    return { res, x };
  }

  /* the input grid: a cost field in every cell, a supply field at the end of
     each row, a demand field under each column */
  const num = (k, v, lo, hi, step, label) => `<input class="lp-num t7-num" type="number" data-t7="${k}" min="${lo}" max="${hi}" step="${step}" value="${v}" aria-label="${label}">`;
  function grid(st){
    return `<table class="lp-table t7-grid"><thead><tr><th>Cost $c_{ij}$</th>${DST.map(j => `<th>$${j}$</th>`).join('')}<th>Supply $s_i$</th></tr></thead><tbody>${
      SRC.map((a, i) => `<tr><td>$${a}$</td>${DST.map((b, j) => `<td>${num('c' + i + j, st.C[i][j], 0, 20, 1, `unit cost from ${a} to ${b}`)}</td>`).join('')}<td>${
        num('s' + i, st.s[i], 0, 20, 0.5, `supply of ${a}`)}</td></tr>`).join('')
    }<tr><td>Demand $d_j$</td>${DST.map((b, j) => `<td>${num('d' + j, st.d[j], 0, 20, 0.5, `demand of ${b}`)}</td>`).join('')}<td></td></tr></tbody></table>`;
  }
  /* the constraint matrix of the current model, as a table */
  function matrix(st){
    const ch = []; SRC.forEach(a => DST.forEach(b => ch.push(`x_{${a}${b}}`)));
    return NET.matTable(SRC.map(a => `s_${a}`).concat(DST.map(b => `d_${b}`)), ch, NET.tpMatrix(3, 3),
      {corner:'Row', rel:['\\le','\\le','\\le','=','=','='], b:st.s.concat(st.d).map(N), cls:'t7-mat'});
  }
  /* the optimal plan as a table, with row and column totals */
  function plan(S){
    if(!S.x) return '';
    return `<table class="lp-table t7-plan"><thead><tr><th>Plan $x_{ij}$</th>${DST.map(j => `<th>$${j}$</th>`).join('')}<th>Sent</th></tr></thead><tbody>${
      SRC.map((a, i) => `<tr><td>$${a}$</td>${S.x[i].map(v => `<td>${v > 1e-9 ? `<b>$${N(v)}$</b>` : '$0$'}</td>`).join('')}<td>$${N(sum(S.x[i]))}$</td></tr>`).join('')
    }</tbody></table>`;
  }
  function verdict(st, S){
    const tS = sum(st.s), tD = sum(st.d), intData = st.s.concat(st.d).every(isInt);
    if(S.res.status !== 'optimal')
      return `<div class="note err"><span class="note-h">Infeasible</span>Total supply $${N(tS)}$ is less than total demand $${N(tD)}$. No plan can meet every demand.</div>`;
    const allInt = [].concat(...S.x).every(isInt);
    const card = `<div class="note ok"><span class="note-h">Optimum $z^{*}=${N(S.res.obj)}$</span>${allInt
      ? 'Every $x_{ij}$ in the optimal plan is an integer.' : 'Some $x_{ij}$ in the optimal plan is a fraction.'} Supply used: $${N(tD)}$ of $${N(tS)}$.</div>`;
    const why = intData
      ? `<div class="note def"><span class="note-h">Why integral</span>The matrix is totally unimodular and every $s_i$ and $d_j$ is an integer. Every corner is then integral, and the simplex method stops at a corner.</div>`
      : `<div class="note warn"><span class="note-h">Non-integral data</span>A supply or demand is not an integer. Total unimodularity then gives no guarantee, and the corners can be fractional.</div>`;
    return card + why;
  }
  function draw(root, st){
    const S = solve(st), ph = PHONE(), gh = GH(root);
    const T7 = {src:SRC, dst:DST, s:st.s.map(N), d:st.d.map(N), c:st.C};
    /* labels sit 0.36 of the full source spread along their arc: past the
       fan of a middle source, before the arcs of other sources cross */
    const hp = ph ? 400 : gh(400);
    root.querySelector('.plots').innerHTML = `<div class="plot-wrap">${NET.bip(T7, {x:S.x, xfmt:N, h:hp, dist:0.36*(hp - 160),
      aria:S.x ? 'The optimal plan: used arcs are thick and carry their amount' : 'The network: no feasible plan'})}</div>`;
    root.querySelector('.t7-mat-wrap').innerHTML = M(matrix(st));
    root.querySelector('.t7-plan-wrap').innerHTML = M(plan(S));
    root.querySelector('.derive').innerHTML = M(verdict(st, S));
    root.querySelectorAll('[data-seg="case"]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.val === st.k)));
  }
  /* write the state into the fields, after a case is loaded */
  function fill(root, st){
    root.querySelectorAll('[data-t7]').forEach(e => { const k = e.dataset.t7, i = +k[1], j = +k[2];
      e.value = k[0] === 'c' ? st.C[i][j] : k[0] === 's' ? st.s[i] : st.d[i]; });
  }
  const load = k => { const c = CASES[k]; return { k, s:c.s.slice(), d:c.d.slice(), C:c.C.map(r => r.slice()) }; };

  const T7 = { cases:CASES, mount(root){
    let st = load('tp');
    root.innerHTML = M(`<div class="cols c-6-6" style="gap:40px">
      <div class="col stack"><div class="plots"></div>
        <p class="small t7-hint">Used arcs are thick and carry their amount. A dashed arc is not used. The constraint matrix of the model:</p>
        <div class="t7-mat-wrap"></div></div>
      <div class="col stack">
        <div class="seg t7-case" role="group" aria-label="Starting case">${Object.entries(CASES).map(([k, c]) =>
          `<button type="button" data-seg="case" data-val="${k}" aria-pressed="${k === 'tp'}">${c.name}</button>`).join('')}</div>
        <div class="t7-grid-wrap">${grid(st)}</div>
        <div class="derive stack"></div>
        <div class="t7-plan-wrap"></div></div></div>`);
    root.addEventListener('input', e => {
      const k = e.target.dataset.t7; if(!k || e.target.value === '') return;
      const v = parseFloat(e.target.value); if(!isFinite(v)) return;
      const i = +k[1], j = +k[2];
      /* costs are whole numbers from 0 to 20; supplies and demands move in halves */
      if(k[0] === 'c') st.C[i][j] = Math.min(20, Math.max(0, Math.round(v)));
      else (k[0] === 's' ? st.s : st.d)[i] = Math.min(20, Math.max(0, Math.round(v*2)/2));
      draw(root, st); });
    root.addEventListener('click', e => {
      const b = e.target.closest('[data-seg="case"]'); if(!b) return;
      st = load(b.dataset.val); fill(root, st); draw(root, st); });
    draw(root, st);
    root.redraw = () => draw(root, st);
  }};

  return { T7 };
})());
