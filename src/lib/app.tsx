import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { getSession, onSession } from './cloud'
import { startAutoSync } from './sync'
import { dbPut, useDoc, markActivity } from './db'
import { ATMOS, atmosphereForHour, type AtmosId } from './dates'
import type { Profile, Settings, WeatherKind } from './types'

export const DEFAULT_SETTINGS: Settings = { id: 'me', weather: 'auto', quality: 'medium', sound: false, reducedMotion: null, visited: {} }

interface AppCtx {
  profile: Profile | undefined
  settings: Settings
  ready: boolean
  atmos: AtmosId
  weather: WeatherKind
  reduced: boolean
  hour: number
  saveProfile: (p: Partial<Profile>) => Promise<void>
  saveSettings: (s: Partial<Settings>) => Promise<void>
  toast: (msg: string) => void
  visit: (key: string) => Promise<boolean>
}

const Ctx = createContext<AppCtx | null>(null)

export function useApp(): AppCtx {
  const c = useContext(Ctx)
  if (!c) throw new Error('useApp outside AppProvider')
  return c
}

export function weatherForAtmos(a: AtmosId): WeatherKind {
  return a === 'rain' ? 'rain' : a === 'midnight' ? 'stars' : a === 'blue' ? 'cloud' : 'sun'
}

export function AppProvider({ children }: { children: ReactNode }) {
  const { doc: profile, ready: pr } = useDoc<Profile>('profile', 'me')
  const { doc: stored, ready: sr } = useDoc<Settings>('settings', 'me')
  const settings = useMemo(() => ({ ...DEFAULT_SETTINGS, ...(stored ?? {}) }), [stored])
  const [hour, setHour] = useState(() => new Date().getHours())
  const [sysReduced, setSysReduced] = useState(() => (typeof matchMedia !== 'undefined' ? matchMedia('(prefers-reduced-motion: reduce)').matches : false))
  const [msg, setMsg] = useState<string | null>(null)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    const t = setInterval(() => setHour(new Date().getHours()), 60_000)
    return () => clearInterval(t)
  }, [])
  useEffect(() => {
    const mq = matchMedia('(prefers-reduced-motion: reduce)')
    const f = () => setSysReduced(mq.matches)
    mq.addEventListener('change', f)
    return () => mq.removeEventListener('change', f)
  }, [])

  // Cloud save, only if this site was built with a Supabase project and the person signed in.
  const signedIn = useSyncExternalStore(onSession, () => getSession()?.user.id ?? null)
  useEffect(() => (signedIn ? startAutoSync() : undefined), [signedIn])

  const chosen = profile?.atmosphere ?? 'auto'
  const atmos: AtmosId = chosen === 'auto' ? atmosphereForHour(hour) : chosen
  const weather: WeatherKind = settings.weather === 'auto' ? weatherForAtmos(atmos) : settings.weather
  const reduced = settings.reducedMotion ?? sysReduced

  // Ask the browser not to clear this site's saved diary, letters and boards when it is short of space. It may say no; nothing breaks.
  useEffect(() => {
    try {
      void navigator.storage?.persist?.()
    } catch {
      /* not available */
    }
  }, [])

  useEffect(() => {
    document.documentElement.dataset.atmos = atmos
    document.documentElement.dataset.reduce = String(reduced)
  }, [atmos, reduced])

  const toast = useCallback((m: string) => {
    setMsg(m)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setMsg(null), 3200)
  }, [])

  const saveProfile = useCallback(
    async (p: Partial<Profile>) => {
      const base: Profile = profile ?? {
        id: 'me',
        name: '',
        wake: '',
        dreams: [],
        more: [],
        leave: [],
        atmosphere: 'auto',
        meetOn: '',
        photos: [],
        createdAt: Date.now(),
      }
      await dbPut('profile', { ...base, ...p, id: 'me', updatedAt: Date.now() })
    },
    [profile],
  )
  const saveSettings = useCallback(async (s: Partial<Settings>) => dbPut('settings', { ...settings, ...s, id: 'me' }), [settings])

  /** True the first time a key is seen. Used for gentle one-time discoveries. */
  const visit = useCallback(
    async (key: string) => {
      if (settings.visited[key]) return false
      await dbPut('settings', { ...settings, visited: { ...settings.visited, [key]: Date.now() } })
      return true
    },
    [settings],
  )

  const value = useMemo<AppCtx>(
    () => ({ profile, settings, ready: pr && sr, atmos, weather, reduced, hour, saveProfile, saveSettings, toast, visit }),
    [profile, settings, pr, sr, atmos, weather, reduced, hour, saveProfile, saveSettings, toast, visit],
  )

  return (
    <Ctx.Provider value={value}>
      {children}
      {msg && (
        <div className="toast" role="status" aria-live="polite">
          {msg}
        </div>
      )}
    </Ctx.Provider>
  )
}

export { ATMOS, markActivity }
