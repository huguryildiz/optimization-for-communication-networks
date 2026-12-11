/* ==========================================================================
   Module 6 laboratories, and the graph algorithms they run.

   NET6 holds the course's teaching versions of Dijkstra's algorithm, the
   greedy minimum spanning tree (Prim and Kruskal) and Ford–Fulkerson. They
   are pure functions of the graph data: no PLOT, APP or DOM inside, so the
   scenes, the practice questions and the laboratories all call the same
   code. Each one returns every step, so a slide, a table and a laboratory can
   show the state after any step. Tie rules are fixed and stated on the page:
     Dijkstra  smallest tentative label; on a tie, the node first in the alphabet.
     Prim      cheapest edge leaving the tree; on a tie, the edge whose
               sorted name comes first (BD before CD).
     Kruskal   edges in order of weight; on a tie, by sorted name.
     Ford–Fulkerson  a depth-first or a breadth-first search for an
               augmenting path, neighbours taken in alphabetical order,
               a forward residual arc before a backward one.
   verify/ checks every run independently with NetworkX and hand-written
   Python; the JavaScript is never ported into the checks.

   D6 · Dijkstra     on the running graph, three editable edge weights.
   P6 · Spanning tree  Prim or Kruskal on the same graph, three editable weights.
   F6 · Maximum flow  Ford–Fulkerson on two networks, depth-first or
        breadth-first path search, three editable capacities, the flow or
        the residual graph, and the minimum cut at the end.

   Accessibility: every step is a button (Previous step / Next step), every
   weight a slider with a number field beside it. The state of every step is
   also a table: labels and the permanent set, the tree edges, or the flow
   and residual capacity of every arc. A permanent label is boxed, the
   current node ringed, a saturated arc thick with f/u equal, the cut dashed
   and labelled. Nothing animates, so reduced motion needs no branch.
   Size: at most 7 nodes and 10 edges or arcs.
   ========================================================================== */
