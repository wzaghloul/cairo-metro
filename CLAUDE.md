# Cairo Metro

Unofficial, bilingual (Arabic and English) map and route planner for Cairo Metro Lines 1 to 3, with the East Nile Monorail and the LRT in the planner and map maker. Static pages with no framework and nothing to install. Host: Cloudflare Workers, as static files. See `ROADMAP.md` for planned pages and open data questions.

## Layout

- `data/metro.js`: the only place for stations, zones, landmarks, logos and prices
- `index.html`: home page. Its trip form opens `planner/?from=…&to=…`
- `about/index.html`: sources, privacy, reporting mistakes. Update it when any of those change
- `site/site.js`: menu and language (`SITE`), loaded in `<head>` by every page except the map maker. `site/site.css`: shared colours, type and header
- `site/stations.js`: all stations by name (`STATIONS.ST`), search, nearest station and the two search boxes, shared by the home page and the planner. Change the boxes here, never in one page
- `planner/index.html`: route planner and pass calculator
- `map/index.html`: five maps, one expandable section each, with zoom and downloads. They follow the page language: `both` in English, `both-ar` in Arabic. `#export=visitor-ar` shows one map alone, for `export-map.mjs`
- `map/maps.js`: the five maps and their switches. Add or change a map here, then export again
- `map/cairo-metro-map*.pdf`, `.png`: exports, two languages for each map, never edited by hand
- `map-maker/index.html`: custom maps. Online, but linked only from the READMEs. Do not add it to the site
- `map-maker/draw.js`: draws the map as SVG for both map pages. Line shapes, zone shapes, the Nile and icon drawings are here
- `map-maker/fonts.js`: embedded fonts, needed for saved SVG and PNG files
- `tools/check.mjs`: finds mistakes in the data
- `tools/export-map.mjs`: rebuilds every PDF and PNG with the installed Chrome or Edge
- `tools/browser.mjs`: finds the installed browser, for the export and the tests
- `tests/*.test.mjs`: tests for the data, planner and maps. `tests/browser.mjs` opens the pages for them
- `tools/build-site.mjs`: copies the public files to `dist/`. A new page or folder must be added to its `PUBLIC` list to go online
- `wrangler.jsonc`: Cloudflare settings
- `.github/workflows/publish.yml`: runs the tests on every push, then publishes `main`
- `private/`: git-ignored drafts

## Changing data

- Edit `data/metro.js`, run `node tools/check.mjs`, then `node tools/export-map.mjs`
- Never copy a station, zone or price into a page. Read it from `METRO`.
- The English name is the key. To rename a station, change it in `stations`, `lines` and `logos`; the checker catches misses.
- A label must not touch a line, badge, logo, dot or other label, in any language or preset. `tests/map.test.mjs` checks this; fix a hit with `shift: [x, y]` on the station.
- A new station also needs a position on the drawn map (`at`) and its real one (`geo`, from OpenStreetMap, which must stay credited). If a line gets longer, its path in `draw.js` changes too.
- Update `checked` when prices have been checked again.
- `data/metro.js` is a plain script, not a module, so that the pages also work when opened straight from a folder.

## Planner rules

- Fewest changes first, then fewest stops
- Line 3 is two services that split at Kit Kat (`SV` in the planner script). Going from one western branch to the other is a change at Kit Kat.
- The LRT is two services that meet at Badr. The metro, monorail and LRT have separate tickets and passes: `parts()` splits a trip into them, `price()` adds them up, and passes are judged part by part
- `options()` lists the route with the fewest changes first, then any that is cheaper, faster or shorter
- Never invent a reduced price: where none is known, use the public one and say so on the page
- Tickets are priced by stations, passes by zones passed through, including the first
- A monthly pass covers 60 trips in 30 days. Extra trips are priced as single tickets.
- Riders with a disability are compared on the 3-month pass
- Location: ask for permission only when a rider picks "Use current location". Never send or save the position.
- `site/place.js` reads coordinates and Google Maps links on the device. Only short links go to `worker/index.mjs`, which must never open any other address, store or log anything. Never take a position from a Google place ID: it is wrong by kilometres
- Of a pasted place, only the chosen station and its distance are kept, for the visit, never the coordinates
- Travel times are estimates from `METRO.times`, always shown with "~" or "about", without the wait for the first train
- The starting station counts towards a fare: 9 stops is 10 stations. The shortest route sets the price, even when the route shown is longer. Both were checked against cairometro.gov.eg on 23 December 2026.

## Languages

- `README.md` and `README.ar.md` say the same thing. Change both together.
- Every page needs the English/العربية button, from `SITE.bar()`. The chosen language leads and the other follows. Longer text uses the classes `en` and `ar`, and only the chosen one shows.
- Any element that holds the map needs `dir="ltr"`, or its labels move on Arabic pages
- Arabic pages are right to left: use logical CSS properties (`inset-inline-start`, `padding-inline-start`), not left and right
- Arabic counting has its own forms for 1, 2, 3 to 10, and 11 and up: use `arN` and `arS` in the planner
- The map has four language settings: `both` (English first), `both-ar` (Arabic first), `en` and `ar`. When Arabic leads, the legend and prices run right to left. New text on the map must go through `pair()` or check `arLeads()`.
- The monorail and LRT are in `METRO.rail`, open stops only. They are not metro stations: keep them out of `stations`, `lines` and the zones. With every stop shown the map is 3260 wide instead of 2120, so use `map.widthOf(settings)`. Their line shapes are `FULL` in `draw.js`.
- In `draw.js`, wrap Arabic with `rtl()` so that mixed digits keep their order

## Design

- German U-Bahn style: thick lines, 45 and 90 degree bends, north is up
- Header navy `#12284C` with a red `#D8232A` stripe
- M1 blue `#0067B3`, M2 red `#D8232A`, M3 green `#00843D`
- Fira Sans Condensed for English, Cairo for Arabic
- Service logos are black, landmark logos are brown `#7A4A21`
- Check phone width (390 px), and light and dark mode, after every visual change

## Data rules

- Never guess station facts. Unknown stays marked as unknown. Add a source and a date for what is known.
- A toilet logo needs an official source or a dated check in person
- Do not copy Google Maps data. OpenStreetMap is fine with credit.
- Line 4 is left out until it opens
- Keep the "unofficial" notice and the date prices were last checked

## Tests

- Run `node --test` after every change. It uses Node's own test runner and the installed Chrome or Edge, with no packages.
- When fixing a bug, first add a test that fails because of it
- Read expected prices and stations from `METRO`. Never type a price into a test.
- A failing test means the site changed. Fix the site, or change the test only if the new behaviour is wanted.
- The tests do not compare the PDF and PNG with the data, so export them again after a map change

## Committing

- Always commit and push finished changes without asking first. Group them into commits that each do one thing.
- Every change to the site gets a new version: change `site/version.js` and add the notes to `CHANGELOG.md` in the same push. Patch for corrections, minor for something new, major when links, files or settings that people use stop working. GitHub creates the tag and release
- Commit as `24667125+wzaghloul@users.noreply.github.com`, never a real email address
- A push to `main` publishes the site, so run the tests before pushing and check the live site after

## Before committing

- Run `node --test`. It includes `tools/check.mjs`.
- After any change to the map, run `node tools/export-map.mjs` and look at the PNGs
- Never commit tokens, `.env`, `.dev.vars` or anything in `private/`
- Code is MIT, map images are CC BY 4.0, fonts are OFL. Keep their license files.
