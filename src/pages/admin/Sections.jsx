import { useEffect, useState } from 'react'
import { Empty, Loader, Switch } from '../../components/ui'
import { useToast } from '../../context/ToastContext'
import { backend } from '../../lib/backend'
import { friendlyError } from '../../lib/format'
import { childrenOf, descendantIds, flattenTree, MAX_DEPTH } from '../../lib/sections'
import { useAdmin } from './adminContext'

const IDEAS = ['👗', '👔', '🏃‍♀️', '👟', '👜', '💍', '🧢', '👶', '🏠', '💄', '🩱', '🧥', '🎀', '⌚', '🕶️', '🌸']

export default function Sections() {
  const { storeId } = useAdmin()
  const toast = useToast()
  const [sections, setSections] = useState(null)
  const [draft, setDraft] = useState({ name: '', emoji: '🌸' })
  const [editing, setEditing] = useState(null)
  const [subFor, setSubFor] = useState(null) // id de la sección a la que se le agrega una subcategoría
  const [subDraft, setSubDraft] = useState({ name: '', emoji: '' })

  useEffect(() => backend.subscribeSections(storeId, setSections, (e) => toast(friendlyError(e), 'error')), [storeId, toast])

  const all = sections || []
  const nextOrder = (parentId) => Math.max(0, ...childrenOf(all, parentId).map((s) => Number(s.order) || 0)) + 1

  async function add(e) {
    e.preventDefault()
    if (!draft.name.trim()) return
    try {
      await backend.saveSection(storeId, { name: draft.name.trim().slice(0, 40), emoji: draft.emoji, order: nextOrder(null), active: true, parentId: null })
      setDraft({ name: '', emoji: '🌸' })
      toast('Sección creada')
    } catch (err) {
      toast(friendlyError(err), 'error')
    }
  }

  async function addSub(e, parent) {
    e.preventDefault()
    if (!subDraft.name.trim()) return
    try {
      await backend.saveSection(storeId, {
        name: subDraft.name.trim().slice(0, 40),
        emoji: subDraft.emoji,
        order: nextOrder(parent.id),
        active: true,
        parentId: parent.id,
      })
      setSubDraft({ name: '', emoji: '' })
      setSubFor(null)
      toast(`Subcategoría agregada en “${parent.name}”`)
    } catch (err) {
      toast(friendlyError(err), 'error')
    }
  }

  const update = (s, patch) => {
    const { depth, ...rest } = { ...s, ...patch } // eslint-disable-line no-unused-vars
    return backend.saveSection(storeId, rest, s.id).catch((e) => toast(friendlyError(e), 'error'))
  }

  // Sube / baja dentro de sus hermanas (mismo nivel y misma madre)
  async function move(s, dir) {
    const siblings = childrenOf(all, s.parentId || null)
    const i = siblings.findIndex((x) => x.id === s.id)
    if (!siblings[i + dir]) return
    const list = [...siblings]
    ;[list[i], list[i + dir]] = [list[i + dir], list[i]]
    await Promise.all(list.map((x, idx) => (x.order === idx + 1 ? null : update(x, { order: idx + 1 }))))
  }

  async function remove(s) {
    const ids = [...descendantIds(all, s.id)]
    const subs = ids.length - 1
    const msg = subs
      ? `¿Eliminar “${s.name}” y ${subs === 1 ? 'su subcategoría' : `sus ${subs} subcategorías`}? Los productos no se borran.`
      : `¿Eliminar “${s.name}”? Los productos no se borran.`
    if (!confirm(msg)) return
    try {
      // Primero las más profundas
      for (const id of ids.reverse()) await backend.deleteSection(storeId, id)
    } catch (e) {
      toast(friendlyError(e), 'error')
    }
  }

  const tree = flattenTree(all)

  return (
    <div>
      <div className="admin-head">
        <h1 style={{ fontSize: '2rem', margin: 0 }}>Secciones</h1>
      </div>
      <form className="glass card stack" onSubmit={add} style={{ marginBottom: 18 }}>
        <div className="row">
          <select className="select" style={{ width: 80, fontSize: '1.2rem' }} value={draft.emoji} onChange={(e) => setDraft({ ...draft, emoji: e.target.value })} aria-label="Ícono">
            {IDEAS.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <input className="input grow" style={{ width: 'auto' }} placeholder="Nombre de la sección principal" maxLength={40} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
          <button className="btn btn-primary">Agregar</button>
        </div>
        <p className="small muted" style={{ margin: 0 }}>
          Para crear subcategorías (por ejemplo dentro de una sección, y dentro de esa otra más), toca <strong>＋ Sub</strong> en la sección donde la quieras.
        </p>
      </form>

      {!sections ? (
        <Loader />
      ) : sections.length === 0 ? (
        <Empty emoji="🗂️" title="Crea tu primera sección" />
      ) : (
        <div className="stack" style={{ gap: 8 }}>
          {tree.map((s) => {
            const siblings = childrenOf(all, s.parentId || null)
            const idx = siblings.findIndex((x) => x.id === s.id)
            const canAddSub = s.depth < MAX_DEPTH - 1
            return (
              <div key={s.id} style={{ marginLeft: `min(${s.depth * 28}px, ${s.depth * 6}vw)` }}>
                <div className={`glass order-row section-row ${s.depth ? 'is-sub' : ''}`} style={{ gridTemplateColumns: 'auto 1fr auto auto' }}>
                  <span style={{ fontSize: s.depth ? '1.1rem' : '1.5rem', minWidth: 22, textAlign: 'center' }}>{s.emoji || (s.depth ? '↳' : '🗂️')}</span>
                  {editing === s.id ? (
                    <input
                      className="input"
                      autoFocus
                      defaultValue={s.name}
                      maxLength={40}
                      onBlur={(e) => {
                        if (e.target.value.trim() && e.target.value !== s.name) update(s, { name: e.target.value.trim() })
                        setEditing(null)
                      }}
                      onKeyDown={(e) => e.key === 'Enter' && e.target.blur()}
                    />
                  ) : (
                    <strong onDoubleClick={() => setEditing(s.id)} style={{ fontWeight: s.depth ? 600 : 700 }}>
                      {s.name}
                    </strong>
                  )}
                  <Switch checked={s.active} onChange={(v) => update(s, { active: v })}>
                    <span className="hide-mobile small">Visible</span>
                  </Switch>
                  <div className="row" style={{ gap: 2, flexWrap: 'nowrap' }}>
                    {canAddSub && (
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => {
                          setSubFor(subFor === s.id ? null : s.id)
                          setSubDraft({ name: '', emoji: '' })
                        }}
                        title="Agregar subcategoría"
                      >
                        ＋ Sub
                      </button>
                    )}
                    <button className="btn btn-ghost btn-sm" onClick={() => move(s, -1)} disabled={idx <= 0} aria-label="Subir">
                      ↑
                    </button>
                    <button className="btn btn-ghost btn-sm" onClick={() => move(s, 1)} disabled={idx === siblings.length - 1} aria-label="Bajar">
                      ↓
                    </button>
                    <button className="btn btn-ghost btn-sm" onClick={() => setEditing(s.id)} aria-label="Renombrar">
                      ✏️
                    </button>
                    <button className="btn btn-ghost btn-sm" onClick={() => remove(s)} aria-label="Eliminar">
                      🗑️
                    </button>
                  </div>
                </div>

                {subFor === s.id && (
                  <form className="glass card row sub-form" onSubmit={(e) => addSub(e, s)} style={{ marginTop: 6, marginLeft: 'min(28px, 6vw)', padding: 12, gap: 8 }}>
                    <select className="select" style={{ width: 74 }} value={subDraft.emoji} onChange={(e) => setSubDraft({ ...subDraft, emoji: e.target.value })} aria-label="Ícono (opcional)">
                      <option value="">—</option>
                      {IDEAS.map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                    <input
                      className="input grow"
                      style={{ width: 'auto' }}
                      autoFocus
                      placeholder={`Nueva subcategoría dentro de “${s.name}”`}
                      maxLength={40}
                      value={subDraft.name}
                      onChange={(e) => setSubDraft({ ...subDraft, name: e.target.value })}
                    />
                    <button className="btn btn-primary btn-sm">Agregar</button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSubFor(null)}>
                      Cancelar
                    </button>
                  </form>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
