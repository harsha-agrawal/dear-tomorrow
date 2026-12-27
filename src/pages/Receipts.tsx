import { useEffect, useRef, useState } from 'react'
import { Invite, Page } from '../components/Shell'
import { RECEIPT_THEMES } from '../content/receipts'
import { useApp } from '../lib/app'
import { dbPut, markActivity } from '../lib/db'
import { pinToBoard } from '../lib/boardPin'
import { canvasToBlob, shareOrDownload } from '../lib/image'
import { drawReceipt, makeReceipt } from '../lib/receiptDraw'
import { uid } from '../lib/rng'

export default function Receipts() {
  const { profile, toast } = useApp()
  const [theme, setTheme] = useState(() => profile?.more[0] ?? 'career')
  const [seed, setSeed] = useState(() => uid())
  const [saved, setSaved] = useState(false)
  const host = useRef<HTMLDivElement>(null)
  const receipt = makeReceipt(theme, seed)

  useEffect(() => {
    let live = true
    drawReceipt(receipt).then((c) => {
      if (!live || !host.current) return
      c.className = 'receipt-canvas'
      c.setAttribute('role', 'img')
      c.setAttribute('aria-label', `Receipt from the future, ${receipt.destination}: ` + receipt.items.map((i) => i.text).join(', '))
      host.current.replaceChildren(c)
    })
    return () => {
      live = false
    }
  }, [theme, seed]) // eslint-disable-line react-hooks/exhaustive-deps

  const print = () => {
    setSeed(uid())
    setSaved(false)
  }
  const keep = async () => {
    const c = host.current?.querySelector('canvas')
    await dbPut('receipts', receipt)
    await markActivity('receipt')
    if (c) await pinToBoard(c.toDataURL('image/png'))
    setSaved(true)
    toast('Added to your vision board.')
  }
  const share = async () => {
    const c = host.current?.querySelector('canvas')
    if (!c) return
    const blob = await canvasToBlob(c)
    const r = await shareOrDownload(blob, 'receipt-from-the-future.png', 'A receipt from my future, from Dear Tomorrow')
    toast(r === 'shared' ? 'Shared.' : 'Saved to your downloads.')
  }

  return (
    <Page>
      <p className="eyebrow">Receipts from the Future</p>
      <h1 className="display page-title">Proof you already got there.</h1>
      <p className="lede">A receipt for things that haven’t happened yet. Pick what you want more of, then print one.</p>
      <div className="chips" role="radiogroup" aria-label="Theme">
        {RECEIPT_THEMES.map((t) => (
          <button key={t.id} role="radio" aria-checked={theme === t.id} className={'chip' + (theme === t.id ? ' on' : '')} onClick={() => { setTheme(t.id); setSaved(false) }}>
            {t.label}
          </button>
        ))}
      </div>
      <div className="receipt-stage">
        <div ref={host} className="receipt-host" />
      </div>
      <div className="row" style={{ justifyContent: 'center' }}>
        <button className="btn rose" onClick={print}>Print another</button>
        <button className="btn line" onClick={() => void keep()} disabled={saved}>{saved ? 'On your board' : 'Add to my vision board'}</button>
        <button className="btn line" onClick={() => void share()}>Share or download</button>
      </div>
      <Invite line="Collect these in your own room." />
    </Page>
  )
}
