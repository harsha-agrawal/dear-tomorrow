import { useEffect, useMemo, useState } from 'react'
import { NOTE_COLOURS, STICKERS, TAPES, WORDS, stickerUrl, tapeUrl } from '../lib/craft'
import { scenePic, SCENES } from '../lib/templates'
import { BOARD_IDEAS } from '../content/boardIdeas'

export type Stick =
  | { kind: 'sticker'; id: string }
  | { kind: 'tape'; id: string }
  | { kind: 'word'; text: string; k: number }
  | { kind: 'photo'; src: string }
  | { kind: 'note'; text: string; colour: string }

const TABS = [
  { id: 'goals', label: 'My goals' },
  { id: 'photos', label: 'Photos' },
  { id: 'notes', label: 'Words' },
  { id: 'decorate', label: 'Decorate' },
] as const

interface Props {
  goals: string[]
  onGoals: (next: string[], changed?: { from: string; to: string }) => void
  photos: string[]
  onStick: (s: Stick) => void
  onFiles: (f: FileList | null) => void
}

/** Everything you can put on the board. Tap to add it, or drag it to where you want it. */
export default function CraftDrawer({ goals, onGoals, photos, onStick, onFiles }: Props) {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('goals')
  const drag = (s: Stick) => (e: React.DragEvent) => {
    e.dataTransfer.setData('application/x-dear-tomorrow', JSON.stringify(s))
    e.dataTransfer.effectAllowed = 'copy'
  }
  const scenes = useMemo(() => SCENES.map((id) => scenePic(id, 500, 500, 'pol' + id)), [])
  const own = photos.slice(0, 12)
  const pictures = (list: string[], what: string) => (
    <div className="craft-grid small">
      {list.map((p, i) => (
        <button key={i} className="craft-item" onClick={() => onStick({ kind: 'photo', src: p })} aria-label={`Add ${what} ${i + 1}`}>
          <img src={p} alt="" draggable={false} style={{ aspectRatio: '1', objectFit: 'cover' }} />
        </button>
      ))}
    </div>
  )

  return (
    <section className="craft paper" aria-label="Add to your board">
      <div className="chips" role="tablist" aria-label="What to add">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} className={'chip' + (tab === t.id ? ' on' : '')} onClick={() => setTab(t.id)}>{t.label}</button>
        ))}
      </div>

      {tab === 'goals' && <Goals goals={goals} onGoals={onGoals} onStick={onStick} />}

      {tab === 'photos' && (
        <div className="craft-stack">
          <label className="btn rose">
            Add my photos
            <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { onFiles(e.target.files); e.target.value = '' }} />
          </label>
          <p className="bd-help">Pick several at once. Each becomes a polaroid in an empty spot. Tap it to write underneath.</p>
          {own.length > 0 && <><p className="field-label">Photos you added before</p>{pictures(own, 'your photo')}</>}
          <p className="field-label">Painted pictures</p>
          {pictures(scenes, 'painted picture')}
        </div>
      )}

      {tab === 'notes' && <Notes onStick={onStick} />}

      {tab === 'decorate' && (
        <div className="craft-stack">
          <p className="field-label">Stickers</p>
          <div className="craft-grid small">
            {STICKERS.map((s) => (
              <button key={s.id} className="craft-item" draggable onDragStart={drag({ kind: 'sticker', id: s.id })} onClick={() => onStick({ kind: 'sticker', id: s.id })} aria-label={`Stick a ${s.label}`}>
                <img src={stickerUrl(s.id)} alt="" draggable={false} />
              </button>
            ))}
          </div>
          <p className="field-label">Labels</p>
          <div className="chips">
            {WORDS.map((w, k) => (
              <button key={w} className="chip" draggable onDragStart={drag({ kind: 'word', text: w, k })} onClick={() => onStick({ kind: 'word', text: w, k })} aria-label={`Stick the label ${w}`}>{w}</button>
            ))}
          </div>
          <p className="field-label">Tape</p>
          <div className="craft-grid tapes">
            {TAPES.map((t) => (
              <button key={t.id} className="craft-item" draggable onDragStart={drag({ kind: 'tape', id: t.id })} onClick={() => onStick({ kind: 'tape', id: t.id })} aria-label={`Stick ${t.label} tape`}>
                <img src={tapeUrl(t.id)} alt="" draggable={false} />
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}

/** The person's goals. Changing one here also changes it wherever it is written on the board. */
function Goals({ goals, onGoals, onStick }: { goals: string[]; onGoals: Props['onGoals']; onStick: Props['onStick'] }) {
  const [text, setText] = useState('')
  const add = () => {
    const t = text.trim()
    if (!t) return
    onGoals([...goals, t])
    onStick({ kind: 'note', text: t, colour: NOTE_COLOURS[goals.length % NOTE_COLOURS.length].css })
    setText('')
  }
  return (
    <div className="craft-stack">
      <p className="bd-help">Change the words and the board changes too.</p>
      {goals.map((g, i) => (
        <GoalRow
          key={i}
          n={i + 1}
          goal={g}
          onChange={(to) => onGoals(goals.map((x, j) => (j === i ? to : x)), { from: g, to })}
          onRemove={() => onGoals(goals.filter((_, j) => j !== i))}
          onAdd={() => onStick({ kind: 'note', text: g, colour: NOTE_COLOURS[i % NOTE_COLOURS.length].css })}
        />
      ))}
      <form className="bd-line" onSubmit={(e) => { e.preventDefault(); add() }}>
        <input className="bd-input" aria-label="A new goal" value={text} maxLength={60} onChange={(e) => setText(e.target.value)} placeholder="Write a new goal" />
        <button className="btn rose small" disabled={!text.trim()}>Add goal</button>
      </form>
    </div>
  )
}

function GoalRow({ n, goal, onChange, onRemove, onAdd }: { n: number; goal: string; onChange: (t: string) => void; onRemove: () => void; onAdd: () => void }) {
  const [text, setText] = useState(goal)
  useEffect(() => setText(goal), [goal])
  const done = () => {
    const t = text.trim()
    if (!t) setText(goal)
    else if (t !== goal) onChange(t)
  }
  return (
    <form className="bd-line" onSubmit={(e) => { e.preventDefault(); done() }}>
      <input className="bd-input" aria-label={`Goal ${n}`} value={text} maxLength={60} onChange={(e) => setText(e.target.value)} onBlur={done} />
      <button type="button" className="btn line small" onClick={onAdd} aria-label={`Put goal ${n} on the board as a note`}>Pin it</button>
      <button type="button" className="btn quiet small" onClick={onRemove} aria-label={`Remove goal ${n} from the list`}>Remove</button>
    </form>
  )
}

function Notes({ onStick }: { onStick: (s: Stick) => void }) {
  const [text, setText] = useState('')
  const [colour, setColour] = useState(NOTE_COLOURS[0].css)
  const [cat, setCat] = useState(BOARD_IDEAS[0].id)
  const add = (t: string) => onStick({ kind: 'note', text: t, colour })
  return (
    <div className="craft-stack">
      <form className="bd-line" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { add(text.trim()); setText('') } }}>
        <input className="bd-input" aria-label="Words for a sticky note" value={text} maxLength={120} onChange={(e) => setText(e.target.value)} placeholder="Write a sticky note" style={{ background: colour }} />
        <button className="btn rose small" disabled={!text.trim()}>Add note</button>
      </form>
      <div className="chips" role="radiogroup" aria-label="Paper colour">
        {NOTE_COLOURS.map((c) => (
          <button key={c.id} type="button" role="radio" aria-checked={colour === c.css} aria-label={c.id} className={'swatch' + (colour === c.css ? ' on' : '')} style={{ background: c.css }} onClick={() => setColour(c.css)} />
        ))}
      </div>
      <p className="field-label">Need an idea? Tap one to pin it</p>
      <div className="chips">
        {BOARD_IDEAS.map((c) => (
          <button key={c.id} type="button" aria-pressed={cat === c.id} className={'chip' + (cat === c.id ? ' on' : '')} onClick={() => setCat(c.id)}>{c.label}</button>
        ))}
      </div>
      <div className="bd-ideas">
        {BOARD_IDEAS.find((c) => c.id === cat)!.ideas.map((i) => (
          <button key={i} type="button" style={{ background: colour }} onClick={() => add(i)}>{i}</button>
        ))}
      </div>
    </div>
  )
}
