/* @version 2026-12-07 22:50 */
import type { GameContext, GameDef } from '../core/types'
import { createStage, fixedStep, loader, loadPhysics, type Stage, type T3, type Cannon } from '../core/three3d'
import { particles, camShake, toScreen, type Particles, type CamShake } from '../core/scene3d'
import { critterKit, type Critter, type CritterKind, type CritterKit } from '../core/critters'
import { sfx, preloadSfx, cry, preloadCries, CRY, type AnimalVoice } from '../core/sfx'
import { sWin, tone } from '../core/audio'
import { impact } from '../core/impact'
import { ICON } from '../core/icons'
import { arcade, type Arcade } from '../core/arcade'
import {
  DT, H, L, NEAR, RIVERS, TIERS, TRACTOR, budget, buildSim, canPlace, held, isRoad, lattice,
  neighbors, nextWidth, pegKey, pegPos, prune, reference, roadComplete, spanKey,
  type Lattice, type Peg, type Sim, type Span, type TierRule
} from '../core/pont'
import {
  RED, WATER, WOOD_BEAM, WOOD_ROAD, Z_PEG, createPontWorld, restOf, stressColor,
  type G3, type M3, type Mat, type PontWorld
} from '../core/pont3d'

/* 🌉 LE PONT DU TRACTEUR (refait le 7/12, Jouer) —
   Construis un pont en bois solide au-dessus de la rivière pour que le tracteur
   rejoigne son animal de la ferme :
   - 1 clic sur un guide lumineux (route dorée ou poutre de renfort) pose la
     planche directement — ET le glisser-déposer d'une cheville à l'autre
     marche aussi avec la même fluidité ;
   - 1 clic sur une planche déjà posée la retire (avec bouton Annuler ↩ et
     Effacer 🗑 pour essayer sans frustration) ;
   - bouton Idée 💡 (optionnel, zéro pénalité) : montre 5 s en vert le plan
     en triangles pour apprendre comment un pont devient solide ;
   - vraie physique cannon-es : les planches plient, rougissent, grincent puis
     craquent si c'est trop fragile ; les roues du tracteur tournent et sa
     cheminée fume pendant la traversée.
   Conception (5/12, refonte du 7/12 notée en tête) :
   docs/superpowers/specs/2026-12-05-pont-tracteur-design.md. */

type Phase = 'load' | 'build' | 'cross' | 'fall' | 'win' | 'over'

const GAIN = 3
const SIZE: Partial<Record<CritterKind, number>> = {
  cow: 0.95, horse: 1, pig: 0.8, sheep: 0.8, goat: 0.8, dog: 0.7, cat: 0.62, hen: 0.58, rooster: 0.62, duck: 0.58
}
const PLANK_ICON = `<svg viewBox="0 0 20 64" aria-hidden="true"><rect x="2" y="1" width="16" height="62" rx="4" fill="#C99A5F" stroke="#7A5232" stroke-width="2"/><path d="M7 8v48M13 12v40" stroke="#A97A48" stroke-width="1.6" stroke-linecap="round"/><circle cx="10" cy="7" r="2.2" fill="#4A4F57"/><circle cx="10" cy="57" r="2.2" fill="#4A4F57"/></svg>`
const UNDO_SVG = `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M9 14 4 9l5-5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 9h10a6 6 0 1 1 0 12h-3" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>`
const CLEAR_SVG = `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>`
const HINT_SVG = `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.7.6 1 1.3 1 2.1h5c0-.8.3-1.5 1-2.1A6 6 0 0 0 12 3z" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>`

interface View { span: Span; road: boolean; g: G3; mat: Mat; s: number; max: number; wet: boolean }
interface Drop { m: M3; vx: number; vy: number; t: number }
const DROP_LIFE = 1.0
interface Drag { id: number; from: Peg; to: Peg | null; x: number; y: number }
type Tap =
  | { kind: 'remove'; id: number; i: number; x: number; y: number; near: Peg | null }
  | { kind: 'add'; id: number; span: Span; x: number; y: number; near: Peg | null }

