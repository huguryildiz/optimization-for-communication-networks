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
    SWAP = dict(a.split('=', 1) for a in sys.argv[sys.argv.index('--swap') + 1:sys.argv.index('--swap') + 2]) if '--swap' in sys.argv else {}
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

    rnd = lambda x: 2 * x[0] + 6 * x[1]
    say('m5-ex-round', 'rounded points: 2x1+6x2 = 14, 20, 18, 12; (3,1) gives 11',
        [rnd(p) for p in [(4, 1), (4, 2), (3, 2), (3, 1)]] == [14, 20, 18, 12] and 2 * 3 + 5 * 1 == 11, '14', '20', '18', '12', '11')
    ints = [(a, b) for a in range(4) for b in range(3) if rnd((a, b)) <= 15]
    zs = {p: 2 * p[0] + 5 * p[1] for p in ints}
    say('m5-ex-round-b', 'z(1,2)=12 against z(3,1)=11 and z(2,1)=9; 2+12=14',
        max(zs.values()) == zs[(1, 2)] == 12 and zs[(3, 1)] == 11 and zs[(2, 1)] == 9 and rnd((1, 2)) == 14, '12', '11', '9', '14')
    say('m5-explode', '2^3, 2^20, 2^60, 2^30 and 37 years at 10^9 a second',
        2 ** 3 == 8 and 2 ** 20 == 1048576 and round(2 ** 60 / 1e18, 2) == 1.15 and round(2 ** 60 / 1e9 / (365.25 * 86400)) == 37
        and 2 ** 30 == 1073741824, '8', '1048576', '1.15', '37', '1073741824')
    say('m5-bb', '3 x 2 = 6 complete plans', 3 * 2 == 6, '6')
    say('m5-branch', 'values 0..3 give 4 children', len(range(0, 4)) == 4, '4')
    a = [-6, -4, 5, 3]
    say('m5-prune', 'fixed (1,1): -6-4+5+3=-2<1; fixed (1,0): -6+5+3=2>=1',
        sum(a) == -2 and -6 + 5 + 3 == 2, '-2', '2')
    say('m5-stop', 'gap (20-19)/20 = 5%, (50-48)/50 = 4%', Fr(20 - 19, 20) == Fr(5, 100) and Fr(50 - 48, 50) == Fr(4, 100), '5\\%', '4\\%', '0.04')
    say('m5-bound', 'bound 38 < incumbent 40 in a maximization: pruned', 38 < 40, '38', '40')
    say('m5-select', 'best-first in a maximization takes 31', max(26, 31, 29) == 31, '31')
    say('m5-fathom', '18 < 20 replaces the incumbent', min(18, 20) == 18, '18', '20')
    # the assignment slides
    C = [[8, 3, 6, 5], [8, 9, 8, 7], [8, 5, 7, 4], [3, 8, 5, 9]]
    costs = sorted(sum(C[p][t] for t, p in enumerate(perm)) for perm in itertools.permutations(range(4)))
    say('m5-ex-assign', '4! = 24 assignments; root bound 3+3+6+4=15',
        math.factorial(4) == 24 and sum(min(C[p][t] for p in range(4)) for t in range(4)) == 15, '24', '15')
    nodes, inc, _ = m5_ref.assign(C)
    say('m5-ex-assign-c', f'24 assignments, minimum 18, next best {costs[1]}, {len(nodes)} nodes',
        costs[0] == 18 and costs[1] == 20 and costs.count(18) == 1 and len(nodes) == 10, '24', '18', '20', '10')
    say('m5-ex-assign-b', 'best-first takes bound 17 of 22, 17, 19', min(22, 17, 19) == 17, '17')
    # the Balas slides
    c, A, b = [1, 3, 5, 11, 12], [[0, 0, 2, 2, -2], [0, 6, 0, -3, -4], [-1, -4, 6, 3, 2]], [-2, 5, -2]
    say('m5-bip', '2^5 = 32 plans', 2 ** 5 == 32, '32')
    say('m5-balas-bound', 'node (1,0) proposes x3=1: 1+5=6', c[0] + c[2] == 6, '6')
    say('m5-balas-test', 'row 3 at (1,1): -1-4+6+3+2=6 >= -2', A[2][0] + A[2][1] + sum(max(v, 0) for v in A[2][2:]) == 6, '6')
    say('m5-balas-test', 'node 4: row 2 with x2=0 reaches at most 0 < 5', sum(max(v, 0) for v in A[1][2:]) == 0, '0')
    say('m5-balas-form', '-4(1-x3) = -4+4x3', True, "4x_3'-4")
    rows = lambda x: [sum(A[i][j] * x[j] for j in range(5)) for i in range(3)]
    say('m5-ex-balas-b', 'row 3 at (1,1,1,0,0) is -1-4+6=1', rows([1, 1, 1, 0, 0])[2] == 1, '1')
    say('m5-ex-balas-c', 'rows at x*: 2, 6, -4+6=2; 3+5=8; 32 plans; 11 nodes',
        rows([0, 1, 1, 0, 0]) == [2, 6, 2] and c[1] + c[2] == 8 and len(m5_ref.balas(c, A, b)[0]) == 11, '2', '6', '8', '32', '11')
    say('m5-quick', 'Balas costs 2,4,7: node (1,0) bound 2+7=9; best-first 11; floor/ceil of 2.7',
        2 + 7 == 9 and min(14, 11, 17) == 11 and (math.floor(2.7), math.ceil(2.7)) == (2, 3), '9', '11')
    # the Dakin slides
    dk = {'sense': 'max', 'c': [5, 3], 'cons': [{'a': [6, 2], 'rel': '<=', 'b': 28}, {'a': [2, 2], 'rel': '<=', 'b': 13}]}
    K = modelcheck.corners(dk)
    zc = {p: 5 * p[0] + 3 * p[1] for p in K}
    say('m5-ex-dakin', 'corners (4.67,0) z=23.3, (0,6.5) z=19.5, (3.75,2.75) z=27',
        (Fr(14, 3), 0) in K and (0, Fr(13, 2)) in K and round(float(zc[(Fr(14, 3), 0)]), 1) == 23.3
        and zc[(0, Fr(13, 2))] == Fr(39, 2) and zc[(Fr(15, 4), Fr(11, 4))] == 27, '23.3', '19.5', '27', '(4.67,0)', '(0,6.5)')
    say('m5-ex-dakin', '4x1 = 28-13 = 15', 28 - 13 == 15, '15', '3.75', '2.75')
    say('m5-ex-dakin-c', 'node 5: 2(3)+2(4)=14>13', 2 * 3 + 2 * 4 == 14 > 13, '14', '13')
    npts = sum(1 for a_ in range(10) for b_ in range(10) if 6 * a_ + 2 * b_ <= 28 and 2 * a_ + 2 * b_ <= 13)
    say('m5-ex-dakin-d', f'{npts} integer plans; dfs 7 nodes, bfs and best 5',
        npts == 25 and len(m5_ref.dakin(dict(dk, int=True), 'dfs')[0]) == 7
        and len(m5_ref.dakin(dict(dk, int=True), 'bfs')[0]) == 5 and len(m5_ref.dakin(dict(dk, int=True), 'best')[0]) == 5, '25', '7', '5')
    say('m5-dakin-rules', 'node 1 (3,3.5), z=25.5', m5_ref.dakin(dict(dk, int=True), 'dfs')[0][1]['z'] == Fr(51, 2), '25.5', '(3,3.5)')
    # the modeling slides
    say('m5-eitheror', 'M: 3(6)+2(5)-18 = 10 and 6+4(5)-16 = 10', 3 * 6 + 2 * 5 - 18 == 10 and 6 + 4 * 5 - 16 == 10, '10')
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

    # ---- part 4: the displayed MIP formulations, read from the page and enumerated ----
    RAW = {s['id']: s['text'] for s in DATA['scenes']}

    def model_rows(sid):
        """The rows of the scene's 'Model' equation, parsed from its TeX into (coef, rel, const)."""
        t = RAW.get(sid, '')
        i = t.find('eq Model ')
        if i < 0: return None
        tex = t[i + 9:t.find('\\end{aligned}', i)].replace('\\begin{aligned}', '')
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
    rows = model_rows('m5-eitheror')
    grid = [Fr(k, 2) for k in range(13)], [Fr(k, 2) for k in range(11)]
    chk("m5-eitheror · displayed rows allow exactly mode A or mode B on the box 0<=x1<=6, 0<=x2<=5",
        rows and all(any(ok_rows(rows, {'x_1': x1, 'x_2': x2, 'y': y}) for y in B) == (3 * x1 + 2 * x2 <= 18 or x1 + 4 * x2 <= 16)
                     and ok_rows(rows, {'x_1': x1, 'x_2': x2, 'y': 0}) == (3 * x1 + 2 * x2 <= 18)
                     for x1 in grid[0] for x2 in grid[1]), str(rows))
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

    print(f"\n{len(P)} passed, {len(F)} failed")
    sys.exit(1 if F else 0)
