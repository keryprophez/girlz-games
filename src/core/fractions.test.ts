import { describe, expect, it } from 'vitest'
import { cutChoices, fractionSpeech, isEqualFraction, neededSlices, poolFor, starsFor } from './fractions'

describe('fractions : logique du Goûter à partager', () => {
  it('dit les fractions en vrai français', () => {
    expect(fractionSpeech(1, 2)).toBe('un demi')
    expect(fractionSpeech(1, 3)).toBe('un tiers')
    expect(fractionSpeech(2, 3)).toBe('deux tiers')
    expect(fractionSpeech(3, 4)).toBe('trois quarts')
    expect(fractionSpeech(5, 6)).toBe('cinq sixièmes')
    expect(fractionSpeech(7, 8)).toBe('sept huitièmes')
  })

  it('reconnaît les fractions égales et équivalentes', () => {
    expect(isEqualFraction(3, 4, 3, 4)).toBe(true)
    expect(isEqualFraction(4, 8, 1, 2)).toBe(true)
    expect(isEqualFraction(2, 6, 1, 3)).toBe(true)
    expect(isEqualFraction(6, 8, 3, 4)).toBe(true)
    expect(isEqualFraction(3, 8, 1, 2)).toBe(false)
    expect(isEqualFraction(0, 4, 1, 4)).toBe(false)
  })

  it('chaque niveau a un pool cohérent et divisible exactement', () => {
    for (const tier of ['easy', 'med', 'exp'] as const) {
      const pool = poolFor(tier)
      expect(pool.length).toBeGreaterThanOrEqual(8)
      expect(new Set(pool.map(q => q.key)).size).toBe(pool.length)
      for (const q of pool) {
        const need = neededSlices(q)
        expect(isEqualFraction(need, q.cuts, q.num, q.den)).toBe(true)
        if (q.kind === 'partage') expect(cutChoices(q.cuts)).toContain(q.cuts)
      }
    }
  })

  it('attribue les étoiles sans sanction sévère', () => {
    expect(starsFor(0)).toBe(3)
    expect(starsFor(1)).toBe(3)
    expect(starsFor(3)).toBe(2)
    expect(starsFor(6)).toBe(1)
  })
})
