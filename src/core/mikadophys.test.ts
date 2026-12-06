/* @version 2026-12-06 19:04 */
import { describe, expect, it } from 'vitest'
import * as CANNON from 'cannon-es'
import { R, NIVEAUX, LEVEE, LEVER_S, SORTIE, faisceau, analyser, libres, pireVoisine, trajet, type Seg, type V3 } from './mikado'
import { creerMonde, lacher, poseur, equilibrer, segments, prendre, guider, pas, relacher, type Monde } from './mikadophys'
import { seeded } from './labyrinth'

/* Le Mikado : la physique des baguettes, jouée hors navigateur. */

const STEP = 1 / 60
const lerp = (a: V3, b: V3, t: number): V3 => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t })

/** Pose le tas jusqu'au bout ; rend le temps simulé. */
function poserTout(m: Monde): number {
  const fini = poseur(m)
  let t = 0
  while (!fini()) { t += STEP; if (t > 10) throw new Error('le tas ne se pose jamais') }
  return t
}

/** Tire la baguette i vers l'extérieur du tas (le geste scripté) ; rend la voisine qui a le plus bougé. */
function tirer(m: Monde, i: number, voisines: number[]): { j: number; d: number } {
  const [a, b] = segments(m)[i] as Seg
  const loin = Math.hypot(b.x, b.z) > Math.hypot(a.x, a.z)
  const far = loin ? b : a, near = loin ? a : b
  const point = lerp(near, far, 0.6)
  const n = Math.hypot(far.x - near.x, far.z - near.z)
  const dir = { x: (far.x - near.x) / n, z: (far.z - near.z) / n }
  const pr = prendre(m, i, point, voisines)
  let pire = { j: -1, d: 0 }
  for (let t = 0; t < 1.4; t += STEP) {
    guider(m, trajet(point, dir, t))
    pas(m)
    const p = pireVoisine(pr.avant, segments(m), voisines)
    if (p.d > pire.d) pire = p
  }
  relacher(m, pr)
  return pire
}

describe('mikadophys', () => {
  it('deux baguettes croisées se posent et s’endorment', () => {
    const m = creerMonde(CANNON)
    lacher(m, faisceau(2, seeded(1), [0.1, 0.1]))
    const [b0, b1] = m.bodies
    b0.position.set(0, R, 0); b0.quaternion.set(0, 0, 0, 1)
    b1.position.set(0, 3 * R + 0.05, 0); b1.quaternion.setFromAxisAngle(new CANNON.Vec3(0, 1, 0), Math.PI / 2)
    expect(poserTout(m)).toBeLessThan(3)
    expect(b1.position.y).toBeCloseTo(3 * R, 2)
    expect(m.bodies.every(b => b.sleepState === CANNON.Body.SLEEPING)).toBe(true)
  })

  it('tirer celle du dessous fait bouger celle du dessus', () => {
    const m = creerMonde(CANNON)
    lacher(m, faisceau(2, seeded(1), [0.1, 0.1]))
    const [b0, b1] = m.bodies
    b0.position.set(0, R, 0); b0.quaternion.set(0, 0, 0, 1)
    b1.position.set(0, 3 * R + 0.05, 0); b1.quaternion.setFromAxisAngle(new CANNON.Vec3(0, 1, 0), Math.PI / 2)
    poserTout(m)
    const a = analyser(segments(m))
    expect(a.dessus[0]).toEqual([1])
    expect(tirer(m, 0, a.touche[0]).d).toBeGreaterThan(NIVEAUX.easy.seuil)
  })

  it('une baguette tenue immobile ne s’endort pas : elle suit encore la main', () => {
    const m = creerMonde(CANNON)
    lacher(m, faisceau(12, seeded(4), [0.1, 0.3]))
    poserTout(m)
    const g = equilibrer(m)
    while (!g.next().done) { /* une baguette après l'autre */ }
    const segs = segments(m), a = analyser(segs)
    const i = libres(a, segs)[0]
    const [p, q] = segs[i] as Seg
    const loin = Math.hypot(q.x, q.z) > Math.hypot(p.x, p.z)
    const far = loin ? q : p, near = loin ? p : q
    const point = lerp(near, far, 0.6)
    const n = Math.hypot(far.x - near.x, far.z - near.z)
    const dir = { x: (far.x - near.x) / n, z: (far.z - near.z) / n }
    const pr = prendre(m, i, point, a.touche[i])
    // Levée, puis le doigt reste posé une seconde sans bouger…
    for (let t = 0; t < LEVER_S + 1; t += STEP) {
      guider(m, { x: point.x, y: point.y + LEVEE * Math.min(1, t / LEVER_S), z: point.z })
      pas(m)
    }
    // …puis il tire : la baguette suit et sort du tas
    for (let t = 0; t < 1; t += STEP) {
      guider(m, { x: point.x + dir.x * t, y: point.y + LEVEE, z: point.z + dir.z * t })
      pas(m)
    }
    const b = m.bodies[i].position
    expect(Math.hypot(b.x - pr.depart.x, b.z - pr.depart.z)).toBeGreaterThan(SORTIE)
    relacher(m, pr)
  })

  // Mesuré sur 60 tas (12, 20, 30 baguettes) : 289 libres tirées, 265 sans
  // rien bouger, aucune au-delà de 0,18 (la flamme), la pire à 0,135 — une
  // libre couchée contre une voisine l'entraîne un peu : le frisson l'annonce
  it('six tas de 20 : une baguette libre ne fait jamais perdre, même à la flamme', () => {
    const pires: number[] = []
    for (let seed = 3; seed <= 8; seed++) {
      const m = creerMonde(CANNON)
      lacher(m, faisceau(20, seeded(seed), [0.1, 0.3]))
      poserTout(m)
      const g = equilibrer(m)
      while (!g.next().done) { /* une baguette après l'autre */ }
      const a = analyser(segments(m))
      const free = libres(a, segments(m))
      expect(free.length).toBeGreaterThan(0)
      const snap = m.bodies.map(b => ({ p: b.position.clone(), q: b.quaternion.clone() }))
      for (const i of free) {
        m.bodies.forEach((b, k) => { b.position.copy(snap[k].p); b.quaternion.copy(snap[k].q); b.velocity.setZero(); b.angularVelocity.setZero(); b.sleep() })
        pires.push(tirer(m, i, a.touche[i]).d)
      }
    }
    expect(Math.max(...pires)).toBeLessThanOrEqual(NIVEAUX.exp.seuil)
  })
})
