"""Acceptance test for the teaching LP solver (build/src/41_lp.js).

References are independent of the JS code: SciPy linprog/milp (HiGHS) and brute-force
enumeration. All JS runs go through verify/lp_trace.js in one Node subprocess.
Prints one PASS/FAIL line per check and a final `N passed, M failed` line.
"""
import itertools
import json
import math
import os
import subprocess
import sys
import time

import numpy as np
from scipy.optimize import Bounds, LinearConstraint, linprog, milp

ENUM_ONLY = {"rounding_trap"}   # cases where exact enumeration is the reference, not HiGHS
HERE = os.path.dirname(os.path.abspath(__file__))
DRIVER = os.path.join(HERE, "lp_trace.js")
REL = 1e-7          # relative tolerance for objective values
FEAS = 1e-7         # feasibility tolerance for JS points
INT_TOL = 1e-6      # integrality tolerance (same default as the JS)

passed = 0
failed = 0


def check(ok, label, detail=""):
    """Record and print one PASS/FAIL line."""
    global passed, failed
    if ok:
        passed += 1
        print(f"PASS {label}")
    else:
        failed += 1
        print(f"FAIL {label} {detail}")


def close(a, b, tol=REL):
    """Relative closeness with an absolute floor of 1."""
    return a is not None and b is not None and abs(a - b) <= tol * max(1.0, abs(b))


def enc(v):
    """Encode infinities for JSON."""
    if isinstance(v, float) and math.isinf(v):
        return "inf" if v > 0 else "-inf"
    if isinstance(v, (list, tuple)):
        return [enc(u) for u in v]
    if isinstance(v, dict):
        return {k: enc(u) for k, u in v.items()}
    return v


def dec(v):
    """Decode "inf"/"-inf" strings back to floats."""
    if v == "inf":
        return math.inf
    if v == "-inf":
        return -math.inf
    if isinstance(v, list):
        return [dec(u) for u in v]
    if isinstance(v, dict):
        return {k: dec(u) for k, u in v.items()}
    return v


def run_js(cases):
    """Run every case through the Node driver in one subprocess."""
    payload = json.dumps([enc(c) for c in cases])
    out = subprocess.run(["node", DRIVER], input=payload, capture_output=True, text=True, check=True)
    res = {r["id"]: r for r in json.loads(out.stdout)}
    return {k: dec(v) for k, v in res.items()}


# ---------------------------------------------------------------- reference LP / MILP

def bounds_of(model):
    """Per-variable (lb, ub) lists with defaults 0 / inf."""
    n = len(model["c"])
    lb = model.get("lb", [0.0] * n)
    ub = model.get("ub", [math.inf] * n)
    return list(lb), list(ub)


def split_rows(model):
    """Split rows into A_ub x <= b_ub and A_eq x = b_eq."""
    Aub, bub, Aeq, beq = [], [], [], []
    for a, r, b in zip(model["A"], model["rel"], model["b"]):
        if r == "<=":
            Aub.append(a); bub.append(b)
        elif r == ">=":
            Aub.append([-v for v in a]); bub.append(-b)
        else:
            Aeq.append(a); beq.append(b)
    return Aub, bub, Aeq, beq


def ref_lp(model, lb=None, ub=None):
    """HiGHS LP reference: (status, obj). Infeasible/unbounded resolved by a feasibility solve."""
    n = len(model["c"])
    if lb is None:
        lb, ub = bounds_of(model)
    if any(l > u for l, u in zip(lb, ub)):
        return "infeasible", None
    sgn = -1.0 if model["sense"] == "max" else 1.0
    Aub, bub, Aeq, beq = split_rows(model)
    bnds = [(None if math.isinf(l) else l, None if math.isinf(u) else u) for l, u in zip(lb, ub)]
    kw = dict(A_ub=Aub or None, b_ub=bub or None, A_eq=Aeq or None, b_eq=beq or None,
              bounds=bnds, method="highs")
    r = linprog(sgn * np.array(model["c"], float), **kw)
    if r.status == 0:
        return "optimal", sgn * r.fun
    # Ambiguous: decide with a zero-objective feasibility LP
    f = linprog(np.zeros(n), **kw)
    if f.status == 0:
        return "unbounded", None
    return "infeasible", None


