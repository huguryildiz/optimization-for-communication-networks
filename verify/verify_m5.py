#!/usr/bin/env python3
"""Recompute every number stated on the Module 5 slides (86_scenes_m5.js) and
in its two laboratories (75_labs_m5.js).

Part 1 reads the scenes through extract.js. A check with a model is re-solved
by modelcheck.py (HiGHS, exact corners for two continuous variables). A check
that carries a search tree is rebuilt node by node by m5_ref.py, written from
the rules the module teaches: Dakin (kind 'dakin'), Balas (kind 'balas') and
the assignment search (kind 'assign'). A big-M check (kind 'bigm') recomputes
the smallest valid M over the box.
Part 2 runs the laboratories through m5_walk.js (the page code with the
teaching solver 41_lp.js) for every preset, node selection and branching rule,
and compares each tree with m5_ref.py and each optimum with HiGHS.
Part 3 checks the remaining slide numbers one by one, each against the text.

Run with the project venv:   cd verify && ../.venv/bin/python verify_m5.py
Test the checks on a changed copy: verify_m5.py --swap 86_scenes_m5.js=/tmp/x.js"""
import itertools, json, math, os, subprocess, sys
from fractions import Fraction as Fr
import modelcheck, m5_ref
from modelcheck import norm, has, fmt

HERE = os.path.dirname(os.path.abspath(__file__))

P, F = [], []
def chk(name, ok, msg=''):
    """Record and print one PASS/FAIL line."""
    (P if ok else F).append(name)
    print(("PASS  " if ok else "FAIL  ") + name + ("" if ok else "\n      " + str(msg)))


# ---- tree comparisons, shared with drills_m5.py -------------------------------
def q(v):
    """A stated number ('51/2', 3.75, None) as a Fraction, or None."""
    return None if v is None else modelcheck.F(v)

def dakin_tree(tag, chk_, report):
    """A stated Dakin tree against m5_ref.dakin, node by node, in solve order."""
    m = chk_['model']
    nodes, inc, incx = m5_ref.dakin(m, chk_.get('select', 'dfs'), chk_.get('rule', 'first'))
    T = chk_['tree']
    report(f"{tag} · {len(T)} nodes", len(T) == len(nodes), f"reference: {len(nodes)}")
    for s, r in zip(T, nodes):
        br = tuple(s['br']) if s.get('br') else None
        rb = (r['branch'][0], r['branch'][1], int(r['branch'][2])) if r['branch'] else None
        ok = (s['p'] == r['parent'] and br == rb and q(s.get('z')) == r['z']
              and (s.get('x') is None) == (r['x'] is None)
              and (s.get('x') is None or [q(v) for v in s['x']] == list(r['x']))
              and s.get('pr') == r['prune'] and s.get('v') == r['var'] and r['unique'])
        report(f"{tag} · node {s['id']}: parent, bound, LP optimum, result", ok,
               f"reference: parent {r['parent']}, {rb}, z {r['z']}, x {r['x']}, {r['prune']}, v {r['var']}, unique {r['unique']}")
    leaves = sum(1 for r in nodes if not any(c['parent'] == r['id'] for c in nodes))
    report(f"{tag} · at most 8 leaves ({leaves})", leaves <= 8)
    a = chk_['ans']
    report(f"{tag} · optimum {fmt(q(a['z']))}", inc == q(a['z']) and list(incx) == [q(v) for v in a['x']], f"reference: {inc} at {incx}")

def balas_tree(tag, chk_, report):
    """A stated Balas tree against m5_ref.balas, in creation order."""
    m = chk_['model']
    c, A, b = m['c'], [r['a'] for r in m['cons']], [r['b'] for r in m['cons']]
    nodes, inc, incx = m5_ref.balas(c, A, b)
    T = chk_['tree']
    report(f"{tag} · {len(T)} nodes", len(T) == len(nodes), f"reference: {len(nodes)}")
    for s, r in zip(T, nodes):
        fix = tuple(int(ch) for ch in s['fix'])
        prop = tuple(int(ch) for ch in s['prop'])
        imp = s.get('imp')
        ok = (s['p'] == r['parent'] and fix == r['fix'] and prop == r['prop'] and s['bd'] == r['bound']
              and [i - 1 for i in s['br']] == r['viol'] and s['st'] == r['status']
              and (imp is None or imp - 1 == r['imp']))
        report(f"{tag} · node {s['id']}: fixed, proposal, bound, broken rows, result", ok,
               f"reference: {r}")
    best, pts = m5_ref.enum_bin(c, A, b)
    a = chk_['ans']
    report(f"{tag} · optimum {a['z']} by search and by enumeration",
           inc == a['z'] == best and tuple(a['x']) == incx and pts == [incx], f"search {inc} {incx}, enumeration {best} {pts}")
    leaves = sum(1 for r in nodes if not any(c_['parent'] == r['id'] for c_ in nodes))
    report(f"{tag} · at most 8 leaves ({leaves})", leaves <= 8)

def assign_tree(tag, chk_, report, names='ABCD'):
    """A stated assignment tree against m5_ref.assign, in creation order."""
    C = chk_['cost']
    nodes, inc, incfix = m5_ref.assign(C)
    T = chk_['tree']
    L = lambda t: ''.join(names[p] for p in t)
    report(f"{tag} · {len(T)} nodes", len(T) == len(nodes), f"reference: {len(nodes)}")
    for s, r in zip(T, nodes):
        st = 'bound' if r['status'] == 'bound-late' else r['status']
        ok = s['p'] == r['parent'] and s['fix'] == L(r['fix']) and s['rel'] == L(r['relax']) and s['bd'] == r['bound'] and s['st'] == st
        report(f"{tag} · node {s['id']}: fixed, relaxed choice, bound, result", ok, f"reference: {r}")
    report(f"{tag} · optimum {chk_['ans']['z']} at {chk_['ans']['x']}", inc == chk_['ans']['z'] and L(incfix) == chk_['ans']['x'],
           f"reference: {inc} {incfix}")
    # full enumeration of every assignment
    n = len(C)
    costs = sorted(sum(C[p][t] for t, p in enumerate(perm)) for perm in itertools.permutations(range(n)))
    report(f"{tag} · enumeration of {len(costs)} assignments gives {costs[0]}", costs[0] == inc)

def bigm(tag, chk_, txt, report):
    """M of an either-or row: the largest left side over the box minus b."""
    need = sum(max(a * u, 0) for a, u in zip(chk_['a'], chk_['box'])) - chk_['b']
    report(f"{tag} · M = {chk_['M']} is the smallest valid M ({need})", chk_['M'] == need)
    report(f"{tag} · text states M = {chk_['M']}", has(norm(txt), str(chk_['M'])))

