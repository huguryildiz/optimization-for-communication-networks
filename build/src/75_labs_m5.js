/* ==========================================================================
   Module 5 laboratories.

   D5 · Branch-and-bound explorer (Dakin). A two-variable integer or
       mixed-integer program max c1 x1 + c2 x2 with two or three rows. The
       tree grows one solved node at a time under the chosen node selection
       (depth-first, breadth-first, best-first) and branching rule (first
       fractional variable, or the most fractional one). The tree comes from
       the course's teaching solver, LP.branchAndBound (build/src/41_lp.js),
       called with lp:{scale:false}; its trace gives every node's bounds, LP
       optimum, prune reason and the incumbent after it. The current node's
       region is drawn with the integer lattice and the added bounds.
       Size: 2 variables, at most 3 rows, 2 integer variables.

   B5 · Balas enumeration. A binary program already in Balas form (minimize,
       >= rows, costs in non-decreasing order), 5 variables and 3 rows. The
       laboratory runs the additive algorithm as the slides teach it:
       variables fixed in index order, a 1-child bounded by the cost of its
       ones, a 0-child by that cost plus c_{N+1}, the tests bound, feasible,
       impossible in that order, depth-first with the smaller bound first.
       The teaching solver's LP.balas uses a different branching rule
       (first helpful variable), so its tree is not the taught one; it is
       quoted only for the optimum. Size: 5 binaries, 3 rows.

   verify/verify_m5.py checks every preset: the solver's tree node by node
   against SciPy and an independent Dakin implementation, and the Balas
   tree against an independent Python implementation of the taught rules
   and full enumeration.

   Accessibility: every action is a button (Step, Back, Finish, Reset and
   the segmented choices). The tree is also a table (the node table under a
   disclosure). A pruned node is dashed and crossed with its reason in text,
   the incumbent carries a star, the current node a ring. Nothing animates.
   ========================================================================== */
