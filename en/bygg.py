"""Bygger den engelska sajten av de svenska sidorna.

Kör: python3 en/bygg.py
Ändra aldrig i en/*/index.html för hand. Ändra den svenska sidan eller ordlistan i en/texter/ och kör om.

Ordlistan: raden med "- " är svenska, raden under med "+ " är engelska. Skriptet stannar om en svensk
text inte längre finns på sidan, eller om svenska blir kvar på den engelska.
"""
import re, sys
from pathlib import Path

HIT = Path(__file__).resolve().parent
ROT = HIT.parent
SIDOR = [  # svensk fil, engelsk fil, ordlista
    ('index.html', 'index.html', 'start'),
    ('skyldig/index.html', 'culprit/index.html', 'culprit'),
    ('natverk/index.html', 'network/index.html', 'network'),
    ('snowboard/index.html', 'snowboard/index.html', 'snowboard'),
    ('snowboard/manifest.webmanifest', 'snowboard/manifest.webmanifest', 'snowboard-manifest'),
    ('bas/index.html', 'bass/index.html', 'bass'),
    ('snowboard/sw.js', 'snowboard/sw.js', 'snowboard-sw'),
    ('patiens/index.html', 'patience/index.html', 'patience'),
    ('patiens/manifest.webmanifest', 'patience/manifest.webmanifest', 'patience-manifest'),
    ('patiens/sw.js', 'patience/sw.js', 'patience-sw'),
]
SVENSKA = re.compile(r'[åäöÅÄÖ]|\b(och|att|inte|med|av|den|det|till|som|kan|har|kort|drag på|} drag|draget|liv|spel|igen|giv|kvar|klar|namn|sida|steg|lager|mottagaren|klarade|missade|vann|spader|ruter|svit|sviter)\b', re.I)


def las(namn):
    par, sv = [], None
    for rad in (HIT / 'texter' / (namn + '.txt')).read_text('utf8').split('\n'):
        if rad.startswith('- '): sv = rad[2:]
        elif rad.startswith('+ ') or rad == '+': par.append((sv, rad[2:])); sv = None
        elif rad.strip() and not rad.startswith('#'): sys.exit(f'{namn}: obegriplig rad: {rad[:80]}')
    return par


def nyckel(sv):
    k = re.escape(sv)
    if re.fullmatch(r'\w+', sv): return r'(?<=[\'"`>])' + k + r'(?=[\'"`<])'
    return (r'(?<!\w)' if sv[0].isalnum() else '') + k + (r'(?!\w)' if sv[-1].isalnum() else '')


def rester(t, html):
    t = re.sub(r'data:[\w/+.-]+;base64,[\w+/=]+', '', t)
    if not html: return []
    t = re.sub(r'(?s)<style.*?</style>|/\*.*?\*/|<!--.*?-->', '', t)
    t = re.sub(r'(?m)(^|\s)//\s.*$', '', t)
    js = ''.join(re.findall(r'(?s)<script[^>]*>(.*?)</script>', t)); h = re.sub(r'(?s)<script.*?</script>', '', t)
    bitar = re.findall(r'(?:content|aria-label|title|placeholder|alt)="([^"]+)"', h) + re.findall(r'>([^<>]+)<', h)
    for m in re.finditer(r"'((?:[^'\\\n]|\\.)*)'|\"((?:[^\"\\\n]|\\.)*)\"|`((?:[^`\\]|\\.)*)`", js):
        b = next(x for x in m.groups() if x is not None)
        if re.search(r'\} drag\b', b): bitar.append('drag på: ' + b[:60])
        b = re.sub(r'(class|id|data-\w+|d|style)="[^"]*"', '', b)
        bitar.append(re.sub(r'\$\{[^{}]*\}', ' ', b))
    return [b.strip()[:160] for b in bitar if SVENSKA.search(b) and not re.fullmatch(r'[#.]?[a-z]+|Översätts|Okänt drag|lager/|På svenska', b.strip())]


fel = 0
for kalla, mal, lista in SIDOR:
    text = (ROT / kalla).read_text('utf8'); par = las(lista)
    text = re.sub(r'(?s)<!-- seo.*?<!-- /seo -->\n?', '', text)  # seo/bygg.py skriver det engelska
    # Rader med /.../ är mönster för hela block, resten är vanlig text
    for sv, en in [p for p in par if p[0].startswith('/') and p[0].endswith('/') and len(p[0]) > 2]:
        text, n = re.subn(sv[1:-1], lambda m: en.replace('\\n', '\n'), text, flags=re.S)
        if n != 1: print(f'{lista}: blocket {sv[:60]} finns {n} gånger'); fel += 1
    par = sorted([p for p in par if not (p[0].startswith('/') and p[0].endswith('/') and len(p[0]) > 2)], key=lambda p: -len(p[0]))
    ord_ = {sv: re.sub(r"(?<=[A-Za-z])'(?=[a-z])", '’', en) for sv, en in par}
    sedda = set()
    if par:
        alla = re.compile('|'.join(f'(?P<k{i}>{nyckel(sv)})' for i, (sv, _) in enumerate(par)))
        def byt(m):
            sv = par[int(m.lastgroup[1:])][0]; sedda.add(sv); return ord_[sv]
        text = alla.sub(byt, text)
    for sv, _ in par:
        if sv not in sedda: print(f'{lista}: hittar inte "{sv[:90]}"'); fel += 1
    for r in dict.fromkeys(rester(text, kalla.endswith('.html') and lista != 'bass')): print(f'{lista}: svenska kvar: {r}'); fel += 1
    ut = HIT / mal; ut.parent.mkdir(exist_ok=True); ut.write_text(text, 'utf8')
print('Klart' if not fel else f'{fel} saker att rätta'); sys.exit(bool(fel))
