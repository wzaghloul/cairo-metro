// Expands source.dc.html into a plain web page: node map/build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const dir = new URL('.', import.meta.url);
const src = readFileSync(new URL('source.dc.html', dir), 'utf8');
const body = src.match(/<x-dc>([\s\S]*?)<\/x-dc>/)[1];
const code = src.match(/<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/)[1];
const Component = new Function('DCLogic', code + '\nreturn Component')(class { props = {} });
const vals = new Component().renderVals();
const esc = v => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const fill = (t, scope) => t.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (m, p) => {
  const v = p.split('.').reduce((o, k) => o?.[k], scope);
  if (v === undefined) throw new Error('No value for ' + m);
  return esc(v);
});
const head = body.match(/<helmet>([\s\S]*?)<\/helmet>/)[1];
let html = body.replace(/<helmet>[\s\S]*?<\/helmet>/, '');
html = html.replace(/<sc-for list="\{\{ (\w+) \}\}" as="(\w+)"[^>]*>([\s\S]*?)<\/sc-for>/g,
  (_, list, as, t) => vals[list].map(x => fill(t, { [as]: x })).join(''));
writeFileSync(new URL('index.html', dir), `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=2120">
<title>Cairo Metro network map</title>${head}</head>
<body>${html}</body>
</html>
`);
console.log('Wrote map/index.html');
