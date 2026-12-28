import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { backend } from '../lib/backend'
import { dateTime, friendlyError } from '../lib/format'
import Icon from './Icon'

/** Chat interno de un pedido entre la clienta/cliente y la tienda. */
export default function OrderChat({ storeId, order, asStaff }) {
  const { user } = useAuth()
  const toast = useToast()
  const [msgs, setMsgs] = useState([])
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const box = useRef(null)

  useEffect(() => backend.subscribeMessages(storeId, order.id, setMsgs, (e) => toast(friendlyError(e), 'error')), [storeId, order.id, toast])

  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight, behavior: 'smooth' })
  }, [msgs.length])

  // Marcar como leído
  useEffect(() => {
    const field = asStaff ? 'unreadStaff' : 'unreadCustomer'
    if (order[field]) backend.updateOrder(storeId, order.id, { [field]: false }).catch(() => {})
  }, [order, asStaff, storeId, msgs.length])

  async function send(e) {
    e.preventDefault()
    const t = text.trim()
    if (!t) return
    setSending(true)
    try {
      await backend.sendMessage(storeId, order.id, {
        text: t.slice(0, 1000),
        senderUid: user.uid,
        senderName: asStaff ? 'Tienda' : order.customerName,
        fromStaff: !!asStaff,
      })
      setText('')
    } catch (err) {
      toast(friendlyError(err), 'error')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="chat glass">
      <div className="chat-msgs" ref={box}>
        {msgs.length === 0 && (
          <div className="center muted small" style={{ margin: 'auto' }}>
            {asStaff ? 'Escríbele a tu cliente sobre su pedido' : '¿Dudas sobre tu pedido? Escríbenos aquí'}
          </div>
        )}
        {msgs.map((m) => {
          const mine = asStaff ? m.fromStaff : !m.fromStaff
          return (
            <div key={m.id} className={`msg ${mine ? 'me' : 'them'}`}>
              {m.text}
              <small>
                {!mine && (m.fromStaff ? 'Tienda · ' : `${m.senderName || 'Cliente'} · `)}
                {dateTime(m.createdAt)}
              </small>
            </div>
          )
        })}
      </div>
      {order.status !== 'cancelado' && (
        <form className="chat-form" onSubmit={send}>
          <input className="input" value={text} maxLength={1000} placeholder="Escribe un mensaje…" onChange={(e) => setText(e.target.value)} aria-label="Mensaje" />
          <button className="btn btn-primary" disabled={sending || !text.trim()} aria-label="Enviar">
            <Icon name="enviar" size={18} />
          </button>
        </form>
      )}
    </div>
  )
}
