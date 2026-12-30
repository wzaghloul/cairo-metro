// Prints the CHANGELOG.md notes for the current version, for the GitHub release: node tools/release-notes.mjs
// With --version it prints only the version number.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const { number } = createRequire(import.meta.url)('../site/version.js');
if (process.argv.includes('--version')) { console.log(number); process.exit(); }
const part = readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8').split(/^## /m).find(p => p.startsWith(number + ' '));
if (!part) { console.error(`CHANGELOG.md has no notes for ${number}.`); process.exit(1); }
console.log(part.slice(part.indexOf('\n')).trim());
