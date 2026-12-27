import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Invite, Page } from '../components/Shell'
import { WaxSeal } from '../components/ornaments'
import { useApp } from '../lib/app'
import { dbDelete, dbPut, markActivity, useStore } from '../lib/db'
import { addDays, addYears, dayKey, daysUntil, longDate, parseDayKey } from '../lib/dates'
import { uid } from '../lib/rng'
import { MOMENTS, isReady, matchesFeelings, momentLabel } from '../lib/openWhen'
import type { DiaryEntry, Letter } from '../lib/types'

const STATIONERY: Letter['stationery'][] = ['cream', 'blue', 'rose', 'sage']

/**
 * Midnight Post Office.
 * In guest mode a letter is sealed on this device: its text is not rendered until the open date, but it is stored
 * unencrypted in IndexedDB, so it is not tamper-proof. Server-enforced sealing needs the Supabase setup in supabase/.
 */
export default function PostOffice() {
  const { toast } = useApp()
  const { items } = useStore<Letter>('letters')
  const [mode, setMode] = useState<'day' | 'when'>('day')
  const [moment, setMoment] = useState('courage')
  const [custom, setCustom] = useState('')
  const [params] = useSearchParams()
  const { items: diary } = useStore<DiaryEntry>('diary')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [sig, setSig] = useState('')
  const [paper, setPaper] = useState<Letter['stationery']>('cream')
  const [openOn, setOpenOn] = useState(dayKey(addYears(new Date(), 1)))
  const [reading, setReading] = useState<Letter | null>(null)
  const tomorrow = dayKey(addDays(new Date(), 1))
  const today = dayKey()
  const lastFeelings = [...diary].filter((e) => e.feelings?.length).sort((a, b) => b.createdAt - a.createdAt)[0]?.feelings
  const whenValue = moment === 'custom' ? custom.trim().slice(0, 50) : moment
  const kind = mode === 'when' ? 'Open when ' + (MOMENTS.find((m) => m.id === moment)?.label ?? custom.trim()) : 'A letter to future me'

  const canSeal = !!body.trim() && (mode === 'when' ? !!whenValue : openOn >= tomorrow)
  const seal = async () => {
    if (!canSeal) return
    await dbPut('letters', { id: uid(), kind, title: title.trim() || kind, body: body.trim(), stationery: paper, signature: sig.trim(), sealedOn: today, openOn: mode === 'when' ? '' : openOn, ...(mode === 'when' ? { openWhen: whenValue } : {}), openedAt: null, location: 'device', createdAt: Date.now() } satisfies Letter)
    await markActivity('letter')
    setBody('')
    setTitle('')
    toast(mode === 'when' ? 'Sealed. It waits for the moment you need it.' : 'Sealed. It will wait until ' + longDate(parseDayKey(openOn)) + '.')
  }
  const open = async (l: Letter) => {
    if (!isReady(l, dayKey())) return
    const o = l.openedAt ? l : { ...l, openedAt: Date.now() }
    if (!l.openedAt) await dbPut('letters', o)
    setReading(o)
  }
  const sorted = items.slice().sort((a, b) => (a.openOn || '9999').localeCompare(b.openOn || '9999'))
  const wanted = params.get('open')
  useEffect(() => {
    if (!wanted || reading) return
    const l = items.find((x) => x.id === wanted)
    if (l && isReady(l, dayKey())) void open(l)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted, items.length])

  return (
    <Page>
      <p className="eyebrow">Midnight Post Office</p>
      <h1 className="display page-title">Write to someone who isn’t here yet.</h1>
      <p className="lede">Seal a letter until a day you choose, or until the moment you need it. Its words stay hidden until then.</p>

      {reading ? (
        <article className={'paper paper-ruled letter-read st-' + reading.stationery}>
          <p className="eyebrow">{reading.openWhen ? momentLabel(reading) : reading.kind} · sealed {longDate(parseDayKey(reading.sealedOn))}</p>
          <h2 className="display" style={{ fontSize: '2rem' }}>{reading.title}</h2>
          <p className="serif" style={{ fontSize: '1.3rem', whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>{reading.body}</p>
          {reading.signature && <p className="hand" style={{ fontSize: '1.7rem' }}>{reading.signature}</p>}
          <div className="row">
            <button className="btn line" onClick={() => setReading(null)}>Fold it back up</button>
            {reading.openWhen && (
              <button className="btn quiet" onClick={() => void dbPut('letters', { ...reading, openedAt: null }).then(() => { setReading(null); toast('Sealed again, for next time.') })}>
                Keep it for next time
              </button>
            )}
          </div>
        </article>
      ) : (
        <div className="po-grid">
          <form className={'paper paper-ruled st-' + paper} onSubmit={(e) => { e.preventDefault(); void seal() }}>
            <p className="field-label" style={{ marginTop: 0 }}>When should it open?</p>
            <div className="chips" role="radiogroup" aria-label="When it opens">
              <button type="button" role="radio" aria-checked={mode === 'day'} className={'chip' + (mode === 'day' ? ' on' : '')} onClick={() => setMode('day')}>On a day</button>
              <button type="button" role="radio" aria-checked={mode === 'when'} className={'chip' + (mode === 'when' ? ' on' : '')} onClick={() => setMode('when')}>When I need it</button>
            </div>
            {mode === 'when' && (
              <>
                <div className="chips" role="radiogroup" aria-label="The moment">
                  {MOMENTS.map((m) => (
                    <button type="button" role="radio" aria-checked={moment === m.id} key={m.id} className={'chip' + (moment === m.id ? ' on' : '')} onClick={() => setMoment(m.id)}>Open when {m.label}</button>
                  ))}
                  <button type="button" role="radio" aria-checked={moment === 'custom'} className={'chip' + (moment === 'custom' ? ' on' : '')} onClick={() => setMoment('custom')}>Something else</button>
                </div>
                {moment === 'custom' ? (
                  <>
                    <label className="sr-only" htmlFor="po-custom">Open when</label>
                    <input id="po-custom" className="field field-sans" value={custom} maxLength={50} onChange={(e) => setCustom(e.target.value)} placeholder="Open when I get the job" />
                  </>
                ) : (
                  <p className="note">{MOMENTS.find((m) => m.id === moment)?.hint} No date. It opens when you decide.</p>
                )}
              </>
            )}
            <label className="sr-only" htmlFor="po-title">Title</label>
            <input id="po-title" className="field hand-field" value={title} maxLength={60} onChange={(e) => setTitle(e.target.value)} placeholder="Title (optional)" />
            <label className="sr-only" htmlFor="po-body">Your letter</label>
            <textarea id="po-body" className="field hand-field" rows={9} value={body} maxLength={6000} onChange={(e) => setBody(e.target.value)} placeholder="Dear future me…" />
            <label className="sr-only" htmlFor="po-sig">Signature</label>
            <input id="po-sig" className="field hand-field" value={sig} maxLength={40} onChange={(e) => setSig(e.target.value)} placeholder="Sign it (optional)" />
            <div className="row">
              {mode === 'day' && (
                <>
                  <label className="note" htmlFor="po-date">Open on</label>
                  <input id="po-date" className="field field-sans" type="date" min={tomorrow} value={openOn} onChange={(e) => setOpenOn(e.target.value)} style={{ width: 'auto' }} />
                </>
              )}
              <div className="chips" role="radiogroup" aria-label="Paper">
                {STATIONERY.map((s) => (
                  <button type="button" role="radio" aria-checked={paper === s} key={s} className={'chip' + (paper === s ? ' on' : '')} onClick={() => setPaper(s)}>{s}</button>
                ))}
              </div>
            </div>
            <button className="btn rose" type="submit" disabled={!canSeal}>
              Seal it with wax
            </button>
            <p className="note">Sealed on this device only. The date is checked against your device clock, and the text is not encrypted. Treat this as a promise to yourself, not a safe. An open-when letter has no date, so nothing stops you opening it early. The seal is your own word. Accounts with server-enforced sealing are on the roadmap.</p>
          </form>

          <div>
            <h2 className="eyebrow">In the post ({sorted.length})</h2>
            <div className="stack">
              {sorted.map((l) => {
                const ready = isReady(l, today)
                const n = l.openOn ? daysUntil(parseDayKey(l.openOn)) : 0
                const fits = matchesFeelings(l, lastFeelings)
                return (
                  <div key={l.id} className="paper envelope-card">
                    <WaxSeal size={46} letter={ready ? '✓' : 'DT'} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p className="serif" style={{ margin: 0, fontSize: '1.25rem' }}>{l.title}</p>
                      <p className="note" style={{ margin: 0 }}>{l.openWhen ? (fits ? 'Your last diary page sounds like this moment. Open it if you want to.' : l.openedAt ? 'Opened. Keep it for next time, or read it again.' : momentLabel(l) + '. No date.') : ready ? (l.openedAt ? 'Opened. Read it again any time.' : 'Ready to open.') : `Sealed for ${n} more ${n === 1 ? 'day' : 'days'}, until ${longDate(parseDayKey(l.openOn))}.`}</p>
                    </div>
                    <button className={'btn small ' + (fits ? 'rose' : 'line')} disabled={!ready} onClick={() => void open(l)}>{ready ? 'Open' : 'Sealed'}</button>
                    <button className="btn quiet small" onClick={() => void dbDelete('letters', l.id)} aria-label={`Delete ${l.title}`}>×</button>
                  </div>
                )
              })}
              {!sorted.length && <p className="note">Nothing in the post yet.</p>}
            </div>
          </div>
        </div>
      )}
      <Invite />
    </Page>
  )
}
