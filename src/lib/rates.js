// Monedas en las que Mily puede anotar lo que le costó un producto.
export const COST_CURRENCIES = {
  USD: { symbol: 'US$', label: 'Dólares' },
  CNY: { symbol: '¥', label: 'Yuanes' },
  EUR: { symbol: '€', label: 'Euros' },
}

const USD_LIKE = ['USD', 'PAB'] // el balboa va 1 a 1 con el dólar

export const DEFAULT_RATES = { cnyRate: 0.14, usdRate: 1, eurRate: 1.16 }

const same = (a, b) => a === b || (USD_LIKE.includes(a) && USD_LIKE.includes(b))

/** ¿Hace falta pedir la tasa de esta moneda? (no, si es la misma que la de la tienda) */
export const needsRate = (store, from) => !same(from, store?.currency || 'USD')

/** Cuánto vale 1 unidad de `from` en la moneda de la tienda. */
export function rateTo(store, from) {
  if (!needsRate(store, from)) return 1
  if (from === 'CNY') return Number(store?.cnyRate) || DEFAULT_RATES.cnyRate
  if (from === 'USD') return Number(store?.usdRate) || DEFAULT_RATES.usdRate
  if (from === 'EUR') return Number(store?.eurRate) || DEFAULT_RATES.eurRate
  return 1
}
