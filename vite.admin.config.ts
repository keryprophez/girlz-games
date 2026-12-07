import { defineConfig } from 'vite'

// LA PAGE DU PÈRE (/admin, 7/12) : un build À PART, lancé après celui de
// l'app, dans le même dist/. Une deuxième entrée dans vite.config.ts
// découpait le code commun (la feuille du Courrier, le socle) en fichiers
// partagés : le code et l'ordre des styles de l'app changeaient. Ici l'app
// sort à l'octet près comme avant, et cette page a ses propres fichiers.
// Ni React ni PWA : elle n'en a pas besoin (et le service worker ne la garde
// pas, vite.config.ts).
export default defineConfig({
  base: '/',
  publicDir: false,
  build: {
    assetsDir: 'app',
    emptyOutDir: false,
    rollupOptions: { input: { admin: 'admin.html' } }
  }
})
