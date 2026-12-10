/* ==========================================================================
   Module 8 laboratory, and the wireless data and drawings the module shares.

   NET8 holds the energy models, the three networks of the module and pure
   drawing helpers. The scenes, the code pages, the practice questions and
   the laboratory all read it, so a number lives in one place. No answer is
   computed here at load time: every optimum a page states is a literal in
   the data, and verify/verify_m8.py rebuilds each model from the raw data
   (distances, energy model, objective) and solves it with SciPy (HiGHS).
   The JavaScript is never ported into the checks.

   The energy model of SPOKE and RING (the laboratory and its checks):
     transmit one packet over distance d:  e_tx(d) = e_el + eps * d^alpha
     receive one packet:                    e_rx    = e_el
   with e_el = 5 uJ per packet, eps = 10 uJ per packet per unit distance^alpha
   and the path-loss exponent alpha = 2 (no unit). Distance is in units of
   the ring spacing. So a hop
   of length 1 costs 15 to send, a hop of length 2 costs 45, and receiving
   costs 5. The sink is mains-powered: it spends nothing.

   The data of the module:
     W19    the lecture network of the teaching scenes (described with its
            data below): 19 nodes on three rings, energies in nJ.
     SPOKE  one spoke: a sink S, a relay A at distance 1 and a far node D at
            distance 2, on one line. Arcs (A,S), (D,A), (D,S). Each
            objective has a unique optimum (literals in SPOKE.opt); the
            laboratory's fixed cases are three copies of it.
     RING   the laboratory network: a sink S, an inner ring A, B, C at
            radius 1 and an outer ring D, E, F at radius 2, each outer node
            behind an inner one. A node may send only to a node nearer the
            sink within range R = 2, so there are 9 arcs: three spokes.

   W8 · Wireless routing. The reader picks the objective (minimum total
   energy, min-max energy, maximum lifetime, maximum throughput, minimum hop
   count), the path-loss exponent alpha and the energy budget E0. The model
   is solved live with LP.solve (build/src/41_lp.js, scale:false). Size: at
   most 10 variables (9 flows and one of E, T or lambda) and 13 rows (6
   balance rows, 6 energy rows and lambda <= 1), inside the solver's limits
   of 30 variables and 30 rows, so no Web Worker is needed. The sink's own
   balance row is left out: it follows from the other six.
   Accessibility: every control is a button, a slider with a number field,
   or both; the figure has a table twin; a used arc is thick and labelled
   with its flow, a node at the peak energy is ringed and its bar labelled
   "max", so state is never colour alone; nothing animates.
   ========================================================================== */
