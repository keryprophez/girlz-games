/* @version 2026-12-05 11:05 */
import { describe, expect, it } from 'vitest'
import { cleSauvegarde, creationVide } from './creationsvides'
import { freshPot, packPot } from './pottery'
import { makeSand, packSand } from './sand'
import { packTank } from './fishtank'

/* Une création vide d'après sa sauvegarde, écrite comme chaque jeu l'écrit :
   la migration des photos d'avant (core/creationsenligne.ts) ne l'envoie pas. */
const j = (v: unknown) => JSON.stringify(v)

describe('la sauvegarde de chaque création', () => {
  it('sa clé : celle du coffre du jeu (les Monuments : un seul coffre)', () => {
    expect(cleSauvegarde('jade', 'construire')).toBe('ferme:construire:jade')
    expect(cleSauvegarde('joyce', 'monuments-eiffel')).toBe('ferme:monuments:joyce')
    expect(cleSauvegarde('jade', 'aquarium')).toBe('ferme:aquarium:jade')
  })

  it('aucune sauvegarde : vide (sauf le Salon, jamais vide)', () => {
    for (const id of ['construire', 'cartable', 'monuments-eiffel', 'poterie', 'chateau', 'aquarium', 'dominos']) expect(creationVide(id, null), id).toBe(true)
    expect(creationVide('coiffure', null)).toBe(false)
  })

  it('une sauvegarde illisible : pleine (dans le doute, la photo part)', () => {
    for (const id of ['construire', 'cartable', 'monuments-eiffel', 'poterie', 'chateau', 'aquarium', 'coiffure', 'dominos']) expect(creationVide(id, '{abîmé'), id).toBe(false)
  })

  it('la Ferme à construire : ni animal, ni chemin, ni clôture', () => {
    expect(creationVide('construire', j({ v: 1, night: true, items: [], paths: [], fences: [] }))).toBe(true)
    expect(creationVide('construire', j({ v: 1, night: false, items: [{ a: 'vache', x: 0, z: 0, ry: 0 }], paths: [], fences: [] }))).toBe(false)
    expect(creationVide('construire', j({ v: 1, night: false, items: [], paths: [[0, 0, 1, 1]], fences: [] }))).toBe(false)
    expect(creationVide('construire', j({ v: 1, night: false, items: [], paths: [], fences: [[0, 0, 1, 1]] }))).toBe(false)
  })

  it('un monument : rien de bâti ni de posé, ou jamais ouvert', () => {
    const neuf = { built: 0, colors: {}, lights: 'or', night: false, deco: [], vis: [] }
    expect(creationVide('monuments-eiffel', j({ eiffel: neuf, taj: { ...neuf, built: 3 } }))).toBe(true)
    expect(creationVide('monuments-taj', j({ eiffel: neuf, taj: { ...neuf, built: 3 } }))).toBe(false)
    expect(creationVide('monuments-pise', j({ eiffel: neuf }))).toBe(true)
    expect(creationVide('monuments-eiffel', j({ eiffel: { ...neuf, deco: [{ k: 'drapeau', p: [0, 0, 0], n: [0, 1, 0] }] } }))).toBe(false)
  })

  it('la Poterie : une motte au tour et l\'étagère vide', () => {
    const motte = packPot(freshPot()), modele = packPot({ ...freshPot(), glazed: true, paint: [{ k: 'd', c: '#FF0000', u: 0.5, v: 0.5, n: 3 }] })
    expect(creationVide('poterie', j({ v: 1, cur: motte, slot: null, shelf: [null, null, null] }))).toBe(true)
    expect(creationVide('poterie', j({ v: 1, cur: modele, slot: null, shelf: [null, null, null] }))).toBe(false)
    expect(creationVide('poterie', j({ v: 1, cur: motte, slot: null, shelf: [null, modele, null] }))).toBe(false)
  })

  it('le Château de sable : la plage lisse, rien de posé', () => {
    const lisse = makeSand(), tas = makeSand()
    tas.h[500] = 0.2
    expect(creationVide('chateau', j({ v: 1, sand: packSand(lisse), deco: [] }))).toBe(true)
    expect(creationVide('chateau', j({ v: 1, sand: packSand(tas), deco: [] }))).toBe(false)
    expect(creationVide('chateau', j({ v: 1, sand: packSand(lisse), deco: [['seau', 0, 0, 0]] }))).toBe(false)
  })

  it("l'Aquarium : ni poisson ni décor", () => {
    expect(creationVide('aquarium', j(packTank([], [])))).toBe(true)
    expect(creationVide('aquarium', j(packTank([{ d: 1, s: [{ c: '#FF8800', w: 4, p: [0, 0, 10, 10] }] }], [])))).toBe(false)
    expect(creationVide('aquarium', j(packTank([], [{ k: 'algue', x: 0, z: 0, r: 0 }])))).toBe(false)
  })

  it('la Cascade de Dominos : ni domino ni bête', () => {
    expect(creationVide('dominos', j({ v: 1, d: [], a: [] }))).toBe(true)
    expect(creationVide('dominos', j({ v: 1, d: [[0, 0, 0, 2, 0]], a: [] }))).toBe(false)
    expect(creationVide('dominos', j({ v: 1, d: [], a: [['cow', 1, 1, 0]] }))).toBe(false)
  })

  it('Mon cartable et le Salon : une sauvegarde, une création (le cartable de départ est un vrai cartable)', () => {
    expect(creationVide('cartable', j({ v: 1, look: {} }))).toBe(false)
    expect(creationVide('coiffure', j({ v: 1 }))).toBe(false)
  })
})
