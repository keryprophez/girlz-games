/* @version 2026-12-06 13:13 */
import type { GameContext, GameDef } from '../core/types'
import { createStage, fixedStep, loader, loadPhysics, woodTex, type Stage, type T3, type Cannon } from '../core/three3d'
import { particles, camShake, toScreen, type Particles, type CamShake } from '../core/scene3d'
import { pieceKit, type PieceId } from '../core/farm3d'
import { critterKit, type Critter, type CritterKind, type CritterKit } from '../core/critters'
import { sfx, preloadSfx, cry, preloadCries, CRY, type AnimalVoice } from '../core/sfx'
import { sWin } from '../core/audio'
import { impact } from '../core/impact'
import { ICON } from '../core/icons'
import { arcade, type Arcade } from '../core/arcade'
import {
  DT, H, L, NEAR, RIVERS, TIERS, TRACTOR, budget, buildSim, canPlace, held, isRoad, lattice,
  neighbors, nextWidth, pegKey, pegPos, prune, reference, roadComplete, spanKey,
  type Lattice, type Peg, type Sim, type Span, type TierRule
} from '../core/pont'

/* 🌉 LE PONT DU TRACTEUR (5/12, Jouer) — le petit tracteur de la ferme doit
   traverser la rivière, et c'est l'enfant qui pose le pont, planche par
   planche. Une vraie physique (cannon-es, `core/pont.ts`) : un pont mal fait
   plie, rougit, grince, puis casse ; un pont en triangles tient.

   Vue de côté : la rivière en coupe, comme un diorama. Le doigt part d'une
   cheville TENUE (un boulon doré sur la berge, ou le bout d'une planche
   posée) et glisse vers une cheville voisine : une planche. Toucher le milieu
   d'une planche la rend à la pile (et celles qui ne tiennent plus avec).
   ▶ fait partir le tracteur à n'importe quel moment de la construction (le
   père, 6/12 : « tant pis s'il tombe dans l'eau ») : avec un trou, plouf et
   un cœur. Il pulse, et la main le montre, quand la route va d'une berge à
   l'autre.

   Six rivières ; une traversée du premier coup élargit la suivante d'une
   planche. Un pont qui casse coûte un cœur : le tracteur et le pont reviennent
   tels qu'ils étaient construits, on renforce. Le « presque » : le pont a
   tenu, mais de justesse (pic ≥ `NEAR`) — les planches rouges clignotent,
   l'animal sue à grosses gouttes (deux gouttes bleues qui jaillissent de sa
   tête, un soupir), puis saute de joie. Jamais un cœur : les cœurs du haut
   sont les vies (le père, 5/12).
   Conception : docs/superpowers/specs/2026-12-05-pont-tracteur-design.md. */

type G3 = import('three').Group
type M3 = import('three').Mesh
type Mat = import('three').MeshStandardMaterial
type Phase = 'load' | 'build' | 'cross' | 'fall' | 'win' | 'over'

const WATER = -2.15
const GAIN = 3                  // le pli, montré plus fort qu'il n'est
const Z_PEG = 0.7               // les chevilles, devant les planches
const WOOD = 0xC9965F, ORANGE = 0xFF9A3C, RED = 0xFF3B30
const SIZE: Partial<Record<CritterKind, number>> = {
  cow: 0.95, horse: 1, pig: 0.8, sheep: 0.8, goat: 0.8, dog: 0.7, cat: 0.62, hen: 0.58, rooster: 0.62, duck: 0.58
}
const PLANK_ICON = `<svg viewBox="0 0 20 64" aria-hidden="true"><rect x="2" y="1" width="16" height="62" rx="4" fill="#C99A5F" stroke="#7A5232" stroke-width="2"/><path d="M7 8v48M13 12v40" stroke="#A97A48" stroke-width="1.6" stroke-linecap="round"/><circle cx="10" cy="7" r="2.2" fill="#4A4F57"/><circle cx="10" cy="57" r="2.2" fill="#4A4F57"/></svg>`

interface View { span: Span; g: G3; mat: Mat; s: number; max: number; wet: boolean }
/** Une goutte de sueur du « Ouf ! » : elle jaillit de la tête de l'animal, retombe et fond. */
interface Drop { m: M3; vx: number; vy: number; t: number }
const DROP_LIFE = 1.0
interface Drag { id: number; from: Peg; to: Peg | null; x: number; y: number }
/** Un doigt posé sur une planche : elle se retire au lâcher, s'il n'a pas glissé. */
interface Tap { id: number; i: number; x: number; y: number; near: Peg | null }

interface Me {
  c: GameContext
  root: HTMLElement
  arena: HTMLElement
  stage: Stage
  T: T3
  C: Cannon
  game: Arcade
  fx: Particles
  shake: CamShake
  crit: CritterKit
  wood: import('three').Texture
  geo: { road: import('three').BufferGeometry; beam: import('three').BufferGeometry; pin: import('three').BufferGeometry }
  mats: Record<'cap' | 'side' | 'lip' | 'water' | 'foam' | 'bed' | 'pin' | 'bolt' | 'nut' | 'dot' | 'ring' | 'cand' | 'glow' | 'ghost', import('three').Material>
  rule: TierRule
  n: number
  lat: Lattice
  spans: Span[]
  budget: number
  crossed: number
  firstTry: boolean
  phase: Phase
  river: G3 | null
  dots: Map<string, G3>
  cands: M3[]
  glow: M3
  ghost: { road: G3; beam: G3 }
  views: View[]
  pins: Map<string, M3>
  decor: { g: G3; side: -1 | 1; dx: number }[]
  tractor: G3
  animal: Critter | null
  kind: CritterKind | null
  hop: number
  sweat: { geo: import('three').BufferGeometry; mat: import('three').Material; shineGeo: import('three').BufferGeometry; shine: import('three').Material }
  drops: Drop[]
  sim: Sim | null
  step: (dt: number, tick: () => void) => void
  drive: boolean
  gain: number
  fallT: number
  falling: boolean
  splashed: boolean
  splashT: number
  creakT: number
  oufT: number
  t: number
  drag: Drag | null
  tap: Tap | null
  removedAt: number
  pullBack: number
  camReady: boolean
}

let me_: Me | null = null

