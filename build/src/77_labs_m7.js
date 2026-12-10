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

   The data of the module (all written for the course):
     R5   the running network: two gateways A, B feed a hub C and two cells
          D, E. Each arc carries [lower bound, capacity, unit cost]. It is the
          model of section 7.1, the matrix of 7.2 and the transshipment
          example of 7.3. Unique optimum z* = 43.
     T23  a balanced transportation problem, two warehouses A, B and three
          sites 1, 2, 3. Unique optimum z* = 63.
     A33  an assignment of three transmitters to three channels, one pair
          not allowed. Unique optimum z* = 15.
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

  /* ---- the data -------------------------------------------------------- */
  const DATA = {
    /* the running network. arcs: [tail, head, lower, upper (null = inf), cost] */
    R5: { w:640, h:440,
      nodes:{A:[80,100], B:[80,350], C:[310,225], D:[530,100], E:[530,350]},
      arcs:[['A','C',0,INF,2],['A','D',0,4,5],['B','C',0,INF,1],['B','E',1,INF,7],
            ['C','D',0,5,2],['C','E',0,3,2],['D','E',0,INF,2]],
      b:{A:6, B:4, C:0, D:-5, E:-5},
      /* the unique optimum */
      opt:{AC:5, AD:1, BC:3, BE:1, CD:5, CE:3, DE:1}, z:43,
      /* label placement of each arc: fraction along it, signed offset */
      lab:{AC:[0.45,-18], AD:[0.5,-18], BC:[0.45,18], BE:[0.5,18], CD:[0.55,-18], CE:[0.55,18], DE:[0.5,-18]},
      /* where the supply tag of each node sits */
      tag:{A:[0,-42], B:[0,58], C:[0,-46], D:[0,-42], E:[0,58]} },
    /* a balanced transportation problem: 2 warehouses, 3 sites */
    T23: { src:['A','B'], dst:['1','2','3'], s:[7,5], d:[4,3,5], c:[[4,6,8],[5,3,7]],
      x:[[4,0,3],[0,3,2]], z:63 },
    /* an assignment: 3 transmitters to 3 channels, null = not allowed */
    A33: { src:['A','B','C'], dst:['1','2','3'], c:[[6,4,INF],[5,9,7],[8,5,6]], perm:[1,0,2], z:15 },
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
      ch.map(h => `<th>$${h}$</th>`).join('')}${hasR ? '<th></th><th>$b$</th>' : ''}</tr></thead><tbody>${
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
     more (extra edges), names, nodes, h, aria}. An arc has an arrowhead, an
     edge has none. */
  function fig(G, o = {}){
    const C = PLOT.COL, E = G.arcs || G.edges, dir = o.dir != null ? o.dir : !!G.arcs;
    const edges = E.map((a, i) => { const L = (G.lab || {})[a[0] + a[1]] || [0.5, 16];
      return Object.assign({u:a[0], v:a[1], dir, label:o.lab ? o.lab(a, i) : null, at:L[0], off:L[1], lcolor:C.ink},
        o.st ? o.st(a, i) || {} : {}); });
    return PLOT.graph({w:o.w || G.w, h:o.h || G.h, nodes:o.nodes || G.nodes, names:o.names, edges:edges.concat(o.more || []),
      tags:o.tags, ring:o.ring, dim:o.dim, cut:o.cut, aria:o.aria || 'A network'});
  }
  /* the supply tag b_i of every node of R5 */
  const bTags = (G, o = {}) => Object.keys(G.nodes).map(x => { const t = G.tag[x];
    return {node:x, label:`b_${x}=${neg(G.b[x])}`, dx:t[0], dy:t[1], color:o.hi && o.hi.includes(x) ? PLOT.COL.iterate : PLOT.COL.ink}; });
  /* R5 in one of its views: 'c' costs, 'luc' arc labels, 'f' the optimal flow,
     'plain' no labels. o.hi: arcs in the iterate role; o.ring: ringed nodes. */
  function figR5(mode, o = {}){
    const G = DATA.R5, C = PLOT.COL, f = o.f || G.opt;
    const lab = mode === 'c' ? a => String(a[4]) : mode === 'luc' ? luc
      : mode === 'f' ? a => `${f[a[0] + a[1]]}` : null;
    const st = a => { const k = a[0] + a[1], h = (o.hi || []).includes(k), on = mode === 'f' && f[k] > 0;
      const sat = mode === 'f' && a[3] != null && f[k] === a[3];
      return {color:h ? C.iterate : on ? C.flow : mode === 'f' ? C.muted : C.ink,
        lcolor:h ? C.iterate : on ? C.flow : C.ink, width:h ? 3.6 : sat ? 5 : on ? 3.4 : 1.8,
        dash:mode === 'f' && !on ? '7 6' : null}; };
    return fig(G, {lab, st, tags:o.notags ? [] : bTags(G, o), ring:o.ring, aria:o.aria || 'The running network of the module'});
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

  return { INF, DATA, incidence, tpMatrix, matTable, incTable, arcName, luc, inf, neg, fig, figR5, bip, figSide };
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
