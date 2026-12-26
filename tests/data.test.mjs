// The data file, and the checker that guards it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const load = () => { const r = createRequire(import.meta.url), f = join(root, 'data/metro.js'); return structuredClone(r(f)); };

// Runs the checker on a copy of the data with one change made to it.
const check = change => {
  const dir = mkdtempSync(join(tmpdir(), 'metro-data-'));
  try {
    const m = load(); change(m);
    mkdirSync(join(dir, 'data')); mkdirSync(join(dir, 'tools'));
    cpSync(join(root, 'tools/check.mjs'), join(dir, 'tools/check.mjs'));
    writeFileSync(join(dir, 'data/metro.js'), 'module.exports = ' + JSON.stringify(m));
    const r = spawnSync(process.execPath, [join(dir, 'tools/check.mjs')], { encoding: 'utf8' });
    return { ok: r.status === 0, text: r.stdout + r.stderr };
  } finally { rmSync(dir, { recursive: true, force: true }); }
};

test('the data has no mistakes', () => {
  const r = check(() => {});
  assert.ok(r.ok, r.text);
});

const mistakes = {
  'a misspelled station on a line': [m => { m.lines.M1[3] += 'x'; }, /no entry in stations/],
  'a station on no line': [m => { m.lines.M1.shift(); }, /not on any line/],
  'a station listed twice': [m => { m.stations.push(m.stations[0]); }, /listed twice/],
  'a missing Arabic name': [m => { m.stations[0].ar = ''; }, /no Arabic name/],
  'a zone that does not exist': [m => { m.stations[0].zone = 99; }, /does not exist/],
  'a station off the map': [m => { m.stations[0].at = [5000, 10]; }, /off the map/],
  'an interchange not marked as one': [m => { delete m.stations.find(s => s.kind === 'change').kind; }, /its kind is/],
  'a logo on an unknown station': [m => { m.logos.toilet.push('Nowhere'); }, /unknown station/],
  'a missing ticket price': [m => { delete m.tickets[1].senior; }, /price is missing/i],
  'a missing pass price': [m => { delete m.passes.prices[0].military; }, /price is missing/i],
  'a missing travel time': [m => { delete m.times.perStop.M3; }, /travel time is missing/],
  'a missing real position': [m => { delete m.stations[0].geo; }, /no real position/],
  'two real positions swapped': [m => { const [a, b] = [m.stations[2], m.stations[30]]; [a.geo, b.geo] = [b.geo, a.geo]; }, /too far apart/],
  'a monorail stop without a position': [m => { delete m.rail.monorail.stops[3].geo; }, /no real position/],
  'a monorail stop named like a metro station': [m => { delete m.rail.monorail.stops[0].name; }, /same name as a metro station/],
  'an LRT stop on no service': [m => { m.rail.lrt.services[1].pop(); }, /on no lrt service/],
  'monorail prices that end too early': [m => { m.rail.monorail.tickets.pop(); }, /stop before the longest trip/],
  'tickets out of order': [m => { m.tickets.reverse(); }, /Tickets are not in order/]
};
for (const [name, [change, says]] of Object.entries(mistakes)) test(`the checker catches ${name}`, () => {
  const r = check(change);
  assert.ok(!r.ok, 'the checker passed bad data');
  assert.match(r.text, says);
});

test('every script a page loads exists', () => {
  for (const page of ['planner', 'map', 'map-maker']) {
    const html = readFileSync(join(root, page, 'index.html'), 'utf8');
    const files = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
    assert.ok(files.includes('../data/metro.js'), `${page} does not read the shared data file`);
    for (const f of files) assert.ok(existsSync(join(root, page, f)), `${page} loads ${f}, which is missing`);
  }
});

test('private files stay out of git', () => {
  const ignored = readFileSync(join(root, '.gitignore'), 'utf8').split(/\r?\n/);
  for (const line of ['/private/', '.env', '.dev.vars']) assert.ok(ignored.some(l => l === line || l === line + '*'), `${line} is no longer ignored`);
});
