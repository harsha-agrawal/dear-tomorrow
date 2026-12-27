/**
 * Feelings, and what a diary can gently notice about them.
 * Everything here is arithmetic on entries stored on this device. It describes; it does not diagnose.
 */
import type { DiaryEntry } from './types'

export interface Feeling {
  id: string
  label: string
  /** -2 hard, +2 light */
  valence: number
  energy: 'high' | 'low'
  colour: string
  nudge: string
}

export const FEELINGS: Feeling[] = [
  { id: 'joyful', label: 'Joyful', valence: 2, energy: 'high', colour: '#e0b25c', nudge: 'What made today feel bright? Keep the small details.' },
  { id: 'excited', label: 'Excited', valence: 2, energy: 'high', colour: '#d98c5f', nudge: 'What are you looking forward to, and what is one step toward it?' },
  { id: 'proud', label: 'Proud', valence: 2, energy: 'high', colour: '#b47b74', nudge: 'What did you do that the earlier you would be glad about?' },
  { id: 'grateful', label: 'Grateful', valence: 2, energy: 'low', colour: '#929c83', nudge: 'Who or what helped today, even a little?' },
  { id: 'hopeful', label: 'Hopeful', valence: 1, energy: 'high', colour: '#a9b88a', nudge: 'What are you hoping for? Write it as if it already happened.' },
  { id: 'calm', label: 'Calm', valence: 1, energy: 'low', colour: '#7f9aa6', nudge: 'What helped you feel settled? You may want it again.' },
  { id: 'tired', label: 'Tired', valence: -1, energy: 'low', colour: '#8b8f99', nudge: 'What took the most out of you today? What would rest look like?' },
  { id: 'numb', label: 'Flat', valence: -1, energy: 'low', colour: '#a79f96', nudge: 'If the flatness had a shape or a colour, what would it be?' },
  { id: 'anxious', label: 'Anxious', valence: -1.5, energy: 'high', colour: '#6f7d92', nudge: 'What is the worry, in one sentence? Which part is yours to act on?' },
  { id: 'angry', label: 'Angry', valence: -1.5, energy: 'high', colour: '#a8543f', nudge: 'What mattered to you that felt crossed? Say it plainly here first.' },
  { id: 'sad', label: 'Sad', valence: -2, energy: 'low', colour: '#4d6a8c', nudge: 'What are you missing, or what did you hope would be different?' },
  { id: 'lonely', label: 'Lonely', valence: -2, energy: 'low', colour: '#5f6f84', nudge: 'Who would you want to hear from? What is one small way to reach out?' },
  { id: 'overwhelmed', label: 'Overwhelmed', valence: -2, energy: 'high', colour: '#7c6a5f', nudge: 'List everything on your mind, then circle just one thing for tomorrow.' },
]
export const FEELING = Object.fromEntries(FEELINGS.map((f) => [f.id, f])) as Record<string, Feeling>

export const ABOUT = ['Study or work', 'Family', 'Friends', 'Sleep', 'Body', 'Money', 'Time alone', 'Something new'] as const

export const WRITING_NUDGES = [
  'Anything at all. A sentence is enough.',
  'What was the best minute of today?',
  'What is on your mind that you have not said out loud?',
  'What did you notice today that you usually miss?',
  'What would you tell a friend who had your day?',
  'What are you carrying into tomorrow?',
  'What surprised you today?',
]

export function entryScore(e: Pick<DiaryEntry, 'feelings'>): number | null {
  const v = (e.feelings ?? []).map((id) => FEELING[id]?.valence).filter((x): x is number => typeof x === 'number')
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null
}

export type Part = 'Morning' | 'Afternoon' | 'Evening' | 'Late night'
export function partOfDay(ts: number): Part {
  const h = new Date(ts).getHours()
  if (h >= 5 && h < 12) return 'Morning'
  if (h >= 12 && h < 17) return 'Afternoon'
  if (h >= 17 && h < 22) return 'Evening'
  return 'Late night'
}

const WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const parseDay = (d: string) => {
  const [y, m, dd] = d.split('-').map(Number)
  return new Date(y, m - 1, dd)
}

