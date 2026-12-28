import { FabricImage, IText, StaticCanvas, Textbox } from 'fabric'
import type { Fix, Meta } from './boardMeta'
import { dbAll } from './db'
import { loadImage } from './image'
import { hash, mulberry } from './rng'
import { paintScene } from './scenes'
import type { SceneId } from '../content/postcards'
import type { Board, Memory, Profile } from './types'

/**
 * Ready-made vision boards. Each is drawn from the person's own photos and words and saved as ordinary Fabric JSON, so
 * it opens in the normal Board editor and everything on it can still be moved, resized or deleted.
 *
 * Polaroids, pins, the cork and the film strips are painted from code (no image files, no licences). To add a template:
 * add an entry to TEMPLATES and a branch in `buildTemplate`.
 */
export interface TemplateInfo {
  id: string
  name: string
  blurb: string
  background: string
  dark: boolean
}

/** The app offers one board: the cork wall. The other builders stay so boards saved earlier still rebuild. */
export const TEMPLATES: TemplateInfo[] = [
  { id: 'cork', name: 'Cork wall', blurb: 'Polaroids and sticky notes pinned to a real-feeling cork board.', background: '#b98f5e', dark: false },
  { id: 'collage', name: 'Collage', blurb: 'Edge-to-edge photos, a big year, and paper snippets of your own words.', background: '#efe9de', dark: false },
]

export const W = 900
export const H = 1200

export interface TemplateInput {
  title: string // e.g. "Asha, a year from now"
  dreams: string[]
  photos: string[] // data URLs; if there are none, painted scenes are used
  captions?: string[] // one per photo where known
  notes?: string[] // extra words for sticky notes
}

/** Everything the person has put into the app that is safe to show on a shareable board. Private writing is left out. */
export async function gatherBoardInput(profile: Pick<Profile, 'name' | 'dreams' | 'photos'> | null | undefined): Promise<TemplateInput> {
  const mems = (await dbAll<Memory>('memories')).sort((a, b) => b.createdAt - a.createdAt)
  const photos = [...(profile?.photos ?? []), ...mems.map((m) => m.photo)].slice(0, 8)
  const captions = [...(profile?.photos ?? []).map(() => ''), ...mems.map((m) => m.caption)].slice(0, 8)
  const who = profile?.name || 'Me'
  return { title: `${who}, a year from now`, dreams: profile?.dreams ?? [], photos, captions, notes: mems.map((m) => m.caption).filter(Boolean).slice(0, 4) }
}

/* ------------------------------------------------------------- painting */

export const SCENES: SceneId[] = ['sea', 'mountain', 'field', 'lake', 'forest', 'city', 'desert', 'night']

export function scenePic(scene: SceneId, w: number, h: number, seed: string): string {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  paintScene(c.getContext('2d')!, scene, w, h, seed)
  return c.toDataURL('image/jpeg', 0.82)
}

function cover(g: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const s = Math.max(w / img.width, h / img.height)
  const sw = w / s
  const sh = h / s
  g.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h)
}

/** A polaroid: paper frame, a faintly warm photo, handwriting underneath and a soft shadow, as one transparent image. */
export async function polaroid(src: string, caption: string, w: number, ink = '#3a2d27', fix: Fix = 'none'): Promise<{ url: string; w: number; h: number }> {
  const img = await loadImage(src)
  const pad = Math.round(w * 0.06)
  const ph = Math.round(w - pad * 2)
  const bottom = Math.round(w * 0.27)
  const h = pad + ph + bottom
  const m = 36 // room for the shadow
  const c = document.createElement('canvas')
  c.width = w + m * 2
  c.height = h + m * 2
  const g = c.getContext('2d')!
  g.save()
  g.shadowColor = 'rgba(30,18,8,.42)'
  g.shadowBlur = 22
  g.shadowOffsetY = 10
  g.fillStyle = '#fbf8f1'
  g.fillRect(m, m, w, h)
  g.restore()
  // paper grain and a slightly cooler edge
  const rnd = mulberry(hash(caption + w))
  for (let i = 0; i < 500; i++) {
    g.fillStyle = `rgba(120,100,70,${rnd() * 0.05})`
    g.fillRect(m + rnd() * w, m + rnd() * h, 1.5, 1.5)
  }
  const px = m + pad
  const py = m + pad
  cover(g, img, px, py, ph, ph)
  // warm, slightly faded print
  g.fillStyle = 'rgba(214,160,96,.13)'
  g.fillRect(px, py, ph, ph)
  const vg = g.createRadialGradient(px + ph / 2, py + ph / 2, ph * 0.35, px + ph / 2, py + ph / 2, ph * 0.75)
  vg.addColorStop(0, 'rgba(0,0,0,0)')
  vg.addColorStop(1, 'rgba(30,15,5,.28)')
  g.fillStyle = vg
  g.fillRect(px, py, ph, ph)
  g.strokeStyle = 'rgba(60,40,20,.25)'
  g.lineWidth = 1.5
  g.strokeRect(px, py, ph, ph)
  writeCaption(g, caption, w, ink)
  if (fix === 'tape') {
    g.save()
    g.translate(m + w / 2, m + 2)
    g.rotate(-0.05)
    g.fillStyle = 'rgba(214,186,140,.88)'
    g.fillRect(-w * 0.25, -17, w * 0.5, 34)
    g.restore()
  } else if (fix === 'pin') {
    const k = w / 250 // drawn for a 250 wide picture
    g.drawImage(await loadImage(pinImage()), m + w / 2 - 26 * k, m - 22 * k, 52 * k, 60 * k)
  }
  return { url: smallUrl(c), w: c.width, h: c.height }
}

