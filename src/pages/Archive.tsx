import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { Invite, Page } from '../components/Shell'
import { dbDelete, useStore } from '../lib/db'
import { longDate, parseDayKey } from '../lib/dates'
import { drawFront } from '../lib/postcardDraw'
import { drawReceipt } from '../lib/receiptDraw'
import type { DiaryEntry, Letter, Memory, SavedPostcard, SavedReceipt } from '../lib/types'

function Thumb({ make, label }: { make: () => Promise<HTMLCanvasElement>; label: string }) {
  const h = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let live = true
    make().then((c) => {
      if (live && h.current) {
        c.className = 'thumb-canvas'
        c.setAttribute('role', 'img')
        c.setAttribute('aria-label', label)
        h.current.replaceChildren(c)
      }
    })
    return () => {
      live = false
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return <div ref={h} />
}

export default function Archive() {
  const pcs = useStore<SavedPostcard>('postcards').items
  const rcs = useStore<SavedReceipt>('receipts').items
  const mems = useStore<Memory>('memories').items
    const diary = useStore<DiaryEntry>('diary').items
  const letters = useStore<Letter>('letters').items
  const empty = !pcs.length && !rcs.length && !mems.length
  return (
    <Page>
      <p className="eyebrow">The drawer</p>
      <h1 className="display page-title">Everything you’ve kept.</h1>
      <p className="lede">{diary.length} diary pages · {letters.length} letters in the post · {mems.length} memories · all on this device. <Link to="/account">Back them up</Link>. Your vision board has its own page: <Link to="/board">open it</Link>.</p>
      {empty && <p className="note">Nothing kept yet. Postcards, receipts and photos you add land on your vision board, and a copy is listed here.</p>}

      {pcs.length > 0 && (
        <>
          <h2 className="eyebrow" style={{ marginTop: '2rem' }}>Postcards</h2>
          <div className="grid-auto">
            {pcs.map((p) => (
              <div key={p.id} className="paper tilt-s">
                <Thumb make={() => drawFront(p, 0.5)} label={`Postcard from ${p.place}`} />
                <p className="note" style={{ margin: '0.4rem 0' }}>{longDate(parseDayKey(p.date))}</p>
                <button className="btn quiet small" onClick={() => void dbDelete('postcards', p.id)}>Delete</button>
              </div>
            ))}
          </div>
        </>
      )}
      {rcs.length > 0 && (
        <>
          <h2 className="eyebrow" style={{ marginTop: '2rem' }}>Receipts</h2>
          <div className="grid-auto">
            {rcs.map((r) => (
              <div key={r.id} className="paper tilt-s">
                <Thumb make={() => drawReceipt(r, 1)} label={`Receipt: ${r.destination}`} />
                <button className="btn quiet small" onClick={() => void dbDelete('receipts', r.id)}>Delete</button>
              </div>
            ))}
          </div>
        </>
      )}
      <Invite />
    </Page>
  )
}