/* ---------- Le décor : la rivière en coupe ---------- */
function earthTex(T: T3) {
  const c = document.createElement('canvas'); c.width = c.height = 512
  const g = c.getContext('2d')!
  const grad = g.createLinearGradient(0, 0, 0, 512)
  grad.addColorStop(0, '#8A5A34'); grad.addColorStop(0.5, '#74492A'); grad.addColorStop(1, '#5E3B24')
  g.fillStyle = grad; g.fillRect(0, 0, 512, 512)
  // Des strates et des cailloux : la coupe de la berge
  for (let i = 0; i < 7; i++) {
    g.strokeStyle = `rgba(${i % 2 ? '255,220,170' : '40,22,10'},.10)`; g.lineWidth = 10 + Math.random() * 14
    const y = 40 + i * 70 + Math.random() * 20
    g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(170, y + 18, 340, y - 18, 512, y + 6); g.stroke()
  }
  for (let i = 0; i < 26; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, r = 2.5 + Math.random() * 6
    g.fillStyle = ['#8E7B68', '#9F8C78', '#76665A'][i % 3]
    g.beginPath(); g.ellipse(x, y, r * 1.3, r, Math.random() * 3, 0, 7); g.fill()
    g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.ellipse(x - r * 0.3, y - r * 0.3, r * 0.5, r * 0.35, 0, 0, 7); g.fill()
  }
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.repeat.set(0.35, 0.35)
  return t
}

/** Les berges, l'eau et le lit d'une rivière de `n` planches, dans un groupe
    qu'on jette à la rivière suivante (ses géométries ; les matières restent). */
function buildRiver(me: Me) {
  const { T, stage, n, mats } = me
  if (me.river) {
    stage.scene.remove(me.river)
    me.river.traverse(o => { if ((o as M3).isMesh) (o as M3).geometry.dispose() })
  }
  const river = new T.Group()
  const DEPTH = 30, FRONT = 0.8
  for (const dir of [1, -1] as const) {
    // Le profil : le dessus à H/2, la paroi en pente jusqu'à l'ancrage du dessous, puis à pic
    const x0 = dir === 1 ? 0 : n * L
    const pts: [number, number][] = [[-16, H / 2], [0, H / 2], [0.03, -0.06], [0.5, -0.87], [0.58, -1.9], [0.7, -9], [-16, -9]]
    const shape = new T.Shape(pts.map(([x, y]) => new T.Vector2(x0 + dir * x, y)))
    const geo = new T.ExtrudeGeometry(shape, { depth: DEPTH, bevelEnabled: false })
    // L'herbe sur le dessus, la roche sur la paroi
    const nrm = geo.attributes.normal, col = new Float32Array(nrm.count * 3)
    for (let i = 0; i < nrm.count; i++) {
      const c = new T.Color(nrm.getY(i) > 0.6 ? 0x5E9E3A : 0x8C7A66)
      col.set([c.r, c.g, c.b], i * 3)
    }
    geo.setAttribute('color', new T.BufferAttribute(col, 3))
    const m = new T.Mesh(geo, [mats.cap, mats.side])
    m.position.z = FRONT - DEPTH
    m.receiveShadow = true; m.castShadow = true
    river.add(m)
  }
  for (const [x0, x1] of [[-16, 0.02], [n * L - 0.02, n * L + 16]]) {
    const lip = new T.Mesh(new T.BoxGeometry(x1 - x0, 0.16, 0.14), mats.lip)
    lip.position.set((x0 + x1) / 2, H / 2 - 0.07, FRONT + 0.04)
    river.add(lip)
  }
  const water = new T.Mesh(new T.BoxGeometry(n * L - 1.0, 1.4, DEPTH), mats.water)
  water.position.set(n * L / 2, WATER - 0.7, FRONT - DEPTH / 2)
  river.add(water)
  const foam = new T.Mesh(new T.BoxGeometry(n * L - 1.0, 0.05, 0.05), mats.foam)
  foam.position.set(n * L / 2, WATER, FRONT)
  river.add(foam)
  const bed = new T.Mesh(new T.BoxGeometry(n * L, 5, DEPTH), mats.bed)
  bed.position.set(n * L / 2, -3.55 - 2.5, FRONT - DEPTH / 2)
  river.add(bed)

  // Les ancrages : un boulon dans la roche, l'écrou doré
  const boltGeo = new T.CylinderGeometry(0.15, 0.15, 0.08, 6); boltGeo.rotateX(Math.PI / 2)
  const nutGeo = new T.CylinderGeometry(0.06, 0.06, 0.12, 12); nutGeo.rotateX(Math.PI / 2)
  for (const p of me.lat.anchors) {
    const q = pegPos(...p)
    const b = new T.Mesh(boltGeo, mats.bolt); b.position.set(q.x, q.y, 0.84); river.add(b)
    const u = new T.Mesh(nutGeo, mats.nut); u.position.set(q.x, q.y, 0.88); river.add(u)
  }
  // Les chevilles libres : un point pâle cerclé
  me.dots.clear()
  const dotGeo = new T.CircleGeometry(0.075, 20), ringGeo = new T.RingGeometry(0.1, 0.135, 28)
  const anchors = new Set(me.lat.anchors.map(pegKey))
  for (const p of me.lat.pegs) {
    if (anchors.has(pegKey(p))) continue
    const q = pegPos(...p)
    const g = new T.Group()
    g.add(new T.Mesh(dotGeo, mats.dot), new T.Mesh(ringGeo, mats.ring))
    g.position.set(q.x, q.y, Z_PEG)
    river.add(g)
    me.dots.set(pegKey(p), g)
  }
  stage.scene.add(river)
  me.river = river
  // Le décor suit les berges
  for (const d of me.decor) d.g.position.x = d.side < 0 ? d.dx : n * L + d.dx
  if (stage.sun) {
    stage.sun.position.set(-3 + n / 2, 10, 9)
    stage.sun.target.position.set(n / 2, -1, 0)
    stage.sun.target.updateMatrixWorld()
  }
}

/* ---------- Les planches ---------- */
function stressColor(T: T3, s: number, out: import('three').Color) {
  if (s < 0.45) return out.setHex(WOOD)
  if (s < 0.75) return out.setHex(WOOD).lerp(new T.Color(ORANGE), (s - 0.45) / 0.3)
  return out.setHex(ORANGE).lerp(new T.Color(RED), Math.min(1, (s - 0.75) / 0.2))
}

function restOf(span: Span) {
  const pa = pegPos(...span[0]), pb = pegPos(...span[1])
  return { x: (pa.x + pb.x) / 2, y: (pa.y + pb.y) / 2, a: Math.atan2(pb.y - pa.y, pb.x - pa.x) }
}

