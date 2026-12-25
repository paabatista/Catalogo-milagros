// Foto de cada color: cada foto guarda en `colors` los nombres de los colores que muestra.
// Una foto puede servir para varios colores; cada color tiene una sola foto.
const norm = (s) => (s || '').trim().toLowerCase()

/** Posición de la foto de ese color, o -1 si no tiene. */
export const photoIndexFor = (images, color) =>
  norm(color) ? (images || []).findIndex((i) => i.colors?.some((c) => norm(c) === norm(color))) : -1

/** Asigna la foto `url` a ese color (url vacía = quitarla). */
export const assignPhoto = (images, color, url) =>
  images.map((i) => {
    const rest = (i.colors || []).filter((c) => norm(c) !== norm(color))
    return { ...i, colors: url && i.url === url ? [...rest, color] : rest }
  })

/** Quita los colores que ya no existen en el producto. */
export const keepColors = (img, colors) => {
  const valid = new Set(colors.map(norm))
  return (img.colors || []).filter((c) => valid.has(norm(c)))
}
