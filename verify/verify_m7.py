#!/usr/bin/env python3
"""Recompute every number stated on the Module 7 slides (88_scenes_m7.js), in
notes chapter 7 (notes/src/c7.js) and the fixed cases of the laboratory
(77_labs_m7.js).

Part 1 reads the scenes and laboratory cases through extract.js. Every flow
model (min-cost flow, transportation, assignment) is solved again by SciPy
(HiGHS) and NetworkX (flowcheck.py), the shortest route of the grid by a
hand-written Dijkstra and NetworkX (graphcheck.py), the side-constraint model
exactly by its corners (modelcheck.py). The stated numbers must appear in
the scene text.
Part 2 holds the data of the examples written out here a second time, checks
that the pages carry the same data (the scene models and NET7.DATA, read by
node), and recomputes every other stated number from this copy: route costs,
substitutions, determinants, cycle costs, every allowed assignment, the ties
between optima, the grid's maximum flow, its three minimum cuts and its two
minimum spanning trees, and the numbers of the notes.

Run with the project venv:   cd verify && ../.venv/bin/python verify_m7.py
Test the checks on a changed copy: verify_m7.py --swap 88_scenes_m7.js=/tmp/x.js
(also 77_labs_m7.js=... and c7.js=...)"""
import itertools, json, os, re, subprocess, sys
import numpy as np
import networkx as nx
from fractions import Fraction as Fr
from scipy.optimize import linprog, milp, LinearConstraint, Bounds
import modelcheck

P, F = [], []
def chk(name, ok, msg=''):
    """Record and print one PASS/FAIL line."""
    (P if ok else F).append(name)
    print(("PASS  " if ok else "FAIL  ") + name + ("" if ok else "\n      " + str(msg)))

def eq(name, got, want):
    """Exact comparison of a computed value with the stated one."""
    chk(f"{name} = {want}", got == want, f"got {got}")

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..')

# ---- part 1: the machine-readable models of the scenes and the laboratory ----
SWAP = dict(a.split('=', 1) for a in sys.argv[sys.argv.index('--swap') + 1:sys.argv.index('--swap') + 2]) if '--swap' in sys.argv else {}
DATA = modelcheck.load('M7', SWAP)
SCN = {s['id']: s for s in DATA['scenes']}
TEXT = {s['id']: modelcheck.norm(s['text']) for s in DATA['scenes']}
n1 = modelcheck.run_all(DATA['scenes'], chk)
labs = [l for l in DATA['labs'] if l['lab'] == 'T7']
n2 = modelcheck.run_all(labs, chk)
chk(f"scene models checked: {n1}, laboratory cases: {n2}", n1 == 12 and n2 == 3)
def says(sid, *tex):
    """Each TeX fragment appears in the scene text (spacing removed)."""
    for s in tex:
        chk(f"{sid} states {s}", modelcheck.norm(s) in TEXT[sid])
def model(sid, k=0):
    return SCN[sid]['checks'][k]['model']

# NET7.DATA as the pages hold it, read by node from 77_labs_m7.js
LABJS = SWAP.get('77_labs_m7.js', os.path.join(ROOT, 'build', 'src', '77_labs_m7.js'))
NET = json.loads(subprocess.check_output(['node', '-e',
    "const fs=require('fs'),vm=require('vm');const any=new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>'':any,apply:()=>any});"
    "const c={Math,JSON,Object,Array,String,Number,Symbol,PLOT:any,APP:any,LP:any,LABS:{KIT:any}};c.window=c;vm.createContext(c);"
    "vm.runInContext(fs.readFileSync(process.argv[1],'utf8'),c);console.log(JSON.stringify(c.NET7.DATA));", LABJS]))

# ---- the data, written out here from the lecture examples ---------------------
INF = None
# 7.1 the flow network: inner arcs (tail, head, lower, upper, cost), outside arcs
F4 = [("A","B",0,INF,0), ("A","C",0,6,0), ("A","D",0,3,Fr("2.5")), ("B","D",4,INF,Fr("3.7")), ("C","D",0,INF,Fr("0.5"))]
F4X = [("O","A",0,12,5), ("C","O",0,4,-6), ("D","O",8,8,0)]       # O: outside the network
# 7.3 transportation: gateways A B C, cells D E F, seven links
TS, TD = {"A": 5, "B": 3, "C": 3}, {"D": 3, "E": 3, "F": 3}
TC = {"AD": 3, "AE": 1, "BD": 4, "BE": 2, "BF": 4, "CE": 3, "CF": 3}
# 7.3 assignment: transmitters A..D, channels 1..4, None = not allowed
AC = {"A": [INF, 9, 7, 13], "B": [16, 13, 8, INF], "C": [10, INF, 6, 15], "D": [11, INF, 13, 17]}
# 7.3 transshipment: (tail, head, capacity, cost) and supplies
T8 = [("A","B",5,1), ("A","D",20,3), ("A","F",25,6), ("B","D",10,2), ("B","E",15,3), ("C","E",10,2),
      ("C","H",25,5), ("D","F",15,2), ("D","G",20,3), ("E","G",15,2), ("E","H",20,3), ("G","F",20,1)]
B8 = {"A": 20, "B": 25, "C": 15, "D": 0, "E": 0, "F": -10, "G": -20, "H": -30}
# 7.4 the grid: row tables H (k to k+1) and column tables V (k to k+5)
def grid(H, V):
    E = {}
    for r in range(5):
        for c in range(4): E[(5*r + c + 1, 5*r + c + 2)] = H[r][c]
    for c in range(5):
        for r in range(4): E[(5*r + c + 1, 5*r + c + 6)] = V[c][r]
    return E
W1 = grid([[2,5,3,6],[1,7,9,1],[9,3,6,3],[5,6,9,6],[9,9,7,4]], [[6,8,9,9],[4,9,7,8],[7,4,6,8],[8,6,8,5],[5,3,4,5]])
W2 = grid([[6,7,2,2],[9,1,7,2],[9,1,4,7],[1,3,7,9],[9,3,2,4]], [[3,4,7,9],[1,2,2,5],[9,7,1,3],[6,4,1,2],[1,2,4,5]])

# ---- the pages carry the same data ------------------------------------------
num = lambda v: None if v is None else Fr(str(v))
m = model('m7-ex-lp-c')
eq("data: F4 arcs, outside arcs included (scene model)", [tuple([a[0], a[1]] + [num(v) for v in a[2:]]) for a in m['arcs']],
   [tuple([a[0], a[1]] + [num(v) for v in a[2:]]) for a in F4 + F4X])
