// The route planner: routes, prices, passes, search and the page itself.
// Expected prices are read from data/metro.js, so a new fare does not break these tests.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { openSite } from './browser.mjs';

const METRO = createRequire(import.meta.url)('../data/metro.js');
const PAGE = 'planner/index.html', RIDERS = ['public', 'senior', 'disability', 'military'];
const { M1, M2, M3 } = METRO.lines, { monorail: MR, lrt: LRT } = METRO.rail, key = s => s.name || s.en;
const SERVICES = [M1, M2, [...M3.trunk, ...M3.north], [...M3.trunk, ...M3.south], [MR.from, ...MR.stops.map(key)], ...LRT.services];
const names = [...METRO.stations, ...MR.stops, ...LRT.stops].map(key), cap = METRO.passes.tripsPerMonth;
const saved = s => ({ 'cairo-metro-trip': JSON.stringify({ lang: 'en', from: 'Maadi', to: 'Heliopolis', who: 0, trips: '40', open: false, ...s }) });

let site;
before(async () => { site = await openSite(); });
after(() => site?.close());

// A second, separate way to find the best trip: walk station by station, where a change costs more than any ride.
const CHANGE = 1000;
const bestFrom = start => {
  const cost = new Map(), queue = [];
  const reach = (v, i, c) => { const k = v * CHANGE + i; if (c < (cost.get(k) ?? Infinity)) { cost.set(k, c); queue.push([v, i, c]); } };
  SERVICES.forEach((s, v) => { const i = s.indexOf(start); if (i >= 0) reach(v, i, 0); });
  while (queue.length) {
    const [v, i, c] = queue.shift();
    if (c > cost.get(v * CHANGE + i)) continue;
    for (const j of [i - 1, i + 1]) if (SERVICES[v][j]) reach(v, j, c + 1);
    SERVICES.forEach((s, w) => { const j = s.indexOf(SERVICES[v][i]); if (w !== v && j >= 0) reach(w, j, c + CHANGE); });
  }
  const best = {};
  for (const [k, c] of cost) { const n = SERVICES[Math.floor(k / CHANGE)][k % CHANGE]; best[n] = Math.min(best[n] ?? Infinity, c); }
  return best;
};

test('every trip is connected, with the fewest changes and then the fewest stops', async () => {
  const all = await site.visit(PAGE, {}, ({ win: { metro: m } }) => {
    const names = Object.keys(m.ST), out = [];
    for (const a of names) for (const b of names) if (a !== b) out.push([a, b, m.routes(a, b).map(r => [r.n, r.legs.map(g => [g.v, m.legStops(g)])])]);
    return out;
  });
  assert.equal(all.length, names.length * (names.length - 1));
  const best = Object.fromEntries(names.map(n => [n, bestFrom(n)]));
  for (const [a, b, routes] of all) {
    const trip = `${a} to ${b}`;
    assert.ok(routes.length, `${trip}: no route`);
    routes.forEach(([n, legs], k) => {
      assert.equal(legs[0][1][0], a, trip);
      assert.equal(legs.at(-1)[1].at(-1), b, trip);
      legs.forEach(([v, stops], i) => {
        if (i) assert.equal(stops[0], legs[i - 1][1].at(-1), `${trip}: a change in two different places`);
        for (let j = 1; j < stops.length; j++) assert.equal(Math.abs(SERVICES[v].indexOf(stops[j]) - SERVICES[v].indexOf(stops[j - 1])), 1, `${trip}: skips a station`);
      });
      assert.equal(n, legs.reduce((t, l) => t + l[1].length - 1, 0), `${trip}: wrong number of stops`);
      if (k) assert.ok(n < routes[k - 1][0] && legs.length > routes[k - 1][1].length, `${trip}: the other route is not shorter`);
    });
    assert.equal((routes[0][1].length - 1) * CHANGE + routes[0][0], best[a][b], `${trip}: not the best route`);
  }
});