function plankGroup(T: T3, geo: Me['geo'], road: boolean, mat: import('three').Material, shadow: boolean): G3 {
  const g = new T.Group()
  if (road) {
    const m = new T.Mesh(geo.road, mat)
    m.castShadow = m.receiveShadow = shadow
    g.add(m)
  } else {
    for (const z of [-0.56, 0.56]) {
      const m = new T.Mesh(geo.beam, mat)
      m.position.z = z
      m.castShadow = shadow
      g.add(m)
    }
  }
  return g
}

/** Les planches posées, refaites d'après `spans` (au repos). */
function rebuildViews(me: Me) {
  for (const v of me.views) { me.stage.scene.remove(v.g); v.mat.dispose() }
  me.views = me.spans.map(span => {
    const mat = new me.T.MeshStandardMaterial({ map: me.wood, color: WOOD, roughness: 0.75 })
    const g = plankGroup(me.T, me.geo, isRoad(span), mat, true)
    const r = restOf(span)
    g.position.set(r.x, r.y, 0)
    g.rotation.z = r.a
    me.stage.scene.add(g)
    return { span, g, mat, s: 0, max: 0, wet: false }
  })
  // Les chevilles : un disque sombre au bout des planches (hors ancrages)
  const anchors = new Set(me.lat.anchors.map(pegKey))
  const want = new Set<string>()
  for (const [a, b] of me.spans) for (const p of [a, b]) if (!anchors.has(pegKey(p))) want.add(pegKey(p))
  for (const [k, m] of me.pins) if (!want.has(k)) { me.stage.scene.remove(m); me.pins.delete(k) }
  for (const k of want) if (!me.pins.has(k)) {
    const m = new me.T.Mesh(me.geo.pin, me.mats.pin)
    me.stage.scene.add(m)
    me.pins.set(k, m)
  }
  for (const [k, m] of me.pins) {
    const [r, c] = k.split(',').map(Number)
    const q = pegPos(r, c)
    m.position.set(q.x, q.y, 0)
    m.visible = true
  }
  paintBuild(me)
}

/** Les chevilles libres visibles en construction ; la pile ; ▶. */
function paintBuild(me: Me) {
  const building = me.phase === 'build'
  const h = held(me.lat, me.spans)
  for (const [k, g] of me.dots) g.visible = building && !h.has(k)
  const used = me.spans.length
  const pile = me.root.querySelector<HTMLElement>('.pnt-pile')!
  pile.innerHTML = Array.from({ length: me.budget }, (_, i) => `<i class="pnt-pl${i < me.budget - used ? '' : ' used'}">${PLANK_ICON}</i>`).join('')
  // ▶ est là pendant toute la construction (on part quand on veut) ; il ne
  // pulse que quand la route va d'une berge à l'autre
  const ready = building && roadComplete(me.n, me.spans)
  const item = me.root.querySelector<HTMLElement>('.pnt-goitem')!
  const go = me.root.querySelector<HTMLElement>('.pnt-go')!
  item.hidden = !building
  go.classList.toggle('on', ready)
  me.root.querySelector<HTMLElement>('.pnt-pilebox')!.classList.toggle('off', !building)
}

function paintDots(me: Me) {
  me.root.querySelector('.pnt-dots')!.innerHTML = Array.from({ length: RIVERS }, (_, i) =>
    `<i class="sn-dot${i < me.crossed ? ' on' : ''}${i === me.crossed && me.phase !== 'over' ? ' cur' : ''}"></i>`).join('')
}

/* ---------- Le geste : glisser d'une cheville tenue vers une voisine ---------- */
const scr = (me: Me, p: Peg) => { const q = pegPos(...p); return toScreen(me.stage, { x: q.x, y: q.y, z: Z_PEG }) }

/** La longueur d'une planche à l'écran : les distances du doigt s'y rapportent. */
function plankPx(me: Me) {
  const a = scr(me, [0, 0]), b = scr(me, [0, 1])
  return Math.hypot(b.x - a.x, b.y - a.y)
}

function pickPeg(me: Me, x: number, y: number, reach: number): Peg | null {
  let best: Peg | null = null, bd = Math.max(26, plankPx(me) * reach)
  const h = held(me.lat, me.spans)
  for (const p of me.lat.pegs) {
    if (!h.has(pegKey(p))) continue
    const s = scr(me, p), d = Math.hypot(s.x - x, s.y - y)
    if (d < bd) { bd = d; best = p }
  }
  return best
}

function pickPlank(me: Me, x: number, y: number): number {
  let best = -1, bd = Math.max(20, plankPx(me) * 0.22)
  me.spans.forEach((s, i) => {
    const a = scr(me, s[0]), b = scr(me, s[1])
    const vx = b.x - a.x, vy = b.y - a.y, len2 = vx * vx + vy * vy || 1
    const t = Math.max(0.15, Math.min(0.85, ((x - a.x) * vx + (y - a.y) * vy) / len2))
    const d = Math.hypot(a.x + vx * t - x, a.y + vy * t - y)
    if (d < bd) { bd = d; best = i }
  })
  return best
}

/** La voisine visée : celle dans la direction du doigt, une fois le doigt parti. */
function aim(me: Me, from: Peg, x: number, y: number): Peg | null {
  const s = scr(me, from)
  const dx = x - s.x, dy = y - s.y, d = Math.hypot(dx, dy)
  const cands = neighbors(me.lat, from).filter(q => canPlace(me.lat, me.spans, from, q))
  if (!cands.length) return null
  const one = scr(me, cands[0])
  if (d < Math.hypot(one.x - s.x, one.y - s.y) * 0.35) return null
  let best: Peg | null = null, ba = 0.62   // ±35°
  for (const q of cands) {
    const t = scr(me, q)
    const a = Math.abs(Math.atan2(dx * (t.y - s.y) - dy * (t.x - s.x), dx * (t.x - s.x) + dy * (t.y - s.y)))
    if (a < ba) { ba = a; best = q }
  }
  return best
}

function paintDrag(me: Me) {
  const d = me.drag
  me.ghost.road.visible = me.ghost.beam.visible = false
  me.glow.visible = false
  for (const m of me.cands) m.visible = false
  if (!d) return
  const cands = neighbors(me.lat, d.from).filter(q => canPlace(me.lat, me.spans, d.from, q))
  cands.forEach((q, i) => {
    const m = me.cands[i]
    if (!m) return
    const p = pegPos(...q)
    m.position.set(p.x, p.y, Z_PEG + 0.01)
    m.visible = true
  })
  const a = pegPos(...d.from)
  let b: { x: number; y: number }
  let road = false
  if (d.to) {
    b = pegPos(...d.to)
    road = isRoad([d.from, d.to])
    me.glow.position.set(b.x, b.y, Z_PEG + 0.02)
    me.glow.visible = true
  } else {
    // Vers le doigt, à la longueur d'une planche (la vue est presque de face)
    const s = scr(me, d.from)
    const ang = Math.atan2(-(d.y - s.y), d.x - s.x)
    b = { x: a.x + Math.cos(ang) * L, y: a.y + Math.sin(ang) * L }
  }
  const g = road ? me.ghost.road : me.ghost.beam
  g.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, 0.02)
  g.rotation.z = Math.atan2(b.y - a.y, b.x - a.x)
  g.visible = true
}