Object.assign(LABS, (function(){
  const T = LABS.KIT.T, M = LABS.KIT.M, GH = LABS.KIT.GH;
  const P = PLOT;
  const PHONE = () => APP.state.layout === 'phone';
  const SIGN = [{a:[-1,0], rel:'<=', b:0}, {a:[0,-1], rel:'<=', b:0}];
  /* a number as the laboratory prints it */
  const F = v => { const r = Math.round(v*1000)/1000; return Object.is(r, -0) ? '0' : String(r); };
  const card = (kind, head, html) => `<div class="note ${kind}"><span class="note-h">${head}</span>${html}</div>`;
  const rowTeX = (a, rel, b) => a.map((v, j) => !v ? '' : (v < 0 ? '-' : '+') + (Math.abs(v) === 1 ? '' : Math.abs(v)) + `x_{${j+1}}`)
    .join('').replace(/^\+/, '') + (rel === '<=' ? '\\le ' : rel === '>=' ? '\\ge ' : '=') + b;
  const linTeX = c => c.map((v, j) => !v ? '' : (v < 0 ? '-' : '+') + (Math.abs(v) === 1 ? '' : Math.abs(v)) + `x_{${j+1}}`).join('').replace(/^\+/, '');
  const table = (head, rows) => `<div class="tab-scroll"><table class="tableau sm m5-tab"><thead><tr>${
    head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${
    rows.map(r => `<tr>${r.map((c, i) => i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;

  /* ====================================================================
     D5 — Dakin explorer
     ==================================================================== */
  const presets = {
    plan:  { name:'First plan', view:[[0,5.5],[0,7]], lab:[[3.0,5.5],[1.1,6.5]], ans:{x:[4,2], z:26},
             model:{sense:'max', c:[5,3], cons:[{a:[6,2], rel:'<=', b:28}, {a:[2,2], rel:'<=', b:13}], int:[true,true]} },
    tight: { name:'Second plan', view:[[0,4.2],[0,3.6]], lab:[[0.15,3.45],[2.85,0.5]], ans:{x:[2,2], z:30},
             model:{sense:'max', c:[9,6], cons:[{a:[2,5], rel:'<=', b:16}, {a:[4,2], rel:'<=', b:12}], int:[true,true]} },
    mixed: { name:'Only $x_1$ integer', view:[[0,5.5],[0,7]], lab:[[3.0,5.5],[1.1,6.5]], ans:{x:[4,2], z:26},
             model:{sense:'max', c:[5,3], cons:[{a:[6,2], rel:'<=', b:28}, {a:[2,2], rel:'<=', b:13}], int:[true,false]} },
    none:  { name:'No integer plan', view:[[0,1.6],[0,4]], lab:[[0.29,0.45],[0.765,0.45],[1.12,2.75]], ans:{status:'infeasible'},
             model:{sense:'max', c:[1,2], cons:[{a:[4,0], rel:'>=', b:1}, {a:[4,0], rel:'<=', b:3}, {a:[2,2], rel:'<=', b:7}], int:[true,true]} }
  };
  const SEL = { dfs:'Depth-first', bfs:'Breadth-first', best:'Best-first' };
  const RULE = { first:'First fractional', most:'Most fractional' };

  /* the whole search of one preset under one policy and rule */
  function search(k, sel, rule){
    const m = presets[k].model;
    return LP.branchAndBound({sense:m.sense, c:m.c, A:m.cons.map(r => r.a), rel:m.cons.map(r => r.rel), b:m.cons.map(r => r.b), int:m.int},
      {nodeSelection:sel, branchRule:rule, lp:{scale:false}});
  }
  /* the tree as plain data, for verify_m5.py: parent, branch, z, x, prune */
  function trace(k, sel, rule){
    const r = search(k, sel, rule);
    return { status:r.status, obj:r.obj, x:r.x, nodes:r.nodes.map(n => ({id:n.id, parent:n.parent,
      branch:n.branch ? [n.branch['var'], n.branch.dir, n.branch.dir === '<=' ? Math.floor(n.branch.value) : Math.ceil(n.branch.value)] : null,
      lpStatus:n.lpStatus, z:n.lpObj, x:n.x, prune:n.prune, v:n.branchedOn, inc:n.incumbentAfter})) };
  }

  let D = null;   /* {k, sel, rule, res, s} */
  function dload(k, sel, rule){ D = { k, sel, rule, res:search(k, sel, rule), s:1 }; }
  const dn = () => D.res.nodes;
  /* the incumbent value and node before node i is solved */
  const incBefore = i => i > 0 ? dn()[i-1].incumbentAfter : null;
  const incNode = s => { let best = null; dn().slice(0, s).forEach(n => { if(n.prune === 'integral' && (best === null || n.lpObj > best.lpObj)) best = n; }); return best; };
  const brT = b => `x_{${b['var']+1}}${b.dir === '<=' ? '\\le' : '\\ge'} ${b.dir === '<=' ? Math.floor(b.value) : Math.ceil(b.value)}`;
  const ptT = x => `(${F(x[0])},\\,${F(x[1])})`;
  const reasonT = n => n.prune === 'bound' ? `${F(n.lpObj)}\\le ${F(incBefore(n.id))}` : n.prune === 'infeasible' ? '\\text{infeasible}' : '\\text{integral}';

  function dtree(root){
    const ph = PHONE(), gh = GH(root), s = D.s, inc = incNode(s);
    /* the height follows the depth of the whole search, so the layout does not jump between steps */
    const dep = n => n.parent == null ? 0 : 1 + dep(dn()[n.parent]), Dd = Math.max(1, ...dn().map(dep));
    return P.tree({w:ph ? 420 : 600, h:ph ? 110 + 84*Dd : 96 + 76*Dd, bw:112, bh:48, fs:14,
      /* solved nodes, and the open ones (created, not yet solved) as dotted boxes */
      nodes:dn().filter(n => n.id < s || (n.parent != null && n.parent < s)).map(n => n.id >= s ? {id:n.id, parent:n.parent, dim:true} : {id:n.id, parent:n.parent,
        /* a box names its added bound and its LP value; the point is on the region plot */
        lines:[n.branch ? `${n.id}:\\ ${brT(n.branch)}` : `${n.id}:\\ \\text{root}`, n.lpStatus === 'optimal' ? `z=${F(n.lpObj)}` : '\\text{empty}'], pruned:!!n.prune && !(inc && inc.id === n.id), reason:n.prune && !(inc && inc.id === n.id) ? reasonT(n) : null,
        star:inc && inc.id === n.id, ring:n.id === s - 1}),
      aria:'Branch-and-bound tree: solved nodes boxed, open nodes dotted'});
  }
  /* the region of the current node: the base region, the node's part, its
     added bounds dashed, the integer points, its LP optimum and the incumbent */
  function dregion(root){
    const ph = PHONE(), gh = GH(root), pr = presets[D.k], m = pr.model, n = dn()[D.s - 1];
    const a = P.Axes({w:ph ? 420 : 600, h:ph ? 300 : gh(230), xr:pr.view[0], yr:pr.view[1], xlabel:'x_1', ylabel:'x_2', xstep:1, ystep:1,
      pad:{l:ph ? 40 : 52, r:ph ? 16 : 28, t:22, b:44}});
    const rows = [];
    [0,1].forEach(j => {
      const e = j ? [0,1] : [1,0];
      if(n.bounds.lb[j] > 0) rows.push({a:e, rel:'>=', b:n.bounds.lb[j]});
      if(isFinite(n.bounds.ub[j])) rows.push({a:e, rel:'<=', b:n.bounds.ub[j]});
    });
    a.region(m.cons.concat(SIGN));
    if(rows.length) a.region(m.cons.concat(SIGN, rows));
    const inc = incNode(D.s);
    /* the boxes of the fixed row labels (px), so no hollow lattice point sits under a label */
    const lbox = m.cons.map((c, i) => { const x = a.sx(pr.lab[i][0]) + 6, y = a.sy(pr.lab[i][1]);
      return [x - 6, y - 20, x + rowTeX(c.a, c.rel, c.b).replace(/\\[a-z]+|[{}_^]/g, '').length*9 + 8, y + 8]; });
    const under = (X, Y) => lbox.some(q => X > q[0] && X < q[2] && Y > q[1] && Y < q[3]);
    for(let i = 0; i <= pr.view[0][1]; i++) for(let j = 0; j <= pr.view[1][1]; j++){
      const ok = P.satisfies(m.cons.concat(SIGN), [i, j]);
      if(!ok && under(a.sx(i), a.sy(j))) continue;
      a.raw(`<circle cx="${a.sx(i).toFixed(2)}" cy="${a.sy(j).toFixed(2)}" r="3.2" fill="${ok ? P.COL.ink : 'none'}" stroke="${P.COL.muted}" stroke-width="1.4"/>`);
      a.dot(a.sx(i), a.sy(j), 5);
    }
    /* each row is labelled at a point chosen for its preset, clear of the other lines */
    m.cons.forEach((c, i) => a.constraint(c, {label:rowTeX(c.a, c.rel, c.b), at:pr.lab[i], dx:6, dy:0, fixed:true}));
    rows.forEach(r => a.constraint(r, {color:P.COL.cut, dash:'8 6', label:rowTeX(r.a, r.rel, r.b)}));
    if(inc) a.vertex(inc.x[0], inc.x[1], {kind:'opt', label:`z=${F(inc.lpObj)}`});
    if(n.lpStatus === 'optimal' && !(inc && inc.id === n.id)) a.vertex(n.x[0], n.x[1], {kind:'current'});  /* ringed; its point is stated in the verdict card */
    return a.svg();
  }
  /* what the current node did, in one card */
  function dverdict(){
    const n = dn()[D.s - 1], done = D.s === dn().length, r = D.res;
    const head = n.branch ? `Node $${n.id}$ adds $${brT(n.branch)}$. ` : 'The root has no added bound. ';
    let html, kind = 'def', h = `Node ${n.id}`;
    if(n.lpStatus !== 'optimal') html = head + 'Its relaxation has no feasible point: <b>pruned, infeasible</b>.';
    else {
      html = head + `Its relaxation gives $${ptT(n.x)}$, $z=${F(n.lpObj)}$. `;
      if(n.prune === 'bound') html += `It is not better than the incumbent $${F(incBefore(n.id))}$: <b>pruned by bound</b>.`;
      else if(n.prune === 'integral') { kind = 'ok'; html += `The integer variables are integral: <b>new incumbent</b> $${F(n.lpObj)}$.`; }
      else html += `$x_{${n.branchedOn+1}}=${F(n.x[n.branchedOn])}$ is fractional: <b>branch</b> on $x_{${n.branchedOn+1}}\\le ${Math.floor(n.x[n.branchedOn])}$ and $x_{${n.branchedOn+1}}\\ge ${Math.ceil(n.x[n.branchedOn])}$.`;
    }
    if(done){
      kind = 'ok'; h = 'Search finished';
      html += r.status === 'optimal' ? ` No node is left: $\\mathbf x^{*}=${ptT(r.x)}$, $z^{*}=${F(r.obj)}$, after ${dn().length} nodes.`
        : ` No node is left and no integer plan was found: the program is ${r.status}.`;
    }
    return card(kind, h, html);
  }
  /* the open list after s nodes: created and not yet solved; bound = parent's z */
  function dopen(){
    return dn().filter(n => n.id >= D.s && n.parent != null && n.parent < D.s);
  }
  function dtable(){
    return table(['Node', 'Parent', 'Added', 'LP optimum', '$z$', 'Result'], dn().slice(0, D.s).map(n => [`$${n.id}$`,
      n.parent == null ? '–' : `$${n.parent}$`, n.branch ? `$${brT(n.branch)}$` : '–',
      n.lpStatus === 'optimal' ? `$${ptT(n.x)}$` : 'none', n.lpStatus === 'optimal' ? `$${F(n.lpObj)}$` : '–',
      n.prune === 'bound' ? `bound: $${F(n.lpObj)}\\le ${F(incBefore(n.id))}$` : n.prune === 'integral' ? `integral: $${F(n.lpObj)}$`
        : n.prune === 'infeasible' ? 'infeasible' : `branch on $x_{${n.branchedOn+1}}$`]));
  }
  function ddraw(root){
    const pr = presets[D.k], m = pr.model, op = dopen(), inc = incNode(D.s);
    root.querySelector('.d5-tree').innerHTML = `<div class="plot-wrap">${dtree(root)}</div>`;
    root.querySelector('.d5-region').innerHTML = `<div class="plot-wrap">${dregion(root)}</div>`;
    /* objective, rows and integer conditions in one aligned display */
    root.querySelector('.lab-eq').innerHTML = T(`\\begin{aligned}&\\max\\ z=${linTeX(m.c)}\\\\ `
      + m.cons.map(c => `&${rowTeX(c.a, c.rel, c.b)}`).join('\\\\ ')
      + `\\\\ &${m.int[1] ? 'x_1,x_2\\ge0,\\ \\text{integer}' : 'x_1\\ge0\\ \\text{integer},\\ x_2\\ge0'}\\end{aligned}`, true);
    const bound = op.length ? Math.max(...op.map(n => dn()[n.parent].lpObj)) : null;
    root.querySelector('.d5-read').innerHTML = M(`<div><dt>Nodes solved</dt><dd>$${D.s}$ of $${dn().length}$</dd></div>`
      + `<div><dt>Open nodes</dt><dd>$${op.length}$</dd></div>`
      + `<div><dt>Incumbent</dt><dd>${inc ? `$${F(inc.lpObj)}$` : 'none'}</dd></div>`
      + `<div><dt>Best open bound</dt><dd>${bound === null ? 'none' : `$${F(bound)}$`}</dd></div>`);
    root.querySelector('.derive').innerHTML = M(dverdict());
    root.querySelector('.d5-tab').innerHTML = M(dtable());
    root.querySelector('.d5-acts').innerHTML = `<button type="button" class="btn" data-nav="-1"${D.s <= 1 ? ' disabled' : ''}>Back</button>
      <button type="button" class="btn primary" data-nav="1"${D.s >= dn().length ? ' disabled' : ''}>Step: solve the next node</button>
      <button type="button" class="btn" data-opt="end">Finish</button><button type="button" class="btn" data-opt="reset">Reset</button>`;
    [['case', D.k], ['sel', D.sel], ['rule', D.rule]].forEach(([g, v]) =>
      root.querySelectorAll(`[data-seg="${g}"]`).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.val === v))));
  }
  const seg = (g, label, obj, on) => `<div class="seg m5-seg" role="group" aria-label="${label}">${Object.entries(obj).map(([k, v]) =>
    `<button type="button" data-seg="${g}" data-val="${k}" aria-pressed="${k === on}">${typeof v === 'string' ? v : v.name}</button>`).join('')}</div>`;

  const D5 = { presets, trace, mount(root){
    dload('plan', 'dfs', 'first');
    root.innerHTML = M(`
      <div class="cols c-6-6" style="gap:36px">
        <div class="col stack"><div class="plots"><div class="d5-tree"></div><div class="d5-region"></div></div></div>
        <div class="col stack">
          <div class="lab-eq eq key" style="padding:8px 18px"></div>
          ${seg('case', 'Program', presets, 'plan')}
          ${seg('sel', 'Node selection', SEL, 'dfs')}
          ${seg('rule', 'Branching variable', RULE, 'first')}
          <div class="m5-acts d5-acts"></div>
          <dl class="readout d5-read"></dl>
          <div class="derive stack"></div>
          <div class="m5-twin"><input type="checkbox" class="m5-tw-k" id="m5-tw-d5"><label class="m5-tw-h" for="m5-tw-d5">Node table (the tree as text)</label><div class="m5-tw-b d5-tab"></div></div>
        </div></div>`);
    root.addEventListener('click', e => {
      const b = e.target.closest('[data-seg]');
      if(b){ const g = b.dataset.seg, v = b.dataset.val;
        dload(g === 'case' ? v : D.k, g === 'sel' ? v : D.sel, g === 'rule' ? v : D.rule); ddraw(root); return; }
      const n = e.target.closest('[data-nav]');
      if(n){ D.s = Math.max(1, Math.min(dn().length, D.s + (+n.dataset.nav))); ddraw(root); return; }
      const o = e.target.closest('[data-opt]');
      if(o){ D.s = o.dataset.opt === 'end' ? dn().length : 1; ddraw(root); }
    });
    ddraw(root);
    root.redraw = () => ddraw(root);
  }};

  /* ====================================================================
     B5 — Balas enumeration (the taught rules)
     ==================================================================== */
  const bpresets = {
    ex: { name:'First program', c:[1,3,5,11,12], A:[[0,0,2,2,-2],[0,6,0,-3,-4],[-1,-4,6,3,2]], b:[-2,5,-2], ans:{x:[0,1,1,0,0], z:8} },
    two:{ name:'Second program', c:[3,4,9,10,12], A:[[4,4,1,1,-2],[-1,0,-3,5,0],[5,2,-3,2,-1]], b:[5,4,-3], ans:{x:[1,0,0,1,0], z:13} },
    three:{ name:'Third program', c:[1,2,4,5,7], A:[[5,1,5,4,-2],[5,-5,6,-3,-3],[-1,-1,3,5,0]], b:[3,3,1], ans:{x:[0,0,1,0,0], z:4} }
  };
  /* The additive algorithm. Nodes in the order they are created, each with
     its fixed values, proposal, bound, broken rows, the row found impossible,
     its status and the incumbent after it. */
  function balasRun(k){
    const p = bpresets[k], n = p.c.length, m = p.A.length, nodes = [];
    let inc = Infinity, incx = null;
    const lhs = (i, x) => p.A[i].reduce((s, a, j) => s + a*x[j], 0);
    function evaluate(parent, fix){
      const N = fix.length, prop = fix.concat(new Array(n - N).fill(0));
      if(N && fix[N-1] === 0 && N < n) prop[N] = 1;
      const bd = p.c.reduce((s, c, j) => s + c*prop[j], 0);
      const br = []; for(let i = 0; i < m; i++) if(lhs(i, prop) < p.b[i]) br.push(i);
      let imp = null;
      for(let i = 0; i < m && imp === null; i++){
        const best = p.A[i].reduce((s, a, j) => s + (j < N ? a*fix[j] : Math.max(a, 0)), 0);
        if(best < p.b[i]) imp = i;
      }
      let st;
      if(bd >= inc) st = 'bound';
      else if(!br.length){ st = 'feasible'; inc = bd; incx = prop.slice(); }
      else if(imp !== null || N === n) st = 'impossible';
      else st = 'bud';
      const nd = { id:nodes.length, parent, fix:fix.slice(), prop, bd, br, imp, st, inc:inc === Infinity ? null : inc };
      nodes.push(nd);
      return nd;
    }
    const root = evaluate(null, []);
    const stack = root.st === 'bud' ? [root] : [];
    while(stack.length){
      const nd = stack.pop();
      if(nd.bd >= inc){ nd.late = true; continue; }
      const one = evaluate(nd.id, nd.fix.concat([1])), zero = evaluate(nd.id, nd.fix.concat([0]));
      /* the smaller bound goes first; on a tie the 1-child */
      const live = [one, zero].filter(c => c.st === 'bud').sort((u, v) => u.bd - v.bd || v.fix[v.fix.length-1] - u.fix[u.fix.length-1]);
      for(let i = live.length - 1; i >= 0; i--) stack.push(live[i]);
    }
    return { nodes, z:inc === Infinity ? null : inc, x:incx };
  }

  let B = null;   /* {k, run, s, solver} */
  function bload(k){
    const p = bpresets[k];
    const sol = LP.balas({sense:'min', c:p.c, A:p.A, rel:p.A.map(() => '>='), b:p.b});
    B = { k, run:balasRun(k), s:1, solver:sol.status === 'optimal' ? sol.obj : null };
  }
  const bn = () => B.run.nodes;
  const fixT = f => f.length ? `(${f.join(',')})` : '\\text{root}';
  const bIncNode = s => { let best = null; bn().slice(0, s).forEach(n => { if(n.st === 'feasible' && (!best || n.bd < best.bd)) best = n; }); return best; };
  function btree(root){
    const ph = PHONE(), gh = GH(root), s = B.s, inc = bIncNode(s);
    return P.tree({w:ph ? 420 : 620, h:ph ? 360 : gh(470), bw:86, bh:56,
      nodes:bn().filter(n => n.id < s).map(n => ({id:n.id, parent:n.parent,
        lines:[fixT(n.fix), `b=${n.bd}`], edge:n.parent == null ? null : `x_{${n.fix.length}}=${n.fix[n.fix.length-1]}`,
        /* the incumbent is starred, not crossed */
        pruned:n.st !== 'bud' && !(inc && inc.id === n.id), star:inc && inc.id === n.id, ring:n.id === s - 1,
        reason:n.st === 'impossible' ? `\\text{row }${n.imp + 1}` : n.st === 'bound' ? `${n.bd}\\ge ${bIncNode(n.id).bd}` : n.st === 'feasible' ? '\\text{feasible}' : null})),
      aria:'Balas search tree of the nodes evaluated so far'});
  }
  /* the row tests of the current node: value at the proposal, the largest
     value any completion can reach, and the right-hand side */
  function brows(){
    const p = bpresets[B.k], n = bn()[B.s - 1], N = n.fix.length;
    return table(['Row', 'At the proposal', 'Largest possible', '$b_i$'], p.A.map((a, i) => {
      const v = a.reduce((s, q, j) => s + q*n.prop[j], 0), best = a.reduce((s, q, j) => s + (j < N ? q*n.fix[j] : Math.max(q, 0)), 0);
      return [`$${i+1}$`, `$${v}$ ${v >= p.b[i] ? '✓' : '✗'}`, `$${best}$ ${best >= p.b[i] ? '✓' : '✗'}`, `$${p.b[i]}$`]; }));
  }
  function bverdict(){
    const n = bn()[B.s - 1], done = B.s === bn().length, inc = bIncNode(B.s - 1);
    const head = n.parent == null ? 'The root proposes all zeros. ' : `Node $${n.id}$ fixes $${fixT(n.fix)}$ and proposes $(${n.prop.join(',')})$, cost $b=${n.bd}$. `;
    let html, kind = 'def';
    if(n.st === 'bound') html = head + `$${n.bd}\\ge${inc.bd}$, the incumbent: <b>pruned by bound</b>.`;
    else if(n.st === 'feasible'){ kind = 'ok'; html = head + `The proposal meets every row: <b>new incumbent</b> $z=${n.bd}$.`; }
    else if(n.st === 'impossible') html = head + `Row $${n.imp + 1}$ cannot reach its right-hand side: <b>impossible</b>.`;
    else html = head + `Row${n.br.length > 1 ? 's' : ''} $${n.br.map(i => i + 1).join(',')}$ ${n.br.length > 1 ? 'are' : 'is'} broken and no test ends the node: it stays a bud node.`;
    if(done){
      kind = 'ok';
      html += ` No bud node is left: $\\mathbf x^{*}=(${B.run.x.join(',')})$, $z^{*}=${B.run.z}$ after $${bn().length}$ nodes, against $2^{${bpresets[B.k].c.length}}=${2 ** bpresets[B.k].c.length}$ plans.`
        + (B.solver !== null ? ` The teaching solver gives $z^{*}=${F(B.solver)}$ as well.` : '');
    }
    return card(kind, done ? 'Search finished' : `Node ${n.id}`, html);
  }
  const bres = n => n.st === 'bud' ? 'branch' : n.st === 'feasible' ? `feasible, $${n.bd}$` : n.st === 'bound' ? `bound $${n.bd}$` : `impossible: row $${n.imp + 1}$`;
  function bdraw(root){
    const p = bpresets[B.k], inc = bIncNode(B.s);
    root.querySelector('.b5-tree').innerHTML = `<div class="plot-wrap">${btree(root)}</div>`;
    /* objective and the rows in one aligned display, so long rows never wrap */
    root.querySelector('.lab-eq').innerHTML = T(`\\begin{aligned}&\\min\\ z=${linTeX(p.c)}\\\\ `
      + p.A.map((a, i) => `&(${i+1})\\ ${rowTeX(a, '>=', p.b[i])}`).join('\\\\ ') + `\\\\ &x_j\\in\\{0,1\\}\\end{aligned}`, true);
    root.querySelector('.b5-read').innerHTML = M(`<div><dt>Nodes evaluated</dt><dd>$${B.s}$ of $${bn().length}$</dd></div>`
      + `<div><dt>Incumbent</dt><dd>${inc ? `$${inc.bd}$` : 'none'}</dd></div>`
      + `<div><dt>Current bound</dt><dd>$${bn()[B.s - 1].bd}$</dd></div>`);
    root.querySelector('.b5-test').innerHTML = M(brows());
    root.querySelector('.derive').innerHTML = M(bverdict());
    root.querySelector('.b5-tab').innerHTML = M(table(['Node', 'Fixed', 'Proposal', 'Cost', 'Result'], bn().slice(0, B.s).map(n =>
      [`$${n.id}$`, `$${fixT(n.fix)}$`, `$(${n.prop.join(',')})$`, `$${n.bd}$`, bres(n)])));
    root.querySelector('.b5-acts').innerHTML = `<button type="button" class="btn" data-nav="-1"${B.s <= 1 ? ' disabled' : ''}>Back</button>
      <button type="button" class="btn primary" data-nav="1"${B.s >= bn().length ? ' disabled' : ''}>Step: evaluate the next node</button>
      <button type="button" class="btn" data-opt="end">Finish</button><button type="button" class="btn" data-opt="reset">Reset</button>`;
    root.querySelectorAll('[data-seg="case"]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.val === B.k)));
  }
  /* the tree as plain data, for verify_m5.py */
  const btrace = k => { const r = balasRun(k); return { z:r.z, x:r.x, nodes:r.nodes.map(n => ({id:n.id, parent:n.parent,
    fix:n.fix, prop:n.prop, bd:n.bd, br:n.br, imp:n.imp, st:n.st})) }; };

  const B5 = { presets:bpresets, trace:btrace, mount(root){
    bload('ex');
    root.innerHTML = M(`
      <div class="cols c-6-6" style="gap:36px">
        <div class="col stack"><div class="plots"><div class="b5-tree"></div></div>
          <div class="m5-twin"><input type="checkbox" class="m5-tw-k" id="m5-tw-b5"><label class="m5-tw-h" for="m5-tw-b5">Node table (the tree as text)</label><div class="m5-tw-b b5-tab"></div></div></div>
        <div class="col stack">
          <div class="lab-eq eq key" style="padding:10px 18px"></div>
          ${seg('case', 'Program', bpresets, 'ex')}
          <div class="m5-acts b5-acts"></div>
          <dl class="readout b5-read"></dl>
          <div class="b5-test"></div>
          <div class="derive stack"></div>
        </div></div>`);
    root.addEventListener('click', e => {
      const b = e.target.closest('[data-seg="case"]');
      if(b){ bload(b.dataset.val); bdraw(root); return; }
      const n = e.target.closest('[data-nav]');
      if(n){ B.s = Math.max(1, Math.min(bn().length, B.s + (+n.dataset.nav))); bdraw(root); return; }
      const o = e.target.closest('[data-opt]');
      if(o){ B.s = o.dataset.opt === 'end' ? bn().length : 1; bdraw(root); }
    });
    bdraw(root);
    root.redraw = () => bdraw(root);
  }};

  return { D5, B5 };
})());
