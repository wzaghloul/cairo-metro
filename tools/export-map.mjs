// Rebuilds the PDF and PNG of every map in map/maps.js, English first and Arabic first. Run: node tools/export-map.mjs
// For some maps only, name them: node tools/export-map.mjs simple visitor
// Uses the Chrome or Edge already on the computer. Set BROWSER_PATH if it is somewhere unusual.
import { existsSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { findBrowser, NO_BROWSER } from './browser.mjs';

const root = fileURLToPath(new URL('..', import.meta.url)), browser = findBrowser();
if (!browser) { console.error(NO_BROWSER); process.exit(1); }

const { MAPS, mapFile } = createRequire(import.meta.url)('../map/maps.js'), only = process.argv.slice(2), unknown = only.filter(x => !MAPS.some(m => m.id === x));
if (unknown.length) { console.error(`No such map: ${unknown.join(', ')}. Choose from ${MAPS.map(m => m.id).join(', ')}.`); process.exit(1); }
const profile = mkdtempSync(join(tmpdir(), 'metro-map-'));
const run = (file, hash, args) => {
  const page = pathToFileURL(join(root, 'map/index.html')).href + '#export=' + hash;
  const out = join(root, 'map', file), started = Date.now() - 2000;
  const r = spawnSync(browser, ['--headless=new', '--disable-gpu', '--no-first-run', '--hide-scrollbars', `--user-data-dir=${profile}`,
    '--virtual-time-budget=10000', ...args(out), page], { encoding: 'utf8', timeout: 90000 });
  if (!existsSync(out) || statSync(out).mtimeMs < started) { console.error(`Could not write ${file}.\n${r.stderr || r.error || ''}`); process.exitCode = 1; }
  else console.log(`Wrote map/${file}`);
};
for (const m of MAPS) for (const lang of ['en', 'ar']) {
  if (only.length && !only.includes(m.id)) continue;
  const file = mapFile(m.id, lang), width = m.on.includes('stops') ? 3260 : 2120; // as widthOf in map-maker/draw.js
  run(file + '.pdf', `${m.id}-${lang}`, out => ['--no-pdf-header-footer', `--print-to-pdf=${out}`]);
  run(file + '.png', `${m.id}-${lang}`, out => [`--window-size=${width},3000`, '--force-device-scale-factor=2', `--screenshot=${out}`]);
}
try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