def ref_milp(model):
    """HiGHS MILP reference with zero gap: (status, obj)."""
    n = len(model["c"])
    lb, ub = bounds_of(model)
    sgn = -1.0 if model["sense"] == "max" else 1.0
    A = np.array(model["A"], float)
    lo = [b if r in (">=", "=") else -np.inf for r, b in zip(model["rel"], model["b"])]
    hi = [b if r in ("<=", "=") else np.inf for r, b in zip(model["rel"], model["b"])]
    r = milp(sgn * np.array(model["c"], float), constraints=LinearConstraint(A, lo, hi),
             integrality=np.array([1 if v else 0 for v in model.get("int", [False] * n)]),
             bounds=Bounds(lb, ub), options={"mip_rel_gap": 0})
    if r.status == 0:
        return "optimal", sgn * r.fun
    if r.status == 2:
        return "infeasible", None
    # Ambiguous (e.g. infeasible-or-unbounded): decide with a zero-objective solve
    f = milp(np.zeros(n), constraints=LinearConstraint(A, lo, hi),
             integrality=np.array([1 if v else 0 for v in model.get("int", [False] * n)]),
             bounds=Bounds(lb, ub))
    if f.status == 0:
        return "unbounded", None
    return ("infeasible" if f.status == 2 else f"status{r.status}"), None


def enumerate_int(model):
    """Brute force over the bounded integer box: (status, obj)."""
    lb, ub = bounds_of(model)
    grid = np.array(list(itertools.product(*[range(int(math.ceil(l)), int(math.floor(u)) + 1)
                                              for l, u in zip(lb, ub)])), float)
    if grid.size == 0:
        return "infeasible", None
    ok = feasible_rows(model, grid, 1e-9)
    if not ok.any():
        return "infeasible", None
    vals = grid[ok] @ np.array(model["c"], float)
    return "optimal", (vals.max() if model["sense"] == "max" else vals.min())


def feasible_rows(model, X, tol):
    """Boolean mask: which rows of X satisfy every constraint within tol."""
    A = np.array(model["A"], float)
    lhs = X @ A.T
    ok = np.ones(len(X), bool)
    for i, (r, b) in enumerate(zip(model["rel"], model["b"])):
        s = tol * max(1.0, abs(b), np.abs(A[i]).sum())
        if r == "<=":
            ok &= lhs[:, i] <= b + s
        elif r == ">=":
            ok &= lhs[:, i] >= b - s
        else:
            ok &= np.abs(lhs[:, i] - b) <= s
    return ok


def point_ok(model, x, obj, lb=None, ub=None):
    """JS point is feasible (rows and bounds) and reproduces the reported objective."""
    if x is None:
        return False
    if lb is None:
        lb, ub = bounds_of(model)
    X = np.array([x], float)
    if not feasible_rows(model, X, FEAS)[0]:
        return False
    for v, l, u in zip(x, lb, ub):
        if v < l - FEAS * max(1, abs(l)) or v > u + FEAS * max(1, abs(u)):
            return False
    return close(float(np.dot(model["c"], x)), obj)


# ---------------------------------------------------------------- case generators

def random_lp(rng):
    """Random small LP with mixed rows and senses; half built around a known feasible point."""
    n = int(rng.integers(2, 7))
    m = int(rng.integers(1, 6))
    A = rng.integers(-5, 6, size=(m, n)).astype(float)
    rel = list(rng.choice(["<=", ">=", "="], size=m, p=[0.5, 0.3, 0.2]))
    if rng.random() < 0.5:
        # rows consistent with a nonnegative point x0
        x0 = rng.integers(0, 5, size=n).astype(float)
        lhs = A @ x0
        b = [lhs[i] + (rng.integers(0, 6) if rel[i] == "<=" else -rng.integers(0, 6) if rel[i] == ">=" else 0)
             for i in range(m)]
    else:
        b = list(rng.integers(-10, 21, size=m).astype(float))
    model = {"sense": str(rng.choice(["max", "min"])), "c": list(rng.integers(-6, 7, size=n).astype(float)),
             "A": A.tolist(), "rel": [str(r) for r in rel], "b": [float(v) for v in b]}
    if rng.random() < 0.3:
        # some finite upper bounds
        model["ub"] = [float(rng.integers(1, 8)) if rng.random() < 0.6 else math.inf for _ in range(n)]
    return model


