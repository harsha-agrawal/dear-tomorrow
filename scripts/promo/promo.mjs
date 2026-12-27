// Records the promo film from a running build. Usage:
//   npm run build && npx vite preview --port 4173 &
//   node scripts/promo/promo.mjs [baseUrl] [outDir]
// Then scripts/promo/music.py makes the soundtrack and scripts/promo/assemble.sh joins everything.
import { chromium } from 'playwright'
import { mkdirSync, rmSync, readdirSync, renameSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const base = process.argv[2] ?? 'http://localhost:4173'
const out = process.argv[3] ?? '/tmp/promo'
rmSync(out, { recursive: true, force: true })
mkdirSync(out, { recursive: true })
const VP = { width: 1440, height: 810 }
// Only the hour is faked. Freezing Date.now() would stop GSAP's ticker and every animation with it.
const GOLDEN = 17
const BLUE = 20
const fakeHour = (ctx, h) => ctx.addInitScript((hh) => { Date.prototype.getHours = function () { return hh } }, h)
const browser = await chromium.launch()
const wait = (p, ms) => p.waitForTimeout(ms)

const CAP_CSS = `
#cap{position:fixed;left:0;right:0;bottom:7%;text-align:center;z-index:99999;pointer-events:none;
 font:italic 500 44px 'Cormorant Garamond',Georgia,serif;color:#f8f1e4;opacity:0;transition:opacity .9s ease;
 text-shadow:0 2px 14px rgba(25,35,47,.85),0 0 40px rgba(25,35,47,.7);padding:0 8%}
#cap small{display:block;font:500 15px 'DM Sans',sans-serif;letter-spacing:.28em;text-transform:uppercase;margin-top:10px;opacity:.85}
#cap.on{opacity:1}
#capbg{position:fixed;left:0;right:0;bottom:0;height:30%;z-index:99998;pointer-events:none;background:linear-gradient(0deg,rgba(25,35,47,.78),rgba(25,35,47,0));opacity:0;transition:opacity .9s ease}#capbg.on{opacity:1}`
async function cap(p, text, sub = '') {
  await p.evaluate(([t, s, css]) => {
    let el = document.getElementById('cap')
    if (!el) {
      const st = document.createElement('style'); st.textContent = css; document.head.append(st)
      el = document.createElement('div'); el.id = 'cap'; document.body.append(el)
      const bg = document.createElement('div'); bg.id = 'capbg'; document.body.append(bg)
    }
    document.getElementById('capbg').classList.add('on')
    el.classList.remove('on')
    setTimeout(() => { el.innerHTML = ''; el.append(document.createTextNode(t)); if (s) { const m = document.createElement('small'); m.textContent = s; el.append(m) } el.classList.add('on') }, 700)
  }, [text, sub, CAP_CSS])
}
const capOff = (p) => p.evaluate(() => { document.getElementById('cap')?.classList.remove('on'); document.getElementById('capbg')?.classList.remove('on') })
// in-app navigation, so there is no blank reload between pages
const go = (p, path) => p.evaluate((x) => { history.pushState({}, '', x); dispatchEvent(new PopStateEvent('popstate')); window.scrollTo(0, 0) }, path)

async function rec(name, { when = GOLDEN, state, fn }) {
  const t0 = Date.now()
  const ctx = await browser.newContext({ viewport: VP, storageState: state, recordVideo: { dir: out + '/raw-' + name, size: VP } })
  await fakeHour(ctx, when)
  const p = await ctx.newPage()
  const start = await fn(p, () => (Date.now() - t0) / 1000)
  await ctx.close()
  const f = readdirSync(out + '/raw-' + name).find((x) => x.endsWith('.webm'))
  renameSync(`${out}/raw-${name}/${f}`, `${out}/${name}.webm`)
  console.log(name, 'start offset', start.toFixed(2))
  return start
}

// seed a profile once, keep it as storage state (IndexedDB included)
const seedCtx = await browser.newContext({ viewport: VP })
await fakeHour(seedCtx, GOLDEN)
const sp = await seedCtx.newPage()
await sp.goto(base + '/welcome')
await sp.fill('#ob-name', 'Asha')
const next = () => sp.click('button[type=submit]')
await next()
await sp.fill('#ob-wake', 'A small flat above a bakery. Rain on the window. Nowhere to be until ten.')
await next()
const d = ['Publish something I made', 'Learn to swim properly', 'Live near the sea']
for (let i = 0; i < 3; i++) await sp.fill('#ob-d' + i, d[i])
await next()
await sp.click('text=Creativity'); await sp.click('text=Travel'); await next()
await sp.click('text=Overthinking'); await next()
await next()
await sp.click('text=Golden hour'); await next(); await next()
await sp.waitForURL('**/room')
const state = await seedCtx.storageState({ indexedDB: true })
await seedCtx.close()

const starts = {}

// 1. opening card
starts.s1 = await rec('s1', { fn: async (p, now) => {
  await p.goto(base + '/nothing'); await p.evaluate(async () => { await document.fonts.load('italic 500 60px "Cormorant Garamond"'); await document.fonts.load('600 40px Caveat') })
  await p.evaluate(() => {
    document.body.innerHTML = ''
    const st = document.createElement('style')
    st.textContent = `html,body{margin:0;background:#19232f}.c{height:100vh;display:grid;place-content:center;text-align:center;gap:26px;background:radial-gradient(ellipse at 50% 60%,#3c4a59,#19232f 70%);color:#f5efe6}
    .c p{margin:0;opacity:0;font:italic 500 56px 'Cormorant Garamond',serif;animation:in 1.4s ease forwards}
    .c p:nth-child(2){animation-delay:2.4s;font:600 52px Caveat,cursive;color:#e8b8a0}.c p:nth-child(3){animation-delay:4.6s;font-size:40px;opacity:0}
    @keyframes in{to{opacity:1}}`
    document.head.append(st)
    const c = document.createElement('div'); c.className = 'c'
    c.innerHTML = '<p>Somewhere, a version of you is already there.</p><p>What would they write to you?</p>'
    document.body.append(c)
  })
  const s = now(); await wait(p, 6800); return s
}})

// 2. the envelope
starts.s2 = await rec('s2', { fn: async (p, now) => {
  await p.goto(base + '/'); await wait(p, 900)
  const s = now()
  await cap(p, 'Open a letter from tomorrow.')
  await wait(p, 2200)
  await capOff(p)
  await p.click('text=Open your letter')
  await wait(p, 9800)
  return s
}})

// 3. the room
starts.s3 = await rec('s3', { state, fn: async (p, now) => {
  await p.goto(base + '/room'); await wait(p, 1000)
  const s = now()
  await cap(p, 'A room that grows with the person you’re becoming.')
  for (const sel of ['[aria-label="Vision board"]', '[aria-label="Tomorrow FM"]', '[aria-label="Midnight Post Office"]', '[aria-label="Postcards from Someday"]', '[aria-label="The Foggy Window"]']) { await p.hover(sel); await wait(p, 1100) }
  await wait(p, 600); return s
}})

// 4. the foggy window (blue hour)
starts.s4 = await rec('s4', { state, when: BLUE, fn: async (p, now) => {
  await p.goto(base + '/fog'); await wait(p, 1000)
  const s = now()
  await cap(p, 'Write what you’re ready to let go of.', 'It is never saved')
  const box = await p.locator('.fog-stage').boundingBox()
  await p.mouse.move(box.x + box.width * 0.12, box.y + box.height * 0.28)
  await p.mouse.down()
  await p.mouse.move(box.x + box.width * 0.88, box.y + box.height * 0.28, { steps: 50 })
  await p.mouse.move(box.x + box.width * 0.12, box.y + box.height * 0.55, { steps: 50 })
  await p.mouse.move(box.x + box.width * 0.88, box.y + box.height * 0.6, { steps: 50 })
  await p.mouse.up()
  await p.fill('#fog-text', 'the fear of starting'); await p.click('text=Write on the glass')
  await wait(p, 2200)
  await p.click('text=Let it go'); await wait(p, 3400)
  return s
}})

// 5. postcards + receipts
starts.s5 = await rec('s5', { state, fn: async (p, now) => {
  await p.goto(base + '/postcards'); await wait(p, 1200)
  const s = now()
  await cap(p, 'A postcard from where you’re headed.')
  await wait(p, 1800); await p.click('.pc-flip'); await wait(p, 2400)
  await p.click('text=Another one'); await wait(p, 1500); await p.click('.pc-flip'); await wait(p, 1800)
  await go(p, '/receipts'); await wait(p, 900)
  await cap(p, 'And a receipt for it.')
  await wait(p, 2400); await p.click('text=Print another'); await wait(p, 1800)
  return s
}})

// 6. board + post office
starts.s6 = await rec('s6', { state, fn: async (p, now) => {
  await p.goto(base + '/board'); await wait(p, 1200)
  await p.evaluate(() => window.scrollTo(0, 190))
  const s = now()
  await cap(p, 'Pin the life you want.')
  await p.click('text=Washi tape'); await wait(p, 500)
  await p.click('text=Sticky note'); await wait(p, 600)
  const pills = p.locator('.board-bar .btn.quiet.small', { hasText: '“' })
  for (let i = 0; i < Math.min(2, await pills.count()); i++) { await pills.nth(i).click(); await wait(p, 700) }
  await p.click('text=Linen'); await wait(p, 900)
  await go(p, '/post-office'); await wait(p, 900)
  await cap(p, 'Seal a letter. Open it in a year.')
  await p.fill('#po-title', 'For the day it works out')
  await p.locator('#po-body').pressSequentially('Dear future me, I hope you kept going. I hope you laughed this week. I am proud of you already.', { delay: 28 })
  await wait(p, 500)
  await p.click('text=Seal it with wax'); await wait(p, 2600)
  return s
}})

// 7. end card
starts.s7 = await rec('s7', { fn: async (p, now) => {
  await p.goto(base + '/nothing'); await p.evaluate(async () => { await document.fonts.load('italic 500 60px "Cormorant Garamond"'); await document.fonts.load('600 40px Caveat'); await document.fonts.load('15px "DM Sans"') })
  await p.evaluate(() => {
    document.body.innerHTML = ''
    const st = document.createElement('style')
    st.textContent = `html,body{margin:0;background:#19232f}.c{height:100vh;display:grid;place-content:center;text-align:center;gap:20px;background:radial-gradient(ellipse at 50% 55%,#4a5a6a,#19232f 72%);color:#f5efe6}
    .c>*{margin:0;opacity:0;animation:in 1.3s ease forwards}
    h1{font:italic 500 112px 'Cormorant Garamond',serif;animation-delay:.2s!important}
    .t{font:600 46px Caveat,cursive;color:#e8b8a0;animation-delay:1.4s!important}
    .f{font:500 17px 'DM Sans',sans-serif;letter-spacing:.3em;text-transform:uppercase;animation-delay:2.6s!important;opacity:0}
    .u{font:500 22px 'DM Sans',sans-serif;letter-spacing:.06em;animation-delay:3.6s!important;color:#d8c8b6}
    @keyframes in{to{opacity:1}}`
    document.head.append(st)
    const c = document.createElement('div'); c.className = 'c'
    c.innerHTML = '<h1>Dear Tomorrow</h1><p class="t">For the life you’re still becoming.</p><p class="f">Free · Private · Open source</p><p class="u">github.com/harsha-agrawal/dear-tomorrow</p>'
    document.body.append(c)
  })
  const s = now(); await wait(p, 6400); return s
}})

import { writeFileSync } from 'node:fs'
writeFileSync(out + '/starts.json', JSON.stringify(starts))
await browser.close()
