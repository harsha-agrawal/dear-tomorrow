import type { AtmosId } from './dates'

export type Place = 'town' | 'paris' | 'sea' | 'mountains' | 'hills'

export type WeatherKind = 'sun' | 'rain' | 'storm' | 'snow' | 'mist' | 'stars' | 'autumn' | 'cloud'

export interface Profile {
  id: 'me'
  name: string
  wake: string
  dreams: string[]
  more: string[]
  leave: string[]
  atmosphere: AtmosId | 'auto'
  meetOn: string // yyyy-mm-dd
  photos: string[] // WebP data URLs, kept small
  createdAt: number
  /** Set whenever the profile is saved. Cloud save uses it to decide which device's copy is newer. */
  updatedAt?: number
  /** Personal touches for the room. All optional. */
  houseName?: string
  /** A picture hung on the room's wall, chosen on its own. */
  wallPhoto?: string
  wallCaption?: string
  /** Wall colour of the room. Absent means the default warm paper. */
  wall?: 'sage' | 'rose' | 'dusk'
  motto?: string
  /** What the room's window looks out on. All parts optional; absent means the default town, and the real time and weather. */
  view?: { place?: Place; time?: AtmosId | 'auto'; weather?: WeatherKind | 'auto' }
  song?: { title: string; artist: string; hasFile: boolean }
}

export interface Settings {
  id: 'me'
  weather: WeatherKind | 'auto'
  quality: 'low' | 'medium' | 'high'
  sound: boolean
  reducedMotion: boolean | null // null = follow the system
  visited: Record<string, number>
}

export interface DiaryEntry {
  id: string
  day: string
  /** Older entries were answers to a daily question. New ones are free writing and leave this empty. */
  prompt?: string
  text: string
  createdAt: number
  updatedAt?: number
  /** Feeling ids from src/lib/mood.ts, up to three. */
  feelings?: string[]
  /** What the day was about, from a short fixed list. */
  about?: string[]
  /** One small picture for the day, compressed. */
  photo?: string
}

export interface Intention {
  id: string
  day: string
  text: string
  kind: 'intention' | 'milestone'
  done: boolean
  createdAt: number
}

export interface Memory {
  id: string
  photo: string // WebP data URL
  filter: 'none' | 'warm' | 'fade' | 'mono' | 'dusk'
  caption: string
  prompt: string
  day: string
  aspiration: string // interest id or ''
  createdAt: number
}

export interface Letter {
  id: string
  kind: string
  title: string
  body: string
  stationery: 'cream' | 'blue' | 'rose' | 'sage'
  signature: string
  sealedOn: string
  /** yyyy-mm-dd. Empty for an open-when letter, which has no date. */
  openOn: string
  /** A moment id from src/lib/openWhen.ts, or free text. Set instead of a date. */
  openWhen?: string
  openedAt: number | null
  location: 'device'
  createdAt: number
}

export interface SavedPostcard {
  id: string
  seed: string
  interest: string
  place: string
  message: string
  signoff: string
  date: string
  postmark: string
  createdAt: number
}

export interface SavedReceipt {
  id: string
  theme: string
  date: string
  destination: string
  items: { text: string; qty: string }[]
  createdAt: number
}

export interface BoardItemMeta {
  action?: string
  memoryId?: string
}

export interface Board {
  id: string
  name: string
  format: 'portrait' | 'landscape' | 'square' | 'a3' | 'calendar'
  background: string
  json: string // fabric canvas JSON
  thumb: string // small data URL
  createdAt: number
  updatedAt: number
}

export interface Lantern {
  id: string
  text: string
  createdAt: number
  seed: number
}

export interface ActivityMark {
  id: string
  kind: string
  day: string
  createdAt: number
}

export const INTERESTS: { id: string; label: string }[] = [
  { id: 'career', label: 'Work I love' },
  { id: 'money', label: 'Financial independence' },
  { id: 'love', label: 'Relationships' },
  { id: 'health', label: 'Health' },
  { id: 'creative', label: 'Creativity' },
  { id: 'travel', label: 'Travel' },
  { id: 'learning', label: 'Learning' },
  { id: 'peace', label: 'Peace' },
  { id: 'adventure', label: 'Adventure' },
]

export const interestLabel = (id: string) => INTERESTS.find((i) => i.id === id)?.label ?? id
