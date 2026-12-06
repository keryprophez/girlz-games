/* @version 2026-12-06 13:13 */
/* Le Pont du tracteur : le treillis, les règles de pose et la vraie physique
   (cannon-es), jouées hors navigateur. */
import { describe, expect, it } from 'vitest'
import * as CANNON from 'cannon-es'
import {
  NEAR, TIERS, budget, buildSim, canPlace, crossing, held, isRoad, lattice, neighbors,
  nextWidth, pegKey, prune, reference, roadComplete, spanKey, type Peg, type Span
} from './pont'

const deck = (n: number): Span[] => Array.from({ length: n }, (_, k) => [[0, k], [0, k + 1]] as Span)
const keys = (ps: Peg[]) => ps.map(pegKey).sort()
const mirror = (n: number, [r, k]: Peg): Peg => [r, Math.abs(r) % 2 ? n - 1 - k : n - k]

describe('le treillis', () => {
  it('compte ses chevilles et ses ancrages', () => {
    const lat = lattice(3)
    expect(lat.pegs.length).toBe(4 + 3 + 3 + 2)
    expect(keys(lat.anchors)).toEqual(keys([[0, 0], [0, 3], [-1, 0], [-1, 2]]))
  })

  it('donne les voisines à une planche de distance', () => {
    const lat = lattice(3)
    expect(keys(neighbors(lat, [0, 1]))).toEqual(keys([[0, 0], [0, 2], [1, 0], [1, 1], [-1, 0], [-1, 1]]))
    expect(keys(neighbors(lat, [0, 0]))).toEqual(keys([[0, 1], [1, 0], [-1, 0]]))
    expect(keys(neighbors(lat, [-2, 1]))).toEqual(keys([[-2, 2], [-1, 0], [-1, 1]]))
  })

  it('reconnaît la route et les planches identiques dans les deux sens', () => {
    expect(isRoad([[0, 1], [0, 2]])).toBe(true)
    expect(isRoad([[0, 1], [-1, 1]])).toBe(false)
    expect(spanKey([[0, 1], [-1, 1]])).toBe(spanKey([[-1, 1], [0, 1]]))
  })
})

describe('la pose', () => {
  const lat = lattice(3)

  it('part d\'une cheville tenue vers une voisine, sans doublon', () => {
    expect(canPlace(lat, [], [0, 0], [0, 1])).toBe(true)
    expect(canPlace(lat, [], [0, 1], [0, 2])).toBe(false)            // [0,1] ne tient à rien
    expect(canPlace(lat, [], [0, 0], [0, 2])).toBe(false)            // pas voisines
    expect(canPlace(lat, [[[0, 0], [0, 1]]], [0, 1], [0, 2])).toBe(true)
    expect(canPlace(lat, [[[0, 0], [0, 1]]], [0, 0], [0, 1])).toBe(false)
    expect(canPlace(lat, [[[0, 0], [0, 1]]], [0, 1], [0, 0])).toBe(false)
    expect(canPlace(lat, [], [0, 0], [0, 0])).toBe(false)
  })

  it('les bouts des planches posées sont tenus', () => {
    const h = held(lat, [[[0, 0], [0, 1]]])
    expect(h.has('0,1')).toBe(true)
    expect(h.has('-1,2')).toBe(true)                                 // un ancrage
    expect(h.has('0,2')).toBe(false)
  })

  it('retirer une planche fait tomber ce qui ne tient plus', () => {
    const spans: Span[] = [[[0, 0], [0, 1]], [[0, 1], [0, 2]], [[0, 2], [-1, 1]]]
    expect(prune(lat, spans.slice(1))).toEqual([])
    expect(prune(lat, spans)).toEqual(spans)
    // Une planche tenue par l'autre berge reste
    const two: Span[] = [[[0, 3], [0, 2]], [[0, 2], [0, 1]]]
    expect(prune(lat, two)).toEqual(two)
  })

  it('la route est complète quand le tablier va d\'une berge à l\'autre', () => {
    expect(roadComplete(3, deck(3))).toBe(true)
    expect(roadComplete(3, deck(2))).toBe(false)
    expect(roadComplete(3, [...deck(2), [[0, 2], [-1, 2]]])).toBe(false)
  })
})

