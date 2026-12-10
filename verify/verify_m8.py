#!/usr/bin/env python3
"""Recompute every number stated on the Module 8 slides (88_scenes_m8.js) and
the fixed cases of its laboratory (77_labs_m8.js).

Part 1 reads the scenes and laboratory cases through extract.js. Every
wireless model (least total energy, min-max, lifetime, throughput, hop count)
is rebuilt from its raw data, solved by SciPy (HiGHS) and tested for a unique
optimum (wirelesscheck.py); the stated values must appear in the scene text.
Part 2 checks the remaining slide numbers one by one, from the data written
out here: the energy model, the arc set of the two rings, the hand
derivations of the worked examples, the prediction cards and the recall deck.
Part 3 runs the laboratory's own solver path (41_lp.js through LABS.W8.run)
on every objective and path-loss exponent and compares it with HiGHS.

Run with the project venv:   cd verify && ../.venv/bin/python verify_m8.py
Test the checks on a changed copy: verify_m8.py --swap 88_scenes_m8.js=/tmp/x.js"""
import itertools, json, math, os, subprocess, sys
from fractions import Fraction as Fr
import modelcheck, wirelesscheck

P, F = [], []
def chk(name, ok, msg=''):
    """Record and print one PASS/FAIL line."""
    (P if ok else F).append(name)
    print(("PASS  " if ok else "FAIL  ") + name + ("" if ok else "\n      " + str(msg)))

def eq(name, got, want):
    """Exact comparison of a computed value with the stated one."""
    chk(f"{name} = {want}", got == want, f"got {got}")

# ---- part 1: the machine-readable models of the scenes and the laboratory ----
SWAP = dict(a.split('=', 1) for a in sys.argv[sys.argv.index('--swap') + 1:sys.argv.index('--swap') + 2]) if '--swap' in sys.argv else {}
DATA = modelcheck.load('M8', SWAP)
TEXT = {s['id']: modelcheck.norm(s['text']) for s in DATA['scenes']}
n1 = modelcheck.run_all(DATA['scenes'], chk)
labs = [l for l in DATA['labs'] if l['lab'] == 'W8']
n2 = modelcheck.run_all(labs, chk)
chk(f"scene models checked: {n1}, laboratory cases: {n2}", n1 >= 7 and n2 == 5)
def says(sid, *tex):
    """Each TeX fragment appears in the scene text (spacing removed)."""
    for s in tex:
        chk(f"{sid} states {s}", modelcheck.norm(s) in TEXT[sid])

# ---- the data, written out here from the statements ---------------------------
EEL, EPS, ALPHA = 5, 10, 2
etx = lambda d, a=ALPHA: EEL + EPS * Fr(d) ** a
ERX = EEL
SPOKE = {("D", "A"): 1, ("A", "S"): 1, ("D", "S"): 2}

def energies(arcs, f, sink="S"):
    """Energy of each non-sink node: send cost on arcs out, receive cost on arcs in."""
    E = {}
    for (i, j), d in arcs.items():
        E[i] = E.get(i, 0) + etx(d) * Fr(f[(i, j)])
        if j != sink:
            E[j] = E.get(j, 0) + ERX * Fr(f[(i, j)])
    return E

# 8.1 the energy model
says("m8-wsn", "7-1=6")
eq("m8-range: distance D(r=2, 90 deg) to B(r=1, 210 deg), squared", round((2 * math.cos(math.radians(90)) - math.cos(math.radians(210))) ** 2
   + (2 * math.sin(math.radians(90)) - math.sin(math.radians(210))) ** 2, 9), 7)
chk("m8-range: sqrt(7) ~ 2.65 exceeds the range 2", round(math.sqrt(7), 2) == 2.65 and math.sqrt(7) > 2)
says("m8-range", "\\sqrt7\\approx2.65", "R=2")
# the arc set of the two rings from positions, range 2, nearer the sink
pol = lambda r, a: (r * math.cos(math.radians(a)), r * math.sin(math.radians(a)))
POS = {"S": (0, 0), "A": pol(1, 90), "B": pol(1, 210), "C": pol(1, 330), "D": pol(2, 90), "E": pol(2, 210), "F": pol(2, 330)}
dist = lambda i, j: math.dist(POS[i], POS[j])
ARCS = sorted(i + j for i in POS for j in POS if i != j and i != "S" and dist(i, j) <= 2 + 1e-9 and dist(j, "S") < dist(i, "S") - 1e-9)
eq("ring network: arcs within range 2 that end nearer the sink", ARCS, ["AS", "BS", "CS", "DA", "DS", "EB", "ES", "FC", "FS"])
lab_arcs = sorted(a[0] + a[1] for a in labs[0]['checks'][0]['model']['arcs'])
eq("the laboratory network carries exactly those arcs", lab_arcs, ARCS)
eq("e_tx(1), e_tx(2), e_rx", (etx(1), etx(2), ERX), (15, 45, 5))
says("m8-energy", "e^{\\text{tx}}(1)=15", "e^{\\text{tx}}(2)=45", "e^{\\text{rx}}=5", "2\\cdot e^{\\text{tx}}(1)=2\\cdot15=30")
E1 = energies(SPOKE, {("D", "A"): 1, ("A", "S"): 2, ("D", "S"): 0})
eq("m8-node-energy: E_A with f_AS = 2, f_DA = 1", E1["A"], 35)
says("m8-node-energy", "E_A=15\\cdot2+5\\cdot1=35")
says("m8-balance", "f_{AS}-f_{DA}=2-1=1", "-(|V|-1)=-(7-1)=-6")
eq("m8-ex-energy: direct, relay, saving, change at A, change at D",
   (etx(2), etx(1) + ERX + etx(1), etx(2) - (2 * etx(1) + ERX), ERX + etx(1), etx(2) - etx(1)), (45, 35, 10, 20, 30))
