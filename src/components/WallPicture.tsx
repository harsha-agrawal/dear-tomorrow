import { useRef, useState, type CSSProperties } from 'react'
import { useApp } from '../lib/app'
import { compressImage, MAX_UPLOAD_BYTES } from '../lib/image'

/** A picture on the wall of the room. Chosen on its own, separate from the diary. */
export default function WallPicture({ style }: { style: CSSProperties }) {
  const { profile, saveProfile, toast } = useApp()
  const [open, setOpen] = useState(false)
  const [cap, setCap] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const file = useRef<HTMLInputElement>(null)
  if (!profile) return null
  const has = !!profile.wallPhoto

  const pick = async (f: File | undefined) => {
    if (!f) return
    setErr(null)
    if (!f.type.startsWith('image/')) return setErr('That does not look like a picture.')
    if (f.size > MAX_UPLOAD_BYTES) return setErr('That picture is too big. Please pick one under 12 MB.')
    try {
      await saveProfile({ wallPhoto: await compressImage(f, 1000, 0.8) })
      toast('Hung on your wall.')
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'This browser could not read that picture.')
    }
    if (file.current) file.current.value = ''
  }

  return (
    <>
      <button type="button" className="obj wall-btn" style={style} onClick={() => { setCap(profile.wallCaption ?? ''); setErr(null); setOpen(true) }} aria-label={has ? 'Change the picture on your wall' : 'Hang a picture on your wall'}>
        <div className="wall-frame">
          {has ? <img src={profile.wallPhoto} alt={profile.wallCaption || 'A picture you hung on your wall'} /> : <span className="hand">tap to hang a picture</span>}
        </div>
        <span className="spot-tag tag-right hand" aria-hidden="true">{profile.wallCaption || (has ? 'Your picture' : 'Hang a picture')}</span>
      </button>

      {open && (
        <div className="hp-scrim" role="dialog" aria-modal="true" aria-label="Picture on your wall" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <div className="hp-card paper">
            <h2 className="serif">A picture for your wall</h2>
            <p className="note">Pick any photo you like to look at every day. It stays on this device.</p>
            {has && <img className="wall-prev" src={profile.wallPhoto} alt="Current wall picture" />}
            <input ref={file} id="wall-file" type="file" accept="image/*" hidden onChange={(e) => void pick(e.target.files?.[0])} />
            <div className="hp-row">
              <button type="button" className="btn rose" onClick={() => file.current?.click()}>{has ? 'Choose a different picture' : 'Choose a picture'}</button>
              {has && <button type="button" className="btn ghost" onClick={() => void saveProfile({ wallPhoto: undefined, wallCaption: undefined })}>Take it down</button>}
            </div>
            {has && (
              <>
                <label htmlFor="wall-cap">A few words under it (optional)</label>
                <input id="wall-cap" value={cap} maxLength={40} onChange={(e) => setCap(e.target.value)} onBlur={() => void saveProfile({ wallCaption: cap.trim() || undefined })} placeholder="Summer, 2026" />
              </>
            )}
            {err && <p className="note hp-err" role="alert">{err}</p>}
            <div className="hp-row">
              <button type="button" className="btn" onClick={() => { void saveProfile({ wallCaption: cap.trim() || undefined }); setOpen(false) }}>Done</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
