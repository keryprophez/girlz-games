/* @version 2026-11-25 00:20 */
import type { GameDef, GameContext } from '../core/types'
import { createStage, loader, type Stage } from '../core/three3d'
import { createSalon, type Bruit, type Salon } from '../core/salon3d'
import { ACCESSOIRES, COIFFURES, MAX_PINS, TEINTES, packSalon, readSalon, type Accessoire, type Coiffure, type Saved, type Step } from '../core/salon'
import { sfx, preloadSfx } from '../core/sfx'
import { tone } from '../core/audio'
import { confetti } from '../core/fx'
import { visible, handNow, type HandMove } from '../core/hand'
import { mine, snapScene, whoCards, paintCards, meButton, paintMe, calm, type Who } from '../core/mine'
import { BADGE } from '../core/badges'

/* 💇 LE SALON DE COIFFURE (23 au 25/11, choisi par le père) — de vrais
   cheveux, qu'on coiffe au doigt sur un buste :
   - la queue de cheval : brosser, rassembler dans le rond, l'élastique ;
   - les couettes : brosser, tracer la raie, un côté puis l'autre ;
   - la tresse : brosser, rassembler à la nuque, passer huit fois la mèche
     qui s'éclaire par-dessus celle du milieu, l'élastique au bout.
   La scène et les gestes sont dans `core/salon3d.ts` (les fils :
   `hair.ts`, `hair3d.ts` ; la tresse : `braid3d.ts` ; le buste :
   `bust3d.ts`), les recettes dans `core/salon.ts`. Ici : une coiffure par
   fille (`core/mine.ts`), les trois images, les cinq teintes, l'élastique à
   faire glisser, la fête.
   Décisions du père : le doigt prend ce qu'il TOUCHE (des cheveux, sinon le
   buste tourne, sans bouton) ; il ne se passe rien qu'elle n'ait fait
   (aucun rangement automatique) ; la ligne de texte, pour lui, toujours là.
   Trois essais avant celui-ci (une tête en formes simples, une illustration
   découpée, des rubans étirés) : « de la daube ». Créer : aucune note. */

const BASE = `${import.meta.env.BASE_URL}assets/salon/`
const box = mine('coiffure')
/** Où on la regarde, une fois coiffée : de trois quarts, du côté de sa coiffure. */
const VUE: Record<Coiffure, number> = { queue: Math.PI - 0.75, couettes: 0.35, tresse: Math.PI - 0.5 }

interface State {
  stage: Stage
  salon: Salon
  saved: Saved
  /** Ce qui est à l'écran : choix, coiffure guidée, salon libre, coiffure finie, fin. */
  phase: 'libre' | 'fait' | 'salon' | 'finie' | 'fin'
  /** En salon libre, on a déjà brossé ou posé une barrette : « Fini » est prêt. */
  freeTouched: boolean
  /** Miroir : retournement rapide vers le visage (sans double rendu GPU), et angle précédent à retrouver. */
  mirror: boolean
  savedYaw: number | null
  /** Le sourire (0..1) et ce vers quoi il va ; les paupières. */
  rire: number
  but: number
  cil: number
  /** La densité des fils, suivant la qualité de la scène (`fixe` : imposée, les bots). */
  dense: number
  fixe: number
}

let ctx: GameContext
let me: State | null = null
let who: Who = 'jade'

/* ---------- Ce qui s'entend ---------- */

let dernier = 0
function bruit(b: Bruit, n = 0) {
  const now = performance.now()
  // (la brosse souffle à chaque coup, pas à chaque toucher)
  if (b === 'brosse') { if (now - dernier > 220) { dernier = now; sfx('cloth', { vol: 0.35, rate: 1.35 }) } return }
  if (b === 'prise') sfx('pluck', { vol: 0.28, rate: 0.9 })
  else if (b === 'pose') { sfx('cloth', { vol: 0.35, rate: 1.1 }); tone(660, 0.1, 'triangle', 0.05) }
  else if (b === 'lache') sfx('whoosh', { vol: 0.14, rate: 1.2 })
  else if (b === 'lisse') { tone(587, 0.12, 'triangle', 0.06); tone(784, 0.18, 'triangle', 0.06, 0.1) }
  else if (b === 'raie') { sfx('tick', { vol: 0.4 }); tone(784, 0.16, 'triangle', 0.06) }
  else if (b === 'cran') { sfx('cloth', { vol: 0.3, rate: 1.2 }); tone([523, 587, 659, 698, 784, 880, 988, 1047][Math.min(7, Math.max(0, n - 1))], 0.14, 'triangle', 0.07) }
  else { sfx('confirm', { vol: 0.45 }); tone(784, 0.12, 'triangle', 0.07); tone(1047, 0.22, 'triangle', 0.07, 0.12) }
}

