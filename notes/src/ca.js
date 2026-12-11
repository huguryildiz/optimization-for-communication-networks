/* Course notes — Appendix A.

   The rules and results the course carries forward, and nothing else: one
   table a topic, in course order, each row a short question and its answer
   in the notation of the course. Each row names the chapter that develops
   it. No derivations.

   `editions.js` slices this file at the APPENDIX heading and makes it Part 2
   of the Formula and Notation Reference, so the appendix and that part are one
   source rather than two copies to keep in step. */
(function(){

window.CA = [

{t:'h1', num:'APPENDIX A', text:'Summary of formulas'},
{t:'p', lead:true, text:'The rules and results the course carries forward, in course order and without derivations.'},

/* ---------------------------------------------------------------- A.1 --- */
{t:'h2', num:'A.1', text:'Linear programs and their forms'},
{t:'p', text:'A linear program has $n$ decision variables and $m$ constraints. The canonical form is the one the simplex method starts from.'},
{t:'eqbox', cap:'Canonical form', tex:'\\max\\; z=\\mathbf{c}^{\\mathsf T}\\mathbf{x}\\quad\\text{subject to}\\quad A\\mathbf{x}\\le\\mathbf{b},\\;\\; \\mathbf{x}\\ge\\mathbf{0},\\;\\; \\mathbf{b}\\ge\\mathbf{0}',
 after:'With $\\mathbf{b}\\ge\\mathbf{0}$ the origin $\\mathbf{x}=\\mathbf{0}$ is feasible, so the simplex method can start there.'},
{t:'eqbox', cap:'Equality form with slack variables', tex:'\\sum_{j=1}^{n}a_{ij}x_j+s_i=b_i,\\qquad s_i\\ge0,\\qquad i=1,\\dots,m',
 after:'The slack $s_i$ is the unused part of the limit $b_i$. It is zero exactly when constraint $i$ holds with equality.'},
{t:'table', cap:'Converting a linear program to canonical form.', short:'Conversions to canonical form.', head:['Question','Result','Chapter'], rows:[
 ['How is a minimization written as a maximization?','$\\min z=\\mathbf{c}^{\\mathsf T}\\mathbf{x}$ becomes $\\max\\,(-z)=-\\mathbf{c}^{\\mathsf T}\\mathbf{x}$. The optimal $\\mathbf{x}$ is the same, and $z^{*}$ is the negative of the maximum.','4'],
 ['What is done with a negative right-hand side?','Multiply the constraint by $-1$. The inequality turns over: $\\le$ becomes $\\ge$, and $\\ge$ becomes $\\le$.','4'],
 ['What does a $\\le$ constraint receive?','A slack variable added: $\\mathbf{a}_i^{\\mathsf T}\\mathbf{x}+s_i=b_i$, $s_i\\ge0$.','3'],
 ['What does a $\\ge$ constraint receive?','A surplus variable subtracted and an artificial variable added: $\\mathbf{a}_i^{\\mathsf T}\\mathbf{x}-s_i+a_i=b_i$.','4'],
 ['What does an equality constraint receive?','An artificial variable only: $\\mathbf{a}_i^{\\mathsf T}\\mathbf{x}+a_i=b_i$.','4'],
 ['Where is a linear optimum found?','At a corner point of the feasible region, if the model has an optimum. When the objective is parallel to a face, every point of that face is optimal.','2']
]},

/* ---------------------------------------------------------------- A.2 --- */
{t:'h2', num:'A.2', text:'The simplex tableau'},
{t:'p', text:'The tableau holds the objective row $z-\\mathbf{c}^{\\mathsf T}\\mathbf{x}=0$ and one row for each equality constraint. The entries of the objective row are the reduced costs $\\bar c_j$.'},
{t:'eqbox', cap:'Minimum-ratio test for the entering column $k$', tex:'\\theta=\\min_{i\\,:\\,a_{ik}>0}\\;\\frac{b_i}{a_{ik}}',
 after:'Here $b_i$ is the right-hand side of row $i$ in the current tableau. The row that gives the minimum is the pivot row, and its basic variable leaves.'},
{t:'table', cap:'The rules of the simplex tableau for a maximization.', short:'Simplex tableau rules.', head:['Question','Result','Chapter'], rows:[
 ['How many variables are nonbasic?','The degrees of freedom: the number of variables minus the number of independent equations. Nonbasic variables are held at $0$.','3'],
 ['When is a tableau in proper form?','Each row has exactly one basic variable. Its coefficient is $1$, and every other entry of its column is $0$.','3'],
 ['Which variable enters?','The nonbasic variable with the most negative entry in the objective row. A tie may be broken either way.','3'],
 ['Which rows take part in the ratio test?','Only rows with a positive entry in the pivot column. A row with a zero or negative entry does not limit the entering variable.','3'],
 ['What does the pivot do?','It divides the pivot row by the pivot element. Then it subtracts multiples of that row from every other row, the objective row included, until the pivot column is a unit column.','3'],
 ['When is the tableau optimal?','When no entry of the objective row is negative. The basic variables are read from the right-hand side, and $z^{*}$ from the objective row.','3'],
 ['When is the model unbounded?','When the entering column has no positive entry. Then $z$ grows without limit along that direction.','3'],
 ['What does a tie in the ratio test mean?','The next solution is degenerate: a basic variable takes the value $0$. Degeneracy can make the method cycle unless an anti-cycling rule is used.','3'],
 ['How do multiple optima show in the final tableau?','A nonbasic variable has a reduced cost of $0$. Entering it changes the solution but not $z^{*}$.','3']
]},

/* ---------------------------------------------------------------- A.3 --- */
{t:'h2', num:'A.3', text:'Phase I and the Big-M method'},
{t:'p', text:'An artificial variable gives a $\\ge$ or an equality constraint a starting basic variable. A solution of the original model needs every artificial variable at $0$.'},
{t:'eqbox', cap:'Phase I objective', tex:'\\min\\; W=\\sum_{i}a_i\\qquad\\Longleftrightarrow\\qquad \\max\\;(-W)',
 after:'The sum runs over the artificial variables. $W=0$ exactly when every artificial variable is zero.'},
{t:'eqbox', cap:'Big-M objective for a maximization', tex:'\\max\\; z=\\mathbf{c}^{\\mathsf T}\\mathbf{x}-M\\sum_{i}a_i',
 after:'$M$ stays a symbol that is larger than any other number in the problem. Reduced costs are compared by their $M$ parts first.'},
{t:'table', cap:'The rules of Phase I and of the Big-M method.', short:'Phase I and Big-M rules.', head:['Question','Result','Chapter'], rows:[
 ['How is the first Phase I tableau made proper?','Subtract every row that holds an artificial variable from the Phase I objective row. Each artificial column then has a $0$ in that row.','4'],
 ['When does Phase I show a feasible model?','When it ends with $W^{*}=0$. The current basis is then a feasible corner of the original model.','4'],
 ['When does Phase I show an infeasible model?','When it ends with $W^{*}>0$. No point satisfies every original constraint, so Phase II does not start.','4'],
 ['What happens between Phase I and Phase II?','The Phase I objective row and the artificial columns are removed. The original objective row, updated through Phase I, continues the simplex method.','4'],
 ['How is the Big-M tableau made proper?','Subtract $M$ times every row that holds an artificial variable from the objective row, so each artificial column has a $0$ there.','4'],
 ['When does the Big-M method show an infeasible model?','When the final tableau still has an artificial variable at a positive value.','4']
]},

/* ---------------------------------------------------------------- A.4 --- */
{t:'h2', num:'A.4', text:'Branch and bound'},
{t:'p', text:'Branch and bound searches a tree of subproblems. The <b>incumbent</b> is the best feasible integer solution found so far, with value $\\hat z$.'},
{t:'eqbox', cap:'Dakin branching on a fractional value $x_j=v$', tex:'x_j\\le\\lfloor v\\rfloor\\qquad\\text{or}\\qquad x_j\\ge\\lceil v\\rceil',
 after:'Each branch adds one bound to the parent subproblem. No integer point is lost, because no integer lies strictly between $\\lfloor v\\rfloor$ and $\\lceil v\\rceil$.'},
{t:'table', cap:'The rules of branch and bound.', short:'Branch-and-bound rules.', head:['Question','Result','Chapter'], rows:[
 ['What is a valid bound?','An optimistic one: no solution below the node is better. For a maximization it is an upper bound, for a minimization a lower bound.','5'],
 ['Where does the bound of a Dakin node come from?','From its linear relaxation, $z_{\\mathrm{LP}}$: the same subproblem with the integer requirement dropped.','5'],
 ['When is a node pruned as infeasible?','When its subproblem has no feasible point, or no completion of its fixed variables can satisfy a constraint.','5'],
 ['When is a node pruned by its bound?','When its bound is no better than $\\hat z$: $z_{\\mathrm{LP}}\\le\\hat z$ for a maximization, $z_{\\mathrm{LP}}\\ge\\hat z$ for a minimization.','5'],
 ['When is a node fathomed?','When its relaxed solution is feasible for the original model. It becomes the incumbent if it is better than $\\hat z$, and is not branched further.','5'],
 ['When does the search stop?','When no unexplored node remains. The incumbent is then optimal.','5'],
 ['What form does the Balas method need?','$\\min\\sum_j c_jx_j$ with $c_j\\ge0$, every constraint of the form $\\sum_j a_{ij}x_j\\ge b_i$, $x_j\\in\\{0,1\\}$, and the variables ordered so that $c_1\\le c_2\\le\\dots\\le c_n$.','5'],
 ['How does the Balas method bound a node?','Branch $x_k=1$: the cost of the variables fixed at $1$. Branch $x_k=0$: that cost plus the cost of the cheapest free variable.','5']
]},
{t:'table', cap:'Binary variables in mixed-integer models, with $y\\in\\{0,1\\}$ and $M$ an upper bound on the expression it relaxes.', short:'Binary-variable models.', head:['Question','Result','Chapter'], rows:[
 ['How is a fixed cost $K$ charged only when $x>0$?','Add $Ky$ to the cost and the constraint $x-My\\le0$.','5'],
 ['How is one of two constraints enforced?','$f_1(\\mathbf{x})\\le b_1+My$ and $f_2(\\mathbf{x})\\le b_2+M(1-y)$.','5'],
 ['How are $k$ of $N$ constraints enforced?','With $\\sum_{i=1}^{N}y_i=N-k$, require $f_i(\\mathbf{x})\\le b_i+My_i$ for each $i$.','5'],
 ['How is $d=d_1\\text{ AND }d_2$ written?','$d\\le d_1$, $d\\le d_2$, $d\\ge d_1+d_2-1$.','5'],
 ['How is $d=d_1\\text{ OR }d_2$ written?','$d\\ge d_1$, $d\\ge d_2$, $d\\le d_1+d_2$.','5']
]},

/* ---------------------------------------------------------------- A.5 --- */
{t:'h2', num:'A.5', text:'Network flows'},
{t:'p', text:'A network is a directed graph $G=(V,E)$. The flow on arc $(i,j)$ is $f_{ij}$, its capacity $u_{ij}$, and its unit cost $c_{ij}$. The net supply of node $i$ is $b_i$.'},
{t:'eqbox', cap:'Flow conservation at node $i$', tex:'\\sum_{(i,j)\\in E}f_{ij}-\\sum_{(j,i)\\in E}f_{ji}=b_i\\qquad\\text{for every } i\\in V',
 after:'Flow out minus flow in equals the net supply: $b_i>0$ at a source, $b_i<0$ at a sink, and $b_i=0$ at a transshipment node.'},
{t:'eqbox', cap:'Minimum-cost flow', tex:'\\min\\sum_{(i,j)\\in E}c_{ij}f_{ij}\\quad\\text{subject to conservation and}\\quad 0\\le f_{ij}\\le u_{ij}'},
{t:'eqbox', cap:'Max-flow min-cut theorem', tex:'\\max\\;(\\text{flow value from } s \\text{ to } t)=\\min_{(S,T)}\\;\\sum_{i\\in S,\\;j\\in T}u_{ij}',
 after:'A cut $(S,T)$ splits $V$ with $s\\in S$ and $t\\in T$. Its value adds the capacities of the arcs from $S$ to $T$ only.'},
{t:'table', cap:'The rules of the augmenting-path method and of network linear programs.', short:'Network-flow rules.', head:['Question','Result','Chapter'], rows:[
 ['What is an augmenting path?','A path from $s$ to $t$ on which every arc has a positive residual capacity.','6'],
 ['How much flow does a path add?','Its bottleneck $\\delta$: the smallest residual capacity on the path.','6'],
 ['How is the residual network updated?','On each arc of the path the forward residual capacity falls by $\\delta$, and the backward one rises by $\\delta$.','6'],
 ['When is the flow maximum?','When no augmenting path from $s$ to $t$ remains.','6'],
 ['How is a minimum cut read from the final residual network?','$S$ is the set of nodes still reachable from $s$. The arcs from $S$ to $T$ are saturated, and their capacities add to the maximum flow.','6'],
 ['When is the linear optimum of a network model integral?','When the supplies, demands and capacities are integers. Total unimodularity of the constraint matrix gives this. A side constraint added to the model can remove the guarantee.','7']
]}

];
})();
