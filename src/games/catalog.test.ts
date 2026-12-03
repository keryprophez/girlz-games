import { describe, expect, it } from 'vitest'
import { GAMES, WORLDS, gameById } from './index'
import { BADGE } from '../core/badges'
import { POSTERS } from '../core/posters'

const affiches = new Set(Object.keys(import.meta.glob('/public/assets/affiches/*.webp')).map(f => f.split('/').pop()))

describe('catalogue des jeux : cohérence et chargement à la demande', () => {
  it('chaque jeu est unique, vit dans exactement un univers et a sa vignette et son affiche', () => {
    const ids = new Set<string>()
    const names = new Set<string>()
    const seen = new Map<string, number>()
    for (const w of WORLDS) for (const g of w.games) seen.set(g.id, (seen.get(g.id) || 0) + 1)
    for (const g of GAMES) {
      expect(ids.has(g.id), `id en double : ${g.id}`).toBe(false)
      expect(names.has(g.name), `nom en double : ${g.name}`).toBe(false)
      ids.add(g.id)
      names.add(g.name)
      expect(seen.get(g.id), `${g.id} dans WORLDS`).toBe(1)
      expect(gameById(g.id)).toBe(g)
      expect(BADGE[g.id], `vignette manquante pour ${g.id}`).toBeTruthy()
      expect(POSTERS.has(g.id), `affiche manquante dans POSTERS pour ${g.id}`).toBe(true)
      expect(affiches.has(`${g.id}.webp`), `fichier affiche manquant pour ${g.id}`).toBe(true)
    }
    expect(seen.size).toBe(GAMES.length)
  })

  it('chaque fiche légère correspond trait pour trait au GameDef chargé à la demande', async () => {
    for (const entry of GAMES) {
      const def = await entry.load()
      expect(def.id, entry.id).toBe(entry.id)
      expect(def.name, entry.id).toBe(entry.name)
      expect(def.icon, entry.id).toBe(entry.icon)
      expect(def.sq, entry.id).toBe(entry.sq)
      expect(def.cat, entry.id).toBe(entry.cat)
      expect(def.subtitle, entry.id).toBe(entry.subtitle)
      expect(def.music, entry.id).toBe(entry.music)
      expect(def.duo, entry.id).toBe(entry.duo)
      expect(def.ops, entry.id).toBe(entry.ops)
      expect(def.who, entry.id).toBe(entry.who)
      expect(def.tables, entry.id).toBe(entry.tables)
      expect(def.noTier, entry.id).toBe(entry.noTier)
      expect(def.variants, entry.id).toEqual(entry.variants)
      expect(typeof def.mount, entry.id).toBe('function')
    }
  }, 30_000)
})
