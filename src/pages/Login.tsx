import { useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { Page } from '../components/Shell'
import { getSession, onSession } from '../lib/cloud'
import { useSyncState } from '../lib/sync'
import { CloudSave } from './Account'

/** The front door for accounts. The same form also lives under Backup and privacy. */
export default function Login() {
  const session = useSyncExternalStore(onSession, getSession)
  const sync = useSyncState()
  // Wait for the first save: until then this browser may not have the person's room yet.
  const arrived = session && sync.status === 'idle' && sync.last
  return (
    <Page narrow>
      <p className="eyebrow">Your account</p>
      <h1 className="display page-title">{session ? 'Welcome home.' : 'Sign in or create an account.'}</h1>
      {arrived && (
        <p>
          <Link className="btn rose" to="/room">Go to your room</Link>
        </p>
      )}
      <CloudSave />
    </Page>
  )
}
