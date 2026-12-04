/* @version 2026-12-03 23:22 */
import type { GameContext, GameDef } from '../core/types'
import { createStage, loader, woodTex, type Stage, type T3 } from '../core/three3d'
import { particles, toScreen, type Particles } from '../core/scene3d'
import { critterKit, type Critter, type CritterKind, type CritterKit } from '../core/critters'
import { sfx, preloadSfx, cry, preloadCries, CRY, type AnimalVoice } from '../core/sfx'
import { tone } from '../core/audio'
import { confetti } from '../core/fx'
import { recall, type Item, type Recall } from '../core/facts'
import { visible, handNow, type HandMove } from '../core/hand'
import {
  ROUNDS, cutChoices, fractionSpeech, isEqualFraction, neededSlices, poolFor, starsFor,
  type FractionQ
} from '../core/fractions'

/* 🍰 LE GOÛTER À PARTAGER (Apprendre, vraie 3D) — pique-nique dans le pré de la
   ferme : une vraie table nappée vichy, les animaux 3D autour avec leurs
   assiettes, et un vrai mets 3D (tarte aux fraises, pizza ou tablette de
   chocolat) qu'on tranche au couteau 3D puis qu'on sert au doigt (tap ou
   glissé) !
   - Fleur (6 ans) : partage équitable (2 ou 4 amis) + premières fractions.
   - Éclair (7–8 ans) : partages en 3, 4 ou 6 + fractions (tiers, quarts,
     sixièmes, huitièmes).
   - Flamme (8 ans+) : fractions équivalentes (servir 1/2 sur 6 ou 8 parts,
     2/3 sur 6, 3/4 sur 8…).
   - Apprendre : aucune sanction, suivi adaptatif `recall('gouter')`, voix
     uniquement sur la fraction prononcée (« trois quarts »). */

type Group = import('three').Group
type Mesh = import('three').Mesh
type V3 = import('three').Vector3
type Mat = import('three').MeshStandardMaterial
type Geo = import('three').BufferGeometry

const GUESTS: CritterKind[] = ['rabbit', 'cat', 'sheep', 'chick', 'dog', 'pig', 'duck', 'cow']
const PLATE_COLORS = [0xFF6B81, 0x4FB8E7, 0x5EC97B, 0xFFD43B, 0xB197FC, 0xFFA94D]

interface FoodMats {
  tarteCrust: Mat
  pizzaCrust: Mat
  tarteTop: Mat
  pizzaTop: Mat
  tarteRim: Mat
  pizzaRim: Mat
  berry: Mat
  leaf: Mat
  sauce: Mat
  pep: Mat
  basil: Mat
  chocoBase: Mat
  chocoTop: Mat
  plateWhite: Mat
  plateRims: Mat[]
  ringGold: import('three').MeshBasicMaterial
  berryGeo: Geo
  leafGeo: Geo
  pepGeo: Geo
  basGeo: Geo
}

interface Slice3D {
  idx: number
  obj: Group
  /** Position de repos sur le plat (dans le repère monde) et rotation. */
  homePos: V3
  homeRotY: number
  /** Où se trouve la part : -1 = sur le plat, >= 0 = index d'assiette. */
  plate: number
  /** Position cible actuelle (animation lisse). */
  curPos: V3
  targetPos: V3
  targetRotY: number
  /** Échelle actuelle / cible (ajustée à la taille de l'assiette). */
  curScale: number
  targetScale: number
  /** Vol en arc parabolique (0..1, 1 = arrivé). */
  flyT: number
  flyFrom: V3
  flyArc: number
  /** Écart d'ouverture après la coupe. */
  popT: number
}

interface Guest3D {
  critter: Critter
  platePos: V3
  plateMesh: Group
  ring: Mesh
  baseY: number
  happyT: number
  shakeT: number
  phase: number
}

interface KnifeAnim {
  t: number
  ang: number
  active: boolean
}

interface State {
  ctx: GameContext
  root: HTMLElement
  stage: Stage
  T: T3
  RB: typeof import('three/examples/jsm/geometries/RoundedBoxGeometry.js')
  mats: FoodMats
  fx: Particles
  kit: CritterKit
  mem: Recall
  items: Item<FractionQ>[]
  round: number
  misses: number
  q: FractionQ
  phase: 'cut' | 'serve' | 'celebrate' | 'done'
  cuts: number
  platterPos: V3
  platter: Group
  foodGroup: Group
  guestsGroup: Group
  knife: Group
  knifeAnim: KnifeAnim
  slices: Slice3D[]
  guests: Guest3D[]
  roundTrash: { dispose(): void }[]
  foodTrash: { dispose(): void }[]
  ray: import('three').Raycaster
  /** Glissé d'une part en cours ou tracé de couteau. */
  drag:
    | { kind: 'slice'; pid: number; slice: Slice3D; x0: number; y0: number; moved: number }
    | { kind: 'cut'; pid: number; pts: { x: number; y: number }[] }
    | null
  trailEl: SVGPolylineElement
  time: number
  running: boolean
  celebrateT: number
}

let me_: State | null = null

/* ---------- Textures procédurales chaleureuses ---------- */

function ginghamTex(T: T3) {
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const g = c.getContext('2d')!
  g.fillStyle = '#FFF7EB'
  g.fillRect(0, 0, 512, 512)
  const step = 64
  g.fillStyle = 'rgba(224, 92, 92, 0.34)'
  for (let x = 0; x < 512; x += step * 2) g.fillRect(x, 0, step, 512)
  for (let y = 0; y < 512; y += step * 2) g.fillRect(0, y, 512, step)
  // Fines rayures tissées
  g.strokeStyle = 'rgba(255,255,255,0.28)'
  g.lineWidth = 2
  for (let i = 0; i < 512; i += 16) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke()
    g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke()
  }
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.repeat.set(2.4, 1.5)
  return t
}

function meadowTex(T: T3) {
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(256, 256, 40, 256, 256, 260)
  grad.addColorStop(0, '#85C462')
  grad.addColorStop(1, '#68A84B')
  g.fillStyle = grad
  g.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 320; i++) {
    g.fillStyle = i % 2 ? 'rgba(92,150,62,0.22)' : 'rgba(170,222,120,0.2)'
    g.beginPath()
    g.arc(Math.random() * 512, Math.random() * 512, 6 + Math.random() * 18, 0, Math.PI * 2)
    g.fill()
  }
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  return t
}

/* ---------- Matériaux & géométries partagés (créés 1 fois au montage, zéro recompilation WebGL) ---------- */

