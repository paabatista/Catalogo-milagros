import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { ORDER_STATUS, PRODUCT_STATUS, statusLabel } from '../lib/config'
import Icon from './Icon'

export function Loader() {
  return (
    <div className="loader" aria-label="Cargando">
      <span />
    </div>
  )
}

export function Empty({ icon = 'flor', title, children }) {
  return (
    <div className="empty glass">
      <span className="empty-ico"><Icon name={icon} size={30} /></span>
      <h3>{title}</h3>
      {children && <div className="muted">{children}</div>}
    </div>
  )
}

export function Modal({ open, onClose, children, labelledBy }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose?.()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])
  if (!open) return null
  return createPortal(
    <>
      <div className="overlay" onClick={onClose} />
      <div className="modal glass" role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
        {children}
      </div>
    </>,
    document.body
  )
}

export function StatusPill({ status, staff = false }) {
  const s = ORDER_STATUS[status] || ORDER_STATUS.nuevo
  return (
    <span className="status-pill" style={{ '--c': s.color }}>
      <Icon name={s.icon} size={14} /> {statusLabel(status, staff)}
    </span>
  )
}

export function ProductStatusBadge({ product }) {
  const s = PRODUCT_STATUS[product.status] || PRODUCT_STATUS.disponible
  const extra = product.status === 'encargo' && product.etaDays ? ` · ${product.etaDays} días` : ''
  return <span className={`badge badge-${s.tone}`}>{s.label + extra}</span>
}

export function Switch({ checked, onChange, children }) {
  return (
    <label className="switch">
      <input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="track" />
      <span>{children}</span>
    </label>
  )
}

export function Qty({ value, onChange, min = 1 }) {
  return (
    <div className="qty">
      <button type="button" onClick={() => onChange(Math.max(min - 1, value - 1))} aria-label="Menos">
        −
      </button>
      <span>{value}</span>
      <button type="button" onClick={() => onChange(Math.min(99, value + 1))} aria-label="Más">
        +
      </button>
    </div>
  )
}

const STEPS = ['nuevo', 'confirmado', 'comprado', 'en_camino', 'listo', 'entregado']
export function OrderTimeline({ status, staff = false }) {
  if (status === 'cancelado') return <StatusPill status="cancelado" />
  const idx = STEPS.indexOf(status)
  return (
    <div className="timeline">
      {STEPS.map((s, i) => (
        <div key={s} className={`step ${i <= idx ? 'done' : ''}`}>
          <i />
          {statusLabel(s, staff)}
        </div>
      ))}
    </div>
  )
}