def named_lps():
    """Named hard LP cases."""
    return {
        "degenerate": {"sense": "max", "c": [3, 9], "A": [[1, 4], [1, 2]], "rel": ["<=", "<="], "b": [8, 4]},
        "beale_cycling": {"sense": "min", "c": [-0.75, 20, -0.5, 6],
                          "A": [[0.25, -8, -1, 9], [0.5, -12, -0.5, 3], [0, 0, 1, 0]],
                          "rel": ["<=", "<=", "<="], "b": [0, 0, 1]},
        "chvatal_cycling": {"sense": "max", "c": [10, -57, -9, -24],
                            "A": [[0.5, -5.5, -2.5, 9], [0.5, -1.5, -0.5, 1], [1, 0, 0, 0]],
                            "rel": ["<=", "<=", "<="], "b": [0, 0, 1]},
        "redundant_equality": {"sense": "max", "c": [1, 2, 1],
                               "A": [[1, 1, 1], [2, 2, 2], [1, -1, 0]],
                               "rel": ["=", "=", "<="], "b": [4, 8, 1]},
        "infeasible": {"sense": "max", "c": [1, 1], "A": [[1, 1], [1, 1]], "rel": ["<=", ">="], "b": [1, 3]},
        "unbounded": {"sense": "max", "c": [1, 1], "A": [[1, -1]], "rel": ["<="], "b": [1]},
        "negative_rhs": {"sense": "min", "c": [1, 2], "A": [[-1, -1], [1, -1]], "rel": ["<=", "<="], "b": [-2, 1]},
        "equality_only": {"sense": "min", "c": [2, 3, 1], "A": [[1, 1, 1], [1, -1, 0]],
                          "rel": ["=", "="], "b": [6, 1]},
        "nonzero_lb_free": {"sense": "min", "c": [1, -1, 2], "A": [[1, 1, 1], [1, -2, 0]],
                            "rel": [">=", "<="], "b": [-1, 4],
                            "lb": [-3, 2, -math.inf], "ub": [5, 6, math.inf]},
        "phase1_large_rhs": {"sense": "min", "c": [0, 0], "A": [[1, 0], [1, 0], [0, 1]],
                             "rel": ["=", "=", "<="], "b": [0, 1, 1e12]},
        "multiple_optima": {"sense": "max", "c": [1, 1], "A": [[1, 1], [1, 0]], "rel": ["<=", "<="], "b": [4, 3]},
    }


def random_milp(rng, pure, kind="general"):
    """Random small bounded MILP (pure integer/binary or mixed).

    kind 'packing' (max, c > 0, '<=' rows) and 'covering' (min, c > 0, '>=' rows) usually branch.
    """
    n = int(rng.integers(2, 6))
    m = int(rng.integers(1, 4))
    binary = pure and rng.random() < 0.4
    ub = [1.0] * n if binary else [float(rng.integers(1, 6)) for _ in range(n)]
    A = rng.integers(-2, 10, size=(m, n)).astype(float)
    rel = [str(r) for r in rng.choice(["<=", ">=", "="], size=m, p=[0.75, 0.15, 0.1])]
    b = [float(np.dot(np.maximum(A[i], 0), ub) * rng.uniform(0.3, 0.8)) for i in range(m)]
    b = [round(v * 2) / 2 for v in b]
    ints = [True] * n if pure else [bool(rng.random() < 0.6) for _ in range(n)]
    if not any(ints):
        ints[0] = True
    if kind != "general":
        # positive data, fractional right-hand sides
        A = rng.integers(1, 10, size=(m, n)).astype(float)
        c = rng.integers(1, 10, size=n).astype(float)
        frac = rng.uniform(0.25, 0.75, size=m)
        b = [float(round(np.dot(A[i], ub) * frac[i], 1)) for i in range(m)]
        rel = ["<=" if kind == "packing" else ">="] * m
        return {"sense": "max" if kind == "packing" else "min", "c": c.tolist(), "A": A.tolist(),
                "rel": rel, "b": b, "ub": ub, "int": ints}
    return {"sense": str(rng.choice(["max", "min"])), "c": list(rng.integers(-5, 10, size=n).astype(float)),
            "A": A.tolist(), "rel": rel, "b": b, "ub": ub, "int": ints}


