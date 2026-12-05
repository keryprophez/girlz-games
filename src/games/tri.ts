/* @version 2026-12-05 20:47 */
import type { GameContext, GameDef } from '../core/types'
import { sfx, preloadSfx, type SfxName } from '../core/sfx'
import { createStage, loader, woodTex, type Stage, type T3 } from '../core/three3d'
import { particles, toScreen, type Particles } from '../core/scene3d'
import { buildFarm, type PieceId } from '../core/farm3d'
import { comeBack, recall, type Item, type Recall } from '../core/facts'
import { PIC } from '../core/imagier'
import { photoUrl } from '../core/sprites'
import { ICON } from '../core/icons'
import { FLUX, etoiles, serie, type Dechet, type Flux } from '../core/tri'
import { carte, fleur, poubelles, type Carte, type Poubelle } from '../core/tri3d'

/* ♻️ LE TRI DES DÉCHETS (5/12, Apprendre) — dans la cour de la ferme,
   quatre poubelles en 3D, chacune sa forme et sa couleur : le bac jaune
   (emballages et papiers), la colonne à verre (l'igloo vert), le composteur
   en bois, le bac gris (ordures ménagères). Un objet à la fois, en PHOTO
   sur une carte, en grand au-dessus d'elles ; la voix dit son nom (« une
   canette » : du contenu, jamais une consigne). On glisse la carte sur une
   poubelle (celle sous le doigt s'entrouvre), ou on touche la poubelle : la
   carte y vole.

   La bonne poubelle l'avale avec son bruit ; la mauvaise secoue la tête et
   la carte revient. Au 2ᵉ essai raté, la bonne poubelle luit (une aide).
   Apprendre : ni vies, ni chrono, ni bonus de vitesse ; l'objet raté revient
   trois objets plus loin (`comeBack`), et la mémoire du jeu
   (`recall('tri')`) le remet en tête de la partie suivante. La main survole
   les quatre poubelles, jamais la bonne seule.

   La fin : les poubelles sautent l'une après l'autre en claquant leur
   couvercle, une fleur pousse sur le composteur. La table des objets et
   les consignes (vérifiées) sont dans `core/tri.ts`, les poubelles dans
   `core/tri3d.ts`. Maquettes validées par le père :
   `docs/superpowers/specs/maquettes-tri/`. */

type Phase = 'load' | 'wait' | 'fly' | 'out' | 'done'

/** Une animation pilotée par la boucle de la scène (figée par la pause). */
interface Tween { t: number; dur: number; step(k: number): void; done?(): void }

interface Drag { pid: number; x0: number; y0: number; moved: boolean; grab: import('three').Vector3 }

interface State {
  root: HTMLElement
  running: boolean
  memo: Recall
  queue: Item<Dechet>[]
  round: number
  /** Ratés sur l'objet en cours (0, 1, 2…). */
  miss: number
  /** Objets triés du premier coup. */
  premiers: number
  phase: Phase
  stage: Stage | null
  T: T3 | null
  fx: Particles | null
  ray: import('three').Raycaster | null
  bins: Poubelle[]
  rings: import('three').Mesh[]
  /** Ouverture voulue et ouverture actuelle de chaque poubelle. */
  openWant: number[]
  openNow: number[]
  /** Le secouement de tête d'une poubelle (s restantes). */
  shake: number[]
  /** La poubelle qui luit (l'aide du 2ᵉ raté), ou -1. */
  glow: number
  card: Carte | null
  home: import('three').Vector3 | null
  cardScale: number
  drag: Drag | null
  hover: number
  tweens: Tween[]
  t: number
  flower: import('three').Group | null
}

let ctx: GameContext
let me_: State | null = null

const $ = (me: State, sel: string) => me.root.querySelector<HTMLElement>(sel)!

/* Les poubelles en rang, de gauche à droite (l'ordre de FLUX), et la carte au-dessus */
const BIN_X = [-2.85, -0.95, 0.95, 2.85]
const BIN_Z = 3.6
const HOME: [number, number, number] = [0, 2.9, 4.5]
const CARD = 1.3
/** La direction de la caméra (de la cible vers l'œil), celle des maquettes. */
const CAM_DIR: [number, number, number] = [0, 1.4, 6.6]

/** Le bruit de chaque poubelle qui avale. */
const GULP: Record<Flux, SfxName> = { jaune: 'cloth', verre: 'glass', compost: 'chop', gris: 'drop' }
const RING = { idle: 0xFFFFFF, aide: 0xFFD34D, ok: 0x7BE07B }