const STOP = new Set(
  'about after again also always because been before being cannot could didnt does doing dont down each even every feel felt from gave have having here just kind know like little made make many more most much myself only other over really said same should since some still such take than that their them then there these they thing think this those through today very want went were what when where which while will with would your yours'.split(' '),
)

export function words(text: string): string[] {
  return (text.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter((w) => !STOP.has(w))
}

export interface Bucket {
  label: string
  avg: number | null
  n: number
}

export interface Insights {
  entries: number
  days: number
  withFeelings: number
  photoDays: number
  currentStreak: number
  longestStreak: number
  top: { id: string; n: number }[]
  /** How many different feelings you have named. Naming more kinds tends to go with handling them more easily. */
  range: number
  pleasantShare: number | null
  byWeekday: Bucket[]
  byPart: Bucket[]
  byAbout: Bucket[]
  lighterWords: string[]
  harderWords: string[]
  heavyRun: boolean
  notes: string[]
  enough: boolean
}

const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null)
const MIN_BUCKET = 3

function streaks(days: string[], today: string) {
  const set = [...new Set(days)].sort()
  let best = 0
  let run = 0
  let prev: Date | null = null
  for (const d of set) {
    const t = parseDay(d)
    run = prev && Math.round((t.getTime() - prev.getTime()) / 86400000) === 1 ? run + 1 : 1
    best = Math.max(best, run)
    prev = t
  }
  // current streak counts back from today, or from yesterday if today is still empty
  const have = new Set(set)
  let cur = 0
  const d = parseDay(today)
  if (!have.has(today)) d.setDate(d.getDate() - 1)
  for (;;) {
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    if (!have.has(k)) break
    cur++
    d.setDate(d.getDate() - 1)
  }
  return { cur, best }
}

