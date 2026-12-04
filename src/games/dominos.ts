/* @version 2026-12-03 18:36 */
import type { GameContext, GameDef } from '../core/types'
import { createStage, fixedStep, loadPhysics, loader, woodTex, type Cannon, type Stage, type T3 } from '../core/three3d'
import { particles, type Particles } from '../core/scene3d'
import { sfx, preloadSfx } from '../core/sfx'
import { tone } from '../core/audio'
import { confetti } from '../core/fx'
import { visible, handNow } from '../core/hand'
import { BADGE } from '../core/badges'
import {
  calm, meButton, mine, paintCards, paintMe, snapScene, trashButton, twoTaps, whoCards, type Who
} from '../core/mine'
import {
  BOARD_R, DOMINO_COLORS, DOM_H, DOM_T, DOM_W, MAX_DOMINOS, SPACING,
  createDominoWorld, packDominos, presetHeart, presetSpiral, presetWave, readDominos,
  type DominoSpec, type XZ
} from '../core/dominos'

/* 🁢 LA CASCADE DE DOMINOS (Créer, 3D physique `cannon-es`) — on trace des
   chemins de dominos colorés au doigt sur le grand plancher de bois, on pose
   des dominos clochettes dorés ou un grand motif (spirale, cœur, vague), puis
   on pousse le premier domino : la chute en chaîne joue en vraie physique 3D
   avec bruitages bois, carillon pentatonique et bouquet final !
   - Tous les dominos sont rendus en UN SEUL `InstancedMesh` (fluide à 60 FPS
     sur Galaxy Tab A9+ même avec 140 dominos).
   - Une création par fille (`core/mine.ts`, `ferme:dominos:<qui>`), photo pour
     sa carte et pour le Courrier ! Créer : aucune note. */

const box = mine('dominos', { delay: 400 })
const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98]

interface State {
  ctx: GameContext
  root: HTMLElement
  running: boolean
  who: Who | null
  phase: 'who' | 'build' | 'fall'
  stage: Stage
  T: T3
  C: Cannon
  fx: Particles
  ray: import('three').Raycaster
  mesh: import('three').InstancedMesh
  chimeTops: import('three').InstancedMesh
  startPin: import('three').Group
  dummy: import('three').Object3D
  specs: DominoSpec[]
  undoStack: DominoSpec[][]
  /** Palette active : -1 = arc-en-ciel, 0..7 = couleur, ou mode clochette. */
  color: number
  rainbow: boolean
  chime: boolean
  /** Monde physique actif pendant la chute. */
  world: import('cannon-es').World | null
  bodies: import('cannon-es').Body[]
  fallen: boolean[]
  fallenCount: number
  chimeIdx: number
  lastWoodAt: number
  settledT: number
  finishedFall: boolean
  /** Tracé en cours au doigt : `anchor` avance exactement par pas de `SPACING`. */
  stroke: { pid: number; anchor: XZ; placedFirst: boolean; startCount: number; moved: boolean } | null
  camAngle: number
  camTarget: import('three').Vector3
}

let me_: State | null = null

