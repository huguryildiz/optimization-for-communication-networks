"""Write the Ch. 4 slide parts (part*.body.html). Run from this folder: python3 build_ch4.py"""
from pathlib import Path
import sys
import kit, s1, s2, s3
here = Path(__file__).parent
sys.path.insert(0, str(here.parent))   # shared Unicode-math to KaTeX converter
from mathfix import mathall
parts = {
    1: [kit.TABCSS, s1.cover(), s1.contents()] + s1.sec1(),
    2: s2.sec2(),
    3: s2.sec3() + s3.sec4(),
    4: s3.sec5(),
    5: s3.sec6() + [s3.chapter_summary()],
}
n = 0
for k, items in parts.items():
    (here / f'part{k}.body.html').write_text(mathall('\n'.join(items)))
    n += sum(x.count('<section') for x in items)
print(n, 'slides')
