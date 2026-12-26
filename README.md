# Cairo Metro

**English** · [العربية](README.ar.md)

A bilingual (Arabic and English) schematic map of Cairo Metro Lines 1 to 3, and a route planner. Unofficial.

- **Website:** https://cairo-metro.waleedzaghloul.workers.dev/
- **Map maker:** https://cairo-metro.waleedzaghloul.workers.dev/map-maker/

## Files

- `data/metro.js`: every station, zone, landmark, logo and price. The planner and both maps read this one file
- `index.html`: the home page
- `planner/index.html`: the route planner. A link can open a trip, for example `planner/?from=Dokki&to=Giza`
- `map/index.html`: the standard map, with zoom and downloads
- `about/index.html`: sources, privacy and how to report a mistake
- `site/`: the menu, language setting and styles that these pages share
- `map/cairo-metro-map.pdf` and `.png`: the standard map for printing or sharing
- `map-maker/index.html`: makes custom versions of the map. Switch zones, landmarks and each kind of logo on or off, show the monorail and LRT as connections only or with all their stops, pick English first, Arabic first or a single language, and save as PNG or SVG. It is online, but the site does not link to it
- `map-maker/draw.js`: draws the map, for both the map page and the map maker
- `map-maker/fonts.js`: Fira Sans Condensed and Cairo, embedded so that saved maps keep their lettering
- `tools/`: scripts for checking the data and rebuilding the PDF and PNG
- `tests/`: automatic tests for the data, the planner and the maps

Open any `index.html` in a browser. Nothing needs installing, and it works offline. The planner uses system fonts offline.

## Changing a price or a station

1. Edit `data/metro.js`
2. Run `node tools/check.mjs` to catch mistakes
3. Run `node tools/export-map.mjs` to rebuild the PDF and PNG (needs Node.js, and Chrome or Edge)
4. Run `node --test` to check that everything still works

The web pages pick up the change by themselves.

## Tests

Run `node --test` in the project folder. It opens the real pages in the installed Chrome or Edge, without showing a window, and takes about 20 seconds. It needs Node.js 20 or newer. If the browser is not found, set `BROWSER_PATH` to its program file.

Expected prices are read from `data/metro.js`, so a new fare does not break the tests.

## Publishing

Every push to `main` runs the tests on GitHub. If they pass, `tools/build-site.mjs` collects the public files and they go to Cloudflare. The steps are in `.github/workflows/publish.yml` and the site settings in `wrangler.jsonc`.

It needs two repository secrets on GitHub: `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. Without them, the tests still run but nothing is published.

## How the planner chooses a route

It picks the fewest changes first, then the fewest stops. Line 3 is treated as two services that split at Kit Kat, so going from one western branch to the other counts as a change.

## Is a pass worth it?

The "Regular trip?" section compares single tickets with a monthly pass for the route shown. A monthly pass covers 60 trips in 30 days, and any trips beyond that are priced as single tickets. Riders with a disability are compared on the 3-month pass, because no monthly price was found for them.

## Data notes

- Fares and pass prices are as of December 2026.
- Tickets are priced by the number of stations on the shortest route, counting the one you start from. This matches the operator's own planner, checked on 23 December 2026.
- Travel times are estimates: 2.3 minutes a stop on Line 1, 2 on Lines 2 and 3, and 5 for each change. No official end-to-end time was found for Line 3.
- Zones 1 to 9, and zone 10 from Haroun to El Shams Club, match the operator's website. The rest of zone 10 and all of zone 11 come from a transport news site.
- The real positions of the stations (`geo` in `data/metro.js`) are © OpenStreetMap contributors. The planner uses them only to find the nearest station.
- Line 4 is not included.

## License

- **Code:** [MIT](LICENSE)
- **Map images:** [CC BY 4.0](LICENSE-MAPS.md), so please credit the project when you use them
- **Station positions (`geo` in `data/metro.js`):** © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), Open Database License (ODbL)
- **Fonts in `map-maker/fonts.js`:** SIL Open Font License 1.1, see the `OFL-` files in `map-maker/`

This project is not connected to the Cairo Metro or its operators.
