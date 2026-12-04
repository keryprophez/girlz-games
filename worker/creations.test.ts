/* @version 2026-12-04 14:36 */
// Les routes des photos des créations, sur un VRAI compartiment R2 local et en
// mémoire (getPlatformProxy de wrangler, `worker/banc.jsonc`), comme le Courrier.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { getPlatformProxy } from 'wrangler'
import { COOKIE, readConfig, sessionValue } from './access'
import { handle, type Env } from './index'
import { MAX_GRANDE_OCTETS, type CreationFil } from '../src/core/creationsfil'

const ORIGIN = 'https://girlz-games.tld83.workers.dev'
const ASSETS = { fetch: async () => new Response('page') } as unknown as Fetcher
type Banc = { DB: D1Database; COURRIER: R2Bucket }

let banc: { env: Banc; dispose(): Promise<void> }
let jeton = ''
const env = (more: Partial<Env> = {}): Env => ({ ASSETS, ACCESS_CODE: 'poussin-rose', ACCESS_SIGNING_SECRET: 's'.repeat(40), ...banc.env, ...more })

beforeAll(async () => {
  banc = await getPlatformProxy<Banc>({ configPath: 'worker/banc.jsonc', persist: false })
  jeton = `${COOKIE}=${await sessionValue(readConfig(env())!, Date.now())}`
}, 30_000)
afterAll(async () => { await banc?.dispose() })

/** Une requête de l'app (cookie, même origine, longueur annoncée). */
function req(methode: string, chemin: string, corps?: Uint8Array, en: Record<string, string> = {}, e: Env = env()) {
  const h: Record<string, string> = { cookie: jeton, origin: ORIGIN }
  if (corps !== undefined) h['content-length'] = String(corps.byteLength)
  return handle(new Request(ORIGIN + chemin, { method: methode, body: corps, headers: { ...h, ...en } }), e)
}
/** Le début d'un vrai WebP (RIFF … WEBP), puis un octet qui le distingue. */
const webp = (n = 0) => new Uint8Array([0x52, 0x49, 0x46, 0x46, 1, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, n])
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0, 0])
const poser = (qui: string, id: string, taille: string, prise: number, octets = webp(), type = 'image/webp', en: Record<string, string> = {}) =>
  req('PUT', `/api/creations/${qui}/${id}/${taille}`, octets, { 'content-type': type, 'x-prise': String(prise), ...en })
const jeter = (qui: string, id: string, prise: number) => req('POST', `/api/creations/${qui}/${id}/jeter`, undefined, { 'x-prise': String(prise) })
const liste = async (qui: string) => ((await (await req('GET', `/api/creations/${qui}`)).json()) as { creations: CreationFil[] }).creations

describe('les photos des créations : la porte', () => {
  it('sans code : 401', async () => {
    expect((await handle(new Request(ORIGIN + '/api/creations/jade'), env())).status).toBe(401)
  })
  it('une autre origine ne peut pas écrire : 403', async () => {
    expect((await poser('jade', 'cartable', 'petite', 3, webp(), 'image/webp', { origin: 'https://evil.example' })).status).toBe(403)
  })
  it('sans liaison R2 : 503', async () => {
    expect((await req('GET', '/api/creations/jade', undefined, {}, env({ COURRIER: undefined }))).status).toBe(503)
  })
  it('une autre méthode : 405 ; jamais gardé en cache', async () => {
    const r = await req('DELETE', '/api/creations/jade/cartable/petite')
    expect(r.status).toBe(405)
    expect(r.headers.get('allow')).toBe('GET, PUT')
    expect((await req('GET', '/api/creations/jade')).headers.get('cache-control')).toBe('no-store')
  })
})

