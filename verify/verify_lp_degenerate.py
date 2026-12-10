# Stress: degenerate LPs/MILPs with fractional coefficients and many zero RHS; no 'numerical' allowed.
import os, sys, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))  # import the main test's helpers
import verify_lp as V
rng = np.random.default_rng(7); cases = []; models = {}
fr = [1/3, 2/3, 1/7, 3/7, 5/7, 0.1, 0.2, 1/6]
for k in range(400):
    n = int(rng.integers(2, 7)); m = int(rng.integers(2, 7))
    A = (rng.integers(-4, 5, size=(m, n)) * rng.choice(fr, size=(m, n)) + rng.integers(-2, 3, size=(m, n))).tolist()
    b = [0.0 if rng.random() < 0.6 else float(rng.integers(1, 9)) / 3 for _ in range(m)]
    rel = list(rng.choice(['<=', '>=', '='], size=m, p=[.7, .2, .1]))
    mod = {'sense': str(rng.choice(['max', 'min'])), 'c': (rng.integers(-5, 6, size=n) * rng.choice(fr, size=n)).tolist(), 'A': A, 'rel': rel, 'b': b,
           'ub': [float(rng.integers(1, 6)) if rng.random() < .5 else float('inf') for _ in range(n)]}
    models[k] = mod
    for rule in ({}, {'rule': 'bland'}, {'scale': False}, {'scale': False, 'rule': 'bland'}):
        cases.append({'id': f'{k}:s:{json.dumps(rule)}', 'method': 'solve', 'model': mod, 'opts': dict(rule, trace=False)})
    cases.append({'id': f'{k}:m', 'method': 'bigM', 'model': mod, 'opts': {'trace': False}})
    mi = dict(mod, int=[bool(rng.random() < .6) for _ in range(n)])
    cases.append({'id': f'{k}:bb', 'method': 'bb', 'model': mi, 'opts': {'nodeLimit': 2000}})
js = V.run_js(cases)
bad = num = 0
for c in cases:
    r = js[c['id']]['result']; k = int(c['id'].split(':')[0])
    if r['status'] == 'numerical': num += 1; print('NUMERICAL', c['id']); continue
    if c['method'] in ('solve', 'bigM'):
        st, obj = V.ref_lp(models[k])
        if st != r['status'] or (st == 'optimal' and not V.close(obj, r['obj'], 1e-6)): bad += 1; print('MISMATCH', c['id'], st, obj, r['status'], r.get('obj'))
print('cases', len(cases), 'numerical', num, 'lp mismatches', bad)
print(f"{len(cases) - num - bad} passed, {num + bad} failed")
sys.exit(1 if num + bad else 0)
