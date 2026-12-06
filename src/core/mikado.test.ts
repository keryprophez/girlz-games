/* @version 2026-12-06 10:18 */
import { describe, expect, it } from 'vitest'
import {
  R, LEVEE, NIVEAUX, tailleTas, inclinaison, etoiles, points, sorteDe, faisceau, closestST, analyser, libres,
  aPrendre, deplacement, pireVoisine, juger, sortie, trajet, type Seg
} from './mikado'
import { seeded } from './labyrinth'

/* Le Mikado : la logique du tas, sans physique ni 3D. */

const v = (x: number, y: number, z: number) => ({ x, y, z })

describe('mikado', () => {
  it('niveaux et tailles', () => {
    expect(NIVEAUX.easy).toEqual({ premier: 12, coeurs: 3, seuil: 0.30 })
    expect(NIVEAUX.med).toEqual({ premier: 16, coeurs: 3, seuil: 0.22 })
    expect(NIVEAUX.exp).toEqual({ premier: 20, coeurs: 2, seuil: 0.18 })
    expect(tailleTas('easy', 0)).toBe(12)
    expect(tailleTas('easy', 3)).toBe(21)
    expect(tailleTas('exp', 4)).toBe(30)
    expect([0, 1, 2, 3, 4].map(etoiles)).toEqual([1, 1, 2, 2, 3])
    expect(inclinaison(0)).toEqual([0.10, 0.30])
    expect(inclinaison(5)[1]).toBeCloseTo(0.16)
    expect(points('or')).toBe(3)
    expect(points('bleu')).toBe(1)
  })

  it('juge un déplacement', () => {
    expect(juger(0.05, 0.3)).toBe('propre')
    expect(juger(0.06, 0.3)).toBe('frisson')
    expect(juger(0.30, 0.3)).toBe('frisson')
    expect(juger(0.31, 0.3)).toBe('rate')
  })

  it('segments les plus proches', () => {
    const r = closestST(v(0, 0, 0), v(1, 0, 0), v(0.5, 1, -0.5), v(0.5, 1, 0.5))
    expect(r.s).toBeCloseTo(0.5)
    expect(r.t).toBeCloseTo(0.5)
    expect(r.d).toBeCloseTo(1)
    // Parallèles : une distance juste, sans division par zéro
    const p = closestST(v(0, 0, 0), v(1, 0, 0), v(0, 0.1, 0), v(1, 0.1, 0))
    expect(p.d).toBeCloseTo(0.1)
  })

  it('qui est sur qui, et la boîte ignorée', () => {
    const A: Seg = [v(-0.5, R, 0), v(0.5, R, 0)]
    const B: Seg = [v(0, 3 * R, -0.5), v(0, 3 * R, 0.5)]
    const a = analyser([A, B])
    expect(a.touche).toEqual([[1], [0]])
    expect(a.dessus).toEqual([[1], []])
    expect(libres(a, [A, B])).toEqual([1])
    // Rangée dans la boîte : elle ne compte plus
    expect(libres(analyser([A, null]), [A, null])).toEqual([0])
    expect(aPrendre(analyser([null, null]), [null, null])).toBe(-1)
  })

  it('sans libre, la moins couverte', () => {
    // Trois baguettes en moulinet sur les côtés d'un triangle : chacune est
    // haute à un coin, basse à l'autre — 0 sur 1, 1 sur 2, 2 sur 0
    const A = v(0, 0, 0.2), B = v(0.17, 0, -0.1), C = v(-0.17, 0, -0.1)
    const baguette = (bas: typeof A, haut: typeof A): Seg => {
      const dx = haut.x - bas.x, dz = haut.z - bas.z, n = Math.hypot(dx, dz)
      const mx = (bas.x + haut.x) / 2, mz = (bas.z + haut.z) / 2, pente = 2 * R / n
      return [v(mx - dx / n * 0.5, 2 * R - 0.5 * pente, mz - dz / n * 0.5), v(mx + dx / n * 0.5, 2 * R + 0.5 * pente, mz + dz / n * 0.5)]
    }
    const segs: Seg[] = [baguette(C, A), baguette(A, B), baguette(B, C)]
    const a = analyser(segs)
    expect(libres(a, segs)).toEqual([])
    const i = aPrendre(a, segs)
    expect(i).toBeGreaterThanOrEqual(0)
    expect(a.dessus[i].length).toBe(Math.min(...a.dessus.map(d => d.length)))
  })

  it('prend d’abord la libre la plus au bord', () => {
    const segs: Seg[] = [[v(-0.5, R, 0), v(0.5, R, 0)], [v(-0.4, R, 0.8), v(0.6, R, 0.8)], [v(-0.5, R, 0.2), v(0.5, R, 0.2)]]
    expect(aPrendre(analyser(segs), segs)).toBe(1)
  })

  it('le faisceau', () => {
    const f = faisceau(16, seeded(3), [0.1, 0.3])
    expect(f).toHaveLength(16)
    expect(faisceau(16, seeded(3), [0.1, 0.3])).toEqual(f)
    for (const p of f) {
      expect(p.tilt).toBeGreaterThanOrEqual(0.1)
      expect(p.tilt).toBeLessThanOrEqual(0.3)
      expect(Math.hypot(p.x, p.z)).toBeLessThan(0.2)
    }
    expect(new Set(f.map(p => `${p.x.toFixed(3)}:${p.z.toFixed(3)}`)).size).toBe(16)
    // Les sens de chute tout autour : un par seizième de cercle (pas d'éventail d'un seul côté)
    expect(new Set(f.map(p => Math.floor(p.dir / (Math.PI * 2) * 16))).size).toBe(16)
  })

  it('une seule dorée par tas, et chacune garde sa couleur', () => {
    for (const n of [12, 20, 30]) expect(Array.from({ length: n }, (_, k) => sorteDe(k)).filter(k => k === 'or')).toHaveLength(1)
    expect(sorteDe(0)).toBe('or')
    expect(sorteDe(5)).toBe(sorteDe(5))
  })

  it('le déplacement et la pire voisine', () => {
    const A: Seg = [v(0, 0, 0), v(1, 0, 0)]
    expect(deplacement(A, [v(0, 0.1, 0), v(1, 0, 0)])).toBeCloseTo(0.1)
    const avant: Seg[] = [A, A, A]
    const apres: (Seg | null)[] = [[v(0, 0.5, 0), v(1, 0, 0)], [v(0, 0.2, 0), v(1, 0, 0)], null]
    // La 0 a bougé le plus, mais seule la 1 est une voisine
    expect(pireVoisine(avant, apres, [1, 2])).toEqual({ j: 1, d: expect.closeTo(0.2) })
  })

  it('sortie et trajet', () => {
    const o = v(0, R, 0)
    expect(sortie(o, v(0.56, 0.3, 0))).toBe(true)
    expect(sortie(o, v(0.5, 0.3, 0))).toBe(false)
    expect(trajet(o, { x: 1, z: 0 }, 0.3).y).toBeCloseTo(R + LEVEE)
    expect(trajet(o, { x: 1, z: 0 }, 0.3).x).toBeCloseTo(0)
    expect(trajet(o, { x: 1, z: 0 }, 1.1).x).toBeCloseTo(1.3)
    expect(trajet(o, { x: 0, z: -1 }, 5).z).toBeCloseTo(-1.3)
  })
})
