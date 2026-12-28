import { beforeEach, describe, expect, it, vi } from 'vitest'

const store: Record<string, string> = {}
vi.stubGlobal('localStorage', { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => void (store[k] = v), removeItem: (k: string) => void delete store[k] })

const ana = { id: 'u-ana', email: 'Ana@x.co' }
const ben = { id: 'u-ben', email: 'ben@x.co' }
/** A fresh page load on the same browser. */
const page = async () => {
  vi.resetModules()
  return import('../src/lib/owner')
}

beforeEach(() => {
  for (const k of Object.keys(store)) delete store[k]
})

describe('two people sharing one browser', () => {
  it('gives the first account what is already here and the second an empty database', async () => {
    let p = await page()
    expect(p.localDbName()).toBe('dear-tomorrow')
    expect(p.claimLocal(ana)).toBe('ready')
    expect(p.ownsLocal(ana)).toBe(true)
    // Ben signs in on the same open tab: it must restart, and must not sync Ana's things meanwhile
    expect(p.claimLocal(ben)).toBe('reload')
    expect(p.ownsLocal(ben)).toBe(false)
    p = await page()
    expect(p.claimLocal(ben)).toBe('ready')
    expect(p.localDbName()).toBe('dear-tomorrow-u-ben')
    // Ana comes back to her own
    expect(p.claimLocal(ana)).toBe('reload')
    p = await page()
    expect(p.claimLocal(ana)).toBe('ready')
    expect(p.localDbName()).toBe('dear-tomorrow')
  })

  it('follows the saved session when another tab switched accounts', async () => {
    await page().then((p) => (p.claimLocal(ana), p.localDbName()))
    await page().then((p) => p.claimLocal(ben))
    const p = await page()
    expect(p.claimLocal(ana)).toBe('ready')
    expect(p.localDbName()).toBe('dear-tomorrow')
  })

  it('finds the same things again after an account is deleted and made anew', async () => {
    await page().then((p) => p.claimLocal(ana))
    const p = await page()
    p.claimLocal({ id: 'u-new', email: 'ana@x.co' })
    expect(p.localDbName()).toBe('dear-tomorrow')
  })

  it('lists the other databases when everything is erased', async () => {
    await page().then((p) => p.claimLocal(ana))
    const p = await page()
    p.claimLocal(ben)
    expect(p.forgetOthers()).toEqual(['dear-tomorrow'])
    expect(JSON.parse(store['dt-owners']).owners).toEqual({ 'ben@x.co': 'dear-tomorrow-u-ben' })
  })
})