window.NET8 = (function(){

  /* ---- the energy model ------------------------------------------------ */
  const EM = { eel:5, eps:10, alpha:2 };
  /* transmit energy of one packet over distance d (uJ) */
  const etx = (d, alpha = EM.alpha) => EM.eel + EM.eps*Math.pow(d, alpha);
  const erx = () => EM.eel;

  /* ---- the networks ---------------------------------------------------- */
  /* polar position: radius r (units), angle a (degrees), centre (cx,cy), px per unit k */
  const pol = (r, a, cx, cy, k) => [Math.round(cx + k*r*Math.cos(a*Math.PI/180)), Math.round(cy - k*r*Math.sin(a*Math.PI/180))];

  /* arcs: [tail, head, distance]. `bend` curves a long hop around the relay
     that sits on its line; `lab` places each label [fraction, offset]. */
  const SPOKE = { w:640, h:420, sink:'S',
    nodes:{D:[90,250], A:[320,250], S:[550,250]},
    arcs:[['D','A',1], ['A','S',1], ['D','S',2]],
    bend:{DS:-170}, lab:{DA:[0.5,-18], AS:[0.5,-18], DS:[0.5,-18]},
    /* the unique optimum of each objective, from the hand derivations of the
       slides; verify_m8.py re-solves each one */
    opt:{
      total: {z:50, f:{DA:1, AS:2, DS:0}, E:{A:35, D:15}},
      minmax:{z:27, f:{DA:0.6, AS:1.6, DS:0.4}, E:{A:27, D:27}},
      life:  {E0:270, z:10, f:{DA:6, AS:16, DS:4}, E:{A:270, D:270}},
      thr:   {E0:13.5, z:0.5, f:{DA:0.3, AS:0.8, DS:0.2}, E:{A:13.5, D:13.5}},
      hop:   {E0:30, z:2.5, f:{DA:0.5, AS:1.5, DS:0.5}, E:{A:25, D:30}},
      hop0:  {z:2, f:{DA:0, AS:1, DS:1}, E:{A:15, D:45}}
    } };

  const CX = 320, CY = 210, K = 84;
  const RING = { w:640, h:380, sink:'S',
    nodes:{S:[CX,CY], A:pol(1,90,CX,CY,K), B:pol(1,210,CX,CY,K), C:pol(1,330,CX,CY,K),
           D:pol(2,90,CX,CY,K), E:pol(2,210,CX,CY,K), F:pol(2,330,CX,CY,K)},
    arcs:[['A','S',1], ['B','S',1], ['C','S',1], ['D','A',1], ['E','B',1], ['F','C',1],
          ['D','S',2], ['E','S',2], ['F','S',2]],
    bend:{DS:70, ES:70, FS:70},
    lab:{AS:[0.5,-16], BS:[0.5,-16], CS:[0.5,-16], DA:[0.5,-16], EB:[0.5,-16], FC:[0.5,-16], DS:[0.5,20], ES:[0.5,20], FS:[0.5,20]},
    rings:[1, 2], R:2 };

  /* ---- numbers ---------------------------------------------------------- */
  /* a number as a page writes it: at most three decimals, no trailing zeros */
  const N = v => { const r = Math.round(v*1000)/1000; return Object.is(r, -0) ? '0' : String(r); };
  /* energy of each non-sink node: transmit on arcs out, receive on arcs in */
  function energy(G, f, alpha){
    const E = {};
    Object.keys(G.nodes).forEach(v => { if(v !== G.sink) E[v] = 0; });
    G.arcs.forEach(a => { const k = a[0] + a[1], x = f[k] || 0;
      E[a[0]] += etx(a[2], alpha)*x;
      if(a[1] !== G.sink) E[a[1]] += erx()*x; });
    return E;
  }

  /* ---- drawings ----------------------------------------------------------
     The network on PLOT.graph. o: {f (flow per arc key), alpha, peak (nodes
     ringed as the bottleneck), lab (label of an arc), hi (arcs in the iterate
     role), tags, aria}. A used arc is in the flow role, thick, labelled with
     its amount; an unused arc is muted and dashed. With no flow given, every
     arc reads its distance. */
  function fig(G, o = {}){
    const C = PLOT.COL, f = o.f, used = k => f && f[k] > 1e-9;
    const edges = G.arcs.map(a => { const k = a[0] + a[1], L = (G.lab || {})[k] || [0.5, 16], h = (o.hi || []).includes(k);
      const lab = o.lab ? o.lab(a) : f ? (used(k) ? N(f[k]) : null) : `d=${a[2]}`;
      return {u:a[0], v:a[1], dir:true, bend:(G.bend || {})[k] || 0, label:lab, at:L[0], off:L[1],
        color:h ? C.iterate : f ? (used(k) ? C.flow : C.muted) : C.ink,
        lcolor:h ? C.iterate : f && used(k) ? C.flow : C.ink,
        width:h ? 3.6 : f && used(k) ? 2 + Math.min(4, 2.4*f[k]/(o.fmax || 1)) : 1.8,
        dash:f && !used(k) ? '7 6' : null}; });
    /* the rings of the laboratory network, faint, behind everything */
    const ringSvg = (G.rings || []).map(r => `<circle cx="${G.nodes[G.sink][0]}" cy="${G.nodes[G.sink][1]}" r="${r*K}" fill="none" stroke="${C.grid}" stroke-width="1.4" stroke-dasharray="3 5"/>`).join('');
    const svg = PLOT.graph({w:o.w || G.w, h:o.h || G.h, nodes:G.nodes, edges, ring:o.peak, tags:o.tags,
      dim:[], aria:o.aria || 'A wireless network: every node sends its packets to the sink S'});
    return ringSvg ? svg.replace(/(<svg[^>]*>)/, `$1${ringSvg}`) : svg;
  }

  /* The energy of each node as a bar. E: {node: value}. o: {E0 (budget line),
     peak (nodes labelled max), h, w, aria}. Bars are neutral; a node at the
     peak has a thick outline and the label max; the budget is a dashed line
     in the constraint role with its value. */
  function bars(E, o = {}){
    const C = PLOT.COL, ks = Object.keys(E), n = ks.length;
    const top = Math.max(o.E0 || 0, ...ks.map(k => E[k]));
    const step = top <= 30 ? 10 : top <= 60 ? 20 : top <= 150 ? 50 : 100;
    const ymax = Math.max(step, Math.ceil(top*1.3/step)*step);
    const ax = PLOT.Axes({w:o.w || 640, h:o.h || 240, xr:[0.4, n + 0.6], yr:[0, ymax], ystep:step,
      xticksOverride:[], ylabel:'E_i\\ (\\mu\\text{J})', pad:{l:62, r:o.E0 != null ? 96 : 20, t:20, b:44}, zeroAxes:false, arrows:false});
    const pk = new Set(o.peak || []), band = ymax*0.14;
    ks.forEach((k, i) => { const x = i + 1, v = E[k], p = pk.has(k);
      ax.rect(x - 0.3, 0, x + 0.3, v, {fill:C.ruleStrong, stroke:p ? C.iterate : C.ink, width:p ? 3.2 : 1.4});
      /* the value sits above its bar, or above the budget line when that line would cross it */
      const lift = o.E0 != null && o.E0 >= v - 1e-9 && o.E0 - v < band;
      ax.note(x, lift ? o.E0 : v, (p ? '\\text{max}\\ ' : '') + N(v), {tex:true, anchor:'middle', dy:-10, fs:15, color:p ? C.iterate : C.ink});
      ax.note(x, 0, k, {tex:true, anchor:'middle', dy:24, fs:17, color:C.ink}); });
    if(o.E0 != null){
      /* the budget line, named in the right margin beside the plot */
      ax.hline(o.E0, {color:C.constraint, dash:'8 5', width:2, opacity:1});
      ax.note(n + 0.6, o.E0, `E_0=${N(o.E0)}`, {tex:true, anchor:'start', dx:8, dy:5, fs:15, color:C.constraint});
    }
    return ax.svg();
  }

  /* ---- the lecture network: 19 nodes on three rings --------------------
     The teaching scenes run on it. Sink 1 at the centre; ring 1 (nodes
     2-7, radius 1.2, angles 0+60k), ring 2 (8-13, radius 2.2, 30+60k) and
     ring 3 (14-19, radius 3.2, 15+60k). An arc joins every ordered pair
     within R = 1.5: 60 arcs, 30 two-way links of three lengths. Energies are
     in nJ: e_tx = 50 + 0.01 d^2, e_rx = 50. Bandwidth B (packets a round)
     comes in three tables, one per model family, in the order of ARCS:
     total, min-max and lifetime use B1 (10-25), throughput B2 (1-2), hop
     count B3 (3-5); the code a..p in B1 stands for 10..25. */
  const W19 = (function(){
    const EM19 = {eel:50, eps:0.01, alpha:2, R:1.5};
    const POL = {}; POL[1] = [0, 0];
    for(let k = 0; k < 6; k++){ POL[2 + k] = [1.2, 60*k]; POL[8 + k] = [2.2, 30 + 60*k]; POL[14 + k] = [3.2, 15 + 60*k]; }
    /* exact position in distance units */
    const xy = v => [POL[v][0]*Math.cos(POL[v][1]*Math.PI/180), POL[v][0]*Math.sin(POL[v][1]*Math.PI/180)];
    const dist = (i, j) => { const p = xy(i), q = xy(j); return Math.hypot(p[0] - q[0], p[1] - q[1]); };
    const V = Array.from({length:19}, (_, k) => k + 1);
    /* every ordered pair within range, sorted by tail then head */
    const ARCS = [];
    V.forEach(i => V.forEach(j => { if(i !== j && dist(i, j) <= EM19.R + 1e-9) ARCS.push([i, j, dist(i, j)]); }));
    const tab = (s, dec) => { const o = {}; ARCS.forEach((a, k) => { const c = s[k]; o[`${a[0]}-${a[1]}`] = dec ? c.charCodeAt(0) - 87 : +c; }); return o; };
    const B1 = tab('cpocnkhknnhjemdnkbcbbjdljbdbgjefcbldchcbhgmnnefoddlcghbpkojf', true);
    const B2 = tab('122122122212121221111212211112111121111111222112112111122221');
    const B3 = tab('554533345335343435335335535345553534335354453353334435345553');
    const etx19 = d => EM19.eel + EM19.eps*d*d;
    const ring = v => v === 1 ? 0 : v <= 7 ? 1 : v <= 13 ? 2 : 3;
    /* energy of each non-sink node under flows f {'i-j': packets} */
    function energy19(f){
      const E = {}; V.forEach(v => { if(v !== 1) E[v] = 0; });
      ARCS.forEach(a => { const x = f[`${a[0]}-${a[1]}`] || 0; if(!x) return;
        E[a[0]] += etx19(a[2])*x; if(a[1] !== 1) E[a[1]] += EM19.eel*x; });
      return E;
    }
    /* the two ring-1 neighbours of each ring-2 node, and the ring-2 partner of each ring-3 node */
    const up = v => ARCS.filter(a => a[0] === v && ring(a[1]) === ring(v) - 1).map(a => a[1]);
    /* the balanced routing: ring 3 to its partner, each ring-2 node one
       packet to each ring-1 neighbour, ring 1 straight to the sink. It is
       optimal for least total, min-max and hop count. */
    const BAL = {};
    V.forEach(v => { if(ring(v) === 3) BAL[`${v}-${up(v)[0]}`] = 1;
      if(ring(v) === 2) up(v).forEach(u => { BAL[`${v}-${u}`] = 1; });
      if(ring(v) === 1) BAL[`${v}-1`] = 3; });
    /* a routing of least total energy that loads nodes 2, 4 and 6: each
       ring-2 node sends both its packets to its even ring-1 neighbour */
    const HOT = {};
    V.forEach(v => { if(ring(v) === 3) HOT[`${v}-${up(v)[0]}`] = 1;
      if(ring(v) === 2) HOT[`${v}-${up(v).find(u => u % 2 === 0)}`] = 2;
      if(ring(v) === 1) HOT[`${v}-1`] = v % 2 === 0 ? 5 : 1; });
    /* the stated optima (nJ, rounds, packets a round); verify_m8.py re-solves each */
    const OPT = {total:2700.553, minmax:250.0432, life:3999.309, thr:0.4545, hop:36, E0life:1e6, E0thr:150, E0hop:350};
    return {EM:EM19, POL, xy, V, ARCS, B1, B2, B3, etx:etx19, ring, energy:energy19, up, BAL, HOT, OPT};
  })();

  /* The 19-node network on PLOT.graph. Every two-way link is one thin line;
     an arc that carries flow is drawn over it, directed, thick and labelled
     with its amount. o: {f, lab (arc key -> label), hi (arc keys in the
     iterate role), cap (arc key -> label: an arc drawn in the constraint
     role with its capacity), peak (ringed nodes), links (link key -> label),
     w, h, aria}. */
  function fig19(o = {}){
    const C = PLOT.COL, G = W19, w = o.w || 640, h = o.h || 520, k = (Math.min(w, h)/2 - 30)/3.2;
    const nodes = {}; G.V.forEach(v => { const p = G.xy(v); nodes[v] = [Math.round(w/2 + k*p[0]), Math.round(h/2 - k*p[1])]; });
    const f = o.f || {}, cap = o.cap || {}, used = key => (f[key] || 0) > 1e-9 || key in cap, edges = [];
    /* the links, once each */
    G.ARCS.forEach(a => { if(a[0] > a[1]) return; const key = `${a[0]}-${a[1]}`, back = `${a[1]}-${a[0]}`;
      if(used(key) || used(back)) return;
      edges.push({u:String(a[0]), v:String(a[1]), dir:false, color:o.f ? C.muted : C.ink, width:o.f ? 1.3 : 1.8,
        label:o.links ? (o.links[key] || null) : null, off:12, size:15}); });
    /* the arcs with flow */
    G.ARCS.forEach(a => { const key = `${a[0]}-${a[1]}`; if(!used(key)) return; const hi = (o.hi || []).includes(key);
      /* a capacity shown on an arc: directed, in the constraint role, labelled */
      if(key in cap){ edges.push({u:String(a[0]), v:String(a[1]), dir:true, color:C.constraint, lcolor:C.constraint, width:2.4,
        label:cap[key], off:12, size:15}); return; }
      edges.push({u:String(a[0]), v:String(a[1]), dir:true, color:hi ? C.iterate : C.flow, lcolor:hi ? C.iterate : C.flow,
        width:hi ? 3.6 : 2.6, label:o.lab ? o.lab(key) : N(f[key]), off:12, size:15}); });
    const N2 = {}; Object.keys(nodes).forEach(v => { N2[v] = nodes[v]; });
    return PLOT.graph({w, h, r:19, nodes:N2, edges, ring:(o.peak || []).map(String), tags:o.tags,
      aria:o.aria || 'Nineteen nodes: the sink 1 at the centre and three rings of six nodes around it'});
  }

  /* The energy of the 18 nodes as bars, grouped by ring. E: {node: nJ or uJ}.
     o: {E0, peak (nodes outlined and marked), unit, ystep, dec, h, w, aria}.
     Each value is written above its bar, rounded to dec decimals (default a
     whole unit); the exact values
     are in the text beside the figure. */
  function bars19(E, o = {}){
    const C = PLOT.COL, ks = W19.V.filter(v => v !== 1), n = ks.length;
    const top = Math.max(o.E0 || 0, ...ks.map(k => E[k])), step = o.ystep || 100;
    const ymax = Math.ceil(top*1.18/step)*step;
    const ax = PLOT.Axes({w:o.w || 640, h:o.h || 300, xr:[0.3, n + 0.7], yr:[0, ymax], ystep:step,
      xticksOverride:[], ylabel:`E_i\\ (${o.unit || '\\text{nJ}'})`, pad:{l:70, r:o.E0 != null ? 92 : 18, t:20, b:64}, zeroAxes:false, arrows:false});
    const pk = new Set((o.peak || []).map(Number));
    ks.forEach((k, i) => { const x = i + 1, v = E[k], p = pk.has(k);
      ax.rect(x - 0.34, 0, x + 0.34, v, {fill:C.ruleStrong, stroke:p ? C.iterate : C.ink, width:p ? 3 : 1.2});
      ax.note(x, v, o.dec != null ? v.toFixed(o.dec) : String(Math.round(v)), {tex:true, anchor:'middle', dy:-8, fs:13, color:p ? C.iterate : C.ink});
      ax.note(x, 0, String(k), {tex:true, anchor:'middle', dy:22, fs:14, color:C.ink}); });
    /* the ring of each group of six, under its node numbers */
    [1, 2, 3].forEach(r => ax.note(6*r - 2.5, 0, `\\text{ring ${r}}`, {tex:true, anchor:'middle', dy:46, fs:15, color:C.ink}));
    if(o.E0 != null){
      ax.hline(o.E0, {color:C.constraint, dash:'8 5', width:2, opacity:1});
      ax.note(n + 0.7, o.E0, `E_0=${o.E0lab || N(o.E0)}`, {tex:true, anchor:'start', dx:8, dy:5, fs:15, color:C.constraint});
    }
    return ax.svg();
  }

  return { EM, etx, erx, SPOKE, RING, K, N, energy, fig, bars, W19, fig19, bars19 };
})();

