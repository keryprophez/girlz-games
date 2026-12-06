// @version 2026-12-05 16:36
// La maquette du Mikado, servie à part : `npx vite --config .maquette/mikado/vite.config.mjs`.
// Les modèles et les sons viennent de l'app (public/), le socle 3D de src/core/.
import { defineConfig } from 'vite'
import { resolve } from 'node:path'
export default defineConfig({
  root: import.meta.dirname,
  base: './',
  publicDir: resolve(import.meta.dirname, '../../public'),
  server: { host: 'localhost', port: 4189, strictPort: true, fs: { allow: [resolve(import.meta.dirname, '../..')] } }
})
