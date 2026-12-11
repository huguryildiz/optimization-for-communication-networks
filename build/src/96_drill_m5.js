/* ==========================================================================
   Practice questions — Module 5.

   Fourteen open-ended questions on integer and binary programs. Each is a
   statement and four lettered parts whose point weights sum to 25, and each
   worked solution follows Given, Find, Method, Solution, Check.

   Three question types: Dakin branch and bound by hand (the LP of every node
   solved graphically and stated), Balas enumeration with the reason every
   node ends, and MIP formulations with binary variables. A search tree is
   drawn as the solution figure and given again as a table in the solution.
   Every statement and number is written for the site. Every number a
   question or a solution states is recomputed in verify/drills_m5.py: the
   trees node by node by an independent implementation of the taught rules,
   the models by HiGHS.
   ========================================================================== */
(function(){

/* ---- models and checks ------------------------------------------------- */
const L = (a, rel, b) => ({a, rel, b});
const MAX = (c, ...cons) => ({sense:'max', c, cons});
const MIN = (c, ...cons) => ({sense:'min', c, cons});
const INT = (int, m) => Object.assign(m, {int});

/* ---- numbers and small TeX pieces ------------------------------------- */
const fr = s => { const t = String(s).split('/'); return t.length > 1 ? +t[0]/+t[1] : +t[0]; };
const XN = j => `x_${j+1}`;
const brT = b => `${XN(b[0])}${b[1] === '<=' ? '\\le' : '\\ge'}${b[2]}`;
/* a row a.x rel b as TeX: 4x_1+4x_2\le34 */
const rowT = c => c.a.map((v, j) => v === 0 ? '' : `${v < 0 ? '-' : '+'}${Math.abs(v) === 1 ? '' : Math.abs(v)}${XN(j)}`)
  .join('').replace(/^\+/, '') + (c.rel === '<=' ? '\\le' : c.rel === '>=' ? '\\ge' : '=') + c.b;
const lin = c => c.map((v, j) => v === 0 ? '' : `${v < 0 ? '-' : '+'}${Math.abs(v) === 1 ? '' : Math.abs(v)}${XN(j)}`).join('').replace(/^\+/, '');
/* a table: the first column is the row head */
const tab = (head, rows, label) => `<div class="tab-scroll" role="region" aria-label="${label}" tabindex="0"><table class="tableau sm m5-tab"><thead><tr>${
  head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${
  rows.map(r => `<tr>${r.map((c, i) => i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;

/* ======================================================================
   Dakin trees. A node in solve order: id, parent p, the bound br added
   ([variable, '<=' or '>=', value]), z and x of its LP (null when empty),
   pr how it ends (integral, bound, infeasible) and v the branching variable.
   ====================================================================== */
/* the bounds a node carries: every branch on the path from the root */
function bounds(T, n){
  const lb = [0, 0], ub = [Infinity, Infinity];
  for(let m = n; m && m.br; m = T[m.p]){
    const [j, d, v] = m.br;
    if(d === '<=') ub[j] = Math.min(ub[j], v); else lb[j] = Math.max(lb[j], v);
  }
  return {lb, ub};
}
/* the incumbent before node k: the best integral node solved earlier */
const incBefore = (T, k, sense) => T.filter(n => n.id < k && n.pr === 'integral')
  .reduce((a, n) => a === null || (sense === 'max' ? fr(n.z) > fr(a.z) : fr(n.z) < fr(a.z)) ? n : a, null);
/* one line of the hand solution of node n: how its LP optimum follows */
function dkLine(M, T, n){
  const {lb, ub} = bounds(T, n);
  const head = n.br ? `${n.id}\\ (${brT(n.br)})` : `${n.id}\\ (\\text{root})`;
  if(n.z == null){
    /* empty: one row cannot be met at the best corner of the bounds */
    for(const c of M.cons){
      const p = c.rel === '<=' ? lb : ub;
      if(!p.every(Number.isFinite)) continue;
      const v = c.a[0]*p[0] + c.a[1]*p[1];
      if(c.rel === '<=' ? v > c.b : v < c.b)
        return `${head}:&\\ ${c.a[0]}(${p[0]})+${c.a[1]}(${p[1]})=${v}${c.rel === '<=' ? '>' : '<'}${c.b},\\ \\text{empty}`;
    }
  }
  const x = n.x.map(fr);
  if(!n.br) return `${head}:&\\ (${n.x.join(',')}),\\ z=${n.z}\\ \\text{from (a)}`;
  /* a coordinate held by a bound, the other read from a tight row */
  const j = [0, 1].find(i => x[i] === lb[i] || x[i] === ub[i]), k = 1 - j;
  const row = M.cons.find(c => Math.abs(c.a[0]*x[0] + c.a[1]*x[1] - c.b) < 1e-9 && c.a[k] !== 0);
  let how;
  if(row){
    const rest = row.b - row.a[j]*x[j];
    how = `${XN(j)}=${n.x[j]},\\ ${XN(k)}=${row.a[k] === 1 ? `${row.b}-${row.a[j]*x[j]}` : `(${row.b}-${row.a[j]*x[j]})/${row.a[k]}`}=${n.x[k]}`;
    if(rest === row.b) how = `${XN(j)}=${n.x[j]},\\ ${XN(k)}=${row.a[k] === 1 ? row.b : `${row.b}/${row.a[k]}`}=${n.x[k]}`;
  } else how = `${XN(0)}=${n.x[0]},\\ ${XN(1)}=${n.x[1]}`;
  return `${head}:&\\ ${how},\\ z=${M.c[0]}(${n.x[0]})+${M.c[1]}(${n.x[1]})=${n.z}`;
}
const dkSteps = (M, T) => `$$\\begin{aligned}${T.map(n => dkLine(M, T, n)).join('\\\\')}\\end{aligned}$$`;
/* how a node ends, as the table and the figure say it */
function dkRes(T, n, sense){
  if(n.v != null) return `branch on $${XN(n.v)}$`;
  if(n.pr === 'integral') return `integral: incumbent $${n.z}$`;
  if(n.pr === 'infeasible') return 'empty';
  const inc = incBefore(T, n.id, sense);
  return `bound: $${n.z}${sense === 'max' ? '\\le' : '\\ge'}${inc.z}$`;
}
const dkTab = (T, sense) => tab(['Node', 'Parent', 'Added', 'LP optimum', '$z$', 'Result'], T.map(n => [
  `$${n.id}$`, n.p == null ? '–' : `$${n.p}$`, n.br ? `$${brT(n.br)}$` : '–',
  n.x ? `$(${n.x.join(',\\,')})$` : 'none', n.z == null ? '–' : `$${n.z}$`, dkRes(T, n, sense)]), 'Branch-and-bound nodes in the order they are solved');
/* the tree as a figure: the incumbent starred, pruned nodes crossed */
function dkFig(T, sense, o = {}){
  const best = T.filter(n => n.pr === 'integral').reduce((a, n) => a === null || (sense === 'max' ? fr(n.z) > fr(a.z) : fr(n.z) < fr(a.z)) ? n : a, null);
  const depth = n => n.p == null ? 0 : 1 + depth(T[n.p]);
  const D = Math.max(...T.map(depth));
  return PLOT.tree({w:o.w || 640, h:o.h || 150 + 130*D, bw:112, bh:56, nodes:T.map(n => ({id:n.id, parent:n.p,
    lines:n.z == null ? [`${n.id}:\\ \\text{empty}`] : [`${n.id}:\\ z=${n.z}`, `(${n.x.join(',\\,')})`],
    edge:n.br ? brT(n.br) : null, pruned:!!n.pr && n !== best, star:n === best,
    reason:n.pr === 'bound' ? `${n.z}${sense === 'max' ? '\\le' : '\\ge'}${incBefore(T, n.id, sense).z}` : n.pr === 'infeasible' ? '\\text{empty}'
      : n.pr === 'integral' && n !== best ? '\\text{integral}' : null})), aria:'Branch-and-bound tree of the solution'});
}

/* ======================================================================
   Balas trees, in the order the nodes are created: fix (values of
   x_1..x_N), prop (the proposed completion), bd (its cost, the bound), br
   (rows the proposal breaks, 1-based), st (bud, feasible, impossible with
   imp the row, or bound).
   ====================================================================== */
const bits = s => s.split('').map(Number);
const blFix = f => f ? `(${f.split('').join(',')})` : '\\text{root}';
const blInc = (T, k) => T.filter(n => n.id < k && n.st === 'feasible').reduce((a, n) => a && a.bd <= n.bd ? a : n, null);
const blRes = (T, n) => n.st === 'bud' ? 'branch' : n.st === 'feasible' ? `feasible: incumbent $${n.bd}$`
  : n.st === 'bound' ? `bound: $${n.bd}\\ge${blInc(T, n.id).bd}$` : `impossible: row $${n.imp}$`;
const blRows = (B, prop) => B.A.map(a => a.reduce((s, v, j) => s + v*prop[j], 0));
const blTab = (B, T) => tab(['Node', 'Fixed', 'Proposal', 'Cost', 'Rows at the proposal', 'Result'], T.map(n => [
  `$${n.id}$`, `$${blFix(n.fix)}$`, `$(${n.prop.split('').join(',')})$`, `$${n.bd}$`,
  `$(${blRows(B, bits(n.prop)).join(',')})$`, blRes(T, n)]), 'Nodes of the Balas search in the order they are created');
/* the impossibility test of every impossible node, one line each */
function blImp(B, T){
  const lines = T.filter(n => n.st === 'impossible').map(n => {
    const f = bits(n.fix), i = n.imp - 1, a = B.A[i], N = f.length;
    const fixed = a.slice(0, N).reduce((s, v, j) => s + v*f[j], 0);
    const free = a.slice(N).map(v => Math.max(v, 0));
    const top = fixed + free.reduce((s, v) => s + v, 0);
    return `${n.id}\\ ${blFix(n.fix)},\\ \\text{row }${n.imp}:&\\ ${fixed}+${free.join('+')}=${top}<${B.b[i]}`;
  });
  return `$$\\begin{aligned}${lines.join('\\\\')}\\end{aligned}$$`;
}
function blFig(T, o = {}){
  const fin = T.filter(n => n.st === 'feasible').reduce((a, n) => a && a.bd <= n.bd ? a : n, null);
  const depth = n => n.p == null ? 0 : 1 + depth(T[n.p]);
  const D = Math.max(...T.map(depth));
  return PLOT.tree({w:o.w || 640, h:o.h || 150 + 130*D, bw:86, bh:56, nodes:T.map(n => ({id:n.id, parent:n.p,
    lines:[blFix(n.fix), `b=${n.bd}`], edge:n.p == null ? null : `x_${n.fix.length}=${n.fix.slice(-1)}`,
    pruned:n.st !== 'bud' && n !== fin, star:n === fin,
    reason:n.st === 'impossible' ? `\\text{row }${n.imp}` : n.st === 'bound' ? `${n.bd}\\ge${blInc(T, n.id).bd}`
      : n.st === 'feasible' && n !== fin ? '\\text{feasible}' : null})), aria:'Balas search tree of the solution'});
}
/* a Balas program as a check model */
const BM = B => ({sense:'min', c:B.c, cons:B.A.map((a, i) => ({a, rel:'>=', b:B.b[i]})), bin:true});
const blStem = B => `$\\min z=${lin(B.c)}$ subject to ${B.A.map((a, i) => `$${rowT({a, rel:'>=', b:B.b[i]})}$`).join(', ')}, $x_j\\in\\{0,1\\}$`;

/* ---- the question types --------------------------------------------- */
CONTENT.DRILLTYPES.M5 = [
  { k:'dakin', name:'Dakin branch and bound by hand',
    asks:'A two-variable integer program is given. Solve the relaxation at every node graphically, branch, bound and prune, and draw the tree.',
    method:['Solve the root relaxation from the two lines that meet at the optimal corner.',
            'Branch on the first fractional variable $v$: $x_j\\le\\lfloor v\\rfloor$ or $x_j\\ge\\lceil v\\rceil$. Each child is again an LP.',
            'Prune a node that is empty, or whose $z$ is not better than the incumbent. An integral node gives a new incumbent.'],
    go:'m5-ex-dakin' },
  { k:'balas', name:'Balas implicit enumeration',
    asks:'A binary program is given. Bring it into Balas form, run the additive algorithm, and state why each node ends.',
    method:['Balas form: minimize, every row $\\ge$, every cost $c_j\\ge0$, costs in non-decreasing order.',
            'A $1$-child costs the sum of its ones. A $0$-child also pays $c_{N+1}$, because $x_{N+1}=1$ is proposed.',
            'Tests in order: bound, feasible proposal, impossible row. Depth-first. The smaller bound goes first.'],
    go:'m5-ex-balas' },
  { k:'model', name:'MIP formulation with binary variables',
    asks:'A network decision with set-up costs, alternative modes, discrete levels or logic is described. Write it with binaries and solve the small case.',
    method:['Name every binary and say what its values mean.',
            'Switch a row off with $M$ times a binary. Take $M$ from the bounds: the largest left side minus $b$.',
            'With few binaries, solve the model by listing their values. Each choice leaves a small LP.'],
    go:'m5-eitheror' }
];

/* ======================================================================
   The data of the Dakin questions. Trees from the reference solver.
   ====================================================================== */
const Q1 = MAX([8,5], L([4,4],'<=',34), L([3,1],'<=',22));
const Q1D = [
  {id:0, p:null, br:null, z:'62.75', x:['6.75','1.75'], v:0},
  {id:1, p:0, br:[0,'<=',6], z:'60.5', x:['6','2.5'], v:1},
  {id:2, p:1, br:[1,'<=',2], z:'58', x:['6','2'], pr:'integral'},
  {id:3, p:1, br:[1,'>=',3], z:'59', x:['5.5','3'], v:0},
  {id:4, p:3, br:[0,'<=',5], z:'57.5', x:['5','3.5'], pr:'bound'},
  {id:5, p:3, br:[0,'>=',6], z:null, x:null, pr:'infeasible'},
  {id:6, p:0, br:[0,'>=',7], z:'61', x:['7','1'], pr:'integral'}];
const Q1B = [
  {id:0, p:null, br:null, z:'62.75', x:['6.75','1.75'], v:0},
  {id:1, p:0, br:[0,'<=',6], z:'60.5', x:['6','2.5'], v:1},
  {id:2, p:0, br:[0,'>=',7], z:'61', x:['7','1'], pr:'integral'},
  {id:3, p:1, br:[1,'<=',2], z:'58', x:['6','2'], pr:'bound'},
  {id:4, p:1, br:[1,'>=',3], z:'59', x:['5.5','3'], pr:'bound'}];
const Q1M = [
  {id:0, p:null, br:null, z:'62.75', x:['6.75','1.75'], v:0},
  {id:1, p:0, br:[0,'<=',6], z:'60.5', x:['6','2.5'], pr:'integral'},
  {id:2, p:0, br:[0,'>=',7], z:'61', x:['7','1'], pr:'integral'}];

const Q2 = MAX([3,2], L([4,8],'<=',26), L([6,2],'<=',14));
const Q2D = [
  {id:0, p:null, br:null, z:'9.5', x:['1.5','2.5'], v:0},
  {id:1, p:0, br:[0,'<=',1], z:'8.5', x:['1','2.75'], v:1},
  {id:2, p:1, br:[1,'<=',2], z:'7', x:['1','2'], pr:'integral'},
  {id:3, p:1, br:[1,'>=',3], z:'7.5', x:['0.5','3'], v:0},
  {id:4, p:3, br:[0,'<=',0], z:'6.5', x:['0','3.25'], pr:'bound'},
  {id:5, p:3, br:[0,'>=',1], z:null, x:null, pr:'infeasible'},
  {id:6, p:0, br:[0,'>=',2], z:'8', x:['2','1'], pr:'integral'}];
const Q2B = [
  {id:0, p:null, br:null, z:'9.5', x:['1.5','2.5'], v:0},
  {id:1, p:0, br:[0,'<=',1], z:'8.5', x:['1','2.75'], v:1},
  {id:2, p:0, br:[0,'>=',2], z:'8', x:['2','1'], pr:'integral'},
  {id:3, p:1, br:[1,'<=',2], z:'7', x:['1','2'], pr:'bound'},
  {id:4, p:1, br:[1,'>=',3], z:'7.5', x:['0.5','3'], pr:'bound'}];
const Q2M = [
  {id:0, p:null, br:null, z:'9.5', x:['1.5','2.5'], v:0},
  {id:1, p:0, br:[0,'<=',1], z:'8.5', x:['1','2.75'], pr:'integral'},
  {id:2, p:0, br:[0,'>=',2], z:'8', x:['2','1'], pr:'bound'}];

const Q3 = MAX([6,8], L([4,2],'<=',25), L([2,4],'<=',23));
const Q3D = [
  {id:0, p:null, br:null, z:'55', x:['4.5','3.5'], v:0},
  {id:1, p:0, br:[0,'<=',4], z:'54', x:['4','3.75'], v:1},
  {id:2, p:1, br:[1,'<=',3], z:'48', x:['4','3'], pr:'integral'},
  {id:3, p:1, br:[1,'>=',4], z:'53', x:['3.5','4'], v:0},
  {id:4, p:3, br:[0,'<=',3], z:'52', x:['3','4.25'], v:1},
  {id:5, p:4, br:[1,'<=',4], z:'50', x:['3','4'], pr:'integral'},
  {id:6, p:4, br:[1,'>=',5], z:'49', x:['1.5','5'], pr:'bound'},
  {id:7, p:3, br:[0,'>=',4], z:null, x:null, pr:'infeasible'},
  {id:8, p:0, br:[0,'>=',5], z:'50', x:['5','2.5'], pr:'bound'}];
const Q3B = [
  {id:0, p:null, br:null, z:'55', x:['4.5','3.5'], v:0},
  {id:1, p:0, br:[0,'<=',4], z:'54', x:['4','3.75'], v:1},
  {id:2, p:0, br:[0,'>=',5], z:'50', x:['5','2.5'], v:1},
  {id:3, p:1, br:[1,'<=',3], z:'48', x:['4','3'], pr:'integral'},
  {id:4, p:1, br:[1,'>=',4], z:'53', x:['3.5','4'], v:0},
  {id:5, p:2, br:[1,'<=',2], z:'47.5', x:['5.25','2'], pr:'bound'},
  {id:6, p:2, br:[1,'>=',3], z:null, x:null, pr:'infeasible'},
  {id:7, p:4, br:[0,'<=',3], z:'52', x:['3','4.25'], v:1},
  {id:8, p:4, br:[0,'>=',4], z:null, x:null, pr:'infeasible'},
  {id:9, p:7, br:[1,'<=',4], z:'50', x:['3','4'], pr:'integral'},
  {id:10, p:7, br:[1,'>=',5], z:'49', x:['1.5','5'], pr:'bound'}];

const Q4 = MAX([7,6], L([6,3],'<=',18), L([4,4],'<=',13));
const Q4F = [
  {id:0, p:null, br:null, z:'22.25', x:['2.75','0.5'], v:0},
  {id:1, p:0, br:[0,'<=',2], z:'21.5', x:['2','1.25'], v:1},
  {id:2, p:1, br:[1,'<=',1], z:'20', x:['2','1'], pr:'integral'},
  {id:3, p:1, br:[1,'>=',2], z:'20.75', x:['1.25','2'], v:0},
  {id:4, p:3, br:[0,'<=',1], z:'20.5', x:['1','2.25'], v:1},
  {id:5, p:4, br:[1,'<=',2], z:'19', x:['1','2'], pr:'bound'},
  {id:6, p:4, br:[1,'>=',3], z:'19.75', x:['0.25','3'], pr:'bound'},
  {id:7, p:3, br:[0,'>=',2], z:null, x:null, pr:'infeasible'},
  {id:8, p:0, br:[0,'>=',3], z:'21', x:['3','0'], pr:'integral'}];
const Q4M = [
  {id:0, p:null, br:null, z:'22.25', x:['2.75','0.5'], v:1},
  {id:1, p:0, br:[1,'<=',0], z:'21', x:['3','0'], pr:'integral'},
  {id:2, p:0, br:[1,'>=',1], z:'21.75', x:['2.25','1'], v:0},
  {id:3, p:2, br:[0,'<=',2], z:'21.5', x:['2','1.25'], v:1},
  {id:4, p:3, br:[1,'<=',1], z:'20', x:['2','1'], pr:'bound'},
  {id:5, p:3, br:[1,'>=',2], z:'20.75', x:['1.25','2'], pr:'bound'},
  {id:6, p:2, br:[0,'>=',3], z:null, x:null, pr:'infeasible'}];

const Q5 = MIN([5,4], L([5,2],'>=',14), L([4,4],'>=',13));
const Q5D = [
  {id:0, p:null, br:null, z:'15.5', x:['2.5','0.75'], v:0},
  {id:1, p:0, br:[0,'<=',2], z:'18', x:['2','2'], pr:'integral'},
  {id:2, p:0, br:[0,'>=',3], z:'16', x:['3','0.25'], v:1},
  {id:3, p:2, br:[1,'<=',0], z:'16.25', x:['3.25','0'], v:0},
  {id:4, p:3, br:[0,'<=',3], z:null, x:null, pr:'infeasible'},
  {id:5, p:3, br:[0,'>=',4], z:'20', x:['4','0'], pr:'bound'},
  {id:6, p:2, br:[1,'>=',1], z:'19', x:['3','1'], pr:'bound'}];
const Q5B = [
  {id:0, p:null, br:null, z:'15.5', x:['2.5','0.75'], v:0},
  {id:1, p:0, br:[0,'<=',2], z:'18', x:['2','2'], pr:'integral'},
  {id:2, p:0, br:[0,'>=',3], z:'16', x:['3','0.25'], v:1},
  {id:3, p:2, br:[1,'<=',0], z:'16.25', x:['3.25','0'], v:0},
  {id:4, p:2, br:[1,'>=',1], z:'19', x:['3','1'], pr:'bound'},
  {id:5, p:3, br:[0,'<=',3], z:null, x:null, pr:'infeasible'},
  {id:6, p:3, br:[0,'>=',4], z:'20', x:['4','0'], pr:'bound'}];

const DK = (label, model, sel, rule, tree, ans, int, text) => ({label, kind:'dakin', select:sel, rule, tree,
  model:Object.assign({}, model, {int:int || true}), ans, text:text || {}});
const DKM = (label, model, sel, rule, tree, ans, int) => DK(label, model, sel, rule, tree, ans, int, {model:false});

/* ======================================================================
   The data of the Balas questions.
   ====================================================================== */
const B6 = {c:[2,6,10,12,14], A:[[-2,3,-1,5,-1],[-4,-3,6,1,-2],[2,-3,-2,-4,1]], b:[-3,2,-2]};
const B6T = [
  {id:0, p:null, fix:'', prop:'00000', bd:0, br:[2], st:'bud'},
  {id:1, p:0, fix:'1', prop:'10000', bd:2, br:[2], st:'bud'},
  {id:2, p:0, fix:'0', prop:'01000', bd:6, br:[2,3], st:'bud'},
  {id:3, p:1, fix:'11', prop:'11000', bd:8, br:[2], st:'impossible', imp:2},
  {id:4, p:1, fix:'10', prop:'10100', bd:12, br:[], st:'feasible'},
  {id:5, p:2, fix:'01', prop:'01000', bd:6, br:[2,3], st:'bud'},
  {id:6, p:2, fix:'00', prop:'00100', bd:10, br:[], st:'feasible'},
  {id:7, p:5, fix:'011', prop:'01100', bd:16, br:[3], st:'bound'},
  {id:8, p:5, fix:'010', prop:'01010', bd:18, br:[2,3], st:'bound'}];
const B7 = {c:[3,10,11,12], A:[[-3,-4,3,-2],[-2,3,6,4]], b:[-1,3]};
const B7T = [
  {id:0, p:null, fix:'', prop:'0000', bd:0, br:[2], st:'bud'},
  {id:1, p:0, fix:'1', prop:'1000', bd:3, br:[1,2], st:'bud'},
  {id:2, p:0, fix:'0', prop:'0100', bd:10, br:[1], st:'bud'},
  {id:3, p:1, fix:'11', prop:'1100', bd:13, br:[1,2], st:'impossible', imp:1},
  {id:4, p:1, fix:'10', prop:'1010', bd:14, br:[], st:'feasible'},
  {id:5, p:2, fix:'01', prop:'0100', bd:10, br:[1], st:'bud'},
  {id:6, p:2, fix:'00', prop:'0010', bd:11, br:[], st:'feasible'},
  {id:7, p:5, fix:'011', prop:'0110', bd:21, br:[], st:'bound'},
  {id:8, p:5, fix:'010', prop:'0101', bd:22, br:[1], st:'bound'}];
const B8 = {c:[5,6,8,12], A:[[-3,2,5,3],[-1,3,4,-4]], b:[-4,4]};
const B8T = [
  {id:0, p:null, fix:'', prop:'0000', bd:0, br:[2], st:'bud'},
  {id:1, p:0, fix:'1', prop:'1000', bd:5, br:[2], st:'bud'},
  {id:2, p:0, fix:'0', prop:'0100', bd:6, br:[2], st:'bud'},
  {id:3, p:1, fix:'11', prop:'1100', bd:11, br:[2], st:'bud'},
  {id:4, p:1, fix:'10', prop:'1010', bd:13, br:[2], st:'impossible', imp:2},
  {id:5, p:3, fix:'111', prop:'1110', bd:19, br:[], st:'feasible'},
  {id:6, p:3, fix:'110', prop:'1101', bd:23, br:[2], st:'bound'},
  {id:7, p:2, fix:'01', prop:'0100', bd:6, br:[2], st:'bud'},
  {id:8, p:2, fix:'00', prop:'0010', bd:8, br:[], st:'feasible'},
  {id:9, p:7, fix:'011', prop:'0110', bd:14, br:[], st:'bound'},
  {id:10, p:7, fix:'010', prop:'0101', bd:18, br:[2], st:'bound'}];
const B9 = {c:[2,7,8,14], A:[[5,0,6,-5],[2,-5,1,2]], b:[6,-1]};
const B9T = [
  {id:0, p:null, fix:'', prop:'0000', bd:0, br:[1], st:'bud'},
  {id:1, p:0, fix:'1', prop:'1000', bd:2, br:[1], st:'bud'},
  {id:2, p:0, fix:'0', prop:'0100', bd:7, br:[1,2], st:'bud'},
  {id:3, p:1, fix:'11', prop:'1100', bd:9, br:[1,2], st:'bud'},
  {id:4, p:1, fix:'10', prop:'1010', bd:10, br:[], st:'feasible'},
  {id:5, p:3, fix:'111', prop:'1110', bd:17, br:[2], st:'bound'},
  {id:6, p:3, fix:'110', prop:'1101', bd:23, br:[1], st:'bound'},
  {id:7, p:2, fix:'01', prop:'0100', bd:7, br:[1,2], st:'impossible', imp:2},
  {id:8, p:2, fix:'00', prop:'0010', bd:8, br:[], st:'feasible'}];
const BL = (label, B, T, x, z, text) => ({label, kind:'balas', model:BM(B), tree:T, ans:{x, z}, text:text || {}});

/* ======================================================================
   The questions.
   ====================================================================== */
CONTENT.DRILL = CONTENT.DRILL.concat([

/* ---- A. Dakin branch and bound ------------------------------------- */

{ id:'D5-01', module:'M5', type:'dakin', src:'CH5 s.34–43',
  checks:[DK('(a)–(b) depth-first', Q1, 'dfs', 'first', Q1D, {x:[7,1], z:61}),
          DKM('(c) breadth-first', Q1, 'bfs', 'first', Q1B, {x:[7,1], z:61}),
          DKM('(d) only x1 integer', Q1, 'dfs', 'first', Q1M, {x:[7,1], z:61}, [true,false])],
  stem:'An operator places $x_1$ macro cells and $x_2$ small cells, both whole numbers. The plan is $\\max z=8x_1+5x_2$ subject to $4x_1+4x_2\\le34$ (backhaul) and $3x_1+x_2\\le22$ (power), $x_1,x_2\\ge0$ and integer.',
  parts:['(6 points) Solve the LP relaxation graphically.',
         '(10 points) Solve the integer program with Dakin’s method: depth-first, the $\\le$ child first, branching on the first fractional variable. Solve the LP of every node and draw the tree.',
         '(5 points) Repeat the search with breadth-first selection. How many nodes are solved?',
         '(4 points) Now only $x_1$ must be an integer. $x_2$ may be fractional. Which nodes of the tree in (b) are still needed, and what is the optimum?'],
  sol:'<b>Given.</b> $\\max z=8x_1+5x_2$, $4x_1+4x_2\\le34$, $3x_1+x_2\\le22$, $x\\ge0$ and integer.<br>'
     +'<b>Find.</b> The relaxation optimum, the depth-first tree, the breadth-first node count, and the optimum when only $x_1$ is integer.<br>'
     +'<b>Method.</b> Dakin’s method: each node is the LP with the bounds on its path. Two variables, so every node LP is solved at a corner of its region.<br>'
     +'<b>Solution — (a).</b> The objective slope is $-8/5=-1.6$. It lies between the slopes $-1$ of the backhaul line and $-3$ of the power line, so the optimum is where the two lines meet:'
     +'$$\\begin{aligned}x_2&=22-3x_1\\\\4x_1+4(22-3x_1)&=34\\\\-8x_1=-54\\;&\\Rightarrow\\;x_1=6.75,\\ x_2=1.75\\\\z&=8(6.75)+5(1.75)=62.75\\end{aligned}$$'
     +'<b>Solution — (b).</b> Each line gives a node, its added bound, and the corner where its LP is optimal:'
     +dkSteps(Q1, Q1D)
     +'Node $2$ gives the first incumbent, $58$. Node $3$ has $59>58$, so it is branched. Node $4$ is pruned, $57.5\\le58$. Node $5$ needs $x_1\\ge6$ and $x_2\\ge3$, which breaks the backhaul row. Node $6$ gives $(7,1)$ with $z=61$, the new incumbent, and no node is left.'
     +dkTab(Q1D, 'max')
     +'The optimum is $\\mathbf x^{*}=(7,1)$ with $z^{*}=61$, after $7$ nodes.<br>'
     +'<b>Solution — (c).</b> Breadth-first solves both children of the root first. Node $2$, $x_1\\ge7$, gives $61$ at once. The children of node $1$ then have $58\\le61$ and $59\\le61$: both pruned.'
     +dkTab(Q1B, 'max')
     +'Breadth-first solves $5$ nodes.<br>'
     +'<b>Solution — (d).</b> Only $x_1$ is branched on. In the numbering of (b), node $1$, $(6,2.5)$, has an integer $x_1$, so it is a valid plan: incumbent $60.5$. Node $6$, $x_1\\ge7$, gives $(7,1)$ with $61$ and beats it. The optimum stays $(7,1)$, $z^{*}=61$, after $3$ nodes: $0$, $1$ and $6$. Nodes $2$ to $5$ are no longer needed.<br>'
     +'<b>Check.</b> At $(7,1)$: $4(7)+4(1)=32\\le34$ and $3(7)+1=22\\le22$. The plan $(6,2)$ gives $58$, and $(5,3)$ gives $55$, both below $61$.',
  err:'Pruning node $3$ because $59$ is below the root bound $62.75$. A node is compared with the incumbent, $58$, not with its parent.',
  figSol:()=>dkFig(Q1D, 'max') },

{ id:'D5-02', module:'M5', type:'dakin', src:'CH5 s.34–43',
  checks:[DK('(a)–(b) depth-first', Q2, 'dfs', 'first', Q2D, {x:[2,1], z:8}),
          DKM('(c) best-first', Q2, 'best', 'first', Q2B, {x:[2,1], z:8}),
          DKM('(d) only x1 integer', Q2, 'dfs', 'first', Q2M, {x:[1,2.75], z:8.5}, [true,false])],
  stem:'A relay serves $x_1$ video and $x_2$ voice channels, both integer. The plan is $\\max z=3x_1+2x_2$ subject to $4x_1+8x_2\\le26$ and $6x_1+2x_2\\le14$, $x_1,x_2\\ge0$ and integer.',
  parts:['(6 points) Solve the LP relaxation graphically.',
         '(10 points) Solve the integer program with Dakin’s method, depth-first, the $\\le$ child first, branching on the first fractional variable. Draw the tree.',
         '(5 points) Repeat with best-first selection, where an open node is ranked by its parent’s bound. Which nodes are solved?',
         '(4 points) Let $x_2$ be continuous. Find the optimum and compare it with (b).'],
  sol:'<b>Given.</b> $\\max z=3x_1+2x_2$, $4x_1+8x_2\\le26$, $6x_1+2x_2\\le14$, $x\\ge0$ and integer.<br>'
     +'<b>Find.</b> The relaxation optimum, the depth-first and best-first trees, and the mixed-integer optimum.<br>'
     +'<b>Method.</b> Solve each node LP at a corner, then branch, bound or prune. A child is never better than its parent.<br>'
     +'<b>Solution — (a).</b> The objective slope $-3/2$ lies between $-1/2$ and $-3$, so the two rows meet at the optimum:'
     +'$$\\begin{aligned}x_2&=7-3x_1\\\\4x_1+8(7-3x_1)&=26\\\\-20x_1=-30\\;&\\Rightarrow\\;x_1=1.5,\\ x_2=2.5\\\\z&=3(1.5)+2(2.5)=9.5\\end{aligned}$$'
     +'<b>Solution — (b).</b> The node LPs, in the order they are solved:'
     +dkSteps(Q2, Q2D)
     +'Node $2$ gives the incumbent $7$. Node $4$ is pruned, $6.5\\le7$. Node $5$ needs $x_1\\ge1$ and $x_2\\ge3$: $4+24=28>26$. Node $6$ gives $(2,1)$ with $z=8$.'
     +dkTab(Q2D, 'max')
     +'The optimum is $\\mathbf x^{*}=(2,1)$ with $z^{*}=8$.<br>'
     +'<b>Solution — (c).</b> After the root, both children carry the key $9.5$. The tie goes to node $1$, created first. Node $1$ gives $8.5$, so its children carry $8.5$. The child $x_1\\ge2$ still carries $9.5$, so it is solved next: $(2,1)$, $z=8$. Both children of node $1$ then give $7\\le8$ and $7.5\\le8$.'
     +dkTab(Q2B, 'max')
     +'Best-first solves $5$ nodes against $7$.<br>'
     +'<b>Solution — (d).</b> Only $x_1$ is branched on. Node $1$, $x_1\\le1$, gives $(1,2.75)$ with $8.5$. $x_1$ is integral, so this is a valid plan. Node $2$, $x_1\\ge2$, gives $8\\le8.5$ and is pruned. The optimum is $(1,2.75)$ with $z^{*}=8.5$, above the integer optimum $8$: fewer integer conditions can only help.<br>'
     +'<b>Check.</b> At $(2,1)$: $8+8=16\\le26$ and $12+2=14\\le14$. At $(1,2.75)$: $4+22=26$ and $6+5.5=11.5\\le14$.',
  err:'Rounding the root $(1.5,2.5)$ to $(2,3)$. It breaks both rows: $8+24=32>26$ and $12+6=18>14$.',
  figSol:()=>dkFig(Q2D, 'max') },

{ id:'D5-03', module:'M5', type:'dakin', src:'CH5 s.34–43',
  checks:[DK('(a)–(b) depth-first', Q3, 'dfs', 'first', Q3D, {x:[3,4], z:50}),
          DKM('(c) breadth-first', Q3, 'bfs', 'first', Q3B, {x:[3,4], z:50})],
  stem:'A gateway carries $x_1$ uplink and $x_2$ downlink flows, both integer. The plan is $\\max z=6x_1+8x_2$ subject to $4x_1+2x_2\\le25$ and $2x_1+4x_2\\le23$, $x_1,x_2\\ge0$ and integer.',
  parts:['(6 points) Solve the LP relaxation graphically.',
         '(10 points) Solve the integer program with Dakin’s method, depth-first, the $\\le$ child first, branching on the first fractional variable. Draw the tree.',
         '(5 points) Breadth-first selection solves more nodes on this program. Run it and explain why.',
         '(4 points) In (b) the last node has $z=50$, equal to the incumbent. Why is it pruned and not branched?'],
  sol:'<b>Given.</b> $\\max z=6x_1+8x_2$, $4x_1+2x_2\\le25$, $2x_1+4x_2\\le23$, $x\\ge0$ and integer.<br>'
     +'<b>Find.</b> The relaxation optimum, the depth-first tree, the breadth-first tree and the reason for the last prune.<br>'
     +'<b>Method.</b> Dakin’s method with every node LP solved at a corner of its region.<br>'
     +'<b>Solution — (a).</b> The objective slope $-3/4$ lies between $-2$ and $-1/2$, so the two rows meet at the optimum. Doubling the second row and subtracting the first:'
     +'$$\\begin{aligned}(4x_1+8x_2)-(4x_1+2x_2)&=46-25\\\\6x_2=21\\;&\\Rightarrow\\;x_2=3.5,\\ x_1=(25-7)/4=4.5\\\\z&=6(4.5)+8(3.5)=55\\end{aligned}$$'
     +'<b>Solution — (b).</b> The node LPs, in the order they are solved:'
     +dkSteps(Q3, Q3D)
     +'Node $2$ gives the incumbent $48$. Node $5$ gives $(3,4)$ with $50$, the new incumbent. Node $6$ is pruned, $49\\le50$. Node $7$ needs $x_1\\ge4$ and $x_2\\ge4$: $16+8=24$, but $8+16=24>23$. Node $8$ is pruned, $50\\le50$.'
     +dkTab(Q3D, 'max')
     +'The optimum is $\\mathbf x^{*}=(3,4)$ with $z^{*}=50$, after $9$ nodes.<br>'
     +'<b>Solution — (c).</b> Breadth-first solves the tree level by level. Its first incumbent, $48$, prunes nothing at level $2$: node $2$ ($50$) and node $4$ ($53$) must both be branched. The subtree of $x_1\\ge5$ costs two extra nodes.'
     +dkTab(Q3B, 'max')
     +'Breadth-first solves $11$ nodes against $9$. Depth-first found the incumbent $50$ before it reached $x_1\\ge5$.<br>'
     +'<b>Solution — (d).</b> A node is kept only if its bound is strictly better than the incumbent. Every plan in node $8$ earns at most $50$, which the incumbent already earns. Branching could at best find another plan with $50$.<br>'
     +'<b>Check.</b> At $(3,4)$: $12+8=20\\le25$ and $6+16=22\\le23$. The neighbour $(4,4)$ breaks the second row, $8+16=24>23$.',
  err:'Writing the slope of $2x_1+4x_2=23$ as $-2$. Solve for $x_2$: $x_2=5.75-0.5x_1$, so the slope is $-1/2$.',
  figSol:()=>dkFig(Q3D, 'max') },

{ id:'D5-04', module:'M5', type:'dakin', src:'CH5 s.34–43',
  checks:[DK('(a)–(b) first fractional', Q4, 'dfs', 'first', Q4F, {x:[3,0], z:21}),
          DKM('(c) most fractional', Q4, 'dfs', 'most', Q4M, {x:[3,0], z:21})],
  stem:'A scheduler grants $x_1$ long and $x_2$ short slots, both integer. The plan is $\\max z=7x_1+6x_2$ subject to $6x_1+3x_2\\le18$ and $4x_1+4x_2\\le13$, $x_1,x_2\\ge0$ and integer.',
  parts:['(6 points) Solve the LP relaxation graphically.',
         '(8 points) Solve with Dakin’s method, depth-first, the $\\le$ child first, branching on the first fractional variable. Draw the tree.',
         '(7 points) Repeat with the most fractional variable: the one whose value is farthest from an integer.',
         '(4 points) Compare the two runs. Why does the second one solve fewer nodes?'],
  sol:'<b>Given.</b> $\\max z=7x_1+6x_2$, $6x_1+3x_2\\le18$, $4x_1+4x_2\\le13$, $x\\ge0$ and integer.<br>'
     +'<b>Find.</b> The relaxation optimum and the trees under two branching rules.<br>'
     +'<b>Method.</b> Dakin’s method, depth-first. Only the choice of the branching variable changes between (b) and (c).<br>'
     +'<b>Solution — (a).</b> The objective slope $-7/6$ lies between $-2$ and $-1$, so the two rows meet at the optimum:'
     +'$$\\begin{aligned}x_2&=6-2x_1\\\\4x_1+4(6-2x_1)&=13\\\\-4x_1=-11\\;&\\Rightarrow\\;x_1=2.75,\\ x_2=0.5\\\\z&=7(2.75)+6(0.5)=22.25\\end{aligned}$$'
     +'<b>Solution — (b).</b> The first fractional variable is always tried first:'
     +dkSteps(Q4, Q4F)
     +'Node $2$ gives the incumbent $20$. Nodes $5$ and $6$ are pruned, $19\\le20$ and $19.75\\le20$. Node $7$ needs $x_1\\ge2$ and $x_2\\ge2$: $8+8=16>13$. Node $8$ gives $(3,0)$ with $21$.'
     +dkTab(Q4F, 'max')
     +'The optimum is $\\mathbf x^{*}=(3,0)$ with $z^{*}=21$, after $9$ nodes.<br>'
     +'<b>Solution — (c).</b> At the root, $x_1=2.75$ is $0.25$ from an integer and $x_2=0.5$ is $0.5$ away. The rule branches on $x_2$:'
     +dkSteps(Q4, Q4M)
     +dkTab(Q4M, 'max')
     +'Node $1$, $x_2\\le0$, gives $(3,0)$ with $21$ at once. Every later bound is compared with $21$, so nodes $4$ and $5$ are pruned. The run solves $7$ nodes.<br>'
     +'<b>Solution — (d).</b> Both runs end at $(3,0)$, $z^{*}=21$. The second rule found the optimum in its first child, so every later node met a stronger incumbent. The first rule met $20$ first, which pruned less.<br>'
     +'<b>Check.</b> At $(3,0)$: $18\\le18$ and $12\\le13$. The plan $(2,1)$ gives $20$ and $(1,2)$ gives $19$.',
  err:'Choosing the most fractional variable by its value, $2.75>0.5$. The rule looks at the distance to the nearest integer: $0.25$ against $0.5$.',
  figSol:()=>dkFig(Q4F, 'max') },

{ id:'D5-05', module:'M5', type:'dakin', src:'CH5 s.34–43',
  checks:[DK('(a)–(b) depth-first', Q5, 'dfs', 'first', Q5D, {x:[2,2], z:18}),
          DKM('(c) breadth-first', Q5, 'bfs', 'first', Q5B, {x:[2,2], z:18})],
  stem:'A sensor field needs $x_1$ solar and $x_2$ battery relays, both integer, at the least cost. The plan is $\\min z=5x_1+4x_2$ subject to $5x_1+2x_2\\ge14$ and $4x_1+4x_2\\ge13$, $x_1,x_2\\ge0$ and integer.',
  parts:['(6 points) Solve the LP relaxation graphically. What does its value say about the integer optimum?',
         '(10 points) Solve with Dakin’s method, depth-first, the $\\le$ child first, branching on the first fractional variable. Draw the tree.',
         '(5 points) Run the same search breadth-first. Does it solve fewer nodes?',
         '(4 points) A planner rounds the relaxation optimum up to $(3,1)$. Is that plan feasible, and is it optimal?'],
  sol:'<b>Given.</b> $\\min z=5x_1+4x_2$, $5x_1+2x_2\\ge14$, $4x_1+4x_2\\ge13$, $x\\ge0$ and integer.<br>'
     +'<b>Find.</b> The relaxation optimum, the depth-first and breadth-first trees, and the rounded plan.<br>'
     +'<b>Method.</b> For a minimization the LP value of a node is a lower bound. A node is pruned when its bound is not below the incumbent.<br>'
     +'<b>Solution — (a).</b> The objective slope $-5/4$ lies between $-5/2$ and $-1$, so the two rows meet at the optimum:'
     +'$$\\begin{aligned}x_2&=3.25-x_1\\\\5x_1+2(3.25-x_1)&=14\\\\3x_1=7.5\\;&\\Rightarrow\\;x_1=2.5,\\ x_2=0.75\\\\z&=5(2.5)+4(0.75)=15.5\\end{aligned}$$'
     +'Every integer plan is feasible for the relaxation, so the integer optimum costs at least $15.5$.<br>'
     +'<b>Solution — (b).</b> The node LPs, in the order they are solved:'
     +dkSteps(Q5, Q5D)
     +'Node $1$ gives the incumbent $18$ at once. Node $4$ needs $x_1=3$ and $x_2\\le0$: then $4(3)+4(0)=12<13$. Node $5$ is pruned, $20\\ge18$, and node $6$, $19\\ge18$.'
     +dkTab(Q5D, 'min')
     +'The optimum is $\\mathbf x^{*}=(2,2)$ with $z^{*}=18$, after $7$ nodes.<br>'
     +'<b>Solution — (c).</b> Breadth-first solves the same $7$ nodes in another order: node $6$ of (b) comes fourth.'
     +dkTab(Q5B, 'min')
     +'The incumbent $18$ is found at node $1$ in both runs, so no run can prune more.<br>'
     +'<b>Solution — (d).</b> $(3,1)$: $15+2=17\\ge14$ and $12+4=16\\ge13$, so it is feasible. It costs $15+4=19$, more than $18$: rounding up gives a valid but not an optimal plan.<br>'
     +'<b>Check.</b> At $(2,2)$: $10+4=14\\ge14$ and $8+8=16\\ge13$. The cheaper plans $(3,0)$ at $15$ and $(1,2)$ at $13$ break a row: $12<13$ and $9<14$.',
  err:'Pruning a node of a minimization because its $z$ is below the incumbent. Below means better here. A node is pruned when its $z$ is at least the incumbent.',
  figSol:()=>dkFig(Q5D, 'min') },

/* ---- B. Balas enumeration -------------------------------------------- */

{ id:'D5-06', module:'M5', type:'balas', src:'CH5 s.22–33',
  checks:[BL('(b) Balas tree', B6, B6T, [0,0,1,0,0], 10)],
  stem:`Five candidate links have build costs $2,6,10,12,14$. A plan $x_j\\in\\{0,1\\}$ must meet three service rows. The model is ${blStem(B6)}.`,
  parts:['(5 points) Show that the program is in Balas form, and test the root.',
         '(12 points) Run the additive algorithm: fix the variables in index order, depth-first, the smaller bound first. Draw the tree.',
         '(4 points) For every node that is not branched, state the test that ends it.',
         '(4 points) How many plans does full enumeration list? How many nodes did the search create?'],
  sol:'<b>Given.</b> '+blStem(B6)+'.<br>'
     +'<b>Find.</b> The Balas tree with the reason each node ends, and the optimum.<br>'
     +'<b>Method.</b> The additive algorithm. A node fixing $x_1,\\dots,x_N$ proposes its cheapest completion and is tested: bound, then feasible, then impossible.<br>'
     +'<b>Solution — (a).</b> It is a minimization, every row is $\\ge$, and the costs $2\\le6\\le10\\le12\\le14$ are non-negative and ordered. At the root the proposal is $(0,0,0,0,0)$ with cost $0$. The rows give $0\\ge-3$, $0<2$ and $0\\ge-2$: row $2$ is broken, so the root is branched on $x_1$.<br>'
     +'<b>Solution — (b).</b> The table lists every node, its proposal and the value of each row there.'
     +blTab(B6, B6T)
     +'Node $3$ is impossible. The test on row $2$ is'
     +blImp(B6, B6T)
     +'Node $4$ gives the incumbent $12$. Node $6$ proposes $(0,0,1,0,0)$, cost $10<12$, and meets every row: new incumbent $10$. Nodes $7$ and $8$ then have bounds $16$ and $18$, both $\\ge10$.<br>'
     +'<b>Solution — (c).</b> Node $3$: impossible, row $2$. Node $4$: feasible, then replaced. Node $6$: feasible, the final incumbent. Nodes $7$ and $8$: bound.<br>'
     +'<b>Solution — (d).</b> Full enumeration lists $2^5=32$ plans. The search created $9$ nodes. The optimum is $\\mathbf x^{*}=(0,0,1,0,0)$ with $z^{*}=10$.<br>'
     +'<b>Check.</b> At $\\mathbf x^{*}$ the rows give $-1\\ge-3$, $6\\ge2$ and $-2\\ge-2$. The cheaper plans switch on nothing, $x_1$, $x_2$, or both, at costs $0$, $2$, $6$ and $8$. Each breaks row $2$.',
  err:'Proposing $(0,1,0,0,0)$ for the node $x_1=0$ and then stopping. The proposal is only the cheapest guess. The node is still branched when no test ends it.',
  figSol:()=>blFig(B6T) },

{ id:'D5-07', module:'M5', type:'balas', src:'CH5 s.22–33',
  checks:[BL('(b) Balas tree', B7, B7T, [0,0,1,0], 11, {model:false}),
          {label:'(c) original program', model:{sense:'min', c:[11,3,12,10], cons:[L([-3,3,2,4],'<=',1), L([6,-2,4,3],'>=',3)], bin:true},
           ans:{x:[1,0,0,0], z:11}, text:{model:false, x:false}}],
  stem:'Four relays $y_1,\\dots,y_4\\in\\{0,1\\}$ cost $11,3,12,10$. The model is $\\min z=11y_1+3y_2+12y_3+10y_4$ subject to $-3y_1+3y_2+2y_3+4y_4\\le1$ and $6y_1-2y_2+4y_3+3y_4\\ge3$.',
  parts:['(7 points) Bring the program into Balas form. Say which original variable each $x_j$ is.',
         '(10 points) Run the additive algorithm and draw the tree.',
         '(4 points) State the optimum in the original variables $y_j$.',
         '(4 points) Check the answer against both original rows.'],
  sol:'<b>Given.</b> $\\min z=11y_1+3y_2+12y_3+10y_4$, $-3y_1+3y_2+2y_3+4y_4\\le1$, $6y_1-2y_2+4y_3+3y_4\\ge3$, $y_j\\in\\{0,1\\}$.<br>'
     +'<b>Find.</b> The Balas form, the tree and the optimum in $y$.<br>'
     +'<b>Method.</b> Multiply a $\\le$ row by $-1$. Then number the variables by cost: $3\\le10\\le11\\le12$.<br>'
     +'<b>Solution — (a).</b> The first row times $-1$ is $3y_1-3y_2-2y_3-4y_4\\ge-1$. Order by cost: $x_1=y_2$, $x_2=y_4$, $x_3=y_1$, $x_4=y_3$. Then'
     +'$$\\begin{aligned}\\min z&=3x_1+10x_2+11x_3+12x_4\\\\-3x_1-4x_2+3x_3-2x_4&\\ge-1\\\\-2x_1+3x_2+6x_3+4x_4&\\ge3\\end{aligned}$$'
     +'<b>Solution — (b).</b> The search, with the rows at each proposal:'
     +blTab(B7, B7T)
     +'Node $3$ is impossible:'
     +blImp(B7, B7T)
     +'Node $4$ gives the incumbent $14$. Node $6$, $x_3=1$ alone, gives $11$: the new incumbent. Nodes $7$ and $8$ have bounds $21$ and $22$, both $\\ge11$.<br>'
     +'<b>Solution — (c).</b> $\\mathbf x^{*}=(0,0,1,0)$ with $z^{*}=11$. Since $x_3=y_1$, the optimum is $\\mathbf y^{*}=(1,0,0,0)$: build relay $1$ only, cost $11$.<br>'
     +'<b>Check.</b> First row: $-3+0+0+0=-3\\le1$. Second row: $6\\ge3$. The cheaper plans are no relay, $y_2$ alone and $y_4$ alone, at costs $0$, $3$ and $10$. They give $0<3$, $-2<3$ and $4>1$.',
  err:'Ordering the variables by their index after the conversion. Balas fixes the cheapest variable first, so the order is by cost.',
  figSol:()=>blFig(B7T) },

{ id:'D5-08', module:'M5', type:'balas', src:'CH5 s.22–33',
  checks:[BL('(b) Balas tree', B8, B8T, [0,0,1,0], 8)],
  stem:`Four antennas have mounting costs $5,6,8,12$. The selection model is ${blStem(B8)}.`,
  parts:['(4 points) Give the bound and the proposal of both children of the root.',
         '(12 points) Run the additive algorithm and draw the tree.',
         '(5 points) Show in detail why node $4$, which fixes $(1,0)$, is impossible.',
         '(4 points) How many of the $16$ plans does node $4$ rule out without listing them?'],
  sol:'<b>Given.</b> '+blStem(B8)+'.<br>'
     +'<b>Find.</b> The children of the root, the tree, the impossibility of node $4$ and the plans it removes.<br>'
     +'<b>Method.</b> The additive algorithm. The program is already in Balas form, with costs $5\\le6\\le8\\le12$.<br>'
     +'<b>Solution — (a).</b> The root proposes $(0,0,0,0)$, where row $2$ gives $0<4$. The child $x_1=1$ proposes $(1,0,0,0)$ with bound $5$. The child $x_1=0$ must switch on another variable. The cheapest is $x_2$, so it proposes $(0,1,0,0)$ with bound $6$.<br>'
     +'<b>Solution — (b).</b> The search:'
     +blTab(B8, B8T)
     +'Node $5$ gives the incumbent $19$. Node $6$ is pruned, $23\\ge19$. Node $8$ gives $(0,0,1,0)$ with $8$, the new incumbent. Nodes $9$ and $10$ are pruned, $14\\ge8$ and $18\\ge8$. The optimum is $\\mathbf x^{*}=(0,0,1,0)$ with $z^{*}=8$.<br>'
     +'<b>Solution — (c).</b> Node $4$ fixes $x_1=1$ and $x_2=0$. Row $2$ is $-x_1+3x_2+4x_3-4x_4\\ge4$. The fixed part is $-1$. The free $x_3$ helps with $4$, and $x_4$ is best at $0$:'
     +blImp(B8, B8T)
     +'No completion meets row $2$.<br>'
     +'<b>Solution — (d).</b> Node $4$ leaves $x_3$ and $x_4$ free: $2^2=4$ plans, all ruled out at once.<br>'
     +'<b>Check.</b> At $\\mathbf x^{*}$: row $1$ gives $5\\ge-4$, row $2$ gives $4\\ge4$. The cheaper plans $(0,0,0,0)$, $(1,0,0,0)$ and $(0,1,0,0)$ give $0$, $-1$ and $3$ in row $2$.',
  err:'Counting a negative coefficient of a free variable in the impossibility test. A free variable with $a_{ij}<0$ is set to $0$; it adds nothing.',
  figSol:()=>blFig(B8T) },

{ id:'D5-09', module:'M5', type:'balas', src:'CH5 s.22–33',
  checks:[BL('(b) Balas tree', B9, B9T, [0,0,1,0], 8, {model:false}),
          {label:'(c) original program', model:{sense:'min', c:[2,7,8,-14], cons:[L([5,0,6,5],'>=',11), L([2,-5,1,-2],'>=',-3)], bin:true},
           ans:{x:[0,0,1,1], z:-6}, text:{model:false, x:false}}],
  stem:'A network keeps three links $x_1,x_2,x_3$ and may retire an old link, $w=1$ when retired. Retiring saves $14$. The model is $\\min z=2x_1+7x_2+8x_3-14w$ subject to $5x_1+6x_3+5w\\ge11$ and $2x_1-5x_2+x_3-2w\\ge-3$, all variables binary.',
  parts:['(7 points) Remove the negative cost with $w=1-x_4$ and write the program in Balas form.',
         '(10 points) Run the additive algorithm and draw the tree.',
         '(4 points) Give the optimal plan and its value $z$ in the original model.',
         '(4 points) Check the plan against both original rows.'],
  sol:'<b>Given.</b> $\\min z=2x_1+7x_2+8x_3-14w$, $5x_1+6x_3+5w\\ge11$, $2x_1-5x_2+x_3-2w\\ge-3$, all binary.<br>'
     +'<b>Find.</b> The Balas form, the tree and the optimum.<br>'
     +'<b>Method.</b> A cost below zero breaks Balas form. Substitute $w=1-x_4$. The constant moves out of the objective and out of the rows.<br>'
     +'<b>Solution — (a).</b> With $w=1-x_4$:'
     +'$$\\begin{aligned}z&=2x_1+7x_2+8x_3+14x_4-14\\\\5x_1+6x_3+5-5x_4\\ge11\\;&\\Rightarrow\\;5x_1+6x_3-5x_4\\ge6\\\\2x_1-5x_2+x_3-2+2x_4\\ge-3\\;&\\Rightarrow\\;2x_1-5x_2+x_3+2x_4\\ge-1\\end{aligned}$$'
     +'Balas minimizes $z\'=2x_1+7x_2+8x_3+14x_4$, with $z=z\'-14$. The costs $2\\le7\\le8\\le14$ are already ordered.<br>'
     +'<b>Solution — (b).</b> The search:'
     +blTab(B9, B9T)
     +'Node $7$ is impossible:'
     +blImp(B9, B9T)
     +'Node $4$ gives the incumbent $10$. Nodes $5$ and $6$ are pruned, $17\\ge10$ and $23\\ge10$. Node $8$ gives $(0,0,1,0)$ with $z\'=8$, the new incumbent.<br>'
     +'<b>Solution — (c).</b> $x_4=0$ means $w=1$: retire the old link and keep link $3$. Then $z=8-14=-6$.<br>'
     +'<b>Check.</b> At $x_3=1$, $w=1$: $6+5=11\\ge11$ and $1-2=-1\\ge-3$. Its cost is $8-14=-6$. The plan $x_1=x_3=1$, $w=1$ of node $4$ has $z\'=10$, so $z=-4$.',
  err:'Dropping the constant $-14$ and reporting $z=8$. The Balas value $z\'$ and the original $z$ differ by the constant.',
  figSol:()=>blFig(B9T) },

/* ---- C. MIP formulation ---------------------------------------------- */

{ id:'D5-10', module:'M5', type:'model', src:'CH5 s.38',
  checks:[{label:'(c) fixed charge', model:INT([0,0,0,1,1,1], MIN([2,4,3,30,20,25], L([1,1,1,0,0,0],'>=',18), L([1,0,0,-10,0,0],'<=',0), L([0,1,0,0,-8,0],'<=',0),
             L([0,0,1,0,0,-16],'<=',0), L([0,0,0,1,0,0],'<=',1), L([0,0,0,0,1,0],'<=',1), L([0,0,0,0,0,1],'<=',1)),
           ), ans:{x:[10,0,8,1,0,1], z:99}, names:['x_1','x_2','x_3','y_1','y_2','y_3'], text:{model:false}},
          {label:'(d) relaxation', model:MIN([2,4,3,30,20,25], L([1,1,1,0,0,0],'>=',18), L([1,0,0,-10,0,0],'<=',0), L([0,1,0,0,-8,0],'<=',0),
             L([0,0,1,0,0,-16],'<=',0), L([0,0,0,1,0,0],'<=',1), L([0,0,0,0,1,0],'<=',1), L([0,0,0,0,0,1],'<=',1)),
           ans:{x:[2,0,16,0.2,0,1], z:83}, text:{model:false, x:false}}],
  stem:'Three sites can host a base station. Sites $1$, $2$ and $3$ cost $30$, $20$ and $25$ to open. They serve traffic at $2$, $4$ and $3$ per unit, and carry at most $10$, $8$ and $16$ units. The network must serve $18$ units at the least cost.',
  parts:['(8 points) Formulate a mixed-integer program with flows $x_j$ and binaries $y_j$.',
         '(5 points) Explain how $x_j\\le u_jy_j$ links the flow to the opening decision.',
         '(8 points) Solve the program by listing the choices of $\\mathbf y$.',
         '(4 points) The LP relaxation gives $z=83$. Find its $\\mathbf y$ and explain the gap.'],
  sol:'<b>Given.</b> Opening costs $30,20,25$; unit costs $2,4,3$; capacities $10,8,16$; demand $18$.<br>'
     +'<b>Find.</b> The model, the role of the capacity rows, the optimum and the relaxation.<br>'
     +'<b>Method.</b> A fixed charge needs a binary: $y_j=1$ when site $j$ is opened. The capacity plays the role of $M$.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}\\min z&=30y_1+20y_2+25y_3+2x_1+4x_2+3x_3\\\\x_1+x_2+x_3&\\ge18\\\\x_1\\le10y_1,\\ \\ x_2\\le8y_2,\\ \\ x_3&\\le16y_3\\\\x_j\\ge0,\\ \\ y_j&\\in\\{0,1\\}\\end{aligned}$$'
     +'<b>Solution — (b).</b> With $y_j=0$ the row reads $x_j\\le0$: a closed site carries nothing. With $y_j=1$ it reads $x_j\\le u_j$, the capacity. Nothing forces $y_j=0$ when $x_j=0$, but the minimization does: an unused open site only adds its opening cost.<br>'
     +'<b>Solution — (c).</b> A choice of $\\mathbf y$ needs capacity at least $18$. For each choice, fill the open sites from the cheapest unit cost up:'
     +tab(['$\\mathbf y$', 'Capacity', 'Flows', 'Cost'], [
        ['$(1,1,0)$', '$18$', '$(10,8,0)$', '$50+20+32=102$'],
        ['$(1,0,1)$', '$26$', '$(10,0,8)$', '$55+20+24=99$'],
        ['$(0,1,1)$', '$24$', '$(0,2,16)$', '$45+8+48=101$'],
        ['$(1,1,1)$', '$34$', '$(10,0,8)$', '$75+20+24=119$']], 'Each feasible choice of y with its cost')
     +'The other choices have capacity $16$ or less. The optimum opens sites $1$ and $3$: $x_1=10$, $x_2=0$, $x_3=8$, $\\mathbf y=(1,0,1)$, $z^{*}=99$.<br>'
     +'<b>Solution — (d).</b> In the relaxation $y_j=x_j/u_j$ is cheapest, so a unit at site $j$ costs $c_j+f_j/u_j$: $5$, $6.5$ and $3+25/16=4.5625$. Site $3$ fills first with $16$ units, then site $1$ with $2$: $\\mathbf y=(0.2,0,1)$ and $z=16(4.5625)+2(5)=83$. It pays only $20\\%$ of the opening cost of site $1$, so $83\\le99$.<br>'
     +'<b>Check.</b> At the optimum: $10+0+8=18\\ge18$, $10\\le10$, $0\\le0$, $8\\le16$. The relaxation bound $83$ is below $99$, as it must be.',
  err:'Writing $x_j\\le u_j$ and adding $f_jy_j$ to the cost with no link between them. The solver then sets every $y_j=0$ and serves the traffic free of opening costs.',
  figSol:()=>PLOT.tree({w:640, h:300, bw:120, bh:56, nodes:[
    {id:0, parent:null, lines:['\\text{choose }\\mathbf y']},
    {id:1, parent:0, lines:['(1,1,0)', 'z=102'], pruned:true, reason:'102>99'},
    {id:2, parent:0, lines:['(1,0,1)', 'z=99'], star:true},
    {id:3, parent:0, lines:['(0,1,1)', 'z=101'], pruned:true, reason:'101>99'},
    {id:4, parent:0, lines:['(1,1,1)', 'z=119'], pruned:true, reason:'119>99'}], aria:'The feasible choices of y and their costs'}) },

{ id:'D5-11', module:'M5', type:'model', src:'CH5 s.35',
  checks:[{label:'(b) either-or model', model:INT([0,0,1], MAX([2,4,0], L([2,1,-12],'<=',10), L([1,4,16],'<=',32), L([1,0,0],'<=',8), L([0,1,0],'<=',6), L([0,0,1],'<=',1)),
           ), ans:{x:[2,6,0], z:28}, text:{model:false, x:false}},
          {label:'(c) mode A', model:MAX([2,4], L([2,1],'<=',10), L([1,0],'<=',8), L([0,1],'<=',6)), ans:{x:[2,6], z:28}, text:{model:false}},
          {label:'(c) mode B', model:MAX([2,4], L([1,4],'<=',16), L([1,0],'<=',8), L([0,1],'<=',6)), ans:{x:[8,2], z:24}, text:{model:false}}],
  stem:'A radio carries $x_1$ data and $x_2$ video units with $x_1\\le8$ and $x_2\\le6$. In mode A it must meet $2x_1+x_2\\le10$. In mode B, $x_1+4x_2\\le16$. One mode is chosen to maximize the revenue $z=2x_1+4x_2$.',
  parts:['(6 points) Find the smallest $M$ for each row that switches it off over the box.',
         '(6 points) Write the either-or model with one binary $y$.',
         '(9 points) Solve the model by solving the LP of each mode graphically.',
         '(4 points) Suppose $M=5$ is used for the mode A row. What goes wrong?'],
  sol:'<b>Given.</b> $\\max z=2x_1+4x_2$, $x_1\\le8$, $x_2\\le6$, and $2x_1+x_2\\le10$ or $x_1+4x_2\\le16$.<br>'
     +'<b>Find.</b> The two values of $M$, the model, the optimum, and the effect of a small $M$.<br>'
     +'<b>Method.</b> A row $f(\\mathbf x)\\le b$ is switched off by $f(\\mathbf x)\\le b+M$ when $M$ is at least the largest $f$ over the box minus $b$.<br>'
     +'<b>Solution — (a).</b> Both left sides are largest at the corner $(8,6)$:'
     +'$$\\begin{aligned}M_A&=2(8)+6-10=12\\\\M_B&=8+4(6)-16=16\\end{aligned}$$'
     +'<b>Solution — (b).</b> $y=0$ keeps mode A, $y=1$ keeps mode B:'
     +'$$\\begin{aligned}\\max z&=2x_1+4x_2\\\\2x_1+x_2&\\le10+12y\\\\x_1+4x_2&\\le16+16(1-y)\\\\x_1\\le8,\\ \\ x_2\\le6,\\ \\ x&\\ge0,\\ \\ y\\in\\{0,1\\}\\end{aligned}$$'
     +'<b>Solution — (c).</b> Mode A, $y=0$: the corners are $(0,0)$, $(5,0)$, $(2,6)$ and $(0,6)$, where $2x_1+6=10$ gives $x_1=2$. Their $z$ is $0$, $10$, $28$ and $24$, so the best is $(2,6)$ with $28$.<br>'
     +'Mode B, $y=1$: the corners are $(0,0)$, $(8,0)$, $(8,2)$ and $(0,4)$, where $8+4x_2=16$ gives $x_2=2$. Their $z$ is $0$, $16$, $24$ and $16$, so the best is $(8,2)$ with $24$.<br>'
     +'The optimum is mode A: $y=0$, $\\mathbf x^{*}=(2,6)$, $z^{*}=28$.<br>'
     +'<b>Solution — (d).</b> With $M=5$ and $y=1$ the mode A row reads $2x_1+x_2\\le15$. The mode B plan $(8,2)$ gives $18>15$, so it is cut off although mode A should be switched off. Here the answer survives, because mode A wins. With other revenues the model would miss the mode B optimum.<br>'
     +'<b>Check.</b> At $(2,6)$: $4+6=10\\le10$, and the switched-off row gives $2+24=26\\le16+16=32$.',
  err:'Taking $M$ from the right-hand side alone, for example $M=10$ for $2x_1+x_2\\le10$. $M$ must cover the largest left side over the box minus $b$: $22-10=12$.',
  figSol:()=>{ const a = PLOT.Axes({w:640, h:420, xr:[0,9], yr:[0,7], xlabel:'x_1', ylabel:'x_2', xstep:1, ystep:1, pad:{l:52, r:30, t:24, b:44}});
    const S = [{a:[-1,0], rel:'<=', b:0}, {a:[0,-1], rel:'<=', b:0}], B = [{a:[1,0], rel:'<=', b:8}, {a:[0,1], rel:'<=', b:6}];
    a.region([{a:[2,1], rel:'<=', b:10}].concat(B, S)); a.region([{a:[1,4], rel:'<=', b:16}].concat(B, S));
    a.constraint({a:[2,1], rel:'<=', b:10}, {label:'2x_1+x_2\\le 10', at:[4.6,1.6], dx:10});
    a.constraint({a:[1,4], rel:'<=', b:16}, {label:'x_1+4x_2\\le 16', at:[6.4,2.6], dy:-10});
    a.iso([2,4], 28, {solid:true, label:'z^{*}=28'});
    a.vertex(8, 2, {label:'(8,2)'}); a.vertex(2, 6, {kind:'opt', label:'(2,6)'});
    return a.svg(); } },

{ id:'D5-12', module:'M5', type:'model', src:'CH5 s.36',
  checks:[{label:'(b) k out of N model', model:INT([0,0,1,1,1], MAX([2,1,0,0,0], L([1,2,-10,0,0],'<=',8), L([3,1,0,-12,0],'<=',12), L([1,1,0,0,-7],'<=',5),
             L([0,0,1,1,1],'=',1), L([1,0,0,0,0],'<=',6), L([0,1,0,0,0],'<=',6), L([0,0,1,0,0],'<=',1), L([0,0,0,1,0],'<=',1), L([0,0,0,0,1],'<=',1)),
           ), ans:{x:[5,0,0,1,0], z:10}, text:{model:false, x:false}},
          {label:'(c) rows 1 and 2', model:MAX([2,1], L([1,2],'<=',8), L([3,1],'<=',12), L([1,0],'<=',6), L([0,1],'<=',6)), ans:{x:[3.2,2.4], z:8.8}, text:{model:false}},
          {label:'(c) rows 1 and 3', model:MAX([2,1], L([1,2],'<=',8), L([1,1],'<=',5), L([1,0],'<=',6), L([0,1],'<=',6)), ans:{x:[5,0], z:10}, text:{model:false}},
          {label:'(c) rows 2 and 3', model:MAX([2,1], L([3,1],'<=',12), L([1,1],'<=',5), L([1,0],'<=',6), L([0,1],'<=',6)), ans:{x:[3.5,1.5], z:8.5}, text:{model:false}}],
  stem:'A link carries $x_1$ and $x_2$ units of two services, with $0\\le x_1\\le6$ and $0\\le x_2\\le6$. Three limits are proposed: (1) $x_1+2x_2\\le8$, (2) $3x_1+x_2\\le12$, (3) $x_1+x_2\\le5$. At least two of them must hold. The goal is $\\max z=2x_1+x_2$.',
  parts:['(6 points) Find the smallest $M_i$ that switches off each row over the box.',
         '(6 points) Write the model with binaries $y_1,y_2,y_3$.',
         '(9 points) Solve it by solving the LP of each pair of rows.',
         '(4 points) Which row is switched off at the optimum? Does it still hold there?'],
  sol:'<b>Given.</b> $\\max z=2x_1+x_2$ over the box $0\\le x_j\\le6$, with at least two of the three rows.<br>'
     +'<b>Find.</b> The values $M_i$, the model, the optimum and the row switched off.<br>'
     +'<b>Method.</b> Give each row a binary $y_i$ ($1$ switches it off) and fix $\\sum_iy_i=N-k=3-2=1$.<br>'
     +'<b>Solution — (a).</b> Each left side is largest at $(6,6)$:'
     +'$$\\begin{aligned}M_1&=6+12-8=10\\\\M_2&=18+6-12=12\\\\M_3&=6+6-5=7\\end{aligned}$$'
     +'<b>Solution — (b).</b> $$\\begin{aligned}\\max z&=2x_1+x_2\\\\x_1+2x_2&\\le8+10y_1\\\\3x_1+x_2&\\le12+12y_2\\\\x_1+x_2&\\le5+7y_3\\\\y_1+y_2+y_3&=1,\\ \\ 0\\le x_j\\le6,\\ \\ y_i\\in\\{0,1\\}\\end{aligned}$$'
     +'<b>Solution — (c).</b> Each choice of $\\mathbf y$ keeps two rows:'
     +tab(['Rows kept', 'Optimal corner', '$z$'], [
        ['$(1)$, $(2)$', '$(3.2,2.4)$', '$8.8$'],
        ['$(1)$, $(3)$', '$(5,0)$', '$10$'],
        ['$(2)$, $(3)$', '$(3.5,1.5)$', '$8.5$']], 'Best plan for each pair of rows')
     +'Rows $(1)$ and $(2)$ meet where $x_1=8-2x_2$ and $24-6x_2+x_2=12$, so $x_2=2.4$, $x_1=3.2$. Rows $(2)$ and $(3)$ meet where $2x_1=7$, so $x_1=3.5$, $x_2=1.5$. With rows $(1)$ and $(3)$, the slope $-2$ of $z$ is steeper than both, so the optimum is on the axis at $x_1=5$.<br>'
     +'The optimum is $\\mathbf x^{*}=(5,0)$ with $z^{*}=10$, and $\\mathbf y=(0,1,0)$.<br>'
     +'<b>Solution — (d).</b> Row $(2)$ is switched off. At $(5,0)$ it gives $15>12$, so it does not hold: the plan uses the freedom the model gives it.<br>'
     +'<b>Check.</b> At $(5,0)$: row $(1)$ gives $5\\le8$, row $(3)$ gives $5\\le5$, and row $(2)$ gives $15\\le12+12=24$.',
  err:'Writing $y_1+y_2+y_3=2$ for "two of three rows". The sum counts the rows switched off, $N-k=1$.',
  figSol:()=>{ const a = PLOT.Axes({w:640, h:420, xr:[0,6.6], yr:[0,6.6], xlabel:'x_1', ylabel:'x_2', xstep:1, ystep:1, pad:{l:52, r:30, t:24, b:44}});
    const S = [{a:[-1,0], rel:'<=', b:0}, {a:[0,-1], rel:'<=', b:0}];
    a.region([{a:[1,2], rel:'<=', b:8}, {a:[1,1], rel:'<=', b:5}].concat(S));
    a.constraint({a:[1,2], rel:'<=', b:8}, {label:'(1)', at:[1.2,3.4], dy:-10});
    a.constraint({a:[3,1], rel:'<=', b:12}, {label:'(2)', at:[3.6,1.2], dx:10});
    a.constraint({a:[1,1], rel:'<=', b:5}, {label:'(3)', at:[0.9,4.1], dx:-14, dy:-10});
    a.iso([2,1], 10, {solid:true, label:'z^{*}=10'});
    a.vertex(5, 0, {kind:'opt', label:'(5,0)'});
    return a.svg(); } },

{ id:'D5-13', module:'M5', type:'model', src:'CH5 s.37',
  checks:[{label:'(c) discrete power', model:INT([0,0,1,1,1,1,1,1], MAX([2,3,0,0,0,0,0,0], L([1,0,-1,-3,-6,0,0,0],'=',0), L([0,1,0,0,0,-1,-3,-6],'=',0),
             L([0,0,1,1,1,0,0,0],'=',1), L([0,0,0,0,0,1,1,1],'=',1), L([1,1,0,0,0,0,0,0],'<=',8), L([2,1,0,0,0,0,0,0],'<=',12)),
           ), ans:{x:[1,6,1,0,0,0,0,1], z:20}, text:{model:false, x:false}}],
  stem:'Two transmitters each run at a power of $1$, $3$ or $6$ W and nothing in between. Their powers $p_1,p_2$ must meet $p_1+p_2\\le8$ and $2p_1+p_2\\le12$. The rate is $\\max z=2p_1+3p_2$.',
  parts:['(8 points) Write the allowed powers with binaries $y_{jk}$.',
         '(3 points) How many pairs of powers are there?',
         '(10 points) Solve the model by listing the pairs.',
         '(4 points) Transmitter $1$ may also be switched off, $p_1=0$. How does the model change, and does the answer?'],
  sol:'<b>Given.</b> $p_j\\in\\{1,3,6\\}$, $p_1+p_2\\le8$, $2p_1+p_2\\le12$, $\\max z=2p_1+3p_2$.<br>'
     +'<b>Find.</b> The binary model, the number of pairs, the optimum and the effect of a zero level.<br>'
     +'<b>Method.</b> A variable with $N$ allowed values is a sum of the values times binaries, with exactly one binary equal to $1$.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}p_j&=1y_{j1}+3y_{j2}+6y_{j3},\\quad j=1,2\\\\y_{j1}+y_{j2}+y_{j3}&=1,\\quad y_{jk}\\in\\{0,1\\}\\end{aligned}$$'
     +'The two rows and the objective stay as they are, written in $p_1$ and $p_2$.<br>'
     +'<b>Solution — (b).</b> Each transmitter has $3$ levels, so there are $3\\cdot3=9$ pairs.<br>'
     +'<b>Solution — (c).</b> Test each pair against both rows:'
     +tab(['$(p_1,p_2)$', '$p_1+p_2$', '$2p_1+p_2$', '$z$'], [
        ['$(1,1)$', '$2$', '$3$', '$5$'], ['$(1,3)$', '$4$', '$5$', '$11$'], ['$(1,6)$', '$7$', '$8$', '$20$'],
        ['$(3,1)$', '$4$', '$7$', '$9$'], ['$(3,3)$', '$6$', '$9$', '$15$'], ['$(3,6)$', '$9$ ✗', '$12$', '–'],
        ['$(6,1)$', '$7$', '$13$ ✗', '–'], ['$(6,3)$', '$9$ ✗', '$15$ ✗', '–'], ['$(6,6)$', '$12$ ✗', '$18$ ✗', '–']], 'Every pair of power levels')
     +'The optimum is $(p_1,p_2)=(1,6)$ with $z^{*}=2+18=20$: $y_{11}=1$ and $y_{23}=1$.<br>'
     +'<b>Solution — (d).</b> Add the value $0$: $p_1=0y_{10}+1y_{11}+3y_{12}+6y_{13}$ and $y_{10}+y_{11}+y_{12}+y_{13}=1$. The new pairs $(0,1)$, $(0,3)$ and $(0,6)$ give $3$, $9$ and $18$, all below $20$. The answer stays $(1,6)$.<br>'
     +'<b>Check.</b> At $(1,6)$: $1+6=7\\le8$ and $2+6=8\\le12$. The richer pair $(3,6)$ would give $24$ but breaks $9\\le8$.',
  err:'Writing $1\\le p_j\\le6$ with $p_j$ integer. That also allows $2$, $4$ and $5$ W, which the transmitter cannot use.',
  figSol:()=>PLOT.tree({w:640, h:320, bw:86, bh:56, nodes:[
    {id:0, parent:null, lines:['\\text{choose }p_1']},
    {id:1, parent:0, lines:['p_1=1', 'z=20'], star:true},
    {id:2, parent:0, lines:['p_1=3', 'z=15'], pruned:true, reason:'15<20'},
    {id:3, parent:0, lines:['p_1=6', '\\text{none}'], pruned:true, reason:'\\text{no }p_2'}], aria:'Best second power for each first power'}) },

{ id:'D5-14', module:'M5', type:'model', src:'CH5 s.39–40',
  checks:[{label:'(d) logic model', model:INT(true, MAX([6,5,4,-4,-2], L([3,4,2,0,0],'<=',7), L([1,1,0,-1,0],'<=',1), L([0,1,0,0,-1],'<=',0), L([0,0,1,0,-1],'<=',0),
             L([1,0,0,0,0],'<=',1), L([0,1,0,0,0],'<=',1), L([0,0,1,0,0],'<=',1), L([0,0,0,1,0],'<=',1), L([0,0,0,0,1],'<=',1)),
           ), ans:{x:[1,0,1,0,1], z:8}, text:{model:false, x:false}}],
  stem:'Three links $x_1,x_2,x_3\\in\\{0,1\\}$ carry $6$, $5$ and $4$ units and use $3$, $4$ and $2$ units of energy, with $7$ available. If links $1$ and $2$ are both on, they interfere and $4$ units are lost. If link $2$ or link $3$ is on, a gateway costing $2$ must be on.',
  parts:['(6 points) Model the interference with a binary $d=x_1$ AND $x_2$.',
         '(5 points) Model the gateway with a binary $g=x_2$ OR $x_3$.',
         '(5 points) Write the full model. Which of the logic rows can be left out, and why?',
         '(9 points) Solve the model by listing the feasible link plans.'],
  sol:'<b>Given.</b> Throughputs $6,5,4$. Energies $3,4,2$ with budget $7$. A loss of $4$ when $x_1=x_2=1$. A gateway cost $2$ when $x_2=1$ or $x_3=1$.<br>'
     +'<b>Find.</b> The AND and OR rows, the model, and the optimum.<br>'
     +'<b>Method.</b> AND: $d\\le x_1$, $d\\le x_2$, $d\\ge x_1+x_2-1$. OR: $g\\ge x_2$, $g\\ge x_3$, $g\\le x_2+x_3$.<br>'
     +'<b>Solution — (a).</b> $d\\ge x_1+x_2-1$ forces $d=1$ when both links are on. $d\\le x_1$ and $d\\le x_2$ force $d=0$ when either is off.<br>'
     +'<b>Solution — (b).</b> $g\\ge x_2$ and $g\\ge x_3$ force $g=1$ when either link is on. $g\\le x_2+x_3$ forces $g=0$ when both are off.<br>'
     +'<b>Solution — (c).</b> $$\\begin{aligned}\\max z&=6x_1+5x_2+4x_3-4d-2g\\\\3x_1+4x_2+2x_3&\\le7\\\\d&\\ge x_1+x_2-1\\\\g\\ge x_2,\\ \\ g&\\ge x_3\\end{aligned}$$'
     +'All variables are binary. The rows $d\\le x_1$, $d\\le x_2$ and $g\\le x_2+x_3$ can be left out: $d$ and $g$ only lower $z$, so the maximization sets them to $0$ whenever the kept rows allow it.<br>'
     +'<b>Solution — (d).</b> List the plans within the energy budget. $d$ and $g$ follow from the links:'
     +tab(['$(x_1,x_2,x_3)$', 'Energy', '$d$', '$g$', '$z$'], [
        ['$(0,0,0)$', '$0$', '$0$', '$0$', '$0$'], ['$(1,0,0)$', '$3$', '$0$', '$0$', '$6$'], ['$(0,1,0)$', '$4$', '$0$', '$1$', '$3$'],
        ['$(0,0,1)$', '$2$', '$0$', '$1$', '$2$'], ['$(1,1,0)$', '$7$', '$1$', '$1$', '$5$'], ['$(1,0,1)$', '$5$', '$0$', '$1$', '$8$'],
        ['$(0,1,1)$', '$6$', '$0$', '$1$', '$7$']], 'Every link plan within the energy budget')
     +'The plan $(1,1,1)$ needs $9>7$. The optimum is $\\mathbf x^{*}=(1,0,1)$ with $d=0$, $g=1$ and $z^{*}=6+4-2=8$.<br>'
     +'<b>Check.</b> Energy $3+2=5\\le7$. $d=0\\ge1+0-1$. $g=1\\ge0$ and $g=1\\ge1$. The plan $(1,1,0)$ earns $11$ but loses $4$ and pays $2$: $5<8$.',
  err:'Writing $d=x_1x_2$. A product of variables is not linear. The three rows replace it.',
  figSol:()=>PLOT.tree({w:640, h:320, bw:96, bh:56, nodes:[
    {id:0, parent:null, lines:['\\text{choose }x_1']},
    {id:1, parent:0, lines:['x_1=1', 'z=8'], star:true},
    {id:2, parent:0, lines:['x_1=0', 'z=7'], pruned:true, reason:'7<8'}], aria:'Best plan with link 1 on and off'}) }

]);

/* ======================================================================
   The scene that carries them.
   ====================================================================== */
window.DRILL_M5 = [

{ id:'m5-drill', module:'M5', nav:'Module 5 · practice questions',
  title:'Module 5 — practice questions',
  objective:'Fourteen open-ended questions with worked solutions on Dakin and Balas branch and bound and on MIP formulation.',
  keywords:'practice questions module 5 integer program branch and bound dakin balas binary fixed charge either-or k out of n discrete logic',
  steps:0, blocks:[
  {t:'eyebrow', text:'Module 5 · Practice D5-01 … D5-14'},
  {t:'title', text:'Practice questions'},
  {t:'small', html:'Work each question before opening its solution. Solve the LP of every node, write down why each node ends, and check the final plan against every constraint.'},
  {t:'rule', short:true},
  {t:'drill', module:'M5'}
]}

];
})();
