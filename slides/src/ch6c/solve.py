"""Solve every model of the Ch. 6c deck with SciPy (HiGHS) and write results.json.
Every number, flow and node energy the slides state is read from results.json.
The 19-node network is built from its definition in data.py; site.json (node site_dump.js) gives the
site's tables and routings, which are checked against this model, never used to compute an optimum.
Run: <venv with scipy>/bin/python solve.py"""
import json
import numpy as np
from scipy.optimize import linprog
import data as d

SITE = json.load(open('site.json'))
A, NS, n = d.ARCS, d.NS, len(d.ARCS)
NV = n + 1                                        # 60 flows, then one added variable t (E, T or lambda)
CASES = {'total': (d.B1, None), 'minmax': (d.B1, None), 'life': (d.B1, 1e6), 'thr': (d.B2, 150.0), 'hop': (d.B3, 350.0)}
FAILS = []

def check(name, ok):
    """Record one assertion; the script fails at the end if any is false."""
    print(('PASS ' if ok else 'FAIL ') + name)
    if not ok: FAILS.append(name)

def near(a, b, tol=1e-6): return abs(a - b) <= tol * max(1, abs(b))

# ---- the site's data agrees with the definition ---------------------------------------------------
check('arc list = site arc list', [list(a) for a in A] == SITE['ARCS'])
for nm, T in (('B1', d.B1), ('B2', d.B2), ('B3', d.B3)):
    check(f'{nm} = site {nm}', all(SITE[nm][f'{i}-{j}'] == T[(i, j)] for i, j in A))
key = lambda s: tuple(map(int, s.split('-')))
BAL = {key(k): float(v) for k, v in SITE['BAL'].items()}
HOT = {key(k): float(v) for k, v in SITE['HOT'].items()}

def erow(v, eel=d.EEL):
    """Energy of node v as a row over the variables (electronics energy eel)."""
    r = np.zeros(NV)
    for k, (i, j) in enumerate(A):
        if i == v: r[k] += d.ETX[(i, j)] - d.EEL + eel
        if j == v: r[k] += eel
    return r

def model(obj, B=None, E0=None, eel=d.EEL):
    """(c, A_ub, b_ub, A_eq, b_eq, bounds) of one objective; a maximization is min of -t."""
    if B is None: B, E0 = CASES[obj]
    Aeq, beq, Aub, bub = [], [], [], []
    for v in NS:                                  # balance: out - in = 1 (or T, lambda); the sink row is implied
        r = np.zeros(NV)
        for k, (i, j) in enumerate(A): r[k] += (i == v) - (j == v)
        if obj in ('life', 'thr'): r[n] = -1; Aeq.append(r); beq.append(0)
        else: Aeq.append(r); beq.append(1)
    c = np.zeros(NV); bounds = [(0, None)] * n + [(0, 0)]
    if obj == 'total':
        c = sum(erow(v, eel) for v in NS)
    elif obj == 'minmax':
        c[n] = 1; bounds[n] = (0, None)
        for v in NS: r = erow(v, eel); r[n] = -1; Aub.append(r); bub.append(0)
    else:
        for v in NS: Aub.append(erow(v, eel)); bub.append(E0)
        if obj == 'hop': c[:n] = 1
        else: c[n] = -1; bounds[n] = (0, 1 if obj == 'thr' else None)
    for k, a in enumerate(A):                     # bandwidth: f <= B a round, or f <= T B over the lifetime
        r = np.zeros(NV); r[k] = 1
        if obj == 'life': r[n] = -B[a]; Aub.append(r); bub.append(0)
        else: Aub.append(r); bub.append(B[a])
    return [c, np.array(Aub), np.array(bub, float), np.array(Aeq), np.array(beq, float), bounds]

def lp(c, Aub, bub, Aeq, beq, bounds):
    r = linprog(c, A_ub=Aub, b_ub=bub, A_eq=Aeq, b_eq=beq, bounds=bounds, method='highs')
    assert r.status == 0, r.message
    return r

