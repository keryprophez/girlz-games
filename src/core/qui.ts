/* @version 2026-12-07 09:10 */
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
