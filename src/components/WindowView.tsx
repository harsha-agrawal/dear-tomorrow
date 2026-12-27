import { useState, type CSSProperties } from 'react'
import { useApp } from '../lib/app'
import SceneCanvas from './SceneCanvas'
import { ATMOS } from '../lib/dates'
import type { AtmosId } from '../lib/dates'
import type { Place, WeatherKind } from '../lib/types'

export const PLACES: { id: Place; label: string }[] = [
  { id: 'paris', label: 'Paris' },
  { id: 'town', label: 'A small town' },
  { id: 'sea', label: 'The sea' },
  { id: 'mountains', label: 'Mountains' },
  { id: 'hills', label: 'Green hills' },
]
const TIMES: { id: AtmosId | 'auto'; label: string }[] = [
  { id: 'auto', label: 'Right now' },
  { id: 'morning', label: 'Morning' },
  { id: 'golden', label: 'Golden hour' },
  { id: 'blue', label: 'Dusk' },
  { id: 'midnight', label: 'Night' },
]
const WEATHERS: { id: WeatherKind | 'auto'; label: string }[] = [
  { id: 'auto', label: 'As it comes' },
  { id: 'sun', label: 'Clear' },
  { id: 'cloud', label: 'Cloudy' },
  { id: 'rain', label: 'Rain' },
  { id: 'storm', label: 'Storm' },
  { id: 'snow', label: 'Snow' },
  { id: 'mist', label: 'Mist' },
  { id: 'autumn', label: 'Falling leaves' },
]

/** What the room's window looks out on. Read by Room; saved on the profile, on this device. */
export function useView() {
  const { profile, atmos, weather } = useApp()
  const v = profile?.view
  const time = v?.time && v.time !== 'auto' ? v.time : undefined
  const kind = v?.weather && v.weather !== 'auto' ? v.weather : undefined
  return { place: v?.place ?? 'paris', time, kind, atmos: time ?? atmos, weather: kind ?? weather }
}

export default function WindowView({ style }: { style: CSSProperties }) {
  const { profile, saveProfile } = useApp()
  const [open, setOpen] = useState(false)
  const view = useView()
  if (!profile) return null
  const v = profile.view ?? {}
  const set = (patch: Partial<NonNullable<typeof profile.view>>) => void saveProfile({ view: { ...v, ...patch } })

  const group = <T extends string>(label: string, items: { id: T; label: string }[], cur: T) => (
    <>
      <p className="field-label">{label}</p>
      <div className="chips" role="radiogroup" aria-label={label}>
        {items.map((it) => (
          <button type="button" role="radio" aria-checked={cur === it.id} key={it.id} className={'chip' + (cur === it.id ? ' on' : '')} onClick={() => set(label === 'Where' ? { place: it.id as Place } : label === 'When' ? { time: it.id as AtmosId | 'auto' } : { weather: it.id as WeatherKind | 'auto' })}>
            {it.label}
          </button>
        ))}
      </div>
    </>
  )

  return (
    <>
      <button type="button" className="spot spot-btn" style={style} onClick={() => setOpen(true)} aria-label="Change the view from your window">
        <span className="pic-label hand">Change the view</span>
      </button>
      {open && (
        <div className="hp-scrim" role="dialog" aria-modal="true" aria-label="Your window" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <div className="hp-card paper">
            <h2 className="serif">Your window</h2>
            <p className="note">Pick the place you dream of waking up in, and the sky over it.</p>
            <div className="vw-prev" aria-hidden="true">
              <SceneCanvas className="win-canvas" seed="preview" skyline={view.place} time={view.time} kind={view.kind} />
            </div>
            {group('Where', PLACES, view.place)}
            {group('When', TIMES, v.time ?? 'auto')}
            {group('Weather', WEATHERS, v.weather ?? 'auto')}
            <p className="note">{v.time && v.time !== 'auto' ? ATMOS.find((a) => a.id === v.time)?.blurb + '.' : 'The sky follows your real clock unless you pick a time.'}</p>
            <div className="hp-row">
              <button type="button" className="btn ghost" onClick={() => void saveProfile({ view: undefined })}>Back to the real sky</button>
              <button type="button" className="btn" onClick={() => setOpen(false)}>Done</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
