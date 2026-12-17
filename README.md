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

Stadium guide pages (`/overview/*`, the Overviews CMS template). Native Webflow owns the template's CMS content, layout, typography, variables and responsive styles wherever practical. This folder owns the remaining custom behavior and styles needed by that behavior.

- `guide.css` — remaining custom guide styles and behavior-dependent CSS. Loaded in the template's **head** custom code, so it applies before the page paints. Avoid reintroducing overrides for native Webflow styles.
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

### Native guide migration — staging, 2026-12-17

- Branch: `cleanup/native-guide-typography`. Staging CSS pin: `4c1c54ce6b5af4da3066332759410a88b7b08418`. Prior CSS pin: `d82b7047956184b706ee653c1d23f31aaa397e18`. `guide.js` and `guide-end.js` were not changed; preserve their pins and load order. No production publish or merge was made.
- Native `ess26_*`, `nb26_*`, and `subnav26_*` classes now own the migrated typography, Essentials row layout, Places card/thumbnail layout and sticky link sizing. Keep these properties in Designer, not duplicated in `guide.css`.
- New scoped combos: `.section_heading.ov26_head.ov26_section_spacing` (Getting There, At the Game, Family; 80px bottom margin desktop, 40px at 767px and below); `.section_content.ov26_narrow` (Getting There and Family; 100% width, 910px max, centered, zero top margin). Other shared headings/content were deliberately not changed. External CSS retains grid placement and behavior-dependent rules.
- Desktop staging QA: Chicago Cubs, San Diego FC, San Diego Wave FC verified on the new CSS pin; all three showed the expected 80px heading gap and 910px narrow columns. Cubs Essentials accordion opened, Places lodging filter selected, map rendered, Getting There jump link activated and scrolled to the heading. Mobile values saved in Webflow but the actual mobile viewport and 991–992px boundary remain to be tested.
- Rollback: preserve the current Webflow styles and restore the prior CSS pin above as a reversible external CSS rollback, staging only. For an exact pre-migration layout rollback, restore the matching Webflow backup as well; never delete the new styles or overwrite other page changes without checking dependencies. The older stylesheet pin can override the native styles. Keep any other head/footer content intact.

## home/

Homepage (`/`).

- `home.css` — loaded from Home's head custom code (last line).
- `markup.html` — a copy of the page markup. The markup itself stays in the HtmlEmbed on Home (Webflow needs it in the page);
  edit it there and update this copy.
- `home.js` — loaded at the end of that HtmlEmbed with a plain `<script src>`, after the markup.

### Releasing a change

Commit and push. For coupled CSS/JS/markup changes, pin the related resources to the tested commit together. For a CSS-only migration, update only the stylesheet pin; leave tested scripts unchanged. Publish to the webflow.io staging site first, check representative MLB, MLS and NWSL guides at desktop and mobile sizes, then obtain approval before publishing to inthestands.co.
Pin by commit hash: jsDelivr caches each hash forever, and it can take a long time to notice new tags.

`scripts/build-photos.py` rebuilds `photos.json` in the same order as each overview carousel (run it after changing stadium images).
