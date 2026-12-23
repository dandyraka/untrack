import { hostRule } from './rules.js';

export const GLOBAL_PARAMS = new Set([
  'fbclid', 'gclid', 'gclsrc', 'dclid', 'gbraid', 'wbraid', 'msclkid', 'twclid', 'ttclid', 'yclid',
  'mc_cid', 'mc_eid', '_ga', '_gl', '_hsenc', '_hsmi',
  'si', 'ref', 'ref_src', 'ref_url',
  'igsh', 'igshid', 'ig_rid', 'li_fat_id',
  'hsa_cam', 'hsa_grp', 'hsa_mt', 'hsa_src', 'hsa_ad', 'hsa_acc', 'hsa_net', 'hsa_kw', 'hsa_tgt', 'hsa_ver',
]);

export function untrack(input) {
  let u;
  try { u = new URL(input); } catch { throw new Error('invalid url'); }
  const rule = hostRule(u.hostname);
  const hostParams = new Set((rule?.params || []).map(p => p.toLowerCase()));
  const removed = [];
  for (const key of [...u.searchParams.keys()]) {
    const lower = key.toLowerCase();
    if (/^utm_/i.test(key) || GLOBAL_PARAMS.has(lower) || hostParams.has(lower)) {
      u.searchParams.delete(key);
      removed.push(key);
    }
  }
  return { url: u.toString(), host: u.hostname.toLowerCase(), removed };
}
