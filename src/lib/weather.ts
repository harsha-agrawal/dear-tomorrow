/**
 * One small canvas engine for everything outside a window: sky, sun or moon, clouds,
 * skyline, and eight kinds of weather. Used by the landing page, the room and the foggy window.
 * Particle counts scale with the quality setting so it stays smooth on mid-range phones.
 */
import { mulberry, hash, clamp } from './rng'
import type { WeatherKind } from './types'
import type { AtmosId } from './dates'

interface Sky {
  top: string
  mid: string
  bottom: string
  sun: string
  glow: string
  hill1: string
  hill2: string
  cloud: string
  stars: number
  night: boolean
}

export const SKY: Record<AtmosId, Sky> = {
  morning: { top: '#a9cbe0', mid: '#f2dfc0', bottom: '#fbe9c6', sun: '#fff3c9', glow: 'rgba(255,236,180,.75)', hill1: '#a9b79a', hill2: '#8d9f86', cloud: 'rgba(255,255,255,.8)', stars: 0, night: false },
  rain: { top: '#7c8b95', mid: '#a8b3b8', bottom: '#c3cacb', sun: '#e8edee', glow: 'rgba(230,236,238,.4)', hill1: '#74857f', hill2: '#5d6e69', cloud: 'rgba(205,212,216,.9)', stars: 0, night: false },
  golden: { top: '#6f8fb0', mid: '#f2a56a', bottom: '#ffd28f', sun: '#fff0c2', glow: 'rgba(255,190,110,.85)', hill1: '#9a7a68', hill2: '#6f5a52', cloud: 'rgba(255,205,160,.75)', stars: 0, night: false },
  blue: { top: '#2c3a63', mid: '#7a6f9a', bottom: '#e0a08a', sun: '#ffd9b8', glow: 'rgba(255,170,130,.5)', hill1: '#3b3f5f', hill2: '#2a2d47', cloud: 'rgba(170,150,190,.55)', stars: 60, night: true },
  midnight: { top: '#070d18', mid: '#101a2e', bottom: '#1c2b45', sun: '#f2eed8', glow: 'rgba(200,215,255,.35)', hill1: '#141c2c', hill2: '#0c121e', cloud: 'rgba(60,75,105,.55)', stars: 150, night: true },
}

function mix(a: string, b: string, t: number): string {
  const pa = parse(a)
  const pb = parse(b)
  const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * t))
  return `rgb(${c[0]},${c[1]},${c[2]})`
}
function parse(c: string): number[] {
  if (c.startsWith('#')) {
    const n = parseInt(c.slice(1), 16)
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
  }
  const m = c.match(/\d+/g)!.map(Number)
  return [m[0], m[1], m[2]]
}

export function effectiveSky(atmos: AtmosId, kind: WeatherKind): Sky {
  const base = SKY[kind === 'stars' ? 'midnight' : atmos]
  if (kind === 'storm') {
    const g = '#3d4752'
    return { ...base, top: mix(base.top, '#222a33', 0.7), mid: mix(base.mid, g, 0.75), bottom: mix(base.bottom, '#56616b', 0.7), hill1: mix(base.hill1, '#2e3a37', 0.5), hill2: mix(base.hill2, '#222b29', 0.5), cloud: 'rgba(70,80,92,.9)', glow: 'rgba(0,0,0,0)', night: base.night }
  }
  if (kind === 'snow') return { ...base, top: mix(base.top, '#dfe6ee', 0.45), mid: mix(base.mid, '#eef1f4', 0.55), bottom: mix(base.bottom, '#f6f7f8', 0.6), hill1: '#eef2f6', hill2: '#dfe6ee', cloud: 'rgba(240,244,248,.9)', stars: base.night ? 40 : 0 }
  if (kind === 'mist') return { ...base, top: mix(base.top, '#d9dfe0', 0.5), mid: mix(base.mid, '#e3e6e4', 0.6), bottom: mix(base.bottom, '#eceeea', 0.65), hill1: mix(base.hill1, '#dfe3df', 0.5), hill2: mix(base.hill2, '#d1d7d2', 0.45), stars: Math.floor(base.stars / 3) }
  if (kind === 'autumn') return { ...base, mid: mix(base.mid, '#f0b278', 0.35), bottom: mix(base.bottom, '#f4c58a', 0.4), hill1: mix(base.hill1, '#b88a52', 0.5), hill2: mix(base.hill2, '#8f6238', 0.5) }
  if (kind === 'cloud') return { ...base, top: mix(base.top, '#8f9ca6', 0.35), mid: mix(base.mid, '#b9c1c6', 0.35), bottom: mix(base.bottom, '#d0d5d6', 0.35), cloud: base.night ? 'rgba(90,100,125,.7)' : 'rgba(225,230,233,.92)', stars: Math.floor(base.stars / 2) }
  return base
}

