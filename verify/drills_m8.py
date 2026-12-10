#!/usr/bin/env python3
"""Recompute every number in the Module 8 practice questions (98_drill_m8.js).

Part 1 reads the questions through extract.js. Each wireless model (least
total energy, min-max, lifetime, throughput, hop count, with bandwidth rows
where a question has them) is rebuilt from the raw network, solved by SciPy
(HiGHS) and tested for a unique optimum (wirelesscheck.py); the stated values
must appear in the question's own text. Part 2 checks the derived numbers a
model alone does not give: arc energies, route costs, a given routing, split
fractions, scaled flows, estimates and budget intervals, all recomputed here
in exact fractions from the data written out below.

Run with the project venv:   cd verify && ../.venv/bin/python drills_m8.py
Test the checks on a changed copy: drills_m8.py --swap 98_drill_m8.js=/tmp/x.js"""
import re, sys
from fractions import Fraction as Fr
import modelcheck

P, F = [], []
def chk(name, ok, msg=''):
    """Record and print one PASS/FAIL line."""
    (P if ok else F).append(name)
    print(("PASS  " if ok else "FAIL  ") + name + ("" if ok else "\n      " + str(msg)))

def eq(name, got, want):
    """Exact comparison of a computed value with the stated one."""
    chk(f"{name} = {want}", got == want, f"got {got}")

# ---- part 1: the question file -------------------------------------------
SWAP = dict(a.split('=', 1) for a in sys.argv[sys.argv.index('--swap') + 1:sys.argv.index('--swap') + 2]) if '--swap' in sys.argv else {}
DATA = modelcheck.load('M8', SWAP)
Q = {q['id']: q for q in DATA['drills']}
n = modelcheck.run_all(DATA['drills'], chk)
chk(f"every question carries checks ({n} models)", all(q['checks'] for q in Q.values()))
chk("12 questions D8-01 … D8-12", sorted(Q) == [f"D8-{i:02d}" for i in range(1, 13)], sorted(Q))
for qid, q in sorted(Q.items()):
    pts = [int(re.match(r'\((\d+) points\)', p).group(1)) for p in q['parts']]
    chk(f"{qid} · {len(pts)} parts, points sum to 25 ({'+'.join(map(str, pts))})", sum(pts) == 25 and len(pts) == 4)
    for h in ['Given', 'Find', 'Method', 'Check']:
        chk(f"{qid} · solution has {h}", f"<b>{h}.</b>" in q['sol'])

def said(qid, *tex):
    """Each TeX fragment appears in the question's solution."""
    for t in tex:
        chk(f"{qid} · solution states {t}", modelcheck.norm(t) in modelcheck.norm(Q[qid]['sol']))
def stem(qid, *tex):
    """Each TeX fragment appears in the question's statement."""
    for t in tex:
        chk(f"{qid} · statement states {t}", modelcheck.norm(t) in modelcheck.norm(Q[qid]['text']))

# ---- part 2: derived numbers, from the data written out here ----------------
def model(eel, eps):
    """Transmit energy over distance d squared-law, and the receive energy."""
    return (lambda d2: eel + eps * Fr(d2)), eel
# the networks: arc -> squared length
G1 = {"AS": 1, "BS": Fr(9, 4), "CA": 1, "CB": 1, "CS": 4}
G3 = {"AS": 1, "BS": 1, "CA": 1, "CS": 4, "DA": 1, "DB": Fr(9, 4)}
G4 = {"CA": 1, "AS": 1, "CS": 4}
G5 = {"AS": 1, "BS": 2, "CA": Fr(9, 4), "CB": 1}
G11 = {"AS": 1, "BA": 1, "BS": 4, "CB": 1, "CA": 4}
def energies(G, f, eel, eps):
    """Node energies of a routing: send cost on arcs out, receive cost on arcs in (none at S)."""
    tx, rx = model(eel, eps)
    E = {}
    for a, d2 in G.items():
        i, j = a
        E[i] = E.get(i, 0) + tx(d2) * Fr(f.get(a, 0))
        if j != "S":
            E[j] = E.get(j, 0) + rx * Fr(f.get(a, 0))
    return E
def balance(G, f):
    """Outflow minus inflow at every node."""
    b = {}
    for (i, j) in G:
        b[i] = b.get(i, 0) + Fr(f.get(i + j, 0)); b[j] = b.get(j, 0) - Fr(f.get(i + j, 0))
    return b
F_ = lambda s: Fr(str(s))

