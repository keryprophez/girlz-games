// Un essai de la chute en chaîne, en ligne droite puis en courbe, sans coup de pouce
import * as C from 'cannon-es'
const H = 0.92, W = 0.44, T = 0.15
function essai(nom, poses, o = {}) {
  const world = new C.World({ gravity: new C.Vec3(0, -(o.g ?? 22), 0), allowSleep: !!o.sleep })
  world.broadphase = new C.SAPBroadphase(world)
  world.solver.iterations = o.it ?? 12
  const mSol = new C.Material('sol'), mDom = new C.Material('dom')
  world.addContactMaterial(new C.ContactMaterial(mSol, mDom, { friction: 0.6, restitution: 0 }))
  world.addContactMaterial(new C.ContactMaterial(mDom, mDom, { friction: o.f ?? 0.12, restitution: 0.05 }))
  const sol = new C.Body({ mass: 0, material: mSol }); sol.addShape(new C.Plane()); sol.quaternion.setFromEuler(-Math.PI / 2, 0, 0); world.addBody(sol)
  const forme = new C.Box(new C.Vec3(T / 2, H / 2, W / 2))
  const corps = poses.map(p => { const b = new C.Body({ mass: 1, material: mDom }); b.addShape(forme); b.position.set(p.x, H / 2, p.z); b.quaternion.setFromEuler(0, -p.a, 0); world.addBody(b); return b })
  const a = poses[0].a
  corps[0].angularVelocity.set(Math.sin(a) * (o.w ?? 4.5), 0, -Math.cos(a) * (o.w ?? 4.5))
  const tombe = b => b.quaternion.vmult(new C.Vec3(0, 1, 0)).y < 0.7
  let k = 0, t0 = Date.now()
  for (; k < 120 * 20; k++) { world.step(1 / 120); if (corps.every(tombe)) break }
  const n = corps.filter(tombe).length
  const premier = corps.findIndex(b => !tombe(b))
  console.log(`${nom} : ${n}/${corps.length} tombés en ${(k / 120).toFixed(2)} s simulées (${Date.now() - t0} ms)${premier >= 0 ? ', arrêt au n° ' + premier : ''}`)
}
const droite = Array.from({ length: 30 }, (_, i) => ({ x: i * 0.5, z: 0, a: 0 }))
essai('droite', droite)
essai('droite, poussé dans l\'autre sens du signe', droite, { w: -4.5 })
const cercle = r => Array.from({ length: 30 }, (_, i) => { const t = i * 0.5 / r; return { x: r * Math.sin(t), z: r - r * Math.cos(t), a: t } })
for (const r of [3, 2, 1.5, 1]) essai('virage rayon ' + r, cercle(r))
// Diagnostic : où est le premier, et le second, après 2 s ?
{
  const world = new C.World({ gravity: new C.Vec3(0, -22, 0) })
  world.solver.iterations = 12
  const sol = new C.Body({ mass: 0 }); sol.addShape(new C.Plane()); sol.quaternion.setFromEuler(-Math.PI / 2, 0, 0); world.addBody(sol)
  const forme = new C.Box(new C.Vec3(T / 2, H / 2, W / 2))
  const c = [0, 0.5].map(x => { const b = new C.Body({ mass: 1 }); b.addShape(forme); b.position.set(x, H / 2, 0); world.addBody(b); return b })
  c[0].angularVelocity.set(0, 0, -4.5)
  for (let k = 0; k < 240; k++) {
    world.step(1 / 120)
    if (k % 24 === 0) console.log(k / 120, c.map(b => `pos ${b.position.x.toFixed(2)},${b.position.y.toFixed(2)},${b.position.z.toFixed(2)} haut ${b.quaternion.vmult(new C.Vec3(0, 1, 0)).toArray().map(v => v.toFixed(2)).join(',')}`).join(' | '))
  }
}