/* ---------- Le pas à pas à l'écran ---------- */

const $ = <E extends HTMLElement>(sel: string) => ctx.root.querySelector<E>(sel)!

function showStep(i: number, st: Step, n: number, quiet: boolean) {
  const arena = $('.cf-wrap')
  arena.dataset.k = st.k
  $('.cf-texte').innerHTML = `<b>${st.k === 'fini' ? '✓' : i + 1}</b>${st.txt}`
  $('.cf-pas').innerHTML = Array.from({ length: n }, (_, k) => `<i class="${k < i ? 'on' : k === i ? 'cur' : ''}"></i>`).join('')
  $('.cf-noeud img').setAttribute('src', `${BASE}noeud${st.k === 'elastique' ? st.a : 0}.webp`)
  $('.cf-vol').innerHTML = $('.cf-noeud').innerHTML
  if (st.k === 'fini' && !quiet) fete()
  handNow()
}
function showPicks() {
  const s = me
  ctx.root.querySelectorAll<HTMLElement>('.cf-coif[data-coif]').forEach(b => b.classList.toggle('sel', !!s && (s.phase === 'fait' || s.phase === 'finie') && s.salon.recette.id === b.dataset.coif))
  ctx.root.querySelector<HTMLElement>('#cfLibre')?.classList.toggle('sel', !!s && s.phase === 'salon')
  ctx.root.querySelector<HTMLElement>('#cfMirror')?.classList.toggle('sel', !!s && s.mirror)
  ctx.root.querySelectorAll<HTMLElement>('.cf-teinte').forEach(b => b.classList.toggle('sel', !!s && s.saved.t === Number(b.dataset.t)))
  const wrap = $('.cf-wrap')
  wrap.dataset.phase = s?.phase ?? 'libre'
  wrap.dataset.mirror = s?.mirror ? '1' : ''
  wrap.dataset.freeDone = s && s.phase === 'salon' && s.freeTouched ? '1' : ''
  const pinUndo = ctx.root.querySelector<HTMLButtonElement>('#cfPinUndo')
  if (pinUndo) pinUndo.hidden = !s || s.salon.pinCount === 0
  const pinFull = !!s && s.salon.pinCount >= MAX_PINS
  ctx.root.querySelectorAll<HTMLButtonElement>('.cf-pin').forEach(b => { b.disabled = pinFull })
}

function savePins(s: State) {
  const list = s.salon.getPins()
  if (list.length) s.saved.pins = list
  else delete s.saved.pins
  if (s.phase === 'salon') s.freeTouched = true
  box.save(who, packSalon(s.saved))
  showPicks()
}

/** Coiffée : elle se tourne vers nous et sourit, puis montre sa coiffure. */
function fete() {
  const s = me
  if (!s) return
  s.phase = 'finie'
  s.saved.c = s.salon.recette.id
  box.save(who, packSalon(s.saved))
  showPicks()
  confetti()
  sfx('confirm', { vol: 0.5 })
  ;[523, 659, 784, 1047].forEach((f, k) => tone(f, 0.22, 'triangle', 0.07, 0.1 * k))
  s.but = 1
  ctx.after(500, () => { if (me === s && s.phase === 'finie') s.salon.lookAt(0.2) })
  ctx.after(4200, () => { if (me === s && s.phase === 'finie' && !s.salon.busy) s.salon.lookAt(VUE[s.salon.recette.id]) })
  ctx.after(6500, () => { if (me === s) s.but = 0.35 })
}

