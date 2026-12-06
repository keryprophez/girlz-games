/* @version 2026-12-06 09:01 */
import type { GameContext, GameDef } from '../core/types'
import { $ } from '../core/utils'
import { tone } from '../core/audio'
import { force, impact } from '../core/impact'
import { createStage, fixedStep, loader, loadPhysics, snowTex, bumpyNormal, type Stage, type Cannon, type T3 } from '../core/three3d'
import { arcade, type Arcade } from '../core/arcade'
import { particles, camShake, type Particles, type CamShake } from '../core/scene3d'
import { winterScene, WINTER_SKY, type Winter } from '../core/winter'
import { ICON } from '../core/icons'
import { sfx, preloadSfx } from '../core/sfx'

/* La Tour de Glace — l'archétype du bon jeu Flash : UN SEUL GESTE, un plafond
   d'adresse infini, un ÉCHEC RÉEL, un réessai immédiat.

   Un bloc de glace se balance au bout d'une grue. Un tap le lâche. Bien
   centré → PARFAIT, la tour monte et le combo grimpe ; décalé → le
   PORTE-À-FAUX CASSE : ce qui dépasse du bloc du dessous se détache et
   tombe pour de vrai, et le bloc suivant a la largeur de ce qui reste. La
   précision se paie au bloc suivant, la tour s'affine — jusqu'au bloc qui ne
   recouvre plus assez et bascule : un cœur. Trois parfaits d'affilée
   redonnent un peu de largeur. Le balancier accélère avec chaque bloc posé
   (la rampe suit la performance), un « tic » à chaque extrémité fait jouer à
   l'oreille. Quand ça tombe, on le VOIT tomber (outro au ralenti), puis
   seulement le score.

   Premier jeu sur core/arcade.ts + core/scene3d.ts (2/09) ; découpe du
   porte-à-faux le 10/09. Aucun palier de déblocage : la seule récompense est
   de mieux jouer.

   Fluidité (5/12) : les blocs posés sont FONDUS par tronçons de douze
   (`fuse`), et le paysage d'hiver par secteurs (core/winter.ts) — au sol 45
   appels de dessin au lieu de 99, à 31 blocs 51 au lieu de 132 ; la même
   image, à quelques pixels près aux arêtes où deux faces du kit se
   superposent exactement. */

const BLOCK_H = 0.34
const BASE_W = 1.5
const CRANE_H = 1.65       // le bloc doit TOUJOURS rester visible au-dessus du sommet
const SETTLE_S = 1.3
const OUTRO_MS = 1800
const PERFECT = 0.075        // décalage toléré pour un parfait (m)
const MIN_OVERLAP = 0.2      // en dessous, le bloc ne tient pas : il bascule

interface Block { mesh: import('three').Mesh; body: import('cannon-es').Body; w: number; x: number }

/** La tour posée, fondue : les blocs figés par tronçons de douze, un
    maillage chacun — un appel de dessin par tronçon (avant : un par bloc,
    jusqu'à 35 dans la passe d'ombre), et three.js écarte encore les tronçons
    sortis du champ ou de l'ombre. Le bloc du sommet reste seul (trois
    parfaits peuvent encore l'élargir) et rejoint la fonte quand le suivant se
    pose ; il n'envoie au GPU que ses propres sommets. Sans index, comme la
    RoundedBoxGeometry (1 764 sommets par bloc, trois par triangle). */
interface Fonte { list: import('three').Mesh[]; nv: number; box: import('three').Box3 }
const PAR_TRONCON = 12
interface Swing extends Block { y: number; t: number; dropped: boolean; dropAt: number; lastSide: number }

