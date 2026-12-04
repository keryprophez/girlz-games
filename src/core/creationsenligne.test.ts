/* @version 2026-12-04 19:12 */
import { describe, expect, it } from 'vitest'
import { albumMemoire, type Album, type Fiche } from './creationsdb'
import { albumEnLigne, MARQUE_ALBUM } from './creationsenligne'
import { CREATIONS, estWebp, MAX_GRANDE_OCTETS } from './creationsfil'

/* Un FAUX SERVEUR en mémoire qui suit le contrat de worker/creations.ts : la
   plus récente gagne (409), la poubelle laisse sa marque, la liste n'annonce
   que les fichiers de la dernière prise. On y voit chaque appel, et on le fait
   tomber. */
type Panne = null | 'reseau' | '401' | 'muet'
function fauxServeur() {
  const fichiers = new Map<string, { b: Blob; prise: number }>()
  const jetees = new Map<string, number>()
  const appels: string[] = []
  const json = (v: unknown, status = 200) => new Response(JSON.stringify(v), { status, headers: { 'content-type': 'application/json' } })
  const s = {
    fichiers, appels,
    panne: null as Panne,
    async fetch(chemin: string, init: RequestInit = {}): Promise<Response> {
      const m = init.method ?? 'GET', h = new Headers(init.headers)
      const [qui, id, taille] = chemin.slice('/api/creations/'.length).split('/')
      const prise = Number(h.get('x-prise'))
      appels.push(`${m} ${[qui, id, taille].filter(Boolean).join('/')}${h.get('x-prise') ? '@' + prise : ''}`)
      if (s.panne === 'reseau') throw new TypeError('Failed to fetch')
      if (s.panne === '401') return new Response('Accès réservé', { status: 401 })
      if (s.panne === 'muet') return new Promise<Response>(() => {})
      if (!id) {
        const creations = CREATIONS.flatMap(c => {
          const p = fichiers.get(`${qui}/${c}/petite`)?.prise ?? 0, g = fichiers.get(`${qui}/${c}/grande`)?.prise ?? 0
          const max = Math.max(p, g)
          return max ? [{ id: c, prise: max, petite: p === max, grande: g === max }] : []
        })
        return json({ creations })
      }
      if (!CREATIONS.includes(id)) return new Response(null, { status: 404 })
      if (taille === 'jeter') {
        for (const t of ['petite', 'grande']) if ((fichiers.get(`${qui}/${id}/${t}`)?.prise ?? 0) <= prise) fichiers.delete(`${qui}/${id}/${t}`)
        jetees.set(`${qui}/${id}`, Math.max(prise, jetees.get(`${qui}/${id}`) ?? 0))
        return json({ ok: true })
      }
      const cle = `${qui}/${id}/${taille}`
      if (m === 'PUT') {
        const b = init.body as Blob
        if (h.get('content-type') !== 'image/webp' || !estWebp(await b.arrayBuffer())) return new Response(null, { status: 415 })
        if ((fichiers.get(cle)?.prise ?? 0) > prise || (jetees.get(`${qui}/${id}`) ?? 0) >= prise) return json({ refus: 'ancienne' }, 409)
        fichiers.set(cle, { b, prise })
        return json({ ok: true })
      }
      const f = fichiers.get(cle)
      return f ? new Response(f.b, { headers: { 'content-type': 'image/webp' } }) : new Response(null, { status: 404 })
    }
  }
  return s
}

/** Un vrai début de WebP, et ce qui le distingue. */
const webp = (t: string) => new Blob([new Uint8Array([0x52, 0x49, 0x46, 0x46, 1, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]), t], { type: 'image/webp' })
const texte = async (b: Blob | null) => (b ? (await b.text()).slice(12) : null)
const fiche = (o: Partial<Fiche> = {}): Omit<Fiche, 'enLigne'> =>
  ({ qui: 'jade', id: 'aquarium', prise: 10, petite: webp('p'), grande: webp('g'), ...o })