eq("data: F4 inner arcs (NET7.DATA)", [tuple([a[0], a[1]] + [num(v) for v in a[2:]]) for a in NET['F4']['arcs']],
   [tuple([a[0], a[1]] + [num(v) for v in a[2:]]) for a in F4])
eq("data: F4 outside arcs (NET7.DATA)", [(e[0], e[1], e[2], e[3], e[4]) for e in NET['F4']['ext']],
   [("A","in",0,12,5), ("C","out",0,4,-6), ("D","out",8,8,0)])
m = model('m7-ex-transport')
eq("data: transportation (scene model)", (m['s'], m['d'], m['c']),
   ([5, 3, 3], [3, 3, 3], [[3, 1, None], [4, 2, 4], [None, 3, 3]]))
eq("data: assignment (scene model)", model('m7-ex-assign')['c'], [AC[i] for i in "ABCD"])
m = model('m7-ex-transship')
eq("data: transshipment (scene model)", ([tuple(a) for a in m['arcs']], m['b']), ([(u, v, 0, c, w) for u, v, c, w in T8], B8))
eq("data: grid W1 (scene model)", {(int(a[0]), int(a[1])): a[2] for a in model('m7-sp-lp')['arcs']}, W1)
eq("data: grid W1 (NET7.DATA)", {(int(a[0]), int(a[1])): a[2] for a in NET['GRID']['W1']}, W1)
eq("data: grid W2 (NET7.DATA)", {(int(a[0]), int(a[1])): a[2] for a in NET['GRID']['W2']}, W2)
eq("data: grid W2 as capacities (scene model)", {(int(a[0]), int(a[1])): a[3] for a in model('m7-mf-lp')['arcs'] if a[3] is not None and int(a[0]) < int(a[1])}, W2)

# ---- 7.1 flow programs ----------------------------------------------------------
NODES = "ABCD"
INC = np.array([[(a[0] == v) - (a[1] == v) for a in F4] for v in NODES])
eq("m7-mcf: c_BD f_BD", Fr("3.7") * 4, Fr("14.8"))
says("m7-mcf", "3.7\\cdot4=14.8")
eq("m7-balance: row D of the incidence matrix (AB AC AD BD CD)", INC[3].tolist(), [0, 0, -1, -1, -1])
says("m7-balance", "-f_{AD}-f_{BD}-f_{CD}=-8")
eq("m7-incidence: row C", INC[2].tolist(), [0, -1, 0, 0, 1])
says("m7-incidence", "0,-1,0,0,1", "b_A\\in[0,12]", "b_C\\in[-4,0]", "b_D=-8")
eq("m7-incidence: every column sums to 0", INC.sum(axis=0).tolist(), [0] * 5)
eq("m7-ex-lp: number of flow variables (inner arcs)", len(F4), 5)
# the objective after the outside flows are substituted: f_in_A = AB+AC+AD, f_C_out = AC-CD
sub = {a[0] + a[1]: a[4] for a in F4}
for k in ("AB", "AC", "AD"): sub[k] += 5
sub["AC"] += -6; sub["CD"] += 6
eq("m7-ex-lp: substituted costs AB AC AD BD CD", [sub[k] for k in ("AB", "AC", "AD", "BD", "CD")], [5, -1, Fr("7.5"), Fr("3.7"), Fr("6.5")])
says("m7-ex-lp", "5f_{\\toA}-6f_{C\\to}+2.5f_{AD}+3.7f_{BD}+0.5f_{CD}", "5f_{AB}-f_{AC}+7.5f_{AD}+3.7f_{BD}+6.5f_{CD}",
     "f_{AC}\\le6", "f_{AD}\\le3", "f_{BD}\\ge4")
says("m7-ex-lp-b", "0\\lef_{AB}+f_{AC}+f_{AD}\\le12", "f_{BD}-f_{AB}=0", "-4\\lef_{CD}-f_{AC}\\le0", "-f_{AD}-f_{BD}-f_{CD}=-8")
# adding the four rows leaves the outside flows: every inner column sums to zero
eq("m7-ex-lp-b: rows A..D add to f_in_A - f_C_out - 8 (inner columns cancel)", INC.sum(axis=0).tolist(), [0] * 5)
# route costs of one unit, entry cost 5 included
RC = {"ABD": 5 + 0 + Fr("3.7"), "AD": 5 + Fr("2.5"), "ACD": 5 + 0 + Fr("0.5"), "sold": 5 + 0 - 6}
eq("m7-ex-lp-c: route costs", RC, {"ABD": Fr("8.7"), "AD": Fr("7.5"), "ACD": Fr("5.5"), "sold": -1})
says("m7-ex-lp-c", "5+0+3.7=8.7", "5+2.5=7.5", "5+0+0.5=5.5", "5+0-6=-1", "4(8.7)+4(5.5)+2(-1)", "34.8+22-2=54.8")
eq("m7-ex-lp-c: z* by routes", 4 * RC["ABD"] + 4 * RC["ACD"] + 2 * RC["sold"], Fr("54.8"))
def f4lp(lbd):
    """The flow network solved here: inner flows, outside flows, cost."""
    arcs = [a if a[:2] != ("B", "D") else ("B", "D", lbd, INF, a[4]) for a in F4] + F4X
    V = "ABCDO"
    r = linprog([float(a[4]) for a in arcs], A_eq=[[(a[0] == v) - (a[1] == v) for a in arcs] for v in V], b_eq=[0] * 5,
                bounds=[(float(a[2]), None if a[3] is None else float(a[3])) for a in arcs], method='highs')
    return {a[0] + a[1]: round(x, 9) for a, x in zip(arcs, r.x)}, round(r.fun, 9)
def f4range(lbd):
    """Least and largest value of every flow over the optimal flows (cost held at z*)."""
    arcs = [a if a[:2] != ("B", "D") else ("B", "D", lbd, INF, a[4]) for a in F4] + F4X
    c = [float(a[4]) for a in arcs]
    kw = dict(A_eq=[[(a[0] == v) - (a[1] == v) for a in arcs] for v in "ABCDO"], b_eq=[0] * 5,
              bounds=[(float(a[2]), None if a[3] is None else float(a[3])) for a in arcs], method='highs')
    z = linprog(c, **kw).fun
    out = []
    for j in range(len(arcs)):
        e = [0.0] * len(arcs); e[j] = 1.0
        lo = linprog(e, A_ub=[c], b_ub=[z + 1e-9], **kw).fun
        hi = -linprog([-v for v in e], A_ub=[c], b_ub=[z + 1e-9], **kw).fun
        out.append(round(hi - lo, 6))
    return out