test('trains name the right direction', async () => {
  const to = await site.visit(PAGE, {}, ({ win: { metro: m } }) =>
    [['Maadi', 'Sadat'], ['Sadat', 'Maadi'], ['Attaba', 'Nasser'], ['Attaba', 'Sudan'], ['Attaba', 'Wadi El Nile'], ['Sudan', 'Attaba']]
      .map(([a, b]) => m.toward(m.routes(a, b)[0].legs[0])));
  const both = [M3.north.at(-1), M3.south.at(-1)];
  assert.deepEqual(to, [[M1.at(-1)], [M1[0]], both, [both[0]], [both[1]], [M3.trunk[0]]]);
});

test('ticket and pass prices match the data file for every rider', async () => {
  const max = METRO.tickets.at(-1).upTo;
  const got = await site.visit(PAGE, { args: max }, ({ win: { metro: m }, args }) => [0, 1, 2, 3].map(w => ({
    fares: Array.from({ length: args }, (_, i) => m.fare(i + 1, w)), passes: [1, 2, 3, 4, 5, 6].map(z => m.passFor(z, w))
  })));
  const price = (n, r) => (METRO.tickets.find(t => n <= t.upTo) || METRO.tickets.at(-1))[r];
  RIDERS.forEach((r, w) => {
    got[w].fares.forEach((f, i) => {
      // i + 1 stops, plus the station the trip starts from
      assert.equal(f, price(i + 2, r), `${i + 1} stops, ${r}`);
    });
    got[w].passes.forEach((p, i) => assert.deepEqual(p, { p: METRO.passes.prices.find(x => i + 1 <= x.zones)[r], m: METRO.passes.months[r] }, `${i + 1} zones, ${r}`));
  });
});

test('the shortest route sets the ticket price, whichever route is shown', async () => {
  // Checked on cairometro.gov.eg on 23 December 2026: start, end and the number of stations it counts.
  const official = [['Sadat', 'Rod El Farag', 6], ['Sadat', 'Mezallat', 9], ['Sadat', 'Saray El Qobba', 10], ['Helwan', 'El Malek El Saleh', 16],
    ['Adly Mansour', 'El Geish', 17], ['Helwan', 'Ghamra', 23], ['Adly Mansour', 'Sudan', 24], ['Maadi', 'Heliopolis', 21],
    ['Hammamat El Qobba', 'Haroun', 16], ['El Bohouth', 'Sudan', 8], ['Faisal', 'Ring Road', 12], ['Cairo University', 'El Geish', 9], ['Boulak El Dakrour', 'Qobaa', 23]];
  const got = await site.visit(PAGE, { args: official }, ({ win: { metro: m }, args }) => args.map(([a, b]) => {
    const rs = m.routes(a, b); return [rs.at(-1).n + 1, m.ticket(rs, 0)];
  }));
  official.forEach(([a, b, n], i) => assert.deepEqual(got[i], [n, METRO.tickets.find(t => n <= t.upTo).public], `${a} to ${b}`));
});

test('travel times add up the stops on each line and the changes', async () => {
  const { perStop: t, change } = METRO.times;
  const trips = [[M1[0], M1.at(-1)], [M2[0], M2.at(-1)], ['Maadi', 'Heliopolis'], ['Heliopolis', 'Maadi'], ['Sudan', 'El Tawfikia']];
  const stops = (l, a, b) => Math.abs(l.indexOf(a) - l.indexOf(b));
  const [first, ...rest] = await site.visit(PAGE, { storage: saved({}), args: trips }, ({ win: { metro: m }, doc, args }) =>
    [doc.querySelectorAll('#sum b')[2].textContent, ...args.map(([a, b]) => m.minutes(m.routes(a, b)[0]))]);
  const maadi = Math.round(stops(M1, 'Maadi', 'Nasser') * t.M1 + stops(M3.trunk, 'Nasser', 'Heliopolis') * t.M3 + change);
  assert.deepEqual(rest, [Math.round((M1.length - 1) * t.M1), Math.round((M2.length - 1) * t.M2), maadi, maadi, Math.round(2 * t.M3 + change)]);
  assert.equal(first, '~' + maadi);
});

