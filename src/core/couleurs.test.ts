import { describe, expect, it } from 'vitest'
import {
  DEFIS, defisDe, distanceCouleur, estReussi, flaconsDe, melanger, rgbVersHex
} from './couleurs'

describe("L'Atelier des Couleurs (mélange soustractif)", () => {
  it('produit des couleurs secondaires franches (vert, orange, violet)', () => {
    const vert = melanger(['bleu', 'jaune'])
    expect(vert[1]).toBeGreaterThan(vert[0] * 1.4)
    expect(vert[1]).toBeGreaterThan(vert[2] * 1.3)

    const orange = melanger(['rouge', 'jaune'])
    expect(orange[0]).toBeGreaterThan(0.8)
    expect(orange[1]).toBeGreaterThan(0.35)
    expect(orange[2]).toBeLessThan(0.25)

    const violet = melanger(['rouge', 'bleu'])
    expect(violet[0]).toBeGreaterThan(0.25)
    expect(violet[2]).toBeGreaterThan(0.45)
    expect(violet[1]).toBeLessThan(violet[0])
  })

  it('éclaircit avec le blanc et assombrit avec le noir', () => {
    const rouge = melanger(['rouge'])
    const rose = melanger(['rouge', 'blanc'])
    const bordeaux = melanger(['rouge', 'noir'])
    expect(rose[1]).toBeGreaterThan(rouge[1] + 0.25)
    expect(bordeaux[0]).toBeLessThan(rouge[0] - 0.2)
  })

  it('valide la recette de chaque défi et accepte les proportions doublées', () => {
    for (const d of DEFIS) {
      expect(estReussi(d.recette, d), d.id).toBe(true)
      expect(estReussi([...d.recette, ...d.recette], d), `${d.id} x2`).toBe(true)
      expect(rgbVersHex(melanger(d.recette))).toMatch(/^#[0-9a-f]{6}$/)
    }
  })

  it('ne prend pas un simple orange pour le Corail (la nuance compte, 9/12)', () => {
    const corail = DEFIS.find(d => d.id === 'corail')!
    expect(estReussi(['rouge', 'jaune'], corail)).toBe(false)
    expect(estReussi(['rouge', 'rouge', 'jaune', 'jaune'], corail)).toBe(false)
    expect(estReussi(['rouge', 'rouge', 'rouge', 'jaune'], corail)).toBe(true)
  })

  it('ne confond pas deux défis distincts du même niveau', () => {
    for (const tier of ['easy', 'med', 'exp'] as const) {
      const list = defisDe(tier)
      const flacons = new Set(flaconsDe(tier))
      for (const d of list) {
        for (const p of d.recette) expect(flacons.has(p), `${tier}:${d.id}:${p}`).toBe(true)
      }
      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
          const dist = distanceCouleur(melanger(list[i].recette), melanger(list[j].recette))
          expect(dist, `${list[i].id} vs ${list[j].id}`).toBeGreaterThan(0.08)
        }
      }
    }
  })
})