/** WebP keeps the see-through edges at a fraction of the size, which matters for cloud save. Older Safari falls back to PNG. */
function smallUrl(c: HTMLCanvasElement): string {
  const u = c.toDataURL('image/webp', 0.88)
  return u.startsWith('data:image/webp') ? u : c.toDataURL('image/png')
}

function writeCaption(g: CanvasRenderingContext2D, caption: string, w: number, ink: string) {
  if (!caption) return
  const pad = Math.round(w * 0.06)
  const text = caption.slice(0, 42)
  g.fillStyle = ink
  let size = Math.round(w * 0.12)
  g.font = `${size}px Caveat, cursive`
  while (g.measureText(text).width > w - pad * 2 && size > w * 0.06) {
    size -= 1
    g.font = `${size}px Caveat, cursive`
  }
  g.textAlign = 'center'
  g.fillText(text, 36 + w / 2, 36 + pad + Math.round(w - pad * 2) + Math.round(w * 0.27) * 0.62)
}

/** New words under an existing polaroid. Only the white strip is repainted, so the photo keeps its quality. */
export async function recaption(src: string, caption: string): Promise<string> {
  await fonts()
  const img = await loadImage(src)
  const c = document.createElement('canvas')
  c.width = img.width
  c.height = img.height
  const g = c.getContext('2d')!
  g.drawImage(img, 0, 0)
  const w = img.width - 72
  const pad = Math.round(w * 0.06)
  const top = 36 + pad + Math.round(w - pad * 2) + 2
  g.fillStyle = '#fbf8f1'
  g.fillRect(37, top, w - 2, img.height - 37 - top)
  writeCaption(g, caption, w, '#3a2d27')
  return smallUrl(c)
}

function corkTexture(w: number, h: number): string {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')!
  const r = mulberry(7)
  const base = g.createLinearGradient(0, 0, w, h)
  base.addColorStop(0, '#c49a67')
  base.addColorStop(0.5, '#b98f5e')
  base.addColorStop(1, '#aa8050')
  g.fillStyle = base
  g.fillRect(0, 0, w, h)
  for (let i = 0; i < 14000; i++) {
    const t = r()
    g.fillStyle = t < 0.4 ? `rgba(92,58,28,${0.1 + r() * 0.25})` : t < 0.75 ? `rgba(224,184,132,${0.1 + r() * 0.3})` : `rgba(60,36,16,${0.08 + r() * 0.2})`
    g.beginPath()
    g.ellipse(r() * w, r() * h, 0.8 + r() * 3.2, 0.6 + r() * 2.4, r() * 3, 0, 7)
    g.fill()
  }
  // soft light from the top left and a darker rim
  const lg = g.createRadialGradient(w * 0.3, h * 0.2, 80, w * 0.5, h * 0.5, Math.max(w, h) * 0.8)
  lg.addColorStop(0, 'rgba(255,230,180,.22)')
  lg.addColorStop(1, 'rgba(40,20,5,.32)')
  g.fillStyle = lg
  g.fillRect(0, 0, w, h)
  // wooden frame
  const f = 26
  const wood = g.createLinearGradient(0, 0, w, 0)
  wood.addColorStop(0, '#7b5230')
  wood.addColorStop(0.5, '#93663c')
  wood.addColorStop(1, '#6e4727')
  g.fillStyle = wood
  g.fillRect(0, 0, w, f)
  g.fillRect(0, h - f, w, f)
  g.fillRect(0, 0, f, h)
  g.fillRect(w - f, 0, f, h)
  g.strokeStyle = 'rgba(0,0,0,.35)'
  g.lineWidth = 3
  g.strokeRect(f, f, w - f * 2, h - f * 2)
  return c.toDataURL('image/jpeg', 0.88)
}

