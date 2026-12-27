/**
 * The house song. It is the person's own audio file, kept in this browser only.
 * Nothing is fetched, nothing is scraped, and it never plays until they press play.
 */
import { useSyncExternalStore } from 'react'
import { dbDelete, dbGet, dbPut } from './db'

export const MAX_SONG_BYTES = 12 * 1024 * 1024

interface MediaRow {
  id: 'song'
  blob: Blob
  name: string
}

type State = { playing: boolean; loaded: boolean; error: string | null }
let state: State = { playing: false, loaded: false, error: null }
const subs = new Set<() => void>()
let audio: HTMLAudioElement | null = null
let url: string | null = null

function set(p: Partial<State>) {
  state = { ...state, ...p }
  subs.forEach((f) => f())
}

function el() {
  if (!audio) {
    audio = new Audio()
    audio.loop = true
    audio.preload = 'auto'
    audio.addEventListener('play', () => set({ playing: true }))
    audio.addEventListener('pause', () => set({ playing: false }))
    audio.addEventListener('error', () => set({ playing: false, error: 'This browser cannot play that file.' }))
  }
  return audio
}

function drop() {
  if (audio) {
    audio.pause()
    audio.removeAttribute('src')
    audio.load()
  }
  if (url) URL.revokeObjectURL(url)
  url = null
  set({ playing: false, loaded: false })
}

/** Load a stored file into the player. Never plays. */
export async function loadSong(): Promise<boolean> {
  if (state.loaded) return true
  const row = await dbGet<MediaRow>('media', 'song')
  if (!row) return false
  url = URL.createObjectURL(row.blob)
  el().src = url
  set({ loaded: true, error: null })
  return true
}

export function validateSongFile(f: { size: number; type: string; name: string }): string | null {
  if (f.size > MAX_SONG_BYTES) return `That file is ${(f.size / 1048576).toFixed(1)} MB. Please pick one under ${MAX_SONG_BYTES / 1048576} MB.`
  const okType = f.type.startsWith('audio/') || /\.(mp3|m4a|aac|wav|ogg|oga|flac|opus|weba)$/i.test(f.name)
  return okType ? null : 'That does not look like an audio file.'
}

export async function saveSong(file: File): Promise<string | null> {
  const bad = validateSongFile(file)
  if (bad) return bad
  drop()
  await dbPut<MediaRow>('media', { id: 'song', blob: file, name: file.name })
  await loadSong()
  return null
}

export async function removeSong() {
  drop()
  await dbDelete('media', 'song')
}

/** Call from a click or key press only. */
export async function toggleSong() {
  if (!(await loadSong())) return
  const a = el()
  if (a.paused) {
    try {
      await a.play()
    } catch {
      set({ playing: false, error: 'The browser blocked playback. Press play again.' })
    }
  } else a.pause()
}

export function useSong() {
  return useSyncExternalStore(
    (f) => {
      subs.add(f)
      return () => subs.delete(f)
    },
    () => state,
  )
}
