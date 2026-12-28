# What works, what doesn't

Written honestly, on 2026-12-25, for release 0.1.0. The rule for this project: nothing is listed as working unless it was run.

## Working and tested in a real browser (Chromium, desktop and phone-sized)

Landing and envelope sequence, onboarding, the Someday Room, Foggy Window, Receipts, Postcards, Vision board (add text/note/tape/photo, save, export), Tomorrow FM, Post Office, Camera/upload, Diary, Calendar, lantern Sky, the drawer, Backup/restore, Behind the Magic, Community. 10 unit tests cover generators, dates and backup/restore. `npm run typecheck` and `npm run build` pass; CI runs both.

## Works but has known limits

- **Sealed letters (guest mode)** are hidden by the interface until the open date but stored unencrypted on the device and checked against the device clock. They are a promise, not a safe. The page says so.
- **Sound** is synthesised and simple. Not tested on every browser; Safari requires the tap that starts it.
- **Camera** needs permission and HTTPS (or localhost). Upload is the fallback. Filters in downloads rely on canvas `filter`, which older Safari versions ignore (the saved image is then unfiltered).
- **Mobile Safari, Firefox and low-end Android** were not tested here. Please report problems.
- **Screen readers**: controls have labels and the room is a list of links, but no full audit has been done.

## Written but NOT connected or verified

These exist as schema or design only. The interface does not offer them, and nothing claims they work:

- Cloud save (`supabase/migrations/0004_sync.sql`, wired to the Backup and privacy page): tested against a live Supabase project, including two accounts sharing one browser (each gets its own local database) and choosing a new password from a reset link. Reset emails need custom SMTP. Public wishes and server-sealed letters (0001 to 0003) are not connected.
- Server-enforced letter sealing (`open_letter()` in `0002_rls.sql`)
- A public shared wish sky, reactions, reporting and the moderator tools
- Parallel Lives, life credits, weekly scrapbooks, Life Wrapped
- Dream Weather tied to real weather data (would need a free API key)
- Admin moderation UI

## Not done

- Animated GIFs and screenshots in the README were generated with a script (`scripts/media.mjs`) against a local build, not a live deployment.
- The live demo link in the README is a placeholder until you deploy (see `docs/DEPLOY.md`).
