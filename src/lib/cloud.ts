/**
 * Optional cloud save on a Supabase free project, spoken to over plain REST (no SDK).
 * Only the public project URL and the public "anon" key are used, both from environment variables.
 * What the anon key can reach is decided by row-level security in supabase/migrations/0004_sync.sql.
 * Nothing here runs unless both variables were set when the site was built.
 */
import { claimLocal } from './owner'

const BASE = ((import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? '').replace(/\/+$/, '')
const KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ?? ''

export const cloudConfigured = Boolean(BASE && KEY)

export interface Session {
  access_token: string
  refresh_token: string
  expires_at: number // seconds since epoch
  user: { id: string; email: string }
}

const SKEY = 'dt-session'
type Listener = () => void
const subs = new Set<Listener>()

function read(): Session | null {
  try {
    const raw = localStorage.getItem(SKEY)
    return raw ? (JSON.parse(raw) as Session) : null
  } catch {
    return null
  }
}
let session: Session | null = read()
// Runs before any page opens the local database, so a returning person always gets their own.
if (session) claimLocal(session.user)

function setSession(s: Session | null) {
  session = s
  try {
    if (s) localStorage.setItem(SKEY, JSON.stringify(s))
    else localStorage.removeItem(SKEY)
  } catch {
    /* the session then lasts only until the tab closes */
  }
  subs.forEach((f) => f())
}

/** Starts a new sign-in. If this tab is showing another account's things, it restarts on the right ones instead. */
async function begin(s: Session): Promise<void> {
  if (claimLocal(s.user) === 'ready') return setSession(s)
  localStorage.setItem(SKEY, JSON.stringify(s))
  localStorage.removeItem('dt-last-sync')
  location.reload()
  return new Promise(() => undefined)
}

export function getSession() {
  return session
}
export function onSession(f: Listener) {
  subs.add(f)
  return () => subs.delete(f)
}

class CloudError extends Error {
  status: number
  constructor(message: string, status = 0) {
    super(message)
    this.status = status
  }
}
export { CloudError }

async function call(path: string, init: RequestInit & { token?: string } = {}): Promise<Response> {
  if (!cloudConfigured) throw new CloudError('Cloud save is not set up on this site.')
  const { token, headers, ...rest } = init
  let res: Response
  try {
    res = await fetch(BASE + path, { ...rest, headers: { apikey: KEY, 'Content-Type': 'application/json', Authorization: `Bearer ${token ?? KEY}`, ...(headers as Record<string, string> | undefined) } })
  } catch {
    throw new CloudError('Could not reach the cloud. Check your connection and try again.')
  }
  return res
}

async function fail(res: Response): Promise<never> {
  let msg = ''
  try {
    const j = (await res.json()) as { msg?: string; message?: string; error_description?: string; error?: string }
    msg = j.msg || j.message || j.error_description || j.error || ''
  } catch {
    /* no body */
  }
  if (res.status === 400 && /invalid login/i.test(msg)) msg = 'That email and password do not match.'
  if (/not authorized/i.test(msg) && /email/i.test(msg)) msg = 'This site cannot send email to that address yet. Please contact whoever runs it.'
  if (res.status === 429) msg = 'Too many tries. Please wait a little and try again.'
  throw new CloudError(msg || `The cloud said no (${res.status}).`, res.status)
}

function toSession(j: { access_token?: string; refresh_token?: string; expires_at?: number; expires_in?: number; user?: { id: string; email?: string } }): Session | null {
  if (!j.access_token || !j.refresh_token || !j.user) return null
  return { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: j.expires_at ?? Math.floor(Date.now() / 1000) + (j.expires_in ?? 3600), user: { id: j.user.id, email: j.user.email ?? '' } }
}

/** Returns 'signed-in', or 'confirm' when the project asks for the email to be confirmed first. */
export async function signUp(email: string, password: string): Promise<'signed-in' | 'confirm'> {
  const res = await call('/auth/v1/signup', { method: 'POST', body: JSON.stringify({ email, password }) })
  if (!res.ok) return fail(res)
  const s = toSession(await res.json())
  if (!s) return 'confirm'
  await begin(s)
  return 'signed-in'
}

export async function signIn(email: string, password: string): Promise<void> {
  const res = await call('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password }) })
  if (!res.ok) return fail(res)
  const s = toSession(await res.json())
  if (!s) throw new CloudError('The cloud sent back something unexpected.')
  await begin(s)
}

export async function signOut(): Promise<void> {
  const s = session
  setSession(null)
  if (s) await call('/auth/v1/logout', { method: 'POST', token: s.access_token }).catch(() => undefined)
}

async function fresh(): Promise<Session> {
  const s = session
  if (!s) throw new CloudError('You are not signed in.', 401)
  if (s.expires_at - 60 > Date.now() / 1000) return s
  const res = await call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: s.refresh_token }) })
  // A busy or failing server is temporary: keep the sign-in and try again later.
  if (res.status === 429 || res.status >= 500) return fail(res)
  if (!res.ok) {
    setSession(null)
    throw new CloudError('Your sign-in expired. Please sign in again.', 401)
  }
  const n = toSession(await res.json())
  if (!n) throw new CloudError('Your sign-in expired. Please sign in again.', 401)
  setSession(n)
  return n
}

