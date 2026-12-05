/* @version 2026-12-05 20:53 */
import type { GameDef, GameContext } from '../core/types'
import { createStage, fixedStep, loader, loadPhysics, type Stage, type T3 } from '../core/three3d'
import { toScreen } from '../core/scene3d'
import { sfx, preloadSfx, cry, preloadCries, CRY, type AnimalVoice } from '../core/sfx'
import { mine, whoCards, paintCards, meButton, paintMe, trashButton, twoTaps, calm, type Who } from '../core/mine'
import { BADGE } from '../core/badges'
import { visible, handNow, type HandMove } from '../core/hand'
import { Fingers, Spinner, perWidth, coast, turned, type Spin } from '../core/touchcam'
import { critterPortraits, portraitImg } from '../core/portraits'
import { impact, force } from '../core/impact'
import { playNote } from '../core/music'
import { getCtx } from '../core/audio'
import { confetti } from '../core/fx'
import {
  ANIMAUX, COULEURS, DOM, MAX_DOMINOS, MOTIFS, RELEVER_UN_S, TABLE_R, Historique, Traceur, clochette, delaisRelever, ecrire, estVide,
  gommer, lire, noteClochette, poserBete, poserMotif, premier, tracerMotif, type Animal, type Cascade, type Motif, type Pinceau
} from '../core/dominos'
import { chute, PHYS, type Chute, type Evt } from '../core/dominosphys'
import { plateau, type Plateau } from '../core/dominos3d'

/* 🁢 LA CASCADE DE DOMINOS (5/12, choisie par le père « telle que sur les
   maquettes ») — une grande table ronde en bois dans le pré. On trace au
   doigt des lignes de dominos (un tous les 0,45 m, la couleur de la
   palette, l'arc-en-ciel par défaut), on change un domino en clochette
   d'or, on pose les bêtes de la ferme, des motifs (spirale, cœur, vague),
   on gomme, on annule ; deux doigts tournent la table. Pousser fait
   tomber le premier (le fanion vert) : la vraie physique (cannon-es), sans
   aucune aide. Une table par fille (`core/mine.ts`) ; Créer : aucune note,
   aucun chiffre. La logique est dans `core/dominos.ts` (testée), la chute
   dans `core/dominosphys.ts` (testée dans Node), la scène dans
   `core/dominos3d.ts`. */

type Outil = 'tracer' | 'cloche' | 'animal' | 'motifs' | 'gomme'
const OUTILS: Outil[] = ['tracer', 'cloche', 'animal', 'motifs', 'gomme']
const OUTIL_ID: Record<Outil, string> = { tracer: 'dmTracer', cloche: 'dmCloche', animal: 'dmAnimal', motifs: 'dmMotifs', gomme: 'dmGomme' }
const OUTIL_NOM: Record<Outil, string> = { tracer: 'Tracer', cloche: 'Clochette', animal: 'Animal', motifs: 'Motifs', gomme: 'Gomme' }
const BETE_NOM: Record<Animal, string> = {
  cow: 'Vache', pig: 'Cochon', hen: 'Poule', duck: 'Canard', sheep: 'Mouton',
  dog: 'Chien', rooster: 'Coq', goat: 'Chèvre', horse: 'Cheval', cat: 'Chat'
}
const MOTIF_NOM: Record<Motif, string> = { spirale: 'Spirale', coeur: 'Cœur', vague: 'Vague' }
/** Un toucher : le doigt a bougé de moins que ça (px). */
const TOUCHER_PX = 12
/** Un second doigt arrivé si tôt après le premier défait son tracé (il voulait tourner). */
const TROP_TOT_MS = 250
/** Un toucher à moins de ça (px) du premier domino le pousse (avec Tracer). */
const SUR_LE_PREMIER_PX = 40
/** Le bond d'une bête bousculée (s). */
const SAUT_S = 0.6
/** La vue de construction : toute la table, d'en haut. */
const VUE = { pos: [0, 12.2, 11.4] as [number, number, number], look: [0, 0, 0] as [number, number, number] }

