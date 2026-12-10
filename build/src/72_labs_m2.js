/* ==========================================================================
   Module 2 laboratory.

   G2 · Graphical LP — a two-variable program max c1 x1 + c2 x2 with three
       constraints and x >= 0. The reader moves each constraint line (its
       right-hand side) and the objective (c1, c2). The feasible region, the
       iso-profit line through the optimum and the optimal corner follow
       live. When the objective is parallel to the optimal edge, the whole
       edge is marked optimal. Four starting cases: the traffic-mix model,
       a tie, an unbounded program and an infeasible one.

   The optimum comes from the course's teaching solver, LP.solve
   (build/src/41_lp.js), called with scale:false. The corner list is the
   geometry of PLOT.vertices, so the table and the drawing come from the same
   corners. Size: 2 variables and 3 constraints, inside the solver's limits
   (30 variables, 30 constraints).

   Accessibility: every drag on the figure has a keyboard twin. Each slider
   moves by one step with the arrow keys, and the number field beside it sets
   the value exactly. The state is also given as text: the model, a table of
   corners with their objective values, and the verdict. The optimum is a
   star and the word "optimal" in the table, not a colour alone. Nothing
   animates, so reduced motion needs no branch.
   ========================================================================== */
Object.assign(LABS, (function(){
  const T = LABS.KIT.T, M = LABS.KIT.M, fmt = LABS.KIT.F, el = LABS.KIT.el, GH = LABS.KIT.GH;
  const P = PLOT;
  const PHONE = () => APP.state.layout === 'phone';
  const N = v => fmt(v, 3);

  /* The four starting cases. Each row is {a, rel, b, lo, hi}: the slider of
     row i moves b between lo and hi. The view box is fixed per case. `ans` is
     the answer at the starting state; verify/ re-solves each case from c and
     rows and compares it with `ans` (exposed as LABS.G2.cases). */
  const CASES = {
    mix:  { name:'Traffic mix', c:[15,10], view:[[0,5.6],[0,5.6]], ans:{x:[2,2], z:50}, rows:[
            {a:[1,0], rel:'<=', b:2, lo:0, hi:5}, {a:[0,1], rel:'<=', b:3, lo:0, hi:5}, {a:[1,1], rel:'<=', b:4, lo:1, hi:8}] },
    tie:  { name:'Tie', c:[10,10], view:[[0,5.6],[0,5.6]], ans:{xs:[[1,3],[2,2]], z:40}, rows:[
            {a:[1,0], rel:'<=', b:2, lo:0, hi:5}, {a:[0,1], rel:'<=', b:3, lo:0, hi:5}, {a:[1,1], rel:'<=', b:4, lo:1, hi:8}] },
    unb:  { name:'Unbounded', c:[1,1], view:[[0,5],[0,4]], ans:{status:'unbounded'}, rows:[
            {a:[-1,1], rel:'<=', b:1, lo:0, hi:3}, {a:[1,-2], rel:'<=', b:2, lo:0, hi:4}, {a:[1,1], rel:'>=', b:1, lo:0, hi:4}] },
    inf:  { name:'Infeasible', c:[1,1], view:[[0,6.4],[0,4]], ans:{status:'infeasible'}, rows:[
            {a:[1,1], rel:'<=', b:2, lo:1, hi:6}, {a:[1,2], rel:'>=', b:6, lo:1, hi:8}, {a:[1,0], rel:'<=', b:3, lo:1, hi:6}] }
  };
  const STEP = 0.5;                       /* the step of every right-hand side */
  const SIGN = [{a:[-1,0], rel:'<=', b:0}, {a:[0,-1], rel:'<=', b:0}];

  let st = { k:'mix', b:[2,3,4], c:[15,10] };
  const load = k => { st = { k, b:CASES[k].rows.map(r=>r.b), c:CASES[k].c.slice() }; };

  /* the model as the solver and the geometry read it */
  const rows = () => CASES[st.k].rows.map((r,i)=>({a:r.a, rel:r.rel, b:st.b[i]}));
  /* TeX of one row, such as x_1+x_2\le 4 or -x_1+x_2\le 1 */
  function rowTeX(r){
    const t = [];
    r.a.forEach((v,j)=>{ if(!v) return;
      const s = v < 0 ? '-' : (t.length ? '+' : ''), m = Math.abs(v) === 1 ? '' : N(Math.abs(v));
      t.push(s + m + 'x_' + (j+1)); });
    return t.join('') + (r.rel === '<=' ? '\\le ' : r.rel === '>=' ? '\\ge ' : '=') + N(r.b);
  }

  /* Solve and describe the current state. */
  function analyse(){
    const R = rows(), c = st.c;
    const res = LP.solve({sense:'max', c, A:R.map(r=>r.a), rel:R.map(r=>r.rel), b:R.map(r=>r.b)},
                         {scale:false, trace:false});
    const all = R.concat(SIGN);
    const V = P.vertices(all).map(v=>({p:v.p, on:v.on, z:c[0]*v.p[0]+c[1]*v.p[1]}));
    /* order the corners around their centre, so the table reads around the polygon */
    if(V.length){ const cx = V.reduce((s,v)=>s+v.p[0],0)/V.length, cy = V.reduce((s,v)=>s+v.p[1],0)/V.length;
      V.sort((u,w)=>Math.atan2(u.p[1]-cy,u.p[0]-cx)-Math.atan2(w.p[1]-cy,w.p[0]-cx)); }
    let opt = [];
    /* with c = 0 every feasible point gives z = 0: no corner is singled out */
    const zero = !c[0] && !c[1];
    if(res.status === 'optimal' && !zero){
      /* every corner whose value equals the optimum: two of them mean an optimal edge */
      opt = V.filter(v => Math.abs(v.z - res.obj) <= 1e-7*Math.max(1, Math.abs(res.obj)));
    }
    return { R, res, V, opt, zero };
  }

  /* does the segment u-v (pixels) cross the rectangle [x0,y0,x1,y1]? */
  function segRect(u, v, R){
    const inside = p => p[0] >= R[0] && p[0] <= R[2] && p[1] >= R[1] && p[1] <= R[3];
    if(inside(u) || inside(v)) return true;
    const cross = (p1,p2,p3,p4) => { const d = (a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
      return d(p1,p2,p3)*d(p1,p2,p4) <= 0 && d(p3,p4,p1)*d(p3,p4,p2) <= 0; };
    const C = [[R[0],R[1]],[R[2],R[1]],[R[2],R[3]],[R[0],R[3]]];
    return C.some((c,k)=>cross(u, v, c, C[(k+1)%4]));
  }

  /* ---- the figure ---- */
  let AX = null;                          /* the last axes drawn, for the drag */
  function figure(root, S){
    const ph = PHONE(), gh = GH(root), cs = CASES[st.k], c = st.c;
    const a = P.Axes({w:ph?320:620, h:ph?300:gh(560), xr:cs.view[0], yr:cs.view[1],
      xlabel:'x_1', ylabel:'x_2', xstep:1, ystep:1, pad:{l:ph?40:52, r:ph?16:28, t:24, b:44}});
    AX = a;
    a.region(S.R.concat(SIGN));
    const box = cs.view;
    if(S.opt.length === 2) a.edge(S.opt[0].p, S.opt[1].p);
    /* the iso-profit line through the optimum, or through the best corner seen */
    if(S.res.status === 'optimal' && (c[0] || c[1])){
      const seg = P.lineBox(c, S.res.obj, box);
      if(seg){ const top = seg[0][1] >= seg[1][1] ? seg[0] : seg[1];
        const onTop = Math.abs(top[1]-box[1][1]) < 1e-9;
        a.iso(c, S.res.obj, Object.assign({solid:true, label:`z^{*}=${N(S.res.obj)}`, at:top},
          onTop ? {anchor:'end', dx:-10, dy:20} : {anchor:'start', dx:10, dy:-8})); }
    }
    /* Each constraint line carries its number, at the first spot along it
       that no other drawn line crosses: the full inequality is in the model
       beside the figure. Candidate spots run along the line on both sides. */
    const px = p => [a.sx(p[0]), a.sy(p[1])];
    const segs = [];
    S.R.forEach(r=>{ const g = P.lineBox(r.a, r.b, box); if(g) segs.push(g.map(px)); });
    if(S.res.status === 'optimal' && (c[0] || c[1])){ const g = P.lineBox(c, S.res.obj, box); if(g) segs.push(g.map(px)); }
    /* the objective arrow, the corners and the drag rings are obstacles too */
    const ARW = [box[0][0] + 0.25*(box[0][1]-box[0][0]), box[1][0] + 0.72*(box[1][1]-box[1][0])];
    if(c[0] || c[1]){ const A0 = px(ARW), d = [c[0]/(box[0][1]-box[0][0])*(a.x1-a.x0), -c[1]/(box[1][1]-box[1][0])*(a.y0-a.y1)],
      n = Math.hypot(d[0], d[1]) || 1; segs.push([A0, [A0[0]+d[0]/n*64, A0[1]+d[1]/n*64]]);
      segs.push([[A0[0]+d[0]/n*64, A0[1]+d[1]/n*64-14], [A0[0]+d[0]/n*64+40, A0[1]+d[1]/n*64-14]]); }
    const dots = S.V.map(vx => px(vx.p));
    S.R.forEach(r=>{ const g = P.lineBox(r.a, r.b, box); if(g) dots.push(px([(g[0][0]+g[1][0])/2, (g[0][1]+g[1][1])/2])); });
    const hit = (q, w, h) => segs.some(([u,v]) => segRect(u, v, [q[0]-w/2-4, q[1]-h/2-4, q[0]+w/2+4, q[1]+h/2+4]))
      || dots.some(P0 => Math.abs(P0[0]-q[0]) < w/2+14 && Math.abs(P0[1]-q[1]) < h/2+14);
    S.R.forEach((r,i)=>{
      const g = P.lineBox(r.a, r.b, box); if(!g) return;
      const [u,v] = g.map(px), L = Math.hypot(v[0]-u[0], v[1]-u[1]) || 1;
      const nx = -(v[1]-u[1])/L, ny = (v[0]-u[0])/L, w = 34, h = 22;
      let best = null;
      for(const t of [0.82, 0.18, 0.7, 0.3, 0.9, 0.1, 0.6, 0.4]){
        for(const sgn of [1, -1]){
        const q = [u[0]+(v[0]-u[0])*t + sgn*nx*26, u[1]+(v[1]-u[1])*t + sgn*ny*26];
        if(q[0] < a.x0+w/2 || q[0] > a.x1-w/2 || q[1] < a.y1+h/2 || q[1] > a.y0-h/2) continue;
        if(!hit(q, w, h)){ best = q; break; }
        }
        if(best) break;
      }
      a.constraint(r, {});
      const q = best || [u[0]+(v[0]-u[0])*0.85 + nx*20, u[1]+(v[1]-u[1])*0.85 + ny*20];
      a.raw(P.texName(`(${i+1})`, {xMid:q[0], baseline:q[1]+7, size:16, color:P.COL.constraint, figW:a.W}));
    });
    /* the objective direction from a fixed anchor, drawn only when c is not zero */
    if(c[0] || c[1]) a.arrow(ARW, c,
      {len:64, label:'\\nabla z', dx:8, dy:-4});
    S.V.forEach(v=>{ const isOpt = S.opt.includes(v);
      a.vertex(v.p[0], v.p[1], {kind: isOpt ? 'opt' : 'plain'}); });
    /* drag handles: one ring at the middle of each constraint line */
    S.R.forEach((r,i)=>{
      const seg = P.lineBox(r.a, r.b, box); if(!seg) return;
      const m = [(seg[0][0]+seg[1][0])/2, (seg[0][1]+seg[1][1])/2];
      a.raw(`<circle class="lp-handle" data-row="${i}" cx="${a.sx(m[0]).toFixed(2)}" cy="${a.sy(m[1]).toFixed(2)}" r="11"
        fill="${P.COL.plate}" fill-opacity=".01" stroke="${P.COL.constraint}" stroke-width="2" stroke-dasharray="3 3"
        style="cursor:grab;touch-action:none" aria-label="Drag constraint ${i+1}; the slider of b${i+1} does the same"></circle>`);
    });
    return a.svg();
  }

  /* ---- the text twin: the corner table and the verdict ---- */
  function table(S){
    if(!S.V.length) return `<p class="small">The feasible region is empty, so there is no corner.</p>`;
    return `<table class="lp-table"><thead><tr><th>Corner</th><th>${T('(x_1,x_2)')}</th><th>${T('z')}</th><th>Status</th></tr></thead><tbody>${
      S.V.map((v,i)=>`<tr${S.opt.includes(v)?' class="is-opt"':''}><td>${String.fromCharCode(65+i)}</td>
        <td>${T(`(${N(v.p[0])},\\,${N(v.p[1])})`)}</td><td>${T(N(v.z))}</td>
        <td>${S.opt.includes(v) ? '&#9733; optimal' : ''}</td></tr>`).join('')}</tbody></table>`;
  }
  function verdict(S){
    const s = S.res.status;
    if(s === 'infeasible') return `<div class="note err"><span class="note-h">Infeasible</span>No point satisfies all three constraints and $x\\ge0$. Move a line until the shaded region appears.</div>`;
    if(s === 'unbounded') return `<div class="note warn"><span class="note-h">Unbounded</span>The region has no edge in the direction of $\\nabla z$, so $z$ grows without limit.</div>`;
    if(S.zero) return `<div class="note ok"><span class="note-h">Zero objective</span>With $c_1=c_2=0$ every plan gives $z=0$, so every feasible point is optimal. Raise $c_1$ or $c_2$ to see an iso-profit line.</div>`;
    if(S.opt.length > 1){ const [u,w] = S.opt;
      return `<div class="note ok"><span class="note-h">Multiple optima</span>The iso-profit line lies along the edge from $(${N(u.p[0])},${N(u.p[1])})$ to $(${N(w.p[0])},${N(w.p[1])})$. Every point of it gives $z^{*}=${N(S.res.obj)}$.</div>`; }
    const x = S.res.x;
    return `<div class="note ok"><span class="note-h">Optimal corner</span>$\\mathbf x^{*}=(${N(x[0])},${N(x[1])})$, $z^{*}=${N(S.res.obj)}$. The solver needed ${S.res.iterations} pivot${S.res.iterations===1?'':'s'}.</div>`;
  }

  function draw(root){
    const S = analyse();
    root.querySelector('.plots').innerHTML = `<div class="plot-wrap lp-plot">${figure(root, S)}</div>`;
    root.querySelector('.lab-eq').innerHTML = T(`\\max\\ z=${N(st.c[0])}x_1+${N(st.c[1])}x_2`, true);
    root.querySelector('.lp-rows').innerHTML = M(S.R.map((r,i)=>`$(${i+1})\\;\\;${rowTeX(r)}$`).join('<br>') + '<br>$x_1,\\,x_2\\ge 0$');
    root.querySelector('.lp-twin').innerHTML = M(table(S));
    root.querySelector('.derive').innerHTML = M(verdict(S));
    /* the controls show the state, whichever control changed it */
    root.querySelectorAll('[data-seg="case"]').forEach(b=>b.setAttribute('aria-pressed', String(b.dataset.val===st.k)));
    const cs = CASES[st.k];
    cs.rows.forEach((r,i)=>{
      const s = root.querySelector(`[data-v="b${i+1}"]`), n = root.querySelector(`[data-num="b${i+1}"]`);
      s.min = r.lo; s.max = r.hi; s.value = st.b[i]; n.min = r.lo; n.max = r.hi; n.value = st.b[i]; });
    ['c1','c2'].forEach((k,j)=>{ root.querySelector(`[data-v="${k}"]`).value = st.c[j];
      root.querySelector(`[data-num="${k}"]`).value = st.c[j]; });
  }

  /* one value set from a slider, a number field or a drag */
  function set(key, v){
    const cs = CASES[st.k];
    if(key[0] === 'b'){ const i = +key[1]-1, r = cs.rows[i];
      st.b[i] = Math.min(r.hi, Math.max(r.lo, Math.round(v/STEP)*STEP)); }
    else st.c[key === 'c1' ? 0 : 1] = Math.min(20, Math.max(0, Math.round(v)));
  }

  const ctrl = (k, label, lo, hi, step, v) => `<div class="ctrl"><label for="lp-${k}">${label}
      <input class="lp-num" type="number" data-num="${k}" min="${lo}" max="${hi}" step="${step}" value="${v}" aria-label="${label.replace(/\$/g,'')} exact value"></label>
      <input id="lp-${k}" type="range" data-v="${k}" min="${lo}" max="${hi}" step="${step}" value="${v}"></div>`;

  const G2 = { cases:CASES, mount(root){
    load('mix');
    root.innerHTML = M(`
      <div class="cols c-6-6" style="gap:40px">
        <div class="col stack"><div class="plots"></div>
          <p class="small lp-hint">Drag a dashed ring to move its line. The sliders and number fields do the same from the keyboard.</p></div>
        <div class="col stack">
          <div class="lp-head"><div class="lab-eq eq key" style="padding:10px 18px"></div>
            <div class="lp-rows small"></div></div>
          <div class="seg lp-case" role="group" aria-label="Starting case">${Object.entries(CASES).map(([k,c])=>
            `<button type="button" data-seg="case" data-val="${k}" aria-pressed="${k==='mix'}">${c.name}</button>`).join('')}</div>
          <div class="ctrls lp-ctrls">
            ${ctrl('b1','Line (1) $b_1$',0,5,STEP,2)}${ctrl('c1','Objective $c_1$',0,20,1,15)}
            ${ctrl('b2','Line (2) $b_2$',0,5,STEP,3)}${ctrl('c2','Objective $c_2$',0,20,1,10)}
            ${ctrl('b3','Line (3) $b_3$',1,8,STEP,4)}
          </div>
          <div class="lp-twin"></div>
          <div class="derive stack"></div>
        </div></div>`);
    root.addEventListener('input', e=>{
      const k = e.target.dataset.v || e.target.dataset.num; if(!k) return;
      if(e.target.dataset.num && e.target.value === '') return;      /* a field being cleared */
      set(k, parseFloat(e.target.value)); draw(root); });
    root.addEventListener('click', e=>{
      const b = e.target.closest('[data-seg="case"]'); if(!b) return;
      load(b.dataset.val); draw(root); });
    /* the drag: a handle follows the pointer along the normal of its line */
    root.addEventListener('pointerdown', e=>{
      const h = e.target.closest('.lp-handle'); if(!h || !AX) return;
      e.preventDefault();                                   /* the touch is taken: no slide swipe */
      const i = +h.dataset.row;
      const move = ev=>{
        /* the figure is redrawn on every move, so the svg is looked up each time */
        const svg = root.querySelector('.lp-plot svg'), m = svg && svg.getScreenCTM(); if(!m) return;
        const q = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m.inverse());
        const x = AX.o.xr[0] + (q.x-AX.x0)/(AX.x1-AX.x0)*(AX.o.xr[1]-AX.o.xr[0]);
        const y = AX.o.yr[0] + (AX.y0-q.y)/(AX.y0-AX.y1)*(AX.o.yr[1]-AX.o.yr[0]);
        const a = CASES[st.k].rows[i].a;
        set('b'+(i+1), a[0]*x + a[1]*y); draw(root); };
      const up = ()=>{ window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
      window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
    });
    draw(root);
    root.redraw = () => draw(root);
  }};

  return { G2 };
})());
