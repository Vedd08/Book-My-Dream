import { Router } from 'express'
import { requireAuth } from '../middleware/auth'
import { v2 as cloudinary } from 'cloudinary'

const router = Router()

// Files go straight from the browser to Cloudinary, because Vercel Functions
// reject large request bodies. The server only signs the upload.
router.post('/signature', requireAuth, (_req, res) => {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME
  const apiKey = process.env.CLOUDINARY_API_KEY
  const apiSecret = process.env.CLOUDINARY_API_SECRET
  if (!cloudName || !apiKey || !apiSecret) {
    return res.status(503).json({ error: 'Cloudinary keys are not set in Vercel' })
  }

  const params = {
    allowed_formats: 'jpg,jpeg,png,gif,webp,mp4,webm,mov',
    folder: 'travel-agency',
    timestamp: Math.floor(Date.now() / 1000),
  }
  const signature = cloudinary.utils.api_sign_request(params, apiSecret)
  res.json({ cloudName, fields: { ...params, api_key: apiKey, signature } })
})

export default router
