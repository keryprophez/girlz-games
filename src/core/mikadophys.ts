/* @version 2026-12-06 19:04 */
/* Le Mikado — la physique des baguettes (cannon-es seul, sans three : testée
   sous Node, mikadophys.test.ts). Mesurée sur le banc de la maquette
   (`.maquette/mikado/phys.mjs`) avant d'écrire le jeu.

   Ce que cannon-es ne fait pas bien avec des objets si fins, et la parade
   (PIEGES.md) :
   - le contact boîte contre boîte frémit sans fin : chaque baguette est une
     « gélule » (un segment épaissi de R) — `narrowphase.boxBox` et
     `.planeBox` remplacés (cannon-es les cherche par `this[type]`, une
     propriété posée sur l'instance gagne) ;
   - une gélule roulerait sur elle-même sans fin : sa rotation autour de son
     axe est retirée à chaque pas ;
   - `updateMassProperties()` calcule l'inertie sur la boîte englobante du
     MONDE : l'inertie se calcule à plat (`inertie`) ;
   - un tas emmêlé n'est jamais tout à fait stable : il est MIS EN ÉQUILIBRE
     (chaque baguette seule, les autres figées) avant qu'on y touche, et
     pendant une prise seules les voisines directes bougent — sans ça, un
     bout du tas pouvait s'effondrer tout seul (jusqu'à 1,7). */
import type { Body, World, Box, Plane, Vec3, Quaternion, Shape, Material, PointToPointConstraint } from 'cannon-es'
import type { Cannon } from './three3d'
import { L, R, deplacement, type Plan, type Seg, type V3 } from './mikado'

const MASSE = 0.05
const G = 40
const STEP = 1 / 60

export interface Monde {
  C: Cannon
  world: World
  /** La main : un corps cinématique que la baguette prise suit. */
  main: Body
  bodies: Body[]
  /** Sur la table (faux : rangée dans la boîte). */
  table: boolean[]
  matiere: Material
}

export interface Prise {
  i: number
  voisines: number[]
  /** Les baguettes au moment de la prise : le jugement part de là. */
  avant: (Seg | null)[]
  /** Le centre de la baguette prise, à sa place. */
  depart: V3
  c: PointToPointConstraint
}

export function creerMonde(C: Cannon): Monde {
  const world = new C.World({ gravity: new C.Vec3(0, -G, 0) })
  world.broadphase = new C.SAPBroadphase(world)
  ;(world.solver as unknown as { iterations: number }).iterations = 10
  world.allowSleep = true
  const matiere = new C.Material('baguette'), bois = new C.Material('table')
  world.addContactMaterial(new C.ContactMaterial(matiere, matiere, { friction: 0.35, restitution: 0 }))
  world.addContactMaterial(new C.ContactMaterial(matiere, bois, { friction: 0.45, restitution: 0 }))
  world.addBody(new C.Body({ mass: 0, material: bois, shape: new C.Plane(), quaternion: new C.Quaternion().setFromEuler(-Math.PI / 2, 0, 0) }))
  const main = new C.Body({ mass: 0, type: C.Body.KINEMATIC })
  world.addBody(main)
  gelules(C, world)
  return { C, world, main, bodies: [], table: [], matiere }
}

/** L'inertie d'une baguette À PLAT (nulle en rotation si `fixedRotation`). */
export function inertie(m: Monde, b: Body): void {
  const I = new m.C.Vec3()
  m.C.Box.calculateInertia(new m.C.Vec3(L / 2, R, R), b.mass, I)
  b.inertia.copy(I)
  const f = b.fixedRotation ? 0 : 1
  b.invInertia.set(f / I.x, f / I.y, f / I.z)
  b.updateInertiaWorld(true)
  b.updateSolveMassProperties()
}

const amortir = (m: Monde, ld: number, ad: number) => m.bodies.forEach(b => { b.linearDamping = ld; b.angularDamping = ad })

/** Le faisceau debout : remplace les baguettes du monde. */
export function lacher(m: Monde, plan: Plan[]): void {
  const C = m.C
  for (const b of m.bodies) m.world.removeBody(b)
  const debout = new C.Quaternion().setFromAxisAngle(new C.Vec3(0, 0, 1), Math.PI / 2)
  m.bodies = plan.map(p => {
    const b = new C.Body({ mass: MASSE, material: m.matiere, shape: new C.Box(new C.Vec3(L / 2, R, R)), linearDamping: 0.1, angularDamping: 0.3 })
    b.allowSleep = true; b.sleepSpeedLimit = 0.1; b.sleepTimeLimit = 0.4
    const penche = new C.Quaternion().setFromAxisAngle(new C.Vec3(-Math.sin(p.dir), 0, Math.cos(p.dir)), -p.tilt)
    const tourne = new C.Quaternion().setFromAxisAngle(new C.Vec3(1, 0, 0), p.twist)
    b.quaternion.copy(penche.mult(debout).mult(tourne))
    b.position.set(p.x, L / 2 * Math.cos(p.tilt) + R + 0.002, p.z)
    inertie(m, b)
    m.world.addBody(b)
    return b
  })
  m.table = plan.map(() => true)
}

