// Autoriza subidas directas del navegador a Vercel Blob (solo equipo de la tienda).
// Soporta el método nuevo de Vercel (enlaces prefirmados con BLOB_STORE_ID) y el clásico (BLOB_READ_WRITE_TOKEN).
import { issueSignedToken } from '@vercel/blob'
import { handleUpload, handleUploadPresigned } from '@vercel/blob/client'
import { authorizeCatalogEditor, errorResponse, HttpError } from './_lib/auth.js'
import { blobCredentials } from './_lib/blob.js'

const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']
const MAX_BYTES = 5 * 1024 * 1024
const ONE_YEAR = 60 * 60 * 24 * 365

/** Verifica quién sube y a qué carpeta. */
async function check(pathname, clientPayload) {
  let payload
  try {
    payload = JSON.parse(clientPayload || '{}')
  } catch {
    throw new HttpError(400, 'Datos no válidos')
  }
  await authorizeCatalogEditor(payload)
  const prefix = `stores/${payload.storeId}/products/`
  if (typeof pathname !== 'string' || !pathname.startsWith(prefix) || pathname.includes('..') || pathname.length > 200) {
    throw new HttpError(400, 'Ruta no permitida')
  }
}

export async function POST(request) {
  try {
    const body = await request.json()

    // Método nuevo: enlace prefirmado, válido 10 minutos y solo para ese archivo
    if (body?.type === 'blob.generate-presigned-url') {
      const result = await handleUploadPresigned({
        body,
        request,
        getSignedToken: async (pathname, clientPayload) => {
          await check(pathname, clientPayload)
          const token = await issueSignedToken({
            ...blobCredentials(request),
            pathname,
            operations: ['put'],
            allowedContentTypes: TYPES,
            maximumSizeInBytes: MAX_BYTES,
            validUntil: Date.now() + 10 * 60 * 1000,
          })
          return {
            token,
            urlOptions: { allowedContentTypes: TYPES, maximumSizeInBytes: MAX_BYTES, cacheControlMaxAge: ONE_YEAR },
          }
        },
      })
      return Response.json(result)
    }

    // Método clásico (si algún día se usa BLOB_READ_WRITE_TOKEN)
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        await check(pathname, clientPayload)
        return { allowedContentTypes: TYPES, maximumSizeInBytes: MAX_BYTES, addRandomSuffix: true, cacheControlMaxAge: ONE_YEAR }
      },
    })
    return Response.json(result)
  } catch (e) {
    return errorResponse(e)
  }
}