interface State {
  stage: Stage
  T: T3
  CANNON: Cannon
  world: import('cannon-es').World
  matIce: import('cannon-es').Material
  cable: import('three').Mesh
  /** Une seule glace pour tous les blocs (vernie : elle brille sous le ciel). */
  iceMat: import('three').Material
  RB: typeof import('three/examples/jsm/geometries/RoundedBoxGeometry.js')
  game: Arcade
  fx: Particles
  shake: CamShake
  /** Les blocs qui bougent encore : ratés au sol, morceaux cassés. */
  blocks: Block[]
  /** La tour posée, du bas vers le haut (corps figés : elle ne tremble pas). */
  tower: Block[]
  perfectRun: number
  /** La plus longue série de « parfaits » (le texte de fin ; le combo, lui,
      compte aussi les blocs posés de travers). */
  bestPerfect: number
  swing: Swing | null
  placed: number
  topY: number
  swingSpeed: number
  swingSpan: number
  busy: boolean
  camY: number
  over: boolean
  winter: Winter
  fonte: Fonte
  /** L'heure du ciel, qui suit la hauteur de la tour (0 = jour, 1 = nuit). */
  dusk: number
}

let it: State | null = null
let ctx: GameContext

function iceTex(T: T3): import('three').Texture {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const grad = g.createLinearGradient(0, 0, 128, 128)
  grad.addColorStop(0, '#BFE4F6'); grad.addColorStop(0.4, '#79B8DC'); grad.addColorStop(1, '#3A72A0')
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128)
  // Fissures et éclats : la glace n'est jamais lisse
  for (let i = 0; i < 9; i++) {
    g.strokeStyle = `rgba(226,244,255,${0.18 + Math.random() * 0.22})`
    g.lineWidth = 1 + Math.random() * 2
    const x = Math.random() * 128, y = Math.random() * 128
    g.beginPath(); g.moveTo(x, y)
    g.lineTo(x + (Math.random() - 0.5) * 44, y + (Math.random() - 0.5) * 44)
    g.stroke()
  }
  g.fillStyle = 'rgba(226,244,255,.3)'
  g.fillRect(8, 8, 44, 12)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  return t
}

/** Le bloc du dessus : le socle, ou le dernier posé (déjà découpé). */
function topOf(me: State): { x: number; w: number } {
  return me.tower.length ? me.tower[me.tower.length - 1] : { x: 0, w: BASE_W + 0.35 }
}

function iceMesh(me: State, w: number) {
  const { T, RB } = me
  const mesh = new T.Mesh(
    new RB.RoundedBoxGeometry(w, BLOCK_H, 0.82, 3, 0.045),
    me.iceMat
  )
  mesh.castShadow = true; mesh.receiveShadow = true
  return mesh
}

function fonteGeo(T: T3, capV: number) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(new Float32Array(capV * 3), 3))
  geo.setAttribute('normal', new T.BufferAttribute(new Float32Array(capV * 3), 3))
  geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(capV * 2), 2))
  geo.setDrawRange(0, 0)
  return geo
}

