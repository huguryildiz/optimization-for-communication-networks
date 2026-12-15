"""Check the Ch. 6c deck. Run from the repository root with a Python that has scipy:
   <venv>/bin/python slides/src/ch6c/check_ch6c.py
1) re-solves the five models with the course's own checker verify/wirelesscheck.py (an independent LP build),
2) recomputes the hand derivations on the slides, 3) looks every key number up in the built slide parts.
Prints ALL PASSED or the failures."""
import json, os, re, sys
from fractions import Fraction as Fr
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE); sys.path.insert(0, os.path.join(HERE, '..', '..', '..', 'verify'))
import data as d
import wirelesscheck as wc
R = json.load(open(os.path.join(HERE, 'results.json')))
FAIL = []
def ok(name, c):
    print(('PASS ' if c else 'FAIL ') + name)
    if not c: FAIL.append(name)
near = lambda a, b, t=1e-6: abs(a - b) <= t * max(1, abs(b))

# 1) independent re-solve: wirelesscheck builds its own LP from raw data
def wm(obj, B, E0=None):
    m = {'kind': 'wsn', 'sink': '1', 'nodes': [str(v) for v in d.NS], 'arcs': [[str(i), str(j), d.D[(i, j)]] for i, j in d.ARCS],
         'eel': 50, 'eps': '0.01', 'alpha': 2, 'obj': obj, 'B': {f'{i}{j}': B[(i, j)] for i, j in d.ARCS}}
    if E0 is not None: m['E0'] = E0
    return m
for obj, B, E0 in (('total', d.B1, None), ('minmax', d.B1, None), ('life', d.B1, 10 ** 6), ('thr', d.B2, 150), ('hop', d.B3, 350)):
    st, z, *_ = wc.solve(wm(obj, B, E0))
    ok(f'wirelesscheck {obj}: {z:.6f} = deck {R[obj]["z"]}', st == 'optimal' and near(z, R[obj]['zfull']))
st = wc.solve(wm('hop', d.B3, 100))[0]
ok('wirelesscheck hop with E0 = 100 infeasible', st == 'infeasible')

# 2) hand derivations
e21 = 50 + Fr('0.01') * Fr('1.44')
ok('ring-1 bound 18 e21 + 12(50) = 1500.2592', 18 * e21 + 600 == Fr('1500.2592'))
ok('bound / 6 = 250.0432 = E_2 of the even split', (18 * e21 + 600) / 6 == Fr('250.0432') == 3 * e21 + 100)
ok('min-max solver = 250.0432', near(R['minmax']['zfull'], 250.0432))
ok('electronics 6(50+150+250) = 2700', 6 * (50 + 150 + 250) == 2700)
amp = 0.06 * (1.44 + (d.D[(8, 2)] ** 2 + 1.44) + (d.D[(14, 8)] ** 2 + d.D[(8, 2)] ** 2 + 1.44))
ok(f'amplifier 0.553 ({amp:.6f}) and 2700 + amp = optimum', round(amp, 3) == 0.553 and near(2700 + amp, R['total']['zfull']))
ok('T* = 1e6 / 250.0432 = 3999.309', round(1e6 / R['minmax']['zfull'], 3) == 3999.309 and near(R['life']['zfull'], 1e6 / R['minmax']['zfull']))
ok('3 T* rounds to 11998, T* to 3999', round(3 * R['life']['zfull']) == 11998 and round(R['life']['zfull']) == 3999)
lam = Fr(15, 2) / Fr(33, 2)
ok('throughput bound: 18 l <= 3 + 3(1.5 + 0.5 l) gives 5/11', lam == Fr(5, 11) and R['thr']['z'] <= 5 / 11)
ok('18 lambda* = 8.181', round(18 * R['thr']['lam'], 3) == 8.181)
ok('nodes 3,4,5 send (150 + 50 lambda*)/(50.0144 + 50) = 1.727 in every optimum', all(near(R['thr']['fixed'][f'{v}-1'], (150 + 50 * R['thr']['lam']) / (d.ETX[(v, 1)] + 50), 1e-5) for v in (3, 4, 5)))
ok('nodes 2,6,7 send 1 to the sink in every optimum', all(near(R['thr']['fixed'][f'{v}-1'], 1) for v in (2, 6, 7)))
ok('nodes 3,4,5 at 150 in every throughput optimum', all(R['thr']['Elo'][str(v)] > 150 - 1e-4 for v in (3, 4, 5)))
ok('hotspot E2 = 5(50.0144) + 4(50) = 450.072', 5 * e21 + 200 == Fr('450.072') and near(R['total']['peak_span'][1], 450.072))
ok('hop: nodes 2,4,5 have B3 = 3, nodes 3,6,7 have B3 = 5 to the sink', [d.B3[(v, 1)] for v in (2, 4, 5)] == [3] * 3 and [d.B3[(v, 1)] for v in (3, 6, 7)] == [5] * 3)
ok('hop: largest E of nodes 3,6,7 = 350, of 2,4,5 = 250.0432', all(near(R['hop']['Ehi'][str(v)], 350) for v in (3, 6, 7)) and all(near(R['hop']['Ehi'][str(v)], 250.0432) for v in (2, 4, 5)))
ok('spoke min-max: 15+30x = 35-20x at x = 0.4, E = 27', 15 + 30 * Fr(2, 5) == 27 == 35 - 20 * Fr(2, 5) and R['spoke']['minmax']['z'] == 27)
ok('spoke total 50, hop 2, lifetime 10, throughput 0.5', (R['spoke']['total']['z'], R['spoke']['hop0']['z'], R['spoke']['life']['z'], R['spoke']['thr']['z']) == (50, 2, 10, 0.5))
ok('trade-off 50 + 10(3 - H) = 60, 55, 50', [50 + 10 * (3 - H) for H in (2, 2.5, 3)] == [R['spoke']['trade'][k] for k in ('2', '2.5', '3')])
rob = (18 * (55 + Fr('0.0144')) + 12 * 55) / 6
ok('robust bound (18(55.0144)+12(55))/6 = 275.0432 = solver', rob == Fr('275.0432') and near(R['robust55'], 275.0432))
ok('QoS lambda = 3/7', near(R['qos_lam'], 3 / 7))
ok('QoS: nodes 12, 13 reach ring 1 only through 6, 7 and 2, 7; 18 -> 12, 19 -> 13', sorted(j for i, j in d.ARCS if i == 12 and d.ring(j) == 1) == [6, 7]
   and sorted(j for i, j in d.ARCS if i == 13 and d.ring(j) == 1) == [2, 7] and [j for i, j in d.ARCS if i == 18] == [12] and [j for i, j in d.ARCS if i == 19] == [13]
   and sum(d.B2[(v, 1)] for v in (2, 6, 7)) == 3)
