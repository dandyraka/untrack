export const SHORT_HOSTS = new Set([
  't.co', 'bit.ly', 'tinyurl.com', 'goo.gl', 'ow.ly', 'buff.ly', 'rb.gy', 'cutt.ly', 's.id',
  'vt.tiktok.com', 'vm.tiktok.com', 'fb.watch', 'lnkd.in',
]);

// Share link tanpa short host: threads.com/share/<id>, instagram.com/share/<id>
const SHARE_PATH_RE = /^\/(share|s)\/[^/]+/;
const SHARE_HOSTS = ['threads.com', 'threads.net', 'instagram.com'];

const ATTEMPTS = 4;
const TIMEOUT_MS = 6000;
const JINA_TIMEOUT_MS = 15000;

export function isShort(u) {
  const h = new URL(u).hostname.toLowerCase();
  for (const d of SHORT_HOSTS) if (h === d || h.endsWith('.' + d)) return true;
  return false;
}

export function isSharePath(u) {
  const parsed = new URL(u);
  const h = parsed.hostname.toLowerCase();
  const hostOk = SHARE_HOSTS.some(d => h === d || h.endsWith('.' + d));
  return hostOk && SHARE_PATH_RE.test(parsed.pathname);
}

const HEADERS = {
  'accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'accept-language': 'en-US,en;q=0.9',
  'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
  'sec-ch-ua': '"Chromium";v="131","Google Chrome";v="131"',
  'sec-ch-ua-mobile': '?0',
  'sec-ch-ua-platform': '"Windows"',
  'sec-fetch-dest': 'document',
  'sec-fetch-mode': 'navigate',
  'sec-fetch-site': 'none',
  'sec-fetch-user': '?1',
  'upgrade-insecure-requests': '1',
};

const BARE_HEADERS = {
  'accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'accept-language': 'en-US,en;q=0.9',
};

/**
 * Ambil URL final dengan mengikuti redirect secara manual (baca header
 * Location). Cloudflare Worker kadang balas 200 walau redirect:'manual',
 * jadi kalau status bukan 3xx kita pakai response.url sebagai cadangan.
 */
async function followOnce(url, fetchImpl, timeoutMs, headers = HEADERS) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    let current = url;
    for (let hop = 0; hop < 5; hop++) {
      const res = await fetchImpl(current, {
        method: 'GET',
        redirect: 'manual',
        signal: ctrl.signal,
        headers,
      });
      const loc = res.headers?.get?.('location');
      if (res.status >= 300 && res.status < 400 && loc) {
        current = new URL(loc, current).toString();
        continue;
      }
      // bukan redirect: kadang runtime sudah mengikuti redirect sendiri
      const finalUrl = res.url && res.url !== current ? res.url : current;
      return finalUrl;
    }
    return current;
  } finally { clearTimeout(t); }
}

// Tujuan redirect sampah yang sesekali dikirim threads.com ke non-browser
const JUNK_URL = /unsupportedbrowser|\/sorry\/|\/login\/?\?|captcha/i;

/**
 * Cadangan terakhir: threads.com dari IP datacenter sering balas 200 tanpa
 * redirect. r.jina.ai merender halaman dan menuliskan URL finalnya di baris
 * "Final URL:".
 */
async function resolveViaJina(input, fetchImpl, timeoutMs) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetchImpl(`https://r.jina.ai/${input}`, {
      method: 'GET',
      signal: ctrl.signal,
      headers: { accept: 'text/plain' },
    });
    if (!res.ok) return { error: `status ${res.status}` };
    const body = await res.text();
    const m = body.match(/^Final URL:\s*(\S+)/m);
    return { url: m ? m[1] : null, len: body.length };
  } catch (e) {
    return { error: e.message };
  } finally { clearTimeout(t); }
}

export async function resolveShort(input, { fetchImpl = fetch, timeoutMs = TIMEOUT_MS } = {}) {
  const start = new URL(input).toString();
  if (!isShort(start) && !isSharePath(start)) return { url: start, steps: 0 };

  let best = start;
  const dbg = [];
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    const target = new URL(start);
    if (attempt > 0) target.searchParams.set('_r', String(attempt));
    // header polos paling sering dapat 302 dari threads; header browser penuh
    // dipakai kalau cara itu gagal (fb.watch butuh UA Chrome).
    const headers = attempt < 3 ? BARE_HEADERS : attempt % 2 ? HEADERS : BARE_HEADERS;
    let finalUrl = await followOnce(target.toString(), fetchImpl, timeoutMs, headers);
    dbg.push(finalUrl.slice(0, 90));
    const cleaned = new URL(finalUrl);
    if (target.searchParams.has('_r')) cleaned.searchParams.delete('_r');
    finalUrl = cleaned.toString();
    if (finalUrl !== target.toString() && !JUNK_URL.test(finalUrl)) {
      best = finalUrl;
      // sudah sampai di URL konten, berhenti
      if (!isShort(finalUrl) && !isSharePath(finalUrl)) return { url: finalUrl, steps: 1, dbg };
    }
    if (best !== start) break;
  }

  if (best === start) {
    const jina = await resolveViaJina(start, fetchImpl, JINA_TIMEOUT_MS);
    dbg.push('jina:' + JSON.stringify(jina).slice(0, 120));
    if (jina.url && !JUNK_URL.test(jina.url)) return { url: jina.url, steps: 1, dbg };
  }

  return { url: best, steps: best === start ? 0 : 1, dbg };
}
