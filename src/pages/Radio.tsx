import { useEffect, useRef, useState } from 'react'
import { Invite, Page } from '../components/Shell'
import { LAYERS, Mixer, STATIONS, ZERO, type LayerId, type Levels } from '../lib/audio'
import { markActivity, useStore } from '../lib/db'
import { useApp } from '../lib/app'
import { buildScript, playHost, stopHost } from '../lib/host'
import type { DiaryEntry } from '../lib/types'

const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

export default function Radio() {
  const { profile, hour } = useApp()
  const { items: diary } = useStore<DiaryEntry>('diary')
  const [talking, setTalking] = useState(false)
  const [lines, setLines] = useState<string[]>([])
  const [speakMsg, setSpeakMsg] = useState('')
  useEffect(() => () => stopHost(), [])
  const hear = async () => {
    setSpeakMsg('')
    setLines([])
    setTalking(true)
    try {
      const { CLIPS, TEXTS } = await import('../content/hostClips')
      const last = [...diary].filter((e) => e.feelings?.length).sort((a, b) => b.createdAt - a.createdAt)[0]
      const ids = buildScript({ hour, hasDreams: !!profile?.dreams.some((d) => d.trim()), lastFeelings: last?.feelings })
      const r = await playHost(ids, CLIPS, (id) => setLines((l) => [...l, TEXTS[id]]))
      if (r === 'blocked') setSpeakMsg('The phone would not start sound. Turn the volume up, switch the silent switch off, and press the button again. Some in-app viewers block sound; Chrome or Safari usually allow it.')
      if (r === 'error') setSpeakMsg('That recording could not play on this browser.')
    } catch {
      setSpeakMsg('The host recordings could not load.')
    }
    setTalking(false)
  }
  const mixer = useRef<Mixer | null>(null)
  const [on, setOn] = useState(false)
  const [levels, setLevels] = useState<Levels>({ ...ZERO })
  const [station, setStation] = useState<string>('')
  const [mode, setMode] = useState<'focus' | 'break'>('focus')
  const [mins, setMins] = useState(25)
  const [left, setLeft] = useState(25 * 60)
  const [running, setRunning] = useState(false)
  const [err, setErr] = useState('')

  useEffect(() => () => void mixer.current?.stop(), [])

  const turnOn = async () => {
    try {
      mixer.current ??= new Mixer()
      await mixer.current.start()
      setOn(true)
      applyStation('study')
    } catch {
      setErr('No sound could start. Turn the volume up, switch the phone’s silent switch off, and check the tab is not muted. Some in-app viewers block audio; Chrome or Safari usually allow it.')
    }
  }
  const turnOff = async () => {
    await mixer.current?.stop()
    mixer.current = null
    setOn(false)
    setRunning(false)
    setLevels({ ...ZERO })
    setStation('')
  }
  const applyStation = (id: string) => {
    const s = STATIONS.find((x) => x.id === id)
    if (!s) return
    const l = { ...ZERO, ...s.levels }
    setLevels(l)
    setStation(id)
    mixer.current?.setAll(l)
  }
  const setLayer = (id: LayerId, v: number) => {
    setLevels((l) => ({ ...l, [id]: v }))
    setStation('')
    mixer.current?.setLevel(id, v)
  }

  useEffect(() => {
    if (!running) return
    const t = window.setInterval(() => {
      setLeft((s) => {
        if (s > 1) return s - 1
        mixer.current?.chime()
        if (mode === 'focus') {
          void markActivity('focus')
          setMode('break')
          return 5 * 60
        }
        setMode('focus')
        return mins * 60
      })
    }, 1000)
    return () => clearInterval(t)
  }, [running, mode, mins])

  return (
    <Page>
      <p className="eyebrow">Tomorrow FM</p>
      <h1 className="display page-title">A radio that plays the room you want.</h1>
      <p className="lede">Soft sounds, made live in your browser. No tracks, no streaming, no data. It stays silent until you switch it on. You can also ask your host to say a few words.</p>

      <div className="radio-box paper">
        <div className="row" style={{ alignItems: 'center' }}>
          <button className={'btn ' + (on ? 'line' : 'rose')} onClick={() => void (on ? turnOff() : turnOn())}>
            {on ? 'Turn it off' : 'Turn on the radio'}
          </button>
          {on && <span className="note">On air{station ? `: ${STATIONS.find((s) => s.id === station)?.name}` : ''}</span>}
        </div>
        {err && <p role="alert" className="note" style={{ color: 'var(--rose)' }}>{err}</p>}

        <h2 className="eyebrow" style={{ marginTop: '1.4rem' }}>Stations</h2>
        <div className="chips">
          {STATIONS.map((s) => (
            <button key={s.id} className={'chip' + (station === s.id ? ' on' : '')} disabled={!on} onClick={() => applyStation(s.id)} aria-pressed={station === s.id}>
              {s.name} <small className="muted">· {s.note}</small>
            </button>
          ))}
        </div>

        <h2 className="eyebrow" style={{ marginTop: '1.4rem' }}>Mixer</h2>
        <div className="mixer">
          {LAYERS.map((l) => (
            <label key={l.id} className="slider">
              <span>{l.label}</span>
              <input type="range" min={0} max={1} step={0.01} value={levels[l.id]} disabled={!on} onChange={(e) => setLayer(l.id, Number(e.target.value))} aria-label={l.label + ' volume'} />
            </label>
          ))}
        </div>
      </div>

      <div className="radio-box paper">
        <h2 className="eyebrow">Your host</h2>
        <p className="note" style={{ marginTop: 0 }}>A calm recorded voice with a few words for your day, picked by the time of day and how you last felt. It only plays when you press the button.</p>
        <div className="row" style={{ alignItems: 'center' }}>
          <button className={'btn ' + (talking ? 'line' : 'rose')} onClick={() => void (talking ? (stopHost(), setTalking(false)) : hear())}>
            {talking ? 'Stop' : 'Hear your host'}
          </button>
        </div>
        {speakMsg && <p className="note" role="alert" style={{ color: 'var(--rose)' }}>{speakMsg}</p>}
        {lines.length > 0 && <p className="hand" style={{ fontSize: '1.35rem', lineHeight: 1.3 }}>{lines.join(' ')}</p>}
        {lines.length > 0 && profile && <p className="note">For {profile.name}{profile.dreams[0] ? `, who wants: ${profile.dreams[0]}` : ''}.</p>}
      </div>

      <div className="radio-box paper tilt" style={{ '--r': '0.6deg' } as React.CSSProperties}>
        <h2 className="eyebrow">Focus hour</h2>
        <p className="display" style={{ fontSize: '3.4rem', margin: '0.2rem 0' }} aria-live="off">
          {fmt(left)}
        </p>
        <p className="note">{mode === 'focus' ? 'Work, gently.' : 'Break: stand up, look out of a window.'}</p>
        <div className="row">
          <button className="btn rose" onClick={() => setRunning((r) => !r)}>{running ? 'Pause' : 'Start'}</button>
          <button className="btn quiet" onClick={() => { setRunning(false); setMode('focus'); setLeft(mins * 60) }}>Reset</button>
          {[15, 25, 50].map((m) => (
            <button key={m} className={'chip' + (mins === m ? ' on' : '')} onClick={() => { setMins(m); setMode('focus'); setLeft(m * 60); setRunning(false) }}>
              {m} min
            </button>
          ))}
        </div>
        <p className="note">A soft chime plays when the timer ends if the radio is on. When you turn the radio on you should hear one soft chime straight away. If you do not, the phone or viewer is holding sound back.</p>
      </div>
      <Invite line="Study, write and plan inside your own room." />
    </Page>
  )
}