fl, z = f4lp(4)
eq("m7-ex-lp-c: LP flow and cost", (fl, z), ({"AB": 4, "AC": 6, "AD": 0, "BD": 4, "CD": 4, "OA": 10, "CO": 2, "DO": 8}, 54.8))
eq("m7-ex-lp-c: the optimal flow is unique (every flow's range over the optima)", f4range(4), [0.0] * 8)
eq("m7-ex-lp-c: room left on (A,C) for sale", 6 - 4, 2)
eq("notes 7.1: a unit moved from (A,C,D) to (A,D) costs 2 and saves 1", (RC["AD"] - RC["ACD"], -RC["sold"]), (2, 1))

# ---- 7.2 unimodularity -----------------------------------------------------------
def tu(M):
    """Brute force: every square submatrix has determinant 0, +1 or -1."""
    M = np.array(M); m_, n_ = M.shape
    return all(round(np.linalg.det(M[np.ix_(R, C)])) in (-1, 0, 1)
               for k in range(1, min(m_, n_) + 1)
               for R in itertools.combinations(range(m_), k) for C in itertools.combinations(range(n_), k))
subm = INC[np.ix_([2, 3], [2, 4])]          # rows C, D; columns (A,D), (C,D)
eq("m7-tu: submatrix rows C,D columns (A,D),(C,D)", subm.tolist(), [[0, 1], [-1, -1]])
eq("m7-tu: its determinant", round(np.linalg.det(subm)), 1)
says("m7-tu", "0\\cdot(-1)-1\\cdot(-1)=1")
chk("m7-tu: the incidence matrix of the flow network is TU", tu(INC))
chk("m7-tu: a row 4x1 + x2 is not TU", not tu([[1, 1], [4, 1]]))
cells = list(TC)
TPM = [[int(k[0] == i) for k in cells] for i in "ABC"] + [[int(k[1] == j) for k in cells] for j in "DEF"]
chk("m7-tu-net: the transportation matrix (7 links) is TU", tu(TPM))
NEG = TPM[:3] + [[-v for v in r] for r in TPM[3:]]
chk("m7-tu-net: with the demand rows negated every column holds one +1 and one -1",
    all(sorted(c) == [-1, 0, 0, 0, 0, 1] for c in zip(*NEG)))
chk("m7-tu-net: incidence matrix with identity rows stacked under it is TU", tu(np.vstack([INC, np.eye(5, dtype=int)])))
eq("m7-integral: the costs 2.5, 3.7, 0.5 are not integral, the flow is", ([a[4].denominator for a in F4[2:]], all(float(v).is_integer() for v in fl.values())), ([2, 10, 2], True))
fh, zh = f4lp(Fr("4.5"))
eq("m7-ex-tu: LP flow and cost with l_BD = 4.5", (fh, zh), ({"AB": 4.5, "AC": 6, "AD": 0, "BD": 4.5, "CD": 3.5, "OA": 10.5, "CO": 2.5, "DO": 8}, 55.9))
eq("m7-ex-tu: the optimal flow is unique", f4range(Fr("4.5")), [0.0] * 8)
eq("m7-ex-tu: flows that end in a half", sum(1 for v in fh.values() if v % 1 == 0.5), 5)
eq("m7-ex-tu: z* by routes", Fr("4.5") * RC["ABD"] + Fr("3.5") * RC["ACD"] + Fr("2.5") * RC["sold"], Fr("55.9"))
eq("m7-ex-tu: the three products", (Fr("4.5") * Fr("8.7"), Fr("3.5") * Fr("5.5")), (Fr("39.15"), Fr("19.25")))
says("m7-ex-tu", "4.5(8.7)+3.5(5.5)+2.5(-1)", "39.15+19.25-2.5=55.9", "8-4.5=3.5", "0+4.5+3.5=8", "6-3.5=2.5\\le4", "4.5+6+0=10.5\\le12")
# m7-side: the integer version
eq("m7-side: binary optimum (x1 = 1 breaks 4x1 + x2 <= 2)", min(x1 + 3 * x2 for x1, x2 in [(1, 0), (0, 1)] if 4 * x1 + x2 <= 2), 3)
eq("m7-side: x1 <= 1/3 from 4x1 + (1 - x1) <= 2", Fr(2 - 1, 4 - 1), Fr(1, 3))
eq("m7-side: z = 3 - 2 x1 at x1 = 1/3", 3 - 2 * Fr(1, 3), Fr(7, 3))

# ---- 7.3 transportation, assignment, transshipment ---------------------------
def tplp(fix=None, srel='<='):
    """The transportation LP; fix = a link forced to carry at least one unit."""
    c = [TC[k] for k in cells]
    Aeq = [[int(k[1] == j) for k in cells] for j in TD]
    Aub = [[int(k[0] == i) for k in cells] for i in TS]
    bnd = [(1 if k == fix else 0, None) for k in cells]
    if srel == '=':
        return linprog(c, A_eq=Aeq + Aub, b_eq=list(TD.values()) + list(TS.values()), bounds=bnd, method='highs')
    return linprog(c, A_ub=Aub, b_ub=list(TS.values()), A_eq=Aeq, b_eq=list(TD.values()), bounds=bnd, method='highs')
eq("m7-transport: total supply and demand", (sum(TS.values()), sum(TD.values())), (11, 9))
says("m7-transport", "11\\ge9")
eq("m7-ex-transport: variables (links)", len(TC), 7)
eq("m7-ex-transport: pairs with no link", 3 * 3 - len(TC), 2)
eq("m7-ex-transport: LP optimum", round(tplp().fun, 9), 22)
eq("m7-ex-transport: supply rows written as equalities are infeasible", tplp(srel='=').status, 2)
PL1 = {"AD": 2, "AE": 3, "BD": 1, "CF": 3}
PL2 = {"AD": 3, "AE": 2, "BE": 1, "CF": 3}
def tpok(pl):
    """A plan meets every demand, keeps every supply, and its cost."""
    ok = all(sum(v for k, v in pl.items() if k[1] == j) == d for j, d in TD.items())
    ok = ok and all(sum(v for k, v in pl.items() if k[0] == i) <= s for i, s in TS.items())
    return ok, sum(TC[k] * v for k, v in pl.items())
