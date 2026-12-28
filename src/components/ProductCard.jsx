import { Link } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { useStore } from '../context/StoreContext'
import { useToast } from '../context/ToastContext'
import { money } from '../lib/format'
import { ProductStatusBadge } from './ui'
import Icon from './Icon'

export default function ProductCard({ product, index = 0 }) {
  const { add, toggleFav, isFav } = useCart()
  const { currency } = useStore()
  const toast = useToast()
  const fav = isFav(product.id)
  const onSale = product.comparePrice && product.comparePrice > product.price
  const needsOptions = (product.sizes?.length || 0) > 1 || (product.colors?.length || 0) > 1
  const soldOut = product.status === 'agotado'

  return (
    <article className="p-card glass" style={{ animationDelay: `${Math.min(index, 12) * 45}ms` }}>
      <div className="p-media">
        <Link to={`/p/${product.id}`} aria-label={product.name}>
          {product.images?.[0]?.url ? <img src={product.images[0].thumb || product.images[0].url} alt={product.name} loading="lazy" /> : <div style={{ height: '100%' }} />}
        </Link>
        <div className="p-badges">
          {onSale && <span className="badge badge-sale">-{Math.round((1 - product.price / product.comparePrice) * 100)}%</span>}
          {product.tags?.includes('nuevo') && <span className="badge badge-new">Nuevo</span>}
          {product.status !== 'disponible' && <ProductStatusBadge product={product} />}
        </div>
        <button
          className={`fav-btn ${fav ? 'on' : ''}`}
          onClick={() => toggleFav(product.id)}
          aria-label={fav ? 'Quitar de favoritos' : 'Agregar a favoritos'}
          aria-pressed={fav}
        >
          <Icon name="corazon" size={18} filled={fav} />
        </button>
        {!soldOut && (
          <div className="p-quick">
            {needsOptions ? (
              <Link to={`/p/${product.id}`} className="btn btn-soft btn-sm btn-block">
                Elegir talla / color
              </Link>
            ) : (
              <button
                className="btn btn-primary btn-sm btn-block"
                onClick={() => {
                  add(product, { size: product.sizes?.[0] || '', color: product.colors?.[0] || '' })
                  toast('Agregado al carrito')
                }}
              >
                Agregar al carrito
              </button>
            )}
          </div>
        )}
      </div>
      <Link to={`/p/${product.id}`} className="p-body">
        <span className="p-name">{product.name}</span>
        {product.colors?.length > 0 && <span className="muted small">{product.colors.slice(0, 3).join(' · ')}</span>}
        <div className="p-price">
          <strong>{money(product.price, currency)}</strong>
          {onSale && <s>{money(product.comparePrice, currency)}</s>}
        </div>
      </Link>
    </article>
  )
}