/** Le bloc rejoint la fonte : ses sommets recopiés à sa place, son maillage s'en va. */
function fuse(me: State, b: Block) {
  const { T } = me
  const f = me.fonte
  const src = b.mesh.geometry
  const P = src.getAttribute('position'), N = src.getAttribute('normal'), U = src.getAttribute('uv')
  let mesh = f.list[f.list.length - 1]
  if (!mesh || f.nv + P.count > mesh.geometry.getAttribute('position').count) {
    // Tronçon plein (ou aucun) : le suivant
    mesh = new T.Mesh(fonteGeo(T, PAR_TRONCON * P.count), me.iceMat)
    mesh.castShadow = true; mesh.receiveShadow = true
    me.stage.scene.add(mesh)
    f.list.push(mesh)
    f.nv = 0
    f.box.makeEmpty()
  }
  const geo = mesh.geometry
  const pos = geo.getAttribute('position') as import('three').BufferAttribute
  const nrm = geo.getAttribute('normal') as import('three').BufferAttribute
  const uv = geo.getAttribute('uv') as import('three').BufferAttribute
  const { x, y, z } = b.mesh.position
  for (let k = 0; k < P.count; k++) {
    const v = f.nv + k
    pos.setXYZ(v, P.getX(k) + x, P.getY(k) + y, P.getZ(k) + z)
    nrm.setXYZ(v, N.getX(k), N.getY(k), N.getZ(k))
    uv.setXY(v, U.getX(k), U.getY(k))
  }
  pos.addUpdateRange(f.nv * 3, P.count * 3); pos.needsUpdate = true
  nrm.addUpdateRange(f.nv * 3, P.count * 3); nrm.needsUpdate = true
  uv.addUpdateRange(f.nv * 2, P.count * 2); uv.needsUpdate = true
  f.nv += P.count
  geo.setDrawRange(0, f.nv)
  // La sphère englobante suit le tronçon (la passe d'ombre et le champ de la caméra la testent)
  if (!src.boundingBox) src.computeBoundingBox()
  f.box.union(src.boundingBox!.clone().translate(b.mesh.position))
  geo.boundingSphere = f.box.getBoundingSphere(new T.Sphere())
  me.stage.scene.remove(b.mesh)
  src.dispose()
}

/** Le bloc posé monte sur la tour ; celui qui était au sommet rejoint la fonte. */
function pushTower(me: State, b: Block) {
  const top = me.tower[me.tower.length - 1]
  if (top) fuse(me, top)
  me.tower.push(b)
}

/** Un nouveau bloc part se balancer au bout de la grue — aussi large que le
    sommet de la tour : c'est la découpe qui fait rétrécir. */
function nextBlock(me: State) {
  const { CANNON } = me
  const w = Math.min(BASE_W, topOf(me).w)
  const y = me.topY + CRANE_H
  const mesh = iceMesh(me, w)
  me.stage.scene.add(mesh)
  const body = new CANNON.Body({
    mass: 1.1, material: me.matIce,
    shape: new CANNON.Box(new CANNON.Vec3(w / 2, BLOCK_H / 2, 0.41)),
    type: CANNON.Body.STATIC
  })
  body.position.set(0, y, 0)
  me.world.addBody(body)
  body.allowSleep = true
  body.sleepSpeedLimit = 0.2
  body.sleepTimeLimit = 0.35
  me.swing = { mesh, body, w, x: 0, y, t: Math.random() * 6.28, dropped: false, dropAt: 0, lastSide: 0 }
  me.cable.visible = true
}

function drop() {
  const me = it
  if (!me || me.over || !me.swing || me.swing.dropped || me.busy) return
  const s = me.swing
  s.dropped = true
  me.busy = true
  me.cable.visible = false
  s.body.type = me.CANNON.Body.DYNAMIC
  s.body.wakeUp()
  s.body.updateMassProperties()
  s.body.velocity.set(0, 0, 0)   // chute franche, sans impulsion artificielle
  s.body.angularVelocity.set(0, 0, 0)
  s.dropAt = me.game.s.time
  sfx('drop', { vol: 0.5, rate: 1.2 })
}

