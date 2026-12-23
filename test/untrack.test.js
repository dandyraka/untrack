import test from 'node:test';
import assert from 'node:assert/strict';
import { untrack } from '../src/untrack.js';

test('buang utm_* + fbclid, simpan yang lain', () => {
  const r = untrack('https://example.com/page?utm_source=x&utm_medium=y&fbclid=z&a=1');
  assert.deepEqual(r, { url: 'https://example.com/page?a=1', host: 'example.com', removed: ['utm_source', 'utm_medium', 'fbclid'] });
});

test('URL invalid melempar error', () => {
  assert.throws(() => untrack('not a url'), /invalid url/);
});

test('tanpa query -> url sama', () => {
  const r = untrack('https://example.com/page');
  assert.equal(r.url, 'https://example.com/page');
  assert.deepEqual(r.removed, []);
});

test('fb: buang mibextid, simpan story_fbid & id', () => {
  const r = untrack('https://www.facebook.com/story.php?story_fbid=123&id=456&mibextid=ZbWKwL&rdid=xyz');
  assert.equal(r.url, 'https://www.facebook.com/story.php?story_fbid=123&id=456');
  assert.deepEqual(r.removed, ['mibextid', 'rdid']);
});

test('ig: buang igsh hl, simpan img_index', () => {
  const r = untrack('https://www.instagram.com/p/ABC123/?igsh=xyz&hl=en&img_index=2');
  assert.equal(r.url, 'https://www.instagram.com/p/ABC123/?img_index=2');
});

test('ig: buang param jplx (share token reel)', () => {
  const r = untrack('https://www.instagram.com/reel/DhPXFsFB0S0/?jplx=MWQ1bWVwaXN0NWtmOA==');
  assert.equal(r.url, 'https://www.instagram.com/reel/DhPXFsFB0S0/');
  assert.deepEqual(r.removed, ['jplx']);
});

test('ig: buang param cnvx (share token baru)', () => {
  const r = untrack('https://www.instagram.com/p/DhNF8LeE8kz/?cnvx=MTdmenRmZ2J3d210Ng==');
  assert.equal(r.url, 'https://www.instagram.com/p/DhNF8LeE8kz/');
  assert.deepEqual(r.removed, ['cnvx']);
});

test('tiktok: buang _t etc', () => {
  const r = untrack('https://www.tiktok.com/@user/video/1234567890?_t=8abc&is_from_webapp=1&sender_device=pc');
  assert.equal(r.url, 'https://www.tiktok.com/@user/video/1234567890');
});

test('x: buang s & t', () => {
  const r = untrack('https://x.com/user/status/123?s=20&t=abc');
  assert.equal(r.url, 'https://x.com/user/status/123');
});

test('x: buang param a (share token) juga', () => {
  const r = untrack('https://x.com/da_n_dy/status/2135504394456379887?a=4zqdHkqdPBG7ktxfRdw&s=20');
  assert.equal(r.url, 'https://x.com/da_n_dy/status/2135504394456379887');
  assert.deepEqual(r.removed, ['a', 's']);
});

test('yt: buang si feature, simpan v', () => {
  const r = untrack('https://www.youtube.com/watch?v=dQw4w9WgXcQ&si=abc&feature=share');
  assert.equal(r.url, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ');
});

test('youtu.be si', () => {
  assert.equal(untrack('https://youtu.be/dQw4w9WgXcQ?si=abc').url, 'https://youtu.be/dQw4w9WgXcQ');
});

test('linkedin trk lipi', () => {
  const r = untrack('https://www.linkedin.com/posts/foo-123?trk=public&lipi=urn%3Ali%3Apage&keep=1');
  assert.equal(r.url, 'https://www.linkedin.com/posts/foo-123?keep=1');
});

test('reddit share_id rdt', () => {
  const r = untrack('https://www.reddit.com/r/x/comments/abc/title/?utm_source=share&share_id=xyz&rdt=1');
  assert.equal(r.url, 'https://www.reddit.com/r/x/comments/abc/title/');
});

test('threads xmt slof', () => {
  assert.equal(untrack('https://www.threads.net/@user/post/abc?xmt=xyz&slof=1').url, 'https://www.threads.net/@user/post/abc');
});

test('threads.com xmt slof', () => {
  const r = untrack('https://www.threads.com/@airfnsyh/post/DhRjsA_o5Lz?xmt=AQG0YtmTmfl0OE6ztN0yNY0vJehYE_ILMHpABM5YDHjmENjSB67CW5g62tAPnokOWNbDy_E&slof=1');
  assert.equal(r.url, 'https://www.threads.com/@airfnsyh/post/DhRjsA_o5Lz');
  assert.deepEqual(r.removed, ['xmt', 'slof']);
});

test('host tak dikenal cuma global', () => {
  assert.equal(untrack('https://random.site/p?utm_source=a&foo=1&fbclid=z').url, 'https://random.site/p?foo=1');
});

test('fragment dipertahankan', () => {
  assert.equal(untrack('https://example.com/p?fbclid=1#sec').url, 'https://example.com/p#sec');
});
