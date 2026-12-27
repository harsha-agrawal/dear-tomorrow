// Regenerates README screenshots and GIFs from a running build.
//   npm run build && npm run preview &   (serves http://localhost:4173)
//   npx playwright install chromium
//   node scripts/media.mjs [baseUrl]
// Needs ffmpeg on PATH for the GIFs. Only the hour is faked (golden hour) so every image has the same light; Date.now() must keep running or GSAP freezes.
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs'

const base = process.argv[2] ?? 'http://localhost:4173'
const shots = 'docs/screenshots/'
const gifs = 'docs/gifs/'
const tmp = 'docs/.video/'
mkdirSync(shots, { recursive: true })
mkdirSync(gifs, { recursive: true })
rmSync(tmp, { recursive: true, force: true })
mkdirSync(tmp, { recursive: true })
const GOLDEN = 17

const browser = await chromium.launch()

async function seed(page) {
  await page.goto(base + '/welcome')
  await page.fill('#ob-name', 'Asha')
  const next = () => page.click('button[type=submit]')
  await next() // name
  await page.fill('#ob-wake', 'A small flat above a bakery. Rain on the window. Nowhere to be until ten.')
  await next()
  const d = ['Publish something I made', 'Learn to swim properly', 'Live near the sea']
  for (let i = 0; i < 3; i++) await page.fill('#ob-d' + i, d[i])
  await next()
  await page.click('text=Creativity'); await page.click('text=Travel')
  await next()
  await page.click('text=Overthinking')
  await next()
  await next() // photos skipped
  await page.click('text=Golden hour').catch(() => {})
  await next()
  await next() // meet date
  await page.waitForURL('**/room')
}

async function ctxFor(vp, record) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, recordVideo: record ? { dir: tmp, size: vp } : undefined, hasTouch: vp.width < 600 })
  await ctx.addInitScript((h) => { Date.prototype.getHours = function () { return h } }, GOLDEN)
  const page = await ctx.newPage()
  return { ctx, page }
}

function toGif(name, width = 640) {
  const v = readdirSync(tmp).find((f) => f.endsWith('.webm'))
  const src = tmp + v
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', src, '-vf', `fps=10,scale=${width}:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=64[p];[b][p]paletteuse=dither=bayer:bayer_scale=4`, gifs + name + '.gif'])
  renameSync(src, tmp + name + '.done')
}

// ---------- screenshots ----------
for (const [tag, vp] of [['desktop', { width: 1440, height: 900 }], ['mobile', { width: 390, height: 844 }]]) {
  const { ctx, page } = await ctxFor(vp, false)
  await page.goto(base + '/')
  await page.waitForTimeout(1500)
  await page.screenshot({ path: `${shots}${tag}-landing.jpg`, type: 'jpeg', quality: 82 })
  await seed(page)
  await page.waitForTimeout(1200)
  await page.screenshot({ path: `${shots}${tag}-room.jpg`, type: 'jpeg', quality: 82 })
  for (const r of ['fog', 'receipts', 'postcards', 'board', 'radio', 'post-office', 'calendar']) {
    await page.goto(`${base}/${r}`)
    await page.waitForTimeout(1100)
    if (r === 'fog') {
      const box = await page.locator('.fog-stage').boundingBox()
      await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.3)
      await page.mouse.down()
      await page.mouse.move(box.x + box.width * 0.75, box.y + box.height * 0.55, { steps: 30 })
      await page.mouse.up()
      await page.fill('#fog-text', 'everything I am afraid to start')
      await page.click('text=Write on the glass')
      await page.waitForTimeout(400)
    }
    if (r === 'board') {
      await page.click('text=Add text'); await page.click('text=Sticky note'); await page.click('text=Washi tape')
      await page.waitForTimeout(300)
    }
    await page.screenshot({ path: `${shots}${tag}-${r}.jpg`, type: 'jpeg', quality: 82 })
  }
  await ctx.close()
}

// ---------- GIFs (desktop) ----------
const vp = { width: 1100, height: 700 }
{ // envelope
  const { ctx, page } = await ctxFor(vp, true)
  await page.goto(base + '/')
  await page.waitForTimeout(1200)
  await page.click('text=Open your letter')
  await page.waitForTimeout(9500)
  await ctx.close(); toGif('envelope')
}
{ // room tour
  const { ctx, page } = await ctxFor(vp, true)
  await seed(page)
  await page.waitForTimeout(1500)
  for (const sel of ['[aria-label="Vision board"]', '[aria-label="Tomorrow FM"]', '[aria-label="Postcards from Someday"]', '[aria-label="The Foggy Window"]']) {
    await page.hover(sel); await page.waitForTimeout(900)
  }
  await ctx.close(); toGif('room')
}
{ // foggy window
  const { ctx, page } = await ctxFor(vp, true)
  await seed(page)
  await page.goto(base + '/fog')
  await page.waitForTimeout(1200)
  const box = await page.locator('.fog-stage').boundingBox()
  await page.mouse.move(box.x + box.width * 0.15, box.y + box.height * 0.3)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.85, box.y + box.height * 0.3, { steps: 40 })
  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.6, { steps: 40 })
  await page.mouse.up()
  await page.waitForTimeout(600)
  await page.fill('#fog-text', 'the fear of starting')
  await page.click('text=Write on the glass')
  await page.waitForTimeout(1500)
  await page.click('text=Let it go')
  await page.waitForTimeout(3200)
  await ctx.close(); toGif('fog')
}
{ // postcards
  const { ctx, page } = await ctxFor(vp, true)
  await seed(page)
  await page.goto(base + '/postcards')
  await page.waitForTimeout(1500)
  await page.click('.pc-flip'); await page.waitForTimeout(1600)
  await page.click('.pc-flip'); await page.waitForTimeout(1200)
  await page.click('text=Another one'); await page.waitForTimeout(1200)
  await page.click('.pc-flip'); await page.waitForTimeout(1600)
  await ctx.close(); toGif('postcards')
}
{ // board
  const { ctx, page } = await ctxFor(vp, true)
  await seed(page)
  await page.goto(base + '/board')
  await page.waitForTimeout(1200)
  await page.click('text=Washi tape'); await page.waitForTimeout(400)
  await page.click('text=Sticky note'); await page.waitForTimeout(500)
  await page.click('text=Add text'); await page.waitForTimeout(500)
  await page.click('text=Sage'); await page.waitForTimeout(700)
  await page.click('text=Warm paper'); await page.waitForTimeout(700)
  await ctx.close(); toGif('board')
}
rmSync(tmp, { recursive: true, force: true })
await browser.close()
console.log('done')
