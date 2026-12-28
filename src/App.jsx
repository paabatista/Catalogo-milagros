import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Background from './components/Background'
import CartDrawer from './components/CartDrawer'
import Header from './components/Header'
import { Empty, Loader } from './components/ui'
import { useAuth } from './context/AuthContext'
import { useStore } from './context/StoreContext'
import { IS_DEMO } from './lib/config'
import Catalog from './pages/Catalog'
import Favorites from './pages/Favorites'
import Login from './pages/Login'
import { MyOrderDetail, MyOrders } from './pages/MyOrders'
import ProductPage from './pages/ProductPage'
import Icon from './components/Icon'

// El panel se carga aparte: los clientes nunca descargan su código
const AdminRoutes = lazy(() => import('./pages/admin/AdminRoutes'))

function RequireUser({ children }) {
  const { user, loading } = useAuth()
  const loc = useLocation()
  if (loading) return <Loader />
  if (!user) return <Navigate to={`/entrar?next=${encodeURIComponent(loc.pathname)}`} replace />
  return children
}

export default function App() {
  const { store } = useStore()
  return (
    <>
      <Background />
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<Catalog />} />
          <Route path="/p/:id" element={<ProductPage />} />
          <Route path="/favoritos" element={<Favorites />} />
          <Route path="/entrar" element={<Login />} />
          <Route path="/mis-pedidos" element={<RequireUser><MyOrders /></RequireUser>} />
          <Route path="/mis-pedidos/:id" element={<RequireUser><MyOrderDetail /></RequireUser>} />
          <Route
            path="/admin/*"
            element={
              <RequireUser>
                <Suspense fallback={<Loader />}>
                  <AdminRoutes />
                </Suspense>
              </RequireUser>
            }
          />
          <Route
            path="*"
            element={
              <div className="container page">
                <Empty icon="flor" title="Esta página no existe" />
              </div>
            }
          />
        </Routes>
      </main>
      <footer className="footer">
        {store?.name || 'Shopping Mily'} <span className="sep" /> {new Date().getFullYear()}
      </footer>
      <CartDrawer />
      {IS_DEMO && <div className="demo-banner glass"><Icon name="demo" size={14} /> Modo demo · datos solo en este navegador</div>}
    </>
  )
}