# statements give the arc lengths of their network
for qid, arcs in [("D8-01", ["(A,S)$ $1$", "(B,S)$ $1.5$", "(C,A)$ $1$", "(C,B)$ $1$", "(C,S)$ $2$"]),
                  ("D8-03", ["(A,S)$ $1$", "(B,S)$ $1$", "(C,A)$ $1$", "(C,S)$ $2$", "(D,A)$ $1$", "(D,B)$ $1.5$"])]:
    stem(qid, *arcs)
stem("D8-01", "e^{\\text{tx}}(d)=2+4d^{2}", "e^{\\text{rx}}=2")
stem("D8-04", "e^{\\text{tx}}(d)=4+2d^{2}", "e^{\\text{rx}}=4")

# D8-01
tx, rx = model(2, 4)
eq("D8-01(a) e_tx(1), e_tx(1.5), e_tx(2)", (tx(1), tx(Fr(9, 4)), tx(4)), (6, 11, 18))
said("D8-01", "e^{\\text{tx}}(1.5)&=2+4\\cdot2.25=11", "e^{\\text{tx}}(2)&=2+4\\cdot4=18")
eq("D8-01(d) packet of C: direct, via A, via B", (tx(4), tx(1) + rx + tx(1), tx(1) + rx + tx(Fr(9, 4))), (18, 14, 19))
f1 = {"AS": 2, "BS": 1, "CA": 1}
eq("D8-01(d) energies of the routing via A", energies(G1, f1, 2, 4), {"A": 14, "B": 11, "C": 6})
eq("D8-01 check: balance rows", balance(G1, f1), {"A": 1, "B": 1, "C": 1, "S": -3})
said("D8-01", "6+2+6=14", "6+2+11=19", "E_A=6\\cdot2+2\\cdot1=14", "14+11+6=31")
# D8-02
f2 = {"AS": F_(1.5), "BS": 1, "CA": F_(0.5), "CS": F_(0.5)}
eq("D8-02(c) energies with B_CA = 0.5", energies(G1, f2, 2, 4), {"A": 10, "B": 11, "C": 12})
eq("D8-02(a) objective coefficients (tx + rx into a relay)", [tx(G1[a]) + (rx if a[1] != "S" else 0) for a in ["AS", "BS", "CA", "CB", "CS"]], [6, 11, 8, 8, 18])
eq("D8-02(d) total at B_CA = 0.6: 33 - 0.1 * (18 - 14)", 33 - F_(0.1) * (18 - 14), F_(32.6))
said("D8-02", "6f_{AS}+11f_{BS}+8f_{CA}+8f_{CB}+18f_{CS}", "E_A&=6\\cdot1.5+2\\cdot0.5=9+1=10", "18-14=4", "32.6", "6+11+7+9=33")
# D8-03
f3g = {"CS": 1, "DB": 1, "BS": 2, "AS": 1}
eq("D8-03(b) balance of the given routing", {k: v for k, v in balance(G3, f3g).items() if k != "S"}, {"A": 1, "B": 1, "C": 1, "D": 1})
E3g = energies(G3, f3g, 2, 4)
eq("D8-03(b) energies of the given routing", E3g, {"A": 6, "B": 14, "C": 18, "D": 11})
eq("D8-03(b) its total", sum(E3g.values()), 49)
eq("D8-03(c) arc costs", [tx(G3[a]) + (rx if a[1] != "S" else 0) for a in ["AS", "BS", "CA", "CS", "DA", "DB"]], [6, 6, 8, 18, 8, 13])
eq("D8-03(d) routes of D: via A, via B", (8 + 6, 13 + 6), (14, 19))
eq("D8-03(d) energies of the optimum", energies(G3, {"AS": 3, "BS": 1, "CA": 1, "DA": 1}, 2, 4), {"A": 22, "B": 6, "C": 6, "D": 6})
said("D8-03", "6+14+18+11=49", "6f_{AS}+6f_{BS}+8f_{CA}+18f_{CS}+8f_{DA}+13f_{DB}", "13+6=19", "E_A&=6\\cdot3+2\\cdot2=22", "18+6+8+8=40")
# D8-04: G4 with e_el 4, eps 2; x = f_CA
tx, rx = model(4, 2)
EC = lambda x: tx(4) * (1 - x) + tx(1) * x
EA = lambda x: tx(1) * (1 + x) + rx * x
eq("D8-04 e_tx(1), e_tx(2)", (tx(1), tx(4)), (6, 12))
eq("D8-04(a) total E_A + E_C at x = 0, 1 (18 + 4x)", (EA(0) + EC(0), EA(1) + EC(1)), (18, 22))
x4 = Fr(12 - 6, 6 + 10)
eq("D8-04(c) split x: 12 - 6x = 6 + 10x", x4, F_(0.375))
eq("D8-04(c) E* and the peaks", (EA(x4), EC(x4)), (F_(9.75), F_(9.75)))
eq("D8-04(d) total of the fair routing, extra spend, cut in peak", (2 * EA(x4), 2 * EA(x4) - 18, 12 - EA(x4)), (F_(19.5), F_(1.5), F_(2.25)))
said("D8-04", "E_C&=12(1-x)+6x=12-6x", "E_A&=6(1+x)+4x=6+10x", "18+4x", "6&=16x", "x&=0.375", "9.75+9.75=19.5", "8.25+1.5=9.75", "2.25+7.5=9.75")
# D8-05: G5, e_el 2, eps 4; y = f_CA
tx, rx = model(2, 4)
eq("D8-05 arc energies AS, BS, CA, CB", [tx(G5[a]) for a in ["AS", "BS", "CA", "CB"]], [6, 10, 11, 6])
eq("D8-05(a) packet of C via A, via B", (11 + rx + 6, 6 + rx + 10), (19, 18))
eq("D8-05(a) energies of the least-total routing", energies(G5, {"AS": 1, "BS": 2, "CB": 1}, 2, 4), {"A": 6, "B": 22, "C": 6})
y = F_(0.8)
E5 = energies(G5, {"AS": 1 + y, "BS": 2 - y, "CA": y, "CB": 1 - y}, 2, 4)
eq("D8-05(c) energies at y = 0.8", E5, {"A": F_(12.4), "B": F_(12.4), "C": 10})
# E_A = 6 + 8y and E_B = 22 - 10y meet at y = 16/18? check from the lines themselves
EA5 = lambda y: energies(G5, {"AS": 1 + y, "BS": 2 - y, "CA": y, "CB": 1 - y}, 2, 4)["A"]
EB5 = lambda y: energies(G5, {"AS": 1 + y, "BS": 2 - y, "CA": y, "CB": 1 - y}, 2, 4)["B"]
slopeA, slopeB = EA5(1) - EA5(0), EB5(1) - EB5(0)
eq("D8-05(c) meeting point of E_A and E_B", (EB5(0) - EA5(0)) / (slopeA - slopeB), y)
said("D8-05", "11+2+6=19", "6+2+10=18", "E_B=10\\cdot2+2=22", "E_C=6+5\\cdot0.8=10", "10.8+1.6=12.4", "12+0.4=12.4")
# D8-06: lifetime with E0 = 39
eq("D8-06 T* = 39 / 9.75", 39 / F_(9.75), 4)
eq("D8-06(d) flows scaled by 4", (4 * x4, 4 * (1 - x4), 4 * (1 + x4)), (F_(1.5), F_(2.5), F_(5.5)))
eq("D8-06 check: batteries", energies(G4, {"CA": F_(1.5), "AS": F_(5.5), "CS": F_(2.5)}, 4, 2), {"A": 39, "C": 39})
said("D8-06", "f_{CA}=1.5", "f_{CS}=2.5", "f_{AS}=5.5")
# D8-07: unequal batteries 60, 42
eq("D8-07(b) equal-battery estimate 42 / 9.75", 42 / F_(9.75), Fr(56, 13))
chk("D8-07(b) 56/13 ~ 4.31", round(56 / 13, 2) == 4.31)
E7 = energies(G4, {"CA": 3, "AS": 8, "CS": 2}, 4, 2)
eq("D8-07 check: batteries at T = 5", E7, {"A": 60, "C": 42})
said("D8-07", "42/9.75=56/13\\approx4.31", "48+12=60", "18+24=42", "f_{CS}=5-3=2", "f_{AS}=5+3=8")
# D8-08: throughput with E0 = 9.3
eq("D8-08(c) lambda* = 9.3 / 12.4", F_(9.3) / F_(12.4), F_(0.75))
fl8 = {"AS": F_(1.8) * F_(0.75), "BS": F_(1.2) * F_(0.75), "CA": F_(0.8) * F_(0.75), "CB": F_(0.2) * F_(0.75)}
eq("D8-08(d) scaled flows", fl8, {"AS": F_(1.35), "BS": F_(0.9), "CA": F_(0.6), "CB": F_(0.15)})
eq("D8-08(d) energies", energies(G5, fl8, 2, 4), {"A": F_(9.3), "B": F_(9.3), "C": F_(7.5)})
eq("D8-08(d) packets into the sink", 3 * F_(0.75), F_(2.25))
said("D8-08", "12.4\\,\\lambda\\le9.3", "3\\cdot0.75=2.25", "1.35-0.6=0.75", "E_C=7.5\\le9.3")
# D8-09: throughput with E0 = 9 and f_CS <= 0.5
eq("D8-09(a) lambda* = 9 / 9.75", 9 / F_(9.75), Fr(12, 13))
chk("D8-09(a) 12/13 ~ 0.923", round(12 / 13, 3) == 0.923)
eq("D8-09(b) f_CS at that rate", F_(0.625) * Fr(12, 13), F_(7.5) / 13)
chk("D8-09(b) 7.5/13 ~ 0.577 exceeds 0.5", round(7.5 / 13, 3) == 0.577 and 7.5 / 13 > 0.5)
E9 = energies(G4, {"CA": F_(0.375), "AS": F_(1.25), "CS": F_(0.5)}, 4, 2)
eq("D8-09(d) energies at lambda = 0.875", E9, {"A": 9, "C": F_(8.25)})
said("D8-09", "\\lambda^{*}=\\min(1,\\,9/9.75)=12/13\\approx0.923", "0.625\\cdot12/13=7.5/13\\approx0.577", "f_{CA}=0.875-0.5=0.375", "f_{AS}=0.875+0.375=1.25")
# D8-10: hop count 2 + x with budgets
tx, rx = model(4, 2)
lo = Fr(12 - F_(10.5), 6)  # E_C <= 10.5 gives x >= 0.25
hi = Fr(F_(10.5) - 6, 10)  # E_A <= 10.5 gives x <= 0.45
eq("D8-10(b) interval at E0 = 10.5", (lo, hi), (F_(0.25), F_(0.45)))
eq("D8-10(c) H*, E_A, E_C at x = 0.25", (2 + lo, EA(lo), EC(lo)), (F_(2.25), F_(8.5), F_(10.5)))
eq("D8-10(d) interval at E0 = 9 is empty", (Fr(12 - 9, 6), Fr(9 - 6, 10)), (F_(0.5), F_(0.3)))
said("D8-10", "x\\ge0.5", "x\\le0.3", "9.75", "7.5+1=8.5", "1.5+9=10.5", "0.25+0.75+1.25=2.25")
said("D8-10", "x\\ge0.25", "x\\le0.45")
# D8-11: the line network
tx, rx = model(2, 4)
eq("D8-11(a) arc energies of length 1 and 2", (tx(1), tx(4)), (6, 18))
eq("D8-11(c) route of B: direct, via A; of C: via B, via A", (18, 8 + 6, 8 + 14, 20 + 6), (18, 14, 22, 26))
eq("D8-11(c) least-total energies", energies(G11, {"AS": 3, "BA": 2, "CB": 1}, 2, 4), {"A": 22, "B": 14, "C": 6})
eq("D8-11(d) B if C went through it", 18 * 2 + 2, 38)
eq("D8-11(d) fewest-hop energies", energies(G11, {"AS": 2, "BS": 1, "CA": 1}, 2, 4), {"A": 14, "B": 18, "C": 18})
said("D8-11", "8+14=22", "20+6=26", "18\\cdot2+2=38>18", "18+12+6+4+2=42", "H^{*}=1+1+2=4")
# D8-12: reading a min-max solution
f12 = {"AS": F_(1.75), "BS": F_(1.75), "CA": F_(0.5), "CS": F_(0.5), "DA": F_(0.25), "DB": F_(0.75)}
eq("D8-12 energies of the solver output", energies(G3, f12, 2, 4), {"A": 12, "B": 12, "C": 12, "D": F_(9.75)})
eq("D8-12 balance of the solver output", {k: v for k, v in balance(G3, f12).items() if k != "S"}, {"A": 1, "B": 1, "C": 1, "D": 1})
eq("D8-12(c) T* = 60 / 12 and flows", (Fr(60, 12), {k: 5 * v for k, v in f12.items()}),
   (5, {"AS": F_(8.75), "BS": F_(8.75), "CA": F_(2.5), "CS": F_(2.5), "DA": F_(1.25), "DB": F_(3.75)}))
eq("D8-12(d) lambda* and packets a round", (min(1, Fr(9, 12)), 4 * Fr(3, 4)), (F_(0.75), 3))
eq("D8-12 check: lifetime batteries of A and D", (energies(G3, {k: 5 * v for k, v in f12.items()}, 2, 4)["A"], energies(G3, {k: 5 * v for k, v in f12.items()}, 2, 4)["D"]), (60, F_(48.75)))
said("D8-12", "T^{*}=60/12=5", "\\lambda^{*}=\\min(1,\\,9/12)=0.75", "4\\cdot0.75=3", "52.5+7.5=60", "7.5+41.25=48.75\\le60")

print(f"\n{len(P)} passed, {len(F)} failed")
sys.exit(1 if F else 0)