def named_milps():
    """Textbook-style integer programs."""
    return {
        "dakin_textbook": {"sense": "max", "c": [5, 8], "A": [[1, 1], [5, 9]], "rel": ["<=", "<="],
                           "b": [6, 45], "ub": [10, 10], "int": [True, True]},
        "knapsack": {"sense": "max", "c": [16, 22, 12, 8], "A": [[5, 7, 4, 3]], "rel": ["<="], "b": [14],
                     "ub": [1, 1, 1, 1], "int": [True] * 4},
        "integer_infeasible": {"sense": "max", "c": [1, 1], "A": [[2, 2]], "rel": ["="], "b": [3],
                               "ub": [5, 5], "int": [True, True]},
        "unbounded_relax_int_infeasible": {"sense": "max", "c": [0, 1], "A": [[1, 0]], "rel": ["="],
                                           "b": [0.5], "int": [True, False]},
        "unbounded_relax_int_feasible": {"sense": "max", "c": [0, 1], "A": [[1, 0]], "rel": ["="],
                                         "b": [1], "int": [True, False]},
        "rounding_trap": {"sense": "min", "c": [1e9], "A": [[1]], "rel": ["="], "b": [0.9999995],
                          "ub": [2], "int": [True]},
        "taha_ip": {"sense": "max", "c": [3, 2], "A": [[2, 1], [1, 3]], "rel": ["<=", "<="],
                    "b": [6.5, 7.5], "ub": [10, 10], "int": [True, True]},
    }


def random_binary(rng):
    """Random pure binary problem for Balas (mixed cost signs, mixed rows)."""
    n = int(rng.integers(3, 11))
    m = int(rng.integers(1, 5))
    A = rng.integers(-5, 10, size=(m, n)).astype(float)
    rel = [str(r) for r in rng.choice(["<=", ">=", "="], size=m, p=[0.6, 0.3, 0.1])]
    x0 = rng.integers(0, 2, size=n)
    b = [float(A[i] @ x0 + (rng.integers(0, 4) if rel[i] == "<=" else -rng.integers(0, 4) if rel[i] == ">=" else 0))
         if rng.random() < 0.8 else float(rng.integers(-5, 10)) for i in range(m)]
    return {"sense": str(rng.choice(["max", "min"])), "c": list(rng.integers(-9, 10, size=n).astype(float)),
            "A": A.tolist(), "rel": rel, "b": b, "ub": [1.0] * n, "int": [True] * n}


# ---------------------------------------------------------------- B&B node audit

