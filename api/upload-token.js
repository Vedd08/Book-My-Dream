import { generateClientTokenFromReadWriteToken } from '@vercel/blob/client'

const EXTENSIONS = /\.(jpe?g|png|gif|webp|mp4|webm|mov)$/i

const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

// Runs on Vercel, where the photo storage lives. The browser then uploads the file
// straight to storage with this short-lived token, which is valid for one file only.
export async function POST(request) {
  // The backend decides whether the caller is a signed-in admin.
  const authorization = request.headers.get('authorization') ?? ''
  if (!authorization.startsWith('Bearer ')) return json({ error: 'Unauthorized' }, 401)
  let check
  try {
    check = await fetch(`${process.env.VITE_API_URL}/api/admin/stats`, { headers: { authorization } })
  } catch {
    return json({ error: 'Could not reach the server. Please try again.' }, 502)
  }
  if (check.status === 401) return json({ error: 'Unauthorized' }, 401)
  if (!check.ok) return json({ error: 'Could not reach the server. Please try again.' }, 502)

  const { filename } = await request.json().catch(() => ({}))
  const name = String(filename ?? '')
  const extension = name.match(EXTENSIONS)?.[0].toLowerCase()
  if (!extension) return json({ error: 'Please choose a JPG, PNG, GIF, WebP, MP4, WebM or MOV file' }, 400)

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
    return json({ pathname, token })
  } catch (err) {
    console.error('[upload] token failed:', err)
    return json({ error: 'Upload failed' }, 500)
  }
}
