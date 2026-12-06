// Elige el backend: Firebase real si hay claves en .env, si no, modo demo.
import { IS_DEMO } from '../config'

const mod = IS_DEMO ? await import('./demo.js') : await import('./firebase.js')

export const backend = mod.backend
