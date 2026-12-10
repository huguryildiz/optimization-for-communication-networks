/* ==========================================================================
   Module 4 laboratory.

   P4 · Phase I, Phase II and Big-M stepper — a two-variable program with
       <=, >= and = rows, a minimization or a negative right-hand side. The
       reader chooses the method (two-phase or Big-M) and steps the simplex
       method one pivot at a time: pick an entering column from those with a
       negative entry in the driving row (row -W in Phase I, row z in Phase
       II, the pair aM + b in Big-M), let the ratio test pick the leaving
       variable, and pivot. At the end of Phase I the laboratory reports
       W = 0 (start Phase II: row -W and the artificial columns go) or W > 0
       (infeasible). Big-M keeps M as a symbol; an optimal Big-M tableau with
       a positive artificial is infeasible. Four starting cases: the running
       model (an equality), the minimization of Module 2, a negative
       right-hand side and an infeasible program.

   The starting tableau comes from the course's teaching solver: LP.solve
   (two-phase) or LP.bigM, with scale:false, read from the first snapshot of
   its trace. Phase I snapshots carry only the row -W, so the row z is
   priced here from the model. Every pivot is done in exact fractions
   (PLOT.TABP.pivot), and at the end the verdict quotes the solver's own
   answer. A departed artificial is never allowed back, as in the solver.
   Size: 2 variables and at most 3 rows, far inside the solver's limits
   (30 variables, 30 constraints).

   Accessibility: every action is a button, so it works from the keyboard.
   The tableau is a real table and the path is also given as text. The
   current basic solution is a ringed dot, a basic solution that breaks a
   constraint is hollow, the optimum is a star, each with its value in a
   label. Nothing animates, so reduced motion needs no branch.
   ========================================================================== */
