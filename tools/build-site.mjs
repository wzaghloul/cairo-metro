// Collects the files that visitors need into one folder, ready to publish: node tools/build-site.mjs [folder]
// Only what is listed here goes online. Tests, notes and drafts stay out.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url)), out = resolve(process.argv[2] || join(root, 'dist'));
const PUBLIC = ['index.html', 'site', 'data', 'planner', 'map', 'about', 'map-maker', 'LICENSE', 'LICENSE-MAPS.md'];

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const p of PUBLIC) cpSync(join(root, p), join(out, p), { recursive: true });

// Stamps the commit and date into the version that the pages show.
const commit = process.env.GITHUB_SHA || spawnSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).stdout?.trim() || '', version = join(out, 'site/version.js');
if (/^[0-9a-f]{40,64}$/.test(commit)) writeFileSync(version, readFileSync(version, 'utf8').replace("commit: '', date: ''", `commit: '${commit.slice(0, 7)}', date: '${new Date().toISOString()}'`));

writeFileSync(join(out, '_headers'), '/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n');
writeFileSync(join(out, '404.html'), `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found</title>
<style>body{margin:0;font:18px/1.6 system-ui,sans-serif;color-scheme:light dark}header{background:#12284C;border-bottom:8px solid #D8232A;color:#fff;padding:24px 16px;font-size:28px;font-weight:700}main{padding:24px 16px}</style></head>
<body><header>Cairo Metro</header><main><p>This page does not exist. <a href="/">Go to the home page</a></p><p lang="ar" dir="rtl">هذه الصفحة غير موجودة. <a href="/">اذهب إلى الصفحة الرئيسية</a></p></main></body></html>
`);
console.log(`Site ready in ${out}`);
