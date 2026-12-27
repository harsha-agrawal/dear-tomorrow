import { useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Page } from '../components/Shell'
import { useApp } from '../lib/app'
import { dbDelete, dbPut, markActivity, useStore } from '../lib/db'
import { dayKey, longDate, parseDayKey } from '../lib/dates'
import { compressImage, MAX_UPLOAD_BYTES } from '../lib/image'
import { ABOUT, FEELING, FEELINGS, WRITING_NUDGES, analyse, type Bucket } from '../lib/mood'
import { uid } from '../lib/rng'
import { matchesFeelings } from '../lib/openWhen'
import type { DiaryEntry, Letter } from '../lib/types'

type Tab = 'write' | 'pages' | 'photos' | 'understand'
const TABS: { id: Tab; label: string }[] = [
  { id: 'write', label: 'Write' },
  { id: 'pages', label: 'Pages' },
  { id: 'photos', label: 'Photos' },
  { id: 'understand', label: 'Understand' },
]

const timeOf = (t: number) => new Date(t).toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' })

function FeelingTag({ id }: { id: string }) {
  const f = FEELING[id]
  if (!f) return null
  return (
    <span className="dy-tag">
      <i style={{ background: f.colour }} aria-hidden="true" />
      {f.label}
    </span>
  )
}

