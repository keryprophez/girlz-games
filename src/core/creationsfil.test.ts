/* @version 2026-12-05 14:05 */
import { describe, expect, it } from 'vitest'
import { CREATIONS, cleCreation, estWebp, idCreation, lireCreations } from './creationsfil'
import farmbuild from '../games/farmbuild.ts?raw'
import cartable from '../games/cartable.ts?raw'
import monuments from '../games/monuments.ts?raw'
import poterie from '../games/poterie.ts?raw'
import chateau from '../games/chateau.ts?raw'
import aquarium from '../games/aquarium.ts?raw'
import coiffure from '../games/coiffure.ts?raw'
import dominos from '../games/dominos.ts?raw'
import monuments3d from './monuments3d.ts?raw'

const octets = (...b: number[]) => new Uint8Array(b).buffer
const WEBP = octets(0x52, 0x49, 0x46, 0x46, 1, 0, 0, 0, 0x57, 0x45, 0x42, 0x50)

describe('le fil des créations', () => {
  it('idCreation : un jeu de création, ou un monument connu', () => {
    expect(idCreation('construire')).toBe('construire')
    expect(idCreation('dominos')).toBe('dominos')
    expect(idCreation('monuments', 'moai')).toBe('monuments-moai')
    expect(idCreation('monuments', 'atlantide')).toBeNull()
    expect(idCreation('monuments')).toBeNull()
    expect(idCreation('atelier')).toBeNull()
  })

  it('chaque jeu de création y est, chaque monument aussi', () => {
    for (const src of [farmbuild, cartable, monuments, poterie, chateau, aquarium, coiffure, dominos]) {
      const jeu = /mine\('(\w+)'/.exec(src)?.[1]
      expect(jeu).toBeTruthy()
      if (jeu === 'monuments') continue
      expect(CREATIONS).toContain(jeu)
    }
    const ids = [...monuments3d.matchAll(/id: '(\w+)'/g)].map(m => m[1])
    expect(ids.length).toBe(8)
    for (const id of ids) expect(CREATIONS).toContain('monuments-' + id)
  })

  it('cleCreation : la clé R2 d\'une photo', () => {
    expect(cleCreation('jade', 'aquarium', 'grande')).toBe('creations/jade/aquarium/grande.webp')
  })

  it('estWebp : la signature RIFF … WEBP, rien d\'autre', () => {
    expect(estWebp(WEBP)).toBe(true)
    expect(estWebp(octets(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0))).toBe(false)
    expect(estWebp(octets(0x52, 0x49, 0x46, 0x46, 1, 0, 0, 0))).toBe(false)
  })

  it('lireCreations : une copie propre, les entrées illisibles sautées', () => {
    expect(lireCreations({ creations: [
      { id: 'aquarium', prise: 5, petite: true, grande: false },
      { id: 'atelier', prise: 1, petite: true, grande: true },
      { id: 'cartable', prise: -1, petite: true, grande: true }
    ] })).toEqual([{ id: 'aquarium', prise: 5, petite: true, grande: false }])
    expect(lireCreations([])).toBeNull()
    expect(lireCreations({ creations: 'non' })).toBeNull()
  })
})
