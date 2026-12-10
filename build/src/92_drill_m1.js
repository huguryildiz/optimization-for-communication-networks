/* ==========================================================================
   Practice questions — Module 1.

   Ten open-ended questions on the modeling cycle. Each is a statement and
   four lettered parts whose point weights sum to 25, and each worked
   solution follows Given, Find, Method, Solution, Check and ends in a
   figure: the region with the plan, a graph with its flow or route, the
   plans of a yes-or-no model, or the optimal value against a parameter.

   Four question types: formulation of a model from a description, model
   families, verification and validation of a solver's plan, and
   sensitivity of a plan to one input. Module 1 has not yet taught a
   solution method, so no solution rests on one: plans are tested by
   substitution, compared by value, or chosen from a short list.

   Every question that solves a model carries it in `checks` beside its text
   (modelcheck.py re-solves it). Every other number is recomputed in
   verify/drills_m1.py with Fractions and SciPy.
   ========================================================================== */
(function(){
const P = PLOT;
const SIGN = [{a:[-1,0], rel:'<=', b:0}, {a:[0,-1], rel:'<=', b:0}];

/* One solution figure from its data, called when the solution is drawn so it
   takes the palette in force. o: {xr, yr, xs, ys, cons:[{a,rel,b,label}],
   c, z, opt:[x,y,label], pts:[[x,y,label]], hollow:[[x,y,label]]} */
function drFig(o){
  const a = P.Axes({w:660, h:400, xr:o.xr, yr:o.yr, xlabel:o.xl||'x_1', ylabel:o.yl||'x_2',
    xstep:o.xs||null, ystep:o.ys||null, xtarget:7, ytarget:5, pad:{l:58, r:28, t:24, b:44}});
  const cons = o.cons.map(c => ({a:c.a, rel:c.rel, b:c.b}));
  a.region(cons.concat(SIGN));
  if(o.c && o.z != null) a.iso(o.c, o.z, {solid:true, label:o.zl || `z^{*}=${o.z}`, at:o.zat, dx:o.zdx, dy:o.zdy});
  o.cons.forEach(c => a.constraint(c, {label:c.label, at:c.at, anchor:c.anchor, dx:c.dx, dy:c.dy}));
  (o.pts||[]).forEach(p => a.vertex(p[0], p[1], Object.assign({label:p[2]}, p[3]||{})));
  (o.hollow||[]).forEach(p => a.vertex(p[0], p[1], {kind:'hollow', label:p[2], labelColor:P.COL.ink}));
  if(o.opt) a.vertex(o.opt[0], o.opt[1], {kind:'opt', label:o.opt[2]});
  return a.svg();
}

/* A small directed graph: circles for nodes, arrowheads on arcs, TeX labels
   on a halo. A thick arc is marked by width and drawn in the flow role. */
function drGraph(o){
  const C = P.COL, f = v => v.toFixed(1), g = [], R = 24, W = 660, H = o.h || 380;
  o.arcs.forEach(e => {
    const p = o.nodes[e.u], q = o.nodes[e.v];
    const dx = q[0]-p[0], dy = q[1]-p[1], n = Math.hypot(dx, dy), ux = dx/n, uy = dy/n;
    const s = [p[0]+ux*R, p[1]+uy*R], t = [q[0]-ux*R, q[1]-uy*R], col = e.on ? C.flow : C.ink;
    g.push(`<line x1="${f(s[0])}" y1="${f(s[1])}" x2="${f(t[0]-ux*10)}" y2="${f(t[1]-uy*10)}" stroke="${col}" stroke-width="${e.on ? 4.2 : 1.8}"/>`);
    g.push(`<path d="M${f(t[0])},${f(t[1])} L${f(t[0]-ux*14-uy*6.5)},${f(t[1]-uy*14+ux*6.5)} L${f(t[0]-ux*14+uy*6.5)},${f(t[1]-uy*14-ux*6.5)} Z" fill="${col}"/>`);
    const k = e.k != null ? e.k : 0.5;
    g.push(P.texName(e.label, {xMid:p[0]+dx*k+e.at[0], baseline:p[1]+dy*k+e.at[1], size:17, color:e.on ? C.flow : C.ink, figW:W}));
  });
  Object.entries(o.nodes).forEach(([id, p]) => {
    g.push(`<circle cx="${p[0]}" cy="${p[1]}" r="${R}" fill="${C.plate}" stroke="${C.ink}" stroke-width="1.8"/>`);
    g.push(P.texName(o.names && o.names[id] || id, {xMid:p[0], baseline:p[1]+8, size:18, color:C.ink, figW:W}));
  });
  (o.tags||[]).forEach(t => g.push(P.texName(t[2], {xMid:t[0], baseline:t[1], size:16, color:C.iterate, figW:W})));
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" font-family="Inter,-apple-system,sans-serif">${g.join('')}</svg>`;
}

/* ---- the question types --------------------------------------------- */
CONTENT.DRILLTYPES.M1 = [
  { k:'model', name:'Formulating a model from a description',
    asks:'A short description of a link, a relay or a radio is given. Define the variables, write the objective and the constraints, then test a solver’s plan.',
    method:['Name each variable with its unit: what is chosen, and how it is counted.',
            'Write the goal as value per unit times amount, and one constraint for each limit in the text.',
            'Substitute a plan into every constraint, and compare plans by their objective value.'],
    go:'m1-ex-model' },
  { k:'family', name:'Model families',
    asks:'Several network tasks are described. Name the family of each, and solve a small network or staged model by hand.',
    method:['Ask the four questions in order: decisions in stages, whole numbers needed, flow on a network, all relations linear.',
            'For a network model, write capacity limits and conservation at every inner node.',
            'For a staged decision, compute $f(i)=\\min_j\\{c_{ij}+f(j)\\}$ from the last stage back.'],
    go:'m1-families' },
  { k:'check', name:'Verification and validation',
    asks:'A solver’s plan is given for a coded model. Find a coding error by substitution, or a missing rule by comparing the plan with the real system, and correct the model.',
    method:['Verification: substitute the returned plan into every row of the written model.',
            'Validation: compare the plan with what the people who run the system know to be possible.',
            'After a change, test the new plan against every row again.'],
    go:'m1-verify' },
  { k:'sens', name:'Sensitivity of a plan',
    asks:'One input of a model is uncertain. Find the range over which the plan stays the same, and what happens outside it.',
    method:['Write the value of each candidate plan as a line in the uncertain input.',
            'The plan stays best while its line lies above every other line.',
            'For a right-hand side, solve the rows that bind as equalities and keep every variable non-negative.'],
    go:'m1-sens' }
];

/* ======================================================================
   The questions.
   ====================================================================== */
CONTENT.DRILL = CONTENT.DRILL.concat([

/* ---- A. Formulation -------------------------------------------------- */

{ id:'D1-01', module:'M1', type:'model',
  stem:'A relay forwards sensor readings and camera frames. A reading uses $1$ ms of airtime and $2$ mJ of energy. A frame uses $3$ ms of airtime and $4$ mJ of energy. Each second the relay has $600$ ms of airtime and $1000$ mJ of energy. The camera needs at least $50$ frames per second. A reading is worth $2$ and a frame $5$.',
  parts:['(5 points) Define the decision variables with their units.',
         '(8 points) Write the objective and all constraints.',
         '(7 points) A solver returns $300$ readings and $100$ frames per second. Check every constraint, say which are fully used, and give the value.',
         '(5 points) The operator suggests $400$ readings and $50$ frames instead. Is that plan feasible, and is it better?'],
  checks:[{label:'relay model', model:{sense:'max', c:[2,5], cons:[{a:[1,3], rel:'<=', b:600}, {a:[2,4], rel:'<=', b:1000}, {a:[0,1], rel:'>=', b:50}]}, ans:{x:[300,100], z:1100}}],
  sol:'<b>Given.</b> Airtime $1$ and $3$ ms, energy $2$ and $4$ mJ per reading and per frame. Limits $600$ ms and $1000$ mJ per second. At least $50$ frames. Values $2$ and $5$.<br>'
     +'<b>Find.</b> The variables, the model, a check of the solver’s plan, and a comparison with the operator’s plan.<br>'
     +'<b>Method.</b> One variable for each quantity to choose and one constraint for each limit in the text. A plan is tested by substituting it into every constraint.<br>'
     +'<b>Solution — (a).</b> $x_1$ is the number of readings and $x_2$ the number of frames forwarded per second.<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}\\max\\ z&=2x_1+5x_2\\\\x_1+3x_2&\\le600\\quad\\text{(airtime)}\\\\2x_1+4x_2&\\le1000\\quad\\text{(energy)}\\\\x_2&\\ge50\\quad\\text{(camera)}\\\\x_1,\\,x_2&\\ge0\\end{aligned}$$'
     +'<b>Solution — (c).</b> Substitute $(300,100)$ into each row:'
     +'$$\\begin{aligned}300+3(100)&=600\\le600\\\\2(300)+4(100)&=1000\\le1000\\\\100&\\ge50\\end{aligned}$$'
     +'All rows hold. Airtime and energy are fully used. The camera row has $100-50=50$ frames to spare. The value is $z=2(300)+5(100)=1100$.<br>'
     +'<b>Solution — (d).</b> At $(400,50)$: airtime $400+150=550\\le600$, energy $800+200=1000\\le1000$, camera $50\\ge50$. The plan is feasible. Its value is $2(400)+5(50)=1050$, which is $50$ less than $1100$. It is worse.<br>'
     +'<b>Check.</b> The solver’s plan uses both scarce resources in full. A frame earns $5$ for $4$ mJ and a reading $2$ for $2$ mJ, so moving energy to frames, as $(300,100)$ does, raises the value.',
  err:'Writing the camera need as $x_2\\le50$. “At least $50$” is a lower limit, $x_2\\ge50$.',
  figSol:()=>drFig({xr:[0,560], yr:[0,240], xs:100, ys:50, c:[2,5], z:1100, zat:[60,196], zdx:8, zdy:-10,
    cons:[{a:[1,3], rel:'<=', b:600, label:'x_1+3x_2\\le 600', at:[60,180], dx:10, dy:-14},
          {a:[2,4], rel:'<=', b:1000, label:'2x_1+4x_2\\le 1000', at:[460,20], dx:10, dy:-6},
          {a:[0,1], rel:'>=', b:50, label:'x_2\\ge 50', at:[500,50], dy:-10}],
    pts:[[400,50,'(400,50)']], opt:[300,100,'(300,100)']}) },

{ id:'D1-02', module:'M1', type:'model',
  stem:'A town buys backhaul capacity from two gateways. Gateway 1 costs $3$ per Mb/s and offers at most $60$ Mb/s. Gateway 2 costs $5$ per Mb/s and offers at most $80$ Mb/s. The town needs at least $100$ Mb/s in total. For redundancy, gateway 2 must carry at least $20\\%$ of the total.',
  parts:['(4 points) Define the decision variables.',
         '(9 points) Write the objective and all constraints as linear expressions.',
         '(7 points) A solver returns $60$ Mb/s from gateway 1 and $40$ Mb/s from gateway 2. Check every constraint and give the cost.',
         '(5 points) A planner proposes an even split of $50$ and $50$. Is it feasible, and what does it cost?'],
  checks:[{label:'backhaul model', model:{sense:'min', c:[3,5], cons:[{a:[1,0], rel:'<=', b:60}, {a:[0,1], rel:'<=', b:80}, {a:[1,1], rel:'>=', b:100}, {a:[1,-4], rel:'<=', b:0}]}, ans:{x:[60,40], z:380}}],
  sol:'<b>Given.</b> Costs $3$ and $5$ per Mb/s, limits $60$ and $80$ Mb/s, demand at least $100$ Mb/s, gateway 2 at least $20\\%$ of the total.<br>'
     +'<b>Find.</b> The variables, the linear model, a check of the solver’s plan and the cost of an even split.<br>'
     +'<b>Method.</b> One variable per gateway. The share rule is a ratio, so it is multiplied out to make it linear.<br>'
     +'<b>Solution — (a).</b> $x_1$ and $x_2$ are the capacities bought from gateways 1 and 2, in Mb/s.<br>'
     +'<b>Solution — (b).</b> The share rule $x_2\\ge0.2(x_1+x_2)$ becomes $0.8x_2\\ge0.2x_1$. Multiply by $5$ and move every term to the left: $x_1-4x_2\\le0$.'
     +'$$\\begin{aligned}\\min\\ z&=3x_1+5x_2\\\\x_1&\\le60,\\quad x_2\\le80\\\\x_1+x_2&\\ge100\\\\x_1-4x_2&\\le0\\\\x_1,\\,x_2&\\ge0\\end{aligned}$$'
     +'<b>Solution — (c).</b> At $(60,40)$: $60\\le60$, $40\\le80$, $60+40=100\\ge100$, and $60-4(40)=-100\\le0$. All rows hold. The cost is $z=3(60)+5(40)=180+200=380$.<br>'
     +'<b>Solution — (d).</b> At $(50,50)$: $50\\le60$, $50\\le80$, $100\\ge100$ and $50-200=-150\\le0$. The plan is feasible. It costs $3(50)+5(50)=400$, which is $20$ more.<br>'
     +'<b>Check.</b> Gateway 1 is cheaper, so the cheapest plan buys all of its $60$ Mb/s and the remaining $100-60=40$ from gateway 2. The share is $40/100=40\\%\\ge20\\%$.',
  err:'Writing the share rule as $x_2/(x_1+x_2)\\ge0.2$. A ratio of variables is not linear. Multiply it out first.',
  figSol:()=>drFig({xr:[0,110], yr:[0,110], xs:20, ys:20, c:[3,5], z:380, zat:[10,70], zdx:10, zdy:-8,
    cons:[{a:[1,0], rel:'<=', b:60, label:'x_1\\le 60', at:[60,100], dx:10},
          {a:[0,1], rel:'<=', b:80, label:'x_2\\le 80', at:[86,80], dy:-10},
          {a:[1,1], rel:'>=', b:100, label:'x_1+x_2\\ge 100', at:[86,14], dx:10},
          {a:[1,-4], rel:'<=', b:0, label:'x_1-4x_2\\le 0', at:[100,25], dx:-10, dy:20, anchor:'end'}],
    pts:[[50,50,'(50,50)']], opt:[60,40,'(60,40)']}) },

{ id:'D1-03', module:'M1', type:'model',
  stem:'A planner chooses which of four base-station sites to switch on. The sites cover $8$, $11$, $6$ and $4$ hundred users and draw $5$, $7$, $4$ and $3$ kW. The power budget is $14$ kW. Each site is either on or off.',
  parts:['(6 points) Define the decision variables and write the model.',
         '(5 points) How many on-off plans exist for these four sites? How many for $30$ sites?',
         '(6 points) A rule switches on sites in order of users per kW while the budget allows. Which sites does it choose, and what does it cover?',
         '(8 points) Find the best plan by testing the plans that fit the budget.'],
  checks:[{label:'site model', model:{sense:'max', c:[8,11,6,4], int:true, cons:[{a:[5,7,4,3], rel:'<=', b:14}, {a:[1,0,0,0], rel:'<=', b:1}, {a:[0,1,0,0], rel:'<=', b:1}, {a:[0,0,1,0], rel:'<=', b:1}, {a:[0,0,0,1], rel:'<=', b:1}]}, ans:{x:[0,1,1,1], z:21}, text:{cons:false}}],
  sol:'<b>Given.</b> Coverage $8,11,6,4$, power $5,7,4,3$ kW, budget $14$ kW, each site on or off.<br>'
     +'<b>Find.</b> The model, the number of plans, the plan of the ratio rule, and the best plan.<br>'
     +'<b>Method.</b> A yes-or-no choice is a binary variable, so this is an integer program. Four sites give few plans, so all of them can be tested.<br>'
     +'<b>Solution — (a).</b> $x_j=1$ if site $j$ is on and $x_j=0$ if it is off.'
     +'$$\\begin{aligned}\\max\\ z&=8x_1+11x_2+6x_3+4x_4\\\\5x_1+7x_2+4x_3+3x_4&\\le14\\\\x_j&\\in\\{0,1\\}\\end{aligned}$$'
     +'<b>Solution — (b).</b> Each site has two states, so there are $2^{4}=16$ plans. For $30$ sites there are $2^{30}=1073741824$, more than a billion.<br>'
     +'<b>Solution — (c).</b> The users per kW are $8/5=1.6$, $11/7\\approx1.57$, $6/4=1.5$ and $4/3\\approx1.33$. The rule takes site 1 ($5$ kW), then site 2 ($12$ kW). Site 3 would need $16$ kW and site 4 $15$ kW, so both are refused. It covers $8+11=19$.<br>'
     +'<b>Solution — (d).</b> The four-site plan needs $19$ kW. The three-site plans need:'
     +'$$\\begin{array}{c|cccc}\\text{sites}&\\{1,2,3\\}&\\{1,2,4\\}&\\{1,3,4\\}&\\{2,3,4\\}\\\\\\hline \\text{kW}&{16}&{15}&{12}&{14}\\\\\\text{users}&{25}&{23}&{18}&{21}\\end{array}$$'
     +'Only $\\{1,3,4\\}$ and $\\{2,3,4\\}$ fit. A plan of two sites covers at most $11+8=19$. The best plan is sites $2,3,4$, with $x=(0,1,1,1)$ and $z^{*}=11+6+4=21$.<br>'
     +'<b>Check.</b> Sites $2,3,4$ draw $7+4+3=14\\le14$ kW. The ratio rule stopped at $19$, $2$ below the best plan.',
  err:'Trusting the ratio rule. It fills the budget badly here and misses the best plan.',
  figSol:()=>{
    const a = P.Axes({w:660, h:400, xr:[0,20], yr:[0,30], xstep:2, ystep:5, xlabel:'\\text{power (kW)}', ylabel:'\\text{users (hundreds)}', pad:{l:58, r:28, t:24, b:44}});
    const v = [8,11,6,4], w = [5,7,4,3];
    a.region([{a:[1,0], rel:'<=', b:14}, {a:[-1,0], rel:'<=', b:0}, {a:[0,-1], rel:'<=', b:0}]);
    a.constraint({a:[1,0], rel:'<=', b:14}, {label:'\\text{power}\\le 14', at:[14,28], dx:10});
    for(let m = 1; m < 16; m++){
      const s = [0,1,2,3].filter(j => m >> (3-j) & 1), kw = s.reduce((t,j)=>t+w[j],0), u = s.reduce((t,j)=>t+v[j],0);
      if(m === 7) continue;
      a.vertex(kw, u, kw <= 14 ? {} : {kind:'hollow'});
    }
    a.vertex(12, 19, {kind:'current', label:'\\text{ratio rule}', dx:-14, dy:-6, anchor:'end'});
    a.vertex(14, 21, {kind:'opt', label:'\\{2,3,4\\}', dx:12, dy:-10});
    return a.svg(); } },

/* ---- B. Model families ----------------------------------------------- */

{ id:'D1-04', module:'M1', type:'family',
  stem:'Four tasks come from one operator. (A) Choose the transmit power of three radios, each at most $2$ W, to minimize the total power, subject to linear signal-quality limits. (B) Choose which of $9$ candidate links to build. (C) Find the cheapest route for a packet from $s$ to $t$ in the network of the figure. (D) Each hour for $4$ hours, decide how much of a battery to charge, given the charge left from the hour before.',
  parts:['(8 points) Name the model family of each task and give the reason.',
         '(5 points) How many build plans does task (B) have?',
         '(7 points) For task (C), write flow conservation at node $u$, list the routes and give the cheapest one.',
         '(5 points) For task (D), name the stages and say which stage dynamic programming solves first.'],
  figure:()=>drGraph({nodes:{s:[70,190], u:[330,70], v:[330,310], t:[590,190]}, arcs:[
    {u:'s', v:'u', label:'2', at:[-16,-10]}, {u:'s', v:'v', label:'5', at:[-16,26]},
    {u:'u', v:'v', label:'1', at:[-18,8]}, {u:'u', v:'t', label:'6', at:[16,-10]}, {u:'v', v:'t', label:'2', at:[16,26]}]}),
  checks:[{label:'cheapest route', model:{sense:'min', c:[2,5,1,6,2], cons:[{a:[1,1,0,0,0], rel:'=', b:1}, {a:[-1,0,1,1,0], rel:'=', b:0}, {a:[0,-1,-1,0,1], rel:'=', b:0}]}, ans:{x:[1,0,1,0,1], z:5}, text:{model:false, x:false}}],
  sol:'<b>Given.</b> Four tasks: radio powers, links to build, a route in a graph, and an hourly battery plan.<br>'
     +'<b>Find.</b> The family of each, the plans of (B), the cheapest route of (C), and the stages of (D).<br>'
     +'<b>Method.</b> Ask the four questions of the family chart in order: decisions in stages, whole numbers needed, flow on a network, all relations linear.<br>'
     +'<b>Solution — (a).</b> (A) is a linear program: the powers are real numbers in one stage, and no flow crosses a network. The objective and every limit are linear. (B) is an integer program: each link is built or not. (C) is a network model: one unit of flow goes from $s$ to $t$ along arcs. It is also a linear program, since the families overlap. (D) is a dynamic program: each hour is a stage, and its decision depends on the charge left by the last.<br>'
     +'<b>Solution — (b).</b> Each of the $9$ links is yes or no, so there are $2^{9}=512$ build plans.<br>'
     +'<b>Solution — (c).</b> At $u$, what enters leaves: $f_{su}=f_{uv}+f_{ut}$. The routes and their costs are'
     +'$$\\begin{aligned}s,u,t&:\\ 2+6=8\\\\s,v,t&:\\ 5+2=7\\\\s,u,v,t&:\\ 2+1+2=5\\end{aligned}$$'
     +'The cheapest route is $s,u,v,t$ with cost $5$.<br>'
     +'<b>Solution — (d).</b> The stages are the $4$ hours. The state is the charge at the start of an hour. Dynamic programming solves hour $4$ first and works back to hour $1$.<br>'
     +'<b>Check.</b> On the route $s,u,v,t$ conservation holds at $u$: $1=1+0$. The cheapest route uses the cheap arc $(u,v)$ that neither two-arc route uses.',
  err:'Calling the hourly battery plan a linear program because each hour looks linear. The link between hours, the charge carried forward, makes it a staged decision.',
  figSol:()=>drGraph({nodes:{s:[70,190], u:[330,70], v:[330,310], t:[590,190]}, arcs:[
    {u:'s', v:'u', label:'2', at:[-16,-10], on:true}, {u:'s', v:'v', label:'5', at:[-16,26]},
    {u:'u', v:'v', label:'1', at:[-18,8], on:true}, {u:'u', v:'t', label:'6', at:[16,-10]}, {u:'v', v:'t', label:'2', at:[16,26], on:true}],
    tags:[[330,368,'\\text{cost } 5']], h:390}) },

{ id:'D1-05', module:'M1', type:'family',
  stem:'A packet crosses a network in three hops, from $S$ through one node of stage $A$ and one node of stage $B$ to $T$. The arc costs are $S\\to A_1$: $2$, $S\\to A_2$: $1$, $A_1\\to B_1$: $4$, $A_1\\to B_2$: $6$, $A_2\\to B_1$: $7$, $A_2\\to B_2$: $8$, $B_1\\to T$: $5$, $B_2\\to T$: $2$.',
  parts:['(8 points) Compute the cheapest cost $f$ from every node to $T$ by backward recursion.',
         '(6 points) Give the cheapest route and check it against all four routes.',
         '(5 points) A rule always takes the cheapest next arc. Which route does it take, and what does it cost?',
         '(6 points) The cost of $S\\to A_1$ rises to $4$. Which values of $f$ change, and what is the new best route?'],
  checks:[{label:'cheapest route', model:{sense:'min', c:[2,1,4,6,7,8,5,2], cons:[{a:[1,1,0,0,0,0,0,0], rel:'=', b:1}, {a:[-1,0,1,1,0,0,0,0], rel:'=', b:0}, {a:[0,-1,0,0,1,1,0,0], rel:'=', b:0}, {a:[0,0,-1,0,-1,0,1,0], rel:'=', b:0}, {a:[0,0,0,-1,0,-1,0,1], rel:'=', b:0}]}, ans:{x:[1,0,0,1,0,0,0,1], z:10}, text:{model:false, x:false}},
          {label:'after the change', model:{sense:'min', c:[4,1,4,6,7,8,5,2], cons:[{a:[1,1,0,0,0,0,0,0], rel:'=', b:1}, {a:[-1,0,1,1,0,0,0,0], rel:'=', b:0}, {a:[0,-1,0,0,1,1,0,0], rel:'=', b:0}, {a:[0,0,-1,0,-1,0,1,0], rel:'=', b:0}, {a:[0,0,0,-1,0,-1,0,1], rel:'=', b:0}]}, ans:{x:[0,1,0,0,0,1,0,1], z:11}, text:{model:false, x:false}}],
  sol:'<b>Given.</b> The stage graph $S\\to\\{A_1,A_2\\}\\to\\{B_1,B_2\\}\\to T$ with the eight arc costs.<br>'
     +'<b>Find.</b> $f$ at every node, the best route, the route of the cheapest-next-arc rule, and the effect of a cost change.<br>'
     +'<b>Method.</b> Dynamic programming: $f(T)=0$ and $f(i)=\\min_j\\{c_{ij}+f(j)\\}$, from stage $B$ back to $S$.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}f(B_1)&=5,\\quad f(B_2)=2\\\\f(A_1)&=\\min\\{4+5,\\,6+2\\}=8\\\\f(A_2)&=\\min\\{7+5,\\,8+2\\}=10\\\\f(S)&=\\min\\{2+8,\\,1+10\\}=10\\end{aligned}$$'
     +'<b>Solution — (b).</b> Follow the minimizing arcs from $S$: $S\\to A_1$, $A_1\\to B_2$, $B_2\\to T$, cost $2+6+2=10$. The four routes cost'
     +'$$\\begin{array}{c|cccc}\\text{route}&SA_1B_1T&SA_1B_2T&SA_2B_1T&SA_2B_2T\\\\\\hline\\text{cost}&{11}&{10}&{13}&{11}\\end{array}$$'
     +'<b>Solution — (c).</b> From $S$ the cheaper arc is $S\\to A_2$ ($1$). From $A_2$ it is $A_2\\to B_1$ ($7$). Then $B_1\\to T$ ($5$). The cost is $1+7+5=13$, the worst of the four routes.<br>'
     +'<b>Solution — (d).</b> Only $f(S)$ changes, because the values of stages $A$ and $B$ do not use arc $S\\to A_1$. Now $f(S)=\\min\\{4+8,\\,1+10\\}=11$. The best route is $S,A_2,B_2,T$ with cost $1+8+2=11$.<br>'
     +'<b>Check.</b> The table in (b) lists every route, and its smallest cost is $10$, equal to $f(S)$. After the change $SA_1B_2T$ costs $4+6+2=12$ and $SA_2B_2T$ costs $11$.',
  err:'Taking the cheapest arc out of each node. A cheap first hop can lead to expensive later hops, as the rule’s cost of $13$ shows.',
  figSol:()=>drGraph({nodes:{S:[60,190], A1:[230,70], A2:[230,310], B1:[420,70], B2:[420,310], T:[600,190]},
    names:{S:'S', A1:'A_1', A2:'A_2', B1:'B_1', B2:'B_2', T:'T'}, arcs:[
    {u:'S', v:'A1', label:'2', at:[-14,-10], on:true}, {u:'S', v:'A2', label:'1', at:[-14,24]},
    {u:'A1', v:'B1', label:'4', at:[0,-12]}, {u:'A2', v:'B2', label:'8', at:[0,30]},
    {u:'A1', v:'B2', label:'6', at:[18,4], k:0.22, on:true}, {u:'A2', v:'B1', label:'7', at:[18,12], k:0.22},
    {u:'B1', v:'T', label:'5', at:[16,-10]}, {u:'B2', v:'T', label:'2', at:[16,24], on:true}],
    tags:[[230,32,'f=8'], [230,362,'f=10'], [420,32,'f=5'], [420,362,'f=2'], [60,146,'f=10']], h:390}) },

{ id:'D1-06', module:'M1', type:'family',
  stem:'Traffic flows from a source $s$ to a sink $t$ over five links with capacities $(s,u)$: $5$, $(s,v)$: $4$, $(u,v)$: $3$, $(u,t)$: $4$, $(v,t)$: $6$, in Gb/s. The operator wants the largest flow from $s$ to $t$.',
  parts:['(6 points) Write the model: variables, objective, capacity limits and conservation.',
         '(6 points) Give a flow of value $9$ and check conservation at $u$ and at $v$.',
         '(7 points) Show that no flow can exceed $9$.',
         '(6 points) The capacity of $(s,v)$ rises to $6$. Find the new largest flow.'],
  checks:[{label:'maximum flow', model:{sense:'max', c:[1,1,0,0,0], cons:[{a:[1,0,0,0,0], rel:'<=', b:5}, {a:[0,1,0,0,0], rel:'<=', b:4}, {a:[0,0,1,0,0], rel:'<=', b:3}, {a:[0,0,0,1,0], rel:'<=', b:4}, {a:[0,0,0,0,1], rel:'<=', b:6}, {a:[1,0,-1,-1,0], rel:'=', b:0}, {a:[0,1,1,0,-1], rel:'=', b:0}]}, ans:{z:9}, text:{model:false}},
          {label:'after the change', model:{sense:'max', c:[1,1,0,0,0], cons:[{a:[1,0,0,0,0], rel:'<=', b:5}, {a:[0,1,0,0,0], rel:'<=', b:6}, {a:[0,0,1,0,0], rel:'<=', b:3}, {a:[0,0,0,1,0], rel:'<=', b:4}, {a:[0,0,0,0,1], rel:'<=', b:6}, {a:[1,0,-1,-1,0], rel:'=', b:0}, {a:[0,1,1,0,-1], rel:'=', b:0}]}, ans:{z:10}, text:{model:false}}],
  sol:'<b>Given.</b> Arcs $(s,u)$, $(s,v)$, $(u,v)$, $(u,t)$, $(v,t)$ with capacities $5,4,3,4,6$.<br>'
     +'<b>Find.</b> The model, a flow of value $9$, a proof that $9$ is the largest, and the largest flow after a change.<br>'
     +'<b>Method.</b> A network model: one flow variable per arc, a capacity limit per arc, and conservation at the inner nodes $u$ and $v$. A set of arcs that every route must cross bounds the flow.<br>'
     +'<b>Solution — (a).</b> $f_{ij}$ is the flow on arc $(i,j)$.'
     +'$$\\begin{aligned}\\max\\ z&=f_{su}+f_{sv}\\\\0\\le f_{su}\\le5,&\\quad 0\\le f_{sv}\\le4\\\\0\\le f_{uv}\\le3,\\ \\ 0\\le f_{ut}&\\le4,\\ \\ 0\\le f_{vt}\\le6\\\\f_{su}&=f_{uv}+f_{ut}\\\\f_{sv}+f_{uv}&=f_{vt}\\end{aligned}$$'
     +'<b>Solution — (b).</b> Take $f_{su}=5$, $f_{sv}=4$, $f_{ut}=4$, $f_{uv}=1$, $f_{vt}=5$. Every flow is within its capacity. At $u$: $5=1+4$. At $v$: $4+1=5$. The value is $5+4=9$.<br>'
     +'<b>Solution — (c).</b> Every unit leaves $s$ on $(s,u)$ or $(s,v)$, whose capacities sum to $5+4=9$. So no flow exceeds $9$, and the flow of (b) is the largest.<br>'
     +'<b>Solution — (d).</b> Now the arcs out of $s$ carry up to $5+6=11$. The arcs into $t$ carry up to $4+6=10$, so the flow is at most $10$. The flow $f_{su}=5$, $f_{ut}=4$, $f_{uv}=1$, $f_{sv}=5$, $f_{vt}=6$ reaches it: at $u$, $5=1+4$, and at $v$, $5+1=6$. The largest flow is $10$.<br>'
     +'<b>Check.</b> The other two ways to cut the network give $5+6=11$ (arcs $(s,u)$ and $(v,t)$) and $4+3+4=11$ (arcs $(s,v)$, $(u,v)$, $(u,t)$), both above $9$.',
  err:'Adding all the capacities, $5+4+3+4+6=22$. A unit that crosses two arcs uses both, so the bound comes from one set of arcs that every route crosses.',
  figSol:()=>drGraph({nodes:{s:[70,190], u:[330,70], v:[330,310], t:[590,190]}, arcs:[
    {u:'s', v:'u', label:'5/5', at:[-26,-8], on:true}, {u:'s', v:'v', label:'4/4', at:[-26,26], on:true},
    {u:'u', v:'v', label:'1/3', at:[-30,8]}, {u:'u', v:'t', label:'4/4', at:[26,-8], on:true}, {u:'v', v:'t', label:'5/6', at:[26,26]}],
    tags:[[330,368,'\\text{flow } 9']], h:390}) },

/* ---- C. Verification and validation ------------------------------------ */

{ id:'D1-07', module:'M1', type:'check',
  stem:'A ground station downloads images $x_1$ and telemetry $x_2$, in GB, in one pass. The written model is $\\max z=3x_1+2x_2$ subject to $x_1+x_2\\le7$ (disk) and $2x_1+x_2\\le10$ (time), $x_1,x_2\\ge0$. The code returns $x_1=0$, $x_2=10$ with $z=20$.',
  parts:['(6 points) Substitute the returned plan into the written model. Which row breaks?',
         '(6 points) Name one coding error that gives exactly this output.',
         '(8 points) The corrected code returns $(3,4)$. Verify it row by row and give its value.',
         '(5 points) Compare $(3,4)$ with the plans $(5,0)$ and $(0,7)$, and say what this comparison does and does not show.'],
  checks:[{label:'coded model', model:{sense:'max', c:[3,2], cons:[{a:[1,1], rel:'<=', b:17}, {a:[2,1], rel:'<=', b:10}]}, ans:{x:[0,10], z:20}, text:{model:false}},
          {label:'written model', model:{sense:'max', c:[3,2], cons:[{a:[1,1], rel:'<=', b:7}, {a:[2,1], rel:'<=', b:10}]}, ans:{x:[3,4], z:17}}],
  sol:'<b>Given.</b> $\\max z=3x_1+2x_2$, $x_1+x_2\\le7$, $2x_1+x_2\\le10$, $x\\ge0$. The code returns $(0,10)$ with $z=20$.<br>'
     +'<b>Find.</b> The broken row, a coding error that explains it, a check of the corrected plan, and what a comparison of plans shows.<br>'
     +'<b>Method.</b> Verification: substitute the returned plan into every row of the written model.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}\\text{disk: } 0+10&=10>7\\\\\\text{time: } 2(0)+10&=10\\le10\\end{aligned}$$'
     +'The disk row breaks, so the code does not solve the written model.<br>'
     +'<b>Solution — (b).</b> The disk limit typed as $17$ instead of $7$. The coded model is then $x_1+x_2\\le17$, $2x_1+x_2\\le10$. Along the full time row, $x_2=10-2x_1$, so $z=3x_1+2(10-2x_1)=20-x_1$. It is largest at $x_1=0$, where $x_2=10\\le17$ holds. So the code returns $(0,10)$.<br>'
     +'<b>Solution — (c).</b> $$\\begin{aligned}\\text{disk: } 3+4&=7\\le7\\\\\\text{time: } 2(3)+4&=10\\le10\\end{aligned}$$'
     +'Both rows hold and both are fully used. The value is $z=3(3)+2(4)=9+8=17$.<br>'
     +'<b>Solution — (d).</b> $z(5,0)=15$ and $z(0,7)=14$, both below $17$. Both plans are feasible: $(5,0)$ gives $5\\le7$ and $10\\le10$, and $(0,7)$ gives $7\\le7$ and $7\\le10$. The comparison shows the code’s plan beats two feasible plans. It does not prove optimality, and it says nothing about whether the model fits the station.<br>'
     +'<b>Check.</b> The coded model at $(0,10)$: $10\\le17$ and $10\\le10$, so the code solved the model it was given. The error is in the data typed, not in the solver.',
  err:'Accepting a plan because its value is high. A plan that breaks a row of the written model is worth nothing, however large $z$ is.',
  figSol:()=>drFig({xr:[0,8.4], yr:[0,11], xs:1, ys:2,
    cons:[{a:[1,1], rel:'<=', b:7, label:'x_1+x_2\\le 7', at:[6.2,0.8], dx:10},
          {a:[2,1], rel:'<=', b:10, label:'2x_1+x_2\\le 10', at:[1.0,8.0], dx:12}],
    pts:[[5,0,'(5,0)',{anchor:'end', dx:-12, dy:-10}],[0,7,'(0,7)',{dx:12, dy:20}]], hollow:[[0,10,'(0,10)']], opt:[3,4,'(3,4)']}) },

{ id:'D1-08', module:'M1', type:'check',
  stem:'An access point admits video users $x_1$ and web users $x_2$, counted as averages over a day. Each video user needs $3$ units of airtime and each web user $1$, from $30$ units. Each user needs $2$ units of backhaul, from $28$ units. A video user earns $6$ and a web user $4$. The solver returns $(8,6)$. The operator then reports that a licence allows at most $5$ video users.',
  parts:['(6 points) Write the model and verify the plan $(8,6)$ against it. Give its value.',
         '(5 points) Explain whether the operator’s report is a verification or a validation failure.',
         '(8 points) Add the licence rule. The new solver plan is $(5,9)$. Check it against every row and give its value.',
         '(6 points) What does the licence cost? Is the divisibility of $x_1$ and $x_2$ a concern for these plans?'],
  checks:[{label:'model', model:{sense:'max', c:[6,4], cons:[{a:[3,1], rel:'<=', b:30}, {a:[2,2], rel:'<=', b:28}]}, ans:{x:[8,6], z:72}},
          {label:'refined model', model:{sense:'max', c:[6,4], cons:[{a:[3,1], rel:'<=', b:30}, {a:[2,2], rel:'<=', b:28}, {a:[1,0], rel:'<=', b:5}]}, ans:{x:[5,9], z:66}}],
  sol:'<b>Given.</b> Airtime $3$ and $1$ per user, $30$ units. Backhaul $2$ per user, $28$ units. Earnings $6$ and $4$. Solver plan $(8,6)$. A licence limit of $5$ video users.<br>'
     +'<b>Find.</b> The model and a check of $(8,6)$, the kind of failure, a check of the refined plan, and the cost of the licence.<br>'
     +'<b>Method.</b> Verification substitutes a plan into the written model. Validation compares the model with the real system and adds what it lacks.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}\\max\\ z&=6x_1+4x_2\\\\3x_1+x_2&\\le30\\quad\\text{(airtime)}\\\\2x_1+2x_2&\\le28\\quad\\text{(backhaul)}\\\\x_1,\\,x_2&\\ge0\\end{aligned}$$'
     +'At $(8,6)$: $24+6=30\\le30$ and $16+12=28\\le28$. The plan is verified. Its value is $z=6(8)+4(6)=48+24=72$.<br>'
     +'<b>Solution — (b).</b> A validation failure. The code solves the model correctly, but the model lacks a real rule: $8$ video users break the licence.<br>'
     +'<b>Solution — (c).</b> Add $x_1\\le5$. At $(5,9)$:'
     +'$$\\begin{aligned}3(5)+9&=24\\le30\\\\2(5)+2(9)&=28\\le28\\\\5&\\le5\\end{aligned}$$'
     +'All rows hold. The value is $z=6(5)+4(9)=30+36=66$.<br>'
     +'<b>Solution — (d).</b> The licence costs $72-66=6$. Both plans are whole numbers, and the variables are daily averages anyway, so divisibility is no concern here.<br>'
     +'<b>Check.</b> In the refined plan the backhaul and the licence are fully used, and airtime has $30-24=6$ units to spare. The old plan $(8,6)$ breaks the new row: $8>5$.',
  err:'Calling the licence problem a coding error. The code did what the model said. The model was wrong.',
  figSol:()=>drFig({xr:[0,15], yr:[0,16], xs:2, ys:2, c:[6,4], z:66, zat:[1.2,14.7], zdx:10, zdy:-6,
    cons:[{a:[3,1], rel:'<=', b:30, label:'3x_1+x_2\\le 30', at:[9.4,1.8], dx:12},
          {a:[2,2], rel:'<=', b:28, label:'2x_1+2x_2\\le 28', at:[11.5,2.5], dx:12, dy:-12},
          {a:[1,0], rel:'<=', b:5, label:'x_1\\le 5', at:[5,15], dx:10}],
    hollow:[[8,6,'(8,6)']], opt:[5,9,'(5,9)']}) },

/* ---- D. Sensitivity ---------------------------------------------------- */

{ id:'D1-09', module:'M1', type:'sens',
  stem:'A model is $\\max z=c_1x_1+4x_2$ subject to $x_1+x_2\\le5$, $x_1+2x_2\\le8$, $x_1,x_2\\ge0$. The estimate of $c_1$ is $3$. A solver shows that, for every $c_1\\ge0$, a best plan is one of $(0,0)$, $(5,0)$, $(2,3)$ and $(0,4)$.',
  parts:['(6 points) For $c_1=3$, give the value of each of the four plans and the best plan.',
         '(8 points) For which $c_1$ does $(2,3)$ stay a best plan?',
         '(5 points) Give the best plan for $c_1=1$ and for $c_1=5$.',
         '(6 points) The true $c_1$ lies within $0.5$ of the estimate. Is the plan safe? Is it safe if the estimate is $3.8$ instead?'],
  checks:[{label:'c1=3', model:{sense:'max', c:[3,4], cons:[{a:[1,1], rel:'<=', b:5}, {a:[1,2], rel:'<=', b:8}]}, ans:{x:[2,3], z:18, range:{j:0, lo:2, hi:4}}, text:{obj:false}},
          {label:'c1=1', model:{sense:'max', c:[1,4], cons:[{a:[1,1], rel:'<=', b:5}, {a:[1,2], rel:'<=', b:8}]}, ans:{x:[0,4], z:16}, text:{obj:false}},
          {label:'c1=5', model:{sense:'max', c:[5,4], cons:[{a:[1,1], rel:'<=', b:5}, {a:[1,2], rel:'<=', b:8}]}, ans:{x:[5,0], z:25}, text:{obj:false}}],
  sol:'<b>Given.</b> $\\max z=c_1x_1+4x_2$, $x_1+x_2\\le5$, $x_1+2x_2\\le8$, $x\\ge0$. Candidate plans $(0,0)$, $(5,0)$, $(2,3)$, $(0,4)$. Estimate $c_1=3$.<br>'
     +'<b>Find.</b> The best plan at $c_1=3$, its range of $c_1$, the plans at $c_1=1$ and $5$, and a verdict on two estimates.<br>'
     +'<b>Method.</b> Write the value of each candidate as a line in $c_1$. A plan is best while its line is at least as high as every other.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}z(0,0)&=0,\\quad z(5,0)=5c_1=15\\\\z(2,3)&=2c_1+12=18,\\quad z(0,4)=16\\end{aligned}$$'
     +'The best plan is $(2,3)$ with $z^{*}=18$.<br>'
     +'<b>Solution — (b).</b> $(2,3)$ must beat both neighbours:'
     +'$$\\begin{aligned}2c_1+12\\ge16&\\iff c_1\\ge2\\\\2c_1+12\\ge5c_1&\\iff 12\\ge3c_1\\iff c_1\\le4\\end{aligned}$$'
     +'It also beats $(0,0)$ for every $c_1\\ge0$. So $(2,3)$ stays best for $2\\le c_1\\le4$.<br>'
     +'<b>Solution — (c).</b> At $c_1=1$: $z(5,0)=5$, $z(2,3)=14$, $z(0,4)=16$, so the best plan is $(0,4)$ with $z^{*}=16$. At $c_1=5$: $z(5,0)=25$, $z(2,3)=22$, $z(0,4)=16$, so it is $(5,0)$ with $z^{*}=25$.<br>'
     +'<b>Solution — (d).</b> With estimate $3$, the true value lies in $[2.5,3.5]$, inside $[2,4]$. The plan is safe. With estimate $3.8$ it lies in $[3.3,4.3]$, which passes $4$. Above $4$ the plan $(5,0)$ is better, so the estimate needs more care.<br>'
     +'<b>Check.</b> At the ends of the range the plans tie: at $c_1=2$, $z(2,3)=z(0,4)=16$, and at $c_1=4$, $z(2,3)=z(5,0)=20$.',
  err:'Reporting the plan for the estimate alone. The decision needs the range of $c_1$ over which the plan holds.',
  figSol:()=>{
    const a = P.Axes({w:660, h:400, xr:[0,6], yr:[0,32], xstep:1, ystep:5, xlabel:'c_1', ylabel:'z^{*}', pad:{l:58, r:28, t:24, b:44}});
    a.curve(() => 16, {color:P.COL.muted, dash:'5 5', width:1.6});
    a.curve(c => 2*c + 12, {color:P.COL.muted, dash:'5 5', width:1.6});
    a.curve(c => 5*c, {color:P.COL.muted, dash:'5 5', width:1.6});
    a.curve(c => Math.max(16, 2*c + 12, 5*c), {color:P.COL.objective, width:3});
    a.note(0.3, 16, '(0,4)', {tex:true, color:P.COL.ink, dy:-12, fs:15});
    a.note(3, 18, '(2,3)', {tex:true, color:P.COL.ink, dx:-8, dy:-14, anchor:'end', fs:15});
    a.note(5.2, 26, '(5,0)', {tex:true, color:P.COL.ink, dx:-14, dy:-4, anchor:'end', fs:15});
    a.vertex(2, 16, {label:'c_1=2', dx:10, dy:22});
    a.vertex(4, 20, {label:'c_1=4', dx:12, dy:20});
    return a.svg(); } },

{ id:'D1-10', module:'M1', type:'sens',
  stem:'A model is $\\max z=4x_1+3x_2$ subject to $x_1+x_2\\le8$ (disk) and $3x_1+x_2\\le b$ (time), $x_1,x_2\\ge0$. The time $b$ is estimated as $14$ minutes. The solver returns $(3,5)$.',
  parts:['(6 points) Verify $(3,5)$ for $b=14$, say which rows are fully used, and give its value.',
         '(7 points) Assume both rows stay fully used. Write the plan and its value as functions of $b$.',
         '(6 points) For which $b$ is the formula of (b) a valid plan? What is one extra minute worth there?',
         '(6 points) The pass is $26$ minutes. Explain why the formula fails, and give the plan and its value.'],
  checks:[{label:'b=14', model:{sense:'max', c:[4,3], cons:[{a:[1,1], rel:'<=', b:8}, {a:[3,1], rel:'<=', b:14}]}, ans:{x:[3,5], z:27}, text:{cons:false}},
          {label:'b=26', model:{sense:'max', c:[4,3], cons:[{a:[1,1], rel:'<=', b:8}, {a:[3,1], rel:'<=', b:26}]}, ans:{x:[8,0], z:32}, text:{cons:false}}],
  sol:'<b>Given.</b> $\\max z=4x_1+3x_2$, $x_1+x_2\\le8$, $3x_1+x_2\\le b$, $x\\ge0$. For $b=14$ the solver returns $(3,5)$.<br>'
     +'<b>Find.</b> A check of $(3,5)$, the plan as a function of $b$, its valid range, and the plan for $b=26$.<br>'
     +'<b>Method.</b> Solve the two fully used rows as equalities for a general $b$. The result is a plan only while every variable stays non-negative.<br>'
     +'<b>Solution — (a).</b> At $(3,5)$: $3+5=8\\le8$ and $3(3)+5=14\\le14$. Both rows are fully used. The value is $z=4(3)+3(5)=12+15=27$.<br>'
     +'<b>Solution — (b).</b> Subtract the disk row from the time row:'
     +'$$\\begin{aligned}(3x_1+x_2)-(x_1+x_2)&=b-8\\\\x_1=\\frac{b-8}{2},\\quad x_2&=8-x_1=\\frac{24-b}{2}\\\\z&=4\\cdot\\frac{b-8}{2}+3\\cdot\\frac{24-b}{2}=\\frac{b+40}{2}\\end{aligned}$$'
     +'At $b=14$ this gives $(3,5)$ and $z=27$.<br>'
     +'<b>Solution — (c).</b> $x_1\\ge0$ needs $b\\ge8$ and $x_2\\ge0$ needs $b\\le24$. So the formula holds for $8\\le b\\le24$. There $z$ grows by $1/2$ for each extra minute.<br>'
     +'<b>Solution — (d).</b> At $b=26$ the formula gives $x_2=(24-26)/2=-1$, a negative amount, so it is not a plan. The time row is no longer fully used. With the disk full, $x_2=8-x_1$ and $z=4x_1+3(8-x_1)=24+x_1$, largest at $x_1=8$. Time then needs $3(8)=24\\le26$. The plan is $(8,0)$ with $z^{*}=32$.<br>'
     +'<b>Check.</b> $(8,0)$ for $b=26$: $8\\le8$ and $24\\le26$. The formula at $b=24$ gives $(8,0)$ and $z=64/2=32$, so the value joins up at the end of the range.',
  err:'Using the formula outside its range. A negative $x_2$ shows that a row has stopped binding.',
  figSol:()=>{
    const a = P.Axes({w:660, h:400, xr:[0,30], yr:[0,36], xstep:4, ystep:8, xlabel:'b\\ (\\text{min})', ylabel:'z^{*}', pad:{l:58, r:28, t:24, b:44}});
    a.curve(b => b <= 8 ? 3*b : b <= 24 ? (b + 40)/2 : 32, {color:P.COL.objective, width:3});
    a.vertex(14, 27, {kind:'opt', label:'b=14,\\ z^{*}=27', dx:-12, dy:-12, anchor:'end'});
    a.vertex(8, 24, {label:'b=8', dx:12, dy:20});
    a.vertex(24, 32, {label:'b=24', dx:0, dy:22, anchor:'middle'});
    return a.svg(); } }

]);

/* ======================================================================
   The scene that carries them.
   ====================================================================== */
window.DRILL_M1 = [

{ id:'m1-drill', module:'M1', nav:'Module 1 · practice questions',
  title:'Module 1 — practice questions',
  objective:'Ten open-ended questions with worked solutions on modeling, model families, verification, validation and sensitivity.',
  keywords:'practice questions module 1 formulation model families verification validation sensitivity',
  steps:0, blocks:[
  {t:'eyebrow', text:'Module 1 · Practice D1-01 … D1-10'},
  {t:'title', text:'Practice questions'},
  {t:'small', html:'Work each question before opening its solution. Name the variables and their units first. Test every plan against every constraint.'},
  {t:'rule', short:true},
  {t:'drill', module:'M1'}
]}

];
})();
