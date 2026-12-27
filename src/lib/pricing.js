import { rateTo } from './rates'

export const LB_PER_KG = 2.20462

/**
 * Costos de traer la mercancía. Mily los cambia en Ajustes.
 * Lotes: precios del estimador oficial de Oopbuy a Estados Unidos (27 dic 2026), sin cupones.
 */
export const DEFAULT_PRICING = {
  lots: [
    { id: 'suelto', name: 'Suelto', kg: 1, cost: 36.06, days: '15-20 días hábiles' },
    { id: 'lote3', name: 'Lote de 3 kg', kg: 3, cost: 89.69, days: '15-20 días hábiles' },
    { id: 'lote5', name: 'Lote de 5 kg', kg: 5, cost: 143.32, days: '15-20 días hábiles' },
    { id: 'lento13', name: 'Lote lento de 13 kg', kg: 13, cost: 158.61, days: '35-45 días hábiles' },
  ],
  defaultLot: 'lote3',
  lockerPerLb: 3, // casillero Miami → Panamá
  customsPct: 7, // ITBMS; el arancel (0-15 %) se suma aquí
  payFeePct: 4.5, // comisión por pagar en Oopbuy
  bufferPct: 5, // imprevistos
}

const num = (v, fallback = 0) => {
  if (v === '' || v == null) return fallback
  const n = Number(v)
  return Number.isFinite(n) && n >= 0 ? n : fallback
}

/** Une lo guardado con los valores iniciales. `saved` es privado; `store` es público. */
export function pricingFrom(saved, store) {
  const lots = (Array.isArray(saved?.lots) ? saved.lots : []).filter((l) => num(l.kg) > 0)
  const d = DEFAULT_PRICING
  const list = lots.length ? lots : d.lots
  const wanted = saved?.defaultLot || d.defaultLot
  return {
    lots: list,
    defaultLot: list.some((l) => l.id === wanted) ? wanted : list[0].id,
    lockerPerLb: num(saved?.lockerPerLb, d.lockerPerLb),
    customsPct: num(saved?.customsPct, d.customsPct),
    payFeePct: num(saved?.payFeePct, d.payFeePct),
    bufferPct: num(saved?.bufferPct, d.bufferPct),
    margin: num(saved?.margin, num(store?.defaultMargin, 40)),
  }
}

export const lotPerKg = (lot) => num(lot.cost) / num(lot.kg, 1)
export const lotFor = (pricing, id) =>
  pricing.lots.find((l) => l.id === id) || pricing.lots.find((l) => l.id === pricing.defaultLot) || pricing.lots[0]

/** Lo que cuesta de verdad tener UNA unidad en Panamá, paso por paso. */
export function landedCost({ amount, chinaShip, currency, weightKg }, lot, pricing, store) {
  const goods = (num(amount) + num(chinaShip)) * rateTo(store, currency || 'USD')
  const kg = num(weightKg)
  const toUsa = kg * lotPerKg(lot)
  const payFee = ((goods + toUsa) * pricing.payFeePct) / 100
  const toPanama = kg * LB_PER_KG * pricing.lockerPerLb
  const customs = ((goods + toUsa + toPanama) * pricing.customsPct) / 100
  const subtotal = goods + toUsa + payFee + toPanama + customs
  const buffer = (subtotal * pricing.bufferPct) / 100
  return { goods, toUsa, payFee, toPanama, customs, buffer, total: subtotal + buffer }
}

/** Precio terminado en .90 que nunca queda por debajo de la ganancia pedida. */
export function suggestPrice(total, margin) {
  const raw = total * (1 + margin / 100)
  return raw > 1 ? Math.ceil(raw + 0.1 - 1e-9) - 0.1 : raw
}

/** Lee un costo guardado (los más viejos solo tenían costCny). */
export function readCost(c) {
  return {
    amount: c?.costAmount ?? c?.costCny ?? '',
    currency: c?.costCurrency || (c?.costCny != null ? 'CNY' : 'USD'),
    chinaShip: c?.chinaShip ?? '',
    weightKg: c?.weightKg ?? '',
    lotId: c?.lotId || '',
  }
}

/** Ganancia de un producto ya guardado: { state: 'sin-costo' | 'sin-peso' | 'ok', profit, total } */
export function productProfit(price, saved, pricing, store) {
  const c = readCost(saved)
  if (!num(c.amount)) return { state: 'sin-costo' }
  const { total } = landedCost(c, lotFor(pricing, c.lotId), pricing, store)
  return { state: num(c.weightKg) ? 'ok' : 'sin-peso', total, profit: num(price) - total }
}
