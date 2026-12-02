/* @version 2026-12-02 10:00 */
import type { Who } from './mine'
import { isPaused, onPause } from './session'
import { lireArrivee, type ArriveeFil } from './courrierfil'

/* LE FACTEUR (2/12, demandé par le père) : Jade sur la tablette, Joyce sur le
   PC tactile, en même temps. Une lettre tombe dans une boîte, et une carte
   « Nouveau message de Joyce » glisse sur l'autre appareil
   (`components/Facteur.tsx`), quel que soit le jeu en cours.

   - Toutes les 15 s, l'app ouverte demande au Worker les lettres postées et pas
     encore ouvertes (`GET /api/courrier/arrivees` : qui, à qui, l'enveloppe ;
     rien du contenu). Le 26/11, le père avait dit « pas de relecture
     régulière » ; il y est revenu le 2/12 pour qu'elles jouent en même temps.
   - Rien quand l'app est cachée ou en pause (bouton, minuteur) : le passage
     suivant part dès le retour. L'écran de fin fige le jeu par la même pause
     globale (`GameHost`) : là, ce n'en est pas une, la carte y sort (`enPause`).
   - Le PREMIER passage réussi ne sert que de repère : une lettre arrivée app
     fermée a déjà son drapeau sur la boîte, pas de rappel à l'ouverture.
   - Une lettre postée D'ICI (`posteeIci`, noté par le coffre avant même
     d'écrire) ne s'annonce pas ici.
   - Ni notification du système, ni pastille sur l'icône, rien app fermée
     (règle 1 : ce n'est pas un rappel, c'est une sœur qui vient d'écrire).
   - Toucher la carte demande le Courrier chez la destinataire (`demander`) :
     le Courrier, déjà ouvert, l'écoute (`surDemande`) ; sinon il la prend en
     s'ouvrant (`prendreDemande`). */

export type Arrivee = ArriveeFil
export const PERIODE = 15_000
const DELAI = 8_000
/** Une demande que le Courrier n'a pas prise à temps (il n'a pas pu s'ouvrir) est oubliée. */
const DEMANDE_MS = 30_000

/** Les lettres postées depuis cet appareil. */
const miennes = new Set<string>()
export const posteeIci = (id: string) => { miennes.add(id) }

/** Un facteur sans horloge : chaque passage rend les lettres arrivées depuis le précédent
    (aucune au premier passage réussi, qui sert de repère). Un passage à la fois. */
export function creerFacteur(lire: () => Promise<Arrivee[] | null>, ici: ReadonlySet<string> = miennes) {
  let vues: Set<string> | null = null
  let enCours = false
  return {
    async passer(): Promise<Arrivee[]> {
      if (enCours) return []
      enCours = true
      try {
        const liste = await lire()
        if (!liste) return []
        const repere = !vues
        const v = vues ?? (vues = new Set())
        const neuves = liste.filter(a => !v.has(a.id) && !ici.has(a.id))
        for (const a of liste) v.add(a.id)
        return repere ? [] : neuves
      } finally {
        enCours = false
      }
    }
  }
}

/** La liste du Worker ; null : panne, délai, code expiré, ou pas de Worker (`vite preview`).
    Le délai tient même si `fetch` ignore le signal. */
export async function lireArrivees(f: typeof fetch = (...a) => fetch(...a), ms = DELAI): Promise<Arrivee[] | null> {
  const ctl = new AbortController()
  let minuteur: ReturnType<typeof setTimeout> | undefined
  const trop = new Promise<null>(res => { minuteur = setTimeout(() => { ctl.abort(); res(null) }, ms) })
  const lu = (async () => {
    try {
      const r = await f('/api/courrier/arrivees', { credentials: 'same-origin', signal: ctl.signal })
      if (!r.ok || !(r.headers.get('content-type') ?? '').includes('application/json')) return null
      const v = (await r.json()) as { arrivees?: unknown } | null
      if (!v || !Array.isArray(v.arrivees)) return null
      return v.arrivees.flatMap(x => { const a = lireArrivee(x); return a ? [a] : [] })
    } catch {
      return null
    }
  })()
  try {
    return await Promise.race([lu, trop])
  } finally {
    clearTimeout(minuteur)
  }
}

/* ---------- Les abonnés ---------- */
const ecoutes = new Set<(a: Arrivee) => void>()
/** Une lettre vient d'arriver (la carte, le drapeau du Courrier) ; rend le désabonnement. */
export function surArrivee(fn: (a: Arrivee) => void): () => void {
  ecoutes.add(fn)
  return () => { ecoutes.delete(fn) }
}
/** Annonce une arrivée à tous les abonnés (le facteur, et les vérifications sous `__BOT`). */
export function annoncer(a: Arrivee) {
  ecoutes.forEach(fn => { try { fn(a) } catch (e) { console.error(e) } })
}

let demande: { w: Who; t: number } | null = null
const demandes = new Set<(w: Who) => void>()
/** La carte touchée : le Courrier chez `w`. Déjà ouvert, il l'entend ; sinon elle l'attend. */
export function demander(w: Who, now = Date.now()) {
  if (demandes.size) { demande = null; demandes.forEach(fn => fn(w)); return }
  demande = { w, t: now }
}
/** Le Courrier qui s'ouvre prend la demande en attente (une seule fois). */
export function prendreDemande(now = Date.now()): Who | null {
  const d = demande
  demande = null
  return d && now - d.t < DEMANDE_MS ? d.w : null
}
/** Le Courrier ouvert écoute les demandes ; rend le désabonnement. */
export function surDemande(fn: (w: Who) => void): () => void {
  demandes.add(fn)
  return () => { demandes.delete(fn) }
}

/** La pause qui arrête le facteur : une partie mise en pause à la main, ou le minuteur parental
    qui a sonné (`.pt-lock`). La pause de l'écran de fin (le jeu figé derrière ses étoiles,
    `#result`) n'en est pas une : on y reste souvent, la carte doit y sortir. */
export function enPause(): boolean {
  if (typeof document === 'undefined') return isPaused()
  if (document.querySelector('.pt-lock')) return true
  return isPaused() && !document.querySelector('#result')
}

/** La tournée : un passage tout de suite, puis toutes les 15 s, l'app visible et pas en pause ;
    au retour (onglet revenu, pause levée), un passage sans attendre. Rend l'arrêt. */
export function demarrerFacteur(o: { lire?: () => Promise<Arrivee[] | null>; periode?: number; pause?: () => boolean } = {}): () => void {
  const f = creerFacteur(o.lire ?? (() => lireArrivees()))
  const periode = o.periode ?? PERIODE
  const pause = o.pause ?? enPause
  let minuteur: ReturnType<typeof setTimeout> | undefined
  let fini = false
  const visible = () => typeof document === 'undefined' || document.visibilityState !== 'hidden'
  const planifier = () => {
    clearTimeout(minuteur)
    if (!fini) minuteur = setTimeout(() => void passer(), periode)
  }
  async function passer() {
    if (fini) return
    if (visible() && !pause()) {
      const neuves = await f.passer()
      if (fini) return
      neuves.forEach(annoncer)
    }
    planifier()
  }
  const reveil = () => { if (visible() && !pause()) void passer() }
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', reveil)
  const offPause = onPause(p => { if (!p) reveil() })
  void passer()
  return () => {
    fini = true
    clearTimeout(minuteur)
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', reveil)
    offPause()
  }
}
