/* ==========================================================================
   Module 3 laboratory.

   S3 · Simplex stepper — a two-variable program max c1 x1 + c2 x2 with two or
       three <= constraints and x >= 0. The reader picks the entering
       variable from the columns with a negative entry in the objective row.
       The minimum-ratio test then picks the leaving variable, the Pivot
       button pivots the tableau, and the path of corners is drawn on the
       feasible region. At an optimum with a zero entry under a nonbasic
       column, that column may enter too: it moves along the optimal edge.
       Four starting cases: the traffic-mix model, a degenerate corner, an
       unbounded program and multiple optima.

   The starting tableau comes from the course's teaching solver, LP.solve
   (build/src/41_lp.js) with scale:false, read from the first snapshot of its
   trace. The solver only follows its own rule, so the reader's pivots are
   done here in exact fractions (PLOT.TAB.pivot). Ties in the ratio test go
   to the basic variable with the smallest column index, as in the solver.
   At the optimum the verdict compares z with the solver's own answer.
   Size: 2 variables and at most 3 constraints, inside the solver's limits
   (30 variables, 30 constraints).

   Accessibility: every action is a button, so it works from the keyboard.
   The tableau is a real table, and the path is also given as text. The
   current corner is a ringed dot and the optimum a star, each with its
   name in a label; the entering column, leaving row and pivot carry the
   tags in, out and min. Nothing animates, so reduced motion needs no
   branch.
   ========================================================================== */