const ICON_PLAY = '<svg viewBox="0 0 48 48" width="32" height="32"><path d="M15 10l24 14-24 14z" fill="#fff"/></svg>'
const ICON_RESET = '<svg viewBox="0 0 48 48" width="32" height="32"><path d="M36 24a12 12 0 1 1-3.5-8.5" fill="none" stroke="#45362A" stroke-width="4.5" stroke-linecap="round"/><path d="M36 9v9h-9" fill="none" stroke="#45362A" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
const ICON_UNDO = '<svg viewBox="0 0 48 48" width="30" height="30"><path d="M18 14 8 23l10 9" fill="none" stroke="#45362A" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M9 23h18c7 0 12 4.5 12 10s-4.5 9-11 9h-5" fill="none" stroke="#45362A" stroke-width="4.5" stroke-linecap="round"/></svg>'
const ICON_CHIME = '<svg viewBox="0 0 48 48" width="30" height="30"><circle cx="24" cy="24" r="17" fill="#FFD43B" stroke="#D99B16" stroke-width="3"/><path d="M21 30V16l10-3v14" fill="none" stroke="#7A4F00" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="18" cy="30" r="3.6" fill="#7A4F00"/><circle cx="28" cy="27" r="3.6" fill="#7A4F00"/></svg>'
const ICON_RAINBOW = '<svg viewBox="0 0 48 48" width="30" height="30"><path d="M7 34a17 17 0 0 1 34 0" fill="none" stroke="#FF6B81" stroke-width="5"/><path d="M12 34a12 12 0 0 1 24 0" fill="none" stroke="#FFD43B" stroke-width="5"/><path d="M17 34a7 7 0 0 1 14 0" fill="none" stroke="#4FB8E7" stroke-width="5"/></svg>'

function syncStanding(me: State) {
  const { T, mesh, chimeTops, startPin, dummy, specs } = me
  const col = new T.Color()
  mesh.count = specs.length
  let chimes = 0
  for (let i = 0; i < specs.length; i++) {
    const d = specs[i]
    dummy.position.set(d.x, DOM_H / 2, d.z)
    // Axe local X = épaisseur (sens de chute `d.ang`), Z = largeur
    dummy.rotation.set(0, -d.ang, 0)
    dummy.scale.set(1, 1, 1)
    dummy.updateMatrix()
    mesh.setMatrixAt(i, dummy.matrix)
    col.set(d.chime ? '#F5BE32' : DOMINO_COLORS[d.color] ?? '#FF6B81')
    mesh.setColorAt(i, col)
    if (d.chime) {
      dummy.position.set(d.x, DOM_H + 0.14, d.z)
      dummy.rotation.set(0, -d.ang, 0)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      chimeTops.setMatrixAt(chimes++, dummy.matrix)
    }
  }
  chimeTops.count = chimes
  chimeTops.instanceMatrix.needsUpdate = true
  mesh.instanceMatrix.needsUpdate = true
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  startPin.visible = me.phase === 'build' && specs.length >= 2
  if (specs.length) {
    startPin.position.set(specs[0].x, DOM_H + 0.36, specs[0].z)
    startPin.rotation.y = -specs[0].ang
  }
}

function updateButtons(me: State) {
  const play = me.root.querySelector<HTMLButtonElement>('#dmPlay')
  const reset = me.root.querySelector<HTMLButtonElement>('#dmReset')
  const undo = me.root.querySelector<HTMLButtonElement>('#dmUndo')
  const count = me.root.querySelector<HTMLElement>('#dmCount')
  if (play) {
    play.disabled = me.specs.length < 2 || me.phase === 'fall'
    if (play.parentElement) play.parentElement.hidden = me.phase === 'fall'
  }
  if (reset && reset.parentElement) reset.parentElement.hidden = me.phase !== 'fall'
  if (undo) undo.disabled = me.undoStack.length === 0 || me.phase === 'fall'
  if (count) count.textContent = `${me.specs.length}/${MAX_DOMINOS}`
  me.root.querySelectorAll<HTMLElement>('.dm-col').forEach(b => {
    const idx = Number(b.dataset.c)
    b.classList.toggle('sel', !me.rainbow && !me.chime && me.color === idx)
  })
  me.root.querySelector<HTMLElement>('#dmRainbow')?.classList.toggle('sel', me.rainbow && !me.chime)
  me.root.querySelector<HTMLElement>('#dmChime')?.classList.toggle('sel', me.chime)
}

function saveNow(me: State) {
  if (!me.who) return
  box.save(me.who, () => packDominos(me.specs))
}

function pushUndo(me: State, snap: DominoSpec[]) {
  me.undoStack.push(snap)
  if (me.undoStack.length > 15) me.undoStack.shift()
}

