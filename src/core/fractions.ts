/* @version 2026-12-03 18:22 */
/* LE GOÛTER À PARTAGER (Apprendre) — logique pure des fractions et du partage
   équitable, sans DOM ni canvas. Testée dans `fractions.test.ts`.
   - Fleur (6 ans) : partager une tarte / pizza / tablette de chocolat entre 2
     ou 4 amis (couper puis distribuer), plus les premières fractions (1/2,
     1/4, 3/4).
   - Éclair (7-8 ans) : partager en 3, 4 ou 6, et servir des fractions (1/3,
     2/3, 3/4, 5/6, 3/8…).
   - Flamme (8 ans+) : fractions sur 6 et 8 parts + fractions équivalentes
     (servir 1/2 sur une tarte coupée en 6 ou 8, 2/3 sur 6, 3/4 sur 8…). */

import type { Keyed } from './facts'
import type { Tier } from './types'

export type Food = 'tarte' | 'pizza' | 'chocolat'
export type RoundKind = 'partage' | 'fraction' | 'equiv'

export interface FractionQ extends Keyed {
  kind: RoundKind
  /** Fraction demandée : `num / den`. Pour `partage`, `num = 1`, `den = nb d'amis`. */
  num: number
  den: number
  /** Nombre de parts découpées sur le plat (pour `partage` : cible de découpe ; pour `fraction`/`equiv` : déjà coupé). */
  cuts: number
  food: Food
}

const NUM_WORDS: Record<number, string> = {
  1: 'un', 2: 'deux', 3: 'trois', 4: 'quatre', 5: 'cinq', 6: 'six', 7: 'sept', 8: 'huit'
}

/** Nom parlé en français d'une fraction (pour `ctx.say`, contenu pédagogique pur). */
export function fractionSpeech(num: number, den: number): string {
  const n = NUM_WORDS[num] ?? String(num)
  if (den === 2) return num === 1 ? 'un demi' : `${n} demis`
  if (den === 3) return num === 1 ? 'un tiers' : `${n} tiers`
  if (den === 4) return num === 1 ? 'un quart' : `${n} quarts`
  if (den === 6) return num === 1 ? 'un sixième' : `${n} sixièmes`
  if (den === 8) return num === 1 ? 'un huitième' : `${n} huitièmes`
  return `${num} sur ${den}`
}

/** Vrai si `picked` parts sur `cuts` valent exactement `targetNum / targetDen`. */
export function isEqualFraction(picked: number, cuts: number, targetNum: number, targetDen: number): boolean {
  if (cuts <= 0 || targetDen <= 0 || picked < 0 || picked > cuts) return false
  return picked * targetDen === targetNum * cuts
}

/** Nombre de parts à sélectionner pour répondre à une question `fraction` ou `equiv`. */
export function neededSlices(q: FractionQ): number {
  return Math.round((q.num * q.cuts) / q.den)
}

