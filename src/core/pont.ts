/* @version 2026-12-05 14:05 */
/* LE PONT DU TRACTEUR — le treillis, les règles de pose, les rivières et la
   physique du pont, sans three.js (5/12). cannon-es est INJECTÉ (`C`) : le jeu
   le charge à la demande (`loadPhysics`), vitest l'importe tel quel.

   Le monde est à plat (x vers la droite, y vers le haut, z bloqué). Une
   planche fait `L` de long : elle va d'une cheville à sa voisine dans un
   treillis en triangles. Rangée 0 = le tablier (la route, à la hauteur des
   berges), +1 au-dessus, −1 et −2 au-dessous ; les rangées impaires sont
   décalées d'une demi-planche. Les ancrages : les deux bouts du tablier et
   les deux chevilles basses contre les parois.

   La physique (mesurée sous Node, spec § 5) : une planche = un corps ; une
   cheville = une goupille (PointToPoint, sans l'équation Z) + un ressort de
   flexion (une RotationalEquation molle). Au-delà de `TMAX` la jointure
   craque (elle devient charnière) ; au-delà de `FMAX` la cheville saute. Les
   forces se lisent dans `equation.multiplier` après `world.step`.
   Attention : `Constraint` n'a pas de propriété `enabled` — d'où `dead`. */
import type * as CANNON from 'cannon-es'
type Cannon = typeof CANNON

export const L = 1              // une planche
export const H = 0.12           // son épaisseur
export const RH = Math.sqrt(3) / 2 * L
export const DT = 1 / 120
/** Le « presque » : le pic de force à partir duquel la traversée est un « Ouf ! ». */
export const NEAR = 0.9
export const RIVERS = 6

/** Une cheville du treillis : [rangée, colonne]. */
export type Peg = [number, number]
export type Span = [Peg, Peg]
export const pegKey = (p: Peg) => p[0] + ',' + p[1]
export const spanKey = (s: Span) => [pegKey(s[0]), pegKey(s[1])].sort().join('|')
export const pegPos = (r: number, k: number) => ({ x: (k + (Math.abs(r) % 2 ? 0.5 : 0)) * L, y: r * RH })
export const isRoad = (s: Span) => s[0][0] === 0 && s[1][0] === 0

export interface Lattice { n: number; pegs: Peg[]; anchors: Peg[] }

/** Les chevilles d'une rivière de `n` planches de large. */
export function lattice(n: number): Lattice {
  const pegs: Peg[] = []
  for (let k = 0; k <= n; k++) pegs.push([0, k])
  for (const r of [1, -1]) for (let k = 0; k < n; k++) pegs.push([r, k])
  for (let k = 1; k < n; k++) pegs.push([-2, k])
  return { n, pegs, anchors: [[0, 0], [0, n], [-1, 0], [-1, n - 1]] }
}

/** Les chevilles à une planche de `p`. */
export function neighbors(lat: Lattice, p: Peg): Peg[] {
  const a = pegPos(...p)
  return lat.pegs.filter(q => {
    const b = pegPos(...q)
    return Math.abs(Math.hypot(a.x - b.x, a.y - b.y) - L) < 1e-6
  })
}

/** Les chevilles TENUES : les ancrages et les bouts des planches posées. */
export function held(lat: Lattice, spans: Span[]): Set<string> {
  const h = new Set(lat.anchors.map(pegKey))
  for (const [a, b] of spans) { h.add(pegKey(a)); h.add(pegKey(b)) }
  return h
}

/** Une planche de `a` (tenue) vers `b` (voisine), si elle n'est pas déjà là. */
export function canPlace(lat: Lattice, spans: Span[], a: Peg, b: Peg): boolean {
  if (!held(lat, spans).has(pegKey(a))) return false
  if (!neighbors(lat, a).some(q => pegKey(q) === pegKey(b))) return false
  const k = spanKey([a, b])
  return !spans.some(s => spanKey(s) === k)
}

/** Garde les planches reliées à un ancrage (de proche en proche), dans l'ordre. */
export function prune(lat: Lattice, spans: Span[]): Span[] {
  const on = new Set(lat.anchors.map(pegKey))
  const keep = new Set<number>()
  let grew = true
  while (grew) {
    grew = false
    spans.forEach((s, i) => {
      if (keep.has(i)) return
      const a = pegKey(s[0]), b = pegKey(s[1])
      if (on.has(a) || on.has(b)) { keep.add(i); on.add(a); on.add(b); grew = true }
    })
  }
  return spans.filter((_, i) => keep.has(i))
}

