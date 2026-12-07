/* @version 2026-12-07 12:09 */
import { describe, expect, it } from 'vitest'
import { QUI_MS, VU_KEY, fautDemander, suiviQui } from './qui'
import { normalizeSave } from './save'

describe('qui joue (l\'accueil « Chez elle », 7/12)', () => {
  it('redemande au premier lancement et après plus de 10 minutes cachée', () => {
    const t = 1_000_000_000
    expect(QUI_MS).toBe(600_000)
    expect(fautDemander(null, t)).toBe(true)
    expect(fautDemander(t - 599_999, t)).toBe(false)
    expect(fautDemander(t - 600_001, t)).toBe(true)
    // Une horloge qui recule ne fait pas oublier qui joue
    expect(fautDemander(t + 5000, t)).toBe(false)
  })

  it('recopie les notes d\'avant pour les deux, sans écraser celles de chacune', () => {
    expect(normalizeSave({ best: { ninja: 2, memory: 3 } }).bestBy).toEqual({ jade: { ninja: 2, memory: 3 }, joyce: { ninja: 2, memory: 3 } })
    const s = normalizeSave({ best: { ninja: 2 }, bestBy: { jade: { ninja: 3 }, joyce: {} } })
    expect(s.bestBy).toEqual({ jade: { ninja: 3 }, joyce: {} })
  })

  it('relit qui joue et ses derniers jeux (trois au plus, sans doublon)', () => {
    const s = normalizeSave({ qui: 'joyce', recents: { jade: ['ninja', 'ninja', 3, 'memory', 'potager', 'clock'], joyce: 'abîmé' } })
    expect(s.qui).toBe('joyce')
    expect(s.recents).toEqual({ jade: ['ninja', 'memory', 'potager'], joyce: [] })
    expect(normalizeSave({ qui: 'maman' }).qui).toBe(null)
  })

  /** Un stockage en mémoire, et une horloge qu'on avance à la main. */
  const banc = () => {
    const m = new Map<string, string>()
    const h = { t: 1_000_000_000 }
    const st = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v) } }
    return { m, h, ouvrir: () => suiviQui(st, () => h.t) }
  }

  it("une question qui attend sa réponse ne note pas l'heure : rechargée (mise à jour), l'app redemande", () => {
    const b = banc()
    const s = b.ouvrir()
    expect(s.demande).toBe(true)
    s.cachee() // le rechargement du service worker passe par `pagehide`
    expect(b.m.has(VU_KEY)).toBe(false)
    b.h.t += 3000
    expect(b.ouvrir().demande).toBe(true)
  })

  it('choisie puis cachée : rouverte une minute après, pas de question ; plus de 10 minutes après, la question', () => {
    const b = banc()
    const s = b.ouvrir()
    s.choisie()
    s.cachee()
    b.h.t += 60_000
    expect(s.revenue()).toBe(false)
    expect(b.ouvrir().demande).toBe(false)
    b.h.t += QUI_MS
    expect(s.revenue()).toBe(true)
    expect(s.demande).toBe(true)
  })
})
