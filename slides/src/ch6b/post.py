"""After conversion: swap ILLUS placeholders for the PNGs in img/ and copy them into the asset folder."""
import pathlib, re, shutil, sys
out = pathlib.Path(sys.argv[1])                           # the conversion output folder
here = pathlib.Path(__file__).parent
D = out / 'project/slides'
assets = out / 'project/ds/figs/assets'
assets.mkdir(parents=True, exist_ok=True)

def swap(m):
    """Placeholder image -> PNG image, copied into the asset folder."""
    name, alt = m.group(2).split('|', 1)
    shutil.copy(here / 'img' / f'{name}.png', assets / f'{name}.png')
    return f'<img src="project/ds/figs/assets/{name}.png" alt="{alt}"{m.group(3)}>'

for f in sorted(D.glob('*.html')):                        # every converted slide
    s = f.read_text()
    o = re.sub(r'<img src="([^"]*)" alt="ILLUS (\w+\|[^"]*)"([^>]*)>', swap, s)
    if o != s:
        f.write_text(o)
        print('illustration in', f.name)
