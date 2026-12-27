import { useEffect, useMemo, useState } from 'react'
import { backend } from '../lib/backend'
import { pricingFrom } from '../lib/pricing'

/** Costos privados de la tienda: ajustes de la calculadora y costo de cada producto. */
export function useCosts(storeId, store) {
  const [data, setData] = useState({ costs: {}, saved: null, loaded: false, denied: false })
  useEffect(
    () =>
      backend.subscribeCosts(
        storeId,
        ({ costs, pricing }) => setData({ costs, saved: pricing, loaded: true, denied: false }),
        () => setData({ costs: {}, saved: null, loaded: true, denied: true })
      ),
    [storeId]
  )
  const pricing = useMemo(() => pricingFrom(data.saved, store), [data.saved, store])
  return { ...data, pricing }
}
