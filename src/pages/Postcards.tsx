import { useEffect, useRef, useState } from 'react'
import { Invite, Page } from '../components/Shell'
import { useApp } from '../lib/app'
import { dbPut, markActivity } from '../lib/db'
import { pinToBoard } from '../lib/boardPin'
import { dayKey } from '../lib/dates'
import { canvasToBlob, shareOrDownload } from '../lib/image'
import { drawBack, drawFront, makePostcard } from '../lib/postcardDraw'
import { uid } from '../lib/rng'
import { INTERESTS } from '../lib/types'

export default function Postcards() {
  const { profile, toast } = useApp()
  const [interest, setInterest] = useState(() => profile?.more[0] ?? 'travel')
  const [seed, setSeed] = useState(() => dayKey()) // the same card all day, a new one tomorrow
  const [flipped, setFlipped] = useState(false)
  const [saved, setSaved] = useState(false)
  const front = useRef<HTMLDivElement>(null)
  const back = useRef<HTMLDivElement>(null)
  const name = profile?.name ?? ''
  const card = makePostcard(interest, seed, name)

  useEffect(() => {
    let live = true
    Promise.all([drawFront(card), drawBack(card, name)]).then(([f, b]) => {
      if (!live || !front.current || !back.current) return
      f.className = b.className = 'pc-canvas'
      front.current.replaceChildren(f)
      back.current.replaceChildren(b)
    })
    return () => {
      live = false
    }
  }, [interest, seed, name]) // eslint-disable-line react-hooks/exhaustive-deps

  const exportSide = async (side: 'front' | 'back') => {
    const c = side === 'front' ? await drawFront(card, 2) : await drawBack(card, name, 2)
    const r = await shareOrDownload(await canvasToBlob(c), `postcard-${side}.png`, 'A postcard from Someday')
    toast(r === 'shared' ? 'Shared.' : 'Saved to your downloads.')
  }
  const keep = async () => {
    await dbPut('postcards', card)
    await markActivity('postcard')
    const c = await drawFront(card, 0.8)
    await pinToBoard(c.toDataURL('image/jpeg', 0.85))
    setSaved(true)
    toast('Added to your vision board.')
  }

  return (
    <Page>
      <p className="eyebrow">Postcards from Someday</p>
      <h1 className="display page-title">A note from where you’re headed.</h1>
      <p className="lede">A new postcard every day, written in your future voice. Pick a part of life, or draw another.</p>
      <div className="chips" role="radiogroup" aria-label="About">
        {INTERESTS.map((i) => (
          <button key={i.id} role="radio" aria-checked={interest === i.id} className={'chip' + (interest === i.id ? ' on' : '')} onClick={() => { setInterest(i.id); setSaved(false) }}>
            {i.label}
          </button>
        ))}
      </div>

      <div className="pc-stage">
        <button className={'pc-flip' + (flipped ? ' flipped' : '')} onClick={() => setFlipped((f) => !f)} aria-label={flipped ? 'Show the picture side' : 'Turn the postcard over'} aria-pressed={flipped}>
          <span className="pc-face front" ref={front} />
          <span className="pc-face back" ref={back} />
        </button>
        <p className="note">Tap the card to turn it over.</p>
        <p className="sr-only">Postcard from {card.place}. {card.message} {card.signoff}</p>
      </div>

      <div className="row" style={{ justifyContent: 'center' }}>
        <button className="btn rose" onClick={() => { setSeed(uid()); setSaved(false); setFlipped(false) }}>Another one</button>
        <button className="btn line" onClick={() => void keep()} disabled={saved}>{saved ? 'On your board' : 'Add to my vision board'}</button>
        <button className="btn line" onClick={() => void exportSide(flipped ? 'back' : 'front')}>Share or download this side</button>
      </div>
      <Invite line="Your room keeps all of these." />
    </Page>
  )
}
