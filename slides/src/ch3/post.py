"""After conversion: put the cover logo back, swap each ILLUS placeholder image for its PNG and copy the PNG into the asset folder."""
import pathlib, re, shutil, sys
out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/deckc3')
here = pathlib.Path(__file__).parent
assets = out / 'project/ds/figs/assets'
assets.mkdir(parents=True, exist_ok=True)

# cover logo, top right, 160 px, first child of the cover section
LOGO = ('<img src="/_blob/c3c7d90b2288d039a39d17272df42948" alt="TED University logo" '
        'style="position:absolute;left:1632px;top:72px;width:160px;height:160px;object-fit:contain">')
cov = out / 'project/slides/cover.html'
s = cov.read_text()
if LOGO not in s:
    i = s.index('>', s.index('<section')) + 1                # just after the opening section tag
    cov.write_text(s[:i] + LOGO + s[i:])
for f in (out / 'project/slides').glob('*.html'):
    h = f.read_text()
    def sw(m):                                              # placeholder <img> -> PNG <img>
        name, alt = m.group(2).split('|', 1)
        shutil.copy(here / 'img' / f'{name}.png', assets / f'{name}.png')
        return f'<img src="project/ds/figs/assets/{name}.png" alt="{alt}"{m.group(3)}>'
    n = re.sub(r'<img src="([^"]*)" alt="ILLUS (\w+\|[^"]*)"([^>]*)>', sw, h)
    if n != h:
        f.write_text(n)
        print('illustration in', f.name)
