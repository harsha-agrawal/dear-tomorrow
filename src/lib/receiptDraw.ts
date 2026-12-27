import { RECEIPT_FOOTERS, RECEIPT_THEMES, QTY } from '../content/receipts'
import { hash, mulberry, pickMany, pick } from './rng'
import { addDays, longDate, parseDayKey } from './dates'
import type { SavedReceipt } from './types'

/** Builds a receipt from a theme and a seed. Pure and deterministic, so it can be tested and re-created. */
export function makeReceipt(themeId: string, seed: string, today: Date = new Date()): SavedReceipt {
  const theme = RECEIPT_THEMES.find((t) => t.id === themeId) ?? RECEIPT_THEMES[0]
  const r = mulberry(hash(themeId + seed))
  const when = addDays(today, 90 + Math.floor(r() * 365 * 3))
  const y = when.getFullYear()
  const m = String(when.getMonth() + 1).padStart(2, '0')
  const d = String(when.getDate()).padStart(2, '0')
  return {
    id: 'r-' + hash(themeId + seed).toString(36),
    theme: theme.id,
    date: `${y}-${m}-${d}`,
    destination: pick(r, theme.destinations),
    items: pickMany(r, theme.items, 5).map((text) => ({ text, qty: pick(r, QTY) })),
    createdAt: Date.now(),
  }
}

export const RECEIPT_W = 420

export async function drawReceipt(rc: SavedReceipt, scale = 2): Promise<HTMLCanvasElement> {
  try {
    await Promise.all([document.fonts.load('18px "Special Elite"'), document.fonts.load('italic 600 20px "Cormorant Garamond"')])
  } catch {
    /* fall back to system fonts */
  }
  const theme = RECEIPT_THEMES.find((t) => t.id === rc.theme) ?? RECEIPT_THEMES[0]
  const rows = rc.items.length
  const H = 430 + rows * 46
  const c = document.createElement('canvas')
  c.width = RECEIPT_W * scale
  c.height = H * scale
  const x = c.getContext('2d')!
  x.scale(scale, scale)
  const r = mulberry(hash(rc.id))

  // paper with a zig-zag bottom edge
  x.fillStyle = '#f7f3ea'
  x.beginPath()
  x.moveTo(0, 0)
  x.lineTo(RECEIPT_W, 0)
  x.lineTo(RECEIPT_W, H - 12)
  for (let i = 0; i <= 28; i++) x.lineTo(RECEIPT_W - (i / 28) * RECEIPT_W, H - (i % 2 ? 0 : 12))
  x.closePath()
  x.fill()
  // faint thermal banding and speckle
  for (let i = 0; i < 90; i++) {
    x.fillStyle = `rgba(73,56,47,${0.015 + r() * 0.02})`
    x.fillRect(0, r() * H, RECEIPT_W, 1 + r() * 2)
  }

  x.fillStyle = '#2f2824'
  x.textAlign = 'center'
  x.font = '22px "Special Elite", "Courier New", monospace'
  x.fillText(theme.store, RECEIPT_W / 2, 54, RECEIPT_W - 40)
  x.font = '14px "Special Elite", "Courier New", monospace'
  x.fillText('Receipt from the future', RECEIPT_W / 2, 80)
  x.fillText(longDate(parseDayKey(rc.date)).toUpperCase(), RECEIPT_W / 2, 102)

  const dash = (y: number) => {
    x.strokeStyle = 'rgba(47,40,36,.55)'
    x.setLineDash([5, 4])
    x.beginPath()
    x.moveTo(28, y)
    x.lineTo(RECEIPT_W - 28, y)
    x.stroke()
    x.setLineDash([])
  }
  dash(122)
  x.textAlign = 'left'
  x.font = '14px "Special Elite", "Courier New", monospace'
  x.fillText('DESTINATION', 28, 150)
  x.font = '18px "Special Elite", "Courier New", monospace'
  wrap(x, rc.destination.toUpperCase(), 28, 174, RECEIPT_W - 56, 22)
  dash(212)

  rc.items.forEach((it, i) => {
    const y = 246 + i * 46
    x.font = '16px "Special Elite", "Courier New", monospace'
    x.textAlign = 'left'
    wrap(x, it.text.toUpperCase(), 28, y, RECEIPT_W - 130, 19)
    x.textAlign = 'right'
    x.fillText(it.qty, RECEIPT_W - 28, y)
  })
  const endY = 246 + rows * 46
  dash(endY - 12)
  x.textAlign = 'left'
  x.font = '20px "Special Elite", "Courier New", monospace'
  x.fillText('TOTAL', 28, endY + 22)
  x.textAlign = 'right'
  x.fillText('PRICELESS', RECEIPT_W - 28, endY + 22)
  dash(endY + 42)

  x.textAlign = 'center'
  x.font = '15px "Special Elite", "Courier New", monospace'
  x.fillText(RECEIPT_FOOTERS[hash(rc.id) % RECEIPT_FOOTERS.length], RECEIPT_W / 2, endY + 72)
  // barcode from the receipt id
  let bx = 70
  const br = mulberry(hash(rc.id + 'bar'))
  x.fillStyle = '#2f2824'
  while (bx < RECEIPT_W - 70) {
    const w = 1 + Math.floor(br() * 3)
    x.fillRect(bx, endY + 90, w, 40)
    bx += w + 1 + Math.floor(br() * 3)
  }
  x.font = '11px "Special Elite", "Courier New", monospace'
  x.fillText(rc.id.toUpperCase(), RECEIPT_W / 2, endY + 146)
  return c
}

function wrap(x: CanvasRenderingContext2D, text: string, px: number, py: number, max: number, lh: number) {
  let line = ''
  let y = py
  for (const w of text.split(' ')) {
    const t = line ? line + ' ' + w : w
    if (x.measureText(t).width > max && line) {
      x.fillText(line, px, y)
      line = w
      y += lh
    } else line = t
  }
  x.fillText(line, px, y)
}
