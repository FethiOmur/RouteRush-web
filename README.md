# RouteRush — web

Marketing site for [RouteRush](https://routerushapp.com), a gamified run and ride
tracking app for iOS. Runs and rides claim H3 hex cells on a 3D globe, earn
Rush Points, and move you through cohort leagues.

The privacy policy and terms of service are `privacy.html` and `terms.html`
here; `https://routerushapp.com/privacy.html` is the URL App Store Connect
lists, and the app links `/privacy` and `/terms` (301 to the `.html` files).
The older copies in
[`RouteRush-legal`](https://github.com/FethiOmur/RouteRush-legal) (GitHub
Pages) only redirect here, so links from old app builds keep working.

## Structure

```
index.html            the page: inline CSS and small scripts
assets/run.js         shared state of the home page: the visitor's run, and the
                      drawing of the city and of a cut-out piece of it (window.RR)
assets/home.js        first section (flight from the globe to Rome, playable
                      map) and the Live Activity phones
assets/rooms.js       the sections between the map and the questions, the ending
assets/more.js        "Everything else": one white shape, one pinned stage,
                      seven scenes (2 to 8); scene 8 is a second live map
                      with the app's Map Modes card (see below)
assets/play/          map data (rome-streets.json, OpenStreetMap), character clips,
                      badges, wallpapers
assets/               logo, app icon
assets/fonts/         Splash-Subset.ttf — the brand face, subset (see below)
assets/hero/          poster-start.webp is the first frame until the globe is up,
                      poster-final-rome.webp the landing while the map is away,
                      piece.webp the first frame without a live map (exported
                      from RR.piece)
assets/more/          pictures of the scenes; mode-*.webp are the four Map Modes
                      cards and satellite.webp the still of scene 8, all taken
                      from its own map; turin-modes.geojson is what it draws
assets/vendor/        mapbox-gl 3.18.0, vendored — loaded on demand, only for the live maps
assets/pins/          the 22 territory owner pins (ring+glow baked in)
assets/territory-rome.geojson, world-territory.geojson
                      the claims on the flight's map (Rome, and the world's dots)
assets/rome-film-v5.mp4  the Rome film, offered on press.html, 16:9 (1080p, 18 s, 13.9 MB)
assets/rome-film-v5-portrait.mp4  the same film, 9:16 (1080x1920, 7.8 MB)
assets/screens/       app screenshots used in the product sections
```

There is no build pipeline for the English pages. The home page talks to
**api.mapbox.com** at runtime: one billable "map load" for the flight at the top,
one more for a visitor who gets as far as the satellite scene in `assets/more.js`
(50k/month are free, then $5/1k). On a phone the first map is put away before the
second one is built, and built again on the way back up (one more load).
Everything else is local. `?nomap=1`, save-data, missing WebGL and
software GL (renderer string, what headless crawlers use) get the page's own drawn
city and a still picture instead, and so does a visitor whose map fails to load. Reduced motion skips the flight but keeps the map of
scene 8, without its camera moves. `?map=force` skips only the software-GL check. The embedded token is a
web-only pk token, URL-restricted to routerushapp.com (+ localhost:8899) in the
Mapbox console. Never embed the app's token here.

### The Map Modes card (scene 8 of `assets/more.js`)

It copies the app's `MapModesPopupView` (1.5.0): four modes, one at a time, a
second tap clears; four styles; the switches each style has. "Current" is the
app's own style, which is Mapbox Standard in its `dusk` light, so Day, Night and
Current are one style and only Satellite is another. Changing style is not a new
map load. Labels are the app's own translations: when they change there, change
`i18n/*.json` here.

`turin-modes.geojson` is invented activity on real Turin streets (OpenStreetMap,
credited on the map). Property `k` says what a feature is: `heat` (with `d`, how
often a street was run), `week` (the 7-day view), `route`, `terr` (with `c`, the
app's colour number, and `pin`, a face from `assets/pins/`) and `atlas`; `n` is the
distance from the bridge, 0 to 1, which orders the reveal.

### The brand font is subset — regenerate it if you set new text in it

`assets/fonts/Splash-Subset.ttf` contains only the glyphs needed for the string
"RouteRush". The full family is 1.44 MB for 664 glyphs; the page renders seven of
them, so shipping the whole thing meant the brand mark spent 38 seconds in the
system fallback on a throttled phone. The subset is 95 KB and proven identical:
zero differing pixels at 1x, 2x and 3x, identical advance widths.

**If you ever set any other text in the Splash face, those letters will be
missing.** Regenerate from the master, which lives in git history at commit
`316e007` as `assets/fonts/Splash-Regular.ttf`:

```bash
python3 -m fontTools.subset Splash-Regular.ttf --text="RouteRush" --layout-features='*' --notdef-glyph --notdef-outline --output-file=assets/fonts/Splash-Subset.ttf
```

`--layout-features='*'` matters: Splash is a brush script whose `clig`/`dlig`/
`fina`/`salt`/`ss01-03` features substitute alternate glyphs, and the closure is
what keeps `h.fina`, `e.ss01` and the `o_o` ligature in the subset. Keep the
hinting tables (`fpgm`/`prep`/`cvt`) — dropping them is smaller but changes
rasterisation.

### Script URLs carry a stamp

`/assets/*` is cached for a day, so `build-locales.py` writes `?v=<content hash>`
onto the page's own `<script src>` in `index.html`, and `--check` fails when it is
stale. Run the build after every script edit. Pictures and clips have no stamp:
give a changed one a new name.

## Hosting

The site is served by the **`routerush-site` Cloudflare Worker** (static
assets), configured in `wrangler.site.jsonc`. Workers Builds deploys it on
every push to `main` with `npx wrangler deploy --config wrangler.site.jsonc`;
there is no GitHub Pages site any more (moved 2026-11-09: GitHub's certificate
renewal kept failing behind the Cloudflare proxy, which took the site down with
a 526).

- `html_handling: "none"` keeps every URL exactly as its file is named, so
  `/faq.html` stays `/faq.html` (sitemap, canonicals and hreflang depend on it).
- `workers/site.js` only runs when no file matches: it serves `dir/index.html`
  for directory URLs, redirects `/tr` to `/tr/`, `/faq` to `/faq.html` and
  `/index` to `/`, and returns `404.html` with a 404. It also answers Range requests for `*.mp4` and `*.mov` with 206, because static
  assets ignore Range and Safari will not play video without it.
- `_headers` sets caching: `/assets/*` one day (stale-while-revalidate a
  week), `/assets/vendor/*` a year immutable, HTML the default `max-age=0`.
  It applies to static assets only, not to responses `workers/site.js` builds.
- `.assetsignore` keeps repo-only files (`tools/`, `i18n/`, `workers/`, docs,
  configs) off the site. Add new non-site files there.
- `www` is redirected to the apex by a Cloudflare Redirect Rule, not by code.
- `wrangler.toml` is a different Worker: `share-links`, on the narrower routes
  `/post/*`, `/u/*`, `/club/*` and the AASA file. It runs in front of the site
  Worker and falls through to it.

Test the hosting behaviour locally with
`npx wrangler dev --config wrangler.site.jsonc`.

## Running locally

Open `index.html` directly, or serve it if you want to exercise it the way a
browser will in production:

```bash
python3 -m http.server 8899
```

Then visit <http://localhost:8899>.

## Notes for future edits

- **The page has one run.** `RR.run` is Boldi's loop until the visitor closes one
  on the map; then every section below uses theirs (coach, receipt, league,
  ending), also after a reload (sessionStorage). `[data-rr]` nodes are filled from
  it, `.if-b` / `.if-y` hold copy that depends on whose loop it is, and
  `<use href="#rr-loop">` is always its outline. Points follow the app
  (`RPService.swift`): 1 per 100 m, and 1 per 5,000 square metres of new ground up
  to 100. If the app's rule changes, change `make()` in `run.js`.
- **Phones stand in one section only** (Live Activity). The owner found phone after
  phone, and a page of 23 screens, tiring (22 December 2026): new features go into
  an existing scene before they get a section of their own. The pinned scroll of
  "Everything else" stays long on purpose: he turned down both a tabbed and a
  shortened version of it the same day.
- **The first section has two forms.** `html.has-flight` (head script: motion
  allowed, a real GPU, no save-data, window at least 560 px high) is the live map:
  260svh of scroll fly it (`F.LONG`), the rest holds the landing, and `FLIGHT` in `home.js`
  owns the camera until the visitor plays. Everything the visitor adds is Mapbox
  layers (`me-*`, `run-*`, `pulse`); 3D Replay is a chase camera over the last run
  (`replay()`). Otherwise `GROUND` draws the city itself.
  Both share the drawing, the counting and the words.
- **The globe still must lie under the live globe.** `__hero.zoom`, `shift` and
  `fit` in the head script place it; `cam()` and `view()` read the same functions.
- **Without the live map the first frame is a picture too.** `.g-piece` in the
  stylesheet and `size()` in `home.js` must place it identically, or it jumps when
  the canvas takes over. If
  the drawing in `RR.piece` changes, export `piece.webp`, `piece-900.webp` and
  `play/piece-end.webp` again (k = 1, tilt .56, dpr 2 for the first two).
- **`rome-streets.json` is turned by -24 degrees when it loads** (`RR.city`), so
  coordinates on screen are not the ones in the file.
- **Text never lives in the scripts.** The locale build translates HTML only, so
  every line a script writes comes from `#scene-text`.
- **Without script** every section is a finished still with all its copy; with
  reduced motion too. Windows lower than 560 px get the first section unpinned.
- **Never set `overflow-x: hidden` on `html`.** It makes `<html>` the scroll
  container and silently breaks the hero's sticky pinning.
- **Glass surfaces** follow the project's own web Liquid Glass system: a tinted
  base with backdrop blur and saturation, a specular sheen composited with
  `screen`, and a masked gradient rim for edge lensing. The nav is fixed, so the
  material reveals itself as content scrolls beneath it.
- **The nav capsule is refractive, not just frosted.** A runtime-generated
  displacement map feeds an SVG `feDisplacementMap` inside `backdrop-filter`,
  so content passing under the rim visibly bends — Chromium only; Safari and
  Firefox fall back to the frosted material automatically. The capsule also
  condenses on scroll (full width at rest, compact pill once scrolling starts),
  and the map regenerates to the new geometry after the transition settles.
- **Colour discipline.** Icons are white. The primary call to action is a white
  capsule with a black label. Cyan `#00E0FF` is an accent only — thin strokes,
  glow, the route line — never an icon fill and never a flooded button.
- `prefers-reduced-motion`, `prefers-reduced-transparency` and `prefers-contrast`
  are all honoured. If glass moves to a different element, update those
  overrides to match.

## Languages

The site ships in the app's six languages: English at the root, plus `/tr/`,
`/it/`, `/de/`, `/es/`, `/fr/`.

**English is the only source.** `index.html` and `faq.html` are written and
edited in English; the other five are generated. Never hand-edit a file under
a locale directory — the next build overwrites it.

```bash
python3 tools/build-locales.py            # regenerate all locales + sitemap.xml
python3 tools/build-locales.py --check    # fail if the committed output is stale
```

The build fails, naming the phrase and page, when English text has no entry
in a locale's `i18n/<lang>.json`; a string that should stay English is
recorded as `"Name": "Name"`. Nothing is written unless every locale builds.
`.github/workflows/check-locales.yml` runs `--check` on every push.

Run the build after **any** copy change to `index.html` or `faq.html`, and
commit the regenerated files with it. If an English phrase changed, the build
fails and names it — that failure is the point: it is the only thing standing
between a copy edit and five translations that quietly still say the old
sentence.

Translations live in `i18n/<lang>.json`, keyed by the English text so they can
be read and corrected without touching HTML. Vocabulary is pinned to the app's
own `Localizable.xcstrings` (territory → bölge / territorio / Gebiet /
territorio / territoire) so the site and the product never call the same thing
two different names; `Rush`, `Rush Points`, `Atlas`, `PRO` and `Boldi` stay
English because the app leaves them English. Every locale addresses the reader
informally — `du`, `tu`, `tú` — matching the app.

Two guards exist because both failures actually happened during the build-out:

- **Replacement is confined to text nodes, human-readable attributes and the
  JSON-LD.** A whole-file replace turned `setTimeout` into `setSüreout` and
  killed the map.
- **`<title>` and the meta description must be translated explicitly.** Left to
  word substitution they ship as half-English —
  `RouteRush — Bölge Running App for iOS`. These fields are also where a
  literal rendering is wrong on purpose: the phrase a Turkish runner searches
  for is not a translation of the phrase an English one searches for.

`press.html` is English-only by choice.

## License

All rights reserved.
