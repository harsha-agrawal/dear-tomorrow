import { describe, expect, it } from 'vitest'
import { isPrivateUrl } from '../src/lib/analytics'

describe('addresses kept out of analytics', () => {
  it('blocks gift letters and sign-in links', () => {
    for (const u of ['https://x.dev/gift?d=abc', 'https://x.dev/#/gift?d=abc', 'https://x.dev/account#access_token=a&refresh_token=b', 'https://x.dev/#/access_token=a', 'https://x.dev/login?code=1', 'https://x.dev/?a=1&token_hash=z'])
      expect(isPrivateUrl(u), u).toBe(true)
  })
  it('allows ordinary pages and links shared on social apps', () => {
    for (const u of ['', 'https://x.dev/', 'https://x.dev/board', 'https://x.dev/?fbclid=abc', 'https://x.dev/?igshid=1&utm_source=ig', 'https://x.dev/post-office?open=12'])
      expect(isPrivateUrl(u), u).toBe(false)
  })
})
