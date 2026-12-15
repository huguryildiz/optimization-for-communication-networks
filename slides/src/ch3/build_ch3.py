"""Write the Ch. 3 slide parts (part*.body.html) from s14.py and s57.py. Run from this folder: python3 build_ch3.py"""
from pathlib import Path
import kit, s14, s57
from mathify import mathify
here = Path(__file__).parent
parts = {
    1: [kit.TABCSS, s14.cover(), s14.contents()] + s14.sec1() + s14.sec2(),
    2: s14.sec3() + s14.sec4(),
    3: s57.sec5(),
    4: s57.sec6(),
    5: s57.sec7() + [s57.chapter_summary()],
}
n = 0
for k, items in parts.items():
    (here / f'part{k}.body.html').write_text(mathify('\n'.join(items)))
    n += sum(x.count('<section') for x in items)
print(n, 'slides')
