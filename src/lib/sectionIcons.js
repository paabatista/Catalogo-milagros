import { normalize } from './format'
import { pathOf } from './sections'

/** Íconos que Mily puede elegir para una sección (se guardan en el campo `emoji`). */
export const SECTION_ICONS = {
  traje: 'Traje', vestido: 'Vestido', camiseta: 'Camiseta', abrigo: 'Abrigo', deporte: 'Deportivo', bano: 'Traje de baño',
  zapatilla: 'Zapatillas', tacon: 'Tacones', sandalia: 'Sandalias', bolso: 'Bolso', pulso: 'Reloj', lentes: 'Lentes',
  joya: 'Joyas', correa: 'Correa', gorra: 'Gorra', perfume: 'Perfume', labial: 'Maquillaje', bebe: 'Niños',
  casa: 'Hogar', regalo: 'Regalo', etiqueta: 'Etiqueta', flor: 'Flor',
}

// Las secciones creadas antes guardaban un emoji: se traduce a su ícono
const FROM_EMOJI = {
  '👗': 'vestido', '👔': 'traje', '🏃': 'deporte', '👟': 'zapatilla', '👜': 'bolso', '💍': 'joya', '🧢': 'gorra', '👶': 'bebe',
  '🏠': 'casa', '💄': 'labial', '🩱': 'bano', '🧥': 'abrigo', '🎀': 'regalo', '⌚': 'pulso', '🕶': 'lentes',
}

const is = (name, re) => re.test(normalize(name || ''))

export function sectionIcon(s) {
  const v = s?.emoji || ''
  if (SECTION_ICONS[v]) return v
  const old = Object.keys(FROM_EMOJI).find((e) => v.startsWith(e))
  if (old) return FROM_EMOJI[old]
  if (!v) return ''
  // 🌸 era el que salía por defecto: mejor uno que diga algo
  return is(s.name, /^(nin[oa]s?|bebes?|infantil|kids)\b/) ? 'bebe' : 'flor'
}

/** Color de la categoría principal: "caballero" (azul navy), "dama" (burgundy) o nada. */
export function toneOf(sections, id) {
  const root = pathOf(sections, id)[0]
  if (is(root?.name, /^(caballeros?|hombres?|men)\b/)) return 'caballero'
  if (is(root?.name, /^(damas?|mujer(es)?|women)\b/)) return 'dama'
  return undefined
}
