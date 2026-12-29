<p align="center">
  <img src="docs/banner.svg" alt="Dear Tomorrow. For the life you're still becoming." width="100%">
</p>

<h3 align="center">A little corner of the internet for the person you're becoming.</h3>

<p align="center">
  <a href="LIVE_DEMO_URL"><b>Live demo</b></a> ·
  <a href="docs/DEPLOY.md">Deploy your own</a> ·
  <a href="CONTRIBUTING.md">Contribute</a> ·
  <a href="docs/STATUS.md">What works</a>
  <br><br>
  <a href="https://github.com/harsha-agrawal/dear-tomorrow/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/harsha-agrawal/dear-tomorrow/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="License: MIT" src="https://img.shields.io/badge/code-MIT-b47b74">
  <img alt="Cost: zero" src="https://img.shields.io/badge/runs%20for-%240-929c83">
  <img alt="No cookies" src="https://img.shields.io/badge/tracking%20cookies-none-3c4a59">
</p>

> **Live demo:** the link above is a placeholder (`LIVE_DEMO_URL`). Replace it with your `*.pages.dev` address after the first deploy. See [docs/DEPLOY.md](docs/DEPLOY.md).

---

## What is this?

Most vision boards are a grid of pictures you forget. **Dear Tomorrow** is a small cinematic world instead. You open a sealed letter, walk into a room that changes with the time of day, write your fears on a fogged window and watch them disappear, print receipts for things that haven't happened yet, and get a postcard every day from the person you're becoming.

It is built around three promises:

1. **Private by default.** You don't need an account, and everything you make stays in your browser unless you sign in to cloud save. The live site counts visits with cookie-free Cloudflare Web Analytics, which never sees what you make. A copy you build yourself has no analytics unless you turn it on. What you write on the Foggy Window is never stored at all.
2. **Free to run.** A static site on Cloudflare Pages. No paid APIs, no AI calls, no database bill.
3. **Handmade, not templated.** Paper grain, handwriting, tape, wax seals and postmarks. Every illustration is drawn in code, so there are no photo licences to worry about.

## See it move

| The envelope | The Someday Room |
|:--:|:--:|
| <img src="docs/gifs/envelope.gif" alt="A wax seal cracks, the flap opens and a letter unfolds" width="420"> | <img src="docs/gifs/room.gif" alt="Hovering over objects in the room" width="420"> |

| The Foggy Window | Postcards from Someday |
|:--:|:--:|
| <img src="docs/gifs/fog.gif" alt="Wiping fog, writing a fear on the glass, then letting it go" width="420"> | <img src="docs/gifs/postcards.gif" alt="A postcard flipping to reveal its message" width="420"> |

| Vision board |
|:--:|
| <img src="docs/gifs/board.gif" alt="Adding tape, a sticky note and text to a vision board" width="420"> |

## Desktop and mobile

Both layouts are designed, not just squeezed: the room is re-arranged for a phone.

| Desktop | Mobile |
|:--:|:--:|
| <img src="docs/screenshots/desktop-room.jpg" alt="The Someday Room on desktop" width="520"> | <img src="docs/screenshots/mobile-room.jpg" alt="The Someday Room on a phone" width="220"> |
| <img src="docs/screenshots/desktop-postcards.jpg" alt="Postcards on desktop" width="520"> | <img src="docs/screenshots/mobile-postcards.jpg" alt="Postcards on a phone" width="220"> |
| <img src="docs/screenshots/desktop-receipts.jpg" alt="A receipt from the future on desktop" width="520"> | <img src="docs/screenshots/mobile-fog.jpg" alt="The Foggy Window on a phone" width="220"> |

## Features

| Experience | What it does |
|---|---|
| **Envelope landing** | A GSAP-choreographed opening: the seal trembles and cracks, the flap turns, the letter unfolds. Skip button and reduced-motion support included. |
| **Scrapbook onboarding** | Eight handwritten pages: name, your best morning, three wishes, what you want more of, what to leave behind, photos, the hour that feels like home, and a date to meet your future self. |
| **The Someday Room** | The main menu is a room. Window, corkboard, radio, camera, diary, letters, telescope, calendar, drawer. A plant grows when you use the app and never wilts. A candle appears at dusk. |
| **Five atmospheres** | Morning, rainy afternoon, golden hour, blue hour, midnight. Chosen from your local time, or pick one. The window paints its own sky and weather on a canvas. |
| **The Foggy Window** | Wipe the glass, write what you're ready to release, press *Let it go*. Droplets run, the fog returns, nothing is saved. |
| **Receipts from the Future** | Thermal-paper receipts for hoped-for things, generated from templates and drawn to a downloadable image. |
| **Postcards from Someday** | A new painted postcard each day, front and back, in your future voice. |
| **Vision board** | Fabric.js editor: photos, text, sticky notes, washi tape, five formats, autosave, PNG export. |
| **Tomorrow FM** | A radio synthesised live in the browser: rain, ocean, fire, café, train, forest. Four stations and a focus timer. It never autoplays. |
| **Midnight Post Office** | Write a letter to your future self and seal it until a date. *On-device sealing is a promise, not encryption.* |
| **Proof of Becoming** | Camera or upload, a daily prompt, film filters, polaroid export. Photos are shrunk and stay on the device. |
| **Diary, Calendar, Sky, Drawer** | A daily question, intentions and milestones, a private lantern sky, and everything you've kept. |
| **Tomorrow FM host** | Recorded voice clips chosen by the time of day and how you last felt. Made offline with the Apache-2.0 Kokoro model (`scripts/host`). |
| **Diary** | Free writing, feelings, one picture a day, and an Understand tab with local patterns. Not medical advice. |
| **Your house** | Name it, put a line over the door, set a song. The audio file is your own, kept on this device only, never in backups, never autoplays. |
| **Backup and restore** | One validated JSON file. Merge or replace. Storage meter and persistence request. |
| **Behind the Magic** | A page that explains how each effect works, with links to the source. |

