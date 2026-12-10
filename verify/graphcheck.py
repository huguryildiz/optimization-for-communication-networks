"""Check the graph models of the course pages: shortest routes, spanning trees
and maximum flows.

A check with model.kind in {'sp', 'mst', 'flow'} carries the graph itself
(nodes, arcs as [u, v, w], s, t, directed, rule) and what the page states
(`ans`). Every stated number is recomputed twice, independently: once by the
algorithms written here by hand, once by NetworkX (or by full enumeration).
None of this code is taken from the JavaScript of the laboratories.

Then the stated route, weight, value and cut must appear in the page text,
unless `text:{field:false}` says the prose does not state it."""
import heapq, itertools
import networkx as nx


# ---- shortest route ---------------------------------------------------------
def adjacency(m):
    """Neighbour lists with weights; an undirected edge goes both ways."""
    adj = {v: [] for v in m['nodes']}
    for u, v, w in m['arcs']:
        adj[u].append((v, w))
        if not m.get('directed'):
            adj[v].append((u, w))
    return adj

def dijkstra(m):
    """Labels, predecessors and the order nodes become permanent.
    Ties: the smaller label first, then the name."""
    adj, s = adjacency(m), m['s']
    d, pred, done, order = {s: 0}, {}, set(), []
    heap = [(0, s)]
    while heap:
        du, u = heapq.heappop(heap)
        if u in done:
            continue
        done.add(u); order.append(u)
        for v, w in adj[u]:
            if v not in done and du + w < d.get(v, float('inf')):
                d[v], pred[v] = du + w, u
                heapq.heappush(heap, (d[v], v))
    return d, pred, order

def nxgraph(m, cap=False):
    """The model as a NetworkX graph: weight, or capacity for a flow."""
    G = nx.DiGraph() if (m.get('directed') or cap) else nx.Graph()
    G.add_nodes_from(m['nodes'])
    for u, v, w in m['arcs']:
        G.add_edge(u, v, **({'capacity': w} if cap else {'weight': w}))
    return G

def check_sp(tag, m, a, report):
    d, pred, order = dijkstra(m)
    G, s, t = nxgraph(m), m['s'], m['t']
    ref = nx.single_source_dijkstra_path_length(G, s)
    if 'dist' in a:
        report(f"{tag} · labels {a['dist']}", a['dist'] == d == ref, f"hand: {d}  networkx: {dict(ref)}")
    if 'len' in a:
        report(f"{tag} · length {a['len']}", a['len'] == d[t] == ref[t], f"hand: {d[t]}  networkx: {ref[t]}")
    if 'path' in a:
        route = [t]
        while route[-1] != s:
            route.append(pred[route[-1]])
        route.reverse()
        alls = list(nx.all_shortest_paths(G, s, t, weight='weight'))
        report(f"{tag} · route {''.join(a['path'])} (the only shortest one)",
               a['path'] == route and alls == [a['path']], f"hand: {route}  all shortest: {alls}")
    if 'order' in a:
        report(f"{tag} · permanent order {''.join(a['order'])}", a['order'] == order, f"hand: {order}")


# ---- spanning tree -----------------------------------------------------------
def kruskal(m):
    """Edges cheapest first, ties by name; keep an edge that joins two parts."""
    part = {v: v for v in m['nodes']}
    def root(v):
        while part[v] != v:
            v = part[v]
        return v
    tree = []
    for u, v, w in sorted(m['arcs'], key=lambda e: (e[2], ''.join(sorted(e[:2])))):
        ru, rv = root(u), root(v)
        if ru != rv:
            part[ru] = rv
            tree.append((u, v, w))
    return tree

def spanning_trees(m):
    """Every spanning tree, by enumeration of n-1 edge subsets, with its weight."""
    n = len(m['nodes'])
    out = []
    for sub in itertools.combinations(m['arcs'], n - 1):
        T = nx.Graph(); T.add_nodes_from(m['nodes']); T.add_edges_from(e[:2] for e in sub)
        if nx.is_tree(T):
            out.append((sum(e[2] for e in sub), sub))
    return out

def ekey(e):
    return ''.join(sorted(e[:2]))

