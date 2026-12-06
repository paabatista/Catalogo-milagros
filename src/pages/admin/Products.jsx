import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Empty, Loader, ProductStatusBadge, Switch } from '../../components/ui'
import { useToast } from '../../context/ToastContext'
import { backend } from '../../lib/backend'
import { friendlyError, money, normalize } from '../../lib/format'
import { flattenTree, pathLabel, productInSection } from '../../lib/sections'
import { useAdmin } from './adminContext'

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

  const list = useMemo(() => {
    const nq = normalize(q)
    return (products || []).filter((p) => {
      if (filter === 'ocultos' && p.active) return false
      if (filter && filter !== 'ocultos' && !productInSection(p, sections, filter)) return false
      return !nq || normalize(p.name).includes(nq)
    })
  }, [products, q, filter, sections])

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
          + Nuevo producto
        </Link>
      </div>
      <div className="toolbar">
        <label className="search">
          <input className="input" placeholder="Buscar producto…" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <select className="select" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">Todas las secciones</option>
          {flattenTree(sections).map((s) => (
            <option key={s.id} value={s.id}>
              {'\u00a0\u00a0\u00a0'.repeat(s.depth)}
              {s.depth ? '↳ ' : ''}
              {s.emoji} {s.name}
            </option>
          ))}
          <option value="ocultos">🙈 Ocultos</option>
        </select>
      </div>

      {!products ? (
        <Loader />
      ) : list.length === 0 ? (
        <Empty emoji="👗" title={products.length ? 'Sin resultados' : 'Aún no hay productos'}>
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
                      {p.featured && '⭐ '}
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
                  </td>
                  <td className="hide-sm">
                    <ProductStatusBadge product={p} />
                  </td>
                  <td className="hide-sm">
                    <Switch checked={p.active} onChange={(v) => patch(p, { active: v })} />
                  </td>
                  <td className="c-actions">
                    <div className="row" style={{ gap: 4, flexWrap: 'nowrap' }}>
                      <button className="btn btn-ghost btn-sm" title="Destacar" onClick={() => patch(p, { featured: !p.featured })}>
                        {p.featured ? '⭐' : '☆'}
                      </button>
                      <Link to={`/admin/productos/${p.id}`} className="btn btn-ghost btn-sm" title="Editar">
                        ✏️
                      </Link>
                      <button className="btn btn-ghost btn-sm" title="Eliminar" onClick={() => remove(p)}>
                        🗑️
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