function makeFoodMats(T: T3, stage: Stage): FoodMats {
  const keep = <X extends { dispose(): void }>(x: X) => stage.keep(x)
  return {
    tarteCrust: keep(new T.MeshStandardMaterial({ color: 0xD99A4E, roughness: 0.68 })),
    pizzaCrust: keep(new T.MeshStandardMaterial({ color: 0xD89E54, roughness: 0.68 })),
    tarteTop: keep(new T.MeshStandardMaterial({ color: 0xFFF4D6, roughness: 0.36 })),
    pizzaTop: keep(new T.MeshStandardMaterial({ color: 0xF5C242, roughness: 0.42 })),
    tarteRim: keep(new T.MeshStandardMaterial({ color: 0xC6833A, roughness: 0.7 })),
    pizzaRim: keep(new T.MeshStandardMaterial({ color: 0xCC8B3E, roughness: 0.7 })),
    berry: keep(new T.MeshStandardMaterial({ color: 0xD62642, roughness: 0.22, metalness: 0.04 })),
    leaf: keep(new T.MeshStandardMaterial({ color: 0x3A9C44, roughness: 0.6 })),
    sauce: keep(new T.MeshStandardMaterial({ color: 0xC83226, roughness: 0.55 })),
    pep: keep(new T.MeshStandardMaterial({ color: 0xB82D22, roughness: 0.48 })),
    basil: keep(new T.MeshStandardMaterial({ color: 0x2F8A3A, roughness: 0.55 })),
    chocoBase: keep(new T.MeshStandardMaterial({ color: 0x5C331C, roughness: 0.28, metalness: 0.06 })),
    chocoTop: keep(new T.MeshStandardMaterial({ color: 0x6E3E22, roughness: 0.24, metalness: 0.08 })),
    plateWhite: keep(new T.MeshStandardMaterial({ color: 0xFFFDF8, roughness: 0.25, metalness: 0.04 })),
    plateRims: PLATE_COLORS.map(c => keep(new T.MeshStandardMaterial({ color: c, roughness: 0.35, metalness: 0.2 }))),
    ringGold: keep(new T.MeshBasicMaterial({ color: 0xFFD43B, transparent: true, opacity: 0.85 })),
    berryGeo: keep(new T.SphereGeometry(0.185, 12, 10)),
    leafGeo: keep(new T.SphereGeometry(0.08, 8, 6)),
    pepGeo: keep(new T.CylinderGeometry(0.18, 0.18, 0.04, 12)),
    basGeo: keep(new T.SphereGeometry(0.12, 8, 6))
  }
}

/* ---------- Construction des objets 3D ---------- */

function buildPlate3D(T: T3, mats: FoodMats, radius: number, colorIdx: number): { g: Group; ring: Mesh; trash: { dispose(): void }[] } {
  const g = new T.Group()
  const trash: { dispose(): void }[] = []
  const prof = [
    new T.Vector2(0, 0),
    new T.Vector2(radius * 0.72, 0),
    new T.Vector2(radius * 0.96, 0.09),
    new T.Vector2(radius, 0.12),
    new T.Vector2(radius * 0.92, 0.13),
    new T.Vector2(radius * 0.68, 0.045),
    new T.Vector2(0, 0.045)
  ]
  const geo = new T.LatheGeometry(prof, 28)
  const dish = new T.Mesh(geo, mats.plateWhite)
  dish.castShadow = true
  dish.receiveShadow = true
  g.add(dish)
  const rimGeo = new T.TorusGeometry(radius * 0.94, 0.028, 8, 32)
  rimGeo.rotateX(Math.PI / 2)
  const rim = new T.Mesh(rimGeo, mats.plateRims[colorIdx % mats.plateRims.length])
  rim.position.y = 0.12
  g.add(rim)
  // Anneau lumineux doré quand l'assiette appelle une part
  const ringGeo = new T.TorusGeometry(radius + 0.14, 0.052, 8, 36)
  ringGeo.rotateX(Math.PI / 2)
  const ring = new T.Mesh(ringGeo, mats.ringGold)
  ring.position.y = 0.04
  g.add(ring)
  trash.push(geo, rimGeo, ringGeo)
  return { g, ring, trash }
}

function buildKnife3D(T: T3): Group {
  const g = new T.Group()
  const blade = new T.Mesh(
    new T.BoxGeometry(0.05, 0.22, 1.55),
    new T.MeshStandardMaterial({ color: 0xE6EEF5, metalness: 0.85, roughness: 0.18 })
  )
  blade.position.set(0, 0, 0.55)
  blade.castShadow = true
  const handle = new T.Mesh(
    new T.CapsuleGeometry(0.085, 0.72, 6, 12),
    new T.MeshStandardMaterial({ color: 0x8F4D28, roughness: 0.55 })
  )
  handle.rotation.x = Math.PI / 2
  handle.position.set(0, 0.02, -0.58)
  handle.castShadow = true
  const guard = new T.Mesh(
    new T.CylinderGeometry(0.11, 0.11, 0.09, 14),
    new T.MeshStandardMaterial({ color: 0xE0B046, metalness: 0.75, roughness: 0.25 })
  )
  guard.rotation.x = Math.PI / 2
  guard.position.set(0, 0.01, -0.18)
  g.add(blade, handle, guard)
  g.visible = false
  return g
}

/** Crée une géométrie de secteur circulaire (part de tarte ou de pizza) centrée en (0,0,0),
    l'angle partant de `-a/2` à `+a/2` autour de l'axe +X, posée sur `y = 0`. */
function wedgeGeo(T: T3, r: number, h: number, angle: number, bevel = 0.025) {
  const sh = new T.Shape()
  const half = angle / 2
  const segs = Math.max(8, Math.round((angle / (Math.PI * 2)) * 40))
  if (angle >= Math.PI * 1.99) {
    sh.absarc(0, 0, r, 0, Math.PI * 2, false)
  } else {
    sh.moveTo(0, 0)
    for (let i = 0; i <= segs; i++) {
      const a = -half + (angle * i) / segs
      sh.lineTo(Math.cos(a) * r, Math.sin(a) * r)
    }
    sh.closePath()
  }
  const g = new T.ExtrudeGeometry(sh, {
    depth: h,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 16
  })
  g.rotateX(-Math.PI / 2)
  g.translate(0, bevel, 0)
  return g
}