describe('les photos des créations', () => {
  it('une liste vide au départ', async () => {
    expect(await liste('joyce')).toEqual([])
  })
  it('aller-retour : la petite, la grande, la liste, le fichier relu', async () => {
    expect((await poser('jade', 'aquarium', 'petite', 10, webp(1))).status).toBe(200)
    expect((await poser('jade', 'aquarium', 'grande', 10, webp(2))).status).toBe(200)
    expect(await liste('jade')).toContainEqual({ id: 'aquarium', prise: 10, petite: true, grande: true })
    const r = await req('GET', '/api/creations/jade/aquarium/grande')
    expect(r.status).toBe(200)
    expect(r.headers.get('content-type')).toBe('image/webp')
    expect(new Uint8Array(await r.arrayBuffer())).toEqual(webp(2))
  })
  it('un faux WebP, un autre type : 415', async () => {
    expect((await poser('jade', 'poterie', 'petite', 4, PNG)).status).toBe(415)
    expect((await poser('jade', 'poterie', 'petite', 4, webp(), 'image/png')).status).toBe(415)
  })
  it('trop lourd : 413 ; sans prise lisible : 400', async () => {
    expect((await poser('jade', 'poterie', 'grande', 4, webp(), 'image/webp', { 'content-length': String(MAX_GRANDE_OCTETS + 1) })).status).toBe(413)
    expect((await poser('jade', 'poterie', 'grande', 4, webp(), 'image/webp', { 'x-prise': 'hier' })).status).toBe(400)
  })
  it('une fille, une création ou une taille inconnues : 404 ; un fichier absent : 404', async () => {
    expect((await poser('papa', 'aquarium', 'petite', 4)).status).toBe(404)
    expect((await poser('jade', 'atelier', 'petite', 4)).status).toBe(404)
    expect((await poser('jade', 'aquarium', 'moyenne', 4)).status).toBe(404)
    expect((await req('GET', '/api/creations/jade/chateau/grande')).status).toBe(404)
  })
  it('la plus récente gagne : une plus ancienne est refusée (409), la même se réécrit', async () => {
    expect((await poser('jade', 'monuments-eiffel', 'grande', 10, webp(3))).status).toBe(200)
    expect((await poser('jade', 'monuments-eiffel', 'grande', 9, webp(4))).status).toBe(409)
    expect(new Uint8Array(await (await req('GET', '/api/creations/jade/monuments-eiffel/grande')).arrayBuffer())).toEqual(webp(3))
    expect((await poser('jade', 'monuments-eiffel', 'grande', 10, webp(5))).status).toBe(200)
  })
  it("un fichier resté d'une prise d'avant n'est pas annoncé", async () => {
    await poser('jade', 'construire', 'grande', 10)
    await poser('jade', 'construire', 'petite', 12)
    expect(await liste('jade')).toContainEqual({ id: 'construire', prise: 12, petite: true, grande: false })
  })
  it('après la poubelle, une prise plus ancienne ne revient pas ; une plus récente, si', async () => {
    await poser('joyce', 'poterie', 'grande', 10)
    expect((await jeter('joyce', 'poterie', 15)).status).toBe(200)
    expect((await poser('joyce', 'poterie', 'grande', 12)).status).toBe(409)
    expect((await poser('joyce', 'poterie', 'petite', 15)).status).toBe(409)
    expect((await liste('joyce')).map(c => c.id)).not.toContain('poterie')
    expect((await poser('joyce', 'poterie', 'petite', 16)).status).toBe(200)
    expect((await liste('joyce')).map(c => c.id)).toContain('poterie')
  })
  it('jeter efface les deux photos, sauf une prise après lui', async () => {
    await poser('joyce', 'cartable', 'petite', 10)
    await poser('joyce', 'cartable', 'grande', 10)
    expect((await jeter('joyce', 'cartable', 5)).status).toBe(200)
    expect((await liste('joyce')).map(c => c.id)).toContain('cartable')
    expect((await jeter('joyce', 'cartable', 10)).status).toBe(200)
    expect((await liste('joyce')).map(c => c.id)).not.toContain('cartable')
  })
})
