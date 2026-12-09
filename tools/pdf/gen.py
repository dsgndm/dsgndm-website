"""Regenerate the case pages of the dsgndm portfolio PDF (EN/ES) and merge them
with the unchanged pages (cover, about, experience, tools, contact) of the
previous PDF. Pages are 1440x810, printed with Chromium like the original."""
import asyncio, html, sys
from pathlib import Path
from playwright.async_api import async_playwright
from pypdf import PdfReader, PdfWriter

SITE = Path(__file__).resolve().parents[2]
IMG = SITE / 'assets/img/cases'
OUT = Path(__file__).resolve().parent / 'build'
BASE = Path(__file__).resolve().parent
OUT.mkdir(exist_ok=True)

from PIL import Image
import os
MAXPX = 2800 if os.environ.get('HIRES') else 1400
JPGDIR = 'jpg2800' if os.environ.get('HIRES') else 'jpg'
def trim(im):
    from PIL import ImageStat
    g = im.convert('L'); w, h = g.size; box = [0, 0, w, h]
    def strip(x0, y0, x1, y1):
        st = ImageStat.Stat(g.crop((x0, y0, x1, y1))); return st.mean[0], st.stddev[0]
    for side in range(4):
        for k in range(10):
            if side == 0: a = strip(0, k, w, k + 1); b = strip(0, 14, w, 15)
            if side == 1: a = strip(0, h - 1 - k, w, h - k); b = strip(0, h - 15, w, h - 14)
            if side == 2: a = strip(k, 0, k + 1, h); b = strip(14, 0, 15, h)
            if side == 3: a = strip(w - 1 - k, 0, w - k, h); b = strip(w - 15, 0, w - 14, h)
            if a[1] < 8 and abs(a[0] - b[0]) > 25: continue
            break
        if k: [box.__setitem__(1, k), box.__setitem__(3, h - k), box.__setitem__(0, k), box.__setitem__(2, w - k)][side]
    return im.crop(tuple(box)) if box != [0, 0, w, h] else im
def u(p):
    dst = OUT / JPGDIR / (p.replace('/', '_').rsplit('.', 1)[0] + '.jpg')
    if not dst.exists():
        dst.parent.mkdir(exist_ok=True)
        im = Image.open(IMG / p).convert('RGB'); im = trim(im); im.thumbnail((MAXPX, MAXPX), Image.LANCZOS)
        im.save(dst, quality=84, optimize=True, progressive=True)
    return dst.as_uri()