Object.assign(LABS, (function(){
  const T = LABS.KIT.T, M = LABS.KIT.M, GH = LABS.KIT.GH;
  const P = PLOT, TB = PLOT.TAB, TX = PLOT.TABP;
  const PHONE = () => APP.state.layout === 'phone';
  const SIGN = [{a:[-1,0], rel:'<=', b:0}, {a:[0,-1], rel:'<=', b:0}];

  /* The four starting cases. `ans` is what the laboratory states at the end
     of the most-negative path; verify/verify_m4.py re-solves each model. */
  const cases = {
    eq:  { name:'Equality', sense:'max', c:[15,10], view:[[0,4.8],[0,4.8]], ans:{x:[2,2], z:50},
           rows:[{a:[1,0], rel:'<=', b:2}, {a:[0,1], rel:'<=', b:3}, {a:[1,1], rel:'=', b:4}] },
    min: { name:'Minimization', sense:'min', c:[3,2], view:[[0,6.6],[0,5.4]], ans:{x:[0,4], z:8},
           rows:[{a:[1,1], rel:'>=', b:4}, {a:[1,3], rel:'>=', b:6}] },
    neg: { name:'Negative RHS', sense:'max', c:[2,3], view:[[0,6.6],[0,6.6]], ans:{x:[1,5], z:17},
           rows:[{a:[1,1], rel:'<=', b:6}, {a:[1,-1], rel:'<=', b:-2}, {a:[0,1], rel:'<=', b:5}] },
    inf: { name:'Infeasible', sense:'max', c:[15,10], view:[[0,6.6],[0,6.6]], ans:{status:'infeasible'},
           rows:[{a:[1,0], rel:'<=', b:2}, {a:[0,1], rel:'<=', b:3}, {a:[1,1], rel:'>=', b:6}] }
  };
  const methods = { two:'Two-phase', bigm:'Big-M' };

  /* ---- state: the case, the method, the tableaux visited, the choice ---- */
  let st = null;
  const nm = s => s.replace(/^([a-z])(\d+)$/, '$1_$2');           /* x1 -> x_1 */
  const fr = v => TB.q(String(Math.round(v)));                     /* integer data read exactly */
  function load(k, meth){
    const cs = cases[k];
    const model = {sense:cs.sense, c:cs.c, A:cs.rows.map(r => r.a), rel:cs.rows.map(r => r.rel), b:cs.rows.map(r => r.b)};
    const res = (meth === 'bigm' ? LP.bigM : LP.solve)(model, {scale:false, trace:true});
    const s0 = res.trace[0], n = s0.columns.length;
    const cut = r => r.slice(0, n).concat([r[r.length-1]]);
    const cols = s0.columns.map(nm), zl = cs.sense === 'max' ? 'z' : '-z';
    const t0 = { cols, B:s0.basis.map(nm), R:s0.tableau.map(r => r.map(fr)), zl, w:null, m:null };
    /* the row z of max z (or max -z) before any pivot: minus the costs */
    const zrow = cols.map(c => { const j = /^x_(\d+)$/.exec(c); return j ? fr((cs.sense === 'max' ? -1 : 1)*cs.c[+j[1]-1]) : fr(0); }).concat([fr(0)]);
    if(meth === 'bigm'){ t0.m = cut(s0.objectiveM).map(fr); t0.z = cut(s0.objectiveC).map(fr); }
    else { t0.w = cut(s0.objective).map(fr); t0.z = zrow; }
    st = { k, meth, res, hist:[t0], phase:[meth === 'bigm' ? 'M' : 1], moves:[], pick:null, barred:[[]] };
  }
  const cur = () => st.hist[st.hist.length-1];
  const ph = () => st.phase[st.phase.length-1];
  const barred = () => st.barred[st.barred.length-1];
  const allow = j => !barred().includes(cur().cols[j]);

  /* the point (x1, x2) of a tableau, exact; and whether an artificial is positive */
  const pointQ = t => [0,1].map(j => { const i = t.B.indexOf('x_' + (j+1)); return i < 0 ? TB.q('0') : t.R[i][t.R[i].length-1]; });
  const point = t => pointQ(t).map(a => a[0]/a[1]);
  const artPos = t => t.B.some((b, i) => /^a_/.test(b) && TB.sgn(t.R[i][t.R[i].length-1]) > 0);
  const rhs = x => x[x.length-1];
  /* the objective value in the original sense, as TeX */
  function zTeX(t){
    /* a row -z holds -z: flip its sign, the M part included */
    const flip = v => t.zl === 'z' ? v : TB.sub([0,1], v);
    if(t.m) return TX.mTeX(flip(rhs(t.m)), flip(rhs(t.z)));
    return TB.tex(flip(rhs(t.z)));
  }
  const Wq = t => TB.sub([0,1], rhs(t.w));

  /* ---- what the current state is ---- */
  function state(){
    const t = cur(), p = ph();
    if(st.pick != null){
      const r = TX.leave(t, st.pick);
      return r < 0 ? { kind:'unbounded', j:st.pick } : { kind:'picked', j:st.pick, r };
    }
    const c = TX.cand(t).filter(allow);
    if(c.length) return { kind:'choose', c };
    if(p === 1) return TB.sgn(Wq(t)) > 0 ? { kind:'infeasible' } : { kind:'phase1done' };
    if(p === 'M' && artPos(t)) return { kind:'infeasible' };
    return { kind:'optimal' };
  }

  /* one pivot with column j; a departed artificial is barred from now on */
  function pivot(j){
    const t = cur(), r = TX.leave(t, j); if(r < 0) return;
    const out = t.B[r];
    st.moves.push({ e:t.cols[j], l:out, spec:TX.spec(t, t.cols[j], out) });
    st.hist.push(TX.pivot(t, j, r)); st.phase.push(ph());
    st.barred.push(/^a_/.test(out) ? barred().concat([out]) : barred().slice());
    st.pick = null;
  }
  /* the move from Phase I to Phase II */
  function toPhase2(){
    st.moves.push({ phase2:true });
    st.hist.push(TX.drop(cur())); st.phase.push(2); st.barred.push(barred().slice()); st.pick = null;
  }
  /* one step by the rules: the picked column, or the most negative one */
  function step(){
    const S = state();
    if(S.kind === 'picked') return pivot(S.j);
    if(S.kind === 'phase1done') return toPhase2();
    if(S.kind === 'choose') return pivot(TX.best(cur(), allow));
  }

  /* The whole path of a case by the rules, without the page: every tableau
     as a spec with its phase and the pivot that follows it. verify_m4.py
     runs it through Node and rebuilds each tableau from its basis. */
  function walk(k, meth){
    load(k, meth || 'two');
    const tabs = [];
    for(let it = 0; it < 12; it++){
      const t = cur(), S = state(), p = ph();
      const spec = TX.spec(t);
      spec.ph = p;
      if(S.kind === 'choose'){ const j = TX.best(t, allow), r = TX.leave(t, j); spec.e = t.cols[j]; if(r >= 0) spec.l = t.B[r]; }
      tabs.push(spec);
      if(S.kind === 'choose' && spec.l) { step(); continue; }
      if(S.kind === 'phase1done'){ step(); continue; }
      /* `shown`: the point and the value the page prints on its last card */
      return { status:S.kind === 'choose' ? 'unbounded' : S.kind === 'phase1done' ? 'phase1done' : S.kind, tabs,
               shown:{ x:pt(t), z:zTeX(t) },
               solver:{ status:st.res.status, obj:st.res.obj, iterations:st.res.iterations } };
    }
    return { status:'limit', tabs };
  }

  /* ---- the figure ---- */
  function rowTeX(r){
    const s = r.a.map((v,j) => !v ? '' : (v<0?'-':'+') + (Math.abs(v)===1?'':Math.abs(v)) + `x_${j+1}`).join('').replace(/^\+/, '');
    return s + ({'<=':'\\le ', '>=':'\\ge ', '=':'='})[r.rel] + r.b;
  }
  function figure(root){
    const ph_ = PHONE(), gh = GH(root), cs = cases[st.k];
    const a = P.Axes({w:ph_?320:600, h:ph_?290:gh(360), xr:cs.view[0], yr:cs.view[1],
      xlabel:'x_1', ylabel:'x_2', xstep:1, ystep:1, pad:{l:ph_?40:52, r:ph_?16:28, t:24, b:44}});
    /* the feasible set: a polygon, the segment of an equality row, or nothing */
    const eqr = cs.rows.find(r => r.rel === '=');
    if(!eqr) a.region(cs.rows.concat(SIGN));
    else {
      /* the corners of the model lie on the equality line: draw from end to end */
      const pts = P.vertices(cs.rows.concat(SIGN)).map(v => v.p);
      if(pts.length >= 2){ pts.sort((p, q) => p[0]-q[0] || p[1]-q[1]); a.edge(pts[0], pts[pts.length-1], {color:P.COL.region, width:8, opacity:.55}); }
    }
    cs.rows.forEach(r => a.constraint(r, {label:rowTeX(r)}));
    /* the path so far, in the iterate role */
    const pts = st.hist.map(point);
    for(let i = 1; i < pts.length; i++)
      if(pts[i][0] !== pts[i-1][0] || pts[i][1] !== pts[i-1][1]) a.edge(pts[i-1], pts[i], {color:P.COL.iterate, width:5, opacity:.8});
    /* visited points: hollow when an artificial was positive there */
    const seen = {};
    st.hist.slice(0, -1).forEach((t, i) => { const p = pts[i], key = p.join(',');
      if(!seen[key]){ seen[key] = 1; a.vertex(p[0], p[1], {kind:artPos(t) ? 'hollow' : 'plain'}); } });
    const t = cur(), p = pts[pts.length-1], S = state();
    const lbl = ph() === 1 ? `W=${TB.tex(Wq(t))}` : (S.kind === 'optimal' ? 'z^{*}=' : 'z=') + zTeX(t);
    a.vertex(p[0], p[1], {kind:S.kind === 'optimal' ? 'opt' : 'current', label:lbl});
    return a.svg();
  }

  /* a point as TeX, from its exact coordinates */
  const pt = t => `(${pointQ(t).map(TB.tex).join(',\\,')})`;

  /* the verdict: one card that says what the last move did and what is next */
  function verdict(){
    const t = cur(), S = state(), last = st.moves[st.moves.length-1];
    const card = (kind, head, html) => `<div class="note ${kind}"><span class="note-h">${head}</span>${html}</div>`;
    let pre = '';
    if(last && last.phase2) pre = 'Row $-W$ and the artificial columns are gone. ';
    else if(last) pre = `$${last.e}$ entered and $${last.l}$ left: now at $${pt(t)}$. `;
    const drive = ph() === 1 ? 'row $-W$' : ph() === 2 ? 'row $' + t.zl + '$' : 'row $0$, $M$ part first';
    if(S.kind === 'choose')
      return card('def', ph() === 1 ? 'Phase I' : ph() === 2 ? 'Phase II' : 'Big-M', pre + `Pick an entering variable: a negative entry of ${drive}.`);
    if(S.kind === 'picked'){
      const x = TX.ratios(t, S.j)[S.r];
      return card('def', 'Ratio test', `$${t.cols[S.j]}$ enters. The smallest ratio is $${TB.tex(x.v)}$, in the row of $${t.B[S.r]}$, so $${t.B[S.r]}$ leaves. The pivot element is $${TB.tex(x.a)}$.`);
    }
    if(S.kind === 'unbounded')
      return card('warn', 'Unbounded', `Column $${t.cols[S.j]}$ has no positive entry, so no row limits it.`);
    if(S.kind === 'phase1done')
      return card('ok', 'End of Phase I', pre + `Row $-W$ has no negative entry and $W=0$. The point $${pt(t)}$ is feasible. Step on to start Phase II.`);
    const r = st.res;
    if(S.kind === 'infeasible'){
      const why = ph() === 1 ? `Phase I is optimal with $W=${TB.tex(Wq(t))}>0$.` : 'The tableau is optimal, but an artificial is basic at a positive level.';
      return card('warn', 'Infeasible', `${pre}${why} No point meets every constraint. The teaching solver reports ${r.status}.`);
    }
    const zs = r.status === 'optimal' ? TB.tex(TB.q(String(Math.round(r.obj*1e6)) + '/1000000')) : r.status;
    const back = t.zl === '-z' ? ` Row $-z$ has RHS $${TB.tex(rhs(t.z))}$, so $z^{*}=${zTeX(t)}$.` : '';
    return card('ok', 'Optimal', `${pre}No entry of ${drive} is negative: $\\mathbf x^{*}=${pt(t)}$, $z^{*}=${zTeX(t)}$.${back} The teaching solver gives $z^{*}=${zs}$ in ${r.iterations} pivot${r.iterations===1?'':'s'}.`);
  }

  /* the buttons: one per column that may enter, then Pivot, Step, Undo */
  function buttons(){
    const t = cur(), S = state();
    const list = S.kind === 'choose' || S.kind === 'picked' || S.kind === 'unbounded' ? TX.cand(t).filter(allow) : [];
    const val = j => ph() === 1 ? TB.tex(t.w[j]) : t.m ? TX.mTeX(t.m[j], t.z[j]) : TB.tex(t.z[j]);
    const enter = list.map(j => `<button type="button" data-opt="${t.cols[j]}" aria-pressed="${st.pick===j}">$${t.cols[j]}$ enters <span class="s3-rc">$(${val(j)})$</span></button>`).join('');
    const canStep = ['choose','picked','phase1done'].includes(S.kind);
    const stepTxt = S.kind === 'phase1done' ? 'Start Phase II' : 'Step by the most-negative rule';
    return `<div class="seg p4-enter" role="group" aria-label="Entering variable">${enter || '<span class="small">No column may enter.</span>'}</div>
      <div class="p4-acts">
        ${S.kind === 'picked' ? '<button type="button" class="btn primary" data-opt="pivot">Pivot</button>' : ''}
        ${canStep ? `<button type="button" class="btn" data-nav="1">${stepTxt}</button>` : ''}
        ${st.moves.length ? '<button type="button" class="btn" data-nav="-1">Undo</button>' : ''}</div>`;
  }

  function draw(root){
    const t = cur(), S = state(), cs = cases[st.k];
    const e = S.kind === 'picked' || S.kind === 'unbounded' ? t.cols[S.j] : null, l = S.kind === 'picked' ? t.B[S.r] : null;
    root.querySelector('.plots').innerHTML = `<div class="plot-wrap p4-plot">${figure(root)}</div>`;
    const lin = cs.c.map((v,j)=>`${v===1?'':v}x_${j+1}`).join('+');
    root.querySelector('.lab-eq').innerHTML = T(`\\${cs.sense}\\ z=${lin}`, true);
    root.querySelector('.p4-rows').innerHTML = M(cs.rows.map(r => `$${rowTeX(r)}$`).join('<br>'));
    root.querySelector('.p4-tab').innerHTML = M(TX.html(TX.spec(t, e, l), {label:'Current tableau'}));
    root.querySelector('.p4-btns').innerHTML = M(buttons());
    /* the row operations of the last pivot, as a computed equation */
    const last = [...st.moves].reverse().find(m => !m.phase2);
    root.querySelector('.p4-ops').innerHTML = `<div class="eq p4-opsbox"><div class="eq-label">Row operations · last pivot</div>${last
      ? T(TX.opsTeX(last.spec), true) : M('<p class="small">No pivot yet. The row operations of each pivot appear here.</p>')}</div>`;
    root.querySelector('.derive').innerHTML = M(verdict());
    /* the path as text: the twin of the figure */
    root.querySelector('.p4-path').innerHTML = M('Path: ' + st.hist.map((h, i) => `$${pt(h)}$` + (st.phase[i] === 1 ? ` ($W=${TB.tex(Wq(h))}$)` : ` ($z=${zTeX(h)}$)`)).join(' → ')
      + `. Basis now: $\\{${t.B.join(',')}\\}$.`);
    root.querySelectorAll('[data-seg="case"]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.val === st.k)));
    root.querySelectorAll('[data-seg="method"]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.val === st.meth)));
  }

  const P4 = { cases, walk, mount(root){
    load('eq', 'two');
    root.innerHTML = M(`
      <div class="cols c-6-6" style="gap:40px">
        <div class="col stack"><div class="plots"></div>
          <p class="small p4-path"></p>
          <div class="p4-ops"></div></div>
        <div class="col stack">
          <div class="lp-head"><div class="lab-eq eq key" style="padding:10px 18px"></div>
            <div class="p4-rows small"></div></div>
          <div class="seg lp-case" role="group" aria-label="Starting case">${Object.entries(cases).map(([k,c]) =>
            `<button type="button" data-seg="case" data-val="${k}" aria-pressed="${k==='eq'}">${c.name}</button>`).join('')}</div>
          <div class="seg lp-case" role="group" aria-label="Method">${Object.entries(methods).map(([k,c]) =>
            `<button type="button" data-seg="method" data-val="${k}" aria-pressed="${k==='two'}">${c}</button>`).join('')}</div>
          <div class="p4-tab"></div>
          <div class="p4-btns"></div>
          <div class="derive stack"></div>
        </div></div>`);
    root.addEventListener('click', ev => {
      const c = ev.target.closest('[data-seg]');
      if(c){ load(c.dataset.seg === 'case' ? c.dataset.val : st.k, c.dataset.seg === 'method' ? c.dataset.val : st.meth); draw(root); return; }
      const o = ev.target.closest('[data-opt]');
      if(o){ const t = cur();
        if(o.dataset.opt === 'pivot'){ if(st.pick != null) pivot(st.pick); }
        else { const j = t.cols.indexOf(o.dataset.opt); st.pick = st.pick === j ? null : j; }
        draw(root); return; }
      const n = ev.target.closest('[data-nav]');
      if(n){
        if(n.dataset.nav === '1') step();
        else if(st.moves.length){ st.hist.pop(); st.phase.pop(); st.barred.pop(); st.moves.pop(); st.pick = null; }
        draw(root); }
    });
    draw(root);
    root.redraw = () => draw(root);
  }};

  return { P4 };
})());
