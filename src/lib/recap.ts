import { dayKey } from './dates'
import { hash, mulberry } from './rng'
import { FEELING, analyse, monthlyMood } from './mood'
import type { ActivityMark, Board, DiaryEntry, Letter, Memory, Profile, SavedPostcard, SavedReceipt } from './types'

export interface Recap {
  example: boolean
  from: string // yyyy-mm-dd, first day of the window
  to: string
  months: { label: string; days: number }[] // active days per month, oldest first
  activeDays: number
  longestRun: number
  letters: { sealed: number; opened: number; waiting: number }
  postcards: number
  receipts: number
  diary: number
  photos: number
  boards: number
  mood: RecapMood
  dreams: string[]
  quote: string
  quoteDay: string
}

export interface RecapMood {
  /** Diary pages with at least one feeling picked. */
  logged: number
  /** Share of those pages that lean light, 0 to 1. */
  pleasantShare: number | null
  top: { label: string; colour: string; n: number }[]
  /** Average mood per month, -2 (hard) to +2 (light). Null when a month has fewer than two pages with a feeling. */
  byMonth: (number | null)[]
  range: number
  diaryPhotos: number
}

export interface RecapInput {
  profile: Pick<Profile, 'name' | 'dreams'> | null | undefined
  marks: ActivityMark[]
  letters: Letter[]
  postcards: SavedPostcard[]
  receipts: SavedReceipt[]
  diary: DiaryEntry[]
  memories: Memory[]
  boards: Board[]
}

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const keyOf = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`

/** The twelve calendar months that end with the month of `end` (oldest first). */
function window12(end: Date) {
  const out: { y: number; m: number }[] = []
  for (let i = 11; i >= 0; i--) {
    const d = new Date(end.getFullYear(), end.getMonth() - i, 1)
    out.push({ y: d.getFullYear(), m: d.getMonth() })
  }
  return out
}

function longestRun(days: string[]): number {
  const set = [...new Set(days)].sort()
  let best = 0
  let run = 0
  let prev: Date | null = null
  for (const d of set) {
    const [y, m, dd] = d.split('-').map(Number)
    const t = new Date(y, m - 1, dd)
    run = prev && Math.round((t.getTime() - prev.getTime()) / 86400000) === 1 ? run + 1 : 1
    best = Math.max(best, run)
    prev = t
  }
  return best
}

/** Real numbers from what is stored on this device. Nothing is invented. */
export function computeRecap(i: RecapInput, now = new Date()): Recap {
  const win = window12(now)
  const first = win[0]
  const from = keyOf(first.y, first.m, 1)
  const to = dayKey(now)
  const inWin = (day: string) => day >= from && day <= to
  const days = new Set([...i.marks.map((m) => m.day), ...i.diary.map((d) => d.day), ...i.memories.map((m) => m.day)].filter(inWin))
  const months = win.map(({ y, m }) => ({ label: MON[m], days: [...days].filter((d) => d.startsWith(`${y}-${String(m + 1).padStart(2, '0')}`)).length }))
  const ts = (t: number) => dayKey(new Date(t))
  const sealed = i.letters.filter((l) => inWin(l.sealedOn))
  const earliest = [...i.letters].sort((a, b) => a.createdAt - b.createdAt)[0]
  return {
    example: false,
    from,
    to,
    months,
    activeDays: days.size,
    longestRun: longestRun([...days]),
    letters: { sealed: sealed.length, opened: i.letters.filter((l) => l.openedAt && inWin(ts(l.openedAt))).length, waiting: i.letters.filter((l) => !l.openedAt && (!l.openOn || l.openOn > to)).length },
    postcards: i.postcards.filter((p) => inWin(p.date)).length,
    receipts: i.receipts.filter((r) => inWin(r.date)).length,
    diary: i.diary.filter((d) => inWin(d.day)).length,
    photos: i.memories.filter((m) => inWin(m.day)).length,
    boards: i.boards.length,
    mood: (() => {
      const mine = i.diary.filter((d) => inWin(d.day))
      const a = analyse(mine, to)
      return {
        logged: a.withFeelings,
        pleasantShare: a.pleasantShare,
        top: a.top.slice(0, 5).map((t) => ({ label: FEELING[t.id].label, colour: FEELING[t.id].colour, n: t.n })),
        byMonth: monthlyMood(mine, win),
        range: a.range,
        diaryPhotos: mine.filter((d) => d.photo).length,
      }
    })(),
    dreams: i.profile?.dreams ?? [],
    quote: earliest ? earliest.body.trim().split(/\n/)[0].slice(0, 160) : '',
    quoteDay: earliest ? earliest.sealedOn : '',
  }
}

/** A clearly-labelled imaginary year so someone starting today can see what the recap becomes. Deterministic. */
export function sampleRecap(name: string, dreams: string[], now = new Date()): Recap {
  const r = mulberry(hash('recap' + name))
  const end = new Date(now.getFullYear() + 1, now.getMonth(), now.getDate())
  const win = window12(end)
  const months = win.map(({ m }, k) => ({ label: MON[m], days: Math.round(6 + r() * 6 + k * 0.9) }))
  const activeDays = months.reduce((a, m) => a + m.days, 0)
  return {
    example: true,
    from: keyOf(win[0].y, win[0].m, 1),
    to: dayKey(end),
    months,
    activeDays,
    longestRun: 9 + Math.round(r() * 8),
    letters: { sealed: 4, opened: 3, waiting: 1 },
    postcards: 23,
    receipts: 6,
    diary: 41,
    photos: 18,
    boards: 3,
    mood: {
      logged: 38,
      pleasantShare: 0.64,
      top: [
        { label: 'Hopeful', colour: FEELING.hopeful.colour, n: 9 },
        { label: 'Calm', colour: FEELING.calm.colour, n: 8 },
        { label: 'Tired', colour: FEELING.tired.colour, n: 6 },
        { label: 'Proud', colour: FEELING.proud.colour, n: 5 },
        { label: 'Anxious', colour: FEELING.anxious.colour, n: 4 },
      ],
      byMonth: months.map((_, k) => Math.round((-0.3 + k * 0.1 + (r() - 0.5) * 0.6) * 100) / 100),
      range: 9,
      diaryPhotos: 29,
    },
    dreams,
    quote: `Dear future ${name || 'me'}, today I wrote down ${dreams[0] ?? 'what I want'}. I hope you remember how much you wanted this.`,
    quoteDay: dayKey(now),
  }
}
