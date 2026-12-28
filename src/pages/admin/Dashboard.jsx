import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { StatusPill } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { backend } from '../../lib/backend'
import { money, timeAgo, toDate } from '../../lib/format'
import { useAdmin } from './adminContext'
import Icon from '../../components/Icon'

export default function Dashboard() {
  const { storeId, store, orders } = useAdmin()
  const { user, staff, isSuper, canSeeOrders } = useAuth()
  const [products, setProducts] = useState([])
  const currency = store?.currency || 'USD'

  useEffect(() => backend.subscribeProducts(storeId, { all: true }, setProducts, () => {}), [storeId])

  const now = new Date()
  const monthOrders = orders.filter((o) => {
    const d = toDate(o.createdAt)
    return d && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear() && o.status !== 'cancelado'
  })
  const hello = (staff?.name || user.displayName || '').split(' ')[0]

  return (
    <div>
      <div className="admin-head">
        <div>
          <h1 style={{ fontSize: '2.2rem', margin: 0 }}>Hola{hello ? `, ${hello}` : ''}</h1>
          <p style={{ margin: 0 }}>{isSuper ? 'Tienes control total.' : 'Así va tu tienda hoy.'}</p>
        </div>
        <Link to="/admin/productos/nuevo" className="btn btn-primary">
          <Icon name="mas" size={16} /> Nuevo producto
        </Link>
      </div>

      {!store && (
        <div className="error-box" style={{ marginBottom: 16 }}>
          La tienda “{storeId}” aún no existe. {isSuper ? 'Créala en Equipo → Tiendas.' : 'Pídele al super admin que la cree.'}
        </div>
      )}

      <div className="stats">
        <div className="stat glass">
          <span className="muted small">Productos visibles</span>
          <b>{products.filter((p) => p.active).length}</b>
          <span className="muted small">{products.filter((p) => !p.active).length} ocultos</span>
        </div>
        {canSeeOrders && (
          <>
            <div className="stat glass">
              <span className="muted small">Pedidos nuevos</span>
              <b>{orders.filter((o) => o.status === 'nuevo').length}</b>
              <span className="muted small">{orders.filter((o) => o.unreadStaff).length} con mensajes sin leer</span>
            </div>
            <div className="stat glass">
              <span className="muted small">Vendido este mes</span>
              <b>{money(monthOrders.reduce((s, o) => s + (o.total || 0), 0), currency)}</b>
              <span className="muted small">{monthOrders.length} pedidos</span>
            </div>
          </>
        )}
        <div className="stat glass">
          <span className="muted small">Por encargo</span>
          <b>{products.filter((p) => p.status === 'encargo').length}</b>
          <span className="muted small">{products.filter((p) => p.status === 'agotado').length} agotados</span>
        </div>
      </div>

      {canSeeOrders && (
        <div className="glass card">
          <div className="row between" style={{ marginBottom: 10 }}>
            <h3 style={{ margin: 0 }}>Últimos pedidos</h3>
            <Link to="/admin/pedidos" className="btn btn-ghost btn-sm">
              Ver todos <Icon name="ir" size={16} />
            </Link>
          </div>
          {orders.length === 0 ? (
            <p className="muted">Aún no hay pedidos. Ya llegarán.</p>
          ) : (
            <div className="stack" style={{ gap: 6 }}>
              {orders.slice(0, 6).map((o) => (
                <Link key={o.id} to={`/admin/pedidos/${o.id}`} className="order-row" style={{ gridTemplateColumns: '1fr auto auto' }}>
                  <div>
                    <strong>{o.customerName}</strong> {o.unreadStaff && <span className="unread-dot" />}
                    <div className="muted small">
                      #{o.code} · {timeAgo(o.createdAt)}
                    </div>
                  </div>
                  <strong>{money(o.total, currency)}</strong>
                  <StatusPill status={o.status} staff />
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
