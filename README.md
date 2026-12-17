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

- Branch: `cleanup/native-guide-typography`. Initial migration staging CSS pin: `0f104974bb3221764c29df057cdfe36fffa9c140`. Previous verified staging CSS pin (heading migration): `4c1c54ce6b5af4da3066332759410a88b7b08418`; original design-system CSS pin: `d82b7047956184b706ee653c1d23f31aaa397e18`. `guide.js` and `guide-end.js` were not changed; preserve their pins and load order. No production publish or merge was made.
- Native `ess26_*`, `nb26_*`, and `subnav26_*` classes now own the migrated typography, Essentials row layout, Places card/thumbnail layout and sticky link sizing. Keep these properties in Designer, not duplicated in `guide.css`.
- New scoped combos: `.section_heading.ov26_head.ov26_section_spacing` (Getting There, At the Game, Family; 80px bottom margin desktop, 40px at 767px and below); `.section_content.ov26_narrow` (Getting There and Family; 100% width, 910px max, centered, zero top margin). Other shared headings/content were deliberately not changed. External CSS retains grid placement and behavior-dependent rules.
- Desktop staging QA: Chicago Cubs, San Diego FC, San Diego Wave FC verified on the new CSS pin; all three showed the expected 80px heading gap and 910px narrow columns. Cubs Essentials accordion opened, Places lodging filter selected, map rendered, Getting There jump link activated and scrolled to the heading. Mobile values saved in Webflow but the actual mobile viewport and 991–992px boundary remain to be tested.
- Row migration: 18 existing CMS-backed rows (10 Getting There/Family, three Entry Policy, five Seating), 18 labels, four wrappers — 40 elements total. Native scoped `ov26_guide_row`, `ov26_row_label`, and `ov26_row_stack` combos preserve the original classes and all existing CMS bindings. Getting There/Family use native Guide row spacing, Guide label size and dark gray variables; Entry/Seating use native row grid and responsive spacing. Reuse the existing combo variants rather than creating a separate copy of the same row.
- Keep CSS structural placement selectors and mobile placement reset: Webflow generates legacy `#w-node-*` per-element grid placements that override class-level grid-child positioning. Staging QA caught this conflict; the attempted child-placement classes were unassigned and removed, and compatibility rules restored before the final release. Keep first/last-child, rich-text normalization, dynamic icon, dark-state, and exact 992–1279px bridge rules; 1280px Designer breakpoint is not enabled.
- Row-specific staging QA: Chicago Cubs, San Diego FC and San Diego Wave FC confirmed the corrected stylesheet pin and correct two-column Entry Policy/Seating placements, preserving preexisting section width differences. Cubs At the Game visually checked with blue background, readable text and borders. Actual mobile viewport and 991–992px boundary visual QA still pending.
- Rollback: preserve the current Webflow styles and restore the previous verified CSS pin above as a reversible external CSS rollback, staging only. For an exact pre-migration layout rollback, restore the matching Webflow backup as well; never delete the new styles or overwrite other page changes without checking dependencies. The older stylesheet pin can override the native styles. Keep any other head/footer content intact.

### Figma Essentials cards — staging, 2026-12-17

- Essentials release pins: `guide.css` and `guide-end.js` both `738003fb99642f5eaebfa8e30f2df75f73a0b17a`; unchanged `guide.js` pin `038eedd94d5b4bcea1cd62b687b0685bbdcd621e`. No production publish or merge.
- Native Webflow: reused the existing `ess26_grid`, `ess26_card`, `ess26_eyebrow`, `ess26_icon`, `ess26_text`, `ess26_label`, `ess26_answer`, `ess26_note` classes for a three/two/one-column responsive grid, translucent 24px cards, 64px icon rings, 24px questions and 16px answers; moved the existing label nodes inside `ess26_text` ahead of the answer and note, preserving bindings and icons. Changed the static heading to Essentials. No new CMS fields/classes/assets.
- Replaced the generated accordion with one semantic anchor per card, stretched over the card by CSS, with a downward arrow. Retained visible nonempty supporting notes, and removed duplicate/empty notes. Links target transit, At the Game (tickets), entry policy (arrival, bags, food), and driving/parking; only show arrows for valid visible targets. Dark cards stay white during the scroll photo fade. Places and all other guide sections unchanged.
- Desktop QA: Cubs and San Diego FC rendered six cards in a three-column grid with no horizontal overflow, no accordion toggles, correct current pins and unique CMS content. Clicked the body of the Cubs transit card; hash changed to #transit and the section settled below the sticky navigation. Mobile breakpoints saved natively; visual mobile and NWSL QA pending at time of release.
- Rollback requires restoring the previous Webflow card classes and label order (native style history/backup), plus restoring stylesheet pin `0f104974bb3221764c29df057cdfe36fffa9c140` and footer script pin `34f0ab70cdc1cdcfb4b6034ab51e8fb405b48369` together. Preserve all other page head/footer code.

