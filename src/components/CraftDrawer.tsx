import { useEffect, useMemo, useRef, useState } from 'react'
import { NOTE_COLOURS, STICKERS, TAPES, WORDS, stickerUrl, tapeUrl, wordUrl } from '../lib/craft'
import { polaroid, scenePic, SCENES } from '../lib/templates'
import { compressImage, MAX_UPLOAD_BYTES } from '../lib/image'

export type Stick =
  | { kind: 'sticker'; id: string }
  | { kind: 'tape'; id: string }
  | { kind: 'word'; text: string; k: number }
  | { kind: 'polaroid'; url: string }
  | { kind: 'note'; text: string; colour: string }

const TABS = [
  { id: 'polaroid', label: 'Polaroid' },
  { id: 'stickers', label: 'Stickers' },
  { id: 'tape', label: 'Washi tape' },
  { id: 'notes', label: 'Notes' },
  { id: 'words', label: 'Little labels' },
] as const

/** Everything you can decorate the board with. Tap to stick it down, or drag it to where you want it. */
export default function CraftDrawer({ photos, onStick, toast }: { photos: string[]; onStick: (s: Stick) => void; toast: (m: string) => void }) {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('polaroid')
  const drag = (s: Stick) => (e: React.DragEvent) => {
    e.dataTransfer.setData('application/x-dear-tomorrow', JSON.stringify(s))
    e.dataTransfer.effectAllowed = 'copy'
  }
  return (
    <section className="craft paper" aria-label="Craft drawer">
      <div className="craft-head">
        <h2 className="display" style={{ margin: 0, fontSize: '1.6rem' }}>Your craft drawer</h2>
        <p className="note" style={{ margin: 0 }}>Tap to stick, or drag onto the board. Drag a corner to resize or turn it.</p>
      </div>
      <div className="chips" role="tablist" aria-label="Craft drawer sections">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} className={'chip' + (tab === t.id ? ' on' : '')} onClick={() => setTab(t.id)}>{t.label}</button>
        ))}
      </div>

      {tab === 'polaroid' && <PolaroidMaker photos={photos} onStick={onStick} toast={toast} />}

      {tab === 'stickers' && (
        <div className="craft-grid">
          {STICKERS.map((s) => (
            <button key={s.id} className="craft-item" draggable onDragStart={drag({ kind: 'sticker', id: s.id })} onClick={() => onStick({ kind: 'sticker', id: s.id })} aria-label={`Stick a ${s.label}`}>
              <img src={stickerUrl(s.id)} alt="" draggable={false} />
            </button>
          ))}
        </div>
      )}

      {tab === 'tape' && (
        <div className="craft-grid tapes">
          {TAPES.map((t) => (
            <button key={t.id} className="craft-item" draggable onDragStart={drag({ kind: 'tape', id: t.id })} onClick={() => onStick({ kind: 'tape', id: t.id })} aria-label={`Stick ${t.label} tape`}>
              <img src={tapeUrl(t.id)} alt="" draggable={false} />
              <span className="note">{t.label}</span>
            </button>
          ))}
        </div>
      )}

      {tab === 'notes' && <NoteMaker onStick={onStick} />}

      {tab === 'words' && <WordMaker onStick={onStick} drag={drag} />}
    </section>
  )
}

