import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { familyDoll, useFerme } from '../core/store'
import { gameById, loadGame } from '../games'
import type { FinishPayload, GameContext, Op, Tier } from '../core/types'
import { toast } from '../core/utils'
import { confetti, FX } from '../core/fx'
import { say, shutUp } from '../core/voice'
import { playClip } from '../core/clips'
import { iris } from '../core/juice'
import { tone } from '../core/audio'
import { playMusic, stopMusic } from '../core/music'
import { ICON, starsHTML } from '../core/icons'
import { BADGE } from '../core/badges'
import { Session, isPaused, onPause, setPaused } from '../core/session'
import { dollPortraits } from '../core/portraits'
import type { Look } from '../core/character'
import { coachHand } from '../core/hand'
import { WHO, girl, whoOf, type Who } from '../core/mine'
import { recordPlay } from '../core/parent'

/* L'hôte d'un jeu : plein écran, carton titre, pause, outro, cérémonie de fin.
   Le jeu ne voit que `ctx` ; tout ce qui est commun à 30 jeux vit ici. */

const TITLE_CARD_MS = 1500

/* La difficulté se choisit DANS le jeu (10/09) : trois boutons, zéro lecture —
   une fleur (douce), un éclair (normale), une flamme (expert). Le dernier
   choix est retenu par jeu et proposé en premier au coup d'après. */
const TIERS: Tier[] = ['easy', 'med', 'exp']
const TIER_ICON: Record<Tier, string> = { easy: ICON.flower, med: ICON.bolt, exp: ICON.flame }
/** Le petit nom sous chaque niveau (30/09 : « un label en plus du symbole ») */
const TIER_CAP: Record<Tier, string> = { easy: 'Facile', med: 'Moyen', exp: 'Difficile' }

/* Qui joue (jeux `who`, le Potager, 28/11) : retenue par jeu. Le niveau, les
   opérations et les tables sont alors rangés sous son prénom
   (`ferme:niveau:potager:joyce`…), avec pour repli le réglage commun
   d'avant : rien n'est perdu au passage. */
const whoKey = (gameId: string) => `ferme:qui:${gameId}`
function lastWho(gameId: string): Who | '' {
  try {
    const v = localStorage.getItem(whoKey(gameId))
    if (v === 'jade' || v === 'joyce') return v
  } catch { /* stockage refusé : on demande */ }
  return ''
}
/** La clé d'un réglage : sous son prénom quand le jeu suit chaque fille. */
const forWho = (key: string, who: Who | '') => (who ? `${key}:${who}` : key)
function readPref(key: string, who: Who | ''): string | null {
  try { return localStorage.getItem(forWho(key, who)) ?? (who ? localStorage.getItem(key) : null) } catch { return null }
}
function writePref(key: string, who: Who | '', v: string) {
  try { localStorage.setItem(forWho(key, who), v) } catch { /* stockage refusé */ }
}

const tierKey = (gameId: string) => `ferme:niveau:${gameId}`
function lastTier(gameId: string, who: Who | '' = ''): Tier | null {
  const v = readPref(tierKey(gameId), who)
  return v === 'easy' || v === 'med' || v === 'exp' ? v : null
}
/* À deux (jeux `duo`) : retenu par jeu, comme le niveau */
const duoKey = (gameId: string) => `ferme:duo:${gameId}`
function lastDuo(gameId: string): boolean {
  try { return localStorage.getItem(duoKey(gameId)) === '1' } catch { return false }
}
/* La variante (jeux `variants`, la Cuisine) : retenue par jeu, comme le niveau */
const variantKey = (gameId: string) => `ferme:variante:${gameId}`
function lastVariant(gameId: string): string {
  try { return localStorage.getItem(variantKey(gameId)) || '' } catch { return '' }
}

/* Les opérations (jeux `ops`, le Potager, 27/09) : une première étape avant
   la difficulté — quatre étiquettes + − × ÷, plusieurs à la fois, le + par
   défaut, la dernière allumée ne s'éteint pas. Retenues par jeu. */
