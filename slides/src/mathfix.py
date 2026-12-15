"""Second pass after mathify: wrap what it leaves as plain text (p = 2, 5 ≤ s ≤ 10, a lone ≤ or →, ∞, cᵀx) in KaTeX spans."""
import re, sys, html
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent / 'ch3'))
from mathify import mathify, SKIP

LET = r'(?:(?![aI](?![A-Za-z]))[A-Za-z](?![A-Za-z]))'            # one letter that is not the word "a" or "I"
NUM = r'\d+(?:\.\d+)?'
ATOM = rf'(?:{NUM}{LET}?|[a-z]_[a-z]{{2,}}|a(?=\s*[=<>≤≥]\s*\d)|{{LET}})'.replace('{LET}', LET)                                 # 5, 5s, s
REL = r'[=<>≤≥≠]'
CHAIN = re.compile(rf'(?<![\w.])−?{ATOM}(?:\s*(?:{REL}|[+−·])\s*−?{ATOM})*(?![\w])')
TEX = [('−', '-'), ('≤', '\\le '), ('≥', '\\ge '), ('≠', '\\ne '), ('·', '\\cdot '), ('→', '\\to '), ('∞', '\\infty ')]

def tex(s):
    for a, b in TEX: s = s.replace(a, b)
    s = re.sub(r'([a-z])_([a-z]{2,})', r'\1_{\\text{\2}}', s)       # b_best
    return re.sub(r' +', ' ', s).strip()

def span(s): return f'<span class="m">{html.escape(tex(html.unescape(s)), quote=False)}</span>'

def text_node(t):
    def chain(m):
        r = m.group(0)
        return span(r) if re.search(REL, r) else r              # only chains that hold a relation
    t = CHAIN.sub(chain, t)
    t = re.sub(r'\bM(a)([₁₂₃₄₅₆₇₈₉])', lambda m: span('M a_' + str('₀₁₂₃₄₅₆₇₈₉'.index(m.group(2)))), t)   # Ma₁ = M times a_1
    t = re.sub(r'\b([A-Z](?:→[A-Z])+)', lambda m: span(m.group(1)), t)            # node paths A→D→E→G
    t = re.sub(r'\b(\d+(?: · \d+)+)', lambda m: span(m.group(1)), t)                # 3 · 2 · 2
    t = re.sub(r'(?<![\w−])−(W)\b', lambda m: span('−W'), t)                       # the row name −W
    t = t.replace('cᵀx', span('c^\\top x')).replace('∞', span('∞'))
    t = re.sub(r'(?<![\w>])(≤|≥|≠|→)(?![\w])', lambda m: span(m.group(1)), t)   # lone symbols
    t = re.sub(r'&nbsp;(→)&nbsp;', lambda m: '&nbsp;' + span('→') + '&nbsp;', t)
    return t

def mathfix(h):
    return ''.join(p if k % 2 else text_node(p) for k, p in enumerate(SKIP.split(h)))

def mathall(h): return mathfix(mathify(h))
