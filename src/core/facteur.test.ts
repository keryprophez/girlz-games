/* @version 2026-12-02 10:00 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { creerFacteur, demander, demarrerFacteur, lireArrivees, prendreDemande, surArrivee, surDemande, type Arrivee } from './facteur'
import { setPaused } from './session'

const A = (id: string, de: 'jade' | 'joyce' = 'joyce'): Arrivee => ({ id, de, a: de === 'jade' ? 'joyce' : 'jade', couleur: '#6FC3EA', cachet: 'coeur' })
/** Un Worker simulé : la liste qu'il rendra au prochain passage (null : panne). */
const worker = (...tours: (Arrivee[] | null)[]) => { let i = 0; return () => Promise.resolve(tours[Math.min(i++, tours.length - 1)]) }

describe('le facteur : un passage', () => {
  it('le premier passage réussi sert de repère : rien ne s\'annonce', async () => {
    const f = creerFacteur(worker([A('a-1')], [A('a-1'), A('a-2')]), new Set())
    expect(await f.passer()).toEqual([])
    expect(await f.passer()).toEqual([A('a-2')])
  })
  it('une lettre ne s\'annonce qu\'une fois, même ouverte puis revenue dans la liste', async () => {
    const f = creerFacteur(worker([], [A('a-1')], [], [A('a-1')]), new Set())
    await f.passer()
    expect(await f.passer()).toEqual([A('a-1')])
    expect(await f.passer()).toEqual([])
    expect(await f.passer()).toEqual([])
  })
  it('une panne ne sert pas de repère ; le repère vient au premier passage réussi', async () => {
    const f = creerFacteur(worker(null, [A('a-1')], [A('a-1'), A('a-2')]), new Set())
    expect(await f.passer()).toEqual([])
    expect(await f.passer()).toEqual([])
    expect(await f.passer()).toEqual([A('a-2')])
  })
  it('une panne entre deux passages ne perd rien', async () => {
    const f = creerFacteur(worker([], null, [A('a-1')]), new Set())
    await f.passer()
    expect(await f.passer()).toEqual([])
    expect(await f.passer()).toEqual([A('a-1')])
  })
  it('une lettre postée d\'ici ne s\'annonce pas ici', async () => {
    const ici = new Set(['a-1'])
    const f = creerFacteur(worker([], [A('a-1', 'jade'), A('a-2')]), ici)
    await f.passer()
    expect(await f.passer()).toEqual([A('a-2')])
  })
  it('un passage à la fois', async () => {
    let fin: (v: Arrivee[]) => void = () => {}
    const f = creerFacteur(() => new Promise(r => { fin = r }), new Set())
    const p1 = f.passer()
    expect(await f.passer()).toEqual([])
    fin([])
    expect(await p1).toEqual([])
  })
})

describe('le facteur : la liste du Worker', () => {
  const rep = (corps: unknown, status = 200, type = 'application/json') =>
    (() => Promise.resolve(new Response(typeof corps === 'string' ? corps : JSON.stringify(corps), { status, headers: { 'content-type': type } }))) as unknown as typeof fetch
  it('relue : une arrivée mal formée tombe', async () => {
    expect(await lireArrivees(rep({ arrivees: [A('a-1'), { id: '../x', de: 'jade', a: 'joyce' }] }))).toEqual([A('a-1')])
  })
  it('null : code expiré, pas de Worker (la page de l\'app), réponse bizarre, réseau absent', async () => {
    expect(await lireArrivees(rep({}, 401))).toBeNull()
    expect(await lireArrivees(rep('<!doctype html>', 200, 'text/html'))).toBeNull()
    expect(await lireArrivees(rep({ lettres: [] }))).toBeNull()
    expect(await lireArrivees((() => Promise.reject(new TypeError('réseau'))) as unknown as typeof fetch)).toBeNull()
  })
  it('null après le délai, même si fetch ignore le signal', async () => {
    expect(await lireArrivees((() => new Promise(() => {})) as unknown as typeof fetch, 20)).toBeNull()
  })
})

describe('le facteur : la carte touchée', () => {
  it('le Courrier fermé : la demande attend, prise une seule fois', () => {
    demander('jade', 1000)
    expect(prendreDemande(2000)).toBe('jade')
    expect(prendreDemande(2000)).toBeNull()
  })
  it('une demande trop vieille est oubliée', () => {
    demander('joyce', 1000)
    expect(prendreDemande(40_000)).toBeNull()
  })
  it('le Courrier ouvert : il l\'entend tout de suite, rien n\'attend', () => {
    const vu: string[] = []
    const off = surDemande(w => vu.push(w))
    demander('joyce')
    off()
    expect(vu).toEqual(['joyce'])
    expect(prendreDemande()).toBeNull()
  })
})

describe('le facteur : la tournée', () => {
  afterEach(() => { vi.useRealTimers(); setPaused(false) })
  it('toutes les 15 s ; rien en pause ; un passage dès la pause levée ; plus rien après l\'arrêt', async () => {
    vi.useFakeTimers()
    let appels = 0
    const tours: Arrivee[][] = [[], [A('a-1')], [A('a-1'), A('a-2')], [A('a-1'), A('a-2'), A('a-3')]]
    const lire = () => Promise.resolve(tours[Math.min(appels++, tours.length - 1)])
    const vu: string[] = []
    const off = surArrivee(a => vu.push(a.id))
    const stop = demarrerFacteur({ lire })
    await vi.advanceTimersByTimeAsync(0)
    expect(appels).toBe(1)
    await vi.advanceTimersByTimeAsync(15_000)
    expect(vu).toEqual(['a-1'])
    setPaused(true)
    await vi.advanceTimersByTimeAsync(30_000)
    expect(appels).toBe(2)
    setPaused(false)
    await vi.advanceTimersByTimeAsync(0)
    expect(appels).toBe(3)
    expect(vu).toEqual(['a-1', 'a-2'])
    stop()
    await vi.advanceTimersByTimeAsync(60_000)
    expect(appels).toBe(3)
    off()
  })
})
