/* @version 2026-12-07 12:09 */
/* QUI JOUE (l'accueil « Chez elle », 7/12) — les deux filles, et quand
   l'app redemande laquelle. Sans import : la sauvegarde (`save.ts`), la
   coquille et les jeux la lisent tous.

   Au démarrage, l'accueil demande « Qui joue ? » (deux grands portraits) ;
   la réponse est gardée dans la sauvegarde de la famille (`qui`). L'app ne
   redemande que si elle revient après plus de 10 minutes cachée
   (`ferme:qui:vu`, l'heure où la page s'est cachée) : sinon, c'est la
   dernière choisie. */

export type Who = 'jade' | 'joyce'
export const WHO: { id: Who; name: string; color: string }[] = [
  { id: 'jade', name: 'Jade', color: '#5EC97B' },
  { id: 'joyce', name: 'Joyce', color: '#B197FC' }
]
export const whoOf = (w: Who) => WHO.find(x => x.id === w)!
export const estWho = (x: unknown): x is Who => x === 'jade' || x === 'joyce'
/** L'autre sœur (la destinataire d'une lettre). */
export const soeur = (w: Who): Who => (w === 'jade' ? 'joyce' : 'jade')

/** Cachée plus longtemps que ça, l'app redemande qui joue. */
export const QUI_MS = 600_000
/** Ses derniers jeux sur l'accueil. */
export const RECENTS_MAX = 3
/** L'heure où la page s'est cachée (ou fermée). */
export const VU_KEY = 'ferme:qui:vu'

/** Faut-il redemander ? Au premier lancement, ou cachée plus de `QUI_MS`. */
export function fautDemander(vu: number | null, now: number): boolean {
  if (vu === null || !Number.isFinite(vu)) return true
  return now - vu > QUI_MS
}

/** Le suivi de « Qui joue ? » d'une page ouverte : faut-il demander, et quand
    noter l'heure où la page se cache. Une question qui attend sa réponse ne
    note rien : sinon le rechargement d'une mise à jour (qui passe par
    `pagehide`) la sautait, et la fille de la veille restait choisie (relecture
    du 7/12). */
export function suiviQui(st: { getItem(k: string): string | null; setItem(k: string, v: string): void }, now: () => number) {
  const lire = (): number | null => {
    try { const v = Number(st.getItem(VU_KEY)); return v > 0 ? v : null } catch { return null }
  }
  let demande = fautDemander(lire(), now())
  return {
    /** Vrai tant que « Qui joue ? » attend sa réponse. */
    get demande() { return demande },
    /** La page se cache ou se ferme. */
    cachee() {
      if (demande) return
      try { st.setItem(VU_KEY, String(now())) } catch { /* stockage refusé */ }
    },
    /** La page revient : vrai s'il faut (re)demander. */
    revenue(): boolean {
      if (fautDemander(lire(), now())) demande = true
      return demande
    },
    /** Une fille est choisie (son portrait, ou la carte du facteur). */
    choisie() { demande = false }
  }
}