const surTable = (m: Monde) => m.bodies.filter((_, i) => m.table[i])

/** Le repos du tas, pas à pas : à appeler à chaque pas fixe (il fait le pas).
    Amorti fort dès 1,2 s ; vrai quand tout dort, ou à `max` s (sommeil forcé).
    Un tas ne s'endort jamais seul : ses baguettes frémissent sur place (1 à
    2,5 longueurs de chemin en 4 s pour 0,05 à 0,5 de déplacement net) — la
    mise en équilibre fait le reste. Mesuré sur 66 tas : coupé à 3,5 s,
    chacun garde une libre et aucune libre tirée ne dépasse 0,18 (la pire
    0,135) ; à 3 s, un tas sans libre ; à 2,5 s, une libre au-delà de 0,18. */
export function poseur(m: Monde, max = 3.5): () => boolean {
  let t = 0
  return () => {
    if (t >= 1.2) amortir(m, 0.6, 0.9)
    m.world.step(STEP)
    t += STEP
    const sur = surTable(m)
    if ((t > 1.2 && sur.every(b => b.sleepState === m.C.Body.SLEEPING)) || t > max) {
      for (const b of sur) { b.velocity.setZero(); b.angularVelocity.setZero(); b.sleep() }
      amortir(m, 0.4, 0.8)
      return true
    }
    return false
  }
}

function figer(m: Monde, b: Body) {
  b.type = m.C.Body.KINEMATIC
  b.velocity.setZero(); b.angularVelocity.setZero()
  b.updateSolveMassProperties()
}
function degeler(m: Monde, b: Body) {
  b.type = m.C.Body.DYNAMIC
  b.updateSolveMassProperties()
}

/** La mise en équilibre : chaque baguette seule (les autres figées), 24 pas,
    jusqu'à ce qu'aucune ne glisse (4 passes au plus). Une baguette par `yield` :
    le jeu l'étale sur les images. `quelles` : seulement celles-là (après une prise). */
export function* equilibrer(m: Monde, quelles?: number[]): Generator<void, { glissees: number }> {
  const ids = (quelles ?? m.bodies.map((_, i) => i)).filter(i => m.table[i])
  let glissees = 0
  for (let passe = 0; passe < 4; passe++) {
    glissees = 0
    for (const i of ids) {
      const b = m.bodies[i]
      m.bodies.forEach((o, k) => { if (m.table[k] && k !== i) figer(m, o) })
      degeler(m, b)
      b.wakeUp()
      const a = bouts(b)
      for (let k = 0; k < 24; k++) m.world.step(STEP)
      if (deplacement(a, bouts(b)) > 0.01) glissees++
      b.velocity.setZero(); b.angularVelocity.setZero()
      m.bodies.forEach((o, k) => { if (m.table[k]) { degeler(m, o); o.sleep() } })
      yield
    }
    if (!glissees) break
  }
  return { glissees }
}

/** Les deux bouts d'une baguette. */
export function bouts(b: Body): Seg {
  const p = b.position, q = b.quaternion
  // L'axe de la baguette (son X local) tourné par q, sans allouer de Vec3
  const ax = L / 2 * (1 - 2 * (q.y * q.y + q.z * q.z))
  const ay = L / 2 * 2 * (q.x * q.y + q.w * q.z)
  const az = L / 2 * 2 * (q.x * q.z - q.w * q.y)
  return [{ x: p.x - ax, y: p.y - ay, z: p.z - az }, { x: p.x + ax, y: p.y + ay, z: p.z + az }]
}

export const segments = (m: Monde): (Seg | null)[] => m.bodies.map((b, i) => m.table[i] ? bouts(b) : null)

