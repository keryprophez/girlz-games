/* @version 2026-12-04 17:55 */
import type { GameContext, GameDef } from '../core/types'
import { loader } from '../core/three3d'
import { sfx, preloadSfx } from '../core/sfx'
import { isSoundOn } from '../core/audio'
import { shutUp } from '../core/voice'
import { setPaused } from '../core/session'
import { visible, handNow, type HandMove } from '../core/hand'
import { WHO, girl, whoOf, trashButton, twoTaps, calm, type Who } from '../core/mine'
import { BARRE_D, creerBoites, NUAGE_D, type Boites } from '../core/boites3d'
import { coffreIDB, coffreMemoire, type Coffre } from '../core/courrierdb'
import { coffreEnLigne } from '../core/courrierenligne'
import { drapeau, boite, brouillon, neuve, aPoster, raccourci, apresEnvoi, garder, reposer, souvenirs, aLire, type Lettre, type Prefs } from '../core/courrier'
import { chargerPortraits, ecrire, encodages, lire, aplatir, sauvegardes } from './courrier-feuille'
import { taire } from '../core/vocal'
import { envoyer, ouvrirEnveloppe, type Envoi } from './courrier-envoi'
import { prendreDemande, surArrivee, surDemande } from '../core/facteur'

/* ✉️ LE COURRIER (Créer, conception du 25/11, `docs/superpowers/specs/`) —
   Joyce et Jade s'écrivent pour de vrai, chacune son tour, sur la tablette.

   L'ouverture : la ferme, leurs deux boîtes aux lettres, deux plaques à leur
   prénom. Une boîte touchée (ou sa plaque) : la caméra s'approche, c'est chez
   elle — sa boîte (le drapeau levé : une lettre attend), « Écrire »,
   « Souvenirs ». « Changer » ramène aux deux boîtes.

   La feuille (`courrier-feuille.ts`), l'envoi et l'ouverture d'une enveloppe
   (`courrier-envoi.ts`) sont des écrans pleins par-dessus la ferme figée.
   Pas d'écran de fin (comme la Ferme à construire) : on sort par la maison.
   Les lettres sont en ligne (`core/courrierenligne.ts`, 26/11). Le facteur
   (`core/facteur.ts`, 2/12) : une lettre postée sur un autre appareil lève le
   drapeau sans qu'on touche la boîte, et sa carte touchée amène ici, chez la
   destinataire (ou chez elle tout de suite si le Courrier est déjà ouvert). */

/** Un écran plein (la feuille, l'envoi, la lecture, les souvenirs). */
export interface Ecran {
  nom: string
  fermer(): void
  main?(): HandMove | null
  /** Le geste attendu maintenant (le nom que `geste` retiendra une fois réussi). */
  etape?(): string | null
}
/** Ce que chaque écran reçoit. */
export interface Contexte { c: GameContext; coffre: Coffre; qui: Who }

const QUI = 'ferme:courrier:qui'
const I = (b: string, s = 60) => `<svg viewBox="0 0 48 48" width="${s}" height="${s}" aria-hidden="true">${b}</svg>`
export const ICONE = {
  ecrire: I('<rect x="8" y="6" width="28" height="36" rx="3" fill="#FFFDF8" stroke="#D9C9AE" stroke-width="2"/><path d="M14 16h16M14 23h16M14 30h9" stroke="#4FB8E7" stroke-width="3" stroke-linecap="round"/><path d="M27 35l3-8 11-11 5 5-11 11z" fill="#FF7B6B"/><path d="M27 35l3-8 5 5z" fill="#F2D1A0"/>'),
  souvenirs: I('<path d="M6 20c0-8 4-12 10-12h16c6 0 10 4 10 12v3H6z" fill="#B97F3F"/><rect x="6" y="22" width="36" height="19" rx="3" fill="#8B5E3C"/><rect x="6" y="21" width="36" height="4" fill="#6E4526"/><rect x="20" y="19" width="8" height="11" rx="2" fill="#FFC533"/><circle cx="24" cy="24" r="2" fill="#6E4526"/>'),
  retour: I('<path d="M20 10L6 24l14 14" fill="none" stroke="#45362A" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 24h24c6 0 10 4 10 10" fill="none" stroke="#45362A" stroke-width="5.5" stroke-linecap="round"/>', 34),
  ecouter: I('<path d="M6 18v12h8l10 8V10l-10 8z" fill="#45362A"/><path d="M31 17a10 10 0 0 1 0 14M36 12a17 17 0 0 1 0 24" fill="none" stroke="#45362A" stroke-width="4" stroke-linecap="round"/>', 40),
  repondre: I('<path d="M20 8L5 22l15 14v-9c10 0 17 3 22 10-1-13-8-21-22-21z" fill="#fff"/>', 40),
  garder: I('<path d="M6 20c0-8 4-12 10-12h16c6 0 10 4 10 12v3H6z" fill="#B97F3F"/><rect x="6" y="22" width="36" height="19" rx="3" fill="#8B5E3C"/><rect x="20" y="19" width="8" height="11" rx="2" fill="#FFC533"/>', 40),
  nuage: I(`<path d="${NUAGE_D}" fill="#fff" stroke="#9FB3C8" stroke-width="2.5"/><path d="${BARRE_D}" stroke="#fff" stroke-width="9" stroke-linecap="round"/><path d="${BARRE_D}" stroke="#E8574C" stroke-width="5" stroke-linecap="round"/>`)
}

