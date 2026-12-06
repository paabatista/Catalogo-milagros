// Secciones con subcategorías: cada sección puede tener una "madre" (parentId).
// Ej.: Hombres → Ropa → Nike. Mily crea los niveles que quiera (hasta MAX_DEPTH).

export const MAX_DEPTH = 4 // niveles: sección, subcategoría, sub-subcategoría…

const byOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0) || (a.name || '').localeCompare(b.name || '')

/** Hijas directas de una sección (o las principales si parentId es null), ordenadas. */
export function childrenOf(sections, parentId = null) {
  const ids = new Set(sections.map((s) => s.id))
  return sections
    .filter((s) => {
      const p = s.parentId || null
      // Si la madre ya no existe, la tratamos como principal para que no se pierda
      return parentId === null ? p === null || !ids.has(p) : p === parentId
    })
    .sort(byOrder)
}

/** Lista plana en orden de árbol, con su nivel (0 = principal). */
export function flattenTree(sections, parentId = null, depth = 0, seen = new Set()) {
  const out = []
  for (const s of childrenOf(sections, parentId)) {
    if (seen.has(s.id)) continue // por si alguna vez quedara un ciclo
    seen.add(s.id)
    out.push({ ...s, depth })
    out.push(...flattenTree(sections, s.id, depth + 1, seen))
  }
  return out
}

/** La sección y todas sus subcategorías (a cualquier nivel). */
export function descendantIds(sections, id) {
  const out = new Set([id])
  let grew = true
  while (grew) {
    grew = false
    for (const s of sections) {
      if (s.parentId && out.has(s.parentId) && !out.has(s.id)) {
        out.add(s.id)
        grew = true
      }
    }
  }
  return out
}

/** Camino desde la sección principal hasta `id`: [Hombres, Ropa, Nike]. */
export function pathOf(sections, id) {
  const map = new Map(sections.map((s) => [s.id, s]))
  const path = []
  let cur = map.get(id)
  while (cur && path.length < 10) {
    path.unshift(cur)
    cur = cur.parentId ? map.get(cur.parentId) : null
  }
  return path
}

export const depthOf = (sections, id) => Math.max(0, pathOf(sections, id).length - 1)

/** ¿El producto está en esta sección o en alguna de sus subcategorías? */
export function productInSection(product, sections, id) {
  const ids = descendantIds(sections, id)
  return (product.sectionIds || []).some((sid) => ids.has(sid))
}

/** Solo las secciones visibles cuya madre (y abuela…) también está visible. */
export function visibleSections(sections) {
  const map = new Map(sections.map((s) => [s.id, s]))
  return sections.filter((s) => {
    let cur = s
    let guard = 0
    while (cur && guard++ < 10) {
      if (!cur.active) return false
      cur = cur.parentId ? map.get(cur.parentId) : null
    }
    return true
  })
}

/** Nombre con su camino: "Hombres › Ropa › Nike". */
export const pathLabel = (sections, id) =>
  pathOf(sections, id)
    .map((s) => s.name)
    .join(' › ')