function startDrag(me: Me, id: number, from: Peg, x: number, y: number) {
  me.drag = { id, from, to: null, x, y }
  sfx('click', { vol: 0.35 })
  paintDrag(me)
}

/* Le doigt posé : tout près d'une cheville tenue, il en tire une planche ; sur
   une planche, il la retirera au lâcher (sans glisser) — un doigt qui rate
   un peu la cheville et glisse quand même en tire la planche. */
function onDown(me: Me, e: PointerEvent) {
  if (me.phase !== 'build' || me.drag || me.tap) return
  const x = e.clientX, y = e.clientY
  const p = pickPeg(me, x, y, 0.34)
  if (p) { startDrag(me, e.pointerId, p, x, y); return }
  const i = pickPlank(me, x, y)
  if (i >= 0) { me.tap = { id: e.pointerId, i, x, y, near: pickPeg(me, x, y, 0.62) }; return }
  const q = pickPeg(me, x, y, 0.62)
  if (q) startDrag(me, e.pointerId, q, x, y)
}

function removePlank(me: Me, i: number) {
  // Le second toucher d'un double toucher ne retire pas la planche d'en dessous
  if (me.t - me.removedAt < 0.35 || !me.spans[i]) return
  me.removedAt = me.t
  const r = restOf(me.spans[i])
  me.spans = prune(me.lat, me.spans.filter((_, j) => j !== i))
  sfx('pluck', { rate: 0.9, vol: 0.7 })
  me.fx.burst({ x: r.x, y: r.y, z: 0.6 }, { count: 8, color: [0xE8C28A, 0xC99A5F], speed: 1.2, life: 0.6, size: 0.1, gravity: 4 })
  rebuildViews(me)
}

function onMove(me: Me, e: PointerEvent) {
  const t = me.tap
  if (t && e.pointerId === t.id && Math.hypot(e.clientX - t.x, e.clientY - t.y) > 14) {
    me.tap = null
    if (t.near) startDrag(me, t.id, t.near, t.x, t.y)
  }
  const d = me.drag
  if (!d || e.pointerId !== d.id) return
  d.x = e.clientX; d.y = e.clientY
  const to = aim(me, d.from, d.x, d.y)
  // Un petit « tic » quand la planche s'aimante à une nouvelle cheville
  if (to && (!d.to || pegKey(to) !== pegKey(d.to))) sfx('tick', { vol: 0.25, rate: 1.3 })
  d.to = to
  paintDrag(me)
}

function onUp(me: Me, e: PointerEvent) {
  const t = me.tap
  if (t && e.pointerId === t.id) {
    me.tap = null
    if (e.type === 'pointerup' && me.phase === 'build') removePlank(me, t.i)
    return
  }
  const d = me.drag
  if (!d || e.pointerId !== d.id) return
  me.drag = null
  paintDrag(me)
  if (e.type === 'pointercancel' || !d.to || me.phase !== 'build') return
  if (me.spans.length >= me.budget) {
    sfx('error', { vol: 0.35 })
    const box = me.root.querySelector('.pnt-pilebox')!
    box.classList.remove('empty'); void (box as HTMLElement).offsetWidth; box.classList.add('empty')
    return
  }
  place(me, [d.from, d.to])
}

function place(me: Me, span: Span) {
  me.spans.push(span)
  sfx('chop', { rate: 1.05 + Math.random() * 0.25, vol: 0.75 })
  const r = restOf(span)
  me.fx.burst({ x: r.x, y: r.y, z: 0.6 }, { count: 10, color: [0xE8C28A, 0xFFFFFF], speed: 1.1, life: 0.5, size: 0.09, gravity: 3 })
  rebuildViews(me)
  if (roadComplete(me.n, me.spans) && me.spans.length && isRoad(span)) sfx('confirm', { vol: 0.4, rate: 1.2 })
}

/* ---------- La traversée ---------- */
/** Le tracteur part, quel que soit le pont : avec un trou, il tombe à l'eau
    (« Plouf », un cœur), comme un pont qui cède. */
function go(me: Me) {
  if (me.phase !== 'build') return
  me.drag = null
  me.tap = null
  paintDrag(me)
  rebuildViews(me)
  me.sim = buildSim(me.C, me.n, me.spans)
  me.phase = 'cross'
  me.drive = true
  me.gain = GAIN
  me.splashed = false
  me.falling = false
  me.fallT = 0
  me.creakT = 0
  sfx('switch', { vol: 0.6 })
  paintBuild(me)
}

function roadY(me: Me, x: number) {
  for (const p of me.sim!.planks) if (p.road && !p.broken) {
    const b = p.body, dx = x - b.position.x
    if (Math.abs(dx) <= L / 2 + 0.01) return b.position.y + dx * Math.tan(2 * Math.atan2(b.quaternion.z, b.quaternion.w))
  }
  return 0
}

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