/** La route va d'une berge à l'autre : toutes les planches du tablier sont là. */
export function roadComplete(n: number, spans: Span[]): boolean {
  const have = new Set(spans.map(spanKey))
  for (let k = 0; k < n; k++) if (!have.has(spanKey([[0, k], [0, k + 1]]))) return false
  return true
}

export interface TierRule { start: number; max: number; hearts: number; margin: number }
export const TIERS: Record<'easy' | 'med' | 'exp', TierRule> = {
  easy: { start: 2, max: 4, hearts: 4, margin: 3 },
  med: { start: 2, max: 5, hearts: 3, margin: 2 },
  exp: { start: 3, max: 6, hearts: 3, margin: 1 }
}

/** La rampe : une planche de plus après une traversée du premier coup. */
export function nextWidth(rule: TierRule, width: number, firstTry: boolean): number {
  return firstTry ? Math.min(rule.max, width + 1) : width
}

/* Les ponts de référence (le tablier, plus ces planches) : pour chaque
   largeur, le pont symétrique le plus économe qui tient sous 90 %, trouvé par
   recherche exhaustive dans le treillis dessous (5/12). Ils fixent le nombre
   de planches données et le bot les pose. */
const EXTRA: Record<number, Span[]> = {
  2: [],
  3: [[[0, 1], [-1, 0]], [[0, 2], [-1, 2]]],
  4: [[[0, 1], [-1, 0]], [[0, 3], [-1, 3]]],
  5: [[[0, 1], [-1, 0]], [[0, 4], [-1, 4]], [[0, 2], [-1, 1]], [[0, 3], [-1, 3]], [[-1, 0], [-1, 1]], [[-1, 4], [-1, 3]]],
  6: [[[0, 1], [-1, 0]], [[0, 5], [-1, 5]], [[0, 2], [-1, 1]], [[0, 4], [-1, 4]], [[0, 2], [-1, 2]],
    [[0, 4], [-1, 3]], [[0, 3], [-1, 2]], [[0, 3], [-1, 3]], [[-1, 0], [-1, 1]], [[-1, 5], [-1, 4]]]
}

export function reference(n: number): Span[] {
  const deck: Span[] = Array.from({ length: n }, (_, k) => [[0, k], [0, k + 1]] as Span)
  return [...deck, ...(EXTRA[n] ?? [])]
}

/** Les planches données pour une rivière : la référence + la marge du niveau. */
export const budget = (n: number, margin: number) => reference(n).length + margin

/* ---------- La physique ---------- */

export const GR_GROUND = 1, GR_ROAD = 2, GR_BEAM = 4, GR_CAR = 8
const KB = 150, TMAX = 14, FMAX = 120

/** Le tracteur, à l'échelle du modèle de la ferme × 0,55. */
export const TRACTOR = { X0: -2.2, RR: 0.31, RF: 0.17, LR: -0.25, LF: 0.43, CY: 0.55 + H / 2 }

export interface Plank { span: Span; road: boolean; body: CANNON.Body; broken: boolean; stress: number }
export interface Pin {
  c: CANNON.PointToPointConstraint
  bend: CANNON.Constraint & { r: CANNON.RotationalEquation }
  planks: Plank[]
  hinge: boolean
  dead: boolean
  at: { x: number; y: number }
}

export interface Sim {
  world: CANNON.World
  n: number
  planks: Plank[]
  pins: Pin[]
  chassis: CANNON.Body
  rear: CANNON.Body
  front: CANNON.Body
  t: number
  peak: number
  /** Un pas ; renvoie les chevilles qui ont craqué ou sauté à ce pas. */
  step(drive: boolean): { cracked: Pin[]; snapped: Pin[] }
  /** 'passe' : le tracteur a franchi l'autre berge ; 'tombe' : il est à l'eau. */
  verdict(): 'roule' | 'passe' | 'tombe'
}

