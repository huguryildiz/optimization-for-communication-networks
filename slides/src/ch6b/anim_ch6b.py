"""Add a light flow animation to the converted drawings of the Ch. 6b deck.
Usage: python3 anim_ch6b.py SVGDIR  (the converter's svg/ folder; files are changed in place)."""
import re, sys
from pathlib import Path
MARK = '#14707e'   # kit.FLOWMARK, lower case as the converter writes it
# a marker path: make it white, dotted, and move the dots from start to end
PAT = re.compile(r'<path([^>]*?)stroke="' + MARK + r'"([^>]*?)/>')
def anim(m):
    a = (m.group(1) + m.group(2)).replace('stroke-linecap="butt"', 'stroke-linecap="round"')
    return (f'<path{a.rstrip()} stroke="#FFFFFF" stroke-dasharray="2 16" opacity="0.9">'
            '<animate attributeName="stroke-dashoffset" from="18" to="0" dur="0.8s" repeatCount="indefinite"/></path>')
n = 0; files = []
for f in sorted(Path(sys.argv[1]).glob('*.svg')):
    s = f.read_text(); t, k = PAT.subn(anim, s)
    if k: f.write_text(t); n += k; files.append(f.name)
print(n, 'animated arcs in', len(files), 'drawings')