function syncSim(me: Me, dt: number) {
  const sim = me.sim!
  const { T } = me
  const anyBroken = sim.pins.some(p => p.dead)
  me.gain += ((anyBroken ? 1 : GAIN) - me.gain) * Math.min(1, dt * 8)
  const col = new T.Color()
  sim.planks.forEach((p, i) => {
    const v = me.views[i], b = p.body
    const r = restOf(v.span)
    const ang = 2 * Math.atan2(b.quaternion.z, b.quaternion.w)
    const k = p.broken ? 1 : me.gain
    v.g.position.set(r.x + (b.position.x - r.x) * k, r.y + (b.position.y - r.y) * k, 0)
    v.g.rotation.z = r.a + wrap(ang - r.a) * k
    // L'eau arrête ce qui tombe : la planche flotte
    if (v.g.position.y < WATER + 0.03) {
      v.g.position.y = WATER + 0.03
      v.g.rotation.z = 0
      if (!v.wet) {
        v.wet = true
        me.fx.burst({ x: v.g.position.x, y: WATER, z: 0.5 }, { count: 24, color: [0xFFFFFF, 0xCFEFFF, 0x8FD3FF], speed: 2.6, spread: 0.5, life: 0.8, size: 0.5, gravity: 9 })
        sfx('drop', { vol: 0.5, rate: 0.8 + Math.random() * 0.3 })
      }
    }
    // La couleur suit la force, lissée ; le grincement quand elle monte
    const want = me.phase === 'win' ? 0 : p.stress
    const before = v.s
    v.s += (want - v.s) * Math.min(1, dt * 12)
    v.max = Math.max(v.max, p.stress)
    if (before < 0.6 && v.s >= 0.6 && me.creakT <= 0 && me.phase === 'cross') {
      sfx('creak', { rate: 0.8 + Math.random() * 0.4, vol: 0.55 })
      me.creakT = 0.4
    }
    stressColor(T, Math.min(1, v.s), col)
    v.mat.color.copy(col)
    const glow = v.s > 0.8 ? (Math.min(1, v.s) - 0.8) * 1.4 : 0
    v.mat.emissive.setHex(RED).multiplyScalar(glow)
    // Le « presque » : les planches qui ont rougi clignotent en blanc
    if (me.oufT > 0 && v.max >= 0.75) {
      const f = 0.55 * (0.5 + 0.5 * Math.sin(me.oufT * 22))
      v.mat.emissive.setRGB(f, f, f)
    }
  })
  // Les chevilles, au bout des planches qui y tiennent encore
  for (const [key, m] of me.pins) {
    let sx = 0, sy = 0, cnt = 0
    sim.planks.forEach((p, i) => {
      if (p.broken) return
      const g = me.views[i].g
      for (const [peg, s] of [[p.span[0], -1], [p.span[1], 1]] as const) if (pegKey(peg) === key) {
        sx += g.position.x + Math.cos(g.rotation.z) * s * L / 2
        sy += g.position.y + Math.sin(g.rotation.z) * s * L / 2
        cnt++
      }
    })
    m.visible = cnt > 0
    if (cnt) m.position.set(sx / cnt, sy / cnt, 0)
  }
  // Le tracteur, sur le pli montré plus fort
  const c = sim.chassis
  const ang = wrap(2 * Math.atan2(c.quaternion.z, c.quaternion.w))
  let y = c.position.y + (me.gain - 1) * roadY(me, c.position.x)
  if (y < WATER + 0.1) {
    if (!me.splashed) { splash(me, c.position.x); me.splashT = me.fallT }
    // Il s'enfonce doucement, le toit hors de l'eau
    y = Math.max(y, WATER + 0.05 - (me.fallT - me.splashT) * 0.35, WATER - 0.35)
  }
  me.tractor.position.set(c.position.x, y, 0)
  me.tractor.rotation.z = ang * (1 + (me.gain - 1) * 0.3)
}

function splash(me: Me, x: number) {
  me.splashed = true
  me.fx.burst({ x: x + 0.2, y: WATER + 0.05, z: 0.5 }, { count: 160, color: [0xFFFFFF, 0xCFEFFF, 0x8FD3FF], speed: 5.5, spread: 0.45, life: 1.4, size: 1.1, gravity: 9 })
  sfx('drop', { vol: 1, rate: 0.55 })
  const s = toScreen(me.stage, { x, y: WATER, z: 0.5 })
  impact(0.8, { matter: 'sourd', x: s.x, y: s.y, noShake: true })
  me.shake.hit(0.7)
}

function onEvents(me: Me, ev: { cracked: { at: { x: number; y: number } }[]; snapped: { at: { x: number; y: number } }[] }) {
  for (const p of ev.cracked) {
    sfx('chop', { rate: 1.4, vol: 0.55 })
    me.fx.burst({ x: p.at.x, y: p.at.y, z: 0.65 }, { count: 12, color: [0xE8C28A, 0xC99A5F], speed: 1.2, life: 1.2, size: 0.1, gravity: 3, dir: { x: 0, y: -1, z: 0 } })
  }
  for (const p of ev.snapped) {
    sfx('chop', { rate: 0.7, vol: 1 })
    const s = toScreen(me.stage, { x: p.at.x, y: p.at.y, z: 0.6 })
    impact(0.7, { matter: 'bois', x: s.x, y: s.y, noShake: true })
    me.shake.hit(0.5)
    me.fx.burst({ x: p.at.x, y: p.at.y, z: 0.6 }, { count: 18, color: [0xC99A5F, 0xE8C28A, 0x8A6236], speed: 2.6, life: 1.2, size: 0.16, gravity: 6 })
  }
}

function judge(me: Me) {
  const sim = me.sim!
  if (me.phase !== 'cross') return
  const v = sim.verdict()
  if (v === 'passe') passed(me)
  else if (v === 'tombe' || sim.t > 14) fell(me)
}

function passed(me: Me) {
  const sim = me.sim!
  me.phase = 'win'
  const ouf = sim.peak >= NEAR
  me.crossed++
  me.game.hit(1, { perfect: me.firstTry && !ouf })
  paintDots(me)
  // L'animal saute de joie et appelle
  const joy = () => {
    if (me_ !== me) return
    me.hop = 1.6
    if (me.kind) { const v = CRY[me.kind]; if (v) cry(v, { vol: 0.8 }) }
    const a = me.animal?.obj.position
    if (a) me.fx.burst({ x: a.x, y: a.y + 0.8, z: a.z }, { count: 60, color: [0xFFD34D, 0xFF6B81, 0x6EDB8A, 0x7CC8FF], speed: 3.2, life: 1.4, size: 0.16, gravity: 5 })
  }
  if (ouf) {
    // Ouf ! D'abord la sueur et le soupir, la joie ensuite
    me.oufT = 1.4
    sweat(me)
    sfx('whoosh', { rate: 0.55, vol: 0.5 })
    sfx('drop', { rate: 1.9, vol: 0.35 })
    me.c.after(800, joy)
  } else joy()
  if (me.crossed >= RIVERS) {
    me.phase = 'over'
    sWin()
    me.c.after(1200, () => {
      me.pullBack = 1
      me.game.end({
        title: me.firstTry && me.game.s.lives === me.game.s.maxLives ? 'Sans un plouf !' : 'Six rivières !',
        msg: 'Le tracteur a traversé les six rivières sur tes ponts',
        outroMs: 2400
      })
    })
    return
  }
  const next = nextWidth(me.rule, me.n, me.firstTry)
  me.c.after(2600, () => newRiver(me, next))
}

/** Deux grosses gouttes de sueur jaillissent des côtés de la tête de l'animal
    (le visage : le milieu de ses yeux), et retombent le long de ses joues. */
