"""Add moving light dashes on top of the flow arcs of a converted drawing (run after build_slides.py).
Usage: python3 anim_flow.py DECKDIR/svg/<hash>.svg OUTDIR  -> writes OUTDIR/<newhash>.svg and prints the new name."""
import re, sys, hashlib, pathlib
FLOW = '#14707f'                                   # the flow role colour after conversion
src = pathlib.Path(sys.argv[1]); outdir = pathlib.Path(sys.argv[2])
s = src.read_text()
# every stroked flow arc: keep it and add a thin white dashed copy that moves from tail to head
pat = re.compile(r'<path fill="none" stroke-width="([\d.]+)"[^>]*stroke="' + FLOW + r'"[^>]*d="(M[-\d. ]+L[-\d. ]+)"( transform="[^"]+")?/>')
n = 0
def add(m):
    global n; n += 1
    return m.group(0) + f'<path class="mv" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" d="{m.group(2)}"{m.group(3) or ""}/>'
s = pat.sub(add, s)
# the animation itself; it stops for readers who ask for reduced motion
css = ('<style>.mv{stroke-dasharray:6 12;animation:mv 1s linear infinite}'
       '@keyframes mv{to{stroke-dashoffset:-18}}'
       '@media (prefers-reduced-motion:reduce){.mv{animation:none;stroke:none}}</style>')
s = re.sub(r'(<svg[^>]*>)', lambda m: m.group(1) + css, s, count=1)
h = hashlib.sha256(s.encode()).hexdigest()[:16]
(outdir / f'{h}.svg').write_text(s)
print(n, 'arcs animated ->', h + '.svg')
