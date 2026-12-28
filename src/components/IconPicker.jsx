import { useEffect, useRef, useState } from 'react'
import { SECTION_ICONS } from '../lib/sectionIcons'
import Icon from './Icon'

/** Botón que abre una cuadrícula para elegir el ícono de una sección. */
export default function IconPicker({ value, onChange, optional = false, size = 20, label = 'Elegir ícono' }) {
  const [open, setOpen] = useState(false)
  const box = useRef(null)

  useEffect(() => {
    if (!open) return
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
    setOpen(false)
  }

  return (
    <div className="icon-picker" ref={box}>
      <button type="button" className="icon-picker-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={label} title={label}>
        <Icon name={value || 'mas'} size={size} />
      </button>
      {open && (
        <div className="icon-picker-pop" role="listbox" aria-label="Íconos">
          {optional && (
            <button type="button" role="option" aria-selected={!value} className={!value ? 'active' : ''} onClick={() => pick('')} title="Sin ícono" aria-label="Sin ícono">
              <Icon name="cerrar" size={18} />
            </button>
          )}
          {Object.entries(SECTION_ICONS).map(([k, name]) => (
            <button key={k} type="button" role="option" aria-selected={value === k} className={value === k ? 'active' : ''} onClick={() => pick(k)} title={name} aria-label={name}>
              <Icon name={k} size={20} />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
