/* @version 2026-12-07 17:52 */
import type { GameContext, GameDef } from '../core/types'
import { arcade, type Arcade } from '../core/arcade'
import { createStage, loader, picker, type Stage } from '../core/three3d'
import { camShake, particles, toScreen, type CamShake, type Particles } from '../core/scene3d'
import { sfx, preloadSfx, cry, preloadCries, CRY, type AnimalVoice } from '../core/sfx'
import { tone } from '../core/audio'
import { confetti } from '../core/fx'
import { ICON } from '../core/icons'
import {
  createRailSim, flipSwitch, nextSwitchToFlip, stepRailSim, trainPose,
  type RailSim
} from '../core/aiguillages'
import { buildRailWorld, type RailWorld, type TrainVisual } from '../core/aiguillages3d'

/* 🚂 LES AIGUILLAGES DE LA FERME (7/12, Jouer) — un réseau de trains en bois
   (esprit Brio) sur la table de la ferme : chaque petit train coloré sort du
   tunnel et veut rejoindre la gare de SA couleur, où l'attend son animal de la
   ferme. On touche les aiguillages dorés pour orienter la flèche et les rails
   au bon moment.
   - Fleur : 3 gares, 2 aiguillages, 1 train à la fois ;
   - Éclair : 4 gares, 3 aiguillages, jusqu'à 2 trains ensemble ;
   - Flamme : 4 gares, 3 aiguillages, jusqu'à 3 trains qui se suivent.
   Near-miss : basculer un aiguillage juste devant un train qui allait se
   tromper déclenche un flash doré et un bonus de série.
   Outro : tous les animaux des gares sautent et chantent au ralenti. */

const OUTRO_MS = 2200

interface State {
  stage: Stage
  world: RailWorld
  sim: RailSim
  game: Arcade
  fx: Particles
  shake: CamShake
  visuals: Map<number, TrainVisual>
  t: number
  over: boolean
  outro: boolean
  okCount: number
}

let me: State | null = null

