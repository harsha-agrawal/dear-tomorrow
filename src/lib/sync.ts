/**
 * Cloud save: merges this device with the person's one private snapshot, then writes the merged result back.
 *
 * Rules, kept deliberately simple:
 *  - A record that exists on only one side is kept.
 *  - A record on both sides: the newer `updatedAt` (or `createdAt`) wins; with no timestamps, this device wins.
 *  - Deleting something on one device does not delete it elsewhere (there are no tombstones), so it can come back.
 *  - Device-only things are never uploaded: settings, the house song audio file.
 */
import { useSyncExternalStore } from 'react'
import { BACKUP_STORES, dbGet, dbPut, exportAll, subscribe, validateBackup, type Backup, type StoreName } from './db'
import { ownsLocal } from './owner'
import { MAX_SNAPSHOT_BYTES, cloudConfigured, getSession, pullSnapshot, pushSnapshot, CloudError } from './cloud'

export const SYNC_STORES: StoreName[] = BACKUP_STORES.filter((s) => s !== 'settings')
const LKEY = 'dt-last-sync'

type Row = { id: string; updatedAt?: number; createdAt?: number }
const stamp = (r: Row) => r.updatedAt ?? r.createdAt ?? 0

/** Pure: which of the two versions of a record to keep. */
export function pickNewer<T extends Row>(local: T | undefined, remote: T): T {
  if (!local) return remote
  return stamp(remote) > stamp(local) ? remote : local
}

/** Writes remote records into this device where they are new or newer. Returns how many were written. */
export async function mergeRemote(remote: Backup): Promise<number> {
  let n = 0
  for (const s of SYNC_STORES) {
    for (const r of (remote.data[s] ?? []) as Row[]) {
      const local = await dbGet<Row>(s, r.id)
      const win = pickNewer(local, r)
      if (win !== local) {
        await dbPut(s, win)
        n++
      }
    }
  }
  return n
}

export async function buildSnapshot(): Promise<Backup> {
  const b = await exportAll()
  for (const k of Object.keys(b.data) as StoreName[]) if (!SYNC_STORES.includes(k)) delete b.data[k]
  return b
}

type State = { status: 'idle' | 'syncing' | 'error'; last: number | null; error: string | null }
const readLast = () => {
  try {
    const v = localStorage.getItem(LKEY)
    return v ? Number(v) : null
  } catch {
    return null
  }
}
let state: State = { status: 'idle', last: readLast(), error: null }
const subs = new Set<() => void>()
function set(p: Partial<State>) {
  state = { ...state, ...p }
  subs.forEach((f) => f())
}
export function useSyncState() {
  return useSyncExternalStore(
    (f) => {
      subs.add(f)
      return () => subs.delete(f)
    },
    () => state,
  )
}

let running: Promise<void> | null = null
let applying = false

/** Pull, merge, push. Safe to call often; overlapping calls share one run. */
export function syncNow(): Promise<void> {
  const s = getSession()
  if (!cloudConfigured || !s || !ownsLocal(s.user)) return Promise.resolve()
  if (running) return running
  running = (async () => {
    set({ status: 'syncing', error: null })
    try {
      const remote = await pullSnapshot()
      applying = true
      try {
        if (remote) await mergeRemote(validateBackup(remote.data))
      } finally {
        applying = false
      }
      const snap = await buildSnapshot()
      const size = new Blob([JSON.stringify(snap)]).size
      if (size > MAX_SNAPSHOT_BYTES) throw new CloudError(`Your saved things are ${(size / 1048576).toFixed(1)} MB, over the ${MAX_SNAPSHOT_BYTES / 1048576} MB the free cloud copy allows. Remove a few big photos and try again.`)
      await pushSnapshot(snap)
      const now = Date.now()
      try {
        localStorage.setItem(LKEY, String(now))
      } catch {
        /* fine */
      }
      set({ status: 'idle', last: now, error: null })
    } catch (e) {
      set({ status: 'error', error: e instanceof Error ? e.message : 'Sync failed.' })
    } finally {
      running = null
    }
  })()
  return running
}

/** Starts the background habit: sync once now, then again shortly after anything changes. Returns a stop function. */
export function startAutoSync(): () => void {
  if (!cloudConfigured) return () => undefined
  let timer: number | undefined
  const queue = () => {
    if (applying || !getSession()) return
    window.clearTimeout(timer)
    timer = window.setTimeout(() => void syncNow(), 15_000)
  }
  const offs = SYNC_STORES.map((s) => subscribe(s, queue))
  void syncNow()
  return () => {
    window.clearTimeout(timer)
    offs.forEach((o) => o())
  }
}