function sweat(me: Me) {
  const a = me.animal
  if (!a || !a.eyes.length) return
  a.obj.updateMatrixWorld(true)
  const v = new me.T.Vector3(), face = new me.T.Vector3()
  let x0 = Infinity, x1 = -Infinity
  for (const e of a.eyes) { e.getWorldPosition(v); face.add(v); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x) }
  face.divideScalar(a.eyes.length)
  const half = Math.max(0.15, (x1 - x0) / 2 + 0.12)
  for (const side of [-1, 1]) {
    const m = new me.T.Mesh(me.sweat.geo, me.sweat.mat)
    const shine = new me.T.Mesh(me.sweat.shineGeo, me.sweat.shine)
    shine.position.set(-0.04, -0.045, 0.1)
    m.add(shine)
    m.position.set(face.x + side * half, face.y + 0.08, face.z + 0.15)
    m.scale.setScalar(0.001)
    me.stage.scene.add(m)
    me.drops.push({ m, vx: side * 0.4, vy: 1.1, t: 0 })
  }
}

function moveDrops(me: Me, dt: number) {
  for (let i = me.drops.length - 1; i >= 0; i--) {
    const d = me.drops[i]
    d.t += dt
    if (d.t >= DROP_LIFE) { me.stage.scene.remove(d.m); me.drops.splice(i, 1); continue }
    d.vy -= 3.4 * dt
    d.m.position.x += d.vx * dt
    d.m.position.y += d.vy * dt
    d.m.rotation.z = Math.atan2(d.vx, -d.vy)      // la pointe derrière, vers d'où elle vient
    const k = d.t < 0.15 ? 1.15 * Math.sin((d.t / 0.15) * Math.PI / 2)
      : d.t > DROP_LIFE - 0.25 ? (DROP_LIFE - d.t) / 0.25 : 1
    d.m.scale.setScalar(Math.max(0.001, k))
  }
}

function fell(me: Me) {
  me.phase = 'fall'
  me.falling = true
  me.stage.timeScale = 0.35
  me.c.after(1500, () => { me.stage.timeScale = 1 })
  const last = me.game.hurt()
  me.firstTry = false
  if (last) {
    me.phase = 'over'
    me.pullBack = 1
    const n = me.crossed
    me.game.end({
      title: 'Plouf !',
      msg: n ? `Le tracteur a traversé ${n} rivière${n > 1 ? 's' : ''}` : 'Le tracteur a pris un bain',
      outroMs: 3000
    })
    return
  }
  me.c.after(2800, () => restore(me))
}

/** Après une chute : le tracteur et le pont reviennent tels qu'ils étaient construits. */
function restore(me: Me) {
  if (me.phase !== 'fall') return
  me.sim = null
  me.falling = false
  me.stage.timeScale = 1
  me.phase = 'build'
  resetTractor(me)
  rebuildViews(me)
  me.stage.settle()
}

function resetTractor(me: Me) {
  me.tractor.position.set(TRACTOR.X0, TRACTOR.CY, 0)
  me.tractor.rotation.z = 0
}

/* ---------- Les rivières ---------- */
function pickAnimal(me: Me): CritterKind {
  const kinds = (Object.keys(CRY) as CritterKind[]).filter(k => k !== me.kind)
  return kinds[Math.floor(Math.random() * kinds.length)]
}

function newRiver(me: Me, n: number, kind?: CritterKind) {
  me.sim = null
  me.falling = false
  me.stage.timeScale = 1
  me.n = n
  me.lat = lattice(n)
  me.spans = []
  me.budget = budget(n, me.rule.margin)
  me.firstTry = true
  me.phase = 'build'
  me.oufT = 0
  buildRiver(me)
  resetTractor(me)
  rebuildViews(me)
  // L'animal qui attend de l'autre côté
  if (me.animal) me.stage.scene.remove(me.animal.obj)
  me.kind = kind ?? pickAnimal(me)
  const size = SIZE[me.kind] ?? 0.8
  me.animal = me.crit.make(me.kind, size)
  // Un gros animal (vache, cheval) recule : le godet du tracteur ne lui touche pas le nez
  me.animal.obj.position.set(n * L + 3.1 + Math.max(0, size - 0.62) * 0.9, H / 2, -0.5)
  me.animal.obj.rotation.y = -0.9
  me.stage.scene.add(me.animal.obj)
  me.hop = 0
  paintDots(me)
  const v = CRY[me.kind]
  if (v) me.c.after(700, () => { if (me.phase === 'build') cry(v as AnimalVoice, { vol: 0.7 }) })
  me.stage.settle()
}

/* ---------- La caméra : la rivière entière, le tracteur à gauche, l'animal à droite ---------- */
function frame(me: Me, dt: number) {
  const cam = me.stage.camera
  const n = me.n
  const x0 = -3.4, x1 = n * L + 3.9, y0 = -2.8, y1 = 1.5
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 + 0.15
  const tanV = Math.tan(cam.fov * Math.PI / 360)
  const dist = Math.max((y1 - y0) / 2 / tanV, (x1 - x0) / 2 / (tanV * cam.aspect)) * 1.04 * (1 + me.pullBack * 0.3)
  const el = 0.16
  const want = { x: cx, y: cy + Math.sin(el) * dist, z: Math.cos(el) * dist }
  const k = me.camReady ? 1 - Math.exp(-dt * (me.pullBack ? 1.2 : 3)) : 1
  me.camReady = true
  cam.position.x += (want.x - cam.position.x) * k
  cam.position.y += (want.y - cam.position.y) * k
  cam.position.z += (want.z - cam.position.z) * k
  cam.lookAt(cam.position.x, cy, 0)
  me.shake.apply(dt)
}

/* ---------- La boucle ---------- */
function update(me: Me, dt: number) {
  me.t += dt
  me.game.tick(dt)
  if (me.creakT > 0) me.creakT -= dt
  if (me.oufT > 0) me.oufT = Math.max(0, me.oufT - dt)
  const sim = me.sim
  if (sim) {
    if (me.falling) me.fallT += dt
    // Arrivé : le moteur se coupe, le tracteur roule jusqu'à l'arrêt
    if (!me.falling && me.phase !== 'cross' && me.drive && sim.chassis.position.x > me.n * L + 1.2) {
      me.drive = false
      for (const b of [sim.chassis, sim.rear, sim.front]) { b.linearDamping = 0.97; b.angularDamping = 0.97 }
    }
    // La physique s'arrête quand tout est joué : à l'eau, ou à l'arrêt chez l'animal
    const frozen = me.fallT > 2.5 || (!me.falling && !me.drive && sim.chassis.velocity.x < 0.05)
    if (!frozen) me.step(dt, () => { onEvents(me, sim.step(me.drive)); judge(me) })
    syncSim(me, dt)
  }
  // L'animal saute de joie
  if (me.animal) {
    me.crit.blink(me.animal, dt)
    if (me.hop > 0) {
      me.hop = Math.max(0, me.hop - dt)
      me.animal.obj.position.y = H / 2 + Math.abs(Math.sin(me.hop * 9)) * 0.35 * Math.min(1, me.hop)
    }
  }
  if (me.drops.length) moveDrops(me, dt)
  frame(me, dt)
  me.fx.update(dt)
}

