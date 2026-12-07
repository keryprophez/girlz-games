import { describe, expect, it } from 'vitest'
import { GAMES, HORS_UNIVERS, WORLDS, gameById } from './index'

describe('catalogue des jeux (chargement à la demande)', () => {
  it('chaque jeu est unique et appartient exactement à un univers (sauf HORS_UNIVERS)', () => {
    const ids = GAMES.map(g => g.id)
    expect(new Set(ids).size).toBe(GAMES.length)
    const counts = new Map<string, number>()
    for (const w of WORLDS) {
      for (const g of w.games) counts.set(g.id, (counts.get(g.id) ?? 0) + 1)
    }
    for (const g of GAMES) {
      expect(gameById(g.id)).toBe(g)
      expect(counts.get(g.id) ?? 0).toBe(HORS_UNIVERS.includes(g.id) ? 0 : 1)
    }
  })

  it('les métadonnées légères de chaque jeu correspondent au module chargé', async () => {
    for (const meta of GAMES) {
      const def = await meta.load()
      expect(def.id, meta.id).toBe(meta.id)
      expect(def.name, meta.id).toBe(meta.name)
      expect(def.icon, meta.id).toBe(meta.icon)
      expect(def.sq, meta.id).toBe(meta.sq)
      expect(def.cat, meta.id).toBe(meta.cat)
      expect(def.subtitle, meta.id).toBe(meta.subtitle)
      expect(def.music, meta.id).toBe(meta.music)
      expect(def.duo, meta.id).toBe(meta.duo)
      expect(def.ops, meta.id).toBe(meta.ops)
      expect(def.tables, meta.id).toBe(meta.tables)
      expect(def.noTier, meta.id).toBe(meta.noTier)
      expect(def.variants, meta.id).toEqual(meta.variants)
      expect(typeof def.mount, meta.id).toBe('function')
    }
  }, 30000)
})
