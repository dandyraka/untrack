export const HOST_RULES = [
  { match: ['facebook.com', 'fb.watch', 'fb.com'], params: ['mibextid', 'mibextref', 'rdid', 'share_url', 'ref', 'ref_type', '_rdr', 'paipv', 'eav', '__tn__', '__xts__', 'wtsid', 'sfnsn', 'extid'] },
  { match: ['instagram.com', 'instagr.am'], params: ['igsh', 'igshid', 'cnvx', 'jplx', 'hl', '__coig_restricted', '__coig_logged_in'] },
  { match: ['tiktok.com'], params: ['_t', '_r', 'is_from_webapp', 'sender_device', 'sender_web_id', 'share_app_id', 'share_link_id', 'checksum', 'u_code', 'preview_pb', 'refer', 'enter_from', 'lang', 'region'] },
  { match: ['twitter.com', 'x.com', 't.co'], params: ['s', 't', 'a', 'lang'] },
  { match: ['youtube.com', 'youtu.be'], params: ['si', 'feature', 'pp'] },
  { match: ['linkedin.com'], params: ['trk', 'trkinfo', 'lipi', 'licu', 'originalsubdomain'] },
  { match: ['reddit.com'], params: ['share_id', 'correlation_id', 'ref', 'ref_source', 'rdt'] },
  { match: ['threads.net', 'threads.com'], params: ['xmt', 'slof', 'hl'] },
  { match: ['pinterest.com'], params: ['invite_code', 'sender', 'nic'] },
  { match: ['google.com'], params: ['ved', 'ei', 'sa', 'usg', 'source', 'oq', 'gs_lcp', 'sclient', 'uact'] },
];

export function hostRule(hostname) {
  const h = hostname.toLowerCase();
  return HOST_RULES.find(r => r.match.some(d => h === d || h.endsWith('.' + d)));
}