function buildRoundSlice(T: T3, mats: FoodMats, food: 'tarte' | 'pizza', angle: number, whole: boolean): { g: Group; trash: { dispose(): void }[] } {
  const g = new T.Group()
  const trash: { dispose(): void }[] = []
  const R = 1.62
  const isTarte = food === 'tarte'
  const baseH = isTarte ? 0.24 : 0.14
  const crustGeo = wedgeGeo(T, R, baseH, angle, 0.03)
  const base = new T.Mesh(crustGeo, isTarte ? mats.tarteCrust : mats.pizzaCrust)
  base.castShadow = true
  base.receiveShadow = true
  g.add(base)
  trash.push(crustGeo)

  // Garniture sur le dessus (crème vanille ou fromage doré)
  const topGeo = wedgeGeo(T, R - 0.14, 0.06, angle, 0.015)
  const top = new T.Mesh(topGeo, isTarte ? mats.tarteTop : mats.pizzaTop)
  top.position.y = baseH + 0.02
  top.receiveShadow = true
  g.add(top)
  trash.push(topGeo)

  // Trottoir / bordure dorée le long de l'arc extérieur
  const rimSegs = Math.max(8, Math.round((angle / (Math.PI * 2)) * 32))
  const rimGeo = new T.TorusGeometry(R - 0.06, isTarte ? 0.11 : 0.125, 8, rimSegs, angle)
  rimGeo.rotateX(Math.PI / 2)
  rimGeo.rotateY(angle / 2)
  const rim = new T.Mesh(rimGeo, isTarte ? mats.tarteRim : mats.pizzaRim)
  rim.position.y = baseH + 0.02
  rim.castShadow = true
  g.add(rim)
  trash.push(rimGeo)

  if (isTarte) {
    // Vraies fraises 3D dodues rouges lustrées avec collerette de feuilles vertes au sommet
    const count = whole ? 8 : angle > 1.8 ? 3 : angle > 1.1 ? 2 : 1
    for (let k = 0; k < count; k++) {
      const a = whole
        ? (k / count) * Math.PI * 2
        : count === 1 ? 0 : (-0.28 + (0.56 * k) / (count - 1)) * angle
      const rad = whole ? (k % 2 ? 1.04 : 0.62) : (count === 1 ? 0.92 : 0.72 + (k % 2) * 0.42)
      const st = new T.Group()
      const b = new T.Mesh(mats.berryGeo, mats.berry)
      b.scale.set(1.05, 0.85, 0.95)
      b.position.y = 0.11
      b.castShadow = true
      st.add(b)
      for (let f = 0; f < 4; f++) {
        const fa = (f / 4) * Math.PI * 2
        const lf = new T.Mesh(mats.leafGeo, mats.leaf)
        lf.scale.set(1.2, 0.28, 0.65)
        lf.position.set(Math.cos(fa) * 0.09, 0.23, Math.sin(fa) * 0.09)
        lf.rotation.y = -fa
        st.add(lf)
      }
      st.position.set(Math.cos(a) * rad, baseH + 0.06, -Math.sin(a) * rad)
      st.rotation.z = (k % 2 ? 1 : -1) * 0.16
      g.add(st)
    }
  } else {
    // Sauce tomate visible sous le fromage + rondelles de chorizo et feuilles de basilic
    const sauceGeo = wedgeGeo(T, R - 0.11, 0.02, angle, 0.008)
    const sauce = new T.Mesh(sauceGeo, mats.sauce)
    sauce.position.y = baseH + 0.012
    g.add(sauce)
    trash.push(sauceGeo)
    const count = whole ? 10 : angle > 1.8 ? 3 : angle > 1.1 ? 2 : 1
    for (let k = 0; k < count; k++) {
      const a = whole ? (k / count) * Math.PI * 2 : count === 1 ? 0 : (-0.26 + (0.52 * k) / (count - 1)) * angle
      const rad = whole ? (k % 2 ? 1.04 : 0.58) : (count === 1 ? 0.9 : 0.68 + (k % 2) * 0.44)
      const pep = new T.Mesh(mats.pepGeo, mats.pep)
      pep.position.set(Math.cos(a) * rad, baseH + 0.1, -Math.sin(a) * rad)
      pep.castShadow = true
      g.add(pep)
      const bas = new T.Mesh(mats.basGeo, mats.basil)
      bas.scale.set(1.2, 0.24, 0.7)
      bas.position.set(Math.cos(a + 0.16) * (rad * 0.72), baseH + 0.12, -Math.sin(a + 0.16) * (rad * 0.72))
      bas.rotation.y = k * 1.1
      g.add(bas)
    }
  }
  return { g, trash }
}

function buildChocoTile(
  T: T3,
  RB: typeof import('three/examples/jsm/geometries/RoundedBoxGeometry.js'),
  mats: FoodMats,
  w: number,
  d: number
): { g: Group; trash: { dispose(): void }[] } {
  const g = new T.Group()
  const trash: { dispose(): void }[] = []
  const baseGeo = new RB.RoundedBoxGeometry(w, 0.22, d, 2, 0.04)
  const base = new T.Mesh(baseGeo, mats.chocoBase)
  base.position.y = 0.11
  base.castShadow = true
  base.receiveShadow = true
  g.add(base)
  const capGeo = new RB.RoundedBoxGeometry(w * 0.74, 0.09, d * 0.74, 2, 0.025)
  const cap = new T.Mesh(capGeo, mats.chocoTop)
  cap.position.y = 0.23
  cap.castShadow = true
  g.add(cap)
  trash.push(baseGeo, capGeo)
  return { g, trash }
}

/* ---------- Bouton visuel de découpe (camembert SVG) ---------- */
function pieIcon(n: number): string {
  const lines = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2
    return `<line x1="24" y1="24" x2="${(24 + Math.cos(a) * 18).toFixed(1)}" y2="${(24 + Math.sin(a) * 18).toFixed(1)}" stroke="#FFFDF8" stroke-width="2.6"/>`
  }).join('')
  return `<svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true"><circle cx="24" cy="24" r="18" fill="#F09A43" stroke="#9C5618" stroke-width="2.5"/>${lines}<circle cx="24" cy="24" r="2.6" fill="#FFFDF8"/></svg>`
}

const CHECK_ICON = '<svg viewBox="0 0 48 48" width="38" height="38" aria-hidden="true"><path d="m12 24.5 8 8L36 16" fill="none" stroke="#fff" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
const VOICE_ICON = '<svg viewBox="0 0 48 48" width="24" height="24" aria-hidden="true"><path d="M11 19h7l9-7v24l-9-7h-7z" fill="#45362A"/><path d="M32 18c2.6 2.6 2.6 9.4 0 12M36 13c5 5 5 17 0 22" fill="none" stroke="#45362A" stroke-width="3.2" stroke-linecap="round"/></svg>'

/* ---------- Mise en place d'une manche ---------- */

function clearFood(me: State) {
  while (me.foodGroup.children.length) me.foodGroup.remove(me.foodGroup.children[0])
  for (const d of me.foodTrash) d.dispose()
  me.foodTrash = []
  me.slices = []
}

function clearRound(me: State) {
  clearFood(me)
  while (me.guestsGroup.children.length) me.guestsGroup.remove(me.guestsGroup.children[0])
  for (const d of me.roundTrash) d.dispose()
  me.roundTrash = []
  me.guests = []
  me.drag = null
  me.trailEl.setAttribute('points', '')
}