export const pont: GameDef = {
  id: 'pont', name: 'Le Pont du tracteur', icon: '🌉', sq: 'sq-sky', cat: 'action', music: 'meadow',
  subtitle: 'Pose les planches : le tracteur doit traverser la rivière',
  // La main : la planche suivante de la route, depuis un bout tenu ; la route posée : ▶
  hand: root => {
    const me = me_
    if (!me || me.phase !== 'build' || me.drag || me.tap) return null
    if (roadComplete(me.n, me.spans)) return { tap: root.querySelector('.pnt-go') }
    const h = held(me.lat, me.spans)
    const have = new Set(me.spans.map(spanKey))
    for (let k = 0; k < me.n; k++) {
      const a: Peg = [0, k], b: Peg = [0, k + 1]
      if (have.has(spanKey([a, b]))) continue
      if (h.has(pegKey(a))) return { drag: [scr(me, a), scr(me, b)] }
      if (h.has(pegKey(b))) return { drag: [scr(me, b), scr(me, a)] }
    }
    return null
  },
  mount(c) {
    c.root.innerHTML = `
      <div class="arena pnt-arena">
        <div class="pnt-scene"></div>
        <div class="mem-dots pnt-dots"></div>
        <div class="pnt-pilebox off"><div class="pnt-pile"></div></div>
        <span class="tool-item pnt-goitem" hidden><button class="pnt-go" aria-label="Partir">${ICON.play}</button><i class="tool-cap">Partir</i></span>
      </div>`
    const arena = c.root.querySelector<HTMLElement>('.pnt-arena')!
    const holder = c.root.querySelector<HTMLElement>('.pnt-scene')!
    const hideLoader = loader(holder, 'pont')
    preloadSfx(['chop', 'creak', 'pluck', 'click', 'tick', 'error', 'drop', 'confirm', 'whoosh', 'switch'])
    preloadCries(Object.values(CRY) as AnimalVoice[])
    let dead = false
    let me: Me | null = null

    ;(async () => {
      const [T, C] = await loadPhysics()
      if (dead) return
      const stage = await createStage(holder, {
        sky: '#9ED4F2', fog: [26, 80], fov: 30,
        hemi: ['#DCEFFF', '#5E8A44', 1.0],
        sun: { pos: [-1, 10, 9], color: '#FFF0D2', intensity: 2.4, area: 10, far: 40 }, fill: 0.5, exposure: 1.0
      })
      if (dead) { stage.dispose(); return }
      const kit = await pieceKit(T, stage)
      if (dead || !stage.alive) { stage.dispose(); return }
      if (stage.sun) stage.scene.add(stage.sun.target)

      const earth = stage.keep(earthTex(T))
      const wood = stage.keep(woodTex(T, '#C99A5F'))
      wood.wrapS = wood.wrapT = T.RepeatWrapping
      const keepMat = <M extends import('three').Material>(m: M) => { stage.keep(m); return m }
      const mats: Me['mats'] = {
        cap: keepMat(new T.MeshStandardMaterial({ map: earth, roughness: 0.95 })),
        side: keepMat(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })),
        lip: keepMat(new T.MeshStandardMaterial({ color: 0x5E9E3A, roughness: 0.9 })),
        water: keepMat(new T.MeshStandardMaterial({ color: 0x1F7FC4, roughness: 0.1, metalness: 0.05, transparent: true, opacity: 0.9 })),
        foam: keepMat(new T.MeshBasicMaterial({ color: 0xE8F7FF })),
        bed: keepMat(new T.MeshStandardMaterial({ map: earth, roughness: 1 })),
        pin: keepMat(new T.MeshStandardMaterial({ color: 0x4A4F57, metalness: 0.6, roughness: 0.4 })),
        bolt: keepMat(new T.MeshStandardMaterial({ color: 0x6E7A86, metalness: 0.7, roughness: 0.35 })),
        nut: keepMat(new T.MeshStandardMaterial({ color: 0xFFC533, metalness: 0.4, roughness: 0.4 })),
        dot: keepMat(new T.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.8, depthWrite: false })),
        ring: keepMat(new T.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.5, depthWrite: false })),
        cand: keepMat(new T.MeshBasicMaterial({ color: 0xFFD34D, transparent: true, opacity: 0.7, depthWrite: false })),
        glow: keepMat(new T.MeshBasicMaterial({ color: 0xFFD34D, transparent: true, opacity: 0.95, depthWrite: false })),
        ghost: keepMat(new T.MeshStandardMaterial({ map: wood, color: WOOD, transparent: true, opacity: 0.75, emissive: 0x6A4A10, roughness: 0.75 }))
      }
      const pinGeo = stage.keep(new T.CylinderGeometry(0.08, 0.08, 0.06, 14))
      pinGeo.rotateX(Math.PI / 2); pinGeo.translate(0, 0, 0.66)
      const geo = {
        road: stage.keep(new T.BoxGeometry(L * 0.98, H, 1.24)),
        beam: stage.keep(new T.BoxGeometry(L * 0.96, 0.1, 0.12)),
        pin: pinGeo
      }
      // La goutte de sueur du « Ouf ! » : ronde en bas, pointue en haut, un reflet blanc
      const tear = Array.from({ length: 17 }, (_, i) => {
        const a = Math.PI * (1 - i / 16)
        return new T.Vector2(Math.max(0.0005, 0.16 * Math.sin(a) * Math.sin(a / 2)), 0.16 * Math.cos(a))
      })
      const sweat: Me['sweat'] = {
        geo: stage.keep(new T.LatheGeometry(tear, 24)),
        mat: keepMat(new T.MeshStandardMaterial({ color: 0x5BB8F5, emissive: 0x1F6FB0, emissiveIntensity: 0.45, roughness: 0.2 })),
        shineGeo: stage.keep(new T.SphereGeometry(0.035, 12, 8)),
        shine: keepMat(new T.MeshBasicMaterial({ color: 0xFFFFFF }))
      }

      // Le pré au loin et ses collines (le même pour toutes les rivières)
      const far = new T.Mesh(new T.PlaneGeometry(200, 120), keepMat(new T.MeshStandardMaterial({ color: 0x6FAE45, roughness: 1 })))
      far.rotation.x = -Math.PI / 2; far.position.set(2, H / 2 - 0.02, 0.8 - 30 - 60)
      stage.scene.add(far)
      const hillMat = keepMat(new T.MeshStandardMaterial({ color: 0x7DB656, roughness: 1 }))
      for (const [x, z, r, h] of [[-14, -46, 16, 5], [6, -58, 22, 7], [24, -44, 15, 4.5], [-30, -60, 20, 6]]) {
        const hill = new T.Mesh(new T.SphereGeometry(1, 24, 12), hillMat)
        hill.scale.set(r, h, r * 0.6); hill.position.set(x, -0.5, z)
        stage.scene.add(hill)
      }
      // La ferme derrière, de part et d'autre de la rivière
      const decor: Me['decor'] = []
      const put = (id: PieceId, side: -1 | 1, dx: number, z: number, s: number, ry = 0) => {
        const p = kit.make(id)
        p.g.position.set(0, H / 2, z); p.g.scale.setScalar(s); p.g.rotation.y = ry
        stage.scene.add(p.g)
        decor.push({ g: p.g, side, dx })
      }
      put('appleTree', -1, -4.2, -3.2, 0.62, 0.4); put('bush', -1, -1.7, -3.6, 0.42, 1); put('bush', -1, -6.5, -2.2, 0.5, 2)
      put('haystack', 1, 3.4, -3.3, 0.5, 0.6); put('barn', 1, 6.6, -8.5, 0.62, -0.5); put('appleTree', 1, 1.2, -6.5, 0.55, 1.3)
      put('bush', 1, 1.4, -2.6, 0.38, 0.2)

      // Le tracteur de la ferme (du foin dans le godet), au bout du châssis de la physique
      const tractor = new T.Group()
      const model = kit.make('tractor').g
      model.scale.setScalar(0.55)
      model.position.y = -0.55
      tractor.add(model)
      stage.scene.add(tractor)

      // Le geste : la planche fantôme, les voisines possibles, la visée
      const ghost = {
        road: plankGroup(T, geo, true, mats.ghost, false),
        beam: plankGroup(T, geo, false, mats.ghost, false)
      }
      ghost.road.visible = ghost.beam.visible = false
      stage.scene.add(ghost.road, ghost.beam)
      const candGeo = stage.keep(new T.RingGeometry(0.1, 0.15, 28))
      const cands = Array.from({ length: 6 }, () => { const m = new T.Mesh(candGeo, mats.cand); m.visible = false; stage.scene.add(m); return m })
      const glow = new T.Mesh(stage.keep(new T.RingGeometry(0.14, 0.24, 32)), mats.glow)
      glow.visible = false
      stage.scene.add(glow)

      const crit = critterKit(T)
      const rule = TIERS[c.tier]
      const game = arcade(c, {
        host: arena,
        lives: rule.hearts,
        scoreIcon: ICON.flag,
        plainScore: true,
        stars: s => (s.score >= RIVERS ? 3 : s.score >= 4 ? 2 : 1)
      })
      me = {
        c, root: c.root, arena, stage, T, C, game, fx: particles(stage, 500), shake: camShake(stage), crit, wood, geo, mats,
        rule, n: rule.start, lat: lattice(rule.start), spans: [], budget: 0, crossed: 0, firstTry: true, phase: 'load',
        river: null, dots: new Map(), cands, glow, ghost, views: [], pins: new Map(), decor, tractor,
        animal: null, kind: null, hop: 0, sweat, drops: [], sim: null, step: fixedStep(DT, 8), drive: false, gain: GAIN,
        fallT: 0, falling: false, splashed: false, splashT: 0, creakT: 0, oufT: 0, t: 0, drag: null, tap: null, removedAt: -1, pullBack: 0, camReady: false
      }
      const m = me
      me_ = m
      newRiver(m, rule.start)
      hideLoader()

      const down = (e: PointerEvent) => onDown(m, e)
      const move = (e: PointerEvent) => onMove(m, e)
      const up = (e: PointerEvent) => onUp(m, e)
      holder.addEventListener('pointerdown', down)
      window.addEventListener('pointermove', move)
      window.addEventListener('pointerup', up)
      window.addEventListener('pointercancel', up)
      c.root.querySelector('.pnt-go')!.addEventListener('click', () => go(m))

      if ((window as unknown as { __BOT?: boolean }).__BOT) {
        // L'accroche des bots : l'état, et un pont posé d'un coup
        ;(window as unknown as { __pnt: unknown }).__pnt = {
          get phase() { return m.phase },
          get width() { return m.n },
          get budget() { return m.budget },
          get used() { return m.spans.length },
          get crossed() { return m.crossed },
          get lives() { return m.game.s.lives },
          get drops() { return m.drops.length },
          get tractorX() { return m.sim ? m.sim.chassis.position.x : TRACTOR.X0 },
          pegScreen(r: number, k: number) { return scr(m, [r, k]) },
          /** Les affiches : une rivière de `n` d'emblée, avec `extra` planches de plus (et l'animal voulu). */
          river(n: number, extra = 0, kind?: CritterKind) { newRiver(m, n, kind); m.budget += extra; paintBuild(m) },
          reference() { return reference(m.n) },
          build(spans: Span[]) {
            if (m.phase !== 'build') return false
            m.spans = prune(m.lat, spans).slice(0, m.budget)
            rebuildViews(m)
            return true
          },
          go() { go(m) }
        }
      }

      stage.keep({ dispose() {
        holder.removeEventListener('pointerdown', down)
        window.removeEventListener('pointermove', move)
        window.removeEventListener('pointerup', up)
        window.removeEventListener('pointercancel', up)
        m.fx.dispose()
        m.game.dispose()
        m.crit.dispose()
        const w = window as unknown as { __pnt?: unknown }
        if (w.__pnt) delete w.__pnt
      } })
      stage.start(dt => { if (me_ === m && !dead) update(m, dt) })
    })().catch(err => { if (!dead) throw err })

    return () => {
      if (dead) return
      dead = true
      if (me) me.stage.dispose()
      if (me_ === me) me_ = null
      me = null
    }
  }
}
