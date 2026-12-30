// Opens the site's real pages in the installed Chrome or Edge, so that tests see what a visitor sees.
//
//   const site = await openSite();
//   const title = await site.visit('planner/index.html', { width: 390 }, ({ doc }) => doc.title);
//   await site.close();
//
// The function given to visit() runs inside the browser. It cannot use variables from the test file,
// so pass them in `args`, and return plain data. It receives { win, doc, args, reload, wait }.
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findBrowser, NO_BROWSER } from '../tools/browser.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml' };
const LIMIT = 60000;

// Collects page errors from the very start of each page.
const WATCH = '<script>window.pageErrors=[];addEventListener("error",e=>pageErrors.push(e.message||"Could not load "+(e.target.src||e.target.href)),true);addEventListener("unhandledrejection",e=>pageErrors.push(String(e.reason)))</script>';

// Runs in the browser: takes one job at a time and opens its page in a frame of the right width.
const runner = async () => {
  const wait = async (ok, what) => {
    for (const end = Date.now() + 15000; Date.now() < end; await new Promise(r => setTimeout(r, 15))) { const x = ok(); if (x) return x; }
    throw new Error('Waited too long for ' + what);
  };
  for (;;) {
    const job = await (await fetch('/next')).json();
    let answer;
    try {
      localStorage.clear(); sessionStorage.clear();
      for (const [k, v] of Object.entries(job.storage)) localStorage.setItem(k, v);
      const frame = document.createElement('iframe');
      frame.style.cssText = `border:0;width:${job.width}px;height:${job.height}px`;
      const page = { args: job.args, wait };
      const ready = async () => {
        await wait(() => { const d = frame.contentDocument; return d && d.URL !== 'about:blank' && d.readyState !== 'loading' && !frame.contentWindow.leaving; }, job.path);
        page.win = frame.contentWindow; page.doc = frame.contentDocument;
        await wait(() => page.win.pageErrors.some(e => !e.includes('fonts.googleapis.com')) || page.win.metro || page.doc.querySelector('svg[role=img]') || page.doc.querySelector('.bar') && !page.doc.querySelector('#view'), job.path + ' to start');
      };
      page.reload = async () => { page.win.leaving = true; page.win.location.reload(); await ready(); };
      frame.src = '/' + job.path;
      document.body.replaceChildren(frame);
      await ready();
      const value = await (0, eval)(`(${job.run})`)(page);
      answer = { value, errors: page.win.pageErrors };
    } catch (e) { answer = { failed: String(e && e.stack || e) }; }
    await fetch('/done', { method: 'POST', body: JSON.stringify(answer) });
  }
};

export const openSite = async () => {
  const browser = findBrowser();
  if (!browser) throw new Error(NO_BROWSER);
  let job = null, asking = null;
  const hand = () => { if (job && !job.sent && asking) { job.sent = true; asking.end(JSON.stringify(job.task)); asking = null; } };

  const server = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (path === '/next') { asking = res; return hand(); }
    if (path === '/done') {
      const parts = [];
      req.on('data', d => parts.push(d)).on('end', () => { res.end('ok'); job?.finish(JSON.parse(Buffer.concat(parts))); });
      return;
    }
    if (path === '/') { res.setHeader('content-type', TYPE['.html']); return res.end(`<!DOCTYPE html><body style="margin:0"><script>(${runner})()</script>`); }
    try {
      const file = normalize(join(ROOT, path));
      if (!file.startsWith(ROOT.endsWith(sep) ? ROOT : ROOT + sep)) throw 0;
      let body = readFileSync(file);
      if (extname(file) === '.html') body = body.toString().replace('<head>', '<head>' + WATCH);
      res.setHeader('content-type', TYPE[extname(file)] || 'application/octet-stream');
      res.end(body);
    } catch { res.statusCode = 404; res.end('Not found'); }
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));

  const profile = mkdtempSync(join(tmpdir(), 'metro-test-'));
  // Everything except the local pages is cut off, so results never depend on the internet.
  const child = spawn(browser, ['--headless=new', '--disable-gpu', '--no-first-run', '--window-size=1400,1000', `--user-data-dir=${profile}`,
    '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1', `http://127.0.0.1:${server.address().port}/`], { stdio: 'ignore' });
  const gone = new Promise(r => { child.once('exit', r); child.once('error', r); });

  return {
    async visit(path, { width = 1280, height = 844, storage = {}, args = null } = {}, run) {
      const answer = await new Promise((ok, no) => {
        const timer = setTimeout(() => no(new Error(`The browser gave no answer for ${path}`)), LIMIT);
        job = { task: { path, width, height, storage, args, run: String(run) }, finish: a => { clearTimeout(timer); job = null; ok(a); } };
        hand();
      });
      if (answer.failed) throw new Error(`${path}: ${answer.failed}`);
      // The planner's web font is out of reach on purpose.
      const errors = answer.errors.filter(e => !e.includes('fonts.googleapis.com'));
      if (errors.length) throw new Error(`${path} had errors: ${errors.join('; ')}`);
      return answer.value;
    },
    async close() {
      child.kill();
      await Promise.race([gone, new Promise(r => setTimeout(r, 3000))]);
      await new Promise(r => setTimeout(r, 500)); // the browser's helpers finish writing
      server.closeAllConnections(); server.close();
      try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
    }
  };
};
