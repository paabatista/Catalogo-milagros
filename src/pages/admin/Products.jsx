import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Empty, Loader, ProductStatusBadge, Switch } from '../../components/ui'
import { useToast } from '../../context/ToastContext'
import { useCosts } from '../../hooks/useCosts'
import { backend } from '../../lib/backend'
import { friendlyError, money, normalize } from '../../lib/format'
import { productProfit } from '../../lib/pricing'
import { flattenTree, pathLabel, productInSection } from '../../lib/sections'
import { useAdmin } from './adminContext'
import Icon from '../../components/Icon'

export default function Products() {
  const { storeId, store } = useAdmin()
  const toast = useToast()
  const [products, setProducts] = useState(null)
  const [sections, setSections] = useState([])
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('')
  const currency = store?.currency || 'USD'

  useEffect(() => backend.subscribeProducts(storeId, { all: true }, setProducts, (e) => toast(friendlyError(e), 'error')), [storeId, toast])
  useEffect(() => backend.subscribeSections(storeId, setSections, () => {}), [storeId])

  const { costs, pricing, loaded, denied } = useCosts(storeId, store)
  const showProfit = loaded && !denied
  const profits = useMemo(
    () => Object.fromEntries((products || []).map((p) => [p.id, productProfit(p.price, costs[p.id], pricing, store)])),
    [products, costs, pricing, store]
  )
  const losing = (products || []).filter((p) => profits[p.id]?.profit < 0).length
  const incomplete = (products || []).filter((p) => profits[p.id]?.state !== 'ok').length

  const list = useMemo(() => {
    const nq = normalize(q)
    return (products || []).filter((p) => {
      if (filter === 'ocultos' && p.active) return false
      if (filter === 'perdida') return profits[p.id]?.profit < 0 && (!nq || normalize(p.name).includes(nq))
      if (filter === 'incompletos') return profits[p.id]?.state !== 'ok' && (!nq || normalize(p.name).includes(nq))
      if (filter && filter !== 'ocultos' && !productInSection(p, sections, filter)) return false
      return !nq || normalize(p.name).includes(nq)
    })
  }, [products, q, filter, sections, profits])

  const patch = (p, data) =>
    backend
      .saveProduct(storeId, data, p.id)
      .catch((e) => toast(friendlyError(e), 'error'))

  async function remove(p) {
    if (!confirm(`¿Eliminar “${p.name}”? Se borran también sus fotos.`)) return
    try {
      await backend.deleteProduct(storeId, p)
      toast('Producto eliminado', 'info')
    } catch (e) {
      toast(friendlyError(e), 'error')
    }
  }

  return (
    <div>
      <div className="admin-head">
        <h1 style={{ fontSize: '2rem', margin: 0 }}>Productos</h1>
        <Link to="/admin/productos/nuevo" className="btn btn-primary">
          <Icon name="mas" size={16} /> Nuevo producto
        </Link>
      </div>
      <div className="toolbar">
        <label className="search">
          <Icon name="buscar" size={18} />
          <input className="input" placeholder="Buscar producto…" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <select className="select" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">Todas las secciones</option>
          {flattenTree(sections).map((s) => (
            <option key={s.id} value={s.id}>
              {'\u00a0\u00a0\u00a0'.repeat(s.depth)}
              {s.name}
            </option>
          ))}
          <option value="ocultos">Ocultos</option>
          {showProfit && <option value="perdida">Con pérdida ({losing})</option>}
          {showProfit && <option value="incompletos">Falta costo o peso ({incomplete})</option>}
        </select>
      </div>

      {showProfit && losing > 0 && filter !== 'perdida' && (
        <div className="error-box row between" style={{ marginBottom: 14 }}>
          <span>
            <strong>{losing === 1 ? '1 producto se vende' : `${losing} productos se venden`} por menos de lo que cuesta traerlo.</strong>
          </span>
          <button className="btn btn-soft btn-sm" onClick={() => setFilter('perdida')}>
            Ver cuáles
          </button>
        </div>
      )}

      {!products ? (
        <Loader />
      ) : list.length === 0 ? (
        <Empty icon="vestido" title={products.length ? 'Sin resultados' : 'Aún no hay productos'}>
          {!products.length && (
            <Link to="/admin/productos/nuevo" className="btn btn-primary">
              Agregar el primero
            </Link>
          )}
        </Empty>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table className="table table-products">
            <thead>
              <tr>
                <th />
                <th>Producto</th>
                <th>Precio</th>
                <th className="hide-sm">Estado</th>
                <th className="hide-sm">Visible</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id}>
                  <td className="c-img">{p.images?.[0] ? <img className="thumb" src={p.images[0].thumb || p.images[0].url} alt="" /> : <span className="thumb" style={{ display: 'block' }} />}</td>
                  <td className="c-name">
                    <Link to={`/admin/productos/${p.id}`} style={{ fontWeight: 600 }}>
                      {p.featured && <Icon name="estrella" size={13} filled className="star-on" />}{' '}
                      {p.name}
                    </Link>
                    <div className="muted small">
                      {sections
                        .filter((s) => p.sectionIds?.includes(s.id))
                        .map((s) => pathLabel(sections, s.id))
                        .join(' · ')}
                    </div>
                  </td>
                  <td className="c-price">
                    <strong>{money(p.price, currency)}</strong>
                    {showProfit && <Profit data={profits[p.id]} currency={currency} />}
                  </td>
                  <td className="hide-sm">
                    <ProductStatusBadge product={p} />
                  </td>
                  <td className="hide-sm">
                    <Switch checked={p.active} onChange={(v) => patch(p, { active: v })} />
                  </td>
                  <td className="c-actions">
                    <div className="row" style={{ gap: 4, flexWrap: 'nowrap' }}>
                      <button className="btn btn-ghost btn-sm" title="Destacar" aria-label="Destacar" onClick={() => patch(p, { featured: !p.featured })}>
                        <Icon name="estrella" size={16} filled={p.featured} className={p.featured ? 'star-on' : ''} />
                      </button>
                      <Link to={`/admin/productos/${p.id}`} className="btn btn-ghost btn-sm" title="Editar" aria-label="Editar">
                        <Icon name="editar" size={16} />
                      </Link>
                      <button className="btn btn-ghost btn-sm" title="Eliminar" aria-label="Eliminar" onClick={() => remove(p)}>
                        <Icon name="borrar" size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

/** Lo que se gana con cada unidad, con las tarifas de envío de hoy. Solo lo ve el equipo. */
function Profit({ data, currency }) {
  if (!data) return null
  if (data.state === 'sin-costo') return <div className="small muted">Sin costo anotado</div>
  if (data.profit < 0)
    return (
      <div className="small loss">
        Pierdes {money(-data.profit, currency)}
        {data.state === 'sin-peso' && ' o más'}
      </div>
    )
  if (data.state === 'sin-peso') return <div className="small warn">Falta el peso</div>
  return <div className="small gain">Ganas {money(data.profit, currency)}</div>
}
