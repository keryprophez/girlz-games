/* @version 2026-12-02 10:00 */
import { useEffect, useState, type CSSProperties } from 'react'
import { annoncer, surArrivee, type Arrivee } from '../core/facteur'
import { girl, whoOf, type Who } from '../core/mine'
import { tone } from '../core/audio'
import { cireSVG } from '../games/courrier-envoi'

/* LA CARTE DU FACTEUR (2/12) : « Nouveau message de Joyce » glisse en haut à
   droite, sous les boutons ronds, par-dessus n'importe quel jeu. Jade ne lit
   pas encore : la silhouette de sa sœur, dans sa couleur, et la VRAIE
   enveloppe postée (sa couleur, son cachet de cire) disent tout ; le texte est
   pour Joyce et pour le père. Une clochette, pas de voix (règle 2).
   Elle reste 6 s ; plusieurs lettres passent l'une après l'autre. La toucher
   ouvre le Courrier chez la destinataire (`onOpen`). */

const RESTE_MS = 6000
const SORTIE_MS = 450

/** Ding-dong de clochette : deux coups, leurs harmoniques de cloche (1 ; 2,76 ; 5,4). */
function clochette() {
  ;[[1760, 0], [1318.5, 0.17]].forEach(([f, d]) => {
    tone(f, 1.1, 'sine', 0.08, d)
    tone(f * 2.76, 0.45, 'sine', 0.022, d)
    tone(f * 5.4, 0.2, 'sine', 0.01, d)
  })
}

export function Facteur({ onOpen }: { onOpen: (w: Who) => void }) {
  const [file, setFile] = useState<Arrivee[]>([])
  const [part, setPart] = useState(false)
  const a = file[0]

  useEffect(() => surArrivee(x => setFile(f => (f.some(y => y.id === x.id) ? f : [...f, x]))), [])
  // Crochet pour les vérifications (scripts, `__BOT`) : une carte à la demande, sans Worker
  useEffect(() => {
    const fen = window as unknown as { __BOT?: boolean; __facteur?: unknown }
    if (fen.__BOT) fen.__facteur = { annoncer }
  }, [])

  const id = a?.id
  useEffect(() => {
    if (!id) return
    clochette()
    setPart(false)
    const t1 = window.setTimeout(() => setPart(true), RESTE_MS)
    const t2 = window.setTimeout(() => setFile(f => f.slice(1)), RESTE_MS + SORTIE_MS)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [id])

  if (!a) return null
  const de = whoOf(a.de)
  const ouvrir = () => {
    setFile(f => f.slice(1))
    onOpen(a.a)
  }
  return (
    <button key={a.id} className={'facteur' + (part ? ' part' : '')} onClick={ouvrir} role="status"
      aria-label={`Nouveau message de ${de.name}`} style={{ '--c': de.color, '--env': a.couleur } as CSSProperties}>
      <span className="facteur-qui" dangerouslySetInnerHTML={{ __html: girl(de.color, 66) }} />
      <span className="facteur-mot"><i>Nouveau message</i><b>de {de.name}</b></span>
      <span className="facteur-env" aria-hidden="true">
        <span className="facteur-rabat" />
        <span className="facteur-cire" dangerouslySetInnerHTML={{ __html: cireSVG(a.cachet) }} />
      </span>
    </button>
  )
}