const cur = (me: State) => me.queue[me.round]
const ease = (k: number) => k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2

function tween(me: State, dur: number, step: (k: number) => void, done?: () => void) {
  me.tweens.push({ t: 0, dur, step, done })
}

/* ---------- Le cadrage : les quatre poubelles et la carte entières ---------- */
function frame(me: State) {
  const st = me.stage!, T = me.T!, cam = st.camera
  const dir = new T.Vector3(...CAM_DIR).normalize()
  const tg = new T.Vector3(0, 1.9, BIN_Z)
  const pts: import('three').Vector3[] = []
  for (const x of [BIN_X[0] - 0.75, BIN_X[3] + 0.75]) for (const y of [0, 1.6]) for (const z of [BIN_Z - 0.6, BIN_Z + 0.6]) pts.push(new T.Vector3(x, y, z))
  const hc = CARD / 2 + 0.12
  for (const dx of [-hc, hc]) for (const dy of [-hc, hc]) pts.push(new T.Vector3(HOME[0] + dx, HOME[1] + dy, HOME[2]))
  // La barre de jeu et les pastilles en haut : la scène descend un peu
  const want = { w: 1.84, h: 1.62, cy: -0.1 }
  const v = new T.Vector3()
  let dist = 12
  for (let k = 0; k < 24; k++) {
    cam.position.copy(tg).addScaledVector(dir, dist)
    cam.lookAt(tg)
    cam.updateMatrixWorld()
    let x0 = 9, x1 = -9, y0 = 9, y1 = -9
    for (const p of pts) {
      v.copy(p).project(cam)
      x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y)
    }
    const s = Math.max((x1 - x0) / want.w, (y1 - y0) / want.h)
    dist *= 0.35 + 0.65 * s
    const half = Math.tan(cam.fov * Math.PI / 360) * dist
    tg.y += ((y0 + y1) / 2 - want.cy) * half * 0.8
  }
  cam.position.copy(tg).addScaledVector(dir, dist)
  cam.lookAt(tg)
  cam.updateMatrixWorld()
}

/* ---------- La série ---------- */
function paintDots(me: State) {
  $(me, '.tri-dots').innerHTML = me.queue.map((_, i) =>
    `<i class="sn-dot${i < me.round ? ' on' : ''}${i === me.round ? ' cur' : ''}"></i>`).join('')
}

const nameOf = (it: Item<Dechet>) => {
  const p = PIC[it.fact.key]
  return p ? `${p.article} ${p.mot}`.trim() : ''
}

/** L'objet suivant : sa photo sur la carte, qui arrive en grand ; la voix dit son nom. */
async function nextCard(me: State) {
  const it = cur(me)
  me.miss = 0
  me.glow = -1
  paintDots(me)
  const card = me.card!
  card.mesh.visible = false
  try { await card.montrer(photoUrl(it.fact.key)) } catch (e) { console.warn('[tri] photo', it.fact.key, e) }
  if (!me.running) return
  me.cardScale = 0.01
  card.mesh.position.copy(me.home!)
  card.mesh.visible = true
  sfx('open', { vol: 0.35 })
  tween(me, 0.32, k => { me.cardScale = CARD * (1 + 0.12 * Math.sin(k * Math.PI)) * ease(k) }, () => {
    me.cardScale = CARD
    me.phase = 'wait'
    ctx.say(nameOf(it))
  })
}

