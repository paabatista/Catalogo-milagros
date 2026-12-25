import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import { Empty, Loader, ProductStatusBadge, Qty } from '../components/ui'
import { useCart } from '../context/CartContext'
import { useStore } from '../context/StoreContext'
import { useToast } from '../context/ToastContext'
import { backend } from '../lib/backend'
import { money } from '../lib/format'

export default function ProductPage() {
  const { id } = useParams()
  const { storeId, products, sections, currency, store } = useStore()
  const { add, setOpen, toggleFav, isFav } = useCart()
  const toast = useToast()
  const [product, setProduct] = useState(() => products.find((p) => p.id === id))
  const [loading, setLoading] = useState(!product)
  const [img, setImg] = useState(0)
  const [size, setSize] = useState('')
  const [color, setColor] = useState('')
  const [qty, setQty] = useState(1)

  useEffect(() => {
    const found = products.find((p) => p.id === id)
    if (found) {
      setProduct(found)
      setLoading(false)
      return
    }
    backend.getProduct(storeId, id).then((p) => {
      setProduct(p && p.active ? p : null)
      setLoading(false)
    })
  }, [id, products, storeId])

  useEffect(() => {
    setImg(0)
    setQty(1)
    setSize(product?.sizes?.length === 1 ? product.sizes[0] : '')
    setColor(product?.colors?.length === 1 ? product.colors[0] : '')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [product?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) return <Loader />
  if (!product)
    return (
      <div className="container page">
        <Empty emoji="🥺" title="Este producto ya no está disponible">
          <Link to="/" className="btn btn-primary">
            Volver al catálogo
          </Link>
        </Empty>
      </div>
    )

  const needSize = product.sizes?.length > 0 && !size
  const needColor = product.colors?.length > 0 && !color
  const soldOut = product.status === 'agotado'
  const onSale = product.comparePrice > product.price
  const related = products.filter((p) => p.id !== product.id && p.sectionIds?.some((s) => product.sectionIds?.includes(s))).slice(0, 4)
  const sectionNames = sections.filter((s) => product.sectionIds?.includes(s.id))

  function addToCart(openCart) {
    if (needSize) return toast('Elige una talla', 'info')
    if (needColor) return toast('Elige un color', 'info')
    add(product, { size, color, qty })
    toast('Agregado al carrito')
    if (openCart) setOpen(true)
  }

  async function share() {
    const url = window.location.href
    try {
      if (navigator.share) await navigator.share({ title: product.name, text: `Mira esto en ${store?.name || 'Catálogo Mily'} 💙`, url })
      else {
        await navigator.clipboard.writeText(url)
        toast('Enlace copiado')
      }
    } catch {
      /* cancelado */
    }
  }

  return (
    <div className="container page">
      <Link to="/" className="btn btn-ghost btn-sm" style={{ marginBottom: 14 }}>
        ← Catálogo
      </Link>
      <div className="product-layout">
        <div>
          <div className="gallery-main glass">{product.images?.[img] && <img src={product.images[img].url} alt={product.name} />}</div>
          {product.images?.length > 1 && (
            <div className="thumbs">
              {product.images.map((im, i) => (
                <button key={i} className={i === img ? 'active' : ''} onClick={() => setImg(i)} aria-label={`Foto ${i + 1}`}>
                  <img src={im.thumb || im.url} alt="" loading="lazy" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="glass card stack" style={{ padding: 28 }}>
          <div className="row">
            {sectionNames.map((s) => (
              <Link key={s.id} to={`/?s=${s.id}`} className="badge badge-new">
                {s.emoji} {s.name}
              </Link>
            ))}
            <ProductStatusBadge product={product} />
          </div>
          <h1 style={{ fontSize: 'clamp(1.7rem,3.4vw,2.5rem)', margin: 0 }}>{product.name}</h1>
          <div className="p-price" style={{ marginTop: 0 }}>
            <strong style={{ fontSize: '2rem' }}>{money(product.price, currency)}</strong>
            {onSale && <s style={{ fontSize: '1.1rem' }}>{money(product.comparePrice, currency)}</s>}
            {onSale && <span className="badge badge-sale">Ahorras {money(product.comparePrice - product.price, currency)}</span>}
          </div>
          {product.status === 'encargo' && (
            <div className="info-box">
              ✈️ <strong>Producto por encargo{product.etaDays ? `: llega en aprox. ${product.etaDays} días` : ''}.</strong> Te avisamos cuando esté listo.
            </div>
          )}
          {product.description && <p style={{ whiteSpace: 'pre-line', margin: 0 }}>{product.description}</p>}

          {product.sizes?.length > 0 && (
            <div className="stack" style={{ gap: 8 }}>
              <strong className="small">Talla</strong>
              <div className="row" style={{ gap: 8 }}>
                {product.sizes.map((s) => (
                  <button key={s} className={`chip chip-option ${size === s ? 'active' : ''}`} onClick={() => setSize(s)}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
          {product.colors?.length > 0 && (
            <div className="stack" style={{ gap: 8 }}>
              <strong className="small">Color</strong>
              <div className="row" style={{ gap: 8 }}>
                {product.colors.map((c) => (
                  <button key={c} className={`chip chip-option ${color === c ? 'active' : ''}`} onClick={() => setColor(c)}>
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}

          {!soldOut ? (
            <>
              <div className="row">
                <Qty value={qty} onChange={setQty} />
                <button className="btn btn-primary grow" onClick={() => addToCart(false)}>
                  Agregar al carrito
                </button>
              </div>
              <button className="btn btn-soft" onClick={() => addToCart(true)}>
                Comprar ahora
              </button>
            </>
          ) : (
            <div className="info-box">Este producto está agotado por ahora 🥺 Escríbenos si lo quieres por encargo.</div>
          )}
          <div className="row">
            <button className="btn btn-ghost btn-sm" onClick={() => toggleFav(product.id)}>
              {isFav(product.id) ? '💙 En favoritos' : '🤍 Guardar'}
            </button>
            <button className="btn btn-ghost btn-sm" onClick={share}>
              ↗ Compartir
            </button>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section style={{ marginTop: 50 }}>
          <h2>También te puede gustar</h2>
          <div className="grid">
            {related.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