CASES = [
 dict(k='whizzle', name='Whizzle', acc='#5B49F6', url='dsgndm.com/case-whizzle.html', proto='dsgndm.com/case-whizzle.html',
      img=['whizzle/whizzle26-cover-1600.webp', 'whizzle/whizzle26-web-1600.webp'],
      gal=[('wzbrand', []),
           ('hero', ['../../video/whizzle/wz-landing.jpg']),
           ('phones', ['../../../proto/whizzle/shots/feed-light.webp', '../../../proto/whizzle/shots/deal-light.webp', '../../../proto/whizzle/shots/ask-light.webp', '../../../proto/whizzle/shots/brands-light.webp', '../../../proto/whizzle/shots/alert-light.webp'])],
      en=dict(cat='Branding · Product · UX', lede='Brand, product and UX for a deals app based in Amsterdam, from 2023 to 2024. It started as a logo redesign and became a partnership covering brand, product, design system and marketing. Rebuilt in 2026 as a prototype you can use.',
              stats=[('2yr', 'Owning design, brand and product UX'), ('~350', 'of ~400 early viewers responded positively'), ('Partner', 'Promoted from freelancer to core team')],
              meta=[('Client', 'Whizzle, Amsterdam'), ('Role', 'Lead Product & Brand Designer, partner'), ('Timeline', '2023 to 2024, revisited in 2026'), ('Tools', 'Figma, Illustrator, Affinity, Miro, Magnific AI, Claude')], live='Try the app'),
      es=dict(cat='Branding · Producto · UX', lede='Marca, producto y UX para una app de ofertas de Ámsterdam, de 2023 a 2024. Empezó como un rediseño de logo y acabó siendo una colaboración que cubría marca, producto, sistema de diseño y marketing. Rehecha en 2026 como un prototipo que puedes usar.',
              stats=[('2 años', 'Llevando el diseño, la marca y la UX del producto'), ('~350', 'de ~400 primeros usuarios respondieron bien'), ('Socio', 'De freelance a parte del equipo')],
              meta=[('Cliente', 'Whizzle, Ámsterdam'), ('Rol', 'Lead Product & Brand Designer, socio'), ('Fechas', '2023 a 2024, revisado en 2026'), ('Herramientas', 'Figma, Illustrator, Affinity, Miro, Magnific AI, Claude')], live='Prueba la app')),
 dict(k='ayucell', name='Ayucell', acc='#B79B83', url='dsgndm.com/case-ayucell.html',
      img=['ayucell/ayucell26-h1-1600.webp', 'ayucell/v2/bb-campaign.webp'],
      gal=[('g6', ['ayucell/v2/bb/p%02d.webp' % i for i in (7, 10, 28, 31, 25, 40)]),
           ('g4', ['ayucell/v2/bb-brochure.webp', 'ayucell/v2/bb-digital.webp', 'ayucell/v2/bb-ppt.webp', 'ayucell/v2/app-emailing.webp'])],
      en=dict(cat='Branding · Brand book · Campaign', lede='Ayucell came to me with a logo and a few product photos. Purpose, voice, colour, imagery and a 48-page brand book: I defined everything else from scratch, for a skincare client in California, nine hours away.',
              stats=[('48', 'Page brand book delivered'), ('9h', 'Time difference, Spain to California'), ('1', 'Voice and tone for every channel')],
              meta=[('Client', 'Ayucell, California (US)'), ('Role', 'Brand & Graphic Designer'), ('Year', '2024, revisited later'), ('Tools', 'Affinity Publisher, Illustrator, Freepik AI')]),
      es=dict(cat='Branding · Manual de marca · Campaña', lede='Ayucell llegó con un logo y unas fotos de producto. Propósito, voz, color, imagen y un manual de 48 páginas: todo lo demás lo definí desde cero, para una marca de cosmética de California, a nueve horas de distancia.',
              stats=[('48', 'Páginas de manual de marca'), ('9 h', 'De diferencia horaria, de España a California'), ('1', 'Voz y tono para todos los canales')],
              meta=[('Cliente', 'Ayucell, California (EE. UU.)'), ('Rol', 'Diseñador de marca y gráfico'), ('Año', '2024, revisado después'), ('Herramientas', 'Affinity Publisher, Illustrator, Freepik AI')])),
 dict(k='robotyard', name='RobotYard', acc='#182D41', url='dsgndm.com/case-robotyard.html',
      img=['robotyard/robotyard26c-cover-1600.webp', ['robotyard/v2/m-home.webp', 'robotyard/v2/m-shop.webp', 'robotyard/v2/m-lot.webp']],
      gal=[('cap', ('ry-anat', ['ry-anat'], 'full')), ('cap', ('ry-icon', ['ry-cmp', 'ry-use'], 'split')), ('cap', ('ry-vers', ['ry-vers'], 'split')),
           ('g4', ['robotyard/v2/site-home.webp', 'robotyard/v2/site-shop.webp', 'robotyard/v2/site-lot.webp', 'robotyard/v2/site-sell.webp'])],
      en=dict(cat='Branding · Logo · E-commerce', lede='A marketplace for people who buy and sell old cameras and computers. I designed it end to end: research, strategy, a logo with a robot hiding between the t and the Y, identity, guidelines and the store, rebuilt in 2026 as a working shop.',
              stats=[('11', 'Pages of brand guidelines'), ('12', 'Lots in the working store'), ('1', 'Robot hidden in the logo')],
              meta=[('Client', 'RobotYard'), ('Role', 'Brand and web designer'), ('Timeline', '2019 to 2021, store revisited in 2026'), ('Tools', 'Affinity Designer, Illustrator, Figma')], live='Try the store'),
      es=dict(cat='Branding · Logo · E-commerce', lede='Un marketplace para quien compra y vende cámaras y ordenadores antiguos. Lo diseñé de principio a fin: investigación, estrategia, un logo con un robot escondido entre la t y la Y, identidad, guía de marca y la tienda, reconstruida en 2026 como una tienda que funciona.',
              stats=[('11', 'Páginas de guía de marca'), ('12', 'Lotes en la tienda funcionando'), ('1', 'Robot escondido en el logo')],
              meta=[('Cliente', 'RobotYard'), ('Rol', 'Diseñador de marca y web'), ('Periodo', '2019 a 2021, tienda revisada en 2026'), ('Herramientas', 'Affinity Designer, Illustrator, Figma')], live='Prueba la tienda')),
 dict(k='maplab', name='MapLab.world', acc='#112330', url='dsgndm.com/case-maplab.html',
      img=['maplab/maplab26-cover-1600.webp', str(OUT / 'web' / 'mlw-hero.jpg')],
      gal=[('cap', ('ml-hist', ['ml-hist'], 'split')), ('cap', ('ml-anat', ['ml-anat'], 'full')), ('cap', ('ml-vers', ['ml-vers'], 'split')), ('cap', ('ml-guide', ['ml-pal', 'ml-type'], 'full')),
           ('cap', ('ml-web', [str(OUT / 'web' / 'mlw-hero.jpg'), str(OUT / 'web' / 'mlw-demo.jpg'), str(OUT / 'web' / 'mlw-explore.jpg'), str(OUT / 'web' / 'mlw-share.jpg')], 'grid')), ('cap', ('ml-live', ['ml-phones'], 'split'))],
      en=dict(cat='Branding · Logo · Web', lede='MapLab.world helps companies read their location and movement data as interactive maps. I rebranded its logo, from three stacked hexagons to one, built the identity around it and designed the website, rebuilt in 2026 with live maps of New York.',
              stats=[('4', 'Logo directions explored before the final'), ('6', 'Colours in the brand palette'), ('1', 'Live map of New York')],
              meta=[('Client', 'MapLab.world'), ('Role', 'Brand and Web Designer'), ('Timeline', 'Nov to Dec 2022, revisited in 2026'), ('Tools', 'Affinity Designer, Illustrator, Figma, Miro, Claude')], live='Try the website'),
      es=dict(cat='Branding · Logo · Web', lede='MapLab.world ayuda a las empresas a leer sus datos de ubicación y movimiento como mapas interactivos. Rediseñé su logo, de tres hexágonos apilados a uno, construí la identidad a su alrededor y diseñé la web, reconstruida en 2026 con mapas en vivo de Nueva York.',
              stats=[('4', 'Caminos de logo antes del definitivo'), ('6', 'Colores en la paleta de marca'), ('1', 'Mapa en vivo de Nueva York')],
              meta=[('Cliente', 'MapLab.world'), ('Rol', 'Diseñador de marca y web'), ('Fechas', 'Nov a dic 2022, revisado en 2026'), ('Herramientas', 'Affinity Designer, Illustrator, Figma, Miro, Claude')], live='Prueba la web')),
]

