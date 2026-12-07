/* @version 2026-12-07 18:10 */
import type { GameContext, GameDef } from '../core/types'
import { createStage, loader, picker, type Stage } from '../core/three3d'
import { particles, toScreen, type Particles } from '../core/scene3d'
import { sfx, preloadSfx } from '../core/sfx'
import { tone } from '../core/audio'
import { confetti } from '../core/fx'
import { recall, comeBack, type Item, type Recall } from '../core/facts'
import {
  capaciteDe, defisDe, estReussi, etoilesCouleurs, flaconsDe, melanger, PIGMENTS, rgbVersHex,
  type DefiCouleur, type PigmentId
} from '../core/couleurs'
import { buildColorLab, type ColorLab } from '../core/couleurs3d'

/* 🧪 L'ATELIER DES COULEURS (7/12, Apprendre, sans sanction) —
   Un laboratoire de mélanges de peinture en 3D : on touche les flacons de
   pigments pour verser des gouttes dans le bécher et reproduire la couleur de
   la grande fleur au-dessus du caméléon.
   - Zéro lecture : la fleur montre la couleur cible, les gouttes versées
     s'affichent en pastilles colorées sous le bécher, un bouton « Rincer »
     vide le bécher à volonté.
   - Zéro sanction (Apprendre) : ni vies, ni chrono. Les ratés reviennent
     trois manches plus loin (`recall('couleurs')`).
   - La voix (`ctx.say`) ne lit que le contenu : le nom de la couleur réussie. */

const ROUNDS = 6

const RINSE_SVG = `<svg viewBox="0 0 48 48" width="38" height="38" aria-hidden="true">
  <path d="M24 7C17 18 12 24 12 31a12 12 0 0 0 24 0c0-7-5-13-12-24z" fill="#5CC4F0" stroke="#2D8CC0" stroke-width="2.5"/>
  <path d="M18 30a6 6 0 0 0 6 6" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>
</svg>`

type KeyedDefi = DefiCouleur & { key: string }

interface State {
  stage: Stage
  lab: ColorLab
  fx: Particles
  memo: Recall
  queue: Item<KeyedDefi>[]
  round: number
  defi: DefiCouleur
  flacons: PigmentId[]
  cap: number
  drops: PigmentId[]
  pending: number
  misses: number
  busy: boolean
  done: boolean
}

let me: State | null = null

