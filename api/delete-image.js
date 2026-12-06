// Borra fotos de Vercel Blob (solo equipo de la tienda y solo fotos de ESA tienda).
import { del } from '@vercel/blob'
import { authorizeCatalogEditor, errorResponse } from './_lib/auth.js'
import { blobCredentials } from './_lib/blob.js'

export async function POST(request) {
  try {
    const { idToken, appCheckToken, storeId, urls } = await request.json()
    await authorizeCatalogEditor({ idToken, appCheckToken, storeId })
    const allowed = (Array.isArray(urls) ? urls : []).slice(0, 40).filter((u) => {
      try {
        const x = new URL(u)
        return x.protocol === 'https:' && x.hostname.endsWith('.public.blob.vercel-storage.com') && x.pathname.startsWith(`/stores/${storeId}/products/`)
      } catch {
        return false
      }
    })
    if (allowed.length) await del(allowed, blobCredentials(request))
    return Response.json({ deleted: allowed.length })
  } catch (e) {
    return errorResponse(e)
  }
}
