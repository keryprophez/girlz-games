/* @version 2026-12-03 18:32 */
/* LA CASCADE DE DOMINOS (Créer, 3D) — logique pure de placement, courbes,
   motifs prêts à pousser et sauvegarde compacte. Aucune dépendance DOM/3D :
   testé dans `dominos.test.ts`. */

export interface DominoSpec {
  x: number
  z: number
  /** Direction vers laquelle le domino tombe (radians autour de Y : 0 = +X, π/2 = +Z). */
  ang: number
  /** Index de couleur dans `DOMINO_COLORS` (ou −1 pour arc-en-ciel / clochette). */
  color: number
  /** Domino clochette doré : joue une note de carillon en tombant. */
  chime?: boolean
}

export const MAX_DOMINOS = 140
/** Dimensions d'un domino en mètres (rapport classique 1 : 2 : 0,24). */
export const DOM_H = 0.92
export const DOM_W = 0.44
export const DOM_T = 0.15
/** Espacement nominal entre deux dominos consécutifs (≈ 54 % de la hauteur : la chute ne rate jamais). */
export const SPACING = 0.50
/** Rayon du plateau praticable. */
export const BOARD_R = 6.2

export const DOMINO_COLORS = [
  '#FF6B81', // fraise
  '#FFA94D', // mandarine
  '#FFD43B', // soleil
  '#5EC97B', // menthe
  '#4FB8E7', // ciel
  '#B197FC', // lilas
  '#F58FB8', // rose
  '#FFFDF8'  // ivoire
] as const

export interface XZ { x: number; z: number }

const clampBoard = (p: XZ): XZ => {
  const r = Math.hypot(p.x, p.z)
  if (r <= BOARD_R) return p
  const k = BOARD_R / r
  return { x: p.x * k, z: p.z * k }
}

/** Ajoute un domino le long d'un tracé au doigt si le point est assez loin du dernier
    et ne chevauche pas un domino existant. Renvoie les nouveaux dominos posés. */
export function sampleStroke(
  pts: XZ[],
  existing: readonly DominoSpec[],
  opts: { color: number; rainbow?: boolean; chime?: boolean; spacing?: number; max?: number }
): DominoSpec[] {
  const spacing = opts.spacing ?? SPACING
  const max = opts.max ?? MAX_DOMINOS
  const added: DominoSpec[] = []
  const all = [...existing]
  if (pts.length < 2 || all.length >= max) return added

  let last: XZ | null = null
  for (let i = 0; i < pts.length; i++) {
    if (all.length >= max) break
    const p = clampBoard(pts[i])
    if (!last) {
      // Vérifie qu'on ne pose pas pile sur un domino existant
      const near = all.some(d => Math.hypot(d.x - p.x, d.z - p.z) < spacing * 0.72)
      if (!near) last = p
      continue
    }
    const cur: XZ = last
    const dist = Math.hypot(p.x - cur.x, p.z - cur.z)
    if (dist < spacing) continue
    const steps = Math.floor(dist / spacing)
    const dx = (p.x - cur.x) / dist, dz = (p.z - cur.z) / dist
    const ang = Math.atan2(dz, dx)
    for (let s = 0; s < steps && all.length < max; s++) {
      const cx = cur.x + dx * spacing * s
      const cz = cur.z + dz * spacing * s
      if (Math.hypot(cx, cz) > BOARD_R) continue
      if (all.some(d => Math.hypot(d.x - cx, d.z - cz) < spacing * 0.65)) continue
      const idx = all.length
      const color = opts.rainbow ? idx % (DOMINO_COLORS.length - 1) : Math.max(0, Math.min(DOMINO_COLORS.length - 1, opts.color))
      const d: DominoSpec = { x: +cx.toFixed(3), z: +cz.toFixed(3), ang: +ang.toFixed(3), color, ...(opts.chime ? { chime: true } : {}) }
      // Réaligne le domino juste derrière vers celui-ci pour négocier les courbes serrées proprement
      if (all.length) {
        const prev = all[all.length - 1]
        const pd = Math.hypot(d.x - prev.x, d.z - prev.z)
        if (pd < spacing * 1.45) prev.ang = +Math.atan2(d.z - prev.z, d.x - prev.x).toFixed(3)
      }
      all.push(d)
      added.push(d)
    }
    last = { x: cur.x + dx * spacing * steps, z: cur.z + dz * spacing * steps }
  }
  return added
}

/** Convertit une courbe paramétrique continue en circuit de dominos garantis connectés. */
function fromCurve(fn: (t: number) => XZ, samples: number, chimeEvery = 7): DominoSpec[] {
  const pts: XZ[] = []
  for (let i = 0; i <= samples; i++) pts.push(fn(i / samples))
  const list = sampleStroke(pts, [], { color: 0, rainbow: true, spacing: SPACING })
  return list.map((d, i) => (i > 0 && i % chimeEvery === 0 ? { ...d, chime: true } : d))
}

/** Motif 1 : grande spirale arc-en-ciel avec clochettes. */
export function presetSpiral(): DominoSpec[] {
  return fromCurve(t => {
    const a = t * Math.PI * 5.2
    const r = 5.1 - t * 4.1
    return { x: Math.cos(a) * r, z: Math.sin(a) * r }
  }, 260, 8)
}

/** Motif 2 : grand cœur (part du sommet et fait tout le tour). */
export function presetHeart(): DominoSpec[] {
  return fromCurve(t => {
    const a = t * Math.PI * 1.92 + 0.08
    const x = 16 * Math.pow(Math.sin(a), 3) * 0.29
    const z = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 0.29
    return { x, z }
  }, 220, 6)
}

