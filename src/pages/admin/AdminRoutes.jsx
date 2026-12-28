import { useEffect, useState } from 'react'
import { NavLink, Navigate, Route, Routes } from 'react-router-dom'
import { Empty, Loader } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { backend } from '../../lib/backend'
import { IS_DEMO, ROLES, STORE_ID } from '../../lib/config'
import { friendlyError } from '../../lib/format'
import Dashboard from './Dashboard'
import OrderDetail from './OrderDetail'
import Orders from './Orders'
import ProductForm from './ProductForm'
import Products from './Products'
import Sections from './Sections'
import Settings from './Settings'
import Team from './Team'
import { AdminCtx } from './adminContext'
import Icon from '../../components/Icon'


function VerifyEmail() {
  const { user, refresh } = useAuth()
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  return (
    <div className="container page">
      <Empty icon="correo" title="Verifica tu correo para entrar al panel">
        <p>
          Enviamos un enlace a <strong>{user.email}</strong>. Ábrelo y luego toca “Ya lo verifiqué”.
        </p>
        <div className="row" style={{ justifyContent: 'center' }}>
          <button
            className="btn btn-primary"
            disabled={busy}
            onClick={async () => {
              setBusy(true)
              const u = await refresh().catch(() => null)
              setBusy(false)
              if (!u?.emailVerified) toast('Aún no aparece verificado. Revisa tu correo (y la carpeta spam).', 'info')
            }}
          >
            Ya lo verifiqué
          </button>
          <button
            className="btn btn-soft"
            onClick={() =>
              backend
                .resendVerification()
                .then(() => toast('Correo reenviado'))
                .catch((e) => toast(friendlyError(e), 'error'))
            }
          >
            Reenviar correo
          </button>
        </div>
      </Empty>
    </div>
  )
}

export default function AdminRoutes() {
  const auth = useAuth()
  const { user, isStaff, isSuper, staff, canSeeOrders, seesAllOrders, isStoreAdmin } = auth
  const [storeId, setStoreId] = useState(() => (isSuper && localStorage.getItem('mily:adminStore')) || staff?.storeId || STORE_ID)
  const [store, setStore] = useState(undefined)
  const [orders, setOrders] = useState([])

  useEffect(() => {
    if (!isSuper && staff?.storeId) setStoreId(staff.storeId)
  }, [isSuper, staff?.storeId])

  useEffect(() => {
    if (!isStaff) return
    return backend.subscribeStore(storeId, setStore, () => setStore(null))
  }, [storeId, isStaff])

  // Pedidos en vivo para el contador de la barra lateral
  useEffect(() => {
    if (!isStaff || !canSeeOrders) return setOrders([])
    const scope = seesAllOrders ? 'all' : 'assigned'
    return backend.subscribeOrders(storeId, { scope, uid: user.uid, email: user.email }, setOrders, () => setOrders([]))
  }, [storeId, isStaff, canSeeOrders, seesAllOrders, user])

  if (!user.emailVerified && !IS_DEMO) return <VerifyEmail />
  if (!isStaff)
    return (
      <div className="container page">
        <Empty icon="candado" title="Sin acceso al panel">
          Esta zona es solo para el equipo de la tienda. Si deberías tener acceso, pide una invitación al administrador.
        </Empty>
      </div>
    )

  const pending = orders.filter((o) => o.status === 'nuevo' || o.unreadStaff).length
  const roleLabel = isSuper ? 'Super admin' : ROLES[staff?.role]?.label

  const links = [
    { to: '/admin', icon: 'resumen', label: 'Resumen', end: true },
    { to: '/admin/productos', icon: 'camiseta', label: 'Productos' },
    { to: '/admin/secciones', icon: 'secciones', label: 'Secciones' },
    canSeeOrders && { to: '/admin/pedidos', icon: 'paquete', label: 'Pedidos', count: pending },
    isStoreAdmin && { to: '/admin/ajustes', icon: 'ajustes', label: 'Ajustes' },
    isSuper && { to: '/admin/equipo', icon: 'equipo', label: 'Equipo' },
  ].filter(Boolean)

  return (
    <AdminCtx.Provider value={{ storeId, setStoreId, store, orders }}>
      <div className="container admin">
        <aside className="sidebar glass" style={{ "--n": links.length }}>
          <div className="side-title" style={{ padding: '4px 14px 12px' }}>
            <div className="muted small">Panel</div>
            <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem' }}>{store?.name || storeId}</strong>
            <div className="muted small">{roleLabel}</div>
          </div>
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end}>
              <span className="ico"><Icon name={l.icon} size={18} /></span>
              <span className="lbl">{l.label}</span>
              {l.count > 0 && <span className="count">{l.count}</span>}
            </NavLink>
          ))}
        </aside>
        <section>
          {store === undefined ? (
            <Loader />
          ) : (
            <Routes>
              <Route index element={<Dashboard />} />
              <Route path="productos" element={<Products />} />
              <Route path="productos/nuevo" element={<ProductForm />} />
              <Route path="productos/:id" element={<ProductForm />} />
              <Route path="secciones" element={<Sections />} />
              {canSeeOrders && <Route path="pedidos" element={<Orders />} />}
              {canSeeOrders && <Route path="pedidos/:id" element={<OrderDetail />} />}
              {isStoreAdmin && <Route path="ajustes" element={<Settings />} />}
              {isSuper && <Route path="equipo" element={<Team />} />}
              <Route path="*" element={<Navigate to="/admin" replace />} />
            </Routes>
          )}
        </section>
      </div>
    </AdminCtx.Provider>
  )
}