const OPS: Op[] = ['add', 'sub', 'mul', 'div']
const OP_SYM: Record<Op, string> = { add: '+', sub: '−', mul: '×', div: '÷' }
const opsKey = (gameId: string) => `ferme:ops:${gameId}`
function lastOps(gameId: string, who: Who | ''): Op[] {
  try {
    const v = JSON.parse(readPref(opsKey(gameId), who) || 'null') as unknown
    if (Array.isArray(v)) {
      const ok = OPS.filter(o => v.includes(o))
      if (ok.length) return ok
    }
  } catch { /* illisible : le + par défaut */ }
  return ['add']
}

/* Les tables (jeux `tables`, le Potager, 28/11) : sous les opérations, dix
   pastilles de 1 à 10, plusieurs à la fois, la dernière allumée ne s'éteint
   pas. Les tables 1 à 5 par défaut. Retenues (pour elle, avec `who`). */
const TABLES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
const tablesKey = (gameId: string) => `ferme:tables:${gameId}`
function lastTables(gameId: string, who: Who | ''): number[] {
  try {
    const v = JSON.parse(readPref(tablesKey(gameId), who) || 'null') as unknown
    if (Array.isArray(v)) {
      const ok = TABLES.filter(t => v.includes(t))
      if (ok.length) return ok
    }
  } catch { /* illisible : les tables 1 à 5 */ }
  return [1, 2, 3, 4, 5]
}

const Svg = ({ html, className }: { html: string; className?: string }) =>
  <span className={className} dangerouslySetInnerHTML={{ __html: html }} />

/** Leur petite fille d'Habille-toi sur l'écran de fin : elle saute de joie
    pour une belle partie, elle fait coucou « encore ! » pour une partie
    ratée. Les images sont préparées sur l'accueil (cache) : elles sont prêtes. */
function EndDoll({ looks, mood }: { looks: Look[]; mood: 'joy' | 'soft' | 'again' }) {
  const [img, setImg] = useState<Record<string, string>>({})
  useEffect(() => {
    let on = true
    dollPortraits(looks, ['cheer', 'wave'], 200).then(r => { if (on) setImg(r) })
    return () => { on = false }
  }, [looks])
  const src = mood === 'again' ? img.wave : img.cheer
  if (!src) return null
  return <img className={'result-doll ' + mood + (looks.length > 1 ? ' two' : '')} src={src} alt="" />
}

/** Le score de fin en géant, qui défile de 0 jusqu'au résultat avec un tic
    par cran (≈ 0,9 s en tout) : on VOIT et on ENTEND combien on a fait. */
function BigScore({ value, icon }: { value: number; icon: string }) {
  const [shown, setShown] = useState(0)
  useEffect(() => {
    setShown(0)
    if (value <= 0) return
    const steps = Math.min(value, 30)
    const ts: number[] = []
    for (let k = 1; k <= steps; k++) {
      ts.push(window.setTimeout(() => {
        setShown(Math.round(value * k / steps))
        tone(520 + k * 14, 0.04, 'triangle', 0.05)
      }, 250 + k * (900 / steps)))
    }
    return () => ts.forEach(clearTimeout)
  }, [value])
  return (
    <div className="result-score">
      <Svg html={icon} />
      <b className={shown === value ? 'done' : ''}>{shown}</b>
    </div>
  )
}