export function analyse(entries: DiaryEntry[], today: string): Insights {
  const scored = entries.map((e) => ({ e, s: entryScore(e) })).filter((x): x is { e: DiaryEntry; s: number } => x.s !== null)
  const counts = new Map<string, number>()
  for (const { e } of scored) for (const f of e.feelings ?? []) if (FEELING[f]) counts.set(f, (counts.get(f) ?? 0) + 1)
  const top = [...counts].sort((a, b) => b[1] - a[1]).map(([id, n]) => ({ id, n }))

  const wk: number[][] = WEEK.map(() => [])
  const pt: Record<Part, number[]> = { Morning: [], Afternoon: [], Evening: [], 'Late night': [] }
  const ab = new Map<string, number[]>()
  for (const { e, s } of scored) {
    wk[parseDay(e.day).getDay()].push(s)
    pt[partOfDay(e.createdAt)].push(s)
    for (const a of e.about ?? []) ab.set(a, [...(ab.get(a) ?? []), s])
  }
  const byWeekday: Bucket[] = WEEK.map((label, i) => ({ label, avg: avg(wk[i]), n: wk[i].length }))
  const byPart: Bucket[] = (Object.keys(pt) as Part[]).map((label) => ({ label, avg: avg(pt[label]), n: pt[label].length }))
  const byAbout: Bucket[] = [...ab].map(([label, v]) => ({ label, avg: avg(v), n: v.length })).sort((a, b) => (a.avg ?? 0) - (b.avg ?? 0))

  // words that turn up more on lighter days than harder ones, and the other way round
  const good = new Map<string, number>()
  const hard = new Map<string, number>()
  for (const { e, s } of scored) {
    const target = s > 0 ? good : s < 0 ? hard : null
    if (!target) continue
    for (const w of new Set(words(e.text))) target.set(w, (target.get(w) ?? 0) + 1)
  }
  const lean = (a: Map<string, number>, b: Map<string, number>) =>
    [...a]
      .filter(([w, n]) => n >= 2 && n > (b.get(w) ?? 0))
      .sort((x, y) => y[1] - (b.get(y[0]) ?? 0) - (x[1] - (b.get(x[0]) ?? 0)))
      .slice(0, 5)
      .map(([w]) => w)

  // three days in a row where the day's mood averaged in the hard range
  const dayScore = new Map<string, number[]>()
  for (const { e, s } of scored) dayScore.set(e.day, [...(dayScore.get(e.day) ?? []), s])
  const dayKeys = [...dayScore.keys()].sort()
  let heavyRun = false
  const dd = parseDay(today)
  let hardDays = 0
  for (let i = 0; i < 3; i++) {
    const k = `${dd.getFullYear()}-${String(dd.getMonth() + 1).padStart(2, '0')}-${String(dd.getDate()).padStart(2, '0')}`
    const v = dayScore.get(k)
    if (v && (avg(v) ?? 0) <= -1.25) hardDays++
    dd.setDate(dd.getDate() - 1)
  }
  heavyRun = hardDays >= 3 && dayKeys.length >= 3

  const allDays = entries.map((e) => e.day)
  const st = streaks(allDays, today)
  const pleasant = scored.filter((x) => x.s > 0).length
  const enough = scored.length >= 7

  const notes: string[] = []
  if (enough) {
    const wkOk = byWeekday.filter((b) => b.n >= MIN_BUCKET && b.avg !== null)
    if (wkOk.length >= 2) {
      const hi = [...wkOk].sort((a, b) => b.avg! - a.avg!)[0]
      const lo = [...wkOk].sort((a, b) => a.avg! - b.avg!)[0]
      if (hi.avg! - lo.avg! >= 0.5) notes.push(`Your lighter days tend to land on ${hi.label}s, and your heavier ones on ${lo.label}s.`)
    }
    const ptOk = byPart.filter((b) => b.n >= MIN_BUCKET && b.avg !== null)
    if (ptOk.length >= 2) {
      const hi = [...ptOk].sort((a, b) => b.avg! - a.avg!)[0]
      const lo = [...ptOk].sort((a, b) => a.avg! - b.avg!)[0]
      if (hi.avg! - lo.avg! >= 0.5) notes.push(`You write lighter in the ${hi.label.toLowerCase()} and heavier in the ${lo.label.toLowerCase()}.`)
    }
    const abOk = byAbout.filter((b) => b.n >= MIN_BUCKET && b.avg !== null)
    if (abOk.length >= 2) {
      const lo = abOk[0]
      const hi = abOk[abOk.length - 1]
      if (hi.avg! - lo.avg! >= 0.5) notes.push(`Days about “${hi.label.toLowerCase()}” feel lightest. Days about “${lo.label.toLowerCase()}” feel heaviest.`)
    }
    const withPic = scored.filter((x) => x.e.photo).map((x) => x.s)
    const noPic = scored.filter((x) => !x.e.photo).map((x) => x.s)
    if (withPic.length >= MIN_BUCKET && noPic.length >= MIN_BUCKET) {
      const d = (avg(withPic) ?? 0) - (avg(noPic) ?? 0)
      if (Math.abs(d) >= 0.5) notes.push(d > 0 ? 'Days you add a picture tend to be lighter days.' : 'Days you add a picture tend to be harder days. Maybe you reach for the camera when you need to hold on to something.')
    }
    if (top.length) notes.push(`The feeling you name most is ${FEELING[top[0].id].label.toLowerCase()}.`)
    notes.push(`You have named ${counts.size} different ${counts.size === 1 ? 'feeling' : 'feelings'}. Finding exact words for a feeling is a skill that grows with practice.`)
  }

  return {
    entries: entries.length,
    days: new Set(allDays).size,
    withFeelings: scored.length,
    photoDays: new Set(entries.filter((e) => e.photo).map((e) => e.day)).size,
    currentStreak: st.cur,
    longestStreak: st.best,
    top,
    range: counts.size,
    pleasantShare: scored.length ? pleasant / scored.length : null,
    byWeekday,
    byPart,
    byAbout,
    lighterWords: lean(good, hard),
    harderWords: lean(hard, good),
    heavyRun,
    notes,
    enough,
  }
}

/** One number per calendar month, for the year recap. Months with fewer than two moods show nothing. */
export function monthlyMood(entries: DiaryEntry[], months: { y: number; m: number }[]): (number | null)[] {
  return months.map(({ y, m }) => {
    const p = `${y}-${String(m + 1).padStart(2, '0')}`
    const v = entries.filter((e) => e.day.startsWith(p)).map(entryScore).filter((x): x is number => x !== null)
    return v.length >= 2 ? avg(v) : null
  })
}
