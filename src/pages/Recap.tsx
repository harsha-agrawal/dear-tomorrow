import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Page } from '../components/Shell'
import { useApp } from '../lib/app'
import { useStore } from '../lib/db'
import { longDate, parseDayKey } from '../lib/dates'
import { computeRecap, sampleRecap, type Recap } from '../lib/recap'
import type { ActivityMark, Board, DiaryEntry, Letter, Memory, SavedPostcard, SavedReceipt } from '../lib/types'

const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`

function drawCard(r: Recap, who: string): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = 1080
  c.height = 1350
  const g = c.getContext('2d')!
  g.fillStyle = '#19232f'
  g.fillRect(0, 0, c.width, c.height)
  g.fillStyle = '#f5efe6'
  g.font = 'italic 84px "Cormorant Garamond", serif'
  g.fillText(`${who}, your year`, 80, 170)
  g.fillStyle = '#d9a79f'
  g.font = '44px Caveat, cursive'
  g.fillText(`${longDate(parseDayKey(r.from))} to ${longDate(parseDayKey(r.to))}${r.example ? '  (example)' : ''}`, 84, 235)
  const max = Math.max(10, ...r.months.map((m) => m.days))
  r.months.forEach((m, k) => {
    const h = (m.days / max) * 300
    g.fillStyle = '#929c83'
    g.fillRect(80 + k * 80, 620 - h, 52, h)
    g.fillStyle = '#d8c8b6'
    g.font = '22px "DM Sans", sans-serif'
    g.fillText(m.label, 80 + k * 80, 655)
  })
  const rows: [string, string][] = [
    ['days you showed up', String(r.activeDays)],
    ['longest run in a row', String(r.longestRun)],
    ['letters sealed', String(r.letters.sealed)],
    ['postcards kept', String(r.postcards)],
    ['diary pages', String(r.diary)],
    ['diary pictures kept', String(r.mood.diaryPhotos)],
  ]
  rows.forEach(([label, n], k) => {
    g.fillStyle = '#f5efe6'
    g.font = '64px Caveat, cursive'
    g.fillText(n, 80, 780 + k * 80)
    g.font = '30px "DM Sans", sans-serif'
    g.fillStyle = '#d8c8b6'
    g.fillText(label, 230, 780 + k * 80)
  })
  if (r.mood.top[0]) {
    g.fillStyle = '#d9a79f'
    g.font = '40px Caveat, cursive'
    g.fillText(`Most named feeling: ${r.mood.top[0].label.toLowerCase()}`, 80, 1240)
  }
  g.fillStyle = '#b47b74'
  g.font = 'italic 34px "Cormorant Garamond", serif'
  g.fillText('Dear Tomorrow · for the life you’re still becoming', 80, 1290)
  return c
}

export default function RecapPage() {
  const { profile, toast } = useApp()
  const marks = useStore<ActivityMark>('activity').items
  const letters = useStore<Letter>('letters').items
  const postcards = useStore<SavedPostcard>('postcards').items
  const receipts = useStore<SavedReceipt>('receipts').items
  const diary = useStore<DiaryEntry>('diary').items
  const memories = useStore<Memory>('memories').items
  const boards = useStore<Board>('boards').items
  const [example, setExample] = useState(false)
  const who = profile?.name || 'You'

  const real = useMemo(() => computeRecap({ profile, marks, letters, postcards, receipts, diary, memories, boards }), [profile, marks, letters, postcards, receipts, diary, memories, boards])
  const r = example ? sampleRecap(profile?.name ?? '', profile?.dreams ?? []) : real
  const max = Math.max(10, ...r.months.map((m) => m.days))
  const thin = !example && r.activeDays < 3

  const download = async () => {
    try {
      await Promise.all([document.fonts.load('italic 40px "Cormorant Garamond"'), document.fonts.load('40px Caveat'), document.fonts.load('20px "DM Sans"')])
    } catch {
      /* fallback fonts */
    }
    const c = drawCard(r, who)
    c.toBlob((b) => {
      if (!b) return toast('Could not make the image.')
      const a = document.createElement('a')
      a.href = URL.createObjectURL(b)
      a.download = 'my-year-dear-tomorrow.png'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 2000)
    })
  }

  const rows: [number, string][] = [
    [r.activeDays, 'days you showed up'],
    [r.longestRun, 'days in a row, at your best'],
    [r.letters.sealed, `${r.letters.sealed === 1 ? 'letter' : 'letters'} sealed (${r.letters.opened} opened, ${r.letters.waiting} still waiting)`],
    [r.diary, 'diary pages'],
    [r.mood.diaryPhotos, 'diary pictures kept'],
    [r.boards, r.boards === 1 ? 'vision board' : 'vision boards'],
  ]

  return (
    <Page>
      <p className="eyebrow">{r.example ? 'An example year, not your data' : 'Your year so far'}</p>
      <h1 className="display page-title">{r.example ? `One year from now, ${who}.` : `${who}, your year.`}</h1>
      <p className="lede">{longDate(parseDayKey(r.from))} to {longDate(parseDayKey(r.to))}. Counted only from what is saved on this device.</p>
      <div className="chips" role="radiogroup" aria-label="Which year">
        <button role="radio" aria-checked={!example} className={'chip' + (!example ? ' on' : '')} onClick={() => setExample(false)}>My year so far</button>
        <button role="radio" aria-checked={example} className={'chip' + (example ? ' on' : '')} onClick={() => setExample(true)}>Preview: a year from now</button>
      </div>
      {r.example && <p className="note">These numbers are made up to show what this page becomes after a year of use. They are not yours and nothing here is saved.</p>}
      {thin && <p className="note">Not much to count yet. Write a diary page or seal a letter and it will show here. Try “Preview: a year from now” to see where this is going.</p>}

      <section className="scrap paper recap-months" aria-label="Active days each month">
        <h2 className="eyebrow">Days you showed up, by month</h2>
        <div className="rc-bars" role="img" aria-label={r.months.map((m) => `${m.label}: ${plural(m.days, 'day')}`).join(', ')}>
          {r.months.map((m, k) => (
            <div key={k} className="rc-col">
              <span className="rc-n hand">{m.days || ''}</span>
              <i style={{ height: `${Math.max(2, (m.days / max) * 100)}%` }} />
              <span className="rc-l">{m.label}</span>
            </div>
          ))}
        </div>
      </section>

      <ul className="rc-ledger" aria-label="Your year in numbers">
        {rows.map(([n, label]) => (
          <li key={label}>
            <span className="hand rc-big">{n}</span>
            <span>{label}</span>
          </li>
        ))}
      </ul>

      {r.mood.logged > 0 && (
        <section className="scrap paper" aria-label="How the year felt">
          <h2 className="eyebrow">How the year felt</h2>
          <p className="note" style={{ marginTop: 0 }}>
            From {r.mood.logged} diary pages where you picked a feeling{r.mood.pleasantShare !== null ? `. ${Math.round(r.mood.pleasantShare * 100)}% leaned light.` : '.'} You named {r.mood.range} different {r.mood.range === 1 ? 'feeling' : 'feelings'}.
          </p>
          <div className="dy-mood">
            <ul role="list" aria-label="Average mood each month, taller is lighter">
              {r.mood.byMonth.map((v, k) => (
                <li key={k}>
                  <i className={v === null ? 'thin' : ''} style={{ height: `${v === null ? 8 : Math.max(8, ((v + 2) / 4) * 100)}%` }} />
                  <span>{r.months[k].label}</span>
                </li>
              ))}
            </ul>
          </div>
          <ul className="dy-bars" aria-label="Feelings you named most">
            {r.mood.top.map((t) => (
              <li key={t.label}>
                <span>{t.label}</span>
                <i style={{ width: `${(t.n / r.mood.top[0].n) * 100}%`, background: t.colour }} />
                <b>{t.n}</b>
              </li>
            ))}
          </ul>
          <p className="note">{r.example ? 'Made-up numbers, to show the shape.' : 'Open Diary, then Understand, for the deeper look.'}</p>
        </section>
      )}

      {r.quote && (
        <figure className="scrap paper rc-quote">
          <i className="tape" style={{ left: '10%', top: -12 }} />
          <blockquote className="hand" style={{ margin: 0, fontSize: '1.6rem', lineHeight: 1.3 }}>“{r.quote}”</blockquote>
          <figcaption className="note">What you wrote to yourself on {longDate(parseDayKey(r.quoteDay))}.</figcaption>
        </figure>
      )}

      {r.dreams.length > 0 && (
        <section>
          <h2 className="eyebrow">What you said you wanted</h2>
          <ul className="rc-dreams">{r.dreams.map((d) => <li key={d} className="hand">{d}</li>)}</ul>
          <p className="note">Mark these off in your own time. Dear Tomorrow never decides whether you got there.</p>
        </section>
      )}

      <div className="row">
        <button className="btn rose" onClick={() => void download()}>Download as an image</button>
        <Link className="btn line" to="/room">Back to the room</Link>
      </div>
    </Page>
  )
}