export function GameHost({ gameId, onHome }: { gameId: string; onHome: () => void }) {
  const game = gameById(gameId)!
  const creative = game.cat === 'creatif'
  const rootRef = useRef<HTMLDivElement>(null)
  const cleanupRef = useRef<(() => void) | null>(null)
  const sessionRef = useRef<Session | null>(null)
  const [result, setResult] = useState<FinishPayload | null>(null)
  const [runId, setRunId] = useState(0)
  const [crashed, setCrashed] = useState(false)
  const [crashInfo, setCrashInfo] = useState('')
  // Tant que la difficulté n'est pas choisie, le jeu n'est pas monté ; un
  // jeu sans niveau (et sans « à deux ») démarre aussitôt
  const [tier, setTier] = useState<Tier | null>(game.noTier && !game.duo && !game.variants ? 'easy' : null)
  const [duo, setDuo] = useState(() => lastDuo(gameId))
  // Lu au montage du jeu (l'effet ne dépend pas de `duo` : changer se fait
  // dans le choix du niveau, qui relance de toute façon la partie)
  const duoRef = useRef(duo)
  // Qui joue (jeux `who`) : ses opérations, ses tables et son niveau suivent
  const [who, setWho] = useState<Who | ''>(() => (game.who ? lastWho(gameId) : ''))
  const whoRef = useRef(who)
  // Les opérations (jeux `ops`) : l'étape 1 de l'ouverture, avant la difficulté
  const [ops, setOps] = useState<Op[]>(() => lastOps(gameId, who))
  const opsRef = useRef(ops)
  // Les tables (jeux `tables`), sur le même écran que les opérations
  const [tables, setTables] = useState<number[]>(() => lastTables(gameId, who))
  const tablesRef = useRef(tables)
  // La variante (jeux `variants`) : choisie à l'ouverture, gardée au rejouer
  const variantRef = useRef(lastVariant(gameId))
  const [step, setStep] = useState<1 | 2>(1)
  const [card, setCard] = useState(true)
  const [paused, setPausedState] = useState(isPaused())
  const [outro, setOutro] = useState(false)
  // La partie est finie (outro en cours, ou écran de fin)
  const endedRef = useRef(false)
  // L'écran de fin ignore les touchers sa première seconde : la tape de trop
  // d'une partie qui se termine relançait tout sans qu'on voie son score
  const resultAt = useRef(0)
  const armed = () => performance.now() - resultAt.current > 1000
  const store = useFerme()

  // Mode jeu : la coquille passe en plein écran (CSS). Le plein écran du
  // navigateur, lui, reste d'un jeu à l'autre : chaque entrée/sortie faisait
  // sauter toute la page (vécu sur tablette). On en sort par le geste du
  // navigateur (glisser depuis le bord), pas en rentrant au menu.
  useEffect(() => {
    document.body.classList.add('playing')
    return () => {
      document.body.classList.remove('playing')
      setPaused(false)
    }
  }, [])

  const goHome = () => { setPaused(false); onHome() }

  // Précharge le module du jeu dès l'ouverture (pendant le choix de niveau ou de variante)
  useEffect(() => {
    void loadGame(game).catch(() => { /* géré au montage */ })
  }, [game])

  // Filet anti-crash : une exception dans un timer, un handler ou une promesse
  // d'un jeu affiche un écran « Oups » au lieu de laisser un plateau figé
  const safeCleanup = () => {
    sessionRef.current?.end()
    sessionRef.current = null
    try { cleanupRef.current?.() } catch (err) { console.error(err) }
    cleanupRef.current = null
  }
  const crashText = (raw: unknown) => {
    const msg = raw instanceof Error ? `${raw.name}: ${raw.message}` : typeof raw === 'string' ? raw : String(raw ?? '')
    return msg.replace(/\s+/g, ' ').trim().slice(0, 120)
  }
  useEffect(() => {
    // La musique et la voix se taisent aussi : rien ne joue sous « Oups »
    const onErr = (ev: ErrorEvent) => {
      // Bruit bénin de Chromium lors d'un redimensionnement rapide (jamais un vrai crash)
      if (typeof ev.message === 'string' && ev.message.includes('ResizeObserver loop')) return
      const detail = crashText(ev.error ?? ev.message)
      console.error(`[${gameId}] erreur :`, ev.error ?? ev.message)
      safeCleanup(); stopMusic(); shutUp(); setCrashInfo(detail); setCrashed(true)
    }
    const onRej = (ev: PromiseRejectionEvent) => {
      const detail = crashText(ev.reason)
      console.error(`[${gameId}] promesse rejetée :`, ev.reason)
      safeCleanup(); stopMusic(); shutUp(); setCrashInfo(detail); setCrashed(true)
    }
    window.addEventListener('error', onErr)
    window.addEventListener('unhandledrejection', onRej)
    return () => {
      window.removeEventListener('error', onErr)
      window.removeEventListener('unhandledrejection', onRej)
    }
  }, [gameId])

  // Pause : onglet en arrière-plan, minuteur parental, bouton pause.
  // La musique se tait, la boucle 3D se fige (three3d), les timers de partie
  // se suspendent (Session), et un voile avec « lecture » reprend d'un tap.
  useEffect(() => {
    const off = onPause(p => {
      setPausedState(p)
      if (p) stopMusic(0.25)
      // Pendant l'outro, la musique s'éteint : une pause ne la rallume pas
      else if (game.music && !result && !endedRef.current) playMusic(game.music)
    })
    const onVis = () => { if (document.hidden) setPaused(true) }
    document.addEventListener('visibilitychange', onVis)
    return () => { off(); document.removeEventListener('visibilitychange', onVis) }
  }, [game.music, result])

  // Un objet stable : de nouvelles tenues à chaque rendu relanceraient le rendu 3D
  const looksKey = JSON.stringify(familyDoll(store))
  const looks = useMemo(() => [familyDoll(useFerme.getState())], [looksKey])

  // Cérémonie des étoiles : chaque étoile gagnée sonne et étincelle
  useEffect(() => {
    if (!result || creative) return
    const ts: number[] = []
    for (let i = 0; i < result.stars; i++) {
      ts.push(window.setTimeout(() => {
        tone(620 + i * 170, 0.18, 'sine', 0.13)
        FX.burst(window.innerWidth / 2 + (i - 1) * 74, window.innerHeight * 0.36,
          { colors: ['#FFD34D', '#FFF3B0', '#FF9E7A'], count: 9 })
      }, (game.cat === 'action' ? 90 : 320) + i * (game.cat === 'action' ? 110 : 220)))
    }
    return () => ts.forEach(clearTimeout)
  }, [result])

  useEffect(() => {
    if (!rootRef.current || !tier) return
    setResult(null)
    setCrashed(false)
    setOutro(false)
    setCard(true)
    const cardT = window.setTimeout(() => setCard(false), TITLE_CARD_MS)
    // Pas de double transition par-dessus le zoom de la tuile (jeux sans écran de niveau)
    if (runId > 0 || !(game.noTier && !game.duo && !game.variants)) iris()
    if (game.music) playMusic(game.music)
    const session = new Session()
    sessionRef.current = session
    let finished = false
    endedRef.current = false
    // Les minuteurs de la coquille (outro, encouragement) meurent avec la
    // partie : quitter pendant un outro ne doit rien afficher ni jouer après
    const hostTimers: number[] = []
    // Deux cérémonies, pas une : gagner et perdre ne se ressemblent pas
    const ceremony = (res: FinishPayload) => {
      if (creative) { confetti(); return }
      if (res.stars === 3) { confetti(); FX.fireworks(); return }
      if (res.stars === 2) { confetti(); return }
      // 1 étoile : pas de fête, une descente douce — « encore ? »
      tone(392, 0.16, 'sine', 0.1); tone(330, 0.22, 'sine', 0.09, 0.17)
    }
    const ctx: GameContext = {
      root: rootRef.current,
      tier,
      byTier: (e, m, x) => (tier === 'easy' ? e : tier === 'med' ? m : x),
      duo: !!game.duo && duoRef.current,
      ops: game.ops ? opsRef.current : [],
      who: game.who ? whoRef.current : '',
      tables: game.tables ? tablesRef.current : [],
      variant: game.variants ? (game.variants.find(v => v.id === variantRef.current) ?? game.variants[0]).id : '',
      toast,
      say,
      after: (ms, fn) => session.after(ms, fn),
      every: (ms, fn) => session.every(ms, fn),
      cancel: id => session.cancel(id),
      alive: () => session.running,
      finish(payload) {
        if (finished) return
        finished = true
        endedRef.current = true
        useFerme.getState().recordBest(gameId, payload.stars)
        // L'outro : le jeu reste monté pendant que la tour s'écroule, le
        // tracteur percute, la caméra recule — PUIS le score.
        const outroMs = payload.outroMs ?? 0
        if (outroMs > 0) { setOutro(true); stopMusic(outroMs / 1000) }
        hostTimers.push(window.setTimeout(() => {
          // Le jeu reste MONTÉ et figé derrière l'écran de fin : on voit sa
          // partie, pas un fond vide. Il sera démonté au rejouer / au menu.
          sessionRef.current?.end()
          sessionRef.current = null
          setPaused(true)
          ceremony(payload)
          hostTimers.push(window.setTimeout(() => playClip(payload.stars >= 2 ? 'bravo' : 'retry'), 800))
          resultAt.current = performance.now()
          setResult(payload)
        }, outroMs))
      }
    }
    // Monté après le rendu pour que les dimensions soient mesurables — et
    // après le passage en plein écran (fenêtre qui change de taille), sinon
    // l'arène est mesurée trop petite puis saute. Le carton titre couvre.
    let mounted = false
    let cancelled = false
    let raf = 0
    const doMount = () => {
      if (mounted || cancelled) return
      mounted = true
      document.removeEventListener('fullscreenchange', doMount)
      raf = requestAnimationFrame(() => {
        if (cancelled) return
        void loadGame(game).then(def => {
          if (cancelled || !session.running) return
          if (!(window as unknown as { __BOT?: boolean }).__BOT) recordPlay(game.id)
          const off = def.mount(ctx)
          // La main qui montre : Créer laisse le temps de contempler
          // Une main par variante (la pizza et le gâteau n'ont pas les mêmes gestes)
          const handId = game.variants ? game.id + ':' + ctx.variant : game.id
          const hand = def.hand ? coachHand(ctx, handId, def.hand, creative ? 15000 : 7000) : null
          cleanupRef.current = () => { hand?.(); off() }
        }).catch(err => {
          if (cancelled) return
          console.error(`[${gameId}] échec du montage :`, err)
          setCrashInfo(crashText(err))
          setCrashed(true)
        })
      })
    }
    const waitFs = document.fullscreenEnabled && !document.fullscreenElement && !matchMedia('(display-mode: fullscreen)').matches && runId === 0
    if (waitFs) document.addEventListener('fullscreenchange', doMount)
    const mountT = window.setTimeout(doMount, waitFs ? 140 : 0)
    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
      clearTimeout(mountT)
      document.removeEventListener('fullscreenchange', doMount)
      clearTimeout(cardT)
      hostTimers.forEach(clearTimeout)
      safeCleanup()
      stopMusic()
      shutUp()
    }
  }, [gameId, runId, tier])

  const replay = () => { setPaused(false); setResult(null); setRunId(r => r + 1) }
  /** Un bouton de l'écran de fin : sans effet sa première seconde. */
  const onEnd = (fn: () => void) => () => { if (armed()) fn() }

  /** Choisir (ou changer) la difficulté : le jeu repart de zéro à ce niveau. */
  const pickTier = (t: Tier) => {
    if (!game.noTier) writePref(tierKey(gameId), whoRef.current, t)
    tone(520, 0.12, 'sine', 0.1)
    setPaused(false)
    setResult(null)
    setTier(t)
    setRunId(r => r + 1)
  }
  /** Rouvre le choix : `2` va droit aux niveaux (« Niveau » d'un jeu à thèmes). */
  const askTier = (at: 1 | 2 = 1) => { setPaused(false); setResult(null); setTier(null); setStep(at) }
  const variantOf = game.variants?.find(v => v.id === variantRef.current) ?? game.variants?.[0]
  /** Allume ou éteint une étiquette ; la dernière allumée reste allumée. */
  const toggleOp = (o: Op) => {
    const on = ops.includes(o)
    if (on && ops.length === 1) { tone(220, 0.12, 'sine', 0.08); return }
    const next = OPS.filter(x => x === o ? !on : ops.includes(x))
    writePref(opsKey(gameId), whoRef.current, JSON.stringify(next))
    opsRef.current = next
    setOps(next)
    tone(on ? 440 : 660, 0.1, 'sine', 0.09)
  }
  /** Allume ou éteint une table ; la dernière allumée reste allumée. */
  const toggleTable = (t: number) => {
    const on = tables.includes(t)
    if (on && tables.length === 1) { tone(220, 0.12, 'sine', 0.08); return }
    const next = TABLES.filter(x => x === t ? !on : tables.includes(x))
    writePref(tablesKey(gameId), whoRef.current, JSON.stringify(next))
    tablesRef.current = next
    setTables(next)
    tone(on ? 440 : 520 + t * 28, 0.1, 'sine', 0.09)
  }
  /** Elle se choisit : ses opérations et ses tables à elle reviennent. */
  const pickWho = (w: Who) => {
    try { localStorage.setItem(whoKey(gameId), w) } catch { /* stockage refusé */ }
    whoRef.current = w
    setWho(w)
    const o = lastOps(gameId, w), t = lastTables(gameId, w)
    opsRef.current = o; setOps(o)
    tablesRef.current = t; setTables(t)
    tone(w === 'jade' ? 587 : 698, 0.12, 'sine', 0.1)
  }
  const pickVariant = (v: string) => {
    try { localStorage.setItem(variantKey(gameId), v) } catch { /* stockage refusé */ }
    variantRef.current = v
    // Un jeu à variantes ET à niveaux (le Memory, 29/10) : le thème, puis le niveau
    if (game.noTier) pickTier('easy')
    else { tone(520, 0.1, 'sine', 0.1); setStep(2) }
  }
  const pickDuo = (v: boolean) => {
    try { localStorage.setItem(duoKey(gameId), v ? '1' : '0') } catch { /* stockage refusé */ }
    duoRef.current = v
    setDuo(v)
    tone(v ? 660 : 440, 0.1, 'sine', 0.09)
  }

  return (
    <section className="screen play active">
      {/* Barre flottante : maison, son, pause, rejouer */}
      <div className="playbar">
        <button className="pbtn" onClick={goHome} aria-label="Menu"><Svg html={ICON.home} /></button>
        <span className="playbar-right">
          {tier && !game.noTier && <button className={'pbtn pbtn-tier tier-' + tier} onClick={() => askTier(game.variants ? 2 : 1)} aria-label="Difficulté"><Svg html={TIER_ICON[tier]} /></button>}
          {tier && game.noTier && game.duo && <button className="pbtn" onClick={() => askTier()} aria-label="Seule ou à deux"><Svg html={duo ? ICON.duo : ICON.solo} /></button>}
          {tier && game.variants && <button className="pbtn" onClick={() => askTier()} aria-label="Changer"><Svg html={ICON.choices} /></button>}
          <button className="pbtn" onClick={() => {
            store.toggleSound()
            // `store.sound` est encore l'état d'AVANT : s'il était allumé, on
            // vient de couper — la voix en cours doit s'arrêter net.
            // (la musique générative, elle, se tait d'elle-même : chaque note
            // vérifie le réglage — inutile de l'arrêter, elle repart au son)
            if (store.sound) shutUp()
          }} aria-label="Son"><Svg html={store.sound ? ICON.sound : ICON.mute} /></button>
          <button className="pbtn" onClick={() => setPaused(true)} aria-label="Pause"><Svg html={ICON.pause} /></button>
          <button className="pbtn" onClick={replay} aria-label="Rejouer"><Svg html={ICON.replay} /></button>
        </span>
      </div>

      <div className={'gameroot' + (outro ? ' outro' : '')} ref={rootRef} key={gameId + ':' + runId + ':' + (tier ?? '-')} />

      {/* Le choix du niveau remplace le carton titre : même carte, trois boutons */}
      {!tier && (
        <div className="tierpick">
          <span className={'titlecard-sq ' + game.sq}>{BADGE[game.id] ? <Svg html={BADGE[game.id]} /> : game.icon}</span>
          <span className="titlecard-name">{game.name}</span>
          {game.ops && step === 1 && (<>
            {/* Qui joue (jeux `who`) : tant qu'aucune ne s'est choisie, rien d'autre */}
            {game.who && <div className="whorow">
              {WHO.map(w => (
                <span key={w.id} className="tool-item tier-item">
                  <button className={'whobtn' + (who === w.id ? ' sel' : '')} data-who={w.id} style={{ '--c': w.color } as CSSProperties}
                    onClick={() => pickWho(w.id)} aria-label={w.name}><Svg html={girl(w.color, 64)} /></button>
                  <i className="tool-cap">{w.name}</i>
                </span>
              ))}
            </div>}
            {(!game.who || who) && <div className={'opsrow' + (game.tables ? ' small' : '')}>
              {OPS.map(o => (
                <button key={o} className={'opsbtn' + (ops.includes(o) ? ' sel' : '')} data-op={o}
                  onClick={() => toggleOp(o)} aria-label={OP_SYM[o]}>
                  {OP_SYM[o]}<Svg className="ok" html={ICON.check} />
                </button>
              ))}
            </div>}
            {game.tables && (!game.who || who) && <div className="tablesrow">
              {TABLES.map(t => (
                <button key={t} className={'tablebtn' + (tables.includes(t) ? ' sel' : '')} data-t={t}
                  onClick={() => toggleTable(t)} aria-label={String(t)}>{t}</button>
              ))}
            </div>}
            <button className="opsgo" disabled={!!game.who && !who} onClick={() => { tone(520, 0.1, 'sine', 0.1); setStep(2) }} aria-label="Suivant"><Svg html={ICON.play} /></button>
            <div className="opssteps"><i className="on" /><i /></div>
          </>)}
          {game.ops && step === 2 && (
            <button className="opsrecap" onClick={() => setStep(1)} aria-label="Opérations">
              {game.who && who && <Svg className="who" html={girl(whoOf(who).color, 40)} />}
              {ops.map(o => <b key={o}>{OP_SYM[o]}</b>)}
              {game.tables && <span className="tabs">{tables.map(t => <em key={t}>{t}</em>)}</span>}
            </button>
          )}
          {game.duo && (
            <div className="duorow">
              <button className={'duobtn' + (!duo ? ' sel' : '')} onClick={() => pickDuo(false)} aria-label="Seule"><Svg html={ICON.solo} /><i>Seule</i></button>
              <button className={'duobtn' + (duo ? ' sel' : '')} onClick={() => pickDuo(true)} aria-label="À deux"><Svg html={ICON.duo} /><i>À deux</i></button>
            </div>
          )}
          {/* Plusieurs jeux sous la tuile : leurs grandes images, le dernier choix bordé */}
          {game.variants && (game.noTier || step === 1) && <div className={'tierrow' + (game.variants.length > 3 ? ' varmany' : '')}>
            {game.variants.map(v => (
              <span key={v.id} className="tier-item">
                <button className={'varbtn' + (variantRef.current === v.id ? ' last' : '')} data-v={v.id}
                  style={{ backgroundImage: `url("${v.img}")` }} onClick={() => pickVariant(v.id)} aria-label={v.name} />
                <i className="tool-cap">{v.name}</i>
              </span>
            ))}
          </div>}
          {/* Sans niveau : une seule flèche pour jouer (après « seule / à deux ») */}
          {game.noTier && !game.variants && <div className="tierrow">
            <span className="tier-item">
              <button className="tierbtn tier-easy tier-go" onClick={() => pickTier('easy')} aria-label="Jouer"><Svg html={ICON.play} /></button>
              <i className="tool-cap">Jouer</i>
            </span>
          </div>}
          {!game.ops && !game.noTier && game.variants && step === 2 && variantOf && (
            <span className="tier-item">
              <button className="varrecap" style={{ backgroundImage: `url("${variantOf.img}")` }} onClick={() => setStep(1)} aria-label={variantOf.name} />
              <i className="tool-cap">{variantOf.name}</i>
            </span>
          )}
          {!game.noTier && (!(game.ops || game.variants) || step === 2) && <div className="tierrow">
            {TIERS.map(t => (
              <span key={t} className="tier-item">
                <button className={'tierbtn tier-' + t + (lastTier(gameId, who) === t ? ' last' : '')}
                  onClick={() => pickTier(t)} aria-label={TIER_CAP[t]}>
                  <Svg html={TIER_ICON[t]} />
                  <span className="tierdots">{TIERS.slice(0, TIERS.indexOf(t) + 1).map((_, i) => <i key={i} />)}</span>
                </button>
                <i className="tool-cap">{TIER_CAP[t]}</i>
              </span>
            ))}
          </div>}
          {game.ops && step === 2 && <div className="opssteps"><i /><i className="on" /></div>}
        </div>
      )}

      {tier && card && (
        <div className="titlecard" aria-hidden="true">
          <span className={'titlecard-sq ' + game.sq}>{BADGE[game.id] ? <Svg html={BADGE[game.id]} /> : game.icon}</span>
          <span className="titlecard-name">{game.name}</span>
        </div>
      )}

      {paused && !result && !crashed && tier && (
        <div className="pausewall" onClick={() => setPaused(false)}>
          <button className="pbtn pbtn-big" aria-label="Reprendre"><Svg html={ICON.play} /></button>
        </div>
      )}

      {crashed && (
        <div id="result" className="show">
          <div className="modal">
            <h2>Oups !</h2>
            <p>Le jeu a eu un petit pépin… Ce n'est pas de ta faute !</p>
            <div className="rbtns">
              <button className="bigbtn primary" onClick={() => { setCrashed(false); setCrashInfo(''); setRunId(r => r + 1) }}><Svg html={ICON.replay} /> Réessayer</button>
              <button className="bigbtn ghost" onClick={goHome}><Svg html={ICON.home} /> Menu</button>
            </div>
            {crashInfo && <div className="retryhint" style={{ opacity: 0.55, fontSize: 11, marginTop: 10 }}>{gameId} · {crashInfo}</div>}
          </div>
        </div>
      )}

      {result && (
        /* Sur un jeu d'adresse, taper N'IMPORTE OÙ relance : réessayer doit
           coûter un geste, pas une visée. Le bouton reste pour les autres. */
        <div id="result" className={'show' + (game.cat === 'action' ? ' quickretry' : '') + (result.stars === 1 && !creative ? ' lost' : '')}
          onClick={game.cat === 'action'
            ? e => { if (e.target === e.currentTarget && armed()) replay() }
            : undefined}>
          <div className="modal">
            <EndDoll looks={looks} mood={creative || result.stars === 3 ? 'joy' : result.stars === 2 ? 'soft' : 'again'} />
            <h2>{result.title}</h2>
            {result.score !== undefined && <BigScore value={result.score} icon={result.scoreIcon ?? ICON.star} />}
            <p>{result.msg}</p>
            {!creative && <Svg className="stars" html={starsHTML(result.stars)} />}
            <div className="rbtns">
              <button className="bigbtn primary" onClick={onEnd(replay)}><Svg html={ICON.replay} /> {result.stars === 1 && !creative ? 'Encore !' : 'Rejouer'}</button>
              {/* Rejouer à un autre niveau (30/09) : le choix fleur / éclair / flamme revient */}
              {tier && !game.noTier && <button className={'bigbtn ghost rb-tier tier-' + tier} onClick={onEnd(() => askTier(game.variants ? 2 : 1))}><Svg html={TIER_ICON[tier]} /> Niveau</button>}
              {tier && game.variants && <button className="bigbtn ghost" onClick={onEnd(() => askTier())}><Svg html={ICON.choices} /> Changer</button>}
              <button className="bigbtn ghost" onClick={onEnd(goHome)}><Svg html={ICON.home} /> Menu</button>
            </div>
            {game.cat === 'action' && <div className="retryhint">ou tape à côté pour rejouer</div>}
          </div>
        </div>
      )}

    </section>
  )
}
