import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { useStore } from '../context/StoreContext'
import { useToast } from '../context/ToastContext'
import { backend } from '../lib/backend'
import { friendlyError, money, slugCode } from '../lib/format'
import { buildOrderMessage, cleanPhone, shareWithPhotos, whatsappUrl } from '../lib/whatsapp'
import { Qty } from './ui'
import Icon from './Icon'

export default function CartDrawer() {
  const { open, setOpen, items, setQty, remove, clear } = useCart()
  const { store, storeId, products, currency } = useStore()
  const { user } = useAuth()
  const toast = useToast()
  const nav = useNavigate()
  const [step, setStep] = useState('cart') // cart | checkout | done
  const [form, setForm] = useState({ name: '', phone: '', note: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(null)

  // Precios siempre del catálogo actual (no del momento en que se agregó)
  const lines = useMemo(
    () =>
      items.map((i) => {
        const p = products.find((x) => x.id === i.productId)
        return { ...i, price: p ? Number(p.price) : i.price, missing: !p, soldOut: p?.status === 'agotado' }
      }),
    [items, products]
  )
  const valid = lines.filter((l) => !l.missing && !l.soldOut)
  const total = valid.reduce((s, l) => s + l.qty * l.price, 0)
  const mode = store?.orderMode || 'ambos'
  const ordersOn = store?.ordersEnabled !== false

  useEffect(() => {
    if (!open) return
    document.body.style.overflow = 'hidden'
    const onKey = (e) => e.key === 'Escape' && close()
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      document.removeEventListener('keydown', onKey)
    }
  })

  useEffect(() => {
    if (step !== 'checkout' || !user) return
    backend.getCustomer(user.uid).then((c) =>
      setForm((f) => ({ ...f, name: f.name || c?.name || user.displayName || '', phone: f.phone || c?.phone || '' }))
    )
  }, [step, user])

  function close() {
    setOpen(false)
    if (step === 'done') {
      setStep('cart')
      setDone(null)
    }
  }

  async function submit(e) {
    e.preventDefault()
    setError('')
    if (!form.name.trim()) return setError('Escribe tu nombre.')
    if (cleanPhone(form.phone).length < 7) return setError('Escribe un número de WhatsApp válido.')
    setBusy(true)
    try {
      const code = slugCode()
      const orderItems = valid.map((l) => ({
        productId: l.productId,
        name: l.name,
        price: l.price,
        qty: l.qty,
        size: l.size || '',
        color: l.color || '',
        image: l.image && (!l.image.startsWith('data:') || l.image.length < 20000) ? l.image : '',
      }))
      const id = await backend.createOrder(storeId, {
        code,
        customerUid: user.uid,
        customerName: form.name.trim().slice(0, 80),
        customerEmail: user.email,
        customerPhone: form.phone.trim().slice(0, 25),
        items: orderItems,
        total: Math.round(total * 100) / 100,
        note: form.note.trim().slice(0, 1000),
        channel: mode,
      })
      backend.saveCustomer(user.uid, { name: form.name.trim().slice(0, 80), phone: form.phone.trim().slice(0, 25), email: user.email }).catch(() => {})
      const text = buildOrderMessage({ store, items: valid, total, customer: form, note: form.note, code })
      setDone({ id, code, text, items: valid })
      clear()
      setStep('done')
    } catch (err) {
      setError(friendlyError(err))
    } finally {
      setBusy(false)
    }
  }

  if (!open) return null

  return createPortal(
    <>
      <div className="overlay" onClick={close} />
      <aside className="drawer glass" role="dialog" aria-modal="true" aria-label="Carrito">
        <div className="drawer-head">
          <h2 style={{ margin: 0 }}>{step === 'done' ? 'Pedido listo' : step === 'checkout' ? 'Tus datos' : 'Tu carrito'}</h2>
          <button className="icon-btn" onClick={close} aria-label="Cerrar">
            <Icon name="cerrar" size={20} />
          </button>
        </div>

        {step === 'cart' && (
          <>
            <div className="drawer-body">
              {lines.length === 0 ? (
                <div className="center" style={{ padding: '50px 0' }}>
                  <span className="empty-ico"><Icon name="bolsa" size={30} /></span>
                  <p>Tu carrito está vacío.</p>
                  <button className="btn btn-soft" onClick={close}>
                    Ver productos
                  </button>
                </div>
              ) : (
                lines.map((l) => (
                  <div className="cart-item" key={l.key} style={{ opacity: l.missing || l.soldOut ? 0.5 : 1 }}>
                    {l.image ? <img src={l.image} alt="" /> : <div className="thumb" />}
                    <div>
                      <div style={{ fontWeight: 600 }}>{l.name}</div>
                      <div className="muted small">{[l.size && `Talla ${l.size}`, l.color].filter(Boolean).join(' · ')}</div>
                      {l.missing && <div className="small" style={{ color: 'var(--danger)' }}>Ya no está disponible</div>}
                      {l.soldOut && <div className="small" style={{ color: 'var(--danger)' }}>Agotado</div>}
                      <div style={{ marginTop: 8 }}>
                        <Qty value={l.qty} min={0} onChange={(q) => setQty(l.key, q)} />
                      </div>
                    </div>
                    <div className="stack" style={{ alignItems: 'flex-end', gap: 8 }}>
                      <strong>{money(l.qty * l.price, currency)}</strong>
                      <button className="btn btn-ghost btn-sm" onClick={() => remove(l.key)} aria-label="Quitar">
                        <Icon name="borrar" size={16} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
            {lines.length > 0 && (
              <div className="drawer-foot stack">
                <div className="row between">
                  <span className="muted">Total</span>
                  <strong style={{ fontWeight: 600, fontSize: '1.45rem' }}>{money(total, currency)}</strong>
                </div>
                {!ordersOn ? (
                  <div className="info-box">Los pedidos están en pausa por ahora. Vuelve pronto.</div>
                ) : !user ? (
                  <>
                    <div className="info-box">Para procesar tu pedido inicia sesión o crea tu cuenta (es rápido).</div>
                    <button
                      className="btn btn-primary btn-block"
                      onClick={() => {
                        setOpen(false)
                        nav('/entrar?next=carrito')
                      }}
                    >
                      Entrar / Crear cuenta
                    </button>
                  </>
                ) : (
                  <button className="btn btn-primary btn-block" disabled={!valid.length} onClick={() => setStep('checkout')}>
                    Procesar pedido <Icon name="ir" size={16} />
                  </button>
                )}
              </div>
            )}
          </>
        )}

        {step === 'checkout' && (
          <form className="drawer-body stack" onSubmit={submit} style={{ paddingBottom: 22 }}>
            <label className="field">
              <span>Tu nombre</span>
              <input className="input" value={form.name} maxLength={80} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="name" />
            </label>
            <label className="field">
              <span>Tu WhatsApp</span>
              <input className="input" value={form.phone} maxLength={25} inputMode="tel" placeholder="+507 6000-0000" onChange={(e) => setForm({ ...form, phone: e.target.value })} autoComplete="tel" />
            </label>
            <label className="field">
              <span>Nota (opcional)</span>
              <textarea className="textarea" value={form.note} maxLength={1000} placeholder="Ej: lo quiero para regalo, entrega en…" onChange={(e) => setForm({ ...form, note: e.target.value })} />
            </label>
            <div className="glass card" style={{ padding: 16 }}>
              {valid.map((l) => (
                <div key={l.key} className="row between small" style={{ padding: '3px 0' }}>
                  <span>
                    {l.qty} × {l.name}
                  </span>
                  <span>{money(l.qty * l.price, currency)}</span>
                </div>
              ))}
              <div className="row between" style={{ marginTop: 8, fontWeight: 700 }}>
                <span>Total</span>
                <span>{money(total, currency)}</span>
              </div>
            </div>
            {error && <div className="error-box">{error}</div>}
            <div className="row">
              <button type="button" className="btn btn-ghost" onClick={() => setStep('cart')}>
                <Icon name="volver" size={16} /> Volver
              </button>
              <button className="btn btn-primary grow" disabled={busy}>
                {busy ? 'Enviando…' : 'Confirmar pedido'}
              </button>
            </div>
          </form>
        )}

        {step === 'done' && done && (
          <div className="drawer-body stack" style={{ paddingBottom: 22 }}>
            <span className="empty-ico" style={{ marginTop: 20 }}><Icon name="listo" size={32} /></span>
            <p className="center">
              Tu pedido <strong>#{done.code}</strong> quedó registrado.
              {mode !== 'app' && ' Ahora envíalo por WhatsApp para que te confirmemos.'}
            </p>
            {mode !== 'app' && store?.whatsapp && (
              <>
                <a className="btn btn-wa btn-block" href={whatsappUrl(store.whatsapp, done.text)} target="_blank" rel="noopener noreferrer">
                  <Icon name="chat" size={18} /> Enviar por WhatsApp
                </a>
                {'share' in navigator && (
                  <button
                    className="btn btn-soft btn-block"
                    onClick={async () => {
                      const ok = await shareWithPhotos({ text: done.text, items: done.items, title: `Pedido #${done.code}` })
                      if (!ok) toast('Tu dispositivo no permite compartir fotos; usa el botón verde.', 'info')
                    }}
                  >
                    <Icon name="camara" size={18} /> Enviar con fotos (desde el celular)
                  </button>
                )}
              </>
            )}
            {mode !== 'whatsapp' && (
              <Link className="btn btn-primary btn-block" to={`/mis-pedidos/${done.id}`} onClick={close}>
                Ver mi pedido y chatear
              </Link>
            )}
          </div>
        )}
      </aside>
    </>,
    document.body
  )
}
