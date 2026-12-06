import { useRef, useState } from 'react'
import { useToast } from '../context/ToastContext'
import { backend } from '../lib/backend'
import { friendlyError } from '../lib/format'

const MAX_IMAGES = 10

/** Subida de fotos con arrastrar y soltar. La primera foto es la principal. */
export default function ImageUploader({ storeId, images, onChange }) {
  const toast = useToast()
  const input = useRef(null)
  const [uploading, setUploading] = useState([]) // [{name, progress}]
  const [drag, setDrag] = useState(false)

  async function handleFiles(fileList) {
    const files = [...fileList].filter((f) => f.type.startsWith('image/')).slice(0, MAX_IMAGES - images.length)
    if (!files.length) return
    let current = [...images]
    await Promise.all(
      files.map(async (file, idx) => {
        setUploading((u) => [...u, { idx, name: file.name, progress: 0 }])
        try {
          const img = await backend.uploadProductImage(storeId, file, (p) =>
            setUploading((u) => u.map((x) => (x.idx === idx && x.name === file.name ? { ...x, progress: p } : x)))
          )
          current = [...current, img]
          onChange(current)
        } catch (e) {
          toast(friendlyError(e), 'error')
        } finally {
          setUploading((u) => u.filter((x) => !(x.idx === idx && x.name === file.name)))
        }
      })
    )
  }

  const removeAt = (i) => onChange(images.filter((_, j) => j !== i))
  const makeMain = (i) => onChange([images[i], ...images.filter((_, j) => j !== i)])

  return (
    <div className="stack" style={{ gap: 10 }}>
      <div className="uploader">
        {images.map((img, i) => (
          <div className="tile" key={img.url.slice(-40) + i}>
            <img src={img.thumb || img.url} alt="" onClick={() => makeMain(i)} title="Toca para hacerla principal" style={{ cursor: 'pointer' }} />
            <button type="button" className="x" onClick={() => removeAt(i)} aria-label="Quitar foto">
              ✕
            </button>
            {i === 0 && <span className="badge badge-new main-tag">Principal</span>}
          </div>
        ))}
        {uploading.map((u) => (
          <div className="tile" key={u.name + u.idx} style={{ display: 'grid', placeItems: 'center', padding: 12 }}>
            <div style={{ width: '100%' }}>
              <div className="small muted center" style={{ marginBottom: 6 }}>
                Subiendo…
              </div>
              <div className="progress">
                <i style={{ width: `${Math.round(u.progress * 100)}%` }} />
              </div>
            </div>
          </div>
        ))}
        {images.length + uploading.length < MAX_IMAGES && (
          <div
            className={`tile add ${drag ? 'drag' : ''}`}
            role="button"
            tabIndex={0}
            onClick={() => input.current?.click()}
            onKeyDown={(e) => e.key === 'Enter' && input.current?.click()}
            onDragOver={(e) => {
              e.preventDefault()
              setDrag(true)
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault()
              setDrag(false)
              handleFiles(e.dataTransfer.files)
            }}
          >
            <div>
              <div style={{ fontSize: '1.6rem' }}>📷</div>
              Agregar fotos
            </div>
          </div>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
        multiple
        hidden
        onChange={(e) => {
          handleFiles(e.target.files)
          e.target.value = ''
        }}
      />
      <small className="muted">Hasta {MAX_IMAGES} fotos. Se optimizan automáticamente. Toca una foto para hacerla principal.</small>
    </div>
  )
}
