/* Course notes — Chapter 1, Introduction to optimization.

   The chapter follows Module 1 in its order: what optimization is and a
   first model, the optimization cycle, verification, validation and
   sensitivity analysis, and the four model families with a satellite
   bandwidth program, a shipping network and a four-job schedule. The notes carry the
   full explanation that a slide card leaves out. Every number here is also
   stated on a slide and recomputed in verify/verify_m1.py.

   The figures are plain SVG drawn here, in the light colours of the
   optimization roles: a green feasible region, slate constraint lines, an
   amber star at the optimum, teal for a route. */
(function(){

const COL = { region:'#4A7A46', constraint:'#28567E', objective:'#C08422', iterate:'#6A5A92',
              flow:'#14707F', ink:'#1F2A36', muted:'#6B7682', grid:'#E3E6EA' };
const f = v => v.toFixed(1);
/* a label set in the KaTeX serif, with a white halo */
const lab = (x, y, t, c, a, fs) => `<text x="${f(x)}" y="${f(y)}" font-size="${fs||14}" fill="${c||COL.ink}"`
  + ` text-anchor="${a||'start'}" font-family="KaTeX_Main,'Times New Roman',serif"`
  + ` stroke="#fff" stroke-width="3" paint-order="stroke">${t}</text>`;
/* a variable name x1 or x2, set italic with its index lowered */
const xv = d => `<tspan font-style="italic">x</tspan><tspan dy="4" font-size="10">${d}</tspan><tspan dy="-4"> </tspan>`;
const star = (cx, cy) => { const p = [];
  for(let k = 0; k < 10; k++){ const r = k % 2 ? 4.4 : 10, t = -Math.PI/2 + k*Math.PI/5; p.push(f(cx + r*Math.cos(t)) + ',' + f(cy + r*Math.sin(t))); }
  return `<polygon points="${p.join(' ')}" fill="${COL.objective}" stroke="${COL.ink}" stroke-width="1"/>`; };
const narrow = (s, pct) => `<div style="max-width:${pct}%;margin:0 auto">${s}</div>`;

/* The optimization cycle: three stations, four moves. */
function figCycle(){
  const box = (x, l1, l2) => `<rect x="${x}" y="110" width="140" height="60" rx="3" fill="#fff" stroke="${COL.ink}" stroke-width="1.4"/>`
    + lab(x+70, 136, l1, COL.ink, 'middle', 15) + lab(x+70, 156, l2, COL.ink, 'middle', 15);
  const arc = (x0, x1, up, t1, t2) => { const y = up ? 108 : 172, cy = up ? 40 : 240, xm = (x0+x1)/2;
    return `<path d="M${x0},${y} Q${xm},${cy} ${x1},${y}" fill="none" stroke="${COL.ink}" stroke-width="1.4" marker-end="url(#c1arr)"/>`
      + lab(xm, up ? 58 : 236, t1, COL.muted, 'middle', 13) + (t2 ? lab(xm, up ? 74 : 252, t2, COL.muted, 'middle', 13) : ''); };
  return `<svg viewBox="0 0 520 280" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="The optimization cycle">
    <defs><marker id="c1arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
    <path d="M0,0L10,5L0,10z" fill="${COL.ink}"/></marker></defs>
    ${box(10,'real','problem')}${box(190,'model and','method')}${box(370,'computer','code')}
    ${arc(90,240,true,'analysis')}${arc(270,420,true,'numerical','methods')}
    ${arc(420,270,false,'verification')}${arc(240,90,false,'validation,','sensitivity')}</svg>`;
}

/* The satellite-pass region, with the telemetry rule dashed and both plans. */
function figPass(){
  const W = 440, H = 340, L = 48, R = 20, T = 30, B = 40, X = x => L + x/7*(W-L-R), Y = y => H - B - y/7*(H-B-T);
  let s = '';
  for(let k = 1; k <= 7; k++){ s += `<path d="M${f(X(k))},${f(Y(0))}V${f(Y(7))}M${f(X(0))},${f(Y(k))}H${f(X(7))}" stroke="${COL.grid}"/>`
    + lab(X(k), Y(0)+18, k, COL.muted, 'middle', 12) + lab(X(0)-8, Y(k)+4, k, COL.muted, 'end', 12); }
  s += `<polygon points="${[[0,0],[5,0],[4,2],[0,6]].map(p=>f(X(p[0]))+','+f(Y(p[1]))).join(' ')}" fill="${COL.region}" fill-opacity=".16"/>`;
  s += `<path d="M${f(X(0))},${f(Y(0))}H${f(X(7))}M${f(X(0))},${f(Y(0))}V${f(Y(7))}" stroke="${COL.ink}" stroke-width="1.3"/>`;
  s += `<path d="M${f(X(1.5))},${f(Y(7))}L${f(X(5))},${f(Y(0))}M${f(X(0))},${f(Y(6))}L${f(X(6))},${f(Y(0))}" stroke="${COL.constraint}" stroke-width="2"/>`;
  s += `<path d="M${f(X(0))},${f(Y(3))}H${f(X(7))}" stroke="${COL.constraint}" stroke-width="1.6" stroke-dasharray="7 5"/>`;
  s += lab(X(2.4), Y(6.4), 'time', COL.constraint) + lab(X(5.6), Y(0.9), 'disk', COL.constraint) + lab(X(5.4), Y(3)-6, 'telemetry rule', COL.constraint);
  s += star(X(4), Y(2)) + lab(X(4)+12, Y(2)+4, '(4, 2)') + star(X(3), Y(3)) + lab(X(3)-14, Y(3)-14, '(3, 3)', COL.ink, 'end');
  s += lab(W-R, H-6, xv(1), COL.ink, 'end', 16) + lab(L+10, T-10, xv(2), COL.ink, 'start', 16);
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="The satellite-pass region and its two plans">${s}</svg>`;
}

/* The stage graph with the best route in the flow colour. */
function figStages(){
  const N = {S:[40,120], A1:[160,45], A2:[160,195], B1:[300,45], B2:[300,195], T:[420,120]};
  /* a node name, italic, with its index lowered */
  const name = id => `<tspan font-style="italic">${id[0]}</tspan>` + (id[1] ? `<tspan dy="4" font-size="10">${id[1]}</tspan>` : '');
  const arcs = [['S','A1',2,0],['S','A2',4,1],['A1','B1',7,0],['A1','B2',3,0],['A2','B1',1,1],['A2','B2',5,0],['B1','T',4,1],['B2','T',6,0]];
  let s = '';
  arcs.forEach(([u,v,c,on]) => { const [x0,y0] = N[u], [x1,y1] = N[v], d = Math.hypot(x1-x0, y1-y0), ux = (x1-x0)/d, uy = (y1-y0)/d;
    const col = on ? COL.flow : COL.ink;
    s += `<path d="M${f(x0+ux*18)},${f(y0+uy*18)}L${f(x1-ux*20)},${f(y1-uy*20)}" stroke="${col}" stroke-width="${on?3:1.4}" marker-end="url(#c1a${on?'f':'k'})"/>`;
    /* the cost sits beside its arc: the two crossing arcs carry theirs near the tail, off the line */
    const at = {'A1B2':[204,78], 'A2B1':[176,160]}[u+v];
    s += at ? lab(at[0], at[1], c, COL.ink, 'middle', 13)
            : lab((x0+x1)/2 + (y0===y1 ? 0 : (uy>0 ? 10 : -10)), (y0+y1)/2 - 8, c, COL.ink, 'middle', 13); });
  Object.entries(N).forEach(([id,[x,y]]) => { s += `<circle cx="${x}" cy="${y}" r="18" fill="#fff" stroke="${COL.ink}" stroke-width="1.4"/>` + lab(x, y+5, name(id), COL.ink, 'middle', 14); });
  return `<svg viewBox="0 0 460 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="A stage graph with its cheapest route">
    <defs>${['k','f'].map(k=>`<marker id="c1a${k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0L10,5L0,10z" fill="${k==='f'?COL.flow:COL.ink}"/></marker>`).join('')}</defs>${s}</svg>`;
}

/* The shipping network with its maximum flow; a full arc is thick. */
const SHIP = {nodes:{LA:[40,130], NY:[150,70], NO:[150,200], RO:[270,30], BO:[270,130], LI:[270,230], ST:[390,130]},
  arcs:[['ST','RO',50,50,0,-14], ['ST','BO',70,70,0,-8], ['ST','LI',40,30,0,22], ['RO','NY',60,50,-4,-12], ['BO','NY',40,30,4,22],
        ['BO','NO',50,40,4,-10], ['LI','NO',30,30,-4,22], ['NY','LA',80,80,-4,-12], ['NO','LA',70,70,-4,22]]};
function figShip(){
  let s = '';
  SHIP.arcs.forEach(([u, v, c, fl, dx, dy]) => { const [x0, y0] = SHIP.nodes[u], [x1, y1] = SHIP.nodes[v];
    const d = Math.hypot(x1-x0, y1-y0), ux = (x1-x0)/d, uy = (y1-y0)/d, full = fl === c;
    s += `<path d="M${f(x0+ux*18)},${f(y0+uy*18)}L${f(x1-ux*20)},${f(y1-uy*20)}" stroke="${COL.flow}" stroke-width="${full?3:1.4}" marker-end="url(#c1s${full?'t':'n'})"/>`;
    s += lab((x0+x1)/2 + dx, (y0+y1)/2 + dy, `${fl}/${c}`, COL.ink, 'middle', 13); });
  Object.entries(SHIP.nodes).forEach(([id, [x, y]]) => { s += `<circle cx="${x}" cy="${y}" r="18" fill="#fff" stroke="${COL.ink}" stroke-width="1.4"/>` + lab(x, y+5, id, COL.ink, 'middle', 13); });
  return `<svg viewBox="0 0 430 262" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="The shipping network from ST to LA with its maximum flow">
    <defs>${['t','n'].map(k=>`<marker id="c1s${k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="${k==='t'?5:7}" markerHeight="${k==='t'?5:7}" orient="auto"><path d="M0,0L10,5L0,10z" fill="${COL.flow}"/></marker>`).join('')}</defs>${s}</svg>`;
}

/* The schedule of four jobs on five machines, [machine, start, end] per operation. */
const JOBS = {1:[[1,7,23],[2,23,29],[3,29,46],[5,46,53],[4,55,64]],
              2:[[5,15,31],[4,31,41],[1,53,69],[3,69,74],[2,74,81]],
              3:[[4,0,18],[3,18,29],[5,31,42],[1,42,53],[2,53,61]],
              4:[[5,0,15],[1,23,41],[4,41,55],[3,55,61],[2,61,69]]};
function figGantt(){
  const L = 70, W = 460, X = t => L + t*4.4, Y = m => 240 - m*38;
  let s = '';
  for(let t = 0; t <= 80; t += 10) s += `<path d="M${f(X(t))},${f(Y(0.4))}V${f(Y(5.6))}" stroke="${COL.grid}"/>` + lab(X(t), Y(0.4)+18, t, COL.muted, 'middle', 12);
  for(let m = 1; m <= 5; m++) s += lab(L-10, Y(m)+4, m, COL.muted, 'end', 12);
  s += `<path d="M${L},${f(Y(0.4))}H${f(X(86))}M${L},${f(Y(0.4))}V${f(Y(5.6))}" stroke="${COL.ink}" stroke-width="1.3"/>`;
  Object.entries(JOBS).forEach(([j, ops]) => ops.forEach(([m, a, b]) => {
    s += `<rect x="${f(X(a))}" y="${f(Y(m)-12)}" width="${f(X(b)-X(a))}" height="24" fill="#fff" stroke="${COL.ink}" stroke-width="1.2"/>`
      + lab((X(a)+X(b))/2, Y(m)+5, j, COL.ink, 'middle', 13); }));
  s += `<path d="M${f(X(81))},${f(Y(0.4))}V${f(Y(5.6))}" stroke="${COL.objective}" stroke-width="1.8" stroke-dasharray="6 4"/>`;
  s += lab(X(81)-6, Y(5.6)+12, 'finish 81', COL.ink, 'end', 13);
  s += lab(X(86), Y(0.4)+36, 'time', COL.ink, 'end', 14) + lab(L-10, Y(5.6)-8, 'machine', COL.ink, 'start', 14);
  return `<svg viewBox="0 0 ${W} 280" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="A schedule of four jobs on five machines that ends at time 81">${s}</svg>`;
}

window.C1 = [
{t:'h1', num:'CHAPTER 1', text:'Introduction to optimization'},
{t:'p', lead:true, text:'An optimization model states a choice, a goal and the limits on the choice. This chapter builds one such model, checks it in three ways and names the families of models the course solves.'},
{t:'p', text:'The chapter does not yet solve a model by hand. A solver returns each plan, and the work here is to state the model correctly and to test what comes back. Chapter 2 starts the methods.'},

/* ---------------------------------------------------------------- 1.1 */
{t:'h2', num:'1.1', text:'Optimization and its models'},
{t:'p', text:'<b>Optimization</b> chooses the values of some decisions that give the best value of a goal while every limit holds. The limits model scarce resources: time, energy, capacity, money.'},
{t:'p', text:'A small example shows the three parts. A radio link has a cost $C(p)$ that depends on its transmit power $p$ in watts. The term $p$ is an energy cost, and the term $4/p$ an error cost that falls as the power grows.'},
{t:'eq', tex:'\\min_{p}\\ C(p)=p+\\frac{4}{p}\\quad\\text{s.t.}\\quad p\\le 3'},
{t:'p', text:'The derivative $C\'(p)=1-4/p^{2}$ is zero at $p=2$, where $C=4$. It is negative below $2$ and positive above it, so $p=2$ is the minimum. That point meets the limit $p\\le3$, so it is the best power. Suppose a rule tightens the limit to $p\\le1.5$. The cost still falls all the way to the limit, so the best allowed power is $p=1.5$, with $C(1.5)=1.5+8/3\\approx4.17$.'},
{t:'p', text:'Operations research grew out of planning the supply of fuel, vehicles and people in the Second World War. Dantzig published the simplex method for linear programs in $1947$, and interior-point methods followed in $1984$. In “linear programming” the word programming means planning, not writing code.'},
{t:'p', text:'A <b>heuristic</b> is a rule that finds a good plan quickly, with no proof that the plan is the best. Genetic algorithms copy evolution and swarm methods copy groups of animals. Both can stop at a local best, a plan better than its neighbours but worse than the best plan. An exact method, such as the simplex method for a linear program, proves that its answer is optimal.'},
{t:'h3', text:'A first model'},
{t:'p', text:'The running example of the chapter is a ground station. During one satellite pass of $10$ minutes it downloads images and telemetry to a disk with $6$ GB free. Images take $2$ minutes per GB and are worth $5$ per GB. Telemetry takes $1$ minute per GB and is worth $3$ per GB.'},
{t:'p', text:'The decisions are $x_1$, the GB of images, and $x_2$, the GB of telemetry. The goal is the value of the pass. There is one constraint for the time and one for the disk.'},
{t:'eqbox', cap:'The satellite-pass model', tex:'\\begin{aligned}\\max\\ z&=5x_1+3x_2\\\\\\text{s.t.}\\quad 2x_1+x_2&\\le 10\\quad\\text{(time)}\\\\x_1+x_2&\\le 6\\quad\\text{(disk)}\\\\x_1,\\,x_2&\\ge 0\\end{aligned}',
 after:'The model is in the canonical form of the course: a maximization with $\\le$ constraints and non-negative variables.'},
{t:'p', text:'A solver returns $(4,2)$. Common sense suggests plan A: fill the pass with images first. Plan B is the solver’s plan. Their values follow from the objective.'},
{t:'eq', tex:'\\begin{aligned}\\text{A: } x_1&=10/2=5,\\ x_2=0,\\ z=25\\\\\\text{B: } z&=5(4)+3(2)=26\\end{aligned}'},
{t:'p', text:'Plan A leaves $1$ GB of disk unused. One GB less of images frees $2$ minutes for $2$ GB of telemetry, worth $6$ instead of $5$.'},
{t:'box', kind:'err', hd:'Common error', html:'Common error: trust a common-sense plan without a model. Here it loses $1$ unit of value on every pass.'},

/* ---------------------------------------------------------------- 1.2 */
{t:'h2', num:'1.2', text:'The optimization cycle'},
{t:'p', text:'Optimization starts from a real problem. <b>Analysis</b> turns it into a model and a method. <b>Numerical methods</b> turn the method into working code. Two checks carry the answer back. <b>Verification</b> compares the code with the model. <b>Validation</b> compares the model with the real problem, helped by sensitivity analysis.'},
{t:'fig', svg:()=>narrow(figCycle(),76), cap:'The optimization cycle. Two moves go from the problem to the code. Two checks carry the answer back, and a failed check restarts the loop.', short:'The optimization cycle.'},
{t:'p', text:'Analysis finds the decisions, the goal and the limits, and drops every detail that cannot change the answer. The colour of the dish or the start time of the pass changes no plan, so neither enters the model. The people who run a system know which limits are real, so they are asked before a constraint is written.'},
{t:'p', text:'The data of a model are estimates. Suppose the free disk is $s$ GB instead of $6$. The solver’s plan uses all the time and all the disk, so both rows hold with equality. Subtracting one from the other gives the plan as a function of $s$.'},
{t:'eq', tex:'\\begin{aligned}(2x_1+x_2)-(x_1+x_2)&=10-s\\\\x_1=10-s,\\quad x_2&=2s-10,\\quad z^{*}=20+s\\end{aligned}'},
{t:'p', text:'This holds for $5\\le s\\le10$. With $s=6.5$ the plan is $(3.5,3)$. A wrong estimate therefore gives a wrong plan, however good the solver is.'},
{t:'p', text:'A computer stores a number with about $16$ significant digits, and a solver treats a tiny value as zero within a small tolerance. Nearly parallel constraints make this matter. The lines $x_1+x_2=4$ and $x_1+1.1x_2=4.2$ cross where $0.1x_2=0.2$, at $(2,2)$. With $4.3$ instead of $4.2$ they cross at $(1,3)$. A data change of $0.1$ moves the answer by $1$, because dividing by $0.1$ multiplies a data error by $10$.'},

/* ---------------------------------------------------------------- 1.3 */
{t:'h2', num:'1.3', text:'Verification, validation and sensitivity'},
{t:'p', text:'<b>Verification</b> checks that the code solves the model as written. The simplest test substitutes the returned plan into every constraint of the written model. One broken constraint proves the code wrong.'},
{t:'ex', hd:'Example 1.1 &middot; A coding error', rows:[
 ['Given','The code returns $(6,0)$ with $z=30$ for the satellite-pass model.'],
 ['Find','The error in the code.'],
 ['Method','Substitute the plan into each row of the written model.'],
 ['Step 1','Substitute $(6,0)$ into the time row and the disk row. $$\\begin{aligned}\\text{time: } 2(6)+0&=12>10\\\\\\text{disk: } 6+0&=6\\le 6\\end{aligned}$$ The time row breaks.'],
 ['Solution','The code wrote the time row as $x_1+2x_2\\le10$. With $2x_1+x_2\\le10$ it returns $(4,2)$ and $z^{*}=26$.'],
 ['Check','The new plan meets both rows: $2(4)+2=10\\le10$ and $4+2=6\\le6$. It matches the plan found by hand.']
]},
{t:'p', text:'<b>Validation</b> checks that the model describes the real problem. The plan $(4,2)$ sends $2$ GB of telemetry, but the operator needs at least $3$ GB every pass. The code is right and the model is not, so the model gains the constraint $x_2\\ge3$.'},
{t:'ex', hd:'Example 1.2 &middot; Refining the model', rows:[
 ['Given','The satellite-pass model with the added rule $x_2\\ge3$.'],
 ['Find','The new plan and what the rule costs.'],
 ['Method','Solve the refined model and test the plan against every row.'],
 ['Step 1','Add the rule as one more row. $$\\begin{aligned}\\max\\ z&=5x_1+3x_2\\\\\\text{s.t.}\\quad 2x_1+x_2&\\le 10,\\quad x_1+x_2\\le 6\\\\x_2&\\ge 3,\\quad x_1\\ge 0\\end{aligned}$$'],
 ['Solution','The solver returns $(3,3)$ with $z^{*}=5(3)+3(3)=24$. The rule costs $26-24=2$ units of value. Telemetry stays at its minimum, because images earn more per GB of disk.'],
 ['Check','Time $2(3)+3=9\\le10$, disk $3+3=6\\le6$, telemetry $3\\ge3$. Every row of the refined model holds.']
]},
{t:'fig', svg:()=>narrow(figPass(),62), cap:'The satellite-pass region, its plan $(4,2)$, and the telemetry rule (dashed) that moves the plan to $(3,3)$.', short:'The satellite-pass region and its two plans.'},
{t:'p', text:'<b>Sensitivity analysis</b> changes one input and solves again. Let the image value be $c_1$ instead of $5$. The best plan is one of the corners $(0,6)$, $(4,2)$, $(5,0)$. The origin gives $0$. Only the value of an image changes, so each plan value is a line in $c_1$.'},
{t:'eq', tex:'\\begin{aligned}z(0,6)&=c_1(0)+3(6)=18\\\\z(4,2)&=c_1(4)+3(2)=4c_1+6\\\\z(5,0)&=c_1(5)+3(0)=5c_1\\end{aligned}'},
{t:'p', text:'The plan changes where two lines cross. Compare $(4,2)$ with each of the others.'},
{t:'eq', tex:'\\begin{aligned}4c_1+6\\ge 18&\\iff c_1\\ge 3\\\\4c_1+6\\ge 5c_1&\\iff c_1\\le 6\\end{aligned}'},
{t:'p', text:'So the plan $(4,2)$ stays best for $3\\le c_1\\le6$, and only its value $4c_1+6$ changes. Below $3$ the plan becomes $(0,6)$, above $6$ it becomes $(5,0)$.'},
{t:'p', text:'The same range follows from slopes. The iso-profit line $c_1x_1+3x_2=z$ has slope $-c_1/3$. The edges $2x_1+x_2=10$ and $x_1+x_2=6$ meet at $(4,2)$, with slopes $-2$ and $-1$.'},
{t:'eq', tex:'-2\\le-\\frac{c_1}{3}\\le-1\\iff3\\le c_1\\le6'},
{t:'p', text:'The plan $(4,2)$ stays best while the slope of the iso-profit line lies between the slopes of the two edges.'},
{t:'p', text:'Put each scenario of $c_1$ into the three lines. In each column the largest value wins.'},
{t:'table', cap:'The best plan for four scenarios of the image value.', short:'Scenarios of the image value.', head:['$c_1$','$2$','$4$','$5$','$7$'],
 rows:[['$z(0,6)$','$18$','$18$','$18$','$18$'],['$z(4,2)$','$14$','$22$','$26$','$34$'],['$z(5,0)$','$10$','$20$','$25$','$35$'],
       ['plan','$(0,6)$','$(4,2)$','$(4,2)$','$(5,0)$'],['$z^{*}$','$18$','$22$','$26$','$35$']]},
{t:'box', kind:'err', hd:'Common error', html:'Common error: solve once with the best guess and report one plan. Report the range of data over which the plan holds.'},

/* ---------------------------------------------------------------- 1.4 */
{t:'h2', num:'1.4', text:'Model families'},
{t:'p', text:'The course solves four families of models. Four questions, asked in order, sort a model. Are the decisions made in stages? Must the values be whole numbers? Does a flow move over a network? Are the objective and every constraint linear?'},
{t:'p', text:'A model that answers no to the first three questions and yes to the last is a linear program. A model that fails the linearity test is a <b>nonlinear program</b>, outside the linear methods of this course. The power cost $C(p)=p+4/p$ of Section 1.1 is one: its slope $1-4/p^{2}$ changes with $p$, and $C\'\'(p)=8/p^{3}>0$ for $p>0$.'},
{t:'p', text:'The families overlap. A network-flow model is also a linear program, and an integer program can sit on a network. The questions name the family whose methods fit best.'},
{t:'p', text:'A <b>linear program</b> has an objective and constraints that are sums of constants times variables, and the variables may take any real value. A term such as $x_1x_2$ is not linear. The satellite-pass model is one linear program. The next example has three variables.'},
{t:'p', text:'A satellite operator leases bandwidth, in MHz, to three services: TV broadcast $x_1$, internet trunks $x_2$ and IoT messaging $x_3$. They earn $58$, $43$ and $5$ per MHz a day. Each MHz needs $50$, $55$ and $40$ W of amplifier power, and $10\\,000$ W are on board. Demand caps the services at $70$, $80$ and $65$ MHz.'},
{t:'eqbox', cap:'The satellite bandwidth model', tex:'\\begin{aligned}\\max\\ z&=58x_1+43x_2+5x_3\\\\\\text{s.t.}\\quad 50x_1+55x_2+40x_3&\\le 10\\,000\\quad\\text{(power)}\\\\x_1\\le70,\\quad x_2\\le80,\\quad x_3&\\le65\\quad\\text{(demand)}\\\\x_1,\\,x_2,\\,x_3&\\ge 0\\end{aligned}'},
{t:'ex', hd:'Example 1.3 &middot; Satellite bandwidth', rows:[
 ['Given','The satellite bandwidth model above.'],
 ['Find','The best lease and its value.'],
 ['Method','Power is the only limit shared by the services. So each watt should go to the service that earns the most per watt, up to its cap.'],
 ['Step 1','Rank the services by value per watt. $$58/50=1.16,\\quad 43/55\\approx0.78,\\quad 5/40=0.125$$'],
 ['Step 2','Fill TV, then internet, to their caps. $$\\begin{aligned}\\text{TV: }&50(70)=3500\\ \\text{W}\\\\\\text{internet: }&55(80)=4400\\ \\text{W}\\end{aligned}$$'],
 ['Step 3','IoT gets the power that is left. $$\\begin{aligned}10\\,000-3500-4400&=2100\\ \\text{W}\\\\x_3=2100/40&=52.5\\end{aligned}$$'],
 ['Solution','The plan is $(70,80,52.5)$ with $z^{*}=4060+3440+262.5=7762.5$.'],
 ['Check','A solver returns the same plan. All three caps at once need $50(70)+55(80)+40(65)=10\\,500$ W, more than the $10\\,000$ W on board.']
]},
{t:'p', text:'A <b>network model</b> has nodes joined by arcs, and a flow on each arc within its capacity $u_{ij}$. What enters an inner node leaves it. In Figure 1.3, units go by rail from Stuttgart (ST) to the ports RO, BO and LI. Ships take them to NY or NO, and trucks to Los Angeles (LA).'},
{t:'fig', svg:()=>narrow(figShip(),70), cap:'A shipping network. Each arc shows flow/capacity, and a full arc is thick. The flow of $150$ units from ST to LA is the largest possible.', short:'A shipping network and its maximum flow.'},
{t:'p', text:'The flow in the figure meets every capacity. Conservation holds at each port, for example at BO, where $70=30+40$. The flow out of ST is $50+70+30=150$.'},
{t:'p', text:'No flow can carry more. Every unit reaches LA on the arc from NY or the arc from NO, and these hold only $80+70=150$. Chapter 6 shows how to find such a flow and such a bound in general.'},
{t:'p', text:'An <b>integer program</b> asks for whole numbers, often $0$ or $1$ for a yes-or-no choice. A machine schedule is a typical case. Four jobs each visit five machines once, in a fixed order. A machine runs one job at a time, and a job is never interrupted.'},
{t:'table', cap:'Four jobs on five machines: each job\'s machines in the order it visits them, with the time on each.', short:'The four jobs of the schedule.',
 head:['Job','1st','2nd','3rd','4th','5th'],
 rows:[['$1$','M1: $16$','M2: $6$','M3: $17$','M5: $7$','M4: $9$'],['$2$','M5: $16$','M4: $10$','M1: $16$','M3: $5$','M2: $7$'],
       ['$3$','M4: $18$','M3: $11$','M5: $11$','M1: $11$','M2: $8$'],['$4$','M5: $15$','M1: $18$','M4: $14$','M3: $6$','M2: $8$']]},
{t:'p', text:'On each machine, each pair of jobs needs a yes-or-no choice: which job goes first. Four jobs make $6$ pairs, so five machines need $30$ binary variables. The goal is the finish time of the last job.'},
{t:'fig', svg:()=>narrow(figGantt(),78), cap:'A schedule of the four jobs. The number in a bar is its job. The last job ends at time $81$, and an integer-programming solver shows that no schedule ends sooner.', short:'A schedule of four jobs on five machines.'},
{t:'p', text:'Listing schedules is hopeless even here. Four jobs can run on one machine in $4!=24$ orders, so five machines give $24^{5}\\approx8\\times10^{6}$ order choices. With $n$ yes-or-no choices there are $2^{n}$ plans, and $2^{50}\\approx1.1\\times10^{15}$. At $10^{9}$ plans a second the last count takes about $13$ days. Chapter 5 searches such plans with branch and bound.'},
{t:'p', text:'<b>Dynamic programming</b> splits a sequence of decisions into stages and solves the last stage first. With $f(i)$ the least cost from node $i$ to the end, $f(i)=\\min_j\\{c_{ij}+f(j)\\}$.'},
{t:'ex', hd:'Example 1.4 &middot; A route in three hops', rows:[
 ['Given','A packet goes from $S$ through stage $A$ and stage $B$ to $T$, with the arc costs of Figure 1.5.'],
 ['Find','The cheapest route.'],
 ['Method','Backward recursion from $T$, where $f(T)=0$.'],
 ['Step 1','Stage $B$ has one arc each to $T$. So $f(B_1)=4$ and $f(B_2)=6$.'],
 ['Step 2','Each earlier node takes the best arc plus the cost still to go. $$\\begin{aligned}f(A_1)&=\\min\\{7+4,\\,3+6\\}=9\\\\f(A_2)&=\\min\\{1+4,\\,5+6\\}=5\\\\f(S)&=\\min\\{2+9,\\,4+5\\}=9\\end{aligned}$$'],
 ['Solution','Follow the minimizing arcs from $S$. The route is $S,A_2,B_1,T$, with cost $9$.'],
 ['Check','Taking the cheapest next arc gives $2+3+6=11$, more than $9$. The four routes cost $9$, $11$, $13$ and $15$.']
]},
{t:'fig', svg:()=>narrow(figStages(),66), cap:'A stage graph. The cheapest route $S,A_2,B_1,T$ costs $9$.', short:'A stage graph and its cheapest route.'},
{t:'box', kind:'err', hd:'Common error', html:'Common error: treat a yes-or-no choice as a fraction, such as building $0.4$ of a link.'}
];
})();
