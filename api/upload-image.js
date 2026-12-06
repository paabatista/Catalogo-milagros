// Firma subidas directas del navegador a Vercel Blob (solo equipo de la tienda).
import { handleUpload } from '@vercel/blob/client'
import { authorizeCatalogEditor, errorResponse, HttpError } from './_lib/auth.js'

const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']

export async function POST(request) {
  try {
    const body = await request.json()
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        let payload
        try {
          payload = JSON.parse(clientPayload || '{}')
        } catch {
          throw new HttpError(400, 'Datos no válidos')
        }
        await authorizeCatalogEditor(payload)
        const prefix = `stores/${payload.storeId}/products/`
        if (!pathname.startsWith(prefix) || pathname.includes('..') || pathname.length > 200) {
          throw new HttpError(400, 'Ruta no permitida')
        }
        return {
          allowedContentTypes: TYPES,
          maximumSizeInBytes: 5 * 1024 * 1024,
          addRandomSuffix: true,
          cacheControlMaxAge: 60 * 60 * 24 * 365,
        }
      },
    })
    return Response.json(result)
  } catch (e) {
    return errorResponse(e)
  }
}