Object.assign(LABS, (function(){
  const M = LABS.KIT.M, GH = LABS.KIT.GH;
  const W = window.NET8, G = W.RING, N = W.N;
  const PHONE = () => APP.state.layout === 'phone';
  const NODES = Object.keys(G.nodes).filter(v => v !== G.sink);
  const KEY = a => a[0] + a[1];

  /* the objectives, the variable each one adds, and the default budget */
  const OBJ = {
    total: {name:'Min total energy', aux:null},
    minmax:{name:'Min-max energy', aux:'E'},
    life:  {name:'Max lifetime', aux:'T', E0:270},
    thr:   {name:'Max throughput', aux:'\\lambda', E0:13.5},
    hop:   {name:'Min hop count', aux:null, E0:30}
  };

  /* The fixed cases of the laboratory, one per objective at alpha = 2 and its
     default budget. Each carries a raw-data model that verify/wirelesscheck.py
     builds and solves on its own (exposed as LABS.W8.gcases). */
  const raw = (obj, E0) => Object.assign({kind:'wsn', sink:'S', nodes:NODES, arcs:G.arcs, eel:W.EM.eel, eps:W.EM.eps, alpha:2, obj},
    E0 != null ? {E0} : {});
  const T3 = (o, f) => ({AS:f.AS, BS:f.AS, CS:f.AS, DA:f.DA, EB:f.DA, FC:f.DA, DS:f.DS, ES:f.DS, FS:f.DS});
  const so = W.SPOKE.opt;
  const gcases = {
    total: {checks:[{label:'W8 min total energy', model:raw('total'), ans:{z:150, f:T3('total', so.total.f)}, text:{z:false, f:false}}]},
    minmax:{checks:[{label:'W8 min-max energy', model:raw('minmax'), ans:{z:27, f:T3('minmax', so.minmax.f)}, text:{z:false, f:false}}]},
    life:  {checks:[{label:'W8 max lifetime', model:raw('life', 270), ans:{z:10, f:T3('life', so.life.f)}, text:{z:false, f:false}}]},
    thr:   {checks:[{label:'W8 max throughput', model:raw('thr', 13.5), ans:{z:0.5, f:T3('thr', so.thr.f)}, text:{z:false, f:false}}]},
    hop:   {checks:[{label:'W8 min hop count', model:raw('hop', 30), ans:{z:7.5, f:T3('hop', so.hop.f)}, text:{z:false, f:false}}]}
  };

  /* ---- the linear program of the current state ---------------------------
     Columns: the 9 arc flows, then the added variable (E, T or lambda).
     Rows: one balance row per non-sink node (outflow minus inflow), then one
     energy row per non-sink node, then lambda <= 1 for the throughput. */
  function build(st){
    const n = G.arcs.length, aux = OBJ[st.obj].aux != null, nv = n + (aux ? 1 : 0);
    const A = [], rel = [], b = [], c = Array(nv).fill(0);
    const eRow = v => { const r = Array(nv).fill(0);
      G.arcs.forEach((a, j) => { if(a[0] === v) r[j] += W.etx(a[2], st.alpha); if(a[1] === v) r[j] += W.erx(); }); return r; };
    NODES.forEach(v => { const r = Array(nv).fill(0);
      G.arcs.forEach((a, j) => { if(a[0] === v) r[j] += 1; if(a[1] === v) r[j] -= 1; });
      /* each node injects one packet a round, or T or lambda of them */
      if(st.obj === 'life' || st.obj === 'thr'){ r[n] = -1; A.push(r); rel.push('='); b.push(0); }
      else { A.push(r); rel.push('='); b.push(1); } });
    if(st.obj === 'total') NODES.forEach(v => { eRow(v).forEach((x, j) => { c[j] += x; }); });
    if(st.obj === 'minmax'){ c[n] = 1; NODES.forEach(v => { const r = eRow(v); r[n] = -1; A.push(r); rel.push('<='); b.push(0); }); }
    if(st.obj === 'life' || st.obj === 'thr' || st.obj === 'hop'){
      NODES.forEach(v => { A.push(eRow(v)); rel.push('<='); b.push(st.E0); });
      if(st.obj === 'hop') G.arcs.forEach((a, j) => { c[j] = 1; }); else c[n] = 1;
    }
    if(st.obj === 'thr'){ const r = Array(nv).fill(0); r[n] = 1; A.push(r); rel.push('<='); b.push(1); }
    const sense = st.obj === 'life' || st.obj === 'thr' ? 'max' : 'min';
    return {sense, c, A, rel, b};
  }
  function solve(st){
    const m = build(st), res = LP.solve(m, {scale:false, trace:false});
    if(res.status !== 'optimal') return {res, m};
    const f = {}; G.arcs.forEach((a, j) => { f[KEY(a)] = Math.abs(res.x[j]) < 1e-9 ? 0 : res.x[j]; });
    const E = W.energy(G, f, st.alpha);
    const top = Math.max(...NODES.map(v => E[v]));
    const peak = NODES.filter(v => E[v] > top - 1e-6*Math.max(1, top));
    return {res, m, f, E, peak, z:res.obj};
  }

  /* ---- the cards -------------------------------------------------------- */
  const MODEL = {
    total: '\\min\\ \\sum_{i}E_i',
    minmax:'\\min\\ E\\quad\\text{s.t.}\\ E_i\\le E',
    life:  '\\max\\ T\\quad\\text{s.t.}\\ E_i\\le E_0',
    thr:   '\\max\\ \\lambda\\quad\\text{s.t.}\\ E_i\\le E_0,\\ \\lambda\\le1',
    hop:   '\\min\\ \\sum_{(i,j)}f_{ij}\\quad\\text{s.t.}\\ E_i\\le E_0'
  };
  function result(st, S){
    if(S.res.status !== 'optimal')
      return `<div class="note err"><span class="note-h">Infeasible</span>No routing keeps every node within $E_0=${N(st.E0)}$. Raise the budget above the min-max energy.</div>`;
    const val = {total:`\\sum_i E_i=${N(S.z)}`, minmax:`E^{*}=${N(S.z)}`, life:`T^{*}=${N(S.z)}\\ \\text{rounds}`,
      thr:`\\lambda^{*}=${N(S.z)}`, hop:`H^{*}=${N(S.z)}\\ \\text{hops}`}[st.obj];
    const peak = `${S.peak.length > 1 ? 'Nodes' : 'Node'} $${S.peak.join(',')}$ ${S.peak.length > 1 ? 'share' : 'has'} the peak energy $${N(S.E[S.peak[0]])}$.`;
    const what = {
      total:'The relays near the sink carry the outer traffic and spend the most.',
      minmax:'The peak is as low as it can be. Each outer node splits its packet between the long hop and its relay.',
      life:`The batteries last $T^{*}=E_0/E^{*}$ rounds, where $E^{*}$ is the min-max energy of one round.`,
      thr:'The common rate $\\lambda$ grows until a node reaches its budget, or until $\\lambda=1$.',
      hop:'Each hop costs one, so a packet goes direct unless the budget forces a relay.'
    }[st.obj];
    /* one card: the optimum, the bottleneck, and how to read it */
    return `<div class="note ok"><span class="note-h">Optimum $${val}$</span>${peak} ${what}</div>`;
  }
  /* the text twin of both figures: one row per node */
  function twin(st, S){
    if(!S.f) return '';
    const out = v => G.arcs.filter(a => a[0] === v && S.f[KEY(a)] > 1e-9).map(a => `$${N(S.f[KEY(a)])}\\to ${a[1]}$`).join(', ') || '–';
    return `<table class="lp-table w8-twin"><thead><tr><th>Node</th><th>Sends</th><th>$E_i$</th></tr></thead><tbody>${
      NODES.map(v => `<tr${S.peak.includes(v) ? ' class="is-opt"' : ''}><td>$${v}$${S.peak.includes(v) ? ' max' : ''}</td><td>${out(v)}</td><td>$${N(S.E[v])}$</td></tr>`).join('')
    }</tbody></table>`;
  }

  function draw(root, st){
    const S = solve(st), ph = PHONE(), gh = GH(root), budget = OBJ[st.obj].E0 != null;
    const fmax = S.f ? Math.max(1, ...Object.values(S.f)) : 1;
    const net = W.fig(G, {f:S.f || {}, fmax, peak:S.peak || [], h:ph ? 380 : gh(380),
      aria:S.f ? 'The optimal routing: used arcs are thick and carry their flow; peak nodes are ringed' : 'The network: no routing meets the budget'});
    const bar = S.E ? W.bars(S.E, {E0:budget ? st.E0 : null, peak:S.peak, h:ph ? 240 : gh(200),
      aria:'Energy of each node in one round, or over the lifetime'}) : '';
    /* the network on the left, the energy bars under the results on the right */
    root.querySelector('.plots').innerHTML = `<div class="plot-wrap">${net}</div>`;
    root.querySelector('.w8-bars').innerHTML = bar ? `<div class="plot-wrap">${bar}</div>` : '';
    root.querySelector('.w8-model').innerHTML = M(`$${MODEL[st.obj]}$`);
    root.querySelector('.derive').innerHTML = M(result(st, S));
    root.querySelector('.w8-twin-wrap').innerHTML = M(twin(st, S));
    root.querySelectorAll('[data-seg]').forEach(b => b.setAttribute('aria-pressed', String(String(st[b.dataset.seg]) === b.dataset.val)));
    const bud = root.querySelector('.w8-budget'); bud.hidden = !budget;
    root.querySelectorAll('[data-v="E0"],[data-num="E0"]').forEach(e => { e.max = st.obj === 'life' ? 600 : 60; e.step = st.obj === 'life' ? 10 : 0.5; e.value = st.E0; });
    root.querySelector('.w8-e0-lab').innerHTML = M(st.obj === 'life' ? 'Battery $E_0$ ($\\mu$J)' : 'Budget a round $E_0$ ($\\mu$J)');
  }

  /* the solver path of the laboratory without the page: verify/verify_m8.py
     runs each fixed case through it with build/src/41_lp.js */
  const run = st => { const S = solve(Object.assign({alpha:2}, st)); return {status:S.res.status, z:S.z, f:S.f}; };
  const W8 = { gcases, run, mount(root){
    const st = {obj:'total', alpha:2, E0:30};
    const seg = (k, opts, label) => `<div class="seg w8-seg" role="group" aria-label="${label}">${opts.map(([v, t]) =>
      `<button type="button" data-seg="${k}" data-val="${v}" aria-pressed="${String(st[k]) === v}">${t}</button>`).join('')}</div>`;
    root.innerHTML = M(`<div class="cols c-6-6" style="gap:40px">
      <div class="col stack"><div class="plots"></div>
        <p class="small w8-hint">This network has its own energy model: $e^{\\text{tx}}(d)=5+10\\,d^{\\alpha}$ and $e^{\\text{rx}}=5$, in $\\mu$J. Thick arc: used, with its flow. Dashed arc: unused. Ringed node and bar marked max: peak energy.</p>
        <div class="w8-twin-wrap"></div></div>
      <div class="col stack">
        ${seg('obj', Object.entries(OBJ).map(([k, o]) => [k, o.name]), 'Objective')}
        <div class="lab-eq eq w8-model"></div>
        <div class="ctrls lp-ctrls">
          <div class="ctrl w8-alpha"><span class="w8-k">Path-loss exponent $\\alpha$</span>${seg('alpha', [['2','$2$'], ['3','$3$'], ['4','$4$']], 'Path-loss exponent')}</div>
          <div class="ctrl w8-budget"><label for="w8-E0"><span class="w8-e0-lab"></span>
            <input class="lp-num" type="number" data-num="E0" min="0" max="60" step="0.5" value="${st.E0}" aria-label="energy budget exact value"></label>
            <input id="w8-E0" type="range" data-v="E0" min="0" max="60" step="0.5" value="${st.E0}"></div>
        </div>
        <div class="derive stack"></div>
        <div class="w8-bars"></div></div></div>`);
    root.addEventListener('input', e => {
      const k = e.target.dataset.v || e.target.dataset.num; if(k !== 'E0' || e.target.value === '') return;
      const v = parseFloat(e.target.value); if(!isFinite(v)) return;
      st.E0 = Math.min(600, Math.max(0, v)); draw(root, st); });
    root.addEventListener('click', e => {
      const b = e.target.closest('[data-seg]'); if(!b) return;
      if(b.dataset.seg === 'obj'){ st.obj = b.dataset.val; if(OBJ[st.obj].E0 != null) st.E0 = OBJ[st.obj].E0; }
      else st.alpha = +b.dataset.val;
      draw(root, st); });
    draw(root, st);
    root.redraw = () => draw(root, st);
  }};

  return { W8 };
})());