interface Drop {
  x: number
  y: number
  v: number
  l: number
  a: number
  p: number
  s: number
}
interface Cloud {
  x: number
  y: number
  s: number
  v: number
}
interface Leaf {
  x: number
  y: number
  s: number
  r: number
  vr: number
  vy: number
  vx: number
  c: string
}

export interface SceneOpts {
  atmos: AtmosId
  kind: WeatherKind
  quality: 'low' | 'medium' | 'high'
  skyline?: 'hills' | 'town' | 'paris' | 'sea' | 'mountains'
  seed?: string
  reduced?: boolean
}

const QUALITY = { low: 0.35, medium: 0.7, high: 1 }

export class WindowScene {
  w = 300
  h = 200
  t = 0
  opts: SceneOpts
  private drops: Drop[] = []
  private clouds: Cloud[] = []
  private leaves: Leaf[] = []
  private stars: { x: number; y: number; r: number; p: number }[] = []
  private rooftops: { x: number; w: number; h: number; lit: number[] }[] = []
  private flash = 0
  private nextFlash = 3
  private shoot: { x: number; y: number; t: number } | null = null
  private nextShoot = 4
  private cat: { x: number; dir: number } | null = null
  private nextCat = 25
  private sky: Sky

  constructor(opts: SceneOpts) {
    this.opts = opts
    this.sky = effectiveSky(opts.atmos, opts.kind)
    this.build()
  }

  setOpts(o: Partial<SceneOpts>) {
    this.opts = { ...this.opts, ...o }
    this.sky = effectiveSky(this.opts.atmos, this.opts.kind)
    this.build()
  }

  resize(w: number, h: number) {
    this.w = Math.max(40, w)
    this.h = Math.max(40, h)
    this.build()
  }

