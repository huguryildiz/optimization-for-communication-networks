"""Write the Ch. 6c slide parts (part*.body.html) from s12.py, s3.py and s4.py. Run from this folder: python3 build_ch6c.py
(needs results.json from solve.py and site.json from site_dump.js)."""
from pathlib import Path
import sys
import s12, s3, s4
here = Path(__file__).parent
sys.path.insert(0, str(here.parent))   # shared Unicode-math to KaTeX converter
from mathfix import mathall
parts = {1: [s12.cover(), s12.contents()] + s12.sec1(), 2: s12.sec2(), 3: s3.sec3(), 4: s4.sec4() + [s4.chapter_summary()]}
n = 0
for k, items in parts.items():
    (here / f'part{k}.body.html').write_text(mathall('\n'.join(items)))
    n += sum(x.count('<section') for x in items)
print(n, 'slides')
