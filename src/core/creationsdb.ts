/* @version 2026-12-04 14:36 */
import type { Who } from './mine'

/* L'ALBUM DE L'APPAREIL (4/12) : la dernière photo de chaque création de
   chaque fille, la petite (celle des cartes) et la grande (pleine
   résolution), avant et après leur envoi en ligne (core/creationsenligne.ts).
   C'est la boîte d'envoi (`enLigne` faux : à envoyer) et le cache des photos.

   - `albumIDB` : sur l'appareil (IndexedDB, base `ferme-creations`, une fiche
     par fille et par création, clé `<qui>/<id>`). Une base refusée
     (navigation privée) : les lectures sont vides, les écritures répondent
     faux ; rien ne casse (comme le coffre du Courrier).
   - `albumMemoire` : le même contrat, en mémoire (tests ; `echec` simule une
     écriture refusée).
   - LA PLUS RÉCENTE RESTE : `garder` refuse une fiche plus ancienne que celle
     gardée (deux prises coup sur coup : la première ne remplace jamais la
     seconde) ; `jeter` (la poubelle) n'efface pas une prise faite après lui. */

export interface Fiche {
  qui: Who
  /** La création (`CREATIONS` de core/creationsfil.ts). */
  id: string
  /** Le moment de la prise (ms) : la plus récente gagne. */
  prise: number
  petite: Blob
  /** null : seule la petite existe (une ancienne photo des cartes, migrée). */
  grande: Blob | null
  /** Faux : à envoyer. */
  enLigne: boolean
}

export interface Album {
  fiches(qui: Who): Promise<Fiche[]>
  /** Faux : refusée (plus ancienne que celle gardée) ou pas écrite. */
  garder(f: Fiche): Promise<boolean>
  jeter(qui: Who, id: string, prise: number): Promise<boolean>
  /** La fiche de CETTE prise est en ligne ; rien si elle a été remplacée ou jetée entre-temps. */
  marquer(qui: Who, id: string, prise: number): Promise<boolean>
}

const cle = (qui: Who, id: string) => `${qui}/${id}`
const copie = <T>(v: T): T => structuredClone(v)

export function albumMemoire(o: { echec?: () => boolean } = {}): Album {
  const fiches = new Map<string, Fiche>()
  const ok = () => !o.echec?.()
  return {
    async fiches(qui) { return [...fiches.values()].filter(f => f.qui === qui).map(copie) },
    async garder(f) {
      if (!ok()) return false
      const avant = fiches.get(cle(f.qui, f.id))
      if (avant && avant.prise > f.prise) return false
      fiches.set(cle(f.qui, f.id), copie(f))
      return true
    },
    async jeter(qui, id, prise) {
      if (!ok()) return false
      const avant = fiches.get(cle(qui, id))
      if (avant && avant.prise <= prise) fiches.delete(cle(qui, id))
      return true
    },
    async marquer(qui, id, prise) {
      if (!ok()) return false
      const avant = fiches.get(cle(qui, id))
      if (avant?.prise === prise) avant.enLigne = true
      return true
    }
  }
}

export function albumIDB(): Album {
  let base: Promise<IDBDatabase> | null = null
  const ouvrir = () => (base ??= new Promise<IDBDatabase>((res, rej) => {
    const rq = indexedDB.open('ferme-creations', 1)
    rq.onupgradeneeded = () => {
      const d = rq.result
      if (!d.objectStoreNames.contains('fiches')) d.createObjectStore('fiches')
    }
    rq.onsuccess = () => res(rq.result)
    rq.onerror = () => { base = null; rej(rq.error) }
  }))
  /** Lire la fiche gardée puis décider, dans la MÊME transaction (rien ne s'intercale). */
  const changer = async (k: string, fn: (s: IDBObjectStore, avant: Fiche | undefined) => boolean): Promise<boolean> => {
    try {
      const d = await ouvrir()
      return await new Promise<boolean>(res => {
        const tx = d.transaction('fiches', 'readwrite')
        const s = tx.objectStore('fiches')
        let fait = true
        const rq = s.get(k)
        rq.onsuccess = () => { fait = fn(s, rq.result as Fiche | undefined) }
        tx.oncomplete = () => res(fait)
        tx.onerror = () => res(false)
        // Une transaction qui avorte (quota, base fermée) ne passe pas par onerror (piège de l'Atelier)
        tx.onabort = () => res(false)
      })
    } catch { return false }
  }
  return {
    async fiches(qui) {
      try {
        const d = await ouvrir()
        return await new Promise<Fiche[]>(res => {
          const rq = d.transaction('fiches').objectStore('fiches').getAll(IDBKeyRange.bound(qui + '/', qui + '/￿'))
          rq.onsuccess = () => res((rq.result ?? []) as Fiche[])
          rq.onerror = () => res([])
        })
      } catch { return [] }
    },
    garder: f => changer(cle(f.qui, f.id), (s, avant) => {
      if (avant && avant.prise > f.prise) return false
      s.put(f, cle(f.qui, f.id))
      return true
    }),
    jeter: (qui, id, prise) => changer(cle(qui, id), (s, avant) => {
      if (avant && avant.prise <= prise) s.delete(cle(qui, id))
      return true
    }),
    marquer: (qui, id, prise) => changer(cle(qui, id), (s, avant) => {
      if (avant?.prise === prise) s.put({ ...avant, enLigne: true }, cle(qui, id))
      return true
    })
  }
}
