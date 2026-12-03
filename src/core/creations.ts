/* @version 2026-12-03 17:45 */
/* MES CRÉATIONS — rassemble, en lecture seule, les photos des créations déjà
   gardées sur la tablette pour qu'une fille puisse les coller façon polaroïd
   dans une lettre du Courrier :
   - ses créations `core/mine.ts` (Ma ferme, Ma coiffure, Mon cartable, Ma
     poterie, Mon château, Mon aquarium, et ses Monuments) ;
   - les dessins rangés dans le dossier de l'Atelier (`core/atelierdb.ts`).
   Aucune clé existante n'est modifiée ; rien ne quitte la tablette tant
   qu'elle ne colle et n'envoie pas la lettre. */

import type { Who } from './mine'
import { drawings, type Drawing } from './atelierdb'
import { useFerme } from './store'

export interface CreationPhoto {
  id: string
  label: string
  /** URL prête pour l'aperçu (dataURL ou Object URL — libérée via `liberer`). */
  url: string
  /** L'image en `Blob` (prête pour `Photo` dans le Courrier et l'envoi R2). */
  blob(): Promise<Blob | null>
  /** Libère l'éventuelle Object URL créée pour l'aperçu. */
  liberer?: () => void
}

const JEUX_MINE: readonly [string, string][] = [
  ['construire', 'Ma ferme'],
  ['coiffure', 'Ma coiffure'],
  ['cartable', 'Mon cartable'],
  ['poterie', 'Ma poterie'],
  ['chateau', 'Mon château'],
  ['aquarium', 'Mon aquarium'],
  ['dominos', 'Mes dominos']
]

const MONUMENTS_NOMS: Record<string, string> = {
  pyramide: 'Pyramide',
  eiffel: 'Tour Eiffel',
  pont: 'Golden Gate',
  pise: 'Tour de Pise',
  chateau: 'Château',
  taj: 'Taj Mahal',
  bigben: 'Big Ben',
  paques: 'Île de Pâques'
}

/** Convertit une dataURL (`data:image/webp;base64,…`) en `Blob` (sans dépendre du réseau). */
export function dataUrlToBlob(url: string): Blob | null {
  const m = url.match(/^data:(image\/(?:webp|png|jpeg));base64,([A-Za-z0-9+/=]+)$/)
  if (!m) return null
  try {
    const bin = atob(m[2])
    const arr = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i)
    return new Blob([arr], { type: m[1] })
  } catch {
    return null
  }
}

export interface StorageScan {
  readonly length: number
  key(index: number): string | null
  getItem(key: string): string | null
}

/** Rassemble les créations locales de `who` (ses jeux `mine.ts` + les dessins
    de l'Atelier). Injectable pour les tests. */
export async function creationsDe(
  who: Who,
  o: { storage?: StorageScan | null; atelier?: () => Promise<Drawing[]>; maxAtelier?: number } = {}
): Promise<CreationPhoto[]> {
  const out: CreationPhoto[] = []
  const st = o.storage !== undefined ? o.storage : (() => { try { return localStorage } catch { return null } })()
  if (st) {
    // 1. Les 6 jeux « une photo par fille » (`ferme:<jeu>:photo:<who>`)
    for (const [jeu, label] of JEUX_MINE) {
      let src: string | null = null
      try { src = st.getItem(`ferme:${jeu}:photo:${who}`) } catch { /* stockage refusé */ }
      if (!src || !src.startsWith('data:image/')) continue
      const url = src
      out.push({ id: `${jeu}:${who}`, label, url, blob: async () => dataUrlToBlob(url) })
    }
    // 2. Les Monuments (`ferme:monuments:photo:<who>:<id>`)
    const pref = `ferme:monuments:photo:${who}:`
    const subKeys: string[] = []
    try {
      for (let i = 0; i < st.length; i++) {
        const k = st.key(i)
        if (k && k.startsWith(pref)) subKeys.push(k)
      }
    } catch { /* stockage refusé */ }
    subKeys.sort()
    for (const k of subKeys) {
      let src: string | null = null
      try { src = st.getItem(k) } catch { /* stockage refusé */ }
      if (!src || !src.startsWith('data:image/')) continue
      const sub = k.slice(pref.length)
      const label = MONUMENTS_NOMS[sub] ?? 'Monument'
      const url = src
      out.push({ id: `monuments:${who}:${sub}`, label, url, blob: async () => dataUrlToBlob(url) })
    }
  }
  // 3. Les dessins rangés dans l'Atelier (les plus récents d'abord)
  const lireAtelier = o.atelier ?? (() => drawings(useFerme.getState().owner))
  try {
    const liste = (await lireAtelier()).slice(0, o.maxAtelier ?? 10)
    for (const d of liste) {
      const b = d.thumb
      if (!b || !b.size) continue
      const url = typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function' ? URL.createObjectURL(b) : ''
      if (!url) continue
      out.push({
        id: `atelier:${d.id}`,
        label: 'Mon dessin',
        url,
        blob: async () => b,
        liberer: () => { try { URL.revokeObjectURL(url) } catch { /* déjà libérée */ } }
      })
    }
  } catch { /* Atelier indisponible */ }
  return out
}