describe('les rivières', () => {
  it('élargit après une traversée du premier coup, jusqu\'au plafond', () => {
    expect(nextWidth(TIERS.easy, 2, true)).toBe(3)
    expect(nextWidth(TIERS.easy, 4, true)).toBe(4)
    expect(nextWidth(TIERS.easy, 3, false)).toBe(3)
    expect(TIERS.exp.start).toBe(3)
    expect(TIERS.med.max).toBe(5)
  })

  it('a un pont de référence par largeur, symétrique et qui tient à la berge', () => {
    expect([2, 3, 4, 5, 6].map(n => reference(n).length)).toEqual([2, 5, 6, 11, 16])
    for (let n = 2; n <= 6; n++) {
      const ref = reference(n), lat = lattice(n)
      expect(prune(lat, ref).length).toBe(ref.length)
      expect(roadComplete(n, ref)).toBe(true)
      const have = new Set(ref.map(spanKey))
      for (const [a, b] of ref) expect(have.has(spanKey([mirror(n, a), mirror(n, b)]))).toBe(true)
      for (const [a, b] of ref) expect(keys(neighbors(lat, a))).toContain(pegKey(b))
    }
    expect(budget(4, 2)).toBe(8)
  })
})

describe('la physique', () => {
  it('le tablier seul tient à 2, plie presque à 3, casse à 4', () => {
    const two = crossing(CANNON, 2, deck(2))
    const three = crossing(CANNON, 3, deck(3))
    const four = crossing(CANNON, 4, deck(4))
    expect(two.ok).toBe(true)
    expect(two.peak).toBeLessThan(NEAR)
    expect(three.ok).toBe(true)
    expect(three.peak).toBeGreaterThanOrEqual(NEAR)
    expect(four.ok).toBe(false)
    expect(four.broken).toBeGreaterThan(0)
  })

  it('chaque pont de référence tient sous 90 %', () => {
    for (let n = 2; n <= 6; n++) {
      const r = crossing(CANNON, n, reference(n))
      expect(r.ok, `largeur ${n}`).toBe(true)
      expect(r.peak, `largeur ${n}`).toBeLessThan(0.9)
    }
  })

  it('sans pont, le tracteur tombe', () => {
    const sim = buildSim(CANNON, 3, [])
    let v = sim.verdict()
    for (let i = 0; i < 1200 && v === 'roule'; i++) { sim.step(true); v = sim.verdict() }
    expect(v).toBe('tombe')
  })

  // « Partir » à n'importe quel moment (le père) : une route à trou, et le
  // tracteur tombe vraiment à l'eau — ni suspendu au bord, ni de l'autre côté
  it('une route à trou : le tracteur tombe à l\'eau', () => {
    const sans = (n: number, k: number) => reference(n).filter(s => spanKey(s) !== spanKey([[0, k], [0, k + 1]]))
    const cas: [string, number, Span[]][] = [
      ['une planche depuis la berge', 3, [[[0, 0], [0, 1]]]],
      ['la moitié de la route', 2, [[[0, 0], [0, 1]]]],
      ['un trou au milieu', 3, [[[0, 0], [0, 1]], [[0, 3], [0, 2]]]],
      ['un pont solide sans sa 2e planche de route', 4, sans(4, 1)],
      ['un pont solide sans sa 4e planche de route', 6, sans(6, 3)],
      ['un pont solide sans sa dernière planche de route', 5, sans(5, 4)]
    ]
    for (const [nom, n, spans] of cas) expect(crossing(CANNON, n, spans, 8).verdict, nom).toBe('tombe')
  })

  it('un pas coûte moins d\'une milliseconde', () => {
    const sim = buildSim(CANNON, 6, reference(6))
    for (let i = 0; i < 60; i++) sim.step(true)
    const t0 = performance.now()
    for (let i = 0; i < 240; i++) sim.step(true)
    expect((performance.now() - t0) / 240).toBeLessThan(1)
  })
})
