// The only server code: it opens short Google Maps links, which a page is not allowed to do itself.
// POST /api/place with the link as the body gives { p: [latitude, longitude] } or { empty: true }.
// It opens nothing but Google's two short link addresses, reads only where they lead, and stores and logs nothing.
import place from '../site/place.js';

const { readPlace } = place;
const SHORT = u => u.protocol === 'https:' && !u.port && !u.username && (u.hostname === 'maps.app.goo.gl' || u.hostname === 'goo.gl' && u.pathname.startsWith('/maps/'));
const say = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
const address = (text, from) => { try { return new URL(text, from); } catch { return null; } };

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== '/api/place') return env.ASSETS.fetch(request);
    if (request.method !== 'POST') return say({ error: 'Use POST' }, 405);
    if (+request.headers.get('Content-Length') > 2000) return say({ error: 'Too long' }, 413);
    let u = address((await request.text()).slice(0, 2000).trim());
    if (!u || !SHORT(u)) return say({ error: 'Not a short Google Maps link' }, 400);
    try {
      for (let i = 0; i < 4; i++) {
        const r = await fetch(u.href, { redirect: 'manual', signal: AbortSignal.timeout(8000) }); r.body?.cancel();
        const next = r.status >= 300 && r.status < 400 && address(r.headers.get('Location') || '', u); if (!next) break;
        if (!SHORT(next)) { const found = readPlace(next.href); return say(found?.p ? { p: found.p } : { empty: true }); }
        u = next;
      }
    } catch {}
    return say({ error: 'The link could not be opened' }, 502);
  }
};