function PolaroidMaker({ photos, onStick, toast }: { photos: string[]; onStick: (s: Stick) => void; toast: (m: string) => void }) {
  const [src, setSrc] = useState<string | null>(null)
  const [caption, setCaption] = useState('')
  const prev = useRef<HTMLDivElement>(null)
  // the person's own photos first, then painted scenes so there is always something to start with
  const options = useMemo(() => [...photos.slice(0, 8), ...SCENES.map((id) => scenePic(id, 400, 400, 'pol' + id))], [photos])
  const chosen = src ?? options[0]

  useEffect(() => {
    if (!chosen) return
    let live = true
    const h = window.setTimeout(() => {
      void polaroid(chosen, caption, 260).then((p) => {
        if (!live || !prev.current) return
        const i = new Image()
        i.src = p.url
        i.alt = 'Polaroid preview'
        prev.current.replaceChildren(i)
      })
    }, 120)
    return () => {
      live = false
      clearTimeout(h)
    }
  }, [chosen, caption])

  const choose = async (f: File | undefined) => {
    if (!f) return
    if (!f.type.startsWith('image/')) return toast('That is not a photo.')
    if (f.size > MAX_UPLOAD_BYTES) return toast('That photo is over 12 MB.')
    setSrc(await compressImage(f, 1000, 0.8))
  }
  const stick = async () => {
    if (!chosen) return
    const p = await polaroid(chosen, caption, 420)
    onStick({ kind: 'polaroid', url: p.url })
    setCaption('')
  }

  return (
    <div className="pol-maker">
      <div>
        <p className="field-label">1. Pick a photo</p>
        <div className="craft-grid small">
          {options.map((p, i) => (
            <button key={i} className={'craft-item' + (p === chosen ? ' on' : '')} onClick={() => setSrc(p)} aria-label={`Use photo ${i + 1}`}>
              <img src={p} alt="" draggable={false} style={{ aspectRatio: '1', objectFit: 'cover' }} />
            </button>
          ))}
          <label className="craft-item add" aria-label="Choose a photo from this device">
            <span className="hand">+ new</span>
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => { void choose(e.target.files?.[0]); e.target.value = '' }} />
          </label>
        </div>
        <label className="field-label" htmlFor="pol-cap">2. Write underneath</label>
        <input id="pol-cap" className="field hand-field" value={caption} maxLength={40} onChange={(e) => setCaption(e.target.value)} placeholder="the day I finally…" />
        <button className="btn rose" onClick={() => void stick()} disabled={!chosen}>Stick it on the board</button>
        {photos.length === 0 && <p className="note">These are painted scenes. Choose “+ new” to use your own photo.</p>}
      </div>
      <div ref={prev} className="pol-prev" aria-live="polite" />
    </div>
  )
}

function NoteMaker({ onStick }: { onStick: (s: Stick) => void }) {
  const [text, setText] = useState('')
  const [colour, setColour] = useState(NOTE_COLOURS[0].css)
  return (
    <div className="note-maker">
      <label className="field-label" htmlFor="note-text">What does it say?</label>
      <textarea id="note-text" className="field hand-field" rows={3} maxLength={120} value={text} onChange={(e) => setText(e.target.value)} placeholder="Something I’m working toward" style={{ background: colour }} />
      <div className="chips" role="radiogroup" aria-label="Paper colour">
        {NOTE_COLOURS.map((c) => (
          <button key={c.id} role="radio" aria-checked={colour === c.css} aria-label={c.id} className={'swatch' + (colour === c.css ? ' on' : '')} style={{ background: c.css }} onClick={() => setColour(c.css)} />
        ))}
      </div>
      <button className="btn rose" onClick={() => { onStick({ kind: 'note', text: text.trim() || 'Something I’m working toward', colour }); setText('') }}>Stick the note</button>
    </div>
  )
}

function WordMaker({ onStick, drag }: { onStick: (s: Stick) => void; drag: (s: Stick) => (e: React.DragEvent) => void }) {
  const [text, setText] = useState('')
  const items = useMemo(() => WORDS.map((w, k) => ({ w, k })), [])
  return (
    <div>
      <div className="craft-grid words">
        {items.map(({ w, k }) => (
          <button key={w} className="craft-item" draggable onDragStart={drag({ kind: 'word', text: w, k })} onClick={() => onStick({ kind: 'word', text: w, k })} aria-label={`Stick the label ${w}`}>
            <span className="word-chip hand">{w}</span>
          </button>
        ))}
      </div>
      <label className="field-label" htmlFor="word-text">Or write your own</label>
      <div className="row">
        <input id="word-text" className="field hand-field" value={text} maxLength={24} onChange={(e) => setText(e.target.value)} placeholder="a word for this year" style={{ flex: 1, minWidth: 0 }} />
        <button className="btn rose" disabled={!text.trim()} onClick={() => { onStick({ kind: 'word', text: text.trim(), k: Math.floor(Math.random() * 6) }); setText('') }}>Stick it</button>
      </div>
    </div>
  )
}
