# In the Stands — site code

Custom code for [inthestands.co](https://www.inthestands.co) (Webflow), served via jsDelivr.

## league-landing/

List view + map view for the league landing pages (`/mls`, `/mlb`, `/nwsl`).

- `league-landing.js` / `league-landing.css` — the feature. D3 and the map shapes load only when someone opens the map.
- `photos.json` — stadium photos per team slug (from the Stadium Images CMS collection).
- `test-*.html` — local test pages that mimic the Webflow markup. Run `python3 -m http.server -d league-landing` and open `/test-mls.html`.

### Webflow setup (per league page)

1. **Collection List Wrapper** → custom attribute `data-its-league` = `MLS` / `MLB` / `NWSL`.
2. **Collection Item** → custom attributes bound to Overview CMS fields:
   `data-its-team` (Team Name with City), `data-its-slug` (Slug), `data-its-stadium` (Ballpark/Field),
   `data-its-city` (City), `data-its-opened` (Opened), `data-its-division` (Division),
   `data-its-lat` (Latitude), `data-its-lng` (Longitude).
3. Page settings → custom code (before `</body>`):

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/natrost/inthestands@ea546b6384559d58ec4d8630ac0136ebc2a4567d/league-landing/league-landing.css">
<script src="https://cdn.jsdelivr.net/gh/natrost/inthestands@ea546b6384559d58ec4d8630ac0136ebc2a4567d/league-landing/league-landing.js" defer></script>
```

The original CMS list stays in the HTML (SEO, no-JS fallback) and is hidden by the script.
Add `#map` to the URL to open straight to the map.

### Releasing a change

Commit and push, then put the new commit hash (`git rev-parse HEAD`) in the Webflow custom code URLs.
Pin by commit hash: jsDelivr caches each hash forever, and it can take a long time to notice new tags.

## Photo transition into the overview page

Clicking a team flies its on-screen photos (hover preview, touch strip, or map card) into the
matching slides of the overview carousel, using cross-document View Transitions (Chrome/Edge 126+,
Safari 18.2+; other browsers just navigate). `league-landing.js` names the photos on `pageswap`;
`overview-transition.js` names the matching slides on `pagereveal`.

Site-wide head code (first thing in the block) loads the receiver only on /overview/ pages when a hand-off is waiting:
```html
<script>(function(){try{if(!/^\/overview\//.test(location.pathname)||!sessionStorage.getItem('its-vt'))return;document.write('<link rel="expect" href="#its-vt-end" blocking="render"><script src="https://cdn.jsdelivr.net/gh/natrost/inthestands@<commit>/league-landing/overview-transition.js"><\/script>')}catch(e){}})()</script>
```

`scripts/build-photos.py` rebuilds `photos.json` in carousel order (run it after changing stadium images).