function banc() {
  const serveur = fauxServeur(), local = albumMemoire()
  return { serveur, local, a: albumEnLigne(local, { fetch: serveur.fetch, delai: 30 }) }
}
const etat = async (local: Album, qui: 'jade' | 'joyce' = 'jade') => (await local.fiches(qui)).map(f => `${f.id}@${f.prise}:${f.enLigne ? 'en ligne' : 'à envoyer'}`)

describe("l'album en ligne : l'envoi", () => {
  it('une prise part, la petite puis la grande, avec son moment ; la fiche est en ligne', async () => {
    const { serveur, local, a } = banc()
    await a.prendre(fiche())
    expect(serveur.appels.filter(x => x.startsWith('PUT'))).toEqual(['PUT jade/aquarium/petite@10', 'PUT jade/aquarium/grande@10'])
    expect(await etat(local)).toEqual(['aquarium@10:en ligne'])
    expect(await texte(serveur.fichiers.get('jade/aquarium/grande')!.b)).toBe('g')
  })

  it('le réseau tombé : la fiche reste à envoyer, la boîte la renvoie ensuite', async () => {
    const { serveur, local, a } = banc()
    serveur.panne = 'reseau'
    await a.prendre(fiche())
    expect(await etat(local)).toEqual(['aquarium@10:à envoyer'])
    serveur.panne = null
    await a.viderBoite()
    expect(await etat(local)).toEqual(['aquarium@10:en ligne'])
    expect(serveur.fichiers.get('jade/aquarium/grande')?.prise).toBe(10)
  })

  it('le code expiré (401) est une panne : la fiche reste à envoyer', async () => {
    const { serveur, local, a } = banc()
    serveur.panne = '401'
    await a.prendre(fiche())
    expect(await etat(local)).toEqual(['aquarium@10:à envoyer'])
  })

  it('un serveur muet : le délai tient, la fiche reste à envoyer', async () => {
    const { serveur, local, a } = banc()
    serveur.panne = 'muet'
    await a.prendre(fiche())
    expect(await etat(local)).toEqual(['aquarium@10:à envoyer'])
  })

  it('409 au renvoi : une plus récente est déjà en ligne, la fiche ne repart plus', async () => {
    const { serveur, local, a } = banc()
    serveur.fichiers.set('jade/aquarium/petite', { b: webp('autre'), prise: 20 })
    await local.garder({ ...fiche(), enLigne: false })
    await a.viderBoite()
    expect(await etat(local)).toEqual(['aquarium@10:en ligne'])
    const n = serveur.appels.length
    await a.viderBoite()
    expect(serveur.appels.length).toBe(n)
    expect(await texte(serveur.fichiers.get('jade/aquarium/petite')!.b)).toBe('autre')
  })

  it('deux prises coup sur coup : la plus récente reste, ici et en ligne ; la première ne repart jamais', async () => {
    const { serveur, local, a } = banc()
    await Promise.all([a.prendre(fiche({ prise: 10, grande: webp('g10') })), a.prendre(fiche({ prise: 11, grande: webp('g11') }))])
    expect(await etat(local)).toEqual(['aquarium@11:en ligne'])
    expect(serveur.fichiers.get('jade/aquarium/petite')?.prise).toBe(11)
    expect(await texte(serveur.fichiers.get('jade/aquarium/grande')!.b)).toBe('g11')
    const n = serveur.appels.length
    await a.viderBoite()
    await a.prendre(fiche({ id: 'poterie', prise: 12 }))
    expect(serveur.appels.slice(n).filter(x => x.includes('aquarium'))).toEqual([])
  })

  it('la poubelle : ici et en ligne ; une prise plus ancienne encore en route ne revient pas', async () => {
    const { serveur, local, a } = banc()
    await a.prendre(fiche({ prise: 10 }))
    await a.effacer('jade', 'aquarium', 15)
    expect(await local.fiches('jade')).toEqual([])
    expect(serveur.fichiers.has('jade/aquarium/petite')).toBe(false)
    // Une prise d'avant la poubelle, d'un autre appareil resté hors ligne
    const autre = albumMemoire()
    await albumEnLigne(autre, { fetch: serveur.fetch, delai: 30 }).prendre(fiche({ prise: 12 }))
    expect(serveur.fichiers.has('jade/aquarium/petite')).toBe(false)
    expect(await etat(autre)).toEqual(['aquarium@12:en ligne'])
  })
})

