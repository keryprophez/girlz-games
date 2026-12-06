/* @version 2026-12-05 14:05 */
// LA MAQUETTE du Pont du tracteur (jetable) : le treillis, les planches, le
// tracteur, en cannon-es. Repris de l'essai Node (.verify-pont-physique.mjs).
import type * as CANNON from 'cannon-es'
type Cannon = typeof CANNON

export const L = 1            // une planche
export const H = 0.12         // son épaisseur
export const RH = Math.sqrt(3) / 2 * L
export const DT = 1 / 120

/** Une cheville du treillis : rangée r (0 = tablier, négatif = dessous), colonne k. */
export type Peg = [number, number]
export const pegKey = (p: Peg) => p.join(',')
export const pegPos = (r: number, k: number) => ({ x: (k + (Math.abs(r) % 2 ? 0.5 : 0)) * L, y: r * RH })

/** Les chevilles d'une rivière de n planches : le tablier, une rangée dessus
    et deux dessous ; les ancrages sont sur les berges et les parois. */
export function lattice(n: number) {
  const pegs: Peg[] = []
  for (let k = 0; k <= n; k++) pegs.push([0, k])
  for (const r of [1, -1]) for (let k = 0; k < n; k++) pegs.push([r, k])
  for (let k = 1; k < n; k++) pegs.push([-2, k])
  const anchors: Peg[] = [[0, 0], [0, n], [-1, 0], [-1, n - 1]]
  return { pegs, anchors }
}

export const GR_GROUND = 1, GR_ROAD = 2, GR_BEAM = 4, GR_CAR = 8

export interface Plank { a: Peg; b: Peg; road: boolean; body: CANNON.Body; broken: boolean; stress: number }
export interface Pin { c: CANNON.PointToPointConstraint; bend: CANNON.Constraint & { r: CANNON.RotationalEquation }; planks: Plank[]; hinge: boolean; dead: boolean }

export interface Sim {
  world: CANNON.World
  planks: Plank[]
  pins: Pin[]
  chassis: CANNON.Body
  rear: CANNON.Body
  front: CANNON.Body
  t: number
  peak: number
  step(drive: boolean): void
}

const KB = 150, TMAX = 14, FMAX = 120