eq("m7-ex-transport: the stated plan is feasible and costs 22", tpok(PL1), (True, 22))
eq("m7-ex-transport: gateway B keeps", TS["B"] - 1, 2)
eq("m7-ex-transport: cost terms", [TC[k] * v for k, v in PL1.items()], [6, 3, 4, 9])
says("m7-ex-transport-plan", "x_{AD}=2", "x_{AE}=3", "x_{BD}=1", "x_{CF}=3", "3(2)+1(3)+4(1)+3(3)=22", "3-1=2")
# the plan built by taking links in order of cost, each gets min(supply left, demand left)
left_s, left_d, built = dict(TS), dict(TD), {}
for k in sorted(TC, key=lambda k: (TC[k], k)):
    q = min(left_s[k[0]], left_d[k[1]])
    if q > 0:
        built[k] = q; left_s[k[0]] -= q; left_d[k[1]] -= q
eq("m7-ex-transport-plan: cheapest-link-first plan", built, PL1)
eq("m7-ex-transport-plan: link order by cost", sorted(TC, key=lambda k: (TC[k], k)), ["AE", "BE", "AD", "CE", "CF", "BD", "BF"])
says("m7-ex-transport-plan", "\\min(5,3)=3", "\\min(5-3,3)=2", "\\min(3,3)=3", "\\min(3,3-2)=1")
says("m7-ex-transport", "x_{AD}+x_{AE}\\le5", "x_{BF}+x_{CF}=3", "5+3+3=11")
eq("m7-ex-transport-b: second optimal plan feasible, cost 22", tpok(PL2), (True, 22))
says("m7-ex-transport-b", "x_{AD}=3", "x_{AE}=2", "x_{BE}=1", "x_{CF}=3")
cyc = {"BE": TC["BE"] - TC["AE"] + TC["AD"] - TC["BD"], "BF": TC["BF"] - TC["CF"],
       "CE": TC["CE"] - TC["AE"] + TC["AD"] - TC["BD"] + TC["BF"] - TC["CF"]}
eq("m7-ex-transport-b: cycle costs", cyc, {"BE": 0, "BF": 1, "CE": 2})
eq("m7-ex-transport-b: each is the cheapest cost of one unit on that link (LP)",
   {k: round(tplp(k).fun - 22, 9) for k in cyc}, {"BE": 0, "BF": 1, "CE": 2})
says("m7-ex-transport-b", "+2-1+3-4=0", "+4-3=1", "+3-1+3-4+4-3=2")
# the optimal face: x_BE runs from 0 to 1, every other unused link stays at 0
def face(k, sense):
    c = [TC[q] for q in cells]
    e = [(sense if q == k else 0) for q in cells]
    r = linprog(e, A_ub=[[int(q[0] == i) for q in cells] for i in TS] + [c], b_ub=list(TS.values()) + [22 + 1e-9],
                A_eq=[[int(q[1] == j) for q in cells] for j in TD], b_eq=list(TD.values()), method='highs')
    return round(sense * r.fun, 6)
eq("m7-ex-transport-b: range of x_BE, x_BF, x_CE over the optimal plans",
   [(face(k, 1), face(k, -1)) for k in ("BE", "BF", "CE")], [(0, 1), (0, 0), (0, 0)])
# assignment
perms = sorted((sum(AC[i][p[n]] for n, i in enumerate("ABCD")), tuple(x + 1 for x in p))
               for p in itertools.permutations(range(4)) if all(AC[i][p[n]] is not None for n, i in enumerate("ABCD")))
eq("m7-ex-assign: allowed assignments and their costs", [v for v, _ in perms], [43, 43, 44, 46, 47, 48, 49, 53])
eq("m7-ex-assign: the two optima", sorted(p for v, p in perms if v == 43), [(2, 3, 4, 1), (4, 2, 3, 1)])
eq("m7-ex-assign: variables", sum(v is not None for r in AC.values() for v in r), 12)
says("m7-ex-assign", "16-4=12", "4!=24")
says("m7-ex-assign-b", "x_{A4}=x_{B2}=x_{C3}=x_{D1}=1", "13+13+6+11=43", "9+8+15+11=43")
eq("m7-ex-assign: rows list the allowed pairs of each transmitter and channel",
   ([[j + 1 for j, v in enumerate(AC[i]) if v is not None] for i in "ABCD"], [[i for i in "ABCD" if AC[i][j] is not None] for j in range(4)]),
   ([[2, 3, 4], [1, 2, 3], [1, 3, 4], [1, 3, 4]], [["B", "C", "D"], ["A", "B"], ["A", "B", "C", "D"], ["A", "C", "D"]]))
eq("m7-ex-assign-b: next cheapest after 43", sorted(v for v, _ in perms)[2], 44)
for v, p in perms:
    s = '+'.join(str(AC[i][p[n] - 1]) for n, i in enumerate("ABCD"))
    says("m7-ex-assign", f"{s}={v}" if v != 43 else f"{s}=\\mathbf{{{v}}}")
eq("m7-ex-assign: cheapest channel of A, B, C, D", [min((c, j + 1) for j, c in enumerate(AC[i]) if c is not None)[1] for i in "ABCD"], [3, 3, 3, 1])
keys = [(i, j) for i in "ABCD" for j in range(4) if AC[i][j] is not None]
r = linprog([AC[i][j] for i, j in keys], A_eq=[[int(k[0] == i) for k in keys] for i in "ABCD"] + [[int(k[1] == j) for k in keys] for j in range(4)],
            b_eq=[1] * 8, bounds=(0, 1), method='highs')
chk("m7-ex-assign: LP relaxation gives 43 with 0/1 values", round(r.fun, 9) == 43 and all(min(abs(x), abs(x - 1)) < 1e-9 for x in r.x), r)
# transshipment
def t8lp(arcs=T8, sense=None, k=None, zcap=None):
    A = [[(a[0] == v) - (a[1] == v) for a in arcs] for v in B8]
    c = [a[3] for a in arcs]
    if sense is None:
        return linprog(c, A_eq=A, b_eq=list(B8.values()), bounds=[(0, a[2]) for a in arcs], method='highs')
    e = [sense * (a[0] + a[1] == k) for a in arcs]
    r = linprog(e, A_ub=[c], b_ub=[zcap + 1e-9], A_eq=A, b_eq=list(B8.values()), bounds=[(0, a[2]) for a in arcs], method='highs')
    return round(sense * r.fun, 6)
eq("m7-ex-transship: LP optimum", round(t8lp().fun, 9), 325)
FT = {"AD": 20, "BD": 10, "BE": 15, "CH": 15, "DF": 10, "DG": 20, "EH": 15}
ok = all(0 <= FT.get(a[0] + a[1], 0) <= a[2] for a in T8) and all(
    sum(FT.get(a[0] + a[1], 0) * ((a[0] == v) - (a[1] == v)) for a in T8) == b for v, b in B8.items())
