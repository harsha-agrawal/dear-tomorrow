# Contributing to Dear Tomorrow

Thank you. This is a quiet, personal kind of product, so the bar for a contribution is "does it make someone feel more at home", not "does it add a feature".

You do not need a GitHub account to use the site. You need one to contribute.

## Easy ways to help (no deep code)

| You want to... | Where | Skill needed |
|---|---|---|
| Add postcard places or messages | `src/content/postcards.ts` | Edit a list |
| Add receipt items or themes | `src/content/receipts.ts` | Edit a list |
| Add diary or camera prompts | `src/content/prompts.ts` | Edit a list |
| Design a room atmosphere | `src/styles/app.css` (`html[data-atmos]` blocks) | CSS variables |
| Paint a postcard scene | `src/lib/scenes.ts` | Canvas 2D |
| Report a bug or suggest an idea | Issues, using the templates | None |

## Setup

```bash
git clone https://github.com/harsha-agrawal/dear-tomorrow.git
cd dear-tomorrow
npm install
npm run dev
```

Before opening a pull request:

```bash
npm run typecheck && npm test && npm run build
```

## Pull request rules

1. **Small and focused.** One idea per PR.
2. **Show it.** Screenshots or a short clip, desktop and phone-width, for any visual change.
3. **Accessible.** Reachable by keyboard, labelled controls, and `prefers-reduced-motion` respected.
4. **Private by default.** No new analytics or trackers (the optional cookie-free visit count is the only one), no third-party scripts or fonts, no network calls with user content. Writing in the Foggy Window is never stored.
5. **Honest.** Do not add a button that does nothing, and do not describe a feature as working if it depends on a service this repo does not set up. Do not add made-up community activity, counts or testimonials.
6. **Zero cost.** Features must run for free in the browser. Server features must be optional and documented in `docs/LIMITS.md`.
7. **Licensed.** New images, sounds and fonts must be recorded in `docs/ASSETS.md` with their licence. Your code is contributed under the MIT licence.
8. **Secrets.** Never commit keys, tokens, `.env` files, user data or database exports.

## Style

TypeScript strict. Prefer small pure functions in `src/lib/` and thin pages. Keep copy plain and warm: short sentences, no hype, no emoji as decoration. The visual language is paper, grain, handwriting, tape and wax, not glass cards, gradients or pills.

## Questions

Open a discussion or an issue. Be kind: see [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).
