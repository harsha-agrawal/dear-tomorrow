import { useEffect, useRef, useState } from 'react'
import SceneCanvas from '../components/SceneCanvas'
import { Invite, Page } from '../components/Shell'
import { useApp } from '../lib/app'
import { mulberry } from '../lib/rng'

interface Drop {
  x: number
  y: number
  r: number
  vy: number
  moving: boolean
}

/**
 * The Foggy Window.
 * Nothing typed or drawn here is stored, sent or logged. It lives in canvas pixels and component state,
 * and the fog slowly grows back over it.
 */
export default function Fog() {
  const { reduced } = useApp()
  const wrap = useRef<HTMLDivElement>(null)
  const fogC = useRef<HTMLCanvasElement>(null)
  const dropC = useRef<HTMLCanvasElement>(null)
  const regrow = useRef(0.012) // alpha of fog redrawn each tick
  const api = useRef<{ write: (t: string) => void; clear: () => void } | null>(null)
  const [text, setText] = useState('')
  const [released, setReleased] = useState(false)

  useEffect(() => {
    const wrapEl = wrap.current!
    const fog = fogC.current!
    const dropsCanvas = dropC.current!
    const fx = fog.getContext('2d')!
    const dx = dropsCanvas.getContext('2d')!
    const frost = document.createElement('canvas')
    const frx = frost.getContext('2d')!
    let W = 0
    let H = 0
    let dpr = 1
    let drops: Drop[] = []
    const rand = mulberry(7)

    const makeFrost = () => {
      frost.width = fog.width
      frost.height = fog.height
      const g = frx.createLinearGradient(0, 0, 0, H * dpr)
      g.addColorStop(0, 'rgba(226,232,236,0.97)')
      g.addColorStop(1, 'rgba(206,214,220,0.97)')
      frx.fillStyle = g
      frx.fillRect(0, 0, frost.width, frost.height)
      // grain
      const img = frx.getImageData(0, 0, frost.width, frost.height)
      const d = img.data
      for (let i = 0; i < d.length; i += 4) {
        const n = (Math.random() - 0.5) * 16
        d[i] += n
        d[i + 1] += n
        d[i + 2] += n
      }
      frx.putImageData(img, 0, 0)
    }

    const fit = () => {
      const r = wrapEl.getBoundingClientRect()
      W = r.width
      H = r.height
      dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      for (const c of [fog, dropsCanvas]) {
        c.width = Math.round(W * dpr)
        c.height = Math.round(H * dpr)
      }
      fx.setTransform(dpr, 0, 0, dpr, 0, 0)
      dx.setTransform(dpr, 0, 0, dpr, 0, 0)
      makeFrost()
      fx.globalCompositeOperation = 'source-over'
      fx.globalAlpha = 1
      fx.drawImage(frost, 0, 0, W, H)
      const count = Math.round((W * H) / 9000)
      drops = Array.from({ length: count }, () => ({ x: rand() * W, y: rand() * H, r: 1.5 + rand() * 4.5, vy: 0, moving: false }))
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(wrapEl)

    const erase = (x: number, y: number, r: number, soft = true) => {
      fx.save()
      fx.globalCompositeOperation = 'destination-out'
      if (soft) {
        const g = fx.createRadialGradient(x, y, 0, x, y, r)
        g.addColorStop(0, 'rgba(0,0,0,0.9)')
        g.addColorStop(0.6, 'rgba(0,0,0,0.6)')
        g.addColorStop(1, 'rgba(0,0,0,0)')
        fx.fillStyle = g
      } else fx.fillStyle = '#000'
      fx.beginPath()
      fx.arc(x, y, r, 0, Math.PI * 2)
      fx.fill()
      fx.restore()
    }

    let last: { x: number; y: number } | null = null
    const pos = (e: PointerEvent) => {
      const r = fog.getBoundingClientRect()
      return { x: e.clientX - r.left, y: e.clientY - r.top }
    }
    const down = (e: PointerEvent) => {
      fog.setPointerCapture(e.pointerId)
      last = pos(e)
      erase(last.x, last.y, 30)
    }
    const move = (e: PointerEvent) => {
      if (!last) return
      const p = pos(e)
      const dist = Math.hypot(p.x - last.x, p.y - last.y)
      const steps = Math.max(1, Math.ceil(dist / 8))
      for (let i = 1; i <= steps; i++) erase(last.x + ((p.x - last.x) * i) / steps, last.y + ((p.y - last.y) * i) / steps, 30)
      last = p
    }
    const up = () => {
      last = null
    }
    fog.addEventListener('pointerdown', down)
    fog.addEventListener('pointermove', move)
    fog.addEventListener('pointerup', up)
    fog.addEventListener('pointercancel', up)

    api.current = {
      write: (t: string) => {
        void document.fonts.load('600 48px Caveat')
        const lines: string[] = []
        const size = Math.max(26, Math.min(64, W / 11))
        fx.save()
        fx.font = `600 ${size}px Caveat, cursive`
        let line = ''
        for (const w of t.split(/\s+/)) {
          const test = line ? line + ' ' + w : w
          if (fx.measureText(test).width > W * 0.78 && line) {
            lines.push(line)
            line = w
          } else line = test
        }
        if (line) lines.push(line)
        fx.globalCompositeOperation = 'destination-out'
        fx.fillStyle = '#000'
        fx.strokeStyle = '#000'
        fx.lineWidth = size * 0.05
        fx.lineJoin = 'round'
        fx.textAlign = 'center'
        const top = H / 2 - ((lines.length - 1) * size * 1.15) / 2
        lines.slice(0, 6).forEach((l, i) => {
          fx.strokeText(l, W / 2, top + i * size * 1.15)
          fx.fillText(l, W / 2, top + i * size * 1.15)
        })
        fx.restore()
      },
      clear: () => {
        fx.save()
        fx.globalCompositeOperation = 'destination-out'
        fx.fillStyle = '#000'
        fx.fillRect(0, 0, W, H)
        fx.restore()
      },
    }

    let raf = 0
    let prev = performance.now()
    let tick = 0
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.05, (t - prev) / 1000)
      prev = t
      if (document.hidden) return
      tick++
      // fog grows back
      if (tick % 3 === 0) {
        fx.save()
        fx.globalCompositeOperation = 'source-over'
        fx.globalAlpha = regrow.current
        fx.drawImage(frost, 0, 0, W, H)
        fx.restore()
      }
      // droplets
      dx.clearRect(0, 0, W, H)
      for (const d of drops) {
        if (!d.moving && !reduced && d.r > 4.2 && rand() < 0.0009) d.moving = true
        if (d.moving) {
          d.vy = Math.min(60, d.vy + 40 * dt)
          const ny = d.y + d.vy * dt
          fx.save()
          fx.globalCompositeOperation = 'destination-out'
          fx.fillStyle = 'rgba(0,0,0,0.85)'
          fx.beginPath()
          fx.ellipse(d.x, (d.y + ny) / 2, d.r * 0.55, Math.abs(ny - d.y) / 2 + d.r * 0.5, 0, 0, Math.PI * 2)
          fx.fill()
          fx.restore()
          d.y = ny
          if (rand() < 0.012 || d.y > H + 10) {
            d.moving = false
            d.vy = 0
            if (d.y > H + 10) {
              d.y = -5
              d.x = rand() * W
              d.r = 1.5 + rand() * 3
            }
          }
        }
        const g = dx.createRadialGradient(d.x - d.r * 0.3, d.y - d.r * 0.3, 0, d.x, d.y, d.r)
        g.addColorStop(0, 'rgba(255,255,255,0.95)')
        g.addColorStop(0.5, 'rgba(210,222,230,0.45)')
        g.addColorStop(1, 'rgba(120,140,155,0.35)')
        dx.fillStyle = g
        dx.beginPath()
        dx.arc(d.x, d.y, d.r, 0, Math.PI * 2)
        dx.fill()
      }
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      fog.removeEventListener('pointerdown', down)
      fog.removeEventListener('pointermove', move)
      fog.removeEventListener('pointerup', up)
      fog.removeEventListener('pointercancel', up)
      api.current = null
    }
  }, [reduced])

  const writeIt = async () => {
    const t = text.trim()
    if (!t) return
    try {
      await document.fonts.load('600 48px Caveat')
    } catch {
      /* system font fallback */
    }
    api.current?.write(t)
    regrow.current = 0.012
    setReleased(false)
  }
  const letGo = () => {
    regrow.current = 0.18
    setReleased(true)
    setText('')
    window.setTimeout(() => {
      regrow.current = 0.012
    }, 2600)
  }

  return (
    <Page narrow onDark>
      <p className="eyebrow">The Foggy Window</p>
      <h1 className="display page-title">Write it on the glass. Then let it go.</h1>
      <p className="lede">Whatever you type is drawn into the fog and then fogs over. It is never saved, sent or logged. You can also drag a finger across the glass.</p>

      <div className="fog-stage" ref={wrap}>
        <SceneCanvas className="fog-scene" seed="fog" skyline="town" kind="rain" />
        <canvas ref={fogC} className="fog-layer" aria-label="Foggy glass. Drag to wipe." />
        <canvas ref={dropC} className="fog-drops" aria-hidden="true" />
      </div>

      <form
        className="fog-form"
        onSubmit={(e) => {
          e.preventDefault()
          void writeIt()
        }}
      >
        <label className="sr-only" htmlFor="fog-text">What are you ready to let go of?</label>
        <input id="fog-text" className="field hand-field" value={text} onChange={(e) => setText(e.target.value)} maxLength={140} placeholder="What are you ready to let go of?" autoComplete="off" />
        <button className="btn line" type="submit" disabled={!text.trim()}>
          Write on the glass
        </button>
        <button className="btn rose" type="button" onClick={letGo}>
          Let it go
        </button>
        <button className="btn quiet" type="button" onClick={() => api.current?.clear()}>
          Wipe it all clear
        </button>
      </form>
      <p className="note" role="status">
        {released ? 'Gone. Nothing was saved.' : 'Private by design: this page has no storage and makes no network requests for your words.'}
      </p>
      <Invite line="There is a whole room waiting behind this window." />
    </Page>
  )
}