def check_mst(tag, m, a, report):
    tree = kruskal(m)
    w = sum(e[2] for e in tree)
    ref = nx.minimum_spanning_tree(nxgraph(m)).size(weight='weight')
    trees = spanning_trees(m)
    best = min(t[0] for t in trees)
    report(f"{tag} · weight {a.get('weight')}", a.get('weight') == w == ref == best,
           f"kruskal: {w}  networkx: {ref}  enumeration: {best}")
    if 'edges' in a:
        mins = [sorted(ekey(e) for e in sub) for c, sub in trees if c == best]
        report(f"{tag} · tree edges", sorted(ekey(e) for e in a['edges']) in mins, f"minimum trees: {mins}")
    if 'count' in a:
        k = sum(1 for c, _ in trees if c == best)
        report(f"{tag} · {a['count']} minimum tree(s)", a['count'] == k, f"enumeration: {k}")


# ---- maximum flow ------------------------------------------------------------
def moves(arcs, f, x):
    """Residual moves out of x: forward on an arc with room, backward on an arc
    that carries flow. Neighbours by name, forward before backward."""
    out = []
    for i, (u, v, c) in enumerate(arcs):
        if u == x and c - f[i] > 0:
            out.append((v, 0, i, c - f[i]))
        if v == x and f[i] > 0:
            out.append((u, 1, i, f[i]))
    return sorted(out)

def find_path(arcs, f, s, t, rule):
    """One augmenting path as [(node, backward, arc, room)], or None."""
    if rule == 'bfs':
        prev, q = {s: None}, [s]
        while q:
            x = q.pop(0)
            for mv in moves(arcs, f, x):
                if mv[0] not in prev:
                    prev[mv[0]] = (x, mv); q.append(mv[0])
        if t not in prev:
            return None
        hops, y = [], t
        while prev[y]:
            hops.insert(0, prev[y][1]); y = prev[y][0]
        return hops
    seen = {s}
    def dfs(x):
        if x == t:
            return []
        for mv in moves(arcs, f, x):
            if mv[0] in seen:
                continue
            seen.add(mv[0])
            r = dfs(mv[0])
            if r is not None:
                return [mv] + r
        return None
    return dfs(s)

def stated_hops(arcs, f, path):
    """The hops of a stated path, forward arc first; None if it cannot be used."""
    hops = []
    for a, b in zip(path, path[1:]):
        fw = [i for i, (u, v, c) in enumerate(arcs) if u == a and v == b and c - f[i] > 0]
        bw = [i for i, (u, v, c) in enumerate(arcs) if u == b and v == a and f[i] > 0]
        if fw:
            hops.append((b, 0, fw[0], arcs[fw[0]][2] - f[fw[0]]))
        elif bw:
            hops.append((b, 1, bw[0], f[bw[0]]))
        else:
            return None
    return hops

def ford_fulkerson(m, stated=None):
    """Augment along a rule, or along the stated paths. Returns (paths, deltas, f, value)."""
    arcs = m['arcs']
    f, paths, deltas = [0] * len(arcs), [], []
    for k in range(100):
        if stated is not None:
            if k >= len(stated):
                break
            hops = stated_hops(arcs, f, stated[k])
            if hops is None:
                return paths, deltas + [None], f, None
        else:
            hops = find_path(arcs, f, m['s'], m['t'], m.get('rule', 'dfs'))
        if not hops:
            break
        delta = min(h[3] for h in hops)
        for _, back, i, _ in hops:
            f[i] += -delta if back else delta
        paths.append([m['s']] + [h[0] for h in hops]); deltas.append(delta)
    return paths, deltas, f, sum(deltas)

def all_cuts(m):
    """Capacity of every s-t cut: X holds s and any subset of the inner nodes."""
    inner = [v for v in m['nodes'] if v not in (m['s'], m['t'])]
    out = []
    for k in range(len(inner) + 1):
        for S in itertools.combinations(inner, k):
            X = {m['s'], *S}
            out.append((sum(c for u, v, c in m['arcs'] if u in X and v not in X), sorted(X)))
    return out