function pinImage(color = '#b3473f'): string {
  const c = document.createElement('canvas')
  c.width = 52
  c.height = 60
  const g = c.getContext('2d')!
  g.fillStyle = 'rgba(0,0,0,.3)'
  g.beginPath()
  g.ellipse(30, 40, 15, 9, 0, 0, 7)
  g.fill()
  const rg = g.createRadialGradient(20, 17, 2, 24, 24, 17)
  rg.addColorStop(0, '#ffffff99')
  rg.addColorStop(0.18, color)
  rg.addColorStop(1, '#5a1d18')
  g.fillStyle = rg
  g.beginPath()
  g.arc(24, 24, 17, 0, 7)
  g.fill()
  return c.toDataURL('image/png')
}

/** A vertical strip of 35mm film holding up to three frames. */
async function filmStrip(srcs: string[], labels: string[], startNo: number): Promise<{ url: string; w: number; h: number }> {
  const fw = 290
  const frame = 250
  const gap = 26
  const w = fw + 70
  const h = srcs.length * (frame + gap) + gap + 20
  const c = document.createElement('canvas')
  c.width = w + 40
  c.height = h + 40
  const g = c.getContext('2d')!
  g.save()
  g.shadowColor = 'rgba(0,0,0,.6)'
  g.shadowBlur = 24
  g.shadowOffsetY = 8
  g.fillStyle = '#0c0a09'
  g.fillRect(20, 20, w, h)
  g.restore()
  g.fillStyle = '#e7dcc8'
  for (let y = 36; y < h; y += 30) {
    for (const x of [30, w - 6]) {
      g.beginPath()
      g.roundRect(x, y + 10, 16, 20, 4)
      g.fill()
    }
  }
  for (let i = 0; i < srcs.length; i++) {
    const img = await loadImage(srcs[i])
    const x = 20 + 35
    const y = 20 + gap + i * (frame + gap)
    cover(g, img, x, y, fw - 10, frame, )
    g.fillStyle = 'rgba(230,150,70,.16)'
    g.fillRect(x, y, fw - 10, frame)
    g.fillStyle = '#e39a3c'
    g.font = '15px "Special Elite", monospace'
    g.fillText(`${startNo + i}A  ▸`, x + 8, y + frame + 17)
    if (labels[i]) {
      g.fillStyle = '#efe4d0'
      g.font = '24px Caveat, cursive'
      g.textAlign = 'right'
      g.fillText(labels[i].slice(0, 26), x + fw - 18, y + frame - 12)
      g.textAlign = 'left'
    }
  }
  return { url: c.toDataURL('image/png'), w: c.width, h: c.height }
}

async function fonts() {
  try {
    await Promise.all([document.fonts.load('60px Caveat'), document.fonts.load('italic 60px "Cormorant Garamond"'), document.fonts.load('20px "Special Elite"'), document.fonts.load('italic 800 120px "DM Sans"')])
  } catch {
    /* system fonts will do */
  }
}

const shadow = { color: 'rgba(40,25,10,.35)', blur: 14, offsetX: 3, offsetY: 6 } as never


/** A painted five-petal flower sticker, transparent PNG. */
function flowerUrl(petal: string, heart: string, size = 200): string {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')!
  g.translate(size / 2, size / 2)
  g.shadowColor = 'rgba(40,25,10,.3)'
  g.shadowBlur = 8
  g.shadowOffsetY = 4
  for (let i = 0; i < 5; i++) {
    g.save()
    g.rotate((i * Math.PI * 2) / 5)
    g.fillStyle = petal
    g.beginPath()
    g.ellipse(0, -size * 0.22, size * 0.17, size * 0.27, 0, 0, 6.283)
    g.fill()
    g.restore()
  }
  g.shadowColor = 'transparent'
  g.fillStyle = heart
  g.beginPath()
  g.arc(0, 0, size * 0.09, 0, 6.283)
  g.fill()
  return c.toDataURL('image/png')
}