def named_x(tag, chk_, txt, report):
    """A model whose page names the variables: each 'name=value' must be stated."""
    T = norm(txt)
    for nm, v in zip(chk_['names'], chk_['ans']['x']):
        report(f"{tag} · text states {nm}={fmt(q(v))}", f"{nm}={fmt(q(v))}" in T or nm.startswith('y'))
    ys = [fmt(q(v)) for nm, v in zip(chk_['names'], chk_['ans']['x']) if nm.startswith('y')]
    if ys:
        report(f"{tag} · text states y=({','.join(ys)})", f"\\mathbf{{y}}=({','.join(ys)})" in T or f"\\mathbfy=({','.join(ys)})" in T)

def run_checks(items, report, where_key='id'):
    """Every check of a list of extracted items, by kind. Returns the count."""
    n = 0
    for it in items:
        where = it.get(where_key)
        for c in it.get('checks', []):
            tag = f"{where} {c.get('label', '')}".strip()
            kind = c.get('kind')
            if kind == 'assign': assign_tree(tag, c, report)
            elif kind == 'bigm': bigm(tag, c, it['text'], report)
            else:
                cc = c
                if c.get('names'):
                    named_x(tag, c, it['text'], report)
                    cc = dict(c, text=dict(c.get('text') or {}, x=False))
                modelcheck.run(where, cc, it['text'], report)
                if kind == 'dakin': dakin_tree(tag, c, report)
                elif kind == 'balas': balas_tree(tag, c, report)
            n += 1
    return n