CSS = f'''
@font-face{{font-family:A;src:url("{(SITE/'assets/fonts/archivo-wdth.woff2').as_uri()}") format("woff2");font-weight:100 900;font-stretch:62% 125%}}
@page{{size:1440px 810px;margin:0}}
*{{box-sizing:border-box}}
html,body{{margin:0;font-family:A,sans-serif;color:#1F2236;-webkit-print-color-adjust:exact;print-color-adjust:exact}}
.pg{{width:1440px;height:810px;position:relative;overflow:hidden;background:#F4F4F2;page-break-after:always;break-after:page}}
.l{{position:absolute;left:84px;top:70px;width:700px;bottom:70px;display:flex;flex-direction:column}}
.cat{{font-size:16px;color:#2337FF}}
h1{{margin:14px 0 0;font-weight:300;font-size:100px;line-height:1;letter-spacing:-.035em;white-space:nowrap}}
.lede{{margin:26px 0 0;font-size:19px;line-height:1.55;color:#3E4258;max-width:640px}}
.st{{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:30px;max-width:700px}}
.st div{{background:#fff;border-radius:16px;padding:18px 18px 20px}}
.st b{{display:block;font-weight:300;font-size:32px;color:#2337FF;letter-spacing:-.02em}}
.st span{{display:block;margin-top:6px;font-size:12.5px;line-height:1.45;color:#5D6088}}
.meta{{margin-top:auto;display:grid;grid-template-columns:1fr 1fr;gap:14px 40px;max-width:700px}}
.meta dt{{font-size:12.5px;color:#5D6088}}
.meta dd{{margin:3px 0 0;font-size:16px}}
.live{{display:inline-flex;margin-top:18px;font-size:14px;color:#2337FF;text-decoration:none}}
.ft{{position:absolute;left:84px;right:84px;bottom:28px;display:grid;grid-template-columns:1fr 1fr 1fr;font-size:12px;color:#5F6173}}
.ft span:nth-child(2){{text-align:center}}.ft span:last-child{{text-align:right}}
.r{{position:absolute;right:84px;top:90px;width:520px;display:grid;gap:16px}}
.r .im{{border-radius:18px;overflow:hidden;aspect-ratio:16/9}}
.r .im img{{width:100%;height:100%;object-fit:cover;display:block}}
.r .im.ph3{{aspect-ratio:auto;height:330px;display:grid;grid-template-columns:repeat(3,1fr);gap:14px;border-radius:0;overflow:visible}}.r .im.ph3 img{{border-radius:18px;object-position:top;box-shadow:0 14px 30px -16px rgba(31,34,54,.3)}}

.gal{{position:absolute;left:84px;right:84px;top:60px;bottom:70px;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-rows:minmax(0,1fr) minmax(0,1fr);gap:18px}}
.gal div{{position:relative}}
.gal.g4 div{{border-radius:18px;overflow:hidden}}.gal.g4 img{{position:static;transform:none;width:100%;height:100%;max-width:none;max-height:none;object-fit:cover;object-position:top;border-radius:0}}
.sy{{position:absolute;left:84px;right:84px;top:70px;bottom:80px;display:flex;flex-direction:column}}
.sy h2{{margin:14px 0 0;font-weight:300;font-size:72px;line-height:1.04;letter-spacing:-.035em;max-width:1150px;text-wrap:balance}}
.sy .bl{{margin-top:auto;display:grid;grid-template-columns:repeat(3,1fr);gap:44px 60px}}
.sy h3{{margin:0;font-weight:500;font-size:20px;color:#2337FF}}
.sy p{{margin:10px 0 0;font-size:17.5px;line-height:1.55;color:#3E4258}}
.gal.g6{{grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:auto auto;align-content:center;gap:22px}}
.gal.g6 div{{aspect-ratio:1600/882}}.gal.g6 img{{width:100%;height:100%;object-fit:cover;border-radius:12px;box-shadow:0 14px 34px -16px rgba(31,34,54,.28)}}
.gal.hero{{grid-template-columns:1fr;grid-template-rows:1fr}}
.gal.brand{{grid-template-rows:minmax(0,1fr) minmax(0,2.4fr);gap:26px}}.gal.brand div:nth-child(3){{grid-column:1/3}}
.gal.brand div:nth-child(-n+2) img{{max-width:88%;max-height:80%}}
.gal.phones{{display:flex;justify-content:center;align-items:center;gap:22px}}.gal.phones div{{flex:1 1 0;max-width:236px}}
.gal.phones img{{position:static;transform:none;width:100%;height:auto;border-radius:24px;box-shadow:0 18px 40px -22px rgba(31,34,54,.35)}}
.gal img{{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);max-width:100%;max-height:100%;border-radius:16px;display:block}}
'''

