import { analyticsOn } from '../lib/analytics'
import { useEffect, useState } from 'react'
import { Invite, Page } from '../components/Shell'
import { useApp } from '../lib/app'
import { removeSong } from '../lib/song'
import { eraseDevice, exportAll, importAll, isPersistent, requestPersistence, storageEstimate, validateBackup } from '../lib/db'
import { downloadBlob } from '../lib/image'
import { useSyncExternalStore } from 'react'
import { cloudConfigured, deleteAccount, deleteCloudCopy, endRecovery, finishReset, getRecovery, getSession, onSession, requestReset, signIn, signOut, signUp } from '../lib/cloud'
import { syncNow, useSyncState } from '../lib/sync'

const mb = (n: number) => (n / 1048576).toFixed(1) + ' MB'

export default function Account() {
  const { settings, saveSettings, toast, profile, saveProfile } = useApp()
  const [est, setEst] = useState<{ used: number; quota: number } | null>(null)
  const [persist, setPersist] = useState(isPersistent())
  const [confirm, setConfirm] = useState(false)
  const [mode, setMode] = useState<'merge' | 'replace'>('merge')

  useEffect(() => {
    void storageEstimate().then(setEst)
  }, [])

  const backup = async () => {
    const b = await exportAll()
    downloadBlob(new Blob([JSON.stringify(b)], { type: 'application/json' }), `dear-tomorrow-backup-${new Date().toISOString().slice(0, 10)}.json`)
    toast('Backup downloaded. Keep it somewhere safe: it contains your private writing and photos.')
  }
  const restore = async (f: File | undefined) => {
    if (!f) return
    try {
      const n = await importAll(validateBackup(JSON.parse(await f.text())), mode)
      toast(`Restored ${n} items.`)
    } catch (e) {
      toast(e instanceof Error ? e.message : 'That file is not a Dear Tomorrow backup.')
    }
  }
  const wipe = async () => {
    await removeSong()
    await eraseDevice()
    setConfirm(false)
    toast('Everything on this device was erased.')
  }

  return (
    <Page narrow>
      <p className="eyebrow">Backup and privacy</p>
      <h1 className="display page-title">Your data stays yours.</h1>

      <section className="paper acct">
        <h2 className="serif">Where things live</h2>
        <p>Everything you make is stored in this browser (IndexedDB) on this device. {cloudConfigured ? 'Nothing is uploaded unless you sign in to cloud save below.' : 'Nothing is uploaded, and there is no account.'} {analyticsOn ? 'We count visits with Cloudflare Web Analytics: which page was opened, the country, the type of device and browser, how fast the page loaded, and the site you came from. It uses no cookies and never sees what you write or add.' : 'There is no tracking and no analytics.'}</p>
        {est && <p className="note">Using {mb(est.used)} of about {mb(est.quota)} available. {persist ? 'The browser has agreed to keep it.' : 'The browser may clear it if the device runs low on space.'}</p>}
        {!persist && (
          <button className="btn line small" onClick={() => void requestPersistence().then((ok) => { setPersist(ok); toast(ok ? 'Storage marked as persistent.' : 'The browser declined. Make a backup instead.') })}>Ask the browser to keep my data</button>
        )}
      </section>

      <section className="paper acct">
        <h2 className="serif">Backup and restore</h2>
        <p>Clearing site data, switching browsers or changing phones erases local data. Download a backup file and restore it anywhere.</p>
        <div className="row">
          <button className="btn rose" onClick={() => void backup()}>Download backup</button>
          <label className="btn line" style={{ cursor: 'pointer' }}>
            Restore from file
            <input type="file" accept="application/json,.json" className="sr-only" onChange={(e) => { void restore(e.target.files?.[0]); e.target.value = '' }} />
          </label>
        </div>
        <div className="chips" role="radiogroup" aria-label="Restore mode">
          <button role="radio" aria-checked={mode === 'merge'} className={'chip' + (mode === 'merge' ? ' on' : '')} onClick={() => setMode('merge')}>Merge with what’s here</button>
          <button role="radio" aria-checked={mode === 'replace'} className={'chip' + (mode === 'replace' ? ' on' : '')} onClick={() => setMode('replace')}>Replace everything</button>
        </div>
      </section>

      <section className="paper acct">
        <h2 className="serif">Comfort</h2>
        <div className="chips">
          <button className={'chip' + (settings.reducedMotion === true ? ' on' : '')} aria-pressed={settings.reducedMotion === true} onClick={() => void saveSettings({ reducedMotion: settings.reducedMotion === true ? null : true })}>Reduce motion</button>
          {(['low', 'medium', 'high'] as const).map((q) => (
            <button key={q} className={'chip' + (settings.quality === q ? ' on' : '')} aria-pressed={settings.quality === q} onClick={() => void saveSettings({ quality: q })}>Weather: {q}</button>
          ))}
        </div>
        {profile && (
          <div className="chips" style={{ marginTop: '0.6rem' }}>
            {(['auto', 'morning', 'rain', 'golden', 'blue', 'midnight'] as const).map((a) => (
              <button key={a} className={'chip' + (profile.atmosphere === a ? ' on' : '')} aria-pressed={profile.atmosphere === a} onClick={() => void saveProfile({ atmosphere: a })}>{a === 'auto' ? 'Time of day' : a}</button>
            ))}
          </div>
        )}
      </section>

      <CloudSave />

      <section className="paper acct">
        <h2 className="serif">Erase everything</h2>
        {confirm ? (
          <div className="row">
            <span className="note">This cannot be undone.</span>
            <button className="btn rose" onClick={() => void wipe()}>Yes, erase it all</button>
            <button className="btn quiet" onClick={() => setConfirm(false)}>Keep it</button>
          </div>
        ) : (
          <button className="btn line" onClick={() => setConfirm(true)}>Erase all data on this device</button>
        )}
      </section>
      <Invite />
    </Page>
  )
}

