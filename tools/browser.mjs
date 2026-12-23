// Finds the Chrome or Edge already on the computer. Used by export-map.mjs and the tests.
import { existsSync } from 'node:fs';
import { join } from 'node:path';

export const NO_BROWSER = 'No Chrome or Edge found. Set BROWSER_PATH to its program file.';
export const findBrowser = (env = process.env) => [
  env.BROWSER_PATH,
  ...[env.PROGRAMFILES, env['PROGRAMFILES(X86)'], env.LOCALAPPDATA].filter(Boolean)
    .flatMap(p => [join(p, 'Google/Chrome/Application/chrome.exe'), join(p, 'Microsoft/Edge/Application/msedge.exe')]),
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'
].find(p => p && existsSync(p));
