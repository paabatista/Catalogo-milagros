// Credenciales para Vercel Blob.
// Vercel ahora conecta el almacén con BLOB_STORE_ID + OIDC (sin BLOB_READ_WRITE_TOKEN).
// Si existe el token clásico, la librería lo usa sola; si no, le pasamos el OIDC
// que Vercel manda en cada petición y el id del almacén.
export function blobCredentials(request) {
  if (process.env.BLOB_READ_WRITE_TOKEN) return {}
  const opts = {}
  const oidc = request?.headers?.get?.('x-vercel-oidc-token')
  if (oidc) opts.oidcToken = oidc
  if (process.env.BLOB_STORE_ID) opts.storeId = process.env.BLOB_STORE_ID
  return opts
}
