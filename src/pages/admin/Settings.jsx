import { useEffect, useState } from 'react'
import { Switch } from '../../components/ui'
import { useToast } from '../../context/ToastContext'
import { useCosts } from '../../hooks/useCosts'
import { backend } from '../../lib/backend'
import { IS_DEMO } from '../../lib/config'
import { friendlyError, money } from '../../lib/format'
import { DEFAULT_PRICING, lotPerKg } from '../../lib/pricing'
import { DEFAULT_RATES, needsRate } from '../../lib/rates'
import { useAdmin } from './adminContext'
import Icon from '../../components/Icon'

const FIELDS = ['name', 'tagline', 'announcement', 'whatsapp', 'instagram', 'currency', 'orderMode', 'ordersEnabled', 'publicCatalog', 'cnyRate', 'usdRate', 'eurRate']

export default function Settings() {
  const { storeId, store } = useAdmin()
  const toast = useToast()
  const [form, setForm] = useState(null)
  const [saving, setSaving] = useState(false)
  const { pricing, loaded, denied } = useCosts(storeId, store)
  const [calc, setCalc] = useState(null)

  useEffect(() => {
    if (store && !form) setForm(Object.fromEntries(FIELDS.map((k) => [k, store[k] ?? ''])))
  }, [store, form])

  useEffect(() => {
    if (store && loaded && !calc) setCalc(pricing)
  }, [store, loaded, pricing, calc])

  if (!store) return <div className="error-box">La tienda “{storeId}” no existe todavía.</div>
  if (!form || !calc) return null

  const set = (k) => (e) => setForm({ ...form, [k]: e?.target ? e.target.value : e })

  const setP = (k) => (e) => setCalc({ ...calc, [k]: e.target.value })
  const setLot = (i, k) => (e) => setCalc({ ...calc, lots: calc.lots.map((l, n) => (n === i ? { ...l, [k]: e.target.value } : l)) })
  const removeLot = (i) => setCalc({ ...calc, lots: calc.lots.filter((_, n) => n !== i) })
  const addLot = () =>
    setCalc({ ...calc, lots: [...calc.lots, { id: `l${Date.now().toString(36)}`, name: '', kg: '', cost: '', days: '' }] })

  async function save(e) {
    e.preventDefault()
    if (calc.lots.some((l) => !(Number(l.kg) > 0) || !(Number(l.cost) > 0)))
      return toast('Cada lote necesita sus kilos y lo que cuesta', 'error')
    if (!form.name.trim()) return toast('La tienda necesita un nombre', 'error')
    setSaving(true)
    try {
      // Primero lo privado: si falla, no se borra el margen que ya estaba guardado
      if (!denied)
        await backend.savePricing(storeId, {
          lots: calc.lots.slice(0, 8).map((l) => ({
            id: l.id,
            name: l.name.trim().slice(0, 40) || `Lote de ${Number(l.kg)} kg`,
            kg: Number(l.kg),
            cost: Number(l.cost),
            days: (l.days || '').trim().slice(0, 40),
          })),
          defaultLot: calc.lots.some((l) => l.id === calc.defaultLot) ? calc.defaultLot : calc.lots[0].id,
          lockerPerLb: Number(calc.lockerPerLb) || 0,
          customsPct: Number(calc.customsPct) || 0,
          payFeePct: Number(calc.payFeePct) || 0,
          bufferPct: Number(calc.bufferPct) || 0,
          margin: Number(calc.margin) || 0,
        })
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
        // Antes vivían aquí, pero este documento es público: ahora son privados
        shippingPerKg: null,
        defaultMargin: null,
      })
      toast('Ajustes guardados')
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
            <input className="input" value={form.announcement} onChange={set('announcement')} maxLength={200} placeholder="Nuevo lote llega el viernes" />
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
          <h3 style={{ margin: 0 }}><Icon name="calculadora" size={18} /> Calculadora Oopbuy</h3>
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
          </div>

          <div>
            <strong>1. De Oopbuy a Miami</strong>
            <p className="small muted" style={{ margin: '4px 0 10px' }}>
              Cuánto cobra Oopbuy por el paquete completo según su peso. Míralo en su <a href="https://oopbuy.com/estimation" target="_blank" rel="noreferrer">estimador</a> y
              actualízalo si cambia. Marca el que usas normalmente.
            </p>
            <div className="stack" style={{ gap: 10 }}>
              {calc.lots.map((l, i) => (
                <div key={l.id} className="lot-row">
                  <label className="lot-pick" title="El que uso normalmente">
                    <input type="radio" name="defaultLot" checked={calc.defaultLot === l.id} onChange={() => setCalc({ ...calc, defaultLot: l.id })} aria-label={`Usar ${l.name || 'este lote'} normalmente`} />
                  </label>
                  <label className="field f-name">
                    <span>Nombre</span>
                    <input className="input" value={l.name} onChange={setLot(i, 'name')} maxLength={40} placeholder="Lote de 10 kg" />
                  </label>
                  <label className="field">
                    <span>Kilos</span>
                    <input className="input" type="number" step="0.1" min="0" inputMode="decimal" value={l.kg} onChange={setLot(i, 'kg')} />
                  </label>
                  <label className="field">
                    <span>Cuesta</span>
                    <input className="input" type="number" step="0.01" min="0" inputMode="decimal" value={l.cost} onChange={setLot(i, 'cost')} />
                  </label>
                  <div className="lot-kg">
                    <small>por kg</small>
                    <strong>{Number(l.kg) > 0 ? money(lotPerKg(l), form.currency) : '—'}</strong>
                  </div>
                  <button type="button" className="btn btn-ghost btn-sm" disabled={calc.lots.length < 2} onClick={() => removeLot(i)} aria-label={`Quitar ${l.name || 'lote'}`}>
                    <Icon name="cerrar" size={16} />
                  </button>
                </div>
              ))}
            </div>
            <div className="row" style={{ marginTop: 10 }}>
              {calc.lots.length < 8 && (
                <button type="button" className="btn btn-soft btn-sm" onClick={addLot}>
                  + Otro lote
                </button>
              )}
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setCalc({ ...calc, lots: DEFAULT_PRICING.lots, defaultLot: DEFAULT_PRICING.defaultLot })}>
                Volver a los precios iniciales
              </button>
            </div>
          </div>

          <strong>2. Lo demás</strong>
          <div className="form-grid">
            <label className="field">
              <span>Miami → Panamá, por libra ({form.currency})</span>
              <input className="input" type="number" step="0.01" min="0" value={calc.lockerPerLb} onChange={setP('lockerPerLb')} />
              <small>Lo que cobra tu casillero</small>
            </label>
            <label className="field">
              <span>Aduana de Panamá %</span>
              <input className="input" type="number" step="0.5" min="0" value={calc.customsPct} onChange={setP('customsPct')} />
              <small>7% de ITBMS más el arancel del producto (0 a 15%)</small>
            </label>
            <label className="field">
              <span>Comisión al pagar en Oopbuy %</span>
              <input className="input" type="number" step="0.1" min="0" value={calc.payFeePct} onChange={setP('payFeePct')} />
              <small>Tarjeta o PayPal</small>
            </label>
            <label className="field">
              <span>Imprevistos %</span>
              <input className="input" type="number" step="1" min="0" value={calc.bufferPct} onChange={setP('bufferPct')} />
              <small>Paquetes perdidos, retenidos o dañados</small>
            </label>
            <label className="field">
              <span>Tu ganancia %</span>
              <input className="input" type="number" step="1" min="0" value={calc.margin} onChange={setP('margin')} />
              <small>Se suma sobre todo lo anterior</small>
            </label>
          </div>
        </div>

        {IS_DEMO && (
          <div className="glass card row between">
            <span>Modo demo: borrar todo y volver a los datos de ejemplo.</span>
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