def face(M, tol=1e-9):
    """Optimum of model M, and M with one more row that holds the objective at its optimum."""
    c, Aub, bub, Aeq, beq, bounds = M
    r = lp(*M)
    return r, [None, np.vstack([Aub, c]), np.append(bub, r.fun + tol * max(1, abs(r.fun))), Aeq, beq, bounds]

def span(F, row):
    """Least and largest value of a linear function over a face."""
    _, Aub, bub, Aeq, beq, bounds = F
    return lp(row, Aub, bub, Aeq, beq, bounds).fun, -lp(-row, Aub, bub, Aeq, beq, bounds).fun

def peak_span(F):
    """Least and largest peak energy over a face (per variable scale of the face)."""
    _, Aub, bub, Aeq, beq, bounds = F
    lo_rows = [np.append(erow(v), -1.0) for v in NS]                   # E_i - p <= 0
    Ab = np.vstack([np.hstack([Aub, np.zeros((Aub.shape[0], 1))]), lo_rows])
    bb = np.append(bub, np.zeros(len(NS)))
    Ae = np.hstack([Aeq, np.zeros((Aeq.shape[0], 1))]); cp = np.zeros(NV + 1); cp[-1] = 1
    lo = lp(cp, Ab, bb, Ae, beq, list(bounds) + [(0, None)]).fun
    hi = max(span(F, erow(v))[1] for v in NS)                          # the largest single E_i
    return lo, hi

def feasible(f, B, E0=None, rate=1.0):
    """f meets balance (rate a round), bandwidth and, if given, the budget."""
    ok = all(abs(sum(x for (i, j), x in f.items() if i == v) - sum(x for (i, j), x in f.items() if j == v) - rate) < 1e-9 for v in NS)
    ok &= all(x <= B[a] + 1e-9 for a, x in f.items())
    if E0 is not None: ok &= max(d.energy(f).values()) <= E0 + 1e-9
    return ok

R6 = lambda v: float(round(v, 6))
Es = lambda f: {str(v): R6(x) for v, x in d.energy(f).items()}
out = {'arcs': [[i, j, R6(d.D[(i, j)]), R6(d.ETX[(i, j)]), d.B1[(i, j)], d.B2[(i, j)], d.B3[(i, j)]] for i, j in A],
       'BAL': {'E': Es(BAL), 'total': R6(sum(d.energy(BAL).values())), 'peak': R6(max(d.energy(BAL).values())), 'hops': R6(sum(BAL.values()))},
       'HOT': {'E': Es(HOT), 'total': R6(sum(d.energy(HOT).values())), 'peak': R6(max(d.energy(HOT).values())), 'hops': R6(sum(HOT.values()))}}
fsum = np.zeros(NV); fsum[:n] = 1
tot_row = sum(erow(v) for v in NS)
for obj in CASES:
    B, E0 = CASES[obj]
    M = model(obj)
    r, F = face(M)
    z = -r.fun if obj in ('life', 'thr') else r.fun
    res = {'z': R6(z), 'zfull': z}
    lo = {}; hi = {}
    for v in NS: lo[v], hi[v] = span(F, erow(v))
    res['Elo'] = {str(v): R6(lo[v]) for v in NS}; res['Ehi'] = {str(v): R6(hi[v]) for v in NS}
    res['peak_span'] = [R6(x) for x in peak_span(F)]
    res['total_span'] = [R6(x) for x in span(F, tot_row)]
    res['hops_span'] = [R6(x) for x in span(F, fsum)]
    # flows that are the same in every optimum
    fixed = {}
    for k, a in enumerate(A):
        e = np.zeros(NV); e[k] = 1; l, h = span(F, e)
        if h - l < 1e-6: fixed[f'{a[0]}-{a[1]}'] = R6(l)
    res['fixed'] = fixed
    out[obj] = res
    print(obj, res['z'], 'peak', res['peak_span'], 'total', res['total_span'], 'hops', res['hops_span'])