interface Jeu {
  c: GameContext
  wrap: HTMLElement
  coffre: Coffre
  boites: Boites | null
  lettres: Lettre[]
  qui: Who | null
  ecran: Ecran | null
  /** Une animation de la boîte en cours : les touchers attendent. */
  occupe: boolean
  /** Ce qu'on retient de chacune : ses envois (le raccourci), sa dernière enveloppe, ses gestes réussis. */
  prefs: Partial<Record<Who, Prefs>>
  /** La main par fille : regarde si un geste nouveau pour elle attend (appelé souvent, et tout de suite après un changement). */
  guetter(): void
  /** Les lettres gardées pendant la partie : une liste relue entre-temps est plus vieille qu'elles. */
  ecritures: number
}

/** Un geste réussi par elle : la main ne le lui montrera plus d'elle-même. */
function geste(j: Jeu, nom: string) {
  const w = j.qui, p = w && j.prefs[w]
  if (!w || !p || p.faits.includes(nom)) return
  p.faits.push(nom)
  void j.coffre.garderPrefs(w, p)
}
/** Le geste attendu là où elle est (chez elle : sa boîte, ou « Écrire »). */
const etapeDe = (j: Jeu): string | null => j.ecran ? j.ecran.etape?.() ?? null : j.qui ? (drapeau(j.lettres, j.qui) ? 'boite' : 'feuille') : null
let jeu: Jeu | null = null

const lireQui = (): Who | null => { try { const v = localStorage.getItem(QUI); return v === 'jade' || v === 'joyce' ? v : null } catch { return null } }
const ecrireQui = (w: Who) => { try { localStorage.setItem(QUI, w) } catch { /* stockage refusé */ } }

/** Les drapeaux et les enveloppes qui dépassent, d'après les lettres ; sans réseau, le nuage barré. */
function peindreBoites(j: Jeu, net = false) {
  if (!j.boites) return
  const hors = j.coffre.horsLigne()
  for (const w of WHO) {
    const leve = !hors && drapeau(j.lettres, w.id), dedans = !hors && boite(j.lettres, w.id).length > 0
    j.boites.drapeau(w.id, leve, net)
    j.boites.lettre(w.id, dedans)
    j.boites.nuage(w.id, hors)
    if (!j.occupe) j.boites.porte(w.id, !leve && dedans ? 0.25 : 0)
  }
}

