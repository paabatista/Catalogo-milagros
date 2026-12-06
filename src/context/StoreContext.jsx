import { createContext, useContext, useEffect, useState } from 'react'
import { backend } from '../lib/backend'
import { STORE_ID } from '../lib/config'
import { visibleSections } from '../lib/sections'
import { useAuth } from './AuthContext'

const StoreCtx = createContext(null)

/** Datos públicos de la tienda principal: ajustes, secciones y productos activos. */
export function StoreProvider({ children }) {
  const { user } = useAuth()
  const [store, setStore] = useState(undefined)
  const [sections, setSections] = useState([])
  const [products, setProducts] = useState([])
  const [loadingProducts, setLoadingProducts] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => backend.subscribeStore(STORE_ID, setStore, () => setStore(null)), [])

  // Se vuelve a suscribir al cambiar de usuario (catálogo privado = solo con sesión)
  useEffect(() => {
    setError(null)
    const onErr = (e) => {
      setError(e)
      setLoadingProducts(false)
    }
    const u1 = backend.subscribeSections(STORE_ID, setSections, onErr)
    const u2 = backend.subscribeProducts(
      STORE_ID,
      {},
      (p) => {
        setProducts(p)
        setLoadingProducts(false)
      },
      onErr
    )
    return () => {
      u1?.()
      u2?.()
    }
  }, [user?.uid])

  const activeSections = visibleSections(sections)

  return (
    <StoreCtx.Provider
      value={{
        storeId: STORE_ID,
        store,
        loadingStore: store === undefined,
        sections: activeSections,
        products,
        loadingProducts,
        error,
        currency: store?.currency || 'USD',
      }}
    >
      {children}
    </StoreCtx.Provider>
  )
}

export const useStore = () => useContext(StoreCtx)
