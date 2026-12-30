// The server code that opens short Google Maps links, with a pretend Google.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/index.mjs';

const PIN = 'https://www.google.com/maps/place/X/@30.1,31.5,17z/data=!3m1!4b1!4m6!3m5!1s0x1458b14d72adf029:0x9a!8m2!3d30.0444!4d31.2357';
const LEADS = {
  'https://maps.app.goo.gl/pin': PIN, 'https://maps.app.goo.gl/search': 'https://www.google.com/maps/search/30.0444,+31.2357?entry=tts', 'https://goo.gl/maps/old': 'https://maps.app.goo.gl/pin',
  'https://maps.app.goo.gl/id': 'https://maps.google.com?q=Egyptian+Museum&ftid=0x1458b14d72adf029:0x9a38f9bbb6edbfe4&entry=gps', 'https://maps.app.goo.gl/loop': 'https://maps.app.goo.gl/loop', 'https://maps.app.goo.gl/away': 'https://evil.example/?q=30.1,31.2'
};
const ask = async (body, { method = 'POST', path = '/api/place' } = {}) => {
  const opened = [], real = globalThis.fetch;
  globalThis.fetch = async (u, o) => { assert.equal(o.redirect, 'manual'); opened.push(u); return LEADS[u] ? new Response(null, { status: 302, headers: { Location: LEADS[u] } }) : new Response('', { status: 404 }); };
  try { const r = await worker.fetch(new Request('https://site.example' + path, { method, ...(method === 'POST' && { body }) }), { ASSETS: { fetch: async () => new Response('page') } }); return { status: r.status, text: await r.text(), opened }; } finally { globalThis.fetch = real; }
};

test('a short link gives the position it leads to', async () => {
  for (const l of ['https://maps.app.goo.gl/pin', 'https://maps.app.goo.gl/search', 'https://goo.gl/maps/old']) assert.deepEqual(JSON.parse((await ask(l)).text), { p: [30.0444, 31.2357] }, l);
  for (const l of ['id', 'away']) assert.deepEqual(JSON.parse((await ask('https://maps.app.goo.gl/' + l)).text), { empty: true }, l);
  for (const l of ['loop', 'gone']) assert.equal((await ask('https://maps.app.goo.gl/' + l)).status, 502, l);
  assert.equal((await ask('https://maps.app.goo.gl/loop')).opened.length, 4);
});

test('the server opens nothing but short Google Maps links', async () => {
  for (const l of ['https://example.com/', 'http://maps.app.goo.gl/pin', 'https://maps.app.goo.gl.evil.example/pin', 'https://maps.app.goo.gl@evil.example/', 'https://maps.app.goo.gl:8443/pin', 'https://goo.gl/other', 'https://localhost/', PIN, 'file:///etc/passwd', '', 'x'.repeat(5000)]) {
    const r = await ask(l); assert.ok([400, 413].includes(r.status), l); assert.deepEqual(r.opened, [], l);
  }
  assert.deepEqual((await ask('https://maps.app.goo.gl/away')).opened, ['https://maps.app.goo.gl/away']);
  assert.equal((await ask('', { method: 'GET' })).status, 405); assert.equal((await ask('', { method: 'GET', path: '/map/' })).text, 'page');
});
