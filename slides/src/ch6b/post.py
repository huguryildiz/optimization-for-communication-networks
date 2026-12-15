"""After conversion: put the cover logo back, swap ILLUS placeholders for the PNGs in img/ and copy them into the asset folder."""
import pathlib, re, shutil, sys
out = pathlib.Path(sys.argv[1])                           # the conversion output folder
here = pathlib.Path(__file__).parent
D = out / 'project/slides'
assets = out / 'project/ds/figs/assets'
assets.mkdir(parents=True, exist_ok=True)

# cover logo, top right, 160 px, first child of the cover section
LOGO = ('<img src="/_blob/8b4fe5496b6b24743841908077b8f059" alt="TED University logo" '
        'style="position:absolute;left:1632px;top:72px;width:160px;height:160px;object-fit:contain">')
cov = D / 'cover.html'
s = cov.read_text()
if LOGO not in s:
    i = s.index('>', s.index('<section')) + 1                # just after the opening section tag
    cov.write_text(s[:i] + LOGO + s[i:])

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