  private build() {
    const { w, h } = this
    const r = mulberry(hash((this.opts.seed ?? 'w') + this.opts.kind))
    const q = QUALITY[this.opts.quality]
    const area = (w * h) / 60000
    const k = this.opts.kind
    this.drops = []
    this.leaves = []
    const n = k === 'rain' ? 70 * area * q + 10 : k === 'storm' ? 140 * area * q + 20 : k === 'snow' ? 60 * area * q + 8 : 0
    for (let i = 0; i < n; i++) this.drops.push({ x: r() * w, y: r() * h, v: k === 'snow' ? 30 + r() * 40 : 520 + r() * 380, l: k === 'snow' ? 1.2 + r() * 2.2 : 10 + r() * 16, a: 0.25 + r() * 0.5, p: r() * 6.28, s: 0.5 + r() })
    if (k === 'autumn') {
      const cols = ['#c8693a', '#d98f3e', '#a8472e', '#e0b04f']
      for (let i = 0; i < 18 * area * q + 4; i++) this.leaves.push({ x: r() * w, y: r() * h, s: 4 + r() * 5, r: r() * 6, vr: (r() - 0.5) * 2, vy: 24 + r() * 30, vx: 18 + r() * 30, c: cols[Math.floor(r() * 4)] })
    }
    const cn = k === 'cloud' ? 7 : k === 'rain' || k === 'storm' ? 8 : k === 'mist' ? 3 : k === 'sun' ? 2 : 3
    this.clouds = []
    for (let i = 0; i < cn; i++) this.clouds.push({ x: r() * w * 1.3 - w * 0.15, y: r() * h * 0.45, s: 0.6 + r() * 0.9, v: 3 + r() * 6 })
    this.stars = []
    for (let i = 0; i < this.sky.stars * q + (this.sky.stars ? 12 : 0); i++) this.stars.push({ x: r() * w, y: r() * h * 0.7, r: 0.4 + r() * 1.1, p: r() * 6.28 })
    this.rooftops = []
    if (this.opts.skyline === 'town' || this.opts.skyline === 'paris') {
      let x = -10
      while (x < w) {
        const bw = w * (0.05 + r() * 0.07)
        const bh = h * (0.1 + r() * 0.2)
        const lit: number[] = []
        for (let i = 0; i < 14; i++) lit.push(r())
        this.rooftops.push({ x, w: bw, h: bh, lit })
        x += bw + w * 0.004
      }
    }
  }

