// The folder that goes online: complete, and with nothing extra.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const { MAPS, mapFile } = createRequire(import.meta.url)('../map/maps.js');

test('the published site has every file its pages need, and only public files', () => {
  const dir = mkdtempSync(join(tmpdir(), 'metro-site-')), out = join(dir, 'site');
  try {
    const r = spawnSync(process.execPath, [fileURLToPath(new URL('../tools/build-site.mjs', import.meta.url)), out], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(readdirSync(out).sort(), ['404.html', 'LICENSE', 'LICENSE-MAPS.md', '_headers', 'about', 'data', 'index.html', 'map', 'map-maker', 'planner', 'site']);
    for (const page of ['', 'planner', 'map', 'about', 'map-maker']) {
      const html = readFileSync(join(out, page, 'index.html'), 'utf8');
      for (const [, f] of html.matchAll(/(?:src|href)="([^":#]+\.\w+)"/g)) assert.ok(existsSync(join(out, page, f)), `${page} needs ${f}`);
    }
    assert.match(readFileSync(join(out, 'site/version.js'), 'utf8'), /commit: '[0-9a-f]{7}', date: '\d{4}-/);
    for (const m of MAPS) for (const l of ['en', 'ar']) for (const f of ['pdf', 'png'].map(e => `${mapFile(m.id, l)}.${e}`)) assert.ok(existsSync(join(out, 'map', f)), f);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('the version is a semantic version, and the changelog starts with it', () => {
  const { number } = createRequire(import.meta.url)('../site/version.js'), log = readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8');
  assert.match(number, /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/);
  assert.match(log.match(/^## .+/m)[0], new RegExp(`^## ${number.replaceAll('.', '\\.')} \\(\\d{4}-\\d{2}-\\d{2}\\)$`));
  const notes = spawnSync(process.execPath, [fileURLToPath(new URL('../tools/release-notes.mjs', import.meta.url))], { encoding: 'utf8' });
  assert.equal(notes.status, 0, notes.stderr); assert.ok(notes.stdout.trim().length > 20 && !notes.stdout.includes('## '));
});
