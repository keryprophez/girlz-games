/* @version 2026-12-05 16:36 */
/* La maquette du Mikado (5/12) — hors de l'app, pour montrer au père le
   rendu AVANT de coder le jeu, et vérifier que la physique tient :
   de vraies baguettes (cannon-es, `loadPhysics`) lâchées en faisceau sur
   une table de la ferme, rendues par le socle 3D de l'app (`createStage`).

   ?look=a   baguettes peintes sur la table de la ferme (vue à 50°)
   ?look=b   baguettes en bois naturel, bagues de couleur, sur une nappe (vue à 72°)
   ?vue=tas  le tas au début d'une manche
   ?vue=tire une baguette tirée par le doigt, une voisine qui tremble (le « ouf »)
   ?vue=mesure  tire chaque baguette libre (et quelques coincées) en vraie
                physique et mesure le temps d'un pas et ce qui bouge
   ?n=16 ?seed=3 ?jet=ouvre|gerbe|pluie ?g=40 ?hz=60 */
import '../../src/styles/global.css'
import { createStage, loadPhysics, woodTex, fixedStep, type Stage, type T3, type Cannon } from '../../src/core/three3d'
import { decor, toScreen } from '../../src/core/scene3d'
import { ICON, heartsHTML } from '../../src/core/icons'
import { HAND_SVG } from '../../src/core/hand'
// @ts-expect-error module JS de la maquette
import { capsules } from './capsule.mjs'

type Mesh = import('three').Mesh
type Body = import('cannon-es').Body
type Vec = { x: number; y: number; z: number }

const q = new URLSearchParams(location.search)
const LOOK = q.get('look') ?? 'a'
const VUE = q.get('vue') ?? 'tas'
const N = Number(q.get('n') ?? 16)
const SEED = Number(q.get('seed') ?? 3)
const JET = q.get('jet') ?? 'ouvre'
const G = Number(q.get('g') ?? 40)
const STEP = 1 / Number(q.get('hz') ?? 60)

/** Une baguette : 1 de long, 2R d'épaisseur (une « grande » baguette : un doigt de 6 ans la touche). */
const L = 1, R = 0.024, TIP = 0.07