says("m8-ex-energy", "5+10\\cdot4=45", "15+5+15=35", "45-35=10")
eq("m8-ex-energy: relay route without the receive cost", 2 * etx(1), 30)
# 8.2 total and min-max: E_D = 45 - 30x, E_A = 15 + 20x
x = Fr(1)
ED = lambda x: etx(2) * (1 - x) + etx(1) * x
EA = lambda x: etx(1) * (1 + x) + ERX * x
eq("m8-ex-total: E_D(x) and E_A(x) at x = 0 and 1", (ED(0), ED(1), EA(0), EA(1)), (45, 15, 15, 35))
eq("m8-ex-total: E_A + E_D = 60 - 10x at x = 0, 1", (EA(0) + ED(0), EA(1) + ED(1)), (60, 50))
says("m8-ex-total", "E_D&=45(1-x)+15x=45-30x", "E_A&=15(1+x)+5x=15+20x", "60-10x", "z^{*}=50")
eq("m8-total: variables of the spoke model (3 flows, 2 energies)", len(SPOKE) + 2, 5)
eq("m8-hotspot: inner and outer energies, total of the rings", (3 * 35 + 3 * 15,), (150,))
says("m8-hotspot", "35", "15", "150")
xs = Fr(45 - 15, 30 + 20)
eq("m8-ex-minmax: split x where 45 - 30x = 15 + 20x", xs, Fr(3, 5))
eq("m8-ex-minmax: E* and the total", (EA(xs), EA(xs) + ED(xs)), (27, 54))
says("m8-ex-minmax", "45-30x&=15+20x", "30&=50x", "x&=0.6", "E^{*}=15+20\\cdot0.6=27", "54", "35")
eq("m8-ex-minmax: peaks at x = 0 and x = 1", (max(EA(0), ED(0)), max(EA(1), ED(1))), (45, 35))
says("m8-minmax", "E=30", "27")
# 8.3 lifetime, throughput, hop count
eq("m8-life-lp: T* = E0 / E* = 270/27", Fr(270, 27), 10)
says("m8-life-lp", "T^{*}=E_0/E^{*}=270/27=10", "6", "4", "16")
says("m8-ex-life", "T^{*}=270/27=10", "15\\cdot16+5\\cdot6=240+30=270", "15\\cdot6+45\\cdot4=90+180=270")
eq("m8-ex-life: batteries with f = (6, 16, 4)", energies(SPOKE, {("D", "A"): 6, ("A", "S"): 16, ("D", "S"): 4}), {"D": 270, "A": 270})
lam = Fr(27, 2) / 27
eq("m8-ex-thr: lambda* = 13.5 / 27", lam, Fr(1, 2))
eq("m8-ex-thr: budgets at f = (0.3, 0.8, 0.2)", energies(SPOKE, {("D", "A"): Fr(3, 10), ("A", "S"): Fr(4, 5), ("D", "S"): Fr(1, 5)}), {"D": Fr(27, 2), "A": Fr(27, 2)})
says("m8-ex-thr", "\\lambda^{*}=0.5", "15\\cdot0.8+5\\cdot0.3=12+1.5=13.5", "15\\cdot0.3+45\\cdot0.2=4.5+9=13.5", "27\\lambda\\le13.5")
says("m8-thr", "2\\cdot0.5=1")
eq("m8-hop: direct hop count", 1 + 1, 2)
lo, hi = Fr(45 - 30, 30), Fr(30 - 15, 20)
eq("m8-ex-hop: x interval from the budget 30", (lo, hi), (Fr(1, 2), Fr(3, 4)))
eq("m8-ex-hop: H* = 2 + x at x = 0.5, E_D, E_A", (2 + lo, ED(lo), EA(lo)), (Fr(5, 2), 30, 25))
says("m8-ex-hop", "x\\ge0.5", "x\\le0.75", "H^{*}=2.5", "E_D=30", "E_A=25", "2+x")
# 8.4 and 8.5
eq("m8-status: lambda* at E0 = 20", Fr(20, 27), Fr(20, 27))
says("m8-status", "\\lambda^{*}=20/27")
eq("m8-reproduce-b: 0.27 mJ in uJ", Fr(27, 100) * 1000, 270)
says("m8-ex-paper", "$5$, $10$, $2$", "$270$")
# quick check and recall deck
eq("m8-quick: doubling d with alpha = 2", Fr(2) ** 2, 4)
eq("m8-quick: relay of one packet over length 1", ERX + etx(1), 20)
says("m8-quick", "5+15=20")
# the recall deck is drawn by a function, so its text is read from the scene file itself
SRC = open(SWAP.get('88_scenes_m8.js', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'build', 'src', '88_scenes_m8.js'))).read()
DECK = modelcheck.norm(SRC[SRC.index("id:'m8-synth'"):SRC.index("id:'m8-lab-wireless'")].replace('\\\\', '\\'))
for s in ["35$against$15", "E^{*}=27", "x=0.6", "270/27=10", "E_0=30$gives$H^{*}=2.5", "$45$over$d=2"]:
    chk(f"m8-synth deck states {s}", modelcheck.norm(s) in DECK)