function startFall(me: State) {
  if (me.specs.length < 2 || me.phase === 'fall') return
  const { world, bodies } = createDominoWorld(me.C, me.specs)

  me.world = world
  me.bodies = bodies
  me.fallen = new Array<boolean>(me.specs.length).fill(false)
  me.fallenCount = 0
  me.chimeIdx = 0
  me.settledT = 0
  me.finishedFall = false
  me.phase = 'fall'
  me.startPin.visible = false
  sfx('drop', { vol: 0.6, rate: 0.95 })
  updateButtons(me)
}

function resetStanding(me: State) {
  me.world = null
  me.bodies = []
  me.fallen = []
  me.fallenCount = 0
  me.phase = 'build'
  me.camTarget.set(0, 0, 0)
  syncStanding(me)
  updateButtons(me)
  sfx('whoosh', { vol: 0.35, rate: 1.25 })
}

function loadPreset(me: State, kind: 'spiral' | 'heart' | 'wave') {
  if (me.phase === 'fall') resetStanding(me)
  pushUndo(me, me.specs.slice())
  me.specs = kind === 'spiral' ? presetSpiral() : kind === 'heart' ? presetHeart() : presetWave()
  syncStanding(me)
  updateButtons(me)
  saveNow(me)
  sfx('pluck', { vol: 0.6, rate: 1.1 })
}

