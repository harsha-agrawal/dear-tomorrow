import { describe, expect, it } from 'vitest'
import { buildScript, greetingClip } from '../src/lib/host'
import { TEXTS } from '../src/content/hostClips'

describe('host script', () => {
  it('picks a greeting for the time of day', () => {
    expect(greetingClip(3)).toBe('g_late')
    expect(greetingClip(8)).toBe('g_morning')
    expect(greetingClip(14)).toBe('g_afternoon')
    expect(greetingClip(19)).toBe('g_evening')
    expect(greetingClip(23)).toBe('g_night')
  })
  it('adds the dream line and the last feeling when there are any', () => {
    expect(buildScript({ hour: 8, hasDreams: true, lastFeelings: ['tired'] })).toEqual(['g_morning', 'dream', 'f_tired', 'n_tired', 'breath', 'close'])
  })
  it('still works with nothing filled in', () => {
    expect(buildScript({ hour: 23, hasDreams: false })).toEqual(['g_night', 'breath', 'close'])
  })
  it('has a recording for every clip it can ask for', () => {
    for (const h of [1, 8, 14, 19, 23]) expect(TEXTS[greetingClip(h)]).toBeTruthy()
    for (const f of ['joyful', 'excited', 'proud', 'grateful', 'hopeful', 'calm', 'tired', 'numb', 'anxious', 'angry', 'sad', 'lonely', 'overwhelmed']) {
      expect(TEXTS['f_' + f]).toBeTruthy()
      expect(TEXTS['n_' + f]).toBeTruthy()
    }
  })
})