test('the page explains a price that comes from a shorter route', async () => {
  const read = ({ doc }) => [doc.querySelectorAll('#sum b')[3].textContent, doc.querySelector('#out .note')?.textContent || ''];
  const [price, note] = await site.visit(PAGE, { storage: saved({ from: 'Hammamat El Qobba', to: 'Haroun' }) }, read);
  assert.equal(price, String(METRO.tickets.find(t => 16 <= t.upTo).public));
  assert.match(note, /shortest route, which is 16 stations/);
  assert.equal((await site.visit(PAGE, { storage: saved({}) }, read))[1], '');
});

test('the monorail and LRT have their own tickets, added to the metro ticket', async () => {
  const trips = [['Maadi', 'Business District'], ['Heliopolis', 'Arts and Culture City'], ['Knowledge City', 'Strategic Command'], ['Stadium', 'Justice City'], ['Stadium', 'Seventh District'], ['Stadium', 'Marshal Ahmed Ismail'], ['Adly Mansour', 'El Mostakbal'], ['Adly Mansour', 'El Shorouk']];
  const got = await site.visit(PAGE, { args: trips }, ({ win: { metro: m }, args }) => args.map(([a, b]) => [0, 1, 2, 3].map(w => m.parts(m.routes(a, b)[0], w).map(p => [p.sys, p.from, p.to, p.n, p.f]))));
  const metro = n => METRO.tickets.find(t => n + 1 <= t.upTo), rail = (k, n) => METRO.rail[k].tickets.find(t => n + 1 <= t.upTo);
  got.forEach((riders, i) => riders.forEach((ps, w) => {
    assert.equal(ps[0][1], trips[i][0]); assert.equal(ps.at(-1)[2], trips[i][1]);
    // One ticket for each stretch on the same system, so a change at Badr needs no second one.
    ps.forEach((p, j) => { if (j) { assert.notEqual(p[0], ps[j - 1][0]); assert.equal(p[1], ps[j - 1][2]); } });
    for (const [sys, , , n, f] of ps) { const t = sys === 'metro' ? metro(n) : rail(sys, n); assert.equal(f, t[RIDERS[w]] ?? t.public, `${trips[i]} ${RIDERS[w]} ${sys}`); }
  }));
  const price = i => got[i][0].map(p => p[4]);
  assert.deepEqual([0, 2, 3, 4, 5, 6, 7].map(price), [[METRO.tickets.find(t => 17 <= t.upTo).public, MR.tickets[3].public], [LRT.tickets[2].public], [MR.tickets[3].public], [MR.tickets[0].public], [MR.tickets[0].public], [LRT.tickets[0].public], [LRT.tickets[1].public]]);
});

test('other routes are shown only if they are better in some way', async () => {
  const pairs = ['Maadi', 'Giza', 'Stadium', 'Adly Mansour', 'Sudan', 'Marshal Tantawi', 'Justice City', 'Badr', 'Knowledge City', 'Arts and Culture City'];
  const got = await site.visit(PAGE, { args: pairs }, ({ win: { metro: m }, args }) => args.flatMap(a => args.filter(b => b !== a).map(b => [a, b, m.options(a, b, 0).map(o => [o.ch, o.n, o.f, o.t, o.r.legs.every((g, i) => !i || m.legStops(g)[0] === m.legStops(o.r.legs[i - 1]).at(-1))])])));
  for (const [a, b, os] of got) {
    assert.ok(os.length, `${a} to ${b}`); assert.ok(os.every(o => o[4]), `${a} to ${b}: a change in two different places`);
    os.slice(1).forEach(o => assert.ok(!os.some(p => p !== o && p.slice(0, 4).every((x, i) => x <= o[i])), `${a} to ${b}: a route that is no better`));
  }
  const capital = got.find(g => g[0] === 'Maadi' && g[1] === 'Justice City')[2];
  assert.ok(Math.min(...capital.map(o => o[2])) < capital[0][2], 'the cheaper way by LRT is missing');
});