/* ---------------- forgotten password ---------------- */

export type Recovery = { access_token: string; refresh_token: string; expires_in: number; email: string } | { error: string }

/** The reset link in the email comes back to this site with a short-lived sign-in after the #. Read it once and remove it from the address bar. */
function takeRecovery(): Recovery | null {
  if (!cloudConfigured || typeof location === 'undefined') return null
  const h = new URLSearchParams(location.hash.replace(/^#\/?/, ''))
  const access_token = h.get('access_token')
  const refresh_token = h.get('refresh_token')
  const isReset = h.get('type') === 'recovery' && access_token && refresh_token
  if (!isReset && !h.get('error_code')) return null
  history.replaceState(null, '', import.meta.env.VITE_HASH_ROUTER ? location.pathname + '#/account' : '/account')
  if (!isReset) return { error: 'That reset link has expired or was already used. Ask for a new one below.' }
  let email = ''
  try {
    const part = access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    email = (JSON.parse(atob(part)) as { email?: string }).email ?? ''
  } catch {
    /* only used to show whose password is changing */
  }
  return { access_token, refresh_token, expires_in: Number(h.get('expires_in')) || 3600, email }
}
let recovery = takeRecovery()

export function getRecovery() {
  return recovery
}
export function endRecovery() {
  recovery = null
  subs.forEach((f) => f())
}

export async function requestReset(email: string): Promise<void> {
  const back = location.origin + (import.meta.env.VITE_HASH_ROUTER ? location.pathname : '/account')
  const res = await call(`/auth/v1/recover?redirect_to=${encodeURIComponent(back)}`, { method: 'POST', body: JSON.stringify({ email }) })
  if (!res.ok) return fail(res)
}

/** Sets the new password, signs other devices out, and signs in here. */
export async function finishReset(password: string): Promise<void> {
  const r = recovery
  if (!r || 'error' in r) throw new CloudError('Please open the link in your reset email again.')
  const res = await call('/auth/v1/user', { method: 'PUT', token: r.access_token, body: JSON.stringify({ password }) })
  if (res.status === 401 || res.status === 403) throw new CloudError('That reset link has expired. Please ask for a new one.', res.status)
  if (!res.ok) return fail(res)
  const s = toSession({ ...r, user: (await res.json()) as { id: string; email?: string } })
  if (!s) throw new CloudError('The cloud sent back something unexpected.')
  await call('/auth/v1/logout?scope=others', { method: 'POST', token: r.access_token }).catch(() => undefined)
  endRecovery()
  await begin(s)
}

export const MAX_SNAPSHOT_BYTES = 4 * 1024 * 1024

export async function pullSnapshot(): Promise<{ data: unknown; updatedAt: string } | null> {
  const s = await fresh()
  const res = await call(`/rest/v1/sync_snapshots?select=data,updated_at&user_id=eq.${encodeURIComponent(s.user.id)}`, { token: s.access_token })
  if (!res.ok) return fail(res)
  const rows = (await res.json()) as { data: unknown; updated_at: string }[]
  return rows[0] ? { data: rows[0].data, updatedAt: rows[0].updated_at } : null
}

export async function pushSnapshot(data: unknown): Promise<void> {
  const s = await fresh()
  const res = await call('/rest/v1/sync_snapshots?on_conflict=user_id', {
    method: 'POST',
    token: s.access_token,
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({ user_id: s.user.id, data, updated_at: new Date().toISOString() }),
  })
  if (!res.ok) return fail(res)
}

export async function deleteCloudCopy(): Promise<void> {
  const s = await fresh()
  const res = await call(`/rest/v1/sync_snapshots?user_id=eq.${encodeURIComponent(s.user.id)}`, { method: 'DELETE', token: s.access_token })
  if (!res.ok) return fail(res)
}

/** Deletes the cloud account for good (and its snapshot). */
export async function deleteAccount(): Promise<void> {
  const s = await fresh()
  const res = await call('/rest/v1/rpc/delete_my_account', { method: 'POST', token: s.access_token, body: '{}' })
  if (!res.ok) return fail(res)
  setSession(null)
}
