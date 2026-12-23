// Collects the files that visitors need into one folder, ready to publish: node tools/build-site.mjs [folder]
// Only what is listed here goes online. Tests, notes and drafts stay out.
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url)), out = resolve(process.argv[2] || join(root, 'dist'));
const PUBLIC = ['data', 'planner', 'map', 'map-maker', 'LICENSE', 'LICENSE-MAPS.md'];

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const p of PUBLIC) cpSync(join(root, p), join(out, p), { recursive: true });

// The site opens on the planner until there is a home page.
writeFileSync(join(out, '_redirects'), '/ /planner/ 302\n');
writeFileSync(join(out, '_headers'), '/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n');
writeFileSync(join(out, '404.html'), `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found</title>
<style>body{margin:0;font:18px/1.6 system-ui,sans-serif;color-scheme:light dark}header{background:#12284C;border-bottom:8px solid #D8232A;color:#fff;padding:24px 16px;font-size:28px;font-weight:700}main{padding:24px 16px}</style></head>
<body><header>Cairo Metro</header><main><p>This page does not exist. <a href="/planner/">Open the route planner</a></p><p lang="ar" dir="rtl">هذه الصفحة غير موجودة. <a href="/planner/">افتح مخطط الرحلات</a></p></main></body></html>
`);
console.log(`Site ready in ${out}`);
