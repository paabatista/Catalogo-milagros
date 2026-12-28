import { useState } from 'react'
import { assignPhoto, photoIndexFor } from '../lib/colorPhotos'
import Icon from './Icon'

/** Mily elige qué foto corresponde a cada color. */
export default function ColorPhotos({ colors, images, onChange }) {
  const [open, setOpen] = useState('')
  if (!colors.length || !images.length) return null

  function pick(color, url) {
    const already = images[photoIndexFor(images, color)]?.url === url
    onChange((list) => assignPhoto(list, color, already ? '' : url))
    // Pasa solo al siguiente color sin foto, para ir rápido
    const next = colors.slice(colors.indexOf(color) + 1).find((c) => photoIndexFor(images, c) < 0)
    setOpen(already ? color : next || '')
  }

  return (
    <div className="stack color-photos" style={{ gap: 8 }}>
      <strong className="small">Foto de cada color (opcional)</strong>
      <small className="muted">Toca un color y elige su foto. Cuando el cliente escoja ese color, verá esa foto.</small>
      {colors.map((c) => {
        const img = images[photoIndexFor(images, c)]
        return (
          <div key={c} className={`color-row ${open === c ? 'open' : ''}`}>
            <button type="button" className="color-row-head" aria-expanded={open === c} onClick={() => setOpen(open === c ? '' : c)}>
              {img ? <img src={img.thumb || img.url} alt="" /> : <span className="no-photo"><Icon name="camara" size={16} /></span>}
              <span className="grow">{c}</span>
              <span className="small muted">{img ? 'Cambiar' : 'Elegir foto'}</span>
            </button>
            {open === c && (
              <div className="color-row-photos">
                {images.map((i, n) => (
                  <button key={i.url} type="button" className={i === img ? 'active' : ''} aria-pressed={i === img} aria-label={`Foto ${n + 1} para ${c}`} onClick={() => pick(c, i.url)}>
                    <img src={i.thumb || i.url} alt="" loading="lazy" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
