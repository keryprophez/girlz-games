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
  createDominoWorld, packDominos, presetHeart, presetSpiral, presetWave, readDominos, sampleStroke,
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
  /** Tracé en cours au doigt. */
  stroke: { pid: number; pts: XZ[]; startCount: number } | null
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
  const { T, mesh, dummy, specs } = me
  const col = new T.Color()
  mesh.count = specs.length
  for (let i = 0; i < specs.length; i++) {
    const d = specs[i]
    dummy.position.set(d.x, DOM_H / 2, d.z)
    // Axe local X = épaisseur (sens de chute `d.ang`), Z = largeur
    dummy.rotation.set(0, -d.ang, 0)
    dummy.scale.set(1, 1, 1)
    dummy.updateMatrix()
    mesh.setMatrixAt(i, dummy.matrix)
    col.set(d.chime ? '#FFD43B' : DOMINO_COLORS[d.color] ?? '#FF6B81')
    mesh.setColorAt(i, col)
  }
  mesh.instanceMatrix.needsUpdate = true
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
}

function updateButtons(me: State) {
  const play = me.root.querySelector<HTMLButtonElement>('#dmPlay')
  const reset = me.root.querySelector<HTMLButtonElement>('#dmReset')
  const undo = me.root.querySelector<HTMLButtonElement>('#dmUndo')
  const count = me.root.querySelector<HTMLElement>('#dmCount')
  if (play) { play.disabled = me.specs.length < 2 || me.phase === 'fall'; play.hidden = me.phase === 'fall' }
  if (reset) reset.hidden = me.phase !== 'fall'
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
      <div class="arena g3-arena dm-arena">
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
            <span class="tool-item"><button class="sn-tool dm-reset" id="dmReset" hidden aria-label="Relever">${ICON_RESET}</button><i class="tool-cap">Relever</i></span>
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
    const sceneEl = c.root.querySelector<HTMLElement>('.dm-scene')!
    const hudEl = c.root.querySelector<HTMLElement>('.dm-hud')!
    const whoEl = c.root.querySelector<HTMLElement>('.dm-who')!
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
      const [T, C] = await loadPhysics()
      if (dead) return
      const stage = await createStage(sceneEl, {
        sky: '#EBF5FF', fov: 38, cam: [0, 12.5, 11.5], target: [0, 0, 0],
        hemi: ['#FFF7E8', '#9C7B56', 0.9],
        sun: { pos: [7, 15, 8], color: '#FFF4DC', intensity: 2.2, area: 9, far: 40 },
        fill: 0.4, exposure: 1.02
      })
      if (dead || !stage.alive) { stage.dispose(); return }

      // Grand plancher bois + bordure douce
      const floor = new T.Mesh(
        new T.CircleGeometry(BOARD_R + 1.4, 56),
        new T.MeshStandardMaterial({ map: woodTex(T, '#D5A972', 3), roughness: 0.72 })
      )
      floor.rotation.x = -Math.PI / 2
      floor.receiveShadow = true
      stage.scene.add(floor)
      const rim = new T.Mesh(
        new T.TorusGeometry(BOARD_R + 0.35, 0.12, 10, 64),
        new T.MeshStandardMaterial({ color: 0xFFF2D6, roughness: 0.6 })
      )
      rim.rotation.x = Math.PI / 2
      rim.position.y = 0.06
      rim.receiveShadow = true
      stage.scene.add(rim)

      // UN SEUL InstancedMesh pour tous les dominos (1 draw call !)
      const geo = new T.BoxGeometry(DOM_T, DOM_H, DOM_W)
      const mat = new T.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.42, metalness: 0.05 })
      const mesh = new T.InstancedMesh(geo, mat, MAX_DOMINOS)
      mesh.castShadow = true
      mesh.receiveShadow = true
      mesh.count = 0
      mesh.frustumCulled = false
      stage.scene.add(mesh)

      const me: State = {
        ctx: c, root: c.root, running: true, who: null, phase: 'who',
        stage, T, C, fx: particles(stage, 420), ray: new T.Raycaster(),
        mesh, dummy: new T.Object3D(), specs: [], undoStack: [],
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
        whoEl.hidden = true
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
        whoEl.hidden = false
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

      const canvas = stage.renderer.domElement
      const onDown = (e: PointerEvent) => {
        if (me.phase !== 'build' || me.stroke) return
        trash.disarm()
        const p = hitFloor(e)
        if (!p) return
        // Taper pile sur le premier domino lance la cascade directement !
        if (me.specs.length >= 2 && Math.hypot(me.specs[0].x - p.x, me.specs[0].z - p.z) < 0.65) {
          startFall(me)
          return
        }
        me.stroke = { pid: e.pointerId, pts: [p], startCount: me.specs.length }
        pushUndo(me, me.specs.slice())
      }
      const onMove = (e: PointerEvent) => {
        const s = me.stroke
        if (!s || s.pid !== e.pointerId || me.phase !== 'build') return
        const p = hitFloor(e)
        if (!p) return
        const last = s.pts[s.pts.length - 1]
        if (Math.hypot(p.x - last.x, p.z - last.z) < 0.14) return
        s.pts.push(p)
        const added = sampleStroke([last, p], me.specs, { color: me.color, rainbow: me.rainbow, chime: me.chime, spacing: SPACING })
        if (added.length) {
          me.specs.push(...added)
          syncStanding(me)
          updateButtons(me)
          sfx('drop', { vol: 0.3, rate: 1.15 + Math.min(0.4, me.specs.length * 0.004) })
        }
      }
      const onUp = (e: PointerEvent) => {
        const s = me.stroke
        if (!s || s.pid !== e.pointerId) return
        me.stroke = null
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
      const qTmp = new T.Quaternion()
      const focus = new T.Vector3()

      stage.start((dt, now) => {
        if (!me.running) return
        if (me.phase === 'fall' && me.world) {
          stepPhys(dt, () => { me.world?.step(1 / 120) })
          let active = 0
          let fxX = 0, fxZ = 0, fxN = 0
          for (let i = 0; i < me.bodies.length; i++) {
            const b = me.bodies[i]
            me.dummy.position.set(b.position.x, b.position.y, b.position.z)
            me.dummy.quaternion.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w)
            me.dummy.scale.set(1, 1, 1)
            me.dummy.updateMatrix()
            me.mesh.setMatrixAt(i, me.dummy.matrix)

            const spd = b.velocity.length() + b.angularVelocity.length()
            if (spd > 0.35) active++
            if (!me.fallen[i]) {
              qTmp.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w)
              const tilt = upVec.clone().applyQuaternion(qTmp).y
              if (tilt < 0.72) {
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
          if (fxN > 0) {
            focus.set(fxX / fxN, 0, fxZ / fxN)
            me.camTarget.lerp(focus, Math.min(1, dt * 3))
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
        // Caméra douce qui suit la vague pendant la chute, ou montre tout le plateau en construction
        const desired = me.phase === 'fall' ? me.camTarget : new T.Vector3(0, 0, 0)
        const dist = me.phase === 'fall' ? 10.5 : 13.4
        const h = me.phase === 'fall' ? 8.8 : 11.8
        stage.camera.position.lerp(new T.Vector3(desired.x, h, desired.z + dist), Math.min(1, dt * 3.5))
        stage.camera.lookAt(desired.x * 0.7, 0.2, desired.z * 0.7)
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