def audit_tree(label, model, res):
    """Check every node of a JS branch-and-bound trace; returns a list of problems."""
    probs = []
    nodes = res["nodes"]
    sense = model["sense"]
    sgn = 1.0 if sense == "max" else -1.0
    ints = model["int"]
    lb0, ub0 = bounds_of(model)
    if res["status"] in ("node_limit", "time_limit"):
        probs.append("limit hit")
    by_id = {nd["id"]: nd for nd in nodes}
    children = {nd["id"]: [] for nd in nodes}
    for nd in nodes:
        if nd["parent"] is not None:
            children[nd["parent"]].append(nd)
    inc = None        # incumbent known before the current node
    best = None       # best integral value seen so far (independent recount)
    for k, nd in enumerate(nodes):
        tag = f"node{nd['id']}"
        if nd["id"] != k:
            probs.append(f"{tag} id order")
        lb, ub = nd["bounds"]["lb"], nd["bounds"]["ub"]
        if nd["parent"] is None:
            # root bounds equal model bounds (integer-rounded)
            exp_lb = [math.ceil(l - 1e-9) if i else l for l, i in zip(lb0, ints)]
            exp_ub = [math.floor(u + 1e-9) if (i and not math.isinf(u)) else u for u, i in zip(ub0, ints)]
            if lb != exp_lb or ub != exp_ub:
                probs.append(f"{tag} root bounds")
        # (a, b) LP relaxation status and value
        st, obj = ref_lp(model, lb, ub)
        if st != nd["lpStatus"]:
            probs.append(f"{tag} lpStatus {nd['lpStatus']} vs {st}")
            continue
        if st == "optimal":
            if not close(nd["lpObj"], obj):
                probs.append(f"{tag} lpObj {nd['lpObj']} vs {obj}")
            if not point_ok(model, nd["x"], nd["lpObj"], lb, ub):
                probs.append(f"{tag} x infeasible or obj mismatch")
        x = nd["x"]
        integral = x is not None and all(abs(x[j] - round(x[j])) <= INT_TOL for j in range(len(x)) if ints[j])
        # rounded point must satisfy rows and bounds (tolerance 1e-9, as in the solver)
        xr = [round(v) if ints[j] else v for j, v in enumerate(x)] if x is not None else None
        round_ok = xr is not None and bool(feasible_rows(model, np.array([xr], float), 1e-9)[0]) and all(
            l - 1e-9 * max(1, abs(l)) <= v <= u + 1e-9 * max(1, abs(u)) for v, l, u in zip(xr, lb, ub))
        # a failed rounding check counts only if some integer part exceeds 1e-9 (else round-off)
        big_frac = x is not None and any(abs(x[j] - round(x[j])) > 1e-9 for j in range(len(x)) if ints[j])
        int_ok = integral and (round_ok or not big_frac)
        better = inc is None or (nd["lpObj"] is not None and sgn * (nd["lpObj"] - inc) > -REL * max(1, abs(inc)))
        not_better = inc is not None and nd["lpObj"] is not None and sgn * (nd["lpObj"] - inc) <= REL * max(1, abs(inc))
        # (d) prune reason, precedence infeasible > bound > integral
        p = nd["prune"]
        if (p == "infeasible") != (st == "infeasible"):
            probs.append(f"{tag} prune infeasible mismatch")
        if p == "bound" and not not_better:
            probs.append(f"{tag} bound prune but LP better than incumbent")
        if p in ("integral", None) and st == "optimal" and not better:
            probs.append(f"{tag} not pruned by bound though not better")
        if p == "integral":
            if not int_ok:
                probs.append(f"{tag} integral prune on fractional or infeasible rounded x")
            val = float(np.dot(model["c"], xr))
            best = val if best is None or sgn * (val - best) > 0 else best
        # (c) branching
        if p is None and st == "optimal":
            j = nd["branchedOn"]
            if j is None or not ints[j]:
                probs.append(f"{tag} no branch var")
            else:
                v = x[j]
                if (abs(v - round(v)) <= INT_TOL and round_ok) or abs(v - round(v)) <= 1e-9:
                    probs.append(f"{tag} branch var not fractional")
                if int_ok:
                    probs.append(f"{tag} branched although rounded x is integer feasible")
                ch = children[nd["id"]]
                if len(ch) != 2:
                    probs.append(f"{tag} has {len(ch)} children")
                for c in ch:
                    br = c["branch"]
                    exp_lb, exp_ub = list(lb), list(ub)
                    if br["dir"] == "<=":
                        exp_ub[j] = math.floor(v)
                    else:
                        exp_lb[j] = math.ceil(v)
                    if br["var"] != j or not close(br["value"], v, 1e-12):
                        probs.append(f"{tag} child branch info")
                    if c["bounds"]["lb"] != exp_lb or c["bounds"]["ub"] != exp_ub:
                        probs.append(f"{tag} child bounds")
                    if c["depth"] != nd["depth"] + 1:
                        probs.append(f"{tag} child depth")
                if sorted(c["branch"]["dir"] for c in ch) != ["<=", ">="]:
                    probs.append(f"{tag} child directions")
        elif children[nd["id"]]:
            probs.append(f"{tag} pruned node has children")
        # (e) incumbent monotone and equal to the best integral value so far
        ia = nd["incumbentAfter"]
        if (ia is None) != (best is None) or (ia is not None and not close(ia, best)):
            probs.append(f"{tag} incumbentAfter {ia} vs {best}")
        if inc is not None and (ia is None or sgn * (ia - inc) < -REL * max(1, abs(inc))):
            probs.append(f"{tag} incumbent not monotone")
        inc = ia
    # final result matches the last incumbent
    if res["status"] == "optimal" and not close(res.get("obj"), inc):
        probs.append("final obj != incumbent")
    return probs


# ---------------------------------------------------------------- main

