/* ==========================================================================
   Practice questions — Module 4.

   Twelve open-ended questions on general linear programs. Each is a
   statement and four lettered parts whose point weights sum to 25. Each
   worked solution follows Given, Find, Method, Solution, Check: every
   tableau is written out as a table, with the entering variable and why,
   the ratio of every row, the leaving variable, the pivot element and the
   row operations. It ends in a figure of the path on the feasible region.

   Five question types: a two-phase run, a minimization with >= rows or a
   negative right-hand side, a Big-M run with M kept as a symbol, an
   infeasible program, and sensitivity read from a final tableau. Every
   statement and number is written for the site.

   Conventions as in the scenes: every objective row is a maximization
   row. A minimization is solved as max(-z), its row labelled -z. Phase I
   maximizes -W; its row -W sits above row z and drives the pivots. Big-M
   writes each entry of row 0 as aM + b.

   The machine-readable side: `checks` on each question hold the model, the
   stated answer and the stated tableaux (kind:'phase'). The printed
   tableaux are drawn from the same data. verify/drills_m4.py rebuilds every
   tableau from its basis with exact fractions (verify/phasecheck.py) and
   re-solves every model (verify/modelcheck.py).
   ========================================================================== */
(function(){
const P = PLOT, TB = PLOT.TAB, TP = PLOT.TABP;
const SIGN = [{a:[-1,0], rel:'<=', b:0}, {a:[0,-1], rel:'<=', b:0}];
const MODEL = (sense, c, cons) => ({sense, c, cons:cons.map(({a, rel, b}) => ({a, rel, b}))});
const K = (a, rel, b) => ({a, rel, b});

/* ---- tableau text ------------------------------------------------------
   A table with its marks, built from the same data the checks carry. A
   Phase II tableau drops the artificial columns. The strings keep `$…$`
   sources; md() typesets them when the solution opens. */
const colsOf = (cols, t) => t.ph === 2 ? cols.filter(c => !/^a_/.test(c)) : cols;
const spec = (cols, t, zl) => Object.assign({cols:colsOf(cols, t), zl:zl || 'z'}, t);
const tbl = (cols, t, zl) => TP.html(spec(cols, t, zl), {cls:'sm', label:'Simplex tableau'});
const bare = (cols, t, zl) => tbl(cols, Object.assign({}, t, {e:null, l:null}), zl);
/* the names of a list of column indices, as TeX */
const names = (Q, ks) => ks.map(k => '$' + Q.cols[k] + '$').join(' and ');
/* why the entering column is chosen, read from the driving row */
function why(s){
  const Q = TP.parse(s), j = Q.cols.indexOf(s.e), c = TP.cand(Q);
  if(Q.w){
    const tie = c.filter(k => !TB.cmp(Q.w[k], Q.w[j]));
    return tie.length > 1 ? `${names(Q, tie)} tie at $${TB.tex(Q.w[j])}$ in row $-W$, and the smaller index wins`
      : `$${TB.tex(Q.w[j])}$ is the most negative entry of row $-W$`;
  }
  if(Q.m){
    if(!TB.sgn(Q.m[j])) return `no entry has a negative $M$ part, and $${TB.tex(Q.z[j])}$ is the most negative constant`;
    const tie = c.filter(k => !TB.cmp(Q.m[k], Q.m[j]));
    return tie.length > 1 ? `${names(Q, tie)} share the most negative $M$ part. The constant parts decide, and $${TB.tex(Q.z[j])}$ is the smaller`
      : `$${TP.mTeX(Q.m[j], Q.z[j])}$ has the most negative $M$ part`;
  }
  const tie = c.filter(k => !TB.cmp(Q.z[k], Q.z[j]));
  return tie.length > 1 ? `${names(Q, tie)} tie at $${TB.tex(Q.z[j])}$, and the smaller index wins`
    : `$${TB.tex(Q.z[j])}$ is the most negative entry of row $${Q.zl}$`;
}
/* one iteration: the marked tableau, the entering reason, every ratio, the
   leaving variable, the pivot element and the row operations */
function iter(cols, t, zl){
  const s = spec(cols, t, zl), Q = TP.parse(s), j = Q.cols.indexOf(t.e), r = t.B.indexOf(t.l);
  const ratios = TP.ratios(Q, j).map((x, i) => `$${t.B[i]}$: ${x ? '$' + TB.ratioTeX(x) + '$' : 'no limit'}`).join(', ');
  return tbl(cols, t, zl) + `$${t.e}$ enters: ${why(s)}. Ratios: ${ratios}. $${t.l}$ leaves, and the pivot element is $${TB.tex(Q.R[r][j])}$.`
    + `$$${TP.opsTeX(s)}$$`;
}
/* the record a question carries for verify/drills_m4.py */
const RUN = (label, model, cols, tabs, ans, text) => ({label, kind:'phase', model, ans, cols, tabs, text:text || {}});

/* ---- solution figures -------------------------------------------------- */
/* o: {xr, yr, region:[cons] (inequality rows only), cons:[{a,rel,b,label}],
   seg:[p,q] (a feasible segment), path:[[x,y],…], pts:[[x,y,label,kind,opts]],
   opt:[x,y,label,kind,opts]}; opts moves a label (dx, dy, anchor) */
function drFig(o){
  const a = P.Axes({w:660, h:400, xr:o.xr, yr:o.yr, xlabel:'x_1', ylabel:'x_2',
    xstep:1, ystep:o.ystep || 1, pad:{l:54, r:28, t:24, b:44}});
  if(o.region) a.region(o.region.concat(SIGN));
  o.cons.forEach(c => a.constraint({a:c.a, rel:c.rel, b:c.b}, {label:c.label}));
  if(o.seg) a.edge(o.seg[0], o.seg[1], {color:P.COL.region, width:8, opacity:.55});
  for(let i = 1; i < (o.path || []).length; i++) a.edge(o.path[i-1], o.path[i], {color:P.COL.iterate, width:5, opacity:.8});
  (o.pts || []).forEach(p => a.vertex(p[0], p[1], Object.assign({label:p[2], kind:p[3] || null}, p[4] || {})));
  if(o.opt) a.vertex(o.opt[0], o.opt[1], Object.assign({kind:o.opt[3] || 'opt', label:o.opt[2]}, o.opt[4] || {}));
  return a.svg();
}

/* ---- the columns of each question -------------------------------------- */
const C5 = ['x_1','x_2','s_1','s_2','a_1'];
const C6 = ['x_1','x_2','s_1','s_2','s_3','a_1'];
const C6A = ['x_1','x_2','s_1','s_2','a_1','a_2'];
const C7 = ['x_1','x_2','s_1','s_2','s_3','a_1','a_2'];

/* ---- the models ----------------------------------------------------------- */
const M01 = MODEL('max', [3,4], [K([1,0],'<=',4), K([1,1],'<=',7), K([2,1],'=',10)]);
const M02 = MODEL('max', [4,3], [K([1,0],'<=',2), K([1,1],'<=',6), K([2,1],'>=',6)]);
const M03 = MODEL('max', [4,3], [K([1,1],'<=',6), K([1,-1],'=',2), K([0,1],'>=',1)]);
const M04 = MODEL('min', [5,1], [K([1,0],'>=',4), K([2,1],'>=',10)]);
const M05 = MODEL('min', [6,3], [K([1,1],'>=',6), K([1,-1],'<=',-4), K([1,1],'<=',10)]);
const M06 = MODEL('max', [4,6], [K([1,0],'<=',5), K([1,1],'<=',7), K([2,1],'=',11)]);
const M07 = MODEL('min', [5,3], [K([1,1],'>=',5), K([0,1],'>=',3)]);
const M08 = MODEL('max', [2,6], [K([3,2],'<=',11), K([2,1],'=',6), K([1,1],'>=',4)]);
const M09 = MODEL('max', [2,1], [K([1,1],'<=',4), K([1,2],'>=',10), K([0,1],'<=',3)]);
const M10 = MODEL('max', [3,2], [K([1,1],'=',6), K([1,0],'<=',2), K([0,1],'<=',3)]);
const M11 = MODEL('max', [2,1], [K([0,1],'<=',5), K([1,-2],'<=',-4), K([1,0],'<=',4)]);

/* ---- the tableaux of each question --------------------------------------
   ph:1 is Phase I (row w is -W), ph:2 Phase II, ph:'M' Big-M (row 0 is
   m*M + z). `e` enters and `l` leaves at the pivot after the tableau. */
const T01 = [
  {ph:1, B:['s_1','s_2','a_1'], w:'-2 -1 0 0 0 | -10', z:'-3 -4 0 0 0 | 0', R:['1 0 1 0 0 | 4','1 1 0 1 0 | 7','2 1 0 0 1 | 10'], e:'x_1', l:'s_1'},
  {ph:1, B:['x_1','s_2','a_1'], w:'0 -1 2 0 0 | -2', z:'0 -4 3 0 0 | 12', R:['1 0 1 0 0 | 4','0 1 -1 1 0 | 3','0 1 -2 0 1 | 2'], e:'x_2', l:'a_1'},
  {ph:1, B:['x_1','s_2','x_2'], w:'0 0 0 0 1 | 0', z:'0 0 -5 0 4 | 20', R:['1 0 1 0 0 | 4','0 0 1 1 -1 | 1','0 1 -2 0 1 | 2']},
  {ph:2, B:['x_1','s_2','x_2'], z:'0 0 -5 0 | 20', R:['1 0 1 0 | 4','0 0 1 1 | 1','0 1 -2 0 | 2'], e:'s_1', l:'s_2'},
  {ph:2, B:['x_1','s_1','x_2'], z:'0 0 0 5 | 25', R:['1 0 0 -1 | 3','0 0 1 1 | 1','0 1 0 2 | 4']}];
const T02 = [
  {ph:1, B:['s_1','s_2','a_1'], w:'-2 -1 0 0 1 0 | -6', z:'-4 -3 0 0 0 0 | 0', R:['1 0 1 0 0 0 | 2','1 1 0 1 0 0 | 6','2 1 0 0 -1 1 | 6'], e:'x_1', l:'s_1'},
  {ph:1, B:['x_1','s_2','a_1'], w:'0 -1 2 0 1 0 | -2', z:'0 -3 4 0 0 0 | 8', R:['1 0 1 0 0 0 | 2','0 1 -1 1 0 0 | 4','0 1 -2 0 -1 1 | 2'], e:'x_2', l:'a_1'},
  {ph:1, B:['x_1','s_2','x_2'], w:'0 0 0 0 0 1 | 0', z:'0 0 -2 0 -3 3 | 14', R:['1 0 1 0 0 0 | 2','0 0 1 1 1 -1 | 2','0 1 -2 0 -1 1 | 2']},
  {ph:2, B:['x_1','s_2','x_2'], z:'0 0 -2 0 -3 | 14', R:['1 0 1 0 0 | 2','0 0 1 1 1 | 2','0 1 -2 0 -1 | 2'], e:'s_3', l:'s_2'},
  {ph:2, B:['x_1','s_3','x_2'], z:'0 0 1 3 0 | 20', R:['1 0 1 0 0 | 2','0 0 1 1 1 | 2','0 1 -1 1 0 | 4']}];
const T03 = [
  {ph:1, B:['s_1','a_1','a_2'], w:'-1 0 0 1 0 0 | -3', z:'-4 -3 0 0 0 0 | 0', R:['1 1 1 0 0 0 | 6','1 -1 0 0 1 0 | 2','0 1 0 -1 0 1 | 1'], e:'x_1', l:'a_1'},
  {ph:1, B:['s_1','x_1','a_2'], w:'0 -1 0 1 1 0 | -1', z:'0 -7 0 0 4 0 | 8', R:['0 2 1 0 -1 0 | 4','1 -1 0 0 1 0 | 2','0 1 0 -1 0 1 | 1'], e:'x_2', l:'a_2'},
  {ph:1, B:['s_1','x_1','x_2'], w:'0 0 0 0 1 1 | 0', z:'0 0 0 -7 4 7 | 15', R:['0 0 1 2 -1 -2 | 2','1 0 0 -1 1 1 | 3','0 1 0 -1 0 1 | 1']},
  {ph:2, B:['s_1','x_1','x_2'], z:'0 0 0 -7 | 15', R:['0 0 1 2 | 2','1 0 0 -1 | 3','0 1 0 -1 | 1'], e:'s_2', l:'s_1'},
  {ph:2, B:['s_2','x_1','x_2'], z:'0 0 7/2 0 | 22', R:['0 0 1/2 1 | 1','1 0 1/2 0 | 4','0 1 1/2 0 | 2']}];
const T04 = [
  {ph:1, B:['a_1','a_2'], w:'-3 -1 1 1 0 0 | -14', z:'5 1 0 0 0 0 | 0', R:['1 0 -1 0 1 0 | 4','2 1 0 -1 0 1 | 10'], e:'x_1', l:'a_1'},
  {ph:1, B:['x_1','a_2'], w:'0 -1 -2 1 3 0 | -2', z:'0 1 5 0 -5 0 | -20', R:['1 0 -1 0 1 0 | 4','0 1 2 -1 -2 1 | 2'], e:'s_1', l:'a_2'},
  {ph:1, B:['x_1','s_1'], w:'0 0 0 0 1 1 | 0', z:'0 -3/2 0 5/2 0 -5/2 | -25', R:['1 1/2 0 -1/2 0 1/2 | 5','0 1/2 1 -1/2 -1 1/2 | 1']},
  {ph:2, B:['x_1','s_1'], z:'0 -3/2 0 5/2 | -25', R:['1 1/2 0 -1/2 | 5','0 1/2 1 -1/2 | 1'], e:'x_2', l:'s_1'},
  {ph:2, B:['x_1','x_2'], z:'0 0 3 1 | -22', R:['1 0 -1 0 | 4','0 1 2 -1 | 2']}];
const T05 = [
  {ph:1, B:['a_1','a_2','s_3'], w:'0 -2 1 1 0 0 0 | -10', z:'6 3 0 0 0 0 0 | 0', R:['1 1 -1 0 0 1 0 | 6','-1 1 0 -1 0 0 1 | 4','1 1 0 0 1 0 0 | 10'], e:'x_2', l:'a_2'},
  {ph:1, B:['a_1','x_2','s_3'], w:'-2 0 1 -1 0 0 2 | -2', z:'9 0 0 3 0 0 -3 | -12', R:['2 0 -1 1 0 1 -1 | 2','-1 1 0 -1 0 0 1 | 4','2 0 0 1 1 0 -1 | 6'], e:'x_1', l:'a_1'},
  {ph:1, B:['x_1','x_2','s_3'], w:'0 0 0 0 0 1 1 | 0', z:'0 0 9/2 -3/2 0 -9/2 3/2 | -21', R:['1 0 -1/2 1/2 0 1/2 -1/2 | 1','0 1 -1/2 -1/2 0 1/2 1/2 | 5','0 0 1 0 1 -1 0 | 4']},
  {ph:2, B:['x_1','x_2','s_3'], z:'0 0 9/2 -3/2 0 | -21', R:['1 0 -1/2 1/2 0 | 1','0 1 -1/2 -1/2 0 | 5','0 0 1 0 1 | 4'], e:'s_2', l:'x_1'},
  {ph:2, B:['s_2','x_2','s_3'], z:'3 0 3 0 0 | -18', R:['2 0 -1 1 0 | 2','1 1 -1 0 0 | 6','0 0 1 0 1 | 4']}];
const T06 = [
  {ph:'M', B:['s_1','s_2','a_1'], m:'-2 -1 0 0 0 | -11', z:'-4 -6 0 0 0 | 0', R:['1 0 1 0 0 | 5','1 1 0 1 0 | 7','2 1 0 0 1 | 11'], e:'x_1', l:'s_1'},
  {ph:'M', B:['x_1','s_2','a_1'], m:'0 -1 2 0 0 | -1', z:'0 -6 4 0 0 | 20', R:['1 0 1 0 0 | 5','0 1 -1 1 0 | 2','0 1 -2 0 1 | 1'], e:'x_2', l:'a_1'},
  {ph:'M', B:['x_1','s_2','x_2'], m:'0 0 0 0 1 | 0', z:'0 0 -8 0 6 | 26', R:['1 0 1 0 0 | 5','0 0 1 1 -1 | 1','0 1 -2 0 1 | 1'], e:'s_1', l:'s_2'},
  {ph:'M', B:['x_1','s_1','x_2'], m:'0 0 0 0 1 | 0', z:'0 0 0 8 -2 | 34', R:['1 0 0 -1 1 | 4','0 0 1 1 -1 | 1','0 1 0 2 -1 | 3']}];
const T07 = [
  {ph:'M', B:['a_1','a_2'], m:'-1 -2 1 1 0 0 | -8', z:'5 3 0 0 0 0 | 0', R:['1 1 -1 0 1 0 | 5','0 1 0 -1 0 1 | 3'], e:'x_2', l:'a_2'},
  {ph:'M', B:['a_1','x_2'], m:'-1 0 1 -1 0 2 | -2', z:'5 0 0 3 0 -3 | -9', R:['1 0 -1 1 1 -1 | 2','0 1 0 -1 0 1 | 3'], e:'s_2', l:'a_1'},
  {ph:'M', B:['s_2','x_2'], m:'0 0 0 0 1 1 | 0', z:'2 0 3 0 -3 0 | -15', R:['1 0 -1 1 1 -1 | 2','1 1 -1 0 1 0 | 5']}];
const T08 = [
  {ph:1, B:['s_1','a_1','a_2'], w:'-3 -2 0 1 0 0 | -10', z:'-2 -6 0 0 0 0 | 0', R:['3 2 1 0 0 0 | 11','2 1 0 0 1 0 | 6','1 1 0 -1 0 1 | 4'], e:'x_1', l:'a_1'},
  {ph:1, B:['s_1','x_1','a_2'], w:'0 -1/2 0 1 3/2 0 | -1', z:'0 -5 0 0 1 0 | 6', R:['0 1/2 1 0 -3/2 0 | 2','1 1/2 0 0 1/2 0 | 3','0 1/2 0 -1 -1/2 1 | 1'], e:'x_2', l:'a_2'},
  {ph:1, B:['s_1','x_1','x_2'], w:'0 0 0 0 1 1 | 0', z:'0 0 0 -10 -4 10 | 16', R:['0 0 1 1 -1 -1 | 1','1 0 0 1 1 -1 | 2','0 1 0 -2 -1 2 | 2']},
  {ph:2, B:['s_1','x_1','x_2'], z:'0 0 0 -10 | 16', R:['0 0 1 1 | 1','1 0 0 1 | 2','0 1 0 -2 | 2'], e:'s_2', l:'s_1'},
  {ph:2, B:['s_2','x_1','x_2'], z:'0 0 10 0 | 26', R:['0 0 1 1 | 1','1 0 -1 0 | 1','0 1 2 0 | 4']}];
const T08M = [
  {ph:'M', B:['s_1','a_1','a_2'], m:'-3 -2 0 1 0 0 | -10', z:'-2 -6 0 0 0 0 | 0', R:['3 2 1 0 0 0 | 11','2 1 0 0 1 0 | 6','1 1 0 -1 0 1 | 4'], e:'x_1', l:'a_1'},
  {ph:'M', B:['s_1','x_1','a_2'], m:'0 -1/2 0 1 3/2 0 | -1', z:'0 -5 0 0 1 0 | 6', R:['0 1/2 1 0 -3/2 0 | 2','1 1/2 0 0 1/2 0 | 3','0 1/2 0 -1 -1/2 1 | 1'], e:'x_2', l:'a_2'},
  {ph:'M', B:['s_1','x_1','x_2'], m:'0 0 0 0 1 1 | 0', z:'0 0 0 -10 -4 10 | 16', R:['0 0 1 1 -1 -1 | 1','1 0 0 1 1 -1 | 2','0 1 0 -2 -1 2 | 2'], e:'s_2', l:'s_1'},
  {ph:'M', B:['s_2','x_1','x_2'], m:'0 0 0 0 1 1 | 0', z:'0 0 10 0 -14 0 | 26', R:['0 0 1 1 -1 -1 | 1','1 0 -1 0 2 0 | 1','0 1 2 0 -3 0 | 4']}];
const T09 = [
  {ph:1, B:['s_1','a_1','s_3'], w:'-1 -2 0 1 0 0 | -10', z:'-2 -1 0 0 0 0 | 0', R:['1 1 1 0 0 0 | 4','1 2 0 -1 0 1 | 10','0 1 0 0 1 0 | 3'], e:'x_2', l:'s_3'},
  {ph:1, B:['s_1','a_1','x_2'], w:'-1 0 0 1 2 0 | -4', z:'-2 0 0 0 1 0 | 3', R:['1 0 1 0 -1 0 | 1','1 0 0 -1 -2 1 | 4','0 1 0 0 1 0 | 3'], e:'x_1', l:'s_1'},
  {ph:1, B:['x_1','a_1','x_2'], w:'0 0 1 1 1 0 | -3', z:'0 0 2 0 -1 0 | 5', R:['1 0 1 0 -1 0 | 1','0 0 -1 -1 -1 1 | 3','0 1 0 0 1 0 | 3']}];
const T10 = [
  {ph:'M', B:['a_1','s_1','s_2'], m:'-1 -1 0 0 0 | -6', z:'-3 -2 0 0 0 | 0', R:['1 1 0 0 1 | 6','1 0 1 0 0 | 2','0 1 0 1 0 | 3'], e:'x_1', l:'s_1'},
  {ph:'M', B:['a_1','x_1','s_2'], m:'0 -1 1 0 0 | -4', z:'0 -2 3 0 0 | 6', R:['0 1 -1 0 1 | 4','1 0 1 0 0 | 2','0 1 0 1 0 | 3'], e:'x_2', l:'s_2'},
  {ph:'M', B:['a_1','x_1','x_2'], m:'0 0 1 1 0 | -1', z:'0 0 3 2 0 | 12', R:['0 0 -1 -1 1 | 1','1 0 1 0 0 | 2','0 1 0 1 0 | 3']}];
const T11 = [
  {ph:1, B:['s_1','a_1','s_3'], w:'1 -2 0 1 0 0 | -4', z:'-2 -1 0 0 0 0 | 0', R:['0 1 1 0 0 0 | 5','-1 2 0 -1 0 1 | 4','1 0 0 0 1 0 | 4'], e:'x_2', l:'a_1'},
  {ph:1, B:['s_1','x_2','s_3'], w:'0 0 0 0 0 1 | 0', z:'-5/2 0 0 -1/2 0 1/2 | 2', R:['1/2 0 1 1/2 0 -1/2 | 3','-1/2 1 0 -1/2 0 1/2 | 2','1 0 0 0 1 0 | 4']},
  {ph:2, B:['s_1','x_2','s_3'], z:'-5/2 0 0 -1/2 0 | 2', R:['1/2 0 1 1/2 0 | 3','-1/2 1 0 -1/2 0 | 2','1 0 0 0 1 | 4'], e:'x_1', l:'s_3'},
  {ph:2, B:['s_1','x_2','x_1'], z:'0 0 0 -1/2 5/2 | 12', R:['0 0 1 1/2 -1/2 | 1','0 1 0 -1/2 1/2 | 4','1 0 0 0 1 | 4'], e:'s_2', l:'s_1'},
  {ph:2, B:['s_2','x_2','x_1'], z:'0 0 1 0 2 | 13', R:['0 0 2 1 -1 | 2','0 1 1 0 0 | 5','1 0 0 0 1 | 4']}];

/* the Phase I end: row -W at 0, no artificial basic, so Phase II starts */
const P1END = (z) => `Row $-W$ has no negative entry and $W=0$. No artificial variable is basic, so the point is feasible with $z=${z}$.`;
const P2START = 'Phase II drops row $-W$ and the artificial columns. Row $z$ is already priced for this basis.';

/* ---- the question types ----------------------------------------------- */
CONTENT.DRILLTYPES.M4 = [
  { k:'two', name:'A two-phase run',
    asks:'A program has an equality or a $\\ge$ row, so the origin is not feasible. Add artificial variables, run Phase I to a feasible corner, then Phase II to the optimum.',
    method:['Give every $\\ge$ row a surplus and an artificial, and every $=$ row an artificial.',
            'Phase I maximizes $-W$, $W$ the sum of the artificials. Subtract each artificial row from row $-W$ to make it proper.',
            'At $W=0$ drop row $-W$ and the artificial columns, and continue on row $z$.'],
    go:'m4-phase1' },
  { k:'min', name:'Minimization, $\\ge$ rows and negative right-hand sides',
    asks:'A minimization or a row with a negative right-hand side is given. Convert it, solve it in two phases, and read $z^{*}$ back.',
    method:['Solve $\\min z$ as $\\max(-z)$. The row is labelled $-z$, and $z^{*}$ is minus its RHS.',
            'Multiply a row with a negative right-hand side by $-1$ first. The inequality reverses.',
            'Then add surplus and artificial variables as for any $\\ge$ row.'],
    go:'m4-ex-min' },
  { k:'bigm', name:'A Big-M run',
    asks:'Solve a program by the Big-M method with $M$ kept as a symbol. Write each entry of row $0$ as $aM+b$.',
    method:['Charge each artificial $M$ in the objective, then clear the artificial columns from row $0$.',
            'Compare entries by the $M$ part first, then by the constant. The most negative pair enters.',
            'An artificial that leaves never returns. The optimum has no $M$ in $z$.'],
    go:'m4-bigm' },
  { k:'infeas', name:'Detecting infeasibility',
    asks:'A program has no feasible point. Run Phase I or Big-M until it stops, and say what the last tableau proves.',
    method:['Phase I: the optimum $W^{*}>0$ proves that no point meets every row.',
            'Big-M: an optimal tableau with an artificial at a positive level proves the same.',
            'A positive $W$ before the Phase I optimum proves nothing yet.'],
    go:'m4-infeasible' },
  { k:'sens', name:'Sensitivity from a final tableau',
    asks:'A final tableau is given. Read the shadow prices, the range of a right-hand side and the range of a cost coefficient.',
    method:['The entry of row $z$ under a slack is the gain in $z^{*}$ per unit of that limit.',
            'The new RHS is the old RHS plus $\\Delta$ times the slack column. It must stay non-negative.',
            'A changed cost changes row $z$. The plan stays optimal while no entry turns negative.'],
    go:'m4-sens' }
];

/* ======================================================================
   The questions.
   ====================================================================== */
CONTENT.DRILL = CONTENT.DRILL.concat([

/* ---- A. Two-phase runs ------------------------------------------------- */

{ id:'D4-01', module:'M4', type:'two', src:'CH4 s.4–12',
  checks:[RUN('run', M01, C5, T01, {x:[3,4], z:25})],
  stem:'A base station splits its power between voice $x_1$ and data $x_2$. The model is $\\max z=3x_1+4x_2$ subject to $x_1\\le 4$ (voice demand), $x_1+x_2\\le 7$ (channels) and $2x_1+x_2=10$ (the power budget, used exactly), with $x_1,x_2\\ge0$.',
  parts:['(5 points) Add slack and artificial variables. Write row $-W$ of Phase I and make it proper.',
         '(10 points) Run Phase I. Show every tableau, the ratio test and the row operations.',
         '(6 points) Run Phase II from the corner Phase I finds. Read $\\mathbf x^{*}$ and $z^{*}$.',
         '(4 points) Draw the feasible set and the path of both phases.'],
  sol:'<b>Given.</b> $\\max z=3x_1+4x_2$, $x_1\\le4$, $x_1+x_2\\le7$, $2x_1+x_2=10$, $x\\ge0$.<br>'
     +'<b>Find.</b> The Phase I tableau, both phases, the optimal plan and the path.<br>'
     +'<b>Method.</b> The origin breaks $2x_1+x_2=10$, so the slacks alone give no starting basis. An artificial $a_1$ on that row starts Phase I. Phase I drives $W=a_1$ to $0$.<br>'
     +'<b>Solution — (a).</b> The rows become $x_1+s_1=4$, $x_1+x_2+s_2=7$ and $2x_1+x_2+a_1=10$. Phase I maximizes $-W=-a_1$, so row $-W$ starts as $-W+a_1=0$. The basic $a_1$ has a $1$ in that row. Subtracting the $a_1$ row clears it:'
     +'$$R_W\\leftarrow R_W-R_3$$'
     +'Row $-W$ becomes $-2,\\,-1,\\,0,\\,0,\\,0$ with RHS $-10$, so $W=10$ at the origin. Row $z$ is carried along.' + bare(C5, T01[0]) + '<br>'
     +'<b>Solution — (b).</b> Iteration 1. ' + iter(C5, T01[0])
     +'The point is $(4,0)$ with $W=2$. Iteration 2. ' + iter(C5, T01[1])
     + P1END(20) + bare(C5, T01[2]) + 'The point is $(4,2)$.<br>'
     +'<b>Solution — (c).</b> ' + P2START + ' ' + iter(C5, T01[3])
     +'Row $z$ has no negative entry, so the tableau is optimal.' + bare(C5, T01[4])
     +'$\\mathbf x^{*}=(3,4)$, $s_1=1$ and $z^{*}=25$.<br>'
     +'<b>Solution — (d).</b> The feasible set is the segment of $2x_1+x_2=10$ from $(4,2)$ to $(3,4)$. Phase I moves $(0,0)\\to(4,0)\\to(4,2)$ outside it, then lands on its end. Phase II moves along it to $(3,4)$.<br>'
     +'<b>Check.</b> At $(3,4)$: $3\\le4$, $3+4=7\\le7$ and $6+4=10$. The other end gives $z=12+8=20$, which is less than $25$.',
  err:'Leaving row $-W$ as $-W+a_1=0$. A basic variable must have a $0$ in every objective row, so subtract the $a_1$ row first.',
  figSol:()=>drFig({xr:[0,7.4], yr:[0,7.4], cons:[{a:[1,0], rel:'<=', b:4, label:'x_1\\le 4'}, {a:[1,1], rel:'<=', b:7, label:'x_1+x_2\\le 7'}, {a:[2,1], rel:'=', b:10, label:'2x_1+x_2=10'}],
    seg:[[4,2],[3,4]], path:[[0,0],[4,0],[4,2],[3,4]], pts:[[0,0,'W=10','hollow'],[4,0,'W=2','hollow'],[4,2,'W=0']], opt:[3,4,'(3,4),\\ z^{*}=25']}) },

{ id:'D4-02', module:'M4', type:'two', src:'CH4 s.6–12, s.15',
  checks:[RUN('run', M02, C6, T02, {x:[2,4], z:20, corners:[[0,6],[2,2],[2,4]]})],
  stem:'A router serves premium traffic $x_1$ and standard traffic $x_2$. The model is $\\max z=4x_1+3x_2$ subject to $x_1\\le 2$, $x_1+x_2\\le 6$ and $2x_1+x_2\\ge 6$ (a minimum load), with $x_1,x_2\\ge0$.',
  parts:['(5 points) Convert the $\\ge$ row with a surplus and an artificial. Write the first Phase I tableau with a proper row $-W$.',
         '(8 points) Run Phase I. Show every tableau, the ratio test and the row operations.',
         '(8 points) Run Phase II. Explain why the surplus $s_3$ may enter.',
         '(4 points) Draw the feasible region and the path, and give $z$ at each feasible corner.'],
  sol:'<b>Given.</b> $\\max z=4x_1+3x_2$, $x_1\\le2$, $x_1+x_2\\le6$, $2x_1+x_2\\ge6$, $x\\ge0$.<br>'
     +'<b>Find.</b> Both phases, the role of the surplus and the path.<br>'
     +'<b>Method.</b> The $\\ge$ row fails at the origin. Its surplus $s_3$ has coefficient $-1$, so it cannot start the basis at a positive value. An artificial $a_1$ takes its place in Phase I.<br>'
     +'<b>Solution — (a).</b> The rows become $x_1+s_1=2$, $x_1+x_2+s_2=6$ and $2x_1+x_2-s_3+a_1=6$. Row $-W$ starts as $-W+a_1=0$. Subtracting the third row makes it proper: $R_W\\leftarrow R_W-R_3$ gives $-2,\\,-1,\\,0,\\,0,\\,1,\\,0$ with RHS $-6$.' + bare(C6, T02[0]) + '<br>'
     +'<b>Solution — (b).</b> Iteration 1. ' + iter(C6, T02[0])
     +'The point is $(2,0)$ with $W=2$. Iteration 2. ' + iter(C6, T02[1])
     + P1END(14) + bare(C6, T02[2]) + 'The point is $(2,2)$.<br>'
     +'<b>Solution — (c).</b> ' + P2START + ' ' + iter(C6, T02[3])
     +'Row $z$ has no negative entry. $\\mathbf x^{*}=(2,4)$, $s_3=2$ and $z^{*}=20$.' + bare(C6, T02[4])
     +'The surplus is an ordinary column once Phase I is over. Its entry $-3$ says that raising the load above $6$ gains $3$ a unit here.<br>'
     +'<b>Solution — (d).</b> The region is the triangle with corners $(0,6)$, $(2,2)$ and $(2,4)$. The values are $z=18$, $14$ and $20$. The path is $(0,0)\\to(2,0)\\to(2,2)\\to(2,4)$.<br>'
     +'<b>Check.</b> At $(2,4)$: $2\\le2$, $2+4=6\\le6$, $4+4=8\\ge6$. $z=8+12=20$, the largest of the three corner values.',
  err:'Putting the surplus $s_3$ in the first basis. At the origin it would equal $-6$, which breaks $s_3\\ge0$.',
  figSol:()=>drFig({xr:[0,6.4], yr:[0,7.4], region:[{a:[1,0], rel:'<=', b:2}, {a:[1,1], rel:'<=', b:6}, {a:[2,1], rel:'>=', b:6}],
    cons:[{a:[1,0], rel:'<=', b:2, label:'x_1\\le 2'}, {a:[1,1], rel:'<=', b:6, label:'x_1+x_2\\le 6'}, {a:[2,1], rel:'>=', b:6, label:'2x_1+x_2\\ge 6'}],
    path:[[0,0],[2,0],[2,2],[2,4]], pts:[[0,0,'W=6','hollow'],[2,0,'W=2','hollow'],[2,2,'z=14'],[0,6,'z=18']], opt:[2,4,'(2,4),\\ z^{*}=20']}) },

{ id:'D4-03', module:'M4', type:'two', src:'CH4 s.4–12',
  checks:[RUN('run', M03, C6A, T03, {x:[4,2], z:22})],
  stem:'A link carries uplink traffic $x_1$ and downlink traffic $x_2$. The model is $\\max z=4x_1+3x_2$ subject to $x_1+x_2\\le 6$, $x_1-x_2=2$ (a fixed asymmetry) and $x_2\\ge 1$, with $x_1,x_2\\ge0$.',
  parts:['(5 points) Add the slack, surplus and artificial variables. How many artificials are needed, and why?',
         '(10 points) Run Phase I. Show every tableau, the ratio test and the row operations.',
         '(6 points) Run Phase II and read $\\mathbf x^{*}$ and $z^{*}$.',
         '(4 points) Draw the feasible set and the path.'],
  sol:'<b>Given.</b> $\\max z=4x_1+3x_2$, $x_1+x_2\\le6$, $x_1-x_2=2$, $x_2\\ge1$, $x\\ge0$.<br>'
     +'<b>Find.</b> The variables, both phases and the path.<br>'
     +'<b>Method.</b> The $=$ row and the $\\ge$ row both fail at the origin. Each gets its own artificial, and Phase I minimizes $W=a_1+a_2$.<br>'
     +'<b>Solution — (a).</b> The rows become $x_1+x_2+s_1=6$, $x_1-x_2+a_1=2$ and $x_2-s_2+a_2=1$. Two artificials are needed, one for each row the origin breaks. Row $-W$ is made proper by subtracting both artificial rows:'
     +'$$R_W\\leftarrow R_W-R_2-R_3$$'
     +'This gives $-1,\\,0,\\,0,\\,1,\\,0,\\,0$ with RHS $-3$, so $W=3$.' + bare(C6A, T03[0]) + '<br>'
     +'<b>Solution — (b).</b> Iteration 1. ' + iter(C6A, T03[0])
     +'The point is $(2,0)$ with $W=1$. The artificial $a_1$ has left and never returns. Iteration 2. ' + iter(C6A, T03[1])
     + P1END(15) + bare(C6A, T03[2]) + 'The point is $(3,1)$.<br>'
     +'<b>Solution — (c).</b> ' + P2START + ' ' + iter(C6A, T03[3])
     +'Row $z$ has no negative entry, so the tableau is optimal.' + bare(C6A, T03[4])
     +'$\\mathbf x^{*}=(4,2)$, $s_2=1$ and $z^{*}=22$.<br>'
     +'<b>Solution — (d).</b> The feasible set is the segment of $x_1-x_2=2$ from $(3,1)$ to $(4,2)$. The path is $(0,0)\\to(2,0)\\to(3,1)\\to(4,2)$.<br>'
     +'<b>Check.</b> At $(4,2)$: $4+2=6\\le6$, $4-2=2$, $2\\ge1$. The other end gives $z=12+3=15$.',
  err:'Subtracting only one artificial row from row $-W$. Each basic artificial must be cleared, so both rows are subtracted.',
  figSol:()=>drFig({xr:[0,6.4], yr:[0,6.4], cons:[{a:[1,1], rel:'<=', b:6, label:'x_1+x_2\\le 6'}, {a:[1,-1], rel:'=', b:2, label:'x_1-x_2=2'}, {a:[0,1], rel:'>=', b:1, label:'x_2\\ge 1'}],
    seg:[[3,1],[4,2]], path:[[0,0],[2,0],[3,1],[4,2]], pts:[[0,0,'W=3','hollow'],[2,0,'W=1','hollow'],[3,1,'W=0']], opt:[4,2,'(4,2),\\ z^{*}=22']}) },

/* ---- B. Minimization, >= rows and negative right-hand sides ------------- */

{ id:'D4-04', module:'M4', type:'min', src:'CH4 s.3, s.6–12',
  checks:[RUN('run', M04, C6A, T04, {x:[4,2], z:22, corners:[[4,2],[5,0]]})],
  stem:'A sensor network buys battery packs $x_1$ and solar cells $x_2$. The cost is $\\min z=5x_1+x_2$ subject to $x_1\\ge 4$ and $2x_1+x_2\\ge 10$, with $x_1,x_2\\ge0$.',
  parts:['(5 points) Write the program as a maximization and add surplus and artificial variables.',
         '(10 points) Run Phase I. At its second pivot a surplus enters. Show every tableau.',
         '(6 points) Run Phase II and read $\\mathbf x^{*}$ and $z^{*}$.',
         '(4 points) Draw the region and the path.'],
  sol:'<b>Given.</b> $\\min z=5x_1+x_2$, $x_1\\ge4$, $2x_1+x_2\\ge10$, $x\\ge0$.<br>'
     +'<b>Find.</b> The conversion, both phases and the path.<br>'
     +'<b>Method.</b> The minimum of $z$ is the maximum of $-z$ with its sign changed. So row $0$ is labelled $-z$: it reads $-z+5x_1+x_2=0$. Both rows are $\\ge$ rows, so each needs a surplus and an artificial.<br>'
     +'<b>Solution — (a).</b> Maximize $-z=-5x_1-x_2$. The rows become $x_1-s_1+a_1=4$ and $2x_1+x_2-s_2+a_2=10$. Row $-W$ is made proper by $R_W\\leftarrow R_W-R_1-R_2$, which gives RHS $-14$, so $W=14$ at the origin.' + bare(C6A, T04[0], '-z') + '<br>'
     +'<b>Solution — (b).</b> Iteration 1. ' + iter(C6A, T04[0], '-z')
     +'The point is $(4,0)$ with $W=2$. Iteration 2. ' + iter(C6A, T04[1], '-z')
     +'The surplus $s_1$ enters because its entry in row $-W$ is negative, like any other column. Raising $s_1$ moves $x_1$ past $4$.'
     + bare(C6A, T04[2], '-z') + 'Row $-W$ has no negative entry and $W=0$. The point is $(5,0)$, and row $-z$ has RHS $-25$, so $z=25$.<br>'
     +'<b>Solution — (c).</b> ' + P2START + ' ' + iter(C6A, T04[3], '-z')
     +'Row $-z$ has no negative entry, so the tableau is optimal.' + bare(C6A, T04[4], '-z')
     +'Its RHS is $-22$, so $z^{*}=22$ at $\\mathbf x^{*}=(4,2)$.<br>'
     +'<b>Solution — (d).</b> The region is unbounded, with corners $(4,2)$ and $(5,0)$. The path is $(0,0)\\to(4,0)\\to(5,0)\\to(4,2)$.<br>'
     +'<b>Check.</b> At $(4,2)$: $4\\ge4$, $8+2=10\\ge10$, $z=20+2=22$. At $(5,0)$: $z=25$, which is more.',
  err:'Reading the cost as $-22$ from the RHS of row $-z$. That RHS is $-z^{*}$, so the cost is $22$.',
  figSol:()=>drFig({xr:[0,7.4], yr:[0,6.4], region:[{a:[1,0], rel:'>=', b:4}, {a:[2,1], rel:'>=', b:10}],
    cons:[{a:[1,0], rel:'>=', b:4, label:'x_1\\ge 4'}, {a:[2,1], rel:'>=', b:10, label:'2x_1+x_2\\ge 10'}],
    path:[[0,0],[4,0],[5,0],[4,2]], pts:[[0,0,'W=14','hollow'],[4,0,'W=2','hollow'],[5,0,'z=25']], opt:[4,2,'(4,2),\\ z^{*}=22']}) },

{ id:'D4-05', module:'M4', type:'min', src:'CH4 s.3, s.16',
  checks:[RUN('run', M05, C7, T05, {x:[0,6], z:18, corners:[[1,5],[0,6],[0,10],[3,7]]})],
  stem:'A gateway buys licensed airtime $x_1$ and shared airtime $x_2$. The cost is $\\min z=6x_1+3x_2$ subject to $x_1+x_2\\ge 6$, $x_1-x_2\\le -4$ and $x_1+x_2\\le 10$, with $x_1,x_2\\ge0$.',
  parts:['(5 points) The second row has a negative right-hand side. Rewrite it, then convert the program for Phase I.',
         '(8 points) Run Phase I. Show every tableau, the ratio test and the row operations.',
         '(8 points) Run Phase II and read $\\mathbf x^{*}$ and $z^{*}$.',
         '(4 points) Draw the region and the path, and give $z$ at each corner.'],
  sol:'<b>Given.</b> $\\min z=6x_1+3x_2$, $x_1+x_2\\ge6$, $x_1-x_2\\le-4$, $x_1+x_2\\le10$, $x\\ge0$.<br>'
     +'<b>Find.</b> The conversion, both phases and the corner values.<br>'
     +'<b>Method.</b> A right-hand side must be non-negative before the first tableau. Multiplying a row by $-1$ fixes that and reverses the inequality. The minimization is solved as $\\max(-z)$.<br>'
     +'<b>Solution — (a).</b> $x_1-x_2\\le-4$ times $-1$ is $-x_1+x_2\\ge4$. The rows become $x_1+x_2-s_1+a_1=6$, $-x_1+x_2-s_2+a_2=4$ and $x_1+x_2+s_3=10$. Row $-W$ is made proper by $R_W\\leftarrow R_W-R_1-R_2$, with RHS $-10$.' + bare(C7, T05[0], '-z') + '<br>'
     +'<b>Solution — (b).</b> Iteration 1. ' + iter(C7, T05[0], '-z')
     +'The point is $(0,4)$ with $W=2$. Iteration 2. ' + iter(C7, T05[1], '-z')
     + 'Row $-W$ has no negative entry and $W=0$. The point is $(1,5)$, and row $-z$ has RHS $-21$, so $z=21$.' + bare(C7, T05[2], '-z') + '<br>'
     +'<b>Solution — (c).</b> ' + P2START + ' ' + iter(C7, T05[3], '-z')
     +'Row $-z$ has no negative entry.' + bare(C7, T05[4], '-z')
     +'$\\mathbf x^{*}=(0,6)$ with $s_2=2$ and $s_3=4$. The RHS $-18$ gives $z^{*}=18$.<br>'
     +'<b>Solution — (d).</b> The region has corners $(1,5)$, $(0,6)$, $(0,10)$ and $(3,7)$. Their costs are $21$, $18$, $30$ and $39$. The path is $(0,0)\\to(0,4)\\to(1,5)\\to(0,6)$.<br>'
     +'<b>Check.</b> At $(0,6)$: $6\\ge6$, $0-6=-6\\le-4$, $6\\le10$. $z=0+18=18$, the smallest corner cost.',
  err:'Adding a slack to $x_1-x_2\\le-4$ as written. The slack would start at $-4$, so flip the row first.',
  figSol:()=>drFig({xr:[0,7.4], yr:[0,11], region:[{a:[1,1], rel:'>=', b:6}, {a:[-1,1], rel:'>=', b:4}, {a:[1,1], rel:'<=', b:10}],
    cons:[{a:[1,1], rel:'>=', b:6, label:'x_1+x_2\\ge 6'}, {a:[1,-1], rel:'<=', b:-4, label:'x_1-x_2\\le -4'}, {a:[1,1], rel:'<=', b:10, label:'x_1+x_2\\le 10'}],
    ystep:2, path:[[0,0],[0,4],[1,5],[0,6]], pts:[[0,0,'W=10','hollow'],[0,4,'W=2','hollow'],[1,5,'z=21'],[3,7,'z=39']], opt:[0,6,'(0,6),\\ z^{*}=18']}) },

/* ---- C. Big-M runs ------------------------------------------------------ */

{ id:'D4-06', module:'M4', type:'bigm', src:'CH4 s.14',
  checks:[RUN('run', M06, C5, T06, {x:[4,3], z:34})],
  stem:'A small cell shares power between video $x_1$ and web traffic $x_2$. The model is $\\max z=4x_1+6x_2$ subject to $x_1\\le 5$, $x_1+x_2\\le 7$ and $2x_1+x_2=11$, with $x_1,x_2\\ge0$. Solve it by the Big-M method, with $M$ kept as a symbol.',
  parts:['(5 points) Write the Big-M objective and the first tableau. Clear the artificial column from row $0$.',
         '(12 points) Run the method to the optimum. Write each entry of row $0$ as $aM+b$, and explain every choice.',
         '(4 points) Read $\\mathbf x^{*}$ and $z^{*}$. How does the final row show that $a_1=0$ is forced?',
         '(4 points) Draw the feasible set and the path, with $z$ at each point.'],
  sol:'<b>Given.</b> $\\max z=4x_1+6x_2$, $x_1\\le5$, $x_1+x_2\\le7$, $2x_1+x_2=11$, $x\\ge0$.<br>'
     +'<b>Find.</b> The Big-M run, the optimal plan and the path.<br>'
     +'<b>Method.</b> Big-M keeps one objective. It charges each unit of the artificial a penalty $M$, larger than any other number in the problem. The method then pushes $a_1$ out on its own.<br>'
     +'<b>Solution — (a).</b> Maximize $z=4x_1+6x_2-Ma_1$ with $x_1+s_1=5$, $x_1+x_2+s_2=7$, $2x_1+x_2+a_1=11$. Row $0$ starts as $z-4x_1-6x_2+Ma_1=0$. Clearing $a_1$ subtracts $M$ times the third row:'
     +'$$R_0\\leftarrow R_0-M\\,R_3$$'
     +'The entries become $-2M-4$ and $-M-6$, with RHS $-11M$.' + bare(C5, T06[0]) + '<br>'
     +'<b>Solution — (b).</b> Iteration 1. ' + iter(C5, T06[0])
     +'The point is $(5,0)$ with $z=20-M$. Iteration 2. ' + iter(C5, T06[1])
     +'The point is $(5,1)$ with $z=26$. No $M$ remains in $z$. Iteration 3. ' + iter(C5, T06[2])
     +'No entry of row $0$ is negative, so the tableau is optimal.' + bare(C5, T06[3]) + '<br>'
     +'<b>Solution — (c).</b> $\\mathbf x^{*}=(4,3)$, $s_1=1$ and $z^{*}=34$. The entry under $a_1$ is $M-2$. Bringing $a_1$ back would cost $M-2$ a unit, which is positive for any large $M$.<br>'
     +'<b>Solution — (d).</b> The feasible set is the segment of $2x_1+x_2=11$ from $(5,1)$ to $(4,3)$. The path is $(0,0)\\to(5,0)\\to(5,1)\\to(4,3)$.<br>'
     +'<b>Check.</b> At $(4,3)$: $4\\le5$, $4+3=7\\le7$, $8+3=11$. $z=16+18=34$, and the other end gives $z=20+6=26$.',
  err:'Comparing $-2M-4$ with $-M-6$ by the constant. The $M$ part decides first, so $-2M-4$ is the more negative.',
  figSol:()=>drFig({xr:[0,7.4], yr:[0,7.4], cons:[{a:[1,0], rel:'<=', b:5, label:'x_1\\le 5'}, {a:[1,1], rel:'<=', b:7, label:'x_1+x_2\\le 7'}, {a:[2,1], rel:'=', b:11, label:'2x_1+x_2=11'}],
    seg:[[5,1],[4,3]], path:[[0,0],[5,0],[5,1],[4,3]], pts:[[0,0,'z=-11M','hollow'],[5,0,'z=20-M','hollow'],[5,1,'z=26']], opt:[4,3,'(4,3),\\ z^{*}=34']}) },

{ id:'D4-07', module:'M4', type:'bigm', src:'CH4 s.3, s.14',
  checks:[RUN('run', M07, C6A, T07, {x:[0,5], z:15, corners:[[0,5],[2,3]]})],
  stem:'A network buys fibre capacity $x_1$ and microwave capacity $x_2$. The cost is $\\min z=5x_1+3x_2$ subject to $x_1+x_2\\ge 5$ and $x_2\\ge 3$, with $x_1,x_2\\ge0$. Solve it by the Big-M method, with $M$ kept as a symbol.',
  parts:['(5 points) Write the program as $\\max(-z)$ with Big-M penalties, and the first tableau with a proper row $0$.',
         '(10 points) Run the method to the optimum. At the second pivot two entries share the same $M$ part. Say how the tie is broken.',
         '(5 points) Read $\\mathbf x^{*}$ and $z^{*}$ from the final tableau.',
         '(5 points) Draw the region and the path, and compare the two corners.'],
  sol:'<b>Given.</b> $\\min z=5x_1+3x_2$, $x_1+x_2\\ge5$, $x_2\\ge3$, $x\\ge0$.<br>'
     +'<b>Find.</b> The Big-M run, the tie rule and the path.<br>'
     +'<b>Method.</b> Solve $\\max(-z)$ and charge each artificial $M$: maximize $-z=-5x_1-3x_2-Ma_1-Ma_2$. Row $0$ is labelled $-z$. An entry $aM+b$ is more negative than another if its $a$ is smaller, or its $a$ is equal and its $b$ smaller.<br>'
     +'<b>Solution — (a).</b> The rows are $x_1+x_2-s_1+a_1=5$ and $x_2-s_2+a_2=3$. Row $0$ starts as $-z+5x_1+3x_2+Ma_1+Ma_2=0$. Clearing both artificials:'
     +'$$R_0\\leftarrow R_0-M\\,R_1-M\\,R_2$$'
     +'The RHS becomes $-8M$.' + bare(C6A, T07[0], '-z') + '<br>'
     +'<b>Solution — (b).</b> Iteration 1. ' + iter(C6A, T07[0], '-z')
     +'The point is $(0,3)$. Iteration 2. ' + iter(C6A, T07[1], '-z')
     +'The tie: $x_1$ has $-M+5$ and $s_2$ has $-M+3$. Both $M$ parts are $-1$, so the constants decide, and $3<5$.<br>'
     +'<b>Solution — (c).</b> No entry of row $0$ is negative. The entries under $a_1$ and $a_2$ are $M-3$ and $M$, both positive.' + bare(C6A, T07[2], '-z')
     +'$\\mathbf x^{*}=(0,5)$ with $s_2=2$. The RHS $-15$ gives $z^{*}=15$.<br>'
     +'<b>Solution — (d).</b> The region is unbounded, with corners $(0,5)$ and $(2,3)$. Their costs are $15$ and $10+9=19$. The path is $(0,0)\\to(0,3)\\to(0,5)$.<br>'
     +'<b>Check.</b> At $(0,5)$: $0+5\\ge5$ and $5\\ge3$. $z=0+15=15<19$.',
  err:'Taking $x_1$ at the tie because it has the smaller index. The constant parts break a tie in the $M$ part before the index does.',
  figSol:()=>drFig({xr:[0,6.4], yr:[0,6.4], region:[{a:[1,1], rel:'>=', b:5}, {a:[0,1], rel:'>=', b:3}],
    cons:[{a:[1,1], rel:'>=', b:5, label:'x_1+x_2\\ge 5'}, {a:[0,1], rel:'>=', b:3, label:'x_2\\ge 3'}],
    path:[[0,0],[0,3],[0,5]], pts:[[0,0,'-z=-8M','hollow'],[0,3,'-z=-2M-9','hollow'],[2,3,'z=19']], opt:[0,5,'(0,5),\\ z^{*}=15']}) },

{ id:'D4-08', module:'M4', type:'bigm', src:'CH4 s.6–14',
  checks:[RUN('two-phase', M08, C6A, T08, {x:[1,4], z:26}), RUN('Big-M', M08, C6A, T08M, {x:[1,4], z:26})],
  stem:'A relay mixes two codes, $x_1$ and $x_2$. The model is $\\max z=2x_1+6x_2$ subject to $3x_1+2x_2\\le 11$, $2x_1+x_2=6$ and $x_1+x_2\\ge 4$, with $x_1,x_2\\ge0$.',
  parts:['(8 points) Solve the program by the two-phase method. Show every tableau.',
         '(10 points) Solve it again by Big-M with $M$ as a symbol. Show every tableau.',
         '(4 points) Compare the two runs pivot by pivot.',
         '(3 points) Draw the feasible set and the path.'],
  sol:'<b>Given.</b> $\\max z=2x_1+6x_2$, $3x_1+2x_2\\le11$, $2x_1+x_2=6$, $x_1+x_2\\ge4$, $x\\ge0$.<br>'
     +'<b>Find.</b> Both runs and their comparison.<br>'
     +'<b>Method.</b> Both methods start from the same basis $\\{s_1,a_1,a_2\\}$. The rows are $3x_1+2x_2+s_1=11$, $2x_1+x_2+a_1=6$ and $x_1+x_2-s_2+a_2=4$.<br>'
     +'<b>Solution — (a).</b> Row $-W$ is made proper by $R_W\\leftarrow R_W-R_2-R_3$, with RHS $-10$. Iteration 1. ' + iter(C6A, T08[0])
     +'The point is $(3,0)$ with $W=1$. Iteration 2. ' + iter(C6A, T08[1])
     + P1END(16) + bare(C6A, T08[2]) + 'The point is $(2,2)$. ' + P2START + ' Iteration 3. ' + iter(C6A, T08[3])
     +'Row $z$ has no negative entry: $\\mathbf x^{*}=(1,4)$ and $z^{*}=26$.' + bare(C6A, T08[4]) + '<br>'
     +'<b>Solution — (b).</b> Row $0$ is made proper by $R_0\\leftarrow R_0-M\\,R_2-M\\,R_3$, with RHS $-10M$. Iteration 1. ' + iter(C6A, T08M[0])
     +'The point is $(3,0)$ with $z=6-M$. Iteration 2. ' + iter(C6A, T08M[1])
     +'The point is $(2,2)$ with $z=16$. Iteration 3. ' + iter(C6A, T08M[2])
     +'No entry is negative. The entries under $a_1$ and $a_2$ are $M-14$ and $M$.' + bare(C6A, T08M[3])
     +'$\\mathbf x^{*}=(1,4)$ and $z^{*}=26$.<br>'
     +'<b>Solution — (c).</b> The pivots are the same: $x_1$ for $a_1$, $x_2$ for $a_2$, then $s_2$ for $s_1$. The $M$ parts of row $0$ equal row $-W$ of Phase I. While they are nonzero they choose the column, as row $-W$ does.<br>'
     +'<b>Solution — (d).</b> The feasible set is the segment of $2x_1+x_2=6$ from $(2,2)$ to $(1,4)$. The path is $(0,0)\\to(3,0)\\to(2,2)\\to(1,4)$.<br>'
     +'<b>Check.</b> At $(1,4)$: $3+8=11\\le11$, $2+4=6$, $1+4=5\\ge4$. $z=2+24=26$, more than $16$ at the other end.',
  err:'Expecting Big-M and two phases to visit different corners here. The $M$ parts copy row $-W$, so the pivots match.',
  figSol:()=>drFig({xr:[0,5.4], yr:[0,6.4], cons:[{a:[3,2], rel:'<=', b:11, label:'3x_1+2x_2\\le 11'}, {a:[2,1], rel:'=', b:6, label:'2x_1+x_2=6'}, {a:[1,1], rel:'>=', b:4, label:'x_1+x_2\\ge 4'}],
    seg:[[2,2],[1,4]], path:[[0,0],[3,0],[2,2],[1,4]], pts:[[0,0,'W=10','hollow'],[3,0,'W=1','hollow',{dx:-22, dy:30, anchor:'end', fixed:true}],[2,2,'z=16']], opt:[1,4,'(1,4),\\ z^{*}=26']}) },

/* ---- D. Infeasible programs -------------------------------------------- */

{ id:'D4-09', module:'M4', type:'infeas', src:'CH4 s.13',
  checks:[RUN('run', M09, C6, T09, {status:'infeasible', W:3})],
  stem:'A planner asks for $\\max z=2x_1+x_2$ subject to $x_1+x_2\\le 4$, $x_1+2x_2\\ge 10$ and $x_2\\le 3$, with $x_1,x_2\\ge0$.',
  parts:['(5 points) Convert the program for Phase I and write the first tableau with a proper row $-W$.',
         '(10 points) Run Phase I to its optimum. Show every tableau, the ratio test and the row operations.',
         '(5 points) What does the final value of $W$ prove? Which row cannot be met, and by how much?',
         '(5 points) Draw the three constraints and the Phase I path.'],
  sol:'<b>Given.</b> $\\max z=2x_1+x_2$, $x_1+x_2\\le4$, $x_1+2x_2\\ge10$, $x_2\\le3$, $x\\ge0$.<br>'
     +'<b>Find.</b> The Phase I run and what it proves.<br>'
     +'<b>Method.</b> Phase I minimizes the total artificial $W$. If its optimum is positive, no point meets every row, so the program is infeasible.<br>'
     +'<b>Solution — (a).</b> The rows become $x_1+x_2+s_1=4$, $x_1+2x_2-s_2+a_1=10$ and $x_2+s_3=3$. $R_W\\leftarrow R_W-R_2$ gives $-1,\\,-2,\\,0,\\,1,\\,0,\\,0$ with RHS $-10$.' + bare(C6, T09[0]) + '<br>'
     +'<b>Solution — (b).</b> Iteration 1. ' + iter(C6, T09[0])
     +'The point is $(0,3)$ with $W=4$. Iteration 2. ' + iter(C6, T09[1])
     +'Row $-W$ has no negative entry, so Phase I is optimal with RHS $-3$.' + bare(C6, T09[2]) + '<br>'
     +'<b>Solution — (c).</b> $W^{*}=3>0$, and $a_1=3$ stays basic. No point meets all three rows, so the program is infeasible. The other two rows allow at most $x_1+2x_2=1+6=7$, at $(1,3)$. The demand of $10$ is short by $3$.<br>'
     +'<b>Solution — (d).</b> The line $x_1+2x_2=10$ lies above the region of the other two rows. The path is $(0,0)\\to(0,3)\\to(1,3)$, where the gap to the line is smallest.<br>'
     +'<b>Check.</b> On $x_1+x_2\\le4$ with $x_2\\le3$, $x_1+2x_2=(x_1+x_2)+x_2\\le4+3=7<10$. So the row cannot hold.',
  err:'Stopping at $W=4$ after the first pivot and calling the program infeasible. Only the Phase I optimum decides.',
  figSol:()=>drFig({xr:[0,10.6], yr:[0,6.4], region:[{a:[1,1], rel:'<=', b:4}, {a:[0,1], rel:'<=', b:3}],
    cons:[{a:[1,1], rel:'<=', b:4, label:'x_1+x_2\\le 4'}, {a:[1,2], rel:'>=', b:10, label:'x_1+2x_2\\ge 10'}, {a:[0,1], rel:'<=', b:3, label:'x_2\\le 3'}],
    path:[[0,0],[0,3],[1,3]], pts:[[0,0,'W=10','hollow'],[0,3,'W=4','hollow',{dx:18, dy:44, fixed:true}]], opt:[1,3,'W^{*}=3','hollow',{dx:14, dy:-14, fixed:true}]}) },

{ id:'D4-10', module:'M4', type:'infeas', src:'CH4 s.13–14',
  checks:[RUN('run', M10, C5, T10, {status:'infeasible', W:1})],
  stem:'A scheduler asks for $\\max z=3x_1+2x_2$ subject to $x_1+x_2=6$, $x_1\\le 2$ and $x_2\\le 3$, with $x_1,x_2\\ge0$. Solve it by the Big-M method, with $M$ kept as a symbol.',
  parts:['(5 points) Write the Big-M objective and the first tableau with a proper row $0$.',
         '(10 points) Run the method until no entry of row $0$ is negative. Show every tableau.',
         '(6 points) Read the final tableau. What does it prove, and why?',
         '(4 points) Draw the constraints and the path.'],
  sol:'<b>Given.</b> $\\max z=3x_1+2x_2$, $x_1+x_2=6$, $x_1\\le2$, $x_2\\le3$, $x\\ge0$.<br>'
     +'<b>Find.</b> The Big-M run and its verdict.<br>'
     +'<b>Method.</b> Big-M stops when no entry of row $0$ is negative. If an artificial is still positive there, the program has no feasible point.<br>'
     +'<b>Solution — (a).</b> Maximize $z=3x_1+2x_2-Ma_1$ with $x_1+x_2+a_1=6$, $x_1+s_1=2$, $x_2+s_2=3$. $R_0\\leftarrow R_0-M\\,R_1$ gives the entries $-M-3$ and $-M-2$, with RHS $-6M$.' + bare(C5, T10[0]) + '<br>'
     +'<b>Solution — (b).</b> Iteration 1. ' + iter(C5, T10[0])
     +'The point is $(2,0)$ with $z=6-4M$. Iteration 2. ' + iter(C5, T10[1])
     +'No entry of row $0$ is negative. The entries are $M+3$ under $s_1$ and $M+2$ under $s_2$.' + bare(C5, T10[2]) + '<br>'
     +'<b>Solution — (c).</b> The tableau is optimal, but $a_1=1$ is basic and positive, and $z=12-M$. Any feasible point would give a $z$ free of $M$, which is larger. So no feasible point exists. The program is infeasible.<br>'
     +'<b>Solution — (d).</b> The box $x_1\\le2$, $x_2\\le3$ reaches at most $x_1+x_2=5$, at $(2,3)$. The line $x_1+x_2=6$ misses it by $1$. The path is $(0,0)\\to(2,0)\\to(2,3)$.<br>'
     +'<b>Check.</b> $x_1+x_2\\le2+3=5<6$ for every point of the box. So $x_1+x_2=6$ cannot hold.',
  err:'Reporting $\\mathbf x=(2,3)$ with $z=12$ as the optimum. The artificial is still $1$ there, so that point breaks $x_1+x_2=6$.',
  figSol:()=>drFig({xr:[0,7.4], yr:[0,7.4], region:[{a:[1,0], rel:'<=', b:2}, {a:[0,1], rel:'<=', b:3}],
    cons:[{a:[1,1], rel:'=', b:6, label:'x_1+x_2=6'}, {a:[1,0], rel:'<=', b:2, label:'x_1\\le 2'}, {a:[0,1], rel:'<=', b:3, label:'x_2\\le 3'}],
    path:[[0,0],[2,0],[2,3]], pts:[[0,0,'z=-6M','hollow'],[2,0,'z=6-4M','hollow']], opt:[2,3,'(2,3),\\ a_1=1','hollow']}) },

/* ---- E. A negative right-hand side, and sensitivity --------------------- */

{ id:'D4-11', module:'M4', type:'min', src:'CH4 s.16',
  checks:[RUN('run', M11, C6, T11, {x:[4,5], z:13, corners:[[0,2],[0,5],[4,4],[4,5]]})],
  stem:'A link carries control traffic $x_1$ and data $x_2$. The model is $\\max z=2x_1+x_2$ subject to $x_2\\le 5$, $x_1-2x_2\\le -4$ (data at least $2$ plus half the control) and $x_1\\le 4$, with $x_1,x_2\\ge0$.',
  parts:['(5 points) Rewrite the row with the negative right-hand side and convert the program for Phase I.',
         '(6 points) Run Phase I. How many pivots does it need?',
         '(10 points) Run Phase II to the optimum. Show every tableau, the ratio test and the row operations.',
         '(4 points) Draw the region and the path, and give $z$ at each corner.'],
  sol:'<b>Given.</b> $\\max z=2x_1+x_2$, $x_2\\le5$, $x_1-2x_2\\le-4$, $x_1\\le4$, $x\\ge0$.<br>'
     +'<b>Find.</b> The conversion, both phases and the corner values.<br>'
     +'<b>Method.</b> Multiply the second row by $-1$ so that its right-hand side is positive. It becomes a $\\ge$ row and needs a surplus and an artificial.<br>'
     +'<b>Solution — (a).</b> $x_1-2x_2\\le-4$ becomes $-x_1+2x_2\\ge4$. The rows are $x_2+s_1=5$, $-x_1+2x_2-s_2+a_1=4$ and $x_1+s_3=4$. $R_W\\leftarrow R_W-R_2$ gives $1,\\,-2,\\,0,\\,1,\\,0,\\,0$ with RHS $-4$, so $W=4$.' + bare(C6, T11[0]) + '<br>'
     +'<b>Solution — (b).</b> Iteration 1. ' + iter(C6, T11[0])
     + P1END(2) + bare(C6, T11[1]) + 'Phase I needs one pivot. The point is $(0,2)$.<br>'
     +'<b>Solution — (c).</b> ' + P2START + ' Iteration 2. ' + iter(C6, T11[2])
     +'The point is $(4,4)$ with $z=12$. Iteration 3. ' + iter(C6, T11[3])
     +'Row $z$ has no negative entry.' + bare(C6, T11[4]) + '$\\mathbf x^{*}=(4,5)$, $s_2=2$ and $z^{*}=13$.<br>'
     +'<b>Solution — (d).</b> The region has corners $(0,2)$, $(0,5)$, $(4,4)$ and $(4,5)$. Their values are $z=2$, $5$, $12$ and $13$. The path is $(0,0)\\to(0,2)\\to(4,4)\\to(4,5)$.<br>'
     +'<b>Check.</b> At $(4,5)$: $5\\le5$, $4-10=-6\\le-4$, $4\\le4$. $z=8+5=13$.',
  err:'Flipping the row and keeping $\\le$. Multiplying by $-1$ reverses the inequality, so the row becomes $\\ge$.',
  figSol:()=>drFig({xr:[0,6.4], yr:[0,6.4], region:[{a:[0,1], rel:'<=', b:5}, {a:[1,-2], rel:'<=', b:-4}, {a:[1,0], rel:'<=', b:4}],
    cons:[{a:[0,1], rel:'<=', b:5, label:'x_2\\le 5'}, {a:[1,-2], rel:'<=', b:-4, label:'x_1-2x_2\\le -4'}, {a:[1,0], rel:'<=', b:4, label:'x_1\\le 4'}],
    path:[[0,0],[0,2],[4,4],[4,5]], pts:[[0,0,'W=4','hollow'],[0,2,'z=2'],[0,5,'z=5'],[4,4,'z=12']], opt:[4,5,'(4,5),\\ z^{*}=13']}) },

{ id:'D4-12', module:'M4', type:'sens', src:'CH4 s.19',
  checks:[
    RUN('final', M01, ['x_1','x_2','s_1','s_2','a_1'], [T01[4]], {x:[3,4], z:25, range:{j:1, lo:'3/2', hi:null}}),
    {label:'c1 range', model:M01, ans:{x:[3,4], z:25, range:{j:0, lo:'-inf', hi:8}}, text:{model:false}},
    {label:'b2 = 8', model:MODEL('max', [3,4], [K([1,0],'<=',4), K([1,1],'<=',8), K([2,1],'=',10)]), ans:{x:[2,6], z:30}, text:{model:false}},
    {label:'b3 = 11', model:MODEL('max', [3,4], [K([1,0],'<=',4), K([1,1],'<=',7), K([2,1],'=',11)]), ans:{x:[4,3], z:24}, text:{model:false}}],
  stem:'The power-split program $\\max z=3x_1+4x_2$ subject to $x_1\\le 4$, $x_1+x_2\\le 7$ and $2x_1+x_2=10$, $x\\ge0$, ends Phase II with this tableau. Here $s_1$ and $s_2$ are the slacks of the first two rows.'
     + bare(C5, T01[4]),
  parts:['(5 points) Read the optimal plan and the shadow prices of $x_1\\le4$ and $x_1+x_2\\le7$.',
         '(8 points) Find the range of the channel limit $b_2$ over which this basis stays optimal. Predict $z^{*}$ for $b_2=8$ and check it.',
         '(6 points) Find the value of one more unit of power, $b_3=11$, by solving again. Explain its sign.',
         '(6 points) Find the range of $c_2$, with $c_1=3$, and of $c_1$, with $c_2=4$, that keeps $(3,4)$ optimal.'],
  sol:'<b>Given.</b> The final tableau above: basis $x_1=3$, $s_1=1$, $x_2=4$, and row $z$ with $5$ under $s_2$.<br>'
     +'<b>Find.</b> Shadow prices, a right-hand-side range, the value of power, and two cost ranges.<br>'
     +'<b>Method.</b> The column of a slack in the final tableau says how the basic variables move when its limit grows. Row $z$ under that slack is the gain per unit.<br>'
     +'<b>Solution — (a).</b> $\\mathbf x^{*}=(3,4)$ and $z^{*}=25$. Row $z$ has $0$ under $s_1$: voice demand has $1$ unit unused, so its shadow price is $0$. It has $5$ under $s_2$: one more channel adds $5$.<br>'
     +'<b>Solution — (b).</b> Raising $b_2$ by $\\Delta$ adds $\\Delta$ times the $s_2$ column to the RHS. The basic values become'
     +'$$x_1=3-\\Delta,\\qquad s_1=1+\\Delta,\\qquad x_2=4+2\\Delta$$'
     +'All three stay non-negative for $-1\\le\\Delta\\le3$. So the basis holds for $6\\le b_2\\le10$, with $z^{*}=25+5\\Delta$. At $b_2=8$, $\\Delta=1$: $\\mathbf x=(2,6)$ and $z^{*}=30$.<br>'
     +'<b>Solution — (c).</b> With $b_3=11$ the binding rows are $x_1+x_2=7$ and $2x_1+x_2=11$. Subtracting gives $x_1=4$, then $x_2=3$. The plan $(4,3)$ meets $x_1\\le4$, and $z=12+12=24$. One more unit of power changes $z^{*}$ by $24-25=-1$. Power forces voice up and data down one for one, and voice earns $3$ against $4$ for data.<br>'
     +'<b>Solution — (d).</b> With costs $c_1$ and $c_2$, the entry under $s_2$ is $c_B$ times the $s_2$ column: $c_1(-1)+0(1)+c_2(2)=2c_2-c_1$. The plan stays optimal while this is non-negative. With $c_1=3$ that is $c_2\\ge 1.5$. With $c_2=4$ it is $c_1\\le8$, with no lower limit: a smaller $c_1$ only favours the plan with less $x_1$.<br>'
     +'<b>Check.</b> Solving $x_1+x_2=8$, $2x_1+x_2=10$ gives $(2,6)$ with $2\\le4$ and $z=6+24=30$. At $c_2=1$ the entry is $-1$, and indeed $(4,2)$ gives $z=14$, more than $13$ at $(3,4)$.',
  err:'Reading a shadow price from the RHS column. It is the entry of row $z$ under the slack of that row.',
  figSol:()=>drFig({xr:[0,7.4], yr:[0,7.4], cons:[{a:[1,0], rel:'<=', b:4, label:'x_1\\le 4'}, {a:[1,1], rel:'<=', b:7, label:'x_1+x_2\\le 7'}, {a:[2,1], rel:'=', b:10, label:'2x_1+x_2=10'}],
    seg:[[4,2],[3,4]], pts:[[4,2,'z=20']], opt:[3,4,'(3,4),\\ z^{*}=25']}) }

]);

/* ======================================================================
   The scene that carries them.
   ====================================================================== */
window.DRILL_M4 = [

{ id:'m4-drill', module:'M4', nav:'Module 4 · practice questions',
  title:'Module 4 — practice questions',
  objective:'Twelve open-ended questions with worked solutions on Phase I, Phase II and Big-M.',
  keywords:'practice questions module 4 phase I phase II big-M artificial infeasible minimization sensitivity',
  steps:0, blocks:[
  {t:'eyebrow', text:'Module 4 · Practice D4-01 … D4-12'},
  {t:'title', text:'Practice questions'},
  {t:'small', html:'Work each question before opening its solution. Write every tableau, keep $M$ as a symbol, and check the answer in every constraint.'},
  {t:'rule', short:true},
  {t:'drill', module:'M4'}
]}

];
})();
