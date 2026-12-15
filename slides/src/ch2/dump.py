"""Plain-text dump of the Ch. 2 slides for review: python3 dump.py > /tmp/deckc2/slides.txt"""
import re, html, pathlib
here = pathlib.Path(__file__).parent
txt = ''.join((here / f'part{i}.body.html').read_text() for i in (1, 2, 3))
for n, sec in enumerate(re.findall(r'<section.*?</section>', txt, re.S), 1):
    aside = re.search(r'<aside>(.*?)</aside>', sec, re.S)
    body = re.sub(r'<aside>.*?</aside>', '', sec, flags=re.S)
    body = re.sub(r'<svg[^>]*aria-label="([^"]*)"[^>]*>.*?</svg>', lambda m: '' if 'rule' in m.group(1).lower() or 'icon' in m.group(1).lower() else f' [FIGURE: {m.group(1)}] ', body, flags=re.S)
    body = re.sub(r'<div class="M[^"]*"[^>]*>(.*?)</div>', r' $$\1$$ ', body, flags=re.S)
    body = re.sub(r'<span class="m">(.*?)</span>', r'$\1$', body, flags=re.S)
    body = re.sub(r'</p>|<br>|</h2>|</h3>|</tr>|</div>', '\n', body)
    body = re.sub(r'<[^>]+>', ' ', body)
    body = html.unescape(body)
    lines = [re.sub(r'[ \t]+', ' ', l).strip() for l in body.split('\n')]
    lines = [l for l in lines if l and not l.startswith('EE 512 | Ch. 2 |')]
    print(f'=== Slide {n} ===')
    print('\n'.join(lines))
    if aside: print('[speaker note]', html.unescape(aside.group(1)).strip())
    print()
