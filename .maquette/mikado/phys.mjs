// @version 2026-12-05 16:36
// Banc de la physique du Mikado sous Node (sans rendu) : le jet, le repos du
// tas, puis chaque baguette tirée — qui bouge autour, et de combien.
//   node phys.mjs <n> <seed>      (réglages par variables d'environnement, voir CFG)
import * as CANNON from 'cannon-es'
import { capsules } from './capsule.mjs'

const N = +(process.argv[2] ?? 16), SEED = +(process.argv[3] ?? 3)
const env = (k, d) => process.env[k] === undefined ? d : (isNaN(+process.env[k]) ? process.env[k] : +process.env[k])
const CFG = {
  hz: env('HZ', 60), g: env('G', 40), it: env('IT', 10), mass: env('MASS', 0.05),
  stiff: env('STIFF', 1e7), relax: env('RELAX', 3), rest: env('REST', 0), fs: env('FS', 0.35), ft: env('FT', 0.45),
  ld: env('LD', 0.1), ad: env('AD', 0.3), rld: env('RLD', 0.6), rad: env('RAD', 0.9), sl: env('SL', 0.1),
  jet: env('JET', 'gerbe'), tilt: env('TMIN', 0.1), span: env('TSPAN', 0.12), rayon: env('RAYON', 0.42),
  relax_: env('RELAXP', 0), froz: env('FROZ', 0), lift: env('LIFT', 0.25), liftT: env('LIFTT', 0.3), pull: env('PULL', 0.8), caps: env('CAPS', 1)
}
const STEP = 1 / CFG.hz
const L = 1, R = 0.024
const t0 = Date.now()
const log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s]`, ...a)
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
const rnd = mulberry(SEED)

const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -CFG.g, 0) })
world.broadphase = new CANNON.SAPBroadphase(world)
world.solver.iterations = CFG.it
world.allowSleep = true
if (CFG.caps) capsules(world)
const CM = { restitution: CFG.rest, contactEquationStiffness: CFG.stiff, contactEquationRelaxation: CFG.relax, frictionEquationStiffness: CFG.stiff, frictionEquationRelaxation: CFG.relax }
const mS = new CANNON.Material('s'), mT = new CANNON.Material('t')
world.addContactMaterial(new CANNON.ContactMaterial(mS, mS, { friction: CFG.fs, ...CM }))
world.addContactMaterial(new CANNON.ContactMaterial(mS, mT, { friction: CFG.ft, ...CM }))
world.addBody(new CANNON.Body({ mass: 0, material: mT, shape: new CANNON.Plane(), quaternion: new CANNON.Quaternion().setFromEuler(-Math.PI / 2, 0, 0) }))

/** L'inertie d'une baguette À PLAT : `updateMassProperties` la calcule sur la boîte englobante du MONDE. */
function inertia(b) {
  const I = new CANNON.Vec3(); CANNON.Box.calculateInertia(new CANNON.Vec3(L / 2, R, R), b.mass, I)
  b.inertia.copy(I); const f = b.fixedRotation ? 0 : 1
  b.invInertia.set(f / I.x, f / I.y, f / I.z); b.updateInertiaWorld(true); b.updateSolveMassProperties()
}
const bodies = []
const sp = 2 * R * 1.5, pts = []
for (let r = -9; r <= 9; r++) for (let c = -9; c <= 9; c++) pts.push([(c + (r % 2) * 0.5) * sp, r * sp * 0.866])
pts.sort((a, b) => Math.hypot(...a) - Math.hypot(...b))
const toY = new CANNON.Quaternion().setFromAxisAngle(new CANNON.Vec3(0, 0, 1), Math.PI / 2)
for (let i = 0; i < N; i++) {
  const b = new CANNON.Body({ mass: CFG.mass, material: mS, shape: new CANNON.Box(new CANNON.Vec3(L / 2, R, R)), linearDamping: CFG.ld, angularDamping: CFG.ad })
  b.allowSleep = true; b.sleepSpeedLimit = CFG.sl; b.sleepTimeLimit = 0.4
  if (CFG.jet === 'pluie') {
    const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * CFG.rayon
    b.quaternion.setFromEuler((rnd() - 0.5) * 0.5, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.3, 'YXZ')
    b.position.set(Math.cos(a) * rr, 0.12 + i * 0.07, Math.sin(a) * rr)
  } else {
    const [x, z] = pts[i]
    const out = CFG.jet === 'gerbe' ? Math.atan2(z, x) + (rnd() - 0.5) * 0.6 : rnd() * Math.PI * 2, tilt = CFG.tilt + rnd() * CFG.span
    const lean = new CANNON.Quaternion().setFromAxisAngle(new CANNON.Vec3(-Math.sin(out), 0, Math.cos(out)), -tilt)
    const twist = new CANNON.Quaternion().setFromAxisAngle(new CANNON.Vec3(1, 0, 0), rnd() * Math.PI)
    b.quaternion.copy(lean.mult(toY).mult(twist))
    b.position.set(x, L / 2 * Math.cos(tilt) + R + 0.002, z)
  }
  inertia(b)
  world.addBody(b)
  bodies.push(b)
}

const ends = b => { const ax = b.quaternion.vmult(new CANNON.Vec3(L / 2, 0, 0)); const p = b.position; return [{ x: p.x - ax.x, y: p.y - ax.y, z: p.z - ax.z }, { x: p.x + ax.x, y: p.y + ax.y, z: p.z + ax.z }] }
const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }), dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z
const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t })
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
function closest(p1, q1, p2, q2) {
  const d1 = sub(q1, p1), d2 = sub(q2, p2), r = sub(p1, p2)
  const a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r), c = dot(d1, r), b = dot(d1, d2), den = a * e - b * b
  let s = den > 1e-9 ? Math.min(1, Math.max(0, (b * f - c * e) / den)) : 0
  let t = (b * s + f) / e
  if (t < 0) { t = 0; s = Math.min(1, Math.max(0, -c / a)) } else if (t > 1) { t = 1; s = Math.min(1, Math.max(0, (b - c) / a)) }
  const pa = lerp(p1, q1, s), pb = lerp(p2, q2, t)
  return { d: dist(pa, pb), a: pa, b: pb }
}
function heap() {
  const above = bodies.map(() => []), touch = bodies.map(() => []), E = bodies.map(ends)
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
    const c = closest(E[i][0], E[i][1], E[j][0], E[j][1])
    if (c.d > 2 * R * 1.3) continue
    touch[i].push(j); touch[j].push(i)
    if (c.a.y - c.b.y > R * 0.6) above[j].push(i); else if (c.b.y - c.a.y > R * 0.6) above[i].push(j)
  }
  return { above, touch }
}
const stats = a => a.length ? { moy: +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(3), p95: +[...a].sort((x, y) => x - y)[Math.floor(a.length * 0.95)].toFixed(3), max: +Math.max(...a).toFixed(3) } : null
const damp = (ld, ad) => bodies.forEach(b => { b.linearDamping = ld; b.angularDamping = ad })
const allAsleep = () => bodies.every(b => b.sleepState === CANNON.Body.SLEEPING)
const snapEnds = () => bodies.map(ends)
const drift = (E) => Math.max(...bodies.map((b, i) => { const e = ends(b); return Math.max(dist(e[0], E[i][0]), dist(e[1], E[i][1])) }))

// 0. « pose » : les baguettes lâchées une à une juste au-dessus du tas, chacune posée avant la suivante
if (CFG.jet === 'pose') {
  bodies.forEach(b => world.removeBody(b))
  for (const b of bodies) {
    const top = Math.max(0, ...world.bodies.filter(o => bodies.includes(o)).map(o => o.position.y))
    const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * CFG.rayon
    b.quaternion.setFromEuler((rnd() - 0.5) * 0.3, rnd() * Math.PI * 2, 0, 'YXZ')
    b.position.set(Math.cos(a) * rr, top + 0.09, Math.sin(a) * rr)
    b.velocity.setZero(); b.angularVelocity.setZero()
    world.addBody(b); b.wakeUp()
    for (let k = 0; k < CFG.hz * 0.6; k++) world.step(STEP)
  }
}
// 1. Le jet, puis le repos (amorti fort) jusqu'au sommeil
const jet = []
let t = 0, sleptAt = -1
while (t < 6) {
  if (t >= 1.2) damp(CFG.rld, CFG.rad)
  const a = performance.now(); world.step(STEP); jet.push(performance.now() - a); t += STEP
  if (t > 1.2 && allAsleep()) { sleptAt = t; break }
}
const forced = bodies.filter(b => b.sleepState !== CANNON.Body.SLEEPING).length
bodies.forEach(b => { b.velocity.setZero(); b.angularVelocity.setZero(); b.sleep() })
damp(CFG.ld, CFG.ad)
// 2. Le tas tient-il ? On réveille tout, une seconde, amorti normal
const E0 = snapEnds()
bodies.forEach(b => b.wakeUp())
for (let k = 0; k < CFG.hz; k++) world.step(STEP)
const der = drift(E0)
bodies.forEach((b, i) => { void i; b.velocity.setZero(); b.angularVelocity.setZero(); b.sleep() })
// 2b. Mise en équilibre : chaque baguette seule (les autres figées), jusqu'à ce qu'aucune ne bouge
const K = CANNON.Body.KINEMATIC, D = CANNON.Body.DYNAMIC
const freeze = (b) => { b.type = K; b.velocity.setZero(); b.angularVelocity.setZero(); b.updateSolveMassProperties() }
const thaw = (b) => { b.type = D; b.updateSolveMassProperties(); b.wakeUp() }
let passes = 0, moved = 0
if (CFG.relax_) {
  for (; passes < 4; passes++) {
    moved = 0
    for (const b of bodies) {
      bodies.forEach(o => { if (o !== b) freeze(o) })
      thaw(b)
      const e0 = ends(b)
      for (let k = 0; k < CFG.hz * 0.4; k++) world.step(STEP)
      const e1 = ends(b)
      if (Math.max(dist(e0[0], e1[0]), dist(e0[1], e1[1])) > 0.01) moved++
      b.velocity.setZero(); b.angularVelocity.setZero()
    }
    bodies.forEach(o => { thaw(o); o.sleep() })
    if (!moved) break
  }
}
const h = heap()
const free = bodies.map((_, i) => i).filter(i => h.above[i].length === 0)
log(`passes ${passes} (encore ${moved}) ; n=${N} seed=${SEED} ${CFG.jet} : endormi ${sleptAt > 0 ? sleptAt.toFixed(2) + ' s' : 'NON (' + forced + ' forcées)'} ; pas`, JSON.stringify(stats(jet)), `; dérive au réveil ${der.toFixed(3)} ; libres ${free.length}/${N} ; hauteur ${Math.max(...bodies.map(b => b.position.y)).toFixed(3)}`)

// 3. Chaque baguette tirée : soulevée d'abord, puis emmenée hors du tas
const snap = bodies.map(b => ({ p: b.position.clone(), q: b.quaternion.clone(), e: ends(b) }))
const restore = () => bodies.forEach((b, i) => { b.position.copy(snap[i].p); b.quaternion.copy(snap[i].q); b.velocity.setZero(); b.angularVelocity.setZero(); b.sleep() })
const hand = new CANNON.Body({ mass: 0, type: CANNON.Body.KINEMATIC })
world.addBody(hand)
const drag = [], rows = []
for (let i = 0; i < N; i++) {
  restore()
  const b = bodies[i], [e0, e1] = ends(b)
  const outward = Math.hypot(e1.x, e1.z) > Math.hypot(e0.x, e0.z)
  const far = outward ? e1 : e0, near = outward ? e0 : e1
  const grab = lerp(near, far, 0.6)
  const dir = sub(far, near), dn = Math.hypot(dir.x, dir.z); dir.x /= dn; dir.z /= dn
  const ring = new Set([i, ...h.touch[i]])
  if (CFG.froz >= 2) [...ring].forEach(j => h.touch[j].forEach(k => ring.add(k)))
  if (CFG.froz) bodies.forEach((o, j) => { if (!ring.has(j)) freeze(o) })
  b.fixedRotation = true; inertia(b); b.wakeUp()
  const piv = b.pointToLocalFrame(new CANNON.Vec3(grab.x, grab.y, grab.z))
  hand.position.set(grab.x, grab.y, grab.z)
  const c = new CANNON.PointToPointConstraint(b, piv, hand, new CANNON.Vec3(), 8)
  world.addConstraint(c)
  let maxD = 0, who = -1
  const T = CFG.liftT + CFG.pull + 0.3
  for (let tt = 0; tt < T; tt += STEP) {
    const lift = Math.min(1, tt / CFG.liftT) * CFG.lift
    const k = Math.min(1, Math.max(0, (tt - CFG.liftT) / CFG.pull))
    hand.position.set(grab.x + dir.x * 1.3 * k, grab.y + lift, grab.z + dir.z * 1.3 * k)
    const a = performance.now(); world.step(STEP); drag.push(performance.now() - a)
    bodies.forEach((o, j) => { if (j === i) return; const [p, q] = ends(o); const d = Math.max(dist(p, snap[j].e[0]), dist(q, snap[j].e[1])); if (d > maxD) { maxD = d; who = j } })
  }
  const pw = b.pointToWorldFrame(piv), gap = Math.hypot(pw.x - hand.position.x, pw.y - hand.position.y, pw.z - hand.position.z)
  world.removeConstraint(c)
  b.fixedRotation = false; inertia(b)
  if (CFG.froz) bodies.forEach(o => { if (o.type === K) { o.type = D; o.updateSolveMassProperties() } })
  rows.push({ i, libre: h.above[i].length === 0, dessus: h.above[i].length, bouge: +maxD.toFixed(3), voisine: who >= 0 && h.touch[i].includes(who), coince: gap > 0.1 })
}
const lib = rows.filter(r => r.libre), coi = rows.filter(r => !r.libre)
log('tirages pas', JSON.stringify(stats(drag)))
log('libres   :', lib.map(r => r.bouge + (r.voisine || r.bouge < 0.01 ? '' : '*') + (r.coince ? '!' : '')).join(' '))
log('coincées :', coi.map(r => `${r.bouge}(${r.dessus})` + (r.voisine || r.bouge < 0.01 ? '' : '*') + (r.coince ? '!' : '')).join(' '))