function mulberry(a: number) {
  return () => {
    a |= 0; a = a + 0x6D2B79F5 | 0
    let t = Math.imul(a ^ a >>> 15, 1 | a)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
}
const rnd = mulberry(SEED)

type Kind = 'rouge' | 'bleu' | 'vert' | 'jaune' | 'or'
const KINDS: Kind[] = ['rouge', 'bleu', 'vert', 'jaune']
const COL: Record<Kind, string> = { rouge: '#B5301E', bleu: '#1E5CAD', vert: '#2C8543', jaune: '#D2930F', or: '#B88A1A' }

/** La peinture d'une baguette : u autour, v le long. */
function stickTex(T: T3, k: Kind): import('three').Texture {
  const c = document.createElement('canvas')
  c.width = 64; c.height = 512
  const g = c.getContext('2d')!
  const band = (v: number, h: number, col: string) => { g.fillStyle = col; g.fillRect(0, v * 512 - h / 2, 64, h) }
  if (LOOK === 'a') {
    g.fillStyle = COL[k]; g.fillRect(0, 0, 64, 512)
    if (k === 'or') {
      // La baguette d'or : une spirale bleu nuit, comme le vrai Mikado
      g.fillStyle = '#1B2C66'
      for (let y = 0; y < 512; y++) { const o = (y * 2.2) % 64; g.fillRect(o, y, 18, 1); g.fillRect(o - 64, y, 18, 1) }
    } else {
      for (const v of [0.14, 0.86]) band(v, 14, '#F4EEDF')
      if (k === 'bleu' || k === 'vert') band(0.5, 14, '#F4EEDF')
    }
  } else {
    g.fillStyle = '#B08452'; g.fillRect(0, 0, 64, 512)
    for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(110,72,36,${0.06 + rnd() * 0.08})`; g.fillRect(0, rnd() * 512, 64, 1 + rnd() * 3) }
    if (k === 'or') {
      g.fillStyle = '#1B3C8F'
      for (let y = 60; y < 452; y++) { const o = (y * 2.2) % 64; g.fillRect(o, y, 16, 1); g.fillRect(o - 64, y, 16, 1) }
    } else {
      const col = COL[k]
      for (const v of [0.13, 0.17, 0.83, 0.87]) band(v, 9, col)
      if (k === 'bleu' || k === 'vert') band(0.5, 22, col)
    }
  }
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}

/** Une baguette pointue aux deux bouts, couchée le long de X. */
function stickGeo(T: T3) {
  const h = L / 2
  const pts = [[0, -h], [R * 0.45, -h + TIP * 0.4], [R, -h + TIP], [R, h - TIP], [R * 0.45, h - TIP * 0.4], [0, h]]
    .map(([x, y]) => new T.Vector2(x, y))
  const geo = new T.LatheGeometry(pts, 12)
  const pos = geo.attributes.position, uv = geo.attributes.uv
  for (let i = 0; i < pos.count; i++) uv.setY(i, (pos.getY(i) + h) / L)
  geo.rotateZ(-Math.PI / 2)
  return geo
}

/* ---------- Géométrie pure : qui est posée sur qui ---------- */
function ends(b: Body): [Vec, Vec] {
  const ax = b.quaternion.vmult(new (b.position.constructor as typeof import('cannon-es').Vec3)(L / 2, 0, 0))
  const p = b.position
  return [{ x: p.x - ax.x, y: p.y - ax.y, z: p.z - ax.z }, { x: p.x + ax.x, y: p.y + ax.y, z: p.z + ax.z }]
}
const sub = (a: Vec, b: Vec) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z })
const dot = (a: Vec, b: Vec) => a.x * b.x + a.y * b.y + a.z * b.z
const lerp = (a: Vec, b: Vec, t: number) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t })
const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
/** Les points les plus proches de deux segments (Ericson, 5.1.9). */
function closest(p1: Vec, q1: Vec, p2: Vec, q2: Vec): { d: number; a: Vec; b: Vec } {
  const d1 = sub(q1, p1), d2 = sub(q2, p2), r = sub(p1, p2)
  const a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r)
  let s = 0, t = 0
  const c = dot(d1, r), b = dot(d1, d2), den = a * e - b * b
  s = den > 1e-9 ? Math.min(1, Math.max(0, (b * f - c * e) / den)) : 0
  t = (b * s + f) / e
  if (t < 0) { t = 0; s = Math.min(1, Math.max(0, -c / a)) } else if (t > 1) { t = 1; s = Math.min(1, Math.max(0, (b - c) / a)) }
  const pa = lerp(p1, q1, s), pb = lerp(p2, q2, t)
  return { d: dist(pa, pb), a: pa, b: pb }
}
/** above[j] : les baguettes posées SUR la baguette j ; touch[j] : celles qui la touchent. */
function heap(bodies: Body[]) {
  const above: number[][] = bodies.map(() => []), touch: number[][] = bodies.map(() => [])
  const E = bodies.map(ends)
  for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
    const c = closest(E[i][0], E[i][1], E[j][0], E[j][1])
    if (c.d > 2 * R * 1.3) continue
    touch[i].push(j); touch[j].push(i)
    if (c.a.y - c.b.y > R * 0.6) above[j].push(i)
    else if (c.b.y - c.a.y > R * 0.6) above[i].push(j)
  }
  return { above, touch }
}

/* ---------- La scène ---------- */
interface Stick { k: Kind; mesh: Mesh; body: Body }

async function main() {
  const [T, CANNON] = await loadPhysics() as [T3, Cannon]
  const arena = document.getElementById('mkArena')!
  const bar = document.getElementById('bar')!
  bar.innerHTML = `<button class="pbtn">${ICON.home}</button><span class="playbar-right">
    <button class="pbtn pbtn-tier tier-easy">${ICON.flower}</button><button class="pbtn">${ICON.sound}</button>
    <button class="pbtn">${ICON.pause}</button><button class="pbtn">${ICON.replay}</button></span>`

  const pitch = (LOOK === 'a' ? 50 : 72) * Math.PI / 180, far = LOOK === 'a' ? 3.15 : 3.0
  const stage: Stage = await createStage(arena, {
    sky: '#BFE3F5', fog: [9, 26], fogColor: '#CFE8F2', fov: 34,
    cam: [0, far * Math.sin(pitch), far * Math.cos(pitch) + 0.08], target: [0, 0, 0.08],
    hemi: ['#E4F2FF', '#7E9A5C', 1.1],
    sun: { pos: [1.7, 5, 2.6], color: '#FFF2DC', intensity: 2.5, area: 2.3, far: 14 },
    fill: 0.45, exposure: 1.0, iblIntensity: 0.55
  })
  const { scene } = stage
  stage.sun!.shadow.mapSize.set(2048, 2048)

  /* La table de la ferme : un plateau de planches, ses pieds, l'herbe */
  const W = 3.5, D = 2.35
  const wood = stage.keep(woodTex(T, LOOK === 'a' ? '#8C6136' : '#7A5430', 1.6))
  const top = new T.Mesh(new T.BoxGeometry(W, 0.12, D), new T.MeshStandardMaterial({ map: wood, roughness: 0.7 }))
  top.position.y = -0.06; top.receiveShadow = true; top.castShadow = true
  scene.add(top)
  const legMat = new T.MeshStandardMaterial({ color: 0x5E3E22, roughness: 0.8 })
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const leg = new T.Mesh(new T.BoxGeometry(0.14, 0.86, 0.14), legMat)
    leg.position.set(x * (W / 2 - 0.2), -0.55, z * (D / 2 - 0.2)); leg.castShadow = true
    scene.add(leg)
  }
  const grass = new T.Mesh(new T.CircleGeometry(30, 48), new T.MeshStandardMaterial({ color: 0x4F7F38, roughness: 0.95 }))
  grass.rotation.x = -Math.PI / 2; grass.position.y = -0.98; grass.receiveShadow = true
  scene.add(grass)
  if (LOOK === 'b') {
    // La nappe à carreaux, posée sur la table
    const c = document.createElement('canvas'); c.width = c.height = 256
    const g = c.getContext('2d')!
    g.fillStyle = '#EDE6D8'; g.fillRect(0, 0, 256, 256)
    g.fillStyle = 'rgba(176,44,44,.55)'; for (let i = 0; i < 8; i++) { g.fillRect(i * 32, 0, 16, 256); g.fillRect(0, i * 32, 256, 16) }
    const t = stage.keep(new T.CanvasTexture(c)); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(4, 2.7); t.anisotropy = 4
    const cloth = new T.Mesh(new T.PlaneGeometry(W - 0.5, D - 0.3), new T.MeshStandardMaterial({ map: t, roughness: 0.92 }))
    cloth.rotation.x = -Math.PI / 2; cloth.position.y = 0.002; cloth.receiveShadow = true
    scene.add(cloth)
  }
  void decor(stage, [
    { model: 'nature/fence_planks', x: -1.6, z: -3.1, size: 0.9, rot: 0, shade: 0.75 },
    { model: 'nature/fence_planks', x: 0.2, z: -3.2, size: 0.9, rot: 0.05, shade: 0.75 },
    { model: 'nature/fence_planks', x: 2.0, z: -3.0, size: 0.9, rot: -0.08, shade: 0.75 },
    { model: 'nature/tree_oak', x: -3.6, z: -4.6, size: 3.6, shade: 0.7 },
    { model: 'nature/tree_default', x: 3.9, z: -5.2, size: 3.2, shade: 0.7 },
    { model: 'nature/plant_bushLarge', x: -2.5, z: -2.3, size: 0.75, shade: 0.7 },
    { model: 'nature/plant_bush', x: 2.6, z: -2.1, size: 0.55, shade: 0.7 },
    { model: 'nature/flower_redA', x: -1.9, z: -1.9, size: 0.3 },
    { model: 'nature/flower_yellowA', x: 1.0, z: -2.0, size: 0.28 },
    { model: 'nature/flower_purpleA', x: 2.2, z: -1.85, size: 0.3 },
    { model: 'nature/grass_large', x: -0.6, z: -1.95, size: 0.3 }
  ]).then(gr => { gr.position.y = -0.98 })

  /* La boîte où vont les baguettes retirées, au fond de la table : on y voit sa récolte */
  const pot = new T.Group()
  const boxMat = new T.MeshStandardMaterial({ map: wood, color: 0xF2C48A, roughness: 0.6 })
  const IL = 1.1, IW = 0.3, WT = 0.03, H = 0.09
  const part = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), boxMat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; pot.add(m)
  }
  part(IL + 2 * WT, 0.02, IW + 2 * WT, 0, 0.01, 0)
  part(IL + 2 * WT, H, WT, 0, H / 2, -(IW + WT) / 2); part(IL + 2 * WT, H, WT, 0, H / 2, (IW + WT) / 2)
  part(WT, H, IW, -(IL + WT) / 2, H / 2, 0); part(WT, H, IW, (IL + WT) / 2, H / 2, 0)
  pot.position.set(0.98, 0, -0.98)
  scene.add(pot)

  /* Les baguettes */
  const geo = stickGeo(T)
  const mats = new Map<Kind, import('three').MeshStandardMaterial>()
  const matOf = (k: Kind) => {
    let m = mats.get(k)
    if (!m) {
      m = new T.MeshStandardMaterial({ map: stage.keep(stickTex(T, k)), roughness: LOOK === 'a' ? 0.38 : 0.55, metalness: k === 'or' && LOOK === 'a' ? 0.45 : 0 })
      mats.set(k, m)
    }
    return m
  }

  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -G, 0) })
  world.broadphase = new CANNON.SAPBroadphase(world)
  ;(world.solver as unknown as { iterations: number }).iterations = 15
  world.allowSleep = true
  ;(world.solver as unknown as { iterations: number }).iterations = 10
  capsules(world)
  const mStick = new CANNON.Material('baguette'), mTable = new CANNON.Material('table')
  world.addContactMaterial(new CANNON.ContactMaterial(mStick, mStick, { friction: 0.35, restitution: 0 }))
  world.addContactMaterial(new CANNON.ContactMaterial(mStick, mTable, { friction: 0.45, restitution: 0 }))
  /** L'inertie À PLAT (`updateMassProperties` la calcule sur la boîte englobante du monde). */
  const inertia = (b: Body) => {
    const I = new CANNON.Vec3(); CANNON.Box.calculateInertia(new CANNON.Vec3(L / 2, R, R), b.mass, I)
    b.inertia.copy(I); const f = b.fixedRotation ? 0 : 1
    b.invInertia.set(f / I.x, f / I.y, f / I.z); b.updateInertiaWorld(true); b.updateSolveMassProperties()
  }
  const damp = (ld: number, ad: number) => sticks.forEach(s => { s.body.linearDamping = ld; s.body.angularDamping = ad })
  world.addBody(new CANNON.Body({ mass: 0, material: mTable, shape: new CANNON.Plane(), quaternion: new CANNON.Quaternion().setFromEuler(-Math.PI / 2, 0, 0) }))

  const sticks: Stick[] = []
  const kinds: Kind[] = ['or', ...Array.from({ length: N - 1 }, (_, i) => KINDS[i % 4])]
  // Le faisceau : des points serrés en nid d'abeille, les plus proches du centre
  const sp = 2 * R * 1.5, pts: [number, number][] = []
  for (let r = -8; r <= 8; r++) for (let c = -8; c <= 8; c++) pts.push([(c + (r % 2) * 0.5) * sp, r * sp * 0.866])
  pts.sort((a, b) => Math.hypot(...a) - Math.hypot(...b))
  const shuffled = kinds.map(k => ({ k, o: rnd() })).sort((a, b) => a.o - b.o).map(x => x.k)
  const toY = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), Math.PI / 2)
  shuffled.forEach((k, i) => {
    const mesh = new T.Mesh(geo, matOf(k))
    mesh.castShadow = true; mesh.receiveShadow = true
    scene.add(mesh)
    const body = new CANNON.Body({ mass: 0.05, material: mStick, shape: new CANNON.Box(new CANNON.Vec3(L / 2, R, R)), linearDamping: 0.1, angularDamping: 0.3 })
    body.allowSleep = true; body.sleepSpeedLimit = 0.1; body.sleepTimeLimit = 0.4
    const qt = new T.Quaternion()
    if (JET === 'gerbe' || JET === 'ouvre') {
      // gerbe : chacune penche vers l'extérieur ; ouvre : dans n'importe quel sens (un vrai tas emmêlé)
      const [x, z] = pts[i]
      const out = JET === 'gerbe' ? Math.atan2(z, x) + (rnd() - 0.5) * 0.6 : rnd() * Math.PI * 2
      const tilt = 0.1 + rnd() * (JET === 'gerbe' ? 0.12 : 0.2)
      const lean = new T.Quaternion().setFromAxisAngle(new T.Vector3(-Math.sin(out), 0, Math.cos(out)), -tilt)
      const twist = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), rnd() * Math.PI)
      qt.copy(lean).multiply(toY).multiply(twist)
      body.position.set(x, L / 2 * Math.cos(tilt) + R + 0.002, z)
    } else {
      const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * 0.42
      qt.setFromEuler(new T.Euler(rnd() * 3, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.5, 'YXZ'))
      body.position.set(Math.cos(a) * rr, 0.15 + i * 0.06, Math.sin(a) * rr)
    }
    body.quaternion.set(qt.x, qt.y, qt.z, qt.w)
    inertia(body)
    world.addBody(body)
    sticks.push({ k, mesh, body })
  })
  const sync = () => {
    for (const s of sticks) {
      s.mesh.position.set(s.body.position.x, s.body.position.y, s.body.position.z)
      s.mesh.quaternion.set(s.body.quaternion.x, s.body.quaternion.y, s.body.quaternion.z, s.body.quaternion.w)
    }
  }
  sync()

  /* Le HUD de l'arcade, tel que dans l'app */
  const STICK_ICON = `<svg class="ico" viewBox="0 0 24 24" width="1em" height="1em"><path d="M4 19 19 6M6 21 20 9M3 13 21 15" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>`
  const hud = document.createElement('div')
  hud.className = 'hud hud-big'
  const score = VUE === 'tire' ? 3 : 0
  hud.innerHTML = `<span class="hud-score"><i>${STICK_ICON}</i><b>${score}</b></span><span class="hud-lives">${heartsHTML(3, 3)}</span>
    <span class="hud-combo${VUE === 'tire' ? ' on' : ''}">×3</span>`
  arena.appendChild(hud)

  /* La physique, mesurée */
  const stepMs: number[] = []
  let simT = 0, settledAt = -1
  const step = fixedStep(STEP, 4)
  const asleep = () => sticks.every(s => s.body.sleepState === CANNON.Body.SLEEPING)
  const stats = (a: number[]) => a.length ? { n: a.length, moy: +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2), max: +Math.max(...a).toFixed(2), p95: +[...a].sort((x, y) => x - y)[Math.floor(a.length * 0.95)].toFixed(2) } : null
  const W_ = window as unknown as Record<string, unknown>

  /* La mise en équilibre : chaque baguette seule (les autres figées), jusqu'à ce qu'aucune ne glisse */
  const KIN = CANNON.Body.KINEMATIC, DYN = CANNON.Body.DYNAMIC
  const freeze = (b: Body) => { b.type = KIN; b.velocity.setZero(); b.angularVelocity.setZero(); b.updateSolveMassProperties() }
  const thaw = (b: Body) => { b.type = DYN; b.updateSolveMassProperties(); b.wakeUp() }
  const relax = () => {
    const t0 = performance.now()
    let passes = 0, moved = 0
    for (; passes < 4; passes++) {
      moved = 0
      for (const s of sticks) {
        sticks.forEach(o => { if (o !== s) freeze(o.body) })
        thaw(s.body)
        const a = ends(s.body)
        for (let k = 0; k < 24; k++) world.step(STEP)
        const b = ends(s.body)
        if (Math.max(dist(a[0], b[0]), dist(a[1], b[1])) > 0.01) moved++
        s.body.velocity.setZero(); s.body.angularVelocity.setZero()
      }
      sticks.forEach(o => { thaw(o.body); o.body.sleep() })
      if (!moved) break
    }
    sync()
    return { passes, encore: moved, ms: Math.round(performance.now() - t0) }
  }

  const onSettled = () => {
    const eq = relax()
    const h = heap(sticks.map(s => s.body))
    const free = sticks.map((_, i) => i).filter(i => h.above[i].length === 0)
    W_.__tas = { n: N, libres: free.length, secondes: +simT.toFixed(2), jet: stats(stepMs), equilibre: eq }
    if (VUE === 'tire') stageTire(h, free)
    if (VUE === 'mesure') mesure(h, free)
    W_.__ready = true
  }

  /* La vue « tire » : une baguette libre levée, tirée hors du tas ; une voisine qui tremble */
  function stageTire(h: ReturnType<typeof heap>, free: number[]) {
    // Une baguette libre qui touche une voisine, assez loin du bord de l'écran
    const cands = free.filter(i => h.touch[i].length > 0 && sticks[i].k !== 'or')
      .sort((a, b) => Math.hypot(sticks[a].body.position.x, sticks[a].body.position.z) - Math.hypot(sticks[b].body.position.x, sticks[b].body.position.z))
    const i = cands[0] ?? free[0]
    const s = sticks[i], [e0, e1] = ends(s.body)
    // Vers l'extérieur du tas, le long de la baguette
    const out = Math.hypot(e1.x, e1.z) > Math.hypot(e0.x, e0.z) ? sub(e1, e0) : sub(e0, e1)
    const n = Math.hypot(out.x, out.z)
    const dir = { x: out.x / n, y: 0, z: out.z / n }
    s.mesh.position.set(s.body.position.x + dir.x * 0.35, s.body.position.y + 0.3, s.body.position.z + dir.z * 0.35)
    const yaw = Math.atan2(-dir.z, dir.x)
    s.mesh.quaternion.setFromEuler(new T.Euler(0, yaw, 0.1, 'YXZ'))
    const tip = new T.Vector3(L * 0.3, 0, 0).applyQuaternion(s.mesh.quaternion).add(s.mesh.position)
    const p = toScreen(stage, tip)
    const ar = arena.getBoundingClientRect()
    const hand = document.createElement('div')
    hand.className = 'mk-hand'
    hand.innerHTML = HAND_SVG
    hand.style.left = (p.x - ar.left - 21 / 64 * 70) + 'px'
    hand.style.top = (p.y - ar.top - 3 / 72 * 79) + 'px'
    arena.appendChild(hand)
    // La voisine qui tremble : lueur orange et petits traits de tremblement
    const nb = h.touch[i].find(j => !h.above[i].includes(j)) ?? h.touch[i][0]
    if (nb !== undefined) {
      const m = (sticks[nb].mesh.material as import('three').MeshStandardMaterial).clone()
      m.emissive.set(0xFF6A00); m.emissiveIntensity = 0.9
      sticks[nb].mesh.material = m
      const halo = new T.Mesh(geo, new T.MeshBasicMaterial({ color: 0xFF8A1E, transparent: true, opacity: 0.5, side: T.BackSide, depthWrite: false }))
      halo.scale.set(1.04, 2.5, 2.5)
      sticks[nb].mesh.add(halo)
      const c = toScreen(stage, sticks[nb].body.position)
      const ouf = document.createElement('div')
      ouf.className = 'mk-ouf'
      ouf.innerHTML = `<svg viewBox="0 0 64 64"><g fill="none" stroke="#FF6A00" stroke-width="6" stroke-linecap="round"><path d="M14 18q-6 14 0 28"/><path d="M50 18q6 14 0 28"/><path d="M5 12q-8 20 0 40"/><path d="M59 12q8 20 0 40"/></g></svg>`
      ouf.style.left = (c.x - ar.left - 48) + "px"; ouf.style.top = (c.y - ar.top - 48) + "px"
      arena.appendChild(ouf)
    }
    // Trois baguettes déjà dans le pot
    const potK: Kind[] = ['bleu', 'rouge', 'vert']
    potK.forEach((k, j) => {
      const m = new T.Mesh(geo, matOf(k))
      m.castShadow = true
      m.position.set(pot.position.x + (j - 1) * 0.015, 0.02 + R, pot.position.z + (j - 1) * 0.07)
      m.rotation.set(0, (j - 1) * 0.02, 0)
      scene.add(m)
    })
  }

  /* La vue « mesure » : chaque baguette tirée en vraie physique, ce qui bouge autour */
  function mesure(h: ReturnType<typeof heap>, free: number[]) {
    const snap = sticks.map(s => ({ p: s.body.position.clone(), q: s.body.quaternion.clone(), e: ends(s.body) }))
    const restore = () => sticks.forEach((s, i) => {
      s.body.position.copy(snap[i].p); s.body.quaternion.copy(snap[i].q)
      s.body.velocity.setZero(); s.body.angularVelocity.setZero(); s.body.sleep()
    })
    const hand = new CANNON.Body({ mass: 0, type: CANNON.Body.KINEMATIC })
    world.addBody(hand)
    const buried = sticks.map((_, i) => i).filter(i => h.above[i].length > 0).slice(0, 5)
    const res: unknown[] = []
    const dragMs: number[] = []
    for (const i of [...free, ...buried]) {
      restore()
      const s = sticks[i], [e0, e1] = ends(s.body)
      const outward = Math.hypot(e1.x, e1.z) > Math.hypot(e0.x, e0.z)
      const far_ = outward ? e1 : e0, near = outward ? e0 : e1
      const grab = lerp(near, far_, 0.6)
      const dir = sub(far_, near); const dn = Math.hypot(dir.x, dir.z); dir.x /= dn; dir.z /= dn
      // Seules ses voisines bougent : le reste du tas est figé pendant la prise
      sticks.forEach((o, j) => { if (j !== i && !h.touch[i].includes(j)) freeze(o.body) })
      s.body.fixedRotation = true; inertia(s.body); s.body.wakeUp()
      const piv = s.body.pointToLocalFrame(new CANNON.Vec3(grab.x, grab.y, grab.z))
      hand.position.set(grab.x, grab.y, grab.z)
      const c = new CANNON.PointToPointConstraint(s.body, piv, hand, new CANNON.Vec3(0, 0, 0), 8)
      world.addConstraint(c)
      let maxD = 0, who = -1
      // Soulevée d'abord (0,3 s), puis emmenée hors du tas (0,8 s)
      for (let t = 0; t < 1.4; t += STEP) {
        const lift = Math.min(1, t / 0.3) * 0.25
        const k = Math.min(1, Math.max(0, (t - 0.3) / 0.8))
        hand.position.set(grab.x + dir.x * 1.3 * k, grab.y + lift, grab.z + dir.z * 1.3 * k)
        const t0 = performance.now()
        world.step(STEP)
        dragMs.push(performance.now() - t0)
        sticks.forEach((o, j) => {
          if (j === i) return
          const [a, b] = ends(o.body)
          const d = Math.max(dist(a, snap[j].e[0]), dist(b, snap[j].e[1]))
          if (d > maxD) { maxD = d; who = j }
        })
      }
      world.removeConstraint(c)
      s.body.fixedRotation = false; inertia(s.body)
      sticks.forEach(o => { if (o.body.type === KIN) { o.body.type = DYN; o.body.updateSolveMassProperties() } })
      res.push({ i, libre: free.includes(i), dessus: h.above[i].length, bouge: +maxD.toFixed(3), qui: who })
    }
    restore()
    W_.__mesure = { tirages: res, pas: stats(dragMs) }
  }

  stage.start(dt => {
    if (settledAt < 0) {
      step(dt, () => {
        // Après le jet, le repos : un amorti fort, jusqu'au sommeil
        if (simT >= 1.2) damp(0.6, 0.9)
        const t0 = performance.now()
        world.step(STEP)
        stepMs.push(performance.now() - t0)
        simT += STEP
      })
      sync()
      if ((simT > 1.2 && asleep()) || simT > 6) {
        settledAt = simT
        sticks.forEach(s => { s.body.velocity.setZero(); s.body.angularVelocity.setZero(); s.body.sleep() })
        damp(0.4, 0.8)
        onSettled()
      }
    }
  })
}

main().catch(e => { console.error(e); (window as unknown as Record<string, unknown>).__erreur = String(e) })
