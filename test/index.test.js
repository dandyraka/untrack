import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';

const call = (req) => worker.fetch(req, {}, { waitUntil() {}, passThroughOnException() {} });

test('GET ?url= -> JSON ok', async () => {
  const res = await call(new Request('https://w.dev/?url=' + encodeURIComponent('https://www.instagram.com/p/ABC123/?igsh=xyz&hl=en')));
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'application/json');
  const body = await res.json();
  assert.equal(body.ok, true);
  assert.equal(body.url, 'https://www.instagram.com/p/ABC123/');
  assert.deepEqual(body.removed, ['igsh', 'hl']);
  assert.equal(body.resolved, false);
});

test('GET tanpa url -> 400 url required', async () => {
  const res = await call(new Request('https://w.dev/'));
  assert.equal(res.status, 400);
  assert.deepEqual(await res.json(), { ok: false, error: 'url required' });
});

test('GET url invalid -> 400 invalid url', async () => {
  const res = await call(new Request('https://w.dev/?url=notaurl'));
  assert.equal(res.status, 400);
  assert.equal((await res.json()).error, 'invalid url');
});

test('POST JSON body', async () => {
  const res = await call(new Request('https://w.dev/', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url: 'https://x.com/u/status/1?s=20&t=abc' }) }));
  assert.equal((await res.json()).url, 'https://x.com/u/status/1');
});

test('OPTIONS -> 204 + CORS', async () => {
  const res = await call(new Request('https://w.dev/', { method: 'OPTIONS' }));
  assert.equal(res.status, 204);
  assert.equal(res.headers.get('access-control-allow-origin'), '*');
});

test('PUT -> 405', async () => {
  const res = await call(new Request('https://w.dev/', { method: 'PUT' }));
  assert.equal(res.status, 405);
});

test('resolve=0 skip resolve', async () => {
  const res = await call(new Request('https://w.dev/?resolve=0&url=' + encodeURIComponent('https://vt.tiktok.com/ZSabc/')));
  const b = await res.json();
  assert.equal(b.resolved, false);
  assert.equal(b.url, 'https://vt.tiktok.com/ZSabc/');
});
