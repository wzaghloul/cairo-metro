// The folder that goes online: complete, and with nothing extra.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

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
    for (const f of ['cairo-metro-map.pdf', 'cairo-metro-map.png']) assert.ok(existsSync(join(out, 'map', f)), f);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