### Figma full-bleed stadium hero — staging, 2026-12-17

- Initial full-bleed staging pins (superseded below): `guide.css` and `guide.js` both `92b90b36a497e1b7785d9e08a8edd84e1c21f713`, unchanged `guide-end.js` `738003fb99642f5eaebfa8e30f2df75f73a0b17a`. No production publish or merge.
- Native Webflow: revised existing `hero26_*` and `hero26.bleed26` classes for left-aligned white title, bold eyebrow, responsive spacing, full-bleed hero image, stats below the ticker, and light gallery arrows. Moved existing CMS stat wrapper after ticker (no rebinding). Added native `.hero26_dot.hero26_divider` combo to existing Team Color 1 node; CMS background remains bound. The first stats dot derives from that same color; second remains the original Team Color 2 binding. Header remains shared; desktop white-on-photo treatment is guide-scoped CSS, leaving dropdown contents unchanged. Existing gallery and carousel scripts remain unchanged.
- Reused the existing fixed scroll photo, starting blurred/dimmed and sharpening over the scroll transition; existing Getting There sand, At the Game team color and Team Gear white fades retained. Full-width square sticky subnav in the new Figma direction. No additional image, CMS field, or library. Mobile layout values configured natively; the mobile global nav retains its previous treatment pending visual QA.
- Desktop QA at 1363px: Cubs, San Diego FC, San Diego Wave FC display correct CMS heading, divider, colors, hero and active carousel. Cubs Color 1 #0e3386, Color 2 #cc3433; SDFC #06172b/#697b7c; Wave #0072ce/#f15a29. Cubs full-card Essentials navigation retained (6 linked cards); scroll photo reached blur 0 px, dim 0.8; next carousel arrow changed slide. MLB menu opened with readable sand background and dark labels. Long stadium name wraps naturally. Actual phone/tablet viewport QA remains pending.
- Rollback: restore matching native classes and move the stats wrapper back inside hero content, remove divider combo from that element; restore `guide.css` to `738003fb99642f5eaebfa8e30f2df75f73a0b17a` and `guide.js` to `038eedd94d5b4bcea1cd62b687b0685bbdcd621e` together. Leave footer pin, current CMS bindings, other head/footer content and shared header intact.

### Figma inset subnav, constant blur and aligned hero — staging, 2026-12-17

- Current staging pins: `guide.css` and `guide.js` both `1d4c2d0070492ce59c655bc2b144ffb14076b220`, unchanged `guide-end.js` `738003fb99642f5eaebfa8e30f2df75f73a0b17a`. No production publish or merge.
- Figma 783:1006: reused the native `subnav26` structure. 32px desktop side inset/corner radius; smaller responsive gutters. The existing scroll handler sets only `--sn-k` from the scope's position, easing to zero in the final 320px (or half a short viewport) before sticking. Supports reduced-motion preference. Existing section links, mobile menu and ticket CTA retained.
- Background remains at 22px blur and 1.07 scale; only dim opacity transitions from .46 to .8. Sand, team-color and white fades unchanged.
- Latest Figma 783:1003 positioning: changed only native `hero26_content` and `hero26_details` horizontal padding to `clamp(16px, 4vw, 32px)`. Title, eyebrow, stats and initial nav align to 32px desktop gutter; no CMS changes or new styles/classes/assets.
- Desktop QA on Cubs at 1363px: 32px nav inset/radius initially, partial inset during scroll, 0px inset/radius/top when sticky, blur 22px at hero and Essentials; confirmed title and opened/capacity row align with the 32px inset nav. Phone/tablet visual QA pending.
- Rollback this iteration: restore both CSS and JS to the initial full-bleed pin above; restore native left/right padding on `hero26_content` to 5.2% and `hero26_details` to 8%. Preserve the footer and other page code.

### Family cards — staging, 2026-12-17

- Staging pins: `guide.css` and `guide-end.js` both at the commit that added this entry; unchanged `guide.js` `1d4c2d0070492ce59c655bc2b144ffb14076b220`. No production publish or merge.
- Family rows become cards, built by the "Family cards" script at the end of `guide-end.js`; styles under "Family cards" at the end of `guide.css`. Each rich-text paragraph is a card. A bold lead ending in ":" ("Nursing:") becomes the title and picks a line icon; paragraphs without one are plain cards with no icon. "Tip:", "Important:", "Note:" and similar leads become a sand callout. Ticketing's "Kids free:" moves to a pill at the top of the section; a row left empty is hidden. CMS content is moved into the cards, not copied, so links keep working. No CMS or Designer changes.
- Cards are a 7% wash of the text colour, so they read on light and dark team colours. `html.atg26-dark #FAMILY *{color:#fff}` would turn the sand callout white, so its colour rule carries extra specificity; keep that if either rule changes.
- QA: all 76 guides loaded at 1440px. 74 converted with no CMS text left behind (372 cards, 40 callouts, 34 Kids free pills); Athletics and San Francisco Giants have no Family content and are unchanged. Checked visually on Cubs (dark blue), Pirates (gold, dark text), Nashville SC and Columbus Crew, plus Cubs at 375px (one column, no horizontal overflow).
- Rollback: point `guide.css` and `guide-end.js` back to the previous pins in the entry above. Nothing else changed.

