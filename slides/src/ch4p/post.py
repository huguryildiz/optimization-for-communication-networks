"""Ch. 4 practice deck, after conversion: put the cover logo back, merge one-cell div+p pairs on slides over 200 elements, swap ILLUS placeholders for PNGs."""
import pathlib, re, shutil, sys
out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/deckc4p')
here = pathlib.Path(__file__).parent
D = out / 'project/slides'
assets = out / 'project/ds/figs/assets'
assets.mkdir(parents=True, exist_ok=True)

# cover logo, top right, 160 px
shutil.copy(here.parent / 'tedu-logo.png', assets / 'tedu-logo.png')   # the logo travels with the deck
LOGO = ('<img src="project/ds/figs/assets/tedu-logo.png" alt="TED University logo" '
        'style="position:absolute;left:1632px;top:72px;width:160px;height:160px;object-fit:contain">')
cov = D / 'cover.html'
s = cov.read_text()
tail = '<aside>Cover of the Chapter 4 practice deck: worked examples, proofs and solver details beyond the lecture notes.</aside></section>'
if LOGO not in s:
    assert s.count(tail) == 1
    cov.write_text(s.replace(tail, LOGO + tail))

count = lambda t: len(re.findall(r'<[a-zA-Z][a-zA-Z0-9-]*', t))   # elements on a slide

def merge(mo):
    """A flex div holding one plain p becomes one p with both styles."""
    ds, ps, t = mo.groups()
    return f'<p style="margin:0;{ds};{ps}">{t}</p>' if 'display:flex' in ds else mo.group(0)

def swap(m):
    """Placeholder image -> PNG image, copied into the asset folder."""
    name, alt = m.group(2).split('|', 1)
    shutil.copy(here / 'img' / f'{name}.png', assets / f'{name}.png')
    return f'<img src="project/ds/figs/assets/{name}.png" alt="{alt}"{m.group(3)}>'

for f in sorted(D.glob('*.html')):
    s = f.read_text()
    o = s
    if count(o) > 200:                                    # slide format limit
        o = re.sub(r'<div style="([^"]*)"><p style="([^"]*)">([^<]*)</p></div>', merge, o)
        print(f.name, count(s), '->', count(o))
    o = re.sub(r'<img src="([^"]*)" alt="ILLUS (\w+\|[^"]*)"([^>]*)>', swap, o)
    if 'alt="ILLUS' not in s and o == s:
        continue
    if o != s:
        f.write_text(o)
        if 'ILLUS' in s:
            print('illustration in', f.name)
print('max elements', max(count(f.read_text()) for f in D.glob('*.html')))
