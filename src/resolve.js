export const SHORT_HOSTS = new Set([
  't.co', 'bit.ly', 'tinyurl.com', 'goo.gl', 'ow.ly', 'buff.ly', 'rb.gy', 'cutt.ly', 's.id',
  'vt.tiktok.com', 'vm.tiktok.com', 'fb.watch', 'lnkd.in',
]);
const MAX_HOPS = 5;
const TIMEOUT_MS = 4000;

export function isShort(u) {
  const h = new URL(u).hostname.toLowerCase();
  for (const d of SHORT_HOSTS) if (h === d || h.endsWith('.' + d)) return true;
  return false;
}

// Share link tanpa short host: threads.com/share/<id>, instagram.com/share/...
const SHARE_PATH_RE = /^\/(share|s)\/[^/]+/;
const SHARE_HOSTS = ['threads.com', 'threads.net', 'instagram.com'];

export function isSharePath(u) {
  const parsed = new URL(u);
  const h = parsed.hostname.toLowerCase();
  const hostOk = SHARE_HOSTS.some(d => h === d || h.endsWith('.' + d));
  return hostOk && SHARE_PATH_RE.test(parsed.pathname);
}

async function follow(url, method, fetchImpl, timeoutMs) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetchImpl(url, {
      method,
      redirect: 'manual',
      signal: ctrl.signal,
      headers: {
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
      },
    });
  } finally { clearTimeout(t); }
}

const ATTEMPTS = 8;

export async function resolveShort(input, { fetchImpl = fetch, maxHops = MAX_HOPS, timeoutMs = TIMEOUT_MS } = {}) {
  let u = new URL(input);
  let steps = 0;
  if (!isShort(u.toString()) && !isSharePath(u)) return { url: u.toString(), steps: 0 };
  while (steps < maxHops) {
    // sebagian host (threads.com dari IP datacenter) sesekali balas 200 tanpa
    // redirect — ulang beberapa kali (pakai cache-buster) sebelum menyerah.
    let res = null;
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      const target = new URL(u.toString());
      if (attempt > 0) target.searchParams.set('_r', String(attempt));
      res = await follow(target.toString(), 'GET', fetchImpl, timeoutMs);
      if (res.status >= 300 && res.status < 400) break;
    }
    if (res && res.status >= 300 && res.status < 400) {
      const loc = res.headers.get('location');
      if (!loc) return { url: u.toString(), steps };
      u = new URL(loc, u);
      steps++;
      if (!isShort(u.toString()) && !isSharePath(u)) return { url: u.toString(), steps };
      continue;
    }
    return { url: u.toString(), steps };
  }
  throw new Error('resolve too many hops');
}