export function buildSim(C: Cannon, n: number, spans: Span[]): Sim {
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

  // Le ressort de flexion : garde l'angle entre deux planches (comme la
  // LockConstraint, mais une seule équation, molle)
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
  for (const span of spans) {
    const [a, b] = span
    const pa = pegPos(...a), pb = pegPos(...b)
    const road = isRoad(span)
    // La forme posée à plat AVANT de tourner le corps (inertie juste)
    const body = new C.Body({
      mass: 0.5, material: mRoad, shape: new C.Box(new C.Vec3(L / 2, H / 2, 0.3)),
      position: new C.Vec3((pa.x + pb.x) / 2, (pa.y + pb.y) / 2, 0),
      collisionFilterGroup: road ? GR_ROAD : GR_BEAM, collisionFilterMask: road ? GR_CAR : 0
    })
    body.quaternion.setFromEuler(0, 0, Math.atan2(pb.y - pa.y, pb.x - pa.x))
    flat(body)
    world.addBody(body)
    const p: Plank = { span, road, body, broken: false, stress: 0 }
    planks.push(p)
    for (const [key, s] of [[pegKey(a), -1], [pegKey(b), 1]] as const) {
      if (!ends.has(key)) ends.set(key, [])
      ends.get(key)!.push({ p, pivot: new C.Vec3(s * L / 2, 0, 0) })
    }
  }

  const pins: Pin[] = []
  const isAnchor = new Set(lattice(n).anchors.map(pegKey))
  for (const [key, list] of ends) {
    const [r, k] = key.split(',').map(Number)
    const at = pegPos(r, k)
    const add = (A: CANNON.Body, pA: CANNON.Vec3, B: CANNON.Body, pB: CANNON.Vec3, who: Plank[]) => {
      const c = new C.PointToPointConstraint(A, pA, B, pB, 1e9)
      c.equationZ.enabled = false
      for (const e of c.equations) e.setSpookParams(1e8, 4, DT)
      world.addConstraint(c)
      const bend = new Bend(A, B)
      world.addConstraint(bend)
      pins.push({ c, bend, planks: who, hinge: false, dead: false, at })
    }
    if (isAnchor.has(key)) for (const e of list) add(e.p.body, e.pivot, ground, new C.Vec3(at.x, at.y, 0), [e.p])
    else for (let i = 1; i < list.length; i++) add(list[i - 1].p.body, list[i - 1].pivot, list[i].p.body, list[i].pivot, [list[i - 1].p, list[i].p])
  }

  const { X0, RR, RF, LR, LF, CY } = TRACTOR
  const chassis = new C.Body({
    mass: 3, shape: new C.Box(new C.Vec3(0.7, 0.22, 0.35)), position: new C.Vec3(X0, CY, 0),
    collisionFilterGroup: GR_CAR, collisionFilterMask: GR_GROUND
  })
  flat(chassis)
  world.addBody(chassis)
  const wheel = (lx: number, r: number, m: number) => {
    const w = new C.Body({
      mass: m, material: mWheel, shape: new C.Sphere(r), position: new C.Vec3(X0 + lx, r + H / 2, 0),
      collisionFilterGroup: GR_CAR, collisionFilterMask: GR_GROUND | GR_ROAD
    })
    flat(w)
    world.addBody(w)
    const c = new C.PointToPointConstraint(chassis, new C.Vec3(lx, r + H / 2 - CY, 0), w, new C.Vec3(), 1e9)
    c.equationZ.enabled = false
    world.addConstraint(c)
    return w
  }
  const rear = wheel(LR, RR, 0.6), front = wheel(LF, RF, 0.3)

  const sim: Sim = {
    world, n, planks, pins, chassis, rear, front, t: 0, peak: 0,
    step(drive) {
      if (drive) for (const [w, r] of [[rear, RR], [front, RF]] as const) {
        const want = -1.6 / r
        w.torque.z += Math.max(-6, Math.min(6, (want - w.angularVelocity.z) * 2))
      }
      world.step(DT)
      sim.t += DT
      const cracked: Pin[] = [], snapped: Pin[] = []
      for (const p of planks) p.stress = 0
      for (const pin of pins) {
        if (pin.dead) continue
        const f = Math.hypot(pin.c.equationX.multiplier, pin.c.equationY.multiplier) / FMAX
        const tq = pin.hinge ? 0 : Math.abs(pin.bend.r.multiplier) / TMAX
        const s = Math.max(f, tq)
        sim.peak = Math.max(sim.peak, s)
        for (const p of pin.planks) p.stress = Math.max(p.stress, s)
        if (!pin.hinge && tq > 1) { world.removeConstraint(pin.bend); pin.hinge = true; cracked.push(pin) }
        if (f > 1) {
          world.removeConstraint(pin.c)
          if (!pin.hinge) world.removeConstraint(pin.bend)
          pin.dead = true
          for (const p of pin.planks) p.broken = true
          snapped.push(pin)
        }
      }
      return { cracked, snapped }
    },
    verdict() {
      if (chassis.position.y < -1.6) return 'tombe'
      if (chassis.position.x > n * L + 1.2) return 'passe'
      return 'roule'
    }
  }
  return sim
}

/** Une traversée entière, sans affichage (tests, réglages). */
export function crossing(C: Cannon, n: number, spans: Span[], maxT = 10) {
  const sim = buildSim(C, n, spans)
  let v = sim.verdict()
  while (sim.t < maxT && v === 'roule') { sim.step(true); v = sim.verdict() }
  const broken = sim.pins.filter(p => p.dead).length
  return { ok: v === 'passe' && broken === 0, peak: sim.peak, broken, verdict: v }
}
