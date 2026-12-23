// The route planner: routes, prices, passes, search and the page itself.
// Expected prices are read from data/metro.js, so a new fare does not break these tests.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { openSite } from './browser.mjs';

const METRO = createRequire(import.meta.url)('../data/metro.js');
const PAGE = 'planner/index.html', RIDERS = ['public', 'senior', 'disability', 'military'];
const { M1, M2, M3 } = METRO.lines, SERVICES = [M1, M2, [...M3.trunk, ...M3.north], [...M3.trunk, ...M3.south]];
const names = METRO.stations.map(s => s.en), cap = METRO.passes.tripsPerMonth;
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
  const cases = { ramses: 'Al Shohadaa', heliopols: 'Heliopolis', dokk: 'Dokki', shohada: 'Al Shohadaa', 'الجيزه': 'Giza', 'ناصر': 'Nasser' };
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

test('each station is the nearest one to itself', async () => {
  const wrong = await site.visit(PAGE, { args: METRO.stations.map(s => [s.en, s.geo]) }, ({ win: { metro: m }, args }) => args.filter(([n, g]) => m.nearest(g).n !== n).map(a => a[0]));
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
  const ends = ['Helwan', 'Giza', 'Sudan', 'Wadi El Nile', 'Adly Mansour', 'Nasser'];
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
