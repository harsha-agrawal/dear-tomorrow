# Architecture

```mermaid
flowchart LR
  subgraph Browser["Visitor's browser (all user data stays here)"]
    UI["React 19 + React Router<br/>pages/ and components/"]
    CTX["AppProvider<br/>profile, settings, atmosphere"]
    DB[("IndexedDB<br/>lib/db.ts")]
    GEN["Generators<br/>receiptDraw, postcardDraw, scenes"]
    FX["Canvas and Web Audio<br/>weather, fog, sky, audio"]
    FAB["Fabric.js<br/>vision board"]
    UI --> CTX --> DB
    UI --> GEN
    UI --> FX
    UI --> FAB
    FAB --> DB
  end
  GH["GitHub repo<br/>harsha-agrawal/dear-tomorrow"] -->|"push to main"| CF["Cloudflare Pages<br/>static hosting, pages.dev"]
  CF -->|"HTML, JS, CSS, fonts"| Browser
  SB[("Supabase (optional, not wired)<br/>auth, Postgres + RLS, storage")] -.->|"future sync"| Browser
```

There is no application server. The only network traffic is downloading the static site.

## Source layout

```
src/
  pages/        one file per route (Landing, Room, Fog, Receipts, ...)
  components/   Shell (menu, page frame), ornaments (wax seal, stamp), SceneCanvas, SiteLinks
  content/      DATA contributors can edit without touching code: postcards, receipts, prompts
  lib/          engines with no React in them where possible
    db.ts           IndexedDB wrapper, subscriptions, backup/restore
    weather.ts      the WindowScene canvas engine (sky, rain, snow, stars, cat)
    audio.ts        Web Audio ambient mixer
    scenes.ts       procedural postcard paintings
    receiptDraw.ts  receipt generator and canvas renderer
    postcardDraw.ts postcard generator and canvas renderer
    app.tsx         context: profile, settings, atmosphere, toasts
  styles/       app.css (tokens and atmospheres), landing.css, pages.css
supabase/       optional schema, not used by the app yet
tests/          Vitest
```

## Design rules that keep it modular

1. **Content is data.** New postcard places, messages, receipt items and prompts go in `src/content/`. No logic changes needed.
2. **Generators are pure.** `makeReceipt` and `makePostcard` take a seed and return plain objects, so they are testable and reproducible. Drawing is a separate function.
3. **Engines are classes or functions, not components.** `WindowScene`, `Mixer` and the scene painters can be reused or replaced independently of React.
4. **Atmospheres are CSS variables.** A theme is a block in `app.css` keyed by `html[data-atmos]`.
5. **One storage door.** Everything persistent goes through `lib/db.ts`, so a sync layer can be added in one place.

## Privacy model

Guest mode stores everything in IndexedDB. No third-party requests unless the site is built with `VITE_CF_ANALYTICS_TOKEN` (cookie-free visit counts, see `lib/analytics.ts`), fonts bundled. The Foggy Window has no storage code at all. Exports are drawn client-side and handed to the browser's download or share sheet.

## Adding a room theme

1. Copy an `html[data-atmos='...']` block in `src/styles/app.css` and change the variables.
2. Add the id and label to `ATMOS` in `src/lib/dates.ts` and the union type `AtmosId`.
3. Check contrast of `--on-desk` on `--desk`, and of paper text on `--wall`.