def main():
    t0 = time.time()
    rng = np.random.default_rng(20261209)

    # LP cases: random plus named
    lps = {f"rand{i:03d}": random_lp(rng) for i in range(220)}
    lps.update(named_lps())
    cases = []
    for name, mdl in lps.items():
        cases.append({"id": f"lp:{name}:dantzig", "method": "solve", "model": mdl, "opts": {"trace": False}})
        cases.append({"id": f"lp:{name}:bland", "method": "solve", "model": mdl, "opts": {"trace": False, "rule": "bland"}})
        # no row scaling: the tableau students compute by hand
        cases.append({"id": f"lp:{name}:noscale", "method": "solve", "model": mdl, "opts": {"trace": False, "scale": False}})
        # streak 1: Dantzig switches to Bland at the first degenerate pivot
        cases.append({"id": f"lp:{name}:switch", "method": "solve", "model": mdl, "opts": {"trace": False, "degenerateStreak": 1}})
        cases.append({"id": f"bigm:{name}", "method": "bigM", "model": mdl, "opts": {"trace": False}})
    # Named cases also with full traces
    for name, mdl in named_lps().items():
        cases.append({"id": f"trace:{name}", "method": "solve", "model": mdl, "keepTrace": True})
        cases.append({"id": f"tracebigm:{name}", "method": "bigM", "model": mdl, "keepTrace": True})

    # MILP cases: random pure + mixed, plus named; every policy and both branch rules
    milps = {}
    for i in range(90):
        kind = ["general", "packing", "covering"][i % 3]
        milps[f"rand{i:03d}"] = random_milp(rng, pure=(i % 5 != 0), kind=kind)
    milps.update(named_milps())
    policies = ["dfs", "bfs", "best"]
    for name, mdl in milps.items():
        for k, pol in enumerate(policies):
            rule = ["first", "most_fractional"][(k + len(name)) % 2]
            cases.append({"id": f"bb:{name}:{pol}:{rule}", "method": "bb", "model": mdl,
                          "opts": {"nodeSelection": pol, "branchRule": rule}})

    # Balas cases
    bins = {f"rand{i:03d}": random_binary(rng) for i in range(80)}
    bins["knapsack"] = named_milps()["knapsack"]
    bins["fixed_bound"] = {"sense": "max", "c": [1], "A": [[1]], "rel": ["<="], "b": [1],
                           "lb": [0], "ub": [0], "int": [True]}
    bins["fixed_bound_mixed"] = {"sense": "max", "c": [3, -2, 4], "A": [[1, 1, 1]], "rel": ["<="], "b": [2],
                                 "lb": [0, 1, 0], "ub": [1, 1, 0], "int": [True] * 3}
    for name, mdl in bins.items():
        cases.append({"id": f"balas:{name}", "method": "balas", "model": mdl})

    # Cycling without scaling: pure Dantzig must hit the limit, fallback and Bland must not
    for name in ("beale_cycling", "chvatal_cycling"):
        mdl = named_lps()[name]
        for tag, o in (("cycle", {"degenerateStreak": "inf"}), ("fallback", {}), ("bland", {"rule": "bland"})):
            o = dict(o, scale=False, maxIter=200, trace=False)
            cases.append({"id": f"cyc:{name}:{tag}", "method": "solve", "model": mdl, "opts": o})
    # Limits
    dk = named_milps()["dakin_textbook"]
    cases.append({"id": "limit:node", "method": "bb", "model": dk, "opts": {"nodeLimit": 1}})
    cases.append({"id": "limit:time", "method": "bb", "model": dk, "opts": {"timeLimitMs": -1}})

    # Tiny pivot: expected 'numerical' from both simplex variants
    tiny = {"sense": "max", "c": [1, 0], "A": [[1e-10, 1]], "rel": ["<="], "b": [1]}
    cases.append({"id": "tiny:solve", "method": "solve", "model": tiny, "opts": {"trace": False}})
    cases.append({"id": "tiny:bigM", "method": "bigM", "model": tiny, "opts": {"trace": False}})
    # A tiny entry in the binding row while another row is usable: the JS must not take the looser row
    tiny2 = {"sense": "max", "c": [1, 0], "A": [[1e-10, 1], [1, 0]], "rel": ["<=", "<="], "b": [1, 2e10]}
    cases.append({"id": "tiny2:solve", "method": "solve", "model": tiny2, "opts": {"trace": False}})
    cases.append({"id": "tiny2:bigM", "method": "bigM", "model": tiny2, "opts": {"trace": False}})
    # Determinism: identical inputs run twice with full traces
    det = []
    for name in ("degenerate", "redundant_equality", "nonzero_lb_free", "phase1_large_rhs"):
        det.append(("solve", named_lps()[name], {}))
        det.append(("bigM", named_lps()[name], {}))
    for name in ("dakin_textbook", "taha_ip", "rand001", "rand004"):
        for pol in policies:
            det.append(("bb", milps[name], {"nodeSelection": pol}))
    for name in ("knapsack", "rand001", "rand002"):
        det.append(("balas", bins[name], {}))
    for k, (meth, mdl, o) in enumerate(det):
        for rep in ("A", "B"):
            cases.append({"id": f"det:{k}:{rep}", "method": meth, "model": mdl, "opts": o, "keepTrace": True})

    js = run_js(cases)
    t_js = time.time() - t0

    # ---- LP checks
    counts = {}
    for name, mdl in lps.items():
        st, obj = ref_lp(mdl)
        counts[st] = counts.get(st, 0) + (1 if name.startswith("rand") else 0)
        for tag in ("dantzig", "bland", "switch", "noscale"):
            r = js[f"lp:{name}:{tag}"]
            if "error" in r:
                check(False, f"LP {name} [{tag}]", r["error"][:200])
                continue
            r = r["result"]
            ok = r["status"] == st
            if ok and st == "optimal":
                ok = close(r["obj"], obj) and point_ok(mdl, r["x"], r["obj"])
            check(ok, f"LP {name} [{tag}] {st}", f"js={r['status']} {r['obj']} ref={obj}")
        # Big-M vs two-phase vs HiGHS (optimal, infeasible and unbounded)
        if st in ("optimal", "infeasible", "unbounded"):
            b = js[f"bigm:{name}"]
            if "error" in b:
                check(False, f"BigM {name}", b["error"][:200])
                continue
            b = b["result"]
            tp = js[f"lp:{name}:dantzig"]["result"]
            ok = b["status"] == st == tp["status"]
            if ok and st == "optimal":
                ok = close(b["obj"], obj) and close(b["obj"], tp["obj"]) and point_ok(mdl, b["x"], b["obj"])
            check(ok, f"BigM {name} {st}", f"bigM={b['status']} {b['obj']} ref={obj}")
    print(f"INFO random LP mix: {counts}")

    # Named-case expectations and traces
    exp = {"degenerate": 18.0, "beale_cycling": -1.25, "chvatal_cycling": 1.0, "multiple_optima": 4.0}
    for name, val in exp.items():
        r = js[f"lp:{name}:dantzig"]["result"]
        check(r["status"] == "optimal" and close(r["obj"], val), f"named {name} = {val}", f"got {r['obj']}")
    for name in named_lps():
        tr = js[f"trace:{name}"]["result"].get("trace", [])
        trb = js[f"tracebigm:{name}"]["result"].get("trace", [])
        ok = len(tr) > 0 and all("basis" in s and "tableau" in s for s in tr)
        if js[f"trace:{name}"]["result"]["status"] == "optimal":
            ok = ok and tr[-1]["entering"] is None
        check(ok and len(trb) > 0, f"trace {name} ({len(tr)} two-phase / {len(trb)} Big-M snapshots)")

    # Tiny pivot: true optimum 1e10 (HiGHS on the column-rescaled model x = 1e10 x'); JS must
    # report 'numerical', never 'unbounded' or a wrong optimum
    st_t, obj_t = ref_lp({"sense": "max", "c": [1e10, 0], "A": [[1, 1]], "rel": ["<="], "b": [1]})
    st_raw, _ = ref_lp(tiny)
    print(f"INFO tiny pivot: HiGHS raw model says {st_raw}, rescaled model {st_t} {obj_t}")
    for tag in ("solve", "bigM"):
        r = js[f"tiny:{tag}"]["result"]
        check(st_t == "optimal" and close(obj_t, 1e10) and r["status"] == "numerical",
              f"tiny pivot [{tag}] -> numerical (true optimum {obj_t})", r["status"])
    # Binding tiny row next to a usable row: true optimum x = [1e10, 0] (row 1 binds); the JS may
    # report 'numerical' or the true optimum, never a point that breaks row 1
    for tag in ("solve", "bigM"):
        r = js[f"tiny2:{tag}"]["result"]
        ok = r["status"] == "numerical" or (r["status"] == "optimal" and close(r["obj"], 1e10))
        check(ok, f"tiny binding row [{tag}] -> numerical or 1e10", f"{r['status']} {r.get('obj')}")
    # Determinism
    for k, (meth, _, o) in enumerate(det):
        a = json.dumps(js[f"det:{k}:A"], sort_keys=True).replace(f"det:{k}:A", "")
        b = json.dumps(js[f"det:{k}:B"], sort_keys=True).replace(f"det:{k}:B", "")
        check(a == b and "error" not in js[f"det:{k}:A"], f"determinism {k} {meth} {o}")

    # Cycling and limit statuses
    exp_val = {"beale_cycling": -1.25, "chvatal_cycling": 1.0}
    for name, val in exp_val.items():
        r = js[f"cyc:{name}:cycle"]["result"]
        check(r["status"] == "iteration_limit", f"cycling {name} unscaled pure Dantzig cycles", r["status"])
        for tag in ("fallback", "bland"):
            r = js[f"cyc:{name}:{tag}"]["result"]
            check(r["status"] == "optimal" and close(r["obj"], val), f"cycling {name} unscaled {tag} = {val}", f"{r['status']} {r['obj']}")
    r = js["limit:node"]["result"]
    check(r["status"] == "node_limit" and len(r["nodes"]) == 1, "B&B nodeLimit=1 -> node_limit", r["status"])
    r = js["limit:time"]["result"]
    check(r["status"] == "time_limit" and len(r["nodes"]) == 0, "B&B timeLimitMs<0 -> time_limit", r["status"])

    # ---- B&B checks
    sizes, prunes, branching = {}, {}, set()
    for name, mdl in milps.items():
        st_m, obj_m = ref_milp(mdl)
        pure = all(mdl["int"])
        st_e, obj_e = enumerate_int(mdl) if pure else (None, None)
        for k, pol in enumerate(policies):
            rule = ["first", "most_fractional"][(k + len(name)) % 2]
            cid = f"bb:{name}:{pol}:{rule}"
            r = js[cid]
            if "error" in r:
                check(False, f"BB {name} [{pol},{rule}]", r["error"][:200])
                continue
            r = r["result"]
            if name in ENUM_ONLY:
                # HiGHS accepts this point under its own 1e-6 feasibility tolerance; exact enumeration rules
                if pol == "dfs":
                    print(f"INFO {name}: milp says {st_m} {obj_m}, enumeration says {st_e} {obj_e}")
                st_m, obj_m = st_e, obj_e
            ok = r["status"] == st_m and (st_e is None or st_e == st_m)
            if ok and st_m == "optimal":
                ok = close(r["obj"], obj_m) and (obj_e is None or close(r["obj"], obj_e)) \
                    and point_ok(mdl, r["x"], r["obj"]) \
                    and all(abs(v - round(v)) <= INT_TOL for v, i in zip(r["x"], mdl["int"]) if i)
            ref = f"milp={st_m} {obj_m} enum={st_e} {obj_e}"
            check(ok, f"BB {name} [{pol},{rule}] optimum", f"js={r['status']} {r['obj']} {ref}")
            probs = audit_tree(name, mdl, r)
            if "feasibility" in r:
                # audit the zero-objective feasibility search too
                zero = dict(mdl, c=[0.0] * len(mdl["c"]))
                probs += ["feas " + q for q in audit_tree(name, zero, r["feasibility"])]
            # tally tree sizes and prune reasons
            sizes[len(r["nodes"])] = sizes.get(len(r["nodes"]), 0) + 1
            for nd in r["nodes"]:
                prunes[nd["prune"]] = prunes.get(nd["prune"], 0) + 1
            if len(r["nodes"]) > 1 and name.startswith("rand"):
                branching.add(name)
            if pol == "bfs":
                depths = [nd["depth"] for nd in r["nodes"]]
                if depths != sorted(depths):
                    probs.append("bfs depth order")
            check(not probs, f"BB {name} [{pol},{rule}] node audit ({len(r['nodes'])} nodes)", "; ".join(probs[:5]))

    print(f"INFO B&B tree sizes {{nodes: runs}}: {dict(sorted(sizes.items()))}")
    print(f"INFO B&B prune reasons: {prunes}")
    check(len(branching) >= 60, f"at least 60 random MILPs branch ({len(branching)})")

    # ---- Balas checks
    for name, mdl in bins.items():
        st_e, obj_e = enumerate_int(mdl)
        r = js[f"balas:{name}"]
        if "error" in r:
            check(False, f"Balas {name}", r["error"][:200])
            continue
        r = r["result"]
        ok = r["status"] == st_e
        if ok and st_e == "optimal":
            ok = close(r["obj"], obj_e) and point_ok(mdl, r["x"], r["obj"])
        ok = ok and all(nd["fathom"] in ("feasible", "infeasible", "bound", None) for nd in r["nodes"])
        check(ok, f"Balas {name} {st_e} ({len(r['nodes'])} nodes)", f"js={r['status']} {r['obj']} enum={obj_e}")

    print(f"INFO time: node {t_js:.1f}s, total {time.time() - t0:.1f}s")
    print(f"{passed} passed, {failed} failed")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
