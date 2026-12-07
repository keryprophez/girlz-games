/* @version 2026-12-07 14:29 */
import '../assets/fonts/fonts.css'
import '../styles/global.css'
import './admin.css'
import { lireLettre } from '../core/courrierfil'
import { coffreEnLigne, versLettre } from '../core/courrierenligne'
import { coffreMemoire } from '../core/courrierdb'
import { whoOf } from '../core/qui'
import type { Etat, Lettre } from '../core/courrier'
import { chargerPortraits, lire } from '../games/courrier-feuille'

/* LA PAGE DU PÈRE (/admin, 7/12, choisie par le père) : toutes les lettres du
   Courrier, chacune entière, telle que les filles la voient (`lire`, la
   feuille du jeu : papier, dessin, textes, autocollants, voix, créations).

   - LECTURE SEULE : la page lit `/api/courrier/toutes` et les fichiers par la
     route de l'app, et n'écrit jamais. Une lettre lue ici reste « postée »
     pour sa destinataire : son drapeau reste levé.
   - Une page à part (`admin.html`) : ni l'accueil, ni la 3D, ni le facteur,
     ni le service worker. Aucun lien depuis l'app : il faut taper l'adresse.
     Elle est derrière le même code d'accès que l'app.
   - Les fichiers (dessin, voix, photos) viennent lettre par lettre, quand
     elle approche de l'écran (`IntersectionObserver`) : le téléphone ne
     télécharge pas tout d'un coup.
   - Ici on lit : du texte, des dates, des noms (la règle 2 vaut pour les
     filles, pas pour cette page). */

type Filtre = 'envoyees' | 'jetees' | 'brouillons'
interface Fiche { l: Lettre; jetee: boolean }

const FILTRES: [Filtre, string][] = [['envoyees', 'Envoyées'], ['jetees', 'Jetées'], ['brouillons', 'Brouillons']]
const DANS: Record<Filtre, (f: Fiche) => boolean> = {
  envoyees: f => !f.jetee && (f.l.etat === 'postee' || f.l.etat === 'ouverte' || f.l.etat === 'gardee'),
  jetees: f => f.jetee,
  brouillons: f => !f.jetee && (f.l.etat === 'brouillon' || f.l.etat === 'cachetee')
}
const ETAT: Record<Etat, string> = {
  brouillon: 'Brouillon',
  cachetee: 'Cachetée, pas encore postée',
  postee: 'Pas encore ouverte',
  ouverte: 'Ouverte',
  gardee: 'Gardée dans ses souvenirs'
}
const quand = (l: Lettre) => l.postee || l.cree

const JOUR = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })
const JOUR_AN = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })
const date = (ms: number) => (new Date(ms).getFullYear() === new Date().getFullYear() ? JOUR : JOUR_AN).format(ms)

/** Les fichiers d'une lettre : ceux du Courrier (le même chargement, gardés le temps de la page). */
const coffre = coffreEnLigne(coffreMemoire())
let portraits: Promise<void> | null = null
/** Les autocollants d'animaux sont des portraits rendus en 3D : une seule fois, et seulement s'il en faut. */
const portraitsPrets = () => (portraits ??= chargerPortraits().catch(() => { /* sans eux : l'autocollant vide */ }))

/** La liste, ou le code de la réponse (0 : pas de réseau). */
async function charger(): Promise<Fiche[] | number> {
  let r: Response
  try {
    r = await fetch('/api/courrier/toutes', { credentials: 'same-origin', cache: 'no-store' })
  } catch {
    return 0
  }
  if (!r.ok) return r.status
  let v: { lettres?: unknown; jetees?: unknown }
  try {
    v = await r.json() as typeof v
  } catch {
    return r.status
  }
  const jetees = new Set(Array.isArray(v.jetees) ? v.jetees.filter((x): x is string => typeof x === 'string') : [])
  const lettres = Array.isArray(v.lettres) ? v.lettres : []
  return lettres
    .flatMap(x => {
      const f = lireLettre(x, (x as { id?: unknown } | null)?.id as string)
      return f ? [{ l: versLettre(f), jetee: jetees.has(f.id) }] : []
    })
    .sort((a, b) => quand(b.l) - quand(a.l))
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, texte?: string) => {
  const e = document.createElement(tag)
  e.className = cls
  if (texte !== undefined) e.textContent = texte
  return e
}

