/* Course notes — Chapter 2, Linear programming and the graphical method.

   The chapter follows Module 2 in its order: the elements of a linear
   program, the feasible region and iso-profit lines, the corner-point
   principle with its special cases, the four assumptions, and standard form.
   The notes carry the full explanation that a slide card leaves out. Every
   number here is also stated on a slide and recomputed in verify/verify_m2.py.

   The figures are plain SVG drawn here, in the light colours of the
   optimization roles: a green feasible region, slate constraint lines with
   ticks on the feasible side, amber iso-profit lines and an amber star at
   the optimum. */
(function(){

const COL = { region:'#4A7A46', constraint:'#28567E', objective:'#C08422',
              ink:'#1F2A36', muted:'#6B7682', grid:'#E3E6EA' };

/* ---- a small plotter for two-variable programs --------------------------
   o: {xr, yr, W, H, region:[[x,y],…] (polygon, or null), lines:[{a,b,label,lx,ly,side}],
       isos:[{a,z,label,lx,ly,dash}], dots:[[x,y]], star:[x,y], slabel, ray:{p,d}} */
function lpFig(o){
  const W = o.W || 520, H = o.H || 360, L = 56, Rm = 20, T = 34, B = 44;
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
    + (d ? `<tspan dy="4" font-size="10">${d}</tspan><tspan dy="-4"> </tspan>` : ''));
  const lab = (x, y, t, c, a, fs) => `<text x="${f(x)}" y="${f(y)}" font-size="${fs||14}" fill="${c||COL.ink}"`
    + ` text-anchor="${a||'start'}" font-family="KaTeX_Main,'Times New Roman',serif"`
    + ` stroke="#fff" stroke-width="3" paint-order="stroke">${vars(t)}</text>`;
  let s = '';
  /* grid and axes */
  for(let x = Math.ceil(xa); x <= xb; x += o.xs || 1){ s += `<path d="M${f(X(x))},${f(Y(ya))}V${f(Y(yb))}" stroke="${COL.grid}"/>`
    + (x ? lab(X(x), Y(ya) + 18, x, COL.muted, 'middle', 12) : ''); }
  for(let y = Math.ceil(ya); y <= yb; y += o.ys || 1){ s += `<path d="M${f(X(xa))},${f(Y(y))}H${f(X(xb))}" stroke="${COL.grid}"/>`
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
    if(l.side){
      let nx = l.side * l.a[0] / (xb - xa), ny = -l.side * l.a[1] / (yb - ya);
      const n = Math.hypot(nx, ny); nx /= n; ny /= n;
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      for(let u = 14; u < len - 6; u += 28){
        const x = p[0] + (q[0] - p[0]) * u / len, y = p[1] + (q[1] - p[1]) * u / len;
        s += `<path d="M${f(x)},${f(y)}l${f(7*nx)},${f(7*ny)}" stroke="${COL.constraint}" stroke-width="1.4"/>`;
      }
    }
    if(l.label) s += lab(X(l.lx), Y(l.ly), l.label, COL.constraint, l.anchor);
  });
  /* iso-profit lines */
  (o.isos || []).forEach(i => {
    const seg = clip(i.a, i.z); if(!seg) return;
    const [p, q] = seg.map(v => [X(v[0]), Y(v[1])]);
    s += `<path d="M${f(p[0])},${f(p[1])}L${f(q[0])},${f(q[1])}" stroke="${COL.objective}" stroke-width="2"${i.dash ? ' stroke-dasharray="8 6"' : ''}/>`;
    if(i.label) s += lab(X(i.lx), Y(i.ly), i.label, COL.objective, i.anchor);
  });
  /* a ray of feasible points */
  if(o.ray){ const [p, d] = [o.ray.p, o.ray.d], q = [p[0] + d[0], p[1] + d[1]];
    s += `<path d="M${f(X(p[0]))},${f(Y(p[1]))}L${f(X(q[0]))},${f(Y(q[1]))}" stroke="${COL.objective}" stroke-width="2.4" marker-end="url(#arr${o.id})"/>`; }
  /* corners and the optimum */
  (o.dots || []).forEach(p => { s += `<circle cx="${f(X(p[0]))}" cy="${f(Y(p[1]))}" r="3.6" fill="${COL.ink}"/>`; });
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

/* the traffic-mix region: x1 <= 2, x2 <= 3, x1 + x2 <= 4 */
const MIXLINES = [
  {a:[1,0], b:2, side:-1, label:'x1 = 2', lx:2.08, ly:4.55},
  {a:[0,1], b:3, side:-1, label:'x2 = 3', lx:3.7, ly:3.12},
  {a:[1,1], b:4, side:-1, label:'x1 + x2 = 4', lx:3.45, ly:0.9}
];
const figMix = () => lpFig({id:'m', xr:[0,4.8], yr:[0,4.8], region:[[0,0],[2,0],[2,2],[1,3],[0,3]],
  lines:MIXLINES, dots:[[0,0],[2,0],[1,3],[0,3]], star:[2,2], slabel:'(2, 2)',
  isos:[{a:[15,10], z:30, dash:true, label:'z = 30', lx:0.12, ly:3.35},
        {a:[15,10], z:50, label:'z = 50', lx:3.25, ly:0.3, anchor:'end'}],
  aria:'The traffic-mix region with two iso-profit lines and the optimal corner (2, 2)'});
const figUnb = () => lpFig({id:'u', W:420, H:320, xr:[0,6], yr:[0,4],
  region:[[0,0],[2,0],[6,2],[6,4],[3,4],[0,1]],
  lines:[{a:[-1,1], b:1, side:-1, label:'-x1 + x2 = 1', lx:1.75, ly:3.6, anchor:'end'},
         {a:[1,-2], b:2, side:-1, label:'x1 - 2 x2 = 2', lx:3.3, ly:0.4}],
  ray:{p:[2,0], d:[3,1.5]}, dots:[[0,0],[2,0],[0,1]],
  aria:'An unbounded region that runs on to the upper right'});
const figInf = () => lpFig({id:'i', W:420, H:320, xr:[0,6.5], yr:[0,4],
  lines:[{a:[1,1], b:2, side:-1, label:'x1 + x2 = 2', lx:1.25, ly:1.15},
         {a:[1,2], b:6, side:1, label:'x1 + 2 x2 = 6', lx:3.6, ly:1.85}],
  aria:'Two constraints whose feasible sides do not meet'});

window.C2 = [

{t:'h1', num:'CHAPTER 2', text:'Linear programming and the graphical method'},
{t:'p', lead:true, text:'A linear program chooses numbers that make a linear objective as large or as small as possible, subject to linear limits. With two variables it can be drawn and solved by eye.'},
{t:'p', text:'This chapter builds one model of a network link and follows it from words to a drawn solution. The drawing explains why the optimum sits at a corner. Chapter 3 turns that fact into an algorithm.'},

/* ---------------------------------------------------------------- 2.1 */
{t:'h2', num:'2.1', text:'Elements of a linear program'},
{t:'p', text:'Every linear program has three parts: decision variables, an objective and constraints. The running example shows each part.'},
{t:'p', text:'An access link carries two traffic classes. Video is $x_1$ and data is $x_2$, both in units of $100$ Mb/s. These are the <b>decision variables</b>: the quantities the model is free to choose.'},
{t:'p', text:'One unit of video earns $15$ and one unit of data earns $10$. The <b>objective</b> is the total revenue, the sum of revenue per unit times amount.'},
{t:'eq', tex:'\\max\\ z=15x_1+10x_2'},
{t:'p', text:'Video demand is at most $2$ units and data demand at most $3$. The link carries at most $4$ units in total. Each limit is a <b>constraint</b>. Traffic cannot be negative, so $x_1,x_2\\ge0$.'},
{t:'eqbox', cap:'The traffic-mix program', tex:'\\begin{aligned}\\max\\ z&=15x_1+10x_2\\\\\\text{s.t.}\\quad x_1&\\le 2\\\\x_2&\\le 3\\\\x_1+x_2&\\le 4\\\\x_1,\\,x_2&\\ge 0\\end{aligned}',
 after:'The program is in the canonical form of the course: a maximization with $\\le$ constraints and non-negative variables.'},
{t:'p', text:'A program is <b>linear</b> when the objective and every constraint are sums of constants times single variables. The term $15x_1$ is linear. The terms $5x_1x_2$ and $x_1^{2}$ are not.'},
{t:'box', kind:'err', hd:'Common error', html:'Common error: leave out $x_1,x_2\\ge0$. A solver may then return negative traffic, which has no meaning.'},

/* ---------------------------------------------------------------- 2.2 */
{t:'h2', num:'2.2', text:'Feasible region and iso-profit lines'},
{t:'p', text:'A plan $(x_1,x_2)$ is a point in the plane. A plan is <b>feasible</b> when it meets every constraint. The set of feasible plans is the <b>feasible region</b>.'},
{t:'p', text:'Each constraint keeps the points on one side of a straight line. To draw $x_1+x_2\\le4$, find the two intercepts of the line $x_1+x_2=4$.'},
{t:'eq', tex:'\\begin{aligned}x_2=0&\\;\\Rightarrow\\;x_1=4\\\\x_1=0&\\;\\Rightarrow\\;x_2=4\\end{aligned}'},
{t:'p', text:'Join $(4,0)$ and $(0,4)$. Then test a point that is not on the line, usually the origin. Here $0+0\\le4$ holds, so the side that contains the origin is feasible.'},
{t:'p', text:'The feasible region is the overlap of all such sides. For the traffic mix it is a polygon with five corners, shaded in Figure 2.1.'},
{t:'p', text:'The objective is drawn as an <b>iso-profit line</b>: all plans with the same value $z$. Solving $15x_1+10x_2=z$ for $x_2$ gives its slope.'},
{t:'eq', tex:'x_2=\\frac{z}{10}-1.5\\,x_1'},
{t:'p', text:'The slope is $-1.5$ for every $z$. So the iso-profit lines are parallel, and raising $z$ moves the line away from the origin.'},
{t:'fig', svg:()=>narrow(figMix(),70), cap:'The traffic-mix region (shaded). The dashed line $z=30$ crosses the region. The solid line $z=50$ touches it only at the corner $(2,2)$.', short:'The traffic-mix region with two iso-profit lines.'},
{t:'p', text:'Push the iso-profit line in the direction of larger $z$ until it is about to leave the region. The last feasible point it touches is the optimum. For the traffic mix it is $(2,2)$.'},
{t:'eq', tex:'z^{*}=15(2)+10(2)=50'},
{t:'ex', hd:'Example 2.1 &middot; A minimization drawn', rows:[
 ['Given','Minimize $z=3x_1+2x_2$ subject to $x_1+x_2\\ge4$, $x_1+3x_2\\ge6$ and $x_1,x_2\\ge0$.'],
 ['Find','The cheapest plan and its cost.'],
 ['Method','Draw each line and find its allowed side. Then find the corners and compare their costs.'],
 ['Step 1','Set $x_2=0$ for the $x_1$-axis and $x_1=0$ for the $x_2$-axis. $$\\begin{aligned}x_1+x_2=4&:\\ \\ (4,0),\\ (0,4)\\\\x_1+3x_2=6&:\\ \\ (6,0),\\ (0,2)\\end{aligned}$$'],
 ['Step 2','Test the origin. $$(0,0):\\quad 0\\not\\ge4,\\quad 0\\not\\ge6$$ The origin breaks both rows, so each allowed side is away from the origin.'],
 ['Step 3','On an axis both rows must hold, so the larger lower bound counts. $$\\begin{aligned}x_1=0&:\\ \\ x_2\\ge4\\ \\text{and}\\ x_2\\ge2\\ \\Rightarrow\\ (0,4)\\\\x_2=0&:\\ \\ x_1\\ge4\\ \\text{and}\\ x_1\\ge6\\ \\Rightarrow\\ (6,0)\\end{aligned}$$ The intercepts $(0,2)$ and $(4,0)$ break one row each.'],
 ['Step 4','Both lines hold with equality at the inner corner. Subtract the first equation from the second to remove $x_1$. $$\\begin{aligned}(x_1+3x_2)-(x_1+x_2)&=6-4\\\\2x_2&=2\\;\\Rightarrow\\;x_2=1\\\\x_1&=4-1=3\\end{aligned}$$'],
 ['Step 5','Evaluate the cost at each corner. $$\\begin{aligned}z(0,4)&=3(0)+2(4)=8\\\\z(3,1)&=3(3)+2(1)=11\\\\z(6,0)&=3(6)+2(0)=18\\end{aligned}$$ The region has no upper edge, but the costs are positive and $x\\ge0$, so $z\\ge0$. A finite minimum exists, and it sits at a corner.'],
 ['Solution','The smallest cost is at $(0,4)$: $\\mathbf x^{*}=(0,4)$ and $z^{*}=8$.'],
 ['Check','At $(0,4)$: $0+4=4\\ge4$ and $0+12=12\\ge6$. The iso-cost line has slope $-1.5$, steeper than the edge $x_1+x_2=4$ of slope $-1$, so it touches the region only at $(0,4)$.']
]},
{t:'box', kind:'err', hd:'Common error', html:'Common error: shade the side of a $\\ge$ constraint that contains the origin. Test the origin: $0+3(0)=0$ is not at least $6$, so the feasible side is the other one.'},

/* ---------------------------------------------------------------- 2.3 */
{t:'h2', num:'2.3', text:'The corner-point principle'},
{t:'p', text:'A <b>corner point</b> of the region is a feasible point where two boundary lines cross. The traffic-mix region has five: $(0,0)$, $(2,0)$, $(2,2)$, $(1,3)$ and $(0,3)$.'},
{t:'box', kind:'ok', hd:'Corner-point principle', html:'If a linear program has an optimal solution, then at least one corner point is optimal.'},
{t:'p', text:'The condition matters. A program can have no optimum at all, as the cases below show. When an optimum exists, it is enough to compare $z$ at the corners.'},
{t:'p', text:'The reason is that $z$ is linear. Take an optimum that is not a corner. Along the iso-line through it, $z$ stays the same, so follow that line to an edge of the region.'},
{t:'p', text:'On the edge $z$ changes at one steady rate. It cannot rise in either direction, because the point is optimal, so it stays constant. With $x\\ge0$ an edge is not a whole line, so one direction ends at a corner with the same $z$.'},
{t:'table', cap:'The objective at the corners of the traffic-mix region.', short:'Corner values of the traffic mix.', head:['Corner','$(0,0)$','$(2,0)$','$(2,2)$','$(1,3)$','$(0,3)$'],
 rows:[['$z=15x_1+10x_2$','$0$','$30$','$50$','$45$','$30$']]},
{t:'p', text:'Not every crossing of two lines is a corner. The lines $x_2=0$ and $x_1+x_2=4$ cross at $(4,0)$, which breaks $x_1\\le2$. The five constraints of the traffic mix give eight crossings, and five of them are feasible.'},
{t:'p', text:'Listing corners works for two variables. A large program has far too many corners to list. The simplex method of Chapter 3 visits only a few of them.'},
{t:'h3', text:'Multiple optima'},
{t:'p', text:'Change the objective to $z=10x_1+10x_2$. Its iso-profit lines have slope $-1$, the same as the edge $x_1+x_2=4$.'},
{t:'eq', tex:'\\begin{aligned}z(1,3)&=10(1)+10(3)=40\\\\z(2,2)&=10(2)+10(2)=40\\end{aligned}'},
{t:'p', text:'Both corners are optimal, and so is every point of the edge between them. A solver reports only one of them.'},
{t:'h3', text:'Unbounded programs'},
{t:'p', text:'Maximize $z=x_1+x_2$ subject to $-x_1+x_2\\le1$, $x_1-2x_2\\le2$ and $x\\ge0$. The region has no upper edge. The points $\\mathbf x(t)=(2+2t,\\,t)$ with $t\\ge0$ meet both constraints, since $x_1-2x_2=2$ along them.'},
{t:'eq', tex:'z=x_1+x_2=2+3t\\to\\infty'},
{t:'p', text:'No iso-profit line is the last one, so the program is <b>unbounded</b>. An unbounded region does not force an unbounded program: over the same region, $\\min z=x_1+x_2$ is $0$ at the origin.'},
{t:'h3', text:'Infeasible programs'},
{t:'p', text:'Take $x_1+x_2\\le2$ and $x_1+2x_2\\ge6$ with $x\\ge0$. Using $x_1\\ge0$ first:'},
{t:'eq', tex:'\\begin{aligned}x_1+2x_2&\\le 2x_1+2x_2\\\\&=2(x_1+x_2)\\le 4<6\\end{aligned}'},
{t:'p', text:'So no point meets both constraints. The feasible region is empty and the program is <b>infeasible</b>.'},
{t:'figrow', n:2, items:[
 {svg:figUnb, cap:'An unbounded region. The arrow is a ray of feasible points along which $z$ grows.', short:'An unbounded region.'},
 {svg:figInf, cap:'An infeasible model. The ticks of the two lines point away from each other.', short:'An infeasible model.'}]},
{t:'ex', hd:'Example 2.2 &middot; A model with no feasible plan', rows:[
 ['Given','Servings $x_1,x_2,x_3\\ge0$ cost $4$, $3$ and $2$. Protein needs $30x_1+10x_2+5x_3\\ge180$. Carbohydrate needs $20x_1+40x_2+10x_3=200$. Vitamins allow $5x_1+2x_2+8x_3\\le30$.'],
 ['Find','The cheapest plan, or a proof that none exists.'],
 ['Method','Three variables cannot be drawn. The equality removes one: solve it for $x_1$. Then two variables remain.'],
 ['Step 1','Move the $x_2$ and $x_3$ terms of the carbohydrate row to the right, then divide by $20$. $$\\begin{aligned}20x_1&=200-40x_2-10x_3\\\\x_1&=10-2x_2-0.5x_3\\end{aligned}$$'],
 ['Step 2','Replace $x_1$ in the protein row, expand, then collect the $x_2$ and $x_3$ terms. $$\\begin{aligned}30(10-2x_2-0.5x_3)+10x_2+5x_3&\\ge180\\\\300-60x_2-15x_3+10x_2+5x_3&\\ge180\\\\300-50x_2-10x_3&\\ge180\\end{aligned}$$'],
 ['Step 3','The same three moves for the vitamin row. $$\\begin{aligned}5(10-2x_2-0.5x_3)+2x_2+8x_3&\\le30\\\\50-10x_2-2.5x_3+2x_2+8x_3&\\le30\\\\50-8x_2+5.5x_3&\\le30\\end{aligned}$$'],
 ['Step 4','Protein: subtract $180$, add $50x_2+10x_3$, divide by $10$. Vitamins: subtract $50$, then multiply by $-1$, which reverses the inequality. $$\\begin{aligned}50x_2+10x_3\\le120&\\;\\Rightarrow\\;5x_2+x_3\\le12\\\\-8x_2+5.5x_3\\le-20&\\;\\Rightarrow\\;8x_2-5.5x_3\\ge20\\end{aligned}$$'],
 ['Solution','Divide the first row by $5$ and the second by $8$. Both use $x_3\\ge0$. $$\\begin{aligned}x_2&\\le 2.4-0.2\\,x_3\\le 2.4\\\\x_2&\\ge 2.5+0.6875\\,x_3\\ge 2.5\\end{aligned}$$ Since $2.5>2.4$, no plan meets all three requirements. The model is infeasible.'],
 ['Check','A solver reports the status Infeasible. With a protein need of $175$ instead, the gap closes. At $x_1=5$, $x_2=2.5$, $x_3=0$: protein $150+25=175\\ge175$, carbohydrate $100+100=200$, vitamins $25+5=30\\le30$.']
]},
{t:'box', kind:'err', hd:'Common error', html:'Common error: read an empty region as a drawing mistake and widen it by hand. An empty region is a result. It says the requirements contradict each other.'},

/* ---------------------------------------------------------------- 2.4 */
{t:'h2', num:'2.4', text:'Assumptions of linear programming'},
{t:'p', text:'A linear program describes the real system only under four assumptions. When one fails, the answer is an approximation at best.'},
{t:'ul', items:[
 '<b>Proportionality.</b> Doubling $x_j$ doubles its contribution $c_jx_j$. A fixed set-up charge breaks it.',
 '<b>Additivity.</b> The total is the sum of the separate terms. A cross term such as $5x_1x_2$ breaks it.',
 '<b>Divisibility.</b> Every variable may take any real value. A count of radios or base stations breaks it.',
 '<b>Certainty.</b> Every coefficient is known exactly. Real prices and demands are estimates.'
]},
{t:'p', text:'Divisibility is the assumption a network model breaks most often. Rounding the linear optimum is not a safe repair. Consider $\\max z=x_1+2x_2$ with $-2x_1+2x_2\\le1$ and $2x_1+2x_2\\le7$.'},
{t:'p', text:'Its linear optimum is $(1.5,2)$ with $z=5.5$. Rounding gives $(1,2)$ or $(2,2)$. The first breaks $-2x_1+2x_2\\le1$ and the second breaks $2x_1+2x_2\\le7$. The best whole-number plan is $(2,1)$ with $z=4$. Chapter 5 finds such plans exactly.'},
{t:'p', text:'Certainty is tested by changing a coefficient. In the traffic mix, the corner $(2,2)$ stays optimal while the iso-profit line is at least as steep as the edge $x_1+x_2=4$.'},
{t:'p', text:'The iso-profit line $c_1x_1+10x_2=z$ has slope $-c_1/10$, and the edge has slope $-1$. A line at least as steep has a slope at most $-1$.'},
{t:'eq', tex:'\\begin{aligned}-\\frac{c_1}{10}&\\le -1\\\\c_1&\\ge 10\\end{aligned}'},
{t:'p', text:'Multiplying by $-10$ reverses the inequality. So a fall of video revenue from $15$ to $14$ leaves the plan unchanged, and only the value drops to $z^{*}=14(2)+10(2)=48$.'},

/* ---------------------------------------------------------------- 2.5 */
{t:'h2', num:'2.5', text:'Standard form'},
{t:'p', text:'An algorithm needs every program written the same way. A program is in <b>standard form</b> when four conditions hold.'},
{t:'ol', items:['The objective is maximized.','Every constraint is of the $\\le$ type.','Every right-hand side $b_i$ is at least $0$.','Every variable is at least $0$.']},
{t:'eqbox', cap:'Standard form', tex:'\\max\\ z=\\mathbf c^{\\mathsf T}\\mathbf x\\quad\\text{s.t.}\\quad A\\mathbf x\\le\\mathbf b,\\ \\ \\mathbf x\\ge\\mathbf 0,\\ \\ \\mathbf b\\ge\\mathbf 0',
 after:'It is the canonical form of the course with the extra condition $\\mathbf b\\ge\\mathbf 0$.'},
{t:'p', text:'For the traffic mix the data are as follows. There are $m=3$ constraints and $n=2$ variables, so $A$ is $3\\times2$.'},
{t:'eq', tex:'\\mathbf c=\\begin{bmatrix}15\\\\10\\end{bmatrix},\\quad A=\\begin{bmatrix}1&0\\\\0&1\\\\1&1\\end{bmatrix},\\quad \\mathbf b=\\begin{bmatrix}2\\\\3\\\\4\\end{bmatrix}'},
{t:'p', text:'The condition $\\mathbf b\\ge\\mathbf 0$ makes the origin feasible, because $A\\mathbf 0=\\mathbf 0\\le\\mathbf b$. The origin is a corner, so a search can start there. The simplex method starts at the origin and moves along edges, here from $(0,0)$ to $(2,0)$ and then to $(2,2)$, with $z=0$, $30$ and $50$.'},
{t:'p', text:'Three moves bring most programs to standard form.'},
{t:'eq', tex:'\\begin{aligned}\\min z&\\;\\to\\;\\max\\,(-z)\\\\\\mathbf a^{\\mathsf T}\\mathbf x\\ge b&\\;\\to\\;-\\mathbf a^{\\mathsf T}\\mathbf x\\le -b\\\\x_j\\ \\text{free}&\\;\\to\\;x_j=x_j^{+}-x_j^{-},\\ \\ x_j^{\\pm}\\ge0\\end{aligned}'},
{t:'p', text:'A $\\ge$ constraint with $b_i>0$ becomes a $\\le$ constraint with a negative right-hand side. The three moves cannot put such a program in standard form. Chapter 4 handles it.'},
{t:'ex', hd:'Example 2.3 &middot; Conversion to standard form', rows:[
 ['Given','Minimize $z=4x_1-x_2$ subject to $-x_1+2x_2\\ge-3$, $x_1+x_2\\le5$, $x_1\\ge0$ and $x_2$ free.'],
 ['Find','The program in standard form, and its optimum.'],
 ['Method','Apply the three moves one at a time, then substitute.'],
 ['Step 1','Standard form maximizes. The plan that makes $z$ smallest makes $-z$ largest, so the optimal plan does not change. $$\\min\\ z=4x_1-x_2\\;\\Longleftrightarrow\\;\\max\\ w=-z=-4x_1+x_2$$'],
 ['Step 2','Multiply both sides of the $\\ge$ row by $-1$. A negative factor reverses the inequality. $$-x_1+2x_2\\ge-3\\;\\Longleftrightarrow\\;x_1-2x_2\\le3$$'],
 ['Step 3','Any real number is a difference of two non-negative numbers. $$x_2=x_2^{+}-x_2^{-},\\qquad x_2^{+},\\,x_2^{-}\\ge0$$'],
 ['Solution','Replace $x_2$ and expand. All three variables are $\\ge0$. $$\\begin{aligned}w&=-4x_1+(x_2^{+}-x_2^{-})=-4x_1+x_2^{+}-x_2^{-}\\\\x_1-2(x_2^{+}-x_2^{-})&=x_1-2x_2^{+}+2x_2^{-}\\le3\\\\x_1+(x_2^{+}-x_2^{-})&=x_1+x_2^{+}-x_2^{-}\\le5\\end{aligned}$$'],
 ['Check','The standard form gives $x_1=0$, $x_2^{+}=5$, $x_2^{-}=0$, so $x_2=5-0=5$. Rows: $0-10\\le3$ and $0+5\\le5$. Then $w^{*}=-4(0)+5-0=5$ and $z^{*}=-w^{*}=-5$. It is optimal: row $2$ gives $x_2\\le5-x_1$, so $z=4x_1-x_2\\ge5x_1-5\\ge-5$.']
]},
{t:'box', kind:'err', hd:'Common error', html:'Common error: report $w^{*}$ as the minimum. The standard form maximizes $w=-z$, so the minimum cost is $z^{*}=-5$, not $5$.'}

];
})();
