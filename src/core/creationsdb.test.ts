/* @version 2026-12-04 14:36 */
import { describe, expect, it } from 'vitest'
import { albumMemoire, type Fiche } from './creationsdb'

const fiche = (o: Partial<Fiche> = {}): Fiche => ({
  qui: 'jade', id: 'aquarium', prise: 10, petite: new Blob(['p']), grande: new Blob(['g']), enLigne: false, ...o
})

describe("l'album de l'appareil", () => {
  it('une fiche gardée se relit, égale et indépendante', async () => {
    const a = albumMemoire()
    const f = fiche()
    expect(await a.garder(f)).toBe(true)
    const [lue] = await a.fiches('jade')
    expect(lue).toEqual(f)
    lue.enLigne = true
    expect((await a.fiches('jade'))[0].enLigne).toBe(false)
  })

  it("seulement les fiches de celle qu'on demande", async () => {
    const a = albumMemoire()
    await a.garder(fiche())
    await a.garder(fiche({ qui: 'joyce', id: 'cartable' }))
    expect((await a.fiches('joyce')).map(f => f.id)).toEqual(['cartable'])
  })

  it('la plus récente reste : une prise plus ancienne est refusée', async () => {
    const a = albumMemoire()
    await a.garder(fiche({ prise: 10 }))
    expect(await a.garder(fiche({ prise: 5, enLigne: true }))).toBe(false)
    expect((await a.fiches('jade')).map(f => f.prise)).toEqual([10])
    expect(await a.garder(fiche({ prise: 12 }))).toBe(true)
    expect((await a.fiches('jade')).map(f => f.prise)).toEqual([12])
  })

  it("jeter n'efface qu'une prise plus ancienne ou la même", async () => {
    const a = albumMemoire()
    await a.garder(fiche({ prise: 10 }))
    await a.garder(fiche({ id: 'poterie', prise: 12 }))
    expect(await a.jeter('jade', 'aquarium', 10)).toBe(true)
    expect(await a.jeter('jade', 'poterie', 10)).toBe(true)
    expect((await a.fiches('jade')).map(f => f.id)).toEqual(['poterie'])
  })

  it('marquer : seulement la fiche de cette prise, jamais une fiche jetée', async () => {
    const a = albumMemoire()
    await a.garder(fiche({ prise: 10 }))
    expect(await a.marquer('jade', 'aquarium', 9)).toBe(true)
    expect((await a.fiches('jade'))[0].enLigne).toBe(false)
    expect(await a.marquer('jade', 'aquarium', 10)).toBe(true)
    expect((await a.fiches('jade'))[0].enLigne).toBe(true)
    await a.jeter('jade', 'aquarium', 10)
    await a.marquer('jade', 'aquarium', 10)
    expect(await a.fiches('jade')).toEqual([])
  })

  it('une écriture refusée répond faux', async () => {
    let refus = false
    const a = albumMemoire({ echec: () => refus })
    await a.garder(fiche())
    refus = true
    expect(await a.garder(fiche({ prise: 20 }))).toBe(false)
    expect(await a.jeter('jade', 'aquarium', 20)).toBe(false)
    expect((await a.fiches('jade')).map(f => f.prise)).toEqual([10])
  })
})
