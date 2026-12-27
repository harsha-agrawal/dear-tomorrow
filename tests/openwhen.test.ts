import { describe, expect, it } from 'vitest'
import { isReady, matchesFeelings, momentLabel } from '../src/lib/openWhen'

describe('open-when letters', () => {
  it('are ready whenever you choose, dated ones only on their day', () => {
    expect(isReady({ openOn: '', openWhen: 'courage' }, '2026-12-27')).toBe(true)
    expect(isReady({ openOn: '2027-01-01' }, '2026-12-27')).toBe(false)
    expect(isReady({ openOn: '2026-12-27' }, '2026-12-27')).toBe(true)
  })
  it('notice a matching feeling, once, and only if unopened', () => {
    expect(matchesFeelings({ openWhen: 'courage', openedAt: null }, ['anxious'])).toBe(true)
    expect(matchesFeelings({ openWhen: 'courage', openedAt: null }, ['joyful'])).toBe(false)
    expect(matchesFeelings({ openWhen: 'courage', openedAt: 5 }, ['anxious'])).toBe(false)
    expect(matchesFeelings({ openWhen: 'anytime', openedAt: null }, ['sad'])).toBe(false)
    expect(matchesFeelings({ openOn: 'x' } as never, ['sad'])).toBe(false)
  })
  it('labels custom moments too', () => {
    expect(momentLabel({ openWhen: 'courage' })).toBe('Open when I need courage')
    expect(momentLabel({ openWhen: 'I get the job' })).toBe('Open when I get the job')
    expect(momentLabel({})).toBe('')
  })
})
