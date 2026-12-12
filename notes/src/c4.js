/* Course notes — Chapter 4, Solving general linear programs.

   The chapter follows Module 4 in its order: converting a general program
   (minimization, equality, >= rows, negative right-hand sides), Phase I with
   artificial variables, Phase II and the test for infeasibility, the Big-M
   method with M kept as a symbol, and sensitivity with the solvers used in
   practice. The running model is max z = 15x1 + 10x2 with x1 <= 2, x2 <= 3 and
   the link used to exactly its capacity, x1 + x2 = 4. Its first Phase I pivot
   is a tie in row -W, and the run takes x2; Big-M breaks the same tie by the
   constant parts and takes x1. Every number here is also stated on a slide
   and recomputed in verify/verify_m4.py.

   Each tableau is a table: the entering column is marked "in", the leaving
   row "out", and the pivot element is boxed, so no state rests on colour.
   Phase I tableaux carry the row -W above the row z. */
(function(){

const COL = { region:'#4A7A46', constraint:'#28567E', objective:'#C08422', iterate:'#6A4C93',
              ink:'#1F2A36', muted:'#6B7682', grid:'#E3E6EA' };

/* ---- a small plotter for two-variable programs ------------------------------
   o: {xr, yr, W, H, region:[[x,y],…], seg:[p,q], lines:[{a,b,label,lx,ly,anchor}],
       path:[[x,y],…], dots:[[x,y,label,dx,dy]], hollow:[[x,y,label,dx,dy]], star:[x,y], slabel} */
function lpFig(o){
  const W = o.W || 460, H = o.H || 340, L = 56, Rm = 20, T = 34, B = 44;
  const [xa, xb] = o.xr, [ya, yb] = o.yr;
  const X = x => L + (x - xa) / (xb - xa) * (W - L - Rm);
  const Y = y => H - B - (y - ya) / (yb - ya) * (H - B - T);
  const f = v => v.toFixed(1);
  /* clip a line a1 x + a2 y = b to the plotted box */
  const clip = (a, b) => {
    const P = [];
    const add = (x, y) => { if(x >= xa - 1e-9 && x <= xb + 1e-9 && y >= ya - 1e-9 && y <= yb + 1e-9) P.push([x, y]); };
    if(a[1]){ add(xa, (b - a[0]*xa)/a[1]); add(xb, (b - a[0]*xb)/a[1]); }
    if(a[0]){ add((b - a[1]*ya)/a[0], ya); add((b - a[1]*yb)/a[0], yb); }
    P.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    return P.length >= 2 ? [P[0], P[P.length-1]] : null;
  };
  /* a variable name x1, x2, z or W is set italic, with its index lowered */
  const vars = t => String(t).replace(/\b([xzW])(\d)?\b/g, (m, n, d) => `<tspan font-style="italic">${n}</tspan>`
    + (d ? `<tspan dy="4" font-size="10">${d}</tspan><tspan dy="-4"> </tspan>` : ''));
  const lab = (x, y, t, c, a, fs) => `<text x="${f(x)}" y="${f(y)}" font-size="${fs||14}" fill="${c||COL.ink}"`
    + ` text-anchor="${a||'start'}" font-family="KaTeX_Main,'Times New Roman',serif"`
    + ` stroke="#fff" stroke-width="3" paint-order="stroke">${vars(t)}</text>`;
  let s = '';
  /* grid and axes */
  for(let x = Math.ceil(xa); x <= xb; x++){ s += `<path d="M${f(X(x))},${f(Y(ya))}V${f(Y(yb))}" stroke="${COL.grid}"/>`
    + (x ? lab(X(x), Y(ya) + 18, x, COL.muted, 'middle', 12) : ''); }
  for(let y = Math.ceil(ya); y <= yb; y++){ s += `<path d="M${f(X(xa))},${f(Y(y))}H${f(X(xb))}" stroke="${COL.grid}"/>`
    + (y ? lab(X(xa) - 8, Y(y) + 4, y, COL.muted, 'end', 12) : ''); }
  /* the feasible region: a polygon, or a thick segment when an equality cuts it down */
  if(o.region) s += `<polygon points="${o.region.map(p => f(X(p[0])) + ',' + f(Y(p[1]))).join(' ')}"`
    + ` fill="${COL.region}" fill-opacity=".16" stroke="none"/>`;
  s += `<path d="M${f(X(xa))},${f(Y(ya))}H${f(X(xb))}M${f(X(xa))},${f(Y(ya))}V${f(Y(yb))}" stroke="${COL.ink}" stroke-width="1.3"/>`;
  /* constraint lines, with short ticks on the feasible side (none on an equality) */
  (o.lines || []).forEach(l => {
    const seg = clip(l.a, l.b); if(!seg) return;
    const [p, q] = seg.map(v => [X(v[0]), Y(v[1])]);
    s += `<path d="M${f(p[0])},${f(p[1])}L${f(q[0])},${f(q[1])}" stroke="${COL.constraint}" stroke-width="2"/>`;
    if(!l.eq){
      let nx = -l.a[0] / (xb - xa), ny = l.a[1] / (yb - ya);
      const n = Math.hypot(nx, ny); nx /= n; ny /= n;
      if(l.ge){ nx = -nx; ny = -ny; }
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      for(let u = 14; u < len - 6; u += 28){
        const x = p[0] + (q[0] - p[0]) * u / len, y = p[1] + (q[1] - p[1]) * u / len;
        s += `<path d="M${f(x)},${f(y)}l${f(7*nx)},${f(7*ny)}" stroke="${COL.constraint}" stroke-width="1.4"/>`;
      }
    }
    if(l.label) s += lab(X(l.lx), Y(l.ly), l.label, COL.constraint, l.anchor);
  });
  if(o.seg) s += `<path d="M${f(X(o.seg[0][0]))},${f(Y(o.seg[0][1]))}L${f(X(o.seg[1][0]))},${f(Y(o.seg[1][1]))}"`
    + ` stroke="${COL.region}" stroke-width="8" stroke-linecap="round" opacity=".55"/>`;
  /* the path of the method */
  if(o.path) s += `<path d="M${o.path.map(p => f(X(p[0])) + ',' + f(Y(p[1]))).join('L')}" fill="none"`
    + ` stroke="${COL.iterate}" stroke-width="3.4" stroke-linejoin="round" opacity=".85"/>`;
  /* points: filled when feasible, hollow when an artificial is still positive */
  const pt = (p, fill) => `<circle cx="${f(X(p[0]))}" cy="${f(Y(p[1]))}" r="4.2" fill="${fill}" stroke="${COL.ink}" stroke-width="1.4"/>`
    + (p[2] ? lab(X(p[0]) + (p[3] || 9), Y(p[1]) + (p[4] || -9), p[2], COL.ink, p[3] < 0 ? 'end' : 'start', 13) : '');
  (o.dots || []).forEach(p => { s += pt(p, COL.ink); });
  (o.hollow || []).forEach(p => { s += pt(p, '#fff'); });
  if(o.star){ const cx = X(o.star[0]), cy = Y(o.star[1]), pts = [];
    for(let k = 0; k < 10; k++){ const r = k % 2 ? 4.4 : 10, t = -Math.PI/2 + k*Math.PI/5; pts.push(f(cx + r*Math.cos(t)) + ',' + f(cy + r*Math.sin(t))); }
    s += `<polygon points="${pts.join(' ')}" fill="${COL.objective}" stroke="${COL.ink}" stroke-width="1"/>`;
    if(o.slabel) s += lab(cx + 12, cy - 12, o.slabel, COL.ink); }
  s += lab(W - Rm, H - 8, 'x1', COL.ink, 'end', 16) + lab(L + 10, T - 12, 'x2', COL.ink, 'start', 16);
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${o.aria}">${s}</svg>`;
}
/* A figure drawn for a column is set narrower than the text. */
const narrow = (s, pct) => `<div style="max-width:${pct}%;margin:0 auto">${s}</div>`;

/* ---- tableaux --------------------------------------------------------------
   t: {B:[…], w:'… | …' (Phase I), z:'… | …', zl:'z' or '-z', R:[…], e, l, ratio:[…]}.
   A cell is one token: a number, a fraction a/b, or a Big-M entry such as
   -2M-4. A fraction is set small; the pivot is boxed. */
const CR = ['x_1','x_2','s_1','s_2','a_1'], C2 = ['x_1','x_2','s_1','s_2'];
const CI = ['x_1','x_2','s_1','s_2','s_3','a_1'];
const num = v => { const m = /^(-?)(\d+)\/(\d+)$/.exec(v); return m ? `${m[1] ? '-' : ''}\\tfrac{${m[2]}}{${m[3]}}` : v; };
const cells = r => r.replace('|', ' ').trim().split(/\s+/);
function tab(cols, t, cap, short){
  const j = cols.indexOf(t.e), i = t.B.indexOf(t.l), rat = t.ratio;
  const head = ['Basic'].concat(cols.map(c => `$${c}$` + (c === t.e ? ' in' : '')), ['RHS'], rat ? ['Ratio'] : []);
  const line = (name, r, k) => [name].concat(cells(r).map((v, c) =>
    `$${k === i && c === j ? `\\boxed{${num(v)}}` : num(v)}$`), rat ? [k < 0 ? '' : rat[k]] : []);
  const top = (t.w ? [line('$-W$', t.w, -1)] : []).concat([line(`$${t.zl || 'z'}$`, t.z, -1)]);
  return {t:'table', cap, short, head, rows:top.concat(t.R.map((r, k) => line(`$${t.B[k]}$` + (k === i ? ' out' : ''), r, k)))};
}

/* the running model: Phase I, then Phase II */
const RUN = [
  {B:['s_1','s_2','a_1'], w:'-1 -1 0 0 0 | -4', z:'-15 -10 0 0 0 | 0', R:['1 0 1 0 0 | 2','0 1 0 1 0 | 3','1 1 0 0 1 | 4'], e:'x_2', l:'s_2',
   ratio:['no limit','$3/1=3$','$4/1=4$']},
  {B:['s_1','x_2','a_1'], w:'-1 0 0 1 0 | -1', z:'-15 0 0 10 0 | 30', R:['1 0 1 0 0 | 2','0 1 0 1 0 | 3','1 0 0 -1 1 | 1'], e:'x_1', l:'a_1',
   ratio:['$2/1=2$','no limit','$1/1=1$']},
  {B:['s_1','x_2','x_1'], w:'0 0 0 0 1 | 0', z:'0 0 0 -5 15 | 45', R:['0 0 1 1 -1 | 1','0 1 0 1 0 | 3','1 0 0 -1 1 | 1']}];
const RUN2 = [
  {B:['s_1','x_2','x_1'], z:'0 0 0 -5 | 45', R:['0 0 1 1 | 1','0 1 0 1 | 3','1 0 0 -1 | 1'], e:'s_2', l:'s_1',
   ratio:['$1/1=1$','$3/1=3$','no limit']},
  {B:['s_2','x_2','x_1'], z:'0 0 5 0 | 50', R:['0 0 1 1 | 1','0 1 -1 0 | 2','1 0 1 0 | 2']}];
/* the same model by Big-M: all three tableaux, row 0 as aM + b */
const BIGM = [
  {B:['s_1','s_2','a_1'], z:'-M-15 -M-10 0 0 0 | -4M', R:['1 0 1 0 0 | 2','0 1 0 1 0 | 3','1 1 0 0 1 | 4'], e:'x_1', l:'s_1',
   ratio:['$2/1=2$','no limit','$4/1=4$']},
  {B:['x_1','s_2','a_1'], z:'0 -M-10 M+15 0 0 | 30-2M', R:['1 0 1 0 0 | 2','0 1 0 1 0 | 3','0 1 -1 0 1 | 2'], e:'x_2', l:'a_1',
   ratio:['no limit','$3/1=3$','$2/1=2$']},
  {B:['x_1','s_2','x_2'], z:'0 0 5 0 M+10 | 50', R:['1 0 1 0 0 | 2','0 0 1 1 -1 | 1','0 1 -1 0 1 | 2']}];
/* the minimization of Chapter 2, solved as max(-z): its last tableau */
const MINEND = {B:['s_2','x_2'], zl:'-z', z:'1 0 2 0 | -8', R:['2 0 -3 1 | 6','1 1 -1 0 | 4']};
/* the infeasible variant: the last Phase I tableau */
const INFEND = {B:['x_1','x_2','a_1'], w:'0 0 1 1 1 0 | -1', z:'0 0 15 10 0 0 | 60', R:['1 0 1 0 0 0 | 2','0 1 0 1 0 0 | 3','0 0 -1 -1 -1 1 | 1']};

/* ---- figures ---------------------------------------------------------------- */
const RLINES = [
  {a:[1,0], b:2, label:'x1 = 2', lx:2.08, ly:4.5},
  {a:[0,1], b:3, label:'x2 = 3', lx:3.7, ly:3.12},
  {a:[1,1], b:4, label:'x1 + x2 = 4', lx:3.1, ly:1.2, eq:true}];
const figRun = () => lpFig({xr:[0,4.8], yr:[0,4.8], seg:[[1,3],[2,2]], lines:RLINES,
  path:[[0,0],[0,3],[1,3],[2,2]], hollow:[[0,0,'W = 4'],[0,3,'W = 1',9,22]], dots:[[1,3,'W = 0']],
  star:[2,2], slabel:'(2, 2), z = 50',
  aria:'The running model: the feasible set is a segment of the capacity line, and the path reaches it at (1, 3)'});
const figMin = () => lpFig({xr:[0,6.6], yr:[0,5.4], region:[[0,5.4],[0,4],[3,1],[6,0],[6.6,0],[6.6,5.4]],
  lines:[{a:[1,1], b:4, label:'x1 + x2 = 4', lx:1.3, ly:3.3, ge:true}, {a:[1,3], b:6, label:'x1 + 3 x2 = 6', lx:4.6, ly:1.7, ge:true}],
  path:[[0,0],[0,2],[3,1],[0,4]], hollow:[[0,0,'W = 10'],[0,2,'W = 2']], dots:[[3,1,'z = 11']],
  star:[0,4], slabel:'(0, 4), z = 8',
  aria:'The minimization: Phase I reaches (3, 1), and Phase II moves along x1 + x2 = 4 to (0, 4)'});
const figInf = () => lpFig({xr:[0,6.6], yr:[0,6.6], region:[[0,0],[2,0],[2,3],[0,3]],
  lines:[{a:[1,0], b:2, label:'x1 = 2', lx:2.12, ly:6.1}, {a:[0,1], b:3, label:'x2 = 3', lx:5.0, ly:3.2},
         {a:[1,1], b:6, label:'x1 + x2 = 6', lx:4.2, ly:2.4, ge:true}],
  path:[[0,0],[2,0],[2,3]], hollow:[[0,0,'W = 6'],[2,0,'W = 4'],[2,3,'W = 1',-9]],
  aria:'The infeasible variant: the box of the first two rows never reaches the line x1 + x2 = 6'});

window.C4 = [

{t:'h1', num:'CHAPTER 4', text:'Solving general linear programs'},
{t:'p', lead:true, text:'The simplex method of Chapter 3 starts at the origin. A minimization, an equality, a $\\ge$ row or a negative right-hand side can remove that start. This chapter finds a first corner, or proves that none exists.'},
{t:'p', text:'Two methods do this. Phase I solves a helper problem whose optimum is a feasible corner. The Big-M method folds the same helper into the objective with a large penalty. Both then continue with ordinary simplex pivots.'},
{t:'p', text:'The running model keeps the access link of Chapter 2: video $x_1$ and data $x_2$, with revenue $15$ and $10$ per unit. Now the link must be used to exactly its capacity $4$.'},
{t:'eqbox', cap:'The running model', tex:'\\begin{aligned}\\max\\ z&=15x_1+10x_2\\\\\\text{s.t.}\\quad x_1&\\le 2\\\\x_2&\\le 3\\\\x_1+x_2&=4\\\\x_1,\\,x_2&\\ge 0\\end{aligned}'},

/* ---------------------------------------------------------------- 4.1 */
{t:'h2', num:'4.1', text:'Converting a general linear program'},
{t:'p', text:'Standard form is a maximization with $\\le$ rows, non-negative right-hand sides and $x\\ge0$. Its origin is a feasible corner, and the slacks are its first basis. Each other form is converted, one feature at a time.'},
{t:'h3', text:'Minimization'},
{t:'p', text:'Lowering $z$ is the same move as raising $-z$. So $\\min z$ is solved as $\\max(-z)$, with every objective coefficient multiplied by $-1$.'},
{t:'eq', tex:'\\min\\ z=12x_1+5x_2-7x_3\\quad\\Longleftrightarrow\\quad\\max\\ (-z)=-12x_1-5x_2+7x_3'},
{t:'p', text:'The constraints and the optimal plan do not change. In the tableau the objective row is labelled $-z$, and its right-hand side (RHS) is the value of $-z$. So $z^{*}$ is minus the final RHS of that row.'},
{t:'h3', text:'Equality constraints'},
{t:'p', text:'An equality leaves no unused part to measure, so it gets no slack. Its row then has no basic variable at the start. In the running model the origin gives $0+0=0$, which is $4$ short of the capacity.'},
{t:'h3', text:'Greater-than constraints'},
{t:'p', text:'A $\\ge$ row gets a <b>surplus variable</b>: the amount by which the left side exceeds the limit. It is subtracted.'},
{t:'eq', tex:'3x_1+5x_2\\ge 20\\quad\\Longleftrightarrow\\quad 3x_1+5x_2-s_1=20,\\ \\ s_1\\ge0'},
{t:'p', text:'At $(4,3)$ the surplus is $12+15-20=7$. At the origin it would be $-20$, which breaks $s_1\\ge0$. So a surplus cannot start the basis either.'},
{t:'eq', tex:'3x_1+5x_2-s_1+a_1=20'},
{t:'p', text:'The artificial variable $a_1$ of Section 4.2 gives the row its first basic variable. It starts at $20$.'},
{t:'h3', text:'Negative right-hand sides'},
{t:'p', text:'A row with a negative right-hand side is multiplied by $-1$ first. The inequality reverses.'},
{t:'eq', tex:'-3x_1+2x_2\\le -12\\quad\\Longleftrightarrow\\quad 3x_1-2x_2\\ge 12'},
{t:'p', text:'A slack added to the row as written would start at $-12$. After the flip the row is a $\\ge$ row and is treated as one.'},
{t:'ex', hd:'Example 4.1 &middot; Converting a model', rows:[
 ['Given','$\\min z=15x_1+10x_2$ with $x_1\\le2$, $x_2=3$, $x_1+x_2\\ge4$, $x\\ge0$.'],
 ['Find','The equation form and the number of artificial variables.'],
 ['Method','Convert the objective, then each row by its type.'],
 ['Step 1','Lowering $z$ is the same move as raising $-z$. $$\\max\\ (-z)=-15x_1-10x_2$$'],
 ['Step 2','The $\\le$ row takes a slack. The equality takes an artificial. The $\\ge$ row takes a surplus, subtracted, and an artificial. $$\\begin{aligned}x_1+s_1&=2\\\\x_2+a_1&=3\\\\x_1+x_2-s_2+a_2&=4\\end{aligned}$$'],
 ['Step 3','Phase I minimizes the sum of the artificials. $$\\min\\ W=a_1+a_2\\;\\Longleftrightarrow\\;\\max\\ (-W)=-a_1-a_2$$'],
 ['Solution','Two artificials are needed: one for the equality and one for the $\\ge$ row.'],
 ['Check','At the origin the first basis $\\{s_1,a_1,a_2\\}$ has the values $2$, $3$ and $4$, all non-negative. So $W=3+4=7$.']
]},
{t:'box', kind:'err', hd:'Common error', html:'Common error: give a $\\ge$ row a slack with $+1$. At the origin it would be negative, so it cannot start the basis.'},

/* ---------------------------------------------------------------- 4.2 */
{t:'h2', num:'4.2', text:'Phase I'},
{t:'p', text:'An <b>artificial variable</b> is added to each row that has no starting basic variable. It has no meaning in the model. A point is feasible only when every artificial is $0$.'},
{t:'eq', tex:'\\begin{aligned}x_1+s_1&=2\\\\x_2+s_2&=3\\\\x_1+x_2+a_1&=4\\end{aligned}'},
{t:'p', text:'Phase I minimizes the total violation $W$, the sum of the artificials. It is solved as $\\max(-W)$, so the usual rules apply.'},
{t:'eqbox', cap:'The Phase I problem', tex:'\\min\\ W=a_1+a_2+\\dots\\quad\\Longleftrightarrow\\quad\\max\\ (-W)', after:'At its optimum, $W=0$ gives a feasible corner, and $W>0$ proves that none exists.'},
{t:'p', text:'Here $W=a_1+a_2+\\dots\\ge0$, because every artificial is non-negative. A feasible point has every $a_i=0$, so $W=0$ there. If the minimum of $W$ is above $0$, no feasible point exists.'},
{t:'p', text:'Row $-W$ starts as $-W+a_1=0$. The basic $a_1$ must have $0$ in every objective row, so its row is subtracted. This makes the tableau proper.'},
{t:'eq', tex:'R_W\\leftarrow R_W-R_3'},
{t:'p', text:'Row $z$ is carried along below row $-W$. Phase II can then start from it without a new computation. Table 4.1 is the first tableau, at the origin with $W=4$.'},
{t:'p', text:'Row $-W$ has $-1$ under both $x_1$ and $x_2$. On a tie any of the tied columns may enter. This run takes $x_2$.'},
tab(CR, RUN[0], 'First Phase I tableau. $x_2$ enters on the tie at $-1$ in row $-W$. $s_2$ leaves with the smallest ratio $3$.', 'Running model, first Phase I tableau.'),
{t:'p', text:'The pivot element is $1$. The row operations clear the rest of the $x_2$ column, in both rows on top.'},
{t:'eq', tex:'\\begin{aligned}R_W&\\leftarrow R_W+R_2\\\\R_0&\\leftarrow R_0+10R_2\\\\R_3&\\leftarrow R_3-R_2\\end{aligned}'},
tab(CR, RUN[1], 'Second Phase I tableau, at $(0,3)$ with $W=1$. $x_1$ enters, and $a_1$ leaves with the ratio $1$.', 'Running model, second Phase I tableau.'),
{t:'p', text:'The point $(0,3)$ still breaks the capacity line: $0+3=3$. The second pivot removes the last unit of violation.'},
{t:'eq', tex:'\\begin{aligned}R_W&\\leftarrow R_W+R_3\\\\R_0&\\leftarrow R_0+15R_3\\\\R_1&\\leftarrow R_1-R_3\\end{aligned}'},
tab(CR, RUN[2], 'End of Phase I. Row $-W$ has no negative entry and RHS $0$, so $W=0$ at the corner $(1,3)$, with $z=45$.', 'Running model, end of Phase I.'),
{t:'p', text:'Taking $x_1$ on the tie gives another path. Then $s_1$ leaves first, and Phase I ends at $(2,2)$ after two pivots.'},
{t:'box', kind:'err', hd:'Common error', html:'Common error: leave row $-W$ as $-W+a_1=0$. The first pivot is then chosen from a row that is not proper, and the run goes wrong.'},

/* ---------------------------------------------------------------- 4.3 */
{t:'h2', num:'4.3', text:'Phase II and infeasibility'},
{t:'p', text:'Phase II drops row $-W$ and every artificial column. The basis found by Phase I is feasible, and row $z$ is already priced for it.'},
{t:'p', text:'An artificial can still be basic at level $0$ when Phase I ends. Pivot it out on any nonzero entry of its row first. If the row has no such entry, the row is redundant and is dropped.'},
tab(C2, RUN2[0], 'First Phase II tableau, at $(1,3)$. $s_2$ enters with $-5$, and $s_1$ leaves with the ratio $1$.', 'Running model, first Phase II tableau.'),
{t:'p', text:'The pivot element is $1$. The row operations clear the rest of the $s_2$ column.'},
{t:'eq', tex:'\\begin{aligned}R_0&\\leftarrow R_0+5R_1\\\\R_2&\\leftarrow R_2-R_1\\\\R_3&\\leftarrow R_3+R_1\\end{aligned}'},
tab(C2, RUN2[1], 'Optimal tableau. Row $z$ has no negative entry: $\\mathbf x^{*}=(2,2)$, $s_2=1$ and $z^{*}=50$.', 'Running model, optimal tableau.'),
{t:'p', text:'Raising $s_2$ frees the limit $x_2\\le3$. The plan slides down the capacity line until $x_1\\le2$ stops it.'},
{t:'fig', svg:()=>narrow(figRun(),62), cap:'The running model. The feasible set is the thick segment of the capacity line. Hollow points still have a positive artificial. Phase I reaches the segment at $(1,3)$, and Phase II moves along it to $(2,2)$.', short:'Both phases on the running model.'},
{t:'ex', hd:'Example 4.2 &middot; A minimization in two phases', rows:[
 ['Given','$\\min z=3x_1+2x_2$ with $x_1+x_2\\ge4$, $x_1+3x_2\\ge6$, $x\\ge0$.'],
 ['Find','The first feasible corner and the optimum.'],
 ['Method','Solve $\\max(-z)$. Each row takes a surplus and an artificial, so $W=a_1+a_2=4+6=10$ at the origin.'],
 ['Step 1','Write the two objective rows. Row $-W$ must hold $0$ under the basic $a_1$ and $a_2$, so subtract both constraint rows from it: $R_W\\leftarrow R_W-R_1-R_2$. $$\\begin{aligned}\\max\\ (-z)&=-3x_1-2x_2\\\\-W+a_1+a_2&=0\\\\-W-2x_1-4x_2+s_1+s_2&=-10\\end{aligned}$$'],
 ['Step 2','$x_2$ enters: $-4$ is the most negative entry of row $-W$. The ratios are $4/1=4$ and $6/3=2$, so $a_2$ leaves on the pivot $3$. $$\\begin{aligned}R_2&\\leftarrow R_2\\div3\\\\R_W&\\leftarrow R_W+4R_2\\\\R_0&\\leftarrow R_0-2R_2\\\\R_1&\\leftarrow R_1-R_2\\end{aligned}$$ The corner is $(0,2)$ with $W=2$.'],
 ['Step 3','Row $-W$ holds $-\\tfrac{2}{3}$ under $x_1$ and $-\\tfrac{1}{3}$ under $s_2$. The more negative, $x_1$, enters. The ratios are $2\\div\\tfrac{2}{3}=3$ and $2\\div\\tfrac{1}{3}=6$, so $a_1$ leaves on the pivot $\\tfrac{2}{3}$. $$\\begin{aligned}R_1&\\leftarrow R_1\\div\\tfrac{2}{3}\\\\R_W&\\leftarrow R_W+\\tfrac{2}{3}R_1\\\\R_0&\\leftarrow R_0-\\tfrac{7}{3}R_1\\\\R_2&\\leftarrow R_2-\\tfrac{1}{3}R_1\\end{aligned}$$ Now $W=0$. So $(3,1)$ is the first feasible corner, with $z=3(3)+2(1)=11$.'],
 ['Step 4','Phase II drops row $-W$ and the artificials. Row $-z$ reads $0,\\ 0,\\ \\tfrac{7}{2},\\ -\\tfrac{1}{2}$ under $x_1,x_2,s_1,s_2$, so $s_2$ enters. Only row $x_1$ has a positive entry: $3\\div\\tfrac{1}{2}=6$. So $x_1$ leaves. $$\\begin{aligned}R_1&\\leftarrow R_1\\div\\tfrac{1}{2}\\\\R_0&\\leftarrow R_0+\\tfrac{1}{2}R_1\\\\R_2&\\leftarrow R_2+\\tfrac{1}{2}R_1\\end{aligned}$$'],
 ['Solution','Row $-z$ has no negative entry and RHS $-8$. So $\\mathbf x^{*}=(0,4)$ and $z^{*}=8$. Table 4.6 is the final tableau.'],
 ['Check','At $(0,4)$: $0+4=4\\ge4$ and $0+12=12\\ge6$. The cost is $3(0)+2(4)=8$.']
]},
tab(C2, MINEND, 'Final tableau of Example 4.2. Row $-z$ has RHS $-8$, so $z^{*}=8$ at $\\mathbf x^{*}=(0,4)$.', 'Minimization, final tableau.'),
{t:'fig', svg:()=>narrow(figMin(),62), cap:'The minimization of Example 4.2. Phase I goes $(0,0)\\to(0,2)\\to(3,1)$, and Phase II moves along $x_1+x_2=4$ to $(0,4)$.', short:'Both phases on the minimization.'},
{t:'h3', text:'Detecting infeasibility'},
{t:'p', text:'If Phase I reaches its optimum with $W>0$, no point meets every constraint, and Phase II never starts. Only the optimal value decides: a positive $W$ in the middle of Phase I says nothing yet.'},
{t:'p', text:'Replace the capacity row by $x_1+x_2\\ge6$. With $x_1\\le2$ and $x_2\\le3$ the sum is at most $5$.'},
{t:'p', text:'At the origin $W=a_1=6-0-0=6$. Row $-W$ must hold $0$ under the basic $a_1$, so row $3$, the row of $a_1$, is subtracted from it: $R_W\\leftarrow R_W-R_3$.'},
{t:'eq', tex:'\\begin{aligned}-W+a_1&=0\\\\-W-x_1-x_2+s_3&=-6\\end{aligned}'},
{t:'p', text:'Row $-W$ ties at $-1$ under $x_1$ and $x_2$, and this run takes the smaller index. $x_1$ enters. The ratios are $2/1=2$ for $s_1$ and $6/1=6$ for $a_1$, so $s_1$ leaves on the pivot $1$.'},
{t:'eq', tex:'\\begin{aligned}R_W&\\leftarrow R_W+R_1\\\\R_0&\\leftarrow R_0+15R_1\\\\R_3&\\leftarrow R_3-R_1\\end{aligned}'},
{t:'p', text:'Now $W=4$ at $(2,0)$. Next $x_2$ enters: its $-1$ is the only negative entry of row $-W$. The ratios are $3/1=3$ for $s_2$ and $4/1=4$ for $a_1$, so $s_2$ leaves on the pivot $1$.'},
{t:'eq', tex:'\\begin{aligned}R_W&\\leftarrow R_W+R_2\\\\R_0&\\leftarrow R_0+10R_2\\\\R_3&\\leftarrow R_3-R_2\\end{aligned}'},
{t:'p', text:'This gives $W=1$ at $(2,3)$.'},
tab(CI, INFEND, 'The last Phase I tableau of the infeasible variant. Row $-W$ has no negative entry, but its RHS is $-1$: $W^{*}=1>0$.', 'Infeasible variant, end of Phase I.'),
{t:'fig', svg:()=>narrow(figInf(),58), cap:'The infeasible variant. The shaded box meets the first two rows, but it never reaches $x_1+x_2=6$. Phase I stops at $(2,3)$ with $W=1$.', short:'An infeasible program.'},
{t:'box', kind:'err', hd:'Common error', html:'Common error: call a program infeasible when $W$ is still positive before the Phase I optimum. Pivot until row $-W$ has no negative entry, then read $W$.'},

/* ---------------------------------------------------------------- 4.4 */
{t:'h2', num:'4.4', text:'The Big-M method'},
{t:'p', text:'The Big-M method keeps one objective. Each artificial is charged a penalty $M$, larger than any other number in the problem.'},
{t:'eq', tex:'\\max\\ z=15x_1+10x_2-Ma_1'},
{t:'p', text:'$M$ stays a symbol. Each entry of row $0$ is written $aM+b$. Two entries are compared by $a$ first, and by $b$ only when the $a$ parts are equal. So $-2M-4$ is more negative than $-M-5$.'},
{t:'p', text:'Row $0$ starts as $z-15x_1-10x_2+Ma_1=0$. Clearing the basic $a_1$ subtracts $M$ times its row.'},
{t:'eq', tex:'R_0\\leftarrow R_0-M\\,R_3'},
{t:'p', text:'The $M$ parts of row $0$ are row $-W$ of Phase I, and here they tie at $-1$. The constant parts then decide: $-15$ is more negative than $-10$. So Big-M takes $x_1$, where the two-phase run took $x_2$.'},
tab(CR, BIGM[0], 'First Big-M tableau. $x_1$ enters with $-M-15$. $s_1$ leaves with the smallest ratio $2$.', 'Running model, first Big-M tableau.'),
{t:'eq', tex:'R_0\\leftarrow R_0+(M+15)\\,R_1'},
tab(CR, BIGM[1], 'Second Big-M tableau, at $(2,0)$ with $a_1=2$. $x_2$ enters with $-M-10$, and $a_1$ leaves with the smallest ratio $2$.', 'Running model, second Big-M tableau.'),
{t:'eq', tex:'R_0\\leftarrow R_0+(M+10)\\,R_3'},
tab(CR, BIGM[2], 'Final Big-M tableau. No entry is negative. The column $a_1$ holds $M+10$, so $a_1$ never returns.', 'Running model, final Big-M tableau.'),
{t:'p', text:'The values are $-4M$, $30-2M$ and $50$. Big-M reaches $(2,2)$ by way of $(2,0)$, in one pivot fewer than the two-phase run.'},
{t:'p', text:'Infeasibility shows in the same way. The penalty is $MW$ with $W=\\sum a_i\\ge0$, and a feasible point has $W=0$. So if the tableau is optimal and an artificial is still positive, no feasible point exists. On the infeasible variant the run stops at $(2,3)$ with $a_1=1$ and $z=60-M$.'},
{t:'box', kind:'warn', hd:'A numeric $M$', html:'A solver that puts a number in place of $M$ meets two risks. A value too small leaves an artificial positive and gives a wrong optimum. A very large value loses digits to round-off.'},

/* ---------------------------------------------------------------- 4.5 */
{t:'h2', num:'4.5', text:'Sensitivity and linear programming in practice'},
{t:'p', text:'Sensitivity analysis asks how the optimum responds when the data change a little. The final tableau answers it without a new run.'},
{t:'p', text:'The <b>shadow price</b> of a row is the gain in $z^{*}$ from one more unit of its right-hand side, while the optimal basis stays feasible. A row with unused room has price $0$.'},
{t:'table', cap:'Shadow prices of the running model, read from its optimal tableaux.', short:'Shadow prices of the running model.',
 head:['Row','Price','Read from'],
 rows:[['$x_1\\le2$','$5$','row $z$, column $s_1$'],['$x_2\\le3$','$0$','$s_2=1$ is basic'],['$x_1+x_2=4$','$10$','Big-M column $a_1$: $M+10$']]},
{t:'p', text:'Row $z$ of the final tableau reads $z=50-5s_1$ when $a_1=0$. One more unit of $b_1$ is the same as $s_1=-1$, so $z$ rises by $5$.'},
{t:'p', text:'A capacity of $5$ gives the plan $(2,3)$ and $z^{*}=50+10=60$, as the price of $10$ predicts.'},
{t:'h3', text:'Range of a right-hand side'},
{t:'p', text:'The final tableau is $B^{-1}$ times the data, where $B$ holds the basic columns of the original data. Its right-hand side is $B^{-1}b$. A change $\\Delta$ in $b_1$ changes $b$ by $\\Delta e_1$, where $e_1$ is the unit vector of row $1$.'},
{t:'eq', tex:'B^{-1}(b+\\Delta e_1)=B^{-1}b+\\Delta\\,B^{-1}e_1'},
{t:'p', text:'The original column $s_1$ is $e_1$. So $B^{-1}e_1$ is the column $s_1$ of the final tableau, namely $1,\\ -1,\\ 1$.'},
{t:'p', text:'Write $b_1=2+\\Delta$. The new RHS is the old one plus $\\Delta$ times that column. The basis stays optimal while every basic value stays non-negative.'},
{t:'eq', tex:'\\begin{aligned}s_2&=1+\\Delta\\ge0&&\\Rightarrow\\Delta\\ge-1\\\\x_2&=2-\\Delta\\ge0&&\\Rightarrow\\Delta\\le2\\\\x_1&=2+\\Delta\\ge0&&\\Rightarrow\\Delta\\ge-2\\end{aligned}'},
{t:'p', text:'So $-1\\le\\Delta\\le2$, that is $1\\le b_1\\le4$. Inside the range $z^{*}=50+5\\Delta$: $b_1=1$ gives $45$, and $b_1=4$ gives $60$.'},
{t:'h3', text:'Range of an objective coefficient'},
{t:'p', text:'A change in a cost changes row $z$, never a constraint’s right side. With $c_1=15+\\delta$, row $z$ first gets $-\\delta$ under the basic $x_1$. Clearing it adds $\\delta$ times the row of $x_1$.'},
{t:'p', text:'That row holds $1$ under $s_1$ and $0$ under the Big-M column $a_1$. So the entry under $s_1$ becomes $5+\\delta$, and the entry $M+10$ under $a_1$ stays.'},
{t:'p', text:'The plan stays optimal for $\\delta\\ge-5$, that is $c_1\\ge10$. A larger $c_1$ only raises the entry under $s_1$, so $c_1$ has no upper bound.'},
{t:'p', text:'At $c_1=10$ the objective lines run parallel to the capacity line, and both ends of the segment tie. Below $10$ the optimum moves to $(1,3)$.'},
{t:'h3', text:'Algorithms and solvers'},
{t:'ul', items:['<b>Revised simplex</b> keeps $B^{-1}$, not the whole tableau.','<b>Dual simplex</b> keeps row $0$ optimal and repairs feasibility. It restarts well after a right-hand side changes.','<b>Interior-point methods</b> take a few expensive steps through the inside of the region. They suit very large models.']},
{t:'p', text:'Around the iterations a solver runs presolve, which removes redundant rows and fixed variables, and scaling, which evens out coefficient sizes. A warm start reuses an earlier basis.'},
{t:'p', text:'An infeasible model can come with an <b>irreducible infeasible subset</b> (IIS). It is a set of constraints that cannot hold together, while removing any one of them makes the rest feasible. It is minimal in that sense, but it need not have the fewest constraints of all such sets. In the infeasible variant every pair of rows can hold, so the IIS is all three rows.'},
{t:'box', kind:'err', hd:'Common error', html:'Common error: use a shadow price outside its range. Beyond $b_1=4$ the basis changes, and one more unit of $b_1$ adds nothing.'}

];
})();