export const dominos: GameDef = {
  id: 'dominos', name: 'Cascade de Dominos', icon: '🁢', sq: 'sq-sun', cat: 'creatif', noTier: true, music: 'meadow',
  subtitle: 'Trace un chemin de dominos et lance la cascade !',
  hand: root => {
    const me = me_
    if (!me) return null
    if (me.phase === 'who') {
      const cards = [...root.querySelectorAll<HTMLElement>('.dm-card')]
      return cards.length ? { choose: cards } : null
    }
    if (me.phase === 'build' && me.specs.length < 4) {
      return { trace: [{ fx: 0.28, fy: 0.52 }, { fx: 0.45, fy: 0.44 }, { fx: 0.62, fy: 0.56 }, { fx: 0.72, fy: 0.48 }] }
    }
    if (me.phase === 'build') {
      const play = visible(root, '#dmPlay')[0]
      return play ? { tap: play } : null
    }
    return null
  },
  mount(c) {
    c.root.innerHTML = `
      <div class="arena g3-arena dm-arena" data-who="">
        <div class="dm-scene"></div>
        <div class="dm-hud" hidden>
          <div class="dm-top">
            ${meButton('dmMe', 'dm-me', 'Changer')}
            <div class="dm-presets">
              <button class="dm-pre" data-pre="spiral" aria-label="Spirale">🌀 Spirale</button>
              <button class="dm-pre" data-pre="heart" aria-label="Cœur">❤️ Cœur</button>
              <button class="dm-pre" data-pre="wave" aria-label="Vague">〰️ Vague</button>
            </div>
            <span class="dm-count" id="dmCount">0/${MAX_DOMINOS}</span>
          </div>
          <div class="dm-right">
            <span class="tool-item"><button class="sn-tool dm-go" id="dmPlay" aria-label="Pousser">${ICON_PLAY}</button><i class="tool-cap">Pousser</i></span>
            <span class="tool-item" hidden><button class="sn-tool dm-reset" id="dmReset" aria-label="Relever">${ICON_RESET}</button><i class="tool-cap">Relever</i></span>
            <span class="tool-item"><button class="sn-tool" id="dmUndo" aria-label="Annuler">${ICON_UNDO}</button><i class="tool-cap">Annuler</i></span>
            ${trashButton('dmTrash', 'dm-trash', 'Tout effacer')}
          </div>
          <div class="dm-palette">
            <button class="dm-tool" id="dmRainbow" aria-label="Arc-en-ciel">${ICON_RAINBOW}</button>
            <button class="dm-tool" id="dmChime" aria-label="Clochette">${ICON_CHIME}</button>
            ${DOMINO_COLORS.map((col, i) => `<button class="dm-col" data-c="${i}" style="background:${col}" aria-label="Couleur"></button>`).join('')}
          </div>
        </div>
        ${whoCards('dm')}
      </div>`

    preloadSfx(['drop', 'pluck', 'select', 'switch', 'whoosh', 'confirm'])
    const arenaEl = c.root.querySelector<HTMLElement>('.dm-arena')!
    const sceneEl = c.root.querySelector<HTMLElement>('.dm-scene')!
    const hudEl = c.root.querySelector<HTMLElement>('.dm-hud')!
    const hideLoader = loader(sceneEl, 'dominos')
    paintCards(c.root, box, BADGE.dominos)
    const gate = calm(450)
    let dead = false
    const cleanups: (() => void)[] = []

    const savePhoto = (me: State) => {
      if (!me.who || !me.specs.length) return
      const url = snapScene(me.stage, 420, true)
      if (url) box.setPhoto(me.who, url)
    }

    ;(async () => {
      const [[T, C], RB] = await Promise.all([
        loadPhysics(),
        import('three/examples/jsm/geometries/RoundedBoxGeometry.js')
      ])
      if (dead) return
      const stage = await createStage(sceneEl, {
        sky: '#F4EAE0', fov: 38, cam: [0, 12.2, 11.4], target: [0, 0, 0],
        hemi: ['#FFF9EE', '#9E7D58', 1.05],
        sun: { pos: [7, 15, 8], color: '#FFF4DC', intensity: 2.3, area: 9, far: 40 },
        fill: 0.45, exposure: 1.04
      })
      if (dead || !stage.alive) { stage.dispose(); return }

      // Sol doux de la salle de jeu + grand plateau circulaire en bois verni et rebord mouluré
      const rug = new T.Mesh(
        new T.PlaneGeometry(54, 54),
        new T.MeshStandardMaterial({ color: 0xE6EFEA, roughness: 0.94 })
      )
      rug.rotation.x = -Math.PI / 2
      rug.position.y = -0.32
      rug.receiveShadow = true
      stage.scene.add(rug)

      const tableTop = new T.Mesh(
        new T.CylinderGeometry(BOARD_R + 1.15, BOARD_R + 1.25, 0.34, 64),
        new T.MeshStandardMaterial({ map: woodTex(T, '#D8AE76', 3), roughness: 0.64 })
      )
      tableTop.position.y = -0.17
      tableTop.receiveShadow = true
      stage.scene.add(tableTop)

      const rim = new T.Mesh(
        new T.TorusGeometry(BOARD_R + 0.42, 0.14, 12, 64),
        new T.MeshStandardMaterial({ color: 0xFFF3D9, roughness: 0.5 })
      )
      rim.rotation.x = Math.PI / 2
      rim.position.y = 0.06
      rim.receiveShadow = true
      rim.castShadow = true
      stage.scene.add(rim)

      // Texture de vrai domino en bois laqué (liseré subtil + trait central + deux points clairs)
      const domTex = (() => {
        const cv = document.createElement('canvas')
        cv.width = 128; cv.height = 256
        const g = cv.getContext('2d')!
        g.fillStyle = '#FFFFFF'
        g.fillRect(0, 0, 128, 256)
        g.strokeStyle = 'rgba(69,54,42,0.14)'
        g.lineWidth = 6
        g.strokeRect(8, 8, 112, 240)
        g.fillStyle = 'rgba(69,54,42,0.22)'
        g.fillRect(18, 125, 92, 6)
        for (const [x, y] of [[64, 62], [64, 194]]) {
          g.beginPath()
          g.arc(x, y, 16, 0, Math.PI * 2)
          g.fillStyle = 'rgba(255,255,255,0.62)'
          g.fill()
          g.lineWidth = 3
          g.strokeStyle = 'rgba(69,54,42,0.18)'
          g.stroke()
        }
        const t = new T.CanvasTexture(cv)
        t.colorSpace = T.SRGBColorSpace
        return stage.keep(t)
      })()

      // UN SEUL InstancedMesh aux bords arrondis pour tous les dominos (pré-initialisé avant le 1er rendu !)
      const geo = new RB.RoundedBoxGeometry(DOM_T, DOM_H, DOM_W, 2, 0.026)
      const mat = new T.MeshStandardMaterial({ color: 0xFFFFFF, map: domTex, roughness: 0.34, metalness: 0.05 })
      const mesh = new T.InstancedMesh(geo, mat, MAX_DOMINOS)
      mesh.castShadow = true
      mesh.receiveShadow = true
      mesh.frustumCulled = false
      const zeroM = new T.Matrix4().makeScale(0, 0, 0)
      const white = new T.Color(0xFFFFFF)
      for (let i = 0; i < MAX_DOMINOS; i++) {
        mesh.setMatrixAt(i, zeroM)
        mesh.setColorAt(i, white)
      }
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
      mesh.count = 0
      stage.scene.add(mesh)
      stage.keep({ dispose: () => mesh.dispose() })

      // Petits grelots dorés au sommet des dominos clochettes (1 seul InstancedMesh)
      const bellGeo = new T.SphereGeometry(0.11, 12, 10)
      const bellMat = new T.MeshStandardMaterial({ color: 0xFFD95A, metalness: 0.72, roughness: 0.22 })
      const chimeTops = new T.InstancedMesh(bellGeo, bellMat, MAX_DOMINOS)
      chimeTops.castShadow = true
      chimeTops.frustumCulled = false
      chimeTops.count = 0
      stage.scene.add(chimeTops)
      stage.keep({ dispose: () => chimeTops.dispose() })

      // Flèche verte animée au-dessus du 1er domino pour indiquer où pousser
      const startPin = new T.Group()
      const pinMat = new T.MeshStandardMaterial({ color: 0x45C96B, emissive: 0x1E7B3A, emissiveIntensity: 0.25, roughness: 0.35 })
      const pinHead = new T.Mesh(new T.ConeGeometry(0.16, 0.3, 12), pinMat)
      pinHead.rotation.x = Math.PI
      pinHead.position.y = 0.08
      const pinCap = new T.Mesh(new T.SphereGeometry(0.11, 12, 10), pinMat)
      pinCap.position.y = 0.3
      startPin.add(pinHead, pinCap)
      startPin.visible = false
      stage.scene.add(startPin)

      const me: State = {
        ctx: c, root: c.root, running: true, who: null, phase: 'who',
        stage, T, C, fx: particles(stage, 420), ray: new T.Raycaster(),
        mesh, chimeTops, startPin, dummy: new T.Object3D(), specs: [], undoStack: [],
        color: 0, rainbow: true, chime: false,
        world: null, bodies: [], fallen: [], fallenCount: 0, chimeIdx: 0, lastWoodAt: 0,
        settledT: 0, finishedFall: false, stroke: null,
        camAngle: 0, camTarget: new T.Vector3(0, 0, 0)
      }
      me_ = me

      const openGirl = (w: Who) => {
        if (gate.quiet()) return
        gate.mark()
        me.who = w
        box.setLast(w)
        paintMe(c.root, 'dmMe', w)
        const saved = readDominos(box.read(w))
        me.specs = saved.length ? saved : presetWave()
        me.undoStack = []
        me.phase = 'build'
        arenaEl.dataset.who = w
        hudEl.hidden = false
        syncStanding(me)
        updateButtons(me)
        sfx('select', { vol: 0.5 })
        handNow()
      }
      c.root.querySelectorAll<HTMLElement>('.dm-card').forEach(b => {
        b.onclick = () => openGirl(b.dataset.who as Who)
      })
      c.root.querySelector<HTMLElement>('#dmMe')!.onclick = () => {
        if (me.phase === 'fall') resetStanding(me)
        savePhoto(me)
        box.flush()
        paintCards(c.root, box, BADGE.dominos)
        me.who = null
        me.phase = 'who'
        hudEl.hidden = true
        arenaEl.dataset.who = ''
        gate.mark()
        sfx('switch', { vol: 0.45 })
      }
      c.root.querySelector<HTMLElement>('#dmPlay')!.onclick = () => startFall(me)
      c.root.querySelector<HTMLElement>('#dmReset')!.onclick = () => resetStanding(me)
      c.root.querySelector<HTMLElement>('#dmUndo')!.onclick = () => {
        if (me.phase === 'fall' || !me.undoStack.length) return
        me.specs = me.undoStack.pop()!
        syncStanding(me)
        updateButtons(me)
        saveNow(me)
        sfx('switch', { vol: 0.45 })
      }
      const trash = twoTaps(c.root.querySelector<HTMLElement>('#dmTrash')!, c, () => {
        if (me.phase === 'fall') resetStanding(me)
        if (me.specs.length) pushUndo(me, me.specs.slice())
        me.specs = []
        syncStanding(me)
        updateButtons(me)
        saveNow(me)
        sfx('whoosh', { vol: 0.5, rate: 0.8 })
      })
      c.root.querySelector<HTMLElement>('#dmTrash')!.onclick = () => trash.tap()
      c.root.querySelectorAll<HTMLElement>('.dm-pre').forEach(b => {
        b.onclick = () => loadPreset(me, b.dataset.pre as 'spiral' | 'heart' | 'wave')
      })
      c.root.querySelector<HTMLElement>('#dmRainbow')!.onclick = () => { me.rainbow = true; me.chime = false; updateButtons(me); sfx('click', { vol: 0.4 }) }
      c.root.querySelector<HTMLElement>('#dmChime')!.onclick = () => { me.chime = !me.chime; updateButtons(me); sfx('click', { vol: 0.4 }) }
      c.root.querySelectorAll<HTMLElement>('.dm-col').forEach(b => {
        b.onclick = () => { me.color = +b.dataset.c!; me.rainbow = false; me.chime = false; updateButtons(me); sfx('click', { vol: 0.4 }) }
      })

      // Projection doigt → plan du sol (y = 0)
      const hitFloor = (e: PointerEvent): XZ | null => {
        const r = stage.renderer.domElement.getBoundingClientRect()
        const ndc = new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
        me.ray.setFromCamera(ndc, stage.camera)
        const out = new T.Vector3()
        return me.ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), 0), out) ? { x: out.x, z: out.z } : null
      }

      const placeOne = (x: number, z: number, ang: number): boolean => {
        if (me.specs.length >= MAX_DOMINOS || Math.hypot(x, z) > BOARD_R) return false
        if (me.specs.some(d => Math.hypot(d.x - x, d.z - z) < SPACING * 0.65)) return false
        const prev = me.specs[me.specs.length - 1]
        if (prev && Math.hypot(x - prev.x, z - prev.z) < SPACING * 1.45) {
          prev.ang = +Math.atan2(z - prev.z, x - prev.x).toFixed(3)
        }
        const color = me.rainbow ? me.specs.length % (DOMINO_COLORS.length - 1) : me.color
        me.specs.push({ x: +x.toFixed(3), z: +z.toFixed(3), ang: +ang.toFixed(3), color, ...(me.chime ? { chime: true } : {}) })
        return true
      }

      const canvas = stage.renderer.domElement
      const onDown = (e: PointerEvent) => {
        if (me.phase !== 'build' || me.stroke) return
        trash.disarm()
        const p = hitFloor(e)
        if (!p || Math.hypot(p.x, p.z) > BOARD_R) return
        // Taper pile sur le premier domino lance la cascade directement !
        if (me.specs.length >= 2 && Math.hypot(me.specs[0].x - p.x, me.specs[0].z - p.z) < 0.72) {
          startFall(me)
          return
        }
        me.stroke = { pid: e.pointerId, anchor: p, placedFirst: false, startCount: me.specs.length, moved: false }
        pushUndo(me, me.specs.slice())
      }
      const onMove = (e: PointerEvent) => {
        const s = me.stroke
        if (!s || s.pid !== e.pointerId || me.phase !== 'build') return
        const p = hitFloor(e)
        if (!p) return
        let added = 0
        for (let guard = 0; guard < 24 && me.specs.length < MAX_DOMINOS; guard++) {
          const dx = p.x - s.anchor.x, dz = p.z - s.anchor.z
          const dist = Math.hypot(dx, dz)
          if (dist < SPACING) break
          s.moved = true
          const ux = dx / dist, uz = dz / dist
          const ang = Math.atan2(uz, ux)
          if (!s.placedFirst) {
            if (placeOne(s.anchor.x, s.anchor.z, ang)) added++
            s.placedFirst = true
          }
          const nx = s.anchor.x + ux * SPACING
          const nz = s.anchor.z + uz * SPACING
          if (placeOne(nx, nz, ang)) added++
          s.anchor = { x: nx, z: nz }
        }
        if (added > 0) {
          syncStanding(me)
          updateButtons(me)
          sfx('drop', { vol: 0.32, rate: 1.1 + Math.min(0.45, me.specs.length * 0.005) })
        }
      }
      const onUp = (e: PointerEvent) => {
        const s = me.stroke
        if (!s || s.pid !== e.pointerId) return
        me.stroke = null
        // Simple tap sur un endroit libre : pose 1 domino orienté vers le précédent
        if (!s.moved && me.specs.length < MAX_DOMINOS) {
          const p = s.anchor
          const prev = me.specs[me.specs.length - 1]
          const ang = prev ? Math.atan2(p.z - prev.z, p.x - prev.x) : 0
          if (placeOne(p.x, p.z, ang)) {
            syncStanding(me)
            sfx('drop', { vol: 0.35, rate: 1.15 })
          }
        }
        if (me.specs.length === s.startCount) me.undoStack.pop()
        else saveNow(me)
        updateButtons(me)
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

      const stepPhys = fixedStep(1 / 120, 6)
      const upVec = new T.Vector3(0, 1, 0)
      const topOff = new T.Vector3()
      const qTmp = new T.Quaternion()
      const focus = new T.Vector3()
      const camGoal = new T.Vector3()

      stage.start((dt, now) => {
        if (!me.running) return
        if (me.phase === 'fall' && me.world) {
          stepPhys(dt, () => { me.world?.step(1 / 120) })
          let active = 0
          let fxX = 0, fxZ = 0, fxN = 0
          let chimes = 0
          for (let i = 0; i < me.bodies.length; i++) {
            const b = me.bodies[i]
            me.dummy.position.set(b.position.x, b.position.y, b.position.z)
            me.dummy.quaternion.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w)
            me.dummy.scale.set(1, 1, 1)
            me.dummy.updateMatrix()
            me.mesh.setMatrixAt(i, me.dummy.matrix)
            qTmp.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w)
            if (me.specs[i].chime) {
              topOff.set(0, DOM_H / 2 + 0.14, 0).applyQuaternion(qTmp)
              me.dummy.position.set(b.position.x + topOff.x, b.position.y + topOff.y, b.position.z + topOff.z)
              me.dummy.updateMatrix()
              me.chimeTops.setMatrixAt(chimes++, me.dummy.matrix)
            }

            const spd = b.velocity.length() + b.angularVelocity.length()
            if (spd > 0.35) active++
            if (!me.fallen[i]) {
              topOff.copy(upVec).applyQuaternion(qTmp)
              if (topOff.y < 0.72) {
                me.fallen[i] = true
                me.fallenCount++
                fxX += b.position.x; fxZ += b.position.z; fxN++
                const sp = me.specs[i]
                if (sp.chime) {
                  const note = PENTATONIC[me.chimeIdx++ % PENTATONIC.length]
                  tone(note, 0.35, 'triangle', 0.11)
                  tone(note * 2, 0.18, 'sine', 0.04)
                  me.fx.burst({ x: b.position.x, y: 0.7, z: b.position.z }, { count: 16, color: [0xFFD43B, 0xFFFFFF, 0xFF9E7A], speed: 3.4, spread: 1, life: 0.8, size: 0.11, gravity: 4 })
                } else if (now - me.lastWoodAt > 42) {
                  me.lastWoodAt = now
                  sfx('drop', { vol: 0.34, rate: 0.95 + Math.min(0.45, me.fallenCount * 0.008) })
                  me.fx.burst({ x: b.position.x, y: 0.4, z: b.position.z }, { count: 4, color: [0xFFFFFF, 0xFFE6A7], speed: 1.8, spread: 0.8, life: 0.45, size: 0.07, gravity: 5 })
                }
              }
            }
          }
          me.mesh.instanceMatrix.needsUpdate = true
          if (chimes > 0) me.chimeTops.instanceMatrix.needsUpdate = true
          if (fxN > 0) {
            focus.set(fxX / fxN, 0, fxZ / fxN)
            me.camTarget.lerp(focus, Math.min(1, dt * 2.5))
          }
          if (active === 0) me.settledT += dt
          else me.settledT = 0
          if (!me.finishedFall && me.fallenCount >= 2 && (me.fallenCount === me.bodies.length || me.settledT > 1.1)) {
            me.finishedFall = true
            sfx('confirm', { vol: 0.65 })
            confetti()
            me.fx.burst({ x: me.camTarget.x, y: 1.4, z: me.camTarget.z }, { count: 60, color: [0xFF6B81, 0xFFD43B, 0x5EC97B, 0x4FB8E7, 0xB197FC], speed: 5.5, spread: 1, life: 1.3, size: 0.12, gravity: 5 })
          }
        }
        // Animation douce de la flèche de départ au-dessus du 1er domino
        if (me.startPin.visible && me.specs.length) {
          me.startPin.position.y = DOM_H + 0.36 + Math.sin(now * 0.005) * 0.12
        }
        // Caméra ample et stable : tout le circuit reste visible (léger suivi doux pendant la chute, 0 allocation)
        const follow = me.phase === 'fall' ? 0.24 : 0
        camGoal.set(me.camTarget.x * follow, me.phase === 'fall' ? 11.2 : 12.2, me.camTarget.z * follow + (me.phase === 'fall' ? 12.2 : 11.4))
        stage.camera.position.lerp(camGoal, Math.min(1, dt * 3))
        stage.camera.lookAt(me.camTarget.x * follow * 0.8, 0.15, me.camTarget.z * follow * 0.8)
        me.fx.update(dt)
      })

      hideLoader()

      if ((window as unknown as { __BOT?: boolean }).__BOT) {
        ;(window as unknown as { __dm: unknown }).__dm = {
          get phase() { return me.phase },
          get count() { return me.specs.length },
          get fallen() { return me.fallenCount },
          get finished() { return me.finishedFall },
          open: (w: Who) => openGirl(w),
          preset: (k: 'spiral' | 'heart' | 'wave') => loadPreset(me, k),
          push: () => startFall(me),
          reset: () => resetStanding(me)
        }
        cleanups.push(() => { delete (window as { __dm?: unknown }).__dm })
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
        if (me_.phase === 'build') savePhoto(me_)
        box.flush()
        try { me_.stage.dispose() } catch { /* déjà démonté */ }
        me_ = null
      }
      cleanups.forEach(f => f())
    }
  }
}