function buildFoodSlices(me: State, count: number, spread = false) {
  const { T, RB, mats, q } = me
  clearFood(me)

  const cx = me.platterPos.x, cz = me.platterPos.z
  const baseY = 0.14

  if (q.food === 'chocolat') {
    const cols = count <= 1 ? 1 : count <= 3 ? count : count === 4 ? 2 : count === 6 ? 3 : 4
    const rows = count <= 3 ? 1 : 2
    const totalW = 2.8, totalD = rows === 1 ? 1.55 : 1.95
    const gap = count > 1 ? 0.11 : 0
    const tileW = (totalW - gap * (cols - 1)) / cols
    const tileD = (totalD - gap * (rows - 1)) / rows
    let idx = 0
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (idx >= count) break
        const { g, trash } = buildChocoTile(T, RB, mats, tileW, tileD)
        me.foodTrash.push(...trash)
        const ox = (c - (cols - 1) / 2) * (tileW + gap)
        const oz = (r - (rows - 1) / 2) * (tileD + gap)
        const home = new T.Vector3(cx + ox, baseY, cz + oz)
        g.position.copy(home)
        me.foodGroup.add(g)
        me.slices.push({
          idx, obj: g, homePos: home.clone(), homeRotY: 0, plate: -1,
          curPos: home.clone(), targetPos: home.clone(), targetRotY: 0,
          curScale: 1, targetScale: 1,
          flyT: 1, flyFrom: home.clone(), flyArc: 0, popT: spread ? 1 : 0
        })
        idx++
      }
    }
    return
  }

  const n = Math.max(1, count)
  const step = (Math.PI * 2) / n
  const explode = n > 1 ? 0.12 : 0
  for (let i = 0; i < n; i++) {
    const { g, trash } = buildRoundSlice(T, mats, q.food, step, n === 1)
    me.foodTrash.push(...trash)
    const ang = -Math.PI / 2 + step * (i + 0.5)
    const dx = Math.cos(ang) * explode, dz = -Math.sin(ang) * explode
    const home = new T.Vector3(cx + dx, baseY, cz + dz)
    g.position.copy(home)
    g.rotation.y = ang
    me.foodGroup.add(g)
    me.slices.push({
      idx: i, obj: g, homePos: home.clone(), homeRotY: ang, plate: -1,
      curPos: home.clone(), targetPos: home.clone(), targetRotY: ang,
      curScale: 1, targetScale: 1,
      flyT: 1, flyFrom: home.clone(), flyArc: 0, popT: spread ? 1 : 0
    })
  }
}

function updateHud(me: State) {
  const { root, q } = me
  const dots = root.querySelector<HTMLElement>('#gtDots')
  if (dots) {
    dots.innerHTML = Array.from({ length: ROUNDS }, (_, i) =>
      `<i class="${i < me.round ? 'on' : i === me.round ? 'cur' : ''}"></i>`).join('')
  }
  const cutsBar = root.querySelector<HTMLElement>('#gtCuts')
  const serveBtn = root.querySelector<HTMLButtonElement>('#gtServe')
  const card = root.querySelector<HTMLElement>('#gtFracCard')
  const eq = root.querySelector<HTMLElement>('#gtEq')
  const picked = me.slices.filter(s => s.plate >= 0).length

  if (cutsBar) {
    cutsBar.hidden = me.phase !== 'cut'
    if (me.phase === 'cut') {
      const choices = cutChoices(q.den)
      cutsBar.innerHTML = choices.map(n =>
        `<button class="gt-cut3d${me.cuts === n ? ' sel' : ''}" data-n="${n}" aria-label="Couper en ${n}">${pieIcon(n)}<b>${n}</b></button>`
      ).join('')
    }
  }
  if (card) {
    if (q.kind === 'partage') {
      card.hidden = true
    } else {
      card.hidden = false
      const numEl = card.querySelector<HTMLElement>('.gt-fnum')!
      const denEl = card.querySelector<HTMLElement>('.gt-fden')!
      const progEl = card.querySelector<HTMLElement>('.gt-fprog')!
      numEl.textContent = String(q.num)
      denEl.textContent = String(q.den)
      progEl.textContent = `${picked}/${q.cuts}`
    }
  }
  if (serveBtn) {
    const show = q.kind !== 'partage' && me.phase === 'serve'
    serveBtn.hidden = !show
    serveBtn.disabled = picked === 0
  }
  if (eq && me.phase !== 'celebrate') eq.hidden = true
  // Anneaux lumineux sur les assiettes qui attendent une part
  me.guests.forEach((g, idx) => {
    const has = me.slices.some(s => s.plate === idx)
    g.ring.visible = me.phase === 'serve' && (q.kind === 'partage' ? !has : true)
  })
}

function positionPlatterAndGuests(me: State) {
  const { T, mats, q } = me
  const isPartage = q.kind === 'partage'
  me.platterPos.set(isPartage ? 0 : -1.95, 0, isPartage ? 1.24 : 0.62)
  me.platter.position.set(me.platterPos.x, 0.02, me.platterPos.z)

  const count = isPartage ? q.den : 1
  const offset = (me.round * 3) % GUESTS.length

  for (let i = 0; i < count; i++) {
    const kind = GUESTS[(offset + i) % GUESTS.length]
    let gx: number, gz: number, px: number, pz: number, plateR: number, cSize: number
    if (isPartage) {
      // Animaux installés proprement DERRIÈRE le bord arrière de la table (z <= -2.28, bord table = -1.75)
      const rx = count >= 6 ? 4.35 : count >= 4 ? 3.85 : 2.95
      const t = count === 1 ? 0.5 : i / (count - 1)
      const arc = Math.sin(t * Math.PI)
      gx = (t * 2 - 1) * rx
      gz = -2.28 - arc * (count >= 6 ? 0.42 : 0.28)
      px = gx * 0.88
      pz = -0.96 - arc * 0.18
      plateR = count >= 6 ? 0.6 : 0.78
      cSize = count >= 6 ? 1.18 : 1.42
    } else {
      gx = 1.95
      gz = -2.35
      px = 1.95
      pz = 0.62
      plateR = 1.72
      cSize = 1.62
    }
    const crit = me.kit.make(kind, cSize)
    const baseY = -0.2
    crit.obj.position.set(gx, baseY, gz)
    crit.obj.lookAt(me.platterPos.x * 0.35, baseY, me.platterPos.z)
    me.guestsGroup.add(crit.obj)

    const { g: plateMesh, ring, trash } = buildPlate3D(T, mats, plateR, i)
    me.roundTrash.push(...trash)
    plateMesh.position.set(px, 0.01, pz)
    me.guestsGroup.add(plateMesh)

    me.guests.push({
      critter: crit,
      platePos: new T.Vector3(px, 0.14, pz),
      plateMesh,
      ring,
      baseY,
      happyT: 0,
      shakeT: 0,
      phase: i * 1.1
    })
  }
}

function startRound(me: State) {
  clearRound(me)
  me.q = me.items[me.round].fact
  positionPlatterAndGuests(me)
  if (me.q.kind === 'partage') {
    me.phase = 'cut'
    me.cuts = 1
    buildFoodSlices(me, 1, false)
  } else {
    me.phase = 'serve'
    me.cuts = me.q.cuts
    buildFoodSlices(me, me.q.cuts, true)
    me.ctx.after(300, () => {
      if (me_ === me && me.running) me.ctx.say(fractionSpeech(me.q.num, me.q.den))
    })
  }
  updateHud(me)
  handNow()
}

/* ---------- Actions : découper, servir, valider ---------- */

/** Prochaine étape naturelle quand l'enfant tranche au doigt : 1 → 2 → 4 → 6 (sans jamais dépasser `den`). */
function nextSlashCuts(cur: number, den: number): number {
  if (cur < 2) return Math.min(2, den)
  if (cur * 2 <= den) return cur * 2
  if (cur + 2 <= den) return cur + 2
  return den
}