def page(c, lang, n):
    t = c[lang]
    stats = ''.join(f'<div><b>{html.escape(a)}</b><span>{html.escape(b)}</span></div>' for a, b in t['stats'])
    meta = ''.join(f'<div><dt>{html.escape(a)}</dt><dd>{html.escape(b)}</dd></div>' for a, b in t['meta'])
    url = ('https://' + c['url']).replace('dsgndm.com/', 'dsgndm.com/es/') if lang == 'es' else 'https://' + c['url']
    live = f'<a class="live" href="{url}">{html.escape(t.get("live", "See the case" if lang == "en" else "Ver el caso"))} → {url.replace("https://", "")}</a>'
    ims = ''.join(f'<div class="im ph3">' + ''.join(f'<img src="{u(q)}">' for q in p) + '</div>' if isinstance(p, list) else f'<div class="im"><img src="{u(p)}"></div>' for p in c['img'])
    size = 100 if len(c['name']) < 10 else 84
    return f'''<section class="pg" style="--a:{c['acc']}"><div class="l"><div class="cat">{html.escape(t['cat'])}</div><h1 style="font-size:{size}px">{html.escape(c['name'])}</h1><p class="lede">{html.escape(t['lede'])}</p><div class="st">{stats}</div>{live}<dl class="meta">{meta}</dl></div><div class="r">{ims}</div><div class="ft"><span>Diego Moreno · dsgn·dm</span><span>{html.escape(c['name'])}</span><span>{'Page' if lang == 'en' else 'Pág.'} {n:02d}</span></div></section>'''