chk("m7-ex-transship: the stated flow meets every capacity and balance", ok)
eq("m7-ex-transship: cost terms of the stated flow", [FT[a[0] + a[1]] * a[3] for a in T8 if a[0] + a[1] in FT], [60, 20, 45, 75, 20, 60, 45])
eq("m7-ex-transship: their sum", 60 + 20 + 45 + 75 + 20 + 60 + 45, 325)
says("m7-ex-transship-b", "f_{AD}=20", "f_{BD}=10", "f_{BE}=15", "f_{CH}=15", "f_{DF}=10", "f_{DG}=20", "f_{EH}=15",
     "3(20)+2(10)+3(15)+5(15)+2(10)+3(20)+3(15)", "60+20+45+75+20+60+45=325", "2+3=5")
says("m7-ex-transship", "20+25+15=60", "10+20+30=60")
# 7.3 transshipment lower bound from node prices
PI = dict(zip("ABCDEFGH", (4, 3, 1, 0, -1, -2, -3, -4)))
eq("m7-ex-transship-c: sum of pi_v b_v", sum(PI[v] * b for v, b in B8.items()), 370)
eq("m7-ex-transship-c: nonzero reduced arc costs w - pi_i + pi_j", {u + v: w - PI[u] + PI[v] for u, v, c, w in T8 if w - PI[u] + PI[v]}, {"AD": -1, "BD": -1, "BE": -1, "GF": 2})
eq("m7-ex-transship-c: bound 370 minus the full capacities", 370 - 20 - 10 - 15, 325)
eq("m7-ex-transship-c: the capacities used are those of AD, BD, BE", [c for u, v, c, w in T8 if u + v in ("AD", "BD", "BE")], [20, 10, 15])
says("m7-ex-transship-c", "4(20)+3(25)+1(15)-2(-10)-3(-20)-4(-30)=370", "370-20-10-15=325")
# every balance row the scene writes: out-arcs with +, in-arcs with -, = b
ROWS = {v: (sorted(a[0] + a[1] for a in T8 if a[0] == v), sorted(a[0] + a[1] for a in T8 if a[1] == v), b) for v, b in B8.items()}
eq("m7-ex-transship: balance rows (out, in, b)", ROWS, {
    "A": (["AB", "AD", "AF"], [], 20), "B": (["BD", "BE"], ["AB"], 25), "C": (["CE", "CH"], [], 15),
    "D": (["DF", "DG"], ["AD", "BD"], 0), "E": (["EG", "EH"], ["BE", "CE"], 0), "F": ([], ["AF", "DF", "GF"], -10),
    "G": (["GF"], ["DG", "EG"], -20), "H": ([], ["CH", "EH"], -30)})
says("m7-ex-transship", "f_{AB}+f_{AD}+f_{AF}=20", "f_{BD}+f_{BE}-f_{AB}=25", "f_{DF}+f_{DG}-f_{AD}-f_{BD}=0",
     "f_{EG}+f_{EH}-f_{BE}-f_{CE}=0", "-f_{AF}-f_{DF}-f_{GF}=-10", "f_{GF}-f_{DG}-f_{EG}=-20", "-f_{CH}-f_{EH}=-30")
eq("m7-ex-transship: range of f_CE and f_CH over the optimal flows", [(t8lp(sense=1, k=k, zcap=325), t8lp(sense=-1, k=k, zcap=325)) for k in ("CE", "CH")], [(0, 5), (10, 15)])
eq("m7-ex-transship: f_AD, f_BD, f_DF, f_DG are the same in every optimum",
   [(t8lp(sense=1, k=k, zcap=325), t8lp(sense=-1, k=k, zcap=325)) for k in ("AD", "BD", "DF", "DG")], [(20, 20), (10, 10), (10, 10), (20, 20)])
# the two arcs whose direction is a reading: every reading keeps 325
for ab in (("A", "B"), ("B", "A")):
    for gf in (("G", "F"), ("F", "G")):
        arcs = [(ab[0], ab[1], 5, 1) if a[:2] == ("A", "B") else (gf[0], gf[1], 20, 1) if a[:2] == ("G", "F") else a for a in T8]
        eq(f"m7-ex-transship: optimum with arcs {''.join(ab)}, {''.join(gf)}", round(t8lp(arcs).fun, 9), 325)

# ---- the optima drawn in the figures (NET7.DATA) equal the ones computed above ----
inner = lambda d: {k: d[k] for k in ("AB", "AC", "AD", "BD", "CD")}
eq("drawn: F4 optimum and outside flows", (NET['F4']['opt'], NET['F4']['xopt'], num(NET['F4']['z'])),
   (inner(fl), {"A": fl["OA"], "C": fl["CO"], "D": fl["DO"]}, Fr("54.8")))
eq("drawn: F4 optimum with l_BD = 4.5", (NET['F4']['half']['opt'], NET['F4']['half']['xopt'], num(NET['F4']['half']['z'])),
   (inner(fh), {"A": fh["OA"], "C": fh["CO"], "D": fh["DO"]}, Fr("55.9")))
mat = lambda pl: [[pl.get(i + j, 0) for j in "DEF"] for i in "ABC"]
eq("drawn: the two transportation plans and z", (NET['TP3']['x'], NET['TP3']['x2'], NET['TP3']['z']), (mat(PL1), mat(PL2), 22))
eq("drawn: the two assignments (channel index per transmitter) and z", (NET['A44']['perm'], NET['A44']['perm2'], NET['A44']['z']),
   ([3, 1, 2, 0], [1, 2, 3, 0], 43))
chk("drawn: assignment perm and perm2 are the two optima", sorted(tuple(x + 1 for x in NET['A44'][k]) for k in ('perm', 'perm2'))
    == sorted(p for v, p in perms if v == 43) and NET['A44']['z'] == 43)
eq("drawn: transshipment flow and z", ({k: v for k, v in NET['TS8']['opt'].items() if v}, NET['TS8']['z']), (FT, 325))

# ---- 7.4 the grid ------------------------------------------------------------------
def dg(E):
    G = nx.Graph()
    for (u, v), w in E.items(): G.add_edge(u, v, weight=w)
    return G
G1 = dg(W1)
def dijkstra(E, s):
    """Labels by a hand-written Dijkstra on the two-way grid."""
    adj = {}
    for (u, v), w in E.items(): adj.setdefault(u, []).append((v, w)); adj.setdefault(v, []).append((u, w))
    d, done = {s: 0}, set()
    while len(done) < len(adj):
        u = min((x for x in d if x not in done), key=lambda x: d[x]); done.add(u)
        for v, w in adj[u]:
            if d[u] + w < d.get(v, 10**9): d[v] = d[u] + w
    return d