export default function Diary() {
  const { toast } = useApp()
  const { items } = useStore<DiaryEntry>('diary')
  const { items: letters } = useStore<Letter>('letters')
  const [hint, setHint] = useState<Letter | null>(null)
  const today = dayKey()
  const [params] = useSearchParams()
  const [tab, setTab] = useState<Tab>(() => (TABS.find((t) => t.id === params.get('tab'))?.id ?? 'write'))
  const [text, setText] = useState('')
  const [feelings, setFeelings] = useState<string[]>([])
  const [about, setAbout] = useState<string[]>([])
  const [photo, setPhoto] = useState<string | undefined>()
  const [editing, setEditing] = useState<DiaryEntry | null>(null)
  const [nudge, setNudge] = useState(0)
  const [askDelete, setAskDelete] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const file = useRef<HTMLInputElement>(null)

  const sorted = useMemo(() => [...items].sort((a, b) => b.createdAt - a.createdAt), [items])
  const todayPhoto = items.find((e) => e.day === today && e.photo && e.id !== editing?.id)
  const photoLocked = !!todayPhoto && (editing ? editing.day === today : true) && !photo
  const feelingNudge = feelings.length ? FEELING[feelings[feelings.length - 1]]?.nudge : null
  const hasContent = !!(text.trim() || feelings.length || photo)

  const reset = () => {
    setText('')
    setFeelings([])
    setAbout([])
    setPhoto(undefined)
    setEditing(null)
    setErr(null)
  }

  const toggle = (list: string[], set: (v: string[]) => void, id: string, max: number) => {
    if (list.includes(id)) set(list.filter((x) => x !== id))
    else if (list.length < max) set([...list, id])
  }

  const pickPhoto = async (f: File | undefined) => {
    if (!f) return
    setErr(null)
    if (!f.type.startsWith('image/')) return setErr('That does not look like a picture.')
    if (f.size > MAX_UPLOAD_BYTES) return setErr('That picture is too big. Please pick one under 12 MB.')
    try {
      setPhoto(await compressImage(f, 900, 0.75))
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'This browser could not read that picture.')
    }
    if (file.current) file.current.value = ''
  }

  const save = async () => {
    if (!hasContent) return
    const now = Date.now()
    const e: DiaryEntry = {
      id: editing?.id ?? 'e-' + uid(),
      day: editing?.day ?? today,
      prompt: editing?.prompt,
      text: text.trim(),
      createdAt: editing?.createdAt ?? now,
      updatedAt: now,
      feelings: feelings.length ? feelings : undefined,
      about: about.length ? about : undefined,
      photo,
    }
    await dbPut('diary', e)
    await markActivity('diary')
    toast(editing ? 'Page updated.' : 'Saved on this device.')
    setHint(letters.find((l) => matchesFeelings(l, e.feelings)) ?? null)
    reset()
    setTab('pages')
  }

  const edit = (e: DiaryEntry) => {
    setEditing(e)
    setText(e.text)
    setFeelings(e.feelings ?? [])
    setAbout(e.about ?? [])
    setPhoto(e.photo)
    setTab('write')
    window.scrollTo({ top: 0 })
  }

  const remove = async (id: string) => {
    await dbDelete('diary', id)
    setAskDelete(null)
    toast('Page removed.')
  }

  const insights = useMemo(() => analyse(items, today), [items, today])
  const months = useMemo(() => {
    const out: { label: string; list: DiaryEntry[] }[] = []
    for (const e of sorted) {
      const d = parseDayKey(e.day)
      const label = d.toLocaleString('en', { month: 'long', year: 'numeric' })
      const last = out[out.length - 1]
      if (last && last.label === label) last.list.push(e)
      else out.push({ label, list: [e] })
    }
    return out
  }, [sorted])
  const pics = sorted.filter((e) => e.photo)

  return (
    <Page narrow>
      <p className="eyebrow">My diary</p>
      <h1 className="display page-title">Dear diary,</h1>
      <div className="dy-tabs" role="tablist" aria-label="Diary sections">
        {TABS.map((t) => (
          <button key={t.id} role="tab" id={'tab-' + t.id} aria-selected={tab === t.id} aria-controls={'panel-' + t.id} className={'dy-tab' + (tab === t.id ? ' on' : '')} onClick={() => setTab(t.id)}>
            {t.label}
            {t.id === 'pages' && items.length ? <small>{items.length}</small> : null}
          </button>
        ))}
      </div>

      {tab === 'write' && (
        <section role="tabpanel" id="panel-write" aria-labelledby="tab-write" className="paper paper-ruled diary-sheet">
          <p className="note" style={{ margin: 0 }}>{editing ? `Editing the page from ${longDate(parseDayKey(editing.day))}` : longDate(new Date())}</p>
          <label className="sr-only" htmlFor="diary-text">Write anything</label>
          <textarea id="diary-text" className="field hand-field dy-text" rows={8} value={text} onChange={(e) => setText(e.target.value)} maxLength={8000} placeholder={WRITING_NUDGES[nudge % WRITING_NUDGES.length]} />
          <div className="dy-meta">
            <button type="button" className="dy-link" onClick={() => setNudge((n) => n + 1)}>Need something to start with?</button>
            <span className="note">{text.length}/8000</span>
          </div>

          <h2 className="dy-h">How are you feeling? <small>Pick up to three.</small></h2>
          <div className="dy-feel" role="group" aria-label="Feelings">
            {FEELINGS.map((f) => {
              const on = feelings.includes(f.id)
              return (
                <button type="button" key={f.id} aria-pressed={on} className={'dy-pill' + (on ? ' on' : '')} style={{ '--c': f.colour } as React.CSSProperties} onClick={() => toggle(feelings, setFeelings, f.id, 3)} disabled={!on && feelings.length >= 3}>
                  <i aria-hidden="true" />
                  {f.label}
                </button>
              )
            })}
          </div>
          {feelingNudge && (
            <p className="dy-nudge hand">
              {feelingNudge}{' '}
              <button type="button" className="dy-link" onClick={() => setText((t) => (t ? t : feelingNudge + '\n\n'))} disabled={!!text}>
                Start with this
              </button>
            </p>
          )}

          <h2 className="dy-h">What was it about? <small>Optional.</small></h2>
          <div className="dy-feel" role="group" aria-label="What it was about">
            {ABOUT.map((a) => {
              const on = about.includes(a)
              return (
                <button type="button" key={a} aria-pressed={on} className={'dy-pill plain' + (on ? ' on' : '')} onClick={() => toggle(about, setAbout, a, 8)}>
                  {a}
                </button>
              )
            })}
          </div>

          <h2 className="dy-h">One picture for today <small>Optional.</small></h2>
          <div className="dy-photo">
            {photo ? (
              <figure className="dy-pol">
                <img src={photo} alt="Your picture for the day" />
                <button type="button" className="dy-link" onClick={() => setPhoto(undefined)}>Remove</button>
              </figure>
            ) : (
              <>
                <input ref={file} id="dy-file" type="file" accept="image/*" hidden onChange={(e) => void pickPhoto(e.target.files?.[0])} />
                <button type="button" className="btn line small" onClick={() => file.current?.click()} disabled={photoLocked}>
                  Add a picture
                </button>
                <span className="note">{photoLocked ? 'Today’s picture is already in your diary. One a day keeps it special.' : 'Stays on this device. Nothing is uploaded.'}</span>
              </>
            )}
          </div>
          {err && <p className="note dy-err" role="alert">{err}</p>}

          <div className="row" style={{ marginTop: '1.2rem' }}>
            <button className="btn rose" onClick={() => void save()} disabled={!hasContent}>{editing ? 'Update this page' : 'Save this page'}</button>
            {editing && <button className="btn quiet" onClick={reset}>Cancel</button>}
          </div>
          <p className="note">Saved only on this device, and only when you press save. Your diary never goes on your vision board.</p>
        </section>
      )}

      {tab === 'pages' && (
        <section role="tabpanel" id="panel-pages" aria-labelledby="tab-pages">
          {hint && (
            <div className="paper scrap dy-care" role="status">
              <h2 className="serif">You left a letter for a day like this.</h2>
              <p>“{hint.title}”. Open it now if you want to hear from yourself.</p>
              <div className="row">
                <Link className="btn rose small" to={`/post-office?open=${hint.id}`}>Open the letter</Link>
                <button className="btn quiet small" onClick={() => setHint(null)}>Not now</button>
              </div>
            </div>
          )}
          {sorted.length === 0 && (
            <p className="lede">Your pages will live here. <button className="dy-link" onClick={() => setTab('write')}>Write the first one.</button></p>
          )}
          {months.map((m) => (
            <div key={m.label}>
              <h2 className="eyebrow dy-month">{m.label}</h2>
              <div className="stack">
                {m.list.map((e) => (
                  <article key={e.id} className="paper diary-past">
                    <p className="note" style={{ margin: 0 }}>{longDate(parseDayKey(e.day))} · {timeOf(e.createdAt)}</p>
                    {e.feelings?.length ? <p className="dy-tags">{e.feelings.map((f) => <FeelingTag key={f} id={f} />)}</p> : null}
                    {e.prompt ? <p className="serif" style={{ fontStyle: 'italic', margin: '0.2rem 0' }}>{e.prompt}</p> : null}
                    {e.text ? <p className="dy-body">{e.text}</p> : null}
                    {e.photo ? <img className="dy-thumb" src={e.photo} alt={`Picture from ${longDate(parseDayKey(e.day))}`} /> : null}
                    {e.about?.length ? <p className="note" style={{ margin: '0.3rem 0 0' }}>About: {e.about.join(', ').toLowerCase()}</p> : null}
                    <div className="row" style={{ marginTop: '0.6rem' }}>
                      <button className="btn quiet small" onClick={() => edit(e)}>Edit</button>
                      {askDelete === e.id ? (
                        <>
                          <button className="btn rose small" onClick={() => void remove(e.id)}>Yes, remove this page</button>
                          <button className="btn quiet small" onClick={() => setAskDelete(null)}>Keep it</button>
                        </>
                      ) : (
                        <button className="btn quiet small" onClick={() => setAskDelete(e.id)}>Delete</button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          ))}
        </section>
      )}

      {tab === 'photos' && (
        <section role="tabpanel" id="panel-photos" aria-labelledby="tab-photos">
          {pics.length === 0 ? (
            <p className="lede">One picture a day, kept next to what you wrote. Add the first from the Write tab.</p>
          ) : (
            <>
              <p className="lede">{pics.length} {pics.length === 1 ? 'picture' : 'pictures'}, one for each day you chose to keep.</p>
              <div className="dy-grid">
                {pics.map((e) => (
                  <figure key={e.id} className="dy-pol">
                    <img src={e.photo} alt={`Picture from ${longDate(parseDayKey(e.day))}`} loading="lazy" />
                    <figcaption className="hand">{longDate(parseDayKey(e.day))}</figcaption>
                  </figure>
                ))}
              </div>
            </>
          )}
        </section>
      )}

      {tab === 'understand' && (
        <section role="tabpanel" id="panel-understand" aria-labelledby="tab-understand" className="dy-insights">
          <p className="lede">A mirror made from your own pages. It notices patterns in how you write and feel. It does not diagnose anything, and it never leaves this device.</p>
          <ul className="rc-ledger" aria-label="Your diary in numbers">
            <li><span className="hand rc-big">{insights.days}</span><span>{insights.days === 1 ? 'day' : 'days'} written</span></li>
            <li><span className="hand rc-big">{insights.currentStreak}</span><span>days in a row right now</span></li>
            <li><span className="hand rc-big">{insights.longestStreak}</span><span>days in a row at your best</span></li>
            <li><span className="hand rc-big">{insights.photoDays}</span><span>{insights.photoDays === 1 ? 'picture' : 'pictures'} kept</span></li>
          </ul>

          {!insights.enough ? (
            <div className="paper scrap">
              <h2 className="serif">Patterns need a little more time.</h2>
              <p>{insights.withFeelings} of 7 pages with a feeling picked so far. After about a week of picking how you feel, this page starts to notice things, like which days run lighter and what you write on them.</p>
              <button className="btn rose" onClick={() => setTab('write')}>Write today’s page</button>
            </div>
          ) : (
            <>
              <div className="paper scrap">
                <h2 className="serif">What your diary notices</h2>
                <ul className="dy-notes">{insights.notes.map((n) => <li key={n}>{n}</li>)}</ul>
                <p className="note">Patterns, not rules. A few weeks of pages is a small sample.</p>
              </div>

              <div className="paper scrap">
                <h2 className="serif">Feelings you name</h2>
                <ul className="dy-bars" aria-label="How often you named each feeling">
                  {insights.top.slice(0, 8).map((t) => {
                    const f = FEELING[t.id]
                    return (
                      <li key={t.id}>
                        <span>{f.label}</span>
                        <i style={{ width: `${(t.n / insights.top[0].n) * 100}%`, background: f.colour }} />
                        <b>{t.n}</b>
                      </li>
                    )
                  })}
                </ul>
                {insights.pleasantShare !== null && <p className="note">{Math.round(insights.pleasantShare * 100)}% of your pages lean light, {100 - Math.round(insights.pleasantShare * 100)}% lean heavy or even.</p>}
              </div>

              <div className="paper scrap">
                <h2 className="serif">How your days run</h2>
                <MoodBars title="By day of the week" rows={insights.byWeekday.map((b) => ({ ...b, label: b.label.slice(0, 3) }))} />
                <MoodBars title="By time of day you write" rows={insights.byPart} />
                <p className="note">Taller means lighter. A faint stub means fewer than three pages, too few to say.</p>
              </div>

              {insights.byAbout.some((b) => b.n >= 3) && (
                <div className="paper scrap">
                  <h2 className="serif">What the days were about</h2>
                  <MoodBars title="From heavier to lighter" rows={insights.byAbout} />
                </div>
              )}

              {(insights.lighterWords.length > 0 || insights.harderWords.length > 0) && (
                <div className="paper scrap">
                  <h2 className="serif">Words that show up</h2>
                  {insights.lighterWords.length > 0 && (
                    <p><span className="note">More on lighter days:</span> {insights.lighterWords.map((w) => <span key={w} className="dy-word">{w}</span>)}</p>
                  )}
                  {insights.harderWords.length > 0 && (
                    <p><span className="note">More on heavier days:</span> {insights.harderWords.map((w) => <span key={w} className="dy-word">{w}</span>)}</p>
                  )}
                  <p className="note">Counted only from your own writing, on this device.</p>
                </div>
              )}
            </>
          )}

          {insights.heavyRun && (
            <div className="paper scrap dy-care" role="note">
              <h2 className="serif">Three heavy days in a row.</h2>
              <p>That is worth being gentle about. Tell someone you trust how it has been. If it keeps up, a counsellor or doctor can help. In India you can call Tele-MANAS on 14416, free, any time.</p>
            </div>
          )}
          <p className="note">This is reflection, not medical advice.</p>
        </section>
      )}
    </Page>
  )
}

function MoodBars({ title, rows }: { title: string; rows: Bucket[] }) {
  return (
    <figure className="dy-mood">
      <figcaption className="field-label">{title}</figcaption>
      <ul role="list" aria-label={title}>
        {rows.map((r) => {
          const ok = r.n >= 3 && r.avg !== null
          const h = ok ? ((r.avg! + 2) / 4) * 100 : 8
          return (
            <li key={r.label} title={ok ? `${r.label}: ${r.n} pages` : `${r.label}: not enough pages yet`}>
              <i className={ok ? '' : 'thin'} style={{ height: `${Math.max(8, h)}%` }} />
              <span>{r.label}</span>
              <span className="sr-only">{ok ? (r.avg! > 0 ? 'lighter' : r.avg! < 0 ? 'heavier' : 'even') : 'not enough pages'}</span>
            </li>
          )
        })}
      </ul>
    </figure>
  )
}
