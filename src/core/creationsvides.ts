/* @version 2026-12-05 11:05 */
import type { Who } from './mine'
import { isBlank, readPot } from './pottery'
import { unpackSand } from './sand'
import { readTank } from './fishtank'
import { estVide, lire } from './dominos'

/* Une création vide d'après sa sauvegarde, telle que chaque jeu la relit
   (le même critère qu'à sa sortie, où une création vide n'a pas de photo en
   ligne) : la migration des petites photos d'avant (core/creationsenligne.ts)
   n'envoie pas celle d'une création vide. Dans le doute (une sauvegarde
   illisible), elle est pleine : la photo part. */

/** Le coffre du jeu d'une création (core/mine.ts) : les Monuments en ont un pour les huit. */
export const cleSauvegarde = (qui: Who, id: string) => `ferme:${id.startsWith('monuments-') ? 'monuments' : id}:${qui}`

const liste = (x: unknown) => Array.isArray(x) ? x : []

/** `json` : la sauvegarde gardée sous `cleSauvegarde` ; null : aucune. */
export function creationVide(id: string, json: string | null): boolean {
  if (id === 'coiffure') return false
  if (json === null) return true
  let v: Record<string, unknown> | null
  try { v = JSON.parse(json) as Record<string, unknown> | null } catch { return false }
  if (!v || typeof v !== 'object') return true
  if (id === 'construire') return !liste(v.items).length && !liste(v.paths).length && !liste(v.fences).length
  if (id.startsWith('monuments-')) {
    const m = v[id.slice('monuments-'.length)] as { built?: unknown; deco?: unknown } | undefined
    return !m || (!m.built && !liste(m.deco).length)
  }
  if (id === 'poterie') {
    if (v.v !== 1) return true
    const cur = v.cur == null ? null : readPot(v.cur)
    if (v.cur != null && !cur) return false
    return (!cur || isBlank(cur)) && liste(v.shelf).every(p => !p)
  }
  if (id === 'chateau') {
    if (v.v !== 1) return true
    const sand = unpackSand(v.sand)
    return !!sand && sand.h.every(h => h === 0) && !liste(v.deco).length
  }
  if (id === 'aquarium') {
    const t = readTank(v)
    return !t.fish.length && !t.deco.length
  }
  if (id === 'dominos') return estVide(lire(v))
  // Mon cartable : son cartable de départ est déjà un cartable
  return false
}
