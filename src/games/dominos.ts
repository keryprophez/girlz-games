/* @version 2026-12-07 07:26 */
import type { GameDef, GameContext } from '../core/types'
import { createStage, loader, type Stage, type T3 } from '../core/three3d'
import { toScreen } from '../core/scene3d'
import { sfx, preloadSfx, cry, preloadCries, CRY, type AnimalVoice } from '../core/sfx'
import { mine, whoCards, paintCards, meButton, paintMe, trashButton, twoTaps, calm, type Who } from '../core/mine'
import { BADGE } from '../core/badges'
import { visible, handNow, type HandMove } from '../core/hand'
import { Fingers, Spinner, perWidth, coast, turned, type Spin } from '../core/touchcam'
import { critterPortraits, portraitImg } from '../core/portraits'
import { playNote } from '../core/music'
import { getCtx } from '../core/audio'
import { confetti } from '../core/fx'
import {
  ANIMAUX, COULEURS, DOM, MAX_DOMINOS, MOTIFS, RELEVER_UN_S, TABLE_R, Historique, Traceur, HAUT_CLOCHE, aGarder, clochette, delaisRelever, depart, dominoVise, ecrire, estDepart, estVide,
  gommer, lire, noteClochette, poserBete, poserMotif, tracerMotif, type Animal, type Cascade, type Motif, type Pinceau
} from '../core/dominos'
import { chute, tetes, type Chute, type Evt } from '../core/dominoschute'
import { plateau, type Plateau } from '../core/dominos3d'

/* 🁢 LA CASCADE DE DOMINOS (5/12, choisie par le père « telle que sur les
   maquettes » ; refaite le 6/12 après son essai : « bugge sur les
   clochettes, injouable, pas fun, la caméra qui suit lag et fait vomir »)
   — une grande table ronde en bois dans le pré. Une table neuve s'ouvre
   sur une cascade toute prête (un grand S, trois clochettes, la vache au
   bout) : on peut pousser tout de suite ; telle quelle (même après une
   clochette posée puis retirée), elle n'est pas une création : rien ne se
   garde, rien ne part en ligne. On trace au doigt des lignes de
   dominos (un tous les 0,45 m, la couleur de la palette, l'arc-en-ciel
   par défaut) ; un toucher sur un domino le change en clochette d'or (le
   même toucher la rend) ; on pose les bêtes de la ferme, des motifs
   (spirale, cœur, vague), on gomme, on annule ; deux doigts tournent la
   table (un seul pendant la vague). La caméra ne bouge jamais d'elle-même.
   Pousser pousse chaque tête de ligne (son fanion vert) : la chute est
   scriptée, la même sur la tablette que sur le PC, et chaque ligne va
   jusqu'à son bout. Une table par fille (`core/mine.ts`) ; Créer : aucune
   note, aucun chiffre. La logique est dans `core/dominos.ts`, la chute
   dans `core/dominoschute.ts` (testées dans Node), la scène dans
   `core/dominos3d.ts`. */

type Outil = 'tracer' | 'animal' | 'motifs' | 'gomme'
const OUTILS: Outil[] = ['tracer', 'animal', 'motifs', 'gomme']
const OUTIL_ID: Record<Outil, string> = { tracer: 'dmTracer', animal: 'dmAnimal', motifs: 'dmMotifs', gomme: 'dmGomme' }
const OUTIL_NOM: Record<Outil, string> = { tracer: 'Tracer', animal: 'Animal', motifs: 'Motifs', gomme: 'Gomme' }
const BETE_NOM: Record<Animal, string> = {
  cow: 'Vache', pig: 'Cochon', hen: 'Poule', duck: 'Canard', sheep: 'Mouton',
  dog: 'Chien', rooster: 'Coq', goat: 'Chèvre', horse: 'Cheval', cat: 'Chat'
}
const MOTIF_NOM: Record<Motif, string> = { spirale: 'Spirale', coeur: 'Cœur', vague: 'Vague' }
/** Un toucher : le doigt est resté à moins de ça (px) de là où il s'est posé (un doigt
    d'enfant tremble : le chemin cumulé, lui, passait les 12 px et le toucher était perdu). */
const TOUCHER_PX = 24
/** Un second doigt arrivé si tôt après le premier défait son tracé (il voulait tourner). */
const TROP_TOT_MS = 250
/** Le bond d'une bête bousculée (s). */
const SAUT_S = 0.6
/** La vue, la seule : toute la table, d'en haut. La caméra ne bouge jamais d'elle-même. */
const VUE = { pos: [0, 12.2, 11.4] as [number, number, number], look: [0, 0, 0] as [number, number, number] }
/** Le doigt est resté sur place (un toucher). */
const estToucher = (f: { x: number; y: number; x0: number; y0: number }, e: { clientX: number; clientY: number }) =>
  Math.hypot(e.clientX - f.x0, e.clientY - f.y0) < TOUCHER_PX && Math.hypot(f.x - f.x0, f.y - f.y0) < TOUCHER_PX

/* ---------- La sauvegarde : une table par fille ---------- */
const box = mine('dominos', { delay: 600 })
let who: Who = 'jade'

/* ---------- L'état d'une partie ---------- */

/** Le geste d'un doigt seul : un tracé ou un frottement de gomme, défait d'un coup par Annuler.
    `sur` : le domino sous le doigt quand il s'est posé (un toucher sur lui en fait une clochette). */
interface Geste { pid: number; kind: 'tracer' | 'gomme'; avant: Cascade; t0: number; tr: Traceur | null; change: boolean; sur: number }

