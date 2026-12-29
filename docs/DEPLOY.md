# Deploy for free

Dear Tomorrow is a static site. Hosting is free on Cloudflare Pages and the result is public: no one needs a GitHub account to visit it.

## 1. Put the code on GitHub

```bash
cd dear-tomorrow
git init -b main
git add .
git commit -m "Initial commit"
gh repo create harsha-agrawal/dear-tomorrow --public --source=. --push
```

(No GitHub CLI? Create an empty public repo named `dear-tomorrow` on github.com, then `git remote add origin https://github.com/harsha-agrawal/dear-tomorrow.git && git push -u origin main`.)

Before the first push, run `git status` and confirm no `.env` or `.env.local` file is staged. `.gitignore` excludes them.

## 2. Connect Cloudflare Pages (recommended, automatic)

1. Sign in at dash.cloudflare.com (free account) and open **Workers & Pages → Create → Pages → Connect to Git**.
2. Authorise GitHub and pick `harsha-agrawal/dear-tomorrow`.
3. Build settings:
   - Framework preset: **None** (or Vite)
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Environment variable: `NODE_VERSION` = `22`
4. Save and deploy. Every push to `main` redeploys; every pull request gets a preview URL. You get `https://dear-tomorrow.pages.dev` (the name may differ if taken).
5. Single-page routing is handled by `public/_redirects`, and security headers by `public/_headers`. Nothing else to configure.

If you use this route, delete `.github/workflows/deploy.yml` so there is only one deployer.

### Alternative: deploy from GitHub Actions

Keep `.github/workflows/deploy.yml`, create a Cloudflare API token with the **Cloudflare Pages: Edit** permission, and add repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. Create the Pages project once with `npx wrangler pages project create dear-tomorrow`. Without the secrets the workflow does nothing.

## 3. After the first deploy

- Put the real URL in `README.md` (search for `LIVE_DEMO_URL`) and set `VITE_SITE_URL` as a Pages environment variable.
- Add the URL to the repository's About box on GitHub.
- Run `npx playwright install chromium && node scripts/media.mjs https://your-url` to regenerate README media from the live site (optional).

## Environment variables

| Variable | Needed? | Meaning |
|---|---|---|
| `VITE_SITE_URL` | No | Public URL, used for share text |
| `VITE_SUPABASE_URL` | No | Only if you self-host the optional backend |
| `VITE_SUPABASE_ANON_KEY` | No | Supabase **anon** key. Public by design; protected by row-level security |
| `VITE_CF_ANALYTICS_TOKEN` | No | Cloudflare Web Analytics site token, for visit counts. Public by design. Leave empty for no analytics |
| `VITE_HASH_ROUTER` | No | Builds with hash routing for hosts without SPA fallback, or a single-file preview |

All `VITE_` values are baked into the public JavaScript. Never put a secret there.

## Local development

```bash
npm install
cp .env.example .env.local   # optional; the app runs with no env at all
npm run dev                  # http://localhost:5173
npm run typecheck && npm test && npm run build
npm run preview              # serve the production build locally
```

Node 22 or newer.

## Backup and restore (for visitors and for you)

Everything a visitor makes lives in their browser. **Backup and privacy** (`/account`) downloads one JSON file and can restore it by merging or replacing. Tell people to do this before clearing browser data, switching phones or using a different browser. The file contains private writing and photos, so it should be kept private.

## Rolling back

Cloudflare Pages keeps every deployment. In the dashboard, open **Deployments**, pick an earlier one and choose **Rollback**.

## Quick path (about five minutes)

1. Create an empty public repository `dear-tomorrow` on GitHub (no README, no licence; they are already here).
2. From this folder: `git remote add origin https://github.com/harsha-agrawal/dear-tomorrow.git` then `git push -u origin main`.
3. Cloudflare dashboard: Workers & Pages, Create, Pages, Connect to Git, pick the repo.
   - Framework preset: None. Build command: `npm run build`. Build output directory: `dist`.
   - Environment variable: `NODE_VERSION` = `22`. Optional: `VITE_SITE_URL` = your final Pages URL.
4. Delete `.github/workflows/deploy.yml` if you use this route, so it does not build twice.
5. Your site appears at `https://<project>.pages.dev`. Put that URL in the README where it says `LIVE_DEMO_URL`.
6. Cloud save (optional): follow `supabase/README.md`, then add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as Cloudflare environment variables and redeploy.

Cloudflare Pages' free plan serves static files without a bandwidth charge, as far as I know. Check their pricing page for current limits.