/** Le bas de l'écran et le bouton de gauche, selon l'endroit. */
function peindreBas(j: Jeu) {
  const bas = j.wrap.querySelector<HTMLElement>('.co-bas')!
  const ret = j.wrap.querySelector<HTMLElement>('.co-ret')!
  if (j.ecran) { bas.innerHTML = ''; ret.innerHTML = `<button class="sn-tool" id="coRet" aria-label="Retour">${ICONE.retour}</button><i class="tool-cap">Retour</i>`; return }
  if (!j.qui) {
    const last = lireQui()
    bas.className = 'co-bas duo'
    bas.innerHTML = WHO.map(w => `<button class="co-plaque${w.id === last ? ' last' : ''}" data-who="${w.id}" style="--c:${w.color}" aria-label="${w.name}">${girl(w.color, 54)}<b>${w.name}</b></button>`).join('')
    ret.innerHTML = ''
    return
  }
  bas.className = 'co-bas chez'
  bas.innerHTML = `<span class="tool-item"><button class="sn-tool co-gros" id="coEcrire" aria-label="Écrire">${ICONE.ecrire}</button><i class="tool-cap">Écrire</i></span>
    <span class="tool-item"><button class="sn-tool co-gros" id="coSouv" aria-label="Souvenirs">${ICONE.souvenirs}</button><i class="tool-cap">Souvenirs</i></span>`
  ret.innerHTML = `<button class="sn-tool" id="coRet" aria-label="Changer">${girl(whoOf(j.qui).color)}</button><i class="tool-cap">${whoOf(j.qui).name}</i>`
}

function accueil(j: Jeu) {
  j.qui = null
  j.boites?.vue('duo')
  peindreBoites(j)
  peindreBas(j)
}

function chez(j: Jeu, w: Who) {
  j.qui = w
  ecrireQui(w)
  void relire(j)
  if (!j.prefs[w]) void j.coffre.prefs(w).then(p => { if (!j.prefs[w]) j.prefs[w] = p; j.guetter() })
  else j.guetter()
  sfx('select', { vol: 0.5 })
  j.boites?.vue(w)
  peindreBas(j)
}

/** Un écran plein par-dessus la ferme figée. */
function ouvrirEcran(j: Jeu, fabrique: (hote: HTMLElement) => Ecran) {
  j.ecran?.fermer()
  j.boites?.figer(true)
  j.ecran = fabrique(j.wrap.querySelector<HTMLElement>('.co-ecran')!)
  peindreBas(j)
  j.guetter()
}
function fermerEcran(j: Jeu) {
  j.ecran?.fermer()
  j.ecran = null
  j.boites?.figer(false)
  peindreBas(j)
}
/** Une lettre gardée (brouillon, cachetée, postée…) : la liste suit. */
function retenir(j: Jeu, l: Lettre) {
  j.ecritures++
  const i = j.lettres.findIndex(x => x.id === l.id)
  if (i >= 0) j.lettres[i] = l
  else j.lettres.push(l)
  peindreBoites(j)
}

/** La liste relue (en entrant chez l'une ou l'autre, en touchant sa boîte : une lettre postée sur un
    autre appareil) ; oubliée si une lettre a été gardée entre-temps (elle est plus récente). */
async function relire(j: Jeu) {
  await sauvegardes()
  const n = j.ecritures
  const ls = await j.coffre.lettres()
  if (jeu !== j || !j.c.alive() || j.ecritures !== n) return
  j.lettres = ls
  peindreBoites(j)
  j.guetter()
}

/** Une lettre prête à montrer, ses fichiers arrivés (le coffre en ligne les apporte à la demande).
    null : un brouillon dont le dessin ou une voix n'est pas venu, ou le jeu refermé. */
async function prete(j: Jeu, l: Lettre): Promise<Lettre | null> {
  const x = await j.coffre.completer(l)
  if (jeu !== j || !j.c.alive() || !x) return null
  if (x !== l) retenir(j, x)
  return x
}
const attendre = (j: Jeu, ms: number) => new Promise<void>(r => { j.c.after(ms, r) })

/** « Écrire » : une enveloppe cachetée attend d'être postée ; sinon son brouillon, ou une feuille neuve.
    Les sauvegardes en vol (la feuille qu'on vient de quitter) passent d'abord. */
async function ecrireLettre(j: Jeu, depuis?: Lettre) {
  const w = j.qui
  if (!w || j.occupe) return
  sfx('select', { vol: 0.5 })
  j.occupe = true
  await sauvegardes()
  const attend = depuis ? null : aPoster(j.lettres, w)
  const l = jeu === j && j.qui === w && !j.ecran ? await prete(j, attend ?? depuis ?? brouillon(j.lettres, w) ?? neuve(w, Date.now())) : null
  if (jeu !== j) return
  j.occupe = false
  if (j.qui !== w || j.ecran) return
  // Un brouillon dont le dessin n'a pas pu venir ne s'ouvre pas : la sauvegarde suivante l'effacerait
  if (!l) { sfx('error', { vol: 0.4 }); return }
  geste(j, 'feuille')
  if (attend) { void lancerEnvoi(j, l); return }
  ouvrirEcran(j, hote => ecrire(hote, { c: j.c, coffre: j.coffre, qui: w }, l, {
    garde: x => retenir(j, x),
    geste: n => geste(j, n),
    envoyer: x => void lancerEnvoi(j, x)
  }))
}