/** Prend la baguette i au point `point` : tout le tas est figé sauf elle et ses voisines. */
export function prendre(m: Monde, i: number, point: V3, voisines: number[]): Prise {
  const C = m.C, b = m.bodies[i]
  const avant = segments(m)
  const garder = new Set([i, ...voisines])
  m.bodies.forEach((o, k) => { if (m.table[k] && !garder.has(k)) figer(m, o) })
  b.fixedRotation = true
  inertie(m, b)
  // Tenue, elle ne dort jamais : un doigt posé sans bouger l'endormait (0,4 s
  // sous 0,1 m/s), et cannon-es ne réveille pas un corps par une contrainte
  b.allowSleep = false
  b.wakeUp()
  const piv = b.pointToLocalFrame(new C.Vec3(point.x, point.y, point.z))
  m.main.position.set(point.x, point.y, point.z)
  const c = new C.PointToPointConstraint(b, piv, m.main, new C.Vec3(0, 0, 0), 8)
  m.world.addConstraint(c)
  return { i, voisines, avant, depart: { x: b.position.x, y: b.position.y, z: b.position.z }, c }
}

/** Là où la main emmène la baguette prise. */
export function guider(m: Monde, p: V3): void { m.main.position.set(p.x, p.y, p.z) }

export function pas(m: Monde): void { m.world.step(STEP) }

/** Lâche la baguette prise. `degelerTout` faux : le reste du tas reste figé
    pendant qu'elle retombe (seules ses voisines bougent) ; `degelerTout(m)` ensuite. */
export function relacher(m: Monde, pr: Prise, toutDegeler = true): void {
  m.world.removeConstraint(pr.c)
  const b = m.bodies[pr.i]
  b.fixedRotation = false
  b.allowSleep = true
  inertie(m, b)
  if (toutDegeler) degelerTout(m)
}

export function degelerTout(m: Monde): void {
  m.bodies.forEach((o, k) => { if (m.table[k] && o.type === m.C.Body.KINEMATIC) degeler(m, o) })
}

/** La baguette quitte la table pour la boîte. */
export function ranger(m: Monde, i: number): void {
  m.world.removeBody(m.bodies[i])
  m.table[i] = false
}

/** Tout le tas se réveille (le raté de la fin : il s'effondre). */
export function reveiller(m: Monde): void {
  surTable(m).forEach(b => b.wakeUp())
}

/* ---------- Les gélules ---------- */

/** Remplace les contacts des boîtes par ceux de gélules (segment de demi-longueur
    `halfExtents.x − halfExtents.y`, épaissi de `halfExtents.y`). */