  step(dt: number) {
    dt = Math.min(dt, 0.05)
    if (this.opts.reduced) dt *= 0.25
    this.t += dt
    const { w, h } = this
    const k = this.opts.kind
    for (const d of this.drops) {
      if (k === 'snow') {
        d.y += d.v * dt
        d.x += Math.sin(this.t * d.s + d.p) * 12 * dt
      } else {
        d.y += d.v * dt
        d.x -= d.v * 0.12 * dt
      }
      if (d.y > h + 20) {
        d.y = -20
        d.x = Math.random() * w * 1.15
      }
      if (d.x < -20) d.x = w + 10
    }
    for (const l of this.leaves) {
      l.y += l.vy * dt
      l.x += (l.vx + Math.sin(this.t * 1.4 + l.r) * 20) * dt
      l.r += l.vr * dt
      if (l.y > h + 10 || l.x > w + 20) {
        l.y = -10
        l.x = Math.random() * w * 0.8 - 20
      }
    }
    for (const c of this.clouds) {
      c.x += c.v * dt
      if (c.x > w * 1.2) c.x = -w * 0.3
    }
    if (k === 'storm') {
      this.nextFlash -= dt
      if (this.nextFlash <= 0) {
        this.flash = 1
        this.nextFlash = 4 + Math.random() * 8
      }
      this.flash = Math.max(0, this.flash - dt * 2.2)
    }
    if (this.sky.night && !this.opts.reduced) {
      this.nextShoot -= dt
      if (this.nextShoot <= 0) {
        this.shoot = { x: Math.random() * w * 0.7, y: Math.random() * h * 0.3, t: 0 }
        this.nextShoot = 9 + Math.random() * 14
      }
      if (this.shoot) {
        this.shoot.t += dt
        if (this.shoot.t > 0.9) this.shoot = null
      }
    }
    if (this.opts.skyline !== 'town' && !this.opts.reduced) {
      this.nextCat -= dt
      if (this.nextCat <= 0 && !this.cat) {
        this.cat = { x: -0.06, dir: 1 }
        this.nextCat = 40 + Math.random() * 60
      }
      if (this.cat) {
        this.cat.x += dt * 0.05
        if (this.cat.x > 1.08) this.cat = null
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    const { w, h, sky } = this
    const k = this.opts.kind
    const g = ctx.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, sky.top)
    g.addColorStop(0.55, sky.mid)
    g.addColorStop(1, sky.bottom)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)

    for (const s of this.stars) {
      ctx.globalAlpha = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(this.t * 1.3 + s.p))
      ctx.fillStyle = '#fff'
      ctx.fillRect(s.x, s.y, s.r, s.r)
    }
    ctx.globalAlpha = 1
    if (this.shoot) {
      const q = this.shoot.t / 0.9
      const x = this.shoot.x + q * w * 0.25
      const y = this.shoot.y + q * h * 0.12
      const lg = ctx.createLinearGradient(x, y, x - 60, y - 24)
      lg.addColorStop(0, `rgba(255,255,255,${1 - q})`)
      lg.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.strokeStyle = lg
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x - 60, y - 24)
      ctx.stroke()
    }

    // sun or moon with a soft glow
    if (k !== 'rain' && k !== 'storm' && k !== 'snow') {
      const sx = w * (sky.night ? 0.72 : 0.68)
      const sy = h * (sky.night ? 0.22 : this.opts.atmos === 'golden' ? 0.52 : 0.26)
      const rad = Math.min(w, h) * (sky.night ? 0.05 : 0.07)
      const gl = ctx.createRadialGradient(sx, sy, 0, sx, sy, rad * 7)
      gl.addColorStop(0, sky.glow)
      gl.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = gl
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = sky.sun
      ctx.beginPath()
      ctx.arc(sx, sy, rad, 0, 6.283)
      ctx.fill()
      if (sky.night) {
        ctx.fillStyle = sky.mid
        ctx.beginPath()
        ctx.arc(sx + rad * 0.45, sy - rad * 0.12, rad * 0.92, 0, 6.283)
        ctx.fill()
      }
    }

    // clouds
    for (const c of this.clouds) this.cloud(ctx, c)

    // distant hills or town
    this.landscape(ctx)

    if (k === 'mist') {
      for (let i = 0; i < 5; i++) {
        const x = ((i * 0.27 + this.t * 0.01) % 1.4) * w - w * 0.2
        const y = h * (0.5 + 0.08 * i)
        const mg = ctx.createRadialGradient(x, y, 0, x, y, w * 0.45)
        mg.addColorStop(0, 'rgba(236,240,238,.5)')
        mg.addColorStop(1, 'rgba(236,240,238,0)')
        ctx.fillStyle = mg
        ctx.fillRect(0, 0, w, h)
      }
    }

    if (this.cat) this.drawCat(ctx)

    // particles
    if (k === 'rain' || k === 'storm') {
      ctx.lineWidth = 1
      for (const d of this.drops) {
        ctx.strokeStyle = `rgba(225,235,245,${d.a})`
        ctx.beginPath()
        ctx.moveTo(d.x, d.y)
        ctx.lineTo(d.x + d.l * 0.14, d.y + d.l)
        ctx.stroke()
      }
    } else if (k === 'snow') {
      ctx.fillStyle = '#fff'
      for (const d of this.drops) {
        ctx.globalAlpha = 0.5 + d.a * 0.5
        ctx.beginPath()
        ctx.arc(d.x, d.y, d.l * 0.6, 0, 6.283)
        ctx.fill()
      }
      ctx.globalAlpha = 1
    } else if (k === 'autumn') {
      for (const l of this.leaves) {
        ctx.save()
        ctx.translate(l.x, l.y)
        ctx.rotate(l.r)
        ctx.fillStyle = l.c
        ctx.beginPath()
        ctx.ellipse(0, 0, l.s, l.s * 0.55, 0, 0, 6.283)
        ctx.fill()
        ctx.restore()
      }
    }
    if (this.flash > 0) {
      ctx.fillStyle = `rgba(235,240,255,${this.flash * 0.55})`
      ctx.fillRect(0, 0, w, h)
    }
  }

  private cloud(ctx: CanvasRenderingContext2D, c: Cloud) {
    const base = Math.min(this.w, this.h) * 0.16 * c.s
    ctx.fillStyle = this.sky.cloud
    ctx.beginPath()
    for (const [dx, dy, r] of [[0, 0, 1], [0.9, -0.25, 1.2], [1.9, 0, 1], [1.0, 0.2, 1.3]] as const) ctx.arc(c.x + dx * base, c.y + dy * base, r * base * 0.7, 0, 6.283)
    ctx.fill()
  }

  private landscape(ctx: CanvasRenderingContext2D) {
    const { w, h, sky } = this
    const y0 = h * 0.72
    ctx.fillStyle = sky.hill1
    ctx.beginPath()
    ctx.moveTo(0, h)
    for (let i = 0; i <= 24; i++) ctx.lineTo((w * i) / 24, y0 - h * 0.05 * Math.sin(i * 0.55 + 1) - h * 0.03 * Math.sin(i * 1.7))
    ctx.lineTo(w, h)
    ctx.fill()
    const sl = this.opts.skyline
    if (sl === 'sea') return this.sea(ctx)
    if (sl === 'mountains') return this.mountains(ctx)
    if (sl === 'town' || sl === 'paris') {
      ctx.fillStyle = sky.hill2
      for (const b of this.rooftops) {
        const top = h - b.h
        ctx.fillRect(b.x, top, b.w, b.h)
        if (sky.night) {
          let i = 0
          for (let yy = top + 6; yy < h - 6; yy += 9) {
            for (let xx = b.x + 4; xx < b.x + b.w - 4; xx += 8) {
              if (b.lit[i++ % b.lit.length] > 0.55) {
                ctx.fillStyle = 'rgba(255,214,140,.9)'
                ctx.fillRect(xx, yy, 3, 4)
              }
            }
          }
          ctx.fillStyle = sky.hill2
        }
      }
      if (sl === 'paris') {
        this.tower(ctx)
        this.blocks(ctx)
      }
    } else {
      ctx.fillStyle = sky.hill2
      ctx.beginPath()
      ctx.moveTo(0, h)
      for (let i = 0; i <= 24; i++) ctx.lineTo((w * i) / 24, y0 + h * 0.09 - h * 0.05 * Math.sin(i * 0.8 + 3) - h * 0.02 * Math.sin(i * 2.1))
      ctx.lineTo(w, h)
      ctx.fill()
    }
  }


  /** An iron lattice tower, drawn as a tapering silhouette with cross-bars. */
  private tower(ctx: CanvasRenderingContext2D) {
    const { w, h, sky } = this
    const cx = w * 0.62
    const base = h
    const top = h * 0.2
    const half = w * 0.11
    ctx.fillStyle = sky.night ? '#e2b25e' : '#6d6a64'
    if (sky.night) { ctx.shadowColor = 'rgba(255,200,110,.9)'; ctx.shadowBlur = 14 }
    ctx.beginPath()
    ctx.moveTo(cx - half, base)
    ctx.quadraticCurveTo(cx - half * 0.35, base - (base - top) * 0.45, cx - w * 0.008, top + h * 0.06)
    ctx.lineTo(cx, top)
    ctx.lineTo(cx + w * 0.008, top + h * 0.06)
    ctx.quadraticCurveTo(cx + half * 0.35, base - (base - top) * 0.45, cx + half, base)
    ctx.lineTo(cx + half * 0.62, base)
    ctx.quadraticCurveTo(cx, base - h * 0.2, cx - half * 0.62, base)
    ctx.closePath()
    ctx.fill()
    ctx.shadowBlur = 0
    for (const t of [0.38, 0.62]) {
      const y = base - (base - top) * t
      const hw = half * (1 - t) * 0.95
      ctx.fillRect(cx - hw - 2, y, hw * 2 + 4, Math.max(2, h * 0.012))
    }
    if (sky.night) {
      ctx.fillStyle = 'rgba(255,205,120,.85)'
      for (let i = 0; i < 18; i++) {
        const t = 0.08 + (i / 18) * 0.8
        const y = base - (base - top) * t
        const hw = half * (1 - t) * 0.7
        ctx.fillRect(cx - hw + ((i * 7) % 5) * hw * 0.4, y, 2, 2)
        ctx.fillRect(cx + hw - ((i * 3) % 5) * hw * 0.4, y, 2, 2)
      }
      const beam = Math.sin(this.t * 0.8)
      ctx.fillStyle = 'rgba(255,240,200,.35)'
      ctx.beginPath()
      ctx.moveTo(cx, top)
      ctx.lineTo(cx + beam * w * 0.35 - 8, top - h * 0.14)
      ctx.lineTo(cx + beam * w * 0.35 + 8, top - h * 0.14)
      ctx.fill()
    }
  }


  /** Two Haussmann-style blocks in front of the tower: cream stone, slate mansard roofs, chimneys, lit windows. */
  private blocks(ctx: CanvasRenderingContext2D) {
    const { w, h, sky } = this
    const one = (x: number, bw: number, top: number) => {
      ctx.fillStyle = sky.night ? '#2c3047' : '#bdb2a0'
      ctx.fillRect(x, top, bw, h - top)
      ctx.fillStyle = sky.night ? '#1a1f33' : '#5d6672'
      ctx.beginPath()
      ctx.moveTo(x - 4, top)
      ctx.lineTo(x + bw * 0.1, top - h * 0.07)
      ctx.lineTo(x + bw * 0.9, top - h * 0.07)
      ctx.lineTo(x + bw + 4, top)
      ctx.fill()
      ctx.fillRect(x + bw * 0.62, top - h * 0.12, bw * 0.07, h * 0.06)
      const cols = Math.max(2, Math.floor(bw / (w * 0.06)))
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < cols; c++) {
          const wx = x + bw * ((c + 0.5) / cols) - w * 0.01
          const wy = top + h * 0.04 + r * h * 0.085
          if (wy > h - 10) continue
          const on = sky.night && ((r * 7 + c * 3 + Math.floor(x)) % 5 !== 0)
          ctx.fillStyle = on ? 'rgba(255,208,128,.95)' : sky.night ? '#12162a' : 'rgba(70,90,110,.55)'
          ctx.fillRect(wx, wy, w * 0.022, h * 0.05)
        }
      }
    }
    one(0, w * 0.33, h * 0.42)
    one(w * 0.76, w * 0.3, h * 0.55)
  }

  /** Open water to the horizon, a sun or moon path on it, and one small boat. */
  private sea(ctx: CanvasRenderingContext2D) {
    const { w, h, sky } = this
    const y0 = h * 0.62
    const g = ctx.createLinearGradient(0, y0, 0, h)
    g.addColorStop(0, sky.mid)
    g.addColorStop(1, sky.hill2)
    ctx.fillStyle = g
    ctx.fillRect(0, y0, w, h - y0)
    ctx.fillStyle = sky.night ? 'rgba(242,238,216,.35)' : 'rgba(255,244,214,.55)'
    for (let i = 0; i < 16; i++) {
      const y = y0 + (i / 16) * (h - y0) * 0.95 + 3
      const half = (4 + i * 3.2) * (1 + Math.sin(this.t * 1.2 + i) * 0.15)
      ctx.fillRect(w * 0.5 - half, y, half * 2, 1.5)
    }
    ctx.fillStyle = sky.night ? '#05080e' : '#3b4a52'
    const bx = w * 0.3 + Math.sin(this.t * 0.15) * w * 0.03
    const by = y0 + h * 0.05
    ctx.beginPath()
    ctx.moveTo(bx - 16, by)
    ctx.lineTo(bx + 16, by)
    ctx.lineTo(bx + 10, by + 6)
    ctx.lineTo(bx - 10, by + 6)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(bx, by - 2)
    ctx.lineTo(bx, by - 26)
    ctx.lineTo(bx + 13, by - 2)
    ctx.fill()
    ctx.fillStyle = sky.hill1
    ctx.beginPath()
    ctx.moveTo(0, y0 + 1)
    ctx.lineTo(0, y0 - h * 0.04)
    ctx.quadraticCurveTo(w * 0.08, y0 - h * 0.08, w * 0.18, y0 + 1)
    ctx.fill()
  }

  /** Two ridges of mountains, the far one pale, the near one dark, with snow on the highest peaks. */
  private mountains(ctx: CanvasRenderingContext2D) {
    const { w, h, sky } = this
    const ridge = (base: number, amp: number, seed: number, col: string, snow: boolean) => {
      const pts: [number, number][] = []
      for (let i = 0; i <= 14; i++) {
        const x = (w * i) / 14
        const y = base - amp * (0.35 + 0.65 * Math.abs(Math.sin(i * 1.3 + seed))) - amp * 0.2 * Math.sin(i * 3.1 + seed)
        pts.push([x, y])
      }
      ctx.fillStyle = col
      ctx.beginPath()
      ctx.moveTo(0, h)
      for (const [x, y] of pts) ctx.lineTo(x, y)
      ctx.lineTo(w, h)
      ctx.fill()
      if (snow) {
        ctx.fillStyle = sky.night ? 'rgba(200,215,255,.45)' : 'rgba(255,255,255,.92)'
        for (let i = 1; i < pts.length - 1; i++) {
          const [x, y] = pts[i]
          if (y < pts[i - 1][1] && y < pts[i + 1][1] && y < base - amp * 0.7) {
            ctx.beginPath()
            ctx.moveTo(x, y)
            ctx.lineTo(x - w * 0.025, y + amp * 0.22)
            ctx.lineTo(x - w * 0.008, y + amp * 0.17)
            ctx.lineTo(x + w * 0.01, y + amp * 0.24)
            ctx.lineTo(x + w * 0.027, y + amp * 0.2)
            ctx.fill()
          }
        }
      }
    }
    ridge(h * 0.8, h * 0.5, 1, sky.hill1, true)
    ridge(h * 0.98, h * 0.4, 4, sky.hill2, false)
  }

  private drawCat(ctx: CanvasRenderingContext2D) {
    const c = this.cat!
    const s = Math.min(this.w, this.h) * 0.05
    const x = c.x * this.w
    const y = this.h * 0.93
    ctx.fillStyle = this.sky.night ? '#05080e' : '#2a2320'
    ctx.beginPath()
    ctx.ellipse(x, y - s * 0.7, s * 1.0, s * 0.5, 0, 0, 6.283)
    ctx.ellipse(x + s * 0.95, y - s * 1.05, s * 0.45, s * 0.42, 0, 0, 6.283)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(x + s * 0.7, y - s * 1.35)
    ctx.lineTo(x + s * 0.8, y - s * 1.75)
    ctx.lineTo(x + s * 1.0, y - s * 1.4)
    ctx.moveTo(x + s * 1.05, y - s * 1.4)
    ctx.lineTo(x + s * 1.25, y - s * 1.75)
    ctx.lineTo(x + s * 1.3, y - s * 1.3)
    ctx.fill()
    ctx.lineWidth = s * 0.22
    ctx.strokeStyle = ctx.fillStyle
    ctx.beginPath()
    ctx.moveTo(x - s * 0.9, y - s * 0.8)
    ctx.quadraticCurveTo(x - s * 1.8, y - s * 1.6, x - s * 1.5, y - s * 2.1)
    ctx.stroke()
    for (const dx of [-0.5, -0.1, 0.4, 0.8]) {
      ctx.fillRect(x + dx * s, y - s * 0.4, s * 0.2, s * 0.4 + Math.sin(this.t * 8 + dx * 5) * s * 0.08)
    }
  }
}

export function clampQuality(q: string | undefined): 'low' | 'medium' | 'high' {
  return q === 'low' || q === 'high' ? q : 'medium'
}
export { clamp }
