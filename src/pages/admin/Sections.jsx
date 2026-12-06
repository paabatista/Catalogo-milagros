import { useEffect, useState } from 'react'
import { Empty, Loader, Switch } from '../../components/ui'
import { useToast } from '../../context/ToastContext'
import { backend } from '../../lib/backend'
import { friendlyError } from '../../lib/format'
import { useAdmin } from './adminContext'

const IDEAS = ['👗', '👔', '🏃‍♀️', '👟', '👜', '💍', '🧢', '👶', '🏠', '💄', '🩱', '🧥', '🎀', '⌚', '🕶️', '🌸']

export default function Sections() {
  const { storeId } = useAdmin()
  const toast = useToast()
  const [sections, setSections] = useState(null)
  const [draft, setDraft] = useState({ name: '', emoji: '🌸' })
  const [editing, setEditing] = useState(null)

  useEffect(() => backend.subscribeSections(storeId, setSections, (e) => toast(friendlyError(e), 'error')), [storeId, toast])

  async function add(e) {
    e.preventDefault()
    if (!draft.name.trim()) return
    try {
      await backend.saveSection(storeId, { name: draft.name.trim().slice(0, 40), emoji: draft.emoji, order: (sections?.length || 0) + 1, active: true })
      setDraft({ name: '', emoji: '🌸' })
      toast('Sección creada')
    } catch (err) {
      toast(friendlyError(err), 'error')
    }
  }

  const update = (s, patch) => backend.saveSection(storeId, { ...s, ...patch }, s.id).catch((e) => toast(friendlyError(e), 'error'))

  async function move(i, dir) {
    if (!sections[i + dir]) return
    const list = [...sections]
    ;[list[i], list[i + dir]] = [list[i + dir], list[i]]
    await Promise.all(list.map((s, idx) => (s.order === idx + 1 ? null : update(s, { order: idx + 1 }))))
  }

  async function remove(s) {
    if (!confirm(`¿Eliminar la sección “${s.name}”? Los productos no se borran.`)) return
    await backend.deleteSection(storeId, s.id).catch((e) => toast(friendlyError(e), 'error'))
  }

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
          <input className="input grow" style={{ width: 'auto' }} placeholder="Ej: Mujer, Hombre, Deportivo, Niños…" maxLength={40} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
          <button className="btn btn-primary">Agregar</button>
        </div>
      </form>

      {!sections ? (
        <Loader />
      ) : sections.length === 0 ? (
        <Empty emoji="🗂️" title="Crea tu primera sección" />
      ) : (
        <div className="stack" style={{ gap: 8 }}>
          {sections.map((s, i) => (
            <div key={s.id} className="glass order-row section-row" style={{ gridTemplateColumns: "auto 1fr auto auto" }}>
              <span style={{ fontSize: '1.5rem' }}>{s.emoji}</span>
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
                <strong onDoubleClick={() => setEditing(s.id)}>{s.name}</strong>
              )}
              <Switch checked={s.active} onChange={(v) => update(s, { active: v })}>
                <span className="hide-mobile small">Visible</span>
              </Switch>
              <div className="row" style={{ gap: 2, flexWrap: 'nowrap' }}>
                <button className="btn btn-ghost btn-sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Subir">
                  ↑
                </button>
                <button className="btn btn-ghost btn-sm" onClick={() => move(i, 1)} disabled={i === sections.length - 1} aria-label="Bajar">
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
          ))}
        </div>
      )}
    </div>
  )
}
