import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { dbAll, dbClear, dbPut, exportAll, importAll, validateBackup, STORES } from '../src/lib/db'

beforeEach(async () => {
  for (const s of STORES) await dbClear(s)
})

describe('backup and restore', () => {
  it('round-trips data', async () => {
    await dbPut('diary', { id: 'd1', day: '2026-12-25', prompt: 'p', text: 'hello', createdAt: 1 })
    await dbPut('lanterns', { id: 'l1', text: 'a wish', createdAt: 1, seed: 5 })
    const b = await exportAll()
    for (const s of STORES) await dbClear(s)
    expect(await dbAll('diary')).toHaveLength(0)
    const n = await importAll(validateBackup(JSON.parse(JSON.stringify(b))), 'replace')
    expect(n).toBe(2)
    expect(await dbAll('diary')).toHaveLength(1)
  })

  it('keeps the personal audio file out of backups', async () => {
    await dbPut('media', { id: 'song', blob: new Blob(['x']), name: 'a.mp3' })
    await dbPut('lanterns', { id: 'l1', text: 'a wish', createdAt: 1, seed: 5 })
    const b = await exportAll()
    expect(b.data.media).toBeUndefined()
    expect(JSON.stringify(b)).not.toContain('a.mp3')
    expect(await dbAll('media')).toHaveLength(1)
  })

  it('merge keeps an existing profile', async () => {
    await dbPut('profile', { id: 'me', name: 'Keep me' })
    await importAll({ app: 'dear-tomorrow', version: 1, exportedAt: '', data: { profile: [{ id: 'me', name: 'Overwrite' }] } }, 'merge')
    expect((await dbAll<{ name: string }>('profile'))[0].name).toBe('Keep me')
  })

  it('rejects files that are not backups', () => {
    expect(() => validateBackup(null)).toThrow()
    expect(() => validateBackup({ app: 'something-else' })).toThrow()
    expect(() => validateBackup({ app: 'dear-tomorrow', version: 1, data: { diary: [{ no: 'id' }] } })).toThrow(/damaged/)
    expect(() => validateBackup({ app: 'dear-tomorrow', version: 1, data: { diary: 'nope' } })).toThrow(/damaged/)
  })
})
