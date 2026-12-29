# Free-tier limits

Dear Tomorrow is designed to cost nothing to run. These are the published limits of the free services it can use, as read from the providers' own pages on 2026-12-24. Providers change plans, so check the links before relying on a number.

## Cloudflare Pages (Free) - hosting

Source: [Cloudflare Pages limits](https://developers.cloudflare.com/pages/platform/limits)

| Limit | Free plan |
|---|---|
| Builds per month | 500, one at a time |
| Files per site | 20,000 |
| Largest single file | 25 MiB |
| Custom domains per project | 100 (not needed: you get `*.pages.dev`) |
| `_headers` rules / `_redirects` rules | 100 / 2,100 |

This site is a static bundle of a few hundred small files with no audio, video or photos, so it sits far below every limit. Pages Functions are **not used**, so no Workers quota is consumed.

## Supabase (Free) - optional accounts

Source: [Supabase pricing](https://supabase.com/pricing)

| Limit | Free plan |
|---|---|
| Monthly active users | 50,000 |
| Database | 500 MB per project |
| File storage | 1 GB |
| Largest upload | 50 MB (this project caps photos at 5 MB) |
| Egress | 5 GB plus 5 GB cached |
| Inactivity | Projects pause after 1 week without activity |
| Active free projects | 2 |

Supabase is **optional and currently not connected to the interface**. If you connect it later, a paused project means the cloud features stop until someone resumes it; the app keeps working because the browser copy is the source of truth.

## Browser storage (the real limit for visitors)

All user data lives in the visitor's IndexedDB. Browsers set the quota per origin and may clear it under storage pressure unless persistence is granted. The Backup page shows usage, asks for persistence, and exports a JSON file. Photos are shrunk to WebP (about 100-250 KB each) before saving. A few hundred photos fit comfortably on most devices; very low-storage phones may not.

## Graceful degradation built in

- If IndexedDB is blocked (private windows, some embedded browsers) the app falls back to memory for the session and the Backup page explains that data will not persist.
- Photo uploads over 12 MB are refused with a message. Photos are always downscaled and recompressed.
- Weather quality scales (low/medium/high) and animation stops when the tab is hidden or reduced motion is on.
- No audio files means no bandwidth cost. Sound is synthesised on the device.
- There are no paid APIs, no AI calls and no third-party scripts, apart from optional visit counts (Cloudflare Web Analytics, free). Content is template-based.
