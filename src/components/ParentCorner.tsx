/* @version 2026-12-03 17:50 */
import { useState } from 'react'
import { MathGate } from './PlayTimer'
import { GAMES, WORLDS } from '../games'
import { sPop } from '../core/audio'
import { WHO, type Who } from '../core/mine'
import type { Op } from '../core/facts'
import {
  apprendreSummary, clearUsage, potagerReport, readPotagerMemory, readUsage, storageUsageKB
} from '../core/parent'

/* COIN PARENT — discret, derrière la multiplication « Question de grand ».
   100 % local (règle 3), jamais visible des filles (règle 1). Permet au père
   de voir en 10 s où en est chaque fille dans Apprendre et quels jeux sont
   réellement ouverts sur la tablette. */

const OPS: { id: Op; sym: string }[] = [
  { id: 'mul', sym: '×' },
  { id: 'add', sym: '+' },
  { id: 'sub', sym: '−' },
  { id: 'div', sym: '÷' }
]

const ago = (at: number) => {
  if (!at) return ''
  const d = Math.floor((Date.now() - at) / 86_400_000)
  if (d <= 0) return 'auj.'
  if (d === 1) return 'hier'
  return `il y a ${d} j`
}

export function ParentButton() {
  const [open, setOpen] = useState(false)
  const [unlocked, setUnlocked] = useState(false)
  const [tab, setTab] = useState<'learn' | 'usage'>('learn')
  const [who, setWho] = useState<Who>('joyce')
  const [op, setOp] = useState<Op>('mul')
  const [, refresh] = useState(0)

  const close = () => { setOpen(false); setUnlocked(false) }

  const report = unlocked && tab === 'learn' ? potagerReport(readPotagerMemory(who), op) : null
  const others = unlocked && tab === 'learn' ? apprendreSummary() : []
  const usage = unlocked && tab === 'usage' ? readUsage() : {}
  const kb = unlocked && tab === 'usage' ? storageUsageKB() : 0

  const played = unlocked && tab === 'usage'
    ? GAMES.map(g => ({ g, u: usage[g.id] })).filter(x => x.u).sort((a, b) => b.u.n - a.u.n)
    : []
  const never = unlocked && tab === 'usage'
    ? WORLDS.map(w => ({ w, games: w.games.filter(g => !usage[g.id]) })).filter(x => x.games.length)
    : []

  return (
    <>
      <div className="stat">
        <button onClick={() => { sPop(); setOpen(true) }} title="Coin parent" aria-label="Coin parent">🔑</button>
      </div>
      {open && (
        <div id="sheet" className="show" onClick={e => { if (e.target === e.currentTarget) close() }}>
          <div className={'modal' + (unlocked ? ' pc-modal' : '')}>
            {!unlocked ? (
              <MathGate onClose={close} onSuccess={() => setUnlocked(true)} />
            ) : (
              <div className="pc-wrap">
                <div className="pc-head">
                  <h2>🔑 Coin parent</h2>
                  <div className="pc-tabs">
                    <button className={tab === 'learn' ? 'sel' : ''} onClick={() => setTab('learn')}>📚 Apprendre</button>
                    <button className={tab === 'usage' ? 'sel' : ''} onClick={() => setTab('usage')}>🎮 Jeux joués</button>
                  </div>
                  <button className="pc-close" onClick={close} aria-label="Fermer">✕</button>
                </div>

                {tab === 'learn' && report && (
                  <div className="pc-body">
                    <div className="pc-bar">
                      <div className="pc-pills">
                        {WHO.map(w => (
                          <button key={w.id} className={who === w.id ? 'sel' : ''} style={{ '--c': w.color } as React.CSSProperties}
                            onClick={() => setWho(w.id)}>{w.name}</button>
                        ))}
                      </div>
                      <div className="pc-pills">
                        {OPS.map(o => (
                          <button key={o.id} className={op === o.id ? 'sel' : ''} onClick={() => setOp(o.id)}>{o.sym}</button>
                        ))}
                      </div>
                      <span className="pc-meta">
                        {report.games} {report.games > 1 ? 'parties' : 'partie'} · <b>{report.known}/{report.seen || 0}</b> sus
                      </span>
                    </div>

                    <div className="pc-potager">
                      <div className="pc-grid" role="grid" aria-label="Grille du Potager">
                        <span className="pc-hdr">{OPS.find(o => o.id === op)?.sym}</span>
                        {Array.from({ length: 10 }, (_, i) => <span key={i} className="pc-hdr">{i + 1}</span>)}
                        {report.cells.map((row, ri) => (
                          <span key={ri} className="pc-row-frag">
                            <span className="pc-hdr">{ri + 1}</span>
                            {row.map(cell => (
                              <span key={cell.col} className={'pc-cell s-' + cell.state} title={cell.label ? `${cell.label} (vu ${cell.rec.seen}×)` : ''}>
                                {cell.label ? (op === 'mul' ? cell.row * cell.col : op === 'add' ? cell.row + cell.col : cell.col) : ''}
                              </span>
                            ))}
                          </span>
                        ))}
                      </div>
                      <div className="pc-side">
                        <div className="pc-legend">
                          <span><i className="s-heart" /> Par cœur</span>
                          <span><i className="s-known" /> Su</span>
                          <span><i className="s-work" /> En cours</span>
                          <span><i className="s-hard" /> À revoir</span>
                          <span><i className="s-unseen" /> Pas vu</span>
                        </div>
                        <div className="pc-hard">
                          <b>À retravailler :</b>
                          {report.hard.length ? (
                            <div className="pc-chips">
                              {report.hard.map(h => <span key={h.key} className="pc-chip">{h.label}</span>)}
                            </div>
                          ) : (
                            <p className="pc-empty">Rien qui coince sur cette opération.</p>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="pc-others">
                      <b>Autres jeux d’Apprendre (famille)</b>
                      <div className="pc-olist">
                        {others.map(o => (
                          <div key={o.id} className="pc-oitem">
                            <span>{o.name}</span>
                            <b>{o.seen ? `${o.known}/${o.seen} sus` : 'pas encore joué'}{o.hard ? ` · ${o.hard} à revoir` : ''}</b>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {tab === 'usage' && (
                  <div className="pc-body">
                    <div className="pc-cols">
                      <div className="pc-col">
                        <b>Les plus ouverts ({played.length}/{GAMES.length})</b>
                        {played.length ? (
                          <div className="pc-ulist">
                            {played.map(({ g, u }) => (
                              <div key={g.id} className="pc-uitem">
                                <span>{g.name}</span>
                                <b>{u.n}× <i>{ago(u.at)}</i></b>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="pc-empty">Les compteurs démarrent à partir d’aujourd’hui.</p>
                        )}
                      </div>
                      <div className="pc-col">
                        <b>Jamais ouverts depuis le suivi</b>
                        {never.length ? (
                          <div className="pc-never">
                            {never.map(({ w, games }) => (
                              <div key={w.id} className="pc-ngrp">
                                <em>{w.label}</em>
                                <span>{games.map(g => g.name).join(' · ')}</span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="pc-empty">Tous les jeux ont été essayés !</p>
                        )}
                      </div>
                    </div>
                    <div className="pc-foot">
                      <span className="pc-meta">Stockage local : <b>{kb} Ko</b> / ~5 000 Ko (100 % sur cet appareil)</span>
                      <button className="bigbtn ghost pc-reset" onClick={() => { clearUsage(); refresh(x => x + 1) }}>Remettre les compteurs à zéro</button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  )
}
