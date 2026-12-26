// Checks data/metro.js for mistakes. Run: node tools/check.mjs
import { createRequire } from 'node:module';
const M = createRequire(import.meta.url)('../data/metro.js');
const bad = [], say = t => bad.push(t);
const { M1, M2, M3 } = M.lines;
const lines = { M1, M2, 'M3 trunk': M3.trunk, 'M3 north': M3.north, 'M3 south': M3.south };
const names = M.stations.map(s => s.en), known = new Set(names);
const twice = a => a.filter((x, i) => a.indexOf(x) !== i);

for (const n of twice(names)) say(`Station listed twice: ${n}`);
for (const [l, a] of Object.entries(lines)) {
  for (const n of a) if (!known.has(n)) say(`${l} has a station with no entry in stations: ${n}`);
  for (const n of twice(a)) say(`${l} lists ${n} twice`);
}
const used = new Set(Object.values(lines).flat());
for (const s of M.stations) {
  if (!used.has(s.en)) say(`${s.en} is not on any line`);
  if (!/[\u0621-\u064a]/.test(s.ar || '')) say(`${s.en} has no Arabic name`);
  if (!M.zoneNumbers[s.zone]) say(`${s.en} is in zone ${s.zone}, which does not exist`);
  if (!(s.at?.length === 2 && s.at[0] > 0 && s.at[0] < 2120 && s.at[1] > 170 && s.at[1] < 3000)) say(`${s.en} is off the map`);
  if (!'rlab'.includes(s.label || '?')) say(`${s.en} needs a label side: r, l, a or b`);
  const at = [M1, M2, [...M3.trunk, ...M3.north, ...M3.south]].filter(l => l.includes(s.en)).length;
  if ((at > 1) !== (s.kind === 'change')) say(`${s.en} is on ${at} line(s), but its kind is ${s.kind || 'not set'}`);
}
for (const [k, a] of Object.entries(M.logos)) {
  for (const n of a) if (!known.has(n)) say(`The ${k} logo names an unknown station: ${n}`);
  for (const n of twice(a)) say(`The ${k} logo lists ${n} twice`);
}
for (const n of M.zonesToConfirm) if (!known.has(n)) say(`zonesToConfirm has an unknown station: ${n}`);
const rising = (a, k) => a.every((x, i) => !i || x[k] > a[i - 1][k]);
if (!rising(M.tickets, 'upTo')) say('Tickets are not in order');
if (!rising(M.passes.prices, 'zones')) say('Passes are not in order');
for (const r of ['public', 'senior', 'military', 'disability'])
  for (const p of [...M.tickets, ...M.passes.prices]) if (!(p[r] > 0)) say(`A price is missing for ${r}`);
for (const [k, v] of [...['M1', 'M2', 'M3'].map(l => [l, M.times?.perStop?.[l]]), ['a change', M.times?.change]]) if (!(v > 0)) say(`The travel time is missing for ${k}`);
// Real positions: in Greater Cairo, and never far from the next station on the line.
const geo = Object.fromEntries(M.stations.map(s => [s.en, s.geo])), km = ([a, b], [c, d]) => Math.hypot((a - c) * 111.2, (b - d) * 96.2);
for (const s of M.stations) if (!(s.geo?.length === 2 && s.geo[0] > 29.7 && s.geo[0] < 30.4 && s.geo[1] > 31 && s.geo[1] < 31.7)) say(`${s.en} has no real position in Greater Cairo`);
for (const l of [M1, M2, [...M3.trunk, ...M3.north], [M3.trunk.at(-1), ...M3.south]]) l.forEach((n, i) => {
  if (i && geo[n]?.length === 2 && geo[l[i - 1]]?.length === 2 && km(geo[n], geo[l[i - 1]]) > 3) say(`${l[i - 1]} and ${n} are too far apart. Check their real positions`);
});
// The monorail and LRT: every stop named in both languages, on the wide map, and counted correctly.
const rail = Object.entries(M.rail), shared = 'Arts and Culture City';
for (const [k, r] of rail) {
  if (!known.has(r.from)) say(`The ${k} starts at an unknown metro station: ${r.from}`);
  for (const n of twice(r.stops.map(s => s.en))) say(`The ${k} lists ${n} twice`);
  for (const s of r.stops) {
    if (!/[\u0621-\u064a]/.test(s.ar || '')) say(`${s.en} (${k}) has no Arabic name`);
    if (!(s.at?.length === 2 && s.at[0] > 0 && s.at[0] < 3260 && s.at[1] > 170 && s.at[1] < 3000)) say(`${s.en} (${k}) is off the map`);
  }
  // Plus the metro station, and for the LRT the stop that is listed with the monorail.
  const n = r.stops.length + 1 + (k === 'lrt' ? 1 : 0);
  if (n !== r.count) say(`The ${k} has ${n} stops, but its count says ${r.count}`);
}
for (const [k, r] of rail) {
  const key = s => s.name || s.en, all = new Set([r.from, shared, ...r.stops.map(key)]), pos = Object.fromEntries([...M.stations, ...rail.flatMap(([, x]) => x.stops)].map(s => [key(s), s.geo]));
  for (const s of r.stops) {
    if (known.has(key(s))) say(`${key(s)} (${k}) has the same name as a metro station. Give it a name of its own`);
    if (!(s.geo?.length === 2 && s.geo[0] > 29.8 && s.geo[0] < 30.4 && s.geo[1] > 31.2 && s.geo[1] < 32)) say(`${s.en} (${k}) has no real position`);
  }
  for (const line of r.services || [[r.from, ...r.stops.map(key)]]) line.forEach((n, i) => {
    if (!all.has(n)) say(`A ${k} service has an unknown stop: ${n}`);
    else if (i && pos[n] && pos[line[i - 1]] && km(pos[n], pos[line[i - 1]]) > 10) say(`${line[i - 1]} and ${n} (${k}) are too far apart. Check their real positions`);
  });
  if (r.services) for (const s of r.stops) if (!r.services.flat().includes(key(s))) say(`${s.en} is on no ${k} service`);
  for (const t of [r.tickets, r.passes.prices]) { if (!t.every((x, i) => x.public > 0 && (!i || x.upTo > t[i - 1].upTo))) say(`The ${k} prices are wrong or out of order`); if (t.at(-1).upTo < r.count) say(`The ${k} prices stop before the longest trip`); }
}
for (const l of ['MR', 'LRT']) if (!(M.times.perStop[l] > 0)) say(`The travel time is missing for ${l}`);
if (!(M.times.systemChange > 0)) say('The time for changing between systems is missing');
if (!M.rail.monorail.stops.some(s => s.en === shared)) say(`${shared} is missing from the monorail`);

console.log(bad.length ? bad.join('\n') : `All good: ${names.length} stations, ${M.landmarks.length} landmarks.`);
process.exitCode = bad.length ? 1 : 0;