function judge(me: State) {
  const s = me.swing!
  const { T } = me
  const expected = me.topY + BLOCK_H / 2
  const dx = Math.abs(s.body.position.x)
  const fell = s.body.position.y < expected - BLOCK_H * 0.75
  const q = s.body.quaternion
  const tilted = Math.abs(new T.Euler().setFromQuaternion(new T.Quaternion(q.x, q.y, q.z, q.w)).z) > 0.5
  const p = s.body.position
  const below = topOf(me)
  // Le recouvrement avec le bloc du dessous : c'est lui qui reste debout
  const l = Math.max(p.x - s.w / 2, below.x - below.w / 2)
  const r = Math.min(p.x + s.w / 2, below.x + below.w / 2)
  const overlap = r - l

  if (fell || tilted || overlap < MIN_OVERLAP) {
    // ÉCHEC RÉEL : le bloc a raté la tour. Un vrai fracas, la caméra tremble.
    if (!fell && !tilted) {
      // Trop peu de recouvrement : il bascule du côté où il dépasse
      const side = p.x >= below.x ? 1 : -1
      s.body.wakeUp()
      s.body.velocity.set(side * 1.2, 0.4, 0)
      s.body.angularVelocity.set(0, 0, -side * 3)
    }
    impact(0.95, { matter: 'glace', noShake: true })
    me.shake.hit(0.9)
    me.fx.burst(p, { count: 26, color: [0xDFF3FF, 0x9ED2F0, 0xFFFFFF], speed: 3.2, life: 0.9, size: 0.11 })
    me.game.flash(ICON.heartEmpty, 'bad')
    me.blocks.push(s)     // il reste dans la scène, tombé au sol : la preuve de l'erreur
    me.swing = null
    me.perfectRun = 0
    const dead = me.game.hurt()
    if (dead) { gameOver(me, false); return }
    me.busy = false
    nextBlock(me)
    return
  }

  // Posé ! Le bloc devient une pierre de la tour : figé, aligné, découpé
  me.placed++
  me.topY += BLOCK_H
  const perfect = Math.abs(p.x - below.x) < PERFECT
  const keptW = perfect ? s.w : overlap
  const keptX = perfect ? below.x : (l + r) / 2
  if (!perfect) breakOverhang(me, s, l, r)
  settle(me, s, keptW, keptX, expected)
  pushTower(me, s)
  if (perfect) me.perfectRun++
  else me.perfectRun = 0
  me.bestPerfect = Math.max(me.bestPerfect, me.perfectRun)
  if (perfect && me.perfectRun % 3 === 0) {
    // Trois parfaits d'affilée : la tour se remplume un peu
    const w2 = Math.min(BASE_W, s.w + 0.14)
    if (w2 > s.w) {
      settle(me, s, w2, s.x, expected)
      me.fx.burst({ x: s.x, y: expected + BLOCK_H / 2, z: 0.45 }, { count: 30, color: [0xFFFFFF, 0xDFF3FF, 0xFFE08A], speed: 2.6, life: 0.9, size: 0.1, gravity: 2 })
      sfx('confirm', { vol: 0.7, rate: 1.2 })
    }
  }
  // La rampe suit la performance : chaque bloc posé accélère un peu le balancier
  me.swingSpeed = Math.min(me.swingSpeed * 1.035, ctx.byTier(1.5, 1.9, 2.3) * 1.8)
  if (perfect) {
    // Le son monte avec le combo : la récompense sonore de l'adresse
    const c = me.game.s.combo
    tone(520 + Math.min(12, c) * 70, 0.13, 'sine', 0.13)
    tone(720 + Math.min(12, c) * 80, 0.12, 'sine', 0.1, 0.09)
    me.fx.burst({ x: p.x, y: p.y + BLOCK_H / 2, z: p.z + 0.3 }, { count: 22, color: [0xFFE08A, 0xFFFFFF, 0xFFC533], speed: 2.4, life: 0.8, size: 0.1, gravity: 3 })
    me.game.hit(1, { perfect: true, silent: true })
    if (me.game.s.combo >= 4) me.game.flash('×' + me.game.s.combo)
  } else {
    // Posé de travers : le choc se sent d'autant plus que le bloc est décalé
    const f = force(0.9 + dx * 9, 1, 7)
    impact(f, { matter: 'glace', noShake: true })
    me.shake.hit(f * 0.5)
    me.fx.burst({ x: p.x, y: p.y - BLOCK_H / 2, z: p.z + 0.3 }, { count: 10, color: [0xDFF3FF, 0xFFFFFF], speed: 1.6, life: 0.6, size: 0.07 })
    me.game.hit(1)
  }
  me.swing = null
  me.busy = false
  nextBlock(me)
}

