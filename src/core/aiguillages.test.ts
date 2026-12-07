import { describe, expect, it } from 'vitest'
import {
  buildNetwork, createRailSim, flipSwitch, neededDirs, nextSwitchToFlip, routeFrom, stepRailSim, trainPose
} from './aiguillages'

describe('Les Aiguillages de la Ferme (logique pure)', () => {
  it('construit un réseau cohérent pour les trois niveaux et chaque gare est joignable', () => {
    for (const tier of ['easy', 'med', 'exp'] as const) {
      const net = buildNetwork(tier)
      expect(net.stations.length).toBe(tier === 'easy' ? 3 : 4)
      for (const st of net.stations) {
        const want = neededDirs(net, net.entrySeg, st.id)
        const dirs = net.switches.map(sw => want.get(sw.id) ?? 0)
        expect(routeFrom(net, net.entrySeg, dirs)).toBe(st.id)
      }
    }
  })

  it('guide un train jusqu’à la bonne gare quand on bascule les aiguillages indiqués', () => {
    const sim = createRailSim('med')
    let spawned = false
    let arrivedOk = false
    for (let i = 0; i < 600 && !arrivedOk; i++) {
      const evs = stepRailSim(sim, 0.05, () => 0.99)
      for (const e of evs) {
        if (e.kind === 'spawn') spawned = true
        if (e.kind === 'arrive') arrivedOk = e.ok
      }
      for (const t of sim.trains) {
        const sw = nextSwitchToFlip(sim.net, t, sim.dirs)
        if (sw !== null) flipSwitch(sim, sw)
      }
    }
    expect(spawned).toBe(true)
    expect(arrivedOk).toBe(true)
  })

  it('détecte un near-miss quand un aiguillage est basculé juste devant un train', () => {
    const sim = createRailSim('easy')
    // Force la naissance d'un train destiné à la gare 2 (qui passe par S0=1 puis S1=1)
    stepRailSim(sim, 0.6, () => 0.9)
    expect(sim.trains.length).toBe(1)
    const t = sim.trains[0]
    t.stationId = 2
    sim.dirs = [0, 1] // mauvaise branche sur S0
    t.dist = sim.net.segs[0].len - 0.6 // tout près de S0
    const evs = flipSwitch(sim, 0)
    expect(evs.some(e => e.kind === 'nearMiss' && e.switchId === 0)).toBe(true)
    expect(t.savedClose).toBe(true)
  })

  it('signale une arrivée ratée si la gare ne correspond pas', () => {
    const sim = createRailSim('easy')
    stepRailSim(sim, 0.6, () => 0.9)
    const t = sim.trains[0]
    t.stationId = 2 // veut la gare 2, mais S0=0 l'envoie en gare 0
    sim.dirs = [0, 0]
    let fail = false
    for (let i = 0; i < 400 && !fail; i++) {
      for (const e of stepRailSim(sim, 0.05, () => 0.1)) {
        if (e.kind === 'arrive' && !e.ok) fail = true
      }
    }
    expect(fail).toBe(true)
  })

  it('laisse largement le temps de voir le train avant le premier aiguillage', () => {
    const easy = buildNetwork('easy')
    const med = buildNetwork('med')
    expect(easy.segs[0].len).toBeGreaterThanOrEqual(5.0)
    expect(easy.segs[0].len / easy.baseSpeed).toBeGreaterThanOrEqual(4.5)
    expect(med.segs[0].len).toBeGreaterThanOrEqual(4.5)
    expect(med.segs[0].len / med.baseSpeed).toBeGreaterThanOrEqual(3.8)
  })

  it('calcule une pose finie le long des rails', () => {
    const sim = createRailSim('easy')
    stepRailSim(sim, 0.6, () => 0.1)
    const p = trainPose(sim.net, sim.trains[0])
    expect(Number.isFinite(p.x)).toBe(true)
    expect(Number.isFinite(p.z)).toBe(true)
    expect(Number.isFinite(p.yaw)).toBe(true)
  })
})
