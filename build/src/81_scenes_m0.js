/* ==========================================================================
   Module 0 — Orientation.

   The course opening: why a network is optimized, what a model is, where the
   models are met, the course map and the controls. It carries no examinable
   method and therefore no question section.
   ========================================================================== */
(function(){

/* A two-variable linear program drawn as a picture: the feasible region of
   max 3x1 + 2x2 s.t. x1 + x2 <= 4, x1 + 3x2 <= 6, x1 <= 3.5, an iso-profit line
   through z = 6, the line through the optimum z = 11.5 and the optimal corner
   (3.5, 0.5) as a star. Built on call with the optimization primitives of
   60_plot.js, so it takes the palette of the current theme. */
function figRegion(){
  const P = PLOT;
  const a = P.Axes({w:520, h:380, xr:[0,4.6], yr:[0,3.2], xstep:1, ystep:1,
    xlabel:'x_1', ylabel:'x_2', pad:{l:48, r:26, t:24, b:42}});
  const cons = [{a:[1,1], rel:'<=', b:4}, {a:[1,3], rel:'<=', b:6}, {a:[1,0], rel:'<=', b:3.5}];
  /* the feasible region, with x1, x2 >= 0 */
  a.region(cons.concat([{a:[-1,0], rel:'<=', b:0}, {a:[0,-1], rel:'<=', b:0}]));
  /* an iso-profit line below the optimum, and the one through it */
  a.iso([3,2], 6, {label:'z=6'});
  a.iso([3,2], 11.5, {solid:true, label:'z^{*}=11.5'});
  cons.forEach(c => a.constraint(c, {}));
  /* the optimal corner */
  a.vertex(3.5, 0.5, {kind:'opt', label:'(3.5,\\,0.5)'});
  return a.svg();
}

/* The course path, one node a module. The opening (M0) is the centre. */
const COURSE_PATH = CONTENT.COURSE_PATH = [
  {m:'M1', t:'Introduction to optimization', label:['Modelling','cycle'], s:'model · verify · validate',
   dep:'Start here: a design question with a goal, some choices and some limits.',
   add:'Write it as decision variables, an objective and constraints, and learn the modelling cycle.',
   next:'Module 2 solves the simplest family of such models.'},
  {m:'M2', t:'Linear programming', label:['Linear','programming'], s:'feasible region · corner points',
   dep:'Use the variables, objective and constraints of Module 1.',
   add:'Draw a two-variable linear program and find its optimum at a corner of the feasible region.',
   next:'Module 3 finds that corner without a drawing.'},
  {m:'M3', t:'The simplex method', label:['Simplex','method'], s:'basis · pivot · tableau',
   dep:'Keep the corner-point principle of Module 2.',
   add:'Walk from corner to corner with a tableau until no move improves the objective.',
   next:'Module 4 handles every kind of constraint.'},
  {m:'M4', t:'General linear programs', label:['General','LPs'], s:'Phase I · Big-M · sensitivity',
   dep:'Use the tableau and the pivot of Module 3.',
   add:'Start the simplex method when the origin is not feasible, and detect infeasible problems.',
   next:'Module 5 asks for whole-number answers.'},
  {m:'M5', t:'Integer programming', label:['Integer','programming'], s:'branch and bound · MIP models',
   dep:'Solve each linear relaxation with the methods of Modules 3 and 4.',
   add:'Search a tree of relaxations, and model yes-or-no decisions with binary variables.',
   next:'Module 6 turns to networks.'},
  {m:'M6', t:'Network algorithms', label:['Network','algorithms'], s:'shortest path · MST · max flow',
   dep:'Bring the idea of a step-by-step algorithm from Module 3.',
   add:'Solve shortest-path, spanning-tree and maximum-flow problems directly on a graph.',
   next:'Module 7 writes the same problems as linear programs.'},
  {m:'M7', t:'Network flow programming', label:['Network','flows'], s:'conservation · unimodularity',
   dep:'Use the graphs of Module 6 and the linear programs of Module 2.',
   add:'Model flows with conservation constraints, and see when the LP optimum is integral.',
   next:'Module 8 applies flow models to wireless networks.'},
  {m:'M8', t:'Wireless networks', label:['Wireless','networks'], s:'energy · lifetime · throughput',
   dep:'Take the flow models of Module 7 and add the energy of each radio.',
   add:'Route data to minimize energy, extend lifetime or raise throughput, and read a model from a paper.',
   next:'The path closes in the term project: a published model, built and solved again.'}
];

/* Node labels carry a halo, as every figure label does. */
const MAPHALO = 'paint-order="stroke" stroke="var(--fig-halo,#FFFFFF)"'
  + ' stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"';

/* The concept map: the modules on an orbit around the opening. */
function conceptMap(){
  const cx=500, cy=300, R=230, nodeR=70;
  const g=[];
  /* the orbit is cut into arcs between neighbours, so nothing crosses a label */
  const N=COURSE_PATH.length, ang=i=>(-90+i*360/N)*Math.PI/180;
  const gap=Math.asin(Math.min(1,(nodeR+6)/R));
  for(let i=0;i<N;i++){
    const a0=ang(i)+gap, a1=ang(i+1)-gap;
    if(a1<=a0) continue;
    const p0=[cx+R*Math.cos(a0), cy+R*Math.sin(a0)], p1=[cx+R*Math.cos(a1), cy+R*Math.sin(a1)];
    g.push(`<path class="course-orbit" d="M${p0[0].toFixed(1)},${p0[1].toFixed(1)} A${R},${R} 0 0 1 ${p1[0].toFixed(1)},${p1[1].toFixed(1)}"/>`);
  }
  g.push(`<circle class="course-core" cx="${cx}" cy="${cy}" r="88"/>`);
  g.push(`<text class="course-core-k" x="${cx}" y="${cy-12}" text-anchor="middle">M0</text>`);
  g.push(`<text class="course-core-t" x="${cx}" y="${cy+20}" text-anchor="middle">orientation</text>`);
  COURSE_PATH.forEach((n,i)=>{
    const a=ang(i);
    const x=cx+R*Math.cos(a), y=cy+R*Math.sin(a);
    const x0=cx+90*Math.cos(a), y0=cy+90*Math.sin(a);
    const x1=cx+(R-nodeR-4)*Math.cos(a), y1=cy+(R-nodeR-4)*Math.sin(a);
    g.push(`<line class="course-spoke" style="--i:${i}" x1="${x0.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}"/>`);
    const lines=n.label||[n.t];
    const title=lines.map((line,j)=>`<text class="course-node-title" ${MAPHALO} x="${x.toFixed(1)}" y="${(y-(lines.length===1?4:18)+j*28).toFixed(1)}" text-anchor="middle">${line}</text>`).join('');
    const idY=y+(lines.length===1?25:40);
    g.push(`<g class="course-node${i===0?' is-active':''}" style="--i:${i}" data-course-node="${n.m}" role="button" tabindex="0" aria-label="${n.m}: ${n.t}" aria-pressed="${i===0?'true':'false'}">
      <circle class="course-node-disc" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${nodeR}"/>
      ${title}
      <text class="course-node-id" ${MAPHALO} x="${x.toFixed(1)}" y="${idY.toFixed(1)}" text-anchor="middle">${n.m}</text>
    </g>`);
  });
  return `<svg class="course-map-svg" viewBox="190 -20 620 640" xmlns="http://www.w3.org/2000/svg" aria-label="Interactive course map. Select a module to read its place in the course." font-family="var(--sans)">${g.join('')}</svg>`;
}

/* The text panel beside the map, filled for the selected module. */
function courseMapPanel(){
  const buttons = COURSE_PATH.map((n,i)=>`<button class="course-path-btn${i===0?' is-active':''}" data-course-node="${n.m}" aria-pressed="${i===0?'true':'false'}">${n.m}</button>`).join('');
  return `<section class="course-map-panel" data-course-map-panel aria-live="polite">
    <p class="course-map-kicker">THE LEARNING PATH <span>01 / ${String(COURSE_PATH.length).padStart(2,'0')}</span></p>
    <h3>${COURSE_PATH[0].t}</h3>
    <p class="course-map-topic">${COURSE_PATH[0].s}</p>
    <div class="course-map-copy"><p><b>Uses.</b> ${COURSE_PATH[0].dep}</p><p><b>Adds.</b> ${COURSE_PATH[0].add}</p><p><b>Leads to.</b> ${COURSE_PATH[0].next}</p></div>
    <div class="course-map-controls" aria-label="Choose a module">${buttons}</div>
    <p class="course-map-hint">Select a node or module label to follow the dependency chain.</p>
  </section>`;
}

const SC = [

/* The cover takes no address: it is not declared in `CONTENT.SECTIONS`. */
{ id:'title', module:'M0', nav:'Title', title:'Optimization for Communication Networks',
  keywords:'title cover version', steps:0, blocks:[
  {t:'cols', ratio:'c-7-5', vcenter:true, left:[
    {t:'stack', style:'justify-content:center;flex:1;align-items:flex-start', items:[
      {t:'eyebrow', text:'Interactive learning artifact · Modules 0–8'},
      {t:'title', level:1, text:'Optimization for Communication Networks'},
      {t:'lede', text:'A network has limited links, energy and capacity. Optimization chooses how to use them as well as the rules allow. The course writes such choices as mathematical models and solves them.'}
    ]}
  ], right:[ {t:'fig', svg:figRegion} ]}
]},

{ id:'m0-why', module:'M0', nav:'Network optimization', title:'Network optimization',
  objective:'Say what an optimization problem asks, in one network example.',
  keywords:'optimization network decision objective constraint motivation',
  slide:true, steps:0, budget:'an orientation slide of three cards. There is nothing to draw', blocks:[
  {t:'eyebrow', text:'Module 0 · Orientation'},
  {t:'title', text:'Network Optimization'},
  {t:'lede', text:'Every network decision has a goal and some limits. Optimization finds the best decision that respects every limit.'},
  {t:'grid', cols:3, gap:'30px 28px', items:[
    [{t:'note', kind:'def', head:'A goal', html:'Use as little energy as possible, carry as much data as possible, or keep the network alive as long as possible.'}],
    [{t:'note', kind:'warn', head:'Some limits', html:'A link carries a limited rate. A battery holds a limited charge. Every packet must reach its destination.'}],
    [{t:'note', kind:'ok', head:'A choice', html:'How much data each link carries, which links to build, and which route each flow takes.'}]
  ]}
]},

{ id:'m0-model', module:'M0', nav:'A model in three parts', title:'A model in three parts',
  objective:'Name the three parts of an optimization model.',
  keywords:'decision variables objective function constraints model linear program',
  slide:true, steps:0, budget:'an orientation slide: the model form and its three parts. There is nothing to draw', blocks:[
  {t:'eyebrow', text:'Module 0 · Orientation'},
  {t:'title', text:'A Model in Three Parts'},
  {t:'lede', text:'An optimization model writes the choice, the goal and the limits as mathematics. The course uses the same three parts in every module.'},
  {t:'eq', label:'Linear program', tex:'\\begin{aligned}\\max_{\\mathbf{x}}\\;& \\mathbf{c}^{\\mathsf T}\\mathbf{x}\\\\ \\text{subject to}\\;& A\\mathbf{x}\\le\\mathbf{b}\\\\ & \\mathbf{x}\\ge\\mathbf{0}\\end{aligned}'},
  {t:'grid', cols:3, gap:'30px 28px', items:[
    [{t:'note', kind:'def', head:'Decision variables', html:'The vector $\\mathbf{x}$ holds the quantities the model is free to choose.'}],
    [{t:'note', kind:'ok', head:'Objective', html:'The function $\\mathbf{c}^{\\mathsf T}\\mathbf{x}$ scores each choice. The model makes it as large or as small as possible.'}],
    [{t:'note', kind:'warn', head:'Constraints', html:'Each row of $A\\mathbf{x}\\le\\mathbf{b}$ is one limit. A choice that meets every limit is feasible.'}]
  ]}
]},

{ id:'m0-examples', module:'M0', nav:'Model families in networks', title:'Model families in networks',
  objective:'Connect the model families of the course to network problems.',
  keywords:'applications wireless sensor routing energy lifetime throughput shortest path',
  slide:true, steps:0, budget:'an orientation slide that lists the model families. There is nothing to draw', blocks:[
  {t:'eyebrow', text:'Module 0 · Orientation'},
  {t:'title', text:'Model Families in Networks'},
  {t:'grid', cols:2, gap:'30px 28px', style:'flex:1;min-height:0;grid-auto-rows:1fr;', items:[
    [{t:'note', kind:'def', head:'Linear programs', html:'Share a fixed capacity among flows, or plan production under resource limits.'}],
    [{t:'note', kind:'ok', head:'Integer programs', html:'Decide which base stations to switch on, or which links to build, where each decision is yes or no.'}],
    [{t:'note', kind:'warn', head:'Network algorithms', html:'Find the shortest route, the cheapest tree that connects every node, or the largest flow a network can carry.'}],
    [{t:'note', kind:'def', head:'Wireless networks', html:'Route sensor data to a sink with the least energy, or so that the first battery runs out as late as possible.'}]
  ]}
]},

{ id:'m0-map', module:'M0', nav:'Course concept map', title:'Course concept map',
  objective:'Show how the modules depend on one another.',
  keywords:'course map modules dependencies learning path',
  slide:true, steps:0, budget:'An interactive map and its panel; no teaching cards.', blocks:[
  {t:'eyebrow', text:'Module 0 · Orientation'},
  {t:'title', text:'Course Structure'},
  {t:'cols', ratio:'c-7-5', vcenter:true, left:[
    {t:'fig', svg:conceptMap}
  ], right:[
    {t:'raw', html:courseMapPanel}
  ]}
]},

{ id:'m0-howto', module:'M0', nav:'Using the course artifact', title:'Using the course artifact',
  objective:'Explain the controls, the book anchors and the fixed conventions.',
  keywords:'help navigation laser board privacy conventions anchors book',
  slide:true, steps:0, budget:'a reference slide of the controls and conventions. There is nothing to draw', blocks:[
  {t:'eyebrow', text:'Module 0 · Orientation'},
  {t:'title', text:'Using the Course Artifact'},
  {t:'grid', cols:3, gap:'30px 28px', style:'flex:1;min-height:0;grid-auto-rows:1fr;', items:[
    [{t:'note', kind:'def', head:'Navigation', html:'<kbd>→</kbd> or <kbd>space</kbd> gives the next state, and <kbd>←</kbd> goes back one. <kbd>↑</kbd> and <kbd>↓</kbd> move a whole scene, and <kbd>Home</kbd> returns to the title.'}],
    [{t:'note', kind:'def', head:'Keys', html:'<kbd>M</kbd> map, <kbd>/</kbd> search, <kbd>G</kbd> glossary, <kbd>?</kbd> help. <kbd>P</kbd> laser, <kbd>A</kbd> pen on the slide, <kbd>W</kbd> board, <kbd>D</kbd> light or dark.'}],
    [{t:'note', kind:'def', head:'Laboratories', html:'Each laboratory solves its problem live, in the page. Every control has a keyboard alternative.'}],
    [{t:'note', kind:'def', head:'Solutions', html:'Every solution stays hidden until you ask for it.'}],
    [{t:'note', kind:'warn', head:'Book anchors', html:'An open book and a chapter number give the matching chapter in Chinneck, <em>Practical Optimization: A Gentle Introduction</em>, free at <a href="https://www.optimization101.org/">optimization101.org</a>.'}],
    [{t:'note', kind:'warn', head:'Conventions', html:'Decision variables are non-negative unless a bound says otherwise. A maximization tableau is optimal when no reduced cost is negative.'}]
  ]},
  {t:'note', kind:'ok', head:'Privacy and offline use', html:'The artifact is one file. It keeps your progress only on this device. <button class="btn" data-act="reset" style="margin-left:14px">Reset all local progress</button>'}
]}

];

window.SCENES_M0 = SC;
})();
