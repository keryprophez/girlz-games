// Frottement nul entre dominos : quel virage passe, avec quel écart ; et le coût d'un pas pour 140 dominos
import * as C from 'cannon-es'
const H = 0.92, W = 0.44, T = 0.15
function monde(poses, o = {}) {
  const world = new C.World({ gravity: new C.Vec3(0, -22, 0) })
  world.broadphase = new C.SAPBroadphase(world)
  world.solver.iterations = 12
  const mSol = new C.Material('sol'), mDom = new C.Material('dom')
  world.addContactMaterial(new C.ContactMaterial(mSol, mDom, { friction: 0.6, restitution: 0 }))
  world.addContactMaterial(new C.ContactMaterial(mDom, mDom, { friction: 0, restitution: o.rest ?? 0 }))
  const sol = new C.Body({ mass: 0, material: mSol }); sol.addShape(new C.Plane()); sol.quaternion.setFromEuler(-Math.PI / 2, 0, 0); world.addBody(sol)
  const forme = new C.Box(new C.Vec3(T / 2, H / 2, W / 2))
  const corps = poses.map(p => { const b = new C.Body({ mass: 1, material: mDom }); b.addShape(forme); b.position.set(p.x, H / 2, p.z); b.quaternion.setFromEuler(0, -p.a, 0); world.addBody(b); return b })
  corps[0].angularVelocity.set(Math.sin(poses[0].a) * 4.5, 0, -Math.cos(poses[0].a) * 4.5)
  return { world, corps }
}
const tombe = b => b.quaternion.vmult(new C.Vec3(0, 1, 0)).y < 0.7
function essai(poses, o) {
  const { world, corps } = monde(poses, o)
  let k = 0
  for (; k < 120 * 12; k++) { world.step(1 / 120); if (corps.every(tombe)) break }
  const arret = corps.findIndex(b => !tombe(b))
  return `${corps.filter(tombe).length}/${corps.length}${arret >= 0 ? ' (arrêt n°' + arret + ')' : ''} ${(k / 120).toFixed(1)} s`
}
// Une ligne droite de 8, puis un arc de rayon r, puis une ligne droite de 8
const parcours = (r, pas) => {
  const out = []
  for (let i = 0; i < 8; i++) out.push({ x: i * pas, z: 0, a: 0 })
  const x0 = 7 * pas, n = Math.ceil(Math.PI * r / pas)
  for (let i = 1; i <= n; i++) { const t = Math.min(Math.PI, i * pas / r); out.push({ x: x0 + r * Math.sin(t), z: r - r * Math.cos(t), a: t }) }
  const fin = out[out.length - 1]
  for (let i = 1; i <= 8; i++) out.push({ x: fin.x - i * pas, z: 2 * r, a: Math.PI })
  return out
}
const t0 = Date.now()
for (const r of [3, 2, 1.5, 1.2, 1, 0.8, 0.6]) {
  console.log(`demi-tour rayon ${String(r).padEnd(4)} écart 0,5 : ${essai(parcours(r, 0.5)).padEnd(26)} écart 0,42 : ${essai(parcours(r, 0.42)).padEnd(26)} écart 0,35 : ${essai(parcours(r, 0.35))}  [${Math.round((Date.now() - t0) / 1000)} s]`)
}
// Le coût : 140 dominos en ligne, temps moyen d'un pas de 1/120 s pendant la chute
{
  const poses = Array.from({ length: 140 }, (_, i) => ({ x: (i % 20) * 0.5, z: Math.floor(i / 20) * 1.2, a: 0 }))
  const { world, corps } = monde(poses)
  for (let r = 1; r < 7; r++) corps[r * 20].angularVelocity.set(0, 0, -4.5)
  const t = performance.now(); let k = 0
  for (; k < 600; k++) world.step(1 / 120)
  console.log(`140 dominos (7 rangées qui tombent ensemble) : ${((performance.now() - t) / k).toFixed(2)} ms par pas de 1/120 s sur ce PC`)
}
