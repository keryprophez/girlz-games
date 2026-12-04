/* @version 2026-12-04 19:12 */
import type { Who } from './mine'
import { albumIDB, type Album, type Fiche } from './creationsdb'
import { CREATIONS, estWebp, lireCreations, MAX_GRANDE_OCTETS, type CreationFil } from './creationsfil'
import { cleSauvegarde, creationVide } from './creationsvides'

/* L'ALBUM EN LIGNE (4/12, la troisième exception de la règle 3 élargie aux
   PHOTOS des créations, choisie par le père) : chaque photo d'une création
   part sur Cloudflare dès qu'elle est prise (`/api/creations/*`,
   worker/creations.ts), pour que le Courrier la propose sur n'importe quel
   appareil. La création elle-même reste sur l'appareil.

   - L'album de l'appareil (core/creationsdb.ts) est la BOÎTE D'ENVOI : une
     prise y est gardée d'abord, puis la petite et la grande partent. Ratée
     (réseau, délai, code expiré) : la fiche reste « à envoyer » ; la boîte se
     vide à la prise suivante, à l'ouverture de l'app et du Courrier.
   - La plus récente gagne : le Worker refuse une photo plus ancienne que la
     sienne, ou que sa poubelle (409) — elle compte comme faite. Un autre refus
     (trop lourde, pas un WebP) est définitif : on ne recommence pas.
   - La liste réunit l'en-ligne et l'appareil, la plus récente quand une
     création est des deux côtés ; hors ligne, celles de l'appareil. Les
     fichiers reçus restent en mémoire le temps de la partie.
   - La première fois (`MARQUE_ALBUM`), les petites photos des cartes déjà
     gardées partent aussi (prise 1 : elles ne remplacent jamais une vraie),
     sauf celles des créations vides (core/creationsvides.ts).
   - Chaque appel a un délai, tenu même si `fetch` ignore le signal (comme
     core/courrierenligne.ts). */

export const MARQUE_ALBUM = 'ferme:creations:migre'
const QUI: Who[] = ['jade', 'joyce']
type Fetch = (chemin: string, init?: RequestInit) => Promise<Response>
/** ok ; refus : le Worker a dit non (définitif, ou une plus récente est déjà en ligne) ; panne : réseau, délai, code expiré, serveur. */
type Issue = 'ok' | 'refus' | 'panne'
const REFUS = [400, 404, 409, 413, 415]

/** Une tuile de la bande du Courrier. */
export interface PhotoCreation { id: string; prise: number; petite: Blob | null; grande: boolean }

export interface AlbumEnLigne {
  /** Une prise : gardée ici, puis en ligne ; ensuite, ce qui attendait repart. */
  prendre(f: Omit<Fiche, 'enLigne'>): Promise<void>
  /** La poubelle (ou une création vide) : ici et en ligne. */
  effacer(qui: Who, id: string, prise: number): Promise<void>
  /** Ce qui attend dans la boîte d'envoi part. */
  viderBoite(): Promise<void>
  /** Une fois : les petites photos des cartes déjà gardées partent, sauf celles que `vide` écarte. */
  migrer(st: Pick<Storage, 'getItem' | 'setItem'>, vide?: (qui: Who, id: string) => boolean): Promise<void>
  /** Ses créations, en ligne et ici, dans l'ordre des jeux. */
  liste(qui: Who): Promise<PhotoCreation[]>
  /** La grande photo d'une création (si une lettre peut la porter), sinon sa petite ; null si rien ne vient. */
  image(qui: Who, id: string): Promise<Blob | null>
  /** La dernière liste n'a pas pu être lue en ligne. */
  horsLigne(): boolean
}

/** La petite photo d'une création dans localStorage (celle des cartes, core/mine.ts). */
export const clePhoto = (qui: Who, id: string) =>
  id.startsWith('monuments-') ? `ferme:monuments:photo:${qui}:${id.slice('monuments-'.length)}` : `ferme:${id}:photo:${qui}`

/** Une dataURL WebP → son Blob ; null si ce n'en est pas une. */
function depuisDataURL(url: string | null): Blob | null {
  const m = /^data:image\/webp;base64,(.+)$/.exec(url ?? '')
  if (!m) return null
  try {
    const bin = atob(m[1])
    const b = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i)
    return estWebp(b.buffer) ? new Blob([b], { type: 'image/webp' }) : null
  } catch { return null }
}

