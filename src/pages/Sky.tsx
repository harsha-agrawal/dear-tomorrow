import { useEffect, useRef, useState } from 'react'
import { Invite, Page } from '../components/Shell'
import { useApp } from '../lib/app'
import { dbDelete, dbPut, markActivity, useStore } from '../lib/db'
import { mulberry, uid } from '../lib/rng'
import type { Lantern } from '../lib/types'

/**
 * Your sky: a private lantern sky that lives on this device.
 * A shared public sky needs accounts and moderation (see docs/STATUS.md), so it is not claimed here.
 */
export default function Sky() {
  const { reduced, toast } = useApp()
  const { items } = useStore<Lantern>('lanterns')
  const [text, setText] = useState('')
  const [picked, setPicked] = useState<Lantern | null>(null)
  const cv = useRef<HTMLCanvasElement>(null)
  const list = useRef<Lantern[]>([])
  list.current = items

  useEffect(() => {
    const c = cv.current!
    const x = c.getContext('2d')!
    let W = 0
    let H = 0
    const fit = () => {
      const r = c.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      W = r.width
      H = r.height
      c.width = W * dpr
      c.height = H * dpr
      x.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(c)
    const stars = Array.from({ length: 90 }, (_, i) => {
      const r = mulberry(i + 3)
      return { x: r(), y: r() * 0.8, s: r() * 1.6 + 0.3, p: r() * 6 }
    })
    let raf = 0
    let t0 = performance.now()
    const pos = (l: Lantern, t: number) => {
      const r = mulberry(l.seed)
      const bx = 0.08 + r() * 0.84
      const by = 0.12 + r() * 0.7
      const ph = r() * 6
      return { x: (bx + Math.sin(t * 0.0002 + ph) * 0.03) * W, y: (by + Math.sin(t * 0.00031 + ph) * 0.025) * H }
    }
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop)
      if (document.hidden) return
      t0 = t
      const g = x.createLinearGradient(0, 0, 0, H)
      g.addColorStop(0, '#0e1620')
      g.addColorStop(0.7, '#27323f')
      g.addColorStop(1, '#52454a')
      x.fillStyle = g
      x.fillRect(0, 0, W, H)
      for (const s of stars) {
        x.fillStyle = `rgba(255,248,225,${0.4 + 0.5 * Math.sin(t * 0.001 + s.p)})`
        x.fillRect(s.x * W, s.y * H, s.s, s.s)
      }
      for (const l of list.current) {
        const p = reduced ? { x: pos(l, 0).x, y: pos(l, 0).y } : pos(l, t)
        const gl = x.createRadialGradient(p.x, p.y, 2, p.x, p.y, 46)
        gl.addColorStop(0, 'rgba(255,200,120,.65)')
        gl.addColorStop(1, 'rgba(255,200,120,0)')
        x.fillStyle = gl
        x.fillRect(p.x - 46, p.y - 46, 92, 92)
        x.fillStyle = '#f2b765'
        x.beginPath()
        x.roundRect(p.x - 9, p.y - 12, 18, 24, 5)
        x.fill()
        x.fillStyle = '#fff1c9'
        x.fillRect(p.x - 4, p.y - 4, 8, 10)
      }
    }
    raf = requestAnimationFrame(loop)
    const click = (e: PointerEvent) => {
      const r = c.getBoundingClientRect()
      const px = e.clientX - r.left
      const py = e.clientY - r.top
      const hit = list.current.find((l) => {
        const p = pos(l, reduced ? 0 : performance.now())
        return Math.hypot(p.x - px, p.y - py) < 22
      })
      setPicked(hit ?? null)
    }
    c.addEventListener('pointerdown', click)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      c.removeEventListener('pointerdown', click)
      void t0
    }
  }, [reduced])

  const release = async () => {
    const t = text.trim()
    if (!t) return
    await dbPut('lanterns', { id: uid(), text: t, createdAt: Date.now(), seed: Math.floor(Math.random() * 1e9) } satisfies Lantern)
    await markActivity('lantern')
    setText('')
    toast('Your lantern is in the sky.')
  }

  return (
    <Page onDark>
      <p className="eyebrow">Your sky</p>
      <h1 className="display page-title">Release a wish. It stays up.</h1>
      <p className="lede">Each lantern is something you hope for. This sky is private to this device. Tap a lantern to read it.</p>
      <div className="sky-stage">
        <canvas ref={cv} className="sky-canvas" aria-label={`A night sky with ${items.length} lanterns`} />
      </div>
      <form className="fog-form" onSubmit={(e) => { e.preventDefault(); void release() }}>
        <label className="sr-only" htmlFor="sky-text">Your wish</label>
        <input id="sky-text" className="field hand-field" value={text} maxLength={140} onChange={(e) => setText(e.target.value)} placeholder="I wish…" autoComplete="off" />
        <button className="btn rose" type="submit" disabled={!text.trim()}>Release a lantern</button>
      </form>
      {picked && (
        <div className="paper tilt picked" role="status">
          <p className="hand" style={{ fontSize: '1.6rem', margin: 0 }}>{picked.text}</p>
          <div className="row">
            <button className="btn quiet small" onClick={() => setPicked(null)}>Close</button>
            <button className="btn quiet small" onClick={() => { void dbDelete('lanterns', picked.id); setPicked(null) }}>Take it down</button>
          </div>
        </div>
      )}
      <h2 className="eyebrow" style={{ marginTop: '1.6rem' }}>All your lanterns ({items.length})</h2>
      <ul className="lantern-list">
        {items.slice().sort((a, b) => b.createdAt - a.createdAt).map((l) => (
          <li key={l.id}>
            <span className="hand">{l.text}</span>
          </li>
        ))}
        {!items.length && <li className="note">No lanterns yet.</li>}
      </ul>
      <Invite />
    </Page>
  )
}