export function CloudSave() {
  const { toast } = useApp()
  const session = useSyncExternalStore(onSession, getSession)
  const recovery = useSyncExternalStore(onSession, getRecovery)
  const sync = useSyncState()
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [agree, setAgree] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [danger, setDanger] = useState<null | 'copy' | 'account'>(null)

  if (!cloudConfigured) {
    return (
      <section className="paper acct">
        <h2 className="serif">Cloud save</h2>
        <p>Cloud save is not switched on for this copy of the site, so nothing leaves this device. To turn it on, whoever hosts the site connects a free Supabase project (steps in <code>supabase/README.md</code>) and rebuilds.</p>
      </section>
    )
  }

  const go = async (mode: 'up' | 'in') => {
    setErr(null)
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErr('Please enter a real email address.')
    if (pw.length < 8) return setErr('Please use a password of at least 8 characters.')
    if (mode === 'up' && !agree) return setErr('Please tick the box to say you understand what is uploaded.')
    setBusy(true)
    try {
      if (mode === 'up') {
        const r = await signUp(email.trim(), pw)
        if (r === 'confirm') {
          toast('Check your email to confirm, then sign in here.')
          setBusy(false)
          return
        }
      } else await signIn(email.trim(), pw)
      setPw('')
      toast('Signed in. Saving to the cloud now.')
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Something went wrong.')
    }
    setBusy(false)
  }

  const forgot = async () => {
    setErr(null)
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErr('Type your email above first, then press this again.')
    await run(() => requestReset(email.trim()), 'If that email has an account, a reset link is on its way.')
  }

  const run = async (f: () => Promise<void>, ok: string) => {
    setBusy(true)
    setErr(null)
    try {
      await f()
      toast(ok)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Something went wrong.')
    }
    setDanger(null)
    setBusy(false)
  }

  return (
    <section className="paper acct">
      <h2 className="serif">Cloud save</h2>
      {recovery && 'error' in recovery && <p className="note hp-err" role="alert">{recovery.error}</p>}
      {recovery && !('error' in recovery) ? (
        <form onSubmit={(e) => { e.preventDefault(); if (pw.length < 8) return setErr('Please use a password of at least 8 characters.'); void run(() => finishReset(pw), 'Password changed. You are signed in.').then(() => setPw('')) }}>
          <p>Choose a new password for <b>{recovery.email || 'your account'}</b>. Your other devices will need to sign in again.</p>
          <input type="email" autoComplete="username" value={recovery.email} readOnly hidden />
          <label className="field-label" htmlFor="cl-new">New password (8 or more characters)</label>
          <input id="cl-new" className="field field-sans" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />
          {err && <p className="note hp-err" role="alert">{err}</p>}
          <div className="row" style={{ marginTop: '0.6rem' }}>
            <button className="btn rose" type="submit" disabled={busy}>Save new password</button>
            <button className="btn quiet" type="button" disabled={busy} onClick={() => { setPw(''); setErr(null); endRecovery() }}>Never mind</button>
          </div>
        </form>
      ) : session ? (
        <>
          <p>Signed in as <b>{session.user.email}</b>. Your diary, letters, boards, photos and house settings are kept in a private copy you can open on another phone.</p>
          <p className="note" role="status">
            {sync.status === 'syncing' ? 'Saving…' : sync.status === 'error' ? sync.error : sync.last ? `Last saved ${new Date(sync.last).toLocaleString()}.` : 'Not saved yet.'}
          </p>
          <div className="row">
            <button className="btn rose" disabled={busy || sync.status === 'syncing'} onClick={() => void syncNow()}>Save now</button>
            <button className="btn line" disabled={busy} onClick={() => void run(signOut, 'Signed out. Your things stay on this device.')}>Sign out</button>
          </div>
          <p className="note">It saves by itself a few seconds after you change something. If you delete something on one phone it can reappear from the other, so delete on both.</p>
          {danger === 'copy' ? (
            <div className="row">
              <span className="note">This removes the cloud copy. This device keeps everything.</span>
              <button className="btn rose" onClick={() => void run(deleteCloudCopy, 'Cloud copy deleted.')}>Yes, delete it</button>
              <button className="btn quiet" onClick={() => setDanger(null)}>Keep it</button>
            </div>
          ) : danger === 'account' ? (
            <div className="row">
              <span className="note">This deletes your account and cloud copy for good. This device keeps everything.</span>
              <button className="btn rose" onClick={() => void run(deleteAccount, 'Account deleted.')}>Yes, delete my account</button>
              <button className="btn quiet" onClick={() => setDanger(null)}>Keep it</button>
            </div>
          ) : (
            <div className="row">
              <button className="btn quiet small" onClick={() => setDanger('copy')}>Delete my cloud copy</button>
              <button className="btn quiet small" onClick={() => setDanger('account')}>Delete my account</button>
            </div>
          )}
        </>
      ) : (
        <>
          <p>Optional. Sign in to keep a private copy in the cloud so your things follow you to a new phone. Without it, everything stays on this device.</p>
          <form onSubmit={(e) => { e.preventDefault(); void go('in') }}>
            <label className="field-label" htmlFor="cl-email">Email</label>
            <input id="cl-email" className="field field-sans" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <label className="field-label" htmlFor="cl-pw">Password (8 or more characters)</label>
            <input id="cl-pw" className="field field-sans" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} />
            <label className="note" style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start', marginTop: '0.6rem' }}>
              <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} style={{ marginTop: '0.25rem' }} />
              <span>I understand my diary pages, letters, boards and photos are uploaded to this site's database. Only I can read them through the app, but they are not end-to-end encrypted, so whoever runs this site's database could read them.</span>
            </label>
            {err && <p className="note hp-err" role="alert">{err}</p>}
            <div className="row" style={{ marginTop: '0.6rem' }}>
              <button className="btn rose" type="submit" disabled={busy}>Sign in</button>
              <button className="btn line" type="button" disabled={busy} onClick={() => void go('up')}>Create account</button>
              <button className="btn quiet small" type="button" disabled={busy} onClick={() => void forgot()}>Forgot your password?</button>
            </div>
          </form>
        </>
      )}
      {session && !recovery && err && <p className="note hp-err" role="alert">{err}</p>}
    </section>
  )
}
