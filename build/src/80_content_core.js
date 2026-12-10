/* ==========================================================================
   COURSE CONTENT — the shared constants every other content file reads.

   This file holds what is true of the course as a whole: its identity, the
   module list the contents rail filters on, the notation glossary, the
   conventions fixed for the whole artifact, and the mark that tells this
   course's chapter numbers apart from the reference book's.

   Addresses and book anchors are not here. They are declared once in
   `89_sections.js` and derived onto the scenes at load time.
   ========================================================================== */
const CONTENT = {

  META: {
    course:'Optimization for Communication Networks',
    title:'Optimization for Communication Networks',
    version:'0.1',
    language:'Academic English',
    /* Stated once on the page, in the scene where each is first needed, and
       repeated here so the conventions panel can show them. */
    conventions:{
      form:'\\text{Canonical form: } \\max\\; \\mathbf{c}^{\\mathsf T}\\mathbf{x}\\ \\text{ s.t. }\\ A\\mathbf{x}\\le\\mathbf{b},\\ \\mathbf{x}\\ge\\mathbf{0}',
      sign:'\\text{Decision variables are non-negative unless a bound says otherwise.}',
      tableau:'In a simplex tableau the objective row holds the reduced costs. For a maximization, the solution is optimal when no entry of that row is negative.',
      graph:'A graph is written $G=(V,E)$. An arc $(i,j)$ is directed from $i$ to $j$; an edge $\\{i,j\\}$ has no direction.'
    }
  },

  MODULES: [
    { id:'M0', title:'Why Optimize a Network?' },
    { id:'M1', title:'Introduction to Optimization' },
    { id:'M2', title:'Linear Programming and the Graphical Method' },
    { id:'M3', title:'The Simplex Method' },
    { id:'M4', title:'Solving General Linear Programs' },
    { id:'M5', title:'Integer, Binary and Mixed-Integer Programming' },
    { id:'M6', title:'Graphs and Network Algorithms' },
    { id:'M7', title:'Network Flow Programming' },
    { id:'M8', title:'Optimization in Wireless Networks' }
  ],

  /* ---- the reference-book mark ----
     The reference book is linked, never copied: no title, sentence, figure or
     worked example is taken from it. An anchor only says where the same
     material is developed at length. */
  BOOKMARK:'PO',
  BOOKREF:'Chinneck, <i>Practical Optimization: A Gentle Introduction</i>',

  /* The mark on screen is an open book, drawn once as inline SVG in
     `currentColor`, because the artifact is one offline file. */
  BOOKICON:
    '<svg class="ebicon" viewBox="0 0 16 16" width="11" height="11" aria-hidden="true" focusable="false">'
  + '<path d="M8 4.4C7.2 3.5 6 3 4.6 3H2v9.1h2.6c1.4 0 2.6.5 3.4 1.4" '
  + 'fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>'
  + '<path d="M8 4.4C8.8 3.5 10 3 11.4 3H14v9.1h-2.6c-1.4 0-2.6.5-3.4 1.4" '
  + 'fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>'
  + '<path d="M8 4.4v9.1" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>'
  + '</svg>',

  /* ---- notation glossary; every symbol defined once, linked from prose ----
     `go` names the scene where the symbol is introduced. An entry with no `go`
     is one whose scene is not written yet. */
  GLOSS: {
    /* Linear programming */
    x:{ s:'\\mathbf{x},\\;x_j', d:'The vector of decision variables and its $j$-th entry: the quantities the model is free to choose.', go:'m2-variables' },
    c:{ s:'\\mathbf{c},\\;c_j', d:'Objective coefficients. The objective is $z=\\mathbf{c}^{\\mathsf T}\\mathbf{x}$.', go:'m2-objective' },
    A:{ s:'A,\\;\\mathbf{b}', d:'Constraint matrix and right-hand side: $m$ constraints on $n$ variables, $A\\mathbf{x}\\le\\mathbf{b}$.', go:'m2-standard-ex' },
    z:{ s:'z,\\;z^{*}', d:'Objective value, and its optimal value.', go:'m2-objective' },
    s:{ s:'s_i', d:'Slack variable of the $i$-th $\\le$ constraint, $s_i=b_i-\\mathbf{a}_i^{\\mathsf T}\\mathbf{x}\\ge 0$.', go:'m3-slack' },
    /* Simplex */
    B:{ s:'B,\\;N', d:'The index sets of basic and nonbasic variables. Nonbasic variables are held at zero.', go:'m3-basic' },
    rc:{ s:'\\bar c_j', d:'Reduced cost of variable $j$: its entry in row $0$ of the tableau. Each unit of $x_j$ brought in changes $z$ by $-\\bar c_j$, so in a maximization a negative entry can raise $z$.', go:'m3-tableau' },
    theta:{ s:'\\theta', d:'Step of a pivot: the smallest ratio $b_i/a_{iq}$ over the rows with a positive entry in the entering column $q$.', go:'m3-mrt' },
    a:{ s:'a_i', d:'Artificial variable of constraint $i$, used by Phase I and by the Big-M method.', go:'m4-artificial' },
    W:{ s:'W', d:'Phase I objective: the sum of the artificial variables. Phase I maximizes $-W$, and $W^{*}=0$ means a feasible corner exists.', go:'m4-phase1' },
    M:{ s:'M', d:'In the Big-M method, a penalty larger than any other number in the problem. Kept symbolic in this course.', go:'m4-bigm' },
    /* Integer programming */
    y:{ s:'y_j\\in\\{0,1\\}', d:'A binary decision variable: a yes-or-no choice.', go:'m5-integer' },
    zLP:{ s:'z_{\\mathrm{LP}},\\;\\hat z', d:'Bound from the linear relaxation at a node, and the value of the incumbent (best integer solution found so far).', go:'m5-relax' },
    Mi:{ s:'M_i', d:'In MIP modeling, a number that switches row $i$ off when its binary is $1$: the largest left side over the variable bounds minus $b_i$. Unlike the Big-M penalty it is a computed number.', go:'m5-eitheror' },
    /* Graphs and flows */
    G:{ s:'G=(V,E)', d:'A graph with node set $V$ and edge or arc set $E$.', go:'m6-graph' },
    w:{ s:'w_{ij}', d:'Weight of edge $\\{i,j\\}$ or arc $(i,j)$: a length, delay or cost.', go:'m6-sp' },
    dlab:{ s:'d_j', d:'Dijkstra label of node $j$: the length of the shortest route from the origin found so far. Final once the node is permanent.', go:'m6-dijkstra' },
    r:{ s:'r_{ij}', d:'Residual capacity of $(i,j)$: $u_{ij}-f_{ij}$ on the arc itself, and $f_{ij}$ on its backward arc $(j,i)$.', go:'m6-residual' },
    delta:{ s:'\\delta', d:'Bottleneck of an augmenting path: the smallest residual capacity on it.', go:'m6-ff' },
    cutX:{ s:'u(X,\\bar X)', d:'Capacity of a cut: the total capacity of the arcs from the set $X$, which holds $s$, to its complement $\\bar X$, which holds $t$.', go:'m6-cut' },
    f:{ s:'f_{ij}', d:'Flow on arc $(i,j)$, between the lower bound $\\ell_{ij}$ and the capacity $u_{ij}$.', go:'m7-mcf' },
    u:{ s:'u_{ij},\\;c_{ij}', d:'Capacity and unit cost of arc $(i,j)$.', go:'m7-bounds' },
    bnode:{ s:'b_i', d:'Net supply at node $i$: positive at a source, negative at a sink, zero at a transshipment node.', go:'m7-balance' },
    /* Dynamic programming */
    fdp:{ s:'f(i)', d:'In dynamic programming, the least cost from node or state $i$ to the end: $f(i)=\\min_j\\{c_{ij}+f(j)\\}$.', go:'m1-dp' },
    /* Wireless networks */
    E:{ s:'E_i', d:'Energy node $i$ spends in a round: the send cost on its arcs out plus the receive cost on its arcs in. The sink spends nothing.', go:'m8-node-energy' },
    etx:{ s:'e^{\\text{tx}}(d),\\;e^{\\text{rx}}', d:'Energy to send one packet over distance $d$, $e^{\\text{tx}}(d)=e_{\\text{el}}+\\varepsilon d^{\\alpha}$, and to receive one, $e^{\\text{rx}}=e_{\\text{el}}$.', go:'m8-energy' },
    alpha:{ s:'\\alpha', d:'Path-loss exponent: the transmit energy grows with $d^{\\alpha}$, $2\\le\\alpha\\le4$.', go:'m8-energy' },
    Emax:{ s:'E,\\;E^{*}', d:'In the min-max model, the variable that bounds every $E_i$, and its least value.', go:'m8-minmax' },
    E0:{ s:'E_0', d:'Battery of a node in the lifetime model, or its energy budget a round in the throughput and hop-count models.', go:'m8-life' },
    T:{ s:'T,\\;T^{*}', d:'Lifetime: the number of rounds until the first battery is empty. With equal batteries $T^{*}=E_0/E^{*}$.', go:'m8-life-lp' },
    lam:{ s:'\\lambda', d:'Common rate at which every node delivers packets a round, $0\\le\\lambda\\le1$.', go:'m8-thr' }
  },

  /* ---- practice questions: open-ended, in the form they are asked in ----
     DRILL holds the questions themselves, one flat array populated by the
     module drill files. DRILLTYPES holds, per module, the recurring question
     types those questions are drawn from. */
  DRILL: [],
  DRILLTYPES: {}
};
