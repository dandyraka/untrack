# untrack

API pembersih link sosmed. Buang param tracker (utm_*, fbclid, igsh, si, dll) + resolve short link.

## Pakai

```
GET https://untrack.<sub>.workers.dev/?url=<encoded>
POST https://untrack.<sub>.workers.dev/   body: {"url": "..."}
```

Query opt: `resolve=0` (GET) / `"resolve": false` (POST) → skip resolve short link.

Contoh:

```bash
curl "https://untrack.<sub>.workers.dev/?url=$(python3 -c 'import urllib.parse;print(urllib.parse.quote("https://www.instagram.com/p/ABC123/?igsh=xyz&hl=en",safe=""))')"
```

```json
{
  "ok": true,
  "url": "https://www.instagram.com/p/ABC123/",
  "input": "https://www.instagram.com/p/ABC123/?igsh=xyz&hl=en",
  "host": "www.instagram.com",
  "removed": ["igsh", "hl"],
  "resolved": false,
  "steps": 0
}
```

Error: `{ "ok": false, "error": "url required" | "invalid url" | "bad json" | "method not allowed" | "resolve too many hops" }`

## Host rules

| Host | Param dibuang |
|---|---|
| facebook.com, fb.watch, fb.com | mibextid, mibextref, rdid, share_url, ref, ref_type, _rdr, paipv, eav, __tn__, __xts__, wtsid, sfnsn, extid |
| instagram.com, instagr.am | igsh, igshid, hl, __coig_restricted, __coig_logged_in |
| tiktok.com | _t, _r, is_from_webapp, sender_device, sender_web_id, share_app_id, share_link_id, checksum, u_code, preview_pb, refer, enter_from, lang, region |
| twitter.com, x.com, t.co | s, t, lang |
| youtube.com, youtu.be | si, feature, pp |
| linkedin.com | trk, trkinfo, lipi, licu, originalsubdomain |
| reddit.com | share_id, correlation_id, ref, ref_source, rdt |
| threads.net | xmt, slof, hl |
| pinterest.com | invite_code, sender, nic |
| google.com | ved, ei, sa, usg, source, oq, gs_lcp, sclient, uact |

Global di semua host: semua `utm_*`, fbclid, gclid, gclsrc, dclid, gbraid, wbraid, msclkid, twclid, ttclid, yclid, mc_cid, mc_eid, _ga, _gl, _hsenc, _hsmi, si, ref, ref_src, ref_url, igsh, igshid, ig_rid, li_fat_id, hsa_*.

Short link di-resolve (max 5 hop, timeout 4s): t.co, bit.ly, tinyurl.com, goo.gl, ow.ly, buff.ly, rb.gy, cutt.ly, s.id, vt.tiktok.com, vm.tiktok.com, fb.watch, lnkd.in.

## Dev

```bash
npm test          # node --test
npx wrangler dev  # lokal :8787
npx wrangler deploy
```
