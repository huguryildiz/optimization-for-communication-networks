"""Write the Ch. 5 slide parts (part*.body.html). Run from this folder: python3 build_ch5.py"""
from pathlib import Path
import sys
import importlib, kit
here = Path(__file__).parent
sys.path.insert(0, str(here.parent))   # shared Unicode-math to KaTeX converter
from mathfix import mathall
mods = {}
def load(name):
    try: return importlib.import_module(name)
    except ModuleNotFoundError: return None
s12, s34, s5, s6, s7 = (load(n) for n in ('s12', 's34', 's5', 's6', 's7'))
parts = {1: [kit.TABCSS, s12.cover(), s12.contents()] + s12.sec1(), 2: s12.sec2()}
if s34: parts[3] = s34.sec3() + s34.sec4()
if s5: parts[4] = s5.sec5()
if s6: parts[5] = s6.sec6()
if s7: parts[6] = s7.sec7() + [s7.chapter_summary()]
for f in here.glob('part*.body.html'): f.unlink()
n = 0
for k, items in parts.items():
    (here / f'part{k}.body.html').write_text(mathall('\n'.join(items)))
    n += sum(x.count('<section') for x in items)
print(n, 'slides')
