"""Background for the city-map figures: main roads and two lakes of Ankara from OpenStreetMap.

python3 osm.py RAW.json   reads an Overpass answer (query below) and writes osm_ankara.json:
each road and lake outline simplified to about 1 px at the figure scale, as (lat, lon) pairs.
Data © OpenStreetMap contributors, licensed under the ODbL.
"""
import json, math, pathlib, sys

# the Overpass query that produced the raw file
QUERY = ('[out:json][timeout:90];(way["highway"~"^(motorway|trunk)$"](39.74,32.52,40.01,32.96);'
         'way["natural"="water"]["name"~"Mogan|Eymir"](39.70,32.75,39.86,32.90);'
         'relation["natural"="water"]["name"~"Mogan|Eymir"](39.70,32.75,39.86,32.90););out geom;')
PX = 17 * 111.19                    # figure pixels per degree of latitude (17 px per km)
K0 = math.cos(39.9 * math.pi / 180)  # east-west shrink at Ankara's latitude
TOL = 1.0                            # simplification tolerance in figure pixels

def xy(p): return (p[1] * K0 * PX, -p[0] * PX)   # (lat, lon) -> figure pixels, north up

def simplify(pts):
    """Douglas–Peucker on (lat, lon) points with a tolerance in figure pixels."""
    if len(pts) < 3: return pts
    if pts[0] == pts[-1]:                                 # closed ring: simplify its two halves
        h = len(pts) // 2
        return simplify(pts[:h + 1])[:-1] + simplify(pts[h:])
    a, b = xy(pts[0]), xy(pts[-1])
    dx, dy = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dy) or 1e-9
    d = [abs(dy * (q[0] - a[0]) - dx * (q[1] - a[1])) / L for q in map(xy, pts[1:-1])]
    i = max(range(len(d)), key=d.__getitem__)
    if d[i] <= TOL: return [pts[0], pts[-1]]
    return simplify(pts[:i + 2])[:-1] + simplify(pts[i + 1:])

def rings(segs):
    """Join open outline pieces end to end into closed rings."""
    segs = [s[:] for s in segs]; out = []
    while segs:
        r = segs.pop(0)
        while r[0] != r[-1]:
            for k, s in enumerate(segs):
                if s[0] == r[-1]: r += s[1:]; break
                if s[-1] == r[-1]: r += s[::-1][1:]; break
            else: break                                   # an open piece stays open
            segs.pop(k)
        out.append(r)
    return out

def main(raw):
    E = json.load(open(raw))['elements']
    roads, lakes = [], []
    for e in E:
        t = e.get('tags', {})
        if e['type'] == 'way' and 'highway' in t:         # one road piece
            roads.append(simplify([(g['lat'], g['lon']) for g in e['geometry']]))
        elif e['type'] == 'way':                          # a lake drawn as one closed way
            lakes.append(simplify([(g['lat'], g['lon']) for g in e['geometry']]))
        else:                                             # a lake drawn as a relation of outline pieces
            segs = [[(g['lat'], g['lon']) for g in m['geometry']] for m in e['members'] if m.get('role') == 'outer']
            lakes += [simplify(r) for r in rings(segs)]
    rnd = lambda P: [[round(a, 5), round(b, 5)] for a, b in P]
    out = {'source': '© OpenStreetMap contributors (ODbL)', 'query': QUERY,
           'roads': [rnd(r) for r in roads if len(r) > 1], 'lakes': [rnd(r) for r in lakes]}
    pathlib.Path(__file__).with_name('osm_ankara.json').write_text(json.dumps(out, separators=(',', ':')))
    print(len(out['roads']), 'roads,', sum(map(len, out['roads'])), 'points;', len(out['lakes']), 'lakes')

if __name__ == '__main__':
    main(sys.argv[1])
