import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { gsap } from 'gsap'
import SceneCanvas from '../components/SceneCanvas'
import SiteLinks from '../components/SiteLinks'
import { cloudConfigured, getSession } from '../lib/cloud'
import { Postmark, Stamp, WaxSeal } from '../components/ornaments'
import { useApp } from '../lib/app'
import { shortDateUpper } from '../lib/dates'

const LETTER = [
  'This is a little corner of the universe for everything you hope to become.',
  'The places you want to go. The things you’re afraid to try. The life you’re slowly building.',
  'You don’t have to have it all figured out.',
  'You just have to begin.',
]

type Phase = 'idle' | 'opening' | 'open'

export default function Landing() {
  const nav = useNavigate()
  const { profile, reduced, ready } = useApp()
  const [phase, setPhase] = useState<Phase>('idle')
  const root = useRef<HTMLDivElement>(null)
  const env = useRef<HTMLDivElement>(null)
  const flap = useRef<HTMLDivElement>(null)
  const seal = useRef<HTMLButtonElement>(null)
  const halfL = useRef<HTMLDivElement>(null)
  const halfR = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const copy = useRef<HTMLDivElement>(null)
  const veil = useRef<HTMLDivElement>(null)
  const tl = useRef<gsap.core.Timeline | null>(null)
  const ctaTarget = profile ? '/room' : '/welcome'

  useEffect(() => {
    return () => {
      tl.current?.kill()
    }
  }, [])

  const finalState = () => {
    gsap.set(veil.current, { opacity: 1 })
    gsap.set(copy.current, { opacity: 0 })
    gsap.set(env.current, { opacity: 0, y: 80 })
    gsap.set(sheet.current, { opacity: 1, scaleY: 1, y: 0, pointerEvents: 'auto' })
    gsap.set('.sheet-line', { opacity: 1, y: 0 })
    gsap.set('.sheet-cta', { opacity: 1, y: 0 })
    setPhase('open')
  }

  const open = () => {
    if (phase !== 'idle') return
    if (reduced) return finalState()
    setPhase('opening')
    const t = gsap.timeline({ defaults: { ease: 'power2.inOut' }, onComplete: () => setPhase('open') })
    tl.current = t
    const flapEl = flap.current!
    t.to(veil.current, { opacity: 1, duration: 1.1 }, 0)
      .to(copy.current, { opacity: 0, y: -14, duration: 0.7 }, 0)
      .to(env.current, { y: () => (window.innerWidth < 700 ? 40 : 0), scale: () => (window.innerWidth < 700 ? 1.12 : 1.3), duration: 1.3 }, 0.1)
      // the seal trembles, then breaks in two
      .to(seal.current, { x: '+=2', yoyo: true, repeat: 7, duration: 0.05, ease: 'none' }, 1.3)
      .set(seal.current, { opacity: 0 }, 1.75)
      .set([halfL.current, halfR.current], { opacity: 1 }, 1.75)
      .to(halfL.current, { x: -26, y: 34, rotate: -24, opacity: 0, duration: 0.9, ease: 'power2.out' }, 1.75)
      .to(halfR.current, { x: 24, y: 40, rotate: 20, opacity: 0, duration: 0.9, ease: 'power2.out' }, 1.75)
      // flap opens
      .to(flapEl, { rotateX: -180, duration: 0.9, onUpdate() { if (this.progress() > 0.5) flapEl.style.zIndex = '1' } }, 2.05)
      // letter slides up
      .to(inner.current, { y: '-62%', duration: 1.0 }, 2.9)
      // letter unfolds into the big sheet
      .to(env.current, { y: 140, opacity: 0, duration: 1.0 }, 3.7)
      .fromTo(sheet.current, { opacity: 0, scaleY: 0.32, y: 40 }, { opacity: 1, scaleY: 1, y: 0, duration: 1.2, ease: 'power3.out', pointerEvents: 'auto' }, 3.7)
      .fromTo('.sheet-line', { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.55 }, 4.6)
      .fromTo('.sheet-cta', { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.8 }, 4.6 + LETTER.length * 0.55 + 0.2)
  }

  const skip = () => {
    tl.current?.kill()
    nav('/room')
  }

  return (
    <div className="landing" ref={root} data-phase={phase}>
      <div className="stage" aria-hidden="true">
        <div className="l-window">
          <SceneCanvas className="l-window-scene" seed="landing" skyline="hills" />
          <i className="l-mullion v" />
          <i className="l-mullion h" />
          <i className="l-sill" />
        </div>
        <i className="l-curtain left" />
        <i className="l-curtain right" />
        <i className="l-beam" />
        <i className="l-desk" />
        <span className="l-cup">
          <i />
        </span>
        <span className="l-mote m1" />
        <span className="l-mote m2" />
        <span className="l-mote m3" />
        <span className="l-mote m4" />
        <span className="l-mote m5" />
      </div>

      <div className="env-wrap">
        <div className="env" ref={env}>
          <div className="env-back" />
          <div className="env-inner" ref={inner}>
            <div className="env-letter">
              <span />
              <span />
              <span />
            </div>
          </div>
          <svg className="env-front" viewBox="0 0 400 270" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 0 L200 150 L0 270Z" fill="#e4d4bf" />
            <path d="M400 0 L200 150 L400 270Z" fill="#e0cfb8" />
            <path d="M0 270 L200 120 L400 270Z" fill="#ead9c3" />
            <path d="M0 270 L200 120 L400 270" fill="none" stroke="#49382f" strokeOpacity=".12" />
          </svg>
          <div className="env-flap" ref={flap} />
          <p className="env-to hand">To the person you’re becoming.</p>
          <Stamp className="env-stamp" width={52} />
          <Postmark className="env-postmark" size={78} text="SOMEDAY · DELIVERED" date={shortDateUpper(new Date())} />
          <button className="env-seal" ref={seal} onClick={open} aria-label="Break the seal and open your letter" disabled={phase !== 'idle'}>
            <WaxSeal size={78} />
          </button>
          <div className="seal-half l" ref={halfL}>
            <WaxSeal size={78} />
          </div>
          <div className="seal-half r" ref={halfR}>
            <WaxSeal size={78} />
          </div>
        </div>
      </div>

      <div className="l-veil" ref={veil} />

      {cloudConfigured && (
        <button className="btn quiet l-signin" onClick={() => nav('/login')}>
          {getSession() ? 'Your account' : 'Sign in'}
        </button>
      )}

      <div className="l-copy" ref={copy}>
        <h1 className="display">
          Dear tomorrow,
          <em>I hope we become everything we dream of.</em>
        </h1>
        <div className="l-actions">
          <button className="btn rose" onClick={open} disabled={!ready || phase !== 'idle'}>
            Open your letter
          </button>
          <button className="btn quiet" onClick={skip}>
            Skip to the room
          </button>
        </div>
      </div>

      <div className="sheet" ref={sheet} role="region" aria-label="A letter to you" style={{ opacity: 0, pointerEvents: 'none' }}>
        <div className="sheet-paper paper paper-ruled">
          <p className="eyebrow">For the life you’re still becoming</p>
          <h2 className="display sheet-title">Dear you,</h2>
          {LETTER.map((l, i) => (
            <p key={i} className="sheet-line serif">
              {l}
            </p>
          ))}
          <p className="sheet-line hand sheet-sign">— Tomorrow</p>
          <div className="sheet-cta">
            <button className="btn rose" onClick={() => nav(ctaTarget)} tabIndex={phase === 'open' ? 0 : -1}>
              Make yourself at home
            </button>
            <button className="btn quiet" onClick={skip} tabIndex={phase === 'open' ? 0 : -1}>
              Skip
            </button>
          </div>
        </div>
      </div>

      <SiteLinks className="on-landing" />
    </div>
  )
}
