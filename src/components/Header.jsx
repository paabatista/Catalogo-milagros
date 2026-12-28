import { useEffect, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { useStore } from '../context/StoreContext'
import Icon from './Icon'

export default function Header() {
  const { user, isStaff, signOut } = useAuth()
  const { count, setOpen, bump, favs } = useCart()
  const { store } = useStore()
  const nav = useNavigate()
  const [bumping, setBumping] = useState(false)

  useEffect(() => {
    if (!bump) return
    setBumping(true)
    const t = setTimeout(() => setBumping(false), 450)
    return () => clearTimeout(t)
  }, [bump])

  const name = store?.name || 'Shopping Mily'
  const [first, ...rest] = name.split(' ')

  return (
    <header className="header">
      <div className="container">
        <div className="header-inner glass">
          <Link to="/" className="brand" aria-label="Inicio">
            <img src="/favicon.svg" alt="" className="brand-logo" />
            <span>
              {first} <em>{rest.join(' ')}</em>
            </span>
          </Link>
          <nav className="header-nav">
            <NavLink to="/favoritos" className="icon-btn" title="Favoritos" aria-label="Favoritos">
              <Icon name="corazon" size={20} />
              {favs.length > 0 && <span className="dot">{favs.length}</span>}
            </NavLink>
            {user && (
              <NavLink to="/mis-pedidos" className="icon-btn" title="Mis pedidos" aria-label="Mis pedidos">
                <Icon name="paquete" size={20} />
              </NavLink>
            )}
            {isStaff && (
              <NavLink to="/admin" className="icon-btn" title="Panel de administración" aria-label="Panel">
                <Icon name="filtros" size={20} />
              </NavLink>
            )}
            <button className={`icon-btn ${bumping ? 'bump' : ''}`} onClick={() => setOpen(true)} title="Carrito" aria-label="Abrir carrito">
              <Icon name="bolsa" size={20} />
              {count > 0 && <span className="dot">{count}</span>}
            </button>
            {user ? (
              <button
                className="btn btn-ghost btn-sm"
                onClick={async () => {
                  await signOut()
                  nav('/')
                }}
                title={user.email}
              >
                Salir
              </button>
            ) : (
              <Link to="/entrar" className="btn btn-primary btn-sm">
                Entrar
              </Link>
            )}
          </nav>
        </div>
      </div>
    </header>
  )
}