interface State {
  stage: Stage
  T: T3
  pl: Plateau
  c: Cascade
  /** Les têtes de ligne (là où Pousser pousse, un fanion chacune) ; à recalculer à la prochaine image. */
  tetes: number[]
  sale: boolean
  hist: Historique
  tool: Outil
  bete: Animal
  motif: Motif
  pinceau: Pinceau
  spin: Spin
  phase: 'make' | 'chute' | 'fin' | 'relever'
  /** La chute en cours (de Pousser à la fin de Relever). */
  ch: Chute | null
  /** La note de la prochaine clochette, les bêtes touchées, leurs bonds en cours. */
  note: number
  touchees: number
  sauts: { k: number; t: number }[]
  dernierTac: number
  /** Le film à l'envers : depuis quand, quand chacun repart, d'où. */
  rel: { t: number; delais: number[]; de: { p: import('three').Vector3; q: import('three').Quaternion }[]; fin: number } | null
  /** L'affiche : l'image se fige quand tant de dominos sont tombés (0 : jamais). */
  figer: number
  /** La mesure (sous les bots) : les images de la vague, le temps de la chute dans chacune, le pire (ms). */
  mesure: { pas: number; ms: number; pire: number }
  ray: import('three').Raycaster
  plan: import('three').Plane
  ndc: import('three').Vector2
  v: import('three').Vector3
}

let me: State | null = null
/** Poussée au moins une fois depuis l'ouverture (la main ne montre plus Pousser) ; une clochette
    faite d'un toucher (la main ne la montre plus). */
let poussee = false, clochee = false

const copie = (c: Cascade): Cascade => ({ d: c.d.map(d => ({ ...d })), a: c.a.map(b => ({ ...b })) })

/* ---------- Le doigt sur la table ---------- */

/** Le point du plan à la hauteur `y` sous le doigt, dans le repère de la table (qui tourne) ; null hors champ. */
function surTable(s: State, cx: number, cy: number, y = 0, rayon = 14): { x: number; z: number } | null {
  const r = s.stage.renderer.domElement.getBoundingClientRect()
  s.ndc.set((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height) * 2 + 1)
  s.ray.setFromCamera(s.ndc, s.stage.camera)
  s.plan.constant = -y
  const p = s.ray.ray.intersectPlane(s.plan, s.v)
  if (!p) return null
  s.pl.groupe.updateMatrixWorld()
  s.pl.groupe.worldToLocal(p)
  return Math.hypot(p.x, p.z) <= rayon ? { x: p.x, z: p.z } : null
}
/** Un point de la table (repère de la table) à l'écran. */
function aEcran(s: State, x: number, y: number, z: number) {
  s.pl.groupe.updateMatrixWorld()
  return toScreen(s.stage, s.pl.groupe.localToWorld(new s.T.Vector3(x, y, z)))
}
/** Le domino touché, de son pied au haut de sa cloche : le plus proche du doigt à l'écran, ou -1. */
const dominoSous = (s: State, cx: number, cy: number): number => dominoVise(s.c, (x, y, z) => aEcran(s, x, y, z), cx, cy)
/** Le sens « face à la caméra » sur la table tournée : un domino seul tombe loin d'elle. */
const faceCamera = (s: State) => s.spin.rot - Math.PI / 2

/* ---------- Les sons des gestes ---------- */

let dernierTac = 0
function tac(n = 1) {
  const now = performance.now()
  if (now - dernierTac < 40) return
  dernierTac = now
  sfx('drop', { vol: Math.min(0.55, 0.3 + n * 0.04), rate: 1.3 + Math.random() * 0.4 })
}
let dernierFrotte = 0
function frotte() {
  const now = performance.now()
  if (now - dernierFrotte < 140) return
  dernierFrotte = now
  sfx('whoosh', { vol: 0.35, rate: 1.4 })
}

/* ---------- La scène ---------- */

async function build(c: GameContext, arena: HTMLElement, cascade: Cascade): Promise<State | null> {
  const stage = await createStage(arena, {
    sky: '#BFE6F7', fov: 38, cam: VUE.pos, target: VUE.look,
    hemi: ['#FFF9EE', '#9E7D58', 1.05],
    sun: { pos: [7, 15, 8], color: '#FFF4DC', intensity: 2.3, area: 9, far: 40 },
    fill: 0.45, exposure: 1.04
  })
  if (!c.alive()) { stage.dispose(); return null }
  const T = stage.T
  const pl = await plateau(stage, T)
  if (!c.alive()) { stage.dispose(); return null }
  const tt = tetes(cascade)
  pl.poser(cascade, tt)
  return {
    stage, T, pl, c: cascade, tetes: tt, sale: false, hist: new Historique(), tool: 'tracer', bete: 'cow', motif: 'spirale', pinceau: 'arc',
    spin: { rot: 0, vRot: 0 }, phase: 'make',
    ch: null, note: 0, touchees: 0, sauts: [], dernierTac: 0, rel: null, figer: 0,
    mesure: { pas: 0, ms: 0, pire: 0 },
    ray: new T.Raycaster(), plan: new T.Plane(new T.Vector3(0, 1, 0), 0), ndc: new T.Vector2(), v: new T.Vector3()
  }
}

/** La table redessinée (et ses fanions) à la prochaine image : une fois par image au plus, même pendant un tracé rapide. */
const redessiner = (s: State) => { s.sale = true }
const redessinerTout = (s: State) => { s.sale = false; s.tetes = tetes(s.c); s.pl.poser(s.c, s.tetes) }

/* ---------- La vague ---------- */

/** Le « tac » du bois de la vague : il monte à mesure qu'elle avance (la musique de la chute). */
function tacVague(s: State, k: number) {
  const now = performance.now()
  if (now - s.dernierTac < 35) return
  s.dernierTac = now
  sfx('drop', { vol: 0.42, rate: 0.95 + 0.75 * Math.min(1, k / 40) + Math.random() * 0.06 })
}