/** La cérémonie, du pli (ou de là où elle s'était arrêtée) à la boîte de sa sœur. */
async function lancerEnvoi(j: Jeu, l: Lettre) {
  const w = j.qui, b = j.boites
  if (!w || !b) return
  const prefs = j.prefs[w] ?? (j.prefs[w] = await j.coffre.prefs(w))
  if (jeu !== j || j.qui !== w) return
  ouvrirEcran(j, hote => envoyer(hote, { c: j.c, coffre: j.coffre, qui: w }, l, {
    boites: b,
    raccourci: raccourci(prefs),
    geste: n => geste(j, n),
    garde: x => retenir(j, x),
    fini: x => {
      const p = apresEnvoi(j.prefs[w] ?? prefs, x.env!)
      j.prefs[w] = p
      void j.coffre.garderPrefs(w, p)
      fermerEcran(j)
      chez(j, w)
    }
  }))
}

/** Sa boîte touchée : la porte s'ouvre pendant que la liste est relue ; la plus ancienne lettre
    fermée vient (la cérémonie), ou la première ouverte (droit à la lecture). Vide, ou sans réseau :
    la boîte se secoue, la porte se referme. */
function toucherBoite(j: Jeu, w: Who) {
  const b = j.boites
  if (!b || j.occupe) return
  j.occupe = true
  b.porte(w, 1)
  sfx('creak', { vol: 0.5 })
  void (async () => {
    await Promise.all([relire(j), attendre(j, 650)])
    const l0 = jeu === j && !j.coffre.horsLigne() ? boite(j.lettres, w)[0] : undefined
    const l = l0 ? await prete(j, l0) : null
    if (jeu !== j || !j.c.alive()) return
    if (!l) {
      b.secouer(w)
      j.c.after(450, () => {
        if (jeu !== j) return
        b.porte(w, 0)
        sfx('metal', { vol: 0.4 })
        j.occupe = false
      })
      return
    }
    geste(j, 'boite')
    j.occupe = false
    if (l.etat === 'ouverte') { lecture(j, l); return }
    ouvrirEcran(j, hote => ouvrirEnveloppe(hote, { c: j.c, coffre: j.coffre, qui: w }, l, {
      geste: n => geste(j, n),
      garde: x => retenir(j, x),
      fini: x => lecture(j, x)
    }))
  })()
}

/** Une lettre lue : Écouter, Répondre, Garder, la poubelle. Quittée autrement, une lettre
    ouverte retourne au fond de la boîte (porte entrouverte). Des Souvenirs : pas de « Garder ». */
