import { useEffect, useRef, useState } from 'react'
import { Invite, Page } from '../components/Shell'
import { CAMERA_PROMPTS, FILTERS, type FilterId } from '../content/prompts'
import { useApp } from '../lib/app'
import { dbDelete, dbPut, markActivity, useStore } from '../lib/db'
import { pinToBoard } from '../lib/boardPin'
import { dayKey } from '../lib/dates'
import { canvasToBlob, compressImage, downloadBlob, loadImage, MAX_UPLOAD_BYTES } from '../lib/image'
import { hash, uid } from '../lib/rng'
import type { Memory } from '../lib/types'

/** Proof of Becoming: a camera that stores photos on this device only. The video stream never leaves the page. */
export default function Camera() {
  const { toast } = useApp()
  const { items } = useStore<Memory>('memories')
  const video = useRef<HTMLVideoElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const [live, setLive] = useState(false)
  const [shot, setShot] = useState<string | null>(null)
  const [filter, setFilter] = useState<FilterId>('warm')
  const [caption, setCaption] = useState('')
  const [err, setErr] = useState('')
  const prompt = CAMERA_PROMPTS[hash(dayKey()) % CAMERA_PROMPTS.length]

  const stop = () => {
    stream.current?.getTracks().forEach((t) => t.stop())
    stream.current = null
    setLive(false)
  }
  useEffect(() => stop, [])

  const start = async () => {
    setErr('')
    if (!navigator.mediaDevices?.getUserMedia) return setErr('This browser has no camera access. Choose a photo instead.')
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false })
      stream.current = s
      setLive(true)
      requestAnimationFrame(() => {
        if (video.current) {
          video.current.srcObject = s
          void video.current.play()
        }
      })
    } catch {
      setErr('Camera permission was not given. You can choose a photo from your device instead.')
    }
  }
  const snap = async () => {
    const v = video.current
    if (!v || !v.videoWidth) return
    const c = document.createElement('canvas')
    c.width = v.videoWidth
    c.height = v.videoHeight
    c.getContext('2d')!.drawImage(v, 0, 0)
    setShot(await compressImage(await canvasToBlob(c, 'image/jpeg', 0.9), 1200, 0.8))
    stop()
  }
  const choose = async (f: File | undefined) => {
    if (!f) return
    if (!f.type.startsWith('image/')) return toast('That is not a photo.')
    if (f.size > MAX_UPLOAD_BYTES) return toast('That photo is over 12 MB.')
    setShot(await compressImage(f, 1200, 0.8))
  }
  const save = async () => {
    if (!shot) return
    await dbPut('memories', { id: uid(), photo: shot, filter, caption: caption.trim(), prompt, day: dayKey(), aspiration: '', createdAt: Date.now() } satisfies Memory)
    await markActivity('memory')
    await pinToBoard(shot, caption.trim())
    setShot(null)
    setCaption('')
    toast('Added to your vision board.')
  }
  const exportPolaroid = async (m: { photo: string; filter: FilterId; caption: string }) => {
    const img = await loadImage(m.photo)
    const w = 720
    const h = 860
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const x = c.getContext('2d')!
    x.fillStyle = '#f8f3e8'
    x.fillRect(0, 0, w, h)
    x.filter = FILTERS[m.filter].css
    const side = 640
    const s = Math.max(side / img.width, side / img.height)
    x.save()
    x.beginPath()
    x.rect(40, 40, side, side)
    x.clip()
    x.drawImage(img, 40 + (side - img.width * s) / 2, 40 + (side - img.height * s) / 2, img.width * s, img.height * s)
    x.restore()
    x.filter = 'none'
    try {
      await document.fonts.load('48px Caveat')
    } catch {
      /* ok */
    }
    x.fillStyle = '#49382f'
    x.font = '52px Caveat, cursive'
    x.textAlign = 'center'
    x.fillText(m.caption || 'proof of becoming', w / 2, 790, w - 80)
    downloadBlob(await canvasToBlob(c), 'proof-of-becoming.png')
  }

  return (
    <Page>
      <p className="eyebrow">Proof of Becoming</p>
      <h1 className="display page-title">Collect evidence of the life you’re building.</h1>
      <p className="lede">Today’s prompt: <span className="hand" style={{ fontSize: '1.5rem' }}>{prompt}</span></p>

      <div className="cam-box">
        {live ? (
          <div className="cam-view">
            <video ref={video} playsInline muted aria-label="Camera preview" />
            <div className="row" style={{ justifyContent: 'center', marginTop: '0.8rem' }}>
              <button className="btn rose" onClick={() => void snap()}>Take the photo</button>
              <button className="btn quiet" onClick={stop}>Cancel</button>
            </div>
          </div>
        ) : shot ? (
          <div className="cam-result">
            <div className="polaroid big">
              <span className="ph" style={{ backgroundImage: `url(${shot})`, filter: FILTERS[filter].css }} />
              <span className="cap hand">{caption || 'a caption, if you like'}</span>
            </div>
            <div className="stack" style={{ flex: 1, minWidth: 220 }}>
              <div className="chips" role="radiogroup" aria-label="Filter">
                {(Object.keys(FILTERS) as FilterId[]).map((f) => (
                  <button key={f} role="radio" aria-checked={filter === f} className={'chip' + (filter === f ? ' on' : '')} onClick={() => setFilter(f)}>{FILTERS[f].label}</button>
                ))}
              </div>
              <label className="sr-only" htmlFor="cam-cap">Caption</label>
              <input id="cam-cap" className="field hand-field" maxLength={60} value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Write on the white border" />
              <div className="row">
                <button className="btn rose" onClick={() => void save()}>Add to my vision board</button>
                <button className="btn line" onClick={() => void exportPolaroid({ photo: shot, filter, caption })}>Download</button>
                <button className="btn quiet" onClick={() => setShot(null)}>Discard</button>
              </div>
            </div>
          </div>
        ) : (
          <div className="row">
            <button className="btn rose" onClick={() => void start()}>Open the camera</button>
            <label className="btn line" style={{ cursor: 'pointer' }}>
              Choose a photo
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => void choose(e.target.files?.[0])} />
            </label>
          </div>
        )}
        {err && <p role="alert" className="note" style={{ color: 'var(--rose)' }}>{err}</p>}
        <p className="note">The camera only turns on when you press the button. Photos are shrunk and saved in this browser, and never uploaded.</p>
      </div>

      <h2 className="eyebrow" style={{ marginTop: '2rem' }}>Memories ({items.length})</h2>
      <div className="pol-wall">
        {items.slice().sort((a, b) => b.createdAt - a.createdAt).map((m, i) => (
          <figure key={m.id} className="polaroid" style={{ transform: `rotate(${[-2, 1.5, -1, 2.4][i % 4]}deg)` }}>
            <i className="tape" />
            <span className="ph" style={{ backgroundImage: `url(${m.photo})`, filter: FILTERS[m.filter].css }} role="img" aria-label={m.caption || 'A saved memory'} />
            <figcaption className="cap hand">{m.caption || m.prompt}</figcaption>
            <div className="row pol-actions">
              <button className="btn quiet small" onClick={() => void exportPolaroid(m)}>Download</button>
              <button className="btn quiet small" onClick={() => void dbDelete('memories', m.id)}>Remove</button>
            </div>
          </figure>
        ))}
        {!items.length && <p className="note">Nothing pinned yet.</p>}
      </div>
      <Invite />
    </Page>
  )
}