export function albumEnLigne(local: Album, o: { fetch?: Fetch; delai?: number } = {}): AlbumEnLigne {
  const f: Fetch = o.fetch ?? ((chemin, init) => fetch(chemin, init))
  const delai = o.delai ?? 10_000
  /** Les fichiers reçus, le temps de la partie (`<qui>/<id>/<taille>@<prise>`). */
  const recus = new Map<string, Blob>()
  /** La dernière liste en ligne (`<qui>/<id>`). */
  const loin = new Map<string, CreationFil>()
  /** Les envois en cours (`<qui>/<id>@<prise>`) : la boîte ne les double pas. */
  const enCours = new Set<string>()
  /** Les poubelles de la partie (`<qui>/<id>` → leur moment) : une prise d'avant elles, qui arrive
      après (son encodage était en cours), n'est pas gardée. */
  const jetees = new Map<string, number>()
  let boite: Promise<void> | null = null
  let hors = false

  /** Un appel et la lecture de sa réponse, dans le délai ; null en cas de panne. */
  async function appel<T>(chemin: string, init: RequestInit, lire: (r: Response) => Promise<T | null>, ms = delai): Promise<T | null> {
    const ctl = new AbortController()
    let minuteur: ReturnType<typeof setTimeout> | undefined
    const trop = new Promise<null>(res => { minuteur = setTimeout(() => { ctl.abort(); res(null) }, ms) })
    const fait = (async () => {
      try {
        return await lire(await f(chemin, { ...init, signal: ctl.signal, credentials: 'same-origin' }))
      } catch {
        return null
      }
    })()
    try {
      return await Promise.race([fait, trop])
    } finally {
      clearTimeout(minuteur)
    }
  }
  const estJSON = (r: Response) => (r.headers.get('content-type') ?? '').includes('application/json')
  // Réussi = la réponse JSON du Worker (une page servie à la place n'en est pas une)
  const issue = async (r: Response): Promise<Issue> => (r.ok && estJSON(r) ? 'ok' : REFUS.includes(r.status) ? 'refus' : 'panne')
  const ecrire = async (chemin: string, init: RequestInit, ms?: number): Promise<Issue> => (await appel(chemin, init, issue, ms)) ?? 'panne'

  const poser = (x: Fiche, taille: 'petite' | 'grande', b: Blob) =>
    ecrire(`/api/creations/${x.qui}/${x.id}/${taille}`, { method: 'PUT', body: b, headers: { 'content-type': 'image/webp', 'x-prise': String(x.prise) } }, delai * 3)

  /** Une fiche en ligne : la petite, puis la grande. Faite, ou refusée pour de bon : marquée. */
  async function envoyer(x: Fiche): Promise<Issue> {
    const k = `${x.qui}/${x.id}@${x.prise}`
    enCours.add(k)
    try {
      let r = await poser(x, 'petite', x.petite)
      if (r === 'ok' && x.grande) r = await poser(x, 'grande', x.grande)
      if (r !== 'panne') await local.marquer(x.qui, x.id, x.prise)
      return r
    } finally {
      enCours.delete(k)
    }
  }

  function viderBoite(): Promise<void> {
    return (boite ??= (async () => {
      try {
        for (const qui of QUI) {
          for (const x of await local.fiches(qui)) {
            if (x.enLigne || enCours.has(`${qui}/${x.id}@${x.prise}`)) continue
            // Le réseau est tombé : la suite attendra la prochaine fois
            if ((await envoyer(x)) === 'panne') return
          }
        }
      } finally {
        boite = null
      }
    })())
  }

  /** Un fichier en ligne (mémoire, puis le Worker) ; null s'il ne vient pas. */
  async function recevoir(qui: Who, c: CreationFil, taille: 'petite' | 'grande'): Promise<Blob | null> {
    if (!c[taille]) return null
    const k = `${qui}/${c.id}/${taille}@${c.prise}`
    const deja = recus.get(k)
    if (deja) return deja
    const b = await appel(`/api/creations/${qui}/${c.id}/${taille}`, {}, async r =>
      (r.ok && (r.headers.get('content-type') ?? '').startsWith('image/') ? r.blob() : null), delai * 3)
    if (b) recus.set(k, b)
    return b
  }

  return {
    async prendre(x) {
      if (x.prise <= (jetees.get(`${x.qui}/${x.id}`) ?? 0)) return
      const fiche: Fiche = { ...x, enLigne: false }
      // Refusée parce qu'une plus récente est déjà ici : rien ne part. Refusée par le stockage : elle part quand même.
      if (!(await local.garder(fiche)) && (await local.fiches(x.qui)).some(y => y.id === x.id && y.prise > x.prise)) return
      if ((await envoyer(fiche)) !== 'panne') await viderBoite()
    },

    async effacer(qui, id, prise) {
      jetees.set(`${qui}/${id}`, Math.max(prise, jetees.get(`${qui}/${id}`) ?? 0))
      await local.jeter(qui, id, prise)
      const c = loin.get(`${qui}/${id}`)
      if (c && c.prise <= prise) loin.delete(`${qui}/${id}`)
      await ecrire(`/api/creations/${qui}/${id}/jeter`, { method: 'POST', headers: { 'x-prise': String(prise) } })
    },

    viderBoite,

    async migrer(st, vide = () => false) {
      try { if (st.getItem(MARQUE_ALBUM)) return } catch { return }
      for (const qui of QUI) {
        const ici = await local.fiches(qui)
        for (const id of CREATIONS) {
          let url: string | null = null
          try { url = st.getItem(clePhoto(qui, id)) } catch { /* stockage refusé */ }
          const petite = depuisDataURL(url)
          if (!petite || vide(qui, id)) continue
          // Une vraie photo (ou celle-ci, déjà partie) : rien à faire
          const deja = ici.find(y => y.id === id)
          if (deja && (deja.prise > 1 || deja.enLigne)) continue
          const x: Fiche = { qui, id, prise: 1, petite, grande: null, enLigne: false }
          await local.garder(x)
          if ((await envoyer(x)) === 'panne') return
        }
      }
      try { st.setItem(MARQUE_ALBUM, '1') } catch { /* on recommencera */ }
    },

    async liste(qui) {
      await viderBoite()
      const v = await appel(`/api/creations/${qui}`, {}, async r => (r.ok && estJSON(r) ? r.json() as Promise<unknown> : null))
      const enLigne = v === null ? null : lireCreations(v)
      hors = enLigne === null
      if (enLigne) {
        for (const k of [...loin.keys()]) if (k.startsWith(qui + '/')) loin.delete(k)
        for (const c of enLigne) loin.set(`${qui}/${c.id}`, c)
      }
      const ici = await local.fiches(qui)
      return Promise.all(CREATIONS.flatMap(id => {
        const a = ici.find(y => y.id === id), b = enLigne?.find(y => y.id === id)
        if (a && (!b || a.prise >= b.prise)) return [Promise.resolve({ id, prise: a.prise, petite: a.petite, grande: a.grande !== null })]
        if (b) return [recevoir(qui, b, 'petite').then(petite => ({ id, prise: b.prise, petite, grande: b.grande }))]
        return []
      }))
    },

    async image(qui, id) {
      const a = (await local.fiches(qui)).find(y => y.id === id), b = loin.get(`${qui}/${id}`)
      // Une grande vide, ou trop lourde pour une lettre (la lettre ne partirait jamais) : la petite
      const grande = a?.grande && a.grande.size && a.grande.size <= MAX_GRANDE_OCTETS ? a.grande : null
      if (a && (!b || a.prise >= b.prise)) return grande ?? a.petite
      if (!b) return null
      return (await recevoir(qui, b, 'grande')) ?? (await recevoir(qui, b, 'petite')) ?? grande ?? a?.petite ?? null
    },

    horsLigne: () => hors
  }
}

