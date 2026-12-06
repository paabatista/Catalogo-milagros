// Verifica en el servidor que quien sube/borra fotos es del equipo de la tienda.
// No necesita clave de servicio: consulta Firestore CON EL TOKEN DE LA PERSONA,
// así Google valida el token y las propias reglas de Firestore deciden.
const PROJECT = process.env.VITE_FIREBASE_PROJECT_ID
const FS = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`

export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

function readClaims(token) {
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(Buffer.from(part, 'base64').toString('utf8'))
  } catch {
    throw new HttpError(401, 'Sesión no válida')
  }
}

/** Lanza HttpError si la persona no puede editar el catálogo de `storeId`. */
export async function authorizeCatalogEditor({ idToken, appCheckToken, storeId }) {
  if (!PROJECT) throw new HttpError(500, 'Falta VITE_FIREBASE_PROJECT_ID en Vercel')
  if (typeof storeId !== 'string' || !/^[a-z0-9-]{1,40}$/.test(storeId)) throw new HttpError(400, 'Tienda no válida')
  if (typeof idToken !== 'string' || idToken.split('.').length !== 3) throw new HttpError(401, 'Inicia sesión')

  // Chequeo rápido (sin confiar aún): proyecto, emisor, vencimiento, correo verificado.
  // La validación real de la firma la hace Google al consultar Firestore abajo.
  const c = readClaims(idToken)
  if (c.aud !== PROJECT || c.iss !== `https://securetoken.google.com/${PROJECT}` || c.exp * 1000 < Date.now()) {
    throw new HttpError(401, 'Sesión vencida, entra de nuevo')
  }
  if (c.email_verified !== true) throw new HttpError(403, 'Verifica tu correo')
  const email = String(c.email || '').toLowerCase()

  const headers = { Authorization: `Bearer ${idToken}` }
  if (appCheckToken) headers['X-Firebase-AppCheck'] = appCheckToken

  // 1) ¿Es del equipo de esta tienda con rol admin/editor?
  const r = await fetch(`${FS}/staff/${encodeURIComponent(email)}`, { headers })
  if (r.ok) {
    const f = (await r.json()).fields || {}
    if (f.storeId?.stringValue === storeId && f.active?.booleanValue === true && ['admin', 'editor'].includes(f.role?.stringValue)) {
      return { email }
    }
  }
  // 2) ¿Es super admin? (las reglas solo le dejan listar todo `staff` a él)
  const s = await fetch(`${FS}/staff?pageSize=1`, { headers })
  if (s.ok) return { email, super: true }

  throw new HttpError(403, 'No tienes permiso para manejar fotos de esta tienda')
}

export function errorResponse(e) {
  const status = e instanceof HttpError ? e.status : 400
  return Response.json({ error: e?.message || 'Error' }, { status })
}