/** Mosaic cells for the collage template, covering the 900 x 1200 board edge to edge. */
const COLLAGE_CELLS: [number, number, number, number][] = [
  [0, 0, 300, 300], [300, 0, 330, 300], [630, 0, 270, 300],
  [0, 300, 270, 320], [270, 300, 360, 320], [630, 300, 270, 320],
  [0, 620, 330, 320], [330, 620, 240, 320], [570, 620, 330, 320],
  [0, 940, 260, 260], [260, 940, 360, 260], [620, 940, 280, 260],
]

/* ------------------------------------------------------------ the board */

export async function buildTemplate(id: string, input: TemplateInput): Promise<Pick<Board, 'json' | 'thumb' | 'background' | 'format'>> {
  await fonts()
  const info = TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0]
  const c = new StaticCanvas(document.createElement('canvas'), { width: W, height: H, backgroundColor: info.background })
  // fabric 7 positions objects by their centre; these layouts are written by top-left corner
  const add = (o: { set: (k: object) => unknown }) => {
    o.set({ originX: 'left', originY: 'top' })
    c.add(o as never)
  }
  const ink = info.dark ? '#f5efe6' : '#49382f'
  const dreams = input.dreams.length ? input.dreams : ['Something I haven’t imagined yet']
  const dream = (i: number) => dreams[i % dreams.length]
  const seed = input.title + id
  let photoIdx = 0

  /** Next picture: the person's own photo if there is one left, otherwise a painted scene. */
  const nextPhoto = (k: number) => {
    const own = input.photos[photoIdx]
    const cap = input.captions?.[photoIdx] || ''
    photoIdx++
    return { src: own ?? scenePic(SCENES[(k + hash(seed)) % SCENES.length], 560, 560, seed + k), cap }
  }
  /** A polaroid at (x, y) with a width, a tilt, tape or a pin. */
  const polaroidAt = async (k: number, x: number, y: number, w: number, angle: number, fix: 'tape' | 'pin' | 'none', caption?: string, ink2?: string) => {
    const p = nextPhoto(k)
    const words = caption ?? (p.cap || dream(k))
    // drawn larger than shown so it stays sharp when printed; pin and tape are part of the picture, so they move with it
    const out = await polaroid(p.src, words, 360, ink2, fix)
    const img = await FabricImage.fromURL(out.url)
    const s = w / 360
    img.set({ left: x - 36 * s, top: y - 36 * s, scaleX: s, scaleY: s, angle, dt: { kind: 'polaroid', caption: words, fix } satisfies Meta } as never)
    add(img)
  }
  const hand = (text: string, x: number, y: number, size: number, angle = 0, width = 360, fill = ink) => {
    add(new Textbox(text, { left: x, top: y, width, fontFamily: 'Caveat', fontSize: size, fill, angle, lineHeight: 0.95 }))
  }
  const serif = (text: string, x: number, y: number, size: number, fill = ink) => {
    add(new IText(text, { left: x, top: y, fontFamily: 'Cormorant Garamond', fontStyle: 'italic', fontSize: size, fill }))
  }
  const note = (text: string, x: number, y: number, angle: number, color = '#f1dd9a', width = 230) => {
    add(new Textbox(text, { left: x, top: y, width, fontFamily: 'Caveat', fontSize: 44, fill: '#3a2d27', backgroundColor: color, padding: 18, angle, lineHeight: 0.95, shadow: { color: 'rgba(40,25,10,.3)', blur: 8, offsetX: 2, offsetY: 5 } as never }))
  }

  if (id === 'collage') {
    const year = new Date().getFullYear() + 1
    // photos cover their cell; where the person has fewer photos than cells, painted scenes fill in
    for (let k = 0; k < COLLAGE_CELLS.length; k++) {
      const [x, y, w, h] = COLLAGE_CELLS[k]
      const p = nextPhoto(k)
      const im = await FabricImage.fromURL(p.src)
      const sc = Math.max(w / im.width!, h / im.height!)
      im.set({ scaleX: sc, scaleY: sc, cropX: (im.width! - w / sc) / 2, cropY: (im.height! - h / sc) / 2, width: w / sc, height: h / sc, left: x, top: y })
      add(im)
    }
    const flowers: [string, string, number, number, number][] = [
      ['#f4b8c6', '#f7e3a1', 590, 150, 170],
      ['#fbf3dd', '#e7c46b', 690, 770, 190],
      ['#f08fa6', '#f7e3a1', 40, 930, 190],
    ]
    for (const [pe, he, fx, fy, sz] of flowers) {
      const fi = await FabricImage.fromURL(flowerUrl(pe, he, sz))
      fi.set({ left: fx, top: fy, angle: (fx % 40) - 20 })
      add(fi)
    }
    const words = [...dreams, ...(input.notes ?? []), 'one small step, every day', 'start where you are']
    const snip = (text: string, x: number, y: number, angle: number, width = 330) => {
      add(new Textbox(text, { left: x, top: y, width, fontFamily: 'Cormorant Garamond', fontStyle: 'italic', fontSize: 40, fill: '#3a2d27', backgroundColor: '#f7f1e6', padding: 16, angle, lineHeight: 1, textAlign: 'center', shadow: { color: 'rgba(40,25,10,.3)', blur: 8, offsetX: 2, offsetY: 4 } as never }))
    }
    snip(words[0], 40, 110, -3)
    snip(words[1], 330, 330, 2, 300)
    snip(words[2], 560, 560, -2)
    snip(words[3], 70, 1030, 2, 380)
    add(new Textbox(String(year), { left: 0, top: 690, width: 900, textAlign: 'center', fontFamily: '"DM Sans", Helvetica, Arial, sans-serif', fontWeight: '800', fontStyle: 'italic', fontSize: 300, fill: '#ffffff', shadow: { color: 'rgba(0,0,0,.35)', blur: 18, offsetX: 0, offsetY: 6 } as never } as never))
    add(new Textbox(input.title, { left: 340, top: 1150, width: 540, fontFamily: 'Caveat', fontSize: 34, fill: '#ffffff', textAlign: 'right', shadow: { color: 'rgba(0,0,0,.5)', blur: 6, offsetX: 0, offsetY: 2 } as never }))
  } else if (id === 'cork') {
    const cork = await FabricImage.fromURL(corkTexture(W, H))
    cork.set({ selectable: false, evented: false, dt: { kind: 'cork' } satisfies Meta } as never)
    add(cork)
    // title label: fits a short title closely, wraps a long one
    const label = { left: 70, top: 58, fontFamily: 'Cormorant Garamond', fontStyle: 'italic', fontSize: 48, fill: '#3a2d27', backgroundColor: '#f7f0e2', padding: 16, angle: -1.5, shadow } as const
    add(input.title.length < 34 ? new IText(input.title, label) : new Textbox(input.title, { ...label, fontSize: 38, width: 740 }))
    // three rows with room between them, so no picture hides another one's words
    const slots: [number, number, number, number, 'pin' | 'tape'][] = [
      [62, 172, 226, -3, 'pin'],
      [340, 158, 226, 2, 'tape'],
      [612, 172, 226, -2, 'pin'],
      [68, 478, 226, 2, 'tape'],
      [338, 470, 226, -2, 'pin'],
      [614, 482, 226, 3, 'pin'],
      [190, 782, 226, -2, 'pin'],
      [484, 780, 226, 2, 'tape'],
    ]
    // each wish is written once: under a picture, or on a note if the pictures already have words
    const left = [...dreams]
    for (let k = 0; k < slots.length; k++) await polaroidAt(k, ...slots[k], input.captions?.[k] || left.shift() || '')
    const words = [...left, ...(input.notes ?? []), 'one small step, every day', 'start where you are', 'it is on its way']
    const spots: [number, number, number, string][] = [
      [58, 1076, -2, '#f1dd9a'],
      [340, 1080, 1.5, '#efc3bb'],
      [614, 1074, -1.5, '#c9d6bd'],
    ]
    spots.forEach(([x, y, a, col], k) => add(new Textbox(words[k], { left: x, top: y, width: 226, fontFamily: 'Caveat', fontSize: words[k].length > 34 ? 28 : 36, fill: '#3a2d27', backgroundColor: col, textAlign: 'center', padding: 18, angle: a, lineHeight: 0.95, shadow: { color: 'rgba(40,25,10,.3)', blur: 8, offsetX: 2, offsetY: 5 } as never })))
  } else if (id === 'golden') {
    serif(input.title, 70, 60, 74)
    hand('pinned on a December night', 76, 150, 52, -1.5, 760, '#b47b74')
    await polaroidAt(0, 70, 270, 340, -4, 'tape')
    await polaroidAt(1, 500, 240, 310, 3, 'tape')
    await polaroidAt(2, 480, 650, 330, -2.5, 'tape')
    hand(dream(0), 70, 780, 66, -2, 380)
    note(dream(1), 100, 960, -4)
    hand(dream(2), 520, 1080, 56, 1.5, 330)
    hand('— kept for tomorrow', 90, 1130, 40, 0, 330, '#b47b74')
  } else if (id === 'sage') {
    serif(input.title, 90, 80, 84, '#f5efe6')
    const p = nextPhoto(0)
    const im = await FabricImage.fromURL(p.src)
    const sc = Math.max(720 / im.width!, 470 / im.height!)
    im.set({ scaleX: sc, scaleY: sc, left: 90, top: 230, stroke: '#fbf6ec', strokeWidth: 22, shadow: shadow })
    im.set({ width: 720 / sc, height: 470 / sc })
    add(im)
    hand(dream(0), 100, 770, 76, -1, 700, '#f5efe6')
    hand(dream(1), 100, 880, 76, 0.8, 700, '#f5efe6')
    hand(dream(2), 100, 990, 76, -0.6, 700, '#f5efe6')
    hand('slowly, then all at once', 100, 1130, 44, 0, 700, '#f5efe6')
  } else if (id === 'night') {
    serif(input.title, 80, 70, 76, '#f5efe6')
    hand('after everyone is asleep', 84, 165, 48, -1, 500, '#d9a79f')
    await polaroidAt(0, 450, 250, 360, 3, 'tape')
    await polaroidAt(1, 70, 330, 310, -3, 'tape')
    hand(dream(0), 80, 700, 62, -1.5, 330)
    note(dream(1), 100, 860, 3, '#d9c28a')
    hand(dream(2), 450, 880, 66, 1, 380)
    hand('light a lamp. begin.', 300, 1110, 56, -1, 500, '#d9a79f')
  } else if (id === 'linen') {
    serif(input.title, 70, 60, 70)
    await polaroidAt(0, 60, 190, 330, -3, 'tape')
    await polaroidAt(1, 480, 170, 320, 2.5, 'tape')
    note(dream(0), 500, 580, -3)
    await polaroidAt(2, 70, 640, 300, 2, 'tape')
    note(dream(1), 450, 800, 4, '#e8c5be')
    await polaroidAt(3, 500, 905, 200, -2, 'tape')
    note(dream(2), 110, 1030, -2, '#c9d3bd')
    hand('a life, in pieces', 330, 1140, 48, 0, 330, '#b47b74')
  } else {
    // film roll
    serif(input.title, 70, 60, 64, '#f3e8d4')
    add(new IText('ROLL 01 · DEAR TOMORROW', { left: 74, top: 140, fontFamily: 'Special Elite', fontSize: 22, fill: '#e39a3c', charSpacing: 120 }))
    const pics = [0, 1, 2, 3, 4, 5].map((k) => nextPhoto(k))
    const labelFor = (k: number) => pics[k].cap || dream(k)
    const a = await filmStrip(pics.slice(0, 3).map((p) => p.src), [0, 1, 2].map(labelFor), 11)
    const b = await FabricImage.fromURL((await filmStrip(pics.slice(3, 6).map((p) => p.src), [3, 4, 5].map(labelFor), 14)).url)
    const ai = await FabricImage.fromURL(a.url)
    ai.set({ left: 70, top: 200, angle: -2 })
    b.set({ left: 480, top: 230, angle: 2 })
    add(ai)
    add(b)
    hand('develop slowly.', 74, 1130, 56, -1, 330, '#e39a3c')
  }

  c.renderAll()
  const full = new Image()
  full.src = c.toDataURL({ format: 'png', multiplier: 1 })
  await full.decode()
  const small = document.createElement('canvas')
  small.width = 360
  small.height = Math.round((360 * H) / W)
  small.getContext('2d')!.drawImage(full, 0, 0, small.width, small.height)
  const thumb = small.toDataURL('image/jpeg', 0.78)
  const json = JSON.stringify(c.toJSON())
  await c.dispose()
  return { json, thumb, background: info.background, format: 'portrait' }
}