function gelules(C: Cannon, world: World): void {
  const A0 = new C.Vec3(), A1 = new C.Vec3(), B0 = new C.Vec3(), B1 = new C.Vec3()
  const AX = new C.Vec3(), N = new C.Vec3(), PA = new C.Vec3(), PB = new C.Vec3(), TMP = new C.Vec3()
  const ST = { s: 0, t: 0 }
  const np = world.narrowphase

  const seg = (shape: Box, x: Vec3, q: Quaternion, p0: Vec3, p1: Vec3) => {
    AX.set(shape.halfExtents.x - shape.halfExtents.y, 0, 0)
    q.vmult(AX, AX)
    x.vsub(AX, p0); x.vadd(AX, p1)
  }
  /** Les paramètres des points les plus proches de deux segments (Ericson 5.1.9), sans allouer. */
  const st = (p1: Vec3, q1: Vec3, p2: Vec3, q2: Vec3) => {
    const d1x = q1.x - p1.x, d1y = q1.y - p1.y, d1z = q1.z - p1.z
    const d2x = q2.x - p2.x, d2y = q2.y - p2.y, d2z = q2.z - p2.z
    const rx = p1.x - p2.x, ry = p1.y - p2.y, rz = p1.z - p2.z
    const a = d1x * d1x + d1y * d1y + d1z * d1z, e = d2x * d2x + d2y * d2y + d2z * d2z
    const f = d2x * rx + d2y * ry + d2z * rz, c = d1x * rx + d1y * ry + d1z * rz
    const b = d1x * d2x + d1y * d2y + d1z * d2z, den = a * e - b * b
    const cl = (v: number) => Math.min(1, Math.max(0, v))
    let s = den > 1e-12 ? cl((b * f - c * e) / den) : 0
    let t = e > 1e-12 ? (b * s + f) / e : 0
    if (t < 0) { t = 0; s = a > 1e-12 ? cl(-c / a) : 0 } else if (t > 1) { t = 1; s = a > 1e-12 ? cl((b - c) / a) : 0 }
    ST.s = s; ST.t = t
  }
  const lerpTo = (p: Vec3, q: Vec3, s: number, out: Vec3) => out.set(p.x + (q.x - p.x) * s, p.y + (q.y - p.y) * s, p.z + (q.z - p.z) * s)

  // Une baguette ne roule pas sur elle-même : sa rotation autour de son axe
  // est retirée à chaque pas (son inertie autour de l'axe est minuscule)
  const ax = new C.Vec3()
  world.addEventListener('postStep', () => {
    for (const b of world.bodies) {
      if (b.sleepState === C.Body.SLEEPING || b.type !== C.Body.DYNAMIC || b.shapes[0]?.type !== C.Shape.types.BOX) continue
      ax.set(1, 0, 0); b.quaternion.vmult(ax, ax)
      const w = b.angularVelocity, k = w.dot(ax)
      w.x -= k * ax.x; w.y -= k * ax.y; w.z -= k * ax.z
    }
  })

  /** Un contact entre deux points (un sur l'axe de chaque gélule), s'ils se touchent. */
  const toucher = (si: Box, sj: Box, bi: Body, bj: Body, rsi: Shape | null | undefined, rsj: Shape | null | undefined, pa: Vec3, pb: Vec3, justTest: boolean | undefined): boolean => {
    pb.vsub(pa, N)
    const d = N.length()
    if (d >= si.halfExtents.y + sj.halfExtents.y) return false
    if (justTest) return true
    if (d > 1e-9) N.scale(1 / d, N)
    else N.set(0, 1, 0)
    const c = np.createContactEquation(bi, bj, si, sj, rsi, rsj)
    c.ni.copy(N)
    N.scale(si.halfExtents.y, TMP); pa.vadd(TMP, c.ri); c.ri.vsub(bi.position, c.ri)
    N.scale(-sj.halfExtents.y, TMP); pb.vadd(TMP, c.rj); c.rj.vsub(bj.position, c.rj)
    np.result.push(c)
    np.createFrictionEquationsFromContact(c, np.frictionResult)
    return true
  }

  np.boxBox = (si: Box, sj: Box, xi: Vec3, xj: Vec3, qi: Quaternion, qj: Quaternion, bi: Body, bj: Body, rsi?: Shape | null, rsj?: Shape | null, justTest?: boolean): true | void => {
    seg(si, xi, qi, A0, A1); seg(sj, xj, qj, B0, B1)
    // Presque parallèles : deux contacts, aux bouts de la partie commune
    const ux = A1.x - A0.x, uy = A1.y - A0.y, uz = A1.z - A0.z, vx = B1.x - B0.x, vy = B1.y - B0.y, vz = B1.z - B0.z
    const cos = Math.abs(ux * vx + uy * vy + uz * vz) / (Math.hypot(ux, uy, uz) * Math.hypot(vx, vy, vz))
    if (cos > 0.985) {
      let hit = false
      const bouts: [Vec3, Vec3, Vec3, boolean][] = [[B0, A0, A1, true], [B1, A0, A1, true], [A0, B0, B1, false], [A1, B0, B1, false]]
      for (const [P, O0, O1, flip] of bouts) {
        st(P, P, O0, O1)
        // Un bout qui dépasse la partie commune ne compte pas
        if (ST.t <= 0 || ST.t >= 1) continue
        lerpTo(O0, O1, ST.t, TMP)
        const pa = flip ? TMP.clone() : P.clone(), pb = flip ? P.clone() : TMP.clone()
        if (toucher(si, sj, bi, bj, rsi, rsj, pa, pb, justTest)) { hit = true; if (justTest) return true }
      }
      if (hit) return true
    }
    st(A0, A1, B0, B1)
    lerpTo(A0, A1, ST.s, PA); lerpTo(B0, B1, ST.t, PB)
    if (toucher(si, sj, bi, bj, rsi, rsj, PA, PB, justTest)) return true
  }

  np.planeBox = (si: Plane, sj: Box, xi: Vec3, xj: Vec3, qi: Quaternion, qj: Quaternion, bi: Body, bj: Body, rsi?: Shape | null, rsj?: Shape | null, justTest?: boolean): true | void => {
    // si : la table (plan), sj : la baguette
    N.set(0, 0, 1); qi.vmult(N, N)
    seg(sj, xj, qj, B0, B1)
    const r = sj.halfExtents.y
    let hit = false
    for (const e of [B0, B1]) {
      e.vsub(xi, TMP)
      if (N.dot(TMP) - r >= 0) continue
      if (justTest) return true
      hit = true
      const c = np.createContactEquation(bi, bj, si, sj, rsi, rsj)
      c.ni.copy(N)
      // Le point du plan sous le bout, et le bas de la gélule
      N.scale(N.dot(TMP), c.ri); TMP.vsub(c.ri, c.ri); c.ri.vadd(xi, c.ri); c.ri.vsub(bi.position, c.ri)
      N.scale(-r, c.rj); c.rj.vadd(e, c.rj); c.rj.vsub(bj.position, c.rj)
      np.result.push(c)
      np.createFrictionEquationsFromContact(c, np.frictionResult)
    }
    if (hit) return true
  }
}