interface Me {
  c: GameContext
  root: HTMLElement
  arena: HTMLElement
  stage: Stage
  T: T3
  C: Cannon
  world: PontWorld
  game: Arcade
  fx: Particles
  shake: CamShake
  crit: CritterKit
  rule: TierRule
  n: number
  lat: Lattice
  spans: Span[]
  undoStack: Span[][]
  budget: number
  crossed: number
  firstTry: boolean
  phase: Phase
  views: View[]
  pins: Map<string, M3>
  animal: Critter | null
  kind: CritterKind | null
  hop: number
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
  hintT: number
  smokeT: number
  prevTractorX: number
  t: number
  drag: Drag | null
  tap: Tap | null
  removedAt: number
  pullBack: number
  camReady: boolean
}

let me_: Me | null = null

/* ---------- Les planches et guides ---------- */

function rebuildViews(me: Me) {
  for (const v of me.views) { me.stage.scene.remove(v.g); v.mat.dispose() }
  me.views = me.spans.map(span => {
    const road = isRoad(span)
    const mat = new me.T.MeshStandardMaterial({
      map: road ? me.world.deck : me.world.wood,
      color: road ? WOOD_ROAD : WOOD_BEAM,
      roughness: 0.72
    })
    const g = me.world.plankGroup(road, mat, true)
    const r = restOf(span)
    g.position.set(r.x, r.y, 0)
    g.rotation.z = r.a
    me.stage.scene.add(g)
    return { span, road, g, mat, s: 0, max: 0, wet: false }
  })
  // Boulons d'assemblage aux extrémités des planches posées (hors ancrages)
  const anchors = new Set(me.lat.anchors.map(pegKey))
  const want = new Set<string>()
  for (const [a, b] of me.spans) for (const p of [a, b]) if (!anchors.has(pegKey(p))) want.add(pegKey(p))
  for (const [k, m] of me.pins) if (!want.has(k)) { me.stage.scene.remove(m); me.pins.delete(k) }
  for (const k of want) if (!me.pins.has(k)) {
    const m = new me.T.Mesh(me.world.geo.pin, me.world.mats.pin)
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

/** Met à jour les guides interactifs sur la rivière, la pile de planches et les boutons d'outils. */
function paintBuild(me: Me) {
  const building = me.phase === 'build'
  const h = held(me.lat, me.spans)
  const have = new Set(me.spans.map(spanKey))
  const refSet = me.hintT > 0 ? new Set(reference(me.n).map(spanKey)) : null

  for (const [k, g] of me.world.dots) g.visible = building && !h.has(k)

  for (const g of me.world.guides) {
    if (!building || have.has(g.key)) { g.mesh.visible = false; continue }
    const [a, b] = g.span
    const ok = canPlace(me.lat, me.spans, a, b) || canPlace(me.lat, me.spans, b, a)
    const isHint = !!refSet?.has(g.key)
    g.mesh.visible = ok || g.road || isHint
    if (isHint) {
      g.mat.color.setHex(0x1BD954)
      g.mat.opacity = 0.88
    } else if (ok) {
      g.mat.color.setHex(g.road ? 0xFFD644 : 0xFFFFFF)
      g.mat.opacity = g.road ? 0.72 : 0.28
    } else {
      g.mat.color.setHex(0xFFFFFF)
      g.mat.opacity = g.road ? 0.22 : 0.06
    }
  }

  const used = me.spans.length
  const left = Math.max(0, me.budget - used)
  const pile = me.root.querySelector<HTMLElement>('.pnt-pile')!
  const shown = Math.min(me.budget, 12)
  const leftShown = Math.round((left / Math.max(1, me.budget)) * shown)
  pile.innerHTML = Array.from({ length: shown }, (_, i) => `<i class="pnt-pl${i < leftShown ? '' : ' used'}">${PLANK_ICON}</i>`).join('')
  const countEl = me.root.querySelector<HTMLElement>('.pnt-count')!
  countEl.textContent = String(left)
  countEl.classList.toggle('zero', left === 0)

  const ready = building && roadComplete(me.n, me.spans)
  const item = me.root.querySelector<HTMLElement>('.pnt-goitem')!
  const goBtn = me.root.querySelector<HTMLElement>('.pnt-go')!
  item.hidden = !building
  goBtn.classList.toggle('on', ready)
  me.root.querySelector<HTMLElement>('.pnt-pilebox')!.classList.toggle('off', !building)
  const tools = me.root.querySelector<HTMLElement>('.pnt-tools')!
  tools.classList.toggle('off', !building)
  me.root.querySelector<HTMLButtonElement>('.pnt-undo')!.disabled = !me.undoStack.length
  me.root.querySelector<HTMLButtonElement>('.pnt-clear')!.disabled = !me.spans.length
  me.root.querySelector<HTMLButtonElement>('.pnt-hint')!.classList.toggle('on', me.hintT > 0)
}

function paintDots(me: Me) {
  me.root.querySelector('.pnt-dots')!.innerHTML = Array.from({ length: RIVERS }, (_, i) =>
    `<i class="sn-dot${i < me.crossed ? ' on' : ''}${i === me.crossed && me.phase !== 'over' ? ' cur' : ''}"></i>`).join('')
}

/* ---------- Gestes : 1 clic sur un guide OU glisser d'une cheville à une voisine ---------- */
const scr = (me: Me, p: Peg) => { const q = pegPos(...p); return toScreen(me.stage, { x: q.x, y: q.y, z: Z_PEG }) }

function plankPx(me: Me) {
  const a = scr(me, [0, 0]), b = scr(me, [0, 1])
  return Math.hypot(b.x - a.x, b.y - a.y)
}

function pickPeg(me: Me, x: number, y: number, reach: number): Peg | null {
  let best: Peg | null = null, bd = Math.max(24, plankPx(me) * reach)
  const h = held(me.lat, me.spans)
  for (const p of me.lat.pegs) {
    if (!h.has(pegKey(p))) continue
    const s = scr(me, p), d = Math.hypot(s.x - x, s.y - y)
    if (d < bd) { bd = d; best = p }
  }
  return best
}

function pickPlank(me: Me, x: number, y: number): number {
  let best = -1, bd = Math.max(20, plankPx(me) * 0.24)
  me.spans.forEach((s, i) => {
    const a = scr(me, s[0]), b = scr(me, s[1])
    const vx = b.x - a.x, vy = b.y - a.y, len2 = vx * vx + vy * vy || 1
    const t = Math.max(0.18, Math.min(0.82, ((x - a.x) * vx + (y - a.y) * vy) / len2))
    const d = Math.hypot(a.x + vx * t - x, a.y + vy * t - y)
    if (d < bd) { bd = d; best = i }
  })
  return best
}

/** Trouve l'emplacement vide posable (guide) le plus proche du doigt pour la pose en 1 tap. */
function pickEmptySpan(me: Me, x: number, y: number): Span | null {
  let best: Span | null = null
  let bd = Math.max(24, plankPx(me) * 0.28)
  const have = new Set(me.spans.map(spanKey))
  for (const g of me.world.guides) {
    if (have.has(g.key)) continue
    const [pA, pB] = g.span
    const okAB = canPlace(me.lat, me.spans, pA, pB)
    const okBA = !okAB && canPlace(me.lat, me.spans, pB, pA)
    if (!okAB && !okBA) continue
    const a = scr(me, pA), b = scr(me, pB)
    const vx = b.x - a.x, vy = b.y - a.y, len2 = vx * vx + vy * vy || 1
    const t = Math.max(0.2, Math.min(0.8, ((x - a.x) * vx + (y - a.y) * vy) / len2))
    const d = Math.hypot(a.x + vx * t - x, a.y + vy * t - y)
    // Légère priorité à la route (rangée 0) en cas d'hésitation
    const score = g.road ? d * 0.85 : d
    if (score < bd) { bd = score; best = okAB ? [pA, pB] : [pB, pA] }
  }
  return best
}

function aim(me: Me, from: Peg, x: number, y: number): Peg | null {
  const s = scr(me, from)
  const dx = x - s.x, dy = y - s.y, d = Math.hypot(dx, dy)
  const cands = neighbors(me.lat, from).filter(q => canPlace(me.lat, me.spans, from, q))
  if (!cands.length) return null
  const one = scr(me, cands[0])
  if (d < Math.hypot(one.x - s.x, one.y - s.y) * 0.35) return null
  let best: Peg | null = null, ba = 0.62
  for (const q of cands) {
    const t = scr(me, q)
    const a = Math.abs(Math.atan2(dx * (t.y - s.y) - dy * (t.x - s.x), dx * (t.x - s.x) + dy * (t.y - s.y)))
    if (a < ba) { ba = a; best = q }
  }
  return best
}

function paintDrag(me: Me) {
  const d = me.drag
  const { ghost, glow, cands } = me.world
  ghost.road.visible = ghost.beam.visible = false
  glow.visible = false
  for (const m of cands) m.visible = false
  if (!d) return
  const opts = neighbors(me.lat, d.from).filter(q => canPlace(me.lat, me.spans, d.from, q))
  opts.forEach((q, i) => {
    const m = cands[i]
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
    glow.position.set(b.x, b.y, Z_PEG + 0.02)
    glow.visible = true
  } else {
    const s = scr(me, d.from)
    const ang = Math.atan2(-(d.y - s.y), d.x - s.x)
    b = { x: a.x + Math.cos(ang) * L, y: a.y + Math.sin(ang) * L }
  }
  const g = road ? ghost.road : ghost.beam
  g.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, 0.02)
  g.rotation.z = Math.atan2(b.y - a.y, b.x - a.x)
  g.visible = true
}

function startDrag(me: Me, id: number, from: Peg, x: number, y: number) {
  me.drag = { id, from, to: null, x, y }
  sfx('click', { vol: 0.35 })
  paintDrag(me)
}

function pushUndo(me: Me) {
  me.undoStack.push(me.spans.map(s => [[...s[0]] as Peg, [...s[1]] as Peg]))
  if (me.undoStack.length > 30) me.undoStack.shift()
}

function doUndo(me: Me) {
  if (me.phase !== 'build' || !me.undoStack.length) return
  me.spans = me.undoStack.pop()!
  sfx('pluck', { rate: 1.05, vol: 0.5 })
  rebuildViews(me)
}

function doClear(me: Me) {
  if (me.phase !== 'build' || !me.spans.length) return
  pushUndo(me)
  me.spans = []
  sfx('pluck', { rate: 0.78, vol: 0.6 })
  rebuildViews(me)
}

function doHint(me: Me) {
  if (me.phase !== 'build') return
  me.hintT = me.hintT > 0 ? 0 : 5.5
  tone(me.hintT > 0 ? 780 : 480, 0.1, 'triangle', 0.07)
  paintBuild(me)
}

function flashEmpty(me: Me) {
  sfx('error', { vol: 0.35 })
  const box = me.root.querySelector('.pnt-pilebox')!
  box.classList.remove('empty'); void (box as HTMLElement).offsetWidth; box.classList.add('empty')
}

function place(me: Me, span: Span) {
  if (me.spans.length >= me.budget) { flashEmpty(me); return }
  pushUndo(me)
  me.spans.push(span)
  sfx('chop', { rate: 1.05 + Math.random() * 0.25, vol: 0.75 })
  const r = restOf(span)
  me.fx.burst({ x: r.x, y: r.y, z: 0.6 }, { count: 10, color: [0xE8C28A, 0xFFFFFF], speed: 1.1, life: 0.5, size: 0.09, gravity: 3 })
  rebuildViews(me)
  if (roadComplete(me.n, me.spans) && isRoad(span)) sfx('confirm', { vol: 0.4, rate: 1.2 })
}

function removePlank(me: Me, i: number) {
  if (me.t - me.removedAt < 0.25 || !me.spans[i]) return
  me.removedAt = me.t
  pushUndo(me)
  const r = restOf(me.spans[i])
  me.spans = prune(me.lat, me.spans.filter((_, j) => j !== i))
  sfx('pluck', { rate: 0.9, vol: 0.7 })
  me.fx.burst({ x: r.x, y: r.y, z: 0.6 }, { count: 8, color: [0xE8C28A, 0xC99A5F], speed: 1.2, life: 0.6, size: 0.1, gravity: 4 })
  rebuildViews(me)
}

function onDown(me: Me, e: PointerEvent) {
  if (me.phase !== 'build' || me.drag || me.tap) return
  const x = e.clientX, y = e.clientY
  // 1. Tout près d'une cheville tenue : on glisse une planche depuis elle
  const p = pickPeg(me, x, y, 0.28)
  if (p) { startDrag(me, e.pointerId, p, x, y); return }
  // 2. Milieu d'une planche existante : retrait au tap (ou glisser si on bouge)
  const i = pickPlank(me, x, y)
  if (i >= 0) { me.tap = { kind: 'remove', id: e.pointerId, i, x, y, near: pickPeg(me, x, y, 0.62) }; return }
  // 3. Emplacement guide vide et posable : 1 clic pose la planche !
  const empty = pickEmptySpan(me, x, y)
  if (empty) { me.tap = { kind: 'add', id: e.pointerId, span: empty, x, y, near: pickPeg(me, x, y, 0.62) }; return }
  // 4. Sinon une cheville tenue un peu plus loin
  const q = pickPeg(me, x, y, 0.62)
  if (q) startDrag(me, e.pointerId, q, x, y)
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
  if (to && (!d.to || pegKey(to) !== pegKey(d.to))) sfx('tick', { vol: 0.25, rate: 1.3 })
  d.to = to
  paintDrag(me)
}

function onUp(me: Me, e: PointerEvent) {
  const t = me.tap
  if (t && e.pointerId === t.id) {
    me.tap = null
    if (e.type === 'pointerup' && me.phase === 'build') {
      if (t.kind === 'remove') removePlank(me, t.i)
      else place(me, t.span)
    }
    return
  }
  const d = me.drag
  if (!d || e.pointerId !== d.id) return
  me.drag = null
  paintDrag(me)
  if (e.type === 'pointercancel' || !d.to || me.phase !== 'build') return
  place(me, [d.from, d.to])
}

/* ---------- La traversée ---------- */

function go(me: Me) {
  if (me.phase !== 'build') return
  me.drag = null
  me.tap = null
  me.hintT = 0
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
  me.prevTractorX = TRACTOR.X0
  sfx('switch', { vol: 0.6 })
  // Petit klaxon joyeux du tracteur au départ
  tone(392, 0.09, 'triangle', 0.08)
  tone(523, 0.14, 'triangle', 0.08, 0.1)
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
    if (v.g.position.y < WATER + 0.03) {
      v.g.position.y = WATER + 0.03
      v.g.rotation.z = 0
      if (!v.wet) {
        v.wet = true
        me.fx.burst({ x: v.g.position.x, y: WATER, z: 0.5 }, { count: 24, color: [0xFFFFFF, 0xCFEFFF, 0x8FD3FF], speed: 2.6, spread: 0.5, life: 0.8, size: 0.5, gravity: 9 })
        sfx('drop', { vol: 0.5, rate: 0.8 + Math.random() * 0.3 })
      }
    }
    const want = me.phase === 'win' ? 0 : p.stress
    const before = v.s
    v.s += (want - v.s) * Math.min(1, dt * 12)
    v.max = Math.max(v.max, p.stress)
    if (before < 0.6 && v.s >= 0.6 && me.creakT <= 0 && me.phase === 'cross') {
      sfx('creak', { rate: 0.8 + Math.random() * 0.4, vol: 0.55 })
      me.creakT = 0.4
    }
    stressColor(T, v.road ? WOOD_ROAD : WOOD_BEAM, Math.min(1, v.s), col)
    v.mat.color.copy(col)
    const glow = v.s > 0.8 ? (Math.min(1, v.s) - 0.8) * 1.4 : 0
    v.mat.emissive.setHex(RED).multiplyScalar(glow)
    if (me.oufT > 0 && v.max >= 0.75) {
      const f = 0.55 * (0.5 + 0.5 * Math.sin(me.oufT * 22))
      v.mat.emissive.setRGB(f, f, f)
    }
  })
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
  const c = sim.chassis
  const ang = wrap(2 * Math.atan2(c.quaternion.z, c.quaternion.w))
  let y = c.position.y + (me.gain - 1) * roadY(me, c.position.x)
  if (y < WATER + 0.1) {
    if (!me.splashed) { splash(me, c.position.x); me.splashT = me.fallT }
    y = Math.max(y, WATER + 0.05 - (me.fallT - me.splashT) * 0.35, WATER - 0.35)
  }
  // Rotation des roues du tracteur proportionnelle au chemin parcouru
  const dx = c.position.x - me.prevTractorX
  me.prevTractorX = c.position.x
  if (Math.abs(dx) > 1e-4) for (const w of me.world.tractorWheels) w.rotation.y -= dx * 2.8
  me.world.tractor.position.set(c.position.x, y, 0)
  me.world.tractor.rotation.z = ang * (1 + (me.gain - 1) * 0.3)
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
  const joy = () => {
    if (me_ !== me) return
    me.hop = 1.6
    if (me.kind) { const v = CRY[me.kind]; if (v) cry(v, { vol: 0.8 }) }
    const a = me.animal?.obj.position
    if (a) me.fx.burst({ x: a.x, y: a.y + 0.8, z: a.z }, { count: 60, color: [0xFFD34D, 0xFF6B81, 0x6EDB8A, 0x7CC8FF], speed: 3.2, life: 1.4, size: 0.16, gravity: 5 })
  }
  if (ouf) {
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
    const m = new me.T.Mesh(me.world.sweat.geo, me.world.sweat.mat)
    const shine = new me.T.Mesh(me.world.sweat.shineGeo, me.world.sweat.shine)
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
    d.m.rotation.z = Math.atan2(d.vx, -d.vy)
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
  me.world.tractor.position.set(TRACTOR.X0, TRACTOR.CY, 0)
  me.world.tractor.rotation.z = 0
  me.prevTractorX = TRACTOR.X0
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
  me.undoStack = []
  me.budget = budget(n, me.rule.margin)
  me.firstTry = true
  me.phase = 'build'
  me.oufT = 0
  me.hintT = 0
  me.world.buildRiver(n, me.lat)
  resetTractor(me)
  rebuildViews(me)
  if (me.animal) me.stage.scene.remove(me.animal.obj)
  me.kind = kind ?? pickAnimal(me)
  const size = SIZE[me.kind] ?? 0.8
  me.animal = me.crit.make(me.kind, size)
  me.animal.obj.position.set(n * L + 3.1 + Math.max(0, size - 0.62) * 0.9, H / 2, -0.5)
  me.animal.obj.rotation.y = -0.9
  me.stage.scene.add(me.animal.obj)
  me.hop = 0
  paintDots(me)
  const v = CRY[me.kind]
  if (v) me.c.after(700, () => { if (me.phase === 'build') cry(v as AnimalVoice, { vol: 0.7 }) })
  me.stage.settle()
}

/* ---------- La caméra : vraie vue vallée lumineuse (65 % paysage & pont, 35 % rivière) ---------- */
function frame(me: Me, dt: number) {
  const cam = me.stage.camera
  const n = me.n
  const x0 = -3.5, x1 = n * L + 3.9, y0 = -2.1, y1 = 2.0
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 + 0.22
  const tanV = Math.tan(cam.fov * Math.PI / 360)
  const dist = Math.max((y1 - y0) / 2 / tanV, (x1 - x0) / 2 / (tanV * cam.aspect)) * 1.04 * (1 + me.pullBack * 0.3)
  const el = 0.22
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
  me.world.animateEnv(dt, me.t, me.n)
  if (me.creakT > 0) me.creakT -= dt
  if (me.oufT > 0) me.oufT = Math.max(0, me.oufT - dt)
  if (me.hintT > 0) {
    me.hintT = Math.max(0, me.hintT - dt)
    if (me.hintT === 0) paintBuild(me)
    else {
      const pulse = 0.72 + 0.24 * Math.sin(me.t * 6)
      for (const g of me.world.guides) if (g.mesh.visible && g.mat.color.getHex() === 0x1BD954) g.mat.opacity = pulse
    }
  }
  // Fumée douce de la cheminée du tracteur (plus vive quand il roule)
  if (!me.splashed && me.phase !== 'over') {
    me.smokeT -= dt
    if (me.smokeT <= 0) {
      me.smokeT = me.phase === 'cross' ? 0.16 : 0.65
      const tp = me.world.tractor.position
      me.fx.burst({ x: tp.x + 0.2, y: tp.y + 0.42, z: 0.1 }, {
        count: 1, color: [0xFFFFFF, 0xE8F1F8], speed: 0.4, spread: 0.25, life: 0.9, size: 0.14, gravity: -0.7
      })
    }
  }
  const sim = me.sim
  if (sim) {
    if (me.falling) me.fallT += dt
    if (!me.falling && me.phase !== 'cross' && me.drive && sim.chassis.position.x > me.n * L + 1.2) {
      me.drive = false
      for (const b of [sim.chassis, sim.rear, sim.front]) { b.linearDamping = 0.97; b.angularDamping = 0.97 }
    }
    const frozen = me.fallT > 2.5 || (!me.falling && !me.drive && sim.chassis.velocity.x < 0.05)
    if (!frozen) me.step(dt, () => { onEvents(me, sim.step(me.drive)); judge(me) })
    syncSim(me, dt)
  }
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
        <div class="pnt-pilebox off">
          <div class="pnt-pile"></div>
          <span class="pnt-count">0</span>
        </div>
        <div class="pnt-tools off">
          <span class="tool-item"><button type="button" class="pnt-tbtn pnt-undo" aria-label="Annuler">${UNDO_SVG}</button><i class="tool-cap">Annuler</i></span>
          <span class="tool-item"><button type="button" class="pnt-tbtn pnt-clear" aria-label="Tout effacer">${CLEAR_SVG}</button><i class="tool-cap">Effacer</i></span>
          <span class="tool-item"><button type="button" class="pnt-tbtn pnt-hint" aria-label="Idée de pont">${HINT_SVG}</button><i class="tool-cap">Idée</i></span>
        </div>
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
        sky: '#9ED8F6', fog: [32, 95], fov: 30,
        hemi: ['#E4F5FF', '#5C9242', 1.05],
        sun: { pos: [-1, 11, 9], color: '#FFF2D6', intensity: 2.35, area: 11, far: 42 }, fill: 0.55, exposure: 1.02
      })
      if (dead) { stage.dispose(); return }
      const world = await createPontWorld(stage)
      if (!world || dead || !stage.alive) { stage.dispose(); return }
      if (stage.sun) stage.scene.add(stage.sun.target)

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
        c, root: c.root, arena, stage, T, C, world, game, fx: particles(stage, 500), shake: camShake(stage), crit,
        rule, n: rule.start, lat: lattice(rule.start), spans: [], undoStack: [], budget: 0, crossed: 0, firstTry: true, phase: 'load',
        views: [], pins: new Map(), animal: null, kind: null, hop: 0, drops: [], sim: null, step: fixedStep(DT, 8), drive: false,
        gain: GAIN, fallT: 0, falling: false, splashed: false, splashT: 0, creakT: 0, oufT: 0, hintT: 0, smokeT: 0.4,
        prevTractorX: TRACTOR.X0, t: 0, drag: null, tap: null, removedAt: -1, pullBack: 0, camReady: false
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
      c.root.querySelector('.pnt-undo')!.addEventListener('click', () => doUndo(m))
      c.root.querySelector('.pnt-clear')!.addEventListener('click', () => doClear(m))
      c.root.querySelector('.pnt-hint')!.addEventListener('click', () => doHint(m))

      if ((window as unknown as { __BOT?: boolean }).__BOT) {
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
        m.world.dispose()
        m.fx.dispose()
        m.game.dispose()
        m.crit.dispose()
        const w = window as unknown as { __pnt?: unknown }
        if (w.__pnt) delete w.__pnt
      } })
      stage.start(dt => { if (me_ === m && !dead) update(m, dt) })
    })().catch(err => { if (!dead) throw err })

    return () => {
      dead = true
      if (me) me.stage.dispose()
      if (me_ === me) me_ = null
      me = null
    }
  }
}
