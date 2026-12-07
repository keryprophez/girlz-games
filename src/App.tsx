/* @version 2026-12-07 12:09 */
import { useEffect, useState } from 'react'
import { Home, choisir, surDemande } from './components/Home'
import { GameHost } from './components/GameHost'
import { Ambient } from './components/Ambient'
import { Toast } from './components/Toast'
import { Facteur } from './components/Facteur'
import { ErrorBoundary } from './components/ErrorBoundary'
import { PlayGuard } from './components/PlayTimer'
import { ICON } from './core/icons'
import { unlockVoice } from './core/voice'
import { wakeAudio } from './core/audio'
import { demander, demarrerFacteur } from './core/facteur'
import { demarrerAlbum } from './core/creationsenligne'
import { setPaused } from './core/session'
import type { Who } from './core/mine'

/* Plein écran + paysage, demandés depuis le tap sur la tuile (il faut un geste
   utilisateur). Tout est optionnel : si le navigateur refuse, on joue quand
   même, et le bouton maison ressort du plein écran. */
export function enterFullscreen() {
  try {
    // Seul le mode `fullscreen` du manifeste cache VRAIMENT la barre système
    // d'Android. En `standalone` (installation antérieure au manifeste) la
    // barre du bas restait, et les poignets des filles appuyaient dessus :
    // on demande donc le plein écran dans TOUS les cas sauf celui-là (10/09).
    if (matchMedia('(display-mode: fullscreen)').matches) return
    if (document.fullscreenElement) return
    const p = document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })
    p?.then(() => {
      const o = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }
      o.lock?.('landscape').catch(() => { /* pas supporté hors PWA : le manifest s'en charge */ })
    }).catch(() => { /* refusé : tant pis */ })
  } catch { /* iOS : pas de plein écran, l'agrandissement CSS suffit */ }
}
export function exitFullscreen() {
  try { if (document.fullscreenElement) document.exitFullscreen?.()?.catch?.(() => { /* rien */ }) } catch { /* rien */ }
}

export default function App() {
  const [session, setSession] = useState<{ id: string } | null>(null)
  // Revenue après plus de 10 minutes cachée, l'app redemande qui joue : le jeu
  // en cours se ferme (sa création rangée chez la fille qui l'a ouverte)
  useEffect(() => surDemande(() => setSession(null)), [])

  /* Android rend la main dès qu'on balaie depuis le bord : le plein écran est
     perdu et la barre système revient. On le reprend au geste suivant (un geste
     utilisateur est obligatoire pour le redemander) — mais à la FIN du geste,
     jamais au début, et pas plus d'une fois toutes les trois secondes.
     Le 12/09 la demande partait à chaque `pointerdown` : quand Android la
     refuse (PWA installée en `standalone`), elle repart à CHAQUE toucher, et un
     `requestFullscreen` en plein geste annule le geste (`pointercancel`). La
     lame du Ninja ne tranchait plus rien et le poussin du Labyrinthe sautait
     de case en case : « injouable », ont dit les filles (15/09). */
  useEffect(() => {
    let lastTry = 0
    // Android : la synthèse se déverrouille sur un geste, et le son se
    // réveille dès que le doigt touche (avant le clic qui jouera la note)
    const unlock = () => { wakeAudio(); unlockVoice() }
    const retake = () => {
      if (!document.body.classList.contains('playing')) return
      const now = performance.now()
      if (now - lastTry < 3000) return
      lastTry = now
      enterFullscreen()
    }
    document.addEventListener('pointerdown', unlock, { passive: true })
    document.addEventListener('pointerup', retake, { passive: true })
    return () => {
      document.removeEventListener('pointerdown', unlock)
      document.removeEventListener('pointerup', retake)
    }
  }, [])

  // Le zoom double-tap est neutralisé par `touch-action: manipulation` en CSS :
  // pas de preventDefault global, qui avalait un tap sur deux dans les jeux rapides.

  // Le facteur (2/12) : une lettre postée sur un autre appareil, la carte « Nouveau message de… »
  // sort ici, quel que soit le jeu. Pas sous les bots (ils jouent sans Worker), sauf aux vérifications
  // à deux appareils sous `wrangler dev` (`__COFFRE_EN_LIGNE`, comme le coffre du Courrier).
  useEffect(() => {
    const fen = window as unknown as { __BOT?: boolean; __COFFRE_EN_LIGNE?: boolean }
    return fen.__BOT && !fen.__COFFRE_EN_LIGNE ? undefined : demarrerFacteur()
  }, [])
  // Les photos des créations (4/12) : ce qui n'est pas encore parti s'envoie, puis, une fois, les
  // petites photos d'avant. Pas sous les bots (sans Worker), sauf avec `__ALBUM_EN_LIGNE`.
  useEffect(() => {
    const fen = window as unknown as { __BOT?: boolean; __ALBUM_EN_LIGNE?: boolean }
    return fen.__BOT && !fen.__ALBUM_EN_LIGNE ? undefined : demarrerAlbum()
  }, [])
  // La carte touchée : le Courrier chez la destinataire (le jeu en cours est quitté, comme par la maison) ;
  // si ce n'est pas la fille choisie, elle le devient d'abord (7/12)
  const ouvrirCourrier = (w: Who) => {
    choisir(w)
    demander(w)
    if (session?.id === 'courrier') return
    setPaused(false)
    enterFullscreen()
    setSession({ id: 'courrier' })
  }

  // Pendant un jeu, les halos d'ambiance se figent (économie GPU sur tablette)
  useEffect(() => {
    document.body.classList.toggle('ingame', !!session)
    return () => document.body.classList.remove('ingame')
  }, [session])

  return (
    <>
      <Ambient atHome={!session} />
      <div id="app">
        <ErrorBoundary onReset={() => setSession(null)}>
          {session
            ? <GameHost key={session.id} gameId={session.id} onHome={() => setSession(null)} />
            : <Home onPlay={id => { enterFullscreen(); setSession({ id }) }} />}
        </ErrorBoundary>
      </div>
      <PlayGuard />
      <Toast />
      <Facteur onOpen={ouvrirCourrier} />
      {/* Tablette tenue en portrait : on demande de la tourner, en image */}
      <div className="rotate-hint" aria-hidden="true">
        <span dangerouslySetInnerHTML={{ __html: ICON.rotate }} />
      </div>
    </>
  )
}
