import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveShort, SHORT_HOSTS } from '../src/resolve.js';

const fakeFetch = (chain) => async (url, opts = {}) => {
  const next = chain[String(url)];
  if (!next) return new Response('body', { status: 200 });
  return new Response(null, { status: 301, headers: { location: next } });
};

test('t.co resolved 1 hop', async () => {
  const f = fakeFetch({
    'https://t.co/abc': 'https://x.com/user/status/123?s=20',
  });
  const r = await resolveShort('https://t.co/abc', { fetchImpl: f });
  assert.equal(r.url, 'https://x.com/user/status/123?s=20');
  assert.equal(r.steps, 1);
});

test('bukan short host -> tidak fetch sama sekali', async () => {
  let called = 0;
  const f = async () => { called++; return new Response(); };
  const r = await resolveShort('https://www.instagram.com/p/ABC/?igsh=x', { fetchImpl: f });
  assert.equal(called, 0);
  assert.equal(r.url, 'https://www.instagram.com/p/ABC/?igsh=x');
  assert.equal(r.steps, 0);
});

test('loop > max hops -> throw resolve too many hops', async () => {
  const f = async () => new Response(null, { status: 302, headers: { location: 'https://t.co/loop' } });
  await assert.rejects(() => resolveShort('https://t.co/start', { fetchImpl: f }), /too many hops/);
});

test('fetch error -> lempar, caller fallback', async () => {
  const f = async () => { throw new Error('net'); };
  await assert.rejects(() => resolveShort('https://bit.ly/x', { fetchImpl: f }), /net/);
});

test('SHORT_HOSTS memuat t.co & vt.tiktok.com', () => {
  assert.ok(SHORT_HOSTS.has('t.co'));
  assert.ok(SHORT_HOSTS.has('vt.tiktok.com'));
  assert.ok(!SHORT_HOSTS.has('youtu.be'));
});

test('share path threads.com di-resolve ke post', async () => {
  const f = fakeFetch({
    'https://www.threads.com/share/GHCRWvEDv': 'https://www.threads.com/@airfnsyh/post/DhRjsA_o5Lz?xmt=abc&slof=1',
  });
  const r = await resolveShort('https://www.threads.com/share/GHCRWvEDv', { fetchImpl: f });
  assert.equal(r.url, 'https://www.threads.com/@airfnsyh/post/DhRjsA_o5Lz?xmt=abc&slof=1');
  assert.equal(r.steps, 1);
});
