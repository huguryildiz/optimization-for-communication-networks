"""After conversion: put the cover logo back and swap ILLUS placeholders for the PNGs in img/."""
import pathlib, re, shutil, sys
out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/deckc6a/conv')
here = pathlib.Path(__file__).parent
D = out / 'project/slides'
assets = out / 'project/ds/figs/assets'
assets.mkdir(parents=True, exist_ok=True)

# cover logo, top right, 160 px
LOGO = ('<img src="/_blob/b38b479833d7b67fd67258a0f006362e" alt="TED University logo" '
        'style="position:absolute;left:1632px;top:72px;width:160px;height:160px;object-fit:contain">')
cov = D / 'cover.html'
s = cov.read_text()
tail = '<aside>Cover of the Chapter 6a deck.</aside></section>'
if LOGO not in s:
    assert s.count(tail) == 1                             # one place to insert the logo
    cov.write_text(s.replace(tail, LOGO + tail))

def swap(m):
    """Placeholder image -> PNG image, copied into the asset folder."""
    name, alt = m.group(2).split('|', 1)
    shutil.copy(here / 'img' / f'{name}.png', assets / f'{name}.png')
    return f'<img src="project/ds/figs/assets/{name}.png" alt="{alt}"{m.group(3)}>'

for f in sorted(D.glob('*.html')):
    s = f.read_text()
    o = re.sub(r'<img src="([^"]*)" alt="ILLUS (\w+\|[^"]*)"([^>]*)>', swap, s)
    if o != s:
        f.write_text(o)
        print('illustration in', f.name)
