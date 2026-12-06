import { money } from './format'

export function cleanPhone(p) {
  return (p || '').replace(/\D/g, '')
}

function variantText(it) {
  const v = [it.size && `Talla ${it.size}`, it.color && `Color ${it.color}`].filter(Boolean)
  return v.length ? ` (${v.join(', ')})` : ''
}

/** Arma el texto del pedido para WhatsApp (sin emojis: algunas versiones los muestran como "�"). */
export function buildOrderMessage({ store, items, total, customer, note, code, withImages = true }) {
  const cur = store?.currency || 'USD'
  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  const lines = []
  lines.push(`*Nuevo pedido — ${store?.name || 'Catálogo'}*`)
  if (code) lines.push(`Pedido *#${code}*`)
  if (customer?.name) lines.push(`Cliente: ${customer.name}${customer.phone ? ' · ' + customer.phone : ''}`)
  lines.push('')
  items.forEach((it, i) => {
    lines.push(`${i + 1}. *${it.name}*${variantText(it)}`)
    lines.push(`   ${it.qty} × ${money(it.price, cur)} = ${money(it.qty * it.price, cur)}`)
    if (withImages) {
      const isWebImage = it.image && /^https?:\/\//.test(it.image)
      if (isWebImage) lines.push(`   Foto: ${it.image}`)
      else if (origin) lines.push(`   Ver: ${origin}/p/${it.productId}`)
    }
  })
  lines.push('')
  lines.push(`*Total: ${money(total, cur)}*`)
  if (note) lines.push(`Nota: ${note}`)
  lines.push('')
  lines.push('¡Gracias!')
  return lines.join('\n')
}

export function whatsappUrl(phone, text) {
  return `https://wa.me/${cleanPhone(phone)}?text=${encodeURIComponent(text)}`
}

/**
 * En celulares: abre el menú "Compartir" con las FOTOS + el texto del pedido,
 * para enviarlo por WhatsApp con imágenes reales. Devuelve false si no se puede.
 */
export async function shareWithPhotos({ text, items, title }) {
  if (!navigator.share || !navigator.canShare) return false
  try {
    const files = []
    for (const it of items.slice(0, 8)) {
      if (!it.image) continue
      const res = await fetch(it.image, { mode: 'cors' })
      if (!res.ok) continue
      const blob = await res.blob()
      const ext = (blob.type.split('/')[1] || 'jpg').replace('svg+xml', 'svg')
      files.push(new File([blob], `${it.name.slice(0, 30).replace(/[^\w-]+/g, '_')}.${ext}`, { type: blob.type }))
    }
    const payload = files.length ? { files, text, title } : { text, title }
    if (!navigator.canShare(payload)) return false
    await navigator.share(payload)
    return true
  } catch (e) {
    if (e?.name === 'AbortError') return true
    return false
  }
}