test('a mixed trip explains its tickets, passes and trial stops', async () => {
  const open = (from, to, who = 0, trips = '40') => site.visit(PAGE, { width: 390, storage: saved({ from, to, who, trips, open: true }) }, ({ doc }) => {
    const other = doc.querySelector('[data-alt]'), was = doc.getElementById('sum').innerText, out = { all: doc.getElementById('out').innerText, sum: was, pass: doc.getElementById('reg').innerText };
    if (other) { other.click(); out.changed = doc.getElementById('sum').innerText !== was; doc.querySelector('[data-alt="0"]').click(); out.back = doc.getElementById('sum').innerText === was; }
    return out;
  });
  const a = await open('Maadi', 'Business District');
  assert.match(a.all, /You need 2 separate tickets: metro EGP \d+ \+ monorail EGP 80/); assert.match(a.all, /Change at Stadium to the monorail, with a new ticket/); assert.match(a.sum, /EGP in all/);
  assert.match(a.pass, /Yes, buy the .*monorail pass/); assert.ok(a.changed && a.back, 'the other route does not open or close');
  assert.match((await open('Badr', 'Strategic Command')).all, /trial service/); assert.match((await open('Adly Mansour', 'Knowledge City')).all, /every 30 to 40 minutes/);
  assert.match((await open('Adly Mansour', 'Badr', 1)).all, /No reduced LRT ticket/); assert.match((await open('Adly Mansour', 'Badr', 0, '2')).pass, /No, stick with single tickets/);
});

test('a monorail pass is spread over the 60 days or 60 trips it lasts', async () => {
  const got = await site.visit(PAGE, {}, ({ win: { metro: m } }) => { const [p] = m.parts(m.routes('Stadium', 'Justice City')[0], 0); return [10, 30, 45, 60, 90].map(n => m.passMonth(p, n)); });
  const p = MR.passes.prices.at(-1).public; assert.deepEqual(got, [p / 2, p / 2, p * .75, p, p * 1.5]);
});

test('a pass saves nothing on trips beyond its limit', async () => {
  const got = await site.visit(PAGE, { args: cap }, ({ win: { metro: m }, args: c }) =>
    [m.saving(1, 10, { p: 400, m: 1 }), m.saving(c, 10, { p: 400, m: 1 }), m.saving(c + 50, 10, { p: 400, m: 1 }), m.saving(c, 5, { p: 200, m: 3 })]);
  assert.deepEqual(got, [-390, cap * 10 - 400, cap * 10 - 400, cap * 15 - 200]);
});

test('search finds every station by its English and Arabic name', async () => {
  const missed = await site.visit(PAGE, {}, ({ win: { metro: m } }) =>
    Object.values(m.ST).flatMap(s => [s.en, s.ar, s.en.toUpperCase()].filter(q => m.search(q)[0] !== s.en).map(q => `${q} gives ${m.search(q)[0]}`)));
  assert.deepEqual(missed, []);
});

test('search treats Arabic spelling variants as the same letters', async () => {
  const same = await site.visit(PAGE, {}, ({ win: { metro: m } }) => {
    const loose = t => t.replace(/[أإآ]/g, 'ا').replace(/ئ/g, 'ي').replace(/ة/g, 'ه').replace(/ى/g, 'ي'), list = q => m.search(q).join();
    return Object.values(m.ST).filter(s => list(loose(s.ar)) !== list(s.ar)).map(s => s.ar);
  });
  assert.deepEqual(same, []);
});

test('search copes with spelling, nicknames and nonsense', async () => {
  const cases = { ramses: 'Al Shohadaa', heliopols: 'Heliopolis', dokk: 'Dokki', 'american university': 'Investors', octagon: 'Strategic Command', shohada: 'Al Shohadaa', 'الجيزه': 'Giza', 'ناصر': 'Nasser' };
  const got = await site.visit(PAGE, { args: Object.keys(cases) }, ({ win: { metro: m }, args }) => [args.map(q => m.search(q)[0]), m.search('qqqqqqqq')]);
  assert.deepEqual(got, [Object.values(cases), []]);
});

