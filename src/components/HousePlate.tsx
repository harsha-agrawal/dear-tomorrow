import { useEffect, useRef, useState } from 'react'
import { useApp } from '../lib/app'
import sampleUrl from '../assets/sample-song.mp3'
import { MAX_SONG_BYTES, loadSong, removeSong, saveSong, toggleSong, useSong } from '../lib/song'

export const WALLS: { id: 'warm' | 'sage' | 'rose' | 'dusk'; label: string; tones: [string, string] }[] = [
  { id: 'warm', label: 'Midnight (original)', tones: ['#252d47', '#171d31'] },
  { id: 'sage', label: 'Sage', tones: ['#72816a', '#566350'] },
  { id: 'rose', label: 'Dusty rose', tones: ['#8d625c', '#6c4743'] },
  { id: 'dusk', label: 'Dusk blue', tones: ['#55677f', '#3e4d63'] },
]

const dayN = (t: number) => Math.max(1, Math.floor((Date.now() - t) / 86_400_000) + 1)

export function houseTitle(name: string, houseName?: string) {
  const h = (houseName ?? '').trim()
  return h || (name ? `${name}'s Someday House` : 'The Someday House')
}

export default function HousePlate({ ghost = false }: { ghost?: boolean }) {
  const { profile, saveProfile, toast } = useApp()
  const song = useSong()
  const [open, setOpen] = useState(false)
  const [hn, setHn] = useState('')
  const [mo, setMo] = useState('')
  const [st, setSt] = useState('')
  const [sa, setSa] = useState('')
  const [wall, setWall] = useState<string>('warm')
  const [err, setErr] = useState<string | null>(null)
  const file = useRef<HTMLInputElement>(null)

  const hasFile = !!profile?.song?.hasFile
  useEffect(() => {
    if (hasFile) void loadSong()
  }, [hasFile])

  if (!profile) return null
  const title = houseTitle(profile.name, profile.houseName)
  const s = profile.song

  const openPanel = () => {
    setHn(profile.houseName ?? '')
    setMo(profile.motto ?? '')
    setSt(s?.title ?? '')
    setSa(s?.artist ?? '')
    setWall(profile.wall ?? 'warm')
    setErr(null)
    setOpen(true)
  }

  const save = async () => {
    const title = st.trim().slice(0, 80)
    await saveProfile({
      houseName: hn.trim().slice(0, 40),
      motto: mo.trim().slice(0, 90),
      wall: wall === 'warm' ? undefined : (wall as 'sage' | 'rose' | 'dusk'),
      song: title || hasFile ? { title, artist: sa.trim().slice(0, 60), hasFile } : undefined,
    })
    setOpen(false)
    toast('Your house is yours now.')
  }

  const pick = async (f: File | undefined) => {
    if (!f) return
    const e = await saveSong(f)
    if (e) return setErr(e)
    setErr(null)
    if (!st.trim()) setSt(f.name.replace(/\.[^.]+$/, '').slice(0, 80))
    await saveProfile({ song: { title: st.trim() || f.name.replace(/\.[^.]+$/, '').slice(0, 80), artist: sa.trim(), hasFile: true } })
  }

  /** A short original piece made for this app, so the house has a sound before anyone adds their own. */
  const useSample = async () => {
    try {
      // Inlined as a data: URI in the single-file build, a normal file URL otherwise. fetch() cannot read data: URIs inside the artifact frame, so decode those by hand.
      let bytes: Uint8Array
      if (sampleUrl.startsWith('data:')) bytes = Uint8Array.from(atob(sampleUrl.slice(sampleUrl.indexOf(',') + 1)), (c) => c.charCodeAt(0))
      else bytes = new Uint8Array(await (await fetch(sampleUrl)).arrayBuffer())
      const f = new File([bytes.buffer as ArrayBuffer], 'Late night at the desk.mp3', { type: 'audio/mpeg' })
      const e = await saveSong(f)
      if (e) return setErr(e)
      setErr(null)
      setSt('Late night at the desk')
      setSa('A sample made for Dear Tomorrow')
      await saveProfile({ song: { title: 'Late night at the desk', artist: 'A sample made for Dear Tomorrow', hasFile: true } })
      toast('Sample song added. Press play on the plate.')
    } catch {
      setErr('The sample could not be loaded in this browser.')
    }
  }

  const clear = async () => {
    await removeSong()
    await saveProfile({ song: s?.title ? { title: s.title, artist: s.artist, hasFile: false } : undefined })
  }

  return (
    <>
      <aside className={'house-plate' + (ghost ? ' ghost' : '')} aria-label="About this house" onClick={ghost ? openPanel : undefined} role={ghost ? 'button' : undefined} tabIndex={ghost ? 0 : undefined} onKeyDown={ghost ? (e) => (e.key === 'Enter' || e.key === ' ') && openPanel() : undefined}>
        <p className="hp-name serif">{title}</p>
        {profile.motto ? <p className="hp-motto hand">{profile.motto}</p> : null}
        <p className="hp-meta note">
          Day {dayN(profile.createdAt)} in this house
        </p>
        {s && (s.title || s.hasFile) ? (
          <div className="hp-song">
            {s.hasFile ? (
              <button type="button" className="hp-play" onClick={() => void toggleSong()} aria-label={song.playing ? 'Pause the house song' : 'Play the house song'}>
                {song.playing ? <i className="hp-pause" /> : <i className="hp-tri" />}
              </button>
            ) : null}
            <span className={'hp-title' + (song.playing ? ' on' : '')}>
              <small className="note">{s.hasFile ? (song.playing ? 'Playing' : 'The song of this house') : 'The song of this house'}</small>
              <span>
                {s.title}
                {s.artist ? ` · ${s.artist}` : ''}
              </span>
            </span>
          </div>
        ) : null}
        {song.error ? <p className="note hp-err">{song.error}</p> : null}
        <button type="button" className="hp-edit" onClick={openPanel}>
          Make it yours
        </button>
      </aside>

      {open ? (
        <div className="hp-scrim" role="dialog" aria-modal="true" aria-label="Make this house yours" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <form
            className="hp-card paper"
            onSubmit={(e) => {
              e.preventDefault()
              void save()
            }}
          >
            <h2 className="serif">Make it yours</h2>
            <label htmlFor="hp-name">Name of the house</label>
            <input id="hp-name" value={hn} maxLength={40} onChange={(e) => setHn(e.target.value)} placeholder={houseTitle(profile.name)} />
            <label htmlFor="hp-motto">A line over the door</label>
            <input id="hp-motto" value={mo} maxLength={90} onChange={(e) => setMo(e.target.value)} placeholder="Slow mornings, big plans." />
            <fieldset className="hp-fs">
              <legend>Wall colour</legend>
              <div className="dy-feel" role="radiogroup" aria-label="Wall colour">
                {WALLS.map((w) => (
                  <button type="button" key={w.id} role="radio" aria-checked={wall === w.id} className={'dy-pill plain' + (wall === w.id ? ' on' : '')} onClick={() => setWall(w.id)}>
                    {w.label}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset className="hp-fs">
              <legend>The song of this house</legend>
              <label htmlFor="hp-st">Title</label>
              <input id="hp-st" value={st} maxLength={80} onChange={(e) => setSt(e.target.value)} placeholder="The song that sounds like home" />
              <label htmlFor="hp-sa">Artist</label>
              <input id="hp-sa" value={sa} maxLength={60} onChange={(e) => setSa(e.target.value)} />
              <p className="note">
                To hear it here, add your own audio file (mp3, m4a, wav, up to {MAX_SONG_BYTES / 1048576} MB). It stays in this browser. It is never uploaded, never included in your backup file, and never plays until you press play.
              </p>
              <input ref={file} id="hp-file" type="file" accept="audio/*" hidden onChange={(e) => void pick(e.target.files?.[0])} />
              <div className="hp-row">
                <button type="button" className="btn ghost" onClick={() => file.current?.click()}>
                  {hasFile ? 'Choose a different file' : 'Add my audio file'}
                </button>
                <button type="button" className="btn ghost" onClick={() => void useSample()}>
                  Try the sample song
                </button>
                {hasFile ? (
                  <button type="button" className="btn ghost" onClick={() => void clear()}>
                    Remove the file
                  </button>
                ) : null}
              </div>
              {hasFile ? <p className="note">An audio file is saved on this device.</p> : <p className="note">Without a file, the title and artist are just shown as a label.</p>}
              {err ? (
                <p className="note hp-err" role="alert">
                  {err}
                </p>
              ) : null}
            </fieldset>
            <div className="hp-row">
              <button type="submit" className="btn">
                Save
              </button>
              <button type="button" className="btn ghost" onClick={() => setOpen(false)}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </>
  )
}
