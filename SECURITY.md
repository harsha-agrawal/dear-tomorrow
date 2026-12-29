# Security policy

Dear Tomorrow holds people's private writing, so privacy bugs are treated as security bugs.

## Reporting a vulnerability

Please **do not open a public issue** for a security or privacy problem.
Use **Security → Report a vulnerability** on the GitHub repository (private advisory). Include what you found, how to reproduce it, and the browser or deployment involved. You can expect an acknowledgement within a few days. This is a volunteer project, so there is no bounty and no guaranteed timeline, but reports are taken seriously and credited if you wish.

## Supported versions

Only the latest release on `main` is supported.

## What the project promises

- A default build has **no accounts, no analytics and no network requests carrying user content**. Visit counts (`VITE_CF_ANALYTICS_TOKEN`) are optional, use no cookies, and are skipped on gift and sign-in links because those addresses hold private data. Everything is stored in the visitor's browser.
- Writing in the Foggy Window is never stored.
- Secrets never belong in the client. `VITE_*` variables are public by design: only the Supabase **anon** key may be placed there, and only when row-level security is enabled (see `supabase/`). Never use a `service_role` key in the browser or in a `VITE_` variable.
- On-device sealed letters are **not encrypted** and are **not tamper-proof**. The interface says so. Server-enforced sealing exists only in the optional Supabase schema, which has not been tested against a live project (see `docs/STATUS.md`).

## Contributor rules

- Never commit API keys, tokens, `.env` files, private user data or production database exports. `.gitignore` blocks the common ones and CI scans the build for key-shaped strings.
- No third-party scripts, trackers or fonts loaded from external hosts, apart from the optional Cloudflare Web Analytics script. Assets are bundled.
- Treat every imported backup file as untrusted input (`validateBackup` in `src/lib/db.ts`).
- Anything rendered from user text must be rendered as text, never as HTML.
