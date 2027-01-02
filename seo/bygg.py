"""Skriver rubrik, beskrivning, delningsbild och språklänkar i alla sidor, och gör sitemap.xml och robots.txt.

Ändra i seo/sidor.txt och kör: python3 seo/bygg.py
Skriptet bygger också om de engelska sidorna (en/bygg.py). Kör det efter varje ändring på sajten.
"""
import html, re, subprocess, sys
from pathlib import Path

ROT = Path(__file__).resolve().parent.parent
BAS = 'https://aftn.se'
PAR = {'/': '/en/', '/natverk/': '/en/network/', '/snowboard/': '/en/snowboard/', '/patiens/': '/en/patience/', '/skyldig/': '/en/culprit/', '/bas/': '/en/bass/'}
KALLOR = {'/fia/': 'fia', '/fia/test/': 'test', '/fia/guide/': 'guide', '/sallskapsspel/': 'samling', '/plump/': 'plump', '/vandtia/': 'vandtia', '/yatzy/': 'yatzy', '/sanka-skepp/': 'skepp', '/poker/': 'poker', '/skitgubbe/': 'skitgubbe', '/gasspelet/': 'gasspelet', '/vandatta/': 'vandatta', '/kinaschack/': 'kina', '/luffarschack/': 'luffar', '/fyra-i-rad/': 'fyra'}
ANDRA = ['/arshjulet/', '/TD_maps/']  # egna repon på samma domän

sidor = []
for rad in (ROT / 'seo/sidor.txt').read_text('utf8').splitlines():
    if not rad.strip() or rad.startswith('#'): continue
    plats, rubrik, text = [x.strip() for x in rad.split(' | ')]
    if len(rubrik) > 60 or len(text) > 160: print(f'{plats}: för långt ({len(rubrik)}/60, {len(text)}/160)')
    sidor.append((plats.lstrip('*'), rubrik, text, plats.startswith('*')))


def sprak(p):
    for sv, en in PAR.items():
        if p in (sv, en): return [('sv', sv), ('en', en), ('x-default', en)]
    return []


def bild(p): return '/delning/' + (p.strip('/').replace('/', '-') or 'start') + '.jpg'


def block(p, rubrik, text, dold, sida):
    e = lambda t: html.escape(t, quote=True)
    L = [f'<title>{html.escape(rubrik, quote=False)}</title>', f'<meta name="description" content="{e(text)}">', f'<link rel="canonical" href="{BAS}{p}">']
    if dold: return '<!-- seo: ändra i seo/sidor.txt -->\n' + L[0] + '\n<meta name="robots" content="noindex">\n<!-- /seo -->\n'
    L += [f'<link rel="alternate" hreflang="{k}" href="{BAS}{u}">' for k, u in sprak(p)]
    en = p.startswith('/en/')
    L += [f'<meta property="og:title" content="{e(rubrik)}">', f'<meta property="og:description" content="{e(text)}">', f'<meta property="og:url" content="{BAS}{p}">', '<meta property="og:type" content="website">',
          f'<meta property="og:site_name" content="{"Academy for Thoughtful Nonsense" if en else "Akademin för tillämpad nyfikenhet"}">', f'<meta property="og:locale" content="{"en_GB" if en else "sv_SE"}">']
    if (ROT / bild(p)[1:]).exists():
        L += [f'<meta property="og:image" content="{BAS}{bild(p)}">', '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">', '<meta name="twitter:card" content="summary_large_image">']
    L.append('<script defer src="/matare.js"></script>')
    if not re.search(r'<link[^>]*rel="icon"', sida): L += ['<link rel="icon" href="/ikon.png" type="image/png">', '<link rel="apple-touch-icon" href="/ikon.png">']
    if p in ('/', '/en/'):
        L.append('<script type="application/ld+json">{"@context":"https://schema.org","@type":"WebSite","name":"%s","alternateName":"AFTN","url":"%s%s","inLanguage":"%s"}</script>' % ('Academy for Thoughtful Nonsense' if en else 'Akademin för tillämpad nyfikenhet', BAS, p, 'en' if en else 'sv'))
    return '<!-- seo: ändra i seo/sidor.txt -->\n' + '\n'.join(L) + '\n<!-- /seo -->\n'


def skriv(fil, p, rubrik, text, dold):
    s = gammal = fil.read_text('utf8')
    s = re.sub(r'(?s)<!-- seo.*?<!-- /seo -->\n?', '', s)
    slut = re.search(r'<style|</head>|<body', s).start(); h, rest = s[:slut], s[slut:]
    h = re.sub(r'(?s)[ \t]*<title>.*?</title>\n?', '', h)
    h = re.sub(r'[ \t]*<meta (?:name="(?:description|twitter:[^"]*|claude:search|robots)"|property="og:[^"]*")[^>]*>\n?', '', h)
    m = re.search(r'(?i)<meta charset[^>]*>\n?', h)
    if not m: sys.exit(f'{fil}: hittar inte teckenkodningen')
    s = h[:m.end()] + block(p, rubrik, text, dold, h) + h[m.end():] + rest
    if s != gammal: fil.write_text(s, 'utf8')


def alla(en):
    for p, r, t, d in sidor:
        if p.startswith('/en/') != en: continue
        skriv(ROT / p[1:] / 'index.html', p, r, t, d)
        if p in KALLOR: skriv(ROT / f'spelkod/src/{KALLOR[p]}.html', p, r, t, d)


if subprocess.run(['node', str(ROT / 'maskiner/bygg.js')]).returncode: sys.exit('Maskinsidorna gick inte att bygga')
alla(False)
if subprocess.run([sys.executable, str(ROT / 'en/bygg.py')]).returncode: sys.exit('De engelska sidorna gick inte att bygga')
alla(True)
url = ''.join(f'<url><loc>{BAS}{p}</loc>' + ''.join(f'<xhtml:link rel="alternate" hreflang="{k}" href="{BAS}{u}"/>' for k, u in sprak(p)) + '</url>\n' for p in [x[0] for x in sidor if not x[3]] + ANDRA)
(ROT / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + url + '</urlset>\n', 'utf8')
(ROT / 'robots.txt').write_text(f'User-agent: *\nAllow: /\n\nSitemap: {BAS}/sitemap.xml\n', 'utf8')
# Nya sidor som glömts bort
kanda = {x[0] for x in sidor}
for f in subprocess.run(['git', 'ls-files', '*index.html'], cwd=ROT, capture_output=True, text=True).stdout.split():
    p = '/' + f[:-len('index.html')]
    if p not in kanda: print(f'Saknas i seo/sidor.txt: {p}')
