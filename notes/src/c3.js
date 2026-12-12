/* Course notes — Chapter 3, The simplex method.

   The chapter follows Module 3 in its order: corners as basic feasible
   solutions, the entering variable and the minimum-ratio test, the simplex
   tableau with a full run, and the special cases (ties, degeneracy,
   cycling, unboundedness, multiple optima). It uses the traffic-mix program
   of Chapter 2 throughout. Every number here is also stated on a slide and
   recomputed in verify/verify_m3.py. Section 3.3 closes with a program
   in three variables, solved pivot by pivot.

   Each tableau is a table: the entering column is marked "in", the leaving
   row "out", and the pivot element is boxed, so no state rests on colour. */
(function(){

const COL = { region:'#4A7A46', constraint:'#28567E', objective:'#C08422', iterate:'#6A4C93',
              ink:'#1F2A36', muted:'#6B7682', grid:'#E3E6EA' };

/* ---- a small plotter for two-variable programs ------------------------------
   o: {xr, yr, W, H, region:[[x,y],…], lines:[{a,b,label,lx,ly,side,anchor}],
       paths:[{pts, dash}], dots:[[x,y]], star:[x,y], slabel, ray:{p,d}} */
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
  /* a variable name x1, x2 or z is set italic, with its index lowered */
  const vars = t => String(t).replace(/\b([xz])(\d)?\b/g, (m, n, d) => `<tspan font-style="italic">${n}</tspan>`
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
  /* the feasible region */
  if(o.region) s += `<polygon points="${o.region.map(p => f(X(p[0])) + ',' + f(Y(p[1]))).join(' ')}"`
    + ` fill="${COL.region}" fill-opacity=".16" stroke="none"/>`;
  s += `<path d="M${f(X(xa))},${f(Y(ya))}H${f(X(xb))}M${f(X(xa))},${f(Y(ya))}V${f(Y(yb))}" stroke="${COL.ink}" stroke-width="1.3"/>`;
  /* constraint lines, with short ticks on the feasible side */
  (o.lines || []).forEach(l => {
    const seg = clip(l.a, l.b); if(!seg) return;
    const [p, q] = seg.map(v => [X(v[0]), Y(v[1])]);
    s += `<path d="M${f(p[0])},${f(p[1])}L${f(q[0])},${f(q[1])}" stroke="${COL.constraint}" stroke-width="2"/>`;
    let nx = -l.a[0] / (xb - xa), ny = l.a[1] / (yb - ya);
    const n = Math.hypot(nx, ny); nx /= n; ny /= n;
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    for(let u = 14; u < len - 6; u += 28){
      const x = p[0] + (q[0] - p[0]) * u / len, y = p[1] + (q[1] - p[1]) * u / len;
      s += `<path d="M${f(x)},${f(y)}l${f(7*nx)},${f(7*ny)}" stroke="${COL.constraint}" stroke-width="1.4"/>`;
    }
    if(l.label) s += lab(X(l.lx), Y(l.ly), l.label, COL.constraint, l.anchor);
  });
  /* the paths of the method: solid, or dashed for a second path */
  (o.paths || []).forEach(pa => { s += `<path d="M${pa.pts.map(p => f(X(p[0])) + ',' + f(Y(p[1]))).join('L')}" fill="none"`
    + ` stroke="${COL.iterate}" stroke-width="3.4" stroke-linejoin="round"${pa.dash ? ' stroke-dasharray="8 6"' : ''} opacity=".85"/>`; });
  /* a ray of feasible points */
  if(o.ray){ const [p, d] = [o.ray.p, o.ray.d], q = [p[0] + d[0], p[1] + d[1]];
    s += `<path d="M${f(X(p[0]))},${f(Y(p[1]))}L${f(X(q[0]))},${f(Y(q[1]))}" stroke="${COL.objective}" stroke-width="2.4" marker-end="url(#arr${o.id})"/>`; }
  /* corners and the optimum */
  (o.dots || []).forEach(p => { s += `<circle cx="${f(X(p[0]))}" cy="${f(Y(p[1]))}" r="3.6" fill="${COL.ink}"/>`
    + (p[2] ? lab(X(p[0]) + (p[3] || 8), Y(p[1]) - 8, p[2], COL.ink, p[3] < 0 ? 'end' : 'start', 13) : ''); });
  if(o.star){ const cx = X(o.star[0]), cy = Y(o.star[1]), pts = [];
    for(let k = 0; k < 10; k++){ const r = k % 2 ? 4.4 : 10, t = -Math.PI/2 + k*Math.PI/5; pts.push(f(cx + r*Math.cos(t)) + ',' + f(cy + r*Math.sin(t))); }
    s += `<polygon points="${pts.join(' ')}" fill="${COL.objective}" stroke="${COL.ink}" stroke-width="1"/>`;
    if(o.slabel) s += lab(cx + 12, cy - 12, o.slabel, COL.ink); }
  s += lab(W - Rm, H - 8, 'x1', COL.ink, 'end', 16) + lab(L + 10, T - 12, 'x2', COL.ink, 'start', 16);
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${o.aria}">
    <defs><marker id="arr${o.id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
    <path d="M0,0L10,5L0,10z" fill="${COL.objective}"/></marker></defs>${s}</svg>`;
}
/* A figure drawn for a column is set narrower than the text. */
const narrow = (s, pct) => `<div style="max-width:${pct}%;margin:0 auto">${s}</div>`;

/* ---- tableaux --------------------------------------------------------------
   t: {B:[…], z:'-5 -4 0 0 0 | 0', R:['1 0 1 0 0 | 3', …], e, l, ratio:[…]}.
   A number a/b is set as a small fraction; the pivot is boxed. */
const C5 = ['x_1','x_2','s_1','s_2','s_3'], C4 = ['x_1','x_2','s_1','s_2'];
const num = v => { const m = /^(-?)(\d+)\/(\d+)$/.exec(v); return m ? `${m[1] ? '-' : ''}\\tfrac{${m[2]}}{${m[3]}}` : v; };
const cells = r => r.replace('|', ' ').trim().split(/\s+/);
function tab(cols, t, cap, short){
  const j = cols.indexOf(t.e), i = t.B.indexOf(t.l), rat = t.ratio;
  const head = ['Basic'].concat(cols.map(c => `$${c}$` + (c === t.e ? ' in' : '')), ['RHS'], rat ? ['Ratio'] : []);
  const line = (name, r, k) => [name].concat(cells(r).map((v, c) =>
    `$${k === i && c === j ? `\\boxed{${num(v)}}` : num(v)}$`), rat ? [k < 0 ? '' : rat[k]] : []);
  const rows = [line('$z$', t.z, -1)].concat(t.R.map((r, k) => line(`$${t.B[k]}$` + (k === i ? ' out' : ''), r, k)));
  return {t:'table', cap, short, head, rows};
}

/* the traffic mix: max 15x1 + 10x2, x1 <= 2, x2 <= 3, x1 + x2 <= 4 */
const MIX = [
  {B:['s_1','s_2','s_3'], z:'-15 -10 0 0 0 | 0', R:['1 0 1 0 0 | 2','0 1 0 1 0 | 3','1 1 0 0 1 | 4'], e:'x_1', l:'s_1',
   ratio:['$2/1=2$','no limit','$4/1=4$']},
  {B:['x_1','s_2','s_3'], z:'0 -10 15 0 0 | 30', R:['1 0 1 0 0 | 2','0 1 0 1 0 | 3','0 1 -1 0 1 | 2'], e:'x_2', l:'s_3',
   ratio:['no limit','$3/1=3$','$2/1=2$']},
  {B:['x_1','s_2','x_2'], z:'0 0 5 0 10 | 50', R:['1 0 1 0 0 | 2','0 0 1 1 -1 | 1','0 1 -1 0 1 | 2']}];
/* the degenerate variant: the capacity row becomes 3x1 + x2 <= 6 */
const DEG = [
  {B:['s_1','s_2','s_3'], z:'-15 -10 0 0 0 | 0', R:['1 0 1 0 0 | 2','0 1 0 1 0 | 3','3 1 0 0 1 | 6'], e:'x_1', l:'s_1',
   ratio:['$2/1=2$','no limit','$6/3=2$']},
  {B:['x_1','s_2','s_3'], z:'0 -10 15 0 0 | 30', R:['1 0 1 0 0 | 2','0 1 0 1 0 | 3','0 1 -3 0 1 | 0'], e:'x_2', l:'s_3',
   ratio:['no limit','$3/1=3$','$0/1=0$']},
  {B:['x_1','s_2','x_2'], z:'0 0 -15 0 10 | 30', R:['1 0 1 0 0 | 2','0 0 3 1 -1 | 3','0 1 -3 0 1 | 0'], e:'s_1', l:'s_2',
   ratio:['$2/1=2$','$3/3=1$','no limit']},
  {B:['x_1','s_1','x_2'], z:'0 0 0 5 5 | 45', R:['1 0 0 -1/3 1/3 | 1','0 0 1 1/3 -1/3 | 1','0 1 0 1 0 | 3']}];
/* the unbounded program of Chapter 2, after its first pivot */
const UNB = {B:['s_1','x_1'], z:'0 -3 0 1 | 2', R:['0 -1 1 1 | 3','1 -2 0 1 | 2'], e:'x_2', ratio:['no limit','no limit']};
/* objective 10x1 + 10x2 on the traffic-mix region: the optimal tableau */
const TIE = {B:['x_1','s_2','x_2'], z:'0 0 0 0 10 | 40', R:['1 0 1 0 0 | 2','0 0 1 1 -1 | 1','0 1 -1 0 1 | 2'], e:'s_1', l:'s_2',
   ratio:['$2/1=2$','$1/1=1$','no limit']};

const MIXLINES = [
  {a:[1,0], b:2, label:'x1 = 2', lx:2.08, ly:4.5},
  {a:[0,1], b:3, label:'x2 = 3', lx:3.6, ly:3.12},
  {a:[1,1], b:4, label:'x1 + x2 = 4', lx:3.4, ly:0.9}
];
const figPath = () => lpFig({id:'p', xr:[0,4.8], yr:[0,4.8], region:[[0,0],[2,0],[2,2],[1,3],[0,3]],
  lines:MIXLINES, paths:[{pts:[[0,0],[2,0],[2,2]]}, {pts:[[0,0],[0,3],[1,3],[2,2]], dash:true}],
  dots:[[0,0,'z = 0'],[2,0,'z = 30'],[0,3,'z = 30'],[1,3,'z = 45']], star:[2,2], slabel:'(2, 2), z = 50',
  aria:'The traffic-mix region with two simplex paths to the optimum (2, 2)'});
const figDeg = () => lpFig({id:'d', xr:[0,4.8], yr:[0,4.8], region:[[0,0],[2,0],[1,3],[0,3]],
  lines:[{a:[1,0], b:2, label:'x1 = 2', lx:2.08, ly:4.5}, {a:[0,1], b:3, label:'x2 = 3', lx:3.6, ly:3.12},
         {a:[3,1], b:6, label:'3 x1 + x2 = 6', lx:0.72, ly:4.45}],
  paths:[{pts:[[0,0],[2,0],[1,3]]}], dots:[[0,0,'z = 0'],[2,0,'z = 30 (twice)']], star:[1,3], slabel:'z = 45',
  aria:'Three lines meet at the corner (2, 0), and the path stays there for one pivot'});

/* the three-variable program: max 20x1 + 30x2 + 40x3 with three <= rows */
const C6 = ['x_1','x_2','x_3','s_1','s_2','s_3'];
const T3 = [
  {B:['s_1','s_2','s_3'], z:'-20 -30 -40 0 0 0 | 0', R:['1 2 3 1 0 0 | 240','1 1 2 0 1 0 | 160','2 1 1 0 0 1 | 200'], e:'x_3', l:'s_1',
   ratio:['$240/3=80$','$160/2=80$','$200/1=200$']},
  {B:['x_3','s_2','s_3'], z:'-20/3 -10/3 0 40/3 0 0 | 3200', R:['1/3 2/3 1 1/3 0 0 | 80','1/3 -1/3 0 -2/3 1 0 | 0','5/3 1/3 0 -1/3 0 1 | 120'], e:'x_1', l:'s_2',
   ratio:['$80\\div\\tfrac13=240$','$0\\div\\tfrac13=0$','$120\\div\\tfrac53=72$']},
  {B:['x_3','x_1','s_3'], z:'0 -10 0 0 20 0 | 3200', R:['0 1 1 1 -1 0 | 80','1 -1 0 -2 3 0 | 0','0 2 0 3 -5 1 | 120'], e:'x_2', l:'s_3',
   ratio:['$80/1=80$','no limit','$120/2=60$']},
  {B:['x_3','x_1','x_2'], z:'0 0 0 15 -5 5 | 3800', R:['0 0 1 -1/2 3/2 -1/2 | 20','1 0 0 -1/2 1/2 1/2 | 60','0 1 0 3/2 -5/2 1/2 | 60'], e:'s_2', l:'x_3',
   ratio:['$20\\div\\tfrac32=\\tfrac{40}{3}$','$60\\div\\tfrac12=120$','no limit']},
  {B:['s_2','x_1','x_2'], z:'0 0 10/3 40/3 0 10/3 | 11600/3', R:['0 0 2/3 -1/3 1 -1/3 | 40/3','1 0 -1/3 -1/3 0 2/3 | 160/3','0 1 5/3 2/3 0 -1/3 | 280/3']}];
/* its seven corners in an oblique view: x1 down to the right, x2 right, x3 up */
const V3D = {V1:[60,60,20], V2:[0,0,80], V3:[160/3,280/3,0], V4:[0,120,0], V5:[80,0,40], V6:[100,0,0], V7:[0,0,0]};
function fig3d(){
  const f = v => v.toFixed(1), pr = p => [70 + 2.2*(0.5*p[0] + 0.9*p[1]), 250 + 2.2*(0.35*p[0] - 0.28*p[1] - p[2])];
  const at = id => pr(V3D[id]);
  const lab = (x, y, t, a) => `<text x="${f(x)}" y="${f(y)}" font-size="14" fill="${COL.ink}" text-anchor="${a||'start'}"`
    + ` font-family="KaTeX_Main,'Times New Roman',serif" stroke="#fff" stroke-width="3" paint-order="stroke">${t}</text>`;
  const sub = (n, d) => `<tspan font-style="italic">${n}</tspan><tspan dy="4" font-size="10">${d}</tspan><tspan dy="-4"> </tspan>`;
  const seg = (p, q, col, w, dash) => `<path d="M${f(p[0])},${f(p[1])}L${f(q[0])},${f(q[1])}" stroke="${col}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''} fill="none"/>`;
  let s = '';
  /* the faces seen from the front */
  [['V7','V6','V5','V2'], ['V2','V4','V3','V1'], ['V2','V1','V5'], ['V3','V6','V5','V1']].forEach(fc =>
    s += `<polygon points="${fc.map(id => at(id).map(f).join(',')).join(' ')}" fill="${COL.region}" fill-opacity=".14"/>`);
  /* the axes past the polyhedron, then the edges; the edge V7-V4 lies behind */
  [[[100,0,0],[118,0,0],1,[8,16]], [[0,120,0],[0,145,0],2,[6,4]], [[0,0,80],[0,0,100],3,[8,4]]].forEach(([a, b, k, d]) => {
    const p = pr(a), q = pr(b); s += seg(p, q, COL.muted, 1.2) + lab(q[0]+d[0], q[1]+d[1], sub('x', k)); });
  [['V7','V2'],['V7','V6'],['V2','V4'],['V2','V1'],['V2','V5'],['V4','V3'],['V3','V1'],['V3','V6'],['V1','V5'],['V5','V6']]
    .forEach(([u, v]) => s += seg(at(u), at(v), COL.constraint, 1.6));
  s += seg(at('V7'), at('V4'), COL.muted, 1.2, '5 4');
  /* the path of the search, V7 -> V2 -> V1 -> V3 */
  s += `<path d="M${['V7','V2','V1','V3'].map(id => at(id).map(f).join(',')).join('L')}" fill="none" stroke="${COL.iterate}" stroke-width="3.4" stroke-linejoin="round" opacity=".85"/>`;
  const off = {V1:[0,22,'middle'], V2:[-10,4,'end'], V3:[12,14,'start'], V4:[0,-12,'middle'], V5:[-10,-6,'end'], V6:[-10,8,'end'], V7:[-10,6,'end']};
  Object.keys(V3D).forEach(id => { const [x, y] = at(id), [dx, dy, a] = off[id];
    s += id === 'V3' ? '' : `<circle cx="${f(x)}" cy="${f(y)}" r="3.4" fill="${COL.ink}"/>`;
    s += lab(x+dx, y+dy, sub('V', id[1]), a); });
  const [cx, cy] = at('V3'), pts = [];
  for(let k = 0; k < 10; k++){ const r = k % 2 ? 4.4 : 10, t = -Math.PI/2 + k*Math.PI/5; pts.push(f(cx + r*Math.cos(t)) + ',' + f(cy + r*Math.sin(t))); }
  s += `<polygon points="${pts.join(' ')}" fill="${COL.objective}" stroke="${COL.ink}" stroke-width="1"/>`;
  return `<svg viewBox="0 0 440 372" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="The polyhedron of the three-variable program with corners V1 to V7 and the simplex path to V3">${s}</svg>`;
}

window.C3 = [

{t:'h1', num:'CHAPTER 3', text:'The simplex method'},
{t:'p', lead:true, text:'The simplex method solves a linear program by walking from corner to corner of the feasible region. Each move raises the objective, and the walk stops at a corner no neighbour can beat.'},
{t:'p', text:'Chapter 2 showed that an optimum, when one exists, sits at a corner. This chapter turns corners into algebra, then gives the rules for one move, and finally writes the whole method as a table. The traffic-mix program of Chapter 2 is the running example.'},
{t:'eqbox', cap:'The traffic-mix program', tex:'\\begin{aligned}\\max\\ z&=15x_1+10x_2\\\\\\text{s.t.}\\quad x_1&\\le 2\\\\x_2&\\le 3\\\\x_1+x_2&\\le 4\\\\x_1,\\,x_2&\\ge 0\\end{aligned}'},

/* ---------------------------------------------------------------- 3.1 */
{t:'h2', num:'3.1', text:'Corners and basic feasible solutions'},
{t:'p', text:'Two corners are <b>adjacent</b> when an edge of the region joins them. Adjacent corners share all but one of their tight constraint lines. The corners $(2,0)$ and $(2,2)$ are adjacent: both lie on $x_1=2$.'},
{t:'p', text:'The method rests on one property. If no adjacent corner has a larger $z$, the corner is optimal. So a search never needs to look beyond its neighbours.'},
{t:'p', text:'The reason is convexity. Suppose a feasible point $P$ has a larger $z$ than the corner $V$. The region is convex, so the segment from $V$ to $P$ lies inside it.'},
{t:'p', text:'The direction from $V$ to $P$ is a non-negative mix of the edge directions at $V$. Since $z$ is linear, it rises along at least one of those edges. The adjacent corner at its end has a larger $z$. If the edge never ends, $z$ is unbounded.'},
{t:'p', text:'The number of corners is also finite. With $n$ variables, a corner is fixed by choosing $n$ of the $m$ boundary lines, the sign limits $x_j\\ge0$ included. So there are at most $\\binom{m}{n}$ corners. The traffic mix has at most $\\binom{5}{2}=10$.'},
{t:'p', text:'To compute with corners, each $\\le$ constraint gets a <b>slack variable</b>: the unused part of its limit. The slack turns the inequality into an equation.'},
{t:'eq', tex:'x_1+x_2\\le 4\\quad\\Longleftrightarrow\\quad x_1+x_2+s_3=4,\\ \\ s_3\\ge0'},
{t:'p', text:'With one slack per constraint the traffic mix becomes three equations in five variables.'},
{t:'eq', tex:'\\begin{aligned}x_1+s_1&=2\\\\x_2+s_2&=3\\\\x_1+x_2+s_3&=4\\end{aligned}'},
{t:'p', text:'Five variables and three equations leave $5-3=2$ <b>degrees of freedom</b>. Set two variables to $0$ and solve the equations for the other three. The two set to zero are <b>nonbasic</b>, and the three solved for are <b>basic</b>.'},
{t:'p', text:'The result is a <b>basic solution</b>. It is a <b>basic feasible solution</b> when every variable is at least $0$. The basic feasible solutions are exactly the corners of the region.'},
{t:'table', cap:'All ten ways to choose two nonbasic variables in the traffic mix.', short:'Basic solutions of the traffic mix.',
 head:['Nonbasic','$(x_1,x_2)$','Slacks $(s_1,s_2,s_3)$','Feasible'],
 rows:[['$x_1,x_2$','$(0,0)$','$(2,3,4)$','yes'],['$x_1,s_2$','$(0,3)$','$(2,0,1)$','yes'],['$x_1,s_3$','$(0,4)$','$(2,-1,0)$','no'],
       ['$x_2,s_1$','$(2,0)$','$(0,3,2)$','yes'],['$x_2,s_3$','$(4,0)$','$(-2,3,0)$','no'],['$s_1,s_2$','$(2,3)$','$(0,0,-1)$','no'],
       ['$s_1,s_3$','$(2,2)$','$(0,1,0)$','yes'],['$s_2,s_3$','$(1,3)$','$(1,0,0)$','yes'],['$x_1,s_1$','none','$x_1=0$ and $x_1=2$ clash','no'],
       ['$x_2,s_2$','none','$x_2=0$ and $x_2=3$ clash','no']]},
{t:'p', text:'Five of the ten choices give feasible basic solutions, and these are the five corners of Chapter 2. Two choices give no solution at all, because their equations contradict each other.'},
{t:'p', text:'A basic variable is often positive, but it can be $0$. Section 3.4 shows when this happens.'},
{t:'box', kind:'err', hd:'Common error', html:'Common error: call a basic variable "the nonzero variable". A basic variable is one the equations are solved for. Its value can be $0$.'},

/* ---------------------------------------------------------------- 3.2 */
{t:'h2', num:'3.2', text:'Entering variable and minimum-ratio test'},
{t:'p', text:'One move of the method swaps one nonbasic variable into the basis and one basic variable out. Two rules decide the swap.'},
{t:'h3', text:'Pick the entering variable'},
{t:'p', text:'At the origin both $x_1$ and $x_2$ are nonbasic. Raising $x_1$ by one unit adds $15$ to $z$, and raising $x_2$ adds $10$. The <b>entering variable</b> is the nonbasic variable with the largest rate of increase: here $x_1$.'},
{t:'p', text:'The rule compares rates, not total gains. Moving along $x_1$ gains $15\\times2=30$, and moving along $x_2$ would gain $10\\times3=30$. The total gains are equal, so only the rate can decide. Both choices still lead to the same optimum.'},
{t:'h3', text:'Pick the leaving variable'},
{t:'p', text:'Raise $x_1$ from $0$ and keep $x_2=0$. Each basic variable changes with it.'},
{t:'eq', tex:'\\begin{aligned}s_1&=2-x_1\\ge0&&\\Rightarrow x_1\\le 2\\\\s_2&=3&&\\text{no bound}\\\\s_3&=4-x_1\\ge0&&\\Rightarrow x_1\\le 4\\end{aligned}'},
{t:'p', text:'The tightest limit wins. This is the <b>minimum-ratio test</b>. Divide each right-hand side by the entry of the entering column, over rows with a positive entry only. Then take the smallest ratio.'},
{t:'eqbox', cap:'Minimum-ratio test', tex:'\\theta=\\min_{i\\,:\\,a_{iq}>0}\\ \\frac{b_i}{a_{iq}}', after:'Here $q$ is the entering column. A row with $a_{iq}\\le0$ never reaches zero as $x_q$ grows, so it gives no bound.'},
{t:'p', text:'For $x_1$ the ratios are $2$ for $s_1$ and $4$ for $s_3$. So $x_1=2$, $s_1$ falls to $0$ and leaves the basis. The new corner is $(2,0)$ with $z=30$.'},
{t:'ex', hd:'Example 3.1 &middot; The second move', rows:[
 ['Given','The corner $(2,0)$ with basis $\\{x_1,s_2,s_3\\}$. In terms of the nonbasic variables, $z=30+10x_2-15s_1$.'],
 ['Find','The entering variable, the leaving variable and the next corner.'],
 ['Method','Pick the nonbasic variable with a positive rate. Then apply the ratio test to the basic variables, with $s_1=0$ held.'],
 ['Step 1','Only $x_2$ has a positive rate, $+10$. Raising $s_1$ lowers $z$. So $x_2$ enters.'],
 ['Step 2','Hold $s_1=0$ and raise $x_2$. Row $x_1$ does not contain $x_2$, so it gives no bound. $$\\begin{aligned}x_1&=2&&\\text{no bound}\\\\s_2&=3-x_2&&\\Rightarrow x_2\\le 3\\\\s_3&=2-x_2&&\\Rightarrow x_2\\le 2\\end{aligned}$$'],
 ['Solution','$s_3$ leaves at $x_2=2$. The new corner is $(2,2)$ with $z=30+10(2)=50$.'],
 ['Check','At $(2,2)$: $2\\le2$, $2\\le3$ and $2+2=4\\le4$. The slacks are $s_1=0$, $s_2=1$, $s_3=0$. The value $15(2)+10(2)=50$ agrees.']
]},
{t:'box', kind:'err', hd:'Common error', html:'Common error: take a ratio over a row with a zero or negative entry. Such a row gives no bound on the entering variable.'},

/* ---------------------------------------------------------------- 3.3 */
{t:'h2', num:'3.3', text:'The simplex tableau'},
{t:'p', text:'The <b>simplex tableau</b> writes the equations as a table, so that each move becomes a fixed set of row operations. Row $0$ holds the objective, moved to one side.'},
{t:'eq', tex:'z-15x_1-10x_2=0'},
{t:'p', text:'A tableau is in <b>proper form</b> when each basic variable has a $1$ in its own row and $0$ elsewhere in its column. Then each basic variable equals the right-hand side (RHS) of its row, and the RHS of row $0$ is $z$.'},
{t:'p', text:'An entry of row $0$ is the <b>reduced cost</b> $\\bar c_j$ of its column. One unit of $x_j$ changes $z$ by $-\\bar c_j$. So a negative entry marks a variable that can raise $z$.'},
{t:'p', text:'One iteration has four steps.'},
{t:'ol', items:['Pick the entering column: the most negative entry of row $0$.','Take the ratio test over the rows with a positive entry in that column. The row with the smallest ratio is the pivot row, and its basic variable leaves.','Divide the pivot row by the pivot element.','Subtract multiples of the new pivot row from every other row, row $0$ included, to clear the rest of the column.']},
{t:'p', text:'Table 3.2 is the first tableau. The slacks form the basis, and the tableau describes the origin with $z=0$.'},
tab(C5, MIX[0], 'First tableau of the traffic mix. $x_1$ enters with $-15$, and $s_1$ leaves with the smallest ratio $2$.', 'Traffic mix, first tableau.'),
{t:'p', text:'The pivot element is $1$, so the pivot row stays as it is. The row operations clear the rest of the $x_1$ column.'},
{t:'eq', tex:'\\begin{aligned}R_0&\\leftarrow R_0+15R_1\\\\R_3&\\leftarrow R_3-R_1\\end{aligned}'},
tab(C5, MIX[1], 'Second tableau, at the corner $(2,0)$ with $z=30$. $x_2$ enters with $-10$, and $s_3$ leaves with the smallest ratio $2$.', 'Traffic mix, second tableau.'),
{t:'p', text:'Again the pivot element is $1$. Clearing the $x_2$ column gives the next tableau.'},
{t:'eq', tex:'\\begin{aligned}R_0&\\leftarrow R_0+10R_3\\\\R_2&\\leftarrow R_2-R_3\\end{aligned}'},
tab(C5, MIX[2], 'Final tableau. Row $0$ has no negative entry, so the corner $(2,2)$ with $z^{*}=50$ is optimal.', 'Traffic mix, final tableau.'),
{t:'box', kind:'ok', hd:'Optimality test', html:'For a maximization, a tableau in proper form is optimal when no entry of row $0$ is negative.'},
{t:'p', text:'Row $0$ is an equation. In the final tableau it reads $z+5s_1+10s_3=50$. In general it gives $z$ in terms of the nonbasic variables.'},
{t:'eq', tex:'\\begin{aligned}z&=50-5s_1-10s_3\\\\z&=z^{*}-\\textstyle\\sum_{j\\ \\text{nonbasic}}\\bar c_j x_j\\end{aligned}'},
{t:'p', text:'Every nonbasic variable is $0$ now, and a move can only raise one. With every $\\bar c_j\\ge0$ such a move cannot raise $z$. So no feasible point beats $z^{*}$.'},
{t:'p', text:'The final tableau is read directly. The basic variables are $x_1=2$, $s_2=1$ and $x_2=2$, and the nonbasic ones $s_1$ and $s_3$ are $0$. Data has $1$ unit of unused demand, while video demand and link capacity are used in full.'},
{t:'p', text:'Row $0$ has $5$ under $s_1$ and $10$ under $s_3$. Each is the gain in $z^{*}$ from one more unit of that resource, while the same basis stays feasible. One more unit of capacity, $x_1+x_2\\le5$, moves the optimum to $(2,3)$ with $z^{*}=50+10=60$.'},
{t:'p', text:'The reason is the equation $z=50-5s_1-10s_3$. One more unit of capacity is the same as the slack $s_3$ taking the value $-1$.'},
{t:'eq', tex:'z=50-5(0)-10(-1)=60'},
{t:'p', text:'So $z$ rises by the entry $10$ under $s_3$. This holds only while the same basis stays feasible.'},
{t:'fig', svg:()=>narrow(figPath(),62), cap:'Two simplex paths on the traffic mix. The solid path enters $x_1$ first and takes two pivots. The dashed path enters $x_2$ first and takes three. Both end at $(2,2)$.', short:'Two simplex paths on the traffic mix.'},
{t:'ex', hd:'Example 3.2 &middot; Another path', rows:[
 ['Given','The traffic mix, with $x_2$ chosen to enter first.'],
 ['Find','The corners the method visits and the number of pivots.'],
 ['Method','Any column with a negative entry in row $0$ may enter. Take $x_2$ first, then follow the most-negative rule. Each pivot uses the ratio test, then clears the entering column.'],
 ['Step 1','$x_2$ enters. The ratios are $3/1=3$ for $s_2$ and $4/1=4$ for $s_3$, so $s_2$ leaves on the pivot $1$. $$\\begin{aligned}R_0&\\leftarrow R_0+10R_2\\\\R_3&\\leftarrow R_3-R_2\\end{aligned}$$ The corner is $(0,3)$ with $z=30$. Row $0$ now reads $-15$ under $x_1$, its only negative entry.'],
 ['Step 2','$x_1$ enters. Row $x_2$ has $0$ under $x_1$, so it gives no bound. The ratios are $2/1=2$ for $s_1$ and $1/1=1$ for $s_3$, so $s_3$ leaves on the pivot $1$. $$\\begin{aligned}R_0&\\leftarrow R_0+15R_3\\\\R_1&\\leftarrow R_1-R_3\\end{aligned}$$ The corner is $(1,3)$ with $z=45$. Row $0$ now reads $-5$ under the slack $s_2$.'],
 ['Step 3','$s_2$ enters, so $x_2$ may fall below $3$. The ratios are $1/1=1$ for $s_1$ and $3/1=3$ for $x_2$, so $s_1$ leaves. Row $x_1$ has $-1$, so it gives no bound. $$\\begin{aligned}R_0&\\leftarrow R_0+5R_1\\\\R_2&\\leftarrow R_2-R_1\\\\R_3&\\leftarrow R_3+R_1\\end{aligned}$$'],
 ['Solution','The corner is $(2,2)$ and row $0$ has no negative entry, so $z^{*}=50$. The walk is $(0,0)\\to(0,3)\\to(1,3)\\to(2,2)$.'],
 ['Check','Three pivots instead of two, and the same optimum $z^{*}=50$. The final tableau is the final tableau of the two-pivot path, with its rows in another order.']
]},
{t:'h3', text:'A program with three variables'},
{t:'p', text:'The tableau works the same way with more variables. A drawing is no longer needed, and the region becomes a solid.'},
{t:'ex', hd:'Example 3.3 &middot; Three variables', rows:[
 ['Given','Maximize $z=20x_1+30x_2+40x_3$ subject to $x_1+2x_2+3x_3\\le240$, $x_1+x_2+2x_3\\le160$, $2x_1+x_2+x_3\\le200$ and $x_1,x_2,x_3\\ge0$.'],
 ['Find','The optimal plan, the slacks and $z^{*}$.'],
 ['Method','The simplex tableau. Three slacks give six variables in three equations, so $6-3=3$ variables are nonbasic at each corner. The run starts at the origin with the slacks basic.'],
 ['Solution','Four pivots, in Tables 3.5 to 3.9 below. The optimum is $\\mathbf x^{*}=(\\tfrac{160}{3},\\tfrac{280}{3},0)$ with $z^{*}=\\tfrac{11600}{3}$.'],
 ['Check','Substitute $\\mathbf x^{*}$. $$\\begin{aligned}\\tfrac{160}{3}+2\\cdot\\tfrac{280}{3}&=240\\le240\\\\\\tfrac{160}{3}+\\tfrac{280}{3}&=\\tfrac{440}{3}\\le160\\\\2\\cdot\\tfrac{160}{3}+\\tfrac{280}{3}&=200\\le200\\\\20\\cdot\\tfrac{160}{3}+30\\cdot\\tfrac{280}{3}&=\\tfrac{11600}{3}\\end{aligned}$$ The second row has room $160-\\tfrac{440}{3}=\\tfrac{40}{3}$, which is $s_2$.']
]},
{t:'p', text:'Row $0$ starts with $-20$, $-30$ and $-40$. The most negative entry is under $x_3$, so $x_3$ enters.'},
tab(C6, T3[0], 'First tableau of the three-variable program. $x_3$ enters with $-40$. Rows $s_1$ and $s_2$ tie at the ratio $80$, and the upper row, $s_1$, leaves.', 'Three variables, first tableau.'),
{t:'p', text:'Both $s_1$ and $s_2$ reach $0$ at $x_3=80$, so either row may leave. Either choice gives the same corner $(0,0,80)$ and differs only in the basis. Here $s_1$ leaves, so $s_2$ stays basic with the value $160-2(80)=0$.'},
{t:'eq', tex:'\\begin{aligned}R_1&\\leftarrow R_1\\div3\\\\R_0&\\leftarrow R_0+40R_1\\\\R_2&\\leftarrow R_2-2R_1\\\\R_3&\\leftarrow R_3-R_1\\end{aligned}'},
tab(C6, T3[1], 'Second tableau, at the corner $(0,0,80)$ with $z=3200$. $x_1$ enters with $-\\tfrac{20}{3}$, and row $s_2$ wins with the ratio $0$.', 'Three variables, second tableau.'),
{t:'p', text:'A basic feasible solution with a basic variable at $0$ is <b>degenerate</b>. Here the ratio $0$ wins, so $x_1$ enters at the value $0$. The pivot changes the basis but not the corner, and $z$ stays $3200$.'},
{t:'eq', tex:'\\begin{aligned}R_2&\\leftarrow R_2\\div\\tfrac13\\\\R_0&\\leftarrow R_0+\\tfrac{20}{3}R_2\\\\R_1&\\leftarrow R_1-\\tfrac13R_2\\\\R_3&\\leftarrow R_3-\\tfrac53R_2\\end{aligned}'},
tab(C6, T3[2], 'Third tableau, still at $(0,0,80)$ with $z=3200$. $x_2$ enters with $-10$, and $s_3$ leaves with the ratio $60$.', 'Three variables, third tableau.'),
{t:'p', text:'Now the step is positive. $x_2$ rises to $60$, and $z$ grows by $10\\times60=600$ to $3800$.'},
{t:'eq', tex:'\\begin{aligned}R_3&\\leftarrow R_3\\div2\\\\R_0&\\leftarrow R_0+10R_3\\\\R_1&\\leftarrow R_1-R_3\\\\R_2&\\leftarrow R_2+R_3\\end{aligned}'},
tab(C6, T3[3], 'Fourth tableau, at the corner $(60,60,20)$ with $z=3800$. The slack $s_2$ enters with $-5$, and $x_3$ leaves with the ratio $\\tfrac{40}{3}$.', 'Three variables, fourth tableau.'),
{t:'p', text:'A slack can enter like any other variable. Entering $s_2$ lets the second constraint go slack, and $z$ grows by $5\\times\\tfrac{40}{3}=\\tfrac{200}{3}$.'},
{t:'eq', tex:'\\begin{aligned}R_1&\\leftarrow R_1\\div\\tfrac32\\\\R_0&\\leftarrow R_0+5R_1\\\\R_2&\\leftarrow R_2-\\tfrac12R_1\\\\R_3&\\leftarrow R_3+\\tfrac52R_1\\end{aligned}'},
tab(C6, T3[4], 'Final tableau. Row $0$ has no negative entry: $\\mathbf x^{*}=(\\tfrac{160}{3},\\tfrac{280}{3},0)$, $s=(0,\\tfrac{40}{3},0)$ and $z^{*}=\\tfrac{11600}{3}$.', 'Three variables, final tableau.'),
{t:'p', text:'The feasible region is a solid with seven corners. Table 3.10 lists them with their values of $z$.'},
{t:'table', cap:'The seven corners of the three-variable program.', short:'Corners of the three-variable program.',
 head:['Corner','$(x_1,x_2,x_3)$','$z$'],
 rows:[['$V_1$','$(60,60,20)$','$3800$'],['$V_2$','$(0,0,80)$','$3200$'],['$V_3$','$(\\tfrac{160}{3},\\tfrac{280}{3},0)$','$\\tfrac{11600}{3}$'],
       ['$V_4$','$(0,120,0)$','$3600$'],['$V_5$','$(80,0,40)$','$3200$'],['$V_6$','$(100,0,0)$','$2000$'],['$V_7$','$(0,0,0)$','$0$']]},
{t:'fig', svg:()=>narrow(fig3d(),70), cap:'The polyhedron of the three-variable program. The search walks $V_7\\to V_2\\to V_1\\to V_3$ and spends two tableaux at $V_2$.', short:'The polyhedron of the three-variable program.'},
{t:'p', text:'The search visits four of the seven corners. It never needs $V_4$, $V_5$ or $V_6$, because each move only has to reach a better neighbour.'},
{t:'box', kind:'err', hd:'Common error', html:'Common error: stop when a pivot leaves $z$ unchanged. A degenerate pivot keeps $z$, and the search goes on while row $0$ has a negative entry.'},
{t:'box', kind:'err', hd:'Common error', html:'Common error: update the pivot row and forget row $0$. Row $0$ is cleared like every other row, or the next entering choice is wrong.'},

/* ---------------------------------------------------------------- 3.4 */
{t:'h2', num:'3.4', text:'Ties, degeneracy and unboundedness'},
{t:'h3', text:'Tie for the entering variable'},
{t:'p', text:'With the objective $z=10x_1+10x_2$, row $0$ starts with $-10$ and $-10$. Either column may enter. The choice changes the path, never the optimal value: both paths end with $z^{*}=40$.'},
{t:'h3', text:'Degeneracy'},
{t:'p', text:'A tie in the ratio test leaves a basic variable at $0$. Such a basic feasible solution is <b>degenerate</b>. Replace the capacity row by $3x_1+x_2\\le6$: three lines now pass through $(2,0)$.'},
tab(C5, DEG[0], 'Degenerate variant, first tableau. The ratios of $s_1$ and $s_3$ tie at $2$. The smaller index, $s_1$, leaves.', 'Degenerate variant, first tableau.'),
{t:'eq', tex:'\\begin{aligned}R_0&\\leftarrow R_0+15R_1\\\\R_3&\\leftarrow R_3-3R_1\\end{aligned}'},
tab(C5, DEG[1], 'After the first pivot $s_3$ is basic with value $0$. The ratio of its row is $0/1=0$, the smallest, so $s_3$ leaves.', 'Degenerate variant, second tableau.'),
{t:'p', text:'The step length is $\\theta=0$, so $x_2$ enters at $0$. The basis changes, but the corner stays $(2,0)$ and $z$ stays $30$. This is a <b>degenerate pivot</b>.'},
{t:'eq', tex:'\\begin{aligned}R_0&\\leftarrow R_0+10R_3\\\\R_2&\\leftarrow R_2-R_3\\end{aligned}'},
tab(C5, DEG[2], 'Third tableau, still at $(2,0)$. $s_1$ enters with $-15$, and $s_2$ leaves with the smallest ratio $1$.', 'Degenerate variant, third tableau.'),
{t:'eq', tex:'\\begin{aligned}R_2&\\leftarrow R_2\\div3\\\\R_0&\\leftarrow R_0+15R_2\\\\R_1&\\leftarrow R_1-R_2\\\\R_3&\\leftarrow R_3+3R_2\\end{aligned}'},
tab(C5, DEG[3], 'Final tableau of the degenerate variant: $(1,3)$ with $z^{*}=45$.', 'Degenerate variant, final tableau.'),
{t:'p', text:'Check the corner. At $(1,3)$: $1\\le2$, $3\\le3$ and $3+3=6\\le6$. The value is $z=15(1)+10(3)=45$.'},
{t:'fig', svg:()=>narrow(figDeg(),62), cap:'The degenerate variant. Three lines meet at $(2,0)$, so the path spends two tableaux there before it moves to $(1,3)$.', short:'The degenerate variant.'},
{t:'h3', text:'Cycling'},
{t:'p', text:'A run of degenerate pivots can return to a basis it has already visited. The method then <b>cycles</b> for ever without moving. It is rare in practice. Two standard remedies prevent it.'},
{t:'ul', items:['<b>Bland\'s rule.</b> Among the eligible columns, enter the one with the smallest index. On a ratio tie, the basic variable with the smallest index leaves.','<b>Perturbation.</b> Change each right-hand side by a tiny, different amount, so that no two ratios tie.']},
{t:'h3', text:'Unbounded programs'},
{t:'p', text:'Take the unbounded program of Chapter 2: maximize $z=x_1+x_2$ with $-x_1+x_2\\le1$ and $x_1-2x_2\\le2$. After the first pivot, $x_1$ is basic and $x_2$ is the entering variable.'},
tab(C4, UNB, 'The unbounded program after one pivot. The $x_2$ column has no positive entry, so the ratio test finds no row.', 'An unbounded tableau.'),
{t:'p', text:'Read the rows with $s_2=0$ and $x_2$ growing from $0$.'},
{t:'eq', tex:'\\begin{aligned}s_1&=3+x_2\\ge0\\\\x_1&=2+2x_2\\ge0\\\\z&=2+3x_2\\to\\infty\\end{aligned}'},
{t:'p', text:'No basic variable ever reaches $0$, so $x_2$ can grow without limit and $z$ with it. An entering column with no positive entry proves that the program is <b>unbounded</b>.'},
{t:'h3', text:'Multiple optima'},
{t:'p', text:'With the objective $z=10x_1+10x_2$, the method stops at $(2,2)$ with $z^{*}=40$. Row $0$ has a $0$ under the nonbasic $s_1$.'},
tab(C5, TIE, 'An optimal tableau with a zero under the nonbasic $s_1$. Entering $s_1$ keeps $z=40$, and $s_2$ leaves with the ratio $1$.', 'Multiple optima.'),
{t:'p', text:'Entering $s_1$ costs nothing. The ratio test gives $s_1=1$, so $x_1=2-1=1$ and $x_2=2+1=3$. The corner $(1,3)$ is optimal too, and so is every point of the edge between the two corners.'},
{t:'box', kind:'err', hd:'Common error', html:'Common error: read a failed ratio test as an infeasible program. The region is not empty. It runs on without end in a direction that raises $z$.'}

];
})();