test('choosing stations, swapping and unfolding stops work on a phone', async () => {
  const r = await site.visit(PAGE, { width: 390, storage: saved({}) }, ({ win, doc }) => {
    const $ = i => doc.getElementById(i), sum = () => $('sum').innerText.replace(/\s+/g, ' ');
    const pick = (id, text) => {
      $(id).focus(); $(id).value = text; $(id).dispatchEvent(new win.Event('input', { bubbles: true }));
      $(id).dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    };
    const out = { first: sum() };
    pick('from', 'giza'); pick('to', 'adly');
    out.picked = [$('from').value, $('to').value]; out.trip = sum();
    const shown = () => [...doc.querySelectorAll('#out li:not(.more)')].filter(e => !e.hidden).length, few = shown();
    doc.querySelector('[data-leg]').click();
    out.unfolded = shown() > few && doc.querySelector('[data-leg]').getAttribute('aria-expanded') === 'true';
    $('swap').click(); out.swapped = [$('from').value, $('to').value]; out.back = sum();
    pick('to', $('from').value); out.same = sum();
    return out;
  });
  assert.deepEqual(r.picked, ['Giza', 'Adly Mansour']);
  assert.notEqual(r.trip, r.first);
  assert.ok(r.unfolded, 'the stops in between did not unfold');
  assert.deepEqual(r.swapped, ['Adly Mansour', 'Giza']);
  assert.equal(r.back, r.trip, 'the way back differs');
  assert.match(r.same, /already there/);
});

