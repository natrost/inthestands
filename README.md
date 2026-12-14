# In the Stands — site code

Custom code for [inthestands.co](https://www.inthestands.co) (Webflow), served via jsDelivr.

## league-landing/

List view + map view for the league landing pages (`/mls`, `/mlb`, `/nwsl`).

- `league-landing.js` / `league-landing.css` — the feature. D3 and the map shapes load only when someone opens the map.
- `photos.json` — stadium photos per team slug (from the Stadium Images CMS collection).
- `colors.json` — each team's "Team Color #1" from the Overviews CMS, keyed by slug. The list uses it for the hovered team name and the map for each pin. Webflow can't bind a Color field to a custom attribute, so this is a copy: update it when a team colour changes in the CMS.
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

## guide/

Stadium guide pages (`/overview/*`, the Overviews CMS template).

- `guide.css` — page styles. Loaded from the template's **head** custom code (last line), so it applies before the page paints.
- `guide.js` — page scripts. Loaded from the "ov26 page code" HtmlEmbed on the template with a plain `<script src>` (no `defer`):
  the "More" group has to be built while the page is read, before Webflow's own script runs.

Template head custom code (last line):

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/natrost/inthestands@COMMIT/guide/guide.css">
```

"ov26 page code" HtmlEmbed:

```html
<script src="https://cdn.jsdelivr.net/gh/natrost/inthestands@COMMIT/guide/guide.js"></script>
```

The template's other head and footer custom code (Places map, subnav, Other Ballparks, photo credits) is still in Webflow.

## home/

Homepage (`/`).

- `home.css` — loaded from Home's head custom code (last line).
- `markup.html` — a copy of the page markup. The markup itself stays in the HtmlEmbed on Home (Webflow needs it in the page);
  edit it there and update this copy.
- `home.js` — loaded at the end of that HtmlEmbed with a plain `<script src>`, after the markup.

### Releasing a change

Commit and push, then put the new commit hash (`git rev-parse HEAD`) in the Webflow custom code URLs, then publish to the
webflow.io staging site first and check it there before publishing to inthestands.co.
Pin by commit hash: jsDelivr caches each hash forever, and it can take a long time to notice new tags.

`scripts/build-photos.py` rebuilds `photos.json` in the same order as each overview carousel (run it after changing stadium images).