o = out
# ---- the stated optima agree with the site --------------------------------------------------------
for obj in CASES: check(f'{obj}: optimum {o[obj]["z"]} = site {SITE["OPT"][obj]}', near(o[obj]['zfull'], SITE['OPT'][obj], 1e-4 / max(1, SITE['OPT'][obj]) + 5e-7))
# ---- the routings the slides draw are optimal -----------------------------------------------------
check('BAL feasible for B1, B3 with E0 = 350', feasible(BAL, d.B1) and feasible(BAL, d.B3, 350))
check('HOT feasible for B1', feasible(HOT, d.B1))
check('BAL total = min total', near(o['BAL']['total'], o['total']['zfull']))
check('HOT total = min total', near(o['HOT']['total'], o['total']['zfull']))
check('BAL peak = min-max', near(o['BAL']['peak'], o['minmax']['zfull']))
check('BAL hops = min hop', near(o['BAL']['hops'], o['hop']['zfull']))
check('HOT peak = largest peak among min-total optima', near(o['HOT']['peak'], o['total']['peak_span'][1]))
T = o['life']['zfull']
check('T* x E* = 10^6', near(T * o['minmax']['zfull'], 1e6))
check('BAL x T feasible for lifetime (f <= T B1, E_i <= 1e6)', all(BAL[a] * T <= d.B1[a] * T + 1e-6 for a in BAL) and max(d.energy(BAL).values()) * T <= 1e6 + 1e-3)
o['life']['flows'] = {f'{i}-{j}': R6(x * T) for (i, j), x in BAL.items()}
o['life']['Elife'] = {k: R6(v * T) for k, v in o['BAL']['E'].items()}
# ---- throughput: one optimal routing (least total energy, then fewest hops) ------------------------
M = model('thr'); r, F = face(M)
_, Aub, bub, Aeq, beq, bounds = F
r2 = lp(tot_row, Aub, bub, Aeq, beq, bounds); t2 = r2.fun
r3 = lp(fsum, np.vstack([Aub, tot_row]), np.append(bub, t2 + 1e-9 * t2), Aeq, beq, bounds)
x = r3.x; lam = x[n]
fth = {a: x[k] for k, a in enumerate(A) if x[k] > 1e-9}
o['thr']['lam'] = lam; o['thr']['flows'] = {f'{i}-{j}': R6(v) for (i, j), v in fth.items()}
o['thr']['E'] = Es(fth); o['thr']['delivered'] = R6(18 * lam)
o['thr']['total'] = R6(sum(d.energy(fth).values())); o['thr']['hops'] = R6(sum(fth.values()))
print('thr lambda', lam, 'delivered', 18 * lam, '5/11 =', 5 / 11)
# bandwidth alone and budget alone
o['thr']['bw_only'] = R6(-lp(*model('thr', d.B2, 1e12))[0] if False else -lp(*model('thr', d.B2, 1e12)).fun)
o['thr']['budget_only'] = R6(-lp(*model('thr', {a: 1e9 for a in A}, 150.0)).fun)
print('thr bandwidth only', o['thr']['bw_only'], 'budget only', o['thr']['budget_only'])
# ---- hop count without a budget and with E0 = 100 ---------------------------------------------------
o['hop']['nobudget'] = R6(lp(*model('hop', d.B3, 1e12)).fun)
o['hop']['E0_100'] = linprog(*[model('hop', d.B3, 100.0)[i] for i in (0,)], A_ub=model('hop', d.B3, 100.0)[1], b_ub=model('hop', d.B3, 100.0)[2],
                             A_eq=model('hop', d.B3, 100.0)[3], b_eq=model('hop', d.B3, 100.0)[4], bounds=model('hop', d.B3, 100.0)[5], method='highs').status