from stories import STORY
import wzbrand, capages
def spage(c, lang, n):
    t = STORY[c['k']][lang]
    bl = ''.join(f'<div><h3>{html.escape(a)}</h3><p>{html.escape(b)}</p></div>' for a, b in t['b'])
    return f'''<section class="pg"><div class="sy"><div class="cat">{html.escape(t['lab'])}</div><h2>{html.escape(t['h'])}</h2><div class="bl">{bl}</div></div><div class="ft"><span>Diego Moreno · dsgn·dm</span><span>{html.escape(c['name'])}</span><span>{'Page' if lang == 'en' else 'Pág.'} {n:02d}</span></div></section>'''

def gpage(c, lang, n, kind, ims):
    g = ''.join(f'<div><img src="{u(p)}"></div>' for p in ims)
    return f'''<section class="pg"><div class="gal {kind}">{g}</div><div class="ft"><span>Diego Moreno · dsgn·dm</span><span>{html.escape(c['name'])}</span><span>{'Page' if lang == 'en' else 'Pág.'} {n:02d}</span></div></section>'''

async def build(lang):
    pages, n = [], 4
    for c in CASES:
        pages.append(page(c, lang, n)); n += 1
        if c['k'] in STORY:
            pages.append(spage(c, lang, n)); n += 1
        for kind, ims in c.get('gal', []):
            if kind == 'cap':
                foot = lambda k, c=c: f'<div class="ft"><span>Diego Moreno · dsgn·dm</span><span>{c["name"]}</span><span>{"Page" if lang == "en" else "Pág."} {k:02d}</span></div>'
                key, ims2, lay = ims
                pages.append(capages.page(key, lang, ims2, lay, foot, n)); n += 1; continue
            if kind == 'wzbrand':
                foot = lambda k, c=c: f'<div class="ft"><span>Diego Moreno · dsgn·dm</span><span>{c["name"]}</span><span>{"Page" if lang == "en" else "Pág."} {k:02d}</span></div>'
                pages += wzbrand.pages(lang, u, foot, n); n += 2; continue
            pages.append(gpage(c, lang, n, kind, ims)); n += 1
    doc = f'<!DOCTYPE html><html lang="{lang}"><head><meta charset="utf-8"><style>{CSS}{wzbrand.CSS}{capages.CSS}</style></head><body>{"".join(pages)}</body></html>'
    hp = OUT / f'cases-{lang}.html'; hp.write_text(doc)
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1440, 'height': 810})
        await pg.goto(hp.as_uri()); await pg.wait_for_timeout(1500)
        await pg.pdf(path=str(OUT / f'cases-{lang}.pdf'), width='1440px', height='810px', print_background=True)
        if '--png' in sys.argv:
            for i in range(len(pages)):
                await pg.set_viewport_size({'width': 1440, 'height': 810})
                await pg.evaluate(f'window.scrollTo(0,{i*810})'); await pg.screenshot(path=str(OUT / f'prev-{lang}-{i+4:02d}.png'))
        tail = n
        lab = 'Page' if lang == 'en' else 'Pág.'
        ovh = '<!DOCTYPE html><html><head><style>@font-face{font-family:A;src:url("%s") format("woff2");font-weight:100 900;font-stretch:62%% 125%%}@page{size:1440px 810px;margin:0}html,body{margin:0;background:transparent}.o{width:1440px;height:810px;position:relative;break-after:page}.o span{position:absolute;right:84px;bottom:28.5px;padding:0 0 0 30px;line-height:1.25;font:12px A,sans-serif}</style></head><body>' % (SITE/'assets/fonts/archivo-wdth.woff2').as_uri()
        names = ''.join(f'<li>{x}</li>' for x in ('Whizzle', 'Ayucell', 'RobotYard', 'MapLab.world'))
        ovh += f'<div class="o"><div style="position:absolute;left:870px;top:0;right:0;bottom:0;background:#1E33FF"></div><div style="position:absolute;left:960px;bottom:96px;font-family:A,sans-serif;color:#fff"><div style="font-size:13px;color:#C6CBFF">{'Selected work' if lang == 'en' else 'Trabajos seleccionados'}</div><ul style="list-style:none;margin:16px 0 0;padding:0;font-weight:300;font-size:44px;line-height:1.18;letter-spacing:-.02em">{names}</ul></div></div>'
        ovh += f'<div class="o"><span style="background:{'#fff' if lang == 'es' else '#F5F5F2'};color:#5F6173">{lab} {tail:02d}</span></div><div class="o"><span style="background:#1E33FF;color:#C6CBFF">{lab} {tail+1:02d}</span></div></body></html>'
        (OUT / 'ov.html').write_text(ovh)
        await pg.goto((OUT / 'ov.html').as_uri()); await pg.wait_for_timeout(500)
        await pg.pdf(path=str(OUT / f'ov-{lang}.pdf'), width='1440px', height='810px', print_background=True)
        await b.close()
    old = PdfReader(str(BASE / f'base-{lang}.pdf'))
    new = PdfReader(str(OUT / f'cases-{lang}.pdf'))
    w = PdfWriter()
    from pypdf import Transformation
    ov = PdfReader(str(OUT / f'ov-{lang}.pdf'))
    c0 = ov.pages[0]; c0.scale_by(4 / 3); p0 = old.pages[0]; p0.merge_page(c0); w.add_page(p0)
    for i in (1, 2): w.add_page(old.pages[i])
    for pgx in new.pages:
        pgx.scale_by(4 / 3); pgx.mediabox.upper_right = (1440, 810); w.add_page(pgx)
    for j, i in enumerate((3, 4)):
        o = ov.pages[j + 1]; o.scale_by(4 / 3)
        pg2 = old.pages[i]; pg2.merge_page(o); w.add_page(pg2)
    w.add_metadata({'/Title': 'Diego Moreno · Portfolio', '/Author': 'Diego Moreno'})
    if not os.environ.get('HIRES'):
        with open(SITE / f'assets/portfolio-diego-moreno-{lang}.pdf', 'wb') as f: w.write(f)
    print(lang, len(new.pages) + 5, 'pages')

for lang in ('en', 'es'):
    asyncio.run(build(lang))
