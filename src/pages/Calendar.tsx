import { useMemo, useState } from 'react'
import { Invite, Page } from '../components/Shell'
import { useApp } from '../lib/app'
import { dbDelete, dbPut, markActivity, useStore } from '../lib/db'
import { dayKey, longDate, monthName, parseDayKey } from '../lib/dates'
import { uid } from '../lib/rng'
import type { Intention } from '../lib/types'

export default function Calendar() {
  const { profile } = useApp()
  const { items } = useStore<Intention>('intentions')
  const now = new Date()
  const [y, setY] = useState(now.getFullYear())
  const [m, setM] = useState(now.getMonth())
  const [sel, setSel] = useState(dayKey(now))
  const [text, setText] = useState('')
  const [kind, setKind] = useState<Intention['kind']>('intention')

  const cells = useMemo(() => {
    const first = new Date(y, m, 1)
    const lead = first.getDay()
    const n = new Date(y, m + 1, 0).getDate()
    return [...Array(lead).fill(null), ...Array.from({ length: n }, (_, i) => dayKey(new Date(y, m, i + 1)))] as (string | null)[]
  }, [y, m])
  const by = useMemo(() => {
    const o: Record<string, Intention[]> = {}
    for (const i of items) (o[i.day] ??= []).push(i)
    return o
  }, [items])
  const go = (d: number) => {
    const t = new Date(y, m + d, 1)
    setY(t.getFullYear())
    setM(t.getMonth())
  }
  const add = async () => {
    if (!text.trim()) return
    await dbPut('intentions', { id: uid(), day: sel, text: text.trim(), kind, done: false, createdAt: Date.now() } satisfies Intention)
    setText('')
  }
  const toggle = async (i: Intention) => {
    await dbPut('intentions', { ...i, done: !i.done })
    if (!i.done) await markActivity('intention')
  }
  const today = dayKey(now)

  return (
    <Page>
      <p className="eyebrow">Calendar</p>
      <h1 className="display page-title">Small promises, on real days.</h1>
      <div className="cal-grid-wrap">
        <div className="paper cal-month">
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <button className="btn quiet small" onClick={() => go(-1)} aria-label="Previous month">‹</button>
            <h2 className="display" style={{ margin: 0, fontSize: '1.8rem' }}>{monthName(m)} {y}</h2>
            <button className="btn quiet small" onClick={() => go(1)} aria-label="Next month">›</button>
          </div>
          <div className="cal-days" role="grid" aria-label={`${monthName(m)} ${y}`}>
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
              <span key={i} className="cal-dow" role="columnheader">{d}</span>
            ))}
            {cells.map((k, i) =>
              k ? (
                <button key={k} role="gridcell" className={'cal-day' + (k === sel ? ' sel' : '') + (k === today ? ' today' : '') + (profile?.meetOn === k ? ' meet' : '')} onClick={() => setSel(k)} aria-label={longDate(parseDayKey(k)) + (by[k] ? `, ${by[k].length} items` : '') + (profile?.meetOn === k ? ', the day you meet your future self' : '')} aria-pressed={k === sel}>
                  {Number(k.slice(8))}
                  {by[k] && <i className="dot" />}
                </button>
              ) : (
                <span key={'e' + i} />
              ),
            )}
          </div>
        </div>

        <div className="paper paper-ruled cal-day-panel">
          <h2 className="hand" style={{ fontSize: '1.7rem', margin: 0 }}>{longDate(parseDayKey(sel))}</h2>
          {profile?.meetOn === sel && <p className="note">The day you meet your future self.</p>}
          <ul className="todo">
            {(by[sel] ?? []).map((i) => (
              <li key={i.id}>
                <label>
                  <input type="checkbox" checked={i.done} onChange={() => void toggle(i)} />
                  <span className={i.done ? 'done' : ''}>{i.kind === 'milestone' ? '★ ' : ''}{i.text}</span>
                </label>
                <button className="btn quiet small" onClick={() => void dbDelete('intentions', i.id)} aria-label={`Delete ${i.text}`}>×</button>
              </li>
            ))}
            {!(by[sel] ?? []).length && <li className="note">Nothing here yet.</li>}
          </ul>
          <form onSubmit={(e) => { e.preventDefault(); void add() }}>
            <label className="sr-only" htmlFor="cal-text">New intention or milestone</label>
            <input id="cal-text" className="field hand-field" value={text} maxLength={120} onChange={(e) => setText(e.target.value)} placeholder="Something to do, or a milestone to celebrate" />
            <div className="row">
              <button type="button" className={'chip' + (kind === 'intention' ? ' on' : '')} onClick={() => setKind('intention')}>Intention</button>
              <button type="button" className={'chip' + (kind === 'milestone' ? ' on' : '')} onClick={() => setKind('milestone')}>Milestone</button>
              <button className="btn rose" type="submit" disabled={!text.trim()}>Add</button>
            </div>
          </form>
        </div>
      </div>
      <Invite />
    </Page>
  )
}
