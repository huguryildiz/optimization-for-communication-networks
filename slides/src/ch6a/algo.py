"""Step-by-step runs of the three algorithms, written for the deck (exact integers).
check_ch6a.py compares every run with NetworkX."""

def dijkstra(nodes, E, s, directed=False):
    """Steps of Dijkstra: list of dicts {cur, lab:{n:(d,p)}, perm:set}. Ties: node first in the alphabet."""
    adj = {n: [] for n in nodes}
    for u, v, w in E:
        adj[u].append((v, w))
        if not directed: adj[v].append((u, w))
    lab = {n: (None, None) for n in nodes}; lab[s] = (0, None); perm = []
    steps = [dict(cur=None, lab=dict(lab), perm=list(perm))]
    while len(perm) < len(nodes):
        cand = [n for n in nodes if n not in perm and lab[n][0] is not None]
        if not cand: break
        cur = min(cand, key=lambda n: (lab[n][0], n)); perm.append(cur)
        upd = []
        for v, w in sorted(adj[cur]):
            if v in perm: continue
            d = lab[cur][0] + w
            if lab[v][0] is None or d < lab[v][0]:
                lab[v] = (d, cur); upd.append(v)
        steps.append(dict(cur=cur, lab=dict(lab), perm=list(perm), upd=upd))
    return steps

def route(steps, t):
    lab = steps[-1]['lab']; r = [t]
    while lab[r[-1]][1]: r.append(lab[r[-1]][1])
    return r[::-1]

def ename(u, v): return ''.join(sorted((u, v)))

def prim(nodes, E, s, prefer=()):
    """Steps of Prim: list of dicts {tree, edges, cand, add}. Ties: an edge in `prefer` first, then by sorted name."""
    tree, chosen, steps = [s], [], [dict(tree=[s], edges=[], cand=[], add=None)]
    while len(tree) < len(nodes):
        cand = sorted([(u, v, w) for u, v, w in E if (u in tree) != (v in tree)], key=lambda e: (e[2], ename(e[0], e[1])))
        best = min(e[2] for e in cand)
        ties = [e for e in cand if e[2] == best]
        pick = next((e for p in prefer for e in ties if ename(e[0], e[1]) == p), ties[0])
        new = pick[1] if pick[0] in tree else pick[0]
        tree = tree + [new]; chosen = chosen + [pick]
        steps.append(dict(tree=tree, edges=chosen, cand=cand, add=pick, ties=ties))
    return steps

def kruskal(nodes, E):
    """Edges in order of weight (ties by sorted name); each is kept or skipped. Returns list of (edge, kept)."""
    comp = {n: n for n in nodes}
    def find(x):
        while comp[x] != x: x = comp[x]
        return x
    out = []; kept = 0
    for u, v, w in sorted(E, key=lambda e: (e[2], ename(e[0], e[1]))):
        if kept == len(nodes) - 1: out.append(((u, v, w), None)); continue
        a, b = find(u), find(v)
        if a != b: comp[a] = b; kept += 1; out.append(((u, v, w), True))
        else: out.append(((u, v, w), False))
    return out

def residual(arcs, f):
    """Residual capacity between ordered node pairs: sum over parallel/opposite arcs."""
    r = {}
    for i, (u, v, c) in enumerate(arcs):
        r[(u, v)] = r.get((u, v), 0) + c - f[i]
        r[(v, u)] = r.get((v, u), 0) + f[i]
    return r

def push(arcs, f, path, d):
    """Push d along a node path: use a forward arc's spare capacity first, then cancel flow on the reverse arc."""
    f = list(f)
    for x, y in zip(path, path[1:]):
        left = d
        for i, (u, v, c) in enumerate(arcs):
            if (u, v) == (x, y) and left:
                t = min(left, c - f[i]); f[i] += t; left -= t
        for i, (u, v, c) in enumerate(arcs):
            if (u, v) == (y, x) and left:
                t = min(left, f[i]); f[i] -= t; left -= t
        assert left == 0, (path, x, y)
    return f

def ford_fulkerson(arcs, paths):
    """Push each given path by its bottleneck. Returns steps [{path, delta, res_before, f}]."""
    f = [0] * len(arcs); steps = [dict(path=None, delta=0, f=f)]
    for p in paths:
        r = residual(arcs, f)
        rs = [r.get((x, y), 0) for x, y in zip(p, p[1:])]
        d = min(rs); assert d > 0, p
        f = push(arcs, f, p, d)
        steps.append(dict(path=p, delta=d, res=rs, f=f))
    return steps

def reach(arcs, f, s):
    r = residual(arcs, f); seen = [s]; stack = [s]
    while stack:
        x = stack.pop()
        for (u, v), c in sorted(r.items()):
            if u == x and c > 0 and v not in seen: seen.append(v); stack.append(v)
    return sorted(seen)

def cut_value(arcs, S):
    return sum(c for u, v, c in arcs if u in S and v not in S)
