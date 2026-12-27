// Renders docs/banner.svg to public/og.png (1200x630) for social previews.
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
const svg = readFileSync('docs/banner.svg', 'utf8')
const b = await chromium.launch()
const p = await b.newPage({ viewport: { width: 1200, height: 630 } })
await p.setContent(`<body style="margin:0">${svg}</body>`)
await p.screenshot({ path: 'public/og.png' })
await b.close()