window.NET6 = (function(){
  const byName = (a, b) => a < b ? -1 : a > b ? 1 : 0;
  const ename = (u, v) => [u, v].sort(byName).join('');

  /* ---- the graphs of the module, with a drawing layout ------------------ */
  const DATA = {
    /* the running graph: undirected, weights in ms of delay */
    G7: { w:640, h:440,
      nodes:{A:[55,220], B:[200,85], C:[200,355], D:[345,220], E:[490,85], F:[490,355], G:[600,220]},
      edges:[['A','B',4],['A','C',2],['B','C',1],['B','D',5],['C','D',8],['C','F',10],['D','E',2],['D','F',6],['E','G',4],['F','G',3]],
      /* where each edge label sits: fraction along the edge, signed offset */
      lab:{AB:[0.5,-16], AC:[0.5,16], BC:[0.5,16], BD:[0.5,-16], CD:[0.5,16], CF:[0.5,18], DE:[0.5,-16], DF:[0.5,16], EG:[0.5,-16], FG:[0.5,16]},
      tag:{A:[0,-42], B:[0,-40], C:[0,58], D:[66,7], E:[0,-40], F:[0,58], G:[6,70]} },
    /* the running network: directed, capacities in Gb/s */
    N6: { w:640, h:440,
      nodes:{s:[55,220], a:[225,90], b:[225,350], c:[435,90], d:[435,350], t:[600,220]},
      arcs:[['s','a',8],['s','b',5],['a','c',4],['a','d',3],['b','d',4],['d','c',2],['c','t',5],['d','t',8]],
      lab:{sa:[0.5,-18], sb:[0.5,18], ac:[0.5,-18], ad:[0.62,-20], bd:[0.5,18], dc:[0.5,24], ct:[0.5,-18], dt:[0.5,18]} },
    /* the reading example of section 6.1: a digraph on five nodes */
    H5: { w:640, h:440,
      nodes:{A:[70,220], B:[250,85], C:[250,355], D:[460,85], E:[460,355]},
      arcs:[['A','B',0],['B','C',0],['C','A',0],['B','D',0],['D','E',0],['E','C',0]] },
    /* the worked shortest-route example: directed, delays in ms */
    W6: { w:640, h:440,
      nodes:{A:[55,220], B:[210,85], C:[210,355], D:[390,220], E:[500,370], F:[600,170]},
      arcs:[['A','B',3],['A','C',6],['B','C',2],['B','D',7],['C','D',3],['C','E',8],['D','E',4],['D','F',5],['E','F',3]],
      lab:{AB:[0.5,-16], AC:[0.5,16], BC:[0.5,-16], BD:[0.5,-16], CD:[0.5,-16], CE:[0.5,16], DE:[0.5,-16], DF:[0.5,-16], EF:[0.5,-16]},
      tag:{A:[0,-42], B:[0,-40], C:[0,58], D:[0,-42], E:[0,58], F:[0,-40]} },
    /* a negative arc weight: Dijkstra's label of B is wrong */
    NEG: { w:640, h:400,
      nodes:{A:[80,300], C:[320,90], B:[560,300]},
      arcs:[['A','B',2],['A','C',3],['C','B',-2]],
      lab:{AB:[0.5,18], AC:[0.5,-18], CB:[0.5,-18]},
      tag:{A:[0,58], C:[0,-40], B:[0,58]} },
    /* the worked spanning-tree example: two minimum spanning trees tie */
    M6: { w:640, h:440,
      nodes:{A:[60,220], B:[220,85], C:[220,355], D:[390,220], E:[560,355], F:[580,95]},
      edges:[['A','B',3],['A','C',1],['B','C',3],['B','D',4],['C','D',2],['C','E',5],['D','E',3],['D','F',6],['E','F',2]],
      lab:{AB:[0.5,-16], AC:[0.5,16], BC:[0.5,-16], BD:[0.5,-16], CD:[0.5,16], CE:[0.5,18], DE:[0.5,-16], DF:[0.5,-16], EF:[0.5,-16]} },
    /* the worked maximum-flow example */
    X4: { w:640, h:440,
      nodes:{s:[55,220], a:[235,90], b:[235,350], c:[460,90], t:[600,220]},
      arcs:[['s','a',6],['s','b',8],['a','b',3],['a','c',5],['b','c',3],['b','t',4],['c','t',9]],
      lab:{sa:[0.5,-18], sb:[0.5,18], ab:[0.5,-24], ac:[0.5,-18], bc:[0.42,-22], bt:[0.5,18], ct:[0.5,-18]} },
    /* a small network in which a depth-first search must undo flow */
    N4: { w:640, h:440,
      nodes:{s:[70,220], a:[320,90], b:[320,350], t:[570,220]},
      arcs:[['s','a',3],['s','b',3],['a','b',2],['a','t',2],['b','t',3]],
      lab:{sa:[0.5,-18], sb:[0.5,18], ab:[0.5,24], at:[0.5,-18], bt:[0.5,18]} },

    /* ---- the examples of the teaching slides --------------------------------
       The graphs above stay with the laboratories and the practice
       questions; the slides of the module use the graphs below. A lab entry
       is [fraction along the link, signed label offset, bend in px]. */
    /* section 6.1: a graph and a digraph on five nodes */
    K5G: { w:640, h:440,
      nodes:{A:[60,190], B:[290,60], C:[480,180], D:[250,380], E:[580,360]},
      edges:[['A','B',0],['A','C',0],['A','D',0],['B','C',0],['C','D',0],['C','E',0],['D','E',0]] },
    K5D: { w:640, h:440,
      nodes:{A:[70,90], B:[320,90], C:[570,90], D:[170,350], E:[460,350]},
      arcs:[['A','B',0],['C','B',0],['B','D',0],['B','E',0],['D','A',0],['D','E',0],['E','C',0]] },
    /* section 6.1: a grid of six sites and two of its spanning trees */
    GRID: { w:640, h:440,
      nodes:{A:[110,110], B:[320,110], C:[530,110], D:[110,330], E:[320,330], F:[530,330]},
      edges:[['A','B',0],['B','C',0],['A','D',0],['B','E',0],['C','F',0],['D','E',0],['E','F',0]] },
    /* section 6.2 and 6.3: the running graph, delays in ms */
    R8: { w:640, h:440,
      nodes:{A:[50,220], B:[180,85], C:[190,360], D:[310,220], E:[350,385], F:[450,85], G:[480,300], H:[600,200]},
      edges:[['A','B',3],['A','C',2],['A','D',5],['B','D',2],['B','F',13],['C','D',2],['C','E',5],['D','E',4],
             ['D','F',6],['D','G',3],['E','G',6],['F','G',2],['F','H',3],['G','H',6]],
      lab:{AB:[0.5,-16], AC:[0.5,16], AD:[0.45,-14], BD:[0.5,-16], BF:[0.5,-16], CD:[0.5,-16], CE:[0.5,16], DE:[0.5,-16],
           DF:[0.5,-16], DG:[0.5,-16], EG:[0.5,16], FG:[0.5,-16], FH:[0.5,-16], GH:[0.5,16]},
      tag:{A:[0,-42], B:[0,-40], C:[0,58], D:[0,-48], E:[64,10], F:[0,-40], G:[30,60], H:[0,-40]} },
    /* section 6.2: the worked shortest-route example, delays in ms */
    R7: { w:640, h:440,
      nodes:{A:[50,200], B:[200,70], C:[210,370], D:[370,95], E:[400,330], F:[560,150], G:[590,330]},
      edges:[['A','B',4],['A','C',2],['B','C',1],['B','D',5],['C','D',8],['C','E',10],['D','E',2],
             ['D','F',6],['E','F',3],['E','G',5],['F','G',1]],
      lab:{AB:[0.5,-16], AC:[0.5,16], BC:[0.5,-16], BD:[0.5,-16], CD:[0.4,-16], CE:[0.5,16], DE:[0.5,16],
           DF:[0.5,-16], EF:[0.5,16], EG:[0.5,16], FG:[0.5,-16]},
      tag:{A:[0,-42], B:[0,-40], C:[0,58], D:[0,-40], E:[0,58], F:[0,-40], G:[0,58]} },
    /* section 6.3: the worked spanning-tree example, costs of links */
    T8: { w:640, h:440,
      nodes:{A:[50,220], B:[180,80], C:[190,370], D:[330,80], E:[350,290], F:[480,100], G:[500,300], H:[600,190]},
      edges:[['A','B',4],['A','C',7],['B','C',3],['B','D',6],['C','E',5],['D','E',2],['D','F',8],['E','F',4],
             ['E','G',9],['F','G',3],['F','H',7],['G','H',2]],
      lab:{AB:[0.5,-16], AC:[0.5,16], BC:[0.5,-16], BD:[0.5,-16], CE:[0.5,16], DE:[0.5,-16], DF:[0.5,-16],
           EF:[0.5,-16], EG:[0.5,16], FG:[0.5,-16], FH:[0.5,-16], GH:[0.5,16]} },
    /* sections 6.4 and 6.5: the running network, capacities in Gb/s.
       The links B-E, E-F and F-G carry an arc each way, drawn bent. */
    F7: { w:640, h:440,
      nodes:{A:[50,220], B:[190,80], C:[190,370], D:[330,220], E:[470,80], F:[470,370], G:[600,220]},
      arcs:[['A','B',5],['A','C',4],['A','D',8],['B','D',1],['B','E',3],['E','B',2],['D','C',3],['C','F',5],
            ['D','E',4],['D','F',6],['E','F',1],['F','E',1],['E','G',10],['F','G',6],['G','F',1]],
      lab:{AB:[0.5,-18], AC:[0.5,18], AD:[0.4,-16], BD:[0.5,18], BE:[0.5,20,16], EB:[0.5,20,16], DC:[0.5,-18],
           CF:[0.5,18], DE:[0.5,-18], DF:[0.5,18], EF:[0.5,20,16], FE:[0.5,20,16], EG:[0.5,-18], FG:[0.4,20,14], GF:[0.5,20,14]} },
    /* section 6.4: a unit-capacity link joining two routes; every link
       carries one unit in either direction */
    U4: { w:640, h:440,
      nodes:{A:[70,220], C:[320,80], D:[320,360], B:[570,220]},
      edges:[['A','C',1],['A','D',1],['C','D',1],['C','B',1],['D','B',1]] },
    /* sections 6.4 and 6.5: the worked example, a diamond of nine nodes */
    F9: { w:640, h:440,
      nodes:{A:[50,220], B:[185,130], C:[185,310], D:[320,40], E:[320,220], F:[320,400], G:[455,130], H:[455,310], T:[590,220]},
      arcs:[['A','B',6],['A','C',7],['B','D',4],['B','E',5],['C','E',3],['C','F',4],['D','G',3],['E','G',5],
            ['E','H',4],['F','H',3],['G','T',4],['H','T',5]],
      lab:{AB:[0.5,-18], AC:[0.5,18], BD:[0.5,-18], BE:[0.5,18], CE:[0.5,-18], CF:[0.5,18], DG:[0.5,-18], EG:[0.5,18],
           EH:[0.5,-18], FH:[0.5,18], GT:[0.5,-18], HT:[0.5,18]} },
    /* section 6.3: nine sites of a city, latitude and longitude in degrees.
       edges: the tree of least straight-line length, in km on a sphere of
       radius 6371 km; road: the tree on road lengths in km, given data;
       alt: the one link where the two trees, or a tree in degrees, differ */
    ANK: (function(){
      const geo = {Sincan:[39.9557,32.5727], Umitkoy:[39.8978,32.6966], Cayyolu:[39.8808,32.7095], Bilkent:[39.8675,32.7426],
        ODTU:[39.8882,32.7842], Golbasi:[39.7950,32.8100], Kizilay:[39.9208,32.8540], Kecioren:[39.9779,32.8679], Mamak:[39.9560,32.9230]};
      /* drawn to scale with north up: a degree of longitude shrinks by cos 39.9 */
      const k = Math.cos(39.9*Math.PI/180), s = 17*111.19, nodes = {};
      Object.entries(geo).forEach(([n, [la, lo]]) => { nodes[n] = [66 + s*k*(lo - 32.5727), 56 + s*(39.9779 - la)]; });
      return { w:640, h:460, geo, nodes,
        edges:[['Cayyolu','Umitkoy',2.19],['Bilkent','Cayyolu',3.19],['ODTU','Bilkent',4.23],['Kecioren','Mamak',5.29],
               ['Kizilay','Kecioren',6.46],['Kizilay','ODTU',6.97],['Bilkent','Golbasi',9.91],['Umitkoy','Sincan',12.37]],
        road:[['Cayyolu','Umitkoy',2.73],['Bilkent','Cayyolu',5.53],['Kecioren','Mamak',6.29],['Kizilay','Kecioren',7.46],
              ['ODTU','Bilkent',7.74],['Kizilay','ODTU',9.52],['ODTU','Golbasi',14.66],['Umitkoy','Sincan',15.94]],
        alt:['ODTU','Golbasi',10.59],
        lab:{CayyoluUmitkoy:[0.5,-16], BilkentCayyolu:[0.5,16], ODTUBilkent:[0.5,-16], KeciorenMamak:[0.5,-16],
             KizilayKecioren:[0.5,-16], KizilayODTU:[0.5,-16], BilkentGolbasi:[0.5,16], UmitkoySincan:[0.5,-16],
             ODTUGolbasi:[0.45,-16]},
        tag:{Sincan:[0,-18], Umitkoy:[52,-6], Cayyolu:[-38,32], Bilkent:[-24,36], ODTU:[40,24], Golbasi:[0,34],
             Kizilay:[46,6], Kecioren:[-62,6], Mamak:[0,32]} };
    })()
  };

  /* neighbours of each node, in alphabetical order */
  function adj(nodes, E, directed){
    const A = {}; nodes.forEach(n => { A[n] = []; });
    E.forEach(([u, v, w]) => { A[u].push([v, w]); if(!directed) A[v].push([u, w]); });
    nodes.forEach(n => A[n].sort((a, b) => byName(a[0], b[0])));
    return A;
  }

  /* ---- Dijkstra -------------------------------------------------------------
     Step 0 is the start: every label infinite except the origin's 0. Each
     later step makes one node permanent and updates its neighbours. */
  function dijkstra(nodes, E, s, o = {}){
    const A = adj(nodes, E, o.directed), d = {}, pred = {}, perm = [];
    nodes.forEach(n => { d[n] = Infinity; pred[n] = null; }); d[s] = 0;
    const steps = [{perm:[], d:Object.assign({}, d), pred:Object.assign({}, pred), cur:null, upd:[]}];
    for(;;){
      /* the tentative node of smallest label; a tie goes to the first name */
      let cur = null;
      nodes.slice().sort(byName).forEach(n => { if(!perm.includes(n) && d[n] < Infinity && (cur === null || d[n] < d[cur])) cur = n; });
      if(cur === null) break;
      perm.push(cur);
      const upd = [];
      A[cur].forEach(([v, w]) => {
        if(perm.includes(v)) return;
        const via = d[cur] + w, better = via < d[v];
        upd.push({v, old:d[v], via, better});
        if(better){ d[v] = via; pred[v] = cur; }
      });
      steps.push({perm:perm.slice(), d:Object.assign({}, d), pred:Object.assign({}, pred), cur, upd});
    }
    return steps;
  }
  /* the route to t, read backwards along the predecessors */
  function route(pred, t){ const r = [t]; while(pred[r[0]] != null) r.unshift(pred[r[0]]); return r; }

  /* ---- Prim -----------------------------------------------------------------
     Step 0 holds the start node alone; each step adds the cheapest edge with
     exactly one end in the tree. A tie goes to the edge whose name comes
     first, or to the earlier edge of o.prefer (edge names) when given. */
  function prim(nodes, E, s, o = {}){
    const tree = [s], edges = [];
    const pref = o.prefer || [], rank = e => { const i = pref.indexOf(ename(e[0], e[1])); return i < 0 ? pref.length : i; };
    const steps = [{tree:tree.slice(), edges:[], add:null, cand:[]}];
    while(tree.length < nodes.length){
      const cand = E.filter(([u, v]) => tree.includes(u) !== tree.includes(v))
        .sort((a, b) => a[2] - b[2] || rank(a) - rank(b) || byName(ename(a[0], a[1]), ename(b[0], b[1])));
      if(!cand.length) break;
      const e = cand[0], nu = tree.includes(e[0]) ? e[1] : e[0];
      tree.push(nu); edges.push(e);
      steps.push({tree:tree.slice(), edges:edges.slice(), add:e, cand});
    }
    return steps;
  }

  /* ---- Kruskal --------------------------------------------------------------
     One step for each edge examined, in sorted order, until n-1 are kept. */
  function kruskal(nodes, E){
    const par = {}; nodes.forEach(n => { par[n] = n; });
    const find = x => par[x] === x ? x : (par[x] = find(par[x]));
    const order = E.slice().sort((a, b) => a[2] - b[2] || byName(ename(a[0], a[1]), ename(b[0], b[1])));
    const edges = [], steps = [{edges:[], add:null, ok:null, order, k:0}];
    for(let k = 0; k < order.length && edges.length < nodes.length - 1; k++){
      const e = order[k], a = find(e[0]), b = find(e[1]), ok = a !== b;
      if(ok){ par[a] = b; edges.push(e); }
      steps.push({edges:edges.slice(), add:e, ok, order, k:k+1});
    }
    return steps;
  }

  /* ---- Ford–Fulkerson ---------------------------------------------------------
     arcs [[u,v,c]]. o.rule 'dfs' or 'bfs'; o.paths a list of node sequences
     to follow instead of a search; o.noBack forbids backward residual arcs.
     A hop is {i (arc index), fwd}. Returns the steps, the final flow, the
     nodes reachable from s in the final residual graph, and that cut. */
  function residualMoves(nodes, arcs, f, x, noBack){
    const out = [];
    arcs.forEach(([u, v, c], i) => {
      if(u === x && c - f[i] > 0) out.push({to:v, i, fwd:true, r:c - f[i]});
      if(v === x && f[i] > 0 && !noBack) out.push({to:u, i, fwd:false, r:f[i]});
    });
    return out.sort((a, b) => byName(a.to, b.to) || (b.fwd - a.fwd));
  }
  function search(nodes, arcs, f, s, t, rule, noBack){
    if(rule === 'bfs'){
      const prev = {[s]:null}, q = [s];
      while(q.length){
        const x = q.shift();
        for(const m of residualMoves(nodes, arcs, f, x, noBack)){
          if(m.to in prev) continue;
          prev[m.to] = {from:x, m}; q.push(m.to);
        }
      }
      if(!(t in prev)) return null;
      const hops = []; let y = t;
      while(prev[y]){ hops.unshift(prev[y].m); y = prev[y].from; }
      return hops;
    }
    /* depth-first, neighbours in alphabetical order */
    const seen = new Set([s]);
    const go = x => {
      if(x === t) return [];
      for(const m of residualMoves(nodes, arcs, f, x, noBack)){
        if(seen.has(m.to)) continue;
        seen.add(m.to);
        const r = go(m.to);
        if(r) return [m].concat(r);
      }
      return null;
    };
    return go(s);
  }
  function hopsOf(arcs, f, path){
    const hops = [];
    for(let k = 0; k + 1 < path.length; k++){
      const a = path[k], b = path[k+1];
      let i = arcs.findIndex(([u, v, c], j) => u === a && v === b && c - f[j] > 0);
      if(i >= 0){ hops.push({to:b, i, fwd:true, r:arcs[i][2] - f[i]}); continue; }
      i = arcs.findIndex(([u, v], j) => u === b && v === a && f[j] > 0);
      if(i < 0) return null;
      hops.push({to:b, i, fwd:false, r:f[i]});
    }
    return hops;
  }
  function fordFulkerson(nodes, arcs, s, t, o = {}){
    const f = arcs.map(() => 0);
    const steps = [{path:null, hops:[], delta:0, f:f.slice(), value:0}];
    let value = 0;
    for(let k = 0; k < 50; k++){
      let hops;
      if(o.paths){ if(k >= o.paths.length) break; hops = hopsOf(arcs, f, o.paths[k]); if(!hops) break; }
      else hops = search(nodes, arcs, f, s, t, o.rule || 'dfs', o.noBack);
      if(!hops || !hops.length) break;
      const delta = Math.min(...hops.map(h => h.r));
      hops.forEach(h => { f[h.i] += h.fwd ? delta : -delta; });
      value += delta;
      steps.push({path:[s].concat(hops.map(h => h.to)), hops, delta, f:f.slice(), value});
    }
    /* the nodes reachable from s along positive residual capacity */
    const reach = new Set([s]), q = [s];
    while(q.length){ const x = q.shift();
      residualMoves(nodes, arcs, f, x, o.noBack).forEach(m => { if(!reach.has(m.to)){ reach.add(m.to); q.push(m.to); } }); }
    const cut = arcs.map((a, i) => i).filter(i => reach.has(arcs[i][0]) && !reach.has(arcs[i][1]));
    const cap = cut.reduce((sum, i) => sum + arcs[i][2], 0);
    return {steps, f:f.slice(), value, reach:nodes.filter(n => reach.has(n)), cut, cap};
  }

  /* ---- a dotted outline around a set of nodes: the source side of a cut ----
     The convex hull of points on a circle around each node. */
  function outline(pos, ids, pad){
    const P = [];
    ids.forEach(id => { const p = pos[id]; for(let k = 0; k < 16; k++){ const a = k*Math.PI/8; P.push([p[0] + pad*Math.cos(a), p[1] + pad*Math.sin(a)]); } });
    P.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cross = (o, a, b) => (a[0]-o[0])*(b[1]-o[1]) - (a[1]-o[1])*(b[0]-o[0]);
    const lo = [], hi = [];
    P.forEach(p => { while(lo.length >= 2 && cross(lo[lo.length-2], lo[lo.length-1], p) <= 0) lo.pop(); lo.push(p); });
    P.slice().reverse().forEach(p => { while(hi.length >= 2 && cross(hi[hi.length-2], hi[hi.length-1], p) <= 0) hi.pop(); hi.push(p); });
    return lo.slice(0, -1).concat(hi.slice(0, -1));
  }

  return { DATA, byName, ename, adj, dijkstra, route, prim, kruskal, fordFulkerson, outline };
})();

