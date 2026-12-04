/* @version 2026-12-04 14:36 */
// LES PHOTOS DES CRÉATIONS EN LIGNE (4/12, choisi par le père : la troisième
// exception de la règle 3 élargie aux photos des créations). Chaque photo
// d'une création (Ferme à construire, Mon cartable, Monuments, Poterie,
// Château de sable, Aquarium, Salon de coiffure), prise par le jeu, est gardée
// dans le R2 du Courrier : `creations/<qui>/<creation>/<petite|grande>.webp`.
// La création elle-même reste sur l'appareil. Rien n'en sort que par ces
// routes, derrière le code d'accès (worker/index.ts).
//
// - Un fichier n'est accepté qu'en `image/webp` ET avec la signature d'un vrai
//   WebP (415), au poids permis (413).
// - LA PLUS RÉCENTE GAGNE : le moment de la prise (`x-prise`) voyage avec le
//   fichier ; une photo plus ancienne que celle gardée est refusée (409) — un
//   appareil resté hors ligne ne remplace pas la photo faite ailleurs depuis.
// - Jeter (la poubelle du jeu) efface les deux photos, sauf une prise après lui,
//   et laisse sa marque (`jetee`, son moment) : une photo prise AVANT la
//   poubelle (encore en route, ou d'un appareil resté hors ligne) ne revient pas.
// - La liste n'annonce que les fichiers de la dernière prise : une grande restée
//   d'une prise d'avant (la nouvelle n'est pas encore arrivée) n'est pas proposée.
import { cleCreation, CREATIONS, estWebp, MAX_GRANDE_OCTETS, MAX_PETITE_OCTETS, QUI_CREATION, TAILLES, type CreationFil, type QuiCreation, type Taille } from '../src/core/creationsfil'
import type { CourrierEnv } from './courrier'

const json = (corps: unknown, status = 200) =>
  new Response(JSON.stringify(corps), { status, headers: { 'content-type': 'application/json; charset=utf-8' } })
const vide = (status: number, headers?: Record<string, string>) => new Response(null, { status, headers })

/** Le moment de la prise annoncé (un entier > 0), ou null. */
function priseDe(request: Request): number | null {
  const v = Number(request.headers.get('x-prise'))
  return Number.isInteger(v) && v > 0 ? v : null
}
const priseGardee = (o: R2Object | null) => Number(o?.customMetadata?.prise ?? 0)
const cleJetee = (qui: QuiCreation, id: string) => `creations/${qui}/${id}/jetee`

async function lister(r2: R2Bucket, qui: QuiCreation): Promise<Response> {
  const par = new Map<string, { petite: number; grande: number }>()
  let curseur: string | undefined
  // Une trentaine de fichiers au plus par fille : une page suffit, la boucle par prudence
  for (let page = 0; page < 10; page++) {
    const l = await r2.list({ prefix: `creations/${qui}/`, cursor: curseur, include: ['customMetadata'] })
    for (const o of l.objects) {
      const [, , id, nom] = o.key.split('/')
      const taille = nom?.replace(/\.webp$/, '')
      if (!CREATIONS.includes(id) || (taille !== 'petite' && taille !== 'grande')) continue
      const c = par.get(id) ?? { petite: 0, grande: 0 }
      c[taille] = priseGardee(o)
      par.set(id, c)
    }
    if (!l.truncated) break
    curseur = l.cursor
  }
  const creations: CreationFil[] = CREATIONS.flatMap(id => {
    const c = par.get(id)
    const prise = Math.max(c?.petite ?? 0, c?.grande ?? 0)
    return c && prise > 0 ? [{ id, prise, petite: c.petite === prise, grande: c.grande === prise }] : []
  })
  return json({ creations })
}

async function poser(request: Request, r2: R2Bucket, qui: QuiCreation, id: string, taille: Taille): Promise<Response> {
  const prise = priseDe(request)
  if (prise === null) return vide(400)
  if (request.headers.get('content-type') !== 'image/webp') return vide(415)
  const max = taille === 'grande' ? MAX_GRANDE_OCTETS : MAX_PETITE_OCTETS
  const n = request.headers.get('Content-Length')
  if (n === null || n === '') return vide(411)
  if (!(Number(n) <= max)) return vide(413)
  const corps = await request.arrayBuffer()
  if (corps.byteLength > max) return vide(413)
  if (!estWebp(corps)) return vide(415)
  const cle = cleCreation(qui, id, taille)
  if (priseGardee(await r2.head(cle)) > prise || priseGardee(await r2.head(cleJetee(qui, id))) >= prise) return json({ refus: 'ancienne' }, 409)
  await r2.put(cle, corps, { httpMetadata: { contentType: 'image/webp' }, customMetadata: { prise: String(prise) } })
  return json({ ok: true })
}

async function jeter(request: Request, r2: R2Bucket, qui: QuiCreation, id: string): Promise<Response> {
  const prise = priseDe(request)
  if (prise === null) return vide(400)
  for (const t of TAILLES as Taille[]) {
    const cle = cleCreation(qui, id, t)
    const o = await r2.head(cle)
    if (o && priseGardee(o) <= prise) await r2.delete(cle)
  }
  const marque = cleJetee(qui, id)
  if (priseGardee(await r2.head(marque)) < prise) await r2.put(marque, '', { customMetadata: { prise: String(prise) } })
  return json({ ok: true })
}

async function lire(r2: R2Bucket, qui: QuiCreation, id: string, taille: Taille): Promise<Response> {
  const o = await r2.get(cleCreation(qui, id, taille))
  if (!o) return vide(404)
  return new Response(o.body, { headers: { 'content-type': 'image/webp' } })
}

/** Les routes `/api/creations/*` (le code d'accès est déjà vérifié). */
export async function creations(request: Request, url: URL, env: CourrierEnv): Promise<Response> {
  const r2 = env.COURRIER
  if (!r2) return vide(503)
  const m = request.method
  // Seule l'app elle-même écrit (le navigateur envoie Origin sur un PUT ou un POST)
  const origin = request.headers.get('Origin')
  if ((m === 'PUT' || m === 'POST') && origin && origin !== url.origin) return new Response('Origine refusée', { status: 403 })
  const [qui, id, taille, ...reste] = url.pathname.slice('/api/creations/'.length).split('/')
  if (!QUI_CREATION.includes(qui) || reste.length) return vide(404)
  const q = qui as QuiCreation
  if (id === undefined) return m === 'GET' ? lister(r2, q) : vide(405, { allow: 'GET' })
  if (!CREATIONS.includes(id)) return vide(404)
  if (taille === 'jeter') return m === 'POST' ? jeter(request, r2, q, id) : vide(405, { allow: 'POST' })
  if (!TAILLES.includes(taille)) return vide(404)
  if (m === 'PUT') return poser(request, r2, q, id, taille as Taille)
  if (m === 'GET') return lire(r2, q, id, taille as Taille)
  return vide(405, { allow: 'GET, PUT' })
}
