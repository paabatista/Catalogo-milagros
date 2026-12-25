import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ColorPhotos from '../../components/ColorPhotos'
import ImageUploader from '../../components/ImageUploader'
import { Loader, Switch } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { backend } from '../../lib/backend'
import { keepColors } from '../../lib/colorPhotos'
import { MAX_IMAGES } from '../../lib/config'
import { friendlyError, money, splitList } from '../../lib/format'
import { COST_CURRENCIES, rateTo } from '../../lib/rates'
import { flattenTree } from '../../lib/sections'
import { useAdmin } from './adminContext'

const EMPTY = {
  name: '',
  description: '',
  price: '',
  comparePrice: '',
  sectionIds: [],
  images: [],
  sizes: '',
  colors: '',
  tags: '',
  status: 'disponible',
  etaDays: '',
  featured: false,
  active: true,
}

export default function ProductForm() {
  const { id } = useParams()
  const isNew = !id
  const { storeId, store } = useAdmin()
  const { user } = useAuth()
  const toast = useToast()
  const nav = useNavigate()
  const [form, setForm] = useState(EMPTY)
  const [originalImages, setOriginalImages] = useState([])
  const seenImages = useRef(new Map()) // fotos subidas en esta edición
  const [calcOpen, setCalcOpen] = useState(false)
  const [cost, setCost] = useState(() => ({
    amount: '',
    currency: localStorage.getItem('mily:costCurrency') || 'USD',
    weightKg: '',
    oopbuyUrl: '',
    notes: '',
  }))
  const [sections, setSections] = useState([])
  const [loading, setLoading] = useState(!isNew)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const currency = store?.currency || 'USD'

  useEffect(() => backend.subscribeSections(storeId, setSections, () => {}), [storeId])

  useEffect(() => {
    if (isNew) return
    Promise.all([backend.getProduct(storeId, id), backend.getProductCost(storeId, id)]).then(([p, c]) => {
      if (!p) {
        toast('Producto no encontrado', 'error')
        return nav('/admin/productos')
      }
      setForm({
        ...EMPTY,
        ...p,
        price: p.price ?? '',
        comparePrice: p.comparePrice ?? '',
        etaDays: p.etaDays || '',
        sizes: (p.sizes || []).join(', '),
        colors: (p.colors || []).join(', '),
        tags: (p.tags || []).join(', '),
      })
      setOriginalImages(p.images || [])
      if (c) {
        // Los productos viejos solo tenían costCny (yuanes)
        const amount = c.costAmount ?? c.costCny ?? ''
        const currency = c.costCurrency || (c.costCny != null ? 'CNY' : 'USD')
        setCost({ amount, currency, weightKg: c.weightKg ?? '', oopbuyUrl: c.oopbuyUrl || '', notes: c.notes || '' })
        setCalcOpen(!!(amount || c.weightKg || c.oopbuyUrl || c.notes))
      }
      setLoading(false)
    })
  }, [id, isNew, storeId, nav, toast])

  const set = (k) => (e) => setForm({ ...form, [k]: e?.target ? e.target.value : e })
  const toggleSection = (sid) =>
    setForm((f) => ({ ...f, sectionIds: f.sectionIds.includes(sid) ? f.sectionIds.filter((x) => x !== sid) : [...f.sectionIds, sid] }))

  // ---- Calculadora Oopbuy ----
  const costCur = COST_CURRENCIES[cost.currency] ? cost.currency : 'USD'
  const rate = rateTo(store, costCur)
  const perKg = Number(store?.shippingPerKg) || 0
  const margin = Number(store?.defaultMargin) || 40
  const baseCost = (Number(cost.amount) || 0) * rate + (Number(cost.weightKg) || 0) * perKg
  const pickCostCurrency = (c) => {
    localStorage.setItem('mily:costCurrency', c)
    setCost((x) => ({ ...x, currency: c }))
  }
  const suggestedRaw = baseCost * (1 + margin / 100)
  const suggested = suggestedRaw > 1 ? Math.ceil(suggestedRaw) - 0.1 : suggestedRaw
  const profit = (Number(form.price) || 0) - baseCost

  async function save(e) {
    e.preventDefault()
    setError('')
    const price = Number(form.price)
    if (!form.name.trim()) return setError('Ponle un nombre al producto.')
    if (!(price >= 0) || form.price === '') return setError('Escribe un precio válido.')
    if (uploading) return setError('Espera a que terminen de subir las fotos.')
    if (!form.images.length) return setError('Agrega al menos una foto.')
    const compare = form.comparePrice === '' ? null : Number(form.comparePrice)
    const colors = splitList(form.colors)
    const data = {
      name: form.name.trim().slice(0, 120),
      description: form.description.trim().slice(0, 4000),
      price: Math.round(price * 100) / 100,
      comparePrice: compare && compare > price ? Math.round(compare * 100) / 100 : null,
      sectionIds: form.sectionIds.slice(0, 12),
      images: form.images.slice(0, MAX_IMAGES).map((i) => ({ url: i.url, thumb: i.thumb || i.url, path: i.path || '', colors: keepColors(i, colors) })),
      sizes: splitList(form.sizes),
      colors,
      tags: splitList(form.tags.toLowerCase()),
      status: form.status,
      etaDays: form.status === 'encargo' ? Number(form.etaDays) || 0 : 0,
      featured: !!form.featured,
      active: !!form.active,
    }
    setSaving(true)
    try {
      const pid = await backend.saveProduct(storeId, data, id, user.uid)
      if (cost.amount !== '' || cost.weightKg !== '' || cost.oopbuyUrl || cost.notes) {
        await backend.saveProductCost(storeId, pid, {
          costAmount: Number(cost.amount) || 0,
          costCurrency: costCur,
          costCny: costCur === 'CNY' ? Number(cost.amount) || 0 : null,
          weightKg: Number(cost.weightKg) || 0,
          oopbuyUrl: cost.oopbuyUrl.trim().slice(0, 500),
          notes: cost.notes.trim().slice(0, 1000),
          baseCostUsd: Math.round(baseCost * 100) / 100,
        })
      }
      // Borra de Vercel Blob las fotos que quitaste
      const kept = new Set(data.images.map((i) => i.url))
      const all = [...originalImages, ...seenImages.current.values()]
      backend.deleteImages(storeId, all.filter((i, n) => !kept.has(i.url) && all.findIndex((x) => x.url === i.url) === n)).catch(() => {})
      toast(isNew ? 'Producto creado 🎉' : 'Cambios guardados')
      nav('/admin/productos')
    } catch (err) {
      setError(friendlyError(err))
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <Loader />

  return (
    <form onSubmit={save}>
      <div className="admin-head">
        <div>
          <Link to="/admin/productos" className="btn btn-ghost btn-sm">
            ← Productos
          </Link>
          <h1 style={{ fontSize: '2rem', margin: '6px 0 0' }}>{isNew ? 'Nuevo producto' : 'Editar producto'}</h1>
        </div>
        <button className="btn btn-primary" disabled={saving || uploading}>
          {saving ? 'Guardando…' : uploading ? 'Subiendo fotos…' : 'Guardar'}
        </button>
      </div>

      <div className="product-layout" style={{ gridTemplateColumns: '1.3fr 1fr' }}>
        <div className="stack">
          <div className="glass card stack">
            <h3 style={{ margin: 0 }}>Fotos</h3>
            <ImageUploader
              storeId={storeId}
              images={form.images}
              onBusy={setUploading}
              onChange={(update) =>
                setForm((f) => {
                  const images = update(f.images)
                  images.forEach((i) => seenImages.current.set(i.url, i))
                  return { ...f, images }
                })
              }
            />
          </div>

          <div className="glass card stack">
            <label className="field">
              <span>Nombre</span>
              <input className="input" value={form.name} onChange={set('name')} maxLength={120} placeholder="Ej: Vestido lino celeste" />
            </label>
            <label className="field">
              <span>Descripción</span>
              <textarea className="textarea" value={form.description} onChange={set('description')} maxLength={4000} placeholder="Tela, medidas, cómo queda, cuidados…" />
            </label>
            <div className="form-grid">
              <label className="field">
                <span>Tallas</span>
                <input className="input" value={form.sizes} onChange={set('sizes')} placeholder="S, M, L" />
                <small>Separadas por coma</small>
              </label>
              <label className="field">
                <span>Colores</span>
                <input className="input" value={form.colors} onChange={set('colors')} placeholder="Celeste, Blanco" />
                <small>Separados por coma (hasta 20)</small>
              </label>
            </div>
            <ColorPhotos
              colors={[...new Set(splitList(form.colors))]}
              images={form.images}
              onChange={(update) => setForm((f) => ({ ...f, images: update(f.images) }))}
            />
            <label className="field">
              <span>Etiquetas</span>
              <input className="input" value={form.tags} onChange={set('tags')} placeholder="nuevo, top ventas" />
              <small>“nuevo” muestra la etiqueta Nuevo en la tarjeta</small>
            </label>
          </div>
        </div>

        <div className="stack">
          <div className="glass card stack">
            <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
              <label className="field">
                <span>Precio de venta ({currency})</span>
                <input className="input" type="number" step="0.01" min="0" value={form.price} onChange={set('price')} placeholder="0.00" style={{ fontWeight: 700, fontSize: '1.1rem' }} />
              </label>
              <label className="field">
                <span>Precio antes</span>
                <input className="input" type="number" step="0.01" min="0" value={form.comparePrice} onChange={set('comparePrice')} placeholder="Opcional" />
              </label>
            </div>
            <small className="muted" style={{ marginTop: -6 }}>
              El precio final que verá el cliente, ya con tu envío y tu ganancia. Lo decides tú. “Precio antes” sirve para mostrar una oferta tachada.
            </small>
            <label className="field">
              <span>Disponibilidad</span>
              <select className="select" value={form.status} onChange={set('status')}>
                <option value="disponible">Disponible (lo tengo)</option>
                <option value="encargo">Por encargo (se pide a Oopbuy)</option>
                <option value="agotado">Agotado</option>
              </select>
            </label>
            {form.status === 'encargo' && (
              <label className="field">
                <span>Días aprox. de llegada</span>
                <input className="input" type="number" min="0" value={form.etaDays} onChange={set('etaDays')} placeholder="15" />
              </label>
            )}
            <Switch checked={form.active} onChange={(v) => setForm({ ...form, active: v })}>
              Visible en el catálogo
            </Switch>
            <Switch checked={form.featured} onChange={(v) => setForm({ ...form, featured: v })}>
              ⭐ Destacado
            </Switch>
          </div>

          <div className="glass card stack">
            <h3 style={{ margin: 0 }}>Secciones</h3>
            {sections.length === 0 ? (
              <p className="small muted" style={{ margin: 0 }}>
                Crea secciones primero en <Link to="/admin/secciones">Secciones</Link>.
              </p>
            ) : (
              <div className="stack section-picker" style={{ gap: 6 }}>
                {flattenTree(sections).map((s) => (
                  <div key={s.id} style={{ paddingLeft: s.depth * 22 }}>
                    <button
                      type="button"
                      className={`chip chip-option ${form.sectionIds.includes(s.id) ? 'active' : ''} ${s.depth ? 'chip-sub' : ''}`}
                      onClick={() => toggleSection(s.id)}
                    >
                      {s.depth ? '↳ ' : ''}
                      {s.emoji} {s.name}
                    </button>
                  </div>
                ))}
                <p className="small muted" style={{ margin: '4px 0 0' }}>
                  Si eliges una subcategoría, el producto también aparece en las secciones de arriba.
                </p>
              </div>
            )}
          </div>

          <details className="calc stack" open={calcOpen} onToggle={(e) => setCalcOpen(e.currentTarget.open)}>
            <summary className="row between" style={{ cursor: 'pointer', listStyle: 'none' }}>
              <h3 style={{ margin: 0 }}>🧮 Ayuda para calcular (opcional)</h3>
              <span className="badge badge-muted">{calcOpen ? 'Privado ▲' : 'Abrir ▼'}</span>
            </summary>
            <p className="small" style={{ margin: '10px 0 0' }}>
              Solo te sugiere un precio. Nada de esto lo ve el cliente y no cambia tu precio a menos que toques “Usar precio sugerido”.
            </p>
            <div className="field">
              <span>¿En qué moneda te salió el precio?</span>
              <div className="row" style={{ gap: 6 }} role="radiogroup" aria-label="Moneda del costo">
                {Object.entries(COST_CURRENCIES).map(([k, v]) => (
                  <button
                    key={k}
                    type="button"
                    role="radio"
                    aria-checked={costCur === k}
                    className={`chip chip-option ${costCur === k ? 'active' : ''}`}
                    onClick={() => pickCostCurrency(k)}
                  >
                    {v.symbol} {v.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
              <label className="field">
                <span>Costo ({COST_CURRENCIES[costCur].symbol})</span>
                <input className="input" type="number" step="0.01" min="0" inputMode="decimal" value={cost.amount} onChange={(e) => setCost({ ...cost, amount: e.target.value })} />
              </label>
              <label className="field">
                <span>Peso (kg)</span>
                <input className="input" type="number" step="0.01" min="0" value={cost.weightKg} onChange={(e) => setCost({ ...cost, weightKg: e.target.value })} />
              </label>
            </div>
            <label className="field">
              <span>Enlace en Oopbuy</span>
              <input className="input" value={cost.oopbuyUrl} onChange={(e) => setCost({ ...cost, oopbuyUrl: e.target.value })} placeholder="https://…" />
            </label>
            <div className="small muted">
              {rate !== 1 && <>Tasa {COST_CURRENCIES[costCur].symbol}1 = {money(rate, currency)} · </>}
              Envío {money(perKg, currency)}/kg · Margen {margin}% <Link to="/admin/ajustes">(cambiar)</Link>
            </div>
            <div className="row between">
              <div>
                <div className="small muted">Costo puesto aquí</div>
                <strong>{money(baseCost, currency)}</strong>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div className="small muted">Precio sugerido</div>
                <div className="calc-result">{money(suggested, currency)}</div>
              </div>
            </div>
            {baseCost > 0 && (
              <div className="row between">
                <button type="button" className="btn btn-soft btn-sm" onClick={() => setForm({ ...form, price: suggested.toFixed(2) })}>
                  Usar precio sugerido
                </button>
                {form.price !== '' && (
                  <span className="small" style={{ color: profit >= 0 ? '#18805b' : '#c2385d', fontWeight: 700 }}>
                    Ganancia: {money(profit, currency)}
                  </span>
                )}
              </div>
            )}
            <label className="field">
              <span>Notas internas</span>
              <input className="input" value={cost.notes} onChange={(e) => setCost({ ...cost, notes: e.target.value })} placeholder="Proveedor, lote, etc." />
            </label>
          </details>

          {error && <div className="error-box">{error}</div>}
          <button className="btn btn-primary btn-block" disabled={saving || uploading}>
            {saving ? 'Guardando…' : uploading ? 'Subiendo fotos…' : isNew ? 'Crear producto' : 'Guardar cambios'}
          </button>
        </div>
      </div>
    </form>
  )
}