/** Fige un bloc posé aux dimensions gardées : corps STATIQUE (mass 0 AVANT
    updateMassProperties — piège connu), géométrie refaite à la bonne largeur. */
function settle(me: State, b: Block, w: number, x: number, y: number) {
  const { CANNON } = me
  me.world.removeBody(b.body)
  const body = new CANNON.Body({ mass: 0, material: me.matIce, shape: new CANNON.Box(new CANNON.Vec3(w / 2, BLOCK_H / 2, 0.41)) })
  body.position.set(x, y, 0)
  me.world.addBody(body)
  b.body = body
  b.mesh.geometry.dispose()
  b.mesh.geometry = new me.RB.RoundedBoxGeometry(w, BLOCK_H, 0.82, 3, 0.045)
  b.mesh.position.set(x, y, 0)
  b.mesh.quaternion.set(0, 0, 0, 1)
  b.w = w
  b.x = x
}

/** Le porte-à-faux casse : ce qui dépasse devient un morceau libre qui tombe. */
function breakOverhang(me: State, s: Swing, l: number, r: number) {
  const { CANNON } = me
  const p = s.body.position
  const side = p.x >= (l + r) / 2 ? 1 : -1
  const cw = s.w - (r - l)
  if (cw < 0.03) return
  const cx = side > 0 ? r + cw / 2 : l - cw / 2
  const mesh = iceMesh(me, cw)
  mesh.position.set(cx, p.y, 0)
  me.stage.scene.add(mesh)
  const body = new CANNON.Body({ mass: 0.5, material: me.matIce, shape: new CANNON.Box(new CANNON.Vec3(cw / 2, BLOCK_H / 2, 0.41)) })
  body.position.set(cx, p.y, 0)
  body.velocity.set(side * 0.6, 0.3, 0)
  body.angularVelocity.set(0, 0, -side * 2.5)
  me.world.addBody(body)
  const chunk: Block = { mesh, body, w: cw, x: cx }
  me.blocks.push(chunk)
  sfx('glass', { vol: 0.6, rate: 1 + Math.random() * 0.2 })
  me.fx.burst({ x: side > 0 ? r : l, y: p.y, z: 0.45 }, { count: 14, color: [0xDFF3FF, 0xFFFFFF], speed: 2, life: 0.7, size: 0.07, dir: { x: side, y: 0.6, z: 0.3 } })
  // Le morceau disparaît une fois au sol, sans encombrer la scène
  me.game.after(4000, () => {
    if (it !== me) return
    const i = me.blocks.indexOf(chunk)
    if (i >= 0) me.blocks.splice(i, 1)
    me.stage.scene.remove(mesh)
    mesh.geometry.dispose()
    me.world.removeBody(body)
  })
}

function gameOver(me: State, collapsed: boolean) {
  if (me.over) return
  me.over = true
  me.cable.visible = false
  // Outro : la physique continue AU RALENTI, la caméra recule, on regarde la
  // tour tomber. Le score n'arrive qu'après.
  me.stage.timeScale = 0.45
  if (collapsed) { impact(1, { matter: 'glace', noShake: true }); me.shake.hit(1) }
  const h = me.placed
  const best = me.bestPerfect
  me.game.end({
    title: h >= 14 ? 'Tour GÉANTE !' : h >= 7 ? 'Belle tour !' : 'La tour s\'écroule !',
    msg: `Tu as empilé ${h} blocs de glace` + (best >= 2 ? ` et enchaîné ${best} parfaits` : ''),
    score: h,
    outroMs: OUTRO_MS
  })
}

