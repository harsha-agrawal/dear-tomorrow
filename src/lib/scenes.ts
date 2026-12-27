import type { SceneId } from '../content/postcards'
import { hash, mulberry } from './rng'

/**
 * Procedural postcard fronts. Every scene is painted from code, so there are no photo licences to worry about
 * and contributors can add a scene by adding one function and a name in SCENES.
 */
type Painter = (x: CanvasRenderingContext2D, w: number, h: number, r: () => number) => void

const sky = (x: CanvasRenderingContext2D, w: number, h: number, a: string, b: string, c?: string) => {
  const g = x.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, a)
  g.addColorStop(c ? 0.55 : 1, b)
  if (c) g.addColorStop(1, c)
  x.fillStyle = g
  x.fillRect(0, 0, w, h)
}
const sun = (x: CanvasRenderingContext2D, cx: number, cy: number, r: number, col = '#fbe3a6') => {
  const g = x.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 3.2)
  g.addColorStop(0, col)
  g.addColorStop(0.3, col + '99')
  g.addColorStop(1, col + '00')
  x.fillStyle = g
  x.beginPath()
  x.arc(cx, cy, r * 3.2, 0, 7)
  x.fill()
  x.fillStyle = col
  x.beginPath()
  x.arc(cx, cy, r, 0, 7)
  x.fill()
}
const ridge = (x: CanvasRenderingContext2D, w: number, h: number, base: number, amp: number, col: string, r: () => number, rough = 0.5) => {
  x.fillStyle = col
  x.beginPath()
  x.moveTo(0, h)
  let y = base
  for (let px = 0; px <= w; px += 6) {
    y += (r() - 0.5) * amp * rough
    y += (base - y) * 0.03
    x.lineTo(px, y + Math.sin(px / (w / 5)) * amp * 0.4)
  }
  x.lineTo(w, h)
  x.fill()
}