export const couleurs: GameDef = {
  id: 'couleurs', name: "L'Atelier des Couleurs", icon: '🧪', sq: 'sq-lilac', cat: 'reflexion', music: 'meadow',
  subtitle: 'Mélange les peintures pour trouver la couleur du caméléon',
  // La main : « l'un de ces flacons-là » (jamais la réponse dans Apprendre)
  hand: root => {
    const s = me
    if (!s || s.done || s.busy) return null
    if (s.drops.length >= s.cap) {
      const r = root.querySelector<HTMLElement>('#clRinse')
      return r ? { tap: r } : null
    }
    const pts = s.lab.bottles.map(b => toScreen(s.stage, b.basePos.clone().setY(0.55)))
    return { choose: pts.slice(0, 3) }
  },
  mount(c: GameContext) {
    let dead = false
    const flacons = flaconsDe(c.tier)
    const cap = capaciteDe(c.tier)
    c.root.innerHTML = `
      <div class="arena g3-arena cl-arena" id="clArena">
        <div class="cl-dots" id="clDots"></div>
        <div class="cl-mix" id="clMix"></div>
        <div class="cl-bar">
          <div class="cl-flacons">${flacons.map(id => `<span class="tool-item"><button type="button" class="sn-tool cl-pig" data-p="${id}" aria-label="${PIGMENTS[id].nom}" style="--c:${PIGMENTS[id].hex}"><i class="cl-swatch"></i></button><i class="tool-cap">${PIGMENTS[id].nom}</i></span>`).join('')}</div>
          <span class="tool-item"><button type="button" class="sn-tool cl-rinse" id="clRinse" aria-label="Rincer">${RINSE_SVG}</button><i class="tool-cap">Rincer</i></span>
        </div>
      </div>`
    const arena = c.root.querySelector<HTMLElement>('#clArena')!
    const dotsEl = arena.querySelector<HTMLElement>('#clDots')!
    const mixEl = arena.querySelector<HTMLElement>('#clMix')!
    const hideLoader = loader(arena, 'couleurs')
    preloadSfx(['drop', 'pluck', 'confirm', 'whoosh', 'click'])

    ;(async () => {
      const stage = await createStage(arena, {
        sky: '#F4EDE0', fov: 36, cam: [0, 3.05, 7.1], target: [0.1, 1.05, 0],
        hemi: ['#FFF9EE', '#C8A882', 1.0],
        sun: { pos: [-3, 8, 5], color: '#FFF5E0', intensity: 2.1, area: 6, far: 24 },
        fill: 0.5, exposure: 1.0
      })
      if (dead || !c.alive()) { stage.dispose(); return }

      const lab = buildColorLab(stage, flacons)
      const memo = recall('couleurs')
      const pool: KeyedDefi[] = defisDe(c.tier).map(d => ({ ...d, key: d.id }))
      const queue: Item<KeyedDefi>[] = memo.series(pool, ROUNDS)

      const s: State = {
        stage, lab, fx: particles(stage, 260), memo, queue,
        round: 0, defi: queue[0].fact, flacons, cap, drops: [], pending: 0, misses: 0, busy: false, done: false
      }
      me = s

      const paintDots = () => {
        dotsEl.innerHTML = Array.from({ length: ROUNDS }, (_, i) =>
          `<i class="${i < s.round ? 'on' : i === s.round ? 'cur' : ''}"></i>`
        ).join('')
      }
      const paintMix = () => {
        mixEl.innerHTML = Array.from({ length: s.cap }, (_, i) => {
          const p = s.drops[i]
          return p
            ? `<b class="cl-drop on" style="background:${PIGMENTS[p].hex}"></b>`
            : `<b class="cl-drop"></b>`
        }).join('')
        const rinse = arena.querySelector<HTMLElement>('#clRinse')
        rinse?.classList.toggle('call', s.drops.length >= s.cap && !s.busy)
      }

      const loadRound = () => {
        s.defi = s.queue[s.round].fact
        s.drops = []
        s.pending = 0
        s.busy = false
        lab.setLiquid(0, '#EAF3FA')
        lab.setTarget(rgbVersHex(melanger(s.defi.recette)))
        paintDots()
        paintMix()
      }

      const rinse = (quiet = false) => {
        if (s.done || s.busy || !s.drops.length) return
        s.drops = []
        lab.setLiquid(0, '#EAF3FA')
        paintMix()
        if (!quiet) {
          sfx('whoosh', { vol: 0.45, rate: 1.15 })
          s.fx.burst(lab.beakerPos.clone().setY(0.9), {
            count: 14, color: ['#8AD6F8', '#FFFFFF'], speed: 1.6, spread: 1.1, life: 0.65, size: 0.1
          })
        }
      }

      const onLand = (id: PigmentId) => {
        if (me !== s || s.done) return
        s.pending = Math.max(0, s.pending - 1)
        s.drops.push(id)
        const hex = rgbVersHex(melanger(s.drops))
        lab.setLiquid(s.drops.length / s.cap, hex)
        paintMix()
        sfx('drop', { vol: 0.55, rate: 0.9 + s.drops.length * 0.12 })
        s.fx.burst(lab.beakerPos.clone().setY(0.45 + (s.drops.length / s.cap) * 0.8), {
          count: 10, color: [PIGMENTS[id].hex, hex], speed: 1.5, spread: 0.9, life: 0.55, size: 0.09
        })

        if (estReussi(s.drops, s.defi)) {
          s.busy = true
          const curItem = s.queue[s.round]
          s.memo.note(curItem, true)
          lab.setChameleon(hex)
          lab.celebrate()
          sfx('confirm', { vol: 0.5 })
          ;[523, 659, 784, 1047].forEach((f, k) => tone(f, 0.18, 'triangle', 0.07, k * 0.09))
          c.say(s.defi.nom)
          s.fx.burst(lab.chameleonPos.clone().setY(1.2), {
            count: 26, color: [hex, '#FFD34D', '#FFFFFF'], speed: 2.3, spread: 1.4, life: 0.95, size: 0.13
          })
          c.after(1500, () => {
            if (me !== s || s.done) return
            s.round++
            if (s.round >= ROUNDS) {
              s.done = true
              confetti()
              c.finish({
                title: 'Quel beau caméléon !',
                msg: `${ROUNDS} couleurs créées`,
                stars: etoilesCouleurs(s.misses),
                score: ROUNDS
              })
            } else {
              loadRound()
            }
          })
        } else if (s.drops.length >= s.cap && s.pending === 0) {
          // Bécher plein sans correspondre : aucun blâme, on secoue doucement pour inviter à rincer
          s.misses++
          const curItem = s.queue[s.round]
          s.memo.note(curItem, false)
          comeBack(s.queue, s.round)
          lab.shakeBeaker()
          tone(330, 0.14, 'triangle', 0.06)
          tone(280, 0.16, 'triangle', 0.05, 0.12)
          paintMix()
        }
      }

      const pour = (id: PigmentId) => {
        if (s.done || s.busy || s.drops.length + s.pending >= s.cap) {
          if (!s.busy && s.drops.length >= s.cap) { lab.shakeBeaker(); tone(280, 0.1, 'triangle', 0.05) }
          return
        }
        s.pending++
        sfx('pluck', { vol: 0.45, rate: 1.05 })
        lab.launchDrop(id, () => onLand(id))
      }

      loadRound()
      hideLoader()

      // Clic sur les boutons du bas ou directement sur les flacons 3D
      const pick = picker(stage)
      const bottleHits = lab.bottles.map(b => b.hit)
      const onDown = (e: PointerEvent) => {
        if (s.done || e.target !== stage.renderer.domElement) return
        const hit = pick(e, bottleHits, false)[0]
        if (hit) pour(hit.object.userData.pigmentId as PigmentId)
      }
      const onClick = (e: MouseEvent) => {
        const t = e.target as HTMLElement
        if (t.closest('#clRinse')) { rinse(); return }
        const btn = t.closest<HTMLElement>('.cl-pig')
        if (btn?.dataset.p) pour(btn.dataset.p as PigmentId)
      }
      stage.renderer.domElement.addEventListener('pointerdown', onDown)
      arena.addEventListener('click', onClick)

      // Crochet bot (scripts/play.mjs) — inerte en prod
      if ((window as unknown as { __BOT?: boolean }).__BOT) {
        ;(window as unknown as { __cl: unknown }).__cl = {
          get ready() { return me === s },
          get round() { return s.round },
          get total() { return ROUNDS },
          get done() { return s.done },
          get busy() { return s.busy },
          get drops() { return s.drops.slice() },
          get target() { return s.defi.recette.slice() },
          get nom() { return s.defi.nom },
          speed(k: number) { stage.timeScale = k },
          /** Pour l'affiche : remplit le bécher d'une belle couleur vive et teinte le caméléon. */
          demo() {
            lab.setLiquid(0.72, '#34B854')
            lab.setTarget('#F28A24')
            lab.setChameleon('#34B854')
          }
        }
      }

      stage.start((dt, now) => {
        if (me !== s) return
        lab.step(dt, now)
        s.fx.update(dt)
      })

      stage.keep({
        dispose() {
          stage.renderer.domElement.removeEventListener('pointerdown', onDown)
          arena.removeEventListener('click', onClick)
          s.fx.dispose()
          lab.dispose()
          delete (window as { __cl?: unknown }).__cl
        }
      })
    })().catch(err => {
      console.error('[couleurs] échec :', err)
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
