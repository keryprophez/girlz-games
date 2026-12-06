/* @version 2026-12-05 14:05 */
// La maquette sert les modèles et les sons de l'app (public/)
import { defineConfig } from 'vite'
import { resolve } from 'node:path'
export default defineConfig({ base: './', publicDir: resolve(import.meta.dirname, '../../public'), server: { host: 'localhost', fs: { allow: [resolve(import.meta.dirname, '../..')] } } })
