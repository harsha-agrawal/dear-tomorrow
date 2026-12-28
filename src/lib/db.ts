/**
 * Guest-mode persistence. Everything lives in this browser's IndexedDB.
 * If IndexedDB is unavailable (some private windows), it falls back to memory and says so.
 */
import { useCallback, useEffect, useState } from 'react'
import { forgetOthers, localDbName } from './owner'

export const STORES = ['profile', 'settings', 'boards', 'memories', 'diary', 'intentions', 'letters', 'postcards', 'receipts', 'lanterns', 'activity', 'media'] as const
/** Stores that go into a backup file. Media holds the person's own audio file and stays on this device. */
export const BACKUP_STORES = STORES.filter((s) => s !== 'media')
export type StoreName = (typeof STORES)[number]

const DB_VERSION = 2

let dbPromise: Promise<IDBDatabase | null> | null = null
const memory = new Map<StoreName, Map<string, unknown>>()
let persistent = true

type Listener = () => void
const listeners = new Map<StoreName, Set<Listener>>()

function open(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise
  dbPromise = new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') throw new Error('no idb')
      const req = indexedDB.open(localDbName(), DB_VERSION)
      req.onupgradeneeded = () => {
        const db = req.result
        for (const s of STORES) if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: 'id' })
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => {
        persistent = false
        resolve(null)
      }
      req.onblocked = () => {
        persistent = false
        resolve(null)
      }
    } catch {
      persistent = false
      resolve(null)
    }
  })
  return dbPromise
}

function mem(store: StoreName) {
  let m = memory.get(store)
  if (!m) memory.set(store, (m = new Map()))
  return m
}

function wrap<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((res, rej) => {
    req.onsuccess = () => res(req.result)
    req.onerror = () => rej(req.error)
  })
}

function emit(store: StoreName) {
  listeners.get(store)?.forEach((l) => l())
}

export function isPersistent() {
  return persistent
}

export async function dbGet<T>(store: StoreName, id: string): Promise<T | undefined> {
  const db = await open()
  if (!db) return mem(store).get(id) as T | undefined
  return wrap<T | undefined>(db.transaction(store).objectStore(store).get(id))
}

export async function dbAll<T>(store: StoreName): Promise<T[]> {
  const db = await open()
  if (!db) return Array.from(mem(store).values()) as T[]
  return wrap<T[]>(db.transaction(store).objectStore(store).getAll())
}

export async function dbPut<T extends { id: string }>(store: StoreName, value: T): Promise<void> {
  const db = await open()
  if (!db) mem(store).set(value.id, value)
  else {
    try {
      await wrap(db.transaction(store, 'readwrite').objectStore(store).put(value))
    } catch (e) {
      // Most likely the browser's storage quota. Keep the app working from memory for this session.
      persistent = false
      mem(store).set(value.id, value)
      emit(store)
      throw e
    }
  }
  emit(store)
}

export async function dbDelete(store: StoreName, id: string): Promise<void> {
  const db = await open()
  if (!db) mem(store).delete(id)
  else await wrap(db.transaction(store, 'readwrite').objectStore(store).delete(id))
  emit(store)
}

export async function dbClear(store: StoreName): Promise<void> {
  const db = await open()
  if (!db) mem(store).clear()
  else await wrap(db.transaction(store, 'readwrite').objectStore(store).clear())
  emit(store)
}

/** Erases everything on this browser, including the separate databases of other accounts that signed in here. */
export async function eraseDevice(): Promise<void> {
  for (const s of STORES) await dbClear(s)
  if (typeof indexedDB !== 'undefined') for (const name of forgetOthers()) indexedDB.deleteDatabase(name)
}

export function subscribe(store: StoreName, l: Listener): () => void {
  let s = listeners.get(store)
  if (!s) listeners.set(store, (s = new Set()))
  s.add(l)
  return () => s!.delete(l)
}

/** All records of a store, kept fresh. `ready` is false until the first read lands. */
export function useStore<T extends { id: string }>(store: StoreName): { items: T[]; ready: boolean } {
  const [items, setItems] = useState<T[]>([])
  const [ready, setReady] = useState(false)
  const load = useCallback(() => {
    dbAll<T>(store).then((a) => {
      setItems(a)
      setReady(true)
    })
  }, [store])
  useEffect(() => {
    load()
    return subscribe(store, load)
  }, [store, load])
  return { items, ready }
}

export function useDoc<T extends { id: string }>(store: StoreName, id: string): { doc: T | undefined; ready: boolean } {
  const [doc, setDoc] = useState<T | undefined>(undefined)
  const [ready, setReady] = useState(false)
  const load = useCallback(() => {
    dbGet<T>(store, id).then((d) => {
      setDoc(d)
      setReady(true)
    })
  }, [store, id])
  useEffect(() => {
    load()
    return subscribe(store, load)
  }, [store, load])
  return { doc, ready }
}

export async function markActivity(kind: string): Promise<void> {
  const now = Date.now()
  const d = new Date(now)
  const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  await dbPut('activity', { id: `${kind}:${now}`, kind, day, createdAt: now })
}

/* ---------------- backup / restore ---------------- */

export interface Backup {
  app: 'dear-tomorrow'
  version: 1
  exportedAt: string
  data: Partial<Record<StoreName, unknown[]>>
}

export async function exportAll(): Promise<Backup> {
  const data: Backup['data'] = {}
  for (const s of BACKUP_STORES) data[s] = await dbAll(s)
  return { app: 'dear-tomorrow', version: 1, exportedAt: new Date().toISOString(), data }
}

export function validateBackup(x: unknown): Backup {
  if (!x || typeof x !== 'object') throw new Error('That file is not a Dear Tomorrow backup.')
  const b = x as Backup
  if (b.app !== 'dear-tomorrow' || b.version !== 1 || typeof b.data !== 'object' || !b.data) throw new Error('That file is not a Dear Tomorrow backup.')
  for (const s of BACKUP_STORES) {
    const arr = b.data[s]
    if (arr === undefined) continue
    if (!Array.isArray(arr)) throw new Error(`The "${s}" section of the backup is damaged.`)
    for (const row of arr) if (!row || typeof (row as { id?: unknown }).id !== 'string') throw new Error(`The "${s}" section of the backup is damaged.`)
  }
  return b
}

/** Merge keeps what is already here; replace wipes this browser first. Returns how many records were written. */
export async function importAll(b: Backup, mode: 'merge' | 'replace'): Promise<number> {
  let n = 0
  for (const s of BACKUP_STORES) {
    if (mode === 'replace') await dbClear(s)
    for (const row of (b.data[s] ?? []) as { id: string }[]) {
      if (mode === 'merge' && (s === 'profile' || s === 'settings')) {
        const existing = await dbGet(s, row.id)
        if (existing) continue
      }
      await dbPut(s, row)
      n++
    }
  }
  return n
}

export async function storageEstimate(): Promise<{ used: number; quota: number } | null> {
  try {
    if (navigator.storage?.estimate) {
      const e = await navigator.storage.estimate()
      return { used: e.usage ?? 0, quota: e.quota ?? 0 }
    }
  } catch {
    /* ignore */
  }
  return null
}

export async function requestPersistence(): Promise<boolean> {
  try {
    return (await navigator.storage?.persist?.()) ?? false
  } catch {
    return false
  }
}