Object.assign(LABS, (function(){
  const T = LABS.KIT.T, M = LABS.KIT.M, GH = LABS.KIT.GH;
  const NET = window.NET6, D = NET.DATA;
  const PHONE = () => APP.state.layout === 'phone';
  const key = (u, v) => u + v;
  const inf = v => v === Infinity ? '\\infty' : String(v);

  /* The layout of a graph stretched to the height its column has left
     (growLabs): the node rows move apart, the labels keep their size. */
  const lay = (G, root) => {
    const h = PHONE() ? G.h : GH(root)(G.h), k = h / G.h, nodes = {};
    Object.entries(G.nodes).forEach(([id, p]) => { nodes[id] = [p[0], Math.round(p[1]*k)]; });
    return {w:G.w, h, nodes};
  };

  /* an edge list with some weights replaced by the reader's values */
  const withW = (E, over) => E.map(([u, v, w]) => [u, v, over[key(u, v)] != null ? over[key(u, v)] : w]);

  /* a slider with its number field, keyed k */
  const ctrl = (k, label, lo, hi, v) => `<div class="ctrl"><label for="g6-${k}">${label}
      <input class="lp-num" type="number" data-num="${k}" min="${lo}" max="${hi}" step="1" value="${v}" aria-label="${label.replace(/\$/g,'')} exact value"></label>
      <input id="g6-${k}" type="range" data-v="${k}" min="${lo}" max="${hi}" step="1" value="${v}"></div>`;
  /* Previous step, the counter, Next step */
  const stepbar = (k, n) => `<div class="g6-steps" role="group" aria-label="Algorithm steps">
      <button type="button" class="btn" data-nav="-1"${k <= 0 ? ' disabled' : ''}>&larr; Previous step</button>
      <span class="g6-count">Step <b>${k}</b> of ${n}</span>
      <button type="button" class="btn" data-nav="1"${k >= n ? ' disabled' : ''}>Next step &rarr;</button></div>`;

  /* the frame every laboratory shares: figure on the left, controls, step bar,
     the step card and the text twin on the right */
  function shell(head, ctrls){
    return `<div class="cols c-6-6" style="gap:40px">
        <div class="col stack"><div class="plots"></div><p class="small g6-hint"></p></div>
        <div class="col stack">${head}<div class="ctrls lp-ctrls g6-ctrls">${ctrls}</div>
          <div class="g6-bar"></div><div class="derive stack"></div><div class="g6-twin"></div></div></div>`;
  }
  /* wire the sliders, fields and step buttons of a laboratory */
  function wire(root, st, set, draw){
    root.addEventListener('input', e => {
      const k = e.target.dataset.v || e.target.dataset.num; if(!k) return;
      if(e.target.dataset.num && e.target.value === '') return;
      set(k, parseFloat(e.target.value)); draw(root); });
    root.addEventListener('click', e => {
      const n = e.target.closest('[data-nav]');
      if(n){ st.k += +n.dataset.nav; draw(root); return; }
      const b = e.target.closest('[data-seg]');
      /* a new graph or rule starts the run again; a new view keeps the step */
      if(b){ if(b.dataset.seg !== 'view') st.k = 0; st[b.dataset.seg] = b.dataset.val; draw(root); }
    });
    draw(root);
    root.redraw = () => draw(root);
  }
  /* show the current value of every slider and field, and the pressed segments */
  function sync(root, st, vals){
    Object.entries(vals).forEach(([k, v]) => {
      const s = root.querySelector(`[data-v="${k}"]`), n = root.querySelector(`[data-num="${k}"]`);
      if(s) s.value = v; if(n) n.value = v; });
    root.querySelectorAll('[data-seg]').forEach(b => b.setAttribute('aria-pressed', String(st[b.dataset.seg] === b.dataset.val)));
  }
  const clamp = v => Math.min(12, Math.max(1, Math.round(v)));

  /* ================================================================ D6 ====
     Dijkstra on the running graph from A. The reader sets three weights. */
  const DW = {AB:4, CD:8, EG:4};
  const D6cases = { running:{ name:'Running graph', w:DW,
    checks:[{label:'D6 running graph', model:{kind:'sp', nodes:Object.keys(D.G7.nodes), arcs:D.G7.edges, s:'A', t:'G'},
      ans:{dist:{A:0, B:3, C:2, D:8, E:10, F:12, G:14}, path:['A','C','B','D','E','G'], len:14,
           order:['A','C','B','D','E','F','G']}, text:{len:false, path:false}}] } };
  function D6draw(root, st){
    const G = D.G7, E = withW(G.edges, st.w), nodes = Object.keys(G.nodes);
    const steps = NET.dijkstra(nodes, E, 'A'), n = steps.length - 1;
    st.k = Math.max(0, Math.min(n, st.k));
    const S = steps[st.k], done = st.k === n, R = done ? NET.route(S.pred, 'G') : [];
    const onR = (u, v) => R.some((x, i) => i && ((R[i-1] === u && x === v) || (R[i-1] === v && x === u)));
    const inT = (u, v) => S.perm.includes(u) && S.perm.includes(v) && (S.pred[u] === v || S.pred[v] === u);
    const C = PLOT.COL;
    const edges = E.map(([u, v, w]) => { const L = G.lab[key(u, v)];
      return {u, v, label:String(w), at:L[0], off:L[1],
        color:onR(u, v) ? C.flow : C.ink, lcolor:C.ink, width:onR(u, v) ? 5 : inT(u, v) ? 3.6 : 1.8}; });
    const tags = nodes.map(x => { const t = G.tag[x], dv = S.d[x];
      const lab = dv === Infinity ? '\\infty' : S.perm.includes(x) ? `\\boxed{${dv}${S.pred[x] ? ',\\,' + S.pred[x] : ''}}`
        : `[${dv}${S.pred[x] ? ',\\,' + S.pred[x] : ''}]`;
      return {node:x, label:lab, dx:t[0], dy:t[1], color:S.perm.includes(x) ? C.ink : C.muted}; });
    const svg = PLOT.graph(Object.assign(lay(G, root), {edges, tags, ring:S.cur ? [S.cur] : [],
      aria:'The running graph with the Dijkstra labels after step ' + st.k}));
    root.querySelector('.plots').innerHTML = `<div class="plot-wrap">${svg}</div>`;
    root.querySelector('.g6-hint').innerHTML = M('A boxed label $\\boxed{d,\\,p}$ is permanent: distance $d$, reached from $p$. A label in brackets is tentative. The ringed node became permanent in this step.');
    root.querySelector('.g6-bar').innerHTML = stepbar(st.k, n);
    /* the step card */
    let card;
    if(st.k === 0) card = `<div class="note def"><span class="note-h">Start</span>The origin $A$ gets the label $0$. Every other node gets $\\infty$. No node is permanent yet.</div>`;
    else {
      const u = S.upd.map(x => `$${x.v}$: $\\min(${inf(x.old)},\\,${S.d[S.cur] }+${x.via - S.d[S.cur]})=${Math.min(x.old, x.via)}$`).join(', ');
      card = `<div class="note def"><span class="note-h">Step ${st.k} · ${S.cur} permanent</span>$${S.cur}$ has the smallest tentative label, $${S.d[S.cur]}$. ${u ? 'Updates: ' + u + '.' : 'No tentative neighbour is left to update.'}</div>`;
    }
    if(done) card += `<div class="note ok"><span class="note-h">Shortest route</span>$${R.join('\\to ')}$, length $${S.d.G}$. Read it backwards from $G$ along the predecessors.</div>`;
    root.querySelector('.derive').innerHTML = M(card);
    /* the text twin: the label of every node and the permanent set */
    root.querySelector('.g6-twin').innerHTML = M(`<table class="lp-table"><thead><tr><th>Node</th><th>Label $d$</th><th>Predecessor</th><th>Status</th></tr></thead><tbody>${
      nodes.map(x => `<tr${x === S.cur ? ' class="is-opt"' : ''}><td>$${x}$</td><td>$${inf(S.d[x])}$</td><td>${S.pred[x] ? '$' + S.pred[x] + '$' : '–'}</td><td>${
        S.perm.includes(x) ? 'permanent' : S.d[x] < Infinity ? 'tentative' : 'not reached'}</td></tr>`).join('')}</tbody></table>
      <p class="small">Permanent set: $\\{${S.perm.join(',\\,') || '\\,'}\\}$</p>`);
    sync(root, st, {AB:st.w.AB, CD:st.w.CD, EG:st.w.EG});
  }
  const D6 = { gcases:D6cases, mount(root){
    const st = { k:0, w:Object.assign({}, DW) };
    root.innerHTML = M(shell('<div class="lab-eq eq key g6-eq">'+T('d_j\\leftarrow\\min\\big(d_j,\\;d_i+w_{ij}\\big)', true)+'</div>',
      ctrl('AB', 'Weight $w_{AB}$', 1, 12, 4) + ctrl('CD', 'Weight $w_{CD}$', 1, 12, 8) + ctrl('EG', 'Weight $w_{EG}$', 1, 12, 4)));
    wire(root, st, (k, v) => { st.w[k] = clamp(v); }, r => D6draw(r, st));
  }};

  /* ================================================================ P6 ====
     The greedy spanning tree on the running graph: Prim from A, or Kruskal. */
  const PW = {BD:5, CD:8, DF:6};
  const P6cases = { running:{ name:'Running graph', w:PW,
    checks:[{label:'P6 running graph', model:{kind:'mst', nodes:Object.keys(D.G7.nodes), arcs:D.G7.edges, s:'A'},
      ans:{weight:17, edges:[['A','C'],['B','C'],['B','D'],['D','E'],['E','G'],['F','G']]}, text:{weight:false, edges:false}}] } };
  function P6draw(root, st){
    const G = D.G7, E = withW(G.edges, st.w), nodes = Object.keys(G.nodes), C = PLOT.COL;
    const prim = st.algo === 'prim';
    const steps = prim ? NET.prim(nodes, E, 'A') : NET.kruskal(nodes, E), n = steps.length - 1;
    st.k = Math.max(0, Math.min(n, st.k));
    const S = steps[st.k], inTree = (u, v) => S.edges.some(e => NET.ename(e[0], e[1]) === NET.ename(u, v));
    const isAdd = (u, v) => S.add && NET.ename(S.add[0], S.add[1]) === NET.ename(u, v);
    const rejected = (u, v) => !prim && S.add && !S.ok && isAdd(u, v);
    const edges = E.map(([u, v, w]) => { const L = G.lab[key(u, v)];
      return {u, v, label:String(w), at:L[0], off:L[1], lcolor:C.ink,
        color:isAdd(u, v) ? C.iterate : rejected(u, v) ? C.muted : C.ink,
        width:inTree(u, v) ? 5 : 1.8, dash:rejected(u, v) ? '7 6' : null}; });
    const total = S.edges.reduce((s, e) => s + e[2], 0);
    const treeNodes = prim ? S.tree : nodes.filter(x => S.edges.some(e => e[0] === x || e[1] === x));
    const svg = PLOT.graph(Object.assign(lay(G, root), {edges, dim:nodes.filter(x => !treeNodes.includes(x)),
      aria:'The running graph with the spanning-tree edges chosen after step ' + st.k}));
    root.querySelector('.plots').innerHTML = `<div class="plot-wrap">${svg}</div>`;
    root.querySelector('.g6-hint').innerHTML = M(prim
      ? 'Thick edges are in the tree. The edge just added is in the iterate colour. Dashed nodes are not yet in the tree.'
      : 'Thick edges are kept. An edge that would close a cycle is dashed and skipped. Dashed nodes touch no kept edge yet.');
    root.querySelector('.g6-bar').innerHTML = stepbar(st.k, n);
    let card;
    if(st.k === 0) card = prim ? `<div class="note def"><span class="note-h">Start</span>The tree holds node $A$ alone. Each step adds the cheapest edge with exactly one end in the tree.</div>`
      : `<div class="note def"><span class="note-h">Start</span>The edges are sorted by weight. Each step takes the next edge and keeps it unless it closes a cycle.</div>`;
    else if(prim) card = `<div class="note def"><span class="note-h">Step ${st.k} · edge $\\{${S.add[0]},${S.add[1]}\\}$</span>The cheapest edge leaving the tree has weight $${S.add[2]}$. Node $${S.tree[S.tree.length-1]}$ joins the tree.</div>`;
    else card = `<div class="note ${S.ok ? 'def' : 'warn'}"><span class="note-h">Step ${st.k} · edge $\\{${S.add[0]},${S.add[1]}\\}$</span>${S.ok
      ? `Its ends lie in different parts of the forest, so it is kept. Weight $${S.add[2]}$.`
      : `Its ends are already joined by kept edges. Adding it would close a cycle, so it is skipped.`}</div>`;
    if(st.k === n) card += `<div class="note ok"><span class="note-h">Spanning tree</span>$${S.edges.length}$ edges join all $${nodes.length}$ nodes. Total weight $${S.edges.map(e => e[2]).join('+')}=${total}$.</div>`;
    root.querySelector('.derive').innerHTML = M(card);
    /* the text twin */
    const rows = prim
      ? S.edges.map((e, i) => `<tr${i === S.edges.length - 1 ? ' class="is-opt"' : ''}><td>${i+1}</td><td>$\\{${e[0]},${e[1]}\\}$</td><td>$${e[2]}$</td><td>$${S.edges.slice(0, i+1).reduce((s, x) => s + x[2], 0)}$</td></tr>`).join('')
      : S.order.map((e, i) => `<tr${i === S.k - 1 ? ' class="is-opt"' : ''}><td>${i+1}</td><td>$\\{${e[0]},${e[1]}\\}$</td><td>$${e[2]}$</td><td>${
          i >= S.k ? 'not yet examined' : inTree(e[0], e[1]) ? 'kept' : 'skipped: cycle'}</td></tr>`).join('');
    root.querySelector('.g6-twin').innerHTML = M(`<table class="lp-table"><thead><tr><th>#</th><th>Edge</th><th>Weight</th><th>${prim ? 'Total' : 'Decision'}</th></tr></thead><tbody>${
      rows || '<tr><td colspan="4">No edge chosen yet.</td></tr>'}</tbody></table>`);
    sync(root, st, {BD:st.w.BD, CD:st.w.CD, DF:st.w.DF});
  }
  const P6 = { gcases:P6cases, mount(root){
    const st = { k:0, algo:'prim', w:Object.assign({}, PW) };
    root.innerHTML = M(shell(`<div class="seg g6-seg" role="group" aria-label="Algorithm">
        <button type="button" data-seg="algo" data-val="prim" aria-pressed="true">Prim from A</button>
        <button type="button" data-seg="algo" data-val="kruskal" aria-pressed="false">Kruskal</button></div>`,
      ctrl('BD', 'Weight $w_{BD}$', 1, 12, 5) + ctrl('CD', 'Weight $w_{CD}$', 1, 12, 8) + ctrl('DF', 'Weight $w_{DF}$', 1, 12, 6)));
    wire(root, st, (k, v) => { st.w[k] = clamp(v); }, r => P6draw(r, st));
  }};

  /* ================================================================ F6 ====
     Ford–Fulkerson from s to t on the running network or the small one. */
  const FK = { running:{ name:'Running network', g:'N6', keys:['sa','ad','ct'] },
               small:  { name:'Small network', g:'N4', keys:['sa','ab','bt'] } };
  const F6cases = {
    running:{ name:'Running network', checks:[{label:'F6 running network', model:{kind:'flow', nodes:Object.keys(D.N6.nodes), arcs:D.N6.arcs, s:'s', t:'t'},
      ans:{value:11, reach:['a','b','s'], cap:11}, text:{value:false, cut:false}}] },
    small:{ name:'Small network', checks:[{label:'F6 small network', model:{kind:'flow', nodes:Object.keys(D.N4.nodes), arcs:D.N4.arcs, s:'s', t:'t', rule:'dfs'},
      ans:{value:5, reach:['a','b','s'], cap:5,
           paths:[[['s','a','b','t'],2],[['s','a','t'],1],[['s','b','a','t'],1],[['s','b','t'],1]]}, text:{value:false, cut:false, paths:false}}] } };
  function F6draw(root, st){
    const fk = FK[st.net], G = D[fk.g], nodes = Object.keys(G.nodes), C = PLOT.COL;
    const arcs = G.arcs.map(([u, v, c]) => [u, v, st.u[st.net][key(u, v)] != null ? st.u[st.net][key(u, v)] : c]);
    const run = NET.fordFulkerson(nodes, arcs, 's', 't', {rule:st.rule}), n = run.steps.length; /* the last step shows the cut */
    st.k = Math.max(0, Math.min(n, st.k));
    const fin = st.k === n, S = run.steps[Math.min(st.k, n - 1)], f = S.f;
    const onPath = i => !fin && S.hops.find(h => h.i === i);
    let edges = [];
    if(st.view === 'flow'){
      edges = arcs.map(([u, v, c], i) => { const L = G.lab[key(u, v)], sat = f[i] === c, h = onPath(i);
        return {u, v, dir:true, label:`${f[i]}/${c}`, at:L[0], off:L[1],
          color:h ? C.iterate : f[i] > 0 ? C.flow : C.ink, lcolor:h ? C.iterate : f[i] > 0 ? C.flow : C.ink,
          width:sat ? 5 : h ? 3.4 : 1.8, dash:h && !h.fwd ? '8 5' : null}; });
    } else {
      /* the residual graph: forward u - f and backward f, each drawn when
         positive. The path the next step will push is in the iterate colour. */
      const nx = !fin && run.steps[st.k + 1] ? run.steps[st.k + 1].hops : [];
      arcs.forEach(([u, v, c], i) => { const L = G.lab[key(u, v)], both = f[i] > 0 && f[i] < c, sg = Math.sign(L[1] || 1);
        const hf = nx.some(h => h.i === i && h.fwd), hb = nx.some(h => h.i === i && !h.fwd);
        if(c - f[i] > 0) edges.push({u, v, dir:true, label:String(c - f[i]), at:L[0], off:both ? -sg*(Math.abs(L[1]) + 16) : L[1], bend:both ? -18*sg : 0,
          color:hf ? C.iterate : C.constraint, lcolor:hf ? C.iterate : C.constraint, width:hf ? 3.4 : 1.8});
        if(f[i] > 0) edges.push({u:v, v:u, dir:true, label:String(f[i]), at:1 - L[0], off:both ? -sg*(Math.abs(L[1]) + 16) : -L[1], bend:both ? -18*sg : 0,
          color:hb ? C.iterate : C.constraint, lcolor:hb ? C.iterate : C.constraint, width:hb ? 3.4 : 1.8, dash:'8 5'}); });
    }
    const LY = lay(G, root);
    let cut = null;
    if(fin){ const pts = NET.outline(LY.nodes, run.reach, 46);
      const top = pts.reduce((a, p) => p[1] < a[1] ? p : a, pts[0]);
      cut = {closed:true, pts, label:`u(X,\\bar X)=${run.cap}`, at:[top[0] + 10, top[1] - 10], anchor:'start'}; }
    const svg = PLOT.graph(Object.assign(LY, {edges, cut,
      aria:(st.view === 'flow' ? 'Flow on each arc' : 'Residual graph') + ' after step ' + st.k}));
    root.querySelector('.plots').innerHTML = `<div class="plot-wrap">${svg}</div>`;
    root.querySelector('.g6-hint').innerHTML = M(st.view === 'flow'
      ? 'Each arc reads $f/u$. A thick arc is saturated, $f=u$. The augmenting path of this step is in the iterate colour, dashed where it runs against an arc.'
      : 'Solid arcs carry the forward residual $u-f$, dashed arcs the backward residual $f$. The next augmenting path is in the iterate colour.');
    root.querySelector('.g6-bar').innerHTML = stepbar(st.k, n);
    let card;
    if(st.k === 0) card = `<div class="note def"><span class="note-h">Start</span>Every arc carries $f=0$. The residual capacity of each arc is its capacity $u$.</div>`;
    else if(!fin){
      /* the residual capacity of each hop before this step's flow was added */
      const before = S.hops.map(h => h.fwd ? arcs[h.i][2] - f[h.i] + S.delta : f[h.i] + S.delta);
      card = `<div class="note def"><span class="note-h">Step ${st.k} · path $${S.path.join('\\to ')}$</span>Residual capacities $${before.join(',\\,')}$, bottleneck $\\delta=\\min=${S.delta}$. ${
        S.hops.some(h => !h.fwd) ? 'A dashed hop runs against an arc: it removes flow there. ' : ''}Value $${S.value}$.</div>`;
    }
    else card = `<div class="note ok"><span class="note-h">No augmenting path</span>Maximum flow $${run.value}$. The nodes reachable from $s$ form the set $X=\\{${run.reach.join(',\\,')}\\}$. The arcs leaving that set are saturated: $${run.cut.map(i => arcs[i][2]).join('+')}=${run.cap}$.</div>`;
    root.querySelector('.derive').innerHTML = M(card);
    /* the text twin: flow and residual capacity of every arc */
    root.querySelector('.g6-twin').innerHTML = M(`<table class="lp-table"><thead><tr><th>Arc</th><th>$u$</th><th>$f$</th><th>$u-f$</th><th>Back $f$</th></tr></thead><tbody>${
      arcs.map(([u, v, c], i) => `<tr${onPath(i) ? ' class="is-opt"' : ''}><td>$(${u},${v})$${fin && run.cut.includes(i) ? ' cut' : ''}</td><td>$${c}$</td><td>$${f[i]}$</td><td>$${c - f[i]}$</td><td>$${f[i]}$</td></tr>`).join('')
      }</tbody></table>`);
    sync(root, st, Object.fromEntries(['u1','u2','u3'].map((k, j) => [k, arcs.find(a => key(a[0], a[1]) === fk.keys[j])[2]])));
    /* the slider labels name the arcs of the network in use */
    fk.keys.forEach((a, j) => { const l = root.querySelector(`label[for="g6-u${j+1}"] .g6-ul`); if(l) l.innerHTML = T(`u_{${a}}`); });
  }
  const F6 = { gcases:F6cases, mount(root){
    const st = { k:0, net:'running', rule:'dfs', view:'flow', u:{running:{}, small:{}} };
    const uc = (j) => `<div class="ctrl"><label for="g6-u${j}">Capacity <span class="g6-ul"></span>
      <input class="lp-num" type="number" data-num="u${j}" min="1" max="12" step="1" value="1" aria-label="capacity ${j} exact value"></label>
      <input id="g6-u${j}" type="range" data-v="u${j}" min="1" max="12" step="1" value="1"></div>`;
    root.innerHTML = M(shell(`<div class="g6-segs">
        <div class="seg" role="group" aria-label="Network">${Object.entries(FK).map(([k, c]) =>
          `<button type="button" data-seg="net" data-val="${k}" aria-pressed="${k === 'running'}">${c.name}</button>`).join('')}</div>
        <div class="seg" role="group" aria-label="Path search"><button type="button" data-seg="rule" data-val="dfs" aria-pressed="true">Depth first</button><button type="button" data-seg="rule" data-val="bfs" aria-pressed="false">Breadth first</button></div>
        <div class="seg" role="group" aria-label="View"><button type="button" data-seg="view" data-val="flow" aria-pressed="true">Flow</button><button type="button" data-seg="view" data-val="res" aria-pressed="false">Residual</button></div></div>`,
      uc(1) + uc(2) + uc(3)));
    wire(root, st, (k, v) => { const j = +k.slice(1) - 1; st.u[st.net][FK[st.net].keys[j]] = clamp(v); }, r => F6draw(r, st));
  }};

  return { D6, P6, F6 };
})());
