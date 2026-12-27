import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../lib/app'
import { addDays, addYears, dayKey, daysUntil, longDate, parseDayKey } from '../lib/dates'
import { compressImage, MAX_UPLOAD_BYTES } from '../lib/image'
import { dbPut, markActivity } from '../lib/db'
import { INTERESTS, type Letter, type SavedReceipt } from '../lib/types'
import { buildTemplate, TEMPLATES } from '../lib/templates'
import { drawFront, makePostcard } from '../lib/postcardDraw'
import { drawReceipt } from '../lib/receiptDraw'
import { encodeGift, GIFT_MAX_BODY } from '../lib/gift'
import { uid } from '../lib/rng'
import { WaxSeal } from '../components/ornaments'
import { Page } from '../components/Shell'

const STEPS = [
  { id: 'you', label: 'You' },
  { id: 'board', label: 'Your board' },
  { id: 'letter', label: 'Your letter' },
  { id: 'year', label: 'A year later' },
] as const

const PLACEHOLDERS = ['Publish something I made', 'Learn to swim properly', 'Live near the sea']

/**
 * One guided path: say who you are, pick a vision board, write to your future self, then scrub through the time
 * until it opens and see exactly what arrives. Nothing is saved until the last button.
 */
export default function Onboarding() {
  const nav = useNavigate()
  const { profile, saveProfile, toast } = useApp()
  const [i, setI] = useState(0)
  const [name, setName] = useState(profile?.name ?? '')
  const [dreams, setDreams] = useState<string[]>(profile?.dreams?.length ? [...profile.dreams, '', '', ''].slice(0, 3) : ['', '', ''])
  const [more, setMore] = useState<string[]>(profile?.more ?? [])
  const [photos, setPhotos] = useState<string[]>(profile?.photos ?? [])
  const tpl = 'cork'
  const [body, setBody] = useState('')
  const [years, setYears] = useState(1)
  const [busy, setBusy] = useState(false)
  const [saving, setSaving] = useState(false)
  const step = STEPS[i].id

  const cleanDreams = useMemo(() => dreams.map((d) => d.trim()).filter(Boolean), [dreams])
  const who = name.trim() || 'friend'
  const openOn = dayKey(addYears(new Date(), years))
  const toggle = (v: string) => setMore((a) => (a.includes(v) ? a.filter((x) => x !== v) : [...a, v]))

  const addPhotos = async (files: FileList | null) => {
    if (!files) return
    setBusy(true)
    try {
      const out: string[] = []
      for (const f of Array.from(files).slice(0, 4 - photos.length)) {
        if (!f.type.startsWith('image/')) continue
        if (f.size > MAX_UPLOAD_BYTES) {
          toast('That photo is over 12 MB. Try a smaller one.')
          continue
        }
        out.push(await compressImage(f, 900, 0.78))
      }
      setPhotos((p) => [...p, ...out].slice(0, 4))
    } catch {
      toast('That file could not be read as a photo.')
    } finally {
      setBusy(false)
    }
  }

  const canNext = step === 'you' ? name.trim().length > 0 && cleanDreams.length > 0 : step === 'letter' ? body.trim().length > 0 : true

  return (
    <Page narrow>
      <ol className="steps" aria-label="Your progress">
        {STEPS.map((s, k) => (
          <li key={s.id} className={k === i ? 'now' : k < i ? 'done' : ''} aria-current={k === i ? 'step' : undefined}>
            {s.label}
          </li>
        ))}
      </ol>

      <form
        className="scrap paper"
        onSubmit={(e) => {
          e.preventDefault()
          if (canNext && step !== 'year') setI(i + 1)
        }}
      >
        <i className="tape" style={{ left: '12%', top: -12 }} />
        <i className="tape sage" style={{ right: '10%', top: -10, transform: 'rotate(6deg)' }} />

        {step === 'you' && (
          <>
            <h1 className="display page-title">Start with a few true things.</h1>
            <p className="lede">Two minutes. Everything you type becomes your vision board and your letter. Nothing leaves this device.</p>
            <label className="field-label" htmlFor="ob-name">What should tomorrow call you?</label>
            <input id="ob-name" className="field hand-field" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="A name or nickname" autoFocus autoComplete="given-name" />
            <p className="field-label" id="dreams-l">Three things you want (at least one)</p>
            {dreams.map((d, k) => (
              <div key={k}>
                <label className="sr-only" htmlFor={'ob-d' + k}>Thing you want {k + 1}</label>
                <input id={'ob-d' + k} className="field hand-field" value={d} maxLength={90} onChange={(e) => setDreams(dreams.map((x, j) => (j === k ? e.target.value : x)))} placeholder={PLACEHOLDERS[k]} />
              </div>
            ))}
            <p className="field-label">What do you want more of? (optional)</p>
            <div className="chips" role="group" aria-label="More of">
              {INTERESTS.map((x) => (
                <button type="button" key={x.id} className={'chip' + (more.includes(x.id) ? ' on' : '')} aria-pressed={more.includes(x.id)} onClick={() => toggle(x.id)}>
                  {x.label}
                </button>
              ))}
            </div>
            <p className="field-label">Photos for your board (optional, up to four)</p>
            <div className="ob-photos">
              {photos.map((p, k) => (
                <button type="button" key={k} className="polaroid tiny" style={{ transform: `rotate(${[-3, 2, -1.5, 3][k]}deg)` }} onClick={() => setPhotos(photos.filter((_, j) => j !== k))} aria-label={`Remove photo ${k + 1}`}>
                  <span className="ph" style={{ backgroundImage: `url(${p})` }} />
                  <span className="cap hand">remove</span>
                </button>
              ))}
              {photos.length < 4 && (
                <label className="btn line small" style={{ cursor: 'pointer' }}>
                  {busy ? 'Reading…' : 'Choose photos'}
                  <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => void addPhotos(e.target.files)} />
                </label>
              )}
            </div>
            <p className="note">Without photos, the board uses painted scenes. You can swap them later.</p>
          </>
        )}

        {step === 'board' && <BoardStep who={who} dreams={cleanDreams} photos={photos} />}

        {step === 'letter' && <LetterStep who={who} dreams={cleanDreams} body={body} setBody={setBody} years={years} setYears={setYears} />}

        {step === 'year' && (
          <YearStep
            who={who}
            body={body}
            openOn={openOn}
            dreams={cleanDreams}
            more={more}
            saving={saving}
            onSeal={async (boardDoc) => {
              setSaving(true)
              try {
                const today = dayKey()
                await saveProfile({ name: who, dreams: cleanDreams, more, photos, wake: '', leave: [], atmosphere: 'auto', meetOn: openOn })
                await dbPut('boards', boardDoc)
                await dbPut('letters', { id: uid(), kind: 'A letter to future me', title: `For ${longDate(parseDayKey(openOn))}`, body: body.trim(), stationery: 'cream', signature: who, sealedOn: today, openOn, openedAt: null, location: 'device', createdAt: Date.now() } satisfies Letter)
                await markActivity('letter')
                await markActivity('board')
                toast('Sealed. Your letter waits until ' + longDate(parseDayKey(openOn)) + '.')
                nav('/room')
              } catch {
                toast('Could not save on this device. Is storage blocked in your browser?')
                setSaving(false)
              }
            }}
            tpl={tpl}
            photos={photos}
          />
        )}

        <div className="ob-nav">
          <button type="button" className="btn quiet" onClick={() => (i === 0 ? nav('/') : setI(i - 1))}>
            Back
          </button>
          {step !== 'year' && (
            <button type="submit" className="btn rose" disabled={!canNext}>
              {step === 'letter' ? 'Show me a year from now' : 'Next'}
            </button>
          )}
        </div>
      </form>
    </Page>
  )
}