function commencer(id: Coiffure) {
  const s = me
  if (!s || s.phase === 'fin') return
  // (déjà en train de la faire : un toucher perdu n'efface rien ; « Rejouer » est dans la barre)
  if (s.phase === 'fait' && s.salon.recette.id === id && s.salon.stepI > 0) return
  s.phase = 'fait'
  s.freeTouched = false
  s.mirror = false
  s.savedYaw = null
  s.but = 0
  s.salon.start(id)
  sfx('select', { vol: 0.4 })
  showPicks()
}

function commencerLibre() {
  const s = me
  if (!s || s.phase === 'fin') return
  s.phase = 'salon'
  s.freeTouched = s.salon.pinCount > 0
  s.mirror = false
  s.savedYaw = null
  s.but = 0.25
  s.saved.c = null
  box.save(who, packSalon(s.saved))
  s.salon.salonLibre()
  $('.cf-wrap').dataset.k = 'libre'
  $('.cf-texte').innerHTML = '<b>✦</b>Brosse et pose tes barrettes où tu veux !'
  $('.cf-pas').innerHTML = ''
  sfx('select', { vol: 0.45 })
  showPicks()
  handNow()
}

/** Sa carte : la photo de sa coiffure finie ou libre. */
function photo(s: State) {
  if (s.salon.etape !== 'fini' && !(s.phase === 'salon' && s.freeTouched)) return
  const url = snapScene(s.stage, 400)
  if (url) box.setPhoto(who, url)
}

function finir(s: State) {
  if (s.phase !== 'finie' && !(s.phase === 'salon' && s.freeTouched)) return
  const wasLibre = s.phase === 'salon'
  s.phase = 'fin'
  s.mirror = false
  s.savedYaw = null
  s.salon.freeze(true)
  showPicks()
  sfx('confirm', { vol: 0.4 })
  box.flush()
  photo(s)
  const msg = wasLibre ? 'Une coiffure rien qu’à toi !' : COIFFURES.find(c => c.id === s.salon.recette.id)!.fin
  ctx.finish({ title: 'Quelle belle coiffure !', msg, stars: 3 })
}

/* ---------- Chaque image ---------- */

function frame(s: State, dt: number, now: number) {
  s.salon.update(dt, now)
  // le sourire, et un clignement de temps en temps
  const r = s.rire
  s.rire += (s.but - s.rire) * Math.min(1, dt * 3)
  s.cil += dt
  const c = s.cil % 4.3, blink = c < 0.16 ? Math.sin(c / 0.16 * Math.PI) : 0
  if (Math.abs(s.rire - r) > 1e-4 || blink > 0 || s.dense < 0) {
    s.salon.face('relaxed', s.rire)
    s.salon.face('blink', blink * (1 - s.rire))
  }
  // moins de fils, un peu plus larges, quand la tablette peine (la scène a baissé sa densité de pixels)
  const full = Math.min(1.5, window.devicePixelRatio), q = s.stage.renderer.getPixelRatio() / full
  const d = s.fixe || (q > 0.9 ? 1 : q > 0.6 ? 0.8 : 0.6)
  if (d !== s.dense) { s.dense = d; s.salon.setDensity(d) }
}

/* ---------- La scène ---------- */

async function build(c: GameContext, arena: HTMLElement, saved: Saved): Promise<State | null> {
  const stage = await createStage(arena, {
    sky: '#F6E7DA', fov: 28, cam: [0, 0, 1.1], target: [0, 0, 0], ibl: false, noSun: true,
    hemi: ['#FFF4EC', '#B99A8A', 1.6], exposure: 1.05
  })
  if (!c.alive()) { stage.dispose(); return null }
  stage.renderer.shadowMap.enabled = false
  try {
    const salon = await createSalon({
      stage,
      src: `${BASE}buste.glb`,
      after: (ms, fn) => { c.after(ms, fn) },
      onStep: showStep,
      sound: bruit,
      onPins: () => { if (me) savePins(me) },
      onFreeBrush: () => { if (me && me.phase === 'salon' && !me.freeTouched) { me.freeTouched = true; showPicks() } }
    })
    if (!c.alive()) { salon.dispose(); stage.dispose(); return null }
    return { stage, salon, saved, phase: 'libre', freeTouched: false, mirror: false, savedYaw: null, rire: 0, but: 0, cil: 1, dense: -1, fixe: 0 }
  } catch (e) { stage.dispose(); throw e }
}