/** Ce qui arrive : le « tac » du bois, la note d'une clochette, la bête qui saute et crie. */
function evenement(s: State, e: Evt) {
  if (e.t === 'tac') {
    tacVague(s, e.k)
    if (s.c.d[e.i]?.g) { const ac = getCtx(); if (ac) playNote('bell', noteClochette(s.note++), ac.currentTime, 1.1, 0.55) }
    return
  }
  s.touchees++
  s.sauts.push({ k: e.k, t: 0 })
  const b = s.c.a[e.k], v = b && CRY[b.k]
  if (v) cry(v, { vol: 0.8, max: 2 })
}

/** Les dominos là où la chute les met (ceux que la vague n'a pas encore atteints restent debout). */
const P3 = { x: 0, y: 0, z: 0 }, Q4 = { x: 0, y: 0, z: 0, w: 1 }
function copier(s: State, ch: Chute) {
  for (let i = 0; i < s.c.d.length; i++) {
    const t = ch.debut[i]
    if (t === null || t > ch.temps) continue
    ch.pose(i, P3, Q4)
    s.pl.bouger(i, P3, Q4)
  }
  s.pl.fin()
}

/** Doux au départ, un rien au-delà, puis posé (le domino qui se redresse). */
const easeOutBack = (u: number) => { const c1 = 1, c3 = c1 + 1; return 1 + c3 * (u - 1) ** 3 + c1 * (u - 1) ** 2 }

/** Le film à l'envers : chaque domino repart de sa pose vers sa place debout ; true quand c'est fini. */
function releve(s: State, dt: number): boolean {
  const r = s.rel
  if (!r) return true
  r.t += dt
  const T = s.T, p = new T.Vector3(), q = new T.Quaternion(), debout = new T.Quaternion(), y = new T.Vector3(0, 1, 0)
  s.c.d.forEach((d, i) => {
    const de = r.de[i]
    if (!de) return
    const e = easeOutBack(Math.max(0, Math.min(1, (r.t - r.delais[i]) / RELEVER_UN_S)))
    p.set(d.x, DOM.H / 2, d.z).sub(de.p).multiplyScalar(e).add(de.p)
    debout.setFromAxisAngle(y, -d.a)
    q.slerpQuaternions(de.q, debout, e)
    s.pl.bouger(i, p, q)
  })
  s.pl.fin()
  return r.t >= r.fin
}

/* ---------- Les icônes (celles de la maquette) ---------- */

const I = (b: string, sz = 34) => `<svg viewBox="0 0 48 48" width="${sz}" height="${sz}">${b}</svg>`
const ICO: Record<Outil | 'annuler' | 'arcenciel', string> = {
  tracer: I('<g transform="rotate(-18 24 26)"><rect x="6" y="20" width="5" height="15" rx="1.5" fill="#FF6B81"/><rect x="15" y="20" width="5" height="15" rx="1.5" fill="#FFD43B"/><rect x="24" y="20" width="5" height="15" rx="1.5" fill="#5EC97B"/><rect x="33" y="20" width="5" height="15" rx="1.5" fill="#4FB8E7"/></g><path d="M38 40c-2-6-6-8-6-12a3 3 0 0 1 6 0v3l1-6a3 3 0 0 1 6 1l-1 9c0 3-2 5-4 5z" fill="#FFE2C8" stroke="#45362A" stroke-width="2" stroke-linejoin="round"/>'),
  animal: I('<ellipse cx="24" cy="27" rx="13" ry="12" fill="#FFFFFF" stroke="#45362A" stroke-width="2.5"/><ellipse cx="24" cy="33" rx="9" ry="6" fill="#F7B6C2" stroke="#45362A" stroke-width="2"/><circle cx="20.5" cy="33" r="1.4" fill="#45362A"/><circle cx="27.5" cy="33" r="1.4" fill="#45362A"/><circle cx="19" cy="23" r="2" fill="#45362A"/><circle cx="29" cy="23" r="2" fill="#45362A"/><path d="M12 18c-4-1-6 1-6 3 3 1 5 0 7-1M36 18c4-1 6 1 6 3-3 1-5 0-7-1" fill="#45362A"/><path d="M16 14l-2-5M32 14l2-5" stroke="#E9D5A6" stroke-width="4" stroke-linecap="round"/><path d="M27 17a5 4 0 1 0 7 4" fill="#45362A"/>'),
  motifs: I('<path d="M24 24m0 0a2 2 0 0 1 4 0a6 6 0 0 1-10 3a10 10 0 0 1 15-12a14 14 0 0 1-3 20a18 18 0 0 1-22-6" fill="none" stroke="#B197FC" stroke-width="4.5" stroke-linecap="round"/>'),
  gomme: I('<path d="M9 31 26 12a3 3 0 0 1 4 0l9 9a3 3 0 0 1 0 4L24 41H16z" fill="#FF9EB5" stroke="#45362A" stroke-width="2.4" stroke-linejoin="round"/><path d="M9 31l9 10" stroke="#45362A" stroke-width="2.4"/><path d="M17 23l10 10" stroke="#45362A" stroke-width="2.4"/><path d="M24 41h16" stroke="#45362A" stroke-width="2.4" stroke-linecap="round"/>'),
  annuler: I('<path d="M18 14 8 23l10 9" fill="none" stroke="#45362A" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M9 23h18c7 0 12 4.5 12 10s-4.5 9-11 9h-5" fill="none" stroke="#45362A" stroke-width="4.5" stroke-linecap="round"/>'),
  arcenciel: I('<path d="M7 34a17 17 0 0 1 34 0" fill="none" stroke="#FF6B81" stroke-width="5"/><path d="M12 34a12 12 0 0 1 24 0" fill="none" stroke="#FFD43B" stroke-width="5"/><path d="M17 34a7 7 0 0 1 14 0" fill="none" stroke="#4FB8E7" stroke-width="5"/>', 32)
}
const POUSSER = I('<rect x="25" y="9" width="8" height="28" rx="2" fill="#fff" transform="rotate(18 29 37)"/><path d="M6 27h9l3-4c1.5-2 4.5-1 4 1.5l-1 3h4a2.5 2.5 0 0 1 0 5h-1a2.5 2.5 0 0 1-1 4.5h-2a2.4 2.4 0 0 1-2 3.5H8z" fill="#FFE2C8" stroke="#2F6B3F" stroke-width="2" stroke-linejoin="round"/>', 52)
const RELEVER = I('<path d="M37 26a13 13 0 1 1-4-10" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M36 8v10H26" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><rect x="21" y="18" width="6" height="15" rx="1.5" fill="#FFD43B"/>', 52)
/** Un motif dessiné d'après son vrai chemin (le haut de l'écran vers -z), en petits dominos de couleur. */
function motifIcone(m: Motif): string {
  const ls = tracerMotif(m), all = ls.flat()
  const r = Math.max(...all.map(p => Math.max(Math.abs(p.x), Math.abs(p.z))))
  const k = 19 / r
  const traits = ls.map(l => `<path d="${l.map((p, i) => `${i ? 'L' : 'M'}${(24 + p.x * k).toFixed(1)} ${(24 + p.z * k).toFixed(1)}`).join('')}" fill="none" stroke="#45362A" stroke-width="5.4" stroke-linecap="round" stroke-linejoin="round"/>`).join('')
  const dessus = ls.map((l, j) => `<path d="${l.map((p, i) => `${i ? 'L' : 'M'}${(24 + p.x * k).toFixed(1)} ${(24 + p.z * k).toFixed(1)}`).join('')}" fill="none" stroke="${COULEURS[(j * 2 + 4) % COULEURS.length]}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="2.6 1.6"/>`).join('')
  return I(traits + dessus, 40)
}

