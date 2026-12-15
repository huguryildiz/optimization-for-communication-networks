"""Write the Ch. 6b slide parts (part*.body.html). Run from this folder: python3 build_ch6b.py"""
from pathlib import Path
import importlib, kit, s1
here = Path(__file__).parent
parts = {1: [kit.TABCSS, s1.cover(), s1.contents()] + s1.sec1(), 2: s1.sec2()}
try:
    import s2; parts[3] = s2.sec3(); parts[4] = s2.sec4()
except ImportError: pass
try:
    import s3; parts[5] = s3.sec5(); parts[6] = s3.sec6() + [s3.chapter_summary()]
except ImportError: pass
for f in here.glob('part*.body.html'): f.unlink()
n = 0
for k, items in parts.items():
    (here / f'part{k}.body.html').write_text('\n'.join(items))
    n += sum(x.count('<section') for x in items)
print(n, 'slides')