D1 = dijkstra(W1, 1)
eq("m7-sp-lp: labels (hand Dijkstra) = networkx", D1, dict(nx.single_source_dijkstra_path_length(G1, 1)))
eq("m7-sp-lp: labels of nodes 1..25 (NET7.DATA)", NET['GRID']['dist'], [D1[k] for k in range(1, 26)])
for k in range(1, 26):
    says("m7-ex-sp", f"{k}{{:}}\\,{D1[k]}")
ROUTE = [1, 2, 3, 4, 9, 10, 15, 20, 25]
eq("m7-sp-lp: the only shortest route", list(nx.all_shortest_paths(G1, 1, 25, weight='weight')), [ROUTE])
eq("drawn: grid route and its length (NET7.DATA)", ([int(v) for v in NET['GRID']['route']], NET['GRID']['len']), (ROUTE, 31))
eq("drawn: tree weight and flow value (NET7.DATA)", (NET['GRID']['weight'], NET['GRID']['value']), (63, 9))
eq("m7-sp-lp: route weights", [W1.get((a, b), W1.get((b, a))) for a, b in zip(ROUTE, ROUTE[1:])], [2, 5, 3, 8, 1, 3, 4, 5])
says("m7-sp-lp", "2+5+3+8+1+3+4+5=31")
A1 = list(W1) + [(v, u) for u, v in W1]
r = linprog([W1.get(a, W1.get((a[1], a[0]))) for a in A1], A_eq=[[(a[0] == v) - (a[1] == v) for a in A1] for v in range(1, 26)],
            b_eq=[1 if v == 1 else -1 if v == 25 else 0 for v in range(1, 26)], bounds=(0, None), method='highs')
chk("m7-sp-lp: the flow LP gives 31 with 0/1 flows", round(r.fun, 9) == 31 and all(min(abs(x), abs(x - 1)) < 1e-9 for x in r.x), r.fun)
# every label but node 1 is the least neighbour label plus the link delay
chk("m7-sp-lp: every label is the least neighbour label plus the delay",
    all(D1[v] == min(D1[u] + G1[u][v]['weight'] for u in G1[v]) for v in range(2, 26)))
eq("notes 7.4: d_20 = min(d15+4, d19+6, d25+5) and d_25 = min(26+5, 35+4)",
   (min(D1[15] + 4, D1[19] + 6, D1[25] + 5), min(D1[20] + 5, D1[24] + 4)), (26, 31))
eq("m7-ex-sp: neighbours of 20 and of 25", (sorted(G1[20]), sorted(G1[25])), ([15, 19, 25], [20, 24]))
eq("m7-ex-sp: the delays used", (G1[15][20]['weight'], G1[19][20]['weight'], G1[20][25]['weight'], G1[24][25]['weight']), (4, 6, 5, 4))
eq("m7-ex-sp: labels d15, d19, d24", (D1[15], D1[19], D1[24]), (22, 31, 35))
eq("m7-ex-sp: d_20 = min(22+4, 31+6), node 25 reached later", (min(22 + 4, 31 + 6), D1[25] + 5 > 26), (26, True))
eq("m7-ex-sp: d_25 = min(26+5, 35+4); ask: 26+5 < 35+4", (min(26 + 5, 35 + 4), 26 + 5 < 35 + 4, 35 + 4), (31, True, 39))
says("m7-ex-sp", "d_{20}=\\min(22+4,31+6)=26", "d_{25}=\\min(26+5,35+4)=31", "26+5=31", "35+4=39", "d_1=0", "$46$")
eq("m7-ex-sp / notes 7.4: the route 1-6-7-8-9-14-19-24-25 costs 46", sum(G1[a][b]['weight'] for a, b in zip([1,6,7,8,9,14,19,24,25], [6,7,8,9,14,19,24,25])), 46)
# maximum flow on W2 read as capacities
A2 = list(W2) + [(v, u) for u, v in W2]
U2 = {a: W2.get(a, W2.get((a[1], a[0]))) for a in A2}
r = linprog([0] * len(A2) + [-1], A_eq=[[(a[0] == v) - (a[1] == v) for a in A2] + [-(v == 1) + (v == 25)] for v in range(1, 26)],
            b_eq=[0] * 25, bounds=[(0, U2[a]) for a in A2] + [(0, None)], method='highs')
DG2 = nx.DiGraph(); [DG2.add_edge(u, v, capacity=c) for (u, v), c in U2.items()]
eq("m7-mf-lp: maximum flow (LP, networkx)", (round(-r.fun, 9), nx.maximum_flow_value(DG2, 1, 25)), (9, 9))
says("m7-mf-lp", "F^{*}=9")
FL = {tuple(int(x) for x in k.split('-')): v for k, v in NET['GRID']['flow'].items()}
ok = all(0 <= v <= W2[a] for a, v in FL.items()) and all(
    sum(v * ((a[0] == n) - (a[1] == n)) for a, v in FL.items()) == (9 if n == 1 else -9 if n == 25 else 0) for n in range(1, 26))
chk("m7-mf-lp: the drawn flow (NET7.DATA) meets every capacity and balance, value 9", ok)
# m7-ex-mf-b: seven routes, each carrying the least capacity left on it, build the drawn flow
ROUTES = [([1, 2, 3, 4, 5, 10, 15, 20, 25], 1, (5, 10)), ([1, 2, 3, 8, 13, 14, 15, 20, 25], 3, (15, 20)),
          ([1, 2, 3, 8, 13, 14, 19, 20, 25], 1, (13, 14)), ([1, 2, 7, 8, 13, 18, 19, 24, 25], 1, (1, 2)),
          ([1, 6, 11, 12, 17, 18, 19, 24, 25], 1, (19, 24)), ([1, 6, 11, 12, 17, 22, 23, 24, 25], 1, (12, 17)),
          ([1, 6, 11, 16, 17, 22, 23, 24, 25], 1, (1, 6))]
RES, SUMF = dict(W2), {}
for rt, d, arc in ROUTES:
    arcs = list(zip(rt, rt[1:]))
    eq(f"m7-ex-mf-b: route {rt} carries its bottleneck and fills {arc}", (min(RES[a] for a in arcs), RES[arc]), (d, d))
    for a in arcs: RES[a] -= d; SUMF[a] = SUMF.get(a, 0) + d
    says("m7-ex-mf-b", ",".join(map(str, rt)) + f"&:{d}({arc[0]},{arc[1]})")
