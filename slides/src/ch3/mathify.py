"""Turn the Unicode math in the slide text (x₁, ≤, z = 50, (2, 2)) into KaTeX spans.
Text inside <svg>, <aside>, <style>, existing .m spans and .M blocks is left as it is."""
import re, html

SUB = dict(zip('₀₁₂₃₄₅₆₇₈₉ᵢⱼ', '0123456789ij'))
IV = ''                                                    # marks a letter that was written as <i>n</i>
VAR = rf'(?:{IV}[a-zA-Z]|[A-Za-z]̄?[₀-₉ᵢⱼ]+[a-z]?′?|[zxbtθλ]\*?(?![A-Za-z])|const(?![a-z]))'
NUM = r'(?:\d+(?:/\d+)?)'
ATOM0 = rf'(?:{NUM}?{VAR}|{NUM})'
TUP = rf'(?:[({{]\s*−?{ATOM0}(?:\s*,\s*−?{ATOM0})*\s*[)}}])'
ATOM = rf'(?:C?{TUP}{VAR}?|{NUM}{TUP}|{ATOM0})'
OP = r'(?:[+−=≤≥<>×÷→/])'
RUN = re.compile(rf'(?<![\w₀-₉])−?{ATOM}(?:\s*{OP}\s*−?{ATOM})*(?![\w₀-₉])')

def tex(s):
    """Unicode math run -> TeX."""
    s = s.replace(IV, '').replace('{', '\\{').replace('}', '\\}')   # set braces first, before TeX braces appear
    def var(m):
        t = m.group(0); prime = "'" if t.endswith('′') else ''; t = t.rstrip('′')
        base, rest = t[0], t[1:]
        bar = rest.startswith('\u0304'); rest = rest.lstrip('\u0304')
        sub = ''.join(SUB.get(c, c) for c in rest)
        b = f'\\bar{{{base}}}' if bar else base
        return f'{b}_{{{sub}}}{prime}' if len(sub) > 1 else f'{b}_{sub}{prime}'
    for a, b in [('−', '-'), ('≤', '\\le '), ('≥', '\\ge '), ('×', '\\times '), ('÷', '\\div '), ('→', '\\to '),
                 ('θ', '\\theta '), ('λ', '\\lambda '), ('*', '^*'), ('const', '\\text{const}')]:
        s = s.replace(a, b)
    s = re.sub(r'[A-Za-z]\u0304?[₀-₉ᵢⱼ]+[a-z]?′?', var, s)       # subscripted variables last
    return re.sub(r' +', ' ', s).strip()

def is_math(run):
    """A run is math if it has a variable, an operator, or is a tuple; plain numbers stay text."""
    core = run.lstrip('−')
    if re.search(VAR, run) or re.search(r'[+−=≤≥<>×÷→]', core) or core[:1] in '({' or core.startswith('C('): return True
    return False

def text_node(t):
    t = re.sub(r'\b(row|column|Let|constraint) ([ijqk])\b', lambda m: m.group(1) + ' ' + IV + m.group(2), t)   # index letters
    t = re.sub(r'(?<=\w)/(?=\w)', '/', t)
    out, i = '', 0
    for m in RUN.finditer(t):
        r = m.group(0)
        if not is_math(r) or re.fullmatch(r'\([a-z]\)', r): continue     # (a), (b): question labels
        out += t[i:m.start()] + f'<span class="m">{html.escape(tex(html.unescape(r)), quote=False)}</span>'; i = m.end()
    return (out + t[i:]).replace(IV, '')

SKIP = re.compile(r'(<svg\b.*?</svg>|<aside>.*?</aside>|<style>.*?</style>|<span class="m">.*?</span>|<div class="M[^"]*"[^>]*>.*?</div>|<[^>]+>)', re.S)

def mathify(h):
    h = re.sub(r'<i>([a-zA-Z])</i>', IV + r'\1', h)                # single italic letters are variables
    parts = SKIP.split(h)
    out = []
    for k, p in enumerate(parts):
        if k % 2 == 1: out.append(p)
        else: out.append(text_node(p))
    return ''.join(out).replace(IV, '')