describe("l'album en ligne : une prise d'avant la poubelle qui arrive après elle", () => {
  it("(l'encodage était en cours) n'est gardée ni ici ni en ligne", async () => {
    const { serveur, local, a } = banc()
    await a.effacer('jade', 'aquarium', 15)
    await a.prendre(fiche({ prise: 12 }))
    expect(await local.fiches('jade')).toEqual([])
    expect(serveur.appels.some(x => x.startsWith('PUT'))).toBe(false)
    await a.prendre(fiche({ prise: 16 }))
    expect(await etat(local)).toEqual(['aquarium@16:en ligne'])
  })
})

describe("l'album en ligne : la liste et les images", () => {
  async function prepare() {
    const b = banc()
    // Ici seulement (déjà envoyée, puis perdue en ligne) ; des deux côtés, la plus récente ici, puis en ligne ;
    // en ligne seulement
    await b.local.garder({ ...fiche({ id: 'cartable', prise: 5, petite: webp('cartable ici') }), enLigne: true })
    await b.local.garder({ ...fiche({ id: 'aquarium', prise: 20, petite: webp('aquarium ici') }), enLigne: true })
    b.serveur.fichiers.set('jade/aquarium/petite', { b: webp('aquarium loin'), prise: 10 })
    await b.local.garder({ ...fiche({ id: 'chateau', prise: 3, petite: webp('chateau ici') }), enLigne: true })
    b.serveur.fichiers.set('jade/chateau/petite', { b: webp('chateau loin'), prise: 30 })
    b.serveur.fichiers.set('jade/chateau/grande', { b: webp('chateau grande loin'), prise: 30 })
    b.serveur.fichiers.set('jade/poterie/petite', { b: webp('poterie loin'), prise: 7 })
    b.serveur.fichiers.set('jade/poterie/grande', { b: webp('poterie grande loin'), prise: 7 })
    return b
  }

  it('en ligne et ici réunies, la plus récente des deux, dans l\'ordre des jeux', async () => {
    const { a } = await prepare()
    const l = await a.liste('jade')
    expect(l.map(c => `${c.id}@${c.prise}`)).toEqual(['cartable@5', 'poterie@7', 'chateau@30', 'aquarium@20'])
    expect(await Promise.all(l.map(c => texte(c.petite)))).toEqual(['cartable ici', 'poterie loin', 'chateau loin', 'aquarium ici'])
    expect(a.horsLigne()).toBe(false)
  })

  it('la liste vide d\'abord la boîte', async () => {
    const { serveur, local, a } = banc()
    serveur.panne = 'reseau'
    await a.prendre(fiche({ id: 'coiffure' }))
    serveur.panne = null
    expect((await a.liste('jade')).map(c => c.id)).toEqual(['coiffure'])
    expect(await etat(local)).toEqual(['coiffure@10:en ligne'])
  })

  it('hors ligne : celles d\'ici', async () => {
    const { serveur, a } = await prepare()
    serveur.panne = 'reseau'
    expect((await a.liste('jade')).map(c => `${c.id}@${c.prise}`)).toEqual(['cartable@5', 'chateau@3', 'aquarium@20'])
    expect(a.horsLigne()).toBe(true)
  })

  it("l'image : une grande trop lourde pour une lettre, ou vide, laisse la place à la petite", async () => {
    const { local, a } = banc()
    await local.garder({ ...fiche({ id: 'aquarium', grande: new Blob([new Uint8Array(MAX_GRANDE_OCTETS + 1)], { type: 'image/webp' }) }), enLigne: true })
    await local.garder({ ...fiche({ id: 'chateau', grande: new Blob([], { type: 'image/webp' }) }), enLigne: true })
    expect(await texte(await a.image('jade', 'aquarium'))).toBe('p')
    expect(await texte(await a.image('jade', 'chateau'))).toBe('p')
  })

  it("l'image : la grande, sinon la petite ; celle d'en ligne quand elle est plus récente ; null sur un 404", async () => {
    const { serveur, local, a } = await prepare()
    await local.garder({ ...fiche({ id: 'construire', prise: 1, petite: webp('construire petite'), grande: null }), enLigne: true })
    serveur.fichiers.set('jade/coiffure/grande', { b: webp('coiffure grande loin'), prise: 8 })
    await a.liste('jade')
    expect(await texte(await a.image('jade', 'aquarium'))).toBe('g')
    expect(await texte(await a.image('jade', 'construire'))).toBe('construire petite')
    expect(await texte(await a.image('jade', 'chateau'))).toBe('chateau grande loin')
    // La grande partie : la petite reçue pour la bande
    serveur.fichiers.delete('jade/poterie/grande')
    expect(await texte(await a.image('jade', 'poterie'))).toBe('poterie loin')
    serveur.fichiers.delete('jade/coiffure/grande')
    expect(await a.image('jade', 'coiffure')).toBeNull()
  })
})