/* ---------------------------------------------------------------- board */

function BoardStep({ who, dreams, photos }: { who: string; dreams: string[]; photos: string[] }) {
  const [thumbs, setThumbs] = useState<Record<string, string>>({})
  const key = who + '|' + dreams.join('|') + '|' + photos.length
  useEffect(() => {
    let live = true
    setThumbs({})
    void (async () => {
      for (const t of TEMPLATES) {
        const b = await buildTemplate(t.id, { title: `${who}, a year from now`, dreams, photos })
        if (!live) return
        setThumbs((m) => ({ ...m, [t.id]: b.thumb }))
      }
    })()
    return () => {
      live = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return (
    <>
      <h1 className="display page-title">Here is your vision board.</h1>
      <p className="lede">It is already pinned with your words. After this you can move anything and add photos, stickers and notes.</p>
      <div className="tpl-grid one">
        {TEMPLATES.map((t) => (
          <div key={t.id} className="tpl on">
            <span className="tpl-img" style={{ background: t.background }}>
              {thumbs[t.id] ? <img src={thumbs[t.id]} alt="Your cork vision board with your words" /> : <span className="note">Pinning…</span>}
            </span>
          </div>
        ))}
      </div>
    </>
  )
}

/* --------------------------------------------------------------- letter */

function LetterStep({ who, dreams, body, setBody, years, setYears }: { who: string; dreams: string[]; body: string; setBody: (s: string) => void; years: number; setYears: (n: number) => void }) {
  const list = dreams.length > 1 ? dreams.slice(0, -1).join(', ') + ' and ' + dreams[dreams.length - 1] : dreams[0] ?? 'the things I want'
  const starters = [
    `Dear future ${who}, today I wrote down ${list}. I hope you remember how much you wanted this. `,
    `Dear future ${who}, right now I feel unsure. But I am starting anyway. By the time you read this, I hope `,
    `Dear future ${who}, here is what is true today: `,
  ]
  return (
    <>
      <h1 className="display page-title">Now write to them.</h1>
      <p className="lede">Whoever opens this has lived a year more than you. Say anything: what today feels like, what you hope, what you are afraid of.</p>
      <div className="chips" aria-label="Ways to begin">
        {['Start it for me', 'I feel unsure', 'Just today'].map((label, k) => (
          <button type="button" key={label} className="chip" onClick={() => setBody(starters[k])}>
            {label}
          </button>
        ))}
      </div>
      <label className="sr-only" htmlFor="ob-body">Your letter</label>
      <textarea id="ob-body" className="field hand-field paper-ruled" rows={9} value={body} onChange={(e) => setBody(e.target.value)} maxLength={4000} placeholder={`Dear future ${who}, `} autoFocus />
      <p className="field-label">When should it open?</p>
      <div className="chips" role="radiogroup" aria-label="Years ahead">
        {[1, 2, 3, 5].map((y) => (
          <button type="button" role="radio" aria-checked={years === y} key={y} className={'chip' + (years === y ? ' on' : '')} onClick={() => setYears(y)}>
            {y} {y === 1 ? 'year' : 'years'}
          </button>
        ))}
      </div>
      <p className="hand" style={{ fontSize: '1.6rem', margin: 0 }}>{longDate(parseDayKey(dayKey(addYears(new Date(), years))))}</p>
    </>
  )
}

/* ----------------------------------------------------------------- year */

function YearStep(props: { who: string; body: string; openOn: string; dreams: string[]; more: string[]; saving: boolean; tpl: string; photos: string[]; onSeal: (board: import('../lib/types').Board) => Promise<void> }) {
  const { who, body, openOn, dreams, more, saving, tpl, photos, onSeal } = props
  const { reduced, toast } = useApp()
  const total = Math.max(1, daysUntil(parseDayKey(openOn)))
  const [day, setDay] = useState(0)
  const [playing, setPlaying] = useState(false)
  const raf = useRef(0)
  const there = day >= total
  const when = addDays(new Date(), day)
  const interest = more[0] ?? 'travel'

  // an animated scrub from today to the opening day
  useEffect(() => {
    if (!playing) return
    const t0 = performance.now()
    const dur = 7000
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / dur)
      setDay(Math.round(p * total))
      if (p < 1) raf.current = requestAnimationFrame(tick)
      else setPlaying(false)
    }
    raf.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf.current)
  }, [playing, total])

  const play = () => {
    if (reduced) return setDay(total)
    setDay(0)
    setPlaying(true)
  }

  // the postcard that would arrive on the day being looked at
  const pcRef = useRef<HTMLDivElement>(null)
  const card = useMemo(() => makePostcard(interest, dayKey(when), who, new Date()), [interest, day, who]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    let live = true
    const h = window.setTimeout(() => {
      void drawFront(card, 0.5).then((c) => {
        if (!live || !pcRef.current) return
        c.className = 'pc-canvas'
        pcRef.current.replaceChildren(c)
      })
    }, 120)
    return () => {
      live = false
      clearTimeout(h)
    }
  }, [card])

  // the receipt for the life you listed
  const rcRef = useRef<HTMLDivElement>(null)
  const receipt: SavedReceipt = useMemo(() => ({ id: 'r-' + openOn, theme: interest, date: openOn, destination: 'A LIFE YOU BUILT', items: dreams.slice(0, 5).map((text) => ({ text, qty: 'x1' })), createdAt: Date.now() }), [dreams, interest, openOn])
  useEffect(() => {
    if (!there) return
    let live = true
    void drawReceipt(receipt, 1).then((c) => {
      if (!live || !rcRef.current) return
      c.className = 'rc-canvas'
      rcRef.current.replaceChildren(c)
    })
    return () => {
      live = false
    }
  }, [there, receipt])

  const [link, setLink] = useState('')
  const [to, setTo] = useState('')
  const makeLink = () => {
    const b = body.trim().slice(0, GIFT_MAX_BODY)
    const d = encodeGift({ v: 1, from: who, to: to.trim(), body: b, openOn })
    const base = location.origin + (import.meta.env.VITE_HASH_ROUTER ? '/#' : '') + '/gift'
    setLink(`${base}?d=${d}`)
  }
  const seal = async () => {
    const b = await buildTemplate(tpl, { title: `${who}, a year from now`, dreams, photos })
    await onSeal({ id: uid(), name: `${who}’s board`, ...b, createdAt: Date.now(), updatedAt: Date.now() })
  }

  const left = total - day
  return (
    <>
      <h1 className="display page-title">This is what happens to your letter.</h1>
      <p className="lede">Drag through the year. On {longDate(parseDayKey(openOn))} it opens, and these are the things waiting for you.</p>

      <div className="yr-bar">
        <label htmlFor="yr" className="sr-only">Days from today</label>
        <input id="yr" type="range" min={0} max={total} value={day} onChange={(e) => { setPlaying(false); setDay(Number(e.target.value)) }} aria-valuetext={longDate(when)} />
        <div className="yr-ticks" aria-hidden="true"><span>Today</span><span>{longDate(parseDayKey(openOn))}</span></div>
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
          <span className="hand" style={{ fontSize: '1.9rem' }}>{longDate(when)}</span>
          <button type="button" className="btn line small" onClick={play}>{playing ? 'Playing…' : 'Play the year'}</button>
        </div>
      </div>

      <div className="yr-stage">
        <div className={'yr-env' + (there ? ' open' : '')}>
          <WaxSeal size={86} />
          <p className="note">{there ? 'The seal breaks.' : left === total ? 'Sealed tonight.' : `${left} ${left === 1 ? 'day' : 'days'} to go. It stays shut.`}</p>
        </div>
        {there ? (
          <article className="yr-letter paper" aria-label="Your letter, as it will look when it opens">
            <p className="hand" style={{ fontSize: '1.5rem', margin: 0 }}>Dear {who},</p>
            <p style={{ whiteSpace: 'pre-wrap', fontFamily: 'var(--f-hand)', fontSize: '1.35rem', lineHeight: 1.35, margin: 0 }}>{body.trim()}</p>
            <p className="hand" style={{ fontSize: '1.4rem', margin: 0, textAlign: 'right' }}>— you, {longDate(new Date())}</p>
          </article>
        ) : (
          <div className="yr-letter paper locked" aria-label="Your letter is sealed until the open date">
            {[78, 92, 64, 88, 52].map((w, k) => <span key={k} className="bar" style={{ width: w + '%' }} />)}
            <p className="note">Your words are hidden until the day.</p>
          </div>
        )}
      </div>

      <div className="yr-extras">
        <figure>
          <div ref={pcRef} className="yr-pc" />
          <figcaption className="note">The postcard that arrives on {longDate(when)}. A new one every day.</figcaption>
        </figure>
        {there && (
          <figure>
            <div ref={rcRef} className="yr-rc" />
            <figcaption className="note">Your receipt, made from what you wrote.</figcaption>
          </figure>
        )}
      </div>

      <div className="row" style={{ justifyContent: 'center' }}>
        <button type="button" className="btn rose" disabled={saving} onClick={() => void seal()}>
          {saving ? 'Sealing…' : 'Seal it and enter my room'}
        </button>
      </div>
      <p className="note" style={{ textAlign: 'center' }}>Saved on this device. On this device the seal is a promise, not encryption, and no one is emailed on the day. Open Dear Tomorrow then.</p>

      <details className="together">
        <summary>Do this together: send a copy to someone</summary>
        <p className="note">Makes a private link with your letter inside it. They see a sealed envelope until {longDate(parseDayKey(openOn))}, then read it, and can write one back. Nothing is uploaded: the words travel in the link, so only send it to people you trust.</p>
        <label className="sr-only" htmlFor="gift-to">Their name</label>
        <input id="gift-to" className="field" value={to} onChange={(e) => setTo(e.target.value)} maxLength={40} placeholder="Their name (optional)" />
        <button type="button" className="btn line small" onClick={makeLink} disabled={!body.trim()}>Make the link</button>
        {link && (
          <>
            <label className="sr-only" htmlFor="gift-link">Link to send</label>
            <input id="gift-link" className="field field-sans" readOnly value={link} onFocus={(e) => e.currentTarget.select()} />
            <button type="button" className="btn small" onClick={() => void navigator.clipboard?.writeText(link).then(() => toast('Link copied.'), () => toast('Select the link and copy it.'))}>Copy link</button>
          </>
        )}
      </details>
    </>
  )
}
