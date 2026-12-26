// The standard map and the map maker, which share one drawing script.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { openSite } from './browser.mjs';

const METRO = createRequire(import.meta.url)('../data/metro.js');
const MAKER = 'map-maker/index.html', MAP = 'map/index.html';
const NEAR = 45; // the furthest a name may be from its dot, in map units
let site;
before(async () => { site = await openSite(); });
after(() => site?.close());

const plain = t => t.replace(/[\u2067\u2069]/g, '');
const texts = ({ doc }) => [...doc.querySelectorAll('svg[role=img] text')].map(t => t.textContent);

test('the standard map shows every station, landmark, zone and price', async () => {
  const shown = (await site.visit(MAP, {}, texts)).map(plain), all = shown.join('\n');
  for (const s of METRO.stations) {
    assert.equal(shown.filter(t => t === s.en).length, 1, `${s.en} should appear once`);
    assert.ok(shown.includes(s.mapAr || s.ar), `${s.en} has no Arabic label`);
  }
  for (const l of METRO.landmarks) for (const t of [...l.en.split('\n'), ...l.ar.split('\n')]) assert.ok(shown.includes(t), `Missing landmark text: ${t}`);
  for (const z of Object.keys(METRO.zoneNumbers)) assert.ok(shown.includes(z), `Missing zone ${z}`);
  for (const p of [...METRO.tickets, ...METRO.passes.prices]) assert.ok(shown.includes(`EGP ${p.public}`), `Missing price ${p.public}`);
  assert.ok(all.includes(METRO.checked.en), 'Missing the date prices were checked');
  assert.doesNotMatch(all, /undefined|NaN|null|\[object/);
});

test('the map page and the map maker draw the same standard map', async () => {
  const draw = ({ doc }) => doc.querySelector('svg[role=img]').innerHTML;
  assert.ok(await site.visit(MAP, {}, draw) === await site.visit(MAKER, {}, draw), 'the two maps differ');
});

test('labels keep clear of each other, and of badges, logos, dots and lines', async () => {
  const hits = await site.visit(MAKER, {}, async ({ doc }) => {
    await doc.fonts.ready;
    const ctx = doc.createElement('canvas').getContext('2d'), found = new Set(), GAP = 2;
    for (const preset of ['std', 'all']) for (const lang of ['both', 'both-ar', 'en', 'ar']) {
      doc.querySelector(`[data-preset=${preset}]`).click(); doc.getElementById('n-' + lang).click();
      const svg = doc.querySelector('svg[role=img]'), home = svg.getScreenCTM().inverse(), say = (a, b) => found.add(`${preset}, ${lang}: ${a} / ${b}`);
      // Where the ink of each label is, not the empty space around it. The Nile names run sideways, so they are left out.
      const labels = [...svg.querySelectorAll('text')].filter(t => !t.closest('[transform*=rotate]')).map(t => {
        const b = t.getBBox(), y = +t.getAttribute('y'); ctx.font = `${t.getAttribute('font-weight')} ${t.getAttribute('font-size')}px ${t.getAttribute('font-family')}`;
        const m = ctx.measureText(t.textContent); return { t: t.textContent.replace(/[\u2067\u2069]/g, ''), x: b.x, r: b.x + b.width, y: y - m.actualBoundingBoxAscent, b: y + m.actualBoundingBoxDescent };
      });
      const meet = (p, q, gap) => p.x < q.r + gap && q.x < p.r + gap && p.y < q.b + gap && q.y < p.b + gap;
      // Lines of the same label sit close together on purpose, so labels may nearly touch each other.
      labels.forEach((p, i) => { for (const q of labels.slice(i + 1)) if (meet(p, q, -5)) say(p.t, q.t); });
      // Badges, logos and station dots. A badge contains its own text.
      const boxes = [...svg.querySelectorAll('rect')].map(e => {
        const m = home.multiply(e.getScreenCTM()), g = k => +e.getAttribute(k); return { x: m.e + g('x') * m.a, y: m.f + g('y') * m.d, r: m.e + (g('x') + g('width')) * m.a, b: m.f + (g('y') + g('height')) * m.d };
      }).filter(q => q.r - q.x < 100 && !(q.y > 2200 && q.x < 800)); // the key has its own small pictures
      for (const p of labels) for (const q of boxes) {
        const own = /^M\d$/.test(p.t) && p.x >= q.x && p.r <= q.r && p.y >= q.y && p.b <= q.b;
        if (!own && meet(p, q, GAP)) say(p.t, `box at ${Math.round(q.x)},${Math.round(q.y)}`);
      }
      boxes.forEach((p, i) => { for (const q of boxes.slice(i + 1)) if (meet(p, q, 0)) say(`box at ${Math.round(p.x)},${Math.round(p.y)}`, `box at ${Math.round(q.x)},${Math.round(q.y)}`); });
      // The metro lines, and the monorail and LRT.
      for (const e of svg.querySelectorAll('path')) {
        const w = +(e.getAttribute('stroke-width') || e.parentNode.getAttribute('stroke-width')), c = e.getAttribute('stroke');
        if (!(w === 19 || c === '#6b7177')) continue;
        for (let i = 0, n = e.getTotalLength(); i <= n; i += 4) {
          const { x, y } = e.getPointAtLength(i), h = w / 2 + 1;
          for (const p of labels) if (x + h > p.x && x - h < p.r && y + h > p.y && y - h < p.b) say(p.t, `line ${c}`);
        }
      }
    }
    return [...found];
  });
  assert.deepEqual(hits, []);
});

test('every station name sits next to its own dot', async () => {
  const gaps = await site.visit(MAP, { args: METRO.stations }, async ({ doc, args }) => {
    await doc.fonts.ready;
    const all = [...doc.querySelectorAll('svg[role=img] text')];
    return args.map(s => {
      const t = all.find(e => e.textContent === s.en), b = t.getBBox(), [x, y] = s.at;
      return [s.en, Math.round(Math.hypot(Math.max(b.x - x, 0, x - b.x - b.width), Math.max(b.y - y, 0, y - b.y - b.height)))];
    });
  });
  assert.deepEqual(gaps.filter(g => g[1] > NEAR), []);
});

test('each switch changes the map, and switching back restores it', async () => {
  const bad = await site.visit(MAKER, {}, ({ doc }) => {
    const draw = () => doc.querySelector('svg[role=img]').innerHTML, bad = [], all = [...doc.querySelectorAll('[role=switch]')];
    if (all.length < 5) bad.push('switches are missing');
    for (const s of all) { const was = draw(); s.click(); if (draw() === was) bad.push(`${s.id} does nothing`); s.click(); if (draw() !== was) bad.push(`${s.id} does not switch back`); }
    return bad;
  });
  assert.deepEqual(bad, []);
});

test('each language setting shows only that language', async () => {
  const [en, ar] = await site.visit(MAKER, {}, ({ doc }) => ['en', 'ar'].map(l => {
    doc.getElementById('n-' + l).click();
    return [...doc.querySelectorAll('svg[role=img] text')].map(t => t.textContent);
  }));
  for (const s of METRO.stations) {
    assert.ok(en.includes(s.en), s.en);
    assert.ok(ar.map(plain).includes(s.mapAr || s.ar), s.ar);
    assert.ok(!ar.includes(s.en), `${s.en} is still on the Arabic map`);
  }
  assert.deepEqual(en.filter(t => /[\u0600-\u06ff]/.test(t)), []);
});

test('the first language leads everywhere: labels, title, legend and prices', async () => {
  const pairs = [...METRO.stations.map(s => [s.en, s.mapAr || s.ar]), ['Network map with fare zones', 'خريطة الشبكة ومناطق الاشتراك'], ['North', 'شمال'], ['Interchange', 'محطة تبادلية'],
    ['Helwan – New El Marg', 'حلوان – المرج الجديدة'], ['35 stations', '35 محطة'], ['Up to 9 stations', 'حتى 9 محطات'], ['1 zone', 'منطقة واحدة'], ['LRT to New Capital', 'القطار الكهربائي الخفيف']];
  const seen = await site.visit(MAKER, {}, ({ doc }) => Object.fromEntries(['both', 'both-ar'].map(l => {
    doc.getElementById('n-' + l).click();
    return [l, [...doc.querySelectorAll('svg[role=img] text')].map(t => { const b = t.getBBox(); return { t: t.textContent.replace(/[\u2067\u2069]/g, ''), y: +t.getAttribute('y'), f: +t.getAttribute('font-size'), x: b.x, r: b.x + b.width }; })];
  })));
  for (const [l, first] of [['both', 0], ['both-ar', 1]]) {
    const find = t => seen[l].find(q => q.t === t) || assert.fail(`${l}: ${t} is missing`);
    for (const p of pairs) assert.ok(find(p[first]).y < find(p[1 - first]).y, `${l}: ${p[first]} should be above ${p[1 - first]}`);
    const titles = ['Cairo Metro', 'مترو القاهرة'].map(find); assert.ok(titles[first].f > titles[1 - first].f, `${l}: the first title should be larger`);
    // English reads from the left with the price on the right. Arabic is the other way round.
    const name = find(['Up to 9 stations', 'حتى 9 محطات'][first]), price = find([`EGP ${METRO.tickets[0].public}`, `${METRO.tickets[0].public} جنيه`][first]);
    assert.ok(first ? price.r < name.x : name.r < price.x, `${l}: the price is on the wrong side`);
    assert.ok(seen[l].some(q => q.t.includes(['Unofficial', 'غير رسمية'][first])), `${l}: the note is in the wrong language`);
  }
});

test('the monorail and LRT have two switches: the connections, and every stop', async () => {
  const stops = Object.values(METRO.rail).flatMap(r => r.stops);
  const r = await site.visit(MAKER, {}, async ({ win, doc }) => {
    const $ = i => doc.getElementById(i), on = () => [$('t-links').checked, $('t-stops').checked];
    const see = () => ({ on: on(), wide: +doc.querySelector('svg[role=img]').getAttribute('viewBox').split(' ')[2], text: [...doc.querySelectorAll('svg[role=img] text')].map(t => t.textContent.replace(/[\u2067\u2069]/g, '')) });
    const out = { std: see() }; $('t-links').click(); out.off = see(); $('t-stops').click(); out.all = see();
    const png = await win.createImageBitmap(await win.mapMaker.toPng()); out.png = [png.width, png.height];
    $('t-links').click(); out.gone = see(); return out;
  });
  assert.deepEqual([r.std.on, r.off.on, r.all.on, r.gone.on], [[true, false], [false, false], [true, true], [false, false]]);
  assert.deepEqual([r.std.wide, r.off.wide, r.all.wide, r.gone.wide], [2120, 2120, 3260, 2120]);
  assert.ok(r.std.text.includes('East Nile Monorail') && !r.std.text.includes('Justice City'), 'the connections should have no stops');
  assert.ok(!r.off.text.includes('East Nile Monorail'));
  for (const s of stops) assert.ok(r.all.text.includes(s.en) && r.all.text.includes(s.ar), `${s.en} is missing`);
  for (const s of METRO.stations) assert.ok(r.all.text.includes(s.en), `${s.en} is missing`);
  // iPhones cannot make a larger picture than this.
  assert.ok(r.png[0] * r.png[1] <= 16777216 && Math.abs(r.png[0] / r.png[1] - 3260 / 3000) < .01, `PNG size ${r.png}`);
});

test('the map maker remembers its settings and survives damaged ones', async () => {
  const kept = await site.visit(MAKER, { width: 390 }, async page => {
    page.doc.querySelector('[data-preset=min]').click(); page.doc.getElementById('n-both-ar').click();
    const was = JSON.stringify(page.win.mapMaker.state);
    await page.reload();
    return [was === JSON.stringify(page.win.mapMaker.state), page.win.mapMaker.state.lang, page.doc.documentElement.scrollWidth <= page.win.innerWidth];
  });
  assert.deepEqual(kept, [true, 'both-ar', true]);
  for (const s of ['{broken', 'null', '{"lang":"fr"}'])
    assert.ok((await site.visit(MAKER, { storage: { 'cairo-metro-map': s } }, texts)).includes('Sadat'), s);
});

test('saved files are complete: a valid SVG with its fonts, and a full-size PNG', async () => {
  const r = await site.visit(MAKER, {}, async ({ win, doc }) => {
    let blob; win.URL.createObjectURL = b => { blob = b; return 'about:blank#saved'; };
    win.HTMLAnchorElement.prototype.click = () => {};
    doc.getElementById('svg').click();
    const svg = await blob.text(), xml = new win.DOMParser().parseFromString(svg, 'image/svg+xml');
    const png = await win.createImageBitmap(await win.mapMaker.toPng());
    const c = doc.createElement('canvas'); c.width = 100; c.height = 141; const x = c.getContext('2d'); x.drawImage(png, 0, 0, 100, 141);
    return { broken: !!xml.querySelector('parsererror'), fonts: (svg.match(/@font-face/g) || []).length, outside: /(?:href|src)="https?:|url\(["']?https?:/.test(svg),
      size: [png.width, png.height], header: [...x.getImageData(50, 1, 1, 1).data] };
  });
  assert.equal(r.broken, false);
  assert.ok(r.fonts > 0, 'the fonts are missing');
  assert.equal(r.outside, false, 'the file depends on the internet');
  assert.deepEqual(r.size, [3392, 4800]);
  assert.ok(r.header[2] > r.header[0] + 30, `the header is not navy: ${r.header}`);
});