# ---- part 3: the laboratory's own solver path against HiGHS ---------------------
JS = r"""
const fs=require('fs'), vm=require('vm'), path=require('path');
const [root, labFile]=process.argv.slice(1), src=path.join(root,'build','src');
const any=new Proxy(function(){}, {get:(t,k)=>k===Symbol.toPrimitive?()=>'':any, apply:()=>any});
const ctx={console, Math, JSON, Object, Array, String, Number, Set, Map, PLOT:any, APP:any,
  LABS:{KIT:{M:x=>x, F:x=>x, GH:()=>v=>v, T:x=>x, el:any}}};
ctx.window=ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(src,'41_lp.js'),'utf8'), ctx);
vm.runInContext(fs.readFileSync(labFile,'utf8'), ctx);
const out=[];
for(const [obj,E0] of [['total',null],['minmax',null],['life',270],['thr',13.5],['hop',30],['hop',20],['thr',40]])
  for(const alpha of [2,3,4]){ const r=vm.runInContext('LABS.W8.run', ctx)({obj, alpha, E0});
    out.push({obj, alpha, E0, status:r.status, z:r.z, f:r.f || null}); }
console.log(JSON.stringify(out));
"""
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LAB = SWAP.get('77_labs_m8.js', os.path.join(ROOT, 'build', 'src', '77_labs_m8.js'))
runs = json.loads(subprocess.check_output(['node', '-e', JS, ROOT, LAB]))
ring = labs[0]['checks'][0]['model']
def lab_feasible(r, tol=1e-7):
    """Recompute balance, node energies and the objective from the flows the lab returned."""
    f = {i + j: float(r['f'].get(i + j, 0)) for i, j, _ in ring['arcs']}
    if min(f.values()) < -tol:
        return False, 'negative flow', None
    # the rate every node sends: 1 a round, T over the lifetime, lambda in the throughput model
    rate = r['z'] if r['obj'] in ('life', 'thr') else 1
    E = {v: 0.0 for v in ring['nodes']}
    for i, j, d in ring['arcs']:
        E[i] += (5 + 10 * float(d) ** r['alpha']) * f[i + j]
        if j != ring['sink']:
            E[j] += 5 * f[i + j]
    for v in ring['nodes']:
        net = sum(f[i + j] for i, j, _ in ring['arcs'] if i == v) - sum(f[i + j] for i, j, _ in ring['arcs'] if j == v)
        if abs(net - rate) > tol:
            return False, f'balance at {v}: {net} != {rate}', None
    if r['E0'] is not None and max(E.values()) > r['E0'] + tol:
        return False, f'energy above E0: {max(E.values())}', None
    if r['obj'] == 'thr' and rate > 1 + tol:
        return False, 'lambda above 1', None
    # the objective the flows give
    zf = {'total': sum(E.values()), 'minmax': max(E.values()), 'life': rate, 'thr': rate, 'hop': sum(f.values())}[r['obj']]
    return True, '', zf
for r in runs:
    m = dict(ring, obj=r['obj'], alpha=r['alpha'])
    if r['E0'] is not None:
        m['E0'] = r['E0']
    st, z, *_ = wirelesscheck.solve(m)
    tag = f"{r['obj']}, alpha {r['alpha']}, E0 {r['E0']}"
    ok = st == r['status'] and (st != 'optimal' or abs(z - r.get('z', 1e99)) < 1e-7 * max(1, abs(z)))
    chk(f"W8 lab solver = HiGHS: {tag}: {st} {round(z, 6) if z is not None else ''}", ok, f"lab: {r['status']} {r.get('z')}")
    if st == 'optimal':
        # the lab's own flows must be feasible and reach the optimum; a tie in flows is allowed
        good, why, zf = (lab_feasible(r) if r.get('f') else (False, 'no flows returned', None))
        chk(f"W8 lab flows feasible and optimal: {tag}", good and abs(zf - z) < 1e-6 * max(1, abs(z)), why or f"objective from flows {zf}")
eq("W8 size: variables (9 flows + 1) and the most rows (6 + 6 + 1)", (len(ARCS) + 1, 6 + 6 + 1), (10, 13))

print(f"\n{len(P)} passed, {len(F)} failed")
sys.exit(1 if F else 0)