export const icetower: GameDef = {
  id: 'icetower', name: 'La Tour de Glace', icon: '🏔', sq: 'sq-sky', cat: 'action', music: 'winter',
  subtitle: 'Un tap pour lâcher le bloc. Monte le plus haut possible !',
  // La main : un toucher quand le bloc se balance (le bon moment, c'est le jeu)
  hand: () => it && it.swing && !it.swing.dropped && !it.busy && !it.over ? { tap: { fx: 0.5, fy: 0.62 } } : null,
  mount(c) {
    ctx = c
    c.root.innerHTML = `<div class="arena it-arena" id="itArena"></div>`
    const arena = $('itArena')
    const hideLoader = loader(arena, 'icetower')
    preloadSfx(['tick', 'drop', 'glass', 'confirm', 'pluck', 'error'])
    let dead = false

    ;(async () => {
      const [[T, CANNON], RB] = await Promise.all([
        loadPhysics(),
        import('three/examples/jsm/geometries/RoundedBoxGeometry.js')
      ])
      if (dead) return
      // Caméra et cadrage INCHANGÉS : seul le décor et la lumière ont changé (28/09)
      const stage = await createStage(arena, {
        sky: WINTER_SKY.horizon, fog: [16, 110], fogColor: WINTER_SKY.horizon,
        cam: [0, 1.5, 8.4], target: [0, 1.1, 0], fov: 34,
        hemi: ['#DDF0FF', '#9FBBD0', 1.15],
        sun: { pos: [4, 8, 6], color: '#FFF4E0', intensity: 2.5, area: 6, far: 30 },
        fill: 0.5, exposure: 1.0, iblIntensity: 0.55
      })
      if (dead) { stage.dispose(); return }
      const { scene } = stage

      const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -22, 0) })
      world.broadphase = new CANNON.SAPBroadphase(world)
      ;(world.solver as unknown as { iterations: number }).iterations = 20
      world.allowSleep = true
      const matIce = new CANNON.Material('ice')
      // Frottement élevé : les blocs adhèrent mais un porte-à-faux fait basculer
      world.addContactMaterial(new CANNON.ContactMaterial(matIce, matIce, { friction: 0.62, restitution: 0.02 }))

      // La neige va jusqu'aux montagnes : même grain, répété loin
      const snow = stage.keep(snowTex(T, 30))
      const snowNrm = stage.keep(bumpyNormal(T, 10, 30))
      const snowMat = new T.MeshStandardMaterial({ map: snow, normalMap: snowNrm, normalScale: new T.Vector2(0.35, 0.35), color: 0xDCE6F0, roughness: 0.86 })
      const groundMesh = new T.Mesh(new T.PlaneGeometry(200, 200), snowMat)
      groundMesh.rotation.x = -Math.PI / 2
      groundMesh.receiveShadow = true
      scene.add(groundMesh)
      const winter = winterScene(stage, { snowMat })
      world.addBody(new CANNON.Body({
        type: CANNON.Body.STATIC, material: matIce, shape: new CANNON.Plane(),
        quaternion: new CANNON.Quaternion().setFromEuler(-Math.PI / 2, 0, 0)
      }))

      // Socle de départ : un bloc de granit (mêmes dimensions qu'avant)
      const baseMesh = new T.Mesh(
        new RB.RoundedBoxGeometry(BASE_W + 0.35, 0.3, 1, 2, 0.03),
        new T.MeshStandardMaterial({ color: 0x4B5566, roughness: 0.78, normalMap: snowNrm })
      )
      baseMesh.position.set(0, 0.15, 0)
      baseMesh.castShadow = true; baseMesh.receiveShadow = true
      scene.add(baseMesh)
      world.addBody(new CANNON.Body({
        type: CANNON.Body.STATIC, material: matIce,
        shape: new CANNON.Box(new CANNON.Vec3((BASE_W + 0.35) / 2, 0.15, 0.5)),
        position: new CANNON.Vec3(0, 0.15, 0)
      }))

      // Repère central : rend l'adresse APPRENABLE (on voit où viser). Un
      // cœur doré bordé de sombre : il se lit sur le ciel clair comme la nuit
      const gc = document.createElement('canvas')
      gc.width = 8; gc.height = 2
      const gx = gc.getContext('2d')!
      gx.fillStyle = 'rgba(27,51,80,.5)'; gx.fillRect(0, 0, 8, 2)
      gx.fillStyle = '#FFD27A'; gx.fillRect(2, 0, 4, 2)
      const guideTex = stage.keep(new T.CanvasTexture(gc))
      guideTex.colorSpace = T.SRGBColorSpace
      const guide = new T.Mesh(
        new T.PlaneGeometry(0.06, 40),
        new T.MeshBasicMaterial({ map: guideTex, transparent: true, opacity: 0.6, fog: false })
      )
      guide.position.set(0, 20, -0.5)
      scene.add(guide)

      // Câble de la grue
      const cable = new T.Mesh(
        new T.CylinderGeometry(0.018, 0.018, 1, 6),
        new T.MeshBasicMaterial({ color: 0x8AA6B8 })
      )
      scene.add(cable)


      const game = arcade(c, {
        host: arena,
        lives: c.byTier(3, 2, 2),
        scoreIcon: ICON.cube,
        // Le compteur affiché = le NOMBRE DE BLOCS posés, en permanence, sans
        // multiplicateur de combo (demande du 12/09) : on suit sa tour d'un
        // coup d'œil, et le score de fin est ce même nombre.
        plainScore: true,
        // Le nombre de blocs en GÉANT : c'est tout l'enjeu de la partie (23/09)
        bigScore: true,
        stars: s => (s.score >= 14 ? 3 : s.score >= 7 ? 2 : 1)
      })

      const iceMat = new T.MeshPhysicalMaterial({
        map: stage.keep(iceTex(T)), color: 0x5FA8D4, roughness: 0.16, metalness: 0,
        clearcoat: 1, clearcoatRoughness: 0.06, emissive: 0x0A2236, envMapIntensity: 1.4
      })
      const me: State = {
        stage, T, CANNON, world, matIce, cable, RB, iceMat,
        fonte: { list: [], nv: 0, box: new T.Box3() },
        game, fx: particles(stage, 500), shake: camShake(stage),
        blocks: [], tower: [], perfectRun: 0, bestPerfect: 0, swing: null, placed: 0, topY: 0.3,
        swingSpeed: c.byTier(1.5, 1.9, 2.3),
        swingSpan: c.byTier(1.35, 1.55, 1.75),
        busy: false, camY: 1.1, over: false, winter, dusk: 0
      }
      it = me
      hideLoader()
      nextBlock(me)
      if ((window as unknown as { __BOT?: boolean }).__BOT) {
        // Accroche des tests : empile `n` blocs parfaits d'un coup (voir le ciel à toutes les heures)
        (window as unknown as { __itStack: (n: number) => void }).__itStack = n => {
          if (it !== me || !me.swing) return
          const s = me.swing
          me.stage.scene.remove(s.mesh); s.mesh.geometry.dispose(); me.world.removeBody(s.body)
          me.swing = null
          for (let i = 0; i < n; i++) {
            const w = topOf(me).w, x = topOf(me).x
            const mesh = iceMesh(me, w)
            me.stage.scene.add(mesh)
            const b: Block = { mesh, body: new CANNON.Body({ mass: 0 }), w, x }
            me.world.addBody(b.body)
            settle(me, b, Math.min(BASE_W, w), x, me.topY + BLOCK_H / 2)
            pushTower(me, b)
            me.topY += BLOCK_H
            me.placed++
            me.game.hit(1, { silent: true })
          }
          me.dusk = Math.min(1, me.placed / 20)   // l'heure tout de suite, sans fondu
          nextBlock(me)
        }
      }

      arena.addEventListener('pointerdown', drop)
      const onKey = (e: KeyboardEvent) => { if (e.code === 'Space' || e.code === 'Enter') drop() }
      window.addEventListener('keydown', onKey)

      const step = fixedStep(1 / 60, 4)
      let outroT = 0
      stage.start((dt, now) => {
        if (it !== me) return
        game.tick(dt)

        // Le bloc se balance tant qu'on ne l'a pas lâché ; un « tic » à chaque
        // extrémité : le rythme s'entend, une enfant de 6 ans joue à l'oreille
        const s = me.swing
        // Accroche pour les tests : NaN quand aucun bloc ne se balance, sinon
        // le bot cliquait sur une valeur périmée pendant la chute du précédent
        if (!s || s.dropped) (window as unknown as { __towerX: number }).__towerX = NaN
        if (s && !s.dropped) {
          s.t += dt * me.swingSpeed
          const x = Math.sin(s.t) * me.swingSpan
          const side = Math.cos(s.t) >= 0 ? 1 : -1
          if (side !== s.lastSide) { if (s.lastSide !== 0) sfx('tick', { vol: 0.55, rate: 1.1 }); s.lastSide = side }
          s.body.position.set(x, s.y, 0)
          s.mesh.position.set(x, s.y, 0)
          s.mesh.quaternion.set(0, 0, 0, 1)
          ;(window as unknown as { __towerX: number }).__towerX = x  // accroche pour les tests automatisés
          cable.position.set(x, s.y + CRANE_H * 0.32, 0)
          cable.scale.y = CRANE_H * 0.64
        }

        step(dt, () => world.step(1 / 60))

        for (const b of me.blocks) {
          b.mesh.position.copy(b.body.position as unknown as import('three').Vector3)
          b.mesh.quaternion.copy(b.body.quaternion as unknown as import('three').Quaternion)
        }
        if (s && s.dropped) {
          s.mesh.position.copy(s.body.position as unknown as import('three').Vector3)
          s.mesh.quaternion.copy(s.body.quaternion as unknown as import('three').Quaternion)
          const el = game.s.time - s.dropAt
          // Jugé À L'ATTERRISSAGE, pas après : un bloc dont le centre dépasse
          // le bord basculerait avant qu'on ait pu le découper
          const landed = s.body.position.y <= me.topY + BLOCK_H / 2 + 0.02
          if (!me.over && (landed || el > SETTLE_S || (el > 0.2 && s.body.velocity.length() < 0.45))) judge(me)
        }

        // La caméra suit le sommet (recul progressif : on voit la tour entière) ;
        // pendant l'outro elle recule franchement pour cadrer la chute
        // L'heure suit la hauteur : jour au pied, crépuscule vers 13 blocs, nuit à 20
        me.dusk += (Math.min(1, me.placed / 20) - me.dusk) * Math.min(1, dt * 0.6)
        winter.setDusk(me.dusk)
        winter.update(dt, now / 1000)

        if (me.over) outroT += dt
        const want = me.over ? Math.max(0.9, me.topY * 0.45) : me.topY + 0.55
        me.camY += (want - me.camY) * Math.min(1, dt * 2.8)
        const cam = stage.camera
        cam.position.set(0, me.camY, 7.2 + Math.min(3, me.topY * 0.22) + (me.over ? Math.min(4, outroT * 6) : 0))
        cam.lookAt(0, me.camY, 0)
        me.shake.apply(dt)
        if (stage.sun) {
          stage.sun.position.set(4, me.camY + 8, 6)
          stage.sun.target.position.set(0, me.camY, 0)
          stage.sun.target.updateMatrixWorld()
        }
        me.fx.update(dt)
      })

      me.stage.keep({ dispose() {
        arena.removeEventListener('pointerdown', drop)
        window.removeEventListener('keydown', onKey)
        me.fx.dispose()
        me.game.dispose()
      } })
    })().catch(err => { if (!dead) throw err })

    return () => {
      dead = true
      if (it) {
        it.stage.dispose()
        it = null
      }
    }
  }
}
