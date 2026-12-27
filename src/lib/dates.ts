export type AtmosId = 'morning' | 'rain' | 'golden' | 'blue' | 'midnight'

export const ATMOS: { id: AtmosId; name: string; blurb: string }[] = [
  { id: 'morning', name: 'Morning light', blurb: 'Pale gold through linen curtains' },
  { id: 'rain', name: 'Rainy afternoon', blurb: 'Soft grey, a cup of something warm' },
  { id: 'golden', name: 'Golden hour', blurb: 'Long amber light across the floor' },
  { id: 'blue', name: 'Blue hour', blurb: 'Dusk at the window, lamp just on' },
  { id: 'midnight', name: 'Midnight', blurb: 'Stars, a candle, nobody awake' },
]

export function atmosphereForHour(h: number): AtmosId {
  if (h >= 5 && h < 11) return 'morning'
  if (h >= 11 && h < 16) return 'rain'
  if (h >= 16 && h < 19) return 'golden'
  if (h >= 19 && h < 22) return 'blue'
  return 'midnight'
}

const pad = (n: number) => String(n).padStart(2, '0')

/** Local calendar day key, e.g. 2026-12-21. */
export function dayKey(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function parseDayKey(k: string): Date {
  const [y, m, d] = k.split('-').map(Number)
  return new Date(y, (m || 1) - 1, d || 1)
}

export function addYears(d: Date, n: number): Date {
  const x = new Date(d)
  x.setFullYear(x.getFullYear() + n)
  return x
}

export function addDays(d: Date, n: number): Date {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export const monthName = (m: number) => MONTHS[m]

export function longDate(d: Date): string {
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`
}
export function shortDateUpper(d: Date): string {
  return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3).toUpperCase()} ${d.getFullYear()}`
}

export type Season = 'spring' | 'summer' | 'autumn' | 'winter'
export function seasonOf(d: Date = new Date()): Season {
  const m = d.getMonth()
  if (m >= 2 && m <= 4) return 'spring'
  if (m >= 5 && m <= 7) return 'summer'
  if (m >= 8 && m <= 10) return 'autumn'
  return 'winter'
}

export function daysUntil(target: Date, from: Date = new Date()): number {
  const a = new Date(from.getFullYear(), from.getMonth(), from.getDate()).getTime()
  const b = new Date(target.getFullYear(), target.getMonth(), target.getDate()).getTime()
  return Math.round((b - a) / 86400000)
}

export function greeting(h: number = new Date().getHours()): string {
  if (h < 5) return 'Still up'
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  if (h < 21) return 'Good evening'
  return 'Good night'
}
