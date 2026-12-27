import { Link, useSearchParams } from 'react-router-dom'
import { Page } from '../components/Shell'
import { WaxSeal } from '../components/ornaments'
import { decodeGift, giftUnlocked } from '../lib/gift'
import { daysUntil, longDate, parseDayKey } from '../lib/dates'

/** Opens a letter that someone sent through a link. Reads the letter from the link itself. */
export default function GiftPage() {
  const [params] = useSearchParams()
  const g = decodeGift(params.get('d'))
  if (!g) {
    return (
      <Page narrow>
        <h1 className="display page-title">This envelope is empty.</h1>
        <p className="lede">The link looks cut short or damaged. Ask the sender to copy it again.</p>
        <p><Link className="btn" to="/">Go to Dear Tomorrow</Link></p>
      </Page>
    )
  }
  const open = giftUnlocked(g)
  const left = daysUntil(parseDayKey(g.openOn))
  return (
    <Page narrow>
      <p className="eyebrow">A letter for {g.to || 'you'}</p>
      {open ? (
        <article className="scrap paper st-cream">
          <i className="tape" style={{ left: '12%', top: -12 }} />
          <p className="hand" style={{ fontSize: '1.6rem', margin: 0 }}>{g.to ? `Dear ${g.to},` : 'Dear you,'}</p>
          <p style={{ whiteSpace: 'pre-wrap', fontFamily: 'var(--f-hand)', fontSize: '1.5rem', lineHeight: 1.35, margin: 0 }}>{g.body}</p>
          <p className="hand" style={{ fontSize: '1.6rem', margin: 0, textAlign: 'right' }}>{g.from ? `— ${g.from}` : ''}</p>
          <p className="note">Sealed to open on {longDate(parseDayKey(g.openOn))}.</p>
        </article>
      ) : (
        <div className="scrap paper" style={{ textAlign: 'center' }}>
          <WaxSeal size={110} />
          <h1 className="display page-title">{g.from ? `${g.from} sealed this for you.` : 'Someone sealed this for you.'}</h1>
          <p className="lede">It opens on {longDate(parseDayKey(g.openOn))}. That is {left} {left === 1 ? 'day' : 'days'} from now.</p>
          <p className="note">The date is a promise kept by this page, not a lock: the words travel inside the link. Please keep the wait.</p>
        </div>
      )}
      <p style={{ marginTop: '1.4rem' }}>
        <Link className="btn rose" to="/welcome">Write one back</Link>
      </p>
    </Page>
  )
}
