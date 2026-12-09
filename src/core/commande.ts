/* @version 2026-12-07 22:00 */
import type { CritterKind } from './critters'
import { critterPortraits } from './portraits'
import { cry, preloadCries, CRY, type AnimalVoice } from './sfx'
import { tone } from './audio'
import { confetti } from './fx'

/* 🛎️ LA COMMANDE D'UN ANIMAL (7/12, La Cuisine : pizza et gâteau) —
   Un animal de la ferme arrive au comptoir (en 3D et dans sa grande bulle
   illustrée) avec trois envies lisibles et interactives :
   - toucher une envie équipe directement l'outil / l'ingrédient correspondant ;
   - toucher l'animal le fait bondir et pousser sa vraie voix (`cry`) ;
   - les trois envies réunies, un bouton « Servir ! » apparaît ;
   - à la dégustation, le client reste là et croque chaque part avec des cœurs
     et son cri de joie à la fin. Toujours optionnel, zéro sanction.
   Aucune consigne écrite (règle 2) : à la dégustation, les cœurs comptent les
   parts et la main montre celle à donner (le `hand` de la pizza et du gâteau). */

export type ClientAnimal = 'cow' | 'pig' | 'hen' | 'duck' | 'sheep' | 'dog' | 'cat' | 'goat' | 'horse'
export const CLIENTS: ClientAnimal[] = ['cow', 'pig', 'hen', 'duck', 'sheep', 'dog', 'cat', 'goat', 'horse']

export const CLIENT_NAME: Record<ClientAnimal, string> = {
  cow: 'La vache', pig: 'Le cochon', hen: 'La poule', duck: 'Le canard',
  sheep: 'Le mouton', dog: 'Le chien', cat: 'Le chat', goat: 'La chèvre', horse: 'Le cheval'
}

const FEMININ = new Set<ClientAnimal>(['cow', 'hen', 'goat'])

/** Titre de fin quand un client a dévoré son plat. */
export function titreRegal(animal: ClientAnimal): string {
  return `${CLIENT_NAME[animal]} s’est ${FEMININ.has(animal) ? 'régalée' : 'régalé'} !`
}

/** « il » ou « elle » pour un client (la vache, la poule, la chèvre). */
export function pronom(animal: ClientAnimal): 'il' | 'elle' {
  return FEMININ.has(animal) ? 'elle' : 'il'
}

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

/* ---------- Interface visuelle partagée (cloche + grande bulle interactive + dégustation) ---------- */

const BELL_SVG = `<svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true">
  <circle cx="24" cy="10" r="3.8" fill="#E8B84A"/>
  <path d="M9 34c0-10.5 6.5-20 15-20s15 9.5 15 20z" fill="#F6CE5E" stroke="#B68324" stroke-width="2.2"/>
  <path d="M16 25c1.6-4.2 4.2-6.8 7.5-7.4" fill="none" stroke="#FFF6D1" stroke-width="2.6" stroke-linecap="round"/>
  <rect x="5" y="34" width="38" height="6.5" rx="3.2" fill="#B68324"/>
</svg>`

const CHECK_SVG = `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#3BB85E" stroke="#fff" stroke-width="2"/><path d="m7 12.4 3.3 3.3L17 9" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`
const NEXT_SVG = `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 12a8 8 0 0 1 13.7-5.6L20 4v6h-6l2.3-2.3A6 6 0 1 0 18 12" fill="none" stroke="#6E523A" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`
const CLOSE_SVG = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="#7A5C43" stroke-width="2.8" stroke-linecap="round"/></svg>`
const SERVE_SVG = `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M5 13h14M13 7l6 6-6 6" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`
const HEART_SVG = `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 21s-7.5-4.7-9.6-9.2C.9 8.5 3.1 4.5 6.8 4.5c2.1 0 3.9 1.2 5.2 3 1.3-1.8 3.1-3 5.2-3 3.7 0 5.9 4 4.4 7.3C19.5 16.3 12 21 12 21z" fill="currentColor"/></svg>`

export interface CommandeItem {
  icon: string
  label: string
}