const outilHtml = (t: Outil) =>
  `<span class="tool-item"><button class="sn-tool dm-tool${t === 'tracer' ? ' sel' : ''}" id="${OUTIL_ID[t]}" data-outil="${t}" aria-label="${OUTIL_NOM[t]}">${ICO[t]}</button><i class="tool-cap">${OUTIL_NOM[t]}</i></span>`

/* ---------- Le jeu ---------- */

export const dominos: GameDef = {
  id: 'dominos', name: 'La Cascade de Dominos', icon: '🁢', sq: 'sq-mint', cat: 'creatif', noTier: true,
  subtitle: 'Trace, pousse, regarde tout tomber',
  // La main : choisir sa table ; pousser (la table neuve est prête) ; relever ; tracer sur la table
  // vide ; après une vague, un toucher sur un domino (la clochette), tant qu'elle n'en a pas fait
  hand: (root): HandMove | null => {
    if (root.querySelector('.dm-wrap[data-who=""]')) return { choose: visible(root, '.dm-card') }
    const s = me
    if (!s) return null
    if (s.phase === 'fin') return { tap: visible(root, '#dmGo')[0] }
    if (s.phase !== 'make') return null
    if (!s.c.d.length && s.tool === 'tracer') return { trace: [[-3, 1], [-1, 1.6], [1, 1], [2.5, 0.4]].map(([x, z]) => aEcran(s, x, 0, z)) }
    if (s.c.d.length >= 5 && !poussee) return { tap: visible(root, '#dmGo')[0] }
    if (poussee && !clochee && s.tool === 'tracer') {
      const i = s.c.d.findIndex((d, k) => k >= 2 && !d.g)
      const d = s.c.d[i]
      if (d) return { tap: aEcran(s, d.x, DOM.H / 2, d.z) }
    }
    return null
  },
  mount(c) {
    let dead = false
    poussee = false
    clochee = false
    c.root.innerHTML = `
      <div class="arena g3-arena dm-wrap" id="dmWrap" data-who="" data-phase="make" data-tiroir="0" data-vide="1">
        ${whoCards('dm')}
        <div class="dm-tools">
          ${OUTILS.map(outilHtml).join('')}
          <span class="tool-item"><button class="sn-tool dm-tool dm-annuler" id="dmAnnuler" aria-label="Annuler">${ICO.annuler}</button><i class="tool-cap">Annuler</i></span>
        </div>
        ${meButton('dmMe', 'dm-me', 'Changer')}
        ${trashButton('dmReset', 'dm-reset', 'Tout effacer')}
        <div class="dm-tiroir" id="dmTiroir"></div>
        <span class="tool-item dm-big"><button class="sn-tool dm-go" id="dmGo" aria-label="Pousser">${POUSSER}</button><i class="tool-cap">Pousser</i></span>
        <div class="dm-pal" id="dmPal">
          <button class="dm-c dm-arc sel" data-c="arc" aria-label="Arc-en-ciel">${ICO.arcenciel}</button>
          <span class="dm-sep"></span>
          ${COULEURS.map((col, i) => `<button class="dm-c" data-c="${i}" style="background:${col}" aria-label="Couleur"></button>`).join('')}
        </div>
      </div>`
    const arena = c.root.querySelector<HTMLElement>('#dmWrap')!
    const pal = c.root.querySelector<HTMLElement>('#dmPal')!
    preloadSfx(['drop', 'pluck', 'whoosh', 'select', 'confirm', 'switch', 'click'])
    preloadCries(ANIMAUX.map(k => CRY[k]).filter((v): v is AnimalVoice => !!v))

    // Les portraits des dix bêtes (rendus une fois, gardés sur le disque)
    let portraits: Record<string, string> = {}
    critterPortraits([...ANIMAUX], 120).then(u => { portraits = u; if (!dead) montreTiroir() }).catch(() => { /* les noms restent */ })
    const motifIcones: Record<Motif, string> = { spirale: motifIcone('spirale'), coeur: motifIcone('coeur'), vague: motifIcone('vague') }
    const opt = (attrs: string, icon: string, cap: string, sel: boolean) =>
      `<span class="tool-item"><button class="sn-tool dm-opt${sel ? ' sel' : ''}" ${attrs} aria-label="${cap}">${icon}</button><i class="tool-cap">${cap}</i></span>`
    const montreTiroir = () => {
      const s = me, t = c.root.querySelector<HTMLElement>('#dmTiroir')!
      if (!s) { t.innerHTML = ''; arena.setAttribute('data-tiroir', '0'); return }
      if (s.tool === 'animal') t.innerHTML = ANIMAUX.map(k => opt(`data-bete="${k}"`, portraitImg(portraits[k], 120), BETE_NOM[k], s.bete === k)).join('')
      else if (s.tool === 'motifs') t.innerHTML = MOTIFS.map(m => opt(`data-motif="${m}"`, motifIcones[m], MOTIF_NOM[m], s.motif === m)).join('')
      else t.innerHTML = ''
      arena.setAttribute('data-tiroir', t.innerHTML ? '1' : '0')
    }
    const setOutil = (t: Outil) => {
      const s = me
      if (!s) return
      s.tool = t
      c.root.querySelectorAll<HTMLElement>('.dm-tool[data-outil]').forEach(b => b.classList.toggle('sel', b.dataset.outil === t))
      montreTiroir()
      handNow()
    }
    const setPinceau = (p: Pinceau) => {
      const s = me
      if (!s) return
      s.pinceau = p
      pal.querySelectorAll<HTMLElement>('.dm-c').forEach(b => b.classList.toggle('sel', b.dataset.c === String(p)))
    }
    /** Au plafond : la palette se grise un instant (sans chiffre). */
    const plein = () => {
      if (pal.classList.contains('plein')) return
      pal.classList.add('plein')
      sfx('click', { vol: 0.3, rate: 0.7 })
      c.after(600, () => pal.classList.remove('plein'))
    }
    // La cascade de départ, telle quelle (jugée par son contenu), ne se garde pas : la table reste vide
    const save = (s: State) => box.save(who, () => ecrire(aGarder(s.c)))

    /* ---------- Pousser, la fin, Relever ---------- */
    const go = c.root.querySelector<HTMLElement>('#dmGo')!
    // Pousser devient Relever au même endroit : le second toucher d'un double toucher n'y compte pas
    const calme = calm()
    const setPhase = (s: State, ph: State['phase']) => {
      s.phase = ph
      arena.setAttribute('data-phase', ph)
      const rel = ph !== 'make'
      if (go.classList.contains('dm-rel') !== rel) calme.mark()
      go.classList.toggle('dm-go', !rel)
      go.classList.toggle('dm-rel', rel)
      go.classList.remove('pulse')
      go.innerHTML = rel ? RELEVER : POUSSER
      go.setAttribute('aria-label', rel ? 'Relever' : 'Pousser')
      go.nextElementSibling!.textContent = rel ? 'Relever' : 'Pousser'
      handNow()
    }
    /** Chaque tête de ligne bascule dans le sens de sa ligne, en même temps : la vague va jusqu'au bout. */
    const pousser = (s: State) => {
      if (s.phase !== 'make' || !s.c.d.length) return
      trash.disarm()
      clore(s)
      if (s.sale) redessinerTout(s)
      s.ch = chute(s.c)
      poussee = true
      s.note = 0; s.touchees = 0; s.sauts = []
      s.mesure = { pas: 0, ms: 0, pire: 0 }
      setPhase(s, 'chute')
      sfx('whoosh', { vol: 0.4, rate: 1.1 })
    }
    /** Tout est couché : la fête — les confettis, les clochettes en arpège, chaque bête fait un bond. */
    const finir = (s: State) => {
      setPhase(s, 'fin')
      go.classList.add('pulse')
      if (s.c.d.length < 3) return
      confetti()
      sfx('confirm', { vol: 0.5 })
      const ac = getCtx()
      if (ac) [72, 76, 79, 84, 88].forEach((n, k) => playNote('bell', n, ac.currentTime + 0.1 + k * 0.11, 1.4, 0.5))
      s.c.a.forEach((_, k) => { if (!s.sauts.some(j => j.k === k)) s.sauts.push({ k, t: -0.12 * k }) })
    }
    /** Le film à l'envers, vite (pendant la vague aussi : elle s'arrête). */
    const relever = (s: State) => {
      const ch = s.ch
      if (!ch || (s.phase !== 'chute' && s.phase !== 'fin')) return
      const T = s.T, delais = delaisRelever(ch.debut.map(t => t !== null && t <= ch.temps ? t : null))
      s.rel = {
        t: 0, delais, fin: Math.max(0, ...delais) + RELEVER_UN_S,
        de: s.c.d.map((_, i) => { ch.pose(i, P3, Q4); return { p: new T.Vector3(P3.x, P3.y, P3.z), q: new T.Quaternion(Q4.x, Q4.y, Q4.z, Q4.w) } })
      }
      setPhase(s, 'relever')
      sfx('whoosh', { vol: 0.5, rate: 1.4 })
    }
    /** Un geste a changé la cascade : l'état d'avant est gardé (Annuler), la table redessinée, la création gardée. */
    const fait = (s: State, avant: Cascade) => { s.hist.avant(avant); redessiner(s); save(s) }
    /** Le geste en cours, interrompu (Pousser, Changer, la maison touchés d'un second doigt) : ce
        qu'il a semé est gardé, et Annuler le défait. */
    const clore = (s: State) => {
      const g = geste
      geste = null
      if (g?.change) fait(s, g.avant)
    }

    // La poubelle : deux touchers, la table redevient vide (ne s'annule pas)
    const trash = twoTaps(c.root.querySelector<HTMLElement>('#dmReset')!, c, () => {
      const s = me
      if (!s) return
      geste = null
      s.c.d = []; s.c.a = []
      s.hist.vider()
      redessinerTout(s)
      sfx('whoosh', { vol: 0.6, rate: 0.7 })
      save(s)
      box.effacer(who)
    })

    /* Les deux cartes : la photo de la table de chacune, la dernière bordée */
    const showCards = () => paintCards(arena, box, BADGE.dominos || '')
    showCards()
    let hideLoader = () => { /* les cartes d'abord */ }
    let starting = false
    const choose = async (w: Who) => {
      if (me || starting) return
      starting = true
      who = w
      box.setLast(w)
      arena.setAttribute('data-who', w)
      paintMe(c.root, 'dmMe', w)
      sfx('confirm', { vol: 0.5 })
      hideLoader = loader(arena, 'dominos')
      // Une table vide s'ouvre sur la cascade de départ, prête à pousser (elle n'est pas une création)
      const lu = lire(box.read(w))
      const s = await build(c, arena, estVide(lu) ? depart() : lu).catch(e => { console.error(e); return null })
      starting = false
      hideLoader()
      if (!s || dead) { if (s) s.stage.dispose(); else if (!dead) c.toast("La 3D n'est pas disponible ici"); return }
      me = s
      setPhase(s, 'make')
      setOutil('tracer')
      setPinceau('arc')
      s.stage.start(dt => { if (me === s) frame(s, dt) })
    }
    /** On quitte sa table (pour l'autre, ou pour sortir) : gardée debout, photographiée. */
    const leave = (s: State) => {
      // Quittée en pleine chute : la photo et la sauvegarde sont la cascade debout ; un tracé en
      // cours est gardé. La cascade de départ telle quelle ne se garde pas : la table reste vide,
      // sa grande photo ne part pas en ligne ; la petite de la carte la montre (c'est elle qu'on retrouve)
      clore(s)
      s.ch = null; s.rel = null; s.sauts = []
      redessinerTout(s)
      save(s)
      box.flush()
      box.snap(s.stage, who, { vide: estDepart(s.c) || estVide(s.c) })
      pts.clear()
      me = null
      try { s.stage.dispose() } catch { /* déjà démonté */ }
    }

    const frame = (s: State, dt: number) => {
      if (!pts.values().some(f => f.kind === 'tourner')) coast(s.spin, dt, 0.08)
      s.pl.groupe.rotation.y = s.spin.rot
      if (s.sale && s.phase === 'make') redessinerTout(s)
      const ch = s.ch
      if (ch && s.phase === 'chute') {
        const t0 = performance.now()
        const evts = ch.avance(dt)
        copier(s, ch)
        const ms = performance.now() - t0
        s.mesure.pas++; s.mesure.ms += ms; s.mesure.pire = Math.max(s.mesure.pire, ms)
        for (const e of evts) evenement(s, e)
        if (s.figer && s.c.d.filter((_, i) => ch.tombe(i)).length >= s.figer) { s.figer = 0; s.stage.timeScale = 0 }
        if (ch.fini()) finir(s)
      }
      if (s.phase === 'relever' && releve(s, dt)) {
        s.rel = null; s.ch = null
        redessinerTout(s)
        setPhase(s, 'make')
      }
      for (const j of s.sauts) { j.t += dt; if (j.t >= 0) s.pl.sauter(j.k, j.t / SAUT_S) }
      if (s.sauts.length) s.sauts = s.sauts.filter(j => j.t < SAUT_S)
      s.pl.anime(dt)
      const vide = s.c.d.length ? '0' : '1'
      if (arena.dataset.vide !== vide) arena.dataset.vide = vide
    }

    const onClick = (e: MouseEvent) => {
      const t = e.target as HTMLElement
      const card = t.closest<HTMLElement>('.dm-card')
      if (card?.dataset.who) { choose(card.dataset.who as Who); return }
      const s = me
      if (!s) return
      if (t.closest('#dmGo')) { if (calme.quiet()) return; if (s.phase === 'make') pousser(s); else relever(s); return }
      if (s.phase !== 'make') return
      if (!t.closest('#dmReset')) trash.disarm()
      if (t.closest('#dmMe')) {
        leave(s)
        arena.setAttribute('data-who', '')
        montreTiroir()
        showCards()
        sfx('select', { vol: 0.4 })
        return
      }
      if (t.closest('#dmReset')) { trash.tap(); return }
      if (t.closest('#dmAnnuler')) {
        if (geste) return
        if (s.hist.annuler(s.c)) { redessinerTout(s); save(s); sfx('switch', { vol: 0.5 }) }
        return
      }
      const tb = t.closest<HTMLElement>('.dm-tool[data-outil]')
      if (tb?.dataset.outil) { setOutil(tb.dataset.outil as Outil); sfx('select', { vol: 0.5 }); return }
      const col = t.closest<HTMLElement>('.dm-c')
      if (col?.dataset.c) { setPinceau(col.dataset.c === 'arc' ? 'arc' : Number(col.dataset.c)); sfx('select', { vol: 0.4 }); return }
      const o = t.closest<HTMLElement>('.dm-opt')
      if (!o) return
      if (o.dataset.bete) { s.bete = o.dataset.bete as Animal; const v = CRY[s.bete]; if (v) cry(v, { vol: 0.5, max: 1.2, solo: true }) }
      if (o.dataset.motif) { s.motif = o.dataset.motif as Motif; sfx('select', { vol: 0.4 }) }
      montreTiroir()
      handNow()
    }
    c.root.addEventListener('click', onClick)

    /* Les doigts : un doigt seul applique l'outil ; un second doigt fait
       tourner la table (les deux) ; le doigt qui reste après deux ne fait rien.
       Pendant la vague et après, un doigt seul tourne la table. */
    const pts = new Fingers<{ kind: 'outil' | 'tourner' }>()
    /** L'angle d'un pixel glissé : un demi-écran de large fait un radian. */
    const parPx = () => me ? perWidth(me.stage.renderer.domElement, 160, 0.5)() : 1 / 640
    const spin = new Spinner({ max: 3, perPx: parPx })
    let geste: Geste | null = null
    let angle: number | null = null

    const gomme = (s: State, g: Geste, cx: number, cy: number) => {
      // Frottée sur le corps des dominos : le plan à mi-hauteur
      const p = surTable(s, cx, cy, DOM.H / 2)
      if (!p || !gommer(s.c, p.x, p.z)) return
      g.change = true
      redessiner(s)
      frotte()
    }
    /** Un toucher sur un domino : il devient clochette (son « ding ») ou le redevient pas. */
    const sonner = (s: State, i: number, avant: Cascade) => {
      const d = s.c.d[i]
      if (!d || !clochette(s.c, d.x, d.z)) return
      fait(s, avant)
      clochee = true
      const ac = getCtx()
      if (d.g) { if (ac) playNote('bell', noteClochette(s.c.d.slice(0, i).filter(q => q.g).length), ac.currentTime, 1.1, 0.55) }
      else sfx('drop', { vol: 0.4, rate: 0.8 })
      handNow()
    }
    const onDown = (e: PointerEvent) => {
      const s = me
      if (!s || e.target !== s.stage.renderer.domElement) return
      if (s.phase !== 'make') {
        pts.down(e, { kind: 'tourner' })
        spin.start(s.spin)
        angle = pts.pair()?.ang ?? null
        return
      }
      pts.down(e, { kind: 'outil' })
      spin.start(s.spin)
      if (pts.size >= 2) {
        // Un second doigt : on tourne. Un tracé tout juste commencé voulait tourner : il est défait
        if (geste) {
          const g = geste
          geste = null
          if (g.change) {
            if (e.timeStamp - g.t0 < TROP_TOT_MS) { s.c.d = g.avant.d; s.c.a = g.avant.a; redessiner(s) }
            else fait(s, g.avant)
          }
        }
        for (const f of pts.values()) f.kind = 'tourner'
        angle = pts.pair()?.ang ?? null
        return
      }
      if (s.tool === 'tracer') {
        const p = surTable(s, e.clientX, e.clientY)
        if (p) geste = { pid: e.pointerId, kind: 'tracer', avant: copie(s.c), t0: e.timeStamp, tr: new Traceur(s.c, p.x, p.z, s.pinceau), change: false, sur: dominoSous(s, e.clientX, e.clientY) }
      } else if (s.tool === 'gomme') {
        geste = { pid: e.pointerId, kind: 'gomme', avant: copie(s.c), t0: e.timeStamp, tr: null, change: false, sur: -1 }
        gomme(s, geste, e.clientX, e.clientY)
      }
    }
    const onMove = (e: PointerEvent) => {
      const s = me, m = s ? pts.move(e) : null
      if (!s || !m) return
      const { f, dx } = m
      if (f.kind === 'tourner') {
        const pr = pts.pair()
        if (!pr) { if (s.phase !== 'make') spin.turn(s.spin, dx); else spin.hold(s.spin); return }
        // Le milieu des deux doigts qui glisse, et les deux doigts qui tournent l'un autour de l'autre
        const tw = angle === null ? 0 : turned(pr.ang, angle)
        angle = pr.ang
        spin.turn(s.spin, dx / 2 - tw / parPx())
        return
      }
      if (f.multi || !geste || geste.pid !== e.pointerId || s.phase !== 'make') return
      if (geste.kind === 'gomme') { gomme(s, geste, e.clientX, e.clientY); return }
      const p = surTable(s, e.clientX, e.clientY)
      if (!p || !geste.tr) return
      const n = geste.tr.move(p.x, p.z)
      if (n) { geste.change = true; redessiner(s); tac(n) }
      else if (s.c.d.length >= MAX_DOMINOS && f.moved > TOUCHER_PX) plein()
    }
    const onUp = (e: PointerEvent) => {
      const s = me, f = pts.up(e)
      if (pts.size < 2) angle = null
      if (!s || !f) return
      if (f.kind === 'tourner') { if (pts.size) spin.hold(s.spin); else spin.release(s.spin); return }
      if (s.phase !== 'make') return
      const tap = e.type !== 'pointercancel' && estToucher(f, e)
      const g = geste && geste.pid === e.pointerId ? geste : null
      if (g) {
        geste = null
        // Un toucher posé sur un domino : sa clochette (un domino semé par le tremblement du doigt est retiré)
        if (g.tr && tap && !f.multi && g.sur >= 0) {
          if (g.change) { const av = copie(g.avant); s.c.d = av.d; s.c.a = av.a }
          sonner(s, g.sur, g.avant)
          redessiner(s)
          return
        }
        if (g.tr && e.type !== 'pointercancel') {
          if (g.tr.fin(tap, faceCamera(s))) { g.change = true; tac() }
          else if (tap && s.c.d.length >= MAX_DOMINOS) plein()
        }
        if (g.change) fait(s, g.avant)
        return
      }
      if (f.multi || !tap) return
      // Un toucher : la bête, le motif
      const avant = copie(s.c)
      const p = surTable(s, e.clientX, e.clientY, 0, TABLE_R + 0.5)
      if (!p) return
      if (s.tool === 'animal') {
        if (!poserBete(s.c, s.bete, p.x, p.z, -s.spin.rot)) { sfx('click', { vol: 0.3, rate: 0.7 }); return }
        fait(s, avant)
        const v = CRY[s.bete]
        if (v) cry(v, { vol: 0.6, max: 1.6, solo: true })
      } else if (s.tool === 'motifs') {
        if (s.c.d.length >= MAX_DOMINOS) { plein(); return }
        if (!poserMotif(s.c, s.motif, p.x, p.z, s.spin.rot, s.pinceau)) return
        fait(s, avant)
        for (let k = 0; k < 4; k++) sfx('drop', { vol: 0.3, rate: 1.2 + k * 0.15, delay: k * 0.06 })
        if (s.c.d.length >= MAX_DOMINOS) plein()
      }
    }
    c.root.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)

    // Crochet pour les bots de test (scripts/play.mjs) — inerte en prod
    if ((window as unknown as { __BOT?: boolean }).__BOT) {
      ;(window as unknown as { __dm: unknown }).__dm = {
        get cards() { return arena.getAttribute('data-who') === '' },
        get who() { return me ? who : null },
        get ready() { return !!me && me.phase === 'make' },
        get phase() { return me?.phase },
        get tool() { return me?.tool },
        get n() { return me?.c.d.length ?? 0 },
        get betes() { return me?.c.a.length ?? 0 },
        get cloches() { return me?.c.d.filter(d => d.g).length ?? 0 },
        /** Les têtes de ligne (les fanions) ; la cascade de départ, pas encore touchée. */
        get tetes() { return me ? tetes(me.c).length : 0 },
        get neuve() { return !!me && estDepart(me.c) },
        /** La caméra (elle ne bouge jamais d'elle-même) ; l'angle de la table. */
        get cam() { const p = me?.stage.camera.position; return p ? [p.x, p.y, p.z].map(v => v.toFixed(3)).join(',') : null },
        get rot() { return me?.spin.rot ?? 0 },
        /** Un point de la table (x, z en mètres, repère de la table) à l'écran. */
        pt(x: number, z: number) { return me ? aEcran(me, x, 0, z) : null },
        /** Le milieu du domino i à l'écran (là où un doigt le touche). */
        dom(i: number) { const s = me, d = s?.c.d[i]; return s && d ? aEcran(s, d.x, DOM.H / 2, d.z) : null },
        /** Le haut du domino i à l'écran (le bouton de sa cloche, pour une clochette). */
        haut(i: number) { const s = me, d = s?.c.d[i]; return s && d ? aEcran(s, d.x, (d.g ? HAUT_CLOCHE : DOM.H) - 0.04, d.z) : null },
        /** Les dominos couchés (pendant la chute et à la fin). */
        get tombes() { const s = me, ch = s?.ch; return s && ch ? s.c.d.filter((_, i) => ch.tombe(i)).length : 0 },
        /** Les dominos que la vague a atteints (penchés, couchés, ou appuyés contre une bête). */
        get atteints() { const s = me, ch = s?.ch; return s && ch ? ch.debut.filter(t => t !== null && t <= ch.temps).length : 0 },
        get touchees() { return me?.touchees ?? 0 },
        /** L'image de l'affiche est figée. */
        get fige() { return !!me && me.stage.timeScale === 0 },
        /** La mesure de la chute depuis la dernière poussée : les images, le temps moyen et le pire (ms) de la chute dans une image. */
        get mesure() { const m = me?.mesure; return m ? { pas: m.pas, moyen: m.pas ? m.ms / m.pas : 0, pire: m.pire } : null },
        /** L'affiche : le serpentin de la maquette (une clochette sur neuf, la vache au bout), poussé, figé à mi-course. */
        demo() {
          const s = me
          if (!s || s.phase !== 'make') return
          const T = s.T
          const ETAPES: [number, number][] = [[-4.9, 3.0], [-2.6, 4.3], [-0.2, 3.3], [1.2, 1.4], [0.2, -0.4], [-2.2, -0.6], [-3.8, -2.2], [-2.2, -4.2], [0.8, -4.4], [3.2, -3.2], [4.4, -1.0], [4.5, 1.2]]
          const chemin = new T.CatmullRomCurve3(ETAPES.map(([x, z]) => new T.Vector3(x, 0, z)), false, 'centripetal').getSpacedPoints(1600)
          s.c.d = []; s.c.a = []
          const tr = new Traceur(s.c, chemin[0].x, chemin[0].z, 'arc', { neuf: true })
          for (const p of chemin.slice(1)) tr.move(p.x, p.z)
          tr.fin(false, 0)
          s.c.d.forEach((d, i) => { d.g = i > 0 && i % 9 === 0 })
          const f = s.c.d[s.c.d.length - 1]
          if (f) poserBete(s.c, 'cow', f.x + Math.cos(f.a) * 1.55, f.z + Math.sin(f.a) * 1.55, 0.35)
          s.hist.vider()
          redessinerTout(s)
          s.figer = Math.ceil(s.c.d.length * 0.55)
          pousser(s)
        },
        /** La table pleine pour la mesure : 200 dominos en spirale (le test du coût), poussés (ou pas : `pousse` faux). */
        charge(pousse = true) {
          const s = me
          if (!s || s.phase !== 'make') return
          s.c.d = []; s.c.a = []
          const chemin: { x: number; z: number }[] = []
          for (let th = 0; ; th += 0.01) { const r = 5.5 - 0.9 * th / (2 * Math.PI); if (r < 1) break; chemin.push({ x: r * Math.cos(th), z: r * Math.sin(th) }) }
          const tr = new Traceur(s.c, chemin[0].x, chemin[0].z, 'arc', { neuf: true })
          for (const p of chemin.slice(1)) tr.move(p.x, p.z)
          tr.fin(false, 0)
          s.hist.vider()
          redessinerTout(s)
          if (pousse) pousser(s)
        },
        speed(k: number) { if (me) me.stage.timeScale = k }
      }
    }

    return () => {
      if (dead) return
      dead = true
      c.root.removeEventListener('click', onClick)
      c.root.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      if (me) leave(me)
      hideLoader()
    }
  }
}
