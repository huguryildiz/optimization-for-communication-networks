"""Write the Ch. 4 practice deck parts (part*.body.html): the slides that go past the notes, cut from the Ch. 4 deck.
Run from this folder: python3 build_ch4p.py"""
from pathlib import Path
import re, sys
import kit, s1, s2, s3
from common import S1, S2, S3, S4, S5, S6
here = Path(__file__).parent
sys.path.insert(0, str(here.parent))   # shared Unicode-math to KaTeX converter
from mathfix import mathall

# the full Ch. 4 sequence, one section per item, numbered as in the 94-slide deck these generators write
full = [s1.cover(), s1.contents()] + s1.sec1() + s2.sec2() + s2.sec3() + s3.sec4() + s3.sec5() + s3.sec6() + [s3.chapter_summary()]
assert len(full) == 94 and all(x.count('<section') == 1 for x in full)
title = lambda x: re.search(r'<h2[^>]*>(.*?)</h2>', x, re.S)

# practice sections: (section title, subtitle, slide numbers in the 94-slide sequence);
# slides 57, 69, 70 and 83 are also in the Chapter 4 deck and set up the model the cut slides continue
SECS = [(S1, 'Conversions', [8, 14, 15, 16, 17, 18, 19]),
        (S2, 'Phase I and Phase II', [35] + list(range(36, 45))),
        (S3, 'Infeasibility', [47, 48, 49, 50, 51, 54]),
        (S4, 'Big-M tableaux', [57] + list(range(58, 66))),
        (S5, 'The combined example solved', [69, 70] + list(range(71, 80))),
        (S6, 'Sensitivity', [83, 84, 85, 86, 87, 88])]
LINE = 'CHAPTER 4 PRACTICE &nbsp;•&nbsp; Solving General Linear Programs'

def cover():
    """Cover: the chapter cover with a practice label."""
    c = s1.cover()
    c = c.replace('<p class="cv-ch">CHAPTER 4</p>', '<p class="cv-ch">CHAPTER 4 · PRACTICE</p>')
    c = c.replace('Cover of the Chapter 4 deck.', 'Cover of the Chapter 4 practice deck: worked examples, proofs and solver details beyond the lecture notes.')
    assert 'PRACTICE' in c and 'practice deck' in c
    return c

def contents():
    """Contents: the six sections, with what each one practises."""
    col = lambda xs, k0: '<div>' + ''.join(f'<p><b>{k0 + i}</b>{x}</p>' for i, x in enumerate(xs)) + '</div>'
    names = [f'{t}: {sub}' for t, sub, _ in SECS]
    return kit.slide('Contents', 'What this practice deck covers', kit.stage(
        f'<div class="toc" style="display:grid;grid-template-columns:1fr 1fr;gap:0 80px">{col(names[:3], 1)}{col(names[3:], 4)}</div>'),
        'Each section follows the section of the same number in the Chapter 4 deck. The slides go past the lecture notes: extra examples, proofs and solver details.')

parts = {1: [kit.TABCSS, cover(), contents()]}
for k, (sec, sub, nums) in enumerate(SECS, 1):
    items = [kit.opener(k, sec, LINE)] + [full[n - 1] for n in nums]   # opener, then the cut slides in deck order
    parts.setdefault(1 + (k - 1) // 2, []).extend(items)
for f in here.glob('part*.body.html'): f.unlink()
n = 0
for k, items in parts.items():
    (here / f'part{k}.body.html').write_text(mathall('\n'.join(items)))
    n += sum(x.count('<section') for x in items)
print(n, 'slides')
