"""Rebuild league-landing/photos.json in the same order as each overview page's carousel.

The overview carousel starts centered on its first image, with the next ones to its right.
Keeping that order lets the landing hover photos fly straight into matching slides.
Usage: python3 scripts/build-photos.py [base-url]   (default: the webflow.io staging site)
"""
import json, re, sys, urllib.request, concurrent.futures as cf, pathlib

BASE = (sys.argv[1] if len(sys.argv) > 1 else 'https://inthestands.webflow.io').rstrip('/')
PATH = pathlib.Path(__file__).resolve().parent.parent / 'league-landing' / 'photos.json'
old = json.loads(PATH.read_text())

def carousel(slug):
    html = urllib.request.urlopen(f'{BASE}/overview/{slug}', timeout=30).read().decode('utf-8', 'replace')
    i = html.find('swiper feature')
    if i < 0: return []
    block = html[i:]
    urls, seen = [], set()
    for m in re.finditer(r'<img src="([^"]+)"[^>]*class="hero26_slide_img"', block):
        u = m.group(1); aid = u.rsplit('/', 1)[-1].split('_')[0]
        if aid not in seen: seen.add(aid); urls.append(u)
    return urls

with cf.ThreadPoolExecutor(8) as ex:
    res = dict(zip(old, ex.map(carousel, old)))
out = {}
for slug, prev in old.items():
    new = res[slug][:5]
    out[slug] = new or prev
    print(f'{slug:32} {"carousel" if new else "kept    "} {len(out[slug])}')
PATH.write_text(json.dumps(out, indent=1) + '\n')