### Honest status

Phase 1 is built and was tested in a real browser. Accounts, cloud sync, a public wish sky, moderation and the later-phase ideas are **not** in the interface; the optional database schema exists but has not been run against a live project. The full list is in [docs/STATUS.md](docs/STATUS.md).

## Tech stack

| Layer | Choice |
|---|---|
| App | React 19, TypeScript (strict), Vite, React Router |
| Styling | Tailwind CSS 4 plus a hand-written design system (`src/styles`) |
| Motion | GSAP (envelope), Motion, canvas and CSS |
| Editor | Fabric.js |
| Audio | Web Audio API (no audio files) |
| Storage | IndexedDB, with a memory fallback |
| Type | Cormorant Garamond, Caveat, DM Sans, Special Elite, bundled from npm |
| Tests | Vitest and fake-indexeddb |
| Hosting | Cloudflare Pages, deployed from GitHub |
| Optional | Supabase (Postgres, auth, storage) with row-level security, not yet connected |

## Architecture

```mermaid
flowchart LR
  subgraph Browser["Visitor's browser (all user data stays here)"]
    UI["React pages + components"] --> CTX["AppProvider"] --> DB[("IndexedDB")]
    UI --> GEN["Generators<br/>receipts, postcards, scenes"]
    UI --> FX["Canvas + Web Audio<br/>weather, fog, sky, radio"]
    UI --> FAB["Fabric.js board"] --> DB
  end
  GH["GitHub"] -->|push to main| CF["Cloudflare Pages"] -->|static files| Browser
  SB[("Supabase<br/>optional, not wired")] -.-> Browser
```

Content (places, messages, prompts) lives in `src/content/` as plain data so contributors can extend it without touching logic. More in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Run it locally

Requires Node 22 or newer.

```bash
git clone https://github.com/harsha-agrawal/dear-tomorrow.git
cd dear-tomorrow
npm install
npm run dev          # http://localhost:5173
```

```bash
npm run typecheck    # TypeScript
npm test             # Vitest
npm run build        # production build in dist/
npm run preview      # serve the build
```

## Environment variables

The app runs with **no** environment variables. Copy `.env.example` to `.env.local` only if you need one.

| Variable | Purpose |
|---|---|
| `VITE_SITE_URL` | Public URL of your deployment |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Optional backend. The anon key is public by design; row-level security protects data |
| `VITE_HASH_ROUTER` | Use hash routing (hosts without SPA fallback) |

`VITE_` values are compiled into public JavaScript. **Never put a secret or a `service_role` key in one.**

## Deploy for free

Push to GitHub, then connect the repo in **Cloudflare Pages** (build `npm run build`, output `dist`, `NODE_VERSION=22`). Every push to `main` redeploys and the site is public with no GitHub account needed. Step by step, plus a GitHub Actions alternative and rollback, in [docs/DEPLOY.md](docs/DEPLOY.md). Free-tier limits are in [docs/LIMITS.md](docs/LIMITS.md).

## Roadmap

- [x] **Phase 1:** envelope, onboarding, room, Foggy Window, receipts, postcards, board, radio, letters, camera, diary, calendar, backup
- [ ] Connect the optional Supabase backend: sign-in, sync, server-enforced letter sealing
- [ ] A shared wish sky with consent, moderation and rate limits
- [ ] More atmospheres, seasonal room decorations, more postcard scenes
- [ ] Parallel Lives (compare imagined futures), weekly scrapbooks, a yearly look-back
- [ ] Accessibility audit with a screen reader, and translations
- [ ] Installable offline PWA

## Contribute

You can add a postcard place, a receipt item or a room theme by editing one data file. See [CONTRIBUTING.md](CONTRIBUTING.md) and the issue templates for **room themes**, **postcard templates** and **feature ideas**. Be kind: [Code of Conduct](CODE_OF_CONDUCT.md). Found a security or privacy problem? [SECURITY.md](SECURITY.md).

If it made you feel something, a ★ on the repo helps other people find it.

## Creator

Designed and built by **[Harsha Agrawal](https://github.com/harsha-agrawal)**.

## License

The original source code is released under the [MIT License](LICENSE). Photographs, fonts, music and third-party assets are **not** automatically covered and keep their own licences; see [docs/ASSETS.md](docs/ASSETS.md). Fonts are open-licensed (OFL / Apache 2.0) and bundled from npm.

> Room window: pick a place, time and weather (local only). Open-when letters have no date; they are sealed by your own word, not encrypted.