function lecture(j: Jeu, l0: Lettre) {
  const w = j.qui
  if (!w) return
  let l = l0
  ouvrirEcran(j, hote => {
    hote.innerHTML = `<div class="co-lec"><div class="co-lec-f"></div><div class="co-lec-d">
      <span class="tool-item"><button class="sn-tool co-gros" id="coEcoute" aria-label="Écouter">${ICONE.ecouter}</button><i class="tool-cap">Écouter</i></span>
      <span class="tool-item"><button class="sn-tool co-gros go" id="coRepond" aria-label="Répondre">${ICONE.repondre}</button><i class="tool-cap">Répondre</i></span>
      ${l.etat === 'ouverte' ? `<span class="tool-item"><button class="sn-tool co-gros" id="coGarde" aria-label="Garder">${ICONE.garder}</button><i class="tool-cap">Garder</i></span>` : ''}
      ${trashButton('coJette', 'co-jette', 'Jeter')}</div></div>`
    const q = <E extends HTMLElement = HTMLElement>(s: string) => hote.querySelector<E>(s)
    const finLire = lire(q('.co-lec-f')!, l, { dire: t => j.c.say(t) })
    const texte = aLire(l)
    const ecoute = q('#coEcoute')!, lec = q('.co-lec')!
    const peindreEcoute = () => {
      ecoute.classList.toggle('eteint', !texte)
      ecoute.classList.toggle('barre', !isSoundOn())
      lec.classList.toggle('muet', !isSoundOn())
    }
    peindreEcoute()
    const minuteur = j.c.every(500, peindreEcoute)
    ecoute.onclick = () => { if (!texte || !isSoundOn()) return; taire(); j.c.say(texte) }
    let fini = false
    const ranger = async (versSouvenirs: boolean) => {
      if (fini) return
      fini = true
      taire(); shutUp()
      if (l.etat === 'ouverte') {
        const x = versSouvenirs ? garder(l) : reposer(l, Date.now())
        if (await j.coffre.garderLettre(x)) { l = x; retenir(j, x) }
      }
    }
    const repondre = q('#coRepond')!
    repondre.onclick = async () => { sfx('select', { vol: 0.5 }); await ranger(true); fermerEcran(j); void ecrireLettre(j) }
    const g = q('#coGarde')
    if (g) g.onclick = async () => { sfx('drop', { vol: 0.5 }); await ranger(true); fermerEcran(j) }
    const jeter = twoTaps(q('#coJette')!, j.c, async () => {
      fini = true
      taire(); shutUp()
      sfx('whoosh', { vol: 0.6, rate: 0.7 })
      if (await j.coffre.jeterLettre(l.id)) { j.lettres = j.lettres.filter(x => x.id !== l.id); peindreBoites(j) }
      fermerEcran(j)
    })
    q('#coJette')!.onclick = () => jeter.tap()
    return {
      nom: 'lecture',
      fermer() { j.c.cancel(minuteur); jeter.disarm(); void ranger(false); finLire(); hote.innerHTML = '' },
      main: () => ({ choose: [...hote.querySelectorAll<HTMLElement>('.co-obj-voix, .co-obj-creation, #coGarde, #coRepond')].slice(0, 3) })
    }
  })
}

/** Les Souvenirs : ses lettres gardées, la plus récente d'abord ; les vignettes viennent en arrivant à l'écran. */
function souvenirsDe(j: Jeu) {
  const w = j.qui
  if (!w) return
  sfx('select', { vol: 0.5 })
  const ls = souvenirs(j.lettres, w)
  ouvrirEcran(j, hote => {
    // Vide et sans réseau : le nuage barré, pas un coffre vide
    const vide = j.coffre.horsLigne() ? ICONE.nuage : ICONE.souvenirs
    hote.innerHTML = `<div class="co-sou">${ls.map((_, i) => `<button class="co-sou-l" data-i="${i}" style="--r:${(i * 37 % 7) - 3}deg" aria-label="Lettre"></button>`).join('')}${ls.length ? '' : `<div class="co-sou-v">${vide}</div>`}</div>`
    const vues = new IntersectionObserver(es => {
      for (const e of es) {
        if (!e.isIntersecting) continue
        const b = e.target as HTMLElement
        vues.unobserve(b)
        void prete(j, ls[+b.dataset.i!]).then(x => (x ? aplatir(x, 480) : null)).then(u => { if (u) b.style.backgroundImage = `url(${u})` })
      }
    })
    hote.querySelectorAll<HTMLElement>('.co-sou-l').forEach(b => {
      vues.observe(b)
      b.onclick = () => void prete(j, ls[+b.dataset.i!]).then(x => { if (x && j.ecran?.nom === 'souvenirs') lecture(j, x) })
    })
    return { nom: 'souvenirs', fermer() { vues.disconnect(); hote.innerHTML = '' }, main: () => null }
  })
}