eq("m7-ex-mf-b: the seven routes add up to the drawn flow", SUMF, {a: v for a, v in FL.items() if v})
eq("m7-ex-mf-b: arcs out of node 1 are full after the routes", (RES[(1, 2)], RES[(1, 6)]), (0, 0))
says("m7-ex-mf-b", "F^{*}=1+3+1+1+1+1+1=9", "6+3=9")
eq("m7-ex-mf: variables (80 arc flows and F)", (len(A2), len(A2) + 1), (80, 81))
says("m7-mf-lp", "6", "3")
# every s-t cut of capacity 9: X holds node 1, any subset of nodes 2..24, never 25
S = np.arange(1 << 23, dtype=np.int64)
inX = lambda v: np.ones(len(S), bool) if v == 1 else np.zeros(len(S), bool) if v == 25 else ((S >> (v - 2)) & 1).astype(bool)
cap = np.zeros(len(S), dtype=np.int64)
for (u, v), c in U2.items():
    cap += c * (inX(u) & ~inX(v))
low = int(cap.min())
cuts = sorted(sorted({1} | {v for v in range(2, 25) if (int(s) >> (v - 2)) & 1}) for s in S[cap == low])
eq("m7-cut-lp: minimum cut capacity (all 2^23 cuts)", low, 9)
eq("m7-cut-lp: the minimum cuts, as the side of node 1",
   [c if len(c) < 3 else ('all but', sorted(set(range(1, 26)) - set(c))) for c in cuts], [[1], ('all but', [24, 25]), ('all but', [25])])
eq("m7-cut-lp: arcs out of each minimum cut",
   [sorted((u, v) for (u, v) in U2 if u in c and v not in c) for c in cuts],
   [[(1, 2), (1, 6)], [(19, 24), (20, 25), (23, 24)], [(20, 25), (24, 25)]])
says("m7-cut-lp", "(20,25),(24,25)", "(19,24),(23,24),(20,25)", "6+3=9", "z^{*}=9")
def mincut(integral):
    """min sum u x, x_ij >= y_i - y_j, y_1 = 1, y_25 = 0; variables [x..., y...]."""
    n = len(A2)
    A = [[-(k == i) for k in range(n)] + [(q == a[0]) - (q == a[1]) for q in range(1, 26)] for i, a in enumerate(A2)]
    lo, hi = [0] * (n + 25), [1] * (n + 25)
    lo[n] = 1; hi[n + 24] = 0
    res = milp([U2[a] for a in A2] + [0] * 25, constraints=[LinearConstraint(A, -np.inf, 0)], bounds=Bounds(lo, hi),
               integrality=[1 if integral else 0] * (n + 25))
    return round(res.fun, 9)
eq("m7-cut-lp: binary program and its LP relaxation", (mincut(True), mincut(False)), (9, 9))
# minimum spanning tree on W2
G2 = dg(W2)
def kruskal(E):
    part = {v: v for e in E for v in e}
    def root(v):
        while part[v] != v: v = part[v]
        return v
    T = []
    for (u, v), w in sorted(E.items(), key=lambda kv: (kv[1], kv[0])):
        if root(u) != root(v): part[root(u)] = root(v); T.append((u, v))
    return T
TK = kruskal(W2)
eq("m7-mst-milp: weight (hand Kruskal, networkx)", (sum(W2[e] for e in TK), nx.minimum_spanning_tree(G2).size(weight='weight')), (63, 63))
TREE = sorted(tuple(int(x) for x in k.split('-')) for k in NET['GRID']['tree'])
chk("m7-mst-milp: the drawn tree (NET7.DATA) is a spanning tree of weight 63",
    len(TREE) == 24 and nx.is_tree(nx.Graph(TREE)) and nx.Graph(TREE).number_of_nodes() == 25 and sum(W2[e] for e in TREE) == 63)
# a minimum tree is unique unless a link outside it ties with the heaviest link on its tree path
T = nx.Graph(TREE)
ties = [((u, v), e) for (u, v), w in W2.items() if (u, v) not in TREE
        for e in [tuple(sorted(p)) for p in zip(nx.shortest_path(T, u, v), nx.shortest_path(T, u, v)[1:])] if W2[e] == w]
eq("m7-mst-milp: the only exchange that keeps weight 63", ties, [((21, 22), (16, 21))])
says("m7-mst-milp", "\\{21,22\\}", "\\{16,21\\}", "n=25", "o_j\\ge o_i+1", "0\\ge k", "o_i-o_j\\le n-2")
chk("m7-mst-milp: with 2<=o<=n the slack bound o_i-o_j<=n-2 holds and n-2<=n-1",
    max(a - b for a in range(2, 26) for b in range(2, 26)) == 25 - 2)
def mtz(E, n=25, r_=1, order=True, parents=True):
    """The tree program as the slide, the notes and the code state it; flags drop a row family."""
    arcs = list(E) + [(v, u) for u, v in E]
    w = [E.get(a, E.get((a[1], a[0]))) for a in arcs]
    nx_, no = len(arcs), n - 1
    rows, lb, ub = [], [], []
    for v in range(1, n + 1):
        if v == r_ or parents:
            rows.append([int(a[1] == v) for a in arcs] + [0] * no); lb.append(0 if v == r_ else 1); ub.append(lb[-1])
    oi = {v: k for k, v in enumerate(range(2, n + 1))}
    for k, (i, j) in enumerate(arcs):
        if order and i != r_ and j != r_:
            row = [0] * (nx_ + no); row[k] = n; row[nx_ + oi[i]] += 1; row[nx_ + oi[j]] -= 1
            rows.append(row); lb.append(-np.inf); ub.append(n - 1)
    res = milp(w + [0] * no, constraints=[LinearConstraint(rows, lb, ub)],
               bounds=Bounds([0] * nx_ + [2] * no, [1] * nx_ + [n] * no), integrality=[1] * nx_ + [0] * no)
    return round(res.fun), sum(1 for k in range(nx_) if res.x[k] > 0.5)
eq("m7-mst-milp: MTZ program value and number of arcs", mtz(W2), (63, 24))
chk("MTZ without the parent rows does not give the tree (cost 0, no arc)", mtz(W2, parents=False) == (0, 0), mtz(W2, parents=False))
chk("MTZ without the order rows does not give a tree of weight 63", mtz(W2, order=False) != (63, 24), mtz(W2, order=False))
says("m7-mst-milp", "63")
# 7.5 quick check
eq("m7-quick: b of a sink receiving 8", 0 - 8, -8)
eq("m7-quick: variables of a 4x4 assignment with four pairs not allowed", 4 * 4 - 4, 12)
says("m7-quick", "16-4=12")
# the laboratory's statement of size
eq("T7: variables and rows of a 3x3 problem", (3 * 3, 3 + 3), (9, 6))