check('hop with E0 = 100 is infeasible', o['hop']['E0_100'] == 2)
# ---- extensions on the 19-node network --------------------------------------------------------------
# fairness: least total energy among routings with the min-max peak
M = model('minmax'); r, F = face(M); _, Aub, bub, Aeq, beq, bounds = F
o['fair_total'] = R6(lp(tot_row, Aub, bub, Aeq, beq, bounds).fun)
check('fair: least total among min-max optima = min total', near(o['fair_total'], o['total']['zfull']))
# robust: electronics energy may be up to 55 nJ (worst case)
o['robust55'] = R6(lp(*model('minmax', d.B1, None, 55.0)).fun)
print('robust min-max at eel = 55:', o['robust55'])
# QoS throughput: average hop count of delivered packets at most 2 (sum f <= 2 * 18 lambda)
M = model('thr'); c, Aub, bub, Aeq, beq, bounds = M
row = np.zeros(NV); row[:n] = 1; row[n] = -36
o['qos_lam'] = -lp(c, np.vstack([Aub, row]), np.append(bub, 0), Aeq, beq, bounds).fun
print('QoS throughput (avg hops <= 2):', o['qos_lam'], 'delivered', 18 * o['qos_lam'], ' thr-opt avg hops', o['thr']['hops'] / (18 * lam))
o['thr']['avg_hops'] = R6(o['thr']['hops'] / (18 * lam))
# ---- the three-node spoke (site lab data, uJ): e_tx(d) = 5 + 10 d^2, e_rx = 5 ---------------------
SA = [('D', 'A', 1), ('A', 'S', 1), ('D', 'S', 2)]
et = lambda dd: 5 + 10 * dd ** 2
def spoke(obj, E0=None, hopcap=None):
    """Spoke model: variables fDA, fAS, fDS, t. Nodes A, D each make one packet (or t)."""
    Eat = np.array([5.0, et(1), 0, 0]); Edt = np.array([et(1), 0, et(2), 0])   # E_A, E_D rows
    bal = [np.array([-1, 1, 0, 0.]), np.array([1, 0, 1, 0.])]                  # A: out-in, D: out
    Aeq, beq, Aub, bub = [], [], [], []
    for r_ in bal:
        if obj in ('life', 'thr'): r_ = r_.copy(); r_[3] = -1; Aeq.append(r_); beq.append(0)
        else: Aeq.append(r_); beq.append(1)
    c = np.zeros(4); bd = [(0, None)] * 3 + [(0, 0)]
    if obj == 'total': c = Eat + Edt
    elif obj == 'minmax':
        c[3] = 1; bd[3] = (0, None)
        for e in (Eat, Edt): r_ = e.copy(); r_[3] = -1; Aub.append(r_); bub.append(0)
    else:
        for e in (Eat, Edt): Aub.append(e); bub.append(E0)
        if obj == 'hop': c[:3] = 1
        else: c[3] = -1; bd[3] = (0, 1 if obj == 'thr' else None)
    if hopcap is not None: Aub.append(np.array([1, 1, 1, 0.])); bub.append(hopcap)
    r_ = linprog(c, A_ub=np.array(Aub) if Aub else None, b_ub=bub or None, A_eq=np.array(Aeq), b_eq=beq, bounds=bd, method='highs')
    x = r_.x
    return {'z': R6(-r_.fun if obj in ('life', 'thr') else r_.fun), 'f': {'DA': R6(x[0]), 'AS': R6(x[1]), 'DS': R6(x[2])},
            'E': {'A': R6(Eat @ x), 'D': R6(Edt @ x)}}
o['spoke'] = {'total': spoke('total'), 'minmax': spoke('minmax'), 'life': spoke('life', 270), 'thr': spoke('thr', 13.5), 'hop': spoke('hop', 30),
              'hop0': spoke('hop', 1e9), 'trade': {str(H): spoke('total', None, H)['z'] for H in (2, 2.5, 3)}}
for k in ('total', 'minmax', 'life', 'thr', 'hop', 'hop0'):
    so = SITE['SPOKE']['opt'][k]
    check(f'spoke {k}: z {o["spoke"][k]["z"]} = site {so["z"]}, flows {o["spoke"][k]["f"]}', near(o['spoke'][k]['z'], so['z'])
          and all(near(o['spoke'][k]['f'][a], so['f'][a]) for a in so['f']))
print('spoke', o['spoke'])
json.dump(out, open('results.json', 'w'), indent=1)
print('FAILED' if FAILS else 'ALL PASSED', len(FAILS))
