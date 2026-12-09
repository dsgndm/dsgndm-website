"""Capture the case-page blocks and the MapLab prototype screens used by gen.py.
Serve the repo first:  python3 -m http.server 8766  (from the repo root)
Then:                  python3 tools/pdf/capture.py [base_url]"""
import asyncio, sys
from pathlib import Path
from PIL import Image
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8766'
OUT = Path(__file__).resolve().parent / 'build'
CAP, WEB = OUT / 'cap', OUT / 'web'
PAPER = (0xF4, 0xF4, 0xF2, 255)
JOBS = {
    'case-robotyard.html': [('.ry-anat .pair', 'ry-anat'), ('.ry-icon .cmp', 'ry-cmp'), ('.ry-icon .use', 'ry-use'), ('.ry-vers .vgrid', 'ry-vers')],
    'case-maplab.html': [('.ml-hist .hgrid', 'ml-hist'), ('.ml-anat .pair', 'ml-anat'), ('.ml-vers .vgrid', 'ml-vers'), ('.ml-guide .pal', 'ml-pal'),
                         ('.ml-guide .type', 'ml-type'), ('.ml-web .dz', 'ml-dz'), ('.ml-web .phones', 'ml-phones')],
}
SHOTS = [('hero', 0, 900), ('demo', 1507, 775), ('explore', 2282, 775), ('share', 3057, 775)]


def to_jpg(png, jpg, flat=True):
    im = Image.open(png).convert('RGBA')
    if flat:
        bg = Image.new('RGBA', im.size, PAPER); bg.alpha_composite(im); im = bg
    im = im.convert('RGB'); im.thumbnail((2800, 2800)); im.save(jpg, quality=86, optimize=True, progressive=True)
    png.unlink()


async def main():
    CAP.mkdir(parents=True, exist_ok=True); WEB.mkdir(parents=True, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for lang in ('en', 'es'):
            for url, jobs in JOBS.items():
                pg = await b.new_page(viewport={'width': 1440, 'height': 900}, device_scale_factor=2)
                await pg.goto(f'{BASE}/{"es/" if lang == "es" else ""}{url}'); await pg.wait_for_timeout(1200)
                await pg.add_style_tag(content='.reveal,.rv{opacity:1!important;transform:none!important;transition:none!important} header,.hdr,nav{display:none!important} html,body,main,section{background:transparent!important}')
                for sel, name in jobs:
                    el = pg.locator(sel).first; await el.scroll_into_view_if_needed(); await pg.wait_for_timeout(1500)
                    png = CAP / f'{name}-{lang}.png'
                    await el.screenshot(path=str(png), omit_background=True); to_jpg(png, CAP / f'{name}-{lang}.jpg')
                await pg.close()
        # MapLab prototype (English only)
        pg = await b.new_page(viewport={'width': 1440, 'height': 900}, device_scale_factor=2)
        await pg.goto(f'{BASE}/proto/maplab/'); await pg.wait_for_timeout(4000)
        for name, y, h in SHOTS:
            await pg.evaluate(f'window.scrollTo(0,{y})')
            await pg.add_style_tag(content='#hd{opacity:' + ('1' if y == 0 else '0') + '!important}')
            await pg.wait_for_timeout(2500)
            png = WEB / f'mlw-{name}.png'
            await pg.screenshot(path=str(png), clip={'x': 0, 'y': y, 'width': 1440, 'height': h}, full_page=True)
            to_jpg(png, WEB / f'mlw-{name}.jpg', flat=False)
        await b.close()

asyncio.run(main())
