/**
 * "Open when" letters: sealed for a moment, not a date.
 * Nothing enforces the wait. The seal is a promise to yourself, and the diary only notices when a feeling you
 * just wrote matches the moment you picked.
 */
import type { Letter } from './types'

export interface Moment {
  id: string
  label: string
  /** Diary feelings (src/lib/mood.ts) that suggest this is the moment. */
  feelings: string[]
  hint: string
}

export const MOMENTS: Moment[] = [
  { id: 'courage', label: 'I need courage', feelings: ['anxious', 'overwhelmed'], hint: 'For the day you have to do the scary thing.' },
  { id: 'low', label: 'I feel low', feelings: ['sad', 'lonely', 'tired', 'numb'], hint: 'For when everything feels heavy.' },
  { id: 'doubt', label: 'I doubt myself', feelings: ['numb', 'anxious', 'sad'], hint: 'Remind yourself what is true.' },
  { id: 'lost', label: 'I feel lost', feelings: ['numb', 'overwhelmed'], hint: 'For when you cannot see the way.' },
  { id: 'miss', label: 'I miss someone', feelings: ['lonely', 'sad'], hint: 'For the days that ache a little.' },
  { id: 'proud', label: 'I do something I am proud of', feelings: ['proud', 'joyful', 'excited'], hint: 'To celebrate with the person who hoped for it.' },
  { id: 'anytime', label: 'I just want to hear from me', feelings: [], hint: 'No reason needed.' },
]

export const isOpenWhen = (l: Pick<Letter, 'openWhen'>) => !!l.openWhen

export function momentLabel(l: Pick<Letter, 'openWhen'>): string {
  if (!l.openWhen) return ''
  const m = MOMENTS.find((x) => x.id === l.openWhen)
  return 'Open when ' + (m ? m.label : l.openWhen)
}

/** A dated letter is ready on its day. An open-when letter can be opened whenever you decide. */
export const isReady = (l: Pick<Letter, 'openOn' | 'openWhen'>, today: string) => !!l.openWhen || !l.openOn || l.openOn <= today

/** True when a feeling you just wrote matches the moment this letter is waiting for. */
export function matchesFeelings(l: Pick<Letter, 'openWhen' | 'openedAt'>, feelings: string[] | undefined): boolean {
  if (!l.openWhen || l.openedAt || !feelings?.length) return false
  const m = MOMENTS.find((x) => x.id === l.openWhen)
  return !!m && m.feelings.some((f) => feelings.includes(f))
}
