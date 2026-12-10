/* ==========================================================================
   Module 8 laboratory, and the wireless data and drawings the module shares.

   NET8 holds the energy model, the two networks of the module and pure
   drawing helpers. The scenes, the code pages, the practice questions and
   the laboratory all read it, so a number lives in one place. No answer is
   computed here at load time: every optimum a page states is a literal in
   the data, and verify/verify_m8.py rebuilds each model from the raw data
   (distances, energy model, objective) and solves it with SciPy (HiGHS).
   The JavaScript is never ported into the checks.

   The energy model (written for the course, used on every page):
     transmit one packet over distance d:  e_tx(d) = e_el + eps * d^alpha
     receive one packet:                    e_rx    = e_el
   with e_el = 5 uJ per packet, eps = 10 uJ per packet per unit distance^alpha
   and the path-loss exponent alpha = 2 (no unit). Distance is in units of
   the ring spacing. So a hop
   of length 1 costs 15 to send, a hop of length 2 costs 45, and receiving
   costs 5. The sink is mains-powered: it spends nothing.

   The data of the module:
     SPOKE  one spoke: a sink S, a relay A at distance 1 and a far node D at
            distance 2, on one line. Arcs (A,S), (D,A), (D,S). Every worked
            example of the module runs on it; each objective has a unique
            optimum (literals in SPOKE.opt).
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

  return { EM, etx, erx, SPOKE, RING, K, N, energy, fig, bars };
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
        <p class="small w8-hint">Thick arc: used, with its flow. Dashed arc: unused. Ringed node and bar marked max: peak energy.</p>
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