// Opens the start box, types, and picks "Use current location". `give` is what the browser answers.
const useLocation = give => site.visit(PAGE, { width: 390, storage: saved({ from: 'Giza', to: 'Maadi' }), args: give }, async ({ win, doc, args }) => {
  const calls = []; Object.defineProperty(win.navigator, 'geolocation', { value: { getCurrentPosition: (ok, no) => calls.push([ok, no]) } });
  const $ = i => doc.getElementById(i), type = t => { $('from').focus(); $('from').value = t; $('from').dispatchEvent(new win.Event('input')); }, first = () => $('from-l').children[0].textContent;
  const out = { opened: calls.length }; type('dok'); out.first = first(); out.typed = calls.length;
  $('to').focus(); $('to').value = 'd'; $('to').dispatchEvent(new win.Event('input')); out.end = $('to-l').textContent.includes('current location');
  type('zzzz'); out.none = first(); type('dok'); $('from-l').children[0].click(); out.asked = calls.length; out.waiting = $('where').textContent;
  if (args.change) { type('opera'); $('from').dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Enter', cancelable: true })); }
  if (args.error) calls[0][1]({ code: args.error }); else calls[0][0]({ coords: { latitude: args.at[0], longitude: args.at[1], accuracy: args.accuracy || 20 } });
  return { ...out, from: $('from').value, says: $('where').textContent };
});

test('current location is the first start option, and is asked for only when picked', async () => {
  const r = await useLocation({ at: [30.0375, 31.2115] });
  assert.equal(r.opened + r.typed, 0, 'asked before the option was picked');
  assert.match(r.first, /^Use current location/); assert.match(r.none, /^Use current location/); assert.equal(r.end, false);
  assert.equal(r.asked, 1); assert.match(r.waiting, /Finding/);
  assert.equal(r.from, 'Dokki'); assert.match(r.says, /^Dokki is the nearest station, about \d+ m away/);
});

test('current location copes with refusal, no signal, distance and a change of mind', async () => {
  const keeps = async (give, says) => { const r = await useLocation(give); assert.equal(r.from, 'Giza'); assert.match(r.says, says); };
  await keeps({ error: 1 }, /blocked/); await keeps({ error: 3 }, /could not be found/); await keeps({ at: [31.2, 29.92] }, /too far.* km away/);
  assert.match((await useLocation({ at: [30.0375, 31.2115], accuracy: 3000 })).says, /only approximate/);
  const late = await useLocation({ at: [29.85, 31.33], change: true }); assert.deepEqual([late.from, late.says], ['Opera', '']);
});

test('coordinates and Google Maps links are understood in every usual form', async () => {
  const at = [30.0444, 31.2357], good = ['30.0444, 31.2357', '30.0444 31.2357', '(30.0444,31.2357)', '٣٠٫٠٤٤٤، ٣١٫٢٣٥٧', '30.0444° N, 31.2357° E', 'N30.0444 E31.2357', '31.2357E, 30.0444N', '30.0444 شمالًا، 31.2357 شرقًا',
    `30°02'39.8"N 31°14'08.5"E`, `30°02′39.8″N, 31°14′08.5″E`, `30° 2' 39.8" N 31° 14' 8.5" E`, `30°02'39.8"N31°14'08.5"E`, `30°2.664'N 31°14.142'E`, `\u200e30°02'39.8"N 31°14'08.5"E`, `30°02'39.8" 31°14'08.5"`, `30°02'39.8''N 31°14'08.5''E`,
    'geo:30.0444,31.2357?z=17', 'https://www.google.com/maps?q=30.0444,31.2357', 'https://maps.google.com/?q=30.0444,31.2357&z=15', 'https://www.google.com/maps/search/?api=1&query=30.0444%2C31.2357',
    'https://www.google.com/maps/search/30.0444,+31.2357?entry=tts', 'https://www.google.com.eg/maps/@30.0444,31.2357,17z', `https://www.google.com/maps/place/30%C2%B002'39.8%22N+31%C2%B014'08.5%22E/@30.1,31.5,17z`,
    'https://www.google.com/maps/place/Tahrir+Square/@30.1,31.5,17z/data=!3m1!4b1!4m6!3m5!1s0x145840c7:0x2a!8m2!3d30.0444!4d31.2357!16s', 'https://www.google.com/maps/dir/30.1,31.4/30.0444,31.2357/@30.07,31.3,13z',
    'https://www.google.com/maps/dir/A/B/@30.07,31.3,13z/data=!4m9!1m2!1m1!1s0x1!1m5!1m1!1s0x2!2m2!1d31.2357!2d30.0444!3e3', 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3453.6!2d31.2357!3d30.0444!2m3', 'Tahrir Square https://maps.google.com/?q=30.0444,31.2357'];
  const other = { 'https://maps.app.goo.gl/AbC123': { short: true, link: 'https://maps.app.goo.gl/AbC123' }, 'Cairo Tower http://goo.gl/maps/AbC123': { short: true, link: 'https://goo.gl/maps/AbC123' }, 'maps.app.goo.gl/AbC?g_st=ic': { short: true, link: 'https://maps.app.goo.gl/AbC?g_st=ic' },
    'https://maps.google.com/?q=Egyptian+Museum&ftid=0x1458b14d72adf029:0x9a38f9bbb6edbfe4&entry=gps': { empty: true }, 'https://www.google.com/maps/place/Tahrir+Square': { empty: true }, '30.0444': null, '30 31': null, '95.5, 31.2': null, '30.5N 31.5N': null, 'R1 District': null, 'الجيزة': null, 'شرق النيل': null, 'https://example.com/?q=30.1,31.2': null, '-30.5, 31.2': { p: [-30.5, 31.2] } };
  const got = await site.visit(PAGE, { args: [good, Object.keys(other)] }, ({ win: { STATIONS: s }, args }) => args.map(a => a.map(s.place)));
  good.forEach((t, i) => assert.ok(got[0][i]?.p && got[0][i].p.every((x, j) => Math.abs(x - at[j]) < .0002), `${t} gives ${JSON.stringify(got[0][i])}`));
  assert.deepEqual(got[1], Object.values(other));
});

test('a pasted place lists the three nearest stations, and the distance stays visible', async () => {
  const places = [[31.2, 29.92], 'https://www.google.com/maps/place/Giza'];
  for (const lang of ['en', 'ar']) {
    const r = await site.visit('index.html', { width: 390, storage: { ...saved({ from: 'Giza', to: 'Maadi' }), 'cairo-metro-lang': lang }, args: places.map(String) }, async page => {
      const $ = i => page.doc.getElementById(i), type = (id, t) => { $(id).focus(); $(id).value = t; $(id).dispatchEvent(new page.win.Event('input')); }, enter = id => $(id).dispatchEvent(new page.win.KeyboardEvent('keydown', { key: 'Enter', cancelable: true }));
      const rows = id => [...$(id + '-l').querySelectorAll('[data-n]')].filter(e => e.dataset.n !== '#here'), out = {};
      type('to', '30.0444, 31.2357'); out.list = rows('to').map(e => [e.dataset.n, e.querySelector('.far').textContent]); enter('to'); out.to = $('to').value;
      type('from', `30°02'15.0"N 31°12'41.4"E`); rows('from')[1].click(); out.from = $('from').value; out.says = [...$('where').children].map(e => e.textContent);
      out.none = page.args.map(t => { type('from', t); return [rows('from').length, $('from-l').querySelector('.none').textContent]; }); $('from').blur(); out.kept = $('where').children.length;
      type('to', 'giza'); out.plain = rows('to')[0].querySelector('.far') === null; enter('to'); out.after = [...$('where').children].length;
      out.fits = page.doc.documentElement.scrollWidth <= page.win.innerWidth; return out;
    });
    const name = n => { const s = METRO.stations.find(s => s.en === n); return lang === 'ar' ? s.ar : n; };
    assert.equal(r.list.length, 3); assert.equal(r.list[0][0], 'Sadat'); for (const [, d] of r.list) assert.match(d, lang === 'ar' ? /^\d+ متر|كم$/ : /^\d+(\.\d)? k?m$/);
    assert.equal(r.to, name('Sadat')); assert.equal(r.says.length, 2); assert.ok(r.says[0].includes(r.from) && r.says[1].includes(r.to)); if (lang === 'en') assert.match(r.says[1], /^Sadat is about \d+ m from the place you entered, in a straight line/);
    assert.deepEqual(r.none.map(x => x[0]), [0, 0]); if (lang === 'en') r.none.forEach((x, i) => assert.match(x[1], [/too far/, /no coordinates/][i]));
    assert.deepEqual([r.kept, r.after, r.plain, r.fits], [2, 1, true, true]);
  }
});

test('a short link is opened by the server once, and says so when that fails', async () => {
  const r = await site.visit(PAGE, { width: 390 }, async ({ win, doc, wait }) => {
    const $ = i => doc.getElementById(i), type = t => { $('to').focus(); $('to').value = t; $('to').dispatchEvent(new win.Event('input')); }, rows = () => [...$('to-l').querySelectorAll('[data-n]')].map(e => e.dataset.n), none = () => $('to-l').querySelector('.none')?.textContent || '';
    const asked = [], answer = { a: { p: [30.0444, 31.2357] }, b: { empty: true } }; win.fetch = async (url, o) => { asked.push([url, o.method, o.body]); const x = answer[o.body.at(-1)]; if (!x) throw new Error('offline'); return new win.Response(JSON.stringify(x)); };
    const out = {}; type('Tahrir https://maps.app.goo.gl/a'); out.first = none(); await wait(() => rows().length, 'the stations'); out.rows = rows(); type(''); type('https://maps.app.goo.gl/a'); out.again = rows();
    $('to').dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Enter', cancelable: true })); out.to = $('to').value; out.says = $('where').textContent;
    type('https://maps.app.goo.gl/b'); await wait(() => !/Opening/.test(none()), 'the answer'); out.empty = none(); type('https://maps.app.goo.gl/c'); await wait(() => !/Opening/.test(none()), 'the answer'); out.failed = none(); out.asked = asked; return out;
  });
  assert.match(r.first, /Opening the link/); assert.equal(r.rows[0], 'Sadat'); assert.equal(r.rows.length, 3); assert.deepEqual(r.again, r.rows); assert.equal(r.to, 'Sadat'); assert.match(r.says, /in a straight line/);
  assert.match(r.empty, /no coordinates/); assert.match(r.failed, /could not be opened/); assert.deepEqual(r.asked, ['a', 'b', 'c'].map(x => ['/api/place', 'POST', 'https://maps.app.goo.gl/' + x]));
});

test('each station is the nearest one to itself', async () => {
  const wrong = await site.visit(PAGE, { args: [...METRO.stations, ...MR.stops, ...LRT.stops].map(s => [key(s), s.geo]) }, ({ win: { metro: m }, args }) => args.filter(([n, g]) => m.nearest(g).n !== n).map(a => a[0]));
  assert.deepEqual(wrong, []);
});

test('the language button switches the page, and the choice is remembered', async () => {
  const r = await site.visit(PAGE, { width: 390, storage: saved({}) }, async page => {
    const look = () => { const d = page.doc, h = d.documentElement; return [h.lang, h.dir, d.getElementById('from').value, h.scrollWidth <= page.win.innerWidth]; };
    const out = [look()];
    page.doc.getElementById('lang').click(); out.push(look());
    await page.reload(); out.push(look());
    page.doc.getElementById('lang').click(); out.push(look());
    return out;
  });
  const maadi = METRO.stations.find(s => s.en === 'Maadi').ar, en = ['en', 'ltr', 'Maadi', true], ar = ['ar', 'rtl', maadi, true];
  assert.deepEqual(r, [en, ar, ar, en]);
});

test('both languages show complete text for every rider and trip count', async () => {
  const ends = ['Helwan', 'Sudan', 'Wadi El Nile', 'Adly Mansour', 'Hesham Barakat (Monorail)', 'Knowledge City', 'Strategic Command'];
  for (const lang of ['en', 'ar']) {
    const bad = await site.visit(PAGE, { width: 390, storage: saved({ lang, open: true }), args: { ends, trips: ['', '1', '2', '40', String(cap), String(cap + 1), String(cap + 2), '999'] } }, ({ win, doc, args }) => {
      const $ = i => doc.getElementById(i), bad = [];
      const pick = (id, n) => { $(id).value = n; $(id).dispatchEvent(new win.Event('input')); $(id).dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Enter', cancelable: true })); };
      for (const a of args.ends) for (const b of args.ends) {
        if (a === b) continue;
        pick('from', a); pick('to', b);
        for (const w of [0, 1, 2, 3]) {
          $('w' + w).click();
          for (const t of args.trips) {
            $('trips').value = t; $('trips').dispatchEvent(new win.Event('input'));
            const text = doc.body.innerText, where = `${a} to ${b}, rider ${w}, ${t} trips`;
            if (/undefined|NaN|null|Infinity|\[object/.test(text)) bad.push(where + ': broken text');
            if (!$('verdict').innerText.trim()) bad.push(where + ': no answer about the pass');
          }
        }
        if (doc.querySelector('.sum').scrollWidth > doc.querySelector('.sum').clientWidth) bad.push(`${a} to ${b}: the summary does not fit`);
        if (doc.documentElement.scrollWidth > win.innerWidth) bad.push(`${a} to ${b}: wider than the phone`);
      }
      return bad;
    });
    assert.deepEqual(bad, [], lang);
  }
});

test('the pass advice follows the numbers', async () => {
  // One zone and a short ride, so the ticket price is the first one.
  const [a, b] = [M1[0], M1[1]], ticket = METRO.tickets[0].public, pass = METRO.passes.prices[0].public;
  const even = pass / ticket, more = Math.min(cap, Math.floor(even) + 1), fewer = Math.ceil(even) - 1;
  const say = await site.visit(PAGE, { storage: saved({ from: a, to: b, open: true }), args: [fewer, more, '٤٠'] }, ({ win, doc, args }) => args.map(n => {
    const t = doc.getElementById('trips'); t.value = n; t.dispatchEvent(new win.Event('input'));
    return [doc.querySelector('#verdict .say').textContent, t.value];
  }));
  assert.match(say[0][0], new RegExp(`^No.* EGP ${pass - fewer * ticket} more`));
  if (more > even) assert.match(say[1][0], new RegExp(`^Yes.* EGP ${more * ticket - pass} `));
  assert.equal(say[2][1], '40', 'Arabic digits are not understood');
});

test('damaged saved settings do not break the page', async () => {
  for (const s of ['{broken', 'null', '{"from":"Atlantis","to":"Giza"}', JSON.stringify({ from: 'Giza', to: 'Sadat', who: 9, trips: 'x', lang: 'fr' })]) {
    const text = await site.visit(PAGE, { storage: { 'cairo-metro-trip': s } }, ({ doc }) => doc.getElementById('sum').innerText);
    assert.match(text, /stop/, s);
  }
});
