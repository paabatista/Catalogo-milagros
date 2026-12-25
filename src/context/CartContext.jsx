import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { photoIndexFor } from '../lib/colorPhotos'

const CartCtx = createContext(null)
const CART_KEY = 'mily:cart'
const FAV_KEY = 'mily:favs'

const read = (k, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? fallback
  } catch {
    return fallback
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => read(CART_KEY, []))
  const [favs, setFavs] = useState(() => read(FAV_KEY, []))
  const [open, setOpen] = useState(false)
  const [bump, setBump] = useState(0)

  useEffect(() => localStorage.setItem(CART_KEY, JSON.stringify(items)), [items])
  useEffect(() => localStorage.setItem(FAV_KEY, JSON.stringify(favs)), [favs])

  const add = useCallback((product, { size = '', color = '', qty = 1 } = {}) => {
    const key = `${product.id}|${size}|${color}`
    const photo = product.images?.[Math.max(0, photoIndexFor(product.images, color))] // la del color elegido
    setItems((prev) => {
      const found = prev.find((i) => i.key === key)
      if (found) return prev.map((i) => (i.key === key ? { ...i, qty: Math.min(99, i.qty + qty) } : i))
      return [
        ...prev,
        {
          key,
          productId: product.id,
          name: product.name,
          price: Number(product.price) || 0,
          image: photo?.thumb || photo?.url || '',
          size,
          color,
          qty,
          status: product.status,
        },
      ]
    })
    setBump((b) => b + 1)
  }, [])

  const setQty = useCallback((key, qty) => {
    setItems((prev) => (qty <= 0 ? prev.filter((i) => i.key !== key) : prev.map((i) => (i.key === key ? { ...i, qty: Math.min(99, qty) } : i))))
  }, [])

  const remove = useCallback((key) => setItems((prev) => prev.filter((i) => i.key !== key)), [])
  const clear = useCallback(() => setItems([]), [])
  const toggleFav = useCallback((id) => setFavs((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id])), [])

  const value = useMemo(
    () => ({
      items,
      add,
      setQty,
      remove,
      clear,
      count: items.reduce((s, i) => s + i.qty, 0),
      total: items.reduce((s, i) => s + i.qty * i.price, 0),
      open,
      setOpen,
      bump,
      favs,
      toggleFav,
      isFav: (id) => favs.includes(id),
    }),
    [items, add, setQty, remove, clear, open, bump, favs, toggleFav]
  )

  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>
}

export const useCart = () => useContext(CartCtx)
