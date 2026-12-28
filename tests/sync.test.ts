import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { dbAll, dbClear, dbGet, dbPut, STORES } from '../src/lib/db'

const store: Record<string, string> = {}
vi.stubGlobal('localStorage', { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => void (store[k] = v), removeItem: (k: string) => void delete store[k] })
vi.stubEnv('VITE_SUPABASE_URL', 'https://example.supabase.test/')
vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'anon-key')

beforeEach(async () => {
  for (const s of STORES) await dbClear(s)
  for (const k of Object.keys(store)) delete store[k]
})

describe('merging a cloud copy into this device', async () => {
  const { pickNewer, mergeRemote, buildSnapshot } = await import('../src/lib/sync')

  it('keeps the newer of two versions', () => {
    expect(pickNewer({ id: 'a', updatedAt: 5 }, { id: 'a', updatedAt: 9 }).updatedAt).toBe(9)
    expect(pickNewer({ id: 'a', updatedAt: 9 }, { id: 'a', createdAt: 2 }).updatedAt).toBe(9)
    expect(pickNewer(undefined, { id: 'a', createdAt: 2 }).createdAt).toBe(2)
    // no timestamps on either side: this device wins
    const local = { id: 'a', note: 'mine' } as { id: string; note: string }
    expect(pickNewer(local, { id: 'a', note: 'theirs' } as typeof local)).toBe(local)
  })

  it('unions records and never uploads settings', async () => {
    await dbPut('diary', { id: 'd1', day: '2026-12-25', text: 'local', createdAt: 5, updatedAt: 5 })
    await dbPut('settings', { id: 'me', weather: 'rain' })
    const remote = { app: 'dear-tomorrow' as const, version: 1 as const, exportedAt: '', data: { diary: [{ id: 'd1', day: '2026-12-25', text: 'remote', createdAt: 5, updatedAt: 9 }, { id: 'd2', day: '2026-12-26', text: 'new', createdAt: 7 }] } }
    const n = await mergeRemote(remote)
    expect(n).toBe(2)
    expect(((await dbGet('diary', 'd1')) as { text: string }).text).toBe('remote')
    expect(await dbAll('diary')).toHaveLength(2)
    const snap = await buildSnapshot()
    expect(snap.data.settings).toBeUndefined()
    expect(snap.data.diary).toHaveLength(2)
  })
})

describe('the cloud client', async () => {
  const cloud = await import('../src/lib/cloud')

  it('is configured from the environment and signs in with the public key only', async () => {
    expect(cloud.cloudConfigured).toBe(true)
    const calls: { url: string; init: RequestInit }[] = []
    vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
      calls.push({ url, init })
      if (url.includes('/auth/v1/token')) return new Response(JSON.stringify({ access_token: 'tok', refresh_token: 'ref', expires_in: 3600, user: { id: 'u1', email: 'a@b.co' } }), { status: 200 })
      if (url.includes('/rest/v1/sync_snapshots') && init.method === 'POST') return new Response(null, { status: 201 })
      return new Response('[]', { status: 200 })
    })
    await cloud.signIn('a@b.co', 'password1')
    expect(cloud.getSession()?.user.id).toBe('u1')
    expect(calls[0].url).toBe('https://example.supabase.test/auth/v1/token?grant_type=password')
    expect(await cloud.pullSnapshot()).toBeNull()
    await cloud.pushSnapshot({ hello: 1 })
    const push = calls[calls.length - 1]
    const h = push.init.headers as Record<string, string>
    expect(h.apikey).toBe('anon-key')
    expect(h.Authorization).toBe('Bearer tok')
    expect(JSON.parse(push.init.body as string).user_id).toBe('u1')
    for (const c of calls) expect(JSON.stringify(c.init.headers)).not.toMatch(/service_role/)
    await cloud.signOut()
    expect(cloud.getSession()).toBeNull()
  })

  it('stays signed in when a token refresh hits a temporary server error, and signs out when it is refused', async () => {
    const signInReply = { access_token: 'tok', refresh_token: 'ref', expires_in: 1, user: { id: 'u1', email: 'a@b.co' } }
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify(signInReply), { status: 200 }))
    await cloud.signIn('a@b.co', 'password1')
    vi.stubGlobal('fetch', async () => new Response('', { status: 503 }))
    await expect(cloud.pullSnapshot()).rejects.toThrow()
    expect(cloud.getSession()?.user.id).toBe('u1')
    vi.stubGlobal('fetch', async () => new Response('{}', { status: 400 }))
    await expect(cloud.pullSnapshot()).rejects.toThrow('expired')
    expect(cloud.getSession()).toBeNull()
  })

  it('turns a bad password into a plain sentence', async () => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ error_description: 'Invalid login credentials' }), { status: 400 }))
    await expect(cloud.signIn('a@b.co', 'wrongpass')).rejects.toThrow('That email and password do not match.')
  })
})