/* ---------- La sauvegarde : une table par fille ---------- */
const box = mine('dominos', { delay: 600 })
let who: Who = 'jade'

/* ---------- L'état d'une partie ---------- */

/** Le geste d'un doigt seul : un tracé ou un frottement de gomme, défait d'un coup par Annuler. */
interface Geste { pid: number; kind: 'tracer' | 'gomme'; avant: Cascade; t0: number; tr: Traceur | null; change: boolean }

interface State {
  stage: Stage
  T: T3
  pl: Plateau
  c: Cascade
  hist: Historique
  tool: Outil
  bete: Animal
  motif: Motif
  pinceau: Pinceau
  spin: Spin
  phase: 'make' | 'chute' | 'fin' | 'relever'
  C: typeof import('cannon-es')
  /** La chute en cours (de Pousser à la fin de Relever). */
  ch: Chute | null
  step: ReturnType<typeof fixedStep>
  /** La note de la prochaine clochette, les bêtes touchées, leurs bonds en cours. */
  note: number
  touchees: number
  sauts: { k: number; t: number }[]
  /** Le sens de la vague (l'angle du dernier domino tombé, repère de la table). */
  sens: number
  dernierTac: number
  /** Le film à l'envers : depuis quand, quand chacun repart, d'où. */
  rel: { t: number; delais: number[]; de: { p: import('three').Vector3; q: import('three').Quaternion }[]; fin: number } | null
  /** La caméra (lissée) : où elle est, ce qu'elle regarde. */
  vue: { pos: import('three').Vector3; look: import('three').Vector3 }
  /** L'affiche : l'image se fige quand tant de dominos sont tombés (0 : jamais). */
  figer: number
  /** La mesure (sous les bots) : les pas de physique, leur total et le pire (ms). */
  mesure: { pas: number; ms: number; pire: number }
  ray: import('three').Raycaster
  plan: import('three').Plane
  ndc: import('three').Vector2
  v: import('three').Vector3
}

let me: State | null = null
/** Poussée au moins une fois depuis l'ouverture (la main ne montre plus Pousser). */
let poussee = false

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
/** Le domino touché, visé sur son corps (pas à son pied) : le plus proche du doigt à l'écran, ou -1. */
function dominoSous(s: State, cx: number, cy: number): number {
  const o = aEcran(s, 0, DOM.H / 2, 0), e = aEcran(s, 1, DOM.H / 2, 0)
  let best = -1, bd = Math.max(22, 0.42 * Math.hypot(e.x - o.x, e.y - o.y))
  s.c.d.forEach((d, i) => {
    const q = aEcran(s, d.x, DOM.H / 2, d.z), k = Math.hypot(q.x - cx, q.y - cy)
    if (k < bd) { bd = k; best = i }
  })
  return best
}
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
    sky: '#BFE6F7', fov: 38, cam: [0, 12.2, 11.4], target: [0, 0, 0],
    hemi: ['#FFF9EE', '#9E7D58', 1.05],
    sun: { pos: [7, 15, 8], color: '#FFF4DC', intensity: 2.3, area: 9, far: 40 },
    fill: 0.45, exposure: 1.04
  })
  if (!c.alive()) { stage.dispose(); return null }
  const T = stage.T
  const [, C] = await loadPhysics()
  const pl = await plateau(stage, T)
  if (!c.alive()) { stage.dispose(); return null }
  pl.poser(cascade)
  return {
    stage, T, pl, c: cascade, hist: new Historique(), tool: 'tracer', bete: 'cow', motif: 'spirale', pinceau: 'arc',
    spin: { rot: 0, vRot: 0 }, phase: 'make',
    C, ch: null, step: fixedStep(PHYS.PAS_S, 8), note: 0, touchees: 0, sauts: [], sens: 0, dernierTac: 0, rel: null, figer: 0,
    mesure: { pas: 0, ms: 0, pire: 0 },
    vue: { pos: new T.Vector3(...VUE.pos), look: new T.Vector3(...VUE.look) },
    ray: new T.Raycaster(), plan: new T.Plane(new T.Vector3(0, 1, 0), 0), ndc: new T.Vector2(), v: new T.Vector3()
  }
}