const FINI_ICON = '<svg viewBox="0 0 48 48" width="44" height="44"><circle cx="24" cy="24" r="18" fill="#5EC97B"/><path d="m15 24.5 6 6L33.5 18" fill="none" stroke="#fff" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
const LIBRE_ICON = '<svg viewBox="0 0 48 48" width="44" height="44"><circle cx="24" cy="24" r="21" fill="#FBE9F6"/><path d="M16 32c5-2 10-7 13-13" fill="none" stroke="#8C52D6" stroke-width="4" stroke-linecap="round"/><ellipse cx="29" cy="17" rx="9" ry="6.5" transform="rotate(-38 29 17)" fill="#8C52D6"/><path d="M29 13.5l1.1 2.4 2.6.3-2 1.8.5 2.6-2.2-1.3-2.2 1.3.5-2.6-2-1.8 2.6-.3z" fill="#FFD43B"/></svg>'
const MIRROR_ICON = '<svg viewBox="0 0 48 48" width="30" height="30"><ellipse cx="24" cy="21" rx="12" ry="15" fill="#E8F6FF" stroke="#D99B16" stroke-width="3.6"/><path d="M19 14l-3 6M22 14l-5 10" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="M24 36v7M18 43h12" stroke="#D99B16" stroke-width="3.4" stroke-linecap="round"/></svg>'
const UNDO_PIN_ICON = '<svg viewBox="0 0 48 48" width="24" height="24"><path d="M18 14 8 23l10 9" fill="none" stroke="#45362A" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M9 23h18c6 0 11 4 11 9s-4 8-10 8h-4" fill="none" stroke="#45362A" stroke-width="4.5" stroke-linecap="round"/></svg>'
const PIN_ICON: Record<Accessoire, string> = {
  etoile: '<svg viewBox="0 0 48 48" width="34" height="34"><path d="M24 7l5.2 10.6 11.7 1.7-8.5 8.2 2 11.6L24 33.6 13.6 39.1l2-11.6-8.5-8.2 11.7-1.7z" fill="#F4C44E" stroke="#B77E12" stroke-width="2.4" stroke-linejoin="round"/><circle cx="24" cy="24" r="3.8" fill="#FF77A8"/></svg>',
  fleur: '<svg viewBox="0 0 48 48" width="34" height="34"><g fill="#F47EA6" stroke="#C84B78" stroke-width="1.8"><circle cx="24" cy="13" r="6.5"/><circle cx="34" cy="20.5" r="6.5"/><circle cx="30" cy="32.5" r="6.5"/><circle cx="18" cy="32.5" r="6.5"/><circle cx="14" cy="20.5" r="6.5"/></g><circle cx="24" cy="24" r="6" fill="#FFD43B" stroke="#C68A12" stroke-width="2"/></svg>',
  papillon: '<svg viewBox="0 0 48 48" width="34" height="34"><ellipse cx="16" cy="20" rx="9" ry="7" transform="rotate(-22 16 20)" fill="#A982FF" stroke="#6E46C9" stroke-width="2"/><ellipse cx="32" cy="20" rx="9" ry="7" transform="rotate(22 32 20)" fill="#A982FF" stroke="#6E46C9" stroke-width="2"/><ellipse cx="18" cy="30" rx="6.5" ry="5.5" transform="rotate(20 18 30)" fill="#C6A8FF" stroke="#6E46C9" stroke-width="2"/><ellipse cx="30" cy="30" rx="6.5" ry="5.5" transform="rotate(-20 30 30)" fill="#C6A8FF" stroke="#6E46C9" stroke-width="2"/><rect x="22" y="14" width="4" height="20" rx="2" fill="#E8B43C"/></svg>',
  coeur: '<svg viewBox="0 0 48 48" width="34" height="34"><path d="M24 39S9 29.5 9 18.5C9 13 13 9 18 9c3.2 0 5.1 1.6 6 3.5C24.9 10.6 26.8 9 30 9c5 0 9 4 9 9.5C39 29.5 24 39 24 39z" fill="#E84A6A" stroke="#A61D3E" stroke-width="2.4" stroke-linejoin="round"/></svg>'
}