function applyCut(me: State, targetCuts: number, slashAngle = 0, fromSlash = false) {
  if (me.phase !== 'cut') return
  me.cuts = targetCuts
  me.knifeAnim = { t: 0, ang: slashAngle, active: true }
  me.knife.visible = true
  buildFoodSlices(me, targetCuts, true)
  sfx(me.q.food === 'chocolat' ? 'tick' : 'drop', { vol: 0.65, rate: 1.05 })
  me.fx.burst(
    { x: me.platterPos.x, y: 0.45, z: me.platterPos.z },
    { count: 16, color: [0xFFF3C4, 0xFFD43B, 0xF5A962], speed: 2.6, spread: 1, life: 0.6, size: 0.09, gravity: 7 }
  )

  if (targetCuts === me.q.den) {
    // Bon nombre de parts : les animaux sautillent et appellent !
    me.phase = 'serve'
    tone(587, 0.14, 'triangle', 0.1)
    tone(784, 0.2, 'triangle', 0.1, 0.1)
    me.guests.forEach(g => { g.happyT = 0.65 })
    handNow()
  } else if (fromSlash && targetCuts < me.q.den) {
    // Coupe intermédiaire au doigt (ex. moitié avant quarts) : on encourage sans pénalité !
    tone(440 + targetCuts * 45, 0.12, 'triangle', 0.08)
  } else {
    // Bouton au mauvais nombre de parts : les amis secouent gentiment la tête, on peut recouper tout de suite
    if (!fromSlash) me.misses++
    me.guests.forEach(g => { g.shakeT = 0.55 })
    tone(330, 0.14, 'sine', 0.08)
  }
  updateHud(me)
}

function sendSliceToPlate(me: State, sl: Slice3D, plateIdx: number) {
  const { q } = me
  sl.plate = plateIdx
  sl.flyFrom.copy(sl.curPos)
  sl.flyT = 0
  sl.flyArc = 1.25
  if (plateIdx < 0) {
    sl.targetPos.copy(sl.homePos)
    sl.targetRotY = sl.homeRotY
    sl.targetScale = 1
    sfx('pluck', { vol: 0.45, rate: 0.9 })
    updateHud(me)
    return
  }
  const guest = me.guests[plateIdx]
  if (q.kind === 'partage') {
    // Part réduite à la taille de l'assiette et centrée dedans (ne déborde plus chez les voisins)
    const sc = q.food === 'chocolat'
      ? (me.guests.length >= 6 ? 0.66 : 0.78)
      : (me.guests.length >= 6 ? 0.46 : 0.56)
    sl.targetScale = sc
    const back = q.food === 'chocolat' ? 0 : 1.62 * 0.52 * sc
    const ang = sl.homeRotY
    sl.targetPos.set(
      guest.platePos.x - Math.cos(ang) * back,
      guest.platePos.y + 0.03,
      guest.platePos.z + Math.sin(ang) * back
    )
    sl.targetRotY = ang
  } else {
    // Mode fraction : les parts se rangent ensemble dans la grande assiette dorée (même rayon → fraction lisible !)
    const inPlate = me.slices.filter(s => s.plate === plateIdx)
    const slot = inPlate.indexOf(sl)
    if (q.food === 'chocolat') {
      const sc = 0.82
      sl.targetScale = sc
      const cols = q.cuts <= 3 ? q.cuts : q.cuts === 4 ? 2 : q.cuts === 6 ? 3 : 4
      const rows = q.cuts <= 3 ? 1 : 2
      const cellW = (2.8 / cols) * sc
      const cellD = ((rows === 1 ? 1.55 : 1.95) / rows) * sc
      const r = Math.floor(slot / cols), c = slot % cols
      sl.targetPos.set(
        guest.platePos.x + (c - (cols - 1) / 2) * cellW,
        guest.platePos.y + 0.03,
        guest.platePos.z + (r - (rows - 1) / 2) * cellD
      )
      sl.targetRotY = 0
    } else {
      const sc = 0.9
      sl.targetScale = sc
      const step = (Math.PI * 2) / q.cuts
      const ang = -Math.PI / 2 + step * (slot + 0.5)
      sl.targetPos.set(
        guest.platePos.x + Math.cos(ang) * 0.06,
        guest.platePos.y + 0.03,
        guest.platePos.z - Math.sin(ang) * 0.06
      )
      sl.targetRotY = ang
    }
  }
  guest.happyT = 0.55
  sfx('pluck', { vol: 0.55, rate: 1.15 + Math.min(0.4, me.slices.filter(s => s.plate >= 0).length * 0.06) })
  me.fx.burst(
    { x: guest.platePos.x, y: 0.35, z: guest.platePos.z },
    { count: 10, color: [0xFFD43B, 0xFFF7DA, 0xFF9E7A], speed: 2.0, spread: 0.9, life: 0.55, size: 0.08, gravity: 5 }
  )
  updateHud(me)

  if (q.kind === 'partage' && me.guests.every((_, idx) => me.slices.some(s => s.plate === idx))) {
    celebrateRound(me)
  }
}

function validateServe(me: State) {
  if (me.phase !== 'serve' || me.q.kind === 'partage') return
  const picked = me.slices.filter(s => s.plate >= 0).length
  if (isEqualFraction(picked, me.q.cuts, me.q.num, me.q.den)) {
    celebrateRound(me)
  } else {
    me.misses++
    me.mem.note(me.items[me.round], false)
    me.guests[0].shakeT = 0.65
    tone(310, 0.16, 'sine', 0.09)
    const card = me.root.querySelector<HTMLElement>('#gtFracCard')
    if (card) { card.classList.remove('gt-nudge'); void card.offsetWidth; card.classList.add('gt-nudge') }
  }
}

function celebrateRound(me: State) {
  me.phase = 'celebrate'
  me.celebrateT = 0
  me.mem.note(me.items[me.round], true)
  sfx('confirm', { vol: 0.72 })
  ;[523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, 'triangle', 0.08, i * 0.08))
  me.guests.forEach((g, i) => {
    g.happyT = 1.6
    me.fx.burst(
      { x: g.platePos.x, y: 0.5, z: g.platePos.z },
      { count: 22, color: [0xFFD43B, 0xFF6B81, 0x5EC97B, 0x4FB8E7], speed: 3.4, spread: 1, life: 0.9, size: 0.1, gravity: 5 }
    )
    if (i < 2) {
      const v = CRY[g.critter.kind]
      if (v) me.ctx.after(i * 180, () => { if (me_ === me && me.running) cry(v, { vol: 0.55 }) })
    }
  })
  if (me.q.kind === 'equiv') {
    const eq = me.root.querySelector<HTMLElement>('#gtEq')
    if (eq) {
      eq.textContent = `${neededSlices(me.q)}/${me.q.cuts} = ${me.q.num}/${me.q.den} !`
      eq.hidden = false
    }
  }
  updateHud(me)
  me.ctx.after(1550, () => {
    if (me_ !== me || !me.running) return
    me.round++
    if (me.round >= ROUNDS) {
      me.phase = 'done'
      confetti()
      me.ctx.finish({
        title: 'Quel délicieux goûter !',
        msg: 'Tout le monde a eu sa juste part !',
        stars: starsFor(me.misses)
      })
    } else {
      startRound(me)
    }
  })
}

