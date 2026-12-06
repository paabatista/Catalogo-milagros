export function money(n, currency = 'USD') {
  const v = Number(n) || 0
  try {
    return new Intl.NumberFormat('es-PA', { style: 'currency', currency, currencyDisplay: 'narrowSymbol', minimumFractionDigits: 2 }).format(v)
  } catch {
    return `$${v.toFixed(2)}`
  }
}

/** Convierte Timestamp de Firestore / número / Date a Date. */
export function toDate(v) {
  if (!v) return null
  if (v instanceof Date) return v
  if (typeof v.toDate === 'function') return v.toDate()
  if (typeof v === 'number') return new Date(v)
  if (typeof v.seconds === 'number') return new Date(v.seconds * 1000)
  return null
}

export function dateTime(v) {
  const d = toDate(v)
  if (!d) return ''
  return d.toLocaleString('es-PA', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export function timeAgo(v) {
  const d = toDate(v)
  if (!d) return ''
  const s = Math.round((Date.now() - d.getTime()) / 1000)
  if (s < 60) return 'ahora'
  if (s < 3600) return `hace ${Math.floor(s / 60)} min`
  if (s < 86400) return `hace ${Math.floor(s / 3600)} h`
  if (s < 86400 * 7) return `hace ${Math.floor(s / 86400)} d`
  return d.toLocaleDateString('es-PA', { day: '2-digit', month: 'short' })
}

export function slugCode(len = 5) {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let out = ''
  const arr = crypto.getRandomValues(new Uint32Array(len))
  for (const n of arr) out += abc[n % abc.length]
  return out
}

export const normalize = (s) =>
  (s || '').toString().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

export function splitList(s) {
  return (s || '')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 20)
}

export function friendlyError(err) {
  const code = err?.code || ''
  const map = {
    'auth/invalid-credential': 'Correo o contraseña incorrectos.',
    'auth/wrong-password': 'Correo o contraseña incorrectos.',
    'auth/user-not-found': 'Correo o contraseña incorrectos.',
    'auth/email-already-in-use': 'Ese correo ya tiene una cuenta. Intenta iniciar sesión.',
    'auth/weak-password': 'La contraseña debe tener al menos 8 caracteres.',
    'auth/invalid-email': 'El correo no es válido.',
    'auth/too-many-requests': 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.',
    'auth/network-request-failed': 'Sin conexión. Revisa tu internet.',
    'permission-denied': 'No tienes permiso para hacer esto.',
    'auth/popup-blocked': 'El navegador bloqueó la ventana de Google. Permite ventanas emergentes e inténtalo de nuevo.',
    'auth/unauthorized-domain': 'Este dominio no está autorizado en Firebase (Authentication → Settings → Authorized domains).',
    'auth/operation-not-allowed': 'Este método de inicio de sesión no está activado en Firebase.',
    'auth/account-exists-with-different-credential': 'Ese correo ya tiene cuenta con contraseña. Entra con tu correo y contraseña.',
    'auth/api-key-not-valid.-please-pass-a-valid-api-key.':
      'La clave de Firebase de la web no es válida. Revisa VITE_FIREBASE_API_KEY en Vercel (cópiala completa, sin puntitos •••) y vuelve a publicar.',
    'auth/invalid-api-key':
      'La clave de Firebase de la web no es válida. Revisa VITE_FIREBASE_API_KEY en Vercel y vuelve a publicar.',
    'storage/unauthorized': 'No tienes permiso para subir archivos.',
  }
  const msg = err?.message || ''
  if (/client token|presigned URL/i.test(msg))
    return 'No se pudo subir la foto: falta conectar el almacenamiento de fotos (Vercel Blob) o no tienes permiso para editar el catálogo.'
  return map[code] || msg || 'Ocurrió un error. Inténtalo de nuevo.'
}
