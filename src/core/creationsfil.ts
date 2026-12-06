/* @version 2026-12-05 11:05 */
/* LE FIL des créations en ligne (4/12, choisi par le père : la troisième
   exception de la règle 3 élargie aux PHOTOS des créations) : la forme d'une
   photo de création telle qu'elle passe entre l'app et le Worker, ses clés
   dans R2, ses limites.

   AUCUN IMPORT : le Worker le lit aussi (`tsc -p worker`, sans DOM).

   Seules les photos partent, prises par le jeu (jamais l'appareil photo) ; la
   création elle-même reste sur l'appareil. Une photo par fille et par
   création : `creations/<qui>/<creation>/<petite|grande>.webp`. */

export type QuiCreation = 'jade' | 'joyce'
export type Taille = 'petite' | 'grande'

const MONUMENTS = ['eiffel', 'pyramide', 'goldengate', 'pise', 'chateau', 'taj', 'bigben', 'moai']
/** Les créations permises, dans l'ordre de la bande du Courrier. */
export const CREATIONS: readonly string[] = [
  'construire', 'cartable', ...MONUMENTS.map(m => 'monuments-' + m), 'poterie', 'chateau', 'aquarium', 'coiffure', 'dominos'
]
export const QUI_CREATION: readonly string[] = ['jade', 'joyce']
export const TAILLES: readonly string[] = ['petite', 'grande']

/* Les limites : 4 fois la plus lourde mesurée, arrondie au Mio supérieur. Mesure
   au format de la tablette (1280 × 800 à la densité 1,5 : 1920 × 1200 rendus),
   les bots de chaque jeu, WebP 0,85 ; prise synchrone (rendu + deux copies) :
     Ferme à construire   23 ms   petite 23 898 o   grande 292 936 o
     Aquarium             18 ms   petite  7 276 o   grande  56 242 o
     Monuments (le pont)  23 ms   petite  7 832 o   grande  49 124 o */
export const MAX_PETITE_OCTETS = 1024 * 1024
export const MAX_GRANDE_OCTETS = 2 * 1024 * 1024

/** La création d'un jeu (`mine('<jeu>')`), et d'un monument sa sous-clé ; null si inconnue. */
export function idCreation(jeu: string, sub?: string): string | null {
  const id = jeu === 'monuments' ? (sub ? 'monuments-' + sub : '') : sub ? '' : jeu
  return CREATIONS.includes(id) ? id : null
}

export const cleCreation = (qui: QuiCreation, id: string, taille: Taille) => `creations/${qui}/${id}/${taille}.webp`

/** Un vrai WebP : « RIFF » aux octets 0 à 3, « WEBP » aux octets 8 à 11. */
export function estWebp(corps: ArrayBuffer): boolean {
  if (corps.byteLength < 12) return false
  const b = new Uint8Array(corps, 0, 12)
  const lu = (i: number) => String.fromCharCode(b[i], b[i + 1], b[i + 2], b[i + 3])
  return lu(0) === 'RIFF' && lu(8) === 'WEBP'
}

/** Une création en ligne, sans ses fichiers : laquelle, le moment de sa prise, ses deux photos. */
export interface CreationFil { id: string; prise: number; petite: boolean; grande: boolean }

/** La liste du Worker (`{ creations: [...] }`), relue et copiée ; une entrée illisible
    est sautée ; null si ce n'est pas une liste. */
export function lireCreations(x: unknown): CreationFil[] | null {
  if (typeof x !== 'object' || x === null || !Array.isArray((x as { creations?: unknown }).creations)) return null
  return ((x as { creations: unknown[] }).creations).flatMap(c => {
    if (typeof c !== 'object' || c === null) return []
    const { id, prise, petite, grande } = c as Record<string, unknown>
    if (typeof id !== 'string' || !CREATIONS.includes(id)) return []
    if (typeof prise !== 'number' || !Number.isInteger(prise) || prise < 1) return []
    if (typeof petite !== 'boolean' || typeof grande !== 'boolean') return []
    return [{ id, prise, petite, grande }]
  })
}