/* ---------- Projection / Picking ultra tolérant ---------- */

function floorHit(me: State, clientX: number, clientY: number, yPlane = 0.25): V3 | null {
  const { T, stage } = me
  const r = stage.renderer.domElement.getBoundingClientRect()
  const ndc = new T.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1)
  me.ray.setFromCamera(ndc, stage.camera)
  const out = new T.Vector3()
  return me.ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -yPlane), out) ? out : null
}

function pickSliceAt(me: State, clientX: number, clientY: number): Slice3D | null {
  const { T, stage } = me
  const r = stage.renderer.domElement.getBoundingClientRect()
  const ndc = new T.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1)
  me.ray.setFromCamera(ndc, stage.camera)
  const hits = me.ray.intersectObjects(me.slices.map(s => s.obj), true)
  if (hits.length) {
    const hitObj = hits[0].object
    const found = me.slices.find(s => {
      for (let x: import('three').Object3D | null = hitObj; x; x = x.parent) if (x === s.obj) return true
      return false
    })
    if (found) return found
  }
  // Filet tolérant : la part la plus proche du point touché sur la table
  const p = floorHit(me, clientX, clientY, 0.25)
  if (!p) return null
  let best: Slice3D | null = null, bestD = 1.15
  for (const s of me.slices) {
    const center = s.obj.position.clone()
    if (me.q.food !== 'chocolat') {
      center.x += Math.cos(s.obj.rotation.y) * 0.78 * s.curScale
      center.z -= Math.sin(s.obj.rotation.y) * 0.78 * s.curScale
    }
    const d = Math.hypot(center.x - p.x, center.z - p.z)
    if (d < bestD) { bestD = d; best = s }
  }
  return best
}

/* ---------- Boucle d'animation ---------- */

function step(me: State, dt: number) {
  me.time += dt
  if (me.phase === 'celebrate') me.celebrateT += dt

  // Animaux : clignement des yeux, respiration, sauts de joie ou petit non de la tête
  for (const g of me.guests) {
    me.kit.blink(g.critter, dt)
    const breathe = Math.sin(me.time * 2.4 + g.phase) * 0.025
    let jump = 0
    if (g.happyT > 0) {
      g.happyT = Math.max(0, g.happyT - dt)
      jump = Math.abs(Math.sin(g.happyT * Math.PI * 3.5)) * 0.34
    }
    g.critter.obj.position.y = g.baseY + breathe + jump
    if (g.shakeT > 0) {
      g.shakeT = Math.max(0, g.shakeT - dt)
      g.critter.obj.rotation.z = Math.sin(g.shakeT * 26) * 0.16
    } else {
      g.critter.obj.rotation.z *= Math.max(0, 1 - dt * 12)
    }
    if (g.ring.visible) {
      const pulse = 1 + Math.sin(me.time * 5.2 + g.phase) * 0.07
      g.ring.scale.setScalar(pulse)
    }
  }

  // Couteau 3D qui tranche
  if (me.knifeAnim.active) {
    me.knifeAnim.t += dt / 0.26
    const u = Math.min(1, me.knifeAnim.t)
    const swing = Math.sin(u * Math.PI)
    me.knife.position.set(
      me.platterPos.x + Math.cos(me.knifeAnim.ang) * (u - 0.5) * 1.4,
      0.35 + (1 - swing) * 1.35,
      me.platterPos.z + Math.sin(me.knifeAnim.ang) * (u - 0.5) * 1.4
    )
    me.knife.rotation.set(0.35 * (1 - swing), -me.knifeAnim.ang + Math.PI / 2, 0)
    if (me.knifeAnim.t >= 1) { me.knifeAnim.active = false; me.knife.visible = false }
  }

  // Parts 3D : vol en parabole, écartement après découpe, échelle adaptée à l'assiette
  const dragged = me.drag?.kind === 'slice' ? me.drag.slice : null
  const eat = me.phase === 'celebrate' ? Math.max(0.28, 1 - Math.max(0, me.celebrateT - 0.25) * 0.62) : 1
  for (const s of me.slices) {
    if (s === dragged) {
      s.curScale += (0.85 - s.curScale) * Math.min(1, dt * 14)
      s.obj.scale.setScalar(s.curScale)
      continue
    }
    if (s.flyT < 1) {
      s.flyT = Math.min(1, s.flyT + dt / 0.36)
      const e = s.flyT * s.flyT * (3 - 2 * s.flyT)
      s.curPos.lerpVectors(s.flyFrom, s.targetPos, e)
      s.curPos.y += Math.sin(s.flyT * Math.PI) * s.flyArc
    } else {
      s.curPos.lerp(s.targetPos, Math.min(1, dt * 14))
    }
    let popLift = 0
    if (s.popT > 0) {
      s.popT = Math.max(0, s.popT - dt * 3.2)
      popLift = Math.sin(s.popT * Math.PI) * 0.22
    }
    s.obj.position.set(s.curPos.x, s.curPos.y + popLift, s.curPos.z)
    const dy = Math.atan2(Math.sin(s.targetRotY - s.obj.rotation.y), Math.cos(s.targetRotY - s.obj.rotation.y))
    s.obj.rotation.y += dy * Math.min(1, dt * 14)
    s.curScale += (s.targetScale - s.curScale) * Math.min(1, dt * 14)
    // Pendant la fête, les parts servies se font croquer doucement
    s.obj.scale.setScalar(me.phase === 'celebrate' && s.plate >= 0 ? s.curScale * eat : s.curScale)
  }

  me.fx.update(dt)
}

/* ---------- Définition du jeu ---------- */

