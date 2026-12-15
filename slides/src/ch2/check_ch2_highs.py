"""Second check of the Ch. 2 slide models with HiGHS (scipy.optimize.linprog / milp)."""
import numpy as np
from scipy.optimize import linprog, milp, LinearConstraint, Bounds
INF = np.inf
def solve(sense, c, rows, lb=None, integ=False):
    c = np.array(c, float); s = -1 if sense == 'max' else 1          # linprog minimizes
    A_ub, b_ub, A_eq, b_eq = [], [], [], []
    for a, rel, b in rows:                                            # sort rows by type
        if rel == '<=': A_ub.append(a); b_ub.append(b)
        elif rel == '>=': A_ub.append([-v for v in a]); b_ub.append(-b)
        else: A_eq.append(a); b_eq.append(b)
    lb = lb or [0]*len(c)
    if integ:                                                         # integer version via milp
        A = np.array(A_ub); r = milp(s*c, constraints=LinearConstraint(A, -INF, b_ub), integrality=np.ones(len(c)), bounds=Bounds(lb, INF))
        return r.status, r.x, None if r.x is None else s*r.fun
    r = linprog(s*c, A_ub=A_ub or None, b_ub=b_ub or None, A_eq=A_eq or None, b_eq=b_eq or None,
                bounds=[(l, None) for l in lb], method='highs')
    return r.status, r.x, None if r.x is None else s*r.fun
MIX = [([1,0],'<=',2), ([0,1],'<=',3), ([1,1],'<=',4)]
cases = {
 'mix': ('max', [15,10], MIX), 'mix_cap5': ('max', [15,10], MIX[:2]+[([1,1],'<=',5)]),
 'mix_c14': ('max', [14,10], MIX), 'mix_c8': ('max', [8,10], MIX), 'mix_tie': ('max', [10,10], MIX),
 'mix_units': ('max', [15,10], MIX[:2]+[([1,1],'<=',400)]),
 'spectrum': ('max', [3,2], [([1,1],'<=',10), ([1,0],'<=',6), ([2,1],'<=',14)]),
 'minx': ('min', [3,2], [([1,1],'>=',4), ([1,3],'>=',6)]),
 'minx_free': ('min', [3,2], [([1,1],'>=',4), ([1,3],'>=',6)], [-INF,-INF]),
 'unb_max': ('max', [1,1], [([-1,1],'<=',1), ([1,-2],'<=',2)]),
 'unb_min': ('min', [1,1], [([-1,1],'<=',1), ([1,-2],'<=',2)]),
 'infeas': ('max', [1,1], [([1,1],'<=',2), ([1,2],'>=',6)]),
 'round_lp': ('max', [1,2], [([-2,2],'<=',1), ([2,2],'<=',7)]),
 'conv_orig': ('min', [4,-1], [([-1,2],'>=',-3), ([1,1],'<=',5)], [0,-INF]),
 'conv_std': ('max', [-4,1,-1], [([1,-2,2],'<=',3), ([1,1,-1],'<=',5)]),
 'diet180': ('min', [4,3,2], [([30,10,5],'>=',180), ([20,40,10],'=',200), ([5,2,8],'<=',30)]),
 'diet175': ('min', [4,3,2], [([30,10,5],'>=',175), ([20,40,10],'=',200), ([5,2,8],'<=',30)]),
}
names = {0:'optimal', 2:'infeasible', 3:'unbounded'}
for k, v in cases.items():
    st, x, z = solve(*v)
    print(f"{k:11s} {names.get(st, st):11s} {None if x is None else np.round(x, 6).tolist()} {'' if z is None else round(z, 6)}")
st, x, z = solve('max', [1,2], cases['round_lp'][2], integ=True)
print(f"round_int   {names.get(st, st):11s} {np.round(x, 6).tolist()} {round(z, 6)}")