Object.assign(LABS, (function(){
  const T = LABS.KIT.T, M = LABS.KIT.M, GH = LABS.KIT.GH;
  const P = PLOT, TB = PLOT.TAB;
  const PHONE = () => APP.state.layout === 'phone';

  /* The four starting cases. `ans` is what the laboratory states at the end
     of the most-negative path; verify/verify_m3.py re-solves each model. */
  const MIXR = [{a:[1,0], rel:'<=', b:2}, {a:[0,1], rel:'<=', b:3}, {a:[1,1], rel:'<=', b:4}];
  const cases = {
    mix: { name:'Traffic mix', c:[15,10], rows:MIXR, view:[[0,4.8],[0,4.8]], ans:{x:[2,2], z:50} },
    deg: { name:'Degenerate', c:[15,10], view:[[0,4.8],[0,4.8]], ans:{x:[1,3], z:45},
           rows:[{a:[1,0], rel:'<=', b:2}, {a:[0,1], rel:'<=', b:3}, {a:[3,1], rel:'<=', b:6}] },
    unb: { name:'Unbounded', c:[1,1], view:[[0,5],[0,4]], ans:{status:'unbounded'},
           rows:[{a:[-1,1], rel:'<=', b:1}, {a:[1,-2], rel:'<=', b:2}] },
    tie: { name:'Multiple optima', c:[10,10], rows:MIXR, view:[[0,4.8],[0,4.8]], ans:{xs:[[1,3],[2,2]], z:40} }
  };
  const SIGN = [{a:[-1,0], rel:'<=', b:0}, {a:[0,-1], rel:'<=', b:0}];

  /* ---- state: the case, the tableaux visited, the chosen entering column ---- */
  let st = null;
  const solverName = s => s.replace(/^([a-z])(\d+)$/, '$1_$2');       /* x1 -> x_1 */
  function load(k){
    const cs = cases[k];
    const res = LP.solve({sense:'max', c:cs.c, A:cs.rows.map(r=>r.a), rel:cs.rows.map(r=>r.rel), b:cs.rows.map(r=>r.b)},
                         {scale:false, trace:true});
    const s0 = res.trace[0], n = s0.columns.length;
    /* the first snapshot holds integer data: read it as exact fractions */
    const fr = v => TB.q(String(Math.round(v)));
    const t0 = { cols:s0.columns.map(solverName), B:s0.basis.map(solverName),
      z:s0.objective.map(fr), R:s0.tableau.map(r=>r.map(fr)) };
    if(t0.z.length !== n + 1) t0.z = t0.z.slice(0, n).concat([t0.z[t0.z.length-1]]);
    st = { k, res, hist:[t0], moves:[], pick:null };
  }
  const cur = () => st.hist[st.hist.length-1];

  /* the corner of a tableau: x_j is its RHS where basic, else 0 */
  function cornerQ(t){
    return [0,1].map(j => { const i = t.B.indexOf(t.cols[j]); return i < 0 ? TB.q('0') : t.R[i][t.R[i].length-1]; });
  }
  const corner = t => cornerQ(t).map(a => a[0]/a[1]);
  const num = a => a[0]/a[1];
  const zval = t => t.z[t.z.length-1];
  /* columns that may enter: a negative entry in row 0; at an optimum, a
     nonbasic column with a zero entry (an alternative optimum) */
  function candidates(t){
    const neg = t.cols.map((c,j)=>j).filter(j => TB.sgn(t.z[j]) < 0);
    if(neg.length) return { neg, alt:[] };
    return { neg:[], alt:t.cols.map((c,j)=>j).filter(j => TB.sgn(t.z[j]) === 0 && !t.B.includes(t.cols[j])) };
  }
  /* the ratio test on column j: the row with the smallest ratio, ties to the
     smallest column index of the basic variable; -1 when no entry is positive */
  function leave(t, j){
    let r = -1;
    t.R.forEach((row, i) => {
      if(TB.sgn(row[j]) <= 0) return;
      if(r < 0){ r = i; return; }
      const d = TB.cmp(TB.div(row[row.length-1], row[j]), TB.div(t.R[r][t.R[r].length-1], t.R[r][j]));
      if(d < 0 || (d === 0 && t.cols.indexOf(t.B[i]) < t.cols.indexOf(t.B[r]))) r = i;
    });
    return r;
  }
  /* the most-negative rule, ties to the smallest column index */
  function dantzig(t){
    const c = candidates(t).neg;
    return c.length ? c.reduce((a, j) => TB.cmp(t.z[j], t.z[a]) < 0 ? j : a, c[0]) : -1;
  }
  /* as a string spec, for the table and the row operations */
  const specOf = (t, e, l) => TB.spec(t, e, l);

  /* The whole most-negative path of a case, without the page: the bases,
     corners and z values it visits and how it ends. verify_m3.py runs it
     through Node and compares it with its own exact simplex. */
  function walk(k){
    load(k);
    const out = [];
    for(let it = 0; it < 12; it++){
      const t = cur(), j = dantzig(t);
      out.push({ B:t.B.slice(), x:cornerQ(t).map(TB.str), z:TB.str(zval(t)) });
      if(j < 0) return { status:'optimal', path:out };
      const r = leave(t, j);
      if(r < 0) return { status:'unbounded', path:out, enter:t.cols[j] };
      st.hist.push(TB.pivot(t, j, r));
    }
    return { status:'limit', path:out };
  }

  /* ---- the figure ---- */
  function figure(root){
    const ph = PHONE(), gh = GH(root), cs = cases[st.k];
    const a = P.Axes({w:ph?320:600, h:ph?290:gh(360), xr:cs.view[0], yr:cs.view[1],
      xlabel:'x_1', ylabel:'x_2', xstep:1, ystep:1, pad:{l:ph?40:52, r:ph?16:28, t:24, b:44}});
    a.region(cs.rows.concat(SIGN));
    cs.rows.forEach(r => a.constraint(r, {label:rowTeX(r)}));
    /* the path so far, in the iterate role */
    const pts = st.hist.map(corner);
    for(let i = 1; i < pts.length; i++){
      if(pts[i][0] !== pts[i-1][0] || pts[i][1] !== pts[i-1][1]) a.edge(pts[i-1], pts[i], {color:P.COL.iterate, width:5, opacity:.8});
    }
    /* visited corners, then the current one */
    const seen = {};
    pts.slice(0, -1).forEach(p => { const key = p.join(','); if(!seen[key]){ seen[key] = 1; a.vertex(p[0], p[1], {}); } });
    const t = cur(), p = pts[pts.length-1], S = state();
    if(S.kind === 'unbounded'){
      const d = ray(t, S.j);
      a.arrow(p, d, {len:90, label:'z\\to\\infty', color:P.COL.objective});
    }
    const lbl = `z=${TB.tex(zval(t))}`;
    a.vertex(p[0], p[1], {kind: S.kind === 'optimal' ? 'opt' : 'current', label: S.kind === 'optimal' ? `z^{*}=${TB.tex(zval(t))}` : lbl});
    return a.svg();
  }
  /* the direction the corner moves when column j grows: basic x_k falls by
     its column entry; x_j itself grows by one */
  function ray(t, j){
    return [0,1].map(k => { if(j === k) return 1; const i = t.B.indexOf(t.cols[k]); return i < 0 ? 0 : -num(t.R[i][j]); });
  }

  /* ---- what the current state is ---- */
  function state(){
    const t = cur(), c = candidates(t);
    if(st.pick != null){
      const r = leave(t, st.pick);
      return r < 0 ? { kind:'unbounded', j:st.pick } : { kind:'picked', j:st.pick, r };
    }
    if(c.neg.length) return { kind:'choose', c };
    return { kind:'optimal', c };
  }

  /* a corner as TeX, from its exact coordinates */
  const pt = t => `(${cornerQ(t).map(TB.tex).join(',\\,')})`;

  /* the verdict: one card, which says what the last pivot did and what
     to do next */
  function verdict(){
    const t = cur(), S = state();
    const last = st.moves[st.moves.length-1];
    let pre = '', degen = false;
    if(last){
      const h0 = st.hist[st.hist.length-2], a = corner(h0), b = corner(t);
      degen = a[0] === b[0] && a[1] === b[1];
      pre = degen
        ? `$${last.e}$ entered and $${last.l}$ left, so the basis changed. The ratio was $0$, so the corner stayed at $${pt(t)}$ and $z$ stayed $${TB.tex(zval(t))}$. `
        : `$${last.e}$ entered and $${last.l}$ left: $${pt(h0)}\\to${pt(t)}$. `;
    }
    const card = (kind, head, html) => `<div class="note ${kind}"><span class="note-h">${head}</span>${html}</div>`;
    if(S.kind === 'choose')
      return card(degen ? 'warn' : 'def', degen ? 'Degenerate pivot' : 'Choose', pre + 'Pick an entering variable: a column with a negative entry in row $0$.');
    if(S.kind === 'picked'){
      const x = TB.ratios(specOf(t, t.cols[S.j], t.B[S.r]))[S.r];
      return card('def', 'Ratio test', `$${t.cols[S.j]}$ enters. The smallest ratio is $${TB.tex(x.v)}$, in the row of $${t.B[S.r]}$, so $${t.B[S.r]}$ leaves. The pivot element is $${TB.tex(x.a)}$.`);
    }
    if(S.kind === 'unbounded')
      return card('warn', 'Unbounded', `Column $${t.cols[S.j]}$ has no positive entry, so no basic variable limits it. $z$ grows without limit along the arrow.`);
    /* optimal: the teaching solver's own answer is quoted beside the tableau's */
    const r = st.res, zs = r.status === 'optimal' ? TB.tex(TB.q(String(Math.round(r.obj*1e6)) + '/1000000')) : r.status;
    const alt = S.c.alt.length ? ` Nonbasic $${t.cols[S.c.alt[0]]}$ has $0$ in row $0$: entering it reaches another optimal corner.` : '';
    return card('ok', 'Optimal', `No entry of row $0$ is negative: $\\mathbf x^{*}=${pt(t)}$, $z^{*}=${TB.tex(zval(t))}$.${alt} The teaching solver gives $z^{*}=${zs}$ in ${r.iterations} pivot${r.iterations===1?'':'s'}.`);
  }

  /* the buttons: one per column that may enter, then Pivot, Step, Undo */
  function buttons(){
    const t = cur(), S = state(), c = candidates(t);
    const list = c.neg.length ? c.neg : c.alt;
    const enter = list.map(j => `<button type="button" data-opt="${t.cols[j]}" aria-pressed="${st.pick===j}">$${t.cols[j]}$ enters <span class="s3-rc">$(${TB.tex(t.z[j])})$</span></button>`).join('');
    const canPivot = S.kind === 'picked';
    const canStep = c.neg.length > 0 && S.kind !== 'unbounded';
    return `<div class="seg s3-enter" role="group" aria-label="Entering variable">${enter || '<span class="small">No column may enter.</span>'}</div>
      <div class="s3-acts">
        ${canPivot ? '<button type="button" class="btn primary" data-opt="pivot">Pivot</button>' : ''}
        ${canStep ? '<button type="button" class="btn" data-nav="1">Step by the most-negative rule</button>' : ''}
        ${st.moves.length ? '<button type="button" class="btn" data-nav="-1">Undo</button>' : ''}</div>`;
  }

  function draw(root){
    const t = cur(), S = state(), cs = cases[st.k];
    const e = S.kind === 'picked' || S.kind === 'unbounded' ? t.cols[S.j] : null, l = S.kind === 'picked' ? t.B[S.r] : null;
    root.querySelector('.plots').innerHTML = `<div class="plot-wrap s3-plot">${figure(root)}</div>`;
    const lin = cs.c.map((v,j)=>`${v===1?'':v}x_${j+1}`).join('+');
    root.querySelector('.lab-eq').innerHTML = T(`\\max\\ z=${lin}`, true);
    root.querySelector('.s3-rows').innerHTML = M(cs.rows.map(r=>`$${rowTeX(r)}$`).join('<br>'));
    root.querySelector('.s3-tab').innerHTML = M(TB.html(specOf(t, e, l), {label:'Current simplex tableau'}));
    root.querySelector('.s3-btns').innerHTML = M(buttons());
    /* the row operations of the last pivot, as a computed equation */
    const last = st.moves[st.moves.length-1];
    root.querySelector('.s3-ops').innerHTML = `<div class="eq s3-opsbox"><div class="eq-label">Row operations · last pivot</div>${last
      ? T(TB.opsTeX(last.spec), true) : M('<p class="small">No pivot yet. The row operations of each pivot appear here.</p>')}</div>`;
    root.querySelector('.derive').innerHTML = M(verdict());
    /* the path as text: the twin of the figure */
    root.querySelector('.s3-path').innerHTML = M('Path: ' + st.hist.map(h => `$${pt(h)}$, $z=${TB.tex(zval(h))}$`).join(' → ')
      + `. Basis now: $\\{${t.B.join(',')}\\}$.`);
    root.querySelectorAll('[data-seg="case"]').forEach(b=>b.setAttribute('aria-pressed', String(b.dataset.val===st.k)));
  }
  function rowTeX(r){
    const s = r.a.map((v,j)=>!v ? '' : (v<0?'-':'+') + (Math.abs(v)===1?'':Math.abs(v)) + `x_${j+1}`).join('').replace(/^\+/, '');
    return s + '\\le ' + r.b;
  }

  /* one pivot with the chosen column */
  function pivot(j){
    const t = cur(), r = leave(t, j); if(r < 0) return;
    st.moves.push({ e:t.cols[j], l:t.B[r], spec:specOf(t, t.cols[j], t.B[r]) });
    st.hist.push(TB.pivot(t, j, r)); st.pick = null;
  }

  const S3 = { cases, walk, mount(root){
    load('mix');
    root.innerHTML = M(`
      <div class="cols c-6-6" style="gap:40px">
        <div class="col stack"><div class="plots"></div>
          <p class="small s3-path"></p>
          <div class="s3-ops"></div></div>
        <div class="col stack">
          <div class="lp-head"><div class="lab-eq eq key" style="padding:10px 18px"></div>
            <div class="s3-rows small"></div></div>
          <div class="seg lp-case" role="group" aria-label="Starting case">${Object.entries(cases).map(([k,c])=>
            `<button type="button" data-seg="case" data-val="${k}" aria-pressed="${k==='mix'}">${c.name}</button>`).join('')}</div>
          <div class="s3-tab"></div>
          <div class="s3-btns"></div>
          <div class="derive stack"></div>
        </div></div>`);
    root.addEventListener('click', e=>{
      const c = e.target.closest('[data-seg="case"]');
      if(c){ load(c.dataset.val); draw(root); return; }
      const o = e.target.closest('[data-opt]');
      if(o){ const t = cur();
        if(o.dataset.opt === 'pivot'){ if(st.pick != null) pivot(st.pick); }
        else { const j = t.cols.indexOf(o.dataset.opt); st.pick = st.pick === j ? null : j; }
        draw(root); return; }
      const n = e.target.closest('[data-nav]');
      if(n){
        if(n.dataset.nav === '1'){ const j = st.pick != null ? st.pick : dantzig(cur());
          if(j >= 0 && leave(cur(), j) >= 0) pivot(j); else st.pick = j >= 0 ? j : null; }
        else if(st.moves.length){ st.hist.pop(); st.moves.pop(); st.pick = null; }
        draw(root); }
    });
    draw(root);
    root.redraw = () => draw(root);
  }};

  return { S3 };
})());