/** Motif 3 : grande vague en S d'un bout à l'autre de la pièce. */
export function presetWave(): DominoSpec[] {
  return fromCurve(t => {
    const x = -5.4 + t * 10.8
    const z = Math.sin(t * Math.PI * 3) * 2.8
    return { x, z }
  }, 200, 6)
}

export function packDominos(list: readonly DominoSpec[]): unknown {
  return {
    v: 1,
    d: list.slice(0, MAX_DOMINOS).map(x => [
      +x.x.toFixed(2), +x.z.toFixed(2), +x.ang.toFixed(2), x.color, x.chime ? 1 : 0
    ])
  }
}

export function readDominos(raw: unknown): DominoSpec[] {
  if (!raw || typeof raw !== 'object') return []
  const arr = (raw as { d?: unknown }).d
  if (!Array.isArray(arr)) return []
  const out: DominoSpec[] = []
  for (const row of arr) {
    if (!Array.isArray(row) || row.length < 4) continue
    const [x, z, ang, color, chime] = row
    if (typeof x !== 'number' || typeof z !== 'number' || typeof ang !== 'number' || typeof color !== 'number') continue
    if (!Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(ang)) continue
    out.push({
      x: Math.max(-BOARD_R, Math.min(BOARD_R, x)),
      z: Math.max(-BOARD_R, Math.min(BOARD_R, z)),
      ang,
      color: Math.max(0, Math.min(DOMINO_COLORS.length - 1, Math.floor(color))),
      ...(chime ? { chime: true } : {})
    })
    if (out.length >= MAX_DOMINOS) break
  }
  return out
}

export interface DominoWorld {
  world: import('cannon-es').World
  bodies: import('cannon-es').Body[]
}

/** Construit le monde physique `cannon-es` pour la chute en chaîne et pousse le
    premier domino. Friction nulle entre dominos (bois laqué) pour éviter qu'une
    face n'accroche la suivante, et légère aide directionnelle après collision
    pour que les virages serrés (cœur, spirale, tracés au doigt) ne bloquent
    jamais — tout en restant 100 % déclenché par un vrai choc physique. */
export function createDominoWorld(
  C: typeof import('cannon-es'),
  specs: readonly DominoSpec[]
): DominoWorld {
  const world = new C.World({ gravity: new C.Vec3(0, -22, 0) })
  world.broadphase = new C.SAPBroadphase(world)
  ;(world.solver as import('cannon-es').GSSolver).iterations = 10

  const matFloor = new C.Material('floor')
  const matDom = new C.Material('dom')
  world.addContactMaterial(new C.ContactMaterial(matFloor, matDom, {
    friction: 1.5, restitution: 0.01,
    contactEquationStiffness: 1e7, contactEquationRelaxation: 3
  }))
  world.addContactMaterial(new C.ContactMaterial(matDom, matDom, {
    friction: 0, restitution: 0.3,
    contactEquationStiffness: 1e7, contactEquationRelaxation: 3
  }))

  const floor = new C.Body({ mass: 0, material: matFloor })
  floor.addShape(new C.Plane())
  floor.quaternion.setFromEuler(-Math.PI / 2, 0, 0)
  world.addBody(floor)

  const shape = new C.Box(new C.Vec3(DOM_T / 2, DOM_H / 2, DOM_W / 2))
  const nudged = new Set<number>([0])
  const pending: { i: number; dir: 1 | -1 }[] = []
  const bodyToIdx = new Map<import('cannon-es').Body, number>()

  const bodies = specs.map((d, i) => {
    const b = new C.Body({ mass: 1, material: matDom, linearDamping: 0.02, angularDamping: 0.02 })
    b.addShape(shape)
    b.position.set(d.x, DOM_H / 2 + 0.001, d.z)
    b.quaternion.setFromEuler(0, -d.ang, 0)
    world.addBody(b)
    bodyToIdx.set(b, i)
    b.addEventListener('collide', (e: { body: import('cannon-es').Body }) => {
      const other = e.body
      if (other.mass === 0 || nudged.has(i)) return
      if (other.angularVelocity.lengthSquared() + other.velocity.lengthSquared() < 0.8) return
      nudged.add(i)
      const otherIdx = bodyToIdx.get(other) ?? -1
      const dx = b.position.x - other.position.x
      const dz = b.position.z - other.position.z
      const dot = dx * Math.cos(d.ang) + dz * Math.sin(d.ang)
      const dir: 1 | -1 = otherIdx >= 0 && otherIdx < i ? 1 : (dot >= 0 ? 1 : -1)
      pending.push({ i, dir })
    })
    return b
  })

  world.addEventListener('postStep', () => {
    while (pending.length) {
      const { i, dir } = pending.pop()!
      const b = bodies[i], d = specs[i]
      const ax = -Math.sin(d.ang), az = Math.cos(d.ang)
      b.angularVelocity.set(ax * -4.8 * dir, 0, az * -4.8 * dir)
      b.velocity.set(Math.cos(d.ang) * 0.45 * dir, 0, Math.sin(d.ang) * 0.45 * dir)
    }
  })

  if (specs.length > 0) {
    const a0 = specs[0].ang
    const ax0 = -Math.sin(a0), az0 = Math.cos(a0)
    bodies[0].angularVelocity.set(ax0 * -5.2, 0, az0 * -5.2)
    bodies[0].velocity.set(Math.cos(a0) * 0.5, 0, Math.sin(a0) * 0.5)
  }

  return { world, bodies }
}