# ---- notes chapter 7 ---------------------------------------------------------------
NP = SWAP.get('c7.js', os.path.join(ROOT, 'notes', 'src', 'c7.js'))
NOTES = open(NP).read().replace(' ', '')
for frag in ['\\\\sum_{i}x_{iv}&=1', '\\\\sum_{i}x_{ir}&=0', 'o_i-o_j+n\\\\,x_{ij}&\\\\len-1', '2\\\\leo_i&\\\\len',
             '4(8.7)+4(5.5)+2(-1)=34.8+22-2=54.8', '7.5-5.5=2', '6-4=2', '5f_{AB}-f_{AC}+7.5f_{AD}+3.7f_{BD}+6.5f_{CD}',
             '4.5(8.7)+3.5(5.5)+2.5(-1)=39.15+19.25-2.5=55.9', '3(2)+1(3)+4(1)+3(3)=22', '2-1+3-4=0', '4-3=1', '3-1+3-4+4-3=2',
             '13+13+6+11=43', '9+8+15+11=43', '$44$,$46$,$47$,$48$,$49$and$53$', '60+20+45+75+20+60+45=325',
             '2+5+3+8+1+3+4+5=31', '22+4=26', 'min(26+5,\\\\35+4)=31', '$v^{*}=9$', '$80$arcflows', '6+3=9', '2+2+5=9', '5+4=9',
             '$24$arcs', 'weight$63$', '$n=25$', '$11$exceeds', '$7$variables']:
    chk(f"notes 7 state {frag}", frag in NOTES)
# the grid maximum flow of the notes: the same seven routes as the scene, and their sum
for rt, d, arc in ROUTES:
    chk(f"notes 7 states route {rt}", (",".join(map(str, rt)) + "&:\\\\\\\\" + str(d) + "\\\\\\\\(" + f"{arc[0]},{arc[1]})") in NOTES)
chk("notes 7 states 1+3+1+1+1+1+1=9", "1+3+1+1+1+1+1=9" in NOTES and sum(d for _, d, _ in ROUTES) == 9)
# the stepwise examples of the notes: each step tied to the data
ACOST = lambda ch: sum(AC[t][c - 1] for t, c in zip("ABCD", ch))
for frag, ok in [('8-4.5=3.5', 8 - 4.5 == 3.5), ('6-3.5=2.5\\\\le4', 6 - 3.5 <= 4), ('4.5+6+0=10.5\\\\le12', 4.5 + 6 <= 12),
                 ('x_{AE}=\\\\min(5,3)=3', min(TS["A"], TD["E"]) == 3), ('x_{AD}=\\\\min(5-3,3)=2', min(TS["A"] - 3, TD["D"]) == 2),
                 ('x_{CF}=\\\\min(3,3)=3', min(TS["C"], TD["F"]) == 3), ('x_{BD}=\\\\min(3,3-2)=1', min(TS["B"], TD["D"] - 2) == 1),
                 ('$3-1=2$units', TS["B"] - 1 == 2), ('$16-4=12$variables', sum(c is not None and c != INF for r in AC.values() for c in r) == 12),
                 ('2,3,1,4&:\\\\9+8+10+17=44', ACOST([2, 3, 1, 4]) == 44), ('3,2,1,4&:\\\\7+13+10+17=47', ACOST([3, 2, 1, 4]) == 47),
                 ('3,2,4,1&:\\\\7+13+15+11=46', ACOST([3, 2, 4, 1]) == 46), ('2,1,3,4&:\\\\9+16+6+17=48', ACOST([2, 1, 3, 4]) == 48),
                 ('4,2,1,3&:\\\\13+13+10+13=49', ACOST([4, 2, 1, 3]) == 49), ('2,1,4,3&:\\\\9+16+15+13=53', ACOST([2, 1, 4, 3]) == 53),
                 ('20+25+15=60', B8["A"] + B8["B"] + B8["C"] == 60), ('10+20+30=60', -(B8["F"] + B8["G"] + B8["H"]) == 60),
                 ('3(20)+2(10)+3(15)+5(15)+2(10)+3(20)+3(15)', True),
                 ('4(20)+3(25)+1(15)-2(-10)-3(-20)-4(-30)=370', sum(PI[v] * b for v, b in B8.items()) == 370),
                 ('370-20-10-15=325', 370 - sum(c for u, v, c, w in T8 if u + v in ("AD", "BD", "BE")) == 325)]:
    chk(f"notes 7 state {frag}, true for the data", ok and frag in NOTES)
# the notes' figures carry the same grid tables and the same tree
for name, E in (('W1', W1), ('W2', W2)):
    m_ = re.search(r'const ' + name + r' = links\((\[\[.*?\]\]), (\[\[.*?\]\])\);', open(NP).read())
    eq(f"notes 7: grid {name} tables", grid(json.loads(m_.group(1)), json.loads(m_.group(2))) if m_ else None, E)
# the notes' flow figure: its arc list is the network above, its drawn flow the optimum
NTXT = open(NP).read()
m_ = re.search(r"const F4A = (\[\[.*?\]\]);", NTXT)
NF4 = json.loads(m_.group(1).replace("'", '"')) if m_ else None
eq("notes 7: figure arcs [tail, head, l, u, c]", [[a, b, l, u, float(c)] for a, b, l, u, c in NF4] if NF4 else None,
   [[a, b, l, u, float(c)] for a, b, l, u, c in F4])
m_ = re.search(r"const F4F = (\{.*?\});", NTXT)
NF4F = json.loads(re.sub(r"(\w+):", r'"\1":', m_.group(1))) if m_ else None
eq("notes 7: drawn flow is the LP optimum", NF4F, {k: v for k, v in fl.items() if k in ("AB", "AC", "AD", "BD", "CD")})
chk("notes 7: drawn flow within its figure bounds", bool(NF4 and NF4F) and all(
    l <= NF4F[a + b] and (u is None or NF4F[a + b] <= u) for a, b, l, u, c in NF4))
eq("notes 7: drawn tree", sorted(tuple(int(x) for x in k.split('-')) for k in re.findall(r"'(\d+-\d+)'", re.search(r'const TREE = \[(.*?)\];', open(NP).read(), re.S).group(1))), TREE)

print(f"\n{len(P)} passed, {len(F)} failed")
sys.exit(1 if F else 0)
