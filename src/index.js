import { untrack } from './untrack.js';
import { resolveShort } from './resolve.js';

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
  'access-control-allow-headers': 'content-type',
  'content-type': 'application/json',
};
const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: CORS });

export default {
  async fetch(req) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    let raw = null, resolve = true;
    if (req.method === 'GET') {
      const sp = new URL(req.url).searchParams;
      raw = sp.get('url');
      resolve = sp.get('resolve') !== '0';
    } else if (req.method === 'POST') {
      try {
        const b = await req.json();
        raw = b.url;
        resolve = b.resolve !== false;
      } catch { return json({ ok: false, error: 'bad json' }, 400); }
    } else return json({ ok: false, error: 'method not allowed' }, 405);
    if (!raw) return json({ ok: false, error: 'url required' }, 400);
    try { new URL(raw); } catch { return json({ ok: false, error: 'invalid url' }, 400); }

    let finalUrl = raw, resolved = false, steps = 0, dbg = null;
    if (resolve) {
      // Hasil resolve yang sukses di-cache 24 jam: sumbernya (threads.com)
      // sering balas 200 tanpa redirect, jadi link yang sama bisa gagal-sukses
      // acak. Dengan cache, sekali berhasil = selalu berhasil.
      const cache = typeof caches !== 'undefined' && caches.default ? caches.default : null;
      const cacheKey = new Request(`https://cache.internal/resolve?u=${encodeURIComponent(raw)}`, req);
      const cached = cache ? await cache.match(cacheKey) : null;
      if (cached) {
        const hit = await cached.json();
        finalUrl = hit.url;
        resolved = true;
        steps = hit.steps ?? 1;
      } else {
        try {
          const r = await resolveShort(raw);
          dbg = r.dbg ?? null;
          if (r.url !== raw) {
            finalUrl = r.url;
            resolved = true;
            steps = r.steps;
            const put = new Response(JSON.stringify({ url: r.url, steps: r.steps }), {
              headers: { 'content-type': 'application/json', 'cache-control': 'max-age=86400' },
            });
            if (cache) await cache.put(cacheKey, put);
          }
        } catch (e) {
          if (/too many hops/.test(e.message)) return json({ ok: false, error: 'resolve too many hops' }, 502);
          // timeout / network: fallback ke URL asli
        }
      }
    }
    let out;
    try { out = untrack(finalUrl); }
    catch { return json({ ok: false, error: 'invalid url' }, 400); }
    const body = { ok: true, url: out.url, input: raw, host: out.host, removed: out.removed, resolved, steps };
    if (new URL(req.url).searchParams.get('debug') === '1') body.dbg = dbg;
    return json(body);
  },
};
