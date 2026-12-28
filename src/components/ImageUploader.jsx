import { useEffect, useRef, useState } from 'react'
import { useToast } from '../context/ToastContext'
import { backend } from '../lib/backend'
import { MAX_IMAGES } from '../lib/config'
import { friendlyError } from '../lib/format'
import Icon from './Icon'

const AT_ONCE = 3 // subidas simultáneas, para no ahogar el internet del celular

/**
 * Subida de fotos con arrastrar y soltar. La primera foto es la principal.
 * onChange recibe una función (fotos) => fotos, así no se pisa lo que se quite o mueva mientras otras suben.
 */
export default function ImageUploader({ storeId, images, onChange, onBusy }) {
  const toast = useToast()
  const input = useRef(null)
  const [uploading, setUploading] = useState([]) // [{seq, progress}]
  const [drag, setDrag] = useState(false)
  const nextSeq = useRef(0)
  const seqOf = useRef(new Map()) // url -> orden en que se eligió

  const busy = uploading.length > 0
  useEffect(() => onBusy?.(busy), [busy]) // eslint-disable-line react-hooks/exhaustive-deps

  /** Pone la foto en el orden en que se eligió, aunque otra haya terminado antes. */
  function insert(img, seq) {
    seqOf.current.set(img.url, seq)
    onChange((list) => {
      const at = list.findIndex((x) => seqOf.current.get(x.url) > seq)
      return at < 0 ? [...list, img] : [...list.slice(0, at), img, ...list.slice(at)]
    })
  }

  async function handleFiles(fileList) {
    const all = [...fileList].filter((f) => f.type.startsWith('image/'))
    const files = all.slice(0, Math.max(0, MAX_IMAGES - images.length - uploading.length))
    if (all.length > files.length) toast(`Máximo ${MAX_IMAGES} fotos por producto: ${all.length - files.length} no se agregaron.`, 'info')
    if (!files.length) return
    const queue = files.map((file) => ({ file, seq: nextSeq.current++ }))
    setUploading((u) => [...u, ...queue.map(({ seq }) => ({ seq, progress: 0 }))])
    const worker = async () => {
      for (let job = queue.shift(); job; job = queue.shift()) {
        const { file, seq } = job
        try {
          const img = await backend.uploadProductImage(storeId, file, (p) =>
            setUploading((u) => u.map((x) => (x.seq === seq ? { ...x, progress: p } : x)))
          )
          insert(img, seq)
        } catch (e) {
          toast(friendlyError(e), 'error')
        } finally {
          setUploading((u) => u.filter((x) => x.seq !== seq))
        }
      }
    }
    await Promise.all(Array.from({ length: AT_ONCE }, worker))
  }

  const removeAt = (i) => onChange((list) => list.filter((x) => x.url !== images[i].url))
  const makeMain = (i) => {
    const img = images[i]
    seqOf.current.delete(img.url) // ya la movió a mano: se queda de primera
    onChange((list) => [img, ...list.filter((x) => x.url !== img.url)])
  }

  return (
    <div className="stack" style={{ gap: 10 }}>
      <div className="uploader">
        {images.map((img, i) => (
          <div className="tile" key={img.url.slice(-40) + i}>
            <img src={img.thumb || img.url} alt="" onClick={() => makeMain(i)} title="Toca para hacerla principal" style={{ cursor: 'pointer' }} />
            <button type="button" className="x" onClick={() => removeAt(i)} aria-label="Quitar foto">
              <Icon name="cerrar" size={14} />
            </button>
            {i === 0 && <span className="badge badge-new main-tag">Principal</span>}
          </div>
        ))}
        {uploading.map((u) => (
          <div className="tile" key={u.seq} style={{ display: 'grid', placeItems: 'center', padding: 12 }}>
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
              <Icon name="camara" size={24} />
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
      <small className="muted">{images.length} de {MAX_IMAGES} fotos. Se optimizan automáticamente. Toca una foto para hacerla principal.</small>
    </div>
  )
}
