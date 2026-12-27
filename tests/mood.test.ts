import { describe, expect, it } from 'vitest'
import { analyse, entryScore, monthlyMood, partOfDay, words } from '../src/lib/mood'
import type { DiaryEntry } from '../src/lib/types'

const at = (day: string, hour: number, feelings: string[], text = '', extra: Partial<DiaryEntry> = {}): DiaryEntry => {
  const [y, m, d] = day.split('-').map(Number)
  return { id: day + hour + feelings.join(), day, text, createdAt: new Date(y, m - 1, d, hour).getTime(), feelings, ...extra }
}

describe('mood', () => {
  it('scores by the average of the feelings named', () => {
    expect(entryScore({ feelings: ['joyful', 'sad'] })).toBe(0)
    expect(entryScore({ feelings: [] })).toBeNull()
    expect(entryScore({})).toBeNull()
  })
  it('splits the day into parts', () => {
    expect(partOfDay(new Date(2026, 0, 1, 7).getTime())).toBe('Morning')
    expect(partOfDay(new Date(2026, 0, 1, 23).getTime())).toBe('Late night')
    expect(partOfDay(new Date(2026, 0, 1, 2).getTime())).toBe('Late night')
  })
  it('drops short and common words', () => {
    expect(words('I really felt the garden today, quietly')).toEqual(['garden', 'quietly'])
  })
  it('says nothing about patterns until there is enough to go on', () => {
    const i = analyse([at('2026-12-01', 9, ['joyful']), at('2026-12-02', 9, ['sad'])], '2026-12-02')
    expect(i.enough).toBe(false)
    expect(i.notes).toEqual([])
  })
  it('finds a weekday pattern with enough entries', () => {
    const e: DiaryEntry[] = []
    // Mondays heavy, Saturdays light, three of each (2026-11-02 is a Monday)
    for (const d of ['2026-11-02', '2026-11-09', '2026-11-16']) e.push(at(d, 20, ['sad']))
    for (const d of ['2026-11-07', '2026-11-14', '2026-11-21']) e.push(at(d, 20, ['joyful']))
    e.push(at('2026-11-22', 20, ['calm']))
    const i = analyse(e, '2026-11-22')
    expect(i.enough).toBe(true)
    expect(i.notes.join(' ')).toContain('Saturdays')
    expect(i.notes.join(' ')).toContain('Mondays')
    expect(i.range).toBe(3)
  })
  it('counts streaks from today or yesterday', () => {
    const e = [at('2026-12-18', 9, ['calm']), at('2026-12-19', 9, ['calm']), at('2026-12-20', 9, ['calm']), at('2026-12-10', 9, ['calm'])]
    expect(analyse(e, '2026-12-20').currentStreak).toBe(3)
    expect(analyse(e, '2026-12-21').currentStreak).toBe(3)
    expect(analyse(e, '2026-12-23').currentStreak).toBe(0)
    expect(analyse(e, '2026-12-20').longestStreak).toBe(3)
  })
  it('flags three heavy days in a row, and only then', () => {
    const heavy = ['2026-12-18', '2026-12-19', '2026-12-20'].map((d) => at(d, 21, ['lonely']))
    expect(analyse(heavy, '2026-12-20').heavyRun).toBe(true)
    expect(analyse(heavy.slice(1), '2026-12-20').heavyRun).toBe(false)
  })
  it('gives monthly averages only with two or more moods', () => {
    const e = [at('2026-11-01', 9, ['joyful']), at('2026-11-02', 9, ['calm']), at('2026-12-01', 9, ['sad'])]
    expect(monthlyMood(e, [{ y: 2026, m: 10 }, { y: 2026, m: 11 }])).toEqual([1.5, null])
  })
})
