import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import { Empty } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useStore } from '../context/StoreContext'
import { useToast } from '../context/ToastContext'
import { backend } from '../lib/backend'
import { friendlyError, normalize } from '../lib/format'
import { childrenOf, pathOf, productInSection } from '../lib/sections'
import Icon from '../components/Icon'
import { sectionIcon, toneOf } from '../lib/sectionIcons'

export default function Catalog() {
  const { store, storeId, sections, products, loadingProducts, loadingStore, error } = useStore()
  const { user, isSuper } = useAuth()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState('')
  const [sort, setSort] = useState('nuevo')
  const [onlyAvailable, setOnlyAvailable] = useState(false)
  const section = params.get('s') || ''
  const path = section && section !== 'ofertas' ? pathOf(sections, section) : []
  const current = path[path.length - 1]
  const tone = toneOf(sections, section)

  // En celular, que cada fila de secciones deslice hasta la ficha elegida
  useEffect(() => {
    document.querySelectorAll('.chips').forEach((row) => {
      const chip = row.querySelector('.chip.active')
      if (chip && row.scrollWidth > row.clientWidth) row.scrollLeft = chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2
    })
  }, [section, sections])

  const filtered = useMemo(() => {
    const nq = normalize(q)
    let list = products.filter((p) => {
      if (section === 'ofertas') {
        if (!(p.comparePrice > p.price)) return false
      } else if (section && !productInSection(p, sections, section)) return false
      if (onlyAvailable && p.status !== 'disponible') return false
      if (nq && !normalize(`${p.name} ${p.description} ${(p.tags || []).join(' ')} ${(p.colors || []).join(' ')}`).includes(nq)) return false
      return true
    })
    if (sort === 'precio-asc') list = [...list].sort((a, b) => a.price - b.price)
    if (sort === 'precio-desc') list = [...list].sort((a, b) => b.price - a.price)
    if (sort === 'destacados') list = [...list].sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0))
    return list
  }, [products, section, q, sort, onlyAvailable, sections])

  const featured = products.filter((p) => p.featured).slice(0, 1)[0]
  const roots = childrenOf(sections, null)
  const hasSales = products.some((p) => p.comparePrice > p.price)

  // Tienda aún no creada (Firebase recién configurado)
  if (!loadingStore && !store) {
    return (
      <div className="container page">
        <Empty icon="tienda" title="La tienda aún no está creada">
          {isSuper ? (
            <button
              className="btn btn-primary"
              style={{ marginTop: 14 }}
              onClick={() =>
                backend
                  .createStore(storeId, { name: 'Shopping Mily', tagline: 'Moda bonita, elegida con cariño', whatsapp: '' })
                  .then(() => toast('Tienda creada'))
                  .catch((e) => toast(friendlyError(e), 'error'))
              }
            >
              Crear tienda “{storeId}”
            </button>
          ) : (
            <p>Vuelve pronto</p>
          )}
        </Empty>
      </div>
    )
  }

  if (store && store.publicCatalog === false && !user) {
    return (
      <div className="container page">
        <Empty icon="candado" title="Catálogo privado">
          <p>Inicia sesión para ver los productos.</p>
          <Link to="/entrar" className="btn btn-primary">
            Entrar
          </Link>
        </Empty>
      </div>
    )
  }

  return (
    <div className="container page" style={{ paddingTop: 6 }}>
      <section className="hero">
        <div>
          {store?.announcement && <div className="announce glass">{store.announcement}</div>}
          <h1>
            Encuentra algo <em>lindo</em> para ti
          </h1>
          <p className="tagline">{store?.tagline || 'Moda bonita, elegida con cariño y traída para ti.'}</p>
          <div className="row">
            <a href="#productos" className="btn btn-primary">
              <Icon name="bolsa" size={18} /> Ver catálogo
            </a>
            {store?.whatsapp && (
              <a className="btn btn-line" href={`https://wa.me/${store.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer">
                <Icon name="chat" size={18} /> Escríbenos
              </a>
            )}
          </div>
        </div>
        {featured && (
          <Link to={`/p/${featured.id}`} className="hero-card glass hide-mobile" style={{ display: 'grid', gridTemplateColumns: '130px 1fr', gap: 18, alignItems: 'center' }}>
            {featured.images?.[0] && <img src={featured.images[0].thumb || featured.images[0].url} alt="" style={{ width: 130, height: 160, objectFit: 'cover', borderRadius: 18 }} />}
            <div style={{ position: 'relative' }}>
              <span className="badge badge-new"><Icon name="estrella" size={12} /> Destacado</span>
              <h3 style={{ marginTop: 10 }}>{featured.name}</h3>
              <p className="small" style={{ margin: 0 }}>{(featured.description || '').slice(0, 90)}</p>
            </div>
          </Link>
        )}
      </section>

      <div id="productos" className="chips chips-main" role="tablist" aria-label="Secciones">
        <button className={`chip ${!section ? 'active' : ''}`} onClick={() => setParams({})}>
          <Icon name="todo" size={16} /> Todo
        </button>
        {hasSales && (
          <button className={`chip ${section === 'ofertas' ? 'active' : ''}`} onClick={() => setParams({ s: 'ofertas' })}>
            <Icon name="etiqueta" size={16} /> Ofertas
          </button>
        )}
        {roots.map((s) => (
          <button key={s.id} data-tone={toneOf(sections, s.id)} className={`chip ${path[0]?.id === s.id ? 'active' : ''}`} onClick={() => setParams({ s: s.id })}>
            <Icon name={sectionIcon(s)} size={16} /> {s.name}
          </button>
        ))}
      </div>

      {current && (
        <div className="cat-band" data-tone={tone}>
          <Icon name={sectionIcon(current) || sectionIcon(path[0])} size={34} />
          <div>
            <h2>{current.name}</h2>
            {path.length > 1 && <small>{path.slice(0, -1).map((s) => s.name).join(' › ')}</small>}
          </div>
        </div>
      )}

      {/* Subcategorías: una fila por cada nivel elegido */}
      {path.map((node) => {
        const kids = childrenOf(sections, node.id)
        if (!kids.length) return null
        const chosen = path.find((x) => x.parentId === node.id)
        return (
          <div key={node.id} data-tone={tone} className="chips chips-sub" role="tablist" aria-label={`Subcategorías de ${node.name}`}>
            <button className={`chip chip-sm ${!chosen ? 'active' : ''}`} onClick={() => setParams({ s: node.id })}>
              Todo {node.name}
            </button>
            {kids.map((k) => (
              <button key={k.id} className={`chip chip-sm ${chosen?.id === k.id ? 'active' : ''}`} onClick={() => setParams({ s: k.id })}>
                <Icon name={sectionIcon(k)} size={14} /> {k.name}
              </button>
            ))}
          </div>
        )
      })}

      <div className="toolbar">
        <label className="search">
          <Icon name="buscar" size={18} />
          <input className="input" placeholder="Buscar vestidos, tenis, colores…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar" />
        </label>
        <select className="select" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Ordenar">
          <option value="nuevo">Más nuevos</option>
          <option value="destacados">Destacados</option>
          <option value="precio-asc">Precio: menor a mayor</option>
          <option value="precio-desc">Precio: mayor a menor</option>
        </select>
        <button className={`chip chip-option ${onlyAvailable ? 'active' : ''}`} onClick={() => setOnlyAvailable((v) => !v)}>
          Solo disponibles
        </button>
      </div>

      {!section && roots.length > 1 && (
        <nav className="section-line" aria-label="Ir a una sección">
          <div>
            {roots.map((s) => (
              <button key={s.id} onClick={() => setParams({ s: s.id })}>
                {s.name}
              </button>
            ))}
          </div>
        </nav>
      )}

      {error ? (
        <Empty icon="alerta" title="No pudimos cargar el catálogo">
          {friendlyError(error)}
        </Empty>
      ) : loadingProducts ? (
        <div className="grid">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="skeleton" style={{ aspectRatio: '4/6' }} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Empty icon="sinresultados" title="No encontramos productos">
          Prueba con otra búsqueda o sección.
        </Empty>
      ) : (
        <div className="grid">
          {filtered.map((p, i) => (
            <ProductCard key={p.id} product={p} index={i} />
          ))}
        </div>
      )}
    </div>
  )
}