export const aiguillages: GameDef = {
  id: 'aiguillages', name: 'Les Aiguillages', icon: '🚂', sq: 'sq-sky', cat: 'action', music: 'fair',
  subtitle: 'Tourne les aiguillages pour guider chaque train vers sa gare',
  // La main : montre l'aiguillage à toucher pour corriger le premier train sur le réseau
  hand: () => {
    const s = me
    if (!s || s.over || !s.sim.trains.length) return null
    for (const tr of s.sim.trains) {
      const swId = nextSwitchToFlip(s.sim.net, tr, s.sim.dirs)
      if (swId !== null) {
        const sw = s.world.switches[swId]
        const wp = sw.knob.getWorldPosition(new s.stage.T.Vector3())
        return { tap: toScreen(s.stage, wp) }
      }
    }
    return null
  },
  mount(c: GameContext) {
    let dead = false
    c.root.innerHTML = `<div class="arena g3-arena ag-arena" id="agArena"></div>`
    const arena = c.root.querySelector<HTMLElement>('#agArena')!
    const hideLoader = loader(arena, 'aiguillages')
    preloadSfx(['switch', 'confirm', 'error', 'pluck', 'tick'])

    ;(async () => {
      const stage = await createStage(arena, {
        sky: '#A9DCFA', fog: [24, 48], fogColor: '#C5E6FA',
        cam: [0.15, 11.9, 9.2], target: [0.15, 0, 0.15], fov: 41,
        hemi: ['#E4F4FF', '#588242', 1.0],
        sun: { pos: [5, 13, 6], color: '#FFF2D6', intensity: 2.2, area: 8, far: 30 },
        fill: 0.45, exposure: 1.0
      })
      if (dead || !c.alive()) { stage.dispose(); return }

      const sim = createRailSim(c.tier)
      const world = buildRailWorld(stage, sim.net)
      preloadCries(sim.net.stations.map(st => CRY[st.animal]).filter((v): v is AnimalVoice => !!v))

      const finishRun = (win: boolean) => {
        if (!s || s.over) return
        s.over = true
        s.outro = true
        stage.timeScale = 0.45
        if (win) {
          confetti()
          for (const st of world.stations) st.jump = 1.2
        }
        game.end({
          title: win ? 'Tous les trains en gare !' : 'Encore un tour de train !',
          msg: win ? `${s.okCount} trains bien guidés` : `${s.okCount} trains arrivés à bon port`,
          score: s.okCount,
          outroMs: OUTRO_MS
        })
      }

      const game = arcade(c, {
        host: arena,
        lives: 3,
        scoreIcon: ICON.star,
        plainScore: true,
        ramp: { every: 3, max: 5 },
        stars: st => (st.lives <= 0 ? 1 : st.lives >= 3 ? 3 : 2),
        onLevel: lvl => { sim.ramp = Math.min(1.24, 1 + lvl * 0.045) }
      })

      const s: State = {
        stage, world, sim, game,
        fx: particles(stage, 320),
        shake: camShake(stage),
        visuals: new Map(),
        t: 0, over: false, outro: false, okCount: 0
      }
      me = s
      hideLoader()

      const pick = picker(stage)
      const hits = world.switches.map(sw => sw.hit)
      const toggle = (swId: number) => {
        if (s.over) return
        const evs = flipSwitch(s.sim, swId)
        world.switches[swId].pulse = 1
        world.updateSwitchColors(s.sim.dirs)
        sfx('switch', { vol: 0.65, rate: s.sim.dirs[swId] ? 1.12 : 0.92 })
        for (const e of evs) {
          if (e.kind === 'nearMiss') {
            game.flash(ICON.bolt, 'perfect')
            tone(880, 0.14, 'triangle', 0.09)
            tone(1174, 0.16, 'triangle', 0.08, 0.09)
            const swPos = s.sim.net.switches[e.switchId].pos
            s.fx.burst({ x: swPos[0], y: 0.45, z: swPos[1] }, {
              count: 18, color: ['#FFE27A', '#FFFFFF', '#FF9F43'], speed: 2.2, spread: 1.3, life: 0.7, size: 0.13
            })
          }
        }
      }

      const onDown = (e: PointerEvent) => {
        if (s.over || e.target !== stage.renderer.domElement) return
        const found = pick(e, hits, false)[0]
        if (found) {
          const swId = found.object.userData.switchId as number
          toggle(swId)
          return
        }
        // Tolérance généreuse à l'écran (doigt d'une enfant de 6 ans)
        let best = -1, bestD = 84
        for (const sw of world.switches) {
          const pt = toScreen(stage, sw.knob.getWorldPosition(new stage.T.Vector3()))
          const d = Math.hypot(pt.x - e.clientX, pt.y - e.clientY)
          if (d < bestD) { bestD = d; best = sw.id }
        }
        if (best >= 0) toggle(best)
      }
      stage.renderer.domElement.addEventListener('pointerdown', onDown)

      // Crochet pour le bot (scripts/play.mjs) — inerte en prod
      if ((window as unknown as { __BOT?: boolean }).__BOT) {
        ;(window as unknown as { __ag: unknown }).__ag = {
          get ready() { return me === s },
          get over() { return s.over },
          get score() { return s.okCount },
          get arrived() { return s.sim.arrived },
          get total() { return s.sim.net.totalTrains },
          get dirs() { return s.sim.dirs.slice() },
          get trains() { return s.sim.trains.map(t => ({ id: t.id, st: t.stationId, seg: t.segId, dist: t.dist })) },
          switchScreen: (id: number) => {
            const sw = world.switches[id]
            return sw ? toScreen(stage, sw.knob.getWorldPosition(new stage.T.Vector3())) : null
          },
          needFlip: () => {
            for (const t of s.sim.trains) {
              const sw = nextSwitchToFlip(s.sim.net, t, s.sim.dirs)
              if (sw !== null) return sw
            }
            return null
          },
          speed(k: number) { stage.timeScale = k }
        }
      }

      stage.start(dt => {
        if (me !== s) return
        s.t += dt

        // Animation des aiguillages
        for (const sw of world.switches) {
          const want = sw.arrowYaw[s.sim.dirs[sw.id] ? 1 : 0]
          sw.curYaw += Math.atan2(Math.sin(want - sw.curYaw), Math.cos(want - sw.curYaw)) * Math.min(1, dt * 16)
          sw.knob.rotation.y = sw.curYaw
          if (sw.pulse > 0) {
            sw.pulse = Math.max(0, sw.pulse - dt * 3.5)
            const sc = 1 + Math.sin(sw.pulse * Math.PI) * 0.25
            sw.knob.scale.setScalar(sc)
          } else sw.knob.scale.setScalar(1)
        }

        // Animation des animaux de gare
        for (const st of world.stations) {
          world.kit.blink(st.critter, dt)
          st.flag.rotation.y = Math.sin(s.t * 3.5 + st.def.id) * 0.16
          if (st.jump > 0) {
            st.jump = Math.max(0, st.jump - dt)
            st.critter.obj.position.y = st.baseY + Math.abs(Math.sin(st.jump * Math.PI * 3)) * 0.38
          } else {
            st.critter.obj.position.y = st.baseY + Math.abs(Math.sin(s.t * 2.2 + st.def.id)) * 0.02
          }
        }

        if (!s.over) {
          game.tick(dt)
          const evs = stepRailSim(s.sim, dt)
          for (const e of evs) {
            if (e.kind === 'spawn') {
              const st = s.sim.net.stations[e.train.stationId]
              const tv = world.makeTrain(e.train.id, st)
              s.visuals.set(e.train.id, tv)
              sfx('pluck', { vol: 0.35, rate: 0.85 })
            } else if (e.kind === 'arrive') {
              const tv = s.visuals.get(e.train.id)
              if (tv) { world.removeTrain(tv); s.visuals.delete(e.train.id) }
              const stVis = world.stations[e.station.id]
              if (e.ok) {
                s.okCount++
                game.hit(1, { perfect: e.nearMiss, silent: true })
                stVis.jump = 0.85
                const voice = CRY[e.station.animal]
                if (voice) cry(voice, { max: 1.1, vol: 0.75 })
                sfx('confirm', { vol: 0.45 })
                s.fx.burst({ x: e.station.pos[0], y: 0.5, z: e.station.pos[1] }, {
                  count: e.nearMiss ? 28 : 16,
                  color: [e.station.color, '#FFD34D', '#FFFFFF'],
                  speed: 2.3, spread: 1.3, life: 0.85, size: 0.14
                })
                if (s.sim.arrived >= s.sim.net.totalTrains && !s.over) finishRun(true)
              } else {
                s.sim.ramp = Math.max(1, s.sim.ramp - 0.1)
                s.shake.hit(0.75)
                sfx('error', { vol: 0.55 })
                tone(220, 0.18, 'sawtooth', 0.07)
                const deadNow = game.hurt()
                if (deadNow) finishRun(false)
                else if (s.sim.arrived >= s.sim.net.totalTrains && !s.over) finishRun(true)
              }
            }
          }

          // Pose chaque train le long de son rail + fumée de cheminée
          for (const tr of s.sim.trains) {
            const tv = s.visuals.get(tr.id)
            if (!tv) continue
            const p = trainPose(s.sim.net, tr)
            tv.group.position.set(p.x, 0.03, p.z)
            tv.group.rotation.y = p.yaw
            for (const w of tv.wheels) w.rotation.x += tr.speed * dt * 6
            tv.smokeT -= dt
            if (tv.smokeT <= 0) {
              tv.smokeT = 0.24
              s.fx.burst({ x: p.x + Math.sin(p.yaw) * 0.25, y: 0.72, z: p.z + Math.cos(p.yaw) * 0.25 }, {
                count: 1, color: ['#FFFFFF', '#E6EEF5'], speed: 0.35, spread: 0.2, life: 0.9, size: 0.13, gravity: -0.6
              })
            }
          }
        }

        stage.camera.position.set(0.15, 11.9, 9.2)
        s.shake.apply(dt)
        s.fx.update(dt)
      })

      stage.keep({
        dispose() {
          stage.renderer.domElement.removeEventListener('pointerdown', onDown)
          s.fx.dispose()
          world.dispose()
          game.dispose()
          delete (window as { __ag?: unknown }).__ag
        }
      })
    })().catch(err => {
      console.error('[aiguillages] échec :', err)
      hideLoader()
      c.toast('La 3D n\'est pas disponible ici')
    })

    return () => {
      dead = true
      const s = me
      me = null
      if (s) { try { s.stage.dispose() } catch { /* déjà démonté */ } }
    }
  }
}
