/* @version 2026-12-07 12:09 */
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { sonBest, useFerme } from '../core/store'
import { WORLDS, gameById } from '../games'
import type { GameMeta } from '../core/types'
import { sFlip } from '../core/audio'
import { VoiceStudio } from './VoiceStudio'
import { TimerButton } from './PlayTimer'
import { ICON, starsHTML } from '../core/icons'
import { BADGE, WORLD_BADGE, boiteBadge } from '../core/badges'
import { POSTERS } from '../core/posters'
import { girl } from '../core/mine'
import { WHO, suiviQui, whoOf, type Who } from '../core/qui'
import { lireArrivees, surArrivee } from '../core/facteur'
import '../styles/accueil.css'

/* L'ACCUEIL « CHEZ ELLE » (7/12, choisi par le père sur maquettes) — trois écrans :
   - « Qui joue ? » : deux grands portraits, au démarrage et au retour après
     plus de 10 minutes cachée (`core/qui.ts`) ; rien d'autre à toucher que les
     petits boutons des parents ;
   - « Chez elle » : son portrait (le toucher ramène à « Qui joue ? »), sa boîte
     aux lettres (le Courrier, drapeau levé et pastille quand une lettre
     l'attend), ses 3 derniers jeux en grandes affiches, trois portes ;
   - un univers : un carrousel de grandes affiches (défilement natif qui suit le
     doigt et se cale au lâcher, rien ne bouge tout seul) et la rangée des
     vignettes de ses jeux, l'index.
   Chacune ne voit que SES étoiles (règle 1). Après un jeu, on revient « chez
   elle », pas dans l'univers. */

/** L'affiche d'un jeu (une image du jeu en train de se jouer, 28/09). */
const posterUrl = (id: string) => import.meta.env.BASE_URL + 'assets/affiches/' + id + '.webp'

const Svg = ({ html, className }: { html: string; className?: string }) =>
  <span className={className} dangerouslySetInnerHTML={{ __html: html }} />

/* ---------- Faut-il redemander qui joue ? ---------- */
const stock = {
  getItem: (k: string) => { try { return localStorage.getItem(k) } catch { return null } },
  setItem: (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* stockage refusé */ } }
}
/** Vrai au démarrage (sauf une page rouverte moins de 10 min après), et au retour après plus de 10 min cachée. */
const suivi = suiviQui(stock, () => Date.now())
const ecouteDemande = new Set<() => void>()
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { suivi.cachee(); return }
    if (suivi.revenue()) ecouteDemande.forEach(f => f())
  })
  window.addEventListener('pagehide', () => suivi.cachee())
}
/** Prévenu quand l'app revient après plus de 10 minutes : l'accueil montre
    « Qui joue ? », App ferme le jeu en cours (relecture du 7/12 : sinon l'autre
    sœur reprenait la création de la première, et sa photo partait à son nom). */
export function surDemande(f: () => void): () => void {
  ecouteDemande.add(f)
  return () => { ecouteDemande.delete(f) }
}
/** La fille est choisie (son portrait, ou la carte du facteur) : plus besoin de demander. */
export function choisir(w: Who) {
  useFerme.getState().setQui(w)
  suivi.choisie()
}

/** Ses 3 jeux de l'accueil : ses derniers, complétés par un jeu de chaque univers. */
function sesJeux(recents: string[]): GameMeta[] {
  const out = recents.map(id => gameById(id)).filter((g): g is GameMeta => !!g)
  for (const w of WORLDS) {
    if (out.length >= 3) break
    const g = w.games.find(x => !out.includes(x))
    if (g) out.push(g)
  }
  return out.slice(0, 3)
}

const etoiles = (g: GameMeta, w: Who) => (g.cat === 'creatif' ? null : <Svg className="ac-et" html={starsHTML(sonBest(useFerme.getState(), w, g.id))} />)

/** Les lettres qui l'attendent (postées pour elle, pas encore ouvertes), d'après le Worker.
    Rangées avec la fille à qui elles sont : celles de sa sœur ne restent pas sur sa
    boîte le temps de la requête, ni pour de bon sans réseau (relecture du 7/12). */
