"""Browser test against a synthetic mock of the museum API (the real API is not needed).
Run: python3 -m http.server 8123 &  then  python3 test/e2e.py [outdir]
"""
import json, random, re, sys, urllib.parse
from playwright.sync_api import sync_playwright

OUT = sys.argv[1] if len(sys.argv) > 1 else '.'
random.seed(7)
RECS = []
for i in range(1500):
    y = random.randint(1400, 1899)
    blue = y > 1706 and random.random() < 0.25
    h = random.randint(205, 235) if blue else random.choice([20, 30, 40, 25, 50, 100, 350, 10, 200])
    RECS.append({'id': 1000 + i, 'title': f'Mock painting {i}', 'artist_display': 'Mock Artist\nBorn nowhere', 'date_display': str(y),
                 'date_start': y - 2, 'date_end': y + 2, 'place_of_origin': random.choice(['France', 'Italy', 'United States', 'Netherlands']),
                 'medium_display': 'Oil on canvas', 'image_id': f'img{i}', 'artwork_type_title': 'Painting', 'is_public_domain': True,
                 'color': {'h': h, 's': random.randint(15, 80), 'l': random.randint(15, 75), 'percentage': .1, 'population': 100}})

def api(route):
    url = route.request.url
    q = urllib.parse.urlparse(url).query
    params = urllib.parse.parse_qs(q)
    page = json.loads(params['params'][0])['page'] if 'params' in params else int(params.get('page', ['1'])[0])
    data = RECS[(page - 1) * 100: page * 100]
    body = {'pagination': {'total': len(RECS), 'limit': 100, 'total_pages': 15, 'current_page': page}, 'data': data,
            'config': {'iiif_url': 'https://www.artic.edu/iiif/2'}}
    route.fulfill(status=200, content_type='application/json', headers={'access-control-allow-origin': '*'}, body=json.dumps(body))

def img(route):
    m = re.search(r'img(\d+)', route.request.url); n = int(m.group(1)) if m else 0
    route.fulfill(status=200, content_type='image/svg+xml', body=f'<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="hsl({n*37%360},40%,50%)"/></svg>')

fails = []
def check(name, ok):
    print(('PASS ' if ok else 'FAIL ') + name)
    if not ok: fails.append(name)

with sync_playwright() as p:
    b = p.chromium.launch()
    for tag, vp in (('desktop', {'width': 1100, 'height': 900}), ('phone', {'width': 390, 'height': 844})):
        ctx = b.new_context(viewport=vp, device_scale_factor=1)
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.route('https://api.artic.edu/**', api); pg.route('https://www.artic.edu/iiif/**', img)
        pg.goto('http://localhost:8123/index.html')
        pg.wait_for_function("document.getElementById('loadStatus').textContent.startsWith('Done')", timeout=60000)
        check(f'{tag}: loaded all', '1500' in pg.inner_text('#loadStatus'))
        check(f'{tag}: no horizontal scroll', pg.evaluate('document.documentElement.scrollWidth <= innerWidth'))
        check(f'{tag}: gallery has cards', pg.locator('#gallery figure').count() == 48)
        # brush a range on the scatter chart
        box = pg.locator('#scatterCv'); box.scroll_into_view_if_needed(); bb = box.bounding_box()
        pg.mouse.move(bb['x'] + bb['width'] * .5, bb['y'] + 100); pg.mouse.down(); pg.mouse.move(bb['x'] + bb['width'] * .7, bb['y'] + 100, steps=5); pg.mouse.up()
        check(f'{tag}: range selected', 'Selected' in pg.inner_text('#rangeInfo'))
        pg.locator('#btnResetRange').click()
        check(f'{tag}: range cleared', 'Showing all' in pg.inner_text('#rangeInfo'))
        pg.locator('#famChips button').nth(6).click(); check(f'{tag}: color filter', 'match' in pg.inner_text('#browseCount'))
        pg.locator('#famChips button').nth(6).click()
        pg.locator('#gallery .gcard').first.click(); check(f'{tag}: lightbox opens', pg.locator('#lb').evaluate('d => d.open'))
        pg.locator('#lbClose').click()
        pg.select_option('#pigSel', 'prussian'); pg.wait_for_timeout(900)
        txt = pg.inner_text('#testOut'); check(f'{tag}: test output', 'paintings before' in txt)
        shots = {'hero': 'header', 'stripes': '#stripes', 'dots': '#dots', 'browse': '#browse', 'shares': '#shares', 'test': '#test', 'caveats': '#caveats'}
        for k, sel in shots.items():
            e = pg.locator(sel); e.scroll_into_view_if_needed(); pg.wait_for_timeout(150); e.screenshot(path=f'{OUT}/{tag}_{k}.png')
        check(f'{tag}: no console/page errors', not errs)
        if errs: print(errs[:3])
        ctx.close()
    b.close()
print('FAILED:' if fails else 'ALL PASSED', fails)
