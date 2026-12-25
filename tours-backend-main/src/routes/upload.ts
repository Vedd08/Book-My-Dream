import { Router } from 'express'
import { generateClientTokenFromReadWriteToken } from '@vercel/blob/client'
import { requireAuth } from '../middleware/auth'

const router = Router()

const EXTENSIONS = /\.(jpe?g|png|gif|webp|mp4|webm|mov)$/i

// Files go straight from the browser to Vercel Blob, so large
// photos and videos never pass through this server. The server only issues a short-lived token for one file.
router.post('/token', requireAuth, async (req, res) => {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return res.status(503).json({ error: 'File storage is not connected' })
  }
  const name = String(req.body?.filename ?? '')
  const extension = name.match(EXTENSIONS)?.[0].toLowerCase()
  if (!extension) {
    return res.status(400).json({ error: 'Please choose a JPG, PNG, GIF, WebP, MP4, WebM or MOV file' })
  }

  try {
    const base = name.slice(0, -extension.length).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60)
    const pathname = `travel-agency/${base || 'file'}${extension}`
    const token = await generateClientTokenFromReadWriteToken({
      pathname,
      addRandomSuffix: true,
      allowedContentTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'video/mp4', 'video/webm', 'video/quicktime'],
      maximumSizeInBytes: 100 * 1024 * 1024,
      validUntil: Date.now() + 15 * 60 * 1000,
    })
    res.json({ pathname, token })
  } catch (err) {
    console.error('[upload] token failed:', err)
    res.status(500).json({ error: 'Upload failed' })
  }
})

export default router
