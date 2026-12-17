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

Stadium guide pages (`/overview/*`, the Overviews CMS template). All of the template's own code is here; Webflow only
loads it (plus Swiper from its CDN).

- `guide.css` — all the page styles. Last line of the template's **head** custom code, so it applies before the page paints.
- `guide.js` — scripts that run while the page is read. A plain `<script src>` (no `defer`) in the "ov26 page code"
  HtmlEmbed: the "More" group has to be built before Webflow's own script runs.
- `guide-end.js` — scripts that run at the very end of the page (Places map + list, features carousel, Other Ballparks,
  photo credits). In the template's **footer** custom code, right after the Swiper script it needs.

Template head custom code:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/swiper@11.2.10/swiper-bundle.min.css"/>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/natrost/inthestands@COMMIT/guide/guide.css">
```

"ov26 page code" HtmlEmbed:

```html
<script src="https://cdn.jsdelivr.net/gh/natrost/inthestands@COMMIT/guide/guide.js"></script>
```

Template footer custom code:

```html
<script src="https://cdn.jsdelivr.net/npm/swiper@11.2.10/swiper-bundle.min.js"></script>
<script src="https://cdn.jsdelivr.net/gh/natrost/inthestands@COMMIT/guide/guide-end.js"></script>
```

A few small style blocks still sit in other Webflow embeds on the template (nav, hero ticker, Essentials cards, upcoming games).

## home/

Edit Home → Home — Gameday guides in Webflow Designer. Keep editorial copy, links, images and section structure there. Update the featured guide photo, alt text, title, description and destination together. Preserve interaction IDs and classes.

- `markup.html` preserves the previous embed for rollback only. Do not paste it alongside the native page.
- `home.css` supplies responsive and interactive styling via the Home head. Check existing Webflow classes before adding overrides.
- `home.js` loads from the embed after the native sections. It handles rotating hero images, search, map/list filters, Standouts and Stories. Review city aliases and map coordinates when guides change.
- Pin both assets to the same commit. Check desktop and mobile search, combined leagues, map/list switching and editorial links on staging.

### Releasing a change

Commit and push, then put the new commit hash (`git rev-parse HEAD`) in every Webflow URL for that folder (for guide/: head,
embed and footer), then publish to the
webflow.io staging site first and check it there before publishing to inthestands.co.
Pin by commit hash: jsDelivr caches each hash forever, and it can take a long time to notice new tags.

`scripts/build-photos.py` rebuilds `photos.json` in the same order as each overview carousel (run it after changing stadium images).
