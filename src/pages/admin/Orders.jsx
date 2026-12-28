import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Empty, StatusPill } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { ORDER_STATUS } from '../../lib/config'
import { money, normalize, timeAgo } from '../../lib/format'
import { useAdmin } from './adminContext'
import Icon from '../../components/Icon'

export default function Orders() {
  const { orders, store } = useAdmin()
  const { seesAllOrders } = useAuth()
  const [status, setStatus] = useState('activos')
  const [q, setQ] = useState('')
  const currency = store?.currency || 'USD'

  const list = useMemo(() => {
    const nq = normalize(q)
    return orders.filter((o) => {
      if (status === 'activos' && ['entregado', 'cancelado'].includes(o.status)) return false
      if (status !== 'activos' && status !== 'todos' && o.status !== status) return false
      return !nq || normalize(`${o.customerName} ${o.code} ${o.customerPhone} ${o.customerEmail}`).includes(nq)
    })
  }, [orders, status, q])

  const countBy = (s) => orders.filter((o) => o.status === s).length

  return (
    <div>
      <div className="admin-head">
        <div>
          <h1 style={{ fontSize: '2rem', margin: 0 }}>Pedidos</h1>
          {!seesAllOrders && <p className="small" style={{ margin: 0 }}>Ves solo los pedidos asignados a ti.</p>}
        </div>
      </div>
      <div className="chips" onClick={(e) => e.target.closest('.chip')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' })}>
        <button className={`chip ${status === 'activos' ? 'active' : ''}`} onClick={() => setStatus('activos')}>
          En curso
        </button>
        {Object.entries(ORDER_STATUS).map(([k, v]) => (
          <button key={k} className={`chip ${status === k ? 'active' : ''}`} onClick={() => setStatus(k)}>
            <Icon name={v.icon} size={16} /> {v.staffLabel || v.label} {countBy(k) > 0 && <span className="muted">({countBy(k)})</span>}
          </button>
        ))}
        <button className={`chip ${status === 'todos' ? 'active' : ''}`} onClick={() => setStatus('todos')}>
          Todos
        </button>
      </div>
      <div className="toolbar">
        <label className="search">
          <Icon name="buscar" size={18} />
          <input className="input" placeholder="Buscar por cliente, código o teléfono…" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
      </div>

      {list.length === 0 ? (
        <Empty icon="paquete" title="No hay pedidos aquí" />
      ) : (
        <div className="stack" style={{ gap: 8 }}>
          {list.map((o) => (
            <Link key={o.id} to={`/admin/pedidos/${o.id}`} className="order-row glass">
              <div className="order-thumbs">
                {o.items.slice(0, 3).map((it, i) => (it.image ? <img key={i} src={it.image} alt="" /> : <span key={i} className="thumb" style={{ width: 42, height: 50 }} />))}
              </div>
              <div>
                <strong>{o.customerName}</strong> {o.unreadStaff && <span className="unread-dot" title="Mensaje sin leer" />}
                <div className="muted small">
                  #{o.code} · {o.items.reduce((s, i) => s + i.qty, 0)} art. · {timeAgo(o.createdAt)}
                  {o.assignedTo && ` · ${o.assignedTo.split('@')[0]}`}
                </div>
                {o.lastMessage && <div className="small" style={{ color: 'var(--ink-2)' }}><Icon name="chat" size={14} /> {o.lastMessage}</div>}
              </div>
              <strong>{money(o.total, currency)}</strong>
              <StatusPill status={o.status} staff />
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