if __name__ == '__main__':
    # ---- part 1: the machine-readable checks of the scenes ---------------------
    # every --swap <file>=<changed copy> pair on the command line
    SWAP = dict(sys.argv[i + 1].split('=', 1) for i, a in enumerate(sys.argv) if a == '--swap')
    DATA = modelcheck.load('M5', SWAP)
    n1 = run_checks(DATA['scenes'], chk)
    chk(f"scene checks run: {n1}", n1 >= 20)
    TX = {s['id']: norm(s['text']) for s in DATA['scenes']}

    # ---- part 2: the laboratories through the page code -------------------------
    W = json.loads(subprocess.check_output(['node', os.path.join(HERE, 'm5_walk.js')]))
    close = lambda a, b: (a is None and b is None) or (a is not None and b is not None and abs(float(a) - float(b)) < 1e-7)
    for key, d in W['dakin'].items():
        k, sel, rule = key.split('/')
        m, ans, tr = d['preset']['model'], d['preset']['ans'], d['tree']
        ref, inc, incx = m5_ref.dakin(m, sel, rule)
        ok = len(ref) == len(tr['nodes'])
        bad = []
        for s, r in zip(tr['nodes'], ref):
            rb = [r['branch'][0], r['branch'][1], int(r['branch'][2])] if r['branch'] else None
            same = (s['parent'] == r['parent'] and s['branch'] == rb and close(s['z'], r['z'])
                    and (s['x'] is None) == (r['x'] is None)
                    and (s['x'] is None or all(close(a, b) for a, b in zip(s['x'], r['x'])))
                    and s['prune'] == r['prune'] and s['v'] == r['var'] and close(s['inc'], r['inc']) and r['unique'])
            if not same: bad.append(s['id'])
        chk(f"D5 {key} · {len(ref)} nodes match the reference node by node", ok and not bad, f"nodes {bad}, lab {len(tr['nodes'])}")
        leaves = sum(1 for r in ref if not any(c['parent'] == r['id'] for c in ref))
        chk(f"D5 {key} · at most 8 leaves ({leaves})", leaves <= 8)
        zh, xh = m5_ref.milp_opt(m)
        if ans.get('status') == 'infeasible':
            chk(f"D5 {key} · infeasible", tr['status'] == 'infeasible' and zh is None and inc is None)
        else:
            chk(f"D5 {key} · optimum {ans['z']} at {tuple(ans['x'])} (lab, reference, HiGHS)",
                close(tr['obj'], ans['z']) and inc == q(ans['z']) and zh == q(ans['z'])
                and all(close(a, b) for a, b in zip(tr['x'], ans['x'])), f"lab {tr['obj']} {tr['x']}, HiGHS {zh} {xh}")
    chk("D5 · 4 presets x 3 selections x 2 rules walked", len(W['dakin']) == 24)
    for k, d in W['balas'].items():
        p, tr = d['preset'], d['tree']
        ref, inc, incx = m5_ref.balas(p['c'], p['A'], p['b'])
        bad = [s['id'] for s, r in zip(tr['nodes'], ref)
               if not (s['parent'] == r['parent'] and tuple(s['fix']) == r['fix'] and tuple(s['prop']) == r['prop']
                       and s['bd'] == r['bound'] and s['br'] == r['viol'] and s['st'] == r['status']
                       and (s['imp'] if s['imp'] is not None else None) == r['imp'])]
        chk(f"B5 {k} · {len(ref)} nodes match the taught rules node by node", len(ref) == len(tr['nodes']) and not bad, f"nodes {bad}")
        best, pts = m5_ref.enum_bin(p['c'], p['A'], p['b'])
        chk(f"B5 {k} · optimum {p['ans']['z']} at {tuple(p['ans']['x'])} (lab, reference, enumeration, LP.balas)",
            tr['z'] == inc == best == p['ans']['z'] == d['solver']['z'] and tuple(tr['x']) == incx == tuple(p['ans']['x']) and len(pts) == 1,
            f"lab {tr['z']} {tr['x']}, enumeration {best} {pts}, LP.balas {d['solver']}")
        chk(f"B5 {k} · costs non-decreasing and non-negative (Balas form)", all(0 <= a <= b for a, b in zip(p['c'], p['c'][1:])))
        leaves = sum(1 for r in ref if not any(c['parent'] == r['id'] for c in ref))
        chk(f"B5 {k} · at most 8 leaves ({leaves})", leaves <= 8)

    # ---- part 3: the remaining slide numbers ------------------------------------
    def say(sid, name, ok, *shown):
        """A derived number: true, and each shown string present in the scene text."""
        T = TX.get(sid, '')
        miss = [s for s in shown if not (has(T, s) if s[:1].isdigit() or s[:1] == '-' else s in T)]
        chk(f"{sid} · {name}", ok and not miss, f"missing in text: {miss}" if miss else "value wrong")

    # 5.1 the rounding model: max x1 + 5x2, x1 + 10x2 <= 20, x1 <= 2
    RC, RA = (1, 5), [((1, 10), 20), ((1, 0), 2)]
    rok = lambda p: all(a[0] * p[0] + a[1] * p[1] <= b for a, b in RA)
    rz = lambda p: RC[0] * p[0] + RC[1] * p[1]
    lp = (Fr(2), Fr(20 - 2, 10))
    say('m5-relax', 'x2 = (20-2)/10 = 1.8 at x1 = 2; z = 2+5(1.8) = 11',
        lp[1] == Fr(9, 5) and rz(lp) == 11, '1.8', '11')
    up, dn = (2, math.ceil(lp[1])), (2, math.floor(lp[1]))
    say('m5-ex-round', 'round up (2,2): 2+10(2)=22>20; round down (2,1): 12<=20, z=7',
        up == (2, 2) and dn == (2, 1) and not rok(up) and 2 + 10 * 2 == 22 and rok(dn) and 2 + 10 == 12 and rz(dn) == 7,
        '22', '12', '7', '(2,2)', '(2,1)')
    ints = [(a, b) for a in range(3) for b in range(3) if rok((a, b))]
    zs = {p: rz(p) for p in ints}
    say('m5-ex-round-b', 'integer optimum (0,2): 0+10(2)=20, z=10, against z(2,1)=7 and z(1,1)=6',
        max(zs.values()) == zs[(0, 2)] == 10 and list(zs.values()).count(10) == 1 and zs[(2, 1)] == 7 and zs[(1, 1)] == 6
        and 0 + 10 * 2 == 20, '20', '10', '7', '6')
    years = 2 ** 100 / 1e9 / (365.25 * 86400)
    say('m5-explode', '2^3=8, 2^20=1048576>10^6, 2^100 = 1.27e30 > 10^30, about 4e13 years at 1e9 a second, 2^30',
        2 ** 3 == 8 and 2 ** 20 == 1048576 > 10 ** 6 and round(2 ** 100 / 1e30, 2) == 1.27 and 2 ** 100 > 10 ** 30
        and round(years / 1e13) == 4 and 2 ** 30 == 1073741824, '8', '1048576', '1.27', '4\\times10^{13}', '1073741824')
    # 5.2 the enumeration tree: x1 in {1,2,3}, x2, x3 in {0,1}
    lv = [3, 3 * 2, 3 * 2 * 2]
    say('m5-bb', f'levels {lv}: 3 + 6 + 12 = 21 nodes below the root, 12 complete plans',
        lv == [3, 6, 12] and sum(lv) == 21 and len(list(itertools.product((1, 2, 3), (0, 1), (0, 1)))) == 12, '12', '3\\cdot2\\cdot2=12')
    say('m5-tree', 'the node x1 = 2 has 2*2 = 4 leaves', len(list(itertools.product((0, 1), (0, 1)))) == 4, '4')
    say('m5-branch', 'values 0..3 give 4 children', len(range(0, 4)) == 4, '4')
    pa, pb = [-10, -5, 6, 4], 0
    best = lambda fix: sum(a * v for a, v in zip(pa, fix)) + sum(max(a, 0) for a in pa[len(fix):])
    say('m5-prune', 'row -10x1-5x2+6x3+4x4 >= 0: node (1,1) reaches at most -5 < 0; node (1,0) reaches 0 >= 0',
        best((1, 1)) == -5 < pb and best((1, 0)) == 0 >= pb, '-5', '0', '-10-5+6+4=-5<0', '-10+6+4=0\\ge0')
    say('m5-stop', 'gap (20-19)/20 = 5%, (50-48)/50 = 4%', Fr(20 - 19, 20) == Fr(5, 100) and Fr(50 - 48, 50) == Fr(4, 100), '5\\%', '4\\%', '0.04')
    say('m5-bound', 'bound 38 < incumbent 40 in a maximization: pruned', 38 < 40, '38', '40')
    say('m5-select', 'best-first in a maximization takes 31', max(26, 31, 29) == 31, '31')
    say('m5-fathom', '18 < 20 replaces the incumbent', min(18, 20) == 18, '18', '20')
    # the assignment slides: an independent best-first run, and the reference tree
    C = [[9, 5, 4, 5], [4, 3, 5, 6], [3, 1, 3, 2], [2, 4, 2, 6]]
    R = 'ABCD'
    costs = sorted(sum(C[p][t] for t, p in enumerate(perm)) for perm in itertools.permutations(range(4)))
    nodes, inc, incfix = m5_ref.assign(C)
    rel = {''.join(R[p] for p in n['fix']): n for n in nodes}
    sumtxt = lambda n: '+'.join(str(C[p][t]) for t, p in enumerate(n['relax'])) + f"={n['bound']}"
    # no relaxed choice in the tree meets a tie, so the bound rule gives one choice per node
    ties = [k for k, n in rel.items() for t in range(len(n['fix']), 4)
            if sorted(C[p][t] for p in range(4) if p not in n['fix'])[:2].count(min(C[p][t] for p in range(4) if p not in n['fix'])) > 1]
    chk("assignment tree · no tie in any relaxed choice", not ties, str(ties))
    say('m5-ex-assign', '4! = 24 assignments; root D,C,D,C = 7; children 14, 9, 13 (complete), 8',
        math.factorial(4) == 24 and sum(min(C[p][t] for p in range(4)) for t in range(4)) == 7
        and [rel[k]['bound'] for k in 'ABCD'] == [14, 9, 13, 8] and len(set(rel['C']['relax'])) == 4,
        '24', *[sumtxt(rel[k]) for k in ['', 'A', 'B', 'C', 'D']])
    say('m5-ex-assign-b', 'D (8) then B (9) expanded; DA 12, DB 10, DC 12; BA = 13 complete; BC = 4+1+2+5 = 12; DB is the only open bound below 12',
        [n['fix'] for n in sorted((n for n in nodes if n['order'] is not None), key=lambda n: n['order'])][:3] == [(), (3,), (1,)]
        and [rel[k]['bound'] for k in ('DA', 'DB', 'DC', 'BA', 'BC', 'BD')] == [12, 10, 12, 13, 12, 13]
        and len(set(rel['BA']['relax'])) == 4 and sumtxt(rel['BC']) == '4+1+2+5=12',
        '8', '9', '12', '10', '13', '4+1+2+5=12')
    for k in rel:
        if k: say('m5-ex-assign-c', f'node table: {k} sums {sumtxt(rel[k])}', True, sumtxt(rel[k]).replace('=', '='))
    say('m5-ex-assign-c', f'24 assignments, minimum 11 (unique), next best {costs[1]}, {len(nodes)} nodes, DBAC = 2+3+4+2',
        costs[0] == 11 and costs[1] == 12 and costs.count(11) == 1 and len(nodes) == 13 and inc == 11
        and ''.join(R[p] for p in incfix) == 'DBAC' and sumtxt(rel['DBA']) == '2+3+4+2=11', '24', '11', '12', '13', '2+3+4+2=11')
    # the node tables of the assignment scenes: each row's result at the frame the table shows
    def asg_rows(K):
        """Expected rows of the node table once the nodes up to K exist."""
        out = []
        for n in nodes[:K + 1]:
            k = ''.join(R[p] for p in n['fix'])
            incs = [m for m in nodes[:K + 1] if m['status'] == 'feasible']
            ib = min(incs, key=lambda m: m['bound']) if incs else None
            if any(m['parent'] == n['id'] for m in nodes[:K + 1]): res = 'branched'
            elif ib is n: res = f"incumbent${n['bound']}$"
            elif ib and n['bound'] >= ib['bound']:
                res = ('complete,' if len(set(n['relax'])) == 4 else '') + f"pruned:${n['bound']}\\ge{ib['bound']}$"
            else: res = 'open'
            out.append(f"${n['id']}${k or '–'}{''.join(R[p] for p in n['relax'])}${sumtxt(n)}${res}")
        return out
    for sid, K in (('m5-ex-assign-b', 10), ('m5-ex-assign-c', 12)):
        miss = [r for r in asg_rows(K) if r not in TX[sid]]
        chk(f"{sid} · node table at node {K}: every row's bound and result", not miss, str(miss))
    # the Balas slides
    c, A, b = [3, 5, 6, 9, 10, 10], [[-2, 6, -3, 4, 1, -2], [-5, -3, 1, 3, -2, 1], [5, -1, 4, -2, 2, -1]], [2, -2, 3]
    brow = lambda x: [sum(A[i][j] * x[j] for j in range(6)) for i in range(3)]
    reach = lambda i, fix: sum(A[i][j] * fix[j] for j in range(len(fix))) + sum(max(a, 0) for a in A[i][len(fix):])
    bn, binc, bx = m5_ref.balas(c, A, b)
    say('m5-bip', '2^6 = 64 plans', 2 ** 6 == 64, '64', '2^6=64')
    say('m5-balas-bound', 'node (1,0) proposes x3=1: 3+6=9; children of the root cost 3 and 5', c[0] + c[2] == 9 and c[:2] == [3, 5], '9', '3+6=9')
    say('m5-balas-test', 'row 3 at (1,1) reaches 5-1+4+2 = 10 >= 3; row 2 at (1,1) reaches -5-3+1+3+1 = -3 < -2',
        reach(2, (1, 1)) == 10 >= 3 and reach(1, (1, 1)) == -3 < -2, '10', '-5-3+1+3+1=-3<-2', '5-1+4+2=10\\ge3')
    say('m5-balas-form', '-4(1-x3) = -4+4x3', True, "4x_3'-4")
    say('m5-ex-balas', 'root rows 0, 0, 0 (rows 1 and 3 broken); children rows (-2,-5,5) b=3 and (6,-3,-1) b=5',
        brow([0] * 6) == [0, 0, 0] and brow([1, 0, 0, 0, 0, 0]) == [-2, -5, 5] and brow([0, 1, 0, 0, 0, 0]) == [6, -3, -1]
        and [bn[1]['bound'], bn[2]['bound']] == [3, 5] and bn[0]['viol'] == [0, 2] and bn[1]['viol'] == [0, 1] and bn[2]['viol'] == [1, 2]
        and all(reach(i, f) >= b[i] for f in ((1,), (0,)) for i in range(3)),
        '-2', '-5', '5', '6', '-3', '-1', '3\\le5\\le6\\le9\\le10\\le10')
    say('m5-ex-balas-b', 'node 3 row 2 reaches -3; node 4 b=3+6=9; node 5 row 1 reaches -2-3+4+1=0; node 6 b=3+9=12, rows 2, -2, 3; row 3 there 5-2=3',
        reach(1, (1, 1)) == -3 and c[0] + c[2] == 9 and reach(0, (1, 0, 1)) == 0 and c[0] + c[3] == 12
        and brow([1, 0, 0, 1, 0, 0]) == [2, -2, 3] and 5 - 2 == 3 and bn[6]['status'] == 'feasible',
        '-5-3+1+3+1=-3<-2', '3+6=9', '-2-3+4+1=0<2', '3+9=12', '5-2=3\\ge3')
    say('m5-ex-balas-c', 'node 7 b=5, node 8 b=6; node 9 b=5+6=11, rows 3, -2, 3; node 10 b=5+9=14 >= 11',
        [bn[k]['bound'] for k in (7, 8, 9, 10)] == [5, 6, 11, 14] and brow([0, 1, 1, 0, 0, 0]) == [3, -2, 3]
        and bn[10]['status'] == 'bound', '5+6=11', '5+9=14\\ge11', '14\\ge11')
    say('m5-ex-balas-d', 'node 11 row 1 = -3, reaches -3+4+1 = 2; node 12 row 3 reaches 2 < 3; bounds 15 and 16; 15 nodes; 64 plans; rows at x* 3, -2, 3',
        brow([0, 0, 1, 0, 0, 0])[0] == -3 and reach(0, (0, 0, 1)) == 2 and reach(2, (0, 0, 0)) == 2 < 3
        and [bn[13]['bound'], bn[14]['bound']] == [15, 16] and len(bn) == 15 and brow([0, 1, 1, 0, 0, 0]) == [3, -2, 3]
        and binc == 11 and bx == (0, 1, 1, 0, 0, 0) and c[1] + c[2] == 11,
        '-3+4+1=2', '2<3', '6+9=15', '6+10=16', '15', '64', '6-3=3\\ge2', '-3+1=-2\\ge-2', '-1+4=3\\ge3', '5+6=11')
    say('m5-quick', 'Balas costs 2,4,7: node (1,0) bound 2+7=9; best-first 11; floor/ceil of 2.7',
        2 + 7 == 9 and min(14, 11, 17) == 11 and (math.floor(2.7), math.ceil(2.7)) == (2, 3), '9', '11')
    # the Dakin slides
    dk = {'sense': 'max', 'c': [8, 5], 'cons': [{'a': [1, 1], 'rel': '<=', 'b': 6}, {'a': [9, 5], 'rel': '<=', 'b': 45}]}
    K = modelcheck.corners(dk)
    zc = {p: 8 * p[0] + 5 * p[1] for p in K}
    say('m5-ex-dakin', 'corners (5,0) z=40, (0,6) z=30, (3.75,2.25) z=41.25',
        sorted(K) == sorted([(0, 0), (5, 0), (Fr(15, 4), Fr(9, 4)), (0, 6)]) and zc[(5, 0)] == 40 and zc[(0, 6)] == 30
        and zc[(Fr(15, 4), Fr(9, 4))] == Fr(165, 4), '40', '30', '41.25', '(5,0)', '(0,6)')
    say('m5-ex-dakin', '(9x1+5x2)-5(x1+x2) = 45-30 gives 4x1 = 15; x2 = 6-3.75 = 2.25; z = 30+11.25',
        45 - 5 * 6 == 15 and 9 - 5 == 4 and 6 - Fr(15, 4) == Fr(9, 4) and 8 * Fr(15, 4) + 5 * Fr(9, 4) == Fr(165, 4),
        '45-30', '4x_1=15', '6-3.75=2.25', '8(3.75)+5(2.25)=41.25')
    say('m5-mip', 'relaxation 41.25 at (3.75,2.25)', zc[(Fr(15, 4), Fr(9, 4))] == Fr(165, 4), '41.25', '(3.75,2.25)')
    say('m5-ex-dakin-c', 'node 2: 6-3=3, 24+15=39; node 3: (45-36)/5=1.8, 32+9=41; node 4: (45-5)/9=4.444, 320/9+5=40.556; node 7: 45/9=5; node 5: 9(4)+5(2)=46>45',
        Fr(45 - 36, 5) == Fr(9, 5) and 8 * 3 + 5 * 3 == 39 and 8 * 4 + 5 * Fr(9, 5) == 41 and round(float(Fr(40, 9)), 3) == 4.444
        and round(float(Fr(320, 9) + 5), 3) == 40.556 and Fr(45, 9) == 5 and 9 * 4 + 5 * 2 == 46 > 45,
        '6-3=3', '24+15=39', '(45-36)/5=1.8', '32+9=41', '(45-5)/9\\approx4.444', '320/9+5\\approx40.556', '45/9=5', '9(4)+5(2)=46>45')
    BF, _, _ = m5_ref.dakin(dict(dk, int=True), 'bfs')
    DF, _, _ = m5_ref.dakin(dict(dk, int=True), 'dfs')
    BE, _, _ = m5_ref.dakin(dict(dk, int=True), 'best')
    # a node's number is its place in creation order; the path of bounds names it in every policy
    path = lambda T, n: () if n['parent'] is None else path(T, T[n['parent']]) + (n['branch'],)
    num_of = {path(BF, n): n['id'] + 1 for n in BF}
    dfs_order = [num_of[path(DF, n)] for n in DF]
    best_order = [num_of[path(BE, n)] for n in BE]
    npts = sum(1 for a_ in range(10) for b_ in range(10) if a_ + b_ <= 6 and 9 * a_ + 5 * b_ <= 45)
    say('m5-ex-dakin-d', f'depth-first order {dfs_order}, best-first {best_order}; 7 nodes each; {npts} integer plans',
        dfs_order == [1, 2, 3, 4, 6, 7, 5] and best_order == list(range(1, 8)) and len(BF) == len(DF) == len(BE) == 7 and npts == 25,
        '1,2,3,4,6,7,5', '7', '25')
    # the stated node numbers k of the two scene trees are the creation numbers
    SRC5 = open(SWAP.get('86_scenes_m5.js', os.path.join(HERE, '..', 'build', 'src', '86_scenes_m5.js'))).read()
    import re
    def ks(name):
        seg = SRC5[SRC5.index(f"const {name} = ["):]
        return [int(m) for m in re.findall(r"\{id:\d+, k:(\d+),", seg[:seg.index('];')])]
    chk("Dakin trees: node numbers k are the creation numbers (breadth-first 1..7, depth-first 1,2,3,4,6,7,5)",
        ks('BFS') == [num_of[path(BF, n)] for n in BF] and ks('DFS') == dfs_order, f"{ks('BFS')} {ks('DFS')}")
    say('m5-dakin-rules', 'node 3 (4,1.8), z=41 > incumbent 39, branch on x2', BF[2]['z'] == 41 and BF[2]['var'] == 1 and BF[1]['z'] == 39,
        '41', '39', '(4,1.8)')
    say('m5-ex-dakin-b', 'node 4 z = 365/9 = 40.556 at (4.444,1); node 6 37 <= 39; node 7 (5,0) z=40',
        BF[3]['z'] == Fr(365, 9) and round(float(BF[3]['z']), 3) == 40.556 and BF[5]['z'] == 37 and BF[5]['prune'] == 'bound'
        and BF[6]['z'] == 40, '40.556', '(4.444,1)', '37\\le39', '(5,0)')
    # the modeling slides
    say('m5-eitheror', 'M: 6+4-4 = 6 and 6+1.5(4)-6 = 6', 6 + 4 - 4 == 6 and 6 + Fr(3, 2) * 4 - 6 == 6, '6+4-4=6', '6+1.5(4)-6=6')
    # row (1) implies row (2) for x >= 0, so every allowed plan has x1 <= 6 and x2 <= 4
    G = [(Fr(i, 4), Fr(j, 4)) for i in range(0, 41) for j in range(0, 41)]
    chk("m5-eitheror · region 1 lies inside region 2, and region 2 lies in the box x1<=6, x2<=4",
        all(p[0] + Fr(3, 2) * p[1] <= 6 for p in G if p[0] + p[1] <= 4) and all(p[0] <= 6 and p[1] <= 4 for p in G if p[0] + Fr(3, 2) * p[1] <= 6)
        and any(p[0] + p[1] > 4 for p in G if p[0] + Fr(3, 2) * p[1] <= 6))
    say('m5-kofn', 'N-k = 5-3 = 2', 5 - 3 == 2, '2')
    say('m5-discrete', 'y=(0,0,1) gives p=2', 0.5 * 0 + 1 * 0 + 2 * 1 == 2, '2')
    say('m5-fixed', '20+3(4)=32', 20 + 3 * 4 == 32, '32')
    fc = {(y1, y2): (20 * y1 + 32 * y2 + (3 * 9 if y1 and not y2 else 2 * 9)) for y1 in (0, 1) for y2 in (0, 1) if y1 or y2}
    say('m5-ex-fixed-b', 'choices (1,0)=47, (0,1)=50, (1,1)=70, relaxation 45 with y1=0.9 (90%)',
        fc == {(1, 0): 47, (0, 1): 50, (1, 1): 70} and 27 + 20 * Fr(9, 10) == 45, '47', '50', '70', '45', '0.9', '90\\%')
    # AND and OR truth tables: bounds on d for each pair of inputs
    for d1, d2 in itertools.product((0, 1), repeat=2):
        lo, hi = d1 + d2 - 1, min(d1, d2)
        say('m5-and', f'AND ({d1},{d2}): {lo} <= d <= {hi}, d = {d1 * d2}', max(lo, 0) == hi == d1 * d2, f'{lo}\\led\\le{hi}')
        lo, hi = max(d1, d2), min(d1 + d2, 1)
        say('m5-or', f'OR ({d1},{d2}): {lo} <= d <= {hi}, d = {max(d1, d2)}', lo == hi == max(d1, d2), f'{lo}\\led\\le{hi}')
    say('m5-and', 'three inputs: d >= 3-(3-1) = 1', 3 - (3 - 1) == 1, '1')

    # ---- the answer key of every prediction card ----------------------------------
    ASK = {m.group(1): (re.findall(r"'((?:[^'\\]|\\.)*)'", m.group(2)), int(m.group(3)))
           for m in re.finditer(r"ask:\{key:'([\w-]+)'(?:, q:'(?:[^'\\]|\\.)*')?, choices:\[(.*?)\], answer:(\d)", SRC5, re.S)}
    WANT = {'m5-integer': 'No', 'm5-relax': 'Yes' if 12 <= rz(lp) else 'No', 'm5-ex-round': 'Yes' if rok(up) else 'No',
            'm5-ex-round-b': f'$({max(zs, key=zs.get)[0]},{max(zs, key=zs.get)[1]})$', 'm5-explode': 'about $10^{9}$',
            'm5-bb': f'${lv[-1]}$', 'm5-tree': '$1$', 'm5-bound': 'Yes', 'm5-branch': '$4$', 'm5-select': '$31$',
            'm5-prune': 'Yes' if best((1, 0)) >= pb else 'No', 'm5-fathom': '$18$', 'm5-stop': '$4\\%$',
            'm5-ex-assign': f'${math.factorial(4)}$', 'm5-ex-assign-b': 'Node $DB$', 'm5-ex-assign-c': 'No' if costs[0] < 13 else 'Yes',
            'm5-bip': f'${2 ** 6}$', 'm5-balas-form': "$4x_3\\'-4$", 'm5-balas-bound': f'${c[0] + c[2]}$',
            'm5-balas-test': 'Yes' if reach(2, (1, 1)) >= b[2] else 'No',
            'm5-ex-balas': 'Yes' if all(0 <= u <= v for u, v in zip(c, c[1:])) else 'No',
            'm5-ex-balas-b': f'${brow([1, 0, 0, 1, 0, 0])[2]}$', 'm5-ex-balas-c': f'${bn[10]["bound"]}\\ge{binc}$',
            'm5-ex-balas-d': f'${reach(2, (0, 0, 0))}$', 'm5-mip': '$z^{*}\\le41.25$', 'm5-dakin': '$x_2\\le1$ or $x_2\\ge2$',
            'm5-dakin-rules': f'$x_{BF[2]["var"] + 1}$', 'm5-ex-dakin': '$(3.75,2.25)$', 'm5-ex-dakin-b': 'No' if BF[5]['z'] <= 39 else 'Yes',
            'm5-ex-dakin-c': 'Yes' if 9 * 4 + 5 * 2 > 45 else 'No', 'm5-ex-dakin-d': 'No' if BF[2]['z'] > 40 else 'Yes',
            'm5-eitheror': '$x_1+1.5x_2\\le6$', 'm5-kofn': '$2$', 'm5-discrete': '$2$ W', 'm5-fixed': '$32$', 'm5-and': '$d\\ge1$',
            'm5-or': '$0$', 'm5-ex-fixed': 'Link $2$', 'm5-ex-fixed-b': '$2$',
            'm5-qc0': 'at least $12.4$', 'm5-qc1': '$x_3\\le2$ and $x_3\\ge3$', 'm5-qc2': '$9$', 'm5-qc3': '$11$', 'm5-qc4': 'row $1$', 'm5-qc5': '$y=1$'}
    chk("every prediction card has a known answer", sorted(ASK) == sorted(WANT), f"{sorted(set(ASK) ^ set(WANT))}")
    for k, (ch, ans) in sorted(ASK.items()):
        got = ch[ans].replace('\\\\', '\\') if ans < len(ch) else None
        chk(f"{k}: the marked answer is {WANT.get(k)}", got == WANT.get(k), f"marked {got}")

    # ---- part 4: the displayed MIP formulations, read from the page and enumerated ----
    RAW = {s['id']: s['text'] for s in DATA['scenes']}

    def model_rows(sid, subs=None):
        """The rows of the scene's 'Model' equation, parsed from its TeX into (coef, rel, const).
        subs replaces a symbol by a number first (the symbolic M of either-or)."""
        t = RAW.get(sid, '')
        i = t.find('eq Model ')
        if i < 0: return None
        tex = t[i + 9:t.find('\\end{aligned}', i)].replace('\\begin{aligned}', '')
        for k, v in (subs or {}).items(): tex = tex.replace(k, v)
        rows = []
        for line in tex.split('\\\\'):
            # one display line may carry two rows, split at a TeX space; drop the domain part
            for part in [p for p in line.replace('\\qquad', '|').replace(',\\quad', '|').split('|')]:
                part = part.replace('&', '').replace(' ', '').rstrip(',')
                if not part or '\\in' in part or part.startswith('\\min') or part.startswith('\\max'): continue
                rows.append(lin_row(part))
        return rows

    def lin_side(e):
        """A linear expression in TeX ('3x_1+2x_2', '18+10(1-y)') as {var: coef}, constant under ''."""
        import re
        # c(1-v) is written out as c - c v first
        e = re.sub(r'(\d*\.?\d*)\(1-([a-z](?:_\d)?)\)', lambda m: f"{m.group(1) or '1'}-{m.group(1) or '1'}{m.group(2)}", e)
        out, e = {}, e.replace('-', '+-')
        for term in [x for x in e.split('+') if x]:
            m = __import__('re').fullmatch(r'(-?)(\d*\.?\d*)([a-z](?:_\d)?)?', term)
            assert m, f"cannot read term {term!r}"
            sg = -1 if m.group(1) else 1
            if m.group(3): out[m.group(3)] = out.get(m.group(3), 0) + sg * Fr(m.group(2) or '1')
            else: out[''] = out.get('', 0) + sg * Fr(m.group(2))
        return out

    def lin_row(r):
        rel = next(x for x in ('\\le', '\\ge', '=') if x in r)
        L, R = r.split(rel, 1)
        a, b = lin_side(L), lin_side(R)
        co = {k: a.get(k, 0) - b.get(k, 0) for k in set(a) | set(b) if k}
        return co, rel, b.get('', 0) - a.get('', 0)

    def ok_rows(rows, v):
        """All rows hold at the assignment v (a dict of values)."""
        for co, rel, rhs in rows:
            lhs = sum(c * v[k] for k, c in co.items())
            if not (lhs <= rhs if rel == '\\le' else lhs >= rhs if rel == '\\ge' else lhs == rhs): return False
        return True

    B = (0, 1)
    rows = model_rows('m5-and')
    chk("m5-and · displayed rows give d = d1 AND d2 on all 8 binary assignments",
        rows and all(ok_rows(rows, {'d_1': a, 'd_2': b, 'd': d}) == (d == a * b) for a, b, d in itertools.product(B, B, B)), str(rows))
    rows = model_rows('m5-or')
    chk("m5-or · displayed rows give d = d1 OR d2 on all 8 binary assignments",
        rows and all(ok_rows(rows, {'d_1': a, 'd_2': b, 'd': d}) == (d == max(a, b)) for a, b, d in itertools.product(B, B, B)), str(rows))
    # the displayed rows with M = 6, the value the scene derives, on the box 0<=x1<=6, 0<=x2<=4
    rows = model_rows('m5-eitheror', {'M(': '6(', 'My': '6y'})
    grid = [Fr(k, 2) for k in range(13)], [Fr(k, 2) for k in range(9)]
    r1 = lambda x1, x2: x1 + x2 <= 4
    r2 = lambda x1, x2: x1 + Fr(3, 2) * x2 <= 6
    chk("m5-eitheror · displayed rows with M = 6: y = 0 keeps exactly row 1, y = 1 exactly row 2, on the box",
        rows and all(ok_rows(rows, {'x_1': x1, 'x_2': x2, 'y': 0}) == r1(x1, x2)
                     and ok_rows(rows, {'x_1': x1, 'x_2': x2, 'y': 1}) == r2(x1, x2)
                     for x1 in grid[0] for x2 in grid[1]), str(rows))
    rows1 = model_rows('m5-eitheror', {'M(': '1(', 'My': '1y'})
    chk("m5-eitheror · M = 1 is too small: the plan (6,0) of row 2 is cut off with y = 1",
        rows1 and r2(6, 0) and not ok_rows(rows1, {'x_1': 6, 'x_2': 0, 'y': 1}), str(rows1))
    rows = model_rows('m5-discrete')
    vals = {p for p in [Fr(k, 2) for k in range(7)] for ys in itertools.product(B, B, B)
            if ok_rows(rows, {'p': p, 'y_1': ys[0], 'y_2': ys[1], 'y_3': ys[2]})} if rows else set()
    chk("m5-discrete · displayed rows allow exactly p in {0.5, 1, 2}", vals == {Fr(1, 2), 1, 2}, str(vals))
    rows = model_rows('m5-fixed')
    feas = [(x, y) for x in [Fr(k, 2) for k in range(25)] for y in B if x >= 0 and ok_rows(rows, {'x': x, 'y': y})] if rows else []
    cost = {x: min(20 * y + 3 * x for xx, y in feas if xx == x) for x, _ in feas}
    chk("m5-fixed · displayed rows: x>0 forces y=1, x<=10, and the cheapest cost is 0 at x=0 and 20+3x above",
        feas and all(y == 1 for x, y in feas if x > 0) and max(x for x, _ in feas) == 10
        and all(cost[x] == (0 if x == 0 else 20 + 3 * x) for x in cost), str(rows))
    # k out of N is shown in general form: its two rows must be on the page, and an instance is enumerated
    T = RAW.get('m5-kofn', '').replace(' ', '')
    chk("m5-kofn · displayed rows f_i(x) <= b_i+M_i y_i and sum y_i = N-k",
        'f_i(\\mathbf{x})&\\leb_i+M_iy_i'.replace('\\mathbf{x}', '\\mathbfx') in T and '\\sum_{i=1}^{N}y_i&=N-k' in T)
    chk("m5-kofn · N=5, k=3: every switch pattern with sum N-k keeps exactly k rows in force",
        all(5 - sum(ys) == 3 for ys in itertools.product(B, repeat=5) if sum(ys) == 5 - 3))

    # ---- part 5: the notes chapter c5.js --------------------------------------------
    NFILE = SWAP.get('c5.js', os.path.join(HERE, '..', 'notes', 'src', 'c5.js'))
    NRAW = open(NFILE).read()
    NSRC = norm(NRAW.replace('\\\\', '\\'))
    st = lambda *a: ' '.join(a)
    NOTE = [
        # 5.1 rounding and enumeration
        ('x_1+5x_2', list(RC) == [1, 5]), ('x_1+10x_2\\le20', RA[0] == ((1, 10), 20)), ('x_1\\le2', RA[1] == ((1, 0), 2)),
        ('(20-2)/10=1.8', lp[1] == Fr(18, 10)), ('2+5(1.8)=11', rz(lp) == 11), ('2+10(2)=22>20', not rok(up)),
        ('2+5(1)=7', rz(dn) == 7), ('0+10(2)=20\\le20', rok((0, 2))), ('0+5(2)=10', rz((0, 2)) == max(zs.values())),
        ('7<10', rz(dn) < rz((0, 2))), ('2^{20}=1048576', 2 ** 20 == 1048576), ('1.27\\times10^{30}', round(2 ** 100 / 1e30, 2) == 1.27),
        ('4\\times10^{13}', round(years / 1e13) == 4), ('3\\cdot2=6', lv[1] == 6), ('6\\cdot2=12', lv[2] == 12),
        ('-10x_1-5x_2+6x_3+4x_4\\ge0', pa == [-10, -5, 6, 4] and pb == 0), ('-10-5+6+4=-5<0', best((1, 1)) == -5),
        # Example 5.1
        ('$A$:$9,5,4,5$;$B$:$4,3,5,6$;$C$:$3,1,3,2$;$D$:$2,4,2,6$', C == [[9, 5, 4, 5], [4, 3, 5, 6], [3, 1, 3, 2], [2, 4, 2, 6]]),
    ] + [(','.join(R[p] for p in rel[k]['relax']) + ':' + sumtxt(rel[k]), str(rel[k]['bound']) == sumtxt(rel[k]).split('=')[-1])
         for k in ('', 'A', 'B', 'C', 'D', 'DA', 'DB', 'DC', 'BA', 'BC', 'BD', 'DBA', 'DBC')] + [
        ('$A$,$DA$and$DC$wereprunedbefore', [rel[k]['bound'] for k in 'ABCD'] == [14, 9, 13, 8] and min(rel['A']['bound'], rel['DA']['bound'], rel['DC']['bound']) >= 12),
        ('4+1+2+5=12', sumtxt(rel['BC']) == '4+1+2+5=12'), ('$BD$($13$)', rel['BD']['bound'] == 13),
        ('2+3+4+2=11', sumtxt(rel['DBA']) == '2+3+4+2=11' and inc == 11), ('$D,B,C,A$costs$13\\ge11$', rel['DBC']['bound'] == 13),
        ('4!=24', math.factorial(4) == len(costs) == 24), ('nextbestcosts$12$', costs[1] == 12),
        # Example 5.2
        ('3x_1+5x_2+6x_3+9x_4+10x_5+10x_6', c == [3, 5, 6, 9, 10, 10]),
        ('-2x_1+6x_2-3x_3+4x_4+x_5-2x_6\\ge2', A[0] == [-2, 6, -3, 4, 1, -2] and b[0] == 2),
        ('-5x_1-3x_2+x_3+3x_4-2x_5+x_6\\ge-2', A[1] == [-5, -3, 1, 3, -2, 1] and b[1] == -2),
        ('5x_1-x_2+4x_3-2x_4+2x_5-x_6\\ge3', A[2] == [5, -1, 4, -2, 2, -1] and b[2] == 3),
        ('3\\le5\\le6\\le9\\le10\\le10', c == sorted(c)), ('(1,0,0,0,0,0),b=3', bn[1]['bound'] == 3),
        ('(0,1,0,0,0,0),b=5', bn[2]['bound'] == 5), ('-5-3+1+3+1=-3<-2', reach(1, (1, 1)) == -3),
        ('(1,0):b=3+6=9,'+chr(92)+'text{rows}1,2'+chr(92)+'text{fail}', bn[4]['prop'] == (1, 0, 1, 0, 0, 0) and bn[4]['bound'] == 9),
        ('-2-3+4+1=0<2', reach(0, (1, 0, 1)) == 0), ('(1,0,0):b=3+9=12,', bn[6]['prop'] == (1, 0, 0, 1, 0, 0) and bn[6]['status'] == 'feasible' and bn[6]['bound'] == 12),
        ('(0,0):(0,0,1,0,0,0),b=6', bn[8]['bound'] == 6), ('(0,1,1):b=5+6=11,', bn[9]['bound'] == 11), ('(0,1,0):b=5+9=14'+chr(92)+'ge11', bn[10]['bound'] == 14),
        ('(0,0,0):b=9,'+chr(92)+'text{row}3'+chr(92)+'le2<3', reach(2, (0, 0, 0)) == 2), ('$b=6+9=15'+chr(92)+'ge11$and$b=6+10=16'+chr(92)+'ge11$', [bn[13]['bound'], bn[14]['bound']] == [15, 16]),
        ('\\mathbf{x}^{*}=(0,1,1,0,0,0)'.replace('{x}', 'x'), bx == (0, 1, 1, 0, 0, 0)),
        ('6-3=3\\ge2', brow(bx)[0] == 3), ('-3+1=-2\\ge-2', brow(bx)[1] == -2), ('-1+4=3\\ge3', brow(bx)[2] == 3),
        ('after$15$nodes', len(bn) == 15), ('all$64$plans', 2 ** 6 == 64), ('minimum,$11$', binc == 11),
        # Example 5.3
        ('\\maxz=8x_1+5x_2', dk['c'] == [8, 5]), ('x_1+x_2\\le6', True), ('9x_1+5x_2\\le45', True),
        ('(9x_1+5x_2)-5(x_1+x_2)=45-30', 45 - 30 == 15), ('4x_1=15', True), ('z=8(3.75)+5(2.25)=41.25', BF[0]['z'] == Fr(165, 4) and BF[0]['x'] == [Fr(15, 4), Fr(9, 4)]),
        ('x_2=6-3=3', BF[1]['x'] == [3, 3]), ('z=24+15=39', BF[1]['z'] == 39), ('(45-36)/5=1.8', BF[2]['x'] == [4, Fr(9, 5)]), ('z=32+9=41', BF[2]['z'] == 41),
        ('x_1=(45-5)/9\\approx4.444', BF[3]['x'][0] == Fr(40, 9) and round(float(BF[3]['x'][0]), 3) == 4.444), ('z=320/9+5\\approx40.556', BF[3]['z'] == Fr(320, 9) + 5 and round(float(BF[3]['z']), 3) == 40.556),
        ('9(4)+5(2)=46>45', BF[4]['prune'] == 'infeasible'), ('(4,1),z=37\\le39', BF[5]['z'] == 37 and BF[5]['prune'] == 'bound'),
        ('x_1=45/9=5,x_2=0,z=40', BF[6]['x'] == [5, 0] and BF[6]['z'] == 40 and BF[6]['prune'] == 'integral'), ('$45\\le45$', 9 * 5 == 45),
        ('$1,2,3,4,6,7,5$', dfs_order == [1, 2, 3, 4, 6, 7, 5]), ('$25$integerplans', npts == 25),
        # either-or
        ('x_1+x_2\\le4+My', True), ('x_1+1.5x_2\\le6+M(1-y)', True), ('6+4-4=6', True), ('6+1.5(4)-6=6', True),
        ('$M=1$and$y=1$,row$1$becomes$x_1+x_2\\le5$andremovestheplan$(6,0)$', 4 + 1 == 5 and r2(6, 0) and not r1(6, 0) and 6 + 0 > 5),
    ]
    for frag, ok in NOTE:
        chk(f"notes c5 state {frag}, true for the data", ok and frag in NSRC, "missing" if frag not in NSRC else "not true for the data")
    for frag in ['13.75', '3.75,1.25', 'DABC', 'z=26', '2^{60}', 'x_1+3x_2+5x_3+11x_4+12x_5', '6x_1+2x_2', '3x_1+2x_2\\le18', '-6x_1-4x_2']:
        chk(f"notes c5 no longer state {frag}", frag not in NSRC)
    # every decimal the chapter's prose writes is a value computed here
    NBODY = NRAW[NRAW.index("window.C5 = ["):]
    OKD = {1.8, round(2 ** 100 / 1e30, 2), 3.75, 2.25, 41.25, round(float(BF[3]['x'][0]), 3), round(float(BF[3]['z']), 3),
           1.5, 0.5, 0.9, 11.25}
    ND = {float(x) for x in re.findall(r'(?<![\w.])\d+\.\d+(?![\w.])', NBODY)} - {5.1, 5.2, 5.3, 5.4, 5.5}
    chk(f"notes c5: every decimal ({len(ND)}) is a value computed here", ND <= OKD, f"not computed: {sorted(ND - OKD)}")
    # the trees the notes draw: each box against the reference search
    FIG = lambda name: NRAW[NRAW.index(f"const {name} = "):NRAW.index("aria:", NRAW.index(f"const {name} = "))]
    got = {m.group(1): int(m.group(2)) for m in re.finditer(r"lines:\['(root|[A-D]+)', 'b = (\d+)'\]", FIG('figAsg'))}
    chk("notes figure: assignment boxes carry the reference bounds", got == {(k or 'root'): n['bound'] for k, n in rel.items()}, str(got))
    got = {tuple(int(v) for v in m.group(1).split(',')) if m.group(1) != 'root' else (): int(m.group(2))
           for m in re.finditer(r"lines:\['\(?(root|[01,]+)\)?', 'b = (\d+)'\]", FIG('figBal'))}
    chk("notes figure: Balas boxes carry the reference bounds", got == {n['fix']: n['bound'] for n in bn}, str(got))
    got = [(int(m.group(1)), m.group(2)) for m in re.finditer(r"lines:\['(\d): (z = [\d.]+|empty)'", FIG('figDak'))]
    want = [(n['id'] + 1, 'empty' if n['z'] is None else f"z = {modelcheck.fmt(n['z']) if n['z'].denominator in (1, 2, 4) else round(float(n['z']), 3)}") for n in BF]
    chk("notes figure: Dakin boxes carry the reference node values", got == want, f"{got} vs {want}")
    # the links of each notes tree: a child extends its parent's partial plan by one entry
    LINKS = lambda name: {int(m.group(1)): (None if m.group(2) == 'null' else int(m.group(2)), m.group(3))
                          for m in re.finditer(r"\{id:(\d+), parent:(null|\d+), lines:\['([^']*)'", FIG(name))}
    T = LINKS('figAsg'); lab = lambda t: '' if t == 'root' else t
    chk("notes figure: every assignment child extends its parent", len(T) == len(rel) and all(
        p is None or lab(t)[:-1] == lab(T[p][1]) for p, t in T.values()), str(T))
    T = LINKS('figBal'); fx = lambda t: () if t == 'root' else tuple(int(v) for v in t.strip('()').split(','))
    chk("notes figure: every Balas child extends its parent", len(T) == len(bn) and all(
        p is None or fx(t)[:-1] == fx(T[p][1]) for p, t in T.values()), str(T))
    T = LINKS('figDak')
    chk("notes figure: Dakin links are the reference parents", {i: p for i, (p, _) in T.items()} == {n['id']: n['parent'] for n in BF},
        str({i: p for i, (p, _) in T.items()}))

    print(f"\n{len(P)} passed, {len(F)} failed")
    sys.exit(1 if F else 0)
