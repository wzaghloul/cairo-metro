# Cairo Metro

A bilingual (Arabic and English) schematic map of Cairo Metro Lines 1 to 3, and a route planner. Unofficial.

## Files

- `map/index.html`: the map as a web page
- `map/cairo-metro-map.pdf` and `.png`: the map for printing or sharing
- `map/source.dc.html`: the map's source; station positions, labels and landmarks are in the arrays near the end
- `map/build.mjs`: rebuilds `map/index.html` from the source with `node map/build.mjs`
- `map-maker/index.html`: makes custom versions of the map. Switch zones, landmarks and each kind of logo on or off, pick the language, and save as PNG or SVG. The stations for each logo are listed in `LOGOS` in the script
- `map-maker/fonts.js`: Fira Sans Condensed and Cairo (SIL Open Font License 1.1), embedded so that saved maps keep their lettering
- `planner/index.html`: the route planner, with all station and fare data in the script

Open either `index.html` in a browser. Nothing needs installing. The pages load their fonts from Google Fonts and use system fonts offline.

The PDF and PNG are exports, so `build.mjs` does not update them.

## How the planner chooses a route

It picks the fewest changes first, then the fewest stops. Line 3 is treated as two services that split at Kit Kat, so going from one western branch to the other counts as a change.

## Is a pass worth it?

The "Regular trip?" section compares single tickets with a monthly pass for the route shown. A monthly pass covers 60 trips in 30 days, and any trips beyond that are priced as single tickets. Riders with a disability are compared on the 3-month pass, because no monthly price was found for them.

## Data notes

- Fares and pass prices are as of December 2026.
- It is not confirmed whether the starting station counts towards a fare. Trips of exactly 9, 16 or 23 stops show both possible prices.
- Zones 1 to 9, and zone 10 from Haroun to El Shams Club, match the operator's website. The rest of zone 10 and all of zone 11 come from a transport news site.
- Line 4 is not included.

## License

- **Code:** [MIT](LICENSE)
- **Map images:** [CC BY 4.0](LICENSE-MAPS.md), so please credit the project when you use them
- **Fonts in `map-maker/fonts.js`:** SIL Open Font License 1.1, see the `OFL-` files in `map-maker/`

This project is not connected to the Cairo Metro or its operators.
