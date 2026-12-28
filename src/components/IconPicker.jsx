import { useEffect, useRef, useState } from 'react'
import { NO_TONE, SECTION_ICONS, TONES } from '../lib/sectionIcons'
import Icon from './Icon'

/** Botón que abre una cuadrícula para elegir el ícono de una sección (y su color, si se pasa onTone). */
export default function IconPicker({ value, onChange, tone, onTone, optional = false, size = 20, label = 'Elegir ícono' }) {
  const [open, setOpen] = useState(false)
  const box = useRef(null)

  useEffect(() => {
    if (!open) return
    box.current?.querySelector('.icon-picker-pop')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    const onDown = (e) => !box.current?.contains(e.target) && setOpen(false)
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const pick = (v) => {
    onChange(v)
    if (!onTone) setOpen(false) // con color, sigue abierto para elegir las dos cosas
  }

  return (
    <div className="icon-picker" ref={box} data-tone={onTone ? tone : undefined}>
      <button type="button" className="icon-picker-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={label} title={label}>
        <Icon name={value || 'mas'} size={size} />
      </button>
      {open && (
        <div className="icon-picker-pop">
          {onTone && <strong className="icon-picker-title">Ícono</strong>}
          {optional && (
            <button type="button" aria-pressed={!value} className={!value ? 'active' : ''} onClick={() => pick('')} title="Sin ícono" aria-label="Sin ícono">
              <Icon name="cerrar" size={18} />
            </button>
          )}
          {Object.entries(SECTION_ICONS).map(([k, name]) => (
            <button key={k} type="button" aria-pressed={value === k} className={value === k ? 'active' : ''} onClick={() => pick(k)} title={name} aria-label={name}>
              <Icon name={k} size={20} />
            </button>
          ))}
          {onTone && (
            <>
              <strong className="icon-picker-title">Color</strong>
              <button type="button" className={`swatch swatch-none ${!tone ? 'active' : ''}`} aria-pressed={!tone} onClick={() => onTone(NO_TONE)} title="Sin color" aria-label="Sin color">
                <Icon name="cerrar" size={16} />
              </button>
              {Object.entries(TONES).map(([k, name]) => (
                <button key={k} type="button" data-tone={k} className={`swatch ${tone === k ? 'active' : ''}`} aria-pressed={tone === k} onClick={() => onTone(k)} title={name} aria-label={name}>
                  {tone === k && <Icon name="ok" size={16} />}
                </button>
              ))}
              <button type="button" className="btn btn-soft btn-sm icon-picker-done" onClick={() => setOpen(false)}>
                Listo
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
