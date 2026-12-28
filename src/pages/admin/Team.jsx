import { useEffect, useState } from 'react'
import { Loader, Switch } from '../../components/ui'
import { useToast } from '../../context/ToastContext'
import { backend } from '../../lib/backend'
import { ROLES, SUPERADMIN_EMAIL } from '../../lib/config'
import { friendlyError } from '../../lib/format'
import { useAdmin } from './adminContext'
import Icon from '../../components/Icon'

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

/** Solo super admin: tiendas e invitaciones del equipo (quién entra y con qué rol). */
export default function Team() {
  const { storeId, setStoreId } = useAdmin()
  const toast = useToast()
  const [staff, setStaff] = useState(null)
  const [stores, setStores] = useState([])
  const [invite, setInvite] = useState({ email: '', name: '', role: 'admin', storeId, canSeeOrders: true })
  const [newStore, setNewStore] = useState({ id: '', name: '' })

  useEffect(() => backend.subscribeStaff(setStaff, (e) => toast(friendlyError(e), 'error')), [toast])
  const loadStores = () => backend.listStores().then(setStores)
  useEffect(() => {
    loadStores()
  }, [])

  async function sendInvite(e) {
    e.preventDefault()
    const email = invite.email.trim().toLowerCase()
    if (!EMAIL_RE.test(email)) return toast('Correo no válido', 'error')
    if (email === SUPERADMIN_EMAIL) return toast('Ese es el correo del super admin', 'error')
    try {
      await backend.saveStaff(email, {
        name: invite.name.trim().slice(0, 60),
        role: invite.role,
        storeId: invite.storeId,
        canSeeOrders: !!invite.canSeeOrders,
        active: true,
        invitedAt: Date.now(),
      })
      setInvite({ ...invite, email: '', name: '' })
      toast('Invitación guardada. Esa persona debe crear su cuenta con ese correo y verificarlo.')
    } catch (err) {
      toast(friendlyError(err), 'error')
    }
  }

  async function createStore(e) {
    e.preventDefault()
    const id = newStore.id.trim().toLowerCase().replace(/[^a-z0-9-]/g, '')
    if (!id || !newStore.name.trim()) return toast('Pon un id y un nombre', 'error')
    try {
      await backend.createStore(id, { name: newStore.name.trim().slice(0, 60), tagline: '', whatsapp: '' })
      setNewStore({ id: '', name: '' })
      loadStores()
      toast('Tienda creada')
    } catch (err) {
      toast(friendlyError(err), 'error')
    }
  }

  const patch = (s, data) => backend.saveStaff(s.id, data).catch((e) => toast(friendlyError(e), 'error'))

  return (
    <div className="stack">
      <div className="admin-head" style={{ marginBottom: 0 }}>
        <div>
          <h1 style={{ fontSize: '2rem', margin: 0 }}>Equipo y tiendas</h1>
          <p className="small" style={{ margin: 0 }}>
            Solo tú (super admin) decides quién entra al panel y con qué rol.
          </p>
        </div>
      </div>

      <form className="glass card stack" onSubmit={sendInvite}>
        <h3 style={{ margin: 0 }}><Icon name="correo" size={18} /> Invitar a alguien</h3>
        <div className="form-grid">
          <label className="field">
            <span>Correo</span>
            <input className="input" type="email" value={invite.email} onChange={(e) => setInvite({ ...invite, email: e.target.value })} required />
          </label>
          <label className="field">
            <span>Nombre</span>
            <input className="input" value={invite.name} onChange={(e) => setInvite({ ...invite, name: e.target.value })} />
          </label>
          <label className="field">
            <span>Rol</span>
            <select className="select" value={invite.role} onChange={(e) => setInvite({ ...invite, role: e.target.value })}>
              {Object.entries(ROLES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
            <small>{ROLES[invite.role].desc}</small>
          </label>
          <label className="field">
            <span>Tienda</span>
            <select className="select" value={invite.storeId} onChange={(e) => setInvite({ ...invite, storeId: e.target.value })}>
              {stores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.id})
                </option>
              ))}
              {!stores.some((s) => s.id === invite.storeId) && <option value={invite.storeId}>{invite.storeId}</option>}
            </select>
          </label>
        </div>
        <div className="row between">
          <Switch checked={invite.canSeeOrders} onChange={(v) => setInvite({ ...invite, canSeeOrders: v })}>
            Puede ver pedidos
          </Switch>
          <button className="btn btn-primary">Guardar invitación</button>
        </div>
      </form>

      <div className="glass card">
        <h3><Icon name="equipo" size={18} /> Equipo</h3>
        {!staff ? (
          <Loader />
        ) : staff.length === 0 ? (
          <p className="muted">Aún no has invitado a nadie.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="table table-team">
              <thead>
                <tr>
                  <th>Persona</th>
                  <th>Rol</th>
                  <th className="hide-sm">Tienda</th>
                  <th>Pedidos</th>
                  <th>Activo</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {staff.map((s) => (
                  <tr key={s.id}>
                    <td className="t-name">
                      <strong>{s.name || '—'}</strong>
                      <div className="muted small">{s.id}</div>
                    </td>
                    <td className="t-role" data-label="Rol">
                      <select className="select" style={{ padding: '6px 34px 6px 10px' }} value={s.role} onChange={(e) => patch(s, { role: e.target.value })}>
                        {Object.entries(ROLES).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="hide-sm">{s.storeId}</td>
                    <td className="t-orders" data-label="Ve pedidos">
                      <Switch checked={s.canSeeOrders} onChange={(v) => patch(s, { canSeeOrders: v })} />
                    </td>
                    <td className="t-active" data-label="Activo">
                      <Switch checked={s.active} onChange={(v) => patch(s, { active: v })} />
                    </td>
                    <td className="t-del">
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => confirm(`¿Quitar acceso a ${s.id}?`) && backend.deleteStaff(s.id).catch((e) => toast(friendlyError(e), 'error'))}
                        aria-label="Quitar"
                      >
                        <Icon name="borrar" size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="glass card stack">
        <h3 style={{ margin: 0 }}><Icon name="tienda" size={18} /> Tiendas</h3>
        <p className="small" style={{ margin: 0 }}>
          Cada tienda tiene sus datos aislados (productos, pedidos y fotos). Estás administrando: <strong>{storeId}</strong>
        </p>
        <div className="row" style={{ gap: 8 }}>
          {stores.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`chip ${s.id === storeId ? 'active' : ''}`}
              onClick={() => {
                localStorage.setItem('mily:adminStore', s.id)
                setStoreId(s.id)
              }}
            >
              {s.name}
            </button>
          ))}
        </div>
        <form className="row store-form" onSubmit={createStore}>
          <input className="input" style={{ width: 160 }} placeholder="id (ej: mily)" value={newStore.id} onChange={(e) => setNewStore({ ...newStore, id: e.target.value })} />
          <input className="input grow" style={{ width: 'auto' }} placeholder="Nombre de la tienda" value={newStore.name} onChange={(e) => setNewStore({ ...newStore, name: e.target.value })} />
          <button className="btn btn-soft">Crear tienda</button>
        </form>
      </div>
    </div>
  )
}