### Getting There refresh — staging, 2026-12-17

- Staging pins: `guide.css` and `guide-end.js` both at the commit that added this entry; unchanged `guide.js` `1d4c2d0070492ce59c655bc2b144ffb14076b220`. No production publish or merge.
- Built by the "Getting There refresh" script at the end of `guide-end.js`; styles under "Getting There refresh" at the end of `guide.css`. No CMS or Designer changes; CMS content is moved, not copied.
- Summary strip at the top: Transit (closest stop), Parking (cost estimate), Rideshare (first sentence) and Walk and bike (walkability, walk-from neighborhood). A trailing "(…)" in a value becomes the tile's second line. Tiles scroll to their row below the sticky subnav, like the Essentials links.
- Rows reordered: transit, driving, rideshare, walk & bike, airport; Accessibility becomes a darker sand callout at the end. Row ids (`#transit`, `#driving`…) are unchanged, so Essentials and subnav links still land.
- The short CMS fields move into one facts line per row with short labels (Closest stop, Lines, Parking, Walkability, Walk from). Sub-label colons are dropped.
- Transit, Driving and Walk & bike get a Directions button (Google Maps, travel mode set) from the Overview latitude/longitude (`#nb26-lat`/`#nb26-lng`). External links show their hostname and an arrow, and open in a new tab.
- No "Best" badge: there is no CMS field for the recommended way to get there.
- QA: all 76 guides loaded at 1440px; every one converted with the same order, 4 tiles, 5 facts and 3 Directions buttons, and no horizontal overflow. Visually checked Cubs and Orioles (long transit values clamp to two lines in the tile) and Cubs at 375px (tiles two across). Tile jump lands 16px below the subnav.
- Rollback: point `guide.css` and `guide-end.js` back to the Family cards pins (`6f85c673f3729d90c2bbd3ac6f260b9b489026b6`). Nothing else changed.

### At the Game refresh and 1200px sections — staging, 2026-12-17

- Staging pins: `guide.css` and `guide-end.js` both at the commit that added this entry (this also brings the earlier subnav underline fix to staging); unchanged `guide.js` `1d4c2d0070492ce59c655bc2b144ffb14076b220`. No production publish or merge.
- Built by the "At the Game refresh" script at the end of `guide-end.js`; styles under "Section width" and "At the Game refresh" at the end of `guide.css`. No CMS or Designer changes.
- Width: Getting There, At the Game and Family share a 1200px column (was 910px, and At the Game was a two-column layout). Getting There paragraphs stay capped at 760px for line length.
- At the Game becomes one column (`.at26_wrap`): Entry Policy as three tiles (Bag, Food, Drinks, using the existing CMS paragraph), "View all ballpark information" below them; the flyover video collapses into a button that opens it in place; Seating as three cards (Best seats, Good value, Avoid these) with the longer text under "Why", plus Sun and Weather cards; Food and Drinks as a three-column grid with the location ("Section 37") pulled from "Location - description" into a label. "What makes it unique" is unchanged.
- Section chips only appear where the seating summary says "section(s) N" (31 guides). Entry tiles do not split allowed/not-allowed: that needs separate CMS fields.
- Overrides: existing At the Game rules use two IDs (`#AT_THE_GAME #entry_policy`, max-width 910px), so overrides use `#AT_THE_GAME.at26 #…`; entry rows carry Webflow grid-area and order, reset with `!important`. Cards keep dark text on dark team colors via a repeated-class selector that beats `html.atg26-dark #AT_THE_GAME *…`.
- QA: all 76 guides at 1440px: every one converted, all three sections 1200px wide, 3 entry tiles, 3 seat cards and 2 notes each, flyover bar on the 68 guides with a video, 251 of 257 food items labelled, no overflow. Visually checked Orioles (light team color) and Nashville SC (dark), and Orioles at 375px (single column).
- Rollback: point `guide.css` and `guide-end.js` back to the Getting There pins (`dc2a42dc202cf7d34786ff8c758906bf4fcc21f5`) — that also drops the subnav underline fix — or revert this commit and repin.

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