def check_flow(tag, m, a, report):
    G = nxgraph(m, cap=True)
    ref = nx.maximum_flow_value(G, m['s'], m['t'])
    cuts = all_cuts(m)
    low = min(c for c, _ in cuts)
    if 'paths' in a:
        want = [p for p, _ in a['paths']]
        if m.get('rule'):
            got, dl, f, v = ford_fulkerson(m)
            report(f"{tag} · the {m['rule']} rule finds the stated paths", got == want, f"hand: {got}")
        # replay the stated paths on residual capacities, whatever found them
        got, dl, f, v = ford_fulkerson(m, want)
        report(f"{tag} · augmenting paths and bottlenecks",
               got == want and dl == [d for _, d in a['paths']], f"replayed: {list(zip(got, dl))}")
        if m.get('rule') == 'bfs':
            # each stated path has the fewest arcs in the residual graph it was taken from
            g, ok = [0] * len(m['arcs']), True
            for p, d in a['paths']:
                R = nx.DiGraph()
                for i, (u, w, c) in enumerate(m['arcs']):
                    if c - g[i] > 0: R.add_edge(u, w)
                    if g[i] > 0: R.add_edge(w, u)
                ok = ok and nx.shortest_path_length(R, m['s'], m['t']) == len(p) - 1
                for _, back, i, _ in stated_hops(m['arcs'], g, p):
                    g[i] += -d if back else d
            report(f"{tag} · every stated path has the fewest arcs", ok)
        report(f"{tag} · the stated paths end at a maximum flow", v == ref, f"paths give {v}, max flow {ref}")
        # no augmenting path is left after the stated ones
        report(f"{tag} · no path left after the last one", v is not None and find_path(m['arcs'], f, m['s'], m['t'], 'bfs') is None)
    _, _, f, v = ford_fulkerson(dict(m, rule=m.get('rule', 'dfs')))
    report(f"{tag} · value {a.get('value')}", a.get('value') == v == ref == low,
           f"hand: {v}  networkx: {ref}  min cut: {low}")
    if 'reach' in a or 'cap' in a:
        # X = the nodes s reaches in the residual graph of a maximum flow
        val, F = nx.maximum_flow(G, m['s'], m['t'])
        R = nx.DiGraph(); R.add_nodes_from(m['nodes'])
        for u, v2, c in m['arcs']:
            if c - F[u][v2] > 0: R.add_edge(u, v2)
            if F[u][v2] > 0: R.add_edge(v2, u)
        X = sorted(nx.descendants(R, m['s']) | {m['s']})
        capX = sum(c for u, v2, c in m['arcs'] if u in X and v2 not in X)
        if 'reach' in a:
            report(f"{tag} · X = {{{','.join(a['reach'])}}}", sorted(a['reach']) == X, f"networkx residual: {X}")
        if 'cap' in a:
            report(f"{tag} · cut capacity {a['cap']}", a['cap'] == capX == low, f"cut {capX}, minimum {low}")
    if 'cutcount' in a:
        k = sum(1 for c, _ in cuts if c == low)
        report(f"{tag} · {a['cutcount']} minimum cut(s)", a['cutcount'] == k, f"enumeration: {k}")


# ---- text --------------------------------------------------------------------
def has_num(T, n, has):
    return has(T, str(n))

def run(where, chk, T, report, has):
    """One graph check. T is the normalised page text; has(T, s) finds a number."""
    m, a, opt = chk['model'], chk.get('ans') or {}, chk.get('text') or {}
    tag = f"{where} {chk.get('label', '')}".strip()
    k = m['kind']
    if k == 'sp':
        check_sp(tag, m, a, report)
        if opt.get('len', True) and 'len' in a:
            report(f"{tag} · text states length {a['len']}", has(T, str(a['len'])))
        if opt.get('path', True) and 'path' in a:
            p = '\\to'.join(a['path'])
            report(f"{tag} · text states route {p}", p in T)
    elif k == 'mst':
        check_mst(tag, m, a, report)
        if opt.get('weight', True) and 'weight' in a:
            report(f"{tag} · text states weight {a['weight']}", has(T, str(a['weight'])))
    elif k == 'flow':
        check_flow(tag, m, a, report)
        if opt.get('value', True) and 'value' in a:
            report(f"{tag} · text states value {a['value']}", has(T, str(a['value'])))
        if opt.get('cut', True) and 'reach' in a:
            sets = ['\\{' + ','.join(p) + '\\}' for p in itertools.permutations(a['reach'])]
            report(f"{tag} · text states X = {{{','.join(a['reach'])}}}", any(s in T for s in sets))
        if opt.get('paths', True) and 'paths' in a:
            for p, d in a['paths']:
                s = '\\to'.join(p)
                report(f"{tag} · text states path {s}", s in T)
    elif k == 'calc':
        # a short prediction: recompute it from its inputs, then find inputs and answer on the page
        args = m['args']
        got = {'tree': lambda: args[0] - 1, 'min': lambda: min(args), 'sum': lambda: sum(args),
               'eq': lambda: args[0] == args[1]}[m['op']]()
        report(f"{tag} · {m['op']}{tuple(args)} = {a.get('value')}", got == a.get('value'), f"recomputed: {got}")
        for t in m.get('tex', []) + ([a['tex']] if 'tex' in a else []):
            report(f"{tag} · text states {t}", t.replace(' ', '') in T)
    else:
        report(f"{tag} · unknown graph kind {k}", False)