function useLettres(w: Who | null): number {
  const [st, setSt] = useState<{ w: Who | null; ids: string[] }>({ w: null, ids: [] })
  useEffect(() => {
    if (!w) return
    let on = true
    const fen = window as unknown as { __BOT?: boolean; __COFFRE_EN_LIGNE?: boolean }
    if (!fen.__BOT || fen.__COFFRE_EN_LIGNE) {
      void lireArrivees().then(ls => { if (on && ls) setSt({ w, ids: ls.filter(a => a.a === w).map(a => a.id) }) })
    }
    const off = surArrivee(a => {
      if (a.a !== w) return
      setSt(s => (s.w !== w ? { w, ids: [a.id] } : s.ids.includes(a.id) ? s : { w, ids: [...s.ids, a.id] }))
    })
    return () => { on = false; off() }
  }, [w])
  return st.w === w ? st.ids.length : 0
}

export function Home({ onPlay }: { onPlay: (id: string) => void }) {
  const store = useFerme()
  const qui = store.qui
  const [voicesOpen, setVoicesOpen] = useState(false)
  const [ecran, setEcran] = useState<string>(() => (suivi.demande || !qui ? 'qui' : 'chez'))
  useEffect(() => surDemande(() => setEcran('qui')), [])
  const lettres = useLettres(ecran === 'qui' ? null : qui)
  // Un double toucher (une enfant tape deux fois) : le second tombait sur
  // l'écran suivant, à la même place — le portrait sous la maison, une affiche
  // sous la porte (relecture du 7/12). L'écran qui arrive ignore le doigt
  // 350 ms ; les scripts de test attendent d'eux-mêmes qu'il le reçoive.
  const ecranRef = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = ecranRef.current
    if (!el) return
    el.style.pointerEvents = 'none'
    const t = window.setTimeout(() => { el.style.pointerEvents = '' }, 350)
    return () => window.clearTimeout(t)
  }, [ecran])

  const aller = (e: string) => { sFlip(); setEcran(e) }
  const prendre = (w: Who) => { choisir(w); aller('chez') }

  /* Ouvrir un jeu (23/09) : l'affiche touchée grandit jusqu'à remplir l'écran,
     puis le jeu apparaît dessous — on VOIT où on entre. */
  const launching = useRef(false)
  const launch = (tile: HTMLElement, g: GameMeta) => {
    if (launching.current) return
    launching.current = true
    // Précharge le module du jeu pendant les 380 ms de l'animation de zoom
    void g.load().catch(() => { /* repris par GameHost */ })
    sFlip()
    const from = (tile.querySelector('img, .sq') || tile).getBoundingClientRect()
    const z = document.createElement('div')
    z.className = 'gc-zoom sq ' + g.sq
    if (POSTERS.has(g.id)) z.style.background = `center/cover no-repeat url("${posterUrl(g.id)}")`
    else z.innerHTML = `<span class="gc-zoom-badge">${BADGE[g.id] || g.icon}</span>`
    Object.assign(z.style, { left: from.left + 'px', top: from.top + 'px', width: from.width + 'px', height: from.height + 'px' })
    document.body.appendChild(z)
    requestAnimationFrame(() => requestAnimationFrame(() => z.classList.add('go')))
    window.setTimeout(() => { launching.current = false; onPlay(g.id) }, 380)
    window.setTimeout(() => z.classList.add('out'), 520)
    window.setTimeout(() => z.remove(), 1000)
  }

  const parents = (
    <div className="statrow ac-parent">
      <div className="stat"><button onClick={() => store.toggleSound()} aria-label="Son"><Svg html={store.sound ? ICON.sound : ICON.mute} /></button></div>
      <div className="stat"><button onClick={() => setVoicesOpen(true)} title="Voix de la famille"><Svg html={ICON.mic} /></button></div>
      <TimerButton />
    </div>
  )
  const studio = voicesOpen && <VoiceStudio onClose={() => setVoicesOpen(false)} />

  if (ecran === 'qui' || !qui) {
    return (
      <section ref={ecranRef} className="ac ac-qui" key="qui">
        {parents}
        <div className="qui-rang">
          {WHO.map(w => (
            <button key={w.id} className="qui-card" data-who={w.id} aria-label={w.name} onClick={() => prendre(w.id)}
              style={{ '--c': w.color } as CSSProperties}>
              <Svg className="qui-face" html={girl(w.color, 300)} />
              <span className="qui-nom">{w.name}</span>
            </button>
          ))}
        </div>
        {studio}
      </section>
    )
  }

  const moi = whoOf(qui)
  const monde = WORLDS.find(w => w.id === ecran)
  if (monde) {
    return (
      <section ref={ecranRef} className={'ac ac-monde w-' + monde.id} key={monde.id} data-qui={qui} style={{ '--c': moi.color } as CSSProperties}>
        <div className="mh">
          <button className="ac-maison" onClick={() => aller('chez')} aria-label="Maison"><Svg html={ICON.home} /></button>
          <span className={'mh-titre w-' + monde.id}><Svg className="mh-badge" html={WORLD_BADGE[monde.id] || ''} />{monde.label}</span>
          <Svg className="mh-moi" html={girl(moi.color, 52)} />
        </div>
        {parents}
        <Carrousel jeux={monde.games} qui={qui} recents={store.recents[qui]} onLaunch={launch} />
        {studio}
      </section>
    )
  }

  const jeux = sesJeux(store.recents[qui])
  return (
    <section ref={ecranRef} className="ac ac-chez" key="chez" data-qui={qui} style={{ '--c': moi.color } as CSSProperties}>
      <div className="ac-moi">
        <button className="hm-me" onClick={() => aller('qui')} aria-label={moi.name}><Svg html={girl(moi.color, 92)} /></button>
        <span className="ac-nom">{moi.name}</span>
        <button className={'hm-boite' + (lettres ? ' leve' : '')} aria-label="Le Courrier"
          onClick={e => { const g = gameById('courrier'); if (g) launch(e.currentTarget, g) }}>
          <Svg html={boiteBadge(lettres > 0)} />
          {lettres > 0 && <i className="pastille">{lettres}</i>}
        </button>
      </div>
      {parents}
      <div className="ac-recent">
        {jeux.map((g, i) => (
          <button key={g.id} className={'hm-recent' + (i === 0 ? ' un' : '')} data-id={g.id} onClick={e => launch(e.currentTarget, g)}>
            {POSTERS.has(g.id)
              ? <img src={posterUrl(g.id)} alt="" draggable={false} />
              : <span className={'sq ' + g.sq}><Svg html={BADGE[g.id] || g.icon} /></span>}
            <Svg className="ac-play" html={ICON.play} />
            <span className="nm">{g.name}</span>
            {etoiles(g, qui)}
          </button>
        ))}
      </div>
      <nav className="ac-portes">
        {WORLDS.map(w => (
          <button key={w.id} className={'hm-porte w-' + w.id} data-w={w.id} aria-label={w.label} onClick={() => aller(w.id)}>
            <Svg className="porte-badge" html={WORLD_BADGE[w.id] || ''} />
            <span className="porte-nom">{w.label}</span>
            <span className="eventail">{w.games.filter(g => POSTERS.has(g.id)).slice(0, 3).map((g, k) => (
              <img key={g.id} src={posterUrl(g.id)} alt="" draggable={false} style={{ '--i': k - 1 } as CSSProperties} />
            ))}</span>
          </button>
        ))}
      </nav>
      {studio}
    </section>
  )
}