/* ---------- Le jeu ---------- */

export const coiffure: GameDef = {
  id: 'coiffure', name: 'Le Salon de coiffure', icon: '💇', sq: 'sq-peach', cat: 'creatif', noTier: true, music: 'meadow',
  subtitle: 'Coiffe-la : queue de cheval, couettes ou tresse',
  // La main : choisir sa carte, une coiffure, puis le geste de l'étape
  hand: (root): HandMove | null => {
    if (root.querySelector('.cf-wrap[data-who=""]')) return { choose: visible(root, '.cf-card') }
    const s = me
    if (!s || s.phase === 'fin') return null
    if (s.phase === 'libre') return { choose: visible(root, '.cf-coif') }
    if (s.phase === 'salon') return s.freeTouched ? null : { drag: [{ fx: 0.5, fy: 0.34 }, { fx: 0.5, fy: 0.64 }] }
    if (s.phase === 'finie') return { tap: visible(root, '#cfFini')[0] }
    const k = s.salon.etape, g = s.salon.geste()
    if (!g) return null
    if (k === 'raie') return { trace: g }
    if (k === 'elastique') return { drag: [visible(root, '#cfNoeud')[0], g[0]], ghost: true }
    return g.length > 1 ? { drag: [g[0], g[1]] } : { tap: g[0] }
  },
  mount(c) {
    ctx = c
    let dead = false
    c.root.innerHTML = `
      <div class="arena g3-arena cf-wrap" id="cfWrap" data-who="" data-k="" data-phase="libre" data-mirror="" data-free-done="">
        ${whoCards('cf')}
        ${meButton('cfMe', 'cf-me', 'Changer de fille')}
        <span class="tool-item cf-mirror-btn"><button class="sn-tool" id="cfMirror" aria-label="Miroir">${MIRROR_ICON}</button><i class="tool-cap">Miroir</i></span>
        <div class="cf-coifs">
          ${COIFFURES.map(x => `<span class="tool-item"><button class="cf-coif" data-coif="${x.id}" aria-label="${x.nom}"><img src="${BASE}${x.id}.webp" alt="" draggable="false"></button><i class="tool-cap">${x.nom}</i></span>`).join('')}
          <span class="tool-item"><button class="cf-coif cf-libre-btn" id="cfLibre" aria-label="Salon libre">${LIBRE_ICON}</button><i class="tool-cap">Libre</i></span>
        </div>
        <div class="cf-pins" aria-label="Barrettes">
          ${ACCESSOIRES.map(a => `<button class="cf-pin" data-pin="${a.id}" aria-label="${a.nom}">${PIN_ICON[a.id]}</button>`).join('')}
          <button class="cf-pin-undo" id="cfPinUndo" hidden aria-label="Retirer la barrette">${UNDO_PIN_ICON}</button>
        </div>
        <div class="cf-teintes">${TEINTES.map((t, i) => `<span class="tool-item"><button class="cf-teinte" data-t="${i}" aria-label="${t.nom}" style="--c:${t.hex}"></button><i class="tool-cap">${t.nom}</i></span>`).join('')}</div>
        <div class="cf-bas"><div class="cf-texte"></div><div class="cf-pas"></div></div>
        <span class="tool-item cf-tray"><button class="cf-noeud" id="cfNoeud" aria-label="L’élastique"><img src="${BASE}noeud0.webp" alt="" draggable="false"></button><i class="tool-cap">Élastique</i></span>
        <span class="tool-item cf-fin"><button class="sn-tool" id="cfFini" aria-label="Fini">${FINI_ICON}</button><i class="tool-cap">Fini</i></span>
        <div class="cf-vol" hidden></div>
      </div>`
    const arena = c.root.querySelector<HTMLElement>('#cfWrap')!
    preloadSfx(['cloth', 'pluck', 'confirm', 'select', 'whoosh', 'tick'])
    new Image().src = `${BASE}noeud1.webp`
    // (une carte, un bouton qui en remplace un autre : le second toucher d'un double toucher ne compte pas)
    const still = calm()

    const showCards = () => paintCards(arena, box, BADGE.coiffure || '')
    showCards()
    let hideLoader = () => { /* les cartes d'abord */ }
    let starting = false
    const choose = async (w: Who) => {
      if (me || starting) return
      starting = true
      who = w
      box.setLast(w)
      arena.setAttribute('data-who', w)
      arena.dataset.k = ''
      paintMe(c.root, 'cfMe', w)
      sfx('confirm', { vol: 0.5 })
      still.mark()
      hideLoader = loader(arena, 'coiffure', 45000)
      const saved = readSalon(box.read(w))
      const s = await build(c, arena, saved).catch(e => { console.error(e); return null })
      starting = false
      hideLoader()
      if (!s || dead) { if (s) { s.salon.dispose(); s.stage.dispose() } else if (!dead) c.toast('La 3D n\'est pas disponible ici'); return }
      me = s
      s.salon.setColor(TEINTES[saved.t].hex)
      // telle qu'on l'avait laissée ; ou les cheveux lâchés
      if (saved.c) { s.salon.start(saved.c, true); s.salon.yaw = VUE[saved.c]; s.phase = 'libre' } else { s.salon.libre(); s.salon.yaw = Math.PI - 0.35 }
      if (saved.pins?.length) s.salon.setPins(saved.pins)
      $('.cf-texte').textContent = ''
      $('.cf-pas').innerHTML = ''
      showPicks()
      s.stage.start((dt, now) => { if (me === s) frame(s, dt, now) })
      handNow()
    }
    /** On la quitte (pour l'autre, ou pour sortir) : sa coiffure finie est gardée, photographiée. */
    const leave = (s: State) => {
      box.flush()
      photo(s)
      me = null
      s.salon.dispose()
      try { s.stage.dispose() } catch { /* déjà démonté */ }
    }

    const onClick = (e: MouseEvent) => {
      const t = e.target as HTMLElement
      const card = t.closest<HTMLElement>('.cf-card')
      if (card?.dataset.who) { if (!still.quiet()) choose(card.dataset.who as Who); return }
      const s = me
      if (!s || s.phase === 'fin' || still.quiet()) return
      if (t.closest('#cfMe')) {
        leave(s)
        still.mark()
        arena.setAttribute('data-who', '')
        showCards()
        sfx('select', { vol: 0.4 })
        return
      }
      if (t.closest('#cfMirror')) {
        // Retourne la tête pour voir le visage (ou revenir aussitôt à l'angle où on coiffait) — zéro coût GPU
        if (!s.mirror) {
          s.savedYaw = s.salon.yaw
          s.mirror = true
          const showingBack = Math.cos(s.salon.yaw) < 0.25
          s.salon.lookAt(showingBack ? 0.08 : Math.PI)
          if (showingBack) s.but = Math.max(s.but, 0.55)
        } else {
          s.mirror = false
          if (s.savedYaw !== null) s.salon.lookAt(s.savedYaw)
          s.savedYaw = null
        }
        sfx('select', { vol: 0.38 })
        showPicks()
        return
      }
      if (t.closest('#cfPinUndo')) {
        s.salon.popPin()
        return
      }
      if (t.closest('#cfLibre')) {
        still.mark()
        commencerLibre()
        return
      }
      if (t.closest('#cfFini')) { finir(s); return }
      const co = t.closest<HTMLElement>('.cf-coif[data-coif]')
      if (co) { still.mark(); commencer(co.dataset.coif as Coiffure); return }
      const te = t.closest<HTMLElement>('.cf-teinte')
      if (te) {
        s.saved.t = Number(te.dataset.t)
        s.salon.setColor(TEINTES[s.saved.t].hex)
        box.save(who, packSalon(s.saved))
        sfx('select', { vol: 0.35 })
        showPicks()
      }
    }
    c.root.addEventListener('click', onClick)

    /* L'élastique et les barrettes : glisser jusqu'aux cheveux, OU simple tap sur une barrette pour la poser */
    const tray = c.root.querySelector<HTMLElement>('#cfNoeud')!, vol = c.root.querySelector<HTMLElement>('.cf-vol')!
    let fly = -1
    let flyPin: Accessoire | null = null
    let flySrc: HTMLElement | null = null
    let flyX0 = 0, flyY0 = 0
    const flyTo = (e: PointerEvent) => {
      const r = arena.getBoundingClientRect()
      vol.style.left = `${e.clientX - r.left}px`; vol.style.top = `${e.clientY - r.top}px`
    }
    const startFly = (e: PointerEvent, src: HTMLElement, pin: Accessoire | null) => {
      if (fly >= 0 || !me) return
      if (!pin && me.salon.posed) return
      if (pin && me.salon.pinCount >= MAX_PINS) return
      fly = e.pointerId
      flyPin = pin
      flySrc = src
      flyX0 = e.clientX; flyY0 = e.clientY
      try { src.setPointerCapture(fly) } catch { /* un doigt déjà levé */ }
      vol.innerHTML = pin ? PIN_ICON[pin] : tray.innerHTML
      vol.classList.toggle('cf-vol-pin', !!pin)
      vol.hidden = false
      src.classList.add('pris')
      flyTo(e)
      sfx('pluck', { vol: 0.35 })
    }
    const onMove = (e: PointerEvent) => { if (e.pointerId === fly) flyTo(e) }
    const onUp = (e: PointerEvent) => {
      if (e.pointerId !== fly) return
      const pin = flyPin, src = flySrc
      const moved = Math.hypot(e.clientX - flyX0, e.clientY - flyY0)
      fly = -1; flyPin = null; flySrc = null
      vol.hidden = true
      vol.classList.remove('cf-vol-pin')
      src?.classList.remove('pris')
      if (e.type !== 'pointerup' || !me) return
      if (pin) {
        if (moved <= 18) me.salon.autoPlacePin(pin)
        else me.salon.placePin(pin, e.clientX, e.clientY)
      } else if (me.salon.drop(e.clientX, e.clientY)) {
        arena.dataset.k = 'pose'
      }
    }
    tray.addEventListener('pointerdown', e => startFly(e, tray, null))
    tray.addEventListener('pointermove', onMove)
    tray.addEventListener('pointerup', onUp)
    tray.addEventListener('pointercancel', onUp)
    c.root.querySelectorAll<HTMLElement>('.cf-pin').forEach(btn => {
      const kind = btn.dataset.pin as Accessoire
      btn.addEventListener('pointerdown', e => startFly(e, btn, kind))
      btn.addEventListener('pointermove', onMove)
      btn.addEventListener('pointerup', onUp)
      btn.addEventListener('pointercancel', onUp)
    })

    // Crochet pour les bots de test (scripts/play.mjs) — inerte en prod
    if ((window as unknown as { __BOT?: boolean }).__BOT) {
      ;(window as unknown as { __cf: unknown }).__cf = {
        get cards() { return arena.getAttribute('data-who') === '' },
        get who() { return me ? who : null },
        get ready() { return !!me && me.phase !== 'fin' },
        get phase() { return me?.phase },
        get coif() { return me?.salon.recette.id },
        get etape() { return me?.salon.etape },
        get i() { return me?.salon.stepI },
        get saved() { return me?.saved },
        get pins() { return me?.salon.pinCount ?? 0 },
        get mirror() { return !!me?.mirror },
        get geste() { return me?.salon.geste() ?? null },
        get noeud() { const r = tray.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } },
        get dbg() { return me?.salon.dbg },
        placePin(kind: Accessoire, x: number, y: number) { return !!me?.salon.placePin(kind, x, y) },
        /** Sous la 3D logicielle : peu de fils, une image plus petite. */
        leger() { if (me) { me.fixe = 0.15; me.stage.renderer.setPixelRatio(0.5) } },
        /** L'affiche : une coiffure finie, de trois quarts. */
        demo(id: Coiffure, yaw: number, t = 1) {
          const s = me
          if (!s) return
          s.salon.setColor(TEINTES[t].hex)
          s.salon.start(id, true)
          s.salon.yaw = yaw
        }
      }
    }

    return () => {
      if (dead) return
      dead = true
      c.root.removeEventListener('click', onClick)
      if (me) leave(me)
      hideLoader()
    }
  }
}