describe("l'album en ligne : les photos d'avant", () => {
  const dataURL = (t: string) => 'data:image/webp;base64,' + btoa(String.fromCharCode(0x52, 0x49, 0x46, 0x46, 1, 0, 0, 0, 0x57, 0x45, 0x42, 0x50) + t)
  function stockage() {
    const m = new Map<string, string>([
      ['ferme:construire:photo:jade', dataURL('ferme')],
      ['ferme:monuments:photo:joyce:eiffel', dataURL('tour')],
      ['ferme:monuments:photo:jade:atlantide', dataURL('atlantide')],
      ['ferme:cartable:photo:jade', 'data:image/png;base64,AAAA']
    ])
    return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v) } }
  }

  it('chaque petite photo des cartes devient une fiche de prise 1, en ligne ; la marque est posée', async () => {
    const { serveur, local, a } = banc()
    const st = stockage()
    await a.migrer(st)
    expect(await etat(local, 'jade')).toEqual(['construire@1:en ligne'])
    expect(await etat(local, 'joyce')).toEqual(['monuments-eiffel@1:en ligne'])
    expect((await local.fiches('jade'))[0].grande).toBeNull()
    expect(await texte(serveur.fichiers.get('joyce/monuments-eiffel/petite')!.b)).toBe('tour')
    expect(serveur.appels.some(x => x.includes('atlantide') || x.includes('cartable'))).toBe(false)
    expect(st.m.get(MARQUE_ALBUM)).toBe('1')
    const n = serveur.appels.length
    await a.migrer(st)
    expect(serveur.appels.length).toBe(n)
  })

  it('une panne : la marque n\'est pas posée, la fois suivante finit', async () => {
    const { serveur, a } = banc()
    const st = stockage()
    serveur.panne = 'reseau'
    await a.migrer(st)
    expect(st.m.has(MARQUE_ALBUM)).toBe(false)
    serveur.panne = null
    await a.migrer(st)
    expect(st.m.get(MARQUE_ALBUM)).toBe('1')
    expect(serveur.fichiers.get('jade/construire/petite')?.prise).toBe(1)
  })

  it("la photo d'une création vide ne part pas ; la marque est posée quand même", async () => {
    const { serveur, local, a } = banc()
    const st = stockage()
    const vues: string[] = []
    await a.migrer(st, (qui, id) => { vues.push(`${qui}/${id}`); return id === 'construire' })
    expect(await etat(local, 'jade')).toEqual([])
    expect(await etat(local, 'joyce')).toEqual(['monuments-eiffel@1:en ligne'])
    expect(serveur.appels.some(x => x.includes('construire'))).toBe(false)
    expect(vues).toEqual(['jade/construire', 'joyce/monuments-eiffel'])
    expect(st.m.get(MARQUE_ALBUM)).toBe('1')
  })

  it('une vraie photo déjà là : la petite d\'avant ne la remplace pas', async () => {
    const { serveur, local, a } = banc()
    await a.prendre(fiche({ id: 'construire', prise: 50 }))
    await a.migrer(stockage())
    expect(await etat(local, 'jade')).toEqual(['construire@50:en ligne'])
    expect(serveur.fichiers.get('jade/construire/petite')?.prise).toBe(50)
  })
})