/* ---------- Le carrousel d'un univers (sans re-render React ni reflow au défilement) ---------- */

function Carrousel({ jeux, qui, recents, onLaunch }: { jeux: GameMeta[]; qui: Who; recents: string[]; onLaunch: (el: HTMLElement, g: GameMeta) => void }) {
  const piste = useRef<HTMLDivElement>(null)
  const dock = useRef<HTMLDivElement>(null)
  const initI = (() => {
    const k = jeux.findIndex(g => g.id === recents.find(id => jeux.some(x => x.id === id)))
    return k >= 0 ? k : Math.floor((jeux.length - 1) / 2)
  })()
  const iciRef = useRef(initI)
  // Centres horizontaux mis en cache (zéro lecture layout pendant le défilement)
  const centersRef = useRef<number[]>([])
  const rafRef = useRef(0)

  const paintActive = (next: number) => {
    const prev = iciRef.current
    if (prev === next) return
    iciRef.current = next
    const p = piste.current, d = dock.current
    p?.children[prev]?.classList.remove('ici')
    p?.children[next]?.classList.add('ici')
    d?.children[prev]?.classList.remove('on')
    d?.children[next]?.classList.add('on')
  }

  const measure = () => {
    const p = piste.current
    if (!p) return
    centersRef.current = Array.from(p.children, c => {
      const el = c as HTMLElement
      return el.offsetLeft + el.offsetWidth / 2
    })
  }

  const centre = (i: number, doux: boolean) => {
    const p = piste.current
    const idx = Math.max(0, Math.min(jeux.length - 1, i))
    const el = p?.children[idx] as HTMLElement | undefined
    if (!p || !el) return
    const target = (centersRef.current[idx] ?? (el.offsetLeft + el.offsetWidth / 2)) - p.clientWidth / 2
    // Saut instantané au-delà de 3 cartes : pas de défilement saccadé sur 12 affiches
    const smooth = doux && Math.abs(idx - iciRef.current) <= 3
    if (smooth) {
      p.scrollTo({ left: target, behavior: 'smooth' })
    } else {
      if (rafRef.current) { cancelAnimationFrame(rafRef.current); rafRef.current = 0 }
      p.classList.add('jump')
      p.scrollLeft = target
      paintActive(idx)
      void p.offsetWidth
      p.classList.remove('jump')
    }
  }

  // Posé au centre sans glisser à l'entrée + mise à jour du cache au redimensionnement
  useLayoutEffect(() => {
    measure()
    const p = piste.current
    if (p) {
      const idx = iciRef.current
      const el = p.children[idx] as HTMLElement | undefined
      if (el) p.scrollLeft = (centersRef.current[idx] ?? (el.offsetLeft + el.offsetWidth / 2)) - p.clientWidth / 2
      p.children[idx]?.classList.add('ici')
      dock.current?.children[idx]?.classList.add('on')
    }
    if (!p || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => measure())
    ro.observe(p)
    return () => ro.disconnect()
  }, [])

  // Le centre suit le défilement en pur DOM (0 re-render React, 0 reflow)
  useEffect(() => {
    const p = piste.current
    if (!p) return
    const lire = () => {
      rafRef.current = 0
      const cs = centersRef.current
      if (!cs.length) measure()
      const mil = p.scrollLeft + p.clientWidth / 2
      let best = iciRef.current, d = Infinity
      for (let i = 0; i < cs.length; i++) {
        const e = Math.abs(cs[i] - mil)
        if (e < d) { d = e; best = i }
      }
      paintActive(best)
    }
    const onScroll = () => { if (!rafRef.current) rafRef.current = requestAnimationFrame(lire) }
    // Sur PC, la molette verticale fait défiler la piste horizontalement
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return
      e.preventDefault()
      p.scrollLeft += e.deltaY
    }
    p.addEventListener('scroll', onScroll, { passive: true })
    p.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      p.removeEventListener('scroll', onScroll)
      p.removeEventListener('wheel', onWheel)
      if (rafRef.current) { cancelAnimationFrame(rafRef.current); rafRef.current = 0 }
    }
  }, [])

  const toucher = (el: HTMLElement, i: number) => {
    if (i === iciRef.current) { onLaunch(el, jeux[i]); return }
    sFlip()
    centre(i, true)
  }

  return (
    <>
      <button className="wr-nav prev" aria-label="Précédent" onClick={() => { sFlip(); centre(iciRef.current - 1, true) }}>‹</button>
      <button className="wr-nav next" aria-label="Suivant" onClick={() => { sFlip(); centre(iciRef.current + 1, true) }}>›</button>
      <div className="wr-piste" ref={piste}>
        {jeux.map((g, i) => (
          <button key={g.id} className="gc" data-id={g.id} onClick={e => toucher(e.currentTarget, i)} aria-label={g.name}>
            {POSTERS.has(g.id)
              ? <img src={posterUrl(g.id)} alt="" draggable={false} decoding="async" />
              : <span className={'sq ' + g.sq}><Svg html={BADGE[g.id] || g.icon} /></span>}
            <span className="nm">{g.name}</span>
            {etoiles(g, qui)}
          </button>
        ))}
      </div>
      <div className="wr-dock" ref={dock}>
        {jeux.map((g, i) => (
          <button key={g.id} className="wr-badge" data-id={g.id} aria-label={g.name}
            onClick={() => { if (i !== iciRef.current) { sFlip(); centre(i, true) } }}>
            <Svg html={BADGE[g.id] || ''} />
          </button>
        ))}
      </div>
    </>
  )
}
