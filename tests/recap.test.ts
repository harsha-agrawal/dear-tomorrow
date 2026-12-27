import { describe, expect, it } from 'vitest'
import { computeRecap, sampleRecap } from '../src/lib/recap'

const empty = { profile: { name: 'A', dreams: ['x'] }, marks: [], letters: [], postcards: [], receipts: [], diary: [], memories: [], boards: [] }

describe('recap', () => {
  it('counts only real activity and the longest run of days', () => {
    const now = new Date(2026, 11, 26)
    const mk = (day: string) => ({ id: day, kind: 'x', day, createdAt: 1 })
    const r = computeRecap({ ...empty, marks: [mk('2026-12-24'), mk('2026-12-25'), mk('2026-12-26'), mk('2026-12-20'), mk('2020-01-01')] }, now)
    expect(r.activeDays).toBe(4)
    expect(r.longestRun).toBe(3)
    expect(r.months).toHaveLength(12)
    expect(r.months[11].days).toBe(4)
    expect(r.example).toBe(false)
  })
  it('an empty device gives zeros, not invented numbers', () => {
    const r = computeRecap(empty as never, new Date(2026, 11, 26))
    expect([r.activeDays, r.postcards, r.letters.sealed, r.diary]).toEqual([0, 0, 0, 0])
  })
  it('the example year is marked as an example and is stable', () => {
    const a = sampleRecap('Asha', ['x'], new Date(2026, 11, 26))
    expect(a.example).toBe(true)
    expect(sampleRecap('Asha', ['x'], new Date(2026, 11, 26)).activeDays).toBe(a.activeDays)
  })
})
