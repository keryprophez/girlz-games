/* @version 2026-12-07 17:40 */
import type { CritterKind } from './critters'
import { critterPortraits } from './portraits'
import { cry, preloadCries, CRY, type AnimalVoice } from './sfx'
import { tone } from './audio'
import { confetti } from './fx'

/* 🛎️ LA COMMANDE D'UN ANIMAL (7/12, La Cuisine : pizza et gâteau) —
   Une idée ludique optionnelle, sans score ni sanction : un animal de la ferme
   passe à la fenêtre avec sa petite bulle 100 % illustrée (trois souhaits).
   Chaque souhait coché brille en vert ; les trois réunis, l'animal bondit de
   joie et pousse sa vraie voix (`cry`). Un toucher sur la cloche ouvre ou
   ferme la commande ; un toucher sur la bulle appelle un nouvel animal. */

export type ClientAnimal = 'cow' | 'pig' | 'hen' | 'duck' | 'sheep' | 'dog' | 'cat' | 'goat' | 'horse'
export const CLIENTS: ClientAnimal[] = ['cow', 'pig', 'hen', 'duck', 'sheep', 'dog', 'cat', 'goat', 'horse']

export type PizzaSauce = 'tomato' | 'cream'
export type PizzaTopping = 'cheese' | 'slice' | 'mushroom' | 'olive' | 'ham' | 'pepper' | 'basil' | 'corn'
export const PIZZA_SAUCES: PizzaSauce[] = ['tomato', 'cream']
export const PIZZA_TOPPINGS: PizzaTopping[] = ['cheese', 'slice', 'mushroom', 'olive', 'ham', 'pepper', 'basil', 'corn']

export interface CommandePizza {
  animal: ClientAnimal
  sauce: PizzaSauce
  toppings: [PizzaTopping, PizzaTopping]
}

export type CakeOrderShape = 'round' | 'heart' | 'square'
export type CakeOrderDeco = 'fraise' | 'framboise' | 'myrtille' | 'cerise' | 'perle' | 'vermicelles'
export const CAKE_SHAPES: CakeOrderShape[] = ['round', 'heart', 'square']
export const CAKE_GLAZES = ['#FFF8F0', '#F58FB8', '#E83A5F', '#6B3E26', '#D9963A', '#9EE0C0', '#C3A6F5', '#FFE27A'] as const
export const CAKE_DECOS: CakeOrderDeco[] = ['fraise', 'framboise', 'myrtille', 'cerise', 'perle', 'vermicelles']

export interface CommandeGateau {
  animal: ClientAnimal
  shape: CakeOrderShape
  glaze: string
  deco: CakeOrderDeco
}

const pickOne = <T,>(arr: readonly T[], rng: () => number, avoid?: T): T => {
  const pool = avoid !== undefined && arr.length > 1 ? arr.filter(x => x !== avoid) : arr
  return pool[Math.floor(rng() * pool.length) % pool.length]
}

export function tirerCommandePizza(rng: () => number = Math.random, prec?: ClientAnimal): CommandePizza {
  const animal = pickOne(CLIENTS, rng, prec)
  const sauce = pickOne(PIZZA_SAUCES, rng)
  const t1 = pickOne(PIZZA_TOPPINGS, rng)
  const t2 = pickOne(PIZZA_TOPPINGS, rng, t1)
  return { animal, sauce, toppings: [t1, t2] }
}

export function tirerCommandeGateau(rng: () => number = Math.random, prec?: ClientAnimal): CommandeGateau {
  return {
    animal: pickOne(CLIENTS, rng, prec),
    shape: pickOne(CAKE_SHAPES, rng),
    glaze: pickOne(CAKE_GLAZES, rng),
    deco: pickOne(CAKE_DECOS, rng)
  }
}

export function verifierPizza(cmd: CommandePizza, sauces: Set<string>, toppings: Set<string>): [boolean, boolean, boolean] {
  return [sauces.has(cmd.sauce), toppings.has(cmd.toppings[0]), toppings.has(cmd.toppings[1])]
}

export function verifierGateau(
  cmd: CommandeGateau,
  shape: CakeOrderShape,
  glazes: Set<string>,
  decos: Set<string>
): [boolean, boolean, boolean] {
  return [shape === cmd.shape, glazes.has(cmd.glaze), decos.has(cmd.deco)]
}

/* ---------- Interface visuelle partagée (cloche + bulle d'animal) ---------- */

const BELL_SVG = `<svg viewBox="0 0 48 48" width="38" height="38" aria-hidden="true">
  <circle cx="24" cy="11" r="3.5" fill="#E8B84A"/>
  <path d="M10 34c0-10 6-19 14-19s14 9 14 19z" fill="#F2C85B" stroke="#B68324" stroke-width="2"/>
  <path d="M16 25c1.5-4 4-6.5 7-7" fill="none" stroke="#FFF4C8" stroke-width="2.4" stroke-linecap="round"/>
  <rect x="6" y="34" width="36" height="6" rx="3" fill="#B68324"/>
</svg>`

const CHECK_SVG = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#46B966"/><path d="m7 12.4 3.3 3.3L17 9" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`
const NEXT_SVG = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 12a8 8 0 0 1 13.7-5.6L20 4v6h-6l2.3-2.3A6 6 0 1 0 18 12" fill="none" stroke="#6E523A" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`