let seul: AlbumEnLigne | null = null
/** L'album de l'app. Sous les bots (sans Worker), celui de l'appareil, hors ligne ; `__ALBUM_EN_LIGNE`
    le remet en ligne (les vérifications sous `wrangler dev`). Sous les bots, aussi sur `window.__album`. */
export function album(): AlbumEnLigne {
  if (seul) return seul
  const fen = globalThis as unknown as { __BOT?: boolean; __ALBUM_EN_LIGNE?: boolean; __album?: AlbumEnLigne }
  seul = fen.__BOT && !fen.__ALBUM_EN_LIGNE
    ? albumEnLigne(albumIDB(), { fetch: () => Promise.reject(new TypeError('hors ligne')) })
    : albumEnLigne(albumIDB())
  if (fen.__BOT) fen.__album = seul
  return seul
}

// Sous les bots, l'album est là dès le chargement (`window.__album`), avant la première prise
if ((globalThis as unknown as { __BOT?: boolean }).__BOT) album()

let demarre = false
/** À l'ouverture de l'app, une fois : la boîte d'envoi se vide, puis les photos d'avant partent. */
export function demarrerAlbum(): () => void {
  if (!demarre) {
    demarre = true
    const a = album()
    void a.viderBoite().then(() => {
      let st: Storage | null = null
      try { st = localStorage } catch { /* stockage refusé */ }
      const vide = (qui: Who, id: string) => { try { return creationVide(id, st!.getItem(cleSauvegarde(qui, id))) } catch { return false } }
      return st ? a.migrer(st, vide) : undefined
    })
  }
  // Rien à arrêter : les envois en cours finissent seuls, dans leur délai
  return () => {}
}