export const gouter: GameDef = {
  id: 'gouter',
  name: 'Le Goûter',
  icon: '🥧',
  sq: 'sq-peach',
  cat: 'reflexion',
  music: 'meadow',
  subtitle: 'Coupe en parts égales et sers la bonne fraction !',
  hand: (root): HandMove | null => {
    const me = me_
    if (!me || me.phase === 'celebrate' || me.phase === 'done') return null
    if (me.phase === 'cut') {
      const btn = visible(root, `#gtCuts .gt-cut3d[data-n="${me.q.den}"]`)[0]
      return btn ? { tap: btn } : { drag: [{ fx: 0.36, fy: 0.56 }, { fx: 0.64, fy: 0.56 }] }
    }
    const free = me.slices.find(s => s.plate < 0)
    if (free && me.guests.length) {
      const targetGuest = me.q.kind === 'partage'
        ? me.guests.find((_, i) => !me.slices.some(s => s.plate === i))
        : me.guests[0]
      if (targetGuest) {
        const pFrom = toScreen(me.stage, free.obj.position)
        const pTo = toScreen(me.stage, targetGuest.platePos)
        return { drag: [pFrom, pTo] }
      }
    }
    const serve = visible(root, '#gtServe')[0]
    return serve ? { tap: serve } : null
  },
  mount(c) {
    c.root.innerHTML = `
      <div class="arena g3-arena gt3-arena">
        <div class="gt3-scene"></div>
        <svg class="gt3-trail" aria-hidden="true"><polyline id="gtTrail" points="" fill="none" stroke="#FFF9E6" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>
        <div class="gt3-dots" id="gtDots"></div>
        <div class="gt3-card" id="gtFracCard" hidden>
          <div class="gt3-frac"><span class="gt-fnum">3</span><i class="gt3-bar"></i><span class="gt-fden">4</span></div>
          <button class="gt3-voice" id="gtVoice" aria-label="Écouter">${VOICE_ICON}</button>
          <span class="gt-fprog">0/4</span>
        </div>
        <div class="gt3-eq" id="gtEq" hidden></div>
        <div class="gt3-cuts" id="gtCuts" hidden></div>
        <button class="gt3-serve" id="gtServe" hidden aria-label="Servir">${CHECK_ICON}<span>Servir</span></button>
      </div>`

    preloadSfx(['drop', 'pluck', 'tick', 'confirm', 'select'])
    preloadCries(GUESTS.map(k => CRY[k]).filter((v): v is AnimalVoice => !!v))

    const sceneEl = c.root.querySelector<HTMLElement>('.gt3-scene')!
    const trailEl = c.root.querySelector<SVGPolylineElement>('#gtTrail')!
    const hideLoader = loader(sceneEl, 'gouter')
    let dead = false
    const cleanups: (() => void)[] = []

    ;(async () => {
      const [stage, RB] = await Promise.all([
        createStage(sceneEl, {
          sky: '#9ED6F5', fov: 34, cam: [0, 7.6, 9.6], target: [0, 0.05, 0.05],
          hemi: ['#FFF7E8', '#5E8E46', 1.0],
          sun: { pos: [6, 13, 8], color: '#FFF0D0', intensity: 2.35, area: 9, far: 36 },
          fill: 0.45, exposure: 1.04, iblIntensity: 0.55
        }),
        import('three/examples/jsm/geometries/RoundedBoxGeometry.js')
      ])
      if (dead || !stage.alive) { stage.dispose(); return }
      const T = stage.T
      if (stage.sun) stage.sun.shadow.mapSize.set(1024, 1024)

      // Grand pré fleuri autour de la table de pique-nique
      const grass = new T.Mesh(
        new T.CircleGeometry(28, 48),
        new T.MeshStandardMaterial({ map: stage.keep(meadowTex(T)), roughness: 0.94 })
      )
      grass.rotation.x = -Math.PI / 2
      grass.position.y = -1.25
      grass.receiveShadow = true
      stage.scene.add(grass)

      // Petites fleurs du pré en un seul InstancedMesh
      const flGeo = new T.SphereGeometry(0.14, 8, 6)
      const flMat = new T.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.65 })
      const flowers = new T.InstancedMesh(flGeo, flMat, 48)
      const fm = new T.Matrix4(), fpos = new T.Vector3(), fq = new T.Quaternion(), fs = new T.Vector3(1, 0.45, 1)
      const fcol = new T.Color(), flCols = [0xFFE066, 0xFF8FA3, 0xFFFFFF, 0xB8E0FF, 0xFFB870]
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * Math.PI * 2 + (i % 3) * 0.2
        const r = 5.6 + (i % 7) * 1.5
        fm.compose(fpos.set(Math.cos(a) * r, -1.2, Math.sin(a) * r - 1.5), fq, fs)
        flowers.setMatrixAt(i, fm)
        flowers.setColorAt(i, fcol.setHex(flCols[i % flCols.length]))
      }
      flowers.instanceMatrix.needsUpdate = true
      if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true
      stage.scene.add(flowers)
      stage.keep({ dispose: () => flowers.dispose() })

      // Table de pique-nique en bois + nappe vichy rouge & crème (bord arrière à z = -1.75 → animaux derrière, zéro clipping)
      const woodMat = new T.MeshStandardMaterial({ map: stage.keep(woodTex(T, '#A66F3F', 2)), roughness: 0.72 })
      const tableBase = new T.Mesh(new RB.RoundedBoxGeometry(10.6, 0.34, 4.6, 2, 0.08), woodMat)
      tableBase.position.set(0, -0.22, 0.55)
      tableBase.receiveShadow = true
      tableBase.castShadow = true
      stage.scene.add(tableBase)

      const clothTex = stage.keep(ginghamTex(T))
      const clothMat = new T.MeshStandardMaterial({ map: clothTex, roughness: 0.82 })
      const clothTop = new T.Mesh(new RB.RoundedBoxGeometry(10.0, 0.1, 4.18, 2, 0.04), clothMat)
      clothTop.position.set(0, -0.02, 0.55)
      clothTop.receiveShadow = true
      stage.scene.add(clothTop)
      // Pans avant et arrière de la nappe qui retombent doucement
      const skirtGeo = new T.BoxGeometry(9.96, 0.56, 0.08)
      const skirt = new T.Mesh(skirtGeo, clothMat)
      skirt.position.set(0, -0.32, 2.64)
      skirt.receiveShadow = true
      const skirtBack = new T.Mesh(skirtGeo, clothMat)
      skirtBack.position.set(0, -0.32, -1.54)
      skirtBack.receiveShadow = true
      stage.scene.add(skirt, skirtBack)

      // Plat à gâteau central en céramique blanche et or
      const platter = new T.Group()
      const plDish = new T.Mesh(
        new T.CylinderGeometry(1.84, 1.72, 0.14, 48),
        new T.MeshStandardMaterial({ color: 0xFFFDF8, roughness: 0.24 })
      )
      plDish.position.y = 0.07
      plDish.castShadow = true
      plDish.receiveShadow = true
      const plRim = new T.Mesh(
        new T.TorusGeometry(1.82, 0.042, 8, 48),
        new T.MeshStandardMaterial({ color: 0xE5B54A, metalness: 0.55, roughness: 0.28 })
      )
      plRim.rotation.x = Math.PI / 2
      plRim.position.y = 0.13
      platter.add(plDish, plRim)
      stage.scene.add(platter)

      const foodGroup = new T.Group()
      const guestsGroup = new T.Group()
      const knife = buildKnife3D(T)
      stage.scene.add(foodGroup, guestsGroup, knife)
      const mats = makeFoodMats(T, stage)

      const mem = recall('gouter')
      const items = mem.series(poolFor(c.tier), ROUNDS)
      const me: State = {
        ctx: c, root: c.root, stage, T, RB, mats,
        fx: particles(stage, 360), kit: critterKit(T), mem, items,
        round: 0, misses: 0, q: items[0].fact, phase: 'cut', cuts: 1,
        platterPos: new T.Vector3(0, 0, 1.12), platter, foodGroup, guestsGroup,
        knife, knifeAnim: { t: 0, ang: 0, active: false },
        slices: [], guests: [], roundTrash: [], foodTrash: [], ray: new T.Raycaster(),
        drag: null, trailEl, time: 0, running: true, celebrateT: 0
      }
      me_ = me

      // Clics sur les boutons de coupe, voix et validation
      const onClick = (e: MouseEvent) => {
        const el = e.target as HTMLElement
        const cutBtn = el.closest<HTMLElement>('.gt-cut3d')
        if (cutBtn && me.phase === 'cut') {
          applyCut(me, Number(cutBtn.dataset.n), 0)
          return
        }
        if (el.closest('#gtVoice')) {
          me.ctx.say(fractionSpeech(me.q.num, me.q.den))
          return
        }
        if (el.closest('#gtServe')) {
          validateServe(me)
        }
      }
      c.root.addEventListener('click', onClick)
      cleanups.push(() => c.root.removeEventListener('click', onClick))

      // Gestes tactiles sur le canvas 3D : trancher au doigt (cut) OU taper/glisser une part (serve)
      const canvas = stage.renderer.domElement
      const onDown = (e: PointerEvent) => {
        if (me.drag || me.phase === 'celebrate' || me.phase === 'done') return
        if (me.phase === 'cut') {
          const r = canvas.getBoundingClientRect()
          me.drag = { kind: 'cut', pid: e.pointerId, pts: [{ x: e.clientX - r.left, y: e.clientY - r.top }] }
          return
        }
        if (me.phase === 'serve') {
          const sl = pickSliceAt(me, e.clientX, e.clientY)
          if (!sl) return
          // En mode partage, une part déjà servie reste chez son ami
          if (me.q.kind === 'partage' && sl.plate >= 0) return
          me.drag = { kind: 'slice', pid: e.pointerId, slice: sl, x0: e.clientX, y0: e.clientY, moved: 0 }
          sfx('select', { vol: 0.32, rate: 1.2 })
        }
      }
      const onMove = (e: PointerEvent) => {
        const d = me.drag
        if (!d || d.pid !== e.pointerId) return
        if (d.kind === 'cut') {
          const r = canvas.getBoundingClientRect()
          d.pts.push({ x: e.clientX - r.left, y: e.clientY - r.top })
          if (d.pts.length > 24) d.pts.shift()
          me.trailEl.setAttribute('points', d.pts.map(p => `${p.x.toFixed(0)},${p.y.toFixed(0)}`).join(' '))
          return
        }
        d.moved = Math.max(d.moved, Math.hypot(e.clientX - d.x0, e.clientY - d.y0))
        if (d.moved > 14) {
          const p = floorHit(me, e.clientX, e.clientY, 0.78)
          if (p) {
            if (me.q.food !== 'chocolat') {
              p.x -= Math.cos(d.slice.obj.rotation.y) * 0.72 * d.slice.curScale
              p.z += Math.sin(d.slice.obj.rotation.y) * 0.72 * d.slice.curScale
            }
            d.slice.curPos.copy(p)
            d.slice.obj.position.copy(p)
            d.slice.flyT = 1
          }
        }
      }
      const onUp = (e: PointerEvent) => {
        const d = me.drag
        if (!d || d.pid !== e.pointerId) return
        me.drag = null
        if (d.kind === 'cut') {
          me.trailEl.setAttribute('points', '')
          if (d.pts.length < 2) return
          const first = d.pts[0], last = d.pts[d.pts.length - 1]
          if (Math.hypot(last.x - first.x, last.y - first.y) < 55) return
          // Tranche au doigt : progression fluide (1 → 2 → 4 → 6) vers le nombre d'amis, sans pénalité intermédiaire
          const next = nextSlashCuts(me.cuts, me.q.den)
          applyCut(me, next, Math.atan2(last.y - first.y, last.x - first.x), true)
          return
        }
        // Part : tap rapide OU dépôt glissé
        const sl = d.slice
        if (d.moved <= 18) {
          // Tap rapide : envoie directement dans l'assiette en attente (ou renvoie sur le plat si déjà servie)
          if (sl.plate >= 0) {
            sendSliceToPlate(me, sl, -1)
          } else if (me.q.kind === 'partage') {
            const nextEmpty = me.guests.findIndex((_, idx) => !me.slices.some(s => s.plate === idx))
            if (nextEmpty >= 0) sendSliceToPlate(me, sl, nextEmpty)
          } else {
            sendSliceToPlate(me, sl, 0)
          }
          return
        }
        // Glissé : trouver l'assiette la plus proche du point de lâcher
        const drop = floorHit(me, e.clientX, e.clientY, 0.14)
        if (!drop) { sendSliceToPlate(me, sl, sl.plate); return }
        // Si lâché près du plat → retour sur le plat
        const dPlatter = Math.hypot(drop.x - me.platterPos.x, drop.z - me.platterPos.z)
        let bestIdx = -1, bestD = 2.0
        me.guests.forEach((g, idx) => {
          if (me.q.kind === 'partage' && me.slices.some(s => s.plate === idx && s !== sl)) return
          const dist = Math.hypot(drop.x - g.platePos.x, drop.z - g.platePos.z)
          if (dist < bestD) { bestD = dist; bestIdx = idx }
        })
        if (bestIdx >= 0 && bestD < dPlatter) sendSliceToPlate(me, sl, bestIdx)
        else if (me.q.kind !== 'partage' && drop.x > 0.45) sendSliceToPlate(me, sl, 0)
        else sendSliceToPlate(me, sl, -1)
      }
      canvas.addEventListener('pointerdown', onDown)
      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerup', onUp)
      window.addEventListener('pointercancel', onUp)
      cleanups.push(() => {
        canvas.removeEventListener('pointerdown', onDown)
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('pointerup', onUp)
        window.removeEventListener('pointercancel', onUp)
      })

      startRound(me)
      hideLoader()
      stage.start(dt => { if (me_ === me && me.running) step(me, dt) })

      if ((window as unknown as { __BOT?: boolean }).__BOT) {
        ;(window as unknown as { __gt: unknown }).__gt = {
          get round() { return me.round },
          get phase() { return me.phase },
          get busy() { return me.phase === 'celebrate' || me.phase === 'done' },
          get q() { return me.q },
          get slices() { return me.slices.length },
          solve() {
            if (me.phase === 'celebrate' || me.phase === 'done') return false
            if (me.phase === 'cut') applyCut(me, me.q.den, 0)
            if (me.q.kind === 'partage') {
              me.guests.forEach((_, idx) => {
                if (me.slices.some(s => s.plate === idx)) return
                const free = me.slices.find(s => s.plate < 0)
                if (free) sendSliceToPlate(me, free, idx)
              })
            } else {
              const need = neededSlices(me.q)
              for (const s of me.slices) if (s.plate >= 0) sendSliceToPlate(me, s, -1)
              for (let i = 0; i < need && i < me.slices.length; i++) sendSliceToPlate(me, me.slices[i], 0)
              validateServe(me)
            }
            return true
          }
        }
        cleanups.push(() => { delete (window as { __gt?: unknown }).__gt })
      }
    })().catch(err => {
      hideLoader()
      console.error(err)
      if (!dead) throw err
    })

    return () => {
      if (dead) return
      dead = true
      if (me_) {
        me_.running = false
        clearRound(me_)
        me_.fx.dispose()
        me_.kit.dispose()
        try { me_.stage.dispose() } catch { /* déjà démonté */ }
        me_ = null
      }
      cleanups.forEach(f => f())
    }
  }
}