export interface CommandeUI<T> {
  /** Met à jour les coches (et déclenche la fête si tout vient d'être coché). */
  sync(): void
  /** Cache la bulle pendant la cuisson / le repas. */
  setVisible(on: boolean): void
  dispose(): void
  readonly active: boolean
  readonly current: T | null
}

export interface CommandeMountOpts<T> {
  arena: HTMLElement
  draw: (prev?: ClientAnimal) => T
  animalOf: (cmd: T) => ClientAnimal
  /** Les trois vignettes HTML (SVG ou pastilles) de la commande. */
  itemsOf: (cmd: T) => [string, string, string]
  checksOf: (cmd: T) => [boolean, boolean, boolean]
  /** Position : 'pizza' (en haut à gauche) ou 'gateau' (en haut à droite, à côté de la palette). */
  side?: 'left' | 'right'
}

let portraitCache: Promise<Record<string, string>> | null = null
const loadClientPortraits = () => {
  if (!portraitCache) {
    preloadCries(CLIENTS.map(a => CRY[a]).filter((v): v is AnimalVoice => !!v))
    portraitCache = critterPortraits(CLIENTS as CritterKind[], 120)
  }
  return portraitCache
}

export function mountCommande<T>(opts: CommandeMountOpts<T>): CommandeUI<T> {
  let open = false
  let cur: T | null = null
  let done = false
  let dead = false
  let portraits: Record<string, string> = {}
  let prevChecks: [boolean, boolean, boolean] = [false, false, false]

  const wrap = document.createElement('div')
  wrap.className = 'cm-wrap ' + (opts.side === 'right' ? 'cm-right' : 'cm-left')
  wrap.innerHTML = `
    <span class="tool-item cm-toggle-item">
      <button type="button" class="sn-tool cm-bell" aria-label="Commande d'un animal">${BELL_SVG}</button>
      <i class="tool-cap">Commande</i>
    </span>
    <div class="cm-card" hidden>
      <div class="cm-who"><img class="cm-face" alt="" draggable="false"></div>
      <div class="cm-wants">
        <span class="cm-want"><i></i><b class="cm-ok">${CHECK_SVG}</b></span>
        <span class="cm-want"><i></i><b class="cm-ok">${CHECK_SVG}</b></span>
        <span class="cm-want"><i></i><b class="cm-ok">${CHECK_SVG}</b></span>
      </div>
      <button type="button" class="cm-next" aria-label="Autre animal">${NEXT_SVG}</button>
    </div>`
  opts.arena.appendChild(wrap)

  const bell = wrap.querySelector<HTMLButtonElement>('.cm-bell')!
  const card = wrap.querySelector<HTMLElement>('.cm-card')!
  const face = wrap.querySelector<HTMLImageElement>('.cm-face')!
  const wants = Array.from(wrap.querySelectorAll<HTMLElement>('.cm-want'))
  const nextBtn = wrap.querySelector<HTMLButtonElement>('.cm-next')!

  const paint = () => {
    bell.classList.toggle('sel', open)
    card.hidden = !open || !cur
    if (!cur) return
    const an = opts.animalOf(cur)
    if (portraits[an]) face.src = portraits[an]
    const icons = opts.itemsOf(cur)
    wants.forEach((w, i) => {
      const slot = w.querySelector('i')!
      if (slot.dataset.k !== icons[i]) { slot.innerHTML = icons[i]; slot.dataset.k = icons[i] }
    })
    sync(true)
  }

  const sync = (silent = false) => {
    if (!open || !cur) return
    const ch = opts.checksOf(cur)
    let newlyChecked = false
    wants.forEach((w, i) => {
      w.classList.toggle('done', ch[i])
      if (ch[i] && !prevChecks[i]) newlyChecked = true
    })
    prevChecks = ch
    const all = ch[0] && ch[1] && ch[2]
    card.classList.toggle('happy', all)
    if (all && !done) {
      done = true
      if (!silent) {
        const v = CRY[opts.animalOf(cur)]
        if (v) cry(v)
        ;[523, 659, 784, 1047].forEach((f, k) => tone(f, 0.16, 'triangle', 0.07, k * 0.08))
        confetti()
      }
    } else if (!all) {
      done = false
      if (newlyChecked && !silent) tone(740, 0.1, 'triangle', 0.07)
    }
  }

  const pickNew = () => {
    const prev = cur ? opts.animalOf(cur) : undefined
    cur = opts.draw(prev)
    done = false
    prevChecks = [false, false, false]
    const v = CRY[opts.animalOf(cur)]
    if (v) cry(v)
    paint()
  }

  const onBell = () => {
    open = !open
    if (open) {
      void loadClientPortraits().then(p => {
        if (dead) return
        portraits = p
        if (cur) { const an = opts.animalOf(cur); if (portraits[an]) face.src = portraits[an] }
      })
      if (!cur) pickNew()
      else paint()
    } else {
      paint()
    }
    tone(open ? 660 : 440, 0.09, 'triangle', 0.07)
  }

  const onNext = () => { pickNew() }

  bell.addEventListener('click', onBell)
  nextBtn.addEventListener('click', onNext)

  return {
    sync: () => sync(false),
    setVisible(on) { wrap.style.display = on ? '' : 'none' },
    dispose() {
      dead = true
      bell.removeEventListener('click', onBell)
      nextBtn.removeEventListener('click', onNext)
      wrap.remove()
    },
    get active() { return open },
    get current() { return cur }
  }
}