/* ---------- Le geste ---------- */
function rayAt(me: State, e: { clientX: number; clientY: number }) {
  const r = me.stage!.renderer.domElement.getBoundingClientRect()
  const ray = me.ray!
  ray.setFromCamera(new me.T!.Vector2((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), me.stage!.camera)
  return ray
}

/** La poubelle sous le doigt : touchée, ou juste au-dessus dans sa colonne
    (une enfant de 6 ans vise large). */
function binAt(me: State, e: { clientX: number; clientY: number }): number {
  const ray = rayAt(me, e)
  const hit = ray.intersectObjects(me.bins.map(b => b.g), true)[0]
  if (hit) {
    let o: import('three').Object3D | null = hit.object
    while (o) { const i = me.bins.findIndex(b => b.g === o); if (i >= 0) return i; o = o.parent }
  }
  const st = me.stage!
  const tops = me.bins.map(b => toScreen(st, b.g.localToWorld(new me.T!.Vector3(0, 1.5, 0))))
  const feet = me.bins.map(b => toScreen(st, b.g.localToWorld(new me.T!.Vector3(0, 0, 0))))
  const gap = Math.abs(tops[1].x - tops[0].x)
  let best = -1, bd = gap * 0.55
  for (let i = 0; i < tops.length; i++) {
    if (e.clientY < tops[i].y - gap * 0.35 || e.clientY > feet[i].y + gap * 0.2) continue
    const d = Math.abs(e.clientX - tops[i].x)
    if (d < bd) { bd = d; best = i }
  }
  return best
}

function onCard(me: State, e: { clientX: number; clientY: number }) {
  const card = me.card!.mesh
  if (!card.visible) return false
  return rayAt(me, e).intersectObject(card, false).length > 0
}

/** Le plan de la carte, face à la caméra : le doigt y promène la carte. */
function onPlane(me: State, e: { clientX: number; clientY: number }) {
  const T = me.T!
  const n = new T.Vector3().subVectors(me.stage!.camera.position, me.home!).normalize()
  const plane = new T.Plane().setFromNormalAndCoplanarPoint(n, me.home!)
  return rayAt(me, e).ray.intersectPlane(plane, new T.Vector3())
}

/** La carte part vers la poubelle `i`. */
function choose(me: State, i: number) {
  if (me.phase !== 'wait') return
  me.phase = 'fly'
  me.drag = null
  me.hover = -1
  const it = cur(me)
  const bin = me.bins[i]
  const ok = bin.flux === it.fact.flux
  const T = me.T!
  const card = me.card!.mesh
  const p0 = card.position.clone()
  const mouth = bin.g.localToWorld(new T.Vector3(...bin.mouth))
  const above = mouth.clone().add(new T.Vector3(0, 0.55, 0.25))
  const s0 = me.cardScale
  sfx('whoosh', { vol: 0.3 })
  if (ok) me.openWant[i] = 1
  tween(me, 0.42, k => {
    const e = ease(k)
    card.position.lerpVectors(p0, above, e)
    card.position.y += Math.sin(k * Math.PI) * 0.6
    me.cardScale = s0 + (0.62 - s0) * e
  }, () => (ok ? gulp : refuse)(me, i, above))
}

/** La bonne poubelle avale la carte. */
function gulp(me: State, i: number, above: import('three').Vector3) {
  const it = cur(me)
  const bin = me.bins[i]
  const T = me.T!
  const card = me.card!.mesh
  if (me.miss === 0) { me.memo.note(it, true); me.premiers++ }
  me.glow = -1
  const p0 = above.clone()
  const inside = bin.g.localToWorld(new T.Vector3(bin.mouth[0], bin.mouth[1] - 0.45, bin.mouth[2]))
  tween(me, 0.3, k => {
    card.position.lerpVectors(p0, inside, k * k)
    me.cardScale = 0.62 * (1 - 0.85 * k)
  }, () => {
    card.visible = false
    sfx(GULP[bin.flux], { vol: 0.7 })
    me.fx?.burst(bin.g.localToWorld(new T.Vector3(0, bin.mouth[1] + 0.2, 0)), {
      count: 26, color: ['#FFD34D', '#FFFFFF', '#7BE07B'], speed: 3.2, spread: 0.9, life: 0.8, size: 0.16, gravity: -5
    })
    flashRing(me, i)
    me.openWant[i] = 0
    ctx.after(260, () => sfx('click', { vol: 0.45, rate: 0.8 }))
    me.round++
    paintDots(me)
    ctx.after(650, () => {
      if (!me.running) return
      if (me.round >= me.queue.length) outro(me)
      else void nextCard(me)
    })
  })
}

/** La mauvaise poubelle secoue la tête : la carte revient à sa place. */
function refuse(me: State, i: number, above: import('three').Vector3) {
  const it = cur(me)
  me.miss++
  if (me.miss === 1) {
    // Raté pour la mémoire : il revient trois objets plus loin
    me.memo.note(it, false)
    if (comeBack(me.queue, me.round)) paintDots(me)
  }
  me.shake[i] = 0.55
  sfx('bong', { vol: 0.35, rate: 1.25 })
  const card = me.card!.mesh
  const p0 = above.clone()
  ctx.after(380, () => {
    if (!me.running) return
    tween(me, 0.42, k => {
      const e = ease(k)
      card.position.lerpVectors(p0, me.home!, e)
      card.position.y += Math.sin(k * Math.PI) * 0.4
      me.cardScale = 0.62 + (CARD - 0.62) * e
    }, () => {
      me.cardScale = CARD
      // Au 2ᵉ raté, la bonne poubelle luit (une aide, pas une sanction)
      if (me.miss >= 2) me.glow = FLUX.indexOf(it.fact.flux)
      me.phase = 'wait'
    })
  })
}

function flashRing(me: State, i: number) {
  const m = me.rings[i].material as import('three').MeshBasicMaterial
  m.color.setHex(RING.ok)
  tween(me, 0.7, k => { m.opacity = 0.9 * (1 - k) + 0.3 * k }, () => m.color.setHex(RING.idle))
}

/* ---------- La fin : les poubelles sautent de joie ---------- */
function outro(me: State) {
  me.phase = 'out'
  const T = me.T!
  me.bins.forEach((b, i) => {
    ctx.after(i * 260, () => {
      if (!me.running) return
      sfx('click', { vol: 0.5, rate: 0.9 + i * 0.12 })
      tween(me, 0.5, k => {
        b.g.position.y = Math.sin(k * Math.PI) * 0.55
        me.openNow[i] = me.openWant[i] = Math.sin(k * Math.PI) * 0.8
      }, () => { b.g.position.y = 0; me.openWant[i] = 0 })
    })
  })
  ctx.after(4 * 260 + 380, () => {
    if (!me.running) return
    // Le compost nourrit les plantes : une fleur pousse sur le composteur
    const f = me.flower = fleur(T)
    f.position.set(0.22, 1.1, 0.05)
    f.scale.setScalar(0.01)
    me.bins[2].g.add(f)
    sfx('pluck', { vol: 0.5, rate: 1.2 })
    tween(me, 0.6, k => { f.scale.setScalar(Math.max(0.01, 1.7 * (k < 0.8 ? k / 0.8 * 1.1 : 1.1 - (k - 0.8) / 0.2 * 0.1))) })
    me.fx?.burst(me.bins[2].g.localToWorld(new T.Vector3(0.22, 1.8, 0.05)), { count: 30, color: ['#E85A8A', '#FFD34D', '#FFFFFF'], speed: 2.6, spread: 1, life: 0.9, size: 0.14, gravity: -4 })
  })
  ctx.after(4 * 260 + 500, () => {
    if (!me.running) return
    me.phase = 'done'
    const n = me.queue.length
    ctx.finish({
      title: 'Tout est trié !',
      msg: `Tu as trié ${n} objets dans les bonnes poubelles`,
      stars: etoiles(me.premiers, n),
      outroMs: 1600
    })
  })
}

/* ---------- La boucle ---------- */
function step(me: State, dt: number) {
  me.t += dt
  me.fx?.update(dt)
  for (const tw of [...me.tweens]) {
    tw.t += dt
    const k = Math.min(1, tw.t / tw.dur)
    tw.step(k)
    if (k >= 1) { me.tweens.splice(me.tweens.indexOf(tw), 1); tw.done?.() }
  }
  const T = me.T!
  me.bins.forEach((b, i) => {
    // Sous le doigt, une poubelle s'entrouvre (toutes pareil : rien n'est soufflé)
    const want = me.phase === 'out' ? me.openWant[i] : Math.max(me.openWant[i], me.hover === i ? 0.32 : 0)
    me.openNow[i] += (want - me.openNow[i]) * Math.min(1, dt * 12)
    b.open(me.openNow[i])
    // Secouer la tête : non, non
    if (me.shake[i] > 0) {
      me.shake[i] = Math.max(0, me.shake[i] - dt)
      b.g.rotation.z = Math.sin(me.shake[i] * 34) * 0.1 * (me.shake[i] / 0.55)
    } else b.g.rotation.z = 0
    // L'anneau au sol : l'aide luit et palpite
    const m = me.rings[i].material as import('three').MeshBasicMaterial
    if (me.glow === i) {
      m.color.setHex(RING.aide)
      m.opacity = 0.65 + 0.3 * Math.sin(me.t * 6)
      me.rings[i].scale.setScalar(1 + 0.06 * Math.sin(me.t * 6))
    } else if (m.color.getHex() === RING.aide) {
      m.color.setHex(RING.idle); m.opacity = 0.3; me.rings[i].scale.setScalar(1)
    }
  })
  // La carte regarde la caméra, un peu penchée, et respire en attendant
  const card = me.card?.mesh
  if (card?.visible) {
    card.quaternion.copy(me.stage!.camera.quaternion)
    card.rotateZ(me.drag ? 0 : -0.05 + (me.phase === 'wait' ? Math.sin(me.t * 1.6) * 0.02 : 0))
    card.scale.setScalar(me.cardScale * (me.drag ? 0.85 : 1))
  }
  // Le haut-parleur, au coin de la carte
  const say = $(me, '.tri-say')
  const show = me.phase === 'wait' && !me.drag && !!card?.visible
  say.hidden = !show
  if (show) {
    const c = card!.localToWorld(new T.Vector3(0.5, 0.5, 0))
    const p = toScreen(me.stage!, c)
    const r = me.root.getBoundingClientRect()
    say.style.left = `${p.x - r.left}px`
    say.style.top = `${p.y - r.top}px`
  }
}

export const tri: GameDef = {
  id: 'tri', name: 'Le Tri des déchets', icon: '♻️', sq: 'sq-mint', cat: 'reflexion',
  subtitle: 'Chaque objet dans la bonne poubelle',
  // La main : elle survole les quatre poubelles, jamais la bonne seule
  hand: () => {
    const me = me_
    if (!me || me.phase !== 'wait' || me.drag || !me.stage) return null
    return { choose: me.bins.map(b => toScreen(me.stage!, b.g.localToWorld(new me.T!.Vector3(0, 0.9, 0)))) }
  },
  mount(c) {
    ctx = c
    c.root.innerHTML = `
      <div class="arena tri-arena">
        <div class="tri-scene"></div>
        <div class="mem-dots tri-dots"></div>
        <button class="tri-say" hidden aria-label="Redire le nom">${ICON.sound}</button>
      </div>`
    preloadSfx(['cloth', 'glass', 'chop', 'drop', 'click', 'bong', 'whoosh', 'open', 'pluck', 'select', 'tick'])
    const memo = recall('tri')
    const me: State = {
      root: c.root, running: true, memo, queue: serie(memo, c.tier), round: 0, miss: 0, premiers: 0, phase: 'load',
      stage: null, T: null, fx: null, ray: null, bins: [], rings: [], openWant: [0, 0, 0, 0], openNow: [0, 0, 0, 0],
      shake: [0, 0, 0, 0], glow: -1, card: null, home: null, cardScale: CARD, drag: null, hover: -1, tweens: [], t: 0, flower: null
    }
    me_ = me
    paintDots(me)
    const holder = $(me, '.tri-scene')
    const hideLoader = loader(holder, 'tri')

    const sayAgain = () => { if (me.phase === 'wait') ctx.say(nameOf(cur(me))) }
    $(me, '.tri-say').addEventListener('click', sayAgain)

    const onDown = (e: PointerEvent) => {
      if (me.phase !== 'wait' || me.drag || !me.stage) return
      if (onCard(me, e)) {
        e.preventDefault()
        const p = onPlane(me, e)
        me.drag = { pid: e.pointerId, x0: e.clientX, y0: e.clientY, moved: false, grab: p ? p.sub(me.card!.mesh.position) : new me.T!.Vector3() }
        sfx('select', { vol: 0.25 })
        return
      }
      const i = binAt(me, e)
      if (i >= 0) choose(me, i)
    }
    const onMove = (e: PointerEvent) => {
      const d = me.drag
      if (!d || d.pid !== e.pointerId || me.phase !== 'wait') return
      if (!d.moved && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 12) return
      d.moved = true
      const p = onPlane(me, e)
      if (p) me.card!.mesh.position.copy(p.sub(d.grab))
      const h = binAt(me, e)
      if (h !== me.hover && h >= 0) sfx('tick', { vol: 0.2, rate: 1.5 })
      me.hover = h
    }
    const onUp = (e: PointerEvent) => {
      const d = me.drag
      if (!d || d.pid !== e.pointerId) return
      me.drag = null
      if (me.phase !== 'wait') return
      if (!d.moved) { me.hover = -1; sayAgain(); return }
      const i = binAt(me, e)
      me.hover = -1
      if (i >= 0) { choose(me, i); return }
      // Lâchée dans le vide : elle revient à sa place
      const card = me.card!.mesh
      const p0 = card.position.clone()
      me.phase = 'fly'
      tween(me, 0.3, k => card.position.lerpVectors(p0, me.home!, ease(k)), () => { me.phase = 'wait' })
    }
    holder.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)

    ;(async () => {
      const stage = await createStage(holder, {
        sky: '#9ED4F2', fov: 36, cam: [0, 3.4, 10.2], target: [0, 2.0, 3.6],
        hemi: ['#DCEFFF', '#5E8A44', 1.0], sun: { pos: [5.5, 13, 9], color: '#FFF0D2', intensity: 2.3, area: 10, far: 45 },
        fill: 0.45, exposure: 1.0
      })
      if (!me.running) { stage.dispose(); return }
      me.stage = stage
      const T = me.T = stage.T
      me.ray = new T.Raycaster()
      me.fx = particles(stage, 300)
      const farm = await buildFarm(stage, { night: false, empty: true })
      if (!me.running) return
      // Le décor, au fond et sur les côtés : la grange, des pommiers, le poulailler
      const deco: [PieceId, number, number, number, number][] = [
        ['barn', -0.8, -5.2, 0.62, 0.15], ['appleTree', 5.6, -2.2, 0.62, 0.4], ['appleTree', -5.8, -1.8, 0.58, 1.2],
        ['haystack', 3.6, -4.6, 0.5, 0.6], ['coop', -4.4, -4.2, 0.46, 0.9], ['bush', 6.4, 2.2, 0.5, 0], ['bush', -6.5, 2.6, 0.45, 2],
        ['woodpile', 2.6, -2.2, 0.42, -0.4], ['barrels', -2.9, -1.6, 0.4, 0.7]
      ]
      for (const [id, x, z, s, ry] of deco) {
        const p = farm.make(id)
        p.g.position.set(x, 0, z)
        p.g.scale.setScalar(s)
        p.g.rotation.y = ry
        farm.root.add(p.g)
      }
      // Les quatre poubelles en rang, chacune sur son anneau
      const wood = stage.keep(woodTex(T, '#C99A5F', 1))
      me.bins = await poubelles(T, wood, r => stage.keep(r))
      if (!me.running) return
      const ringGeo = stage.keep(new T.RingGeometry(0.78, 0.98, 48))
      me.bins.forEach((b, i) => {
        b.g.position.set(BIN_X[i], 0, BIN_Z)
        b.g.rotation.y = -BIN_X[i] * 0.045
        stage.scene.add(b.g)
        const ring = new T.Mesh(ringGeo, stage.keep(new T.MeshBasicMaterial({ color: RING.idle, transparent: true, opacity: 0.3, depthWrite: false })))
        ring.rotation.x = -Math.PI / 2
        ring.position.set(BIN_X[i], 0.03, BIN_Z)
        stage.scene.add(ring)
        me.rings.push(ring)
      })
      me.home = new T.Vector3(...HOME)
      me.card = carte(T, r => stage.keep(r))
      me.card.mesh.visible = false
      stage.scene.add(me.card.mesh)
      frame(me)
      stage.onResize = () => frame(me)
      hideLoader()
      stage.start(dt => { if (me_ === me && me.running) step(me, dt) })
      void nextCard(me)
      // Crochet pour les bots de test (scripts/play.mjs) — inerte en prod
      if ((window as unknown as { __BOT?: boolean }).__BOT) {
        ;(window as unknown as { __tri: unknown }).__tri = {
          get phase() { return me.phase },
          get round() { return me.round },
          get total() { return me.queue.length },
          get premiers() { return me.premiers },
          get glow() { return me.glow },
          /** La poubelle de l'objet en cours. */
          flux: () => cur(me)?.fact.flux,
          /** L'objet en cours (sa photo). */
          key: () => cur(me)?.fact.key,
          /** Le milieu d'une poubelle, à l'écran. */
          at: (f: Flux) => { const b = me.bins[FLUX.indexOf(f)]; return toScreen(stage, b.g.localToWorld(new T.Vector3(0, 0.8, 0))) },
          /** Le centre de la carte, à l'écran. */
          card: () => toScreen(stage, me.card!.mesh.position)
        }
      }
    })().catch(err => { hideLoader(); console.error(err); if (me.running) throw err })

    return () => {
      if (!me.running) return
      me.running = false
      holder.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      me.stage?.dispose()
      if (me_ === me) me_ = null
      const w = window as unknown as { __tri?: unknown }
      if (w.__tri) delete w.__tri
    }
  }
}