/** Les feuilles montrées : ce qui les referme (vue en grand, images libérées). */
const fermetures = new Map<HTMLElement, () => void>()
const fiches = new WeakMap<Element, Fiche>()

async function montrer(hote: HTMLElement, f: Fiche) {
  const l = (await coffre.completer(f.l)) ?? f.l
  if (l.objets.some(o => o.k === 'gomme' && o.src.startsWith('animal:'))) await portraitsPrets()
  if (!hote.isConnected) return
  fermetures.set(hote, lire(hote, l, { sansMusique: true }))
  hote.classList.add('prete')
}
const io = new IntersectionObserver(entrees => {
  for (const e of entrees) {
    if (!e.isIntersecting) continue
    io.unobserve(e.target)
    const f = fiches.get(e.target)
    if (f) void montrer(e.target as HTMLElement, f)
  }
}, { rootMargin: '800px 0px' })

function carte(f: Fiche): HTMLElement {
  const { l } = f
  const de = whoOf(l.de), a = whoOf(l.a)
  const c = el('article', 'adm-lettre')
  const info = el('header', 'adm-info')
  const qui = el('span', 'adm-qui')
  const nom = (w: typeof de) => { const b = el('b', '', w.name); b.style.setProperty('--c', w.color); return b }
  qui.append(nom(de), el('i', '', 'à'), nom(a))
  const etat = el('span', 'adm-etat', f.jetee ? 'Jetée' : ETAT[l.etat])
  etat.dataset.etat = f.jetee ? 'jetee' : l.etat
  info.append(qui, el('span', 'adm-quand', (l.postee ? 'Postée le ' : 'Commencée le ') + date(quand(l))), etat)
  const hote = el('div', 'adm-f')
  const attente = el('div', 'adm-attente')
  attente.style.background = l.papier
  hote.append(attente)
  fiches.set(hote, f)
  io.observe(hote)
  c.append(info, hote)
  return c
}

function vider(liste: HTMLElement) {
  io.disconnect()
  for (const fermer of fermetures.values()) fermer()
  fermetures.clear()
  liste.replaceChildren()
}

async function demarrer() {
  const tete = el('header', 'adm-tete')
  const titre = el('h1', '', 'Le Courrier')
  const filtres = el('nav', 'adm-filtres')
  const liste = el('main', 'adm-liste')
  tete.append(titre, filtres)
  document.body.append(tete, liste)
  liste.append(el('p', 'adm-msg', 'Chargement des lettres…'))

  const lu = await charger()
  if (typeof lu === 'number') {
    liste.replaceChildren(el('p', 'adm-msg', lu === 401
      ? 'Le code d’accès a expiré. Ouvre l’app, tape le code de la famille, puis reviens sur /admin.'
      : lu === 0 ? 'Pas de réseau : les lettres ne sont pas venues.' : `Les lettres ne sont pas venues (erreur ${lu}).`))
    return
  }
  let choisi: Filtre = 'envoyees'
  const boutons = FILTRES.map(([id, nom]) => {
    const b = el('button', 'adm-filtre')
    b.type = 'button'
    b.append(nom + ' ', el('span', 'adm-n', String(lu.filter(DANS[id]).length)))
    b.onclick = () => { choisi = id; peindre() }
    filtres.append(b)
    return [id, b] as const
  })
  const peindre = () => {
    for (const [id, b] of boutons) b.classList.toggle('sel', id === choisi)
    vider(liste)
    const vues = lu.filter(DANS[choisi])
    if (!vues.length) { liste.append(el('p', 'adm-msg', 'Aucune lettre ici.')); return }
    for (const f of vues) liste.append(carte(f))
  }
  peindre()
}

void demarrer()