export type CommandeMode = 'order' | 'cook' | 'eat'

export interface CommandeUI<T> {
  /** Met à jour les coches (et déclenche la fête si tout vient d'être coché). */
  sync(): void
  /** Rafraîchit les vignettes (ex. une fois les miniatures 3D rendues). */
  refresh(): void
  /** Adapte l'affichage à l'étape du jeu : préparation, cuisson ou dégustation. */
  setMode(mode: CommandeMode): void
  /** Appelé à chaque part mangée par le client (anime le portrait et les cœurs). */
  feed(eaten: number, total: number): void
  dispose(): void
  readonly active: boolean
  readonly satisfied: boolean
  readonly current: T | null
  readonly animal: ClientAnimal | null
}

export interface CommandeMountOpts<T> {
  arena: HTMLElement
  draw: (prev?: ClientAnimal) => T
  animalOf: (cmd: T) => ClientAnimal
  /** Les trois envies (icône + petit nom clair) de la commande. */
  itemsOf: (cmd: T) => [CommandeItem, CommandeItem, CommandeItem]
  checksOf: (cmd: T) => [boolean, boolean, boolean]
  /** Toucher une envie de la bulle équipe directement l'ingrédient / l'étape. */
  onPickItem?: (cmd: T, index: 0 | 1 | 2) => void
  /** Toucher « Servir ! » quand les 3 envies sont prêtes. */
  onServe?: () => void
  /** Libellé du bouton d'envoi quand tout est prêt (ex. « Au four ! » ou « Servir ! »). */
  serveLabel?: string
  /** Prévenu quand le client arrive, change ou part (pour l'animal 3D au comptoir). */
  onClientChange?: (animal: ClientAnimal | null) => void
  /** Nombre total de parts à croquer (pour les cœurs de dégustation). */
  slices?: number
}

let portraitCache: Promise<Record<string, string>> | null = null
const loadClientPortraits = () => {
  if (!portraitCache) {
    preloadCries(CLIENTS.map(a => CRY[a]).filter((v): v is AnimalVoice => !!v))
    portraitCache = critterPortraits(CLIENTS as CritterKind[], 200)
  }
  return portraitCache
}

