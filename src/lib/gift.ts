import { dayKey } from './dates'

/**
 * Letters for two. The whole letter travels inside the link (no server, nothing stored anywhere), so anyone who has the
 * link could read it by decoding it. The "opens on" date is a courtesy enforced by this page, not a security feature.
 */
export interface Gift {
  v: 1
  from: string
  to: string
  body: string
  openOn: string // yyyy-mm-dd
}

export const GIFT_MAX_BODY = 1200
const clean = (s: unknown, n: number) => (typeof s === 'string' ? s.slice(0, n) : '')

export function encodeGift(g: Gift): string {
  const bytes = new TextEncoder().encode(JSON.stringify(g))
  let bin = ''
  bytes.forEach((b) => (bin += String.fromCharCode(b)))
  return btoa(bin).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

export function decodeGift(s: string | null): Gift | null {
  if (!s || s.length > 8000) return null
  try {
    const bin = atob(s.replaceAll('-', '+').replaceAll('_', '/'))
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0))
    const o = JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>
    const openOn = clean(o.openOn, 10)
    const body = clean(o.body, GIFT_MAX_BODY).trim()
    if (o.v !== 1 || !/^\d{4}-\d{2}-\d{2}$/.test(openOn) || !body) return null
    return { v: 1, from: clean(o.from, 40), to: clean(o.to, 40), body, openOn }
  } catch {
    return null
  }
}

export const giftUnlocked = (g: Gift, today = dayKey()) => g.openOn <= today
