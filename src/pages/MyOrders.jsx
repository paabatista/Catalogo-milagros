import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import OrderChat from '../components/OrderChat'
import { Empty, Loader, OrderTimeline, StatusPill } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useStore } from '../context/StoreContext'
import { useToast } from '../context/ToastContext'
import { backend } from '../lib/backend'
import { dateTime, friendlyError, money, timeAgo } from '../lib/format'
import { buildOrderMessage, whatsappUrl } from '../lib/whatsapp'
import Icon from '../components/Icon'

export function MyOrders() {
  const { user } = useAuth()
  const { storeId, currency } = useStore()
  const [orders, setOrders] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => backend.subscribeOrders(storeId, { scope: 'mine', uid: user.uid }, setOrders, setError), [storeId, user.uid])

  return (
    <div className="container page">
      <h1>Mis pedidos</h1>
      {error ? (
        <Empty icon="alerta" title="No pudimos cargar tus pedidos">
          {friendlyError(error)}
        </Empty>
      ) : !orders ? (
        <Loader />
      ) : orders.length === 0 ? (
        <Empty icon="bolsa" title="Aún no tienes pedidos">
          <Link to="/" className="btn btn-primary">
            Ir al catálogo
          </Link>
        </Empty>
      ) : (
        <div className="stack">
          {orders.map((o) => (
            <Link key={o.id} to={`/mis-pedidos/${o.id}`} className="order-row glass">
              <div className="order-thumbs">
                {o.items.slice(0, 3).map((it, i) => (it.image ? <img key={i} src={it.image} alt="" /> : <span key={i} className="thumb" style={{ width: 42, height: 50 }} />))}
              </div>
              <div>
                <strong>Pedido #{o.code || o.id.slice(0, 5)}</strong> {o.unreadCustomer && <span className="unread-dot" title="Mensaje nuevo" />}
                <div className="muted small">
                  {o.items.reduce((s, i) => s + i.qty, 0)} artículo(s) · {timeAgo(o.createdAt)}
                </div>
              </div>
              <strong>{money(o.total, currency)}</strong>
              <StatusPill status={o.status} />
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

export function MyOrderDetail() {
  const { id } = useParams()
  const { storeId, store, currency } = useStore()
  const toast = useToast()
  const [order, setOrder] = useState(undefined)

  useEffect(() => backend.subscribeOrder(storeId, id, setOrder, () => setOrder(null)), [storeId, id])

  if (order === undefined) return <Loader />
  if (!order)
    return (
      <div className="container page">
        <Empty icon="sinresultados" title="Pedido no encontrado" />
      </div>
    )

  const text = buildOrderMessage({ store, items: order.items, total: order.total, customer: { name: order.customerName, phone: order.customerPhone }, note: order.note, code: order.code })

  async function cancel() {
    if (!confirm('¿Cancelar este pedido?')) return
    try {
      await backend.updateOrder(storeId, order.id, { status: 'cancelado' })
      toast('Pedido cancelado', 'info')
    } catch (e) {
      toast(friendlyError(e), 'error')
    }
  }

  return (
    <div className="container page">
      <Link to="/mis-pedidos" className="btn btn-ghost btn-sm" style={{ marginBottom: 14 }}>
        <Icon name="volver" size={16} /> Mis pedidos
      </Link>
      <div className="product-layout">
        <div className="stack">
          <div className="glass card stack">
            <div className="row between">
              <h2 style={{ margin: 0 }}>Pedido #{order.code || order.id.slice(0, 5)}</h2>
              <StatusPill status={order.status} />
            </div>
            <span className="muted small">{dateTime(order.createdAt)}</span>
            <OrderTimeline status={order.status} />
          </div>
          <div className="glass card">
            {order.items.map((it, i) => (
              <div key={i} className="cart-item" style={{ gridTemplateColumns: '60px 1fr auto' }}>
                {it.image ? <img src={it.image} alt="" style={{ width: 60, height: 72 }} /> : <span className="thumb" />}
                <div>
                  <div style={{ fontWeight: 600 }}>{it.name}</div>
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
          <div className="row">
            {store?.whatsapp && store.orderMode !== 'app' && (
              <a className="btn btn-wa" href={whatsappUrl(store.whatsapp, text)} target="_blank" rel="noopener noreferrer">
                <Icon name="chat" size={18} /> Enviar por WhatsApp
              </a>
            )}
            {order.status === 'nuevo' && (
              <button className="btn btn-danger" onClick={cancel}>
                Cancelar pedido
              </button>
            )}
          </div>
        </div>
        <div className="stack">
          <h3 style={{ margin: 0 }}>Chat con la tienda</h3>
          <OrderChat storeId={storeId} order={order} />
        </div>
      </div>
    </div>
  )
}
