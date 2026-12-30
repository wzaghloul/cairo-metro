// The home, map and about pages, and the menu and language that all pages share.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { openSite } from './browser.mjs';

const METRO = createRequire(import.meta.url)('../data/metro.js'), { MAPS, mapFile } = createRequire(import.meta.url)('../map/maps.js');
const PAGES = ['index.html', 'planner/index.html', 'map/index.html', 'about/index.html'];
let site;
before(async () => { site = await openSite(); });
after(() => site?.close());

test('every page has the same menu, marks itself, and does not link the map maker', async () => {
  for (const [i, page] of PAGES.entries()) {
    const r = await site.visit(page, { width: 390 }, ({ win, doc }) => {
      const a = [...doc.querySelectorAll('.bar nav a')];
      return [a.map(x => new win.URL(x.href).pathname), a.findIndex(x => x.getAttribute('aria-current')), doc.querySelectorAll('a[href*="map-maker"]').length];
    });
    assert.deepEqual(r, [['/', '/planner/', '/map/', '/about/'], i, 0], page);
  }
});

test('the language carries over from page to page, and every page fits a phone in both', async () => {
  for (const page of PAGES) for (const width of [320, 390]) for (const lang of ['en', 'ar']) {
    const r = await site.visit(page, { width, storage: { 'cairo-metro-lang': lang } }, ({ win, doc }) => {
      const h = doc.documentElement;
      return [h.lang, h.dir, h.scrollWidth <= win.innerWidth, doc.querySelector('#lang .on').textContent, /undefined|NaN|null|\[object/.test(doc.body.innerText)];
    });
    assert.deepEqual(r, [lang, lang === 'ar' ? 'rtl' : 'ltr', true, lang === 'ar' ? 'العربية' : 'English', false], `${page} ${width} ${lang}`);
  }
});

test('on a phone, the menu and the language button share one row in both languages', async () => {
  // 390 for the phone, plus 15 for the scroll bar that only computers have.
  // These two pages carry their own font. The others would use whatever font this computer has, as the tests are offline.
  for (const page of ['index.html', 'map/index.html']) for (const lang of ['en', 'ar']) {
    const h = await site.visit(page, { width: 405, storage: { 'cairo-metro-lang': lang } }, ({ doc }) => doc.querySelector('.bar').offsetHeight);
    assert.ok(h < 60, `${page} ${lang}: ${h}px high`);
  }
});

test('map labels stay in place on Arabic pages', async () => {
  for (const page of ['index.html', 'map/index.html']) {
    const d = await site.visit(page, { storage: { 'cairo-metro-lang': 'ar' } }, async ({ win, doc, wait }) =>
      win.getComputedStyle(await wait(() => doc.querySelector('main svg text'), 'the map')).direction);
    assert.equal(d, 'ltr', page);
  }
});

test('the language button changes the page and is remembered', async () => {
  const r = await site.visit('about/index.html', {}, async page => {
    const h = () => page.doc.querySelector('h1').innerText.trim(), out = [h()];
    page.doc.getElementById('lang').click(); out.push(h()); await page.reload(); out.push(h());
    return out;
  });
  assert.deepEqual(r, ['About this site', 'عن الموقع', 'عن الموقع']);
});

test('the home page has the search boxes of the planner, and sends the trip to it', async () => {
  const run = ({ win, doc }) => {
    const $ = i => doc.getElementById(i), type = (id, t) => { $(id).focus(); $(id).value = t; $(id).dispatchEvent(new win.Event('input')); }, list = id => [...$(id + '-l').querySelectorAll('[data-n]')].map(e => e.dataset.n);
    const out = { start: [$('from').value, $('to').value], selects: doc.querySelectorAll('select').length };
    type('from', ''); out.all = list('from'); type('to', 'new cap'); out.some = list('to');
    type('from', 'dokk'); $('from').dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Enter', cancelable: true })); $('lang').click(); out.kept = $('from').value; $('lang').click(); out.back = $('from').value;
    if ($('trip')) out.goes = new win.URL($('trip').action).pathname + '?' + new win.URLSearchParams(new win.FormData($('trip')));
    return out;
  };
  const trip = { 'cairo-metro-trip': JSON.stringify({ from: 'Giza', to: 'Nasser' }) };
  const { goes, ...home } = await site.visit('index.html', { width: 390, storage: trip }, run), planner = await site.visit('planner/index.html', { width: 390, storage: trip }, run);
  assert.deepEqual(home, planner);
  assert.deepEqual([home.start, home.selects, home.kept, home.back], [['Giza', 'Nasser'], 0, METRO.stations.find(s => s.en === 'Dokki').ar, 'Dokki']);
  assert.equal(home.all[0], '#here'); assert.equal(home.all.length, 1 + METRO.stations.length + METRO.rail.monorail.stops.length + METRO.rail.lrt.stops.length); assert.ok(home.some.includes('Justice City'));
  assert.equal(goes, '/planner/?from=Dokki&to=Nasser');
});

test('the home page shows the metro ticket prices', async () => {
  const prices = await site.visit('index.html', {}, ({ doc }) => [...doc.querySelectorAll('#prices td')].map(t => parseInt(t.textContent.replace(/\D/g, ''))));
  assert.deepEqual(prices, METRO.tickets.map(t => t.public));
});

test('on a computer, the map opens between whole and full width, and the wheel zooms towards the pointer', async () => {
  const r = await site.visit('map/index.html', { width: 1280, height: 800 }, ({ win, doc }) => {
    const v = doc.getElementById('view'), svg = v.querySelector('svg'), box = () => svg.getBoundingClientRect(), a = v.getBoundingClientRect(); let s = box();
    const opened = s.width / a.width, kitkat = s.top + 1100 / 3000 * s.height, seen = kitkat > a.top && kitkat < a.bottom;
    doc.getElementById('fit').click(); s = box();
    const inside = s.top >= a.top - 1 && s.bottom <= a.bottom + 1 && s.left >= a.left && s.right <= a.right, centred = Math.abs(s.left - a.left - (a.right - s.right)) < 3;
    const wheel = () => v.dispatchEvent(new win.WheelEvent('wheel', { deltaY: -120, clientX: 640, clientY: 500, bubbles: true, cancelable: true }));
    for (let i = 0; i < 6; i++) wheel(); const p = box(), at = [(640 - p.left) / p.width, (500 - p.top) / p.height]; wheel(); const q = box();
    return { opened, seen, fits: s.width / a.width, inside, centred, grew: p.width / s.width, drift: Math.max(Math.abs(at[0] - (640 - q.left) / q.width), Math.abs(at[1] - (500 - q.top) / q.height)), hint: doc.getElementById('hint').hidden };
  });
  assert.ok(r.opened > r.fits * 1.25 && r.opened < .85, `opens at ${r.opened} of the width, fits at ${r.fits}`); assert.ok(r.seen);
  assert.ok(r.inside && r.centred); assert.ok(r.grew > 4, `grew ${r.grew}`); assert.ok(r.drift < .01, `moved by ${r.drift}`); assert.ok(r.hint);
});

test('a planner link opens its trip, and a wrong one is ignored', async () => {
  const read = ({ win, doc }) => [doc.getElementById('from').value, doc.getElementById('to').value, win.location.search];
  assert.deepEqual(await site.visit('planner/index.html?from=Dokki&to=St.%20Teresa', {}, read), ['Dokki', 'St. Teresa', '']);
  assert.deepEqual((await site.visit('planner/index.html?from=Atlantis&to=Giza', {}, read)).slice(0, 2), ['Maadi', 'Heliopolis']);
});

test('the map zooms, fits again, and keeps the middle in place', async () => {
  const r = await site.visit('map/index.html', { width: 390 }, ({ doc }) => {
    const v = doc.getElementById('view'), svg = v.querySelector('svg'), w = () => Math.round(svg.getBoundingClientRect().width), $ = i => doc.getElementById(i);
    const middle = () => { const b = v.getBoundingClientRect(), s = svg.getBoundingClientRect(); return [(b.left + b.width / 2 - s.left) / s.width, (b.top + b.height / 2 - s.top) / s.height]; };
    const out = { fits: w() === v.clientWidth, first: w() };
    $('in').click(); $('in').click(); const a = middle(); $('in').click(); const b = middle();
    out.bigger = w(); out.drift = Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
    for (let i = 0; i < 20; i++) $('in').click(); out.most = w();
    for (let i = 0; i < 20; i++) $('out').click(); out.least = w();
    $('fit').click(); out.again = w();
    return out;
  });
  assert.ok(r.fits); assert.ok(r.bigger > r.first * 3); assert.ok(r.drift < .01, `moved by ${r.drift}`);
  assert.equal(r.most, 4240); assert.ok(r.least <= r.first && r.least > 100); assert.equal(r.again, r.first);
});

test('each map has its own section with its own downloads, and one is open at a time', async () => {
  for (const lang of ['en', 'ar']) {
    const r = await site.visit('map/index.html', { width: 390, storage: { 'cairo-metro-lang': lang } }, async ({ win, doc, wait }) => {
      await wait(() => doc.querySelector('#view svg'), 'the map');
      const at = () => { const d = [...doc.querySelectorAll('#maps details')], o = d.filter(x => x.open), svg = o[0]?.querySelector('#view svg'); return { open: o.map(x => x.id), wide: svg && +svg.getAttribute('viewBox').split(' ')[2], text: svg ? [...svg.querySelectorAll('text')].map(t => t.textContent.replace(/[\u2067\u2069]/g, '')) : [], files: o.flatMap(x => [...x.querySelectorAll('.save a')].map(a => a.getAttribute('href'))), fits: doc.documentElement.scrollWidth <= win.innerWidth }; };
      const out = [at()];
      for (const s of [...doc.querySelectorAll('#maps summary')].slice(1)) { s.click(); out.push(at()); }
      const last = [...doc.querySelectorAll('#maps summary')].at(-1); last.click(); const shut = at().open; last.click();
      return { out, shut, again: at().open, hash: win.location.hash };
    });
    assert.deepEqual(r.out.map(o => o.open), MAPS.map(m => [m.id])); assert.deepEqual([r.shut, r.again, r.hash], [[], [MAPS.at(-1).id], '#' + MAPS.at(-1).id]);
    MAPS.forEach((m, i) => {
      const o = r.out[i], has = (k, t) => assert.equal(o.text.includes(t), m.on.includes(k), `${m.id}: ${k}`);
      assert.deepEqual(o.files, ['pdf', 'png'].map(e => `${mapFile(m.id, lang)}.${e}`)); assert.ok(o.fits, `${m.id} is wider than the phone`);
      assert.equal(o.wide, m.on.includes('stops') ? 3260 : 2120, m.id);
      has('zones', 'Zone'); has('marks', 'Cairo Tower'); has('prices', 'Monthly pass'); has('stops', 'Justice City'); has('nile', 'Nile'); has('legend', 'Interchange'); has('pass', 'Pass office'); has('train', 'Train station');
      assert.equal(o.text.indexOf('Helwan') < o.text.indexOf('حلوان'), lang === 'en', `${m.id}: the wrong language is first`);
    });
  }
});

test('a link opens its map, and changing the language keeps it', async () => {
  const r = await site.visit('map/index.html#visitor', { width: 390 }, async ({ doc, wait }) => {
    await wait(() => doc.querySelector('#view svg'), 'the map');
    const at = () => [doc.querySelector('#maps details[open]').id, doc.querySelector('details[open] .save a').getAttribute('href')], out = [at()]; doc.getElementById('lang').click(); return [...out, at()];
  });
  assert.deepEqual(r, [['visitor', 'cairo-metro-map-visitor.pdf'], ['visitor', 'cairo-metro-map-visitor-ar.pdf']]);
});

test('every page shows the version', async () => {
  const { number } = createRequire(import.meta.url)('../site/version.js');
  for (const page of [...PAGES, 'map-maker/index.html']) for (const lang of page.startsWith('map-maker') ? ['en'] : ['en', 'ar']) {
    const r = await site.visit(page, { width: 390, storage: { 'cairo-metro-lang': lang } }, async ({ win, doc, wait }) => {
      await wait(() => doc.querySelector('#version a'), 'the version'); const v = doc.getElementById('version');
      const local = v.textContent; win.eval("VERSION.commit='abc1234';VERSION.date='2026-12-30T12:00:00Z'"); return { n: doc.querySelectorAll('#version').length, local, href: v.querySelector('a').href, live: win.eval(`VERSION.html(${doc.documentElement.lang === 'ar'})`).replace(/<[^>]+>/g, ''), fits: doc.documentElement.scrollWidth <= win.innerWidth };
    });
    assert.deepEqual([r.n, r.href, r.fits], [1, `https://github.com/wzaghloul/cairo-metro/releases/tag/v${number}`, true], page);
    assert.equal(r.local, lang === 'ar' ? `الإصدار ${number} · نسخة محلية` : `Version ${number} · local copy`, page);
    assert.match(r.live, lang === 'ar' ? /abc1234 · 30 ديسمبر 2026/ : /abc1234 · 30 December 2026/);
  }
});