export function mountCommande<T>(opts: CommandeMountOpts<T>): CommandeUI<T> {
  let open = false
  let mode: CommandeMode = 'order'
  let cur: T | null = null
  let done = false
  let dead = false
  let portraits: Record<string, string> = {}
  let prevChecks: [boolean, boolean, boolean] = [false, false, false]
  const totalSlices = opts.slices ?? 6

  const wrap = document.createElement('div')
  wrap.className = 'cm-wrap'
  wrap.dataset.mode = 'order'
  const heartsHtml = Array.from({ length: totalSlices }, () => `<span class="cm-heart">${HEART_SVG}</span>`).join('')
  wrap.innerHTML = `
    <span class="tool-item cm-toggle-item">
      <button type="button" class="sn-tool cm-bell" aria-label="Appeler un client">${BELL_SVG}</button>
      <i class="tool-cap">Client</i>
    </span>
    <div class="cm-card" hidden>
      <button type="button" class="cm-who" aria-label="Caresser le client">
        <img class="cm-face" alt="" draggable="false">
        <span class="cm-name"></span>
        <span class="cm-float" aria-hidden="true"></span>
      </button>
      <div class="cm-bubble">
        <div class="cm-wants">
          <button type="button" class="cm-want" data-i="0"><i class="cm-ico"></i><span class="cm-lbl"></span><b class="cm-ok">${CHECK_SVG}</b></button>
          <button type="button" class="cm-want" data-i="1"><i class="cm-ico"></i><span class="cm-lbl"></span><b class="cm-ok">${CHECK_SVG}</b></button>
          <button type="button" class="cm-want" data-i="2"><i class="cm-ico"></i><span class="cm-lbl"></span><b class="cm-ok">${CHECK_SVG}</b></button>
        </div>
        <button type="button" class="cm-serve" hidden>${SERVE_SVG}<span>${opts.serveLabel ?? 'Servir !'}</span></button>
        <div class="cm-cookmsg" hidden>Ça cuit !</div>
        <div class="cm-eatbar" hidden>
          <div class="cm-hearts">${heartsHtml}</div>
        </div>
      </div>
      <div class="cm-acts">
        <button type="button" class="cm-next" aria-label="Autre animal" title="Autre animal">${NEXT_SVG}</button>
        <button type="button" class="cm-close" aria-label="Fermer la commande" title="Fermer">${CLOSE_SVG}</button>
      </div>
    </div>`
  opts.arena.appendChild(wrap)

  const toggleItem = wrap.querySelector<HTMLElement>('.cm-toggle-item')!
  const bell = wrap.querySelector<HTMLButtonElement>('.cm-bell')!
  const card = wrap.querySelector<HTMLElement>('.cm-card')!
  const whoBtn = wrap.querySelector<HTMLButtonElement>('.cm-who')!
  const face = wrap.querySelector<HTMLImageElement>('.cm-face')!
  const nameEl = wrap.querySelector<HTMLElement>('.cm-name')!
  const floatEl = wrap.querySelector<HTMLElement>('.cm-float')!
  const wantsBox = wrap.querySelector<HTMLElement>('.cm-wants')!
  const wants = Array.from(wrap.querySelectorAll<HTMLButtonElement>('.cm-want'))
  const serveBtn = wrap.querySelector<HTMLButtonElement>('.cm-serve')!
  const cookMsg = wrap.querySelector<HTMLElement>('.cm-cookmsg')!
  const eatBar = wrap.querySelector<HTMLElement>('.cm-eatbar')!
  const hearts = Array.from(wrap.querySelectorAll<HTMLElement>('.cm-heart'))
  const actsBox = wrap.querySelector<HTMLElement>('.cm-acts')!
  const nextBtn = wrap.querySelector<HTMLButtonElement>('.cm-next')!
  const closeBtn = wrap.querySelector<HTMLButtonElement>('.cm-close')!

  const popFloat = (txt: string) => {
    floatEl.innerHTML = txt
    floatEl.classList.remove('pop')
    void floatEl.offsetWidth
    floatEl.classList.add('pop')
  }

  const bounceWho = () => {
    whoBtn.classList.remove('chomp')
    void whoBtn.offsetWidth
    whoBtn.classList.add('chomp')
  }

  const paintIcons = () => {
    if (!cur) return
    const items = opts.itemsOf(cur)
    wants.forEach((w, i) => {
      const ico = w.querySelector<HTMLElement>('.cm-ico')!
      const lbl = w.querySelector<HTMLElement>('.cm-lbl')!
      if (ico.dataset.k !== items[i].icon) { ico.innerHTML = items[i].icon; ico.dataset.k = items[i].icon }
      lbl.textContent = items[i].label
      w.setAttribute('aria-label', items[i].label)
    })
  }

  const paint = () => {
    wrap.dataset.mode = mode
    wrap.classList.toggle('open', open)
    bell.classList.toggle('sel', open)
    // En cuisson / dégustation sans client ouvert : on ne montre rien du tout
    toggleItem.hidden = open || mode !== 'order'
    card.hidden = !open || !cur
    if (!cur) return
    const an = opts.animalOf(cur)
    if (portraits[an]) face.src = portraits[an]
    nameEl.textContent = CLIENT_NAME[an]
    wantsBox.hidden = mode !== 'order'
    actsBox.hidden = mode !== 'order'
    cookMsg.hidden = mode !== 'cook'
    eatBar.hidden = mode !== 'eat'
    if (mode === 'order') {
      paintIcons()
      sync(true)
    } else {
      serveBtn.hidden = true
    }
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
    serveBtn.hidden = !(all && mode === 'order' && !!opts.onServe)
    if (all && !done) {
      done = true
      if (!silent) {
        const v = CRY[opts.animalOf(cur)]
        if (v) cry(v)
        bounceWho()
        popFloat('Miam !')
        ;[523, 659, 784, 1047].forEach((f, k) => tone(f, 0.16, 'triangle', 0.07, k * 0.08))
        confetti()
      }
    } else if (!all) {
      done = false
      if (newlyChecked && !silent) {
        bounceWho()
        popFloat('Super !')
        tone(740, 0.1, 'triangle', 0.07)
      }
    }
  }

  const pickNew = () => {
    const prev = cur ? opts.animalOf(cur) : undefined
    cur = opts.draw(prev)
    done = false
    prevChecks = [false, false, false]
    hearts.forEach(h => h.classList.remove('on'))
    const an = opts.animalOf(cur)
    const v = CRY[an]
    if (v) cry(v)
    opts.onClientChange?.(an)
    paint()
    bounceWho()
  }

  const setOpen = (nextOpen: boolean) => {
    open = nextOpen
    if (open) {
      void loadClientPortraits().then(p => {
        if (dead) return
        portraits = p
        if (cur) { const an = opts.animalOf(cur); if (portraits[an]) face.src = portraits[an] }
      })
      if (!cur) pickNew()
      else {
        opts.onClientChange?.(opts.animalOf(cur))
        paint()
      }
    } else {
      opts.onClientChange?.(null)
      paint()
    }
    tone(open ? 660 : 440, 0.09, 'triangle', 0.07)
  }

  const onBell = () => setOpen(!open)
  const onClose = () => setOpen(false)
  const onNext = () => pickNew()
  const onWho = () => {
    if (!cur) return
    const an = opts.animalOf(cur)
    const v = CRY[an]
    if (v) cry(v)
    bounceWho()
    // Un cœur dessiné, jamais d'émoji dans un jeu (CLAUDE.md)
    popFloat(mode === 'eat' ? 'Miam !' : `<span class="cm-float-heart">${HEART_SVG}</span>`)
    tone(620, 0.08, 'triangle', 0.06)
  }
  const onServe = () => { opts.onServe?.() }

  const wantHandlers = wants.map((w, i) => () => {
    if (!cur || mode !== 'order') return
    w.classList.remove('tap')
    void w.offsetWidth
    w.classList.add('tap')
    opts.onPickItem?.(cur, i as 0 | 1 | 2)
  })

  bell.addEventListener('click', onBell)
  closeBtn.addEventListener('click', onClose)
  nextBtn.addEventListener('click', onNext)
  whoBtn.addEventListener('click', onWho)
  serveBtn.addEventListener('click', onServe)
  wants.forEach((w, i) => w.addEventListener('click', wantHandlers[i]))

  return {
    sync: () => sync(false),
    refresh: () => { if (open && cur) paintIcons() },
    setMode(m) {
      mode = m
      if (m === 'eat') hearts.forEach(h => h.classList.remove('on'))
      paint()
    },
    feed(eaten, total) {
      if (!open || !cur) return
      const filled = Math.min(hearts.length, Math.round((eaten / Math.max(1, total)) * hearts.length))
      hearts.forEach((h, i) => h.classList.toggle('on', i < filled))
      bounceWho()
      if (eaten >= total) {
        popFloat('Bravo !')
        const v = CRY[opts.animalOf(cur)]
        if (v) cry(v)
      } else {
        const mots = ['Miam !', 'Croc !', 'Délicieux !', 'Encore !', 'Trop bon !']
        const mot = mots[(eaten - 1) % mots.length]
        popFloat(mot)
        if (eaten === 1) {
          const v = CRY[opts.animalOf(cur)]
          if (v) cry(v, { vol: 0.7 })
        }
      }
    },
    dispose() {
      dead = true
      bell.removeEventListener('click', onBell)
      closeBtn.removeEventListener('click', onClose)
      nextBtn.removeEventListener('click', onNext)
      whoBtn.removeEventListener('click', onWho)
      serveBtn.removeEventListener('click', onServe)
      wants.forEach((w, i) => w.removeEventListener('click', wantHandlers[i]))
      wrap.remove()
    },
    get active() { return open },
    get satisfied() { return done },
    get current() { return cur },
    get animal() { return open && cur ? opts.animalOf(cur) : null }
  }
}
