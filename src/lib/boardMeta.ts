import { FabricImage, FabricObject, type Canvas } from 'fabric'

/** What a thing on the board is, saved with it so it can be edited later. */
export interface Meta {
  kind: 'polaroid' | 'cork'
  caption?: string
  fix?: Fix
}
export type Fix = 'pin' | 'tape' | 'none'

// Without this, fabric drops the extra field when a board is saved.
FabricObject.customProperties = ['dt']

export const metaOf = (o: FabricObject): Meta | undefined => (o as FabricObject & { dt?: Meta }).dt

/** Boards saved before `dt` existed are recognised by shape: a polaroid is always (w + 72) by (1.21w + 72). */
export function isPolaroid(o: FabricObject | undefined): o is FabricImage {
  if (!(o instanceof FabricImage)) return false
  const m = metaOf(o)
  if (m) return m.kind === 'polaroid'
  const w = o.width - 72
  return w > 150 && Math.abs(w * 1.21 + 72 - o.height) < 4
}

/** The cork is scenery: it must not be picked up or deleted. Fabric does not save that, so set it after every load. */
export function lockCork(c: Canvas) {
  const o = c.getObjects()[0]
  if (!(o instanceof FabricImage)) return
  if (metaOf(o)?.kind === 'cork' || (!metaOf(o) && o.width === 900 && o.height === 1200 && o.scaleX === 1)) o.set({ selectable: false, evented: false })
}

type Rect = { left: number; top: number; width: number; height: number }

/** Centre of the emptiest place on the board for something of this size, so new things do not cover old ones. */
export function emptySpot(taken: Rect[], w: number, h: number, W: number, H: number, edge = 34): { x: number; y: number } {
  const span = (size: number, full: number, steps: number) => {
    const a = edge + size / 2
    const b = full - edge - size / 2
    return b <= a ? [full / 2] : Array.from({ length: steps }, (_, i) => a + ((b - a) * i) / (steps - 1))
  }
  let best = { x: W / 2, y: H / 2 }
  let cost = Infinity
  for (const y of span(h, H, 13))
    for (const x of span(w, W, 10)) {
      let c = 0
      for (const r of taken) {
        const ox = Math.min(x + w / 2, r.left + r.width) - Math.max(x - w / 2, r.left)
        const oy = Math.min(y + h / 2, r.top + r.height) - Math.max(y - h / 2, r.top)
        if (ox > 0 && oy > 0) c += ox * oy
      }
      if (c < cost - 1) {
        cost = c
        best = { x, y }
      }
    }
  return best
}
