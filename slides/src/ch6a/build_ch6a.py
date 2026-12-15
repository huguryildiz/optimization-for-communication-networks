"""Write the Ch. 6a slide parts (part*.body.html) from s12.py and s345.py. Run from this folder: python3 build_ch6a.py"""
from pathlib import Path
import sys
import s12, s345
here = Path(__file__).parent
sys.path.insert(0, str(here.parent))   # shared Unicode-math to KaTeX converter
from mathfix import mathall
parts = {
    1: [s12.cover(), s12.contents()] + s12.sec1(),
    2: s12.sec2(),
    3: s345.sec3(),
    4: s345.sec4(),
    5: s345.sec5() + [s345.chapter_summary()],
}
n = 0
for k, items in parts.items():
    (here / f'part{k}.body.html').write_text(mathall('\n'.join(items)))
    n += sum(x.count('<section') for x in items)
print(n, 'slides')
