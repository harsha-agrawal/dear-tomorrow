# Supabase (optional)

The site works fully without this folder. These files are for self-hosters who want accounts and sync later.

**Status.** Cloud save (`0004_sync.sql`) is wired into the web app (Backup and privacy page). It was tested against a mocked Supabase in the automated checks, **not yet against a live project**; follow "Verify" below on your own free project before announcing it. Migrations 0001 to 0003 (public wishes, server-sealed letters) are written but NOT connected to the app.

## Cloud save in six steps (free)

1. Create a free project at supabase.com (no card needed).
2. SQL Editor: run `migrations/0004_sync.sql`. That is the only file cloud save needs.
3. Authentication, Providers: keep Email on. For a small launch, turn **Confirm email** off, so sign-up needs no outgoing email (the free built-in mailer only sends a few emails an hour). If you leave it on, people confirm by email and then sign in; add your own SMTP (for example a free Resend or Brevo plan) if more than a few people sign up per hour.
4. Project Settings, API: copy the Project URL and the **anon** key into `.env.local` (or Cloudflare Pages environment variables) as `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, then rebuild. Never use the `service_role` key.
5. For "Forgot your password?": in Authentication, URL Configuration, set the Site URL to your site and add `https://<your-site>/account` to the redirect URLs. The built-in mailer only writes to members of your Supabase team, so other people get no reset email until you add custom SMTP under Authentication, Emails.
6. Verify: sign up on two browsers; write a diary page on one; press Save now; sign in on the other and see it. In the Table Editor you should see one row per person in `sync_snapshots`. As a signed-in user, `select * from sync_snapshots` must return only your own row.

Limits to know: one private snapshot per person, capped at 4 MB in the app (5 MB in the database). 100 people at the cap would be about 400 MB of the free 500 MB; most people will use far less. Free projects pause after a week of no use. Data is not end-to-end encrypted, so the project owner can read it in the dashboard; the sign-up box says so. Deleting on one device does not delete on another.

## What it contains

| File | Purpose |
|---|---|
| `migrations/0001_schema.sql` | Tables for profiles, boards, memories, postcards, letters, wishes, reactions, reports, moderators |
| `migrations/0002_rls.sql` | Row-level security. Personal data is owner-only. Letter bodies are unreadable except through `open_letter()` once the date has passed. Wishes need author consent plus moderator approval |
| `migrations/0003_storage_and_limits.sql` | Private 5 MB photo bucket, per-user quotas and hourly rate limits as database triggers, `delete_my_account()` |

## Set up (free tier)

1. Create a project at supabase.com (the Free plan needs no card).
2. In **SQL Editor**, run the three migration files in order.
3. In **Project Settings → API**, copy the Project URL and the **anon** public key.
4. Put them in `.env.local` as `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. The anon key is meant to be public because row-level security protects the data. **Never** put the `service_role` key anywhere in this repo or in a `VITE_` variable.
5. To make yourself a moderator, in the SQL editor: `insert into public.moderators (user_id) values ('<your auth.users id>');`

## Things to verify before trusting it

- Try to `select body from letters` as a signed-in user: it must fail.
- Try to `update letters set open_on = current_date`: it must fail.
- Try to insert a wish with `status = 'approved'`: it must fail.
- Read someone else's board: it must return nothing.
