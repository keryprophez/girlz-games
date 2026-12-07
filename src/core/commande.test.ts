import { describe, expect, it } from 'vitest'
import {
  CAKE_DECOS, CAKE_GLAZES, CAKE_SHAPES, CLIENT_NAME, CLIENTS, PIZZA_SAUCES, PIZZA_TOPPINGS,
  tirerCommandeGateau, tirerCommandePizza, titreRegal, verifierGateau, verifierPizza
} from './commande'

function seqRng(vals: number[]) {
  let i = 0
  return () => vals[i++ % vals.length]
}

describe('Commandes des animaux (La Cuisine)', () => {
  it('tire une commande pizza valide avec deux garnitures distinctes et évite le même animal', () => {
    const c1 = tirerCommandePizza(seqRng([0.1, 0.2, 0.3, 0.3]))
    expect(CLIENTS).toContain(c1.animal)
    expect(PIZZA_SAUCES).toContain(c1.sauce)
    expect(PIZZA_TOPPINGS).toContain(c1.toppings[0])
    expect(PIZZA_TOPPINGS).toContain(c1.toppings[1])
    expect(c1.toppings[0]).not.toBe(c1.toppings[1])

    const c2 = tirerCommandePizza(seqRng([0.1, 0.9, 0.1, 0.5]), c1.animal)
    expect(c2.animal).not.toBe(c1.animal)
  })

  it('vérifie la commande pizza sans pénaliser les garnitures en plus', () => {
    const cmd = { animal: 'cow' as const, sauce: 'tomato' as const, toppings: ['cheese', 'olive'] as ['cheese', 'olive'] }
    expect(verifierPizza(cmd, new Set(), new Set())).toEqual([false, false, false])
    expect(verifierPizza(cmd, new Set(['tomato']), new Set(['ham', 'cheese']))).toEqual([true, true, false])
    expect(verifierPizza(cmd, new Set(['tomato', 'cream']), new Set(['ham', 'cheese', 'olive', 'corn']))).toEqual([true, true, true])
  })

  it('tire une commande gâteau valide et vérifie forme, glaçage et décor', () => {
    const cmd = tirerCommandeGateau(seqRng([0.2, 0.4, 0.6, 0.8]))
    expect(CLIENTS).toContain(cmd.animal)
    expect(CAKE_SHAPES).toContain(cmd.shape)
    expect(CAKE_GLAZES).toContain(cmd.glaze)
    expect(CAKE_DECOS).toContain(cmd.deco)

    expect(verifierGateau(cmd, cmd.shape, new Set(), new Set())).toEqual([true, false, false])
    expect(verifierGateau(cmd, cmd.shape, new Set([cmd.glaze]), new Set([cmd.deco]))).toEqual([true, true, true])
  })

  it('nomme chaque client et accorde le titre de dégustation', () => {
    for (const c of CLIENTS) expect(CLIENT_NAME[c].length).toBeGreaterThan(3)
    expect(titreRegal('cow')).toBe('La vache s’est régalée !')
    expect(titreRegal('pig')).toBe('Le cochon s’est régalé !')
  })
})