export const courrier: GameDef = {
  id: 'courrier', name: 'Le Courrier', icon: '✉️', sq: 'sq-peach', cat: 'creatif', noTier: true, music: 'meadow',
  subtitle: 'Écris une lettre à ta sœur et poste-la dans sa boîte',
  hand: (root): HandMove | null => {
    const j = jeu
    if (!j?.boites || j.occupe) return null
    if (j.ecran) return j.ecran.main?.() ?? null
    if (!j.qui) return { choose: visible(root, '.co-plaque') }
    if (drapeau(j.lettres, j.qui)) return { tap: j.boites.fente(j.qui) }
    return { choose: visible(root, '#coEcrire') }
  },
  mount(c) {
    c.root.innerHTML = `<div class="arena g3-arena co-wrap" id="coWrap">
      <div class="co-3d"></div><div class="co-ecran"></div>
      <div class="co-bas"></div><span class="tool-item co-ret"></span></div>`
    const wrap = c.root.querySelector<HTMLElement>('#coWrap')!
    // Les lettres sont en ligne (troisième exception de la règle 3) ; les bots jouent sur l'appareil,
    // sans Worker (`__COFFRE_EN_LIGNE` : les vérifications à deux appareils). Sous les bots,
    // `__co.echec = true` fait refuser les écritures (l'envoi ne doit rien annoncer)
    const fen = window as unknown as { __BOT?: boolean; __COFFRE_EN_LIGNE?: boolean }
    const base = coffreIDB(), bot = { echec: false, sorties: 0 }
    const coffre: Coffre = fen.__BOT && !fen.__COFFRE_EN_LIGNE
      ? {
          ...base,
          garderLettre: (l, o) => {
            // Les brouillons gardés « en sortant » (ceux qui partiraient en ligne)
            if (l.etat === 'brouillon' && !o?.ici) bot.sorties++
            return bot.echec ? Promise.resolve(false) : base.garderLettre(l, o)
          },
          garderPrefs: (w, p) => (bot.echec ? Promise.resolve(false) : base.garderPrefs(w, p))
        }
      : coffreEnLigne(base)
    // La main par fille : un geste qu'ELLE n'a jamais réussi, la main vient tout de suite (même si
    // sa sœur l'a déjà fait : la coquille ne retient qu'une première fois par jeu)
    let montre = ''
    const guetter = () => {
      const w = j.qui, p = w && j.prefs[w], nom = etapeDe(j)
      if (!w || !p || !nom || p.faits.includes(nom) || j.occupe) return
      const cle = `${w}:${nom}:${j.ecran?.nom ?? ''}`
      if (cle === montre) return
      montre = cle
      c.after(120, handNow)
    }
    const j: Jeu = { c, wrap, coffre, boites: null, lettres: [], qui: null, ecran: null, occupe: false, prefs: {}, guetter, ecritures: 0 }
    c.every(400, guetter)
    jeu = j
    preloadSfx(['select', 'creak', 'metal', 'click', 'bong', 'whoosh', 'cloth', 'drop', 'pluck', 'chop', 'confirm', 'error', 'tick', 'switch', 'glass'])
    // Le facteur : une lettre arrivée d'ailleurs lève le drapeau (pas pendant un écran plein ni une
    // animation de la boîte : elle sera relue en les quittant) ; sa carte touchée amène chez la destinataire.
    // La demande se prend dès l'ouverture : la ferme peut mettre longtemps à venir (réseau lent)
    let attente: Who | null = prendreDemande()
    const allerChez = (w: Who) => {
      if (!j.boites) { attente = w; return }
      if (j.ecran || j.occupe) return
      chez(j, w)
    }
    const offArrivee = surArrivee(() => { if (j.boites && !j.ecran && !j.occupe) void relire(j) })
    const offDemande = surDemande(allerChez)

    // L'attente compte aussi la liste en ligne, et la première fois les lettres de la tablette qui y
    // partent : 15 s ne suffiraient pas sur un réseau lent (« Chargement 3D bloqué », puis Oups)
    const finLoader = loader(wrap, 'courrier', 60_000)
    void (async () => {
      const [ls, b] = await Promise.all([sauvegardes().then(() => j.coffre.lettres()), creerBoites(wrap.querySelector<HTMLElement>('.co-3d')!).catch(e => { console.error(e); return null }), chargerPortraits().catch(() => { /* les animaux viendront sans image */ })])
      finLoader()
      if (jeu !== j || !c.alive()) { b?.dispose(); return }
      if (!b) { c.toast('La 3D n\'est pas disponible ici'); return }
      j.lettres = ls
      j.boites = b
      peindreBoites(j, true)
      accueil(j)
      const w = attente
      attente = null
      if (w) allerChez(w)
    })()

    let t0 = { x: 0, y: 0 }
    const surScene = (e: PointerEvent) => (e.target as HTMLElement).closest('.co-3d')
    const bas = (e: PointerEvent) => { if (surScene(e)) t0 = { x: e.clientX, y: e.clientY } }
    const haut = (e: PointerEvent) => {
      if (!surScene(e) || !j.boites || j.ecran || Math.hypot(e.clientX - t0.x, e.clientY - t0.y) > 14) return
      const w = j.boites.sous(e.clientX, e.clientY)
      if (!w) return
      if (!j.qui) chez(j, w)
      else if (w === j.qui) toucherBoite(j, w)
    }
    const calme = calm()
    const clic = (e: MouseEvent) => {
      if (j.occupe) return
      const t = e.target as HTMLElement
      const plaque = t.closest<HTMLElement>('.co-plaque')
      if (plaque && !j.ecran) { chez(j, plaque.dataset.who as Who); return }
      if (t.closest('#coRet')) {
        if (calme.quiet()) return
        calme.mark()
        sfx('click', { vol: 0.5 })
        if (j.ecran) {
          // Avant la cire, la lettre revient sur sa feuille ; après, elle attend cachetée (« Écrire » reprend)
          const e = j.ecran as Partial<Envoi>
          const l = e.avantCachet?.() ? brouillon(j.lettres, j.qui!) : null
          fermerEcran(j)
          if (l) void ecrireLettre(j, l)
          else if (j.qui) { chez(j, j.qui); peindreBoites(j) }
          return
        }
        accueil(j)
        return
      }
      if (t.closest('#coEcrire')) void ecrireLettre(j)
      if (t.closest('#coSouv')) souvenirsDe(j)
    }
    wrap.addEventListener('pointerdown', bas)
    wrap.addEventListener('pointerup', haut)
    wrap.addEventListener('click', clic)

    // Crochet pour les bots de test (scripts/play.mjs) — inerte en prod
    if ((window as unknown as { __BOT?: boolean }).__BOT) {
      ;(window as unknown as { __co: unknown }).__co = {
        get ready() { return !!j.boites },
        get qui() { return j.qui },
        get ecran() { return j.ecran?.nom ?? null },
        get vue() { return j.boites?.courante ?? null },
        get echec() { return bot.echec },
        get sorties() { return bot.sorties },
        get encodages() { return encodages },
        set echec(v: boolean) { bot.echec = v },
        pause: (v: boolean) => setPaused(v),
        /** L'affiche : l'enveloppe de Jade devant la boîte ouverte de Joyce (rien n'est gardé). */
        demo() {
          j.qui = 'jade'
          const l: Lettre = { ...neuve('jade', Date.now()), etat: 'cachetee', env: { couleur: '#F58FB8', cachet: 'coeur', timbre: 'animal:duck' } }
          ouvrirEcran(j, hote => envoyer(hote, { c, coffre: coffreMemoire(), qui: 'jade' }, l, { boites: j.boites!, raccourci: null, geste() {}, garde() {}, fini() {} }))
          wrap.querySelector<HTMLElement>('.co-ret')!.style.visibility = 'hidden'
        },
        /** Le geste que la main montrerait maintenant, et ce qu'elle sait de chacune. */
        main: () => ({ etape: etapeDe(j), faits: j.qui ? j.prefs[j.qui]?.faits ?? null : null, mv: JSON.stringify(courrier.hand?.(c.root) ?? null).slice(0, 120) }),
        get feuille() { const e = j.ecran as { etat?: () => unknown } | null; return e?.etat?.() ?? null },
        get lettres() { return j.lettres.map(l => ({ de: l.de, a: l.a, etat: l.etat, objets: l.objets.length })) },
        drapeau: (w: Who) => drapeau(j.lettres, w),
        /** La boîte de `w`, à l'écran. */
        boite: (w: Who) => j.boites?.fente(w) ?? null
      }
    }

    let fini = false
    return () => {
      if (fini) return
      fini = true
      offArrivee()
      offDemande()
      wrap.removeEventListener('pointerdown', bas)
      wrap.removeEventListener('pointerup', haut)
      wrap.removeEventListener('click', clic)
      j.ecran?.fermer()
      j.ecran = null
      j.boites?.dispose()
      if (jeu === j) jeu = null
    }
  }
}
