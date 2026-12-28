import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import OrderChat from '../../components/OrderChat'
import { Empty, Loader, OrderTimeline, StatusPill } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { backend } from '../../lib/backend'
import { ORDER_STATUS, ROLES } from '../../lib/config'
import { dateTime, friendlyError, money } from '../../lib/format'
import { whatsappUrl } from '../../lib/whatsapp'
import { useAdmin } from './adminContext'
import Icon from '../../components/Icon'

export default function OrderDetail() {
  const { id } = useParams()
  const { storeId, store } = useAdmin()
  const { seesAllOrders, isStoreAdmin } = useAuth()
  const toast = useToast()
  const nav = useNavigate()
  const [busy, setBusy] = useState(false)
  const [order, setOrder] = useState(undefined)
  const [team, setTeam] = useState([])
  const currency = store?.currency || 'USD'

  useEffect(() => backend.subscribeOrder(storeId, id, setOrder, () => setOrder(null)), [storeId, id])
  useEffect(() => {
    if (!seesAllOrders || !isStoreAdmin) return
    return backend.subscribeStaff((s) => setTeam(s.filter((x) => x.active && x.storeId === storeId)), () => {}, storeId)
  }, [seesAllOrders, isStoreAdmin, storeId])

  if (order === undefined) return <Loader />
  if (!order) return <Empty icon="sinresultados" title="Pedido no encontrado o sin permiso" />

  const update = (patch, msg) =>
    backend
      .updateOrder(storeId, order.id, patch)
      .then(() => msg && toast(msg))
      .catch((e) => toast(friendlyError(e), 'error'))

  const canCancel = !['cancelado', 'entregado'].includes(order.status)

  function cancelOrder() {
    if (!confirm(`¿Cancelar el pedido #${order.code}? El cliente lo verá como cancelado.`)) return
    update({ status: 'cancelado' }, 'Pedido cancelado')
  }

  async function deleteOrder() {
    if (!confirm(`¿Eliminar para siempre el pedido #${order.code} y su chat?\n\nEsto no se puede deshacer y el cliente ya no lo verá.`)) return
    setBusy(true)
    try {
      await backend.deleteOrder(storeId, order.id)
      toast('Pedido eliminado', 'info')
      nav('/admin/pedidos', { replace: true })
    } catch (e) {
      toast(friendlyError(e), 'error')
      setBusy(false)
    }
  }

  const first = (order.customerName || '').split(' ')[0]
  // Sin emojis: algunas versiones de WhatsApp los muestran como "�"
  const waText = `Hola ${first}, te escribo de ${store?.name || 'la tienda'} sobre tu *pedido #${order.code}*.`

  return (
    <div>
      <div className="admin-head">
        <div>
          <Link to="/admin/pedidos" className="btn btn-ghost btn-sm">
            <Icon name="volver" size={16} /> Pedidos
          </Link>
          <h1 style={{ fontSize: '2rem', margin: '6px 0 0' }}>Pedido #{order.code}</h1>
          <span className="muted small">{dateTime(order.createdAt)}</span>
        </div>
        <StatusPill status={order.status} staff />
      </div>

      <div className="product-layout" style={{ gridTemplateColumns: '1.1fr 1fr' }}>
        <div className="stack">
          <div className="glass card stack">
            <OrderTimeline status={order.status} staff />
            <div className="form-grid">
              <label className="field">
                <span>Estado</span>
                <select className="select" value={order.status} onChange={(e) => update({ status: e.target.value }, 'Estado actualizado')}>
                  {Object.entries(ORDER_STATUS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.staffLabel || v.label}
                    </option>
                  ))}
                </select>
              </label>
              {seesAllOrders && (
                <label className="field">
                  <span>Asignado a</span>
                  <select className="select" value={order.assignedTo || ''} onChange={(e) => update({ assignedTo: e.target.value || null }, 'Pedido asignado')}>
                    <option value="">— Sin asignar —</option>
                    {team.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name || t.id} ({ROLES[t.role]?.label})
                      </option>
                    ))}
                    {order.assignedTo && !team.some((t) => t.id === order.assignedTo) && <option value={order.assignedTo}>{order.assignedTo}</option>}
                  </select>
                </label>
              )}
            </div>
            <label className="field">
              <span>Nota interna (el cliente no la ve)</span>
              <input
                className="input"
                defaultValue={order.staffNote || ''}
                maxLength={500}
                placeholder="Ej: pedido en lote #12 de Oopbuy"
                onBlur={(e) => e.target.value !== (order.staffNote || '') && update({ staffNote: e.target.value.slice(0, 500) }, 'Nota guardada')}
              />
            </label>
          </div>

          <div className="glass card">
            {order.items.map((it, i) => (
              <div key={i} className="cart-item" style={{ gridTemplateColumns: '60px 1fr auto' }}>
                {it.image ? <img src={it.image} alt="" style={{ width: 60, height: 72 }} /> : <span className="thumb" />}
                <div>
                  <Link to={`/p/${it.productId}`} target="_blank" style={{ fontWeight: 600 }}>
                    {it.name}
                  </Link>
                  <div className="muted small">
                    {[it.size && `Talla ${it.size}`, it.color].filter(Boolean).join(' · ')} · {it.qty} × {money(it.price, currency)}
                  </div>
                </div>
                <strong>{money(it.qty * it.price, currency)}</strong>
              </div>
            ))}
            <div className="row between" style={{ paddingTop: 12, fontWeight: 700, fontSize: '1.1rem' }}>
              <span>Total</span>
              <span>{money(order.total, currency)}</span>
            </div>
            {order.note && <p className="small" style={{ marginTop: 10 }}><Icon name="nota" size={16} /> {order.note}</p>}
          </div>

          <div className="glass card stack" style={{ gap: 6 }}>
            <h3 style={{ margin: 0 }}>Cliente</h3>
            <div><Icon name="persona" size={16} /> {order.customerName}</div>
            {order.customerPhone && <div><Icon name="telefono" size={16} /> {order.customerPhone}</div>}
            {order.customerEmail && <div className="muted small"><Icon name="correo" size={16} /> {order.customerEmail}</div>}
            {order.customerPhone && (
              <a className="btn btn-wa" href={whatsappUrl(order.customerPhone, waText)} target="_blank" rel="noopener noreferrer" style={{ marginTop: 8 }}>
                <Icon name="chat" size={18} /> Escribirle por WhatsApp
              </a>
            )}
          </div>

          {(canCancel || isStoreAdmin) && (
            <div className="glass card stack" style={{ gap: 10 }}>
              <h3 style={{ margin: 0 }}>Acciones</h3>
              <div className="row">
                {canCancel && (
                  <button type="button" className="btn btn-soft" disabled={busy} onClick={cancelOrder}>
                    <Icon name="cancelar" size={16} /> Cancelar pedido
                  </button>
                )}
                {isStoreAdmin && (
                  <button type="button" className="btn btn-danger" disabled={busy} onClick={deleteOrder}>
                    <Icon name="borrar" size={16} /> Eliminar pedido
                  </button>
                )}
              </div>
              <p className="small muted" style={{ margin: 0 }}>
                Cancelar lo deja en el historial como cancelado. Eliminar lo borra por completo, con su chat.
              </p>
            </div>
          )}
        </div>

        <div className="stack">
          <h3 style={{ margin: 0 }}>Chat del pedido</h3>
          <OrderChat storeId={storeId} order={order} asStaff />
        </div>
      </div>
    </div>
  )
}
