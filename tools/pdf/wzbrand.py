import html
from pathlib import Path
D = Path(__file__).parent
SYM = (D/'wz-logo.svg').read_text() + (D/'wz-wic.svg').read_text()
T = dict(
 en=dict(lab='Brand', h='From a laptop and a cart to a W with sparkles.', p='It started as a spaced-out wordmark with a laptop and a cart. In 2023 I gave it a green stroke and a bolt. In 2024, a W whose negative space carries the sparkles, with "Slimmer shoppen": smart shopping, in Dutch.',
   evo=[('Before', 'The starting logo'), ('2023', 'First restyle'), ('2024', 'Final identity')],
   ilab='The icon', ih='A W that carries its own sparkle.', ip='The cut in the W becomes the sparkles. It holds up from a favicon to an app icon, on violet, indigo or orange.',
   pal='Violet and indigo, with an orange accent.', typ='Satoshi for headlines, Inter for the interface.'),
 es=dict(lab='Marca', h='De un portátil con carrito a una W con destellos.', p='Empezó como un logo de letras separadas con un portátil y un carrito. En 2023 le di un trazo verde y un rayo. En 2024, una W cuyo espacio negativo lleva los destellos, con "Slimmer shoppen": comprar con cabeza, en holandés.',
   evo=[('Antes', 'El logo de partida'), ('2023', 'Primer restyling'), ('2024', 'Identidad final')],
   ilab='El icono', ih='Una W que lleva su propio destello.', ip='El corte de la W se convierte en los destellos. Funciona desde un favicon hasta el icono de la app, sobre violeta, índigo o naranja.',
   pal='Violeta e índigo, con un acento naranja.', typ='Satoshi para titulares, Inter para la interfaz.'))
PAL = [('Majorelle Blue', '#5B49F6'), ('Indigo', '#283069'), ('Lavender Blue', '#D7D4F9'), ('Smashed Pumpkin', '#FF6B35'), ('Deep Dumpling', '#954224'), ('Cultured', '#F8F6F5')]
CSS = '''
.wb .hd{position:absolute;left:84px;right:84px;top:70px;display:grid;grid-template-columns:1.15fr 1fr;gap:80px;align-items:end}
.wb h2,.wi h2{margin:14px 0 0;font-weight:300;font-size:58px;line-height:1.04;letter-spacing:-.035em;text-wrap:balance}
.wb .hd p,.wi p.t{margin:0;font-size:18px;line-height:1.55;color:#3E4258}
.wb .ev{position:absolute;left:84px;right:84px;top:285px;display:grid;grid-template-columns:repeat(3,1fr);gap:20px}
.wb .tile{height:360px;border-radius:26px;display:grid;place-items:center;overflow:hidden}
.wb .tile img,.wb .tile svg{width:76%;height:auto;display:block}
.wb .e1 .tile{background:#fff}.wb .e1 img{width:68%;filter:grayscale(1)}
.wb .e2 .tile{background:#0C178B}
.wb .e3 .tile{background:linear-gradient(150deg,#F1EFFF,#E2DEFF)}.wb .e3 use{--lv:#5B49F6;--ink:#283069}
.wb figure{margin:0}.wb figcaption{display:flex;align-items:baseline;gap:14px;margin-top:14px;font-size:15px;color:#5F6173}
.wb figcaption b{font-weight:300;font-size:34px;letter-spacing:-.03em;color:#1F2236}.wb .e3 figcaption b{color:#5B49F6}
.wi .art{position:absolute;left:84px;top:60px;bottom:70px;width:620px;border-radius:30px;background:radial-gradient(120% 90% at 30% 20%,#7464FF,#5B49F6 45%,#3F2FD6);display:grid;place-items:center}
.wi .art svg{width:66%;height:auto;filter:drop-shadow(0 40px 60px rgba(10,8,50,.45))}.wi .art use{--ink:#fff;--lv:#D7D4F9}
.wi .apps{position:absolute;left:112px;bottom:98px;display:flex;gap:12px}
.wi .apps span{width:58px;height:58px;border-radius:24%;background:var(--b);display:grid;place-items:center;box-shadow:0 14px 28px -14px rgba(0,0,0,.6)}
.wi .apps svg{width:58%}.wi .apps use{--ink:var(--k,#fff);--lv:var(--l,#D7D4F9)}
.wi .r{position:absolute;left:760px;right:84px;top:70px;bottom:70px;display:flex;flex-direction:column}
.wi p.t{margin-top:20px}
.wi h3{margin:auto 0 16px;font-weight:400;font-size:20px}
.wi .pal{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.wi .sw{height:92px;border-radius:16px;background:var(--c);color:#fff;padding:14px 16px;display:flex;flex-direction:column;justify-content:flex-end;font-size:12px}
.wi .sw b{font-weight:500;font-size:14px}.wi .sw.lt{color:#1F2236;box-shadow:inset 0 0 0 1px rgba(31,34,54,.08)}
.wi .ty{margin-top:22px;display:flex;align-items:baseline;gap:18px;font-size:14px;white-space:nowrap;color:#3E4258}.wi .ty b{font-weight:700;font-size:40px;letter-spacing:-.03em;color:#1F2236}.wi .ty i{font-style:normal;font-weight:300;font-size:40px;letter-spacing:-.03em;color:#1F2236}
'''
def pages(lang, uimg, foot, n):
    t = T[lang]
    ev = ''.join(f'<figure class="e{i+1}"><div class="tile">{x}</div><figcaption><b>{html.escape(a)}</b>{html.escape(b)}</figcaption></figure>' for i, ((a, b), x) in enumerate(zip(t['evo'], [f'<img src="{uimg("whizzle/whizzle26-evo1.webp")}">', f'<img src="{uimg("whizzle/whizzle26-evo2.webp")}">', '<svg viewBox="0 0 230 74"><use href="#wz-logo"/></svg>'])))
    p1 = f'<section class="pg wb"><svg width="0" height="0" style="position:absolute">{SYM}</svg><div class="hd"><div><div class="cat">{t["lab"]}</div><h2>{html.escape(t["h"])}</h2></div><p>{html.escape(t["p"])}</p></div><div class="ev">{ev}</div>{foot(n)}</section>'
    apps = ''.join(f'<span style="{s}"><svg viewBox="0 0 100 90"><use href="#wz-wic"/></svg></span>' for s in ['--b:#283069', '--b:#FF6B35', '--b:#fff;--l:#5B49F6;--k:#283069', '--b:#000;--l:#8C7CFF'])
    pal = ''.join(f'<div class="sw{" lt" if c in ("#D7D4F9", "#F8F6F5") else ""}" style="--c:{c}"><b>{a}</b>{c}</div>' for a, c in PAL)
    p2 = f'<section class="pg wi"><div class="art"><svg viewBox="0 0 100 90"><use href="#wz-wic"/></svg></div><div class="apps">{apps}</div><div class="r"><div class="cat">{t["ilab"]}</div><h2>{html.escape(t["ih"])}</h2><p class="t">{html.escape(t["ip"])}</p><h3>{html.escape(t["pal"])}</h3><div class="pal">{pal}</div><div class="ty"><b>Satoshi</b><i>Inter</i><span>{html.escape(t["typ"])}</span></div></div>{foot(n+1)}</section>'
    return [p1, p2]
