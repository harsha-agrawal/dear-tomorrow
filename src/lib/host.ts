/**
 * The Tomorrow FM host. Short recorded lines (see scripts/host), played one after another.
 * They are recordings rather than live text-to-speech so they sound the same, and are audible,
 * on every phone and inside in-app viewers. A recording cannot know your name or your dreams,
 * so those are shown as text beside the voice instead of being spoken.
 * Nothing is sent anywhere, and it only plays when you press the button.
 */
import { FEELING } from './mood'

export interface HostInput {
  hour: number
  hasDreams: boolean
  /** Feeling ids from the most recent diary page that had any. */
  lastFeelings?: string[]
}

export function greetingClip(h: number): string {
  if (h < 5) return 'g_late'
  if (h < 12) return 'g_morning'
  if (h < 17) return 'g_afternoon'
  if (h < 21) return 'g_evening'
  return 'g_night'
}

/** Clip ids in the order they play. */
export function buildScript(i: HostInput): string[] {
  const ids = [greetingClip(i.hour)]
  if (i.hasDreams) ids.push('dream')
  const f = (i.lastFeelings ?? []).find((id) => FEELING[id])
  if (f) ids.push('f_' + f, 'n_' + f)
  ids.push('breath', 'close')
  return ids
}

let audio: HTMLAudioElement | null = null
let token = 0

export type PlayResult = 'done' | 'blocked' | 'error'

/**
 * Play clips in order with a pause between. Call from a click: one <audio> element is reused for every clip,
 * so phones that only allow sound after a tap keep allowing it.
 */
export async function playHost(ids: string[], clips: Record<string, string>, onClip: (id: string) => void): Promise<PlayResult> {
  const mine = ++token
  audio ??= new Audio()
  const a = audio
  a.pause()
  for (const id of ids) {
    if (mine !== token) return 'done'
    const src = clips[id]
    if (!src) continue
    onClip(id)
    a.src = src
    try {
      await a.play()
    } catch {
      return mine === token ? 'blocked' : 'done'
    }
    const ok = await new Promise<boolean>((resolve) => {
      a.onended = () => resolve(true)
      a.onerror = () => resolve(false)
      a.onpause = () => {
        if (mine !== token) resolve(true) // Stop was pressed. A pause also fires at the natural end, so ignore it then.
      }
    })
    if (!ok) return mine === token ? 'error' : 'done'
    await new Promise((r) => window.setTimeout(r, 700))
  }
  return 'done'
}

export function stopHost() {
  token++
  audio?.pause()
}
