/* ==========================================================================
   NUMBERING — the contents address of every scene, and its book anchor.

   The address (`sec`) says where a scene sits in this course: chapter,
   section, scene. The anchor (`book`) says where the same material is
   developed at length in the reference book. It is a reference and nothing
   more: no title, sentence or figure is taken from there.

   Both are declared once, here, and derived onto the scene objects at load
   time by `applyNumbering`. No scene file carries either field.
   ========================================================================== */
(function(){

/* ---- chapters ----------------------------------------------------------
   `flat:true` marks a chapter with no section level. Chapter 0 is the course
   opening. A module still being written holds only its opening scene. */
CONTENT.CHAPTERS = [
  { n:'0', module:'M0', title:'Why optimize a network?', flat:true },
  { n:'1', module:'M1', title:'Introduction to optimization' },
  { n:'2', module:'M2', title:'Linear programming and the graphical method' },
  { n:'3', module:'M3', title:'The simplex method' },
  { n:'4', module:'M4', title:'Solving general linear programs' },
  { n:'5', module:'M5', title:'Integer, binary and mixed-integer programming' },
  { n:'6', module:'M6', title:'Graphs and network algorithms' },
  { n:'7', module:'M7', title:'Network flow programming' },
  { n:'8', module:'M8', title:'Optimization in wireless networks' }
];

/* ---- sections ----------------------------------------------------------
   Per module, in scene order: the section number, its title, and the scene
   ids it holds. The artifact cover is absent: it takes no address. */
CONTENT.SECTIONS = {
  M0: [ { n:'0', ids:['m0-why','m0-model','m0-examples','m0-map','m0-howto'] } ],
  M1: [
    { n:'1.0', title:'Opening', ids:['m1-open'] },
    { n:'1.1', title:'Optimization and its models', ids:['m1-what','m1-history','m1-heuristic','m1-ex-model','m1-ex-model-b','m1-code-model'] },
    { n:'1.2', title:'The optimization cycle', ids:['m1-process','m1-cycle','m1-analysis','m1-data','m1-numerics','m1-code-cycle'] },
    { n:'1.3', title:'Verification, validation and sensitivity', ids:['m1-verify','m1-ex-verify','m1-validate','m1-ex-validate','m1-sens','m1-ex-sens','m1-ex-sens-b','m1-code-check'] },
    { n:'1.4', title:'Model families', ids:['m1-families','m1-lp','m1-network','m1-ip','m1-dp','m1-ex-classify','m1-code-families'] },
    { n:'1.5', title:'Summary', ids:['m1-quick','m1-synth'] }
  ],
  M2: [
    { n:'2.0', title:'Opening', ids:['m2-open'] },
    { n:'2.1', title:'Elements of a linear program', ids:['m2-elements','m2-variables','m2-objective','m2-constraints','m2-linear','m2-ex-mix','m2-ex-mix-b','m2-code-model'] },
    { n:'2.2', title:'Feasible region and iso-profit lines', ids:['m2-halfplane','m2-region','m2-iso','m2-slide','m2-ex-graph','m2-ex-graph-corner','m2-ex-graph-b','m2-code-graph'] },
    { n:'2.3', title:'The corner-point principle', ids:['m2-corner','m2-corner-search','m2-multiple','m2-unbounded','m2-infeasible','m2-ex-diet','m2-ex-diet-rows','m2-ex-diet-b','m2-lab-graph','m2-code-corner'] },
    { n:'2.4', title:'Assumptions of linear programming', ids:['m2-assume','m2-additive','m2-divisible','m2-certainty','m2-code-assume'] },
    { n:'2.5', title:'Standard form', ids:['m2-standard','m2-standard-ex','m2-origin','m2-convert','m2-ex-convert','m2-ex-convert-b','m2-code-standard'] },
    { n:'2.6', title:'Summary', ids:['m2-quick','m2-synth'] }
  ],
  M3: [
    { n:'3.0', title:'Opening', ids:['m3-open'] },
    { n:'3.1', title:'Corners and basic feasible solutions', ids:['m3-corners','m3-properties','m3-search','m3-slack','m3-equations','m3-basic','m3-bfs','m3-ex-bfs','m3-code-bfs'] },
    { n:'3.2', title:'Entering variable and minimum-ratio test', ids:['m3-enter','m3-rate','m3-ratio','m3-mrt','m3-ex-mrt','m3-swap','m3-code-ratio'] },
    { n:'3.3', title:'The simplex tableau', ids:['m3-tableau','m3-proper','m3-iter1','m3-iter1-b','m3-iter2','m3-optimal','m3-reading','m3-ex-path','m3-ex-path-b','m3-ex-path-c','m3-ex-three','m3-ex-three-b','m3-ex-three-c','m3-ex-three-d','m3-ex-three-e','m3-ex-three-f','m3-lab-simplex','m3-code-tableau'] },
    { n:'3.4', title:'Ties, degeneracy and unboundedness', ids:['m3-tie','m3-degenerate','m3-ex-degen','m3-ex-degen-b','m3-cycling','m3-unbounded','m3-multiple','m3-code-special'] },
    { n:'3.5', title:'Summary', ids:['m3-quick','m3-synth'] }
  ],
  M4: [
    { n:'4.0', title:'Opening', ids:['m4-open'] },
    { n:'4.1', title:'Converting a general linear program', ids:['m4-general','m4-min','m4-equality','m4-geq','m4-negrhs','m4-ex-convert','m4-code-convert'] },
    { n:'4.2', title:'Phase I', ids:['m4-artificial','m4-phase1','m4-proper','m4-p1-iter1','m4-p1-iter2','m4-code-phase1'] },
    { n:'4.3', title:'Phase II and infeasibility', ids:['m4-phase2','m4-p2-iter','m4-ex-min','m4-ex-min-p1','m4-ex-min-p1b','m4-ex-min-b','m4-infeasible','m4-ex-infeas','m4-ex-infeas-p1','m4-ex-infeas-b','m4-code-phase2'] },
    { n:'4.4', title:'The Big-M method', ids:['m4-bigm','m4-bigm-row','m4-bigm-run','m4-bigm-run-b','m4-bigm-infeas','m4-lab-phase','m4-code-bigm'] },
    { n:'4.5', title:'Sensitivity and linear programming in practice', ids:['m4-sens','m4-sens-rhs','m4-sens-obj','m4-algos','m4-practice','m4-code-sens'] },
    { n:'4.6', title:'Summary', ids:['m4-quick','m4-synth'] }
  ],
  M5: [
    { n:'5.0', title:'Opening', ids:['m5-open'] },
    { n:'5.1', title:'Integer programs and rounding', ids:['m5-integer','m5-relax','m5-ex-round','m5-ex-round-b','m5-explode','m5-code-round'] },
    { n:'5.2', title:'Branch and bound', ids:['m5-bb','m5-tree','m5-bound','m5-branch','m5-select','m5-prune','m5-fathom','m5-stop','m5-ex-assign','m5-ex-assign-b','m5-ex-assign-c','m5-code-bb'] },
    { n:'5.3', title:'Balas implicit enumeration', ids:['m5-bip','m5-balas-form','m5-balas-bound','m5-balas-test','m5-ex-balas','m5-ex-balas-b','m5-ex-balas-c','m5-ex-balas-d','m5-lab-balas','m5-code-balas'] },
    { n:'5.4', title:'Dakin’s method', ids:['m5-mip','m5-dakin','m5-dakin-rules','m5-ex-dakin','m5-ex-dakin-b','m5-ex-dakin-c','m5-ex-dakin-d','m5-lab-dakin','m5-code-dakin'] },
    { n:'5.5', title:'MIP modeling', ids:['m5-eitheror','m5-kofn','m5-discrete','m5-fixed','m5-and','m5-or','m5-ex-fixed','m5-ex-fixed-b','m5-code-model'] },
    { n:'5.6', title:'Summary', ids:['m5-quick','m5-synth'] }
  ],
  M6: [
    { n:'6.0', title:'Opening', ids:['m6-open'] },
    { n:'6.1', title:'Graph terms', ids:['m6-graph','m6-chain','m6-cycle','m6-tree','m6-capacity','m6-ex-terms','m6-code-terms'] },
    { n:'6.2', title:'Shortest route: Dijkstra’s algorithm', ids:['m6-sp','m6-dijkstra','m6-dijk-run','m6-dijk-route','m6-dijk-neg','m6-dijk-cost','m6-ex-sp','m6-ex-sp-b','m6-lab-sp','m6-code-sp'] },
    { n:'6.3', title:'Minimum spanning tree', ids:['m6-mst','m6-prim','m6-prim-run','m6-kruskal','m6-mst-cut','m6-mst-sp','m6-ex-mst','m6-ex-mst-b','m6-mst-map','m6-mst-road','m6-lab-mst','m6-code-mst'] },
    { n:'6.4', title:'Maximum flow: Ford–Fulkerson', ids:['m6-maxflow','m6-residual','m6-ff','m6-ff-run','m6-ff-back','m6-ff-final','m6-ex-flow','m6-ex-flow-b','m6-lab-flow','m6-code-flow'] },
    { n:'6.5', title:'Minimum cut', ids:['m6-cut','m6-mincut','m6-ex-cut','m6-code-cut'] },
    { n:'6.6', title:'Summary', ids:['m6-quick','m6-synth'] }
  ],
  M7: [
    { n:'7.0', title:'Opening', ids:['m7-open'] },
    { n:'7.1', title:'Network flow linear programs', ids:['m7-mcf','m7-balance','m7-bounds','m7-incidence','m7-ex-lp','m7-ex-lp-b','m7-ex-lp-c','m7-code-flowlp'] },
    { n:'7.2', title:'Total unimodularity', ids:['m7-tu','m7-tu-net','m7-integral','m7-side','m7-ex-tu','m7-code-tu'] },
    { n:'7.3', title:'Transportation, assignment and transshipment', ids:['m7-transport','m7-ex-transport','m7-ex-transport-plan','m7-ex-transport-b','m7-assign','m7-ex-assign','m7-ex-assign-b','m7-transship','m7-ex-transship','m7-ex-transship-b','m7-ex-transship-c','m7-lab-transport','m7-code-transport'] },
    { n:'7.4', title:'Network problems as linear programs', ids:['m7-sp-lp','m7-ex-sp','m7-mf-lp','m7-ex-mf','m7-ex-mf-b','m7-cut-lp','m7-mst-milp','m7-code-classic'] },
    { n:'7.5', title:'Summary', ids:['m7-quick','m7-synth'] }
  ],
  M8: [
    { n:'8.0', title:'Opening', ids:['m8-open'] },
    { n:'8.1', title:'The energy model of a multi-hop network', ids:['m8-wsn','m8-range','m8-energy','m8-node-energy','m8-balance','m8-ex-energy','m8-ex-energy-b','m8-code-energy'] },
    { n:'8.2', title:'Minimum total energy and min-max energy', ids:['m8-total','m8-ex-total','m8-ex-total-b','m8-hotspot','m8-minmax','m8-ex-minmax','m8-code-minmax'] },
    { n:'8.3', title:'Lifetime, throughput and hop count', ids:['m8-life','m8-life-lp','m8-ex-life','m8-ex-life-b','m8-thr','m8-ex-thr','m8-hop','m8-ex-hop','m8-side','m8-lab-wireless','m8-code-life'] },
    { n:'8.4', title:'Solvers and modelling languages in practice', ids:['m8-solvers','m8-modelling','m8-status','m8-code-practice'] },
    { n:'8.5', title:'Reproducing a paper’s model', ids:['m8-paper','m8-ex-paper','m8-reproduce','m8-reproduce-b','m8-project','m8-code-reproduce'] },
    { n:'8.6', title:'Summary', ids:['m8-quick','m8-synth'] }
  ]
};

/* ---- book anchors ------------------------------------------------------
   Scene id to the chapter of the reference book that develops the same
   material. An anchor is written only after it has been looked up in the
   book; until then a scene carries none. */
CONTENT.BOOK = (function(){
  /* Chapter 2 of the book develops every teaching topic of Module 2: the
     model, the graphical method, corner points, multiple optima, the
     assumptions and standard form. Looked up in the book, chapter by name. */
  const m2 = ['m2-elements','m2-variables','m2-objective','m2-constraints','m2-linear','m2-ex-mix','m2-ex-mix-b',
    'm2-halfplane','m2-region','m2-iso','m2-slide','m2-ex-graph','m2-ex-graph-corner','m2-ex-graph-b',
    'm2-corner','m2-corner-search','m2-multiple','m2-unbounded','m2-infeasible',
    'm2-assume','m2-additive','m2-divisible','m2-certainty','m2-standard','m2-standard-ex','m2-origin','m2-convert'];
  /* Chapter 1 of the book develops the optimization cycle, verification,
     validation, sensitivity and the model families of Module 1. Looked up in
     the book, chapter by name. */
  const m1 = ['m1-what','m1-history','m1-heuristic','m1-ex-model','m1-ex-model-b',
    'm1-process','m1-cycle','m1-analysis','m1-data','m1-numerics',
    'm1-verify','m1-ex-verify','m1-validate','m1-ex-validate','m1-sens','m1-ex-sens','m1-ex-sens-b',
    'm1-families','m1-lp','m1-network','m1-ip','m1-dp','m1-ex-classify'];
  /* Module 3: chapter 3 of the book develops corner points, slack variables,
     basic solutions, the entering variable and the ratio test; chapter 4
     develops the tableau and its special cases. Looked up in the book,
     chapter by name. */
  const m3a = ['m3-corners','m3-properties','m3-search','m3-slack','m3-equations','m3-basic','m3-bfs','m3-ex-bfs',
    'm3-enter','m3-rate','m3-ratio','m3-mrt','m3-ex-mrt','m3-swap'];
  const m3b = ['m3-tableau','m3-proper','m3-iter1','m3-iter1-b','m3-iter2','m3-optimal','m3-reading','m3-ex-path','m3-ex-path-b','m3-ex-path-c',
    'm3-ex-three','m3-ex-three-b','m3-ex-three-c','m3-ex-three-d','m3-ex-three-e','m3-ex-three-f',
    'm3-tie','m3-degenerate','m3-ex-degen','m3-ex-degen-b','m3-cycling','m3-unbounded','m3-multiple'];
  /* Chapter 8 of the book develops the graph terms, the shortest route and
     the minimum spanning tree of Module 6; Chapter 9 the maximum flow and
     the minimum cut. Looked up in the book, chapter by name. */
  const m6a = ['m6-graph','m6-chain','m6-cycle','m6-tree','m6-capacity','m6-ex-terms',
    'm6-sp','m6-dijkstra','m6-dijk-run','m6-dijk-route','m6-dijk-neg','m6-dijk-cost','m6-ex-sp','m6-ex-sp-b',
    'm6-mst','m6-prim','m6-prim-run','m6-kruskal','m6-mst-cut','m6-mst-sp','m6-ex-mst','m6-ex-mst-b',
    'm6-mst-map','m6-mst-road'];
  const m6b = ['m6-maxflow','m6-residual','m6-ff','m6-ff-run','m6-ff-back','m6-ff-final','m6-ex-flow','m6-ex-flow-b',
    'm6-cut','m6-mincut','m6-ex-cut'];
  /* Module 5: chapter 12 of the book develops rounding, enumeration and
     branch and bound; chapter 13 develops binary programs with the Balas
     algorithm, mixed-integer programs with Dakin's method and the modeling
     techniques except AND and OR, which the book does not treat (those two
     scenes carry no anchor). Looked up in the book, chapter by name. */
  const m5a = ['m5-integer','m5-relax','m5-ex-round','m5-ex-round-b','m5-explode',
    'm5-bb','m5-tree','m5-bound','m5-branch','m5-select','m5-prune','m5-fathom','m5-stop','m5-ex-assign','m5-ex-assign-b','m5-ex-assign-c'];
  const m5b = ['m5-bip','m5-balas-form','m5-balas-bound','m5-balas-test','m5-ex-balas','m5-ex-balas-b','m5-ex-balas-c','m5-ex-balas-d',
    'm5-mip','m5-dakin','m5-dakin-rules','m5-ex-dakin','m5-ex-dakin-b','m5-ex-dakin-c','m5-ex-dakin-d',
    'm5-eitheror','m5-kofn','m5-discrete','m5-fixed','m5-ex-fixed','m5-ex-fixed-b'];
  /* Module 7: chapter 10 of the book develops network flow programming: the
     minimum-cost flow model, unimodularity, the transportation, assignment
     and transshipment problems, shortest route, maximum flow and minimum cut
     as flow programs, and networks with side constraints. It does not treat
     the spanning tree as an integer program (that scene carries no anchor).
     Looked up in the book, chapter by name. */
  const m7 = ['m7-mcf','m7-balance','m7-bounds','m7-incidence','m7-ex-lp','m7-ex-lp-b','m7-ex-lp-c',
    'm7-tu','m7-tu-net','m7-integral','m7-side','m7-ex-tu',
    'm7-transport','m7-ex-transport','m7-ex-transport-plan','m7-ex-transport-b','m7-assign','m7-ex-assign','m7-ex-assign-b','m7-transship','m7-ex-transship','m7-ex-transship-b','m7-ex-transship-c',
    'm7-sp-lp','m7-ex-sp','m7-mf-lp','m7-ex-mf','m7-ex-mf-b','m7-cut-lp'];
  const out = {};
  m7.forEach(id => { out[id] = '10'; });
  m5a.forEach(id => { out[id] = '12'; });
  m5b.forEach(id => { out[id] = '13'; });
  m6a.forEach(id => { out[id] = '8'; });
  m6b.forEach(id => { out[id] = '9'; });
  m3a.forEach(id => { out[id] = '3'; });
  m3b.forEach(id => { out[id] = '4'; });
  m1.forEach(id => { out[id] = '1'; });
  m2.forEach(id => { out[id] = '2'; });
  /* Module 4: chapter 5 of the book develops minimization, equality and >=
     rows, negative right-hand sides, Phase I and II, infeasibility and
     Big-M; chapter 6 sensitivity; chapter 7 the algorithms and solver
     techniques of practice. Looked up in the book, chapter by name. */
  ['m4-general','m4-min','m4-equality','m4-geq','m4-negrhs','m4-ex-convert','m4-artificial','m4-phase1','m4-proper',
   'm4-p1-iter1','m4-p1-iter2','m4-phase2','m4-p2-iter','m4-ex-min','m4-ex-min-p1','m4-ex-min-p1b','m4-ex-min-b','m4-infeasible','m4-ex-infeas','m4-ex-infeas-p1','m4-ex-infeas-b',
   'm4-bigm','m4-bigm-row','m4-bigm-run','m4-bigm-run-b','m4-bigm-infeas'].forEach(id => { out[id] = '5'; });
  ['m4-sens','m4-sens-rhs','m4-sens-obj'].forEach(id => { out[id] = '6'; });
  ['m4-algos','m4-practice'].forEach(id => { out[id] = '7'; });
  return out;
})();

/* ---- derivation --------------------------------------------------------
   Hangs `sec` and `book` on every scene object, and returns the chapter view
   the contents surfaces render from. Addresses are computed rather than
   written down twice, so a section that gains a scene renumbers by itself and
   cannot drift out of step with the declaration.

   Three id shapes take a space of their own rather than an ordinal, because
   they are not teaching scenes: a laboratory (`*-lab-*`) takes `L`, a code
   page (`*-code-*`) takes `C` after its section, and the question scene of a
   module takes `Q1`.

   A converted module names a laboratory after the section it closes: the one
   in section 1.4 is Laboratory 1.4 and has the address 1.4.L, and two in one
   section take a and b in declared order. Its scene file writes `{lab}` where
   the number goes, in `nav`, `title`, `keywords` and the text of its blocks,
   and it is filled in here. A module not yet converted keeps its letters and
   numbers its laboratories through the chapter (2.L1, 2.L2). The single
   letters in code (`{t:'lab', id:'B'}`) are internal keys either way. */
function nameLab(s){
  const fill = t => typeof t === 'string' ? t.split('{lab}').join(s.lab) : t;
  s.nav = fill(s.nav); s.title = fill(s.title); s.keywords = fill(s.keywords);
  (s.blocks||[]).forEach(b=>{ if(b.text) b.text = fill(b.text); if(b.html) b.html = fill(b.html); });
}
window.applyNumbering = function(scenes){
  const byId = {};
  scenes.forEach(s=>{ byId[s.id] = s; });

  return CONTENT.CHAPTERS.map(ch=>{
    const secs = CONTENT.SECTIONS[ch.module] || [];
    let labN = 0;
    const out = { n:ch.n, title:ch.title, module:ch.module, flat:!!ch.flat, sections:[] };

    /* The questions close the chapter: they are worked after the teaching
       scenes. The scene is listed where it occurs, so it is collected from the
       scene array rather than from the declaration. */
    const q = { drill:byId[ch.module.toLowerCase()+'-drill'] };
    if(q.drill) q.drill.sec = ch.n+'.Q1';

    secs.forEach(sec=>{
      const entries = [];
      let ord = 0, labK = 0;
      const named = sec.ids.filter(id=>/-lab-/.test(id) && byId[id] && /\{lab\}/.test(byId[id].title||''));
      sec.ids.forEach(id=>{
        const s = byId[id];
        if(!s){ console.error('numbering: no scene with id '+id); return; }
        if(named.includes(id)){
          const suf = named.length > 1 ? 'abcdefgh'[labK++] : '';
          s.lab = sec.n+suf;
          s.sec = sec.n+'.L'+suf;
          nameLab(s);
        }
        else s.sec = /-lab-/.test(id)  ? ch.n+'.L'+(++labN)
                   : /-code-/.test(id) ? sec.n+'.C'
                   : ch.flat           ? ch.n+'.'+(++ord)
                   :                     sec.n+'.'+(++ord);
        s.book = CONTENT.BOOK[id];
        entries.push(s);
      });
      out.sections.push({ n:sec.n, title:sec.title, scenes:entries });
    });

    out.q = q;
    return out;
  });
};

})();
