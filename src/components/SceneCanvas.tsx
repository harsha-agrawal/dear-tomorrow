import { useEffect, useRef } from 'react'
import { useApp } from '../lib/app'
import { WindowScene, clampQuality } from '../lib/weather'
import type { WeatherKind } from '../lib/types'
import type { AtmosId } from '../lib/dates'

interface Props {
  className?: string
  skyline?: 'hills' | 'town' | 'paris' | 'sea' | 'mountains'
  /** Show this time of day instead of the real one. */
  time?: AtmosId
  seed?: string
  kind?: WeatherKind
  onScene?: (s: WindowScene | null) => void
}

/** Paints the sky, weather and skyline outside a window. Pauses when the tab is hidden. */
export default function SceneCanvas({ className, skyline = 'hills', seed = 'window', kind, time, onScene }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const { atmos: realAtmos, weather, settings, reduced } = useApp()
  const atmos = time ?? realAtmos
  const k = kind ?? weather
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const ctx = c.getContext('2d')
    if (!ctx) return
    const scene = new WindowScene({ atmos, kind: k, quality: clampQuality(settings.quality), skyline, seed, reduced })
    onScene?.(scene)
    const fit = () => {
      const r = c.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, settings.quality === 'high' ? 2 : 1.5)
      c.width = Math.max(1, Math.round(r.width * dpr))
      c.height = Math.max(1, Math.round(r.height * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      scene.resize(r.width, r.height)
      scene.step(0)
      scene.draw(ctx)
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(c)
    let last = performance.now()
    let raf = 0
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop)
      if (document.hidden) {
        last = t
        return
      }
      scene.step((t - last) / 1000)
      last = t
      scene.draw(ctx)
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      onScene?.(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [atmos, k, settings.quality, skyline, seed, reduced])
  return <canvas ref={ref} className={className} aria-hidden="true" />
}
