import { useEffect, useState } from 'react'
import { Switch } from '../../components/ui'
import { useToast } from '../../context/ToastContext'
import { backend } from '../../lib/backend'
import { IS_DEMO } from '../../lib/config'
import { friendlyError } from '../../lib/format'
import { DEFAULT_RATES, needsRate } from '../../lib/rates'
import { useAdmin } from './adminContext'

const FIELDS = ['name', 'tagline', 'announcement', 'whatsapp', 'instagram', 'currency', 'orderMode', 'ordersEnabled', 'publicCatalog', 'cnyRate', 'usdRate', 'eurRate', 'shippingPerKg', 'defaultMargin']

export default function Settings() {
  const { storeId, store } = useAdmin()
  const toast = useToast()
  const [form, setForm] = useState(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (store && !form) setForm(Object.fromEntries(FIELDS.map((k) => [k, store[k] ?? ''])))
  }, [store, form])

  if (!store) return <div className="error-box">La tienda “{storeId}” no existe todavía.</div>
  if (!form) return null

  const set = (k) => (e) => setForm({ ...form, [k]: e?.target ? e.target.value : e })

  async function save(e) {
    e.preventDefault()
    if (!form.name.trim()) return toast('La tienda necesita un nombre', 'error')
    setSaving(true)
    try {
      await backend.updateStore(storeId, {
        name: form.name.trim().slice(0, 60),
        tagline: (form.tagline || '').slice(0, 140),
        announcement: (form.announcement || '').slice(0, 200),
        whatsapp: (form.whatsapp || '').replace(/[^\d+]/g, '').slice(0, 20),
        instagram: (form.instagram || '').replace('@', '').slice(0, 40),
        currency: form.currency || 'USD',
        orderMode: form.orderMode || 'ambos',
        ordersEnabled: form.ordersEnabled !== false,
        publicCatalog: form.publicCatalog !== false,
        cnyRate: Number(form.cnyRate) || DEFAULT_RATES.cnyRate,
        usdRate: Number(form.usdRate) || DEFAULT_RATES.usdRate,
        eurRate: Number(form.eurRate) || DEFAULT_RATES.eurRate,
        shippingPerKg: Number(form.shippingPerKg) || 0,
        defaultMargin: Number(form.defaultMargin) || 0,
      })
      toast('Ajustes guardados 🌸')
    } catch (err) {
      toast(friendlyError(err), 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={save}>
      <div className="admin-head">
        <h1 style={{ fontSize: '2rem', margin: 0 }}>Ajustes de la tienda</h1>
        <button className="btn btn-primary" disabled={saving}>
          {saving ? 'Guardando…' : 'Guardar'}
        </button>
      </div>

      <div className="stack">
        <div className="glass card stack">
          <h3 style={{ margin: 0 }}>Tienda</h3>
          <div className="form-grid">
            <label className="field">
              <span>Nombre</span>
              <input className="input" value={form.name} onChange={set('name')} maxLength={60} />
            </label>
            <label className="field">
              <span>Moneda</span>
              <select className="select" value={form.currency} onChange={set('currency')}>
                <option value="USD">USD $</option>
                <option value="PAB">PAB B/.</option>
                <option value="EUR">EUR €</option>
                <option value="MXN">MXN $</option>
                <option value="COP">COP $</option>
              </select>
            </label>
          </div>
          <label className="field">
            <span>Frase de bienvenida</span>
            <input className="input" value={form.tagline} onChange={set('tagline')} maxLength={140} />
          </label>
          <label className="field">
            <span>Anuncio (aparece arriba del catálogo)</span>
            <input className="input" value={form.announcement} onChange={set('announcement')} maxLength={200} placeholder="🌸 Nuevo lote llega el viernes" />
          </label>
          <div className="form-grid">
            <label className="field">
              <span>WhatsApp de la tienda</span>
              <input className="input" value={form.whatsapp} onChange={set('whatsapp')} inputMode="tel" placeholder="50760000000" />
              <small>Con código de país, sin espacios. Ej: 507 + número</small>
            </label>
            <label className="field">
              <span>Instagram</span>
              <input className="input" value={form.instagram} onChange={set('instagram')} placeholder="usuario" />
            </label>
          </div>
        </div>

        <div className="glass card stack">
          <h3 style={{ margin: 0 }}>Pedidos</h3>
          <Switch checked={form.ordersEnabled !== false} onChange={set('ordersEnabled')}>
            Recibir pedidos (apágalo para pausar las ventas)
          </Switch>
          <label className="field">
            <span>¿Cómo se procesan los pedidos?</span>
            <select className="select" value={form.orderMode} onChange={set('orderMode')}>
              <option value="ambos">WhatsApp + chat dentro de la app</option>
              <option value="whatsapp">Solo por WhatsApp</option>
              <option value="app">Solo chat dentro de la app</option>
            </select>
            <small>En todos los casos el pedido queda guardado en el panel.</small>
          </label>
          <Switch checked={form.publicCatalog !== false} onChange={set('publicCatalog')}>
            Catálogo público (si lo apagas, solo usuarios con sesión ven productos)
          </Switch>
        </div>

        <div className="glass card stack">
          <h3 style={{ margin: 0 }}>🧮 Calculadora Oopbuy</h3>
          <p className="small" style={{ margin: 0 }}>
            Las tasas pasan el costo (en dólares, yuanes o euros) a la moneda de tu tienda. Si es la misma moneda de tu tienda, no hace falta tasa.
          </p>
          <div className="form-grid">
            {needsRate(form, 'CNY') && (
              <label className="field">
                <span>Tasa: ¥1 yuan = ? {form.currency}</span>
                <input className="input" type="number" step="0.0001" min="0" value={form.cnyRate} placeholder={String(DEFAULT_RATES.cnyRate)} onChange={set('cnyRate')} />
              </label>
            )}
            {needsRate(form, 'USD') && (
              <label className="field">
                <span>Tasa: US$1 dólar = ? {form.currency}</span>
                <input className="input" type="number" step="0.0001" min="0" value={form.usdRate} placeholder={String(DEFAULT_RATES.usdRate)} onChange={set('usdRate')} />
              </label>
            )}
            {needsRate(form, 'EUR') && (
              <label className="field">
                <span>Tasa: €1 euro = ? {form.currency}</span>
                <input className="input" type="number" step="0.0001" min="0" value={form.eurRate} placeholder={String(DEFAULT_RATES.eurRate)} onChange={set('eurRate')} />
              </label>
            )}
            <label className="field">
              <span>Envío por kg ({form.currency})</span>
              <input className="input" type="number" step="0.01" min="0" value={form.shippingPerKg} onChange={set('shippingPerKg')} />
            </label>
            <label className="field">
              <span>Margen de ganancia %</span>
              <input className="input" type="number" step="1" min="0" value={form.defaultMargin} onChange={set('defaultMargin')} />
            </label>
          </div>
        </div>

        {IS_DEMO && (
          <div className="glass card row between">
            <span>🧪 Modo demo: borrar todo y volver a los datos de ejemplo.</span>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                if (confirm('¿Reiniciar la demo? Se borran los cambios hechos en este navegador.')) {
                  backend.resetDemo()
                  location.href = '/'
                }
              }}
            >
              Reiniciar demo
            </button>
          </div>
        )}
      </div>
    </form>
  )
}