/** Liste des questions disponibles pour un niveau donné (tirées sans remise par `recall('gouter')`). */
export function poolFor(tier: Tier): FractionQ[] {
  if (tier === 'easy') {
    return [
      { key: 'p:2:tarte', kind: 'partage', num: 1, den: 2, cuts: 2, food: 'tarte' },
      { key: 'p:2:chocolat', kind: 'partage', num: 1, den: 2, cuts: 2, food: 'chocolat' },
      { key: 'p:4:pizza', kind: 'partage', num: 1, den: 4, cuts: 4, food: 'pizza' },
      { key: 'p:4:tarte', kind: 'partage', num: 1, den: 4, cuts: 4, food: 'tarte' },
      { key: 'f:1/2:tarte', kind: 'fraction', num: 1, den: 2, cuts: 2, food: 'tarte' },
      { key: 'f:1/2:chocolat', kind: 'fraction', num: 1, den: 2, cuts: 2, food: 'chocolat' },
      { key: 'f:1/4:pizza', kind: 'fraction', num: 1, den: 4, cuts: 4, food: 'pizza' },
      { key: 'f:3/4:tarte', kind: 'fraction', num: 3, den: 4, cuts: 4, food: 'tarte' },
      { key: 'f:2/4:chocolat', kind: 'fraction', num: 2, den: 4, cuts: 4, food: 'chocolat' },
      { key: 'f:3/4:pizza', kind: 'fraction', num: 3, den: 4, cuts: 4, food: 'pizza' }
    ]
  }
  if (tier === 'med') {
    return [
      { key: 'p:3:tarte', kind: 'partage', num: 1, den: 3, cuts: 3, food: 'tarte' },
      { key: 'p:4:chocolat', kind: 'partage', num: 1, den: 4, cuts: 4, food: 'chocolat' },
      { key: 'p:6:pizza', kind: 'partage', num: 1, den: 6, cuts: 6, food: 'pizza' },
      { key: 'f:1/3:tarte', kind: 'fraction', num: 1, den: 3, cuts: 3, food: 'tarte' },
      { key: 'f:2/3:pizza', kind: 'fraction', num: 2, den: 3, cuts: 3, food: 'pizza' },
      { key: 'f:3/4:chocolat', kind: 'fraction', num: 3, den: 4, cuts: 4, food: 'chocolat' },
      { key: 'f:5/6:tarte', kind: 'fraction', num: 5, den: 6, cuts: 6, food: 'tarte' },
      { key: 'f:2/6:chocolat', kind: 'fraction', num: 2, den: 6, cuts: 6, food: 'chocolat' },
      { key: 'f:3/8:pizza', kind: 'fraction', num: 3, den: 8, cuts: 8, food: 'pizza' },
      { key: 'f:5/8:tarte', kind: 'fraction', num: 5, den: 8, cuts: 8, food: 'tarte' }
    ]
  }
  return [
    { key: 'e:1/2:6:tarte', kind: 'equiv', num: 1, den: 2, cuts: 6, food: 'tarte' },
    { key: 'e:1/2:8:pizza', kind: 'equiv', num: 1, den: 2, cuts: 8, food: 'pizza' },
    { key: 'e:1/2:4:chocolat', kind: 'equiv', num: 1, den: 2, cuts: 4, food: 'chocolat' },
    { key: 'e:1/3:6:tarte', kind: 'equiv', num: 1, den: 3, cuts: 6, food: 'tarte' },
    { key: 'e:2/3:6:chocolat', kind: 'equiv', num: 2, den: 3, cuts: 6, food: 'chocolat' },
    { key: 'e:1/4:8:pizza', kind: 'equiv', num: 1, den: 4, cuts: 8, food: 'pizza' },
    { key: 'e:3/4:8:tarte', kind: 'equiv', num: 3, den: 4, cuts: 8, food: 'tarte' },
    { key: 'f:5/6:chocolat', kind: 'fraction', num: 5, den: 6, cuts: 6, food: 'chocolat' },
    { key: 'f:7/8:pizza', kind: 'fraction', num: 7, den: 8, cuts: 8, food: 'pizza' },
    { key: 'p:6:chocolat', kind: 'partage', num: 1, den: 6, cuts: 6, food: 'chocolat' }
  ]
}

export const ROUNDS = 8

/** Étoiles en fin de séance (Apprendre : jamais punitif, compte seulement les ajustements). */
export function starsFor(misses: number): 1 | 2 | 3 {
  if (misses <= 1) return 3
  if (misses <= 4) return 2
  return 1
}

/** Options de découpe proposées pour une manche `partage` (toujours la bonne + 2 ou 3 voisines). */
export function cutChoices(target: number): number[] {
  if (target <= 2) return [2, 3, 4]
  if (target === 3) return [2, 3, 4, 6]
  if (target === 4) return [2, 3, 4, 6]
  return [3, 4, 6, 8]
}