export function buildSim(C: Cannon, n: number, spans: [Peg, Peg][], anchors: Peg[]): Sim {
  const world = new C.World({ gravity: new C.Vec3(0, -9.81, 0) })
  ;(world.solver as unknown as { iterations: number }).iterations = 30
  world.broadphase = new C.SAPBroadphase(world)
  const mRoad = new C.Material('road'), mWheel = new C.Material('wheel')
  world.addContactMaterial(new C.ContactMaterial(mRoad, mWheel, { friction: 0.9, restitution: 0 }))
  const ground = new C.Body({ mass: 0, material: mRoad, collisionFilterGroup: GR_GROUND, collisionFilterMask: GR_CAR })
  ground.addShape(new C.Box(new C.Vec3(4, 3, 0.6)), new C.Vec3(-4, H / 2 - 3, 0))
  ground.addShape(new C.Box(new C.Vec3(4, 3, 0.6)), new C.Vec3(n * L + 4, H / 2 - 3, 0))
  world.addBody(ground)
  const flat = (b: CANNON.Body) => { b.linearFactor.set(1, 1, 0); b.angularFactor.set(0, 0, 1) }

  class Bend extends C.Constraint {
    r: CANNON.RotationalEquation
    xA: CANNON.Vec3
    yB: CANNON.Vec3
    constructor(a: CANNON.Body, b: CANNON.Body) {
      super(a, b, { collideConnected: false })
      this.xA = a.vectorToLocalFrame(C.Vec3.UNIT_X)
      this.yB = b.vectorToLocalFrame(C.Vec3.UNIT_Y)
      this.r = new C.RotationalEquation(a, b, { maxForce: 1e9 })
      this.r.setSpookParams(KB, 4, DT)
      this.equations.push(this.r)
    }
    update() {
      this.bodyA.vectorToWorldFrame(this.xA, this.r.axisA)
      this.bodyB.vectorToWorldFrame(this.yB, this.r.axisB)
    }
  }

  const planks: Plank[] = []
  const ends = new Map<string, { p: Plank; pivot: CANNON.Vec3 }[]>()
  for (const [a, b] of spans) {
    const pa = pegPos(...a), pb = pegPos(...b)
    const road = a[0] === 0 && b[0] === 0
    const body = new C.Body({
      mass: 0.5, material: mRoad, shape: new C.Box(new C.Vec3(L / 2, H / 2, 0.3)),
      position: new C.Vec3((pa.x + pb.x) / 2, (pa.y + pb.y) / 2, 0),
      collisionFilterGroup: road ? GR_ROAD : GR_BEAM, collisionFilterMask: road ? GR_CAR : 0
    })
    body.quaternion.setFromEuler(0, 0, Math.atan2(pb.y - pa.y, pb.x - pa.x))
    flat(body)
    world.addBody(body)
    const p: Plank = { a, b, road, body, broken: false, stress: 0 }
    planks.push(p)
    for (const [key, s] of [[pegKey(a), -1], [pegKey(b), 1]] as const) {
      if (!ends.has(key)) ends.set(key, [])
      ends.get(key)!.push({ p, pivot: new C.Vec3(s * L / 2, 0, 0) })
    }
  }
  const pins: Pin[] = []
  const isAnchor = new Set(anchors.map(pegKey))
  for (const [key, list] of ends) {
    const [r, k] = key.split(',').map(Number)
    const q = pegPos(r, k)
    const add = (A: CANNON.Body, pA: CANNON.Vec3, B: CANNON.Body, pB: CANNON.Vec3, who: Plank[]) => {
      const c = new C.PointToPointConstraint(A, pA, B, pB, 1e9)
      c.equationZ.enabled = false
      for (const e of c.equations) e.setSpookParams(1e8, 4, DT)
      world.addConstraint(c)
      const bend = new Bend(A, B)
      world.addConstraint(bend)
      pins.push({ c, bend, planks: who, hinge: false, dead: false })
    }
    if (isAnchor.has(key)) for (const e of list) add(e.p.body, e.pivot, ground, new C.Vec3(q.x, q.y, 0), [e.p])
    else for (let i = 1; i < list.length; i++) add(list[i - 1].p.body, list[i - 1].pivot, list[i].p.body, list[i].pivot, [list[i - 1].p, list[i].p])
  }

  // Le tracteur (à l'échelle du modèle de la ferme × 0,55)
  const RR = 0.31, RF = 0.17, CY = 0.55 + H / 2, X0 = -2.2
  const chassis = new C.Body({ mass: 3, shape: new C.Box(new C.Vec3(0.7, 0.22, 0.35)), position: new C.Vec3(X0, CY, 0), collisionFilterGroup: GR_CAR, collisionFilterMask: GR_GROUND })
  flat(chassis); world.addBody(chassis)
  const wheel = (lx: number, r: number, m: number) => {
    const w = new C.Body({ mass: m, material: mWheel, shape: new C.Sphere(r), position: new C.Vec3(X0 + lx, r + H / 2, 0), collisionFilterGroup: GR_CAR, collisionFilterMask: GR_GROUND | GR_ROAD })
    flat(w); world.addBody(w)
    const c = new C.PointToPointConstraint(chassis, new C.Vec3(lx, r + H / 2 - CY, 0), w, new C.Vec3(), 1e9)
    c.equationZ.enabled = false
    world.addConstraint(c)
    return w
  }
  const rear = wheel(-0.25, RR, 0.6), front = wheel(0.43, RF, 0.3)

  const sim: Sim = {
    world, planks, pins, chassis, rear, front, t: 0, peak: 0,
    step(drive) {
      if (drive) for (const [w, r] of [[rear, RR], [front, RF]] as const) {
        const want = -1.6 / r
        w.torque.z += Math.max(-6, Math.min(6, (want - w.angularVelocity.z) * 2))
      }
      world.step(DT)
      sim.t += DT
      for (const p of planks) p.stress = 0
      for (const pin of pins) {
        if (pin.dead) continue
        const f = Math.hypot(pin.c.equationX.multiplier, pin.c.equationY.multiplier) / FMAX
        const tq = pin.hinge ? 0 : Math.abs(pin.bend.r.multiplier) / TMAX
        const s = Math.max(f, tq)
        sim.peak = Math.max(sim.peak, s)
        for (const p of pin.planks) p.stress = Math.max(p.stress, s)
        if (!pin.hinge && tq > 1) { world.removeConstraint(pin.bend); pin.hinge = true }
        if (f > 1) {
          world.removeConstraint(pin.c)
          if (!pin.hinge) world.removeConstraint(pin.bend)
          pin.dead = true
          for (const p of pin.planks) p.broken = true
        }
      }
    }
  }
  return sim
}
