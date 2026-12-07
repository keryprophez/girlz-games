/* @version 2026-12-07 09:10 */
import { describe, expect, it } from 'vitest'
import { QUI_MS, fautDemander } from './qui'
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
})
