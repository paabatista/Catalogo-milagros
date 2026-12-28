import { Link } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import { Empty } from '../components/ui'
import { useCart } from '../context/CartContext'
import { useStore } from '../context/StoreContext'

export default function Favorites() {
  const { favs } = useCart()
  const { products } = useStore()
  const list = products.filter((p) => favs.includes(p.id))
  return (
    <div className="container page">
      <h1>Tus favoritos</h1>
      {list.length === 0 ? (
        <Empty icon="corazon" title="Aún no guardas favoritos">
          <p>Toca el corazón en los productos que te gusten para encontrarlos rápido.</p>
          <Link to="/" className="btn btn-primary">
            Explorar catálogo
          </Link>
        </Empty>
      ) : (
        <div className="grid">
          {list.map((p, i) => (
            <ProductCard key={p.id} product={p} index={i} />
          ))}
        </div>
      )}
    </div>
  )
}
