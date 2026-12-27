import { BY_INTEREST, MESSAGES, PLACES, SIGNOFFS, type Place } from '../content/postcards'
import { addDays, shortDateUpper, dayKey, parseDayKey } from './dates'
import { hash, mulberry, pick } from './rng'
import { paintScene } from './scenes'
import type { SavedPostcard } from './types'

export const PC_W = 1050
export const PC_H = 750

export function placeFor(interest: string, seed: string): Place {
  const r = mulberry(hash(interest + seed + 'place'))
  return pick(r, PLACES[interest] ?? PLACES.travel)
}

/** Pure: the same interest + seed + name always give the same postcard. */
export function makePostcard(interest: string, seed: string, name: string, today: Date = new Date()): SavedPostcard {
  const r = mulberry(hash(interest + seed))
  const place = placeFor(interest, seed)
  const base = pick(r, MESSAGES).replaceAll('{name}', name || 'friend').replaceAll('{place}', place.name)
  const extra = pick(r, BY_INTEREST[interest] ?? BY_INTEREST.travel)
  return {
    id: 'p-' + hash(interest + seed).toString(36),
    seed,
    interest,
    place: place.name,
    message: `${base} ${extra}`,
    signoff: pick(r, SIGNOFFS),
    date: dayKey(addDays(today, 60 + Math.floor(r() * 900))),
    postmark: place.name.toUpperCase().slice(0, 18),
    createdAt: Date.now(),
  }
}

const loadFonts = async () => {
  try {
    await Promise.all([document.fonts.load('48px Caveat'), document.fonts.load('600 36px Caveat'), document.fonts.load('italic 600 40px "Cormorant Garamond"'), document.fonts.load('18px "Special Elite"')])
  } catch {
    /* system fonts will do */
  }
}

function mk(scale: number) {
  const c = document.createElement('canvas')
  c.width = PC_W * scale
  c.height = PC_H * scale
  const x = c.getContext('2d')!
  x.scale(scale, scale)
  return { c, x }
}

export async function drawFront(p: SavedPostcard, scale = 1): Promise<HTMLCanvasElement> {
  await loadFonts()
  const { c, x } = mk(scale)
  const place = placeFor(p.interest, p.seed)
  x.fillStyle = '#f7f1e4'
  x.fillRect(0, 0, PC_W, PC_H)
  const m = 28
  x.save()
  x.beginPath()
  x.rect(m, m, PC_W - m * 2, PC_H - m * 2)
  x.clip()
  x.translate(m, m)
  paintScene(x, place.scene, PC_W - m * 2, PC_H - m * 2, p.seed)
  x.restore()
  // greeting
  x.save()
  x.translate(PC_W / 2, PC_H - 120)
  x.rotate(-0.025)
  x.textAlign = 'center'
  x.font = '600 84px Caveat, cursive'
  x.lineJoin = 'round'
  x.lineWidth = 9
  x.strokeStyle = 'rgba(40,25,10,.55)'
  x.strokeText('Greetings from', 0, -50)
  x.fillStyle = '#fdf4de'
  x.fillText('Greetings from', 0, -50)
  x.font = 'italic 600 76px "Cormorant Garamond", Georgia, serif'
  x.strokeText(p.place, 0, 30, PC_W - 140)
  x.fillText(p.place, 0, 30, PC_W - 140)
  x.restore()
  // paper edge
  x.strokeStyle = 'rgba(73,56,47,.18)'
  x.lineWidth = 2
  x.strokeRect(m, m, PC_W - m * 2, PC_H - m * 2)
  return c
}

export async function drawBack(p: SavedPostcard, to: string, scale = 1): Promise<HTMLCanvasElement> {
  await loadFonts()
  const { c, x } = mk(scale)
  const r = mulberry(hash(p.id))
  x.fillStyle = '#f2e9d6'
  x.fillRect(0, 0, PC_W, PC_H)
  for (let i = 0; i < 2500; i++) {
    x.fillStyle = `rgba(73,56,47,${r() * 0.04})`
    x.fillRect(r() * PC_W, r() * PC_H, 2, 2)
  }
  // divider
  x.strokeStyle = 'rgba(73,56,47,.35)'
  x.lineWidth = 2
  x.beginPath()
  x.moveTo(PC_W / 2, 70)
  x.lineTo(PC_W / 2, PC_H - 70)
  x.stroke()
  // message
  x.fillStyle = '#49382f'
  x.font = '600 38px Caveat, cursive'
  x.textAlign = 'left'
  const lines = wrapLines(x, p.message, PC_W / 2 - 110)
  lines.forEach((l, i) => x.fillText(l, 64, 110 + i * 46))
  x.font = '600 44px Caveat, cursive'
  x.fillText(p.signoff, 64, PC_H - 90, PC_W / 2 - 120)
  // stamp
  x.fillStyle = '#b47b74'
  x.globalAlpha = 0.22
  x.fillRect(PC_W - 190, 60, 120, 144)
  x.globalAlpha = 1
  x.strokeStyle = '#b47b74'
  x.lineWidth = 3
  x.setLineDash([6, 5])
  x.strokeRect(PC_W - 190, 60, 120, 144)
  x.setLineDash([])
  x.font = 'italic 600 34px "Cormorant Garamond", serif'
  x.textAlign = 'center'
  x.fillStyle = '#49382f'
  x.fillText('1st', PC_W - 130, 120)
  x.font = '14px "Special Elite", monospace'
  x.fillText('SOMEDAY', PC_W - 130, 186)
  // postmark
  x.save()
  x.translate(PC_W - 270, 150)
  x.rotate(-0.12)
  x.strokeStyle = 'rgba(73,56,47,.65)'
  x.fillStyle = 'rgba(73,56,47,.7)'
  x.lineWidth = 3
  x.beginPath()
  x.arc(0, 0, 66, 0, 7)
  x.stroke()
  x.beginPath()
  x.arc(0, 0, 50, 0, 7)
  x.stroke()
  x.font = '13px "Special Elite", monospace'
  x.fillText(p.postmark, 0, -6, 90)
  x.fillText(shortDateUpper(parseDayKey(p.date)), 0, 14, 90)
  x.restore()
  // address lines
  x.font = '600 40px Caveat, cursive'
  x.fillStyle = '#49382f'
  x.textAlign = 'left'
  const ax = PC_W / 2 + 70
  x.fillText(to || 'You', ax, 360)
  x.font = '600 32px Caveat, cursive'
  x.fillText('the person you are becoming', ax, 420, PC_W / 2 - 140)
  x.fillText('c/o the life you are building', ax, 470, PC_W / 2 - 140)
  x.strokeStyle = 'rgba(73,56,47,.3)'
  x.lineWidth = 1.5
  for (const y of [372, 432, 482]) {
    x.beginPath()
    x.moveTo(ax, y)
    x.lineTo(PC_W - 64, y)
    x.stroke()
  }
  return c
}

function wrapLines(x: CanvasRenderingContext2D, t: string, max: number): string[] {
  const out: string[] = []
  let line = ''
  for (const w of t.split(' ')) {
    const test = line ? line + ' ' + w : w
    if (x.measureText(test).width > max && line) {
      out.push(line)
      line = w
    } else line = test
  }
  if (line) out.push(line)
  return out
}
