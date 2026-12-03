import { describe, expect, it } from 'vitest'
import { creationsDe, dataUrlToBlob, type StorageScan } from './creations'

const WEBP_B64 = 'UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA='
const WEBP_URL = `data:image/webp;base64,${WEBP_B64}`

function fakeStorage(entries: Record<string, string>): StorageScan {
  const keys = Object.keys(entries)
  return {
    get length() { return keys.length },
    key: i => keys[i] ?? null,
    getItem: k => entries[k] ?? null
  }
}

describe('creationsDe : photos de créations pour le Courrier', () => {
  it('convertit une dataURL image en Blob et refuse le reste', () => {
    const b = dataUrlToBlob(WEBP_URL)
    expect(b).toBeInstanceOf(Blob)
    expect(b?.type).toBe('image/webp')
    expect(b?.size).toBeGreaterThan(10)
    expect(dataUrlToBlob('data:text/plain;base64,SGVsbG8=')).toBeNull()
    expect(dataUrlToBlob('https://example.com/a.webp')).toBeNull()
  })

  it('ne prend que les créations de la fille choisie (mine + monuments) et convertit en Blob', async () => {
    const storage = fakeStorage({
      'ferme:construire:photo:jade': WEBP_URL,
      'ferme:coiffure:photo:jade': WEBP_URL,
      'ferme:coiffure:photo:joyce': WEBP_URL,
      'ferme:monuments:photo:jade:eiffel': WEBP_URL,
      'ferme:monuments:photo:joyce:taj': WEBP_URL,
      'ferme:poterie:photo:jade': 'pas-une-image'
    })
    const list = await creationsDe('jade', { storage, atelier: async () => [] })
    expect(list.map(x => [x.id, x.label])).toEqual([
      ['construire:jade', 'Ma ferme'],
      ['coiffure:jade', 'Ma coiffure'],
      ['monuments:jade:eiffel', 'Tour Eiffel']
    ])
    const b = await list[0].blob()
    expect(b?.type).toBe('image/webp')
    expect(b?.size).toBeGreaterThan(10)
  })
})