export const SCENES: Record<SceneId, Painter> = {
  sea(x, w, h, r) {
    sky(x, w, h * 0.62, '#f3c9a0', '#f7e4c4')
    sun(x, w * 0.68, h * 0.5, h * 0.06, '#fff0c8')
    const g = x.createLinearGradient(0, h * 0.58, 0, h)
    g.addColorStop(0, '#7fa7ad')
    g.addColorStop(1, '#3c4a59')
    x.fillStyle = g
    x.fillRect(0, h * 0.58, w, h)
    for (let i = 0; i < 80; i++) {
      x.fillStyle = `rgba(255,240,205,${0.1 + r() * 0.3})`
      const y = h * 0.6 + r() * h * 0.4
      x.fillRect(w * 0.68 - (y - h * 0.6) * 0.1 + (r() - 0.5) * w * 0.3 * ((y - h * 0.58) / h + 0.2), y, 6 + r() * 30, 1.5)
    }
    ridge(x, w, h, h * 0.58, 12, '#5d7a78', r)
  },
  mountain(x, w, h, r) {
    sky(x, w, h, '#f1d6b4', '#e8b8a0', '#d9c8b6')
    sun(x, w * 0.3, h * 0.28, h * 0.05)
    ridge(x, w, h, h * 0.5, 70, '#b9a3a0', r, 1.4)
    ridge(x, w, h, h * 0.62, 60, '#8d8f8f', r, 1.2)
    ridge(x, w, h, h * 0.78, 40, '#3c4a59', r, 1)
  },
  city(x, w, h, r) {
    sky(x, w, h, '#f6d9b0', '#e3a791')
    sun(x, w * 0.75, h * 0.42, h * 0.05, '#fff1cc')
    for (let layer = 0; layer < 3; layer++) {
      x.fillStyle = ['#a99a9a', '#7a7a85', '#3c4a59'][layer]
      let px = -10
      while (px < w) {
        const bw = 26 + r() * 50
        const bh = h * (0.2 + layer * 0.1) + r() * h * 0.25
        x.fillRect(px, h - bh, bw, bh)
        if (layer === 2) {
          x.fillStyle = 'rgba(255,225,150,.85)'
          for (let wy = h - bh + 8; wy < h - 6; wy += 12) for (let wx = px + 5; wx < px + bw - 6; wx += 10) if (r() > 0.55) x.fillRect(wx, wy, 4, 6)
          x.fillStyle = '#3c4a59'
        }
        px += bw + 2
      }
    }
  },
  forest(x, w, h, r) {
    sky(x, w, h, '#dfe5d3', '#bccaa7')
    sun(x, w * 0.5, h * 0.2, h * 0.04, '#fffbe0')
    for (let layer = 0; layer < 4; layer++) {
      const cols = ['#a3b28d', '#7f9171', '#5e7660', '#3d5548']
      x.fillStyle = cols[layer]
      const base = h * (0.5 + layer * 0.14)
      for (let px = -20; px < w + 20; px += 14 + r() * 14) {
        const th = h * (0.18 + r() * 0.2)
        x.beginPath()
        x.moveTo(px - 16, base + 30)
        x.lineTo(px, base - th)
        x.lineTo(px + 16, base + 30)
        x.fill()
      }
      x.fillRect(0, base + 20, w, h)
    }
  },
  desert(x, w, h, r) {
    sky(x, w, h, '#f4c9a1', '#f8e3bf')
    sun(x, w * 0.25, h * 0.36, h * 0.07, '#fff0cc')
    ridge(x, w, h, h * 0.62, 30, '#d9a273', r, 0.8)
    ridge(x, w, h, h * 0.74, 34, '#c08560', r, 0.8)
    ridge(x, w, h, h * 0.88, 20, '#8f5f4a', r, 0.6)
  },
  field(x, w, h, r) {
    sky(x, w, h * 0.6, '#cfe0e0', '#f6ead0')
    sun(x, w * 0.7, h * 0.3, h * 0.05)
    ridge(x, w, h, h * 0.58, 16, '#b0bf93', r)
    x.fillStyle = '#92a874'
    x.fillRect(0, h * 0.64, w, h)
    for (let i = 0; i < 400; i++) {
      x.strokeStyle = `rgba(${90 + r() * 40},${120 + r() * 50},${80},.5)`
      const px = r() * w
      const py = h * 0.64 + r() * h * 0.4
      x.beginPath()
      x.moveTo(px, py)
      x.lineTo(px + (r() - 0.5) * 6, py - 8 - r() * 14)
      x.stroke()
    }
  },
  lake(x, w, h, r) {
    sky(x, w, h * 0.55, '#e9d8c4', '#f4e3cc')
    ridge(x, w, h, h * 0.45, 40, '#a8a79f', r, 1)
    ridge(x, w, h, h * 0.55, 26, '#79877d', r, 0.8)
    const g = x.createLinearGradient(0, h * 0.58, 0, h)
    g.addColorStop(0, '#a9bcc0')
    g.addColorStop(1, '#5d7686')
    x.fillStyle = g
    x.fillRect(0, h * 0.58, w, h)
    for (let i = 0; i < 40; i++) {
      x.fillStyle = 'rgba(255,255,255,.22)'
      x.fillRect(r() * w, h * 0.6 + r() * h * 0.4, 20 + r() * 50, 1.5)
    }
  },
  night(x, w, h, r) {
    sky(x, w, h, '#19232f', '#3c4a59', '#6b5a64')
    for (let i = 0; i < 90; i++) {
      x.fillStyle = `rgba(255,248,225,${0.3 + r() * 0.7})`
      x.fillRect(r() * w, r() * h * 0.6, 1.4, 1.4)
    }
    sun(x, w * 0.8, h * 0.22, h * 0.035, '#f4ecd0')
    ridge(x, w, h, h * 0.72, 30, '#222d3a', r, 1)
    for (let i = 0; i < 14; i++) {
      x.fillStyle = 'rgba(255,214,140,.9)'
      x.beginPath()
      x.arc(r() * w, h * 0.8 + r() * h * 0.15, 2.2, 0, 7)
      x.fill()
    }
  },
}

export function paintScene(x: CanvasRenderingContext2D, scene: SceneId, w: number, h: number, seed: string) {
  const r = mulberry(hash(seed + scene))
  SCENES[scene](x, w, h, r)
  // film grain and a soft vignette so it reads as a printed photograph
  for (let i = 0; i < (w * h) / 40; i++) {
    x.fillStyle = `rgba(${r() > 0.5 ? '255,250,240' : '40,30,20'},${r() * 0.05})`
    x.fillRect(r() * w, r() * h, 1.5, 1.5)
  }
  const v = x.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, h * 0.85)
  v.addColorStop(0, 'rgba(0,0,0,0)')
  v.addColorStop(1, 'rgba(40,25,10,.28)')
  x.fillStyle = v
  x.fillRect(0, 0, w, h)
}
