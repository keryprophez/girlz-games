// La maquette de la Cascade de Dominos : les sons et les photos viennent de l'app (public/)
import { defineConfig } from 'vite'
import { resolve } from 'node:path'
export default defineConfig({ base: './', publicDir: resolve(import.meta.dirname, '../../public'), server: { host: 'localhost' } })
