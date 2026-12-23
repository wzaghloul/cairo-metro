// Rebuilds the PDF and PNG of the standard map. Run: node tools/export-map.mjs
// Uses the Chrome or Edge already on the computer. Set BROWSER_PATH if it is somewhere unusual.
import { existsSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url)), env = process.env;
const places = [
  env.BROWSER_PATH,
  ...[env.PROGRAMFILES, env['PROGRAMFILES(X86)'], env.LOCALAPPDATA].filter(Boolean)
    .flatMap(p => [join(p, 'Google/Chrome/Application/chrome.exe'), join(p, 'Microsoft/Edge/Application/msedge.exe')]),
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'
];
const browser = places.find(p => p && existsSync(p));
if (!browser) { console.error('No Chrome or Edge found. Set BROWSER_PATH to its program file.'); process.exit(1); }

const page = pathToFileURL(join(root, 'map/index.html')).href;
const profile = mkdtempSync(join(tmpdir(), 'metro-map-'));
const run = (file, args) => {
  const out = join(root, 'map', file), started = Date.now() - 2000;
  const r = spawnSync(browser, ['--headless=new', '--disable-gpu', '--no-first-run', '--hide-scrollbars', `--user-data-dir=${profile}`,
    '--virtual-time-budget=10000', ...args(out), page], { encoding: 'utf8', timeout: 90000 });
  if (!existsSync(out) || statSync(out).mtimeMs < started) { console.error(`Could not write ${file}.\n${r.stderr || r.error || ''}`); process.exitCode = 1; }
  else console.log(`Wrote map/${file}`);
};
run('cairo-metro-map.pdf', out => ['--no-pdf-header-footer', `--print-to-pdf=${out}`]);
run('cairo-metro-map.png', out => ['--window-size=2120,3000', '--force-device-scale-factor=2', `--screenshot=${out}`]);
try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
