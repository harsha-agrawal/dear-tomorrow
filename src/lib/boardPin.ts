import { FabricImage, IText, StaticCanvas } from 'fabric'
import './boardMeta' // keeps each thing's details when the board is saved again
import { dbAll, dbPut } from './db'
import { uid } from './rng'
import type { Board } from './types'

const SIZES: Record<Board['format'], [number, number]> = { portrait: [900, 1200], landscape: [1200, 800], square: [1000, 1000], a3: [840, 1188], calendar: [1200, 900] }

/**
 * Puts a picture straight onto the person's vision board (the most recently edited one; a blank one is made if there is
 * none). Used by every "keep" button so kept things land on the board, not in a separate pile.
 */
export async function pinToBoard(dataUrl: string, caption = ''): Promise<void> {
  const boards = (await dbAll<Board>('boards')).sort((a, b) => b.updatedAt - a.updatedAt)
  const b: Board = boards[0] ?? { id: uid(), name: 'My vision board', format: 'portrait', background: '#f5efe6', json: '{"version":"7","objects":[]}', thumb: '', createdAt: Date.now(), updatedAt: Date.now() }
  const [w, h] = SIZES[b.format] ?? SIZES.portrait
  const c = new StaticCanvas(document.createElement('canvas'), { width: w, height: h, backgroundColor: b.background })
  await c.loadFromJSON(b.json)
  c.backgroundColor = b.background
  const img = await FabricImage.fromURL(dataUrl)
  const target = Math.min(w, h) * 0.36
  const s = target / Math.max(img.width!, img.height!)
  const dark = b.background === '#19232f' || b.background === '#3c4a59'
  img.set({
    originX: 'left',
    originY: 'top',
    scaleX: s,
    scaleY: s,
    left: w * (0.1 + Math.random() * 0.45),
    top: h * (0.1 + Math.random() * 0.55),
    angle: (Math.random() - 0.5) * 10,
    stroke: dark ? '#e9dfcf' : '#fbf6ec',
    strokeWidth: 12 / s,
    shadow: { color: 'rgba(40,25,10,.35)', blur: 16, offsetX: 3, offsetY: 7 } as never,
  })
  c.add(img)
  if (caption) {
    c.add(new IText(caption.slice(0, 60), { originX: 'left', originY: 'top', left: img.left, top: img.top! + img.getScaledHeight() + 18, fontFamily: 'Caveat', fontSize: 40, fill: dark ? '#f5efe6' : '#49382f', stroke: dark ? '#19232f' : '#fbf6ec', strokeWidth: 6, paintFirst: 'stroke', angle: img.angle }))
  }
  c.renderAll()
  const full = new Image()
  full.src = c.toDataURL({ format: 'png', multiplier: 1 })
  await full.decode()
  const small = document.createElement('canvas')
  small.width = 360
  small.height = Math.round((360 * h) / w)
  small.getContext('2d')!.drawImage(full, 0, 0, small.width, small.height)
  const json = JSON.stringify(c.toJSON())
  await c.dispose()
  await dbPut('boards', { ...b, json, thumb: small.toDataURL('image/jpeg', 0.75), updatedAt: Date.now() })
}
