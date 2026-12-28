import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useApp } from '../lib/app'
import { cloudConfigured, getSession, onSession } from '../lib/cloud'
import { BrandMark } from './ornaments'
import SiteLinks from './SiteLinks'

export const NAV: { to: string; label: string; note: string }[] = [
  { to: '/room', label: 'Home', note: 'your room' },
  { to: '/diary', label: 'My diary', note: 'write, add a photo, see how you feel' },
  { to: '/board', label: 'Vision board', note: 'pin your dreams' },
  { to: '/post-office', label: 'Letters to future me', note: 'opens on the day you pick' },
  { to: '/fog', label: 'The window', note: 'write it, watch it fade' },
  { to: '/radio', label: 'Tomorrow FM', note: 'soft sound and a gentle voice' },
  { to: '/recap', label: 'Your year', note: 'a recap, and a look ahead' },
  { to: '/account', label: 'Backup and privacy', note: 'export or erase your data' },
]

export function TopBar({ onDark = false }: { onDark?: boolean }) {
  const [open, setOpen] = useState(false)
  const loc = useLocation()
  const btn = useRef<HTMLButtonElement>(null)
  const signedIn = !!useSyncExternalStore(onSession, getSession)
  useEffect(() => {
    setOpen(false)
  }, [loc.pathname])
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        btn.current?.focus()
      }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open])
  return (
    <>
      <header className={'topbar' + (onDark ? ' on-dark' : '')}>
        <Link to="/" className="brand" aria-label="Dear Tomorrow, home">
          <BrandMark />
          Dear Tomorrow
        </Link>
        <div className="topbar-end">
          {cloudConfigured && <Link to="/login" className="menu-btn signin-link">{signedIn ? 'Account' : 'Sign in'}</Link>}
          <button ref={btn} className="menu-btn" aria-expanded={open} aria-controls="index-card" onClick={() => setOpen((o) => !o)}>
            <span>Index</span>
            <span className="menu-lines" aria-hidden="true" />
          </button>
        </div>
      </header>
      {open && (
        <>
          <div className="index-scrim" onClick={() => setOpen(false)} />
          <nav id="index-card" className="index-card" aria-label="All rooms">
            <p className="eyebrow" style={{ margin: '0 0 0.6rem 0.9rem' }}>
              Index
            </p>
            {cloudConfigured && (
              <NavLink to="/login">
                {signedIn ? 'Your account' : 'Sign in or create account'}
                <small>{signedIn ? 'saved to the cloud' : 'keep your things on every device'}</small>
              </NavLink>
            )}
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to}>
                {n.label}
                <small>{n.note}</small>
              </NavLink>
            ))}
            <p className="note" style={{ margin: '0.8rem 0 0 0.9rem' }}>Version built {typeof __BUILD__ === 'string' ? __BUILD__ : 'in development'}</p>
          </nav>
        </>
      )}
    </>
  )
}

export function Page({ children, narrow = false, onDark = false }: { children: ReactNode; narrow?: boolean; onDark?: boolean }) {
  const { atmos } = useApp()
  return (
    <main className="page" data-atmos-page={atmos}>
      <TopBar onDark={onDark || atmos === 'midnight' || atmos === 'blue'} />
      <div className={'wrap' + (narrow ? ' narrow' : '')}>{children}</div>
      <SiteLinks />
    </main>
  )
}

/** A small, unobtrusive invitation shown after someone finishes a standalone experience. */
export function Invite({ line = 'Make this a little world of your own.' }: { line?: string }) {
  const { profile } = useApp()
  return (
    <aside className="invite">
      <span className="note" style={{ color: 'inherit' }}>
        {line}
      </span>
      <Link className="btn line small" to={profile ? '/room' : '/welcome'}>
        {profile ? 'Back to your room' : 'Begin'}
      </Link>
    </aside>
  )
}

export function Loading({ label = 'Opening' }: { label?: string }) {
  return (
    <div style={{ minHeight: '60svh', display: 'grid', placeItems: 'center' }} role="status">
      <span className="note">{label}…</span>
    </div>
  )
}
