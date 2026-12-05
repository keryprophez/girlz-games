/* @version 2026-12-05 20:47 */
import { describe, expect, it } from 'vitest'
import { recall, type Shelf } from './facts'
import { PIC } from './imagier'
import { DECHETS, FLUX, PLAN, etoiles, serie, tas, type Flux } from './tri'
import type { Tier } from './types'

const etagere = (): Shelf => {
  const m = new Map<string, string>()
  return { get: k => m.get(k) ?? null, set: (k, v) => { m.set(k, v) } }
}
const flux = (key: string) => DECHETS.find(d => d.key === key)?.flux

describe('le Tri des déchets', () => {
  it('chaque déchet a sa photo dans l\'imagier, une seule fois', () => {
    for (const d of DECHETS) expect(PIC[d.key], d.key).toBeTruthy()
    expect(new Set(DECHETS.map(d => d.key)).size).toBe(DECHETS.length)
    const compte = (f: Flux) => DECHETS.filter(d => d.flux === f).length
    expect(FLUX.map(compte)).toEqual([12, 4, 7, 6])
  })

  it('suit les consignes d\'aujourd\'hui', () => {
    for (const k of ['yogurtpot', 'chipsbag', 'coffeepod', 'toothpaste', 'newspaper']) expect(flux(k), k).toBe('jaune')
    for (const k of ['jamjar', 'babyjar']) expect(flux(k), k).toBe('verre')
    for (const k of ['eggshell', 'coffeegrounds']) expect(flux(k), k).toBe('compost')
    for (const k of ['drinkingglass', 'brokenplate', 'toothbrush', 'diaper']) expect(flux(k), k).toBe('gris')
  })

  it('le plan de chaque niveau tient dans ses tas', () => {
    const total = (t: Tier) => PLAN[t].reduce((s, p) => s + p.n, 0)
    expect([total('easy'), total('med'), total('exp')]).toEqual([8, 10, 12])
    expect(PLAN.easy.every(p => p.niveau === 1 && p.n === 2)).toBe(true)
    expect(new Set(PLAN.easy.map(p => p.flux)).size).toBe(4)
    for (const t of ['easy', 'med', 'exp'] as const) {
      for (const p of PLAN[t]) expect(tas(p).length, `${t} ${p.flux} ${p.niveau}`).toBeGreaterThanOrEqual(p.n)
    }
  })

  it('une série ne répète aucun objet et suit son plan, partie après partie', () => {
    for (const t of ['easy', 'med', 'exp'] as const) {
      const memo = recall('tri', etagere())
      for (let partie = 0; partie < 4; partie++) {
        const s = serie(memo, t)
        expect(s.length).toBe(PLAN[t].reduce((n, p) => n + p.n, 0))
        expect(new Set(s.map(it => it.fact.key)).size).toBe(s.length)
        for (const p of PLAN[t]) {
          expect(s.filter(it => it.fact.flux === p.flux && it.fact.niveau === p.niveau).length).toBe(p.n)
        }
        // Une réponse par question : l'horloge des révisions avance
        s.forEach((it, i) => memo.note(it, i % 3 !== 0))
      }
    }
  })

  it('compte les étoiles comme l\'Horloge', () => {
    expect(etoiles(8, 8)).toBe(3)
    expect(etoiles(7, 8)).toBe(3)
    expect(etoiles(5, 8)).toBe(2)
    expect(etoiles(4, 8)).toBe(1)
  })
})
