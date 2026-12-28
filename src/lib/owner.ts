/**
 * Which account the things kept in this browser belong to.
 *
 * Each account gets its own local database, so two people sharing a browser never have their diaries merged.
 * The first person to sign in keeps what is already here (that is how guest things reach the cloud).
 * Anyone after that starts from an empty database of their own, and the first person's is left untouched.
 */
const MAIN = 'dear-tomorrow'
const OKEY = 'dt-owners'

type Book = { active: string; owners: Record<string, string> } // owners: account email -> database name
type User = { id: string; email: string }

let book: Book = { active: MAIN, owners: {} }

function load(): Book {
  try {
    const b = JSON.parse(localStorage.getItem(OKEY) ?? 'null') as Book | null
    if (b && typeof b.active === 'string' && b.owners && typeof b.owners === 'object') book = b
  } catch {
    /* no storage: keep what this tab knows */
  }
  return book
}
function save(b: Book) {
  book = b
  try {
    localStorage.setItem(OKEY, JSON.stringify(b))
  } catch {
    /* remembered for this tab only */
  }
}

// Email rather than id, so someone who deletes their account and signs up again finds their things.
const keyOf = (u: User) => u.email.trim().toLowerCase() || u.id

let current = load().active
let opened = false
let claimedBy: string | null = null

/** The database this tab uses. Fixed from the first call, because pages hold data from it. */
export function localDbName(): string {
  opened = true
  return current
}

/** Points this browser at the account's own database. 'reload' means this tab already shows another one and must restart. */
export function claimLocal(u: User): 'ready' | 'reload' {
  const b = load()
  const key = keyOf(u)
  const taken = Object.values(b.owners).includes(b.active)
  const name = Object.hasOwn(b.owners, key) ? b.owners[key] : taken ? `${MAIN}-${u.id}` : b.active
  save({ active: name, owners: { ...b.owners, [key]: name } })
  if (name !== current) {
    if (opened) return 'reload'
    current = name
  }
  claimedBy = key
  return 'ready'
}

/** True when the database open in this tab is this account's. Nothing may be synced otherwise. */
export function ownsLocal(u: User): boolean {
  return claimedBy === keyOf(u)
}

/** Forgets every other account's database on this browser and returns their names, for "erase everything". */
export function forgetOthers(): string[] {
  const b = load()
  const others = [...new Set([MAIN, ...Object.values(b.owners)])].filter((n) => n !== current)
  save({ active: current, owners: Object.fromEntries(Object.entries(b.owners).filter(([, n]) => n === current)) })
  return others
}