/* ---------- La vague ---------- */

/** Ce qui arrive pendant un pas : le « tac » du bois, la note d'une clochette, la bête qui saute et crie. */
function evenement(s: State, e: Evt) {
  if (e.t === 'chute') {
    const d = s.c.d[e.i]
    if (d) s.sens = d.a
    const now = performance.now()
    if (now - s.dernierTac >= 30) {
      s.dernierTac = now
      impact(Math.max(0.15, force(e.v) * 0.75), { matter: 'bois', noShake: true })
    }
    if (d?.g) { const ac = getCtx(); if (ac) playNote('bell', noteClochette(s.note++), ac.currentTime, 0.8, 0.35) }
    return
  }
  s.touchees++
  s.sauts.push({ k: e.k, t: 0 })
  const b = s.c.a[e.k], v = b && CRY[b.k]
  if (v) cry(v, { vol: 0.8, max: 2 })
}

/** Les dominos là où la physique les met. */
function copier(s: State, ch: Chute) {
  ch.corps.forEach((b, i) => s.pl.bouger(i, b.position, b.quaternion))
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

/** La caméra : sur la table pour construire ; pendant la vague, de côté et un peu derrière son front (la maquette). */
function camera(s: State, dt: number) {
  const T = s.T, cam = s.stage.camera
  const pos = new T.Vector3(...VUE.pos), look = new T.Vector3(...VUE.look)
  const f = s.phase === 'chute' ? s.ch?.front() : null
  if (f) {
    s.pl.groupe.updateMatrixWorld()
    const w = s.pl.groupe.localToWorld(new T.Vector3(f.x, 0, f.z))
    // Le sens de la vague dans le monde (la table a tourné)
    const a = s.sens - s.spin.rot, dx = Math.cos(a), dz = Math.sin(a)
    // De côté, du côté où la caméra est déjà (elle ne passe pas d'un bord à l'autre)
    let px = -dz, pz = dx
    if (px * (cam.position.x - w.x) + pz * (cam.position.z - w.z) < 0) { px = -px; pz = -pz }
    pos.set(w.x - dx * 2.2 + px * 3.6, 4.4, w.z - dz * 2.2 + pz * 3.6)
    look.set(w.x + dx * 0.6, 0.2, w.z + dz * 0.6)
  }
  const k = 1 - Math.exp(-3 * dt)
  s.vue.pos.lerp(pos, k)
  s.vue.look.lerp(look, k)
  cam.position.copy(s.vue.pos)
  cam.lookAt(s.vue.look)
}

/* ---------- Les icônes (celles de la maquette) ---------- */

const I = (b: string, sz = 34) => `<svg viewBox="0 0 48 48" width="${sz}" height="${sz}">${b}</svg>`
const ICO: Record<Outil | 'annuler' | 'arcenciel', string> = {
  tracer: I('<g transform="rotate(-18 24 26)"><rect x="6" y="20" width="5" height="15" rx="1.5" fill="#FF6B81"/><rect x="15" y="20" width="5" height="15" rx="1.5" fill="#FFD43B"/><rect x="24" y="20" width="5" height="15" rx="1.5" fill="#5EC97B"/><rect x="33" y="20" width="5" height="15" rx="1.5" fill="#4FB8E7"/></g><path d="M38 40c-2-6-6-8-6-12a3 3 0 0 1 6 0v3l1-6a3 3 0 0 1 6 1l-1 9c0 3-2 5-4 5z" fill="#FFE2C8" stroke="#45362A" stroke-width="2" stroke-linejoin="round"/>'),
  cloche: I('<path d="M24 7c-7 0-11 6-11 13v8l-4 6h30l-4-6v-8c0-7-4-13-11-13z" fill="#FFD43B" stroke="#C98A10" stroke-width="2.5" stroke-linejoin="round"/><circle cx="24" cy="38" r="4" fill="#C98A10"/><path d="M8 14a8 8 0 0 1 3-6M40 14a8 8 0 0 0-3-6" stroke="#45362A" stroke-width="2.6" stroke-linecap="round" fill="none"/>'),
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
  // La main : choisir sa table ; tracer une ligne sur la table vide ; pousser ; relever
  hand: (root): HandMove | null => {
    if (root.querySelector('.dm-wrap[data-who=""]')) return { choose: visible(root, '.dm-card') }
    const s = me
    if (!s) return null
    if (s.phase === 'fin') return { tap: visible(root, '#dmGo')[0] }
    if (s.phase !== 'make') return null
    if (!s.c.d.length && s.tool === 'tracer') return { trace: [[-3, 1], [-1, 1.6], [1, 1], [2.5, 0.4]].map(([x, z]) => aEcran(s, x, 0, z)) }
    if (s.c.d.length >= 5 && !poussee) return { tap: visible(root, '#dmGo')[0] }
    return null
  },
  mount(c) {
    let dead = false
    poussee = false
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
    const save = (s: State) => box.save(who, () => ecrire(s.c))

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
    /** Le premier domino bascule dans le sens de sa ligne : la vraie physique, sans aide. */
    const pousser = (s: State) => {
      const p = premier(s.c)
      if (s.phase !== 'make' || p < 0) return
      trash.disarm()
      geste = null
      s.ch = chute(s.C, s.c)
      s.ch.pousser(p)
      poussee = true
      s.step = fixedStep(PHYS.PAS_S, 8)
      s.note = 0; s.touchees = 0; s.sauts = []; s.sens = s.c.d[p].a
      s.mesure = { pas: 0, ms: 0, pire: 0 }
      setPhase(s, 'chute')
      sfx('whoosh', { vol: 0.4, rate: 1.1 })
    }
    /** Plus rien ne bascule : la physique s'arrête, la caméra remonte ; tout est tombé : la fête. */
    const finir = (s: State) => {
      setPhase(s, 'fin')
      go.classList.add('pulse')
      if (s.ch?.toutTombe()) { confetti(); sfx('confirm', { vol: 0.5 }) }
    }
    /** Le film à l'envers (pendant la vague aussi : elle s'arrête). */
    const relever = (s: State) => {
      const ch = s.ch
      if (!ch || (s.phase !== 'chute' && s.phase !== 'fin')) return
      const T = s.T, delais = delaisRelever(ch.chute)
      s.rel = {
        t: 0, delais, fin: Math.max(0, ...delais) + RELEVER_UN_S,
        de: ch.corps.map(b => ({ p: new T.Vector3(b.position.x, b.position.y, b.position.z), q: new T.Quaternion(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w) }))
      }
      setPhase(s, 'relever')
      sfx('whoosh', { vol: 0.5, rate: 1.4 })
    }
    /** Un geste a changé la cascade : l'état d'avant est gardé (Annuler), la table redessinée, la création gardée. */
    const fait = (s: State, avant: Cascade) => { s.hist.avant(avant); s.pl.poser(s.c); save(s) }

    // La poubelle : deux touchers, la table redevient vide (ne s'annule pas)
    const trash = twoTaps(c.root.querySelector<HTMLElement>('#dmReset')!, c, () => {
      const s = me
      if (!s) return
      s.c.d = []; s.c.a = []
      s.hist.vider()
      s.pl.poser(s.c)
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
      const s = await build(c, arena, lire(box.read(w))).catch(e => { console.error(e); return null })
      starting = false
      hideLoader()
      if (!s || dead) { if (s) s.stage.dispose(); else if (!dead) c.toast('La 3D n\'est pas disponible ici'); return }
      me = s
      setPhase(s, 'make')
      setOutil('tracer')
      setPinceau('arc')
      s.stage.start(dt => { if (me === s) frame(s, dt) })
    }
    /** On quitte sa table (pour l'autre, ou pour sortir) : gardée debout, photographiée. */
    const leave = (s: State) => {
      // Quittée en pleine chute : la photo et la sauvegarde sont la cascade debout, vue d'en haut
      s.ch = null; s.rel = null; s.sauts = []
      s.pl.poser(s.c)
      s.stage.camera.position.set(...VUE.pos)
      s.stage.camera.lookAt(...VUE.look)
      save(s)
      box.flush()
      box.snap(s.stage, who, { vide: estVide(s.c) })
      pts.clear()
      geste = null
      me = null
      try { s.stage.dispose() } catch { /* déjà démonté */ }
    }

    const frame = (s: State, dt: number) => {
      if (!pts.values().some(f => f.kind === 'tourner')) coast(s.spin, dt, 0.08)
      s.pl.groupe.rotation.y = s.spin.rot
      const ch = s.ch
      if (ch && s.phase === 'chute') {
        s.step(dt, () => {
          const t0 = performance.now()
          const evts = ch.pas()
          const ms = performance.now() - t0
          s.mesure.pas++; s.mesure.ms += ms; s.mesure.pire = Math.max(s.mesure.pire, ms)
          for (const e of evts) evenement(s, e)
        })
        copier(s, ch)
        if (s.figer && s.c.d.filter((_, i) => ch.tombe(i)).length >= s.figer) { s.figer = 0; s.stage.timeScale = 0 }
        if (ch.calme()) finir(s)
      }
      if (s.phase === 'relever' && releve(s, dt)) {
        s.rel = null; s.ch = null
        s.pl.poser(s.c)
        setPhase(s, 'make')
      }
      for (const j of s.sauts) { j.t += dt; s.pl.sauter(j.k, j.t / SAUT_S) }
      if (s.sauts.length) s.sauts = s.sauts.filter(j => j.t < SAUT_S)
      camera(s, dt)
      s.pl.anime(dt)
      const vide = premier(s.c) < 0 ? '1' : '0'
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
        if (s.hist.annuler(s.c)) { s.pl.poser(s.c); save(s); sfx('switch', { vol: 0.5 }) }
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
       tourner la table (les deux) ; le doigt qui reste après deux ne fait rien. */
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
      s.pl.poser(s.c)
      frotte()
    }
    const onDown = (e: PointerEvent) => {
      const s = me
      if (!s || e.target !== s.stage.renderer.domElement || s.phase !== 'make') return
      pts.down(e, { kind: 'outil' })
      spin.start(s.spin)
      if (pts.size >= 2) {
        // Un second doigt : on tourne. Un tracé tout juste commencé voulait tourner : il est défait
        if (geste) {
          const g = geste
          geste = null
          if (g.change) {
            if (e.timeStamp - g.t0 < TROP_TOT_MS) { s.c.d = g.avant.d; s.c.a = g.avant.a; s.pl.poser(s.c) }
            else fait(s, g.avant)
          }
        }
        for (const f of pts.values()) f.kind = 'tourner'
        angle = pts.pair()?.ang ?? null
        return
      }
      if (s.tool === 'tracer') {
        const p = surTable(s, e.clientX, e.clientY)
        if (p) geste = { pid: e.pointerId, kind: 'tracer', avant: copie(s.c), t0: e.timeStamp, tr: new Traceur(s.c, p.x, p.z, s.pinceau), change: false }
      } else if (s.tool === 'gomme') {
        geste = { pid: e.pointerId, kind: 'gomme', avant: copie(s.c), t0: e.timeStamp, tr: null, change: false }
        gomme(s, geste, e.clientX, e.clientY)
      }
    }
    const onMove = (e: PointerEvent) => {
      const s = me, m = s ? pts.move(e) : null
      if (!s || !m) return
      const { f, dx } = m
      if (f.kind === 'tourner') {
        const pr = pts.pair()
        if (!pr) { spin.hold(s.spin); return }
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
      if (n) { geste.change = true; s.pl.poser(s.c); tac(n) }
      else if (s.c.d.length >= MAX_DOMINOS && f.moved > TOUCHER_PX) plein()
    }
    const onUp = (e: PointerEvent) => {
      const s = me, f = pts.up(e)
      if (pts.size < 2) angle = null
      if (!s || !f) return
      if (f.kind === 'tourner') { if (pts.size) spin.hold(s.spin); else spin.release(s.spin); return }
      if (s.phase !== 'make') return
      const g = geste && geste.pid === e.pointerId ? geste : null
      if (g) {
        geste = null
        if (g.tr && !g.change && f.moved < TOUCHER_PX && e.type !== 'pointercancel') {
          const p = premier(s.c)
          const q = p >= 0 ? aEcran(s, s.c.d[p].x, DOM.H / 2, s.c.d[p].z) : null
          if (q && Math.hypot(q.x - e.clientX, q.y - e.clientY) < SUR_LE_PREMIER_PX) { pousser(s); return }
        }
        if (g.tr && e.type !== 'pointercancel') {
          const tap = f.moved < TOUCHER_PX
          if (g.tr.fin(tap, faceCamera(s))) { g.change = true; tac() }
          else if (tap && s.c.d.length >= MAX_DOMINOS) plein()
        }
        if (g.change) fait(s, g.avant)
        return
      }
      if (f.multi || e.type === 'pointercancel' || f.moved >= TOUCHER_PX) return
      // Un toucher : la clochette, la bête, le motif
      const avant = copie(s.c)
      if (s.tool === 'cloche') {
        const i = dominoSous(s, e.clientX, e.clientY)
        if (i < 0 || !clochette(s.c, s.c.d[i].x, s.c.d[i].z)) return
        fait(s, avant)
        sfx('pluck', { vol: 0.55, rate: s.c.d[i].g ? 1.5 : 1 })
        return
      }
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
        get premier() { const s = me; if (!s) return null; const i = premier(s.c); return i < 0 ? null : { x: s.c.d[i].x, z: s.c.d[i].z } },
        /** Un point de la table (x, z en mètres, repère de la table) à l'écran. */
        pt(x: number, z: number) { return me ? aEcran(me, x, 0, z) : null },
        /** Le milieu du domino i à l'écran (là où un doigt le touche). */
        dom(i: number) { const s = me, d = s?.c.d[i]; return s && d ? aEcran(s, d.x, DOM.H / 2, d.z) : null },
        /** Les dominos couchés (pendant la chute et à la fin). */
        get tombes() { const s = me, ch = s?.ch; return s && ch ? s.c.d.filter((_, i) => ch.tombe(i)).length : 0 },
        get touchees() { return me?.touchees ?? 0 },
        /** L'image de l'affiche est figée. */
        get fige() { return !!me && me.stage.timeScale === 0 },
        /** La mesure des pas de physique depuis la dernière poussée : combien, la moyenne et le pire (ms). */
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
          s.pl.poser(s.c)
          s.figer = Math.ceil(s.c.d.length * 0.55)
          pousser(s)
        },
        /** La table pleine pour la mesure : 200 dominos en spirale (le test de la physique), poussés. */
        charge() {
          const s = me
          if (!s || s.phase !== 'make') return
          s.c.d = []; s.c.a = []
          const chemin: { x: number; z: number }[] = []
          for (let th = 0; ; th += 0.01) { const r = 5.5 - 0.9 * th / (2 * Math.PI); if (r < 1) break; chemin.push({ x: r * Math.cos(th), z: r * Math.sin(th) }) }
          const tr = new Traceur(s.c, chemin[0].x, chemin[0].z, 'arc', { neuf: true })
          for (const p of chemin.slice(1)) tr.move(p.x, p.z)
          tr.fin(false, 0)
          s.hist.vider()
          s.pl.poser(s.c)
          pousser(s)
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
