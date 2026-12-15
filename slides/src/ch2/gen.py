"""Write the Ch. 2 slide parts: python3 gen.py (run inside slides/src/ch2)."""
import importlib, pathlib
here = pathlib.Path(__file__).parent
for i, mod in enumerate(['s1', 's2', 's3'], 1):
    try:
        m = importlib.import_module(mod)
    except ModuleNotFoundError:
        continue
    (here / f'part{i}.body.html').write_text(m.build() + '\n')
    print('part', i, (m.build().count('<section')), 'slides')