e2 = float(e21) + 50
ok('exact throughput bound (3(100.0144)+450)/(18(100.0144)-150) = solver lambda', near((3 * e2 + 450) / (18 * e2 - 150), R['thr']['lam'], 1e-8))
ok('every ring-1 send costs at least 50.0144', all(d.ETX[(i, j)] >= float(e21) - 1e-12 for i, j in d.ARCS if d.ring(i) == 1))
ok('hop: out <= 400/100.0144 = 3.9994', round(400 / e2, 4) == 3.9994)
ok('budget alone 150/250.0432 = solver', near(150 / 250.0432, R['thr']['budget_only'], 1e-5))
ok('robust ring 2: 2(55.017074)+55 = 165.0341, ring 3: 55.0148', round(2 * (d.ETX[(8, 2)] + 5) + 55, 4) == 165.0341 and round(d.ETX[(14, 8)] + 5, 4) == 55.0148)
ok('ring-1 range: 50.0144 + 100.0144 r for r in [0, 4] gives 50.0144 .. 450.072', round(float(e21) + 4 * e2, 4) == 450.072)
ok('fair stage 2 = min total', near(R['fair_total'], R['total']['zfull']))
ok('lifetime with the worst least-energy routing 1e6/450.072 = 2221.9', round(1e6 / 450.072, 1) == 2221.9)
ok('law of cosines d28^2 = 1.7074, d814^2 = 1.4798', round(d.D[(2, 8)] ** 2, 4) == 1.7074 and round(d.D[(8, 14)] ** 2, 4) == 1.4798)
pk = 50.0148 + 50.0171 + 50.0144
ok('one packet from ring 3: 150.0463 + 100 = 250.0463', round(pk, 4) == 150.0463 and round(d.ETX[(14, 8)] + d.ETX[(8, 2)] + d.ETX[(2, 1)] + 100, 4) == 250.0463)
ok('E_8 = 2(50.0171) + 50 = 150.0341', round(2 * d.ETX[(8, 2)] + 50, 4) == 150.0341)

# 3) the numbers appear on the slides
T = ''.join(open(os.path.join(HERE, f'part{k}.body.html')).read() for k in (1, 2, 3, 4))
for s in ['2700.553', '250.0432', '3999.309', '0.4545', '8.181', '450.072', '250.0463', '150.0341', '1500.2592', '11998', '5/11',
          '0.553', '1.727', '275.0432', '0.4286', '7.714', '2221.9', '3900', '2.022', '1.7074', '1.4798', '50.0171', '50.0148',
          '270/27', '13.5/27', '1245.6', '2372.7', '0.6, 1.6, 0.4', '16.5–', '1650.2592']:
    ok(f'slides state {s}', s in T or s.replace('–', '\\text{–}') in T)
print('ALL PASSED' if not FAIL else f'{len(FAIL)} FAILED')
