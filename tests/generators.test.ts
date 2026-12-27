import { describe, expect, it } from 'vitest'
import { makeReceipt } from '../src/lib/receiptDraw'
import { makePostcard } from '../src/lib/postcardDraw'
import { RECEIPT_THEMES } from '../src/content/receipts'
import { PLACES, MESSAGES } from '../src/content/postcards'
import { hash, mulberry } from '../src/lib/rng'
import { atmosphereForHour, dayKey, addYears, parseDayKey } from '../src/lib/dates'

const TODAY = new Date(2026, 11, 25)

describe('seeded randomness', () => {
  it('is deterministic', () => {
    const a = mulberry(hash('x'))
    const b = mulberry(hash('x'))
    expect([a(), a(), a()]).toEqual([b(), b(), b()])
  })
})

describe('receipts', () => {
  it('are reproducible from theme and seed', () => {
    const a = makeReceipt('travel', 'abc', TODAY)
    const b = makeReceipt('travel', 'abc', TODAY)
    expect({ ...a, createdAt: 0 }).toEqual({ ...b, createdAt: 0 })
  })
  it('lie in the future and carry five items', () => {
    for (const t of RECEIPT_THEMES) {
      const r = makeReceipt(t.id, 'seed', TODAY)
      expect(r.items).toHaveLength(5)
      expect(parseDayKey(r.date).getTime()).toBeGreaterThan(TODAY.getTime())
    }
  })
})

describe('postcards', () => {
  it('are reproducible and personalised', () => {
    const a = makePostcard('peace', 's1', 'Asha', TODAY)
    const b = makePostcard('peace', 's1', 'Asha', TODAY)
    expect(a.message).toBe(b.message)
    expect(a.message).not.toContain('{name}')
    expect(a.message).not.toContain('{place}')
  })
  it('content data is well formed', () => {
    for (const [k, v] of Object.entries(PLACES)) expect(v.length, k).toBeGreaterThan(1)
    for (const m of MESSAGES) expect(m.length).toBeLessThan(220)
  })
})

describe('dates', () => {
  it('chooses an atmosphere for every hour', () => {
    for (let h = 0; h < 24; h++) expect(atmosphereForHour(h)).toBeTruthy()
    expect(atmosphereForHour(7)).toBe('morning')
    expect(atmosphereForHour(23)).toBe('midnight')
  })
  it('adds years and formats day keys', () => {
    expect(dayKey(addYears(new Date(2026, 1, 28), 1))).toBe('2027-02-28')
    expect(dayKey(new Date(2026, 0, 5))).toBe('2026-01-05')
  })
})
